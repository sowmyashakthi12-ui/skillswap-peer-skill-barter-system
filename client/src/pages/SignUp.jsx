import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import {
  blockLeadingDigit,
  passwordStrength,
  validateEmail,
  validateName,
  validatePassword
} from '../validation';

export default function SignUp() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [server, setServer] = useState('');
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(form.password);

  const setField = (key, value, extra) => {
    let next = value;
    if (key === 'name' || key === 'email') next = blockLeadingDigit(value, form[key]);
    setForm((f) => ({ ...f, [key]: next }));
    if (next !== value) {
      setErrors((e) => ({ ...e, [key]: 'This field cannot start with a number.' }));
      return;
    }
    if (extra) setErrors((e) => ({ ...e, [key]: extra(next) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirmPassword: !form.confirmPassword
        ? 'Confirm your password.'
        : form.password !== form.confirmPassword
          ? 'Passwords do not match.'
          : ''
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setLoading(true);
    setServer('');
    try {
      const { data } = await api.post('/auth/register', form);
      saveSession(data.token, data.user, true);
      navigate('/app/dashboard');
    } catch (err) {
      setServer(err.response?.data?.message || 'Could not create account.');
      setErrors((e) => ({ ...e, ...(err.response?.data?.errors || {}) }));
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
        <h1>Exchange skills, not money.</h1>
        <p>Join a community where you teach what you know and learn what you love through real one-to-one swaps.</p>
        <div className="hero-pills">
          <span className="pill">Smart matching</span>
          <span className="pill">Live chat</span>
          <span className="pill">Learning sessions</span>
        </div>
      </div>
      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>Create account</h2>
          <p className="subtitle">Sign up with your email. No extra steps.</p>
          {server ? <div className="banner error">{server}</div> : null}
          <div className="field">
            <label>Full Name</label>
            <input value={form.name} onChange={(e) => setField('name', e.target.value, validateName)} />
            <div className="err">{errors.name}</div>
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value, validateEmail)} />
            <div className="err">{errors.email}</div>
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setField('password', e.target.value, validatePassword)}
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
              onChange={(e) =>
                setField('confirmPassword', e.target.value, (v) =>
                  v !== form.password ? 'Passwords do not match.' : !v ? 'Confirm your password.' : ''
                )
              }
            />
            <div className="err">{errors.confirmPassword}</div>
          </div>
          <button className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating account…' : 'Sign Up'}
          </button>
          <div className="switch-auth">
            Already have an account? <Link to="/signin">Sign In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
