const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

// Multer setup for post images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/posts';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `post-${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// @route GET /api/posts/feed - Feed (followed users + trending)
router.get('/feed', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const followingIds = [...req.user.following, req.user._id];

    const posts = await Post.find({
      $or: [
        { author: { $in: followingIds } },
        { likes: { $size: { $gte: 5 } } },
      ],
      isHidden: false,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar bio')
      .populate('comments.user', 'username avatar')
      .populate('originalPost', 'text author')
      .lean();

    const total = await Post.countDocuments({
      author: { $in: followingIds },
      isHidden: false,
    });

    res.json({ posts, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/posts/trending
router.get('/trending', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const posts = await Post.aggregate([
      { $match: { isHidden: false } },
      { $addFields: { score: { $add: [{ $size: '$likes' }, { $multiply: [{ $size: '$comments' }, 2] }, { $size: '$reposts' }] } } },
      { $sort: { score: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    await Post.populate(posts, { path: 'author', select: 'username avatar bio' });
    res.json({ posts, page });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/posts
router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    const { text, tags } = req.body;
    if (!text) return res.status(400).json({ message: 'Post text is required' });

    const postData = {
      author: req.user._id,
      text,
      tags: tags ? (typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags) : [],
    };

    if (req.file) postData.image = `/uploads/posts/${req.file.filename}`;

    const post = await Post.create(postData);
    await post.populate('author', 'username avatar bio');

    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/posts/:id
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar bio')
      .populate('comments.user', 'username avatar');
    if (!post) return res.status(404).json({ message: 'Post not found' });
    post.viewCount += 1;
    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route DELETE /api/posts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/posts/:id/like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const liked = post.likes.includes(req.user._id);
    const io = req.app.get('io');

    if (liked) {
      post.likes.pull(req.user._id);
    } else {
      post.likes.push(req.user._id);
      if (post.author.toString() !== req.user._id.toString()) {
        const notif = await Notification.create({
          recipient: post.author,
          sender: req.user._id,
          type: 'like',
          referenceId: post._id,
          referenceModel: 'Post',
          message: `${req.user.username} liked your post`,
        });
        if (io) io.to(post.author.toString()).emit('notification', notif);
      }
    }
    await post.save();
    res.json({ liked: !liked, likesCount: post.likes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/posts/:id/comment
router.post('/:id/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Comment text required' });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ user: req.user._id, text });
    await post.save();
    await post.populate('comments.user', 'username avatar');

    const io = req.app.get('io');
    if (post.author.toString() !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'comment',
        referenceId: post._id,
        referenceModel: 'Post',
        message: `${req.user.username} commented on your post`,
      });
      if (io) io.to(post.author.toString()).emit('notification', notif);
    }

    res.json(post.comments[post.comments.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/posts/:id/repost
router.post('/:id/repost', protect, async (req, res) => {
  try {
    const originalPost = await Post.findById(req.params.id);
    if (!originalPost) return res.status(404).json({ message: 'Post not found' });

    const alreadyReposted = originalPost.reposts.includes(req.user._id);
    if (alreadyReposted) return res.status(400).json({ message: 'Already reposted' });

    originalPost.reposts.push(req.user._id);
    await originalPost.save();

    const repost = await Post.create({
      author: req.user._id,
      text: originalPost.text,
      image: originalPost.image,
      tags: originalPost.tags,
      isRepost: true,
      originalPost: originalPost._id,
    });

    await repost.populate('author', 'username avatar');
    res.json(repost);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/posts/user/:userId
router.get('/user/:userId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ author: req.params.userId, isHidden: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar bio');

    const total = await Post.countDocuments({ author: req.params.userId, isHidden: false });
    res.json({ posts, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/posts/:id/report
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.reported.push({ user: req.user._id, reason });
    if (post.reported.length >= 5) post.isHidden = true;
    await post.save();
    res.json({ message: 'Reported successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
