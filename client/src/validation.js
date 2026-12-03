export function validateName(value) {
  if (!value.trim()) return 'Full name is required.';
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(value.trim())) {
    return 'Full name may contain letters and spaces only.';
  }
  return '';
}

export function validateEmail(value) {
  if (!value.trim()) return 'Email is required.';
  if (!/^[A-Za-z][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value.trim())) {
    return 'Enter a valid email that starts with a letter.';
  }
  return '';
}

export function passwordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (!password) return '';
  if (score <= 2) return 'weak';
  if (score <= 4) return 'good';
  return 'strong';
}

export function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (
    password.length < 8 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    return 'Minimum 8 characters with uppercase, lowercase, number and special character.';
  }
  return '';
}

export function blockLeadingDigit(next, prev) {
  if (next && /^\d/.test(next) && (prev === '' || /^\d/.test(prev))) {
    return prev;
  }
  if (next && /^\d/.test(next)) return prev;
  return next;
}
