const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

// Setup multer for avatar upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/avatars';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `avatar-${req.user._id}-${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  },
});

// @route GET /api/users/:username - Public profile
router.get('/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password')
      .populate('followers', 'username avatar')
      .populate('following', 'username avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route PUT /api/users/profile - Edit own profile
router.put('/profile/edit', protect, upload.single('avatar'), async (req, res) => {
  try {
    const { bio, skills, githubLink, website, username } = req.body;
    const updateData = {};

    if (bio !== undefined) updateData.bio = bio;
    if (githubLink !== undefined) updateData.githubLink = githubLink;
    if (website !== undefined) updateData.website = website;

    if (skills) {
      updateData.skills = typeof skills === 'string'
        ? skills.split(',').map(s => s.trim()).filter(Boolean)
        : skills;
    }

    if (username && username !== req.user.username) {
      const exists = await User.findOne({ username });
      if (exists) return res.status(400).json({ message: 'Username taken' });
      updateData.username = username;
    }

    if (req.file) {
      updateData.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true })
      .select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "Can't follow yourself" });
    }

    const userToFollow = await User.findById(req.params.id);
    if (!userToFollow) return res.status(404).json({ message: 'User not found' });

    const isFollowing = userToFollow.followers.includes(req.user._id);
    const io = req.app.get('io');

    if (isFollowing) {
      // Unfollow
      await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user._id } });
      await User.findByIdAndUpdate(req.user._id, { $pull: { following: req.params.id } });
      res.json({ following: false, message: 'Unfollowed' });
    } else {
      // Follow
      await User.findByIdAndUpdate(req.params.id, { $addToSet: { followers: req.user._id } });
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: req.params.id } });

      // Create notification
      const notif = await Notification.create({
        recipient: req.params.id,
        sender: req.user._id,
        type: 'follow',
        referenceId: req.user._id,
        referenceModel: 'User',
        message: `${req.user.username} started following you`,
      });

      if (io) {
        io.to(req.params.id).emit('notification', notif);
      }

      res.json({ following: true, message: 'Followed' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/users - Search users
router.get('/', async (req, res) => {
  try {
    const { q } = req.query;
    const query = q
      ? { $or: [
          { username: { $regex: q, $options: 'i' } },
          { bio: { $regex: q, $options: 'i' } },
          { skills: { $elemMatch: { $regex: q, $options: 'i' } } },
        ]}
      : {};

    const users = await User.find(query).select('-password').limit(20);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
