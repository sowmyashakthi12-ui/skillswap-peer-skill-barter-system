import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { useSocket } from '../SocketContext';
import Avatar from '../components/Avatar';
import useRealtime from '../useRealtime';

export default function Community() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [comment, setComment] = useState({});
  const [error, setError] = useState('');

  const load = () => api.get('/community').then((res) => setPosts(res.data.posts));
  useEffect(() => {
    load();
  }, []);
  useRealtime(['community'], load);
  useEffect(() => {
    if (!socket) return undefined;
    const onPost = (post) => {
      setPosts((prev) => (prev.some((p) => p._id === post._id) ? prev : [post, ...prev]));
    };
    socket.on('community:post', onPost);
    return () => socket.off('community:post', onPost);
  }, [socket]);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/community', { content });
      setContent('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not publish post.');
    }
  };

  return (
    <div className="content">
      <h1 className="page-title">Community</h1>
      <div className="card" style={{ marginTop: 16 }}>
        <form onSubmit={create}>
          {error ? <div className="banner error">{error}</div> : null}
          <div className="field">
            <label>Share with the community</label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ask a question or share a win from a recent swap…"
            />
          </div>
          <button className="btn btn-primary btn-sm">Publish</button>
        </form>
      </div>
      {posts.map((p) => (
        <div className="card post" key={p._id} style={{ marginTop: 12 }}>
          <div className="user-chip">
            <Avatar name={p.author?.name} color={p.author?.avatarColor} src={p.author?.avatar} />
            <div>
              <strong>{p.author?.name}</strong>
              <div style={{ fontSize: 12, color: '#64748b' }}>{new Date(p.createdAt).toLocaleString()}</div>
            </div>
          </div>
          <p>{p.content}</p>
          <div className="actions">
            <button className="btn btn-ghost btn-sm" onClick={() => api.put(`/community/${p._id}/like`).then(load)}>
              {p.likes?.some((id) => id === user.id || id?._id === user.id) ? 'Unlike' : 'Like'} ({p.likes?.length || 0})
            </button>
            {(p.author?._id === user.id || user.role === 'admin') && (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => api.delete(`/community/${p._id}`).then(load)}
              >
                Delete
              </button>
            )}
          </div>
          {p.comments?.map((c) => (
            <div className="comment" key={c._id}>
              <strong>{c.user?.name}: </strong>
              {c.text}
            </div>
          ))}
          <form
            className="composer"
            style={{ border: 0, padding: '8px 0 0' }}
            onSubmit={(e) => {
              e.preventDefault();
              api.post(`/community/${p._id}/comments`, { text: comment[p._id] }).then(() => {
                setComment((prev) => ({ ...prev, [p._id]: '' }));
                load();
              });
            }}
          >
            <input
              placeholder="Write a comment"
              value={comment[p._id] || ''}
              onChange={(e) => setComment((prev) => ({ ...prev, [p._id]: e.target.value }))}
            />
            <button className="btn btn-ghost btn-sm">Reply</button>
          </form>
        </div>
      ))}
    </div>
  );
}
