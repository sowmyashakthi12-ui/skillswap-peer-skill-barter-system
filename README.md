# SkillSwap – Skill Exchange Platform

Full-stack real-time skill exchange app: React, Express, MongoDB, JWT, and Socket.IO.

## Run locally

1. Start MongoDB (already required on `mongodb://127.0.0.1:27017`).
2. Backend: `cd server && npm install && npm run dev` (API on http://localhost:5000)
3. Frontend: `cd client && npm install && npm run dev` (http://localhost:3000)

The first registered account becomes **admin**. Later accounts are members.

## Password reset email

If `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are set in `server/.env`, reset mail is sent through that SMTP server.

Otherwise the server sends through an Ethereal test inbox and logs a preview URL (also shown on the Forgot Password page in development).
