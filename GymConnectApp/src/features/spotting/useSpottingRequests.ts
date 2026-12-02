import {useEffect,useState} from 'react';
import {Alert} from 'react-native';
import {useBranch} from '@/context/BranchContext';
import {getBranchName} from '@/services/branch-service';
import {watchSpotting,createSpotting,changeSpotting} from '@/services/spotting-service';
import {useSavedProfile} from '@/hooks/use-saved-profile';
import {firstName} from '@/logic/dashboard';
import {canUseSpotting,expireSpottingRequests} from '@/logic/spotting';
import type {CancellationReason,SpottingRequest} from './types';
export function useSpottingRequests(){
 const profile=useSavedProfile();const {activeCheckIn,attendanceReady}=useBranch();const branchId=activeCheckIn?.branchId;const canRequestSpot=canUseSpotting(attendanceReady,branchId);const branchName=getBranchName(branchId);const currentUserId=profile.id;
 const [raw,setRaw]=useState<SpottingRequest[]>([]);const [now,setNow]=useState(Date.now);
 useEffect(()=>{setRaw([]);return watchSpotting(branchId,setRaw,()=>Alert.alert('Spotting','Could not load spotting requests.'));},[branchId,currentUserId]);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);
 const requests=expireSpottingRequests(raw,now);
 const myActiveRequest=requests.find(r=>r.requesterId===currentUserId&&['pending','accepted'].includes(r.status));
 const availableRequests=requests.filter(r=>canRequestSpot&&r.branchId===branchId&&r.requesterId!==currentUserId&&r.status==='pending');
 async function createRequest(exercise:string,location:string,weightKg?:number,equipmentId?:string){if(!canRequestSpot||!branchId||myActiveRequest)return false;return createSpotting(branchId,firstName(profile.fullName),exercise,location,weightKg,equipmentId);}
 async function change(id:string,action:'accept'|'complete'|'cancel',reason?:CancellationReason){try{await changeSpotting(id,action,reason);}catch(e){Alert.alert('Spotting',e instanceof Error?e.message:'Could not update request.');}}
 return {canRequestSpot,attendanceReady,branchName,requests,now,currentUserId,myActiveRequest,availableRequests,createRequest,acceptRequest:(id:string)=>change(id,'accept'),completeRequest:(id:string)=>change(id,'complete'),cancelRequest:(id:string,reason:CancellationReason)=>change(id,'cancel',reason)};
}
