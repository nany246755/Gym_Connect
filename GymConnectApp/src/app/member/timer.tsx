import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '@/components/press-scale';
import { SportChip } from '@/components/sport-chip';
import { Icons } from '@/constants/icons';
import { MaxContentWidth, SportFonts } from '@/constants/theme';
import { ProgressRing } from '@/features/timer/progress-ring';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { ADJUST_SEC, formatClock, PRESETS_SEC } from '@/logic/rest-timer';
import { useRestTimer } from '@/logic/use-rest-timer';

const RING_SIZE = 280;
const FINAL_SECONDS_MS = 3000; // the ring turns red for the last 3 seconds, matching the haptic taps

const STATUS_LABEL = {
  idle: 'Ready',
  running: 'Remaining',
  paused: 'Paused'
} as const;

// Sections slide up one after another when the screen opens.
const enter = (step: number) => FadeInDown.duration(380).delay(step * 60);

// Back to wherever the timer was opened from, or the dashboard when opened directly.
const goBack = () => (router.canGoBack() ? router.back() : router.dismissTo('/member/dashboard'));

// Screen 7 — Rest Timer (FR-4). Optional `?exercise=Bench Press` comes from Equipment Details.
export default function RestTimerScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();
  const { data, loading, error, start, pause, reset, adjust, selectPreset, toggleVibrate, resetSets } =
    useRestTimer();

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.sportBackground }]}>
        <ActivityIndicator color={theme.sportLime} />
      </View>
    );
  }

  const running = data.status === 'running';
  const finalSeconds = running && data.remainingMs <= FINAL_SECONDS_MS;
  const ringColor = finalSeconds ? theme.sportRed : theme.sportLime;
  const clock = formatClock(data.remainingMs);
  const [minutes, seconds] = clock.split(':').map(Number);
  const mainLabel = running ? 'Pause' : data.status === 'paused' ? 'Resume' : 'Start';

  return (
    <View style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 }]}>
        {/* Header */}
        <View style={styles.row}>
          <PressScale
            onPress={goBack}
            accessibilityLabel="Back"
            hitSlop={6}
            style={[styles.backButton, { borderColor: theme.sportBorder, backgroundColor: theme.sportSurface }]}>
            <SymbolView name={Icons.back} size={20} tintColor={theme.sportText} />
          </PressScale>
          <View style={styles.flex}>
            <Text style={[styles.brand, { color: theme.sportBrand }]}>GYM CONNECT</Text>
            {theme.sportBrand !== theme.sportLime && <View style={[styles.brandBar, { backgroundColor: theme.sportLime }]} />}
          </View>
        </View>

        <Animated.View entering={enter(0)}>
          <Text style={[styles.title, { color: theme.sportText }]}>Rest timer</Text>
          <Text style={[styles.body, { color: theme.sportTextSecondary }]}>
            {exercise ? `${exercise} · rest between your sets` : 'Rest between your working sets'}
          </Text>
        </Animated.View>

        {/* Set counter */}
        <Animated.View entering={enter(1)} style={styles.row}>
          <View style={[styles.setPill, { backgroundColor: theme.sportLime }]}>
            <SymbolView name={Icons.training} size={16} tintColor={theme.sportOnLime} />
            <Text style={[styles.setText, { color: theme.sportOnLime }]}>SET {data.setNumber}</Text>
          </View>
          <View style={styles.flex} />
          {data.setNumber > 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start sets over from 1"
              onPress={resetSets}
              hitSlop={8}
              style={styles.textButton}>
              <SymbolView name={Icons.reset} size={16} tintColor={theme.sportText} />
              <Text style={[styles.bodyBold, { color: theme.sportText }]}>Start over</Text>
            </Pressable>
          )}
        </Animated.View>

        {/* Stopwatch ring */}
        <Animated.View entering={enter(2)} style={styles.ringRow}>
          <ProgressRing
            size={RING_SIZE}
            strokeWidth={16}
            progress={data.progress}
            color={ringColor}
            trackColor={theme.sportSurface}
            tickColor={theme.sportBorder}>
            <Text
              accessibilityRole="timer"
              accessibilityLabel={`${minutes} minutes ${seconds} seconds, ${STATUS_LABEL[data.status]}`}
              style={[styles.clock, { color: finalSeconds ? theme.sportRed : theme.sportText }]}>
              {clock}
            </Text>
            <Text style={[styles.eyebrow, { color: data.status === 'paused' ? theme.sportSoonIcon : theme.sportTextSecondary }]}>
              {STATUS_LABEL[data.status]}
            </Text>
          </ProgressRing>
        </Animated.View>

        {/* Controls: −15s · start/pause · +15s */}
        <Animated.View entering={enter(3)} style={styles.controls}>
          <PressScale
            onPress={() => adjust(-ADJUST_SEC)}
            accessibilityLabel={`Remove ${ADJUST_SEC} seconds`}
            style={[styles.sideButton, { borderColor: theme.sportBorder, backgroundColor: theme.sportSurface }]}>
            <Text style={[styles.sideText, { color: theme.sportText }]}>−{ADJUST_SEC}s</Text>
          </PressScale>
          <View style={styles.mainColumn}>
            <PressScale
              onPress={running ? pause : start}
              accessibilityLabel={mainLabel}
              style={[styles.mainButton, { backgroundColor: theme.sportLime }]}>
              <SymbolView name={running ? Icons.pause : Icons.play} size={40} tintColor={theme.sportOnLime} />
            </PressScale>
            <Text style={[styles.mainLabel, { color: theme.sportText }]}>{mainLabel}</Text>
          </View>
          <PressScale
            onPress={() => adjust(ADJUST_SEC)}
            accessibilityLabel={`Add ${ADJUST_SEC} seconds`}
            style={[styles.sideButton, { borderColor: theme.sportBorder, backgroundColor: theme.sportSurface }]}>
            <Text style={[styles.sideText, { color: theme.sportText }]}>+{ADJUST_SEC}s</Text>
          </PressScale>
        </Animated.View>

        <PressScale
          onPress={reset}
          disabled={data.status === 'idle'}
          accessibilityLabel="Reset"
          containerStyle={styles.resetContainer}
          style={[styles.resetButton, { borderColor: theme.sportBorder }, data.status === 'idle' && styles.disabled]}>
          <SymbolView name={Icons.reset} size={18} tintColor={theme.sportText} />
          <Text style={[styles.bodyBold, { color: theme.sportText }]}>Reset</Text>
        </PressScale>

        {/* Rest length presets */}
        <Animated.View entering={enter(4)} style={[styles.card, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
          <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>Rest length</Text>
          <View style={styles.presets} accessibilityRole="radiogroup">
            {PRESETS_SEC.map((sec) => (
              <SportChip
                key={sec}
                label={`${sec}s`}
                selected={data.durationSec === sec}
                accessibilityLabel={`${sec} seconds rest`}
                onPress={() => selectPreset(sec)}
                containerStyle={styles.flex}
              />
            ))}
          </View>
        </Animated.View>

        {/* Vibration */}
        <Animated.View entering={enter(5)} style={[styles.card, styles.row, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
          <View style={[styles.iconBadge, { backgroundColor: theme.sportLime }]}>
            <SymbolView name={Icons.vibrate} size={20} tintColor={theme.sportOnLime} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.bodyBold, { color: theme.sportText }]}>Vibrate when finished</Text>
            <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Taps on the last 3 seconds, a buzz at zero</Text>
          </View>
          <Switch
            accessibilityLabel="Vibrate when finished"
            value={data.vibrate}
            onValueChange={toggleVibrate}
            trackColor={{ true: theme.sportLime, false: theme.sportBorder }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={theme.sportBorder}
            // Web ignores thumbColor when on and uses its own teal; this keeps the knob white.
            {...{ activeThumbColor: '#FFFFFF' }}
          />
        </Animated.View>

        {error && (
          <Text style={[styles.small, { color: theme.sportRed }]} accessibilityRole="alert">
            {error}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20, gap: 20 },

  backButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: SportFonts.headingBold, fontSize: 20, letterSpacing: 1.5 },
  brandBar: { width: 34, height: 4, borderRadius: 2, marginTop: 2 },
  title: { fontFamily: SportFonts.headingBold, fontSize: 40, lineHeight: 48 },

  body: { fontFamily: SportFonts.body, fontSize: 17, lineHeight: 22 },
  bodyBold: { fontFamily: SportFonts.bodyBold, fontSize: 17, lineHeight: 22 },
  small: { fontFamily: SportFonts.body, fontSize: 15, lineHeight: 19 },
  eyebrow: { fontFamily: SportFonts.bodyBold, fontSize: 14, letterSpacing: 1.5, textTransform: 'uppercase' },

  setPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999 },
  setText: { fontFamily: SportFonts.headingBold, fontSize: 17, letterSpacing: 1 },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },

  ringRow: { alignItems: 'center', paddingVertical: 4 },
  clock: { fontFamily: SportFonts.headingBold, fontSize: 76, lineHeight: 86, fontVariant: ['tabular-nums'] },

  controls: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 24 },
  sideButton: { width: 68, height: 68, borderRadius: 34, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  sideText: { fontFamily: SportFonts.heading, fontSize: 18 },
  mainColumn: { alignItems: 'center', gap: 8 },
  mainButton: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  mainLabel: { fontFamily: SportFonts.heading, fontSize: 18 },

  resetContainer: { alignSelf: 'center' },
  resetButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 20, borderWidth: 1.5, borderRadius: 999 },
  disabled: { opacity: 0.38 },

  card: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 12 },
  presets: { flexDirection: 'row', gap: 8 },
  iconBadge: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
