import React, { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile } from '../store/slices/authSlice';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import './Page.css';

export default function EditProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading } = useSelector(s => s.auth);
  const [form, setForm] = useState({
    username: user?.username || '',
    bio: user?.bio || '',
    skills: user?.skills?.join(', ') || '',
    githubLink: user?.githubLink || '',
    website: user?.website || '',
  });
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null);
  const [avatarFile, setAvatarFile] = useState(null);
  const fileRef = useRef();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => formData.append(k, v));
    if (avatarFile) formData.append('avatar', avatarFile);

    const result = await dispatch(updateProfile(formData));
    if (!result.error) {
      toast.success('Profile updated!');
      navigate(`/profile/${result.payload.username}`);
    } else {
      toast.error(result.payload || 'Update failed');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Edit Profile</h1>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        <form onSubmit={handleSubmit}>
          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => fileRef.current.click()}>
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="avatar" style={{ width: 80, height: 80 }} />
              ) : (
                <div className="avatar-placeholder" style={{ width: 80, height: 80, fontSize: 32 }}>
                  {user?.username?.[0]?.toUpperCase()}
                </div>
              )}
              <div style={{
                position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)',
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                opacity: 0, transition: '0.15s',
              }}
                onMouseEnter={e => e.currentTarget.style.opacity = 1}
                onMouseLeave={e => e.currentTarget.style.opacity = 0}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </div>
            </div>
            <div>
              <p style={{ fontWeight: 700, marginBottom: 4 }}>Profile Photo</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Click to change. Max 5MB.</p>
            </div>
          </div>
          <input type="file" ref={fileRef} accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />

          <div className="form-group">
            <label>Username</label>
            <input type="text" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} minLength={3} maxLength={30} required />
          </div>

          <div className="form-group">
            <label>Bio</label>
            <textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} maxLength={300} rows={3} placeholder="Tell the world about yourself..." />
          </div>

          <div className="form-group">
            <label>Skills (comma-separated)</label>
            <input type="text" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} placeholder="React, Node.js, Python, MongoDB..." style={{ fontFamily: 'var(--font-mono)' }} />
          </div>

          <div className="form-group">
            <label>GitHub Link</label>
            <input type="url" value={form.githubLink} onChange={e => setForm({ ...form, githubLink: e.target.value })} placeholder="https://github.com/yourusername" />
          </div>

          <div className="form-group">
            <label>Website</label>
            <input type="url" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://yourwebsite.com" />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
