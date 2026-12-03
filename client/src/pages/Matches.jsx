import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import useRealtime from '../useRealtime';

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [message, setMessage] = useState('');
  const [pick, setPick] = useState(null);
  const [form, setForm] = useState({ offerSkill: '', wantSkill: '', message: '' });
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  const load = useCallback(() => {
    api.get('/matches').then((res) => {
      setMatches(res.data.matches);
      setMessage(res.data.message || '');
    });
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['matches', 'requests'], load);

  const send = async (e) => {
    e.preventDefault();
    try {
      await api.post('/requests', { to: pick.user.id, ...form });
      setStatus('Request sent.');
      setTimeout(() => setPick(null), 700);
    } catch (err) {
      setStatus(err.response?.data?.message || 'Could not send request.');
    }
  };

  return (
    <div className="content">
      <h1 className="page-title">Smart Match</h1>
      <p style={{ color: '#64748b' }}>People whose offered and wanted skills complement yours.</p>
      {message ? <div className="banner error" style={{ marginTop: 12 }}>{message}</div> : null}
      <div className="grid cards" style={{ marginTop: 16 }}>
        {matches.map((m) => (
          <div className="card" key={m.user.id}>
            <div className="row">
              <div className="user-chip">
                <Avatar name={m.user.name} color={m.user.avatarColor} src={m.user.avatar} />
                <div>
                  <strong>{m.user.name}</strong>
                  <div style={{ fontSize: 13, color: '#64748b' }}>{m.user.location || 'Location not set'}</div>
                </div>
              </div>
              <div className="match-score">{m.score}%</div>
            </div>
            <p>{m.reason}</p>
            <div className="actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setPick(m);
                  setForm({
                    offerSkill: m.iTeachThem[0] || m.user.skillsWanted[0]?.name || '',
                    wantSkill: m.theyTeachMe[0] || m.user.skillsOffered[0]?.name || '',
                    message: ''
                  });
                  setStatus('');
                }}
              >
                Propose swap
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/app/messages/${m.user.id}`)}>
                Message
              </button>
            </div>
          </div>
        ))}
      </div>
      {matches.length === 0 && !message ? <div className="empty">No compatible matches yet.</div> : null}
      {pick ? (
        <Modal title={`Swap with ${pick.user.name}`} onClose={() => setPick(null)}>
          <form onSubmit={send}>
            <div className="field">
              <label>You offer</label>
              <input required value={form.offerSkill} onChange={(e) => setForm({ ...form, offerSkill: e.target.value })} />
            </div>
            <div className="field">
              <label>You want</label>
              <input required value={form.wantSkill} onChange={(e) => setForm({ ...form, wantSkill: e.target.value })} />
            </div>
            <div className="field">
              <label>Message</label>
              <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            {status ? <div className="banner ok">{status}</div> : null}
            <button className="btn btn-primary">Send request</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
