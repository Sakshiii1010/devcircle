import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchConversations, fetchMessages, sendMessage } from '../store/slices/messagesSlice';
import { format } from 'timeago.js';
import { getSocket } from '../utils/socket';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './Page.css';
import './MessagesPage.css';

export default function MessagesPage() {
  const { userId: paramUserId } = useParams();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const { conversations, messages } = useSelector(s => s.messages);

  const [activeUserId, setActiveUserId] = useState(paramUserId || null);
  const [activeUser, setActiveUser] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeout = useRef(null);

  const currentMessages = activeUserId ? (messages[activeUserId] || []) : [];

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  useEffect(() => {
    if (activeUserId) {
      dispatch(fetchMessages(activeUserId));
      // Load user info
      api.get(`/users/${activeUserId}`).then(res => setActiveUser(res.data)).catch(() => {});
    }
  }, [activeUserId, dispatch]);

  useEffect(() => {
    if (paramUserId) setActiveUserId(paramUserId);
  }, [paramUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages]);

  // Socket typing
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !activeUserId) return;

    const conversationId = [user._id, activeUserId].sort().join('_');
    socket.join && socket.emit('join_conversation', conversationId);

    socket.on('user_typing', ({ userId }) => {
      if (userId !== user._id) setOtherTyping(true);
    });

    socket.on('user_stop_typing', ({ userId }) => {
      if (userId !== user._id) setOtherTyping(false);
    });

    return () => {
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, [activeUserId, user._id]);

  const handleTyping = () => {
    const socket = getSocket();
    if (!socket || !activeUserId) return;
    const conversationId = [user._id, activeUserId].sort().join('_');
    if (!typing) {
      setTyping(true);
      socket.emit('typing', { conversationId, userId: user._id, username: user.username });
    }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      setTyping(false);
      socket.emit('stop_typing', { conversationId, userId: user._id });
    }, 2000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeUserId) return;
    setSending(true);
    const result = await dispatch(sendMessage({ userId: activeUserId, text: text.trim() }));
    if (!result.error) setText('');
    else toast.error('Failed to send message');
    setSending(false);
  };

  const getOtherUser = (conv) => {
    const lastMsg = conv.lastMessage;
    if (!lastMsg) return null;
    return lastMsg.sender?._id === user._id ? lastMsg.receiver : lastMsg.sender;
  };

  return (
    <div className="messages-layout">
      {/* Conversations sidebar */}
      <div className="conversations-list">
        <div className="conv-header">
          <h2>Messages</h2>
        </div>
        {conversations.length === 0 ? (
          <div className="conv-empty">
            <p>No conversations yet</p>
            <p>Find users and start chatting!</p>
          </div>
        ) : (
          conversations.map(conv => {
            const other = getOtherUser(conv);
            if (!other) return null;
            return (
              <div
                key={conv._id}
                className={`conv-item ${activeUserId === other._id ? 'active' : ''}`}
                onClick={() => setActiveUserId(other._id)}
              >
                <div style={{ position: 'relative' }}>
                  {other.avatar ? (
                    <img src={other.avatar} alt={other.username} className="avatar" style={{ width: 42, height: 42 }} />
                  ) : (
                    <div className="avatar-placeholder" style={{ width: 42, height: 42, fontSize: 16 }}>
                      {other.username?.[0]?.toUpperCase()}
                    </div>
                  )}
                  {other.isOnline && <div className="conv-online" />}
                </div>
                <div className="conv-info">
                  <span className="conv-username">{other.username}</span>
                  <span className="conv-preview">{conv.lastMessage?.text?.slice(0, 40)}{conv.lastMessage?.text?.length > 40 ? '...' : ''}</span>
                </div>
                {conv.unreadCount > 0 && (
                  <span className="conv-unread">{conv.unreadCount}</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Chat area */}
      <div className="chat-area">
        {activeUserId && activeUser ? (
          <>
            <div className="chat-header">
              <Link to={`/profile/${activeUser.username}`} className="chat-user-info">
                {activeUser.avatar ? (
                  <img src={activeUser.avatar} alt={activeUser.username} className="avatar" style={{ width: 36, height: 36 }} />
                ) : (
                  <div className="avatar-placeholder" style={{ width: 36, height: 36, fontSize: 14 }}>
                    {activeUser.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <span className="chat-username">@{activeUser.username}</span>
                  <span className={`chat-status ${activeUser.isOnline ? 'online' : ''}`}>
                    {activeUser.isOnline ? '● Online' : 'Offline'}
                  </span>
                </div>
              </Link>
            </div>

            <div className="chat-messages">
              {currentMessages.map((msg, i) => {
                const isMine = msg.sender?._id === user._id || msg.sender === user._id;
                return (
                  <div key={msg._id || i} className={`message ${isMine ? 'mine' : 'theirs'}`}>
                    <div className="message-bubble">{msg.text}</div>
                    <span className="message-time">{format(msg.createdAt)}</span>
                  </div>
                );
              })}
              {otherTyping && (
                <div className="message theirs">
                  <div className="message-bubble typing-indicator">
                    <span /><span /><span />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-form" onSubmit={handleSend}>
              <input
                type="text"
                placeholder={`Message @${activeUser.username}...`}
                value={text}
                onChange={e => { setText(e.target.value); handleTyping(); }}
                disabled={sending}
                autoComplete="off"
              />
              <button type="submit" className="btn btn-primary" disabled={!text.trim() || sending}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="22" y1="2" x2="11" y2="13"/>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              </button>
            </form>
          </>
        ) : (
          <div className="chat-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <h3>Select a conversation</h3>
            <p>or search for a developer to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
