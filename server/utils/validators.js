const NAME_RE = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const EMAIL_RE = /^[A-Za-z][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function passwordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 2) return 'weak';
  if (score <= 4) return 'good';
  return 'strong';
}

function isStrongPassword(password = '') {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function validateName(name) {
  if (!name || !String(name).trim()) return 'Full name is required.';
  const value = String(name).trim();
  if (!NAME_RE.test(value)) return 'Full name may contain letters and spaces only.';
  return null;
}

function validateEmail(email) {
  if (!email || !String(email).trim()) return 'Email is required.';
  const value = String(email).trim().toLowerCase();
  if (!EMAIL_RE.test(value)) {
    return 'Enter a valid email that starts with a letter.';
  }
  return null;
}

function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (!isStrongPassword(password)) {
    return 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.';
  }
  return null;
}

module.exports = {
  NAME_RE,
  EMAIL_RE,
  passwordStrength,
  isStrongPassword,
  validateName,
  validateEmail,
  validatePassword
};
