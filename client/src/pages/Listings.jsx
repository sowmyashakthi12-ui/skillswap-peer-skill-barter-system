import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import Modal from '../components/Modal';
import useRealtime from '../useRealtime';

const empty = {
  title: '',
  description: '',
  category: 'Technology',
  level: 'Intermediate',
  type: 'offer',
  tags: '',
  availability: 'Weekends'
};

export default function Listings() {
  const [listings, setListings] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  const load = useCallback(() => api.get('/listings/mine').then((res) => setListings(res.data.listings)), []);
  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['listings'], load);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) await api.put(`/listings/${editing._id}`, form);
      else await api.post('/listings', form);
      setOpen(false);
      setEditing(null);
      setForm(empty);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save listing.');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this listing?')) return;
    await api.delete(`/listings/${id}`);
    load();
  };

  return (
    <div className="content">
      <div className="row">
        <div>
          <h1 className="page-title">Skill Listing</h1>
          <p style={{ color: '#64748b' }}>Add, edit or delete skills you teach or want to learn.</p>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            setEditing(null);
            setForm(empty);
            setError('');
            setOpen(true);
          }}
        >
          Add listing
        </button>
      </div>
      <div className="grid cards" style={{ marginTop: 16 }}>
        {listings.map((item) => (
          <div className="card" key={item._id}>
            <div className="row">
              <span className="tag">{item.type === 'offer' ? 'I teach' : 'I want'}</span>
              <span className="tag sky">{item.category}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <small>
              {item.level} · {item.availability}
            </small>
            <div className="actions">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditing(item);
                  setForm({ ...item, tags: (item.tags || []).join(', ') });
                  setError('');
                  setOpen(true);
                }}
              >
                Edit
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(item._id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      {listings.length === 0 ? <div className="empty">You have no listings yet.</div> : null}
      {open ? (
        <Modal title={editing ? 'Edit listing' : 'New listing'} onClose={() => setOpen(false)}>
          <form onSubmit={save}>
            {error ? <div className="banner error">{error}</div> : null}
            <div className="field">
              <label>Title</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['Technology', 'Languages', 'Design', 'Music', 'Business', 'Cooking', 'Fitness', 'Other'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Level</label>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {['Beginner', 'Intermediate', 'Advanced'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="offer">I can teach this</option>
                <option value="want">I want to learn this</option>
              </select>
            </div>
            <div className="field">
              <label>Availability</label>
              <input value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} />
            </div>
            <div className="field">
              <label>Tags (comma separated)</label>
              <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            </div>
            <button className="btn btn-primary">Save</button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
