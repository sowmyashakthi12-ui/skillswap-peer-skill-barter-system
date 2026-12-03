import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import useRealtime from '../useRealtime';

const CATEGORIES = ['All', 'Technology', 'Languages', 'Design', 'Music', 'Business', 'Cooking', 'Fitness', 'Other'];
const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function Explore() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [type, setType] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ offerSkill: '', wantSkill: '', message: '' });
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api
      .get('/listings', { params: { q, category, level, type } })
      .then((res) =>
        setListings(
          res.data.listings.filter(
            (l) => String(l.owner?._id) !== String(user.id) && l.owner?.role !== 'admin'
          )
        )
      )
      .finally(() => setLoading(false));
  }, [q, category, level, type, user.id]);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['listings'], load);

  const send = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/requests', {
        to: selected.owner._id,
        listing: selected._id,
        offerSkill: form.offerSkill,
        wantSkill: form.wantSkill,
        message: form.message
      });
      setMsg('Request sent.');
      setTimeout(() => setSelected(null), 800);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not send request.');
    }
  };

  return (
    <div className="content">
      <h1 className="page-title">Explore Skills</h1>
      <p style={{ color: '#64748b' }}>Search and filter skills offered or wanted by other members.</p>
      <div className="filters">
        <input className="search" placeholder="Search skills, tags…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option>All</option>
          <option value="offer">Offering</option>
          <option value="want">Looking to learn</option>
        </select>
      </div>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      {loading ? <p>Loading listings…</p> : null}
      <div className="grid cards" style={{ marginTop: 16 }}>
        {listings.map((item) => (
          <div className="card" key={item._id}>
            <div className="row">
              <span className={`tag ${item.type === 'want' ? 'coral' : ''}`}>
                {item.type === 'offer' ? 'Teaching' : 'Wants to learn'}
              </span>
              <span className="tag sky">{item.level}</span>
            </div>
            <h3>{item.title}</h3>
            <p style={{ color: '#64748b' }}>{item.description}</p>
            <div className="user-chip" style={{ margin: '12px 0' }}>
              <Avatar name={item.owner?.name} color={item.owner?.avatarColor} src={item.owner?.avatar} />
              <div>
                <div>{item.owner?.name}</div>
                <small>{item.category} · {item.availability}</small>
              </div>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSelected(item);
                setForm({
                  offerSkill: item.type === 'want' ? item.title : user.skillsOffered?.[0]?.name || '',
                  wantSkill: item.type === 'offer' ? item.title : user.skillsWanted?.[0]?.name || '',
                  message: ''
                });
                setMsg('');
              }}
            >
              Request exchange
            </button>
          </div>
        ))}
      </div>
      {!loading && listings.length === 0 ? <div className="empty">No listings match your filters yet.</div> : null}

      {selected ? (
        <Modal title="Send exchange request" onClose={() => setSelected(null)}>
          <form onSubmit={send}>
            <p>
              You offer → they request. Requesting from <strong>{selected.owner.name}</strong>.
            </p>
            <div className="field">
              <label>You offer</label>
              <input
                value={form.offerSkill}
                onChange={(e) => setForm((f) => ({ ...f, offerSkill: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>You want</label>
              <input
                value={form.wantSkill}
                onChange={(e) => setForm((f) => ({ ...f, wantSkill: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>Message</label>
              <textarea rows={3} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
            </div>
            {msg ? <div className="banner ok">{msg}</div> : null}
            <button className="btn btn-primary">Send request</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
