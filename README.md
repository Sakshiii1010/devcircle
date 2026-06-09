# 🔧 DevCircle — Developer Community Platform

> A full-stack developer community platform — a mix of Twitter and Stack Overflow — built with the MERN stack + AI integration.

![DevCircle](https://img.shields.io/badge/DevCircle-v1.0-blue) ![Node](https://img.shields.io/badge/Node.js-18+-green) ![React](https://img.shields.io/badge/React-18-blue) ![MongoDB](https://img.shields.io/badge/MongoDB-7-green)

---

## ✨ Features

### Core Features
- **Auth & Profiles** — JWT-based auth, user profiles with avatar, bio, skills, GitHub link, follow/unfollow system, public profile pages
- **Post Feed** — Create posts with text & images, like, comment, repost; infinite scroll feed from followed users + trending
- **Q&A Section** — Post questions with tags, answer questions, upvote/downvote on both, accept answers, question view count
- **AI Integration** — "Improve with AI" button using OpenAI API (via backend proxy), auto tag suggestions, question quality checker
- **Real-time Direct Messages** — 1-on-1 chat via Socket.io, online/offline status, typing indicators, unread counts
- **Real-time Notifications** — Live notifications for likes, follows, comments, answers via Socket.io
- **Search** — Global search across users, posts, and questions
- **Trending Tags** — Tag cloud with post count on Q&A page
- **Report/Flag System** — Report inappropriate content; auto-hidden after 5 reports; admin panel

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Redux Toolkit, React Router v6 |
| Backend | Node.js, Express.js REST API |
| Database | MongoDB + Mongoose |
| Real-time | Socket.io |
| AI | OpenAI GPT-3.5-turbo (server-side) |
| Auth | JWT (JSON Web Tokens) |
| File Upload | Multer |
| Styling | Custom CSS with CSS variables |

---

## 📁 Project Structure

```
devcircle/
├── backend/
│   ├── models/          # Mongoose schemas (User, Post, Question, Message, Notification)
│   ├── routes/          # Express routes (auth, users, posts, questions, messages, notifications, ai, search)
│   ├── middleware/      # JWT auth middleware
│   ├── utils/           # Socket.io setup
│   ├── uploads/         # Uploaded images (created at runtime)
│   ├── .env.example
│   ├── package.json
│   └── server.js        # Entry point
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/  # PostCard, QuestionCard, CreatePost, Sidebar, Layout
│       ├── pages/       # Feed, Trending, Questions, QuestionDetail, Profile, Messages, Notifications, Search, Admin
│       ├── store/       # Redux slices (auth, posts, questions, messages, notifications, ui)
│       ├── utils/       # Axios instance, Socket.io client
│       ├── App.js
│       └── index.js
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- OpenAI API key (optional — demo fallback included)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/devcircle.git
cd devcircle
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your values
npm install
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```

### 4. Environment Variables

**Backend `.env`:**
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/devcircle
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
OPENAI_API_KEY=sk-...          # Optional — AI works in demo mode without this
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

**Frontend `.env` (optional):**
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

---

## 🐳 Docker Setup

```bash
# Run everything with Docker Compose
docker-compose up --build
```

This starts:
- MongoDB on port 27017
- Backend on port 5000
- Frontend on port 3000

---

## 📡 Sample API Calls

### Auth
```bash
# Register
POST /api/auth/register
{ "username": "johndoe", "email": "john@example.com", "password": "password123" }

# Login
POST /api/auth/login
{ "email": "john@example.com", "password": "password123" }

# Get current user
GET /api/auth/me
Authorization: Bearer <token>
```

### Posts
```bash
# Get feed (authenticated)
GET /api/posts/feed?page=1&limit=10
Authorization: Bearer <token>

# Create post (multipart/form-data)
POST /api/posts
Authorization: Bearer <token>
{ text: "Hello world!", tags: "react,webdev", image: <file> }

# Like/unlike a post
POST /api/posts/:id/like
Authorization: Bearer <token>

# Comment on a post
POST /api/posts/:id/comment
Authorization: Bearer <token>
{ "text": "Great post!" }
```

### Questions
```bash
# Get questions (with optional tag filter & sort)
GET /api/questions?page=1&tag=react&sort=votes

# Create question
POST /api/questions
Authorization: Bearer <token>
{ "title": "How does useEffect work?", "body": "...", "tags": ["react", "hooks"] }

# Post an answer
POST /api/questions/:id/answers
Authorization: Bearer <token>
{ "body": "useEffect runs after..." }

# Accept an answer (question author only)
POST /api/questions/:id/answers/:answerId/accept
Authorization: Bearer <token>

# Vote on a question
POST /api/questions/:id/vote
Authorization: Bearer <token>
{ "type": "up" }
```

### AI (via backend — API key never exposed to frontend)
```bash
# Improve post/question text
POST /api/ai/improve
Authorization: Bearer <token>
{ "text": "how to use react hooks", "type": "question" }

# Suggest tags
POST /api/ai/suggest-tags
Authorization: Bearer <token>
{ "text": "I'm building a MongoDB aggregation pipeline..." }

# Check question quality
POST /api/ai/check-quality
Authorization: Bearer <token>
{ "title": "help", "body": "it doesn't work" }
```

### Users & Follows
```bash
# Get user profile
GET /api/users/:username

# Follow/unfollow
POST /api/users/:id/follow
Authorization: Bearer <token>

# Search users
GET /api/users?q=react
```

### Messages
```bash
# Get conversations
GET /api/messages/conversations
Authorization: Bearer <token>

# Get messages with a user
GET /api/messages/:userId
Authorization: Bearer <token>

# Send a message
POST /api/messages/:userId
Authorization: Bearer <token>
{ "text": "Hey! 👋" }
```

---

## 🗄 Database Schema (ERD)

```
User
├── username (String, unique)
├── email (String, unique)
├── password (String, hashed)
├── avatar (String)
├── bio (String)
├── skills ([String])
├── githubLink (String)
├── followers ([ref: User])
├── following ([ref: User])
├── isOnline (Boolean)
└── role (String: user|admin)

Post
├── author (ref: User)
├── text (String)
├── image (String)
├── likes ([ref: User])
├── comments ([{ user, text, likes }])
├── reposts ([ref: User])
├── originalPost (ref: Post)
├── isRepost (Boolean)
├── tags ([String])
├── viewCount (Number)
└── reported ([{ user, reason }])

Question
├── author (ref: User)
├── title (String)
├── body (String)
├── tags ([String])
├── answers ([{ author, body, upvotes, downvotes, isAccepted }])
├── upvotes ([ref: User])
├── downvotes ([ref: User])
├── acceptedAnswer (ObjectId)
└── viewCount (Number)

Message
├── sender (ref: User)
├── receiver (ref: User)
├── text (String)
├── isRead (Boolean)
└── conversationId (String)

Notification
├── recipient (ref: User)
├── sender (ref: User)
├── type (Enum: like|comment|follow|answer|repost|accepted_answer)
├── referenceId (ObjectId)
├── referenceModel (String)
├── message (String)
└── isRead (Boolean)
```

---

## 🌐 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy build/ folder to Vercel
```

### Backend (Render / Railway)
- Set environment variables in the dashboard
- Deploy backend/ directory
- Point `CLIENT_URL` to your frontend domain

### Full Stack (PythonAnywhere / Digital Ocean)
```bash
# Build frontend
cd frontend && npm run build

# The backend serves the build in production
# Set NODE_ENV=production and update paths accordingly
```

---

## 📝 Architecture Choices

- **JWT over Sessions** — Stateless auth scales better; tokens stored in localStorage for simplicity
- **Redux Toolkit** — Opinionated but powerful; handles async state cleanly with createAsyncThunk
- **Socket.io rooms** — Each user joins a room with their userId; efficient targeted delivery
- **MongoDB** — Document model fits social data naturally (embedded comments, nested answers)
- **AI proxy** — All OpenAI calls go through Express backend; API key never reaches the browser
- **Multer local storage** — For simplicity; in production, replace with Cloudinary or S3

---

## 🎯 Demo Credentials
- Email: `demo@devcircle.io` / Password: `demo1234`

---

Made with ❤️ for the CodeNicely Full Stack Developer Assignment
