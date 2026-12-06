import * as AuthSession from 'expo-auth-session';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';

import { calendarLink, scheduleSignature, type TrainingEvent } from '@/logic/calendar';
import { loadCalendarSync, saveCalendarSync, type CalendarSync } from '@/services/calendar-sync-storage';
import {
  CALENDAR_SCOPE,
  createTrainingEvent,
  removeOtherTrainingEvents,
  updateTrainingEvent,
} from '@/services/google-calendar-service';

const GOOGLE_AUTH: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
};

// OAuth client ID ("Web application" type) from Google Cloud, kept in .env like the Firebase keys.
const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

// Google sign-in only runs on web here: in Expo Go it needs a development build, so phones
// open Google Calendar's own "add event" page instead.
const CAN_USE_API = Platform.OS === 'web' && CLIENT_ID !== '';

// new: not in Google Calendar yet · synced: Google Calendar shows this schedule ·
// outdated: added before, but the schedule has changed since.
export type CalendarState = 'new' | 'synced' | 'outdated';

// ViewModel for "Add to / Update Google Calendar" on Profile.
export function useGoogleCalendar(event: TrainingEvent | null) {
  const [sync, setSync] = useState<CalendarSync | null>(null);
  const [working, setWorking] = useState(false);
  const [opened, setOpened] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null); // success detail, e.g. old copies removed
  // Google's access token lasts about an hour; keep it so updates don't ask to sign in again.
  const token = useRef<{ value: string; expiresAt: number } | null>(null);

  // Implicit flow: Google hands back an access token directly, so no client secret is ever in the
  // app. PKCE is off because it only applies to the code flow.
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: CLIENT_ID || 'not-configured',
      scopes: [CALENDAR_SCOPE],
      responseType: AuthSession.ResponseType.Token,
      usePKCE: false,
      // Expo drops the trailing slash on web; Google matches the address exactly, and the one
      // registered in Google Cloud is "http://localhost:PORT/", so put the slash back.
      redirectUri: Platform.OS === 'web' ? `${AuthSession.makeRedirectUri()}/` : AuthSession.makeRedirectUri(),
    },
    GOOGLE_AUTH,
  );

  // Which event (if any) already holds this member's schedule.
  useEffect(() => {
    loadCalendarSync().then(setSync).catch(() => setSync(null));
  }, []);

  const state: CalendarState = !sync ? 'new' : event && sync.signature === scheduleSignature(event) ? 'synced' : 'outdated';

  // A valid access token, signing in with Google only when needed. Null means the member closed
  // the Google window: not an error.
  const getToken = async (): Promise<string | null> => {
    if (token.current && token.current.expiresAt > Date.now() + 60_000) return token.current.value;
    const result = await promptAsync();
    if (result.type === 'error') throw new Error('Google sign-in didn’t finish. Try again.');
    if (result.type !== 'success') return null;
    const value = result.authentication?.accessToken ?? result.params.access_token;
    if (!value) throw new Error('Google didn’t return access to your calendar. Try again.');
    token.current = { value, expiresAt: Date.now() + Number(result.params.expires_in ?? 3600) * 1000 };
    return value;
  };

  const save = async () => {
    setMessage(null);
    setNote(null);
    if (!event) {
      setMessage('Pick your training days and times first.');
      return;
    }
    if (!CAN_USE_API || !request) {
      try {
        await Linking.openURL(calendarLink(event));
        setOpened(true);
      } catch {
        setMessage('Couldn’t open Google Calendar on this device.');
      }
      return;
    }

    setWorking(true);
    try {
      const accessToken = await getToken();
      if (!accessToken) return;
      const saved = sync
        ? await updateTrainingEvent(accessToken, sync.eventId, event)
        : await createTrainingEvent(accessToken, event);
      const next = { eventId: saved.id, link: saved.link, signature: scheduleSignature(event) };
      setSync(next);
      // Remove copies the app lost track of, so the calendar holds just this one event.
      const removed = await removeOtherTrainingEvents(accessToken, saved.id);
      if (removed > 0) setNote(`Removed ${removed} old ${removed === 1 ? 'copy' : 'copies'} from Google Calendar.`);
      // Only a convenience: if the device can't store it, the calendar still has the event.
      await saveCalendarSync(next).catch(() => {});
    } catch (e) {
      token.current = null; // an expired or refused token must not be reused
      setMessage(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setWorking(false);
    }
  };

  return {
    state,
    working,
    opened,
    message,
    note,
    usesApi: CAN_USE_API,
    save,
    openEvent: () => {
      if (sync) void Linking.openURL(sync.link).catch(() => setMessage('Couldn’t open Google Calendar.'));
    },
  };
}
