import AsyncStorage from '@react-native-async-storage/async-storage';

import { requireUid } from '@/services/auth-service';

// Which Google Calendar event holds this member's schedule, kept on the device so the app can
// update that event later instead of adding a duplicate.
export type CalendarSync = {
  eventId: string;
  link: string;
  signature: string; // the schedule it was saved with (calendar.ts scheduleSignature)
};

const key = () => 'gym:calendar:' + requireUid();

export async function loadCalendarSync(): Promise<CalendarSync | null> {
  const saved = await AsyncStorage.getItem(key());
  return saved ? JSON.parse(saved) : null;
}

export async function saveCalendarSync(sync: CalendarSync): Promise<void> {
  await AsyncStorage.setItem(key(), JSON.stringify(sync));
}
