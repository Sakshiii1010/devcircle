import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getMe, logout } from './store/slices/authSlice';
import { addNotification } from './store/slices/notificationsSlice';
import { addIncomingMessage, updateOnlineStatus } from './store/slices/messagesSlice';
import { initSocket, disconnectSocket } from './utils/socket';

import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FeedPage from './pages/FeedPage';
import TrendingPage from './pages/TrendingPage';
import QuestionsPage from './pages/QuestionsPage';
import QuestionDetailPage from './pages/QuestionDetailPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import MessagesPage from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import SearchPage from './pages/SearchPage';
import AdminPage from './pages/AdminPage';

const PrivateRoute = ({ children }) => {
  const { token, initialized } = useSelector(s => s.auth);
  if (!initialized) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0a0f1e' }}>
      <div className="spinner" />
    </div>
  );
  return token ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { token, initialized } = useSelector(s => s.auth);
  if (!initialized) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0a0f1e' }}>
      <div className="spinner" />
    </div>
  );
  return token ? <Navigate to="/feed" replace /> : children;
};

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector(s => s.auth);

  // Initialize auth — fetch user if token exists
  useEffect(() => {
    if (token) {
      dispatch(getMe());
    }
  }, [dispatch, token]);

  // Socket.io setup
  useEffect(() => {
    if (user?._id) {
      const socket = initSocket(user._id);

      socket.on('notification', (notif) => {
        dispatch(addNotification(notif));
      });

      socket.on('new_message', (message) => {
        dispatch(addIncomingMessage({ message }));
      });

      socket.on('user_status', ({ userId, isOnline }) => {
        dispatch(updateOnlineStatus({ userId, isOnline }));
      });

      return () => disconnectSocket();
    }
  }, [user?._id, dispatch]);

  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="/feed" replace />} />
        <Route path="feed" element={<FeedPage />} />
        <Route path="trending" element={<TrendingPage />} />
        <Route path="questions" element={<QuestionsPage />} />
        <Route path="questions/:id" element={<QuestionDetailPage />} />
        <Route path="profile/edit" element={<EditProfilePage />} />
        <Route path="profile/:username" element={<ProfilePage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:userId" element={<MessagesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="admin" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/feed" replace />} />
    </Routes>
  );
}
