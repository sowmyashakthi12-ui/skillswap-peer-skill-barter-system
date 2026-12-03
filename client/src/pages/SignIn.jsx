import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import { blockLeadingDigit, validateEmail } from '../validation';

export default function SignIn() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true });
  const [errors, setErrors] = useState({});
  const [server, setServer] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {
      email: validateEmail(form.email),
      password: form.password ? '' : 'Password is required.'
    };
    setErrors(next);
    if (next.email || next.password) return;
    setLoading(true);
    setServer('');
    try {
      const { data } = await api.post('/auth/login', form);
      saveSession(data.token, data.user, form.rememberMe);
      navigate('/app/dashboard');
    } catch (err) {
      setServer(err.response?.data?.message || 'Could not sign in.');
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
        <h1>Welcome back.</h1>
        <p>Sign in to manage listings, matches, messages and learning sessions.</p>
      </div>
      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>Sign In</h2>
          <p className="subtitle">Use your registered email and password.</p>
          {server ? <div className="banner error">{server}</div> : null}
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => {
                const next = blockLeadingDigit(e.target.value, form.email);
                setForm((f) => ({ ...f, email: next }));
                setErrors((er) => ({
                  ...er,
                  email: next !== e.target.value ? 'Email cannot start with a number.' : validateEmail(next)
                }));
              }}
            />
            <div className="err">{errors.email}</div>
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => {
                setForm((f) => ({ ...f, password: e.target.value }));
                setErrors((er) => ({ ...er, password: e.target.value ? '' : 'Password is required.' }));
              }}
            />
            <div className="err">{errors.password}</div>
          </div>
          <div className="row" style={{ marginBottom: 16 }}>
            <label className="check">
              <input
                type="checkbox"
                checked={form.rememberMe}
                onChange={(e) => setForm((f) => ({ ...f, rememberMe: e.target.checked }))}
              />
              Remember Me
            </label>
            <Link to="/forgot-password">Forgot Password</Link>
          </div>
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
          <div className="switch-auth">
            New to SkillSwap? <Link to="/signup">Sign Up</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
