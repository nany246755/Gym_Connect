
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  runTransaction,
  serverTimestamp,
  deleteDoc,
} from 'firebase/firestore';

import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
import { toPartnerMember } from '@/logic/partner-profile';

import type {
  GymMember,
  PartnerConnection,
} from '@/features/partners/types';

import type { User } from '@/types/user';

// Generate a unique connection ID for two members.
export function pairId(a: string, b: string) {
  return [a, b].sort().join('__');
}

// Convert a Firestore profile into a GymMember.
function member(id: string, d: any): GymMember {
  const u = {
    id,
    fullName: d.name,
    fitnessLevel: d.fitnessLevel,
    trainingStyles: d.trainingStyles ?? [],
    scheduleDays: d.scheduleDays ?? [],
    scheduleFrom: d.scheduleFrom ?? '',
    homeBranchId: d.branchId,
    visibleInSearch: d.discoverable,
  } as User;

  return {
    ...toPartnerMember(u),
    photoUrl: d.photoUrl ?? undefined,
    bio:
      typeof d.bio === 'string' && d.bio.trim()
        ? d.bio.trim()
        : 'No biography provided.',
  };
}

// Watch discoverable members at the same branch.
export function watchPartnerMembers(
  branchId: string,
  next: (m: GymMember[]) => void,
  fail: (e: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'memberProfiles'),
      where('branchId', '==', branchId),
      where('discoverable', '==', true)
    ),
    (snapshot) =>
      next(
        snapshot.docs.map((d) => member(d.id, d.data()))
      ),
    fail
  );
}

// Retrieve an individual member profile.
export async function getPartnerMember(id: string) {
  const snapshot = await getDoc(
    doc(db, 'memberProfiles', id)
  );

  return snapshot.exists()
    ? member(snapshot.id, snapshot.data())
    : undefined;
}

// Watch incoming, outgoing and accepted connections.
export function watchConnections(
  next: (c: PartnerConnection[]) => void,
  fail: (e: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'connections'),
      where('participantIds', 'array-contains', requireUid())
    ),
    (snapshot) =>
      next(
        snapshot.docs.map(
          (d) =>
            ({
              ...d.data(),
              id: d.id,
              createdAt: d.data().createdAt?.toMillis() ?? 0,
              updatedAt: d.data().updatedAt?.toMillis() ?? 0,
            }) as PartnerConnection
        )
      ),
    fail
  );
}

// Send a connection request.
export async function requestConnection(other: string) {
  const uid = requireUid();

  if (other === uid) {
    return false;
  }

  const ref = doc(db, 'connections', pairId(uid, other));

  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);

    if (snapshot.exists()) {
      return false;
    }

    tx.set(ref, {
      senderId: uid,
      receiverId: other,
      participantIds: [uid, other].sort(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return true;
  });
}

// Accept an incoming connection request.
export async function acceptConnection(id: string) {
  const ref = doc(db, 'connections', id);

  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);

    if (
      snapshot.data()?.receiverId !== requireUid() ||
      snapshot.data()?.status !== 'pending'
    ) {
      throw new Error('Request unavailable.');
    }

    tx.update(ref, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  });
}

// Decline, cancel or remove a connection.
export async function removeConnection(id: string) {
  await deleteDoc(doc(db, 'connections', id));
}
