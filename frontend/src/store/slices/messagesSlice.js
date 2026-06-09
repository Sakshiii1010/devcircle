import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchConversations = createAsyncThunk('messages/fetchConversations', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/messages/conversations');
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchMessages = createAsyncThunk('messages/fetchMessages', async (userId, { rejectWithValue }) => {
  try {
    const res = await api.get(`/messages/${userId}`);
    return { userId, messages: res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const sendMessage = createAsyncThunk('messages/send', async ({ userId, text }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/messages/${userId}`, { text });
    return { userId, message: res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchUnreadCount = createAsyncThunk('messages/unreadCount', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/messages/unread/count');
    return res.data.count;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const messagesSlice = createSlice({
  name: 'messages',
  initialState: {
    conversations: [],
    messages: {},
    unreadCount: 0,
    loading: false,
    activeConversation: null,
  },
  reducers: {
    setActiveConversation: (state, action) => { state.activeConversation = action.payload; },
    addIncomingMessage: (state, action) => {
      const { message } = action.payload;
      const otherId = message.sender._id;
      if (!state.messages[otherId]) state.messages[otherId] = [];
      state.messages[otherId].push(message);
      state.unreadCount += 1;
    },
    updateOnlineStatus: (state, action) => {
      const { userId, isOnline } = action.payload;
      state.conversations = state.conversations.map(c => {
        const lastMsg = c.lastMessage;
        if (lastMsg?.sender?._id === userId) lastMsg.sender.isOnline = isOnline;
        if (lastMsg?.receiver?._id === userId) lastMsg.receiver.isOnline = isOnline;
        return c;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversations = action.payload;
      })
      .addCase(fetchMessages.pending, (state) => { state.loading = true; })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        state.messages[action.payload.userId] = action.payload.messages;
      })
      .addCase(fetchMessages.rejected, (state) => { state.loading = false; })
      .addCase(sendMessage.fulfilled, (state, action) => {
        const { userId, message } = action.payload;
        if (!state.messages[userId]) state.messages[userId] = [];
        state.messages[userId].push(message);
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      });
  },
});

export const { setActiveConversation, addIncomingMessage, updateOnlineStatus } = messagesSlice.actions;
export default messagesSlice.reducer;
