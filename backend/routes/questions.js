const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

// @route GET /api/questions
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;
    const { tag, sort } = req.query;

    const query = { isHidden: false };
    if (tag) query.tags = tag;

    let sortObj = { createdAt: -1 };
    if (sort === 'votes') sortObj = { upvotes: -1 };
    if (sort === 'answers') sortObj = { answers: -1 };

    const questions = await Question.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar');

    const total = await Question.countDocuments(query);
    res.json({ questions, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions
router.post('/', protect, async (req, res) => {
  try {
    const { title, body, tags } = req.body;
    if (!title || !body) return res.status(400).json({ message: 'Title and body required' });

    const question = await Question.create({
      author: req.user._id,
      title,
      body,
      tags: tags ? tags.map(t => t.toLowerCase().trim()) : [],
    });
    await question.populate('author', 'username avatar');
    res.status(201).json(question);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/questions/trending-tags
router.get('/trending-tags', async (req, res) => {
  try {
    const tags = await Question.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]);
    res.json(tags);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route GET /api/questions/:id
router.get('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('author', 'username avatar bio')
      .populate('answers.author', 'username avatar');
    if (!question) return res.status(404).json({ message: 'Question not found' });
    question.viewCount += 1;
    await question.save();
    res.json(question);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route DELETE /api/questions/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });
    if (question.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await question.deleteOne();
    res.json({ message: 'Question deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions/:id/vote
router.post('/:id/vote', protect, async (req, res) => {
  try {
    const { type } = req.body; // 'up' or 'down'
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    if (type === 'up') {
      question.downvotes.pull(req.user._id);
      if (question.upvotes.includes(req.user._id)) {
        question.upvotes.pull(req.user._id);
      } else {
        question.upvotes.push(req.user._id);
      }
    } else {
      question.upvotes.pull(req.user._id);
      if (question.downvotes.includes(req.user._id)) {
        question.downvotes.pull(req.user._id);
      } else {
        question.downvotes.push(req.user._id);
      }
    }

    await question.save();
    res.json({ upvotes: question.upvotes.length, downvotes: question.downvotes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions/:id/answers
router.post('/:id/answers', protect, async (req, res) => {
  try {
    const { body } = req.body;
    if (!body) return res.status(400).json({ message: 'Answer body required' });

    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    question.answers.push({ author: req.user._id, body });
    await question.save();
    await question.populate('answers.author', 'username avatar');

    const io = req.app.get('io');
    if (question.author.toString() !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: question.author,
        sender: req.user._id,
        type: 'answer',
        referenceId: question._id,
        referenceModel: 'Question',
        message: `${req.user.username} answered your question`,
      });
      if (io) io.to(question.author.toString()).emit('notification', notif);
    }

    const newAnswer = question.answers[question.answers.length - 1];
    res.status(201).json(newAnswer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions/:id/answers/:answerId/vote
router.post('/:id/answers/:answerId/vote', protect, async (req, res) => {
  try {
    const { type } = req.body;
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    const answer = question.answers.id(req.params.answerId);
    if (!answer) return res.status(404).json({ message: 'Answer not found' });

    if (type === 'up') {
      answer.downvotes.pull(req.user._id);
      if (answer.upvotes.includes(req.user._id)) answer.upvotes.pull(req.user._id);
      else answer.upvotes.push(req.user._id);
    } else {
      answer.upvotes.pull(req.user._id);
      if (answer.downvotes.includes(req.user._id)) answer.downvotes.pull(req.user._id);
      else answer.downvotes.push(req.user._id);
    }

    await question.save();
    res.json({ upvotes: answer.upvotes.length, downvotes: answer.downvotes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions/:id/answers/:answerId/accept
router.post('/:id/answers/:answerId/accept', protect, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    if (question.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only question author can accept answers' });
    }

    // Toggle: if already accepted, unaccept
    question.answers.forEach(a => {
      a.isAccepted = a._id.toString() === req.params.answerId
        ? !a.isAccepted
        : false;
    });

    question.acceptedAnswer = question.answers.find(a => a.isAccepted)?._id || null;
    await question.save();

    const io = req.app.get('io');
    const acceptedAnswer = question.answers.id(req.params.answerId);
    if (acceptedAnswer && acceptedAnswer.isAccepted) {
      const notif = await Notification.create({
        recipient: acceptedAnswer.author,
        sender: req.user._id,
        type: 'accepted_answer',
        referenceId: question._id,
        referenceModel: 'Question',
        message: `Your answer was accepted!`,
      });
      if (io) io.to(acceptedAnswer.author.toString()).emit('notification', notif);
    }

    res.json({ message: 'Answer acceptance toggled', question });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route POST /api/questions/:id/report
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });

    question.reported.push({ user: req.user._id, reason });
    if (question.reported.length >= 5) question.isHidden = true;
    await question.save();
    res.json({ message: 'Reported successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
