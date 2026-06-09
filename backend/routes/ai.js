const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// Lazy-load OpenAI to avoid crash if no key provided
const getOpenAI = () => {
  const OpenAI = require('openai');
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
};

// @route POST /api/ai/improve - Improve post/question text
router.post('/improve', protect, async (req, res) => {
  try {
    const { text, type } = req.body; // type: 'post' | 'question'
    if (!text) return res.status(400).json({ message: 'Text is required' });

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      // Demo fallback if no API key
      return res.json({
        improved: `[AI Suggestion] ${text.charAt(0).toUpperCase() + text.slice(1)}. Consider adding more context and specific details to make your ${type || 'content'} clearer and more helpful to others.`,
        tags: ['javascript', 'webdev', 'programming'],
        warning: null,
      });
    }

    const openai = getOpenAI();

    const systemPrompt = type === 'question'
      ? 'You are a helpful assistant for a developer community platform. Improve the question to be clearer, more specific, and include relevant technical details. Return JSON with fields: improved (string), tags (array of relevant tech tags, max 5), warning (string or null if question is fine).'
      : 'You are a helpful assistant for a developer community platform. Improve the post to be more engaging, clear and well-phrased. Return JSON with fields: improved (string), tags (array of relevant tech tags, max 5), warning (null).';

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Improve this ${type || 'post'}: "${text}"\n\nRespond ONLY with valid JSON.` },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const responseText = completion.choices[0].message.content.trim();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      result = { improved: responseText, tags: [], warning: null };
    }

    res.json(result);
  } catch (err) {
    console.error('OpenAI error:', err);
    res.status(500).json({ message: 'AI service error', error: err.message });
  }
});

// @route POST /api/ai/suggest-tags - Suggest tags for content
router.post('/suggest-tags', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Text is required' });

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      // Smart demo fallback
      const techKeywords = {
        javascript: ['js', 'javascript', 'node', 'react', 'vue', 'angular'],
        python: ['python', 'django', 'flask', 'fastapi', 'pandas'],
        mongodb: ['mongo', 'mongodb', 'nosql', 'database', 'db'],
        css: ['css', 'style', 'design', 'layout', 'flexbox', 'grid'],
        api: ['api', 'rest', 'graphql', 'endpoint', 'http'],
      };

      const lower = text.toLowerCase();
      const tags = Object.entries(techKeywords)
        .filter(([, keywords]) => keywords.some(k => lower.includes(k)))
        .map(([tag]) => tag)
        .slice(0, 5);

      return res.json({ tags: tags.length ? tags : ['webdev', 'programming'] });
    }

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a tag suggestion system for a developer community. Suggest 3-5 relevant technical tags. Return ONLY a JSON array of tag strings, lowercase, no spaces (use hyphens).',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 100,
      temperature: 0.3,
    });

    let tags;
    try {
      tags = JSON.parse(completion.choices[0].message.content.trim());
    } catch {
      tags = ['programming', 'webdev'];
    }

    res.json({ tags });
  } catch (err) {
    console.error('OpenAI error:', err);
    res.status(500).json({ message: 'AI service error' });
  }
});

// @route POST /api/ai/check-quality - Check if question is too vague
router.post('/check-quality', protect, async (req, res) => {
  try {
    const { title, body } = req.body;
    const text = `${title} ${body}`;

    if (text.length < 30) {
      return res.json({
        quality: 'poor',
        warning: 'Your question seems too short. Please add more details about what you tried and what error you got.',
      });
    }

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      const hasCode = text.includes('```') || text.includes('error') || text.includes('Error');
      return res.json({
        quality: hasCode ? 'good' : 'fair',
        warning: hasCode ? null : 'Consider adding code examples or error messages to make your question easier to answer.',
      });
    }

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Evaluate if this developer question is specific enough to be answered. Return JSON: { quality: "good"|"fair"|"poor", warning: string|null }. If quality is good, warning is null.',
        },
        { role: 'user', content: `Title: ${title}\nBody: ${body}` },
      ],
      max_tokens: 150,
      temperature: 0.3,
    });

    let result;
    try {
      result = JSON.parse(completion.choices[0].message.content.trim());
    } catch {
      result = { quality: 'fair', warning: null };
    }

    res.json(result);
  } catch (err) {
    console.error('OpenAI error:', err);
    res.status(500).json({ message: 'AI service error' });
  }
});

module.exports = router;
