const Notification = require('../models/Notification');

async function notify(io, { userId, type, title, body, link }) {
  const doc = await Notification.create({
    user: userId,
    type,
    title,
    body,
    link: link || ''
  });
  if (io) {
    io.to(`user:${userId}`).emit('notification', {
      id: doc._id,
      type: doc.type,
      title: doc.title,
      body: doc.body,
      link: doc.link,
      read: false,
      createdAt: doc.createdAt
    });
  }
  return doc;
}

module.exports = { notify };
