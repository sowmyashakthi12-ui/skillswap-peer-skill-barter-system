const nodemailer = require('nodemailer');

let cachedTransport = null;
let usingEthereal = false;

async function getTransport() {
  if (cachedTransport) return cachedTransport;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    usingEthereal = false;
    return cachedTransport;
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedTransport = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass
    }
  });
  usingEthereal = true;
  console.log('Email: using Ethereal test inbox', testAccount.user);
  return cachedTransport;
}

async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransport();
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || 'SkillSwap <noreply@skillswap.local>',
    to,
    subject,
    html,
    text
  });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log('Email preview URL:', previewUrl);
  }
  return { messageId: info.messageId, previewUrl, usingEthereal };
}

module.exports = { sendMail };
