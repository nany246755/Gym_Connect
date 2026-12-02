import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireUid } from '@/services/auth-service';
import type { RestTimerState } from '@/types/rest-timer';
export async function loadRestTimer():Promise<RestTimerState|null>{const s=await AsyncStorage.getItem('gym:timer:'+requireUid());return s?JSON.parse(s):null;}
export async function saveRestTimer(state:RestTimerState){await AsyncStorage.setItem('gym:timer:'+requireUid(),JSON.stringify(state));}
