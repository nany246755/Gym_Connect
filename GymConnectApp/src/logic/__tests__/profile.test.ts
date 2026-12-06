import { describe, expect, it } from '@jest/globals';
import { formatTime, validateProfile } from '@/logic/profile';
import type { User } from '@/types/user';

// Only the fields validateProfile reads; the rest of User doesn't matter here.
const validUser = {
  fullName: 'Andro Wageh',
  trainingStyles: ['Strength'],
  scheduleDays: ['Mon', 'Wed'],
  scheduleFrom: '18:00',
  scheduleTo: '19:30',
} as unknown as User;

describe('profile', () => {
  it('accepts a complete profile', () => {
    expect(validateProfile(validUser)).toEqual({});
  });

  it('asks for times when they are empty, and rejects an end before the start', () => {
    expect(validateProfile({ ...validUser, scheduleFrom: '', scheduleTo: '' }).scheduleTime).toBe(
      'Choose a start and end time.',
    );
    expect(validateProfile({ ...validUser, scheduleFrom: '19:00', scheduleTo: '18:00' }).scheduleTime).toBe(
      'Select a later end time.',
    );
    expect(validateProfile({ ...validUser, fullName: '   ' }).fullName).toBe('Enter your name.');
  });

  it('formats times for display', () => {
    expect(formatTime('18:30')).toBe('6:30 PM');
    expect(formatTime('00:00')).toBe('12:00 AM');
    expect(formatTime('')).toBe('Set time'); // the old "12:NaN PM" bug
  });
});
