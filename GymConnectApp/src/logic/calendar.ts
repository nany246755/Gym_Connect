import { WEEK_DAYS, type User, type WeekDay } from '@/types/user';

// Pure helpers that turn the member's weekly schedule into one repeating Google Calendar event.

export const GYM_TIME_ZONE = 'Africa/Cairo'; // every branch is in Cairo
export const TRAINING_TITLE = 'Gym Connect · Training';

const RRULE_DAY: Record<WeekDay, string> = { Mon: 'MO', Tue: 'TU', Wed: 'WE', Thu: 'TH', Fri: 'FR', Sat: 'SA', Sun: 'SU' };
// JavaScript's getDay(): 0 = Sunday … 6 = Saturday.
const JS_DAY: Record<WeekDay, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export type TrainingEvent = {
  title: string;
  details: string;
  location: string;
  start: string; // local "YYYY-MM-DDTHH:mm:00" in GYM_TIME_ZONE
  end: string;
  recurrence: string; // "RRULE:FREQ=WEEKLY;BYDAY=MO,WE"
  timeZone: string;
};

// ["Mon", "Wed"] -> "RRULE:FREQ=WEEKLY;BYDAY=MO,WE" (days kept in Mon..Sun order)
export function weeklyRule(days: WeekDay[]): string {
  const ordered = WEEK_DAYS.filter((d) => days.includes(d));
  return `RRULE:FREQ=WEEKLY;BYDAY=${ordered.map((d) => RRULE_DAY[d]).join(',')}`;
}

const pad = (n: number) => String(n).padStart(2, '0');
const dateOnly = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// The first training day on or after `now`, as "YYYY-MM-DD". Today counts only if the session
// hasn't started yet, so the first event is never in the past.
export function firstSessionDate(days: WeekDay[], from: string, now: Date): string {
  const wanted = new Set(days.map((d) => JS_DAY[d]));
  const [h, m] = from.split(':').map(Number);
  for (let offset = 0; offset < 8; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
    if (wanted.has(day.getDay()) && (offset > 0 || day > now)) return dateOnly(day);
  }
  return dateOnly(now); // unreachable with at least one day; keeps the type simple
}

// The member's schedule as a repeating event, or null while days or times are missing.
export function buildTrainingEvent(
  user: Pick<User, 'scheduleDays' | 'scheduleFrom' | 'scheduleTo' | 'trainingStyles'>,
  branch: { name: string; address: string } | undefined,
  now: Date,
): TrainingEvent | null {
  if (user.scheduleDays.length === 0 || !user.scheduleFrom || !user.scheduleTo) return null;
  const date = firstSessionDate(user.scheduleDays, user.scheduleFrom, now);
  const styles = user.trainingStyles.join(', ');
  return {
    title: TRAINING_TITLE,
    details: styles ? `${styles} session. Added from Gym Connect.` : 'Training session. Added from Gym Connect.',
    location: branch ? `${branch.name}, ${branch.address}` : '',
    start: `${date}T${user.scheduleFrom}:00`,
    end: `${date}T${user.scheduleTo}:00`,
    recurrence: weeklyRule(user.scheduleDays),
    timeZone: GYM_TIME_ZONE,
  };
}

// What the calendar event depends on, minus the first date (which moves forward every day).
// Two equal signatures mean Google Calendar already shows this schedule.
export function scheduleSignature(event: TrainingEvent): string {
  return [event.recurrence, event.start.slice(11), event.end.slice(11), event.location, event.details].join('|');
}

// Google Calendar's "add event" page with everything filled in; the member only taps Save.
// Used on phones, where Google sign-in can't run inside Expo Go.
export function calendarLink(event: TrainingEvent): string {
  const compact = (local: string) => local.replace(/[-:]/g, ''); // "20261207T180000"
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.details,
    location: event.location,
    dates: `${compact(event.start)}/${compact(event.end)}`,
    ctz: event.timeZone,
    recur: event.recurrence,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
