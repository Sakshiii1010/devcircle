import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import './Page.css';
import './AdminPage.css';

export default function AdminPage() {
  const { user } = useSelector(s => s.auth);
  const navigate = useNavigate();
  const [reportedPosts, setReportedPosts] = useState([]);
  const [reportedQuestions, setReportedQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'admin') { navigate('/feed'); return; }
    loadReported();
  }, [user, navigate]);

  const loadReported = async () => {
    setLoading(true);
    try {
      // For demo purposes, we'd need admin routes. Here we show placeholder.
      setReportedPosts([]);
      setReportedQuestions([]);
    } catch { toast.error('Failed to load admin data'); }
    finally { setLoading(false); }
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 8 }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          Admin Panel
        </h1>
      </div>

      <div className="admin-stats">
        <div className="admin-stat-card card">
          <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--red)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
              <line x1="4" y1="22" x2="4" y2="15"/>
            </svg>
          </div>
          <div>
            <span className="stat-number">{reportedPosts.length}</span>
            <span className="stat-label">Reported Posts</span>
          </div>
        </div>

        <div className="admin-stat-card card">
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--orange)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <div>
            <span className="stat-number">{reportedQuestions.length}</span>
            <span className="stat-label">Reported Questions</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 700 }}>Reported Content</h3>
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : reportedPosts.length === 0 && reportedQuestions.length === 0 ? (
          <div className="empty-state" style={{ padding: '30px 0' }}>
            <h3>No reported content</h3>
            <p>The community is behaving! 🎉</p>
          </div>
        ) : (
          <div>
            {/* Reported content would be listed here */}
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12, fontSize: 16, fontWeight: 700 }}>Admin Note</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          As an admin, you can delete any post or question, hide reported content, and manage the community.
          Content is automatically hidden after 5 reports.
        </p>
      </div>
    </div>
  );
}
