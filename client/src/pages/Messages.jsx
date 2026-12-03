import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';
import { useSocket } from '../SocketContext';
import Avatar from '../components/Avatar';
import useRealtime from '../useRealtime';

export default function Messages() {
  const { userId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [people, setPeople] = useState([]);
  const [thread, setThread] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [blocked, setBlocked] = useState('');
  const bottom = useRef(null);

  const loadConvos = () => api.get('/messages').then((res) => setConversations(res.data.conversations));
  const loadPeople = () => api.get('/contacts').then((res) => setPeople(res.data.users));

  useEffect(() => {
    loadConvos();
    loadPeople();
  }, []);
  useRealtime(['messages', 'requests', 'matches'], () => {
    loadConvos();
    loadPeople();
  });

  useEffect(() => {
    if (!userId) return;
    setBlocked('');
    api
      .get(`/messages/${userId}`)
      .then((res) => setThread(res.data.messages))
      .catch((err) => setBlocked(err.response?.data?.message || 'You can only chat with matched members.'));
    socket?.emit('mark_read', { userId });
  }, [userId, socket]);

  useEffect(() => {
    if (!socket) return undefined;
    const onMsg = (msg) => {
      if (String(msg.sender) === String(userId) || String(msg.receiver) === String(userId)) {
        setThread((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
      loadConvos();
    };
    const onTyping = (p) => {
      if (String(p.from) === String(userId)) setTyping(Boolean(p.typing));
    };
    socket.on('receive_message', onMsg);
    socket.on('typing', onTyping);
    return () => {
      socket.off('receive_message', onMsg);
      socket.off('typing', onTyping);
    };
  }, [socket, userId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread]);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !userId) return;
    socket.emit('send_message', { to: userId, text }, (res) => {
      if (res?.error) {
        setBlocked(res.error);
        return;
      }
      setText('');
      socket.emit('typing', { to: userId, typing: false });
    });
  };

  const activeUser =
    conversations.find((c) => c.userId === userId)?.user || people.find((p) => p.id === userId);

  return (
    <div className="content">
      <h1 className="page-title">Messages</h1>
      <p style={{ color: '#64748b' }}>Chat is limited to members you are matched with.</p>
      <div className="chat-layout" style={{ marginTop: 16 }}>
        <div className="chat-list">
          <div style={{ padding: 12 }}>
            <select
              className="search"
              value={userId || ''}
              onChange={(e) => e.target.value && navigate(`/app/messages/${e.target.value}`)}
            >
              <option value="">Start a conversation…</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          {conversations.map((c) => (
            <div
              key={c.userId}
              className={`conv ${c.userId === userId ? 'active' : ''}`}
              onClick={() => navigate(`/app/messages/${c.userId}`)}
            >
              <div className="user-chip">
                <Avatar name={c.user.name} color={c.user.avatarColor} src={c.user.avatar} />
                <div>
                  <strong>{c.user.name}</strong>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{c.lastMessage}</div>
                </div>
                {c.unread ? <span className="badge">{c.unread}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="chat-window">
          {!userId ? (
            <div className="empty">Select a matched member to start chatting.</div>
          ) : blocked ? (
            <div className="empty">{blocked}</div>
          ) : (
            <>
              <div className="conv">
                <strong>{activeUser?.name || 'Chat'}</strong>
                {typing ? <div style={{ color: '#0d9488', fontSize: 13 }}>typing ● ● ●</div> : null}
              </div>
              <div className="messages">
                {thread.map((m) => (
                  <div key={m._id} className={`bubble ${m.sender === user.id || m.sender?._id === user.id ? 'me' : 'them'}`}>
                    {m.text}
                    <div style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>
                      {new Date(m.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <form className="composer" onSubmit={send}>
                <input
                  value={text}
                  placeholder="Write a message"
                  onChange={(e) => {
                    setText(e.target.value);
                    socket?.emit('typing', { to: userId, typing: Boolean(e.target.value) });
                  }}
                />
                <button className="btn btn-primary btn-sm">Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
