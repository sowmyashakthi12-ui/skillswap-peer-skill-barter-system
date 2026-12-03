import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { passwordStrength, validatePassword } from '../validation';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [server, setServer] = useState('');
  const [ok, setOk] = useState('');
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(form.password);

  const submit = async (e) => {
    e.preventDefault();
    const next = {
      password: validatePassword(form.password),
      confirmPassword: form.password !== form.confirmPassword ? 'Passwords do not match.' : ''
    };
    setErrors(next);
    if (next.password || next.confirmPassword) return;
    setLoading(true);
    setServer('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, ...form });
      setOk(data.message);
      setTimeout(() => navigate('/signin'), 1200);
    } catch (err) {
      setServer(err.response?.data?.message || 'This reset link is invalid or expired.');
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
        <h1>Choose a new password.</h1>
      </div>
      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>Reset Password</h2>
          {server ? <div className="banner error">{server}</div> : null}
          {ok ? <div className="banner ok">{ok}</div> : null}
          <div className="field">
            <label>New Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
            {form.password ? (
              <>
                <div className={`strength ${strength}`}>
                  <span />
                </div>
                <div className="strength-label">Password strength: {strength}</div>
              </>
            ) : null}
            <div className="err">{errors.password}</div>
          </div>
          <div className="field">
            <label>Confirm Password</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
            />
            <div className="err">{errors.confirmPassword}</div>
          </div>
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : 'Update password'}
          </button>
          <div className="switch-auth">
            <Link to="/signin">Back to Sign In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
