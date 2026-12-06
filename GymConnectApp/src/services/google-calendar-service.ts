import { TRAINING_TITLE, type TrainingEvent } from '@/logic/calendar';

// Google Calendar API: the only place the app talks to Google Calendar.
// https://developers.google.com/workspace/calendar/v3/reference/events
const EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

// Hidden tag on every event the app creates, so it can recognise its own events later.
const APP_TAG = { app: 'gym-connect' };

export type CalendarEvent = { id: string; link: string };

const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

const body = (event: TrainingEvent) =>
  JSON.stringify({
    summary: event.title,
    description: event.details,
    location: event.location,
    start: { dateTime: event.start, timeZone: event.timeZone },
    end: { dateTime: event.end, timeZone: event.timeZone },
    recurrence: [event.recurrence],
    extendedProperties: { private: APP_TAG },
  });

// Sends one request and turns every failure into a message the screen can show as-is.
async function send(url: string, method: 'POST' | 'PUT', accessToken: string, event: TrainingEvent): Promise<Response> {
  try {
    return await fetch(url, {
      method,
      headers: { ...auth(accessToken), 'Content-Type': 'application/json' },
      body: body(event),
    });
  } catch {
    throw new Error('Couldn’t reach Google Calendar. Check your connection and try again.');
  }
}

async function read(response: Response): Promise<CalendarEvent> {
  if (response.status === 401 || response.status === 403) {
    throw new Error('Google didn’t allow access to your calendar. Sign in again and allow access.');
  }
  if (!response.ok) throw new Error('Google Calendar couldn’t save your schedule. Try again in a moment.');
  const saved: { id: string; htmlLink?: string } = await response.json();
  return { id: saved.id, link: saved.htmlLink ?? 'https://calendar.google.com' };
}

// Creates the repeating training event in the signed-in member's main calendar.
export async function createTrainingEvent(accessToken: string, event: TrainingEvent): Promise<CalendarEvent> {
  return read(await send(EVENTS_URL, 'POST', accessToken, event));
}

// Replaces an event added earlier with the member's new schedule. If they deleted it in Google
// Calendar meanwhile (404 / 410), a fresh one is created instead of failing.
export async function updateTrainingEvent(
  accessToken: string,
  eventId: string,
  event: TrainingEvent,
): Promise<CalendarEvent> {
  const response = await send(`${EVENTS_URL}/${encodeURIComponent(eventId)}`, 'PUT', accessToken, event);
  if (response.status === 404 || response.status === 410) return createTrainingEvent(accessToken, event);
  return read(response);
}

type ListedEvent = { id: string; summary?: string; extendedProperties?: { private?: Record<string, string> } };

// Deletes every other Gym Connect training event, so the calendar holds only `keepId`: copies
// the app lost track of (like ones added before it remembered event IDs). An event counts as the
// app's if it carries the app's hidden tag or has exactly the training title. Returns how many
// went. Never throws: a failed cleanup must not undo a successful save.
export async function removeOtherTrainingEvents(accessToken: string, keepId: string): Promise<number> {
  try {
    // singleEvents=false lists each repeating event once, not every weekly copy.
    const query = new URLSearchParams({ q: TRAINING_TITLE, singleEvents: 'false', maxResults: '250' });
    const response = await fetch(`${EVENTS_URL}?${query.toString()}`, { headers: auth(accessToken) });
    if (!response.ok) return 0;
    const { items = [] }: { items?: ListedEvent[] } = await response.json();
    const stale = items.filter(
      (e) => e.id !== keepId && (e.extendedProperties?.private?.app === APP_TAG.app || e.summary === TRAINING_TITLE),
    );

    let removed = 0;
    for (const e of stale) {
      const deleted = await fetch(`${EVENTS_URL}/${encodeURIComponent(e.id)}`, {
        method: 'DELETE',
        headers: auth(accessToken),
      });
      if (deleted.ok || deleted.status === 410) removed++; // 410: already gone
    }
    return removed;
  } catch {
    return 0;
  }
}
