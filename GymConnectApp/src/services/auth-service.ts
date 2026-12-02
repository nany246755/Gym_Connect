import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
export type AppRole = 'member' | 'admin';
export async function readRole(uid: string): Promise<AppRole> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  const role = snapshot.data()?.role;
  if (role !== 'member' && role !== 'admin') throw new Error('Your gym account is not configured. Contact the administrator.');
  return role;
}
export async function login(email: string, password: string) {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  try { return await readRole(result.user.uid); }
  catch (error) { await signOut(auth); throw error; }
}
export function logout() { return signOut(auth); }
export function observeIdentity(callback: (uid: string | null) => void) {
  return onAuthStateChanged(auth, user => callback(user?.uid ?? null));
}
export function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  return uid;
}
