function broadcast(io, type, payload = {}) {
  if (!io) return;
  io.emit('realtime', { type, ...payload, at: Date.now() });
}

module.exports = { broadcast };
