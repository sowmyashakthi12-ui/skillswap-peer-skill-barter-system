const jwt = require('jsonwebtoken');

function signToken(userId, rememberMe = false) {
  const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRE || '7d';
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
