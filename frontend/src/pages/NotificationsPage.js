import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchNotifications, markAllRead } from '../store/slices/notificationsSlice';
import { format } from 'timeago.js';
import './Page.css';
import './NotificationsPage.css';

const NotifIcon = ({ type }) => {
  const icons = {
    like: { icon: '❤️', color: '#ef4444' },
    comment: { icon: '💬', color: '#3b82f6' },
    follow: { icon: '👤', color: '#8b5cf6' },
    answer: { icon: '✅', color: '#10b981' },
    mention: { icon: '@', color: '#f59e0b' },
    repost: { icon: '🔁', color: '#6b7280' },
    accepted_answer: { icon: '🏆', color: '#f59e0b' },
  };
  const n = icons[type] || { icon: '🔔', color: '#94a3b8' };
  return <span className="notif-icon" style={{ '--notif-color': n.color }}>{n.icon}</span>;
};

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { list, unreadCount, loading } = useSelector(s => s.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleMarkAllRead = () => dispatch(markAllRead());

  if (loading && list.length === 0) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          {unreadCount > 0 && <p className="page-subtitle">{unreadCount} unread</p>}
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-ghost" onClick={handleMarkAllRead} style={{ fontSize: 13 }}>
            Mark all read
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <h3>No notifications</h3>
          <p>When someone likes, comments, or follows you, it'll show here.</p>
        </div>
      ) : (
        <div className="notif-list">
          {list.map(notif => (
            <div key={notif._id} className={`notif-item card ${!notif.isRead ? 'unread' : ''}`}>
              <NotifIcon type={notif.type} />
              <div className="notif-content">
                {notif.sender && (
                  <Link to={`/profile/${notif.sender.username}`} className="notif-sender">
                    {notif.sender.avatar
                      ? <img src={notif.sender.avatar} alt="" className="avatar" style={{ width: 24, height: 24 }} />
                      : <div className="avatar-placeholder" style={{ width: 24, height: 24, fontSize: 10 }}>{notif.sender.username?.[0]?.toUpperCase()}</div>
                    }
                  </Link>
                )}
                <div className="notif-text">
                  <p className="notif-message">{notif.message}</p>
                  <span className="notif-time">{format(notif.createdAt)}</span>
                </div>
              </div>
              {!notif.isRead && <span className="unread-dot" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
