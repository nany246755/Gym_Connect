
import { useRef, useState } from 'react';

import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useSocialTheme } from '@/hooks/use-social-theme';

import {
  shareWorkoutInvitation,
} from '@/services/sharing-service';

interface Props {
  partnerName: string;
  branchName: string;
  isConnected: boolean;
}

export function ShareWorkoutButton({
  partnerName,
  branchName,
  isConnected,
}: Props) {
  const colors = useSocialTheme();

  const [sharing, setSharing] = useState(false);
  const lock = useRef(false);

  async function handleShare() {
    if (lock.current || !isConnected) {
      return;
    }

    lock.current = true;
    setSharing(true);

    try {
      await shareWorkoutInvitation({
        partnerName,
        branchName,
      });

    } catch (error) {
      Alert.alert(
        'Unable to share invitation',
        error instanceof Error
          ? error.message
          : 'Please try again.'
      );

    } finally {
      lock.current = false;
      setSharing(false);
    }
  }

  if (!isConnected) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Share workout invite"
      accessibilityState={{
        disabled: sharing,
        busy: sharing,
      }}
      disabled={sharing}
      onPress={handleShare}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.teal,
          borderColor: colors.teal,
          opacity: sharing || pressed ? 0.6 : 1,
        },
      ]}
    >
      <Ionicons
        name="share-social-outline"
        size={19}
        color={colors.black}
      />

      <Text
        style={[
          styles.label,
          { color: colors.black },
        ]}
      >
        {sharing
          ? 'Opening share options...'
          : 'Share workout invite'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
});
