import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { blockLeadingDigit, validateEmail } from '../validation';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setLoading(true);
    setMessage('');
    setPreview('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.previewUrl) setPreview(data.previewUrl);
    } catch (errRes) {
      setError(errRes.response?.data?.message || 'Could not send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand">
          <div className="brand-mark">S</div> SkillSwap
        </div>
        <h1>Reset access securely.</h1>
        <p>We will email a one-time link that expires in one hour.</p>
      </div>
      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>Forgot Password</h2>
          <p className="subtitle">Enter your registered email.</p>
          {message ? <div className="banner ok">{message}</div> : null}
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                const next = blockLeadingDigit(e.target.value, email);
                setEmail(next);
                setError(next !== e.target.value ? 'Email cannot start with a number.' : validateEmail(next));
              }}
            />
            <div className="err">{error}</div>
          </div>
          {preview ? (
            <p style={{ fontSize: 13 }}>
              Development inbox:{' '}
              <a href={preview} target="_blank" rel="noreferrer">
                Open reset email
              </a>
            </p>
          ) : null}
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
          <div className="switch-auth">
            <Link to="/signin">Back to Sign In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
