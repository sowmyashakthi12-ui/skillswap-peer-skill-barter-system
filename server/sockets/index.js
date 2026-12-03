const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const Session = require('../models/Session');
const Message = require('../models/Message');
const { conversationId } = require('../models/Message');
const { notify } = require('../utils/notify');
const { canContact } = require('../utils/contacts');
const { broadcast } = require('../utils/broadcast');

async function assertSessionCall(user, sessionId) {
  const session = await Session.findById(sessionId);
  if (!session || session.status === 'cancelled') return null;
  const ids = [String(session.host), String(session.participant)];
  if (!ids.includes(String(user._id))) return null;
  const otherId = ids.find((id) => id !== String(user._id));
  if (!(await canContact(user, otherId))) return null;
  return { session, otherId };
}

function attachSockets(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) return next(new Error('Invalid user'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = String(socket.user._id);
    socket.join(`user:${uid}`);

    socket.on('typing', async ({ to, typing }) => {
      if (!to || !(await canContact(socket.user, to))) return;
      io.to(`user:${to}`).emit('typing', { from: uid, typing: Boolean(typing) });
    });

    socket.on('send_message', async ({ to, text }, cb) => {
      try {
        const body = String(text || '').trim();
        if (!to || !body) return cb?.({ error: 'Message text is required.' });
        if (String(to) === uid) return cb?.({ error: 'Cannot message yourself.' });
        if (!(await canContact(socket.user, to))) {
          return cb?.({ error: 'You can only message matched members.' });
        }
        const cid = conversationId(uid, to);
        const message = await Message.create({
          conversationId: cid,
          sender: uid,
          receiver: to,
          text: body
        });
        const payload = message.toObject();
        io.to(`user:${to}`).emit('receive_message', payload);
        socket.emit('receive_message', payload);
        await notify(io, {
          userId: to,
          type: 'message',
          title: 'New message',
          body: `${socket.user.name}: ${body.slice(0, 80)}`,
          link: `/app/messages/${uid}`
        });
        broadcast(io, 'messages');
        cb?.({ message: payload });
      } catch (err) {
        cb?.({ error: 'Could not send message.' });
      }
    });

    socket.on('mark_read', async ({ userId }) => {
      if (!userId) return;
      const cid = conversationId(uid, userId);
      await Message.updateMany(
        { conversationId: cid, receiver: uid, read: false },
        { $set: { read: true } }
      );
      io.to(`user:${userId}`).emit('messages_read', { by: uid });
    });

    socket.on('join_session_call', async ({ sessionId }, cb) => {
      const allowed = await assertSessionCall(socket.user, sessionId);
      if (!allowed) return cb?.({ error: 'Only matched session partners can join this video call.' });
      socket.join(`session:${sessionId}`);
      socket.to(`session:${sessionId}`).emit('peer_joined', {
        sessionId,
        userId: uid,
        name: socket.user.name
      });
      cb?.({ ok: true, otherId: allowed.otherId });
    });

    socket.on('call_user', async ({ sessionId }, cb) => {
      const allowed = await assertSessionCall(socket.user, sessionId);
      if (!allowed) return cb?.({ error: 'Only matched session partners can start this video call.' });
      io.to(`user:${allowed.otherId}`).emit('incoming_call', {
        sessionId,
        from: uid,
        name: socket.user.name,
        title: allowed.session.title
      });
      cb?.({ ok: true });
    });

    socket.on('call_rejected', ({ sessionId, to }) => {
      if (!to) return;
      io.to(`user:${to}`).emit('call_rejected', { sessionId, from: uid });
    });

    socket.on('webrtc_signal', async ({ sessionId, data }) => {
      const allowed = await assertSessionCall(socket.user, sessionId);
      if (!allowed) return;
      socket.to(`session:${sessionId}`).emit('webrtc_signal', { from: uid, data });
      io.to(`user:${allowed.otherId}`).emit('webrtc_signal', { from: uid, data, sessionId });
    });

    socket.on('leave_session_call', ({ sessionId }) => {
      if (!sessionId) return;
      socket.leave(`session:${sessionId}`);
      socket.to(`session:${sessionId}`).emit('peer_left', { userId: uid, sessionId });
      io.emit('call_ended', { sessionId, from: uid });
    });
  });
}

module.exports = { attachSockets };
