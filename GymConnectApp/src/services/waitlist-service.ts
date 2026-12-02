import { collection, doc, query, where, onSnapshot, runTransaction, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
export type WaitlistEntry = {id:string;userId:string;joinedAt:number};
export function watchWaitlist(equipmentId:string,branchId:string,next:(entries:WaitlistEntry[])=>void,fail:(e:Error)=>void){
 return onSnapshot(query(collection(db,'equipmentWaitlists'),where('equipmentId','==',equipmentId),where('branchId','==',branchId)),s=>next(s.docs.map(d=>({id:d.id,userId:d.data().userId,joinedAt:d.data().joinedAt?.toMillis()??Date.now()})).sort((a,b)=>a.joinedAt-b.joinedAt||a.id.localeCompare(b.id))),fail);
}
export async function joinWaitlist(equipmentId:string,branchId:string){
 const uid=requireUid();const ref=doc(db,'equipmentWaitlists',equipmentId+'__'+uid);
 await runTransaction(db,async tx=>{const [old,e]=await Promise.all([tx.get(ref),tx.get(doc(db,'equipment',equipmentId))]);if(old.exists())return;if(!e.exists()||!['Occupied','AvailableSoon'].includes(e.data()!.status))throw new Error('This machine is not occupied.');tx.set(ref,{equipmentId,branchId,userId:uid,joinedAt:serverTimestamp(),status:'waiting'});});
}
export async function leaveWaitlist(equipmentId:string){await deleteDoc(doc(db,'equipmentWaitlists',equipmentId+'__'+requireUid()));}
