import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchQuestion, voteQuestion, postAnswer, voteAnswer, acceptAnswer, clearCurrentQuestion } from '../store/slices/questionsSlice';
import { format } from 'timeago.js';
import toast from 'react-hot-toast';
import './Page.css';
import './QuestionDetailPage.css';

const VoteBox = ({ upvotes, downvotes, onVote, vertical = true }) => {
  const score = upvotes - downvotes;
  return (
    <div className={`vote-box ${vertical ? 'vertical' : ''}`}>
      <button className="vote-btn up" onClick={() => onVote('up')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </button>
      <span className={`vote-score ${score > 0 ? 'positive' : score < 0 ? 'negative' : ''}`}>{score}</span>
      <button className="vote-btn down" onClick={() => onVote('down')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
    </div>
  );
};

export default function QuestionDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { currentQuestion: question, loading } = useSelector(s => s.questions);
  const { user } = useSelector(s => s.auth);
  const [answerText, setAnswerText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchQuestion(id));
    return () => dispatch(clearCurrentQuestion());
  }, [dispatch, id]);

  if (loading || !question) return <div className="loading"><div className="spinner" /></div>;

  const isAuthor = question.author._id === user?._id || question.author._id?.toString() === user?._id?.toString();

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setSubmitting(true);
    const result = await dispatch(postAnswer({ id: question._id, body: answerText }));
    if (!result.error) {
      setAnswerText('');
      toast.success('Answer posted!');
    } else {
      toast.error(result.payload || 'Failed to post answer');
    }
    setSubmitting(false);
  };

  const sortedAnswers = [...(question.answers || [])].sort((a, b) => {
    if (a.isAccepted) return -1;
    if (b.isAccepted) return 1;
    return (b.upvotes?.length - b.downvotes?.length) - (a.upvotes?.length - a.downvotes?.length);
  });

  return (
    <div className="page">
      <div className="qd-breadcrumb">
        <Link to="/questions">← Back to Q&A</Link>
      </div>

      {/* Question */}
      <div className="qd-question card">
        <div className="qd-question-inner">
          <VoteBox
            upvotes={question.upvotes?.length || 0}
            downvotes={question.downvotes?.length || 0}
            onVote={(type) => dispatch(voteQuestion({ id: question._id, type }))}
          />
          <div className="qd-content">
            <h1 className="qd-title">{question.title}</h1>
            <div className="qd-meta">
              <Link to={`/profile/${question.author.username}`} className="qd-author">
                {question.author.avatar
                  ? <img src={question.author.avatar} alt="" className="avatar" style={{ width: 22, height: 22 }} />
                  : <div className="avatar-placeholder" style={{ width: 22, height: 22, fontSize: 10 }}>{question.author.username?.[0]?.toUpperCase()}</div>
                }
                {question.author.username}
              </Link>
              <span className="qd-time">{format(question.createdAt)}</span>
              <span className="qd-views">👁 {question.viewCount} views</span>
            </div>
            <div className="qd-body">{question.body}</div>
            {question.tags?.length > 0 && (
              <div className="qd-tags">
                {question.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Answers */}
      <div className="qd-answers-section">
        <h2 className="qd-answers-title">{sortedAnswers.length} Answer{sortedAnswers.length !== 1 ? 's' : ''}</h2>

        {sortedAnswers.map(answer => (
          <div key={answer._id} className={`qd-answer card ${answer.isAccepted ? 'accepted-answer' : ''}`}>
            {answer.isAccepted && (
              <div className="accepted-badge">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Accepted Answer
              </div>
            )}
            <div className="qd-answer-inner">
              <VoteBox
                upvotes={answer.upvotes?.length || 0}
                downvotes={answer.downvotes?.length || 0}
                onVote={(type) => dispatch(voteAnswer({ questionId: question._id, answerId: answer._id, type }))}
              />
              <div className="qd-answer-content">
                <div className="qd-body">{answer.body}</div>
                <div className="qd-answer-footer">
                  <Link to={`/profile/${answer.author?.username}`} className="qd-author">
                    {answer.author?.avatar
                      ? <img src={answer.author.avatar} alt="" className="avatar" style={{ width: 20, height: 20 }} />
                      : <div className="avatar-placeholder" style={{ width: 20, height: 20, fontSize: 10 }}>{answer.author?.username?.[0]?.toUpperCase()}</div>
                    }
                    {answer.author?.username}
                  </Link>
                  <span className="qd-time">{format(answer.createdAt)}</span>
                  {isAuthor && (
                    <button
                      className={`accept-btn ${answer.isAccepted ? 'active' : ''}`}
                      onClick={() => dispatch(acceptAnswer({ questionId: question._id, answerId: answer._id }))}
                      title={answer.isAccepted ? 'Unaccept' : 'Accept this answer'}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      {answer.isAccepted ? 'Accepted' : 'Accept'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Post Answer */}
      {user ? (
        <div className="qd-answer-form card">
          <h3 style={{ marginBottom: 16, fontSize: 17, fontWeight: 700 }}>Your Answer</h3>
          <form onSubmit={handleSubmitAnswer}>
            <div className="form-group">
              <textarea
                value={answerText}
                onChange={e => setAnswerText(e.target.value)}
                placeholder="Write a detailed answer. Include code examples if relevant..."
                rows={7}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting || !answerText.trim()}>
              {submitting ? 'Posting...' : 'Post Answer'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: 30 }}>
          <p style={{ color: 'var(--text-muted)' }}>
            <Link to="/login">Sign in</Link> to post an answer
          </p>
        </div>
      )}
    </div>
  );
}
