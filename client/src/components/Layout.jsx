import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  ListPlus,
  Sparkles,
  ArrowLeftRight,
  MessageCircle,
  Calendar,
  Users,
  Bell,
  Settings,
  Shield,
  LogOut,
  UserRound
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useSocket } from '../SocketContext';
import Avatar from './Avatar';
import CallOverlay from './CallOverlay';

const links = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/explore', label: 'Explore Skills', icon: Compass },
  { to: '/app/listings', label: 'Skill Listing', icon: ListPlus },
  { to: '/app/matches', label: 'Smart Match', icon: Sparkles },
  { to: '/app/requests', label: 'Exchange Requests', icon: ArrowLeftRight },
  { to: '/app/messages', label: 'Messages', icon: MessageCircle },
  { to: '/app/sessions', label: 'Sessions', icon: Calendar },
  { to: '/app/community', label: 'Community', icon: Users },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/settings', label: 'Account Settings', icon: Settings }
];

const titles = {
  '/app/dashboard': 'Dashboard',
  '/app/explore': 'Explore Skills',
  '/app/listings': 'Skill Listing',
  '/app/matches': 'Smart Match',
  '/app/requests': 'Exchange Requests',
  '/app/messages': 'Messages',
  '/app/sessions': 'Sessions',
  '/app/community': 'Community',
  '/app/notifications': 'Notifications',
  '/app/settings': 'Account Settings',
  '/app/profile': 'My profile',
  '/app/admin': 'Admin'
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { unread } = useSocket();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const title =
    titles[pathname] ||
    (pathname.startsWith('/app/messages') ? 'Messages' : 'SkillSwap');

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand" style={{ margin: '6px 10px 22px' }}>
          <div className="brand-mark">S</div>
          SkillSwap
        </div>
        <nav style={{ flex: 1 }}>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              {label}
              {to === '/app/notifications' && unread > 0 ? <span className="badge">{unread}</span> : null}
            </NavLink>
          ))}
          {user?.role === 'admin' ? (
            <NavLink to="/app/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Shield size={18} />
              Admin
            </NavLink>
          ) : null}
        </nav>
        <button
          className="nav-link"
          style={{ background: 'transparent', border: 0, width: '100%', cursor: 'pointer' }}
          onClick={() => {
            logout();
            navigate('/signin');
          }}
        >
          <LogOut size={18} /> Sign out
        </button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-title">{title}</div>
          <button type="button" className="user-chip user-chip-btn" onClick={() => navigate('/app/profile')}>
            <Avatar name={user?.name} color={user?.avatarColor} src={user?.avatar} />
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <span className="view-profile-link">
                <UserRound size={12} /> View profile
              </span>
            </div>
          </button>
        </header>
        <Outlet />
      </div>
      <nav className="mobile-nav">
        {links.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon size={16} />
            {label.split(' ')[0]}
          </NavLink>
        ))}
      </nav>
      <CallOverlay />
    </div>
  );
}
