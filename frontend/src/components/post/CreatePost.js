import React, { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createPost } from '../../store/slices/postsSlice';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import './CreatePost.css';

export default function CreatePost() {
  const dispatch = useDispatch();
  const { user, creating } = useSelector(s => ({ user: s.auth.user, creating: s.posts.creating }));
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const fileRef = useRef();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleImproveWithAI = async () => {
    if (!text.trim()) { toast.error('Write something first!'); return; }
    setAiLoading(true);
    setAiSuggestion(null);
    try {
      const res = await api.post('/ai/improve', { text, type: 'post' });
      setAiSuggestion(res.data);
    } catch {
      toast.error('AI improvement failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSuggestTags = async () => {
    if (!text.trim()) { toast.error('Write something first!'); return; }
    try {
      const res = await api.post('/ai/suggest-tags', { text });
      setTags(res.data.tags.join(', '));
      toast.success('Tags suggested!');
    } catch {
      toast.error('Tag suggestion failed');
    }
  };

  const handleApplySuggestion = () => {
    if (aiSuggestion) {
      setText(aiSuggestion.improved);
      if (aiSuggestion.tags?.length) setTags(aiSuggestion.tags.join(', '));
      setAiSuggestion(null);
      toast.success('Applied AI suggestion!');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) { toast.error('Post cannot be empty'); return; }

    const formData = new FormData();
    formData.append('text', text.trim());
    if (tags.trim()) formData.append('tags', tags.trim());
    if (image) formData.append('image', image);

    const result = await dispatch(createPost(formData));
    if (!result.error) {
      setText('');
      setTags('');
      setImage(null);
      setImagePreview(null);
      setAiSuggestion(null);
      toast.success('Post created!');
    } else {
      toast.error(result.payload || 'Failed to create post');
    }
  };

  return (
    <div className="create-post card">
      <div className="create-post-header">
        {user?.avatar ? (
          <img src={user.avatar} alt={user.username} className="avatar" style={{ width: 40, height: 40 }} />
        ) : (
          <div className="avatar-placeholder" style={{ width: 40, height: 40, fontSize: 16 }}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
        )}
        <form onSubmit={handleSubmit} className="create-post-form">
          <textarea
            className="post-input"
            placeholder="What's on your mind? Share code, ideas, questions..."
            value={text}
            onChange={e => setText(e.target.value)}
            rows={3}
            maxLength={2000}
          />

          {aiSuggestion && (
            <div className="ai-suggestion">
              <div className="ai-suggestion-header">
                <span>✨ AI Suggestion</span>
                {aiSuggestion.warning && <span className="ai-warning">⚠️ {aiSuggestion.warning}</span>}
              </div>
              <p className="ai-suggested-text">{aiSuggestion.improved}</p>
              {aiSuggestion.tags?.length > 0 && (
                <div className="ai-suggested-tags">
                  Suggested tags: {aiSuggestion.tags.map(t => <span key={t} className="tag" style={{ marginRight: 4 }}>#{t}</span>)}
                </div>
              )}
              <div className="ai-suggestion-actions">
                <button type="button" className="btn btn-primary" style={{ fontSize: 13, padding: '6px 14px' }} onClick={handleApplySuggestion}>Apply</button>
                <button type="button" className="btn btn-ghost" style={{ fontSize: 13, padding: '6px 14px' }} onClick={() => setAiSuggestion(null)}>Dismiss</button>
              </div>
            </div>
          )}

          <div className="create-post-tags">
            <input
              type="text"
              placeholder="Tags (comma-separated, e.g. react, mongodb)"
              value={tags}
              onChange={e => setTags(e.target.value)}
              className="tags-input"
            />
          </div>

          {imagePreview && (
            <div className="image-preview-wrap">
              <img src={imagePreview} alt="Preview" className="image-preview" />
              <button type="button" className="remove-image" onClick={() => { setImage(null); setImagePreview(null); }}>✕</button>
            </div>
          )}

          <div className="create-post-footer">
            <div className="post-tools">
              <button type="button" className="tool-btn" onClick={() => fileRef.current.click()} title="Add image">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                Photo
              </button>
              <button type="button" className="tool-btn ai-btn" onClick={handleImproveWithAI} disabled={aiLoading} title="Improve with AI">
                {aiLoading ? (
                  <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2z"/>
                  </svg>
                )}
                Improve with AI
              </button>
              <button type="button" className="tool-btn" onClick={handleSuggestTags} title="Auto-tag">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/>
                  <line x1="7" y1="7" x2="7.01" y2="7"/>
                </svg>
                Auto-tag
              </button>
            </div>
            <div className="post-submit-row">
              <span className="char-count">{text.length}/2000</span>
              <button type="submit" className="btn btn-primary" disabled={creating || !text.trim()}>
                {creating ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </form>
      </div>
      <input type="file" ref={fileRef} accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
    </div>
  );
}
