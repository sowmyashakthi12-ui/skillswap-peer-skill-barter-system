import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      return undefined;
    }
    const token = localStorage.getItem('ss_token') || sessionStorage.getItem('ss_token');
    const s = io('/', { auth: { token } });
    setSocket(s);
    s.on('notification', (n) => {
      setNotifications((prev) => [n, ...prev]);
      setUnread((c) => c + 1);
    });
    return () => s.disconnect();
  }, [user]);

  const value = useMemo(
    () => ({ socket, notifications, setNotifications, unread, setUnread }),
    [socket, notifications, unread]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
