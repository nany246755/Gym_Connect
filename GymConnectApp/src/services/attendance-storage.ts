import { doc, collection, getDoc, onSnapshot, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
import type { ActiveCheckIn } from '@/context/BranchContext';
export async function loadActiveCheckIn():Promise<ActiveCheckIn|null>{
 const uid=requireUid();const u=await getDoc(doc(db,'users',uid));const id=u.data()?.activeCheckInId;if(!id)return null;
 const s=await getDoc(doc(db,'checkIns',id));const d=s.data();if(!d || d.status!=='active'||d.userId!==uid)throw new Error('Invalid active attendance.');
 return {branchId:d.branchId,checkedInAt:d.checkedInAt.toDate().toISOString()};
}
export function watchActiveCheckIn(next:(session:ActiveCheckIn|null)=>void,fail:(e:Error)=>void){
 const uid=requireUid();let generation=0;const unsub=onSnapshot(doc(db,'users',uid),async s=>{const n=++generation;const id=s.data()?.activeCheckInId;if(!id){next(null);return;}try{const v=await getDoc(doc(db,'checkIns',id));if(n!==generation)return;const d=v.data();if(!d||d.status!=='active'||d.userId!==uid)throw new Error('Invalid attendance.');next({branchId:d.branchId,checkedInAt:d.checkedInAt.toDate().toISOString()});}catch(e){if(n===generation)fail(e as Error);}},fail);return()=>{generation++;unsub();};
}
export async function saveActiveCheckIn(session:ActiveCheckIn|null):Promise<void>{
 const uid=requireUid();const uref=doc(db,'users',uid);const newRef=doc(collection(db,'checkIns'));
 await runTransaction(db,async tx=>{
  const u=await tx.get(uref);if(!u.exists())throw new Error('Account missing.');const activeId=u.data()?.activeCheckInId;
  if(session){
   if(activeId)throw new Error('Already checked in.');
   const bref=doc(db,'branches',session.branchId);const b=await tx.get(bref);if(!b.exists()||b.data()?.isActive!==true)throw new Error('Branch unavailable.');
   tx.set(newRef,{userId:uid,branchId:session.branchId,checkedInAt:Timestamp.fromDate(new Date(session.checkedInAt)),checkedOutAt:null,status:'active'});
   tx.update(uref,{activeCheckInId:newRef.id,updatedAt:serverTimestamp()});
   tx.update(bref,{checkedInCount:b.data()!.checkedInCount+1});
  }else{
   if(!activeId)throw new Error('No active check-in.');const ref=doc(db,'checkIns',activeId);const s=await tx.get(ref);if(!s.exists()||s.data()?.userId!==uid||s.data()?.status!=='active')throw new Error('Invalid attendance.');
   const bref=doc(db,'branches',s.data()!.branchId);const b=await tx.get(bref);if(!b.exists()||b.data()!.checkedInCount<1)throw new Error('Invalid branch count.');
   tx.update(ref,{status:'completed',checkedOutAt:serverTimestamp()});tx.update(uref,{activeCheckInId:null,updatedAt:serverTimestamp()});tx.update(bref,{checkedInCount:b.data()!.checkedInCount-1});
  }
 });
}
