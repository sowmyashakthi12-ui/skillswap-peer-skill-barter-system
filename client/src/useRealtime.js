import { useEffect } from 'react';
import { useSocket } from './SocketContext';

export default function useRealtime(types, reload) {
  const { socket } = useSocket();
  const key = (types || []).join(',');
  useEffect(() => {
    if (!socket || !reload) return undefined;
    const allowed = key ? key.split(',') : [];
    const onEvent = (payload) => {
      if (!allowed.length || allowed.includes(payload?.type)) reload();
    };
    socket.on('realtime', onEvent);
    socket.on('notification', reload);
    return () => {
      socket.off('realtime', onEvent);
      socket.off('notification', reload);
    };
  }, [socket, reload, key]);
}
