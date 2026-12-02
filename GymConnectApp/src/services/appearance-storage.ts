import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppearanceMode } from '@/types/settings';
export async function loadAppearance():Promise<AppearanceMode>{const value=await AsyncStorage.getItem('gym:appearance');return value==='Light'||value==='Dark'?value:'Default';}
export async function saveAppearance(mode:AppearanceMode){await AsyncStorage.setItem('gym:appearance',mode);}
