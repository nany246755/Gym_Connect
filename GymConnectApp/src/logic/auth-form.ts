export const normalizeEmail = (email: string) => email.trim();
export function validateEmail(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email)) ? null : 'Please enter a valid email address.';
}
export function validateLogin(email: string, password: string): string | null {
  if (!email.trim() || !password) return 'Please enter your email and password.';
  return validateEmail(email);
}
export function validateRegistration(name: string, email: string, password: string, confirmation: string): string | null {
  if (!name.trim() || name.trim().length > 50) return 'Enter your full name (up to 50 characters).';
  return validateEmail(email) || (password.length < 10 ? 'Choose a password of at least 10 characters.' : null) ||
    (password !== confirmation ? 'Your passwords do not match.' : null);
}
export function authError(error: unknown, mode: 'login' | 'signup' | 'reset'): string {
  const code = (error as {code?: string} | null)?.code;
  switch (code) {
    case 'auth/network-request-failed': case 'unavailable': return 'Check your internet connection and try again.';
    case 'auth/too-many-requests': return 'Too many attempts. Please try again later.';
    case 'auth/email-already-in-use': return 'An account already uses this email. Log in or reset your password.';
    case 'auth/weak-password': case 'auth/password-does-not-meet-requirements': return 'Your password does not meet the security requirements.';
    case 'auth/invalid-email': return 'Please enter a valid email address.';
    case 'auth/user-disabled': return 'This account is disabled. Contact your administrator.';
    case 'auth/operation-not-allowed': return 'Email and password authentication is not enabled. Contact your administrator.';
    case 'permission-denied': return mode === 'signup' ? 'Account setup is not permitted. Contact your administrator.' : 'Account access is unavailable. Contact your administrator.';
  }
  if (error instanceof Error && (error.message.startsWith('Your gym account') || error.message.startsWith('Account setup') || error.message.startsWith('An account setup'))) return error.message;
  if (mode === 'login') return 'Unable to sign in. Check your email and password.';
  if (mode === 'reset') return 'Could not request a reset email. Please try again.';
  return 'Could not create your account. Please try again.';
}
