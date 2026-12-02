import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { mockBranches } from '@/features/branches/mockBranches';
import type { Branch } from '@/types/branch';
function convert(id: string, d: any): Branch {
  return { id, name:d.name, location:d.location, address:d.address, operatingHours:d.operatingHours,
    openingTime:d.openingTime, closingTime:d.closingTime, checkedInCount:d.checkedInCount ?? 0,
    memberCount:d.memberCount ?? 0, zones:d.zones ?? [], isPreferred:false,
    image:mockBranches.find(b=>b.id===id)?.image };
}
export function getBranchName(id?: string) { return mockBranches.find(b=>b.id===id)?.name ?? ''; }
export async function getBranches() { return (await getDocs(collection(db,'branches'))).docs.map(s=>convert(s.id,s.data())); }
export function watchBranches(next:(items:Branch[])=>void, error:(error:Error)=>void) {
  return onSnapshot(collection(db,'branches'), snap=>next(snap.docs.map(s=>convert(s.id,s.data()))),error);
}
