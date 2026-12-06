
import {
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';

import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useSocialTheme } from '@/hooks/use-social-theme';

import {
  getToastSnapshot,
  subscribeToast,
  hideToast,
} from '@/services/toast-service';

interface Props {
  bottomOffset?: number;
}

export function ActionToast({
  bottomOffset = 100,
}: Props) {
  const colors = useSocialTheme();

  const toast = useSyncExternalStore(
    subscribeToast,
    getToastSnapshot,
    getToastSnapshot
  );

  const translateY = useRef(
    new Animated.Value(30)
  ).current;

  const opacity = useRef(
    new Animated.Value(0)
  ).current;

  useEffect(() => {
    if (!toast) return;

    translateY.setValue(30);
    opacity.setValue(0);

    const animation = Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();

  }, [toast, translateY, opacity]);

  if (!toast) {
    return null;
  }

  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  const iconBackground = isError
    ? colors.red
    : isInfo
      ? colors.teal
      : colors.lime;

  const background = isError
    ? colors.dangerSoft
    : colors.isDark
      ? '#242A23'
      : '#EDF3DF';

  const borderColor = isError
    ? colors.red
    : colors.isDark
      ? '#626F26'
      : '#B5C77A';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.position,
        {
          bottom: bottomOffset,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.container,
          {
            backgroundColor: background,
            borderColor,
          },
        ]}
      >
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: iconBackground,
            },
          ]}
        >
          <Ionicons
            name={
              isError
                ? 'alert-circle-outline'
                : isInfo
                  ? 'information-circle-outline'
                  : 'shield-checkmark-outline'
            }
            size={24}
            color={colors.black}
          />
        </View>

        <Text
          accessibilityRole="alert"
          style={[
            styles.message,
            {
              color: colors.text,
            },
          ]}
        >
          {toast.message}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          onPress={hideToast}
          hitSlop={10}
          style={styles.close}
        >
          <Ionicons
            name="close"
            size={17}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    elevation: 20,
  },

  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 15,
    padding: 14,
    minHeight: 66,
    gap: 12,
  },

  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },

  close: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
