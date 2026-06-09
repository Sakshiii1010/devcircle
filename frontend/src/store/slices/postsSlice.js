import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchFeed = createAsyncThunk('posts/fetchFeed', async ({ page = 1 } = {}, { rejectWithValue }) => {
  try {
    const res = await api.get(`/posts/feed?page=${page}&limit=10`);
    return { ...res.data, page };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch feed');
  }
});

export const fetchTrending = createAsyncThunk('posts/fetchTrending', async ({ page = 1 } = {}, { rejectWithValue }) => {
  try {
    const res = await api.get(`/posts/trending?page=${page}`);
    return { ...res.data, page };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const createPost = createAsyncThunk('posts/createPost', async (formData, { rejectWithValue }) => {
  try {
    const res = await api.post('/posts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to create post');
  }
});

export const deletePost = createAsyncThunk('posts/deletePost', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/posts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const likePost = createAsyncThunk('posts/likePost', async (id, { rejectWithValue }) => {
  try {
    const res = await api.post(`/posts/${id}/like`);
    return { id, ...res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const commentOnPost = createAsyncThunk('posts/commentOnPost', async ({ id, text }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/posts/${id}/comment`, { text });
    return { id, comment: res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const repost = createAsyncThunk('posts/repost', async (id, { rejectWithValue }) => {
  try {
    const res = await api.post(`/posts/${id}/repost`);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchUserPosts = createAsyncThunk('posts/fetchUserPosts', async ({ userId, page = 1 }, { rejectWithValue }) => {
  try {
    const res = await api.get(`/posts/user/${userId}?page=${page}`);
    return { ...res.data, page };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const postsSlice = createSlice({
  name: 'posts',
  initialState: {
    feed: [],
    trending: [],
    userPosts: [],
    loading: false,
    creating: false,
    error: null,
    feedPage: 1,
    feedHasMore: true,
    trendingPage: 1,
    trendingHasMore: true,
  },
  reducers: {
    clearFeed: (state) => { state.feed = []; state.feedPage = 1; state.feedHasMore = true; },
    clearUserPosts: (state) => { state.userPosts = []; },
    addPostToFeed: (state, action) => { state.feed.unshift(action.payload); },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state) => { state.loading = true; })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.page === 1) {
          state.feed = action.payload.posts;
        } else {
          state.feed = [...state.feed, ...action.payload.posts];
        }
        state.feedPage = action.payload.page;
        state.feedHasMore = action.payload.page < action.payload.pages;
      })
      .addCase(fetchFeed.rejected, (state) => { state.loading = false; })
      .addCase(fetchTrending.fulfilled, (state, action) => {
        if (action.payload.page === 1) state.trending = action.payload.posts;
        else state.trending = [...state.trending, ...action.payload.posts];
        state.trendingPage = action.payload.page;
      })
      .addCase(createPost.pending, (state) => { state.creating = true; })
      .addCase(createPost.fulfilled, (state, action) => {
        state.creating = false;
        state.feed.unshift(action.payload);
      })
      .addCase(createPost.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload;
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.feed = state.feed.filter(p => p._id !== action.payload);
        state.trending = state.trending.filter(p => p._id !== action.payload);
        state.userPosts = state.userPosts.filter(p => p._id !== action.payload);
      })
      .addCase(likePost.fulfilled, (state, action) => {
        const updatePost = (posts) => posts.map(p => {
          if (p._id === action.payload.id) {
            return { ...p, likes: action.payload.liked
              ? [...p.likes, 'me']
              : p.likes.slice(0, -1) };
          }
          return p;
        });
        state.feed = updatePost(state.feed);
        state.trending = updatePost(state.trending);
        state.userPosts = updatePost(state.userPosts);
      })
      .addCase(commentOnPost.fulfilled, (state, action) => {
        const updatePost = (posts) => posts.map(p => {
          if (p._id === action.payload.id) {
            return { ...p, comments: [...p.comments, action.payload.comment] };
          }
          return p;
        });
        state.feed = updatePost(state.feed);
        state.trending = updatePost(state.trending);
        state.userPosts = updatePost(state.userPosts);
      })
      .addCase(repost.fulfilled, (state, action) => {
        state.feed.unshift(action.payload);
      })
      .addCase(fetchUserPosts.fulfilled, (state, action) => {
        if (action.payload.page === 1) state.userPosts = action.payload.posts;
        else state.userPosts = [...state.userPosts, ...action.payload.posts];
      });
  },
});

export const { clearFeed, clearUserPosts, addPostToFeed } = postsSlice.actions;
export default postsSlice.reducer;
