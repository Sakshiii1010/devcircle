import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUserPosts } from '../store/slices/postsSlice';
import PostCard from '../components/post/PostCard';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './Page.css';
import './ProfilePage.css';

export default function ProfilePage() {
  const { username } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user: currentUser } = useSelector(s => s.auth);
  const { userPosts } = useSelector(s => s.posts);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [tab, setTab] = useState('posts');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/users/${username}`);
        setProfile(res.data);
        setFollowing(res.data.followers?.some(f => f._id === currentUser?._id || f === currentUser?._id));
        dispatch(fetchUserPosts({ userId: res.data._id }));
      } catch {
        toast.error('User not found');
        navigate('/feed');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [username, dispatch, currentUser?._id, navigate]);

  const handleFollow = async () => {
    if (!currentUser) { navigate('/login'); return; }
    setFollowLoading(true);
    try {
      const res = await api.post(`/users/${profile._id}/follow`);
      setFollowing(res.data.following);
      setProfile(p => ({
        ...p,
        followers: res.data.following
          ? [...(p.followers || []), currentUser]
          : (p.followers || []).filter(f => f._id !== currentUser._id),
      }));
    } catch {
      toast.error('Failed to follow/unfollow');
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!profile) return null;

  const isOwn = currentUser?._id === profile._id || currentUser?._id?.toString() === profile._id?.toString();

  return (
    <div className="page">
      <div className="profile-header card">
        <div className="profile-cover" />
        <div className="profile-info">
          <div className="profile-avatar-wrap">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.username} className="avatar profile-avatar" />
            ) : (
              <div className="avatar-placeholder profile-avatar" style={{ fontSize: 36 }}>
                {profile.username?.[0]?.toUpperCase()}
              </div>
            )}
            {profile.isOnline && <div className="profile-online-dot" />}
          </div>

          <div className="profile-details">
            <div className="profile-name-row">
              <h1 className="profile-username">@{profile.username}</h1>
              {isOwn ? (
                <Link to="/profile/edit" className="btn btn-ghost" style={{ fontSize: 13 }}>Edit Profile</Link>
              ) : (
                <button
                  className={`btn ${following ? 'btn-ghost' : 'btn-primary'}`}
                  onClick={handleFollow}
                  disabled={followLoading}
                  style={{ fontSize: 13 }}
                >
                  {followLoading ? '...' : following ? 'Unfollow' : 'Follow'}
                </button>
              )}
            </div>

            {profile.bio && <p className="profile-bio">{profile.bio}</p>}

            <div className="profile-stats">
              <div className="stat">
                <span className="stat-count">{profile.followers?.length || 0}</span>
                <span className="stat-label">Followers</span>
              </div>
              <div className="stat">
                <span className="stat-count">{profile.following?.length || 0}</span>
                <span className="stat-label">Following</span>
              </div>
              <div className="stat">
                <span className="stat-count">{userPosts.length}</span>
                <span className="stat-label">Posts</span>
              </div>
            </div>

            {profile.skills?.length > 0 && (
              <div className="profile-skills">
                {profile.skills.map(s => <span key={s} className="skill-badge">{s}</span>)}
              </div>
            )}

            <div className="profile-links">
              {profile.githubLink && (
                <a href={profile.githubLink} target="_blank" rel="noopener noreferrer" className="profile-link">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                  </svg>
                  GitHub
                </a>
              )}
              {profile.website && (
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="profile-link">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <globe />
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="2" y1="12" x2="22" y2="12"/>
                    <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
                  </svg>
                  Website
                </a>
              )}
              {!isOwn && currentUser && (
                <Link to={`/messages/${profile._id}`} className="profile-link">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                  </svg>
                  Message
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        <button className={`tab-btn ${tab === 'posts' ? 'active' : ''}`} onClick={() => setTab('posts')}>Posts</button>
      </div>

      {userPosts.length === 0 ? (
        <div className="empty-state">
          <h3>No posts yet</h3>
          {isOwn && <p>Create your first post!</p>}
        </div>
      ) : (
        userPosts.map(post => <PostCard key={post._id} post={post} />)
      )}
    </div>
  );
}
