import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import PostCard from '../components/post/PostCard';
import QuestionCard from '../components/question/QuestionCard';
import './Page.css';
import './SearchPage.css';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState({ users: [], posts: [], questions: [] });
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) { setQuery(q); doSearch(q); }
  }, []);

  const doSearch = async (q) => {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await api.get(`/search?q=${encodeURIComponent(q)}`);
      setResults(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ q: query });
    doSearch(query);
  };

  const totalResults = (results.users?.length || 0) + (results.posts?.length || 0) + (results.questions?.length || 0);

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Search</h1>
      </div>

      <form onSubmit={handleSubmit} className="search-form card">
        <div className="search-input-wrap">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="search-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Search users, posts, questions..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="search-input"
            autoFocus
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !query.trim()}>
            {loading ? '...' : 'Search'}
          </button>
        </div>
      </form>

      {totalResults > 0 && (
        <div className="search-tabs">
          {['all', 'users', 'posts', 'questions'].map(t => (
            <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
              {t !== 'all' && <span className="tab-count">{results[t]?.length || 0}</span>}
            </button>
          ))}
        </div>
      )}

      {loading && <div className="loading"><div className="spinner" /></div>}

      {!loading && searchParams.get('q') && totalResults === 0 && (
        <div className="empty-state">
          <h3>No results for "{searchParams.get('q')}"</h3>
          <p>Try a different search term</p>
        </div>
      )}

      {/* Users */}
      {(tab === 'all' || tab === 'users') && results.users?.length > 0 && (
        <div className="search-section">
          {tab === 'all' && <h3 className="section-heading">Users</h3>}
          <div className="users-grid">
            {results.users.map(u => (
              <Link key={u._id} to={`/profile/${u.username}`} className="user-result card">
                {u.avatar
                  ? <img src={u.avatar} alt={u.username} className="avatar" style={{ width: 48, height: 48 }} />
                  : <div className="avatar-placeholder" style={{ width: 48, height: 48, fontSize: 20 }}>{u.username?.[0]?.toUpperCase()}</div>
                }
                <div className="user-result-info">
                  <span className="user-result-name">@{u.username}</span>
                  {u.bio && <span className="user-result-bio">{u.bio.slice(0, 60)}{u.bio.length > 60 ? '...' : ''}</span>}
                  {u.skills?.length > 0 && (
                    <div className="user-result-skills">
                      {u.skills.slice(0, 3).map(s => <span key={s} className="skill-badge-sm">{s}</span>)}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Posts */}
      {(tab === 'all' || tab === 'posts') && results.posts?.length > 0 && (
        <div className="search-section">
          {tab === 'all' && <h3 className="section-heading">Posts</h3>}
          {results.posts.map(post => <PostCard key={post._id} post={post} />)}
        </div>
      )}

      {/* Questions */}
      {(tab === 'all' || tab === 'questions') && results.questions?.length > 0 && (
        <div className="search-section">
          {tab === 'all' && <h3 className="section-heading">Questions</h3>}
          {results.questions.map(q => <QuestionCard key={q._id} question={q} />)}
        </div>
      )}
    </div>
  );
}
