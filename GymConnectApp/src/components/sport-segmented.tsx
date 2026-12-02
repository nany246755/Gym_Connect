import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { SportFonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const PAD = 4;
const SLIDE = { duration: 240, easing: Easing.bezier(0.23, 1, 0.32, 1) };

type SportSegmentedProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

// Sport-style segmented control: a lime indicator slides under the chosen option.
export function SportSegmented<T extends string>({ options, value, onChange, accessibilityLabel }: SportSegmentedProps<T>) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.indexOf(value));
  const segment = width ? (width - PAD * 2) / options.length : 0;

  // Jumps into place on first layout, slides on every change after that.
  const x = useSharedValue(0);
  const laidOut = useRef(0);
  useEffect(() => {
    if (!segment) return;
    const target = index * segment;
    if (laidOut.current !== width || reduceMotion) {
      laidOut.current = width;
      x.value = target;
    } else {
      x.value = withTiming(target, SLIDE);
    }
  }, [index, segment, width, reduceMotion, x]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.sportBackground, borderColor: theme.sportBorder }]}>
      {segment > 0 && (
        <Animated.View style={[styles.indicator, { width: segment, backgroundColor: theme.sportLime }, indicator]} />
      )}
      {options.map((option) => {
        const on = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(option)}
            style={styles.option}>
            <Text style={[styles.label, { color: on ? theme.sportOnLime : theme.sportTextSecondary }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderWidth: 1, borderRadius: 14, padding: PAD },
  indicator: { position: 'absolute', top: PAD, bottom: PAD, left: PAD, borderRadius: 10 },
  option: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: SportFonts.bodyBold, fontSize: 17 },
});
