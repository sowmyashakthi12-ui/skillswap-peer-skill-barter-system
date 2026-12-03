const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { sendMail } = require('../utils/mailer');
const {
  validateName,
  validateEmail,
  validatePassword
} = require('../utils/validators');

function authPayload(user, token) {
  return { token, user: user.toPublic() };
}

exports.register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    const errors = {};
    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (passErr) errors.password = passErr;
    if (!confirmPassword) errors.confirmPassword = 'Confirm your password.';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Please fix the highlighted fields.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' }
      });
    }

    const userCount = await User.countDocuments();
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: userCount === 0 ? 'admin' : 'user'
    });

    const token = signToken(user._id);
    res.status(201).json(authPayload(user, token));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' }
      });
    }
    console.error('register error', err);
    res.status(500).json({ message: 'Could not create account.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const emailErr = validateEmail(email);
    if (emailErr) {
      return res.status(400).json({ message: emailErr, errors: { email: emailErr } });
    }
    if (!password) {
      return res.status(400).json({
        message: 'Password is required.',
        errors: { password: 'Password is required.' }
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated.' });
    }

    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });
    const token = signToken(user._id, Boolean(rememberMe));
    res.json(authPayload(user, token));
  } catch (err) {
    res.status(500).json({ message: 'Could not sign in.' });
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user.toPublic() });
};

exports.forgotPassword = async (req, res) => {
  try {
    const emailErr = validateEmail(req.body.email);
    if (emailErr) {
      return res.status(400).json({ message: emailErr, errors: { email: emailErr } });
    }

    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email });
    const generic = {
      message: 'If that email is registered, a reset link has been sent.'
    };
    if (!user) return res.json(generic);

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password/${rawToken}`;
    const html = `
      <p>Hi ${user.name},</p>
      <p>You requested a password reset for your SkillSwap account.</p>
      <p><a href="${resetUrl}">Reset your password</a></p>
      <p>This link expires in 1 hour and can be used only once.</p>
      <p>If you did not request this, you can ignore this email.</p>
    `;
    const mail = await sendMail({
      to: user.email,
      subject: 'Reset your SkillSwap password',
      text: `Reset your SkillSwap password: ${resetUrl}`,
      html
    });

    const payload = { ...generic };
    if (process.env.NODE_ENV !== 'production' && mail.previewUrl) {
      payload.previewUrl = mail.previewUrl;
    }
    res.json(payload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not send reset email. Check mail configuration.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;
    if (!token) return res.status(400).json({ message: 'Reset token is missing.' });
    const passErr = validatePassword(password);
    if (passErr) return res.status(400).json({ message: passErr, errors: { password: passErr } });
    if (password !== confirmPassword) {
      return res.status(400).json({
        message: 'Passwords do not match.',
        errors: { confirmPassword: 'Passwords do not match.' }
      });
    }

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordToken +resetPasswordExpires +password');

    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'Password updated. You can sign in now.' });
  } catch (err) {
    res.status(500).json({ message: 'Could not reset password.' });
  }
};
