import React from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { voteQuestion, deleteQuestion } from '../../store/slices/questionsSlice';
import { format } from 'timeago.js';
import toast from 'react-hot-toast';
import './QuestionCard.css';

export default function QuestionCard({ question }) {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);

  if (!question || !question.author) return null;

  const isOwner = question.author._id === user?._id || question.author._id?.toString() === user?._id?.toString();
  const score = (question.upvotes?.length || 0) - (question.downvotes?.length || 0);
  const hasAccepted = question.answers?.some(a => a.isAccepted);

  const handleVote = (type) => {
    if (!user) return;
    dispatch(voteQuestion({ id: question._id, type }));
  };

  const handleDelete = () => {
    if (!window.confirm('Delete this question?')) return;
    dispatch(deleteQuestion(question._id));
    toast.success('Question deleted');
  };

  return (
    <div className="question-card card fade-in">
      <div className="question-votes">
        <button className="vote-btn up" onClick={() => handleVote('up')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="18 15 12 9 6 15"/>
          </svg>
        </button>
        <span className={`vote-score ${score > 0 ? 'positive' : score < 0 ? 'negative' : ''}`}>{score}</span>
        <button className="vote-btn down" onClick={() => handleVote('down')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
      </div>

      <div className="question-main">
        <div className="question-stats-row">
          <span className={`answer-count ${hasAccepted ? 'accepted' : question.answers?.length > 0 ? 'has-answers' : ''}`}>
            {hasAccepted && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            )}
            {question.answers?.length || 0} answer{question.answers?.length !== 1 ? 's' : ''}
          </span>
          <span className="view-count">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            {question.viewCount || 0}
          </span>
        </div>

        <Link to={`/questions/${question._id}`} className="question-title">
          {question.title}
        </Link>

        <p className="question-excerpt">{question.body?.slice(0, 150)}{question.body?.length > 150 ? '...' : ''}</p>

        <div className="question-footer">
          <div className="question-tags">
            {question.tags?.map(tag => <span key={tag} className="tag">#{tag}</span>)}
          </div>
          <div className="question-meta">
            {isOwner && (
              <button className="menu-btn danger" onClick={handleDelete}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                </svg>
              </button>
            )}
            <Link to={`/profile/${question.author.username}`} className="question-author">
              {question.author.avatar ? (
                <img src={question.author.avatar} alt={question.author.username} className="avatar" style={{ width: 20, height: 20 }} />
              ) : (
                <div className="avatar-placeholder" style={{ width: 20, height: 20, fontSize: 10 }}>
                  {question.author.username?.[0]?.toUpperCase()}
                </div>
              )}
              <span>{question.author.username}</span>
            </Link>
            <span className="question-time">{format(question.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
