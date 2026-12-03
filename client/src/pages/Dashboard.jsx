import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Avatar from '../components/Avatar';
import { useAuth } from '../AuthContext';
import useRealtime from '../useRealtime';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch(() => setError('Could not load dashboard.'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useRealtime(['listings', 'requests', 'sessions', 'messages', 'community', 'matches'], load);

  if (error) return <div className="content">{error}</div>;
  if (!data) return <div className="content">Loading dashboard…</div>;

  const s = data.stats;
  return (
    <div className="content">
      <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h1>
      <p style={{ color: '#64748b' }}>Live overview of your exchanges, listings and upcoming sessions.</p>
      <div className="grid stats" style={{ marginTop: 16 }}>
        <div className="card stat">
          <h3>{s.listings}</h3>
          <p>Skill listings</p>
        </div>
        <div className="card stat">
          <h3>{s.incomingPending}</h3>
          <p>Incoming requests</p>
        </div>
        <div className="card stat">
          <h3>{s.activeExchanges}</h3>
          <p>Active exchanges</p>
        </div>
        <div className="card stat">
          <h3>{s.unreadMessages}</h3>
          <p>Unread messages</p>
        </div>
      </div>
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="row">
            <h3>Active exchanges</h3>
            <Link to="/app/requests">View all</Link>
          </div>
          {data.activeExchanges.length === 0 ? (
            <div className="empty">No accepted exchanges yet. Explore skills and send a request.</div>
          ) : (
            data.activeExchanges.map((r) => (
              <div className="list-item" key={r._id}>
                <Avatar name={r.from.name} color={r.from.avatarColor} src={r.from.avatar} />
                <div>
                  <strong>
                    {r.offerSkill} ↔ {r.wantSkill}
                  </strong>
                  <div style={{ color: '#64748b', fontSize: 13 }}>
                    {r.from.name} and {r.to.name} · {r.status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="card">
          <div className="row">
            <h3>Upcoming sessions</h3>
            <Link to="/app/sessions">Schedule</Link>
          </div>
          {data.upcomingSessions.length === 0 ? (
            <div className="empty">No upcoming sessions.</div>
          ) : (
            data.upcomingSessions.map((srow) => (
              <div className="list-item" key={srow._id}>
                <div>
                  <strong>{srow.title}</strong>
                  <div style={{ color: '#64748b', fontSize: 13 }}>
                    {srow.skill} · {new Date(srow.scheduledAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
