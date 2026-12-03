import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { useSocket } from '../SocketContext';
import Modal from '../components/Modal';
import useRealtime from '../useRealtime';

export default function Sessions() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [sessions, setSessions] = useState([]);
  const [people, setPeople] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    participant: '',
    title: '',
    skill: '',
    scheduledAt: '',
    durationMins: 60,
    notes: ''
  });

  const load = useCallback(() => api.get('/sessions').then((res) => setSessions(res.data.sessions)), []);
  const loadPeople = useCallback(() => api.get('/contacts').then((res) => setPeople(res.data.users)), []);

  useEffect(() => {
    load();
    loadPeople();
  }, [load, loadPeople]);
  useRealtime(['sessions', 'requests', 'matches'], () => {
    load();
    loadPeople();
  });
  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => load();
    socket.on('session:new', refresh);
    return () => socket.off('session:new', refresh);
  }, [socket, load]);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/sessions', form);
      setOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not schedule session.');
    }
  };

  const setStatus = async (id, status) => {
    await api.put(`/sessions/${id}`, { status });
    load();
  };

  const startCall = (s) => {
    const other = String(s.host._id) === String(user.id) ? s.participant : s.host;
    window.dispatchEvent(
      new CustomEvent('skillswap-start-call', {
        detail: { _id: s._id, title: s.title, otherName: other.name }
      })
    );
  };

  return (
    <div className="content">
      <div className="row">
        <div>
          <h1 className="page-title">Sessions</h1>
          <p style={{ color: '#64748b' }}>
            Schedule learning sessions with matched members. Join with camera and microphone from here.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
          Schedule session
        </button>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        {sessions.length === 0 ? <div className="empty">No sessions yet.</div> : null}
        {sessions.map((s) => {
          const other = String(s.host._id) === String(user.id) ? s.participant : s.host;
          return (
            <div className="list-item" key={s._id}>
              <div style={{ flex: 1 }}>
                <strong>{s.title}</strong>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  {s.skill} with {other.name} · {new Date(s.scheduledAt).toLocaleString()} · {s.durationMins} min · {s.status}
                </div>
                <div className="actions">
                  {s.status === 'scheduled' ? (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => startCall(s)}>
                        Video call
                      </button>
                      <button className="btn btn-ok btn-sm" onClick={() => setStatus(s._id, 'completed')}>
                        Mark completed
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setStatus(s._id, 'cancelled')}>
                        Cancel
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {open ? (
        <Modal title="Schedule session" onClose={() => setOpen(false)}>
          <form onSubmit={create}>
            {error ? <div className="banner error">{error}</div> : null}
            <div className="field">
              <label>Participant</label>
              <select required value={form.participant} onChange={(e) => setForm({ ...form, participant: e.target.value })}>
                <option value="">Select a matched member</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {people.length === 0 ? (
                <div className="err">No matched members yet. Add skills or accept an exchange first.</div>
              ) : null}
            </div>
            <div className="field">
              <label>Title</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="field">
              <label>Skill</label>
              <input required value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} />
            </div>
            <div className="field">
              <label>Date and time</label>
              <input
                type="datetime-local"
                required
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Duration (minutes)</label>
              <input
                type="number"
                min="15"
                max="240"
                value={form.durationMins}
                onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>Notes</label>
              <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <button className="btn btn-primary">Save session</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
