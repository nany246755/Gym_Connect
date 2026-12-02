import { collection, doc, onSnapshot, query, where, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
import type { SpottingRequest, CancellationReason } from '@/features/spotting/types';
export const REQUEST_DURATION=120000;
function convert(id:string,d:any):SpottingRequest {const ms=(v:any)=>v?.toMillis?.()??undefined;return {...d,id,createdAt:ms(d.createdAt)??0,expiresAt:ms(d.createdAt)! ? ms(d.createdAt)!+REQUEST_DURATION : ms(d.expiresAt)??0,acceptedAt:ms(d.acceptedAt),completedAt:ms(d.completedAt),weightKg:d.weightKg??undefined,acceptedBy:d.acceptedBy??undefined,cancelledBy:d.cancelledBy??undefined,cancellationReason:d.cancellationReason??undefined};}
export function watchSpotting(branchId:string|undefined,next:(r:SpottingRequest[])=>void,fail:(e:Error)=>void){
 const uid=requireUid();let own:SpottingRequest|undefined;let branch:SpottingRequest[]=[];
 const publish=()=>next([...new Map([...(own?[own]:[]),...branch].map(r=>[r.id,r])).values()].sort((a,b)=>b.createdAt-a.createdAt));
 const stops=[onSnapshot(doc(db,'spottingRequests',uid),s=>{own=s.exists()?convert(s.id,s.data()):undefined;publish();},fail)];
 if(branchId) stops.push(onSnapshot(query(collection(db,'spottingRequests'),where('branchId','==',branchId)),s=>{branch=s.docs.map(d=>convert(d.id,d.data()));publish();},fail));
 return ()=>stops.forEach(stop=>stop());
}
export async function createSpotting(branchId:string,name:string,exercise:string,location:string,weightKg?:number,equipmentId?:string){
 const uid=requireUid(); const ref=doc(db,'spottingRequests',uid);
 return runTransaction(db,async tx=>{const s=await tx.get(ref);const old=s.data();if(old&&(old.status==='accepted'||(old.status==='pending'&&old.createdAt.toMillis()+REQUEST_DURATION>Date.now())))return false;
 tx.set(ref,{requesterId:uid,requesterName:name,branchId,exercise:exercise.trim(),location:location.trim(),equipmentId:equipmentId??location.trim(),weightKg:weightKg??null,createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+REQUEST_DURATION),status:'pending'});return true;});
}
export async function changeSpotting(id:string,action:'accept'|'complete'|'cancel',reason?:CancellationReason){
 const uid=requireUid();const ref=doc(db,'spottingRequests',id);
 await runTransaction(db,async tx=>{const s=await tx.get(ref);const d=s.data();if(!d)throw new Error('Request unavailable.');
 if(action==='accept'&&d.status==='pending'&&d.requesterId!==uid&&d.createdAt.toMillis()+REQUEST_DURATION>Date.now())tx.update(ref,{status:'accepted',acceptedBy:uid,acceptedAt:serverTimestamp()});
 else if(action==='complete'&&d.status==='accepted'&&d.requesterId===uid)tx.update(ref,{status:'completed',completedAt:serverTimestamp()});
 else if(action==='cancel'&&['pending','accepted'].includes(d.status)&&(d.requesterId===uid||d.acceptedBy===uid))tx.update(ref,{status:'cancelled',cancelledBy:uid,cancellationReason:reason??'Other'});
 else throw new Error('This request is no longer available.');});
}
