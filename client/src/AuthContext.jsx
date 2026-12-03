import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ss_token') || sessionStorage.getItem('ss_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('ss_token');
        sessionStorage.removeItem('ss_token');
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (token, nextUser, rememberMe) => {
    localStorage.removeItem('ss_token');
    sessionStorage.removeItem('ss_token');
    if (rememberMe) localStorage.setItem('ss_token', token);
    else sessionStorage.setItem('ss_token', token);
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem('ss_token');
    sessionStorage.removeItem('ss_token');
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, setUser, loading, saveSession, logout }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
