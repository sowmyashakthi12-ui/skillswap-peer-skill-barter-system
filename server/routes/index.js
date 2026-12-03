const express = require('express');
const { protect, adminOnly } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');
const auth = require('../controllers/authController');
const users = require('../controllers/userController');
const listings = require('../controllers/listingController');
const matches = require('../controllers/matchController');
const requests = require('../controllers/requestController');
const messages = require('../controllers/messageController');
const sessions = require('../controllers/sessionController');
const community = require('../controllers/communityController');
const notifications = require('../controllers/notificationController');
const dashboard = require('../controllers/dashboardController');
const reports = require('../controllers/reportController');

const router = express.Router();

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', protect, auth.me);

router.get('/dashboard', protect, dashboard.overview);

router.get('/users', protect, users.getUsers);
router.get('/contacts', protect, users.getContacts);
router.put('/users/me', protect, users.updateProfile);
router.put('/users/me/password', protect, users.changePassword);
router.post('/users/me/photo', protect, (req, res, next) => {
  uploadAvatar(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });
}, users.uploadPhoto);
router.delete('/users/me', protect, users.deactivate);
router.get('/users/:id', protect, users.getUser);

router.get('/listings', protect, listings.list);
router.get('/listings/mine', protect, listings.mine);
router.post('/listings', protect, listings.create);
router.put('/listings/:id', protect, listings.update);
router.delete('/listings/:id', protect, listings.remove);

router.get('/matches', protect, matches.getMatches);

router.get('/requests', protect, requests.list);
router.post('/requests', protect, requests.create);
router.put('/requests/:id', protect, requests.updateStatus);

router.get('/messages', protect, messages.conversations);
router.get('/messages/:userId', protect, messages.thread);

router.get('/sessions', protect, sessions.list);
router.post('/sessions', protect, sessions.create);
router.put('/sessions/:id', protect, sessions.update);
router.post('/reports', protect, reports.create);
router.get('/admin/reports', protect, adminOnly, reports.adminList);

router.get('/community', protect, community.list);
router.post('/community', protect, community.create);
router.put('/community/:id/like', protect, community.like);
router.post('/community/:id/comments', protect, community.comment);
router.delete('/community/:id', protect, community.remove);

router.get('/notifications', protect, notifications.list);
router.put('/notifications/read-all', protect, notifications.markAll);
router.put('/notifications/:id/read', protect, notifications.markRead);

router.get('/admin/users', protect, adminOnly, users.adminUsers);
router.put('/admin/users/:id/toggle', protect, adminOnly, users.adminToggleUser);

module.exports = router;
