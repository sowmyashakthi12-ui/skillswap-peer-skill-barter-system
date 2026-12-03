import { useEffect, useState } from 'react';
import api from '../api';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);

  const load = () => {
    api.get('/admin/users').then((res) => setUsers(res.data.users));
    api.get('/admin/reports').then((res) => setReports(res.data.reports || []));
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="content">
      <h1 className="page-title">Admin</h1>
      <p style={{ color: '#64748b' }}>Manage member accounts.</p>
      <div className="card" style={{ marginTop: 16 }}>
        {users.length === 0 ? <div className="empty">No members yet.</div> : null}
        {users.map((u) => (
          <div className="list-item" key={u.id}>
            <div style={{ flex: 1 }}>
              <strong>{u.name}</strong>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                {u.email} · {u.role}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => api.put(`/admin/users/${u.id}/toggle`).then(load)}>
              {u.isActive === false ? 'Activate' : 'Deactivate'}
            </button>
          </div>
        ))}
      </div>
      <h2 style={{ marginTop: 28 }}>Session reports</h2>
      <div className="card">
        {reports.length === 0 ? <div className="empty">No reports yet.</div> : null}
        {reports.map((r) => (
          <div className="list-item" key={r._id}>
            <div>
              <strong>{r.reason}</strong>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                {r.reporter?.name} reported {r.reported?.name}
                {r.session?.title ? ` · ${r.session.title}` : ''}
              </div>
              {r.details ? <div>{r.details}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
