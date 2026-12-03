import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import Avatar from '../components/Avatar';
import { passwordStrength, validateName, validatePassword } from '../validation';

function toSkills(text) {
  return String(text || '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({ name, level: 'Intermediate', category: 'Other' }));
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const [profile, setProfile] = useState({
    name: user.name || '',
    bio: user.bio || '',
    location: user.location || '',
    skillsOffered: (user.skillsOffered || []).map((s) => s.name).join(', '),
    skillsWanted: (user.skillsWanted || []).map((s) => s.name).join(', ')
  });
  const [pass, setPass] = useState({ currentPassword: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const strength = passwordStrength(pass.password);

  const saveProfile = async () => {
    const nameErr = validateName(profile.name);
    if (nameErr) {
      setFieldErrors({ name: nameErr });
      setErr(nameErr);
      setMsg('');
      return;
    }
    setFieldErrors({});
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const { data } = await api.put('/users/me', {
        name: profile.name.trim(),
        bio: profile.bio,
        location: profile.location,
        skillsOffered: toSkills(profile.skillsOffered),
        skillsWanted: toSkills(profile.skillsWanted)
      });
      setUser(data.user);
      setMsg('Profile saved.');
    } catch (error) {
      setErr(error.response?.data?.message || error.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    setErr('');
    setMsg('');
    const form = new FormData();
    form.append('photo', file);
    try {
      const { data } = await api.post('/users/me/photo', form);
      setUser(data.user);
      setMsg('Photo updated.');
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const pErr = validatePassword(pass.password);
    if (pErr) {
      setErr(pErr);
      return;
    }
    if (pass.password !== pass.confirmPassword) {
      setErr('Passwords do not match.');
      return;
    }
    try {
      await api.put('/users/me/password', pass);
      setMsg('Password updated.');
      setErr('');
      setPass({ currentPassword: '', password: '', confirmPassword: '' });
    } catch (error) {
      setErr(error.response?.data?.message || 'Could not update password.');
    }
  };

  return (
    <div className="content">
      <div className="row">
        <h1 className="page-title">Account Settings</h1>
        <Link className="btn btn-ghost btn-sm" to="/app/profile">
          View profile
        </Link>
      </div>
      {msg ? <div className="banner ok">{msg}</div> : null}
      {err ? <div className="banner error">{err}</div> : null}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Profile photo</h3>
        <div className="photo-row">
          <Avatar name={profile.name} color={user.avatarColor} src={user.avatar} size={84} />
          <div>
            <label className="btn btn-ghost btn-sm" style={{ width: 'auto', cursor: 'pointer' }}>
              {uploading ? 'Uploading…' : 'Upload photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={(e) => {
                  uploadPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <p style={{ fontSize: 12, color: '#64748b', margin: '8px 0 0' }}>JPG, PNG, WEBP or GIF. Max 2 MB.</p>
          </div>
        </div>
      </div>

      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Profile</h3>
          <div className="field">
            <label>Full Name</label>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <div className="err">{fieldErrors.name}</div>
          </div>
          <div className="field">
            <label>Location</label>
            <input
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Bio</label>
            <textarea rows={3} value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
          </div>
          <div className="field">
            <label>Skills you offer (comma separated)</label>
            <input
              value={profile.skillsOffered}
              onChange={(e) => setProfile({ ...profile, skillsOffered: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Skills you want (comma separated)</label>
            <input
              value={profile.skillsWanted}
              onChange={(e) => setProfile({ ...profile, skillsWanted: e.target.value })}
            />
          </div>
          <p style={{ fontSize: 13, color: '#64748b' }}>Email: {user.email}</p>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={saveProfile}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>

        <div>
          <form className="card" onSubmit={savePassword}>
            <h3>Security</h3>
            <div className="field">
              <label>Current password</label>
              <input
                type="password"
                value={pass.currentPassword}
                onChange={(e) => setPass({ ...pass, currentPassword: e.target.value })}
              />
            </div>
            <div className="field">
              <label>New password</label>
              <input
                type="password"
                value={pass.password}
                onChange={(e) => setPass({ ...pass, password: e.target.value })}
              />
              {pass.password ? (
                <>
                  <div className={`strength ${strength}`}>
                    <span />
                  </div>
                  <div className="strength-label">Password strength: {strength}</div>
                </>
              ) : null}
            </div>
            <div className="field">
              <label>Confirm password</label>
              <input
                type="password"
                value={pass.confirmPassword}
                onChange={(e) => setPass({ ...pass, confirmPassword: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Update password
            </button>
          </form>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Account</h3>
            <p>Deactivating hides your profile and listings.</p>
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (!window.confirm('Deactivate your account?')) return;
                await api.delete('/users/me');
                logout();
                window.location.href = '/signin';
              }}
            >
              Deactivate account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
