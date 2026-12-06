import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// The member's profile photo, kept on this device only (free; Firebase Storage needs a paid plan).
// Other members don't see it, and it doesn't follow the member to another phone.

const AVATAR_SIZE = 300; // px wide: sharp enough for the round avatar, small enough to store as text
const MAX_LENGTH = 200_000; // ~150 KB of JPEG; Android's AsyncStorage rejects very large items
const key = (uid: string) => `gym:avatar:${uid}`;

// A photo saved here is a "data:" URI, so the app can tell it apart from an online (https) photo.
export const isLocalAvatar = (uri: string | undefined): uri is string => !!uri?.startsWith('data:image/');

// Shrinks a picked or taken photo to a small JPEG the app can store as text.
export async function shrinkAvatar(uri: string): Promise<string> {
  const image = await ImageManipulator.manipulate(uri).resize({ width: AVATAR_SIZE }).renderAsync();
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
  if (!result.base64) throw new Error('Couldn’t prepare that photo. Try another one.');
  const dataUri = `data:image/jpeg;base64,${result.base64}`;
  if (dataUri.length > MAX_LENGTH) throw new Error('That photo is too large. Try another one.');
  return dataUri;
}

export async function loadAvatar(uid: string): Promise<string | null> {
  return AsyncStorage.getItem(key(uid));
}

export async function saveAvatar(uid: string, dataUri: string): Promise<void> {
  await AsyncStorage.setItem(key(uid), dataUri);
}

export async function removeAvatar(uid: string): Promise<void> {
  await AsyncStorage.removeItem(key(uid));
}
