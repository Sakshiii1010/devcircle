import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchQuestions, createQuestion, fetchTrendingTags } from '../store/slices/questionsSlice';
import QuestionCard from '../components/question/QuestionCard';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './Page.css';
import './QuestionsPage.css';

export default function QuestionsPage() {
  const dispatch = useDispatch();
  const { list, loading, creating, trendingTags, pages, currentPage } = useSelector(s => s.questions);
  const { user } = useSelector(s => s.auth);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', tags: '' });
  const [activeTag, setActiveTag] = useState(null);
  const [sort, setSort] = useState('newest');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [qualityWarning, setQualityWarning] = useState(null);

  useEffect(() => {
    dispatch(fetchQuestions({ tag: activeTag, sort: sort === 'newest' ? null : sort }));
    dispatch(fetchTrendingTags());
  }, [dispatch, activeTag, sort]);

  const handleImproveWithAI = async () => {
    if (!form.body.trim()) { toast.error('Write your question first!'); return; }
    setAiLoading(true);
    try {
      const [improveRes, qualityRes] = await Promise.all([
        api.post('/ai/improve', { text: form.body, type: 'question' }),
        api.post('/ai/check-quality', { title: form.title, body: form.body }),
      ]);
      setAiSuggestion(improveRes.data);
      if (qualityRes.data.warning) setQualityWarning(qualityRes.data.warning);
      else setQualityWarning(null);
    } catch {
      toast.error('AI improvement failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSuggestTags = async () => {
    const text = `${form.title} ${form.body}`;
    if (!text.trim()) return;
    try {
      const res = await api.post('/ai/suggest-tags', { text });
      setForm(f => ({ ...f, tags: res.data.tags.join(', ') }));
      toast.success('Tags suggested!');
    } catch { toast.error('Tag suggestion failed'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) { toast.error('Title and body are required'); return; }

    const tagsArray = form.tags ? form.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [];
    const result = await dispatch(createQuestion({ title: form.title, body: form.body, tags: tagsArray }));

    if (!result.error) {
      setForm({ title: '', body: '', tags: '' });
      setShowForm(false);
      setAiSuggestion(null);
      setQualityWarning(null);
      toast.success('Question posted!');
    } else {
      toast.error(result.payload || 'Failed to post question');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Q&A</h1>
          <p className="page-subtitle">Ask questions, share knowledge</p>
        </div>
        {user && (
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ Ask Question'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="card question-form fade-in">
          <h3 style={{ marginBottom: 16, fontSize: 17, fontWeight: 700 }}>Ask a Question</h3>
          {qualityWarning && (
            <div className="quality-warning">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              {qualityWarning}
            </div>
          )}
          {aiSuggestion && (
            <div className="ai-suggestion-box">
              <div className="ai-suggestion-header-q">
                <span>✨ AI Improved Version</span>
                <button onClick={() => setAiSuggestion(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
              </div>
              <p>{aiSuggestion.improved}</p>
              {aiSuggestion.tags?.length > 0 && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                  Suggested tags: {aiSuggestion.tags.join(', ')}
                </p>
              )}
              <button className="btn btn-primary" style={{ fontSize: 13, padding: '6px 14px', marginTop: 8 }}
                onClick={() => {
                  setForm(f => ({ ...f, body: aiSuggestion.improved, tags: aiSuggestion.tags?.join(', ') || f.tags }));
                  setAiSuggestion(null);
                  toast.success('Applied!');
                }}>
                Apply Suggestion
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Title</label>
              <input type="text" placeholder="What's your question? Be specific." value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Details</label>
              <textarea placeholder="Describe your problem. Include what you've tried, error messages, and relevant code." value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} rows={6} required />
            </div>
            <div className="form-group">
              <label>Tags</label>
              <input type="text" placeholder="e.g. react, mongodb, express" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} style={{ fontFamily: 'var(--font-mono)' }} />
            </div>
            <div className="question-form-actions">
              <button type="button" className="btn btn-ghost" onClick={handleImproveWithAI} disabled={aiLoading}>
                {aiLoading ? '...' : '✨ Improve with AI'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleSuggestTags}>
                🏷 Suggest Tags
              </button>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Posting...' : 'Post Question'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Trending Tags */}
      {trendingTags.length > 0 && (
        <div className="trending-tags-bar">
          <button className={`tag ${!activeTag ? 'tag-active' : ''}`} onClick={() => setActiveTag(null)}>All</button>
          {trendingTags.slice(0, 12).map(t => (
            <button key={t._id} className={`tag ${activeTag === t._id ? 'tag-active' : ''}`} onClick={() => setActiveTag(activeTag === t._id ? null : t._id)}>
              #{t._id} <span style={{ opacity: 0.7, marginLeft: 4 }}>{t.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Sort */}
      <div className="sort-bar">
        {['newest', 'votes', 'answers'].map(s => (
          <button key={s} className={`sort-btn ${sort === s ? 'active' : ''}`} onClick={() => setSort(s)}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : list.length === 0 ? (
        <div className="empty-state">
          <h3>No questions yet</h3>
          <p>Be the first to ask!</p>
        </div>
      ) : (
        <>
          {list.map(q => <QuestionCard key={q._id} question={q} />)}
          {pages > 1 && (
            <div className="pagination">
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} className={`page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                  onClick={() => dispatch(fetchQuestions({ page: i + 1, tag: activeTag, sort: sort === 'newest' ? null : sort }))}>
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
