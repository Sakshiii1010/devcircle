import { io } from 'socket.io-client';

let socket = null;

export const initSocket = (userId) => {
  const SERVER_URL = process.env.REACT_APP_SOCKET_URL || window.location.origin.replace('3000', '5000');
  
  socket = io(SERVER_URL, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket connected');
    socket.emit('user_online', userId);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Socket disconnected');
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
