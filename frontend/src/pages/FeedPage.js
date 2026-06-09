import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import InfiniteScroll from 'react-infinite-scroll-component';
import { fetchFeed } from '../store/slices/postsSlice';
import CreatePost from '../components/post/CreatePost';
import PostCard from '../components/post/PostCard';
import './Page.css';

export default function FeedPage() {
  const dispatch = useDispatch();
  const { feed, loading, feedPage, feedHasMore } = useSelector(s => s.posts);

  useEffect(() => {
    dispatch(fetchFeed({ page: 1 }));
  }, [dispatch]);

  const loadMore = () => {
    if (!loading && feedHasMore) {
      dispatch(fetchFeed({ page: feedPage + 1 }));
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Feed</h1>
        <p className="page-subtitle">Posts from people you follow</p>
      </div>

      <CreatePost />

      {loading && feed.length === 0 ? (
        <div className="loading"><div className="spinner" /></div>
      ) : feed.length === 0 ? (
        <div className="empty-state">
          <h3>Your feed is empty</h3>
          <p>Follow some developers to see their posts here, or check out <a href="/trending">Trending</a>.</p>
        </div>
      ) : (
        <InfiniteScroll
          dataLength={feed.length}
          next={loadMore}
          hasMore={feedHasMore}
          loader={<div className="loading"><div className="spinner" /></div>}
          endMessage={<p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px', fontSize: 14 }}>You've seen it all! 🎉</p>}
        >
          {feed.map(post => <PostCard key={post._id} post={post} />)}
        </InfiniteScroll>
      )}
    </div>
  );
}
