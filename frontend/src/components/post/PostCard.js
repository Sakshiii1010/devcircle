import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { likePost, deletePost, commentOnPost, repost } from '../../store/slices/postsSlice';
import { format } from 'timeago.js';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import './PostCard.css';

export default function PostCard({ post }) {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  if (!post || !post.author) return null;

  const isLiked = post.likes?.some(id => id === user?._id || id?.toString() === user?._id?.toString());
  const isOwner = post.author._id === user?._id || post.author._id?.toString() === user?._id?.toString();

  const handleLike = () => {
    if (!user) return;
    dispatch(likePost(post._id));
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    dispatch(deletePost(post._id));
    toast.success('Post deleted');
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    await dispatch(commentOnPost({ id: post._id, text: commentText }));
    setCommentText('');
    setSubmittingComment(false);
  };

  const handleRepost = () => {
    dispatch(repost(post._id));
    toast.success('Reposted!');
  };

  const handleReport = async () => {
    const reason = window.prompt('Reason for reporting (optional):');
    if (reason === null) return;
    try {
      await api.post(`/posts/${post._id}/report`, { reason });
      toast.success('Reported successfully');
    } catch {
      toast.error('Failed to report');
    }
  };

  return (
    <div className={`post-card fade-in ${post.isRepost ? 'is-repost' : ''}`}>
      {post.isRepost && (
        <div className="repost-indicator">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="17 1 21 5 17 9"/>
            <path d="M3 11V9a4 4 0 014-4h14"/>
            <polyline points="7 23 3 19 7 15"/>
            <path d="M21 13v2a4 4 0 01-4 4H3"/>
          </svg>
          {post.author.username} reposted
        </div>
      )}

      <div className="post-header">
        <Link to={`/profile/${post.author.username}`} className="post-author">
          {post.author.avatar ? (
            <img src={post.author.avatar} alt={post.author.username} className="avatar" style={{ width: 40, height: 40 }} />
          ) : (
            <div className="avatar-placeholder" style={{ width: 40, height: 40, fontSize: 16 }}>
              {post.author.username?.[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <span className="author-name">{post.author.username}</span>
            <span className="post-time">{format(post.createdAt)}</span>
          </div>
        </Link>

        <div className="post-menu">
          {isOwner && (
            <button className="menu-btn danger" onClick={handleDelete} title="Delete">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
              </svg>
            </button>
          )}
          {!isOwner && (
            <button className="menu-btn" onClick={handleReport} title="Report">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                <line x1="4" y1="22" x2="4" y2="15"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="post-body">
        <p className="post-text">{post.text}</p>
        {post.image && <img src={post.image} alt="Post" className="post-image" />}
        {post.tags?.length > 0 && (
          <div className="post-tags">
            {post.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
          </div>
        )}
      </div>

      <div className="post-actions">
        <button className={`action-btn ${isLiked ? 'liked' : ''}`} onClick={handleLike}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
          </svg>
          <span>{post.likes?.length || 0}</span>
        </button>

        <button className={`action-btn ${showComments ? 'active' : ''}`} onClick={() => setShowComments(!showComments)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
          <span>{post.comments?.length || 0}</span>
        </button>

        <button className="action-btn" onClick={handleRepost}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="17 1 21 5 17 9"/>
            <path d="M3 11V9a4 4 0 014-4h14"/>
            <polyline points="7 23 3 19 7 15"/>
            <path d="M21 13v2a4 4 0 01-4 4H3"/>
          </svg>
          <span>{post.reposts?.length || 0}</span>
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          {post.comments?.map((comment, i) => (
            <div key={comment._id || i} className="comment">
              {comment.user?.avatar ? (
                <img src={comment.user.avatar} alt={comment.user.username} className="avatar" style={{ width: 28, height: 28 }} />
              ) : (
                <div className="avatar-placeholder" style={{ width: 28, height: 28, fontSize: 12 }}>
                  {comment.user?.username?.[0]?.toUpperCase()}
                </div>
              )}
              <div className="comment-body">
                <Link to={`/profile/${comment.user?.username}`} className="comment-author">{comment.user?.username}</Link>
                <span className="comment-text">{comment.text}</span>
                <span className="comment-time">{format(comment.createdAt)}</span>
              </div>
            </div>
          ))}

          {user && (
            <form className="comment-form" onSubmit={handleComment}>
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                disabled={submittingComment}
              />
              <button type="submit" disabled={submittingComment || !commentText.trim()} className="btn btn-primary" style={{ padding: '8px 14px' }}>
                {submittingComment ? '...' : 'Post'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
