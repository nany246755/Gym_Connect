import { createUserWithEmailAndPassword, deleteUser, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db, setSessionPersistence } from '@/config/firebase';
import { locationConsent } from '@/logic/location-consent';
export type AppRole = 'member' | 'admin';

// Hold auth observer notifications until account provisioning is complete.
// Without this, Firebase emits a signed-in user before the Firestore profile exists.
let transition: Promise<void> | null = null;
async function duringAuth<T>(work: () => Promise<T>): Promise<T> {
  if (transition) throw new Error('An account setup or sign-in is already in progress.');
  let release!: () => void;
  transition = new Promise<void>(resolve => { release = resolve; });
  try { return await work(); }
  finally { transition = null; release(); }
}
export async function readRole(uid: string): Promise<AppRole> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  const role = snapshot.data()?.role;
  if (role !== 'member' && role !== 'admin') throw new Error('Your gym account is not configured. Contact the administrator.');
  return role;
}
export async function login(email: string, password: string, remember?: boolean) {
  return duringAuth(async () => {
    locationConsent.reset();
    if (remember !== undefined) await setSessionPersistence(remember);
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    locationConsent.syncIdentity(result.user.uid);
    try { return await readRole(result.user.uid); }
    catch (error) { await logout(); throw error; }
  });
}
export async function registerMember(fullName: string, email: string, password: string): Promise<void> {
  return duringAuth(async () => {
    locationConsent.reset();
    await setSessionPersistence(false);
    const name = fullName.trim();
    if (!name || name.length > 50 || password.length < 10) throw new Error('Account setup: enter a valid name and password.');
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const userRef = doc(db, 'users', user.uid);
    try {
      // Never accept a role from the screen. The rules also enforce member-only creation.
      const preferences = { fitnessLevel: 'Beginner', trainingStyles: [], scheduleDays: [], scheduleFrom: '', scheduleTo: '' };
      await runTransaction(db, async batch => {
        if ((await batch.get(userRef)).exists()) throw new Error('Account setup: profile already exists.');
        batch.set(userRef, { fullName: name, email: user.email, role: 'member', avatarUrl: null,
          homeBranchId: 'branch-001', ...preferences, visibleInSearch: false, activeCheckInId: null,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        batch.set(doc(db, 'memberProfiles', user.uid), { name, photoUrl: null, branchId: 'branch-001',
          ...preferences, bio: '', discoverable: false });
      });
      locationConsent.syncIdentity(user.uid);
    } catch (error) {
      // Auth and Firestore cannot commit atomically together. Only remove the newly
      // created Auth account if the server confirms its profile was NOT written.
      let removed = false;
      try {
        const snapshot = await getDocFromServer(userRef);
        if (!snapshot.exists()) { await deleteUser(user); removed = true; }
      } catch { /* uncertain outcome: do not delete a possibly provisioned account */ }
      await logout().catch(() => {});
      if (!removed) throw new Error('Account setup could not be confirmed. Try logging in. If access fails, contact the administrator to complete your profile.');
      throw error;
    }
  });
}
export async function requestPasswordReset(email: string): Promise<void> {
  try { await sendPasswordResetEmail(auth, email.trim()); }
  catch (error) { if ((error as {code?: string}).code !== 'auth/user-not-found') throw error; }
}
export async function logout() {
  locationConsent.reset();
  await signOut(auth);
  locationConsent.syncIdentity(null);
}
export function observeIdentity(callback: (uid: string | null) => void) {
  let active = true;
  let generation = 0;
  const stop = onAuthStateChanged(auth, async () => {
    const ticket = ++generation;
    const pending = transition;
    if (pending) await pending;
    if (!active || ticket !== generation) return;
    const uid = auth.currentUser?.uid ?? null;
    locationConsent.syncIdentity(uid);
    callback(uid);
  });
  return () => { active = false; generation++; stop(); };
}
export function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  return uid;
}
