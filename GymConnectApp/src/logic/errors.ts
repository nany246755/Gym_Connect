// Turns any thrown error into a sentence a member can act on. Screens never show raw errors.

// Firebase error codes worth explaining; anything else falls back to the screen's own message.
// Firestore uses bare codes ("unavailable"), Auth prefixes them ("auth/network-request-failed").
const FIREBASE_MESSAGES: Record<string, string> = {
  unavailable: 'You’re offline. Check your connection and try again.',
  'deadline-exceeded': 'The connection is too slow right now. Try again in a moment.',
  'auth/network-request-failed': 'You’re offline. Check your connection and try again.',
  'permission-denied': 'Your account isn’t allowed to do that.',
  unauthenticated: 'Your session ended. Sign in again.',
  'not-found': 'This item no longer exists.',
};

// Messages our own services throw on purpose, rewritten where the original is too technical.
const SERVICE_MESSAGES: Record<string, string> = {
  'Cloud photo uploads are not configured.':
    'Photo uploads aren’t available yet, so your new photo can’t be saved. Remove it to save your other changes.',
  'A local image cannot be shared. Use the bundled picture for now.':
    'Photo uploads aren’t available yet. Remove the new photo to save, and the standard picture is used.',
  'Please sign in first.': 'Your session ended. Sign in again.',
};

export function friendlyError(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return FIREBASE_MESSAGES[error.code] ?? fallback;
  }
  // A plain Error (not a TypeError etc.) comes from our own services and is written for people.
  if (error instanceof Error && error.name === 'Error' && error.message) {
    return SERVICE_MESSAGES[error.message] ?? error.message;
  }
  return fallback;
}
