import * as Haptics from 'expo-haptics';
import { useEffect, useMemo } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

// A light-switch pull cord: drag the knob down past THRESHOLD and let go to flip Light/Dark.
// A tap does a short pull too. It hangs from its top and moves like a real cord: a slow sway
// while idle, it tilts toward the finger, and it bounces up and down after a pull.
// Self-contained so it can be removed in one place (see profile.tsx).

const KNOB = 26;
const HIT = 48; // touch area around the knob
const THRESHOLD = 36; // how far it must be pulled to switch
const MAX_PULL = 70; // beyond this the cord resists (rubber band)
const MAX_TILT = 25; // degrees the cord can lean toward the finger
const SWAY = 4; // degrees of the idle sway each side
const SWAY_TIME = 1600; // ms from the middle to one side and back is 2x this
// Bouncy on purpose: after a pull the knob flies up past its rest, then bounces down a few times.
const BOUNCE = { damping: 5, stiffness: 200, mass: 0.7 };
// Side-to-side swing back to the middle after a pull or a sideways drag.
const SWING = { damping: 4, stiffness: 90, mass: 0.8 };

// Slow pendulum sway that repeats forever: middle → right → left → middle.
function sway() {
  'worklet';
  const ease = Easing.inOut(Easing.sin);
  return withRepeat(
    withSequence(
      withTiming(SWAY, { duration: SWAY_TIME / 2, easing: ease }),
      withTiming(-SWAY, { duration: SWAY_TIME, easing: ease }),
      withTiming(0, { duration: SWAY_TIME / 2, easing: ease }),
    ),
    -1,
  );
}

type PullCordProps = {
  length: number; // cord length when resting, from the top of its container to the knob
  isDark: boolean;
  onToggle: () => void;
  // true while a finger holds the knob, so the screen can stop scrolling (the page stays put).
  onHoldChange?: (holding: boolean) => void;
};

export function PullCord({ length, isDark, onToggle, onHoldChange }: PullCordProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const pull = useSharedValue(0); // px the knob is below its rest (negative = above, while bouncing)
  const angle = useSharedValue(0); // degrees the whole cord leans from its top

  // Idle sway; off when the phone asks for reduced motion.
  useEffect(() => {
    angle.set(reduceMotion ? 0 : sway());
    return () => cancelAnimation(angle);
  }, [reduceMotion, angle]);

  // Rebuilt only when its inputs change (the theme flips after the pull ends, never mid-drag).
  // `.set()` instead of `.value =` keeps the React Compiler happy (Reanimated 4).
  const responder = useMemo(() => {
    // After a pull: swing back to the middle (from the side it leans to, or a small kick if it
    // was pulled straight), then return to the idle sway.
    const settle = (lean: number) => {
      if (reduceMotion) {
        angle.set(withTiming(0, { duration: 150 }));
        return;
      }
      const kick = Math.abs(lean) > 2 ? lean : 8;
      angle.set(withSequence(withTiming(kick, { duration: 120 }), withSpring(0, SWING), sway()));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false, // keep the drag even inside a ScrollView
      onPanResponderGrant: () => {
        onHoldChange?.(true); // on touch, before any movement
        cancelAnimation(angle);
        cancelAnimation(pull);
      },
      onPanResponderMove: (_, g) => {
        const dy = Math.max(0, g.dy);
        pull.set(dy <= MAX_PULL ? dy : MAX_PULL + (dy - MAX_PULL) * 0.2);
        // Lean toward the finger: the angle of the knob seen from the cord's top.
        const tilt = (Math.atan2(-g.dx, length + dy) * 180) / Math.PI;
        angle.set(Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt)));
      },
      onPanResponderRelease: (_, g) => {
        onHoldChange?.(false);
        const tapped = Math.abs(g.dy) < 4 && Math.abs(g.dx) < 4;
        if (reduceMotion) pull.set(withTiming(0, { duration: 120 }));
        else if (tapped) {
          // A tap: show a short pull, then bounce back.
          pull.set(withSequence(withTiming(THRESHOLD + 6, { duration: 110 }), withSpring(0, BOUNCE)));
        } else pull.set(withSpring(0, BOUNCE));
        settle(angle.get());
        if (tapped || g.dy > THRESHOLD) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); // no vibration on web
          onToggle();
        }
      },
      onPanResponderTerminate: () => {
        onHoldChange?.(false);
        pull.set(withSpring(0, BOUNCE));
        settle(angle.get());
      },
    });
  }, [onToggle, onHoldChange, reduceMotion, pull, angle, length]);

  // The cord never gets shorter than a third of its length, even at the top of a bounce.
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const cord = useAnimatedStyle(() => ({ height: Math.max(length / 3, length + pull.value) }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(length / 3 - length, pull.value) }],
  }));

  return (
    <Animated.View style={[styles.wrap, swing]} pointerEvents="box-none">
      <Animated.View style={[styles.cord, { backgroundColor: theme.sportTextSecondary }, cord]} />
      <Animated.View
        {...responder.panHandlers}
        style={[styles.hit, { top: length - (HIT - KNOB) / 2 }, knob]}
        accessible
        accessibilityRole="switch"
        accessibilityLabel="Dark mode pull cord"
        accessibilityHint="Pull to switch between light and dark mode"
        accessibilityState={{ checked: isDark }}
        onAccessibilityTap={onToggle}>
        <View style={[styles.knob, { backgroundColor: theme.sportRed, borderColor: theme.sportOnLime }]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Rotates around the top, where the cord hangs from, like a pendulum.
  wrap: { width: HIT, alignItems: 'center', transformOrigin: 'top' },
  cord: { width: 2, borderRadius: 1 },
  hit: { position: 'absolute', width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 2 },
});
