import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Avatar from '../components/Avatar';

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="content">
      <div className="row">
        <h1 className="page-title">My profile</h1>
        <Link className="btn btn-primary btn-sm" to="/app/settings">
          Edit in Account Settings
        </Link>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="photo-row">
          <Avatar name={user.name} color={user.avatarColor} src={user.avatar} size={88} />
          <div>
            <h2 style={{ margin: 0 }}>{user.name}</h2>
            <p style={{ margin: '6px 0', color: '#64748b' }}>
              {user.role === 'admin' ? 'Administrator' : 'Member'} · {user.email}
            </p>
            <p style={{ margin: 0 }}>{user.location || 'Location not set'}</p>
          </div>
        </div>
        <p>{user.bio || 'No bio yet.'}</p>
        <p>
          <strong>Offers: </strong>
          {(user.skillsOffered || []).map((s) => s.name).join(', ') || 'None yet'}
        </p>
        <p>
          <strong>Wants: </strong>
          {(user.skillsWanted || []).map((s) => s.name).join(', ') || 'None yet'}
        </p>
      </div>
    </div>
  );
}
