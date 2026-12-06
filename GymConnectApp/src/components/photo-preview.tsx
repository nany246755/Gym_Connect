import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icons } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';

type PhotoPreviewProps = {
  uri: string | undefined; // nothing to show when undefined
  visible: boolean;
  onClose: () => void;
  label: string; // what a screen reader says for the photo, e.g. "Andro Wageh's profile photo"
};

// A large round view of a profile photo over a dimmed screen (like Instagram).
// Tapping outside the photo, the close button or the phone's back button closes it.
export function PhotoPreview({ uri, visible, onClose, label }: PhotoPreviewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 64, height - 200, 340);

  return (
    <Modal visible={visible && !!uri} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close photo"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.dim]}
        />
        {/* Sits on top of the dim layer, so a tap on the photo itself keeps the preview open. */}
        <Animated.View entering={ZoomIn.duration(220)} style={{ width: size, height: size }}>
          <Image
            source={{ uri }}
            style={[styles.photo, { borderRadius: size / 2, borderColor: theme.sportLime }]}
            contentFit="cover"
            accessible
            accessibilityRole="image"
            accessibilityLabel={label}
          />
        </Animated.View>
        <Animated.View entering={FadeIn.duration(220)} style={[styles.closeWrap, { top: insets.top + 12 }]}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
            hitSlop={8}
            style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
            <SymbolView name={Icons.close} size={22} tintColor="#FFFFFF" />
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dim: { backgroundColor: 'rgba(0, 0, 0, 0.85)' }, // darker than a sheet's backdrop so the photo stands out
  photo: { width: '100%', height: '100%', borderWidth: 3 },
  closeWrap: { position: 'absolute', right: 16 },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  closePressed: { backgroundColor: 'rgba(255, 255, 255, 0.3)' },
});
