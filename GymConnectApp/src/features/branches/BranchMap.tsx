import { Text } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import type { BranchMapProps } from './BranchMap.types';
// Browser fallback; the native component provides the interactive map.
export default function BranchMap(_props: BranchMapProps) {
  const colors = useTheme();
  return <Text style={{ color: colors.sportTextSecondary, padding: 16 }}>Interactive map available on the mobile app. Use Directions to open Google Maps in your browser.</Text>;
}
