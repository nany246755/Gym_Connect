import { collection, doc, getDoc, getDocs, onSnapshot, query, where, setDoc, deleteDoc, serverTimestamp, Timestamp, runTransaction } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
import { applyEquipmentUsageAction, type EquipmentUsageAction } from '@/logic/equipment-usage';
import type { Equipment } from '@/types/equipment';
function iso(value: any): string | undefined { return value?.toDate ? value.toDate().toISOString() : typeof value==='string' ? value : undefined; }
function convert(id:string,d:any): Equipment { return {id,branchId:d.branchId,name:d.name,zone:d.zone,station:d.station,muscleGroup:d.muscleGroup,units:d.units,status:d.status,occupiedBy:d.occupiedBy??undefined,occupiedAt:iso(d.occupiedAt),estimatedFreeAt:iso(d.estimatedFreeAt),imageUrl:d.imageUrl??undefined,floorPlacement:d.floorPlacement??undefined}; }
function timestamp(value?:string) { return value ? Timestamp.fromDate(new Date(value)) : null; }
function serialize(item:Equipment) { return {id:item.id,branchId:item.branchId,name:item.name,zone:item.zone,station:item.station,muscleGroup:item.muscleGroup,units:item.units,status:item.status,occupiedBy:item.occupiedBy??null,occupiedAt:timestamp(item.occupiedAt),estimatedFreeAt:timestamp(item.estimatedFreeAt),imageUrl:item.imageUrl??null,floorPlacement:item.floorPlacement ? JSON.parse(JSON.stringify(item.floorPlacement)) : null,updatedAt:serverTimestamp()}; }
function branchQuery(branchId:string) {return query(collection(db,'equipment'),where('branchId','==',branchId));}
export async function listEquipment(branchId:string) {return (await getDocs(branchQuery(branchId))).docs.map(s=>convert(s.id,s.data()));}
export function watchEquipment(branchId:string,next:(items:Equipment[])=>void,error:(error:Error)=>void) {return onSnapshot(branchQuery(branchId),s=>next(s.docs.map(d=>convert(d.id,d.data()))),error);}
// For alternatives, never label cached or uncommitted inventory as currently available.
export function watchConfirmedEquipment(branchId:string,next:(items:Equipment[] | null)=>void,error:(error:Error)=>void) {
  return onSnapshot(branchQuery(branchId), {includeMetadataChanges:true}, snapshot => {
    next(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites ? null : snapshot.docs.map(d=>convert(d.id,d.data())));
  }, error);
}
export function watchEquipmentItem(id:string,next:(item:Equipment|undefined)=>void,fail:(error:Error)=>void){return onSnapshot(doc(db,'equipment',id),s=>next(s.exists()?convert(s.id,s.data()):undefined),fail);}
export async function getEquipment(id:string) {const s=await getDoc(doc(db,'equipment',id));return s.exists()?convert(s.id,s.data()):undefined;}
export async function saveEquipment(item:Equipment) {
  if (item.imageUrl && !/^https:\/\//.test(item.imageUrl)) throw new Error('A local image cannot be shared. Use the bundled picture for now.');
  await setDoc(doc(db,'equipment',item.id),serialize(item),{merge:true});
}
export async function removeEquipment(id:string) {await deleteDoc(doc(db,'equipment',id));}
export async function updateEquipmentUsage(id:string,action:EquipmentUsageAction) {
  const uid=requireUid(); const ref=doc(db,'equipment',id);
  return runTransaction(db,async tx=>{
    const snap=await tx.get(ref); if(!snap.exists()) throw new Error('Equipment not found.');
    const item=applyEquipmentUsageAction(convert(snap.id,snap.data()),uid,action);
    tx.update(ref,{status:item.status,occupiedBy:item.occupiedBy??null,occupiedAt:timestamp(item.occupiedAt),estimatedFreeAt:timestamp(item.estimatedFreeAt),updatedAt:serverTimestamp()});
    return item;
  });
}
