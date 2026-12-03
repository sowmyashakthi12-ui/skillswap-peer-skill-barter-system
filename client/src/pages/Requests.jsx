import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import { useSocket } from '../SocketContext';
import Avatar from '../components/Avatar';
import useRealtime from '../useRealtime';

export default function Requests() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState('incoming');
  const navigate = useNavigate();

  const load = () => api.get('/requests').then((res) => setRequests(res.data.requests));
  useEffect(() => {
    load();
  }, []);
  useRealtime(['requests'], load);
  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => load();
    socket.on('request:new', refresh);
    socket.on('request:updated', refresh);
    return () => {
      socket.off('request:new', refresh);
      socket.off('request:updated', refresh);
    };
  }, [socket]);

  const update = async (id, status) => {
    await api.put(`/requests/${id}`, { status });
    load();
  };

  const incoming = requests.filter((r) => String(r.to._id) === String(user.id));
  const outgoing = requests.filter((r) => String(r.from._id) === String(user.id));
  const list = tab === 'incoming' ? incoming : outgoing;

  return (
    <div className="content">
      <h1 className="page-title">Exchange Requests</h1>
      <div className="chips" style={{ marginTop: 12 }}>
        <button className={`chip ${tab === 'incoming' ? 'active' : ''}`} onClick={() => setTab('incoming')}>
          Incoming ({incoming.length})
        </button>
        <button className={`chip ${tab === 'outgoing' ? 'active' : ''}`} onClick={() => setTab('outgoing')}>
          Outgoing ({outgoing.length})
        </button>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        {list.length === 0 ? <div className="empty">No requests in this list.</div> : null}
        {list.map((r) => {
          const other = tab === 'incoming' ? r.from : r.to;
          return (
            <div className="list-item" key={r._id}>
              <Avatar name={other.name} color={other.avatarColor} src={other.avatar} />
              <div style={{ flex: 1 }}>
                <strong>
                  You offer {r.offerSkill} → they request {r.wantSkill}
                </strong>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  {other.name} · {r.status}
                  {r.message ? ` · “${r.message}”` : ''}
                </div>
                <div className="actions">
                  {tab === 'incoming' && r.status === 'pending' ? (
                    <>
                      <button className="btn btn-ok btn-sm" onClick={() => update(r._id, 'accepted')}>
                        Accept
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => update(r._id, 'rejected')}>
                        Reject
                      </button>
                    </>
                  ) : null}
                  {tab === 'outgoing' && r.status === 'pending' ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => update(r._id, 'cancelled')}>
                      Cancel
                    </button>
                  ) : null}
                  {r.status === 'accepted' ? (
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/app/messages/${other._id}`)}>
                      Open chat
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
