import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import type { Coordinates } from '@/logic/branch-distance';

export function getLocationPermission() {
  return Location.getForegroundPermissionsAsync();
}

export function requestLocationPermission() {
  return Location.requestForegroundPermissionsAsync();
}

// Read GPS only after the operating system has granted permission.
export async function getDeviceLocation(isCurrent: () => boolean = () => true): Promise<Coordinates> {
  if (!isCurrent()) throw new Error('Location request cancelled.');
  const permission = await getLocationPermission();
  if (!isCurrent()) throw new Error('Location request cancelled.');
  if (!permission.granted) throw new Error('Location access has changed. Tap Find nearest branch to try again.');
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Turn on location services and try again.');
  if (!isCurrent()) throw new Error('Location request cancelled.');
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: coords.latitude, longitude: coords.longitude };
}

export async function openLocationSettings(): Promise<void> {
  if (Platform.OS === 'web') throw new Error('Change location permission in your browser settings.');
  await Linking.openSettings();
}

export async function openBranchDirections(destination: Coordinates): Promise<void> {
  await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`);
}
