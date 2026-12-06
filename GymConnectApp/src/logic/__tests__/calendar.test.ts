import { describe, expect, it } from '@jest/globals';
import { firstSessionDate, weeklyRule } from '@/logic/calendar';

describe('calendar', () => {
  it('builds a weekly rule with days in Mon..Sun order', () => {
    expect(weeklyRule(['Fri', 'Mon', 'Wed'])).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
  });

  it('never returns a past date for the first session', () => {
    const thursday7pm = new Date(2026, 11, 3, 19, 0); // Thu 3 Dec 2026, 7:00 PM

    // Today's 8 PM session hasn't started yet, so today counts.
    expect(firstSessionDate(['Thu'], '20:00', thursday7pm)).toBe('2026-12-03');
    // Today's 6 PM session is already over, so the first one is next Thursday.
    expect(firstSessionDate(['Thu'], '18:00', thursday7pm)).toBe('2026-12-10');
    // The closest upcoming day wins.
    expect(firstSessionDate(['Mon', 'Sat'], '18:00', thursday7pm)).toBe('2026-12-05');
  });
});
