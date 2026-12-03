import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useSocket } from '../SocketContext';
import useRealtime from '../useRealtime';

export default function Notifications() {
  const { setUnread, setNotifications } = useSocket();
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

  const load = () =>
    api.get('/notifications').then((res) => {
      setItems(res.data.notifications);
      setNotifications(res.data.notifications);
      setUnread(res.data.notifications.filter((n) => !n.read).length);
    });

  useEffect(() => {
    load();
  }, []);
  useRealtime(['requests', 'sessions', 'messages', 'community'], load);

  return (
    <div className="content">
      <div className="row">
        <h1 className="page-title">Notifications</h1>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => api.put('/notifications/read-all').then(load)}
        >
          Mark all read
        </button>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        {items.length === 0 ? <div className="empty">You are all caught up.</div> : null}
        {items.map((n) => (
          <div
            className="list-item"
            key={n._id || n.id}
            style={{ cursor: 'pointer', opacity: n.read ? 0.65 : 1 }}
            onClick={async () => {
              if (n._id) await api.put(`/notifications/${n._id}/read`);
              load();
              if (n.link) navigate(n.link);
            }}
          >
            <div>
              <strong>{n.title}</strong>
              <div style={{ fontSize: 13, color: '#64748b' }}>{n.body}</div>
              <small>{new Date(n.createdAt).toLocaleString()}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
