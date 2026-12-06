import { describe, expect, it } from '@jest/globals';
import { friendlyError } from '@/logic/errors';

const FALLBACK = 'Could not load your profile.';

describe('friendlyError', () => {
  it('explains Firebase offline errors', () => {
    expect(friendlyError({ code: 'unavailable' }, FALLBACK)).toBe(
      'You’re offline. Check your connection and try again.',
    );
    expect(friendlyError({ code: 'auth/network-request-failed' }, FALLBACK)).toBe(
      'You’re offline. Check your connection and try again.',
    );
  });

  it('shows messages from our own services, rewriting technical ones', () => {
    expect(friendlyError(new Error('Name is too long.'), FALLBACK)).toBe('Name is too long.');
    expect(friendlyError(new Error('Please sign in first.'), FALLBACK)).toBe('Your session ended. Sign in again.');
  });

  it('never shows code bugs or unknown values', () => {
    expect(friendlyError(new TypeError("Cannot read properties of undefined (reading 'name')"), FALLBACK)).toBe(FALLBACK);
    expect(friendlyError({ code: 'some-unknown-code' }, FALLBACK)).toBe(FALLBACK);
    expect(friendlyError(null, FALLBACK)).toBe(FALLBACK);
  });
});
