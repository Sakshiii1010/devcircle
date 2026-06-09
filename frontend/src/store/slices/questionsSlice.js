import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchQuestions = createAsyncThunk('questions/fetchAll', async ({ page = 1, tag, sort } = {}, { rejectWithValue }) => {
  try {
    const params = new URLSearchParams({ page, ...(tag && { tag }), ...(sort && { sort }) });
    const res = await api.get(`/questions?${params}`);
    return { ...res.data, page };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchQuestion = createAsyncThunk('questions/fetchOne', async (id, { rejectWithValue }) => {
  try {
    const res = await api.get(`/questions/${id}`);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const createQuestion = createAsyncThunk('questions/create', async (data, { rejectWithValue }) => {
  try {
    const res = await api.post('/questions', data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const deleteQuestion = createAsyncThunk('questions/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/questions/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const voteQuestion = createAsyncThunk('questions/vote', async ({ id, type }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/questions/${id}/vote`, { type });
    return { id, ...res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const postAnswer = createAsyncThunk('questions/postAnswer', async ({ id, body }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/questions/${id}/answers`, { body });
    return { questionId: id, answer: res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const voteAnswer = createAsyncThunk('questions/voteAnswer', async ({ questionId, answerId, type }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/questions/${questionId}/answers/${answerId}/vote`, { type });
    return { questionId, answerId, ...res.data };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const acceptAnswer = createAsyncThunk('questions/acceptAnswer', async ({ questionId, answerId }, { rejectWithValue }) => {
  try {
    const res = await api.post(`/questions/${questionId}/answers/${answerId}/accept`);
    return res.data.question;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchTrendingTags = createAsyncThunk('questions/trendingTags', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/questions/trending-tags');
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const questionsSlice = createSlice({
  name: 'questions',
  initialState: {
    list: [],
    currentQuestion: null,
    trendingTags: [],
    loading: false,
    creating: false,
    error: null,
    total: 0,
    pages: 1,
    currentPage: 1,
  },
  reducers: {
    clearCurrentQuestion: (state) => { state.currentQuestion = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchQuestions.pending, (state) => { state.loading = true; })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.questions;
        state.total = action.payload.total;
        state.pages = action.payload.pages;
        state.currentPage = action.payload.page;
      })
      .addCase(fetchQuestions.rejected, (state) => { state.loading = false; })
      .addCase(fetchQuestion.pending, (state) => { state.loading = true; })
      .addCase(fetchQuestion.fulfilled, (state, action) => {
        state.loading = false;
        state.currentQuestion = action.payload;
      })
      .addCase(fetchQuestion.rejected, (state) => { state.loading = false; })
      .addCase(createQuestion.pending, (state) => { state.creating = true; })
      .addCase(createQuestion.fulfilled, (state, action) => {
        state.creating = false;
        state.list.unshift(action.payload);
      })
      .addCase(createQuestion.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload;
      })
      .addCase(deleteQuestion.fulfilled, (state, action) => {
        state.list = state.list.filter(q => q._id !== action.payload);
      })
      .addCase(voteQuestion.fulfilled, (state, action) => {
        if (state.currentQuestion?._id === action.payload.id) {
          state.currentQuestion = { ...state.currentQuestion, upvotes: Array(action.payload.upvotes).fill('x'), downvotes: Array(action.payload.downvotes).fill('x') };
        }
      })
      .addCase(postAnswer.fulfilled, (state, action) => {
        if (state.currentQuestion?._id === action.payload.questionId) {
          state.currentQuestion.answers.push(action.payload.answer);
        }
      })
      .addCase(acceptAnswer.fulfilled, (state, action) => {
        state.currentQuestion = action.payload;
      })
      .addCase(voteAnswer.fulfilled, (state, action) => {
        if (state.currentQuestion) {
          state.currentQuestion.answers = state.currentQuestion.answers.map(a => {
            if (a._id === action.payload.answerId) {
              return { ...a, upvotes: Array(action.payload.upvotes).fill('x'), downvotes: Array(action.payload.downvotes).fill('x') };
            }
            return a;
          });
        }
      })
      .addCase(fetchTrendingTags.fulfilled, (state, action) => {
        state.trendingTags = action.payload;
      });
  },
});

export const { clearCurrentQuestion } = questionsSlice.actions;
export default questionsSlice.reducer;
