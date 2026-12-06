import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MEMBER_TAB_BAR_SPACE } from '@/components/member-tab-bar';
import { PressScale } from '@/components/press-scale';
import { SportButton } from '@/components/sport-button';
import { WeightPlates } from '@/components/weight-plates';
import { Icons, type IconName } from '@/constants/icons';
import { MaxContentWidth, SportFonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { useMemberDashboard } from '@/logic/use-member-dashboard';
import type { ActivityKind } from '@/types/branch-activity';

// The teammate's Equipment Availability screen (src/app/member/equipment/index.tsx).
const EQUIPMENT = '/member/equipment' as Href;

// Sections slide up one after another when the screen opens.
const enter = (step: number) => FadeInDown.duration(380).delay(step * 70);

// Member Dashboard: greeting, check-in, equipment availability and live branch activity.
export default function MemberDashboardScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { data, loading, error, retry } = useMemberDashboard();

  if (loading || !data.branch || !data.counts) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.sportBackground }]}>
        {error ? (
          <View style={styles.loadFailed} accessibilityRole="alert">
            <SymbolView name={Icons.warning} size={34} tintColor={theme.sportRed} />
            <Text style={[styles.body, styles.center, { color: theme.sportText }]}>{error}</Text>
            <SportButton icon={Icons.reset} title="Try again" onPress={retry} />
          </View>
        ) : (
          <ActivityIndicator color={theme.sportLime} />
        )}
      </View>
    );
  }

  const { branch, counts } = data;
  const shortName = branch.name.replace(/ Branch$/, '');

  const tiles: { label: string; count: number; icon: IconName; badge: string; onBadge: string; number: string; bg: string; border: string }[] = [
    {
      label: 'Available',
      count: counts.Available,
      icon: Icons.check,
      badge: theme.sportLime,
      onBadge: theme.sportOnLime,
      number: theme.sportText,
      bg: theme.sportAvailableBackground,
      border: theme.sportAvailableBorder,
    },
    {
      label: 'Occupied',
      count: counts.Occupied,
      icon: Icons.close,
      badge: theme.sportRed,
      onBadge: '#FFFFFF',
      number: theme.sportRed,
      bg: theme.sportOccupiedBackground,
      border: theme.sportOccupiedBorder,
    },
    {
      label: 'Soon',
      count: counts.AvailableSoon,
      icon: Icons.clock,
      badge: theme.sportSoonIcon,
      onBadge: theme.sportBackground,
      number: theme.sportText,
      bg: theme.sportSoonBackground,
      border: theme.sportSoonBorder,
    },
  ];

  const activityIcon: Record<ActivityKind, 'people' | 'check'> = {
    SpotRequest: 'people',
    EquipmentFree: 'check',
    CheckIn: 'check',
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: MEMBER_TAB_BAR_SPACE + insets.bottom }}>
        {/* Weight plates bleed off the right edge behind the greeting and fade out behind the
            check-in card. The frame clips them sideways so the page never scrolls horizontally. */}
        <View style={[styles.platesFrame, { height: insets.top + 360 }]} pointerEvents="none">
          <View style={[styles.plates, { top: insets.top + 60 }]}>
            <WeightPlates size={260} />
          </View>
        </View>
        <View style={[styles.hero, { paddingTop: insets.top + 20 }]}>
          <View style={styles.inner}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={[styles.brand, { color: theme.sportBrand }]}>GYM CONNECT</Text>
                {theme.sportBrand !== theme.sportLime && <View style={[styles.brandBar, { backgroundColor: theme.sportLime }]} />}
              </View>
              <Pressable
                onPress={() => router.push('/member/profile')}
                accessibilityRole="button"
                accessibilityLabel="Open your profile"
                hitSlop={8}
                style={[styles.avatar, { backgroundColor: theme.sportLime }]}>
                <Text style={[styles.avatarText, { color: theme.sportOnLime }]}>{data.initials}</Text>
              </Pressable>
            </View>
            <Animated.Text entering={enter(0)} style={[styles.greeting, { color: theme.sportText }]}>
              {data.greeting.replace(', ', ',\n')}
            </Animated.Text>
            <Animated.Text entering={enter(1)} style={[styles.body, styles.schedule, { color: theme.sportTextSecondary }]}>
              {data.schedule}
            </Animated.Text>
          </View>
        </View>

        <View style={[styles.inner, styles.content]}>
          {/* Check-in card */}
          <Animated.View
            entering={enter(2)}
            style={[styles.checkIn, { backgroundColor: theme.sportCheckInBackground, borderColor: theme.sportTeal }]}>
            <View style={styles.row}>
              <SymbolView name={Icons.branch} size={22} tintColor={theme.sportText} />
              <Text style={[styles.bodyBold, styles.flex, { color: theme.sportText }]}>{branch.name}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.sportTeal }]} />
            {data.checkedIn ? (
              <>
                <View style={styles.row}>
                  <LiveDot color={theme.sportLime} />
                  <Text style={[styles.cardHeading, { color: theme.sportText }]}>You&apos;re checked in</Text>
                </View>
                <Text style={[styles.body, { color: theme.sportTextSecondary }]}>
                  Since {data.checkedInSince} · {branch.checkedInCount} members here
                </Text>
                <PressScale
                  onPress={() => router.push('/member/branch')}
                  accessibilityLabel="Check out"
                  style={[styles.button, styles.buttonOutline, { borderColor: theme.sportText }]}>
                  <Text style={[styles.buttonText, { color: theme.sportText }]}>Check out</Text>
                </PressScale>
              </>
            ) : (
              <>
                <Text style={[styles.cardHeading, { color: theme.sportText }]}>You&apos;re not checked in</Text>
                <Text style={[styles.body, { color: theme.sportTextSecondary }]}>
                  Check in to mark equipment and ask for a spotter.
                </Text>
                <PressScale
                  onPress={() => router.push('/member/branch')}
                  accessibilityLabel={`Check in to ${shortName}`}
                  style={[styles.button, { backgroundColor: theme.sportLime }]}>
                  <Text style={[styles.buttonText, { color: theme.sportOnLime }]}>Check in to {shortName}</Text>
                </PressScale>
              </>
            )}
          </Animated.View>

          {error && (
            <Text style={[styles.body, { color: theme.sportRed }]} accessibilityRole="alert">
              {error}
            </Text>
          )}

          {/* Equipment availability */}
          <Animated.View entering={enter(3)} style={styles.section}>
            <View style={styles.row}>
              <Text style={[styles.sectionTitle, styles.flex, { color: theme.sportText }]}>Equipment availability</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View all equipment"
                hitSlop={12}
                style={styles.viewAll}
                onPress={() => router.push(EQUIPMENT)}>
                <Text style={[styles.body, { color: theme.sportText }]}>View all</Text>
                <SymbolView name={Icons.next} size={18} tintColor={theme.sportText} />
              </Pressable>
            </View>
            <View style={styles.tiles}>
              {tiles.map((t) => (
                <View
                  key={t.label}
                  style={[styles.tile, { backgroundColor: t.bg, borderColor: t.border }]}
                  accessibilityLabel={`${t.count} ${t.label}`}>
                  <View style={styles.row}>
                    <View style={[styles.badge, { backgroundColor: t.badge }]}>
                      <SymbolView name={t.icon} size={15} tintColor={t.onBadge} />
                    </View>
                    <Text style={[styles.tileCount, { color: t.number }]}>{t.count}</Text>
                  </View>
                  <Text style={[styles.bodyBold, { color: theme.sportText }]}>{t.label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.actions}>
              <ActionCard
                icon={Icons.search}
                title="Find equipment"
                note="Live gym floor"
                onPress={() => router.push(EQUIPMENT)}
              />
              <ActionCard
                icon={Icons.partners}
                title="Spot me"
                note={data.checkedIn ? 'Ask nearby members' : 'Check-in required'}
                onPress={() => router.push(data.checkedIn ? '/member/spotting' : '/member/branch')}
              />
            </View>
            <ActionCard
              wide
              icon={Icons.timer}
              title="Rest timer"
              note="Time your rest between sets"
              onPress={() => router.push('/member/timer')}
            />
          </Animated.View>

          {/* Branch activity */}
          <Animated.View entering={enter(4)} style={styles.section}>
            <View>
              <Text style={[styles.sectionTitle, { color: theme.sportText }]}>Branch activity</Text>
              <Text style={[styles.body, { color: theme.sportTextSecondary }]}>Live at {branch.name}</Text>
            </View>
            <View style={[styles.card, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
              {data.activity.length === 0 ? (
                <Text style={[styles.body, { color: theme.sportTextSecondary }]}>Nothing new at this branch yet.</Text>
              ) : (
                data.activity.map((a, i) => (
                  <View
                    key={a.id}
                    style={[styles.row, styles.feedRow, i > 0 && { borderTopWidth: 1, borderColor: theme.sportBorder }]}>
                    {activityIcon[a.kind] === 'check' ? (
                      <View style={[styles.badge, { backgroundColor: theme.sportLime }]}>
                        <SymbolView name={Icons.check} size={15} tintColor={theme.sportOnLime} />
                      </View>
                    ) : (
                      <SymbolView name={Icons.partners} size={24} tintColor={theme.sportIcon} />
                    )}
                    <Text style={[styles.bodyBold, styles.flex, { color: theme.sportText }]}>{a.text}</Text>
                    <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{a.ago}</Text>
                  </View>
                ))
              )}
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

// Shortcut card: outline icon, title, note and a chevron. `wide` lays it out as one full-width row.
function ActionCard({
  icon,
  title,
  note,
  wide,
  onPress,
}: {
  icon: IconName;
  title: string;
  note: string;
  wide?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const text = (
    <View style={styles.flex}>
      <Text style={[styles.cardTitle, { color: theme.sportText }]}>{title}</Text>
      <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{note}</Text>
    </View>
  );
  return (
    <View style={wide ? undefined : styles.flex}>
      <PressScale
        onPress={onPress}
        accessibilityLabel={`${title}. ${note}`}
        style={[styles.card, wide && styles.wideCard, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
        {wide ? (
          <View style={styles.row}>
            <SymbolView name={icon} size={30} tintColor={theme.sportIcon} />
            {text}
            <SymbolView name={Icons.next} size={20} tintColor={theme.sportText} />
          </View>
        ) : (
          <>
            {/* Chevron sits beside the icon so the title gets the card's full width. */}
            <View style={styles.row}>
              <View style={styles.flex}>
                <SymbolView name={icon} size={28} tintColor={theme.sportIcon} />
              </View>
              <SymbolView name={Icons.next} size={20} tintColor={theme.sportText} />
            </View>
            {text}
          </>
        )}
      </PressScale>
    </View>
  );
}

// Lime dot that gently pulses while the member is checked in (still when reduced motion is on).
function LiveDot({ color }: { color: string }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(0.35, { duration: 900 }), -1, true);
  }, [reduceMotion, opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.liveDot, { backgroundColor: color }, pulse]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  loadFailed: { alignItems: 'center', gap: 14, paddingHorizontal: 32 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20 },
  hero: { paddingBottom: 20 },
  platesFrame: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  plates: { position: 'absolute', right: -60 },
  brand: { fontFamily: SportFonts.headingBold, fontSize: 20, letterSpacing: 1.5 },
  brandBar: { width: 34, height: 4, borderRadius: 2, marginTop: 2 },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: SportFonts.headingBold, fontSize: 19 },
  greeting: { fontFamily: SportFonts.headingBold, fontSize: 42, lineHeight: 50, marginTop: 28, maxWidth: '72%' },
  schedule: { marginTop: 6, maxWidth: '72%' },
  content: { gap: 24 },
  body: { fontFamily: SportFonts.body, fontSize: 17, lineHeight: 22 },
  bodyBold: { fontFamily: SportFonts.bodyBold, fontSize: 18, lineHeight: 23 },
  small: { fontFamily: SportFonts.body, fontSize: 15, lineHeight: 19 },
  checkIn: { borderWidth: 1.5, borderRadius: 20, padding: 18, gap: 10 },
  divider: { height: 1, marginVertical: 2, opacity: 0.8 },
  cardHeading: { fontFamily: SportFonts.heading, fontSize: 27, lineHeight: 34 },
  button: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  buttonOutline: { borderWidth: 1.5 },
  buttonText: { fontFamily: SportFonts.heading, fontSize: 20 },
  liveDot: { width: 12, height: 12, borderRadius: 6 },
  section: { gap: 12 },
  sectionTitle: { fontFamily: SportFonts.heading, fontSize: 27, lineHeight: 34 },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, gap: 4 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileCount: { fontFamily: SportFonts.heading, fontSize: 30, lineHeight: 36 },
  actions: { flexDirection: 'row', gap: 10 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  wideCard: { paddingVertical: 18 },
  cardTitle: { fontFamily: SportFonts.heading, fontSize: 19, lineHeight: 25 },
  feedRow: { paddingVertical: 14, gap: 14 },
});
