const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Post = require('../models/Post');
const Question = require('../models/Question');

// @route GET /api/search?q=query
router.get('/', async (req, res) => {
  try {
    const { q, type } = req.query;
    if (!q) return res.status(400).json({ message: 'Search query required' });

    const regex = { $regex: q, $options: 'i' };

    const results = {};

    if (!type || type === 'users') {
      results.users = await User.find({
        $or: [{ username: regex }, { bio: regex }, { skills: regex }],
      }).select('username avatar bio skills').limit(10);
    }

    if (!type || type === 'posts') {
      results.posts = await Post.find({
        $or: [{ text: regex }],
        isHidden: false,
      })
        .populate('author', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(10);
    }

    if (!type || type === 'questions') {
      results.questions = await Question.find({
        $or: [{ title: regex }, { body: regex }, { tags: regex }],
        isHidden: false,
      })
        .populate('author', 'username avatar')
        .sort({ createdAt: -1 })
        .limit(10);
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
