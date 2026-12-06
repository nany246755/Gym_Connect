import type { Coordinates } from './branch-distance';

type Permission = { granted: boolean; canAskAgain: boolean };
type LocationResult =
  | { status: 'success'; position: Coordinates }
  | { status: 'denied' | 'blocked' | 'cancelled' };

type Dependencies = {
  getPermission: () => Promise<Permission>;
  requestPermission: () => Promise<Permission>;
  getPosition: (isCurrent: () => boolean) => Promise<Coordinates>;
};

// Invalidate outstanding location requests when the authenticated session changes.
// Permission decisions belong solely to the operating system.
export function createLocationConsentSession() {
  let uid: string | null = null;
  let generation = 0;
  const listeners = new Set<() => void>();

  function reset() {
    generation += 1;
    listeners.forEach(listener => listener());
  }

  function syncIdentity(nextUid: string | null) {
    if (uid !== nextUid) {
      uid = nextUid;
      reset();
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  async function request(
    userId: string,
    deps: Dependencies,
    isScreenCurrent: () => boolean,
  ): Promise<LocationResult> {
    syncIdentity(userId);
    const ticket = generation;
    const current = () => ticket === generation && uid === userId && isScreenCurrent();
    const cancelled = { status: 'cancelled' } as const;
    if (!current()) return cancelled;

    let permission = await deps.getPermission();
    if (!current()) return cancelled;
    if (!permission.granted) {
      if (!permission.canAskAgain) return { status: 'blocked' };
      permission = await deps.requestPermission();
      if (!current()) return cancelled;
      if (!permission.granted) {
        return { status: permission.canAskAgain ? 'denied' : 'blocked' };
      }
    }

    if (!current()) return cancelled;
    try {
      const position = await deps.getPosition(current);
      if (!current()) return cancelled;
      return { status: 'success', position };
    } catch (error) {
      if (!current()) return cancelled;
      throw error;
    }
  }

  return { reset, syncIdentity, subscribe, request };
}

export const locationConsent = createLocationConsentSession();
