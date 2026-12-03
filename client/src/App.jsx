import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Explore from './pages/Explore';
import Listings from './pages/Listings';
import Matches from './pages/Matches';
import Requests from './pages/Requests';
import Messages from './pages/Messages';
import Sessions from './pages/Sessions';
import Community from './pages/Community';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Admin from './pages/Admin';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="content">Loading SkillSwap…</div>;

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/app/dashboard' : '/signin'} replace />} />
      <Route path="/signin" element={user ? <Navigate to="/app/dashboard" replace /> : <SignIn />} />
      <Route path="/signup" element={user ? <Navigate to="/app/dashboard" replace /> : <SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="explore" element={<Explore />} />
        <Route path="listings" element={<Listings />} />
        <Route path="matches" element={<Matches />} />
        <Route path="requests" element={<Requests />} />
        <Route path="messages" element={<Messages />} />
        <Route path="messages/:userId" element={<Messages />} />
        <Route path="sessions" element={<Sessions />} />
        <Route path="community" element={<Community />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
        <Route path="profile" element={<Profile />} />
        <Route
          path="admin"
          element={
            <ProtectedRoute admin>
              <Admin />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
