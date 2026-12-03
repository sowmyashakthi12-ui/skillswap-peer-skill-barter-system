const Post = require('../models/Post');
const { notify } = require('../utils/notify');
const { broadcast } = require('../utils/broadcast');

const populate = [
  { path: 'author', select: 'name email avatarColor' },
  { path: 'comments.user', select: 'name avatarColor' }
];

exports.list = async (req, res) => {
  const posts = await Post.find().populate(populate).sort({ createdAt: -1 }).limit(100);
  res.json({ posts });
};

exports.create = async (req, res) => {
  if (!req.body.content?.trim()) {
    return res.status(400).json({ message: 'Post content is required.' });
  }
  const post = await Post.create({
    author: req.user._id,
    content: req.body.content.trim()
  });
  await post.populate(populate);
  req.io?.emit('community:post', post);
  broadcast(req.io, 'community');
  res.status(201).json({ post });
};

exports.like = async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  const uid = String(req.user._id);
  const idx = post.likes.findIndex((id) => String(id) === uid);
  if (idx >= 0) post.likes.splice(idx, 1);
  else post.likes.push(req.user._id);
  await post.save();
  await post.populate(populate);
  broadcast(req.io, 'community');
  res.json({ post });
};

exports.comment = async (req, res) => {
  if (!req.body.text?.trim()) return res.status(400).json({ message: 'Comment is required.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  post.comments.push({ user: req.user._id, text: req.body.text.trim() });
  await post.save();
  await post.populate(populate);
  if (String(post.author) !== String(req.user._id)) {
    await notify(req.io, {
      userId: post.author,
      type: 'community',
      title: 'New comment',
      body: `${req.user.name} commented on your post.`,
      link: '/app/community'
    });
  }
  broadcast(req.io, 'community');
  res.json({ post });
};

exports.remove = async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  if (String(post.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this post.' });
  }
  await post.deleteOne();
  broadcast(req.io, 'community');
  res.json({ message: 'Post deleted.' });
};
