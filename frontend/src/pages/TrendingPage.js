import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTrending } from '../store/slices/postsSlice';
import PostCard from '../components/post/PostCard';
import './Page.css';

export default function TrendingPage() {
  const dispatch = useDispatch();
  const { trending, loading } = useSelector(s => s.posts);

  useEffect(() => {
    dispatch(fetchTrending({ page: 1 }));
  }, [dispatch]);

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 8 }}>
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
            <polyline points="17 6 23 6 23 12"/>
          </svg>
          Trending
        </h1>
        <p className="page-subtitle">Most liked and discussed posts right now</p>
      </div>

      {loading && trending.length === 0 ? (
        <div className="loading"><div className="spinner" /></div>
      ) : trending.length === 0 ? (
        <div className="empty-state">
          <h3>Nothing trending yet</h3>
          <p>Be the first to start a conversation!</p>
        </div>
      ) : (
        trending.map(post => <PostCard key={post._id} post={post} />)
      )}
    </div>
  );
}
