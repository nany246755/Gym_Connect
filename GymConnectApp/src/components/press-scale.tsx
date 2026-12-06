import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

// Strong ease-out: responds instantly, settles softly.
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

type PressScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; // the visible, shrinking box
  containerStyle?: StyleProp<ViewStyle>; // layout in the parent, e.g. flex: 1
  children: ReactNode;
};

// Pressable that shrinks to 97% while held, so every tap feels heard. Release is a touch slower
// than press so the button springs back rather than snapping.
export function PressScale({ style, containerStyle, children, disabled, onPressIn, onPressOut, ...rest }: PressScaleProps) {
  const scale = useSharedValue(1);
  // .get()/.set() instead of .value: the React Compiler treats hook values as read-only.
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      accessibilityRole="button"
      style={containerStyle}
      disabled={disabled}
      onPressIn={(e) => {
        scale.set(withTiming(0.97, { duration: 110, easing: EASE_OUT }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, { duration: 180, easing: EASE_OUT }));
        onPressOut?.(e);
      }}
      {...rest}>
      <Animated.View style={[style, pressed]}>{children}</Animated.View>
    </Pressable>
  );
}
