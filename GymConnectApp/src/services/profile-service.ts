import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { requireUid } from '@/services/auth-service';
import { isLocalAvatar, loadAvatar, removeAvatar, saveAvatar } from '@/services/avatar-storage';
import { mockUser } from '@/data/mock-user';
import type { User } from '@/types/user';
let profile:User=mockUser;
const listeners=new Set<()=>void>();
function publish(user:User){profile=user;listeners.forEach(l=>l());return user;}
export function getProfileSnapshot(){return profile;}
export function subscribeProfile(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
export async function getProfile():Promise<User>{
 const uid=requireUid();const s=await getDoc(doc(db,'users',uid));if(!s.exists())throw new Error('Profile not found.');const d=s.data();
 // A photo saved on this phone wins over the online one; a broken local copy never blocks the profile.
 const localPhoto=await loadAvatar(uid).catch(()=>null);
 const user:User={id:uid,fullName:d.fullName,email:d.email,avatarUrl:localPhoto??d.avatarUrl??undefined,fitnessLevel:d.fitnessLevel,trainingStyles:d.trainingStyles??[],scheduleDays:d.scheduleDays??[],scheduleFrom:d.scheduleFrom??'',scheduleTo:d.scheduleTo??'',homeBranchId:d.homeBranchId,visibleInSearch:d.visibleInSearch===true,createdAt:d.createdAt?.toDate().toISOString()??''};
 if(requireUid()!==uid)throw new Error('Account changed.');return publish(user);
}
export async function saveProfile(user:User){
 const uid=requireUid();if(user.id!==uid)throw new Error('Account changed.');
 const local=isLocalAvatar(user.avatarUrl);
 if(user.avatarUrl && !local && !/^https:\/\//.test(user.avatarUrl))throw new Error('Cloud photo uploads are not configured.');
 // A phone-only photo never goes to Firestore (the rules accept only https links): online it's "no photo".
 const cloudPhoto=user.avatarUrl && !local ? user.avatarUrl : null;
 const batch=writeBatch(db);
 batch.update(doc(db,'users',uid),{fullName:user.fullName,avatarUrl:cloudPhoto,fitnessLevel:user.fitnessLevel,trainingStyles:user.trainingStyles,scheduleDays:user.scheduleDays,scheduleFrom:user.scheduleFrom,scheduleTo:user.scheduleTo,homeBranchId:user.homeBranchId,visibleInSearch:user.visibleInSearch,updatedAt:serverTimestamp()});
 batch.update(doc(db,'memberProfiles',uid),{name:user.fullName,photoUrl:cloudPhoto,fitnessLevel:user.fitnessLevel,trainingStyles:user.trainingStyles,scheduleDays:user.scheduleDays,scheduleFrom:user.scheduleFrom,scheduleTo:user.scheduleTo,branchId:user.homeBranchId,discoverable:user.visibleInSearch});
 await batch.commit();
 // Only after the online save worked, so the phone never shows a photo for a profile that failed to save.
 try{ if(local) await saveAvatar(uid,user.avatarUrl!); else await removeAvatar(uid); }
 catch{ throw new Error('Your profile was saved, but the photo couldn’t be stored on this phone. Try again.'); }
 publish(user);
}
