import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Image as RNImage, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/bottom-sheet';
import { MEMBER_TAB_BAR_SPACE, useHideMemberTabBar } from '@/components/member-tab-bar';
import { PressScale } from '@/components/press-scale';
import { SportChip } from '@/components/sport-chip';
import { SportSegmented } from '@/components/sport-segmented';
import { WeightPlates } from '@/components/weight-plates';
import { Icons, type IconName } from '@/constants/icons';
import { MaxContentWidth, SportFonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { isBranchOpen } from '@/logic/branchAvailability';
import { formatTime, initials, isLaterTime, memberSince, SCHEDULE_SLOTS, sessionLength } from '@/logic/profile';
import { useProfile } from '@/logic/use-profile';
import type { Branch } from '@/types/branch';
import { APPEARANCE_MODES } from '@/types/settings';
import { FITNESS_LEVELS, TRAINING_STYLES, WEEK_DAYS } from '@/types/user';

const AVATAR_SIZE = 104;
const LAST_SLOT = SCHEDULE_SLOTS[SCHEDULE_SLOTS.length - 1];
const SAVE_BAR_SPACE = 110;

// Keep Profile's short display names while sharing the complete branch names.
const shortBranchName = (name: string) => name.replace(/ Branch$/, '');

// Sections slide up one after another when the screen opens.
const enter = (step: number) => FadeInDown.duration(380).delay(step * 60);

// Screen 8 — Member Profile (FR-9).
export default function ProfileScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();

  const [sheet, setSheet] = useState<'branch' | 'from' | 'to' | null>(null);
  const timeScroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const {
    logout,
    data,
    loading,
    error,
    setFitnessLevel,
    toggleTrainingStyle,
    toggleDay,
    setScheduleFrom,
    setScheduleTo,
    setHomeBranch,
    setVisibleInSearch,
    pickAvatar,
    setAppearance,
    save,
    discard,
  } = useProfile();

  // The Save bar takes the nav bar's place while it shows.
  const showSaveBar = data.dirty || data.justSaved;
  useHideMemberTabBar(showSaveBar);

  const user = data.user;

  if (loading || !user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.sportBackground }]}>
        {loading ? (
          <ActivityIndicator color={theme.sportLime} />
        ) : (
          <Text style={[styles.body, { color: theme.sportTextSecondary }]}>{error}</Text>
        )}
      </View>
    );
  }

  const { errors } = data;
  const branch = data.branches.find((b) => b.id === user.homeBranchId);
  const pickingTime = sheet === 'from' || sheet === 'to';
  const selectedSlot = sheet === 'from' ? user.scheduleFrom : user.scheduleTo;

  // End times must be later than the start.
  const slotEnabled = (slot: string) => (sheet === 'to' ? isLaterTime(slot, user.scheduleFrom) : slot !== LAST_SLOT);
  const scrollTarget = slotEnabled(selectedSlot) ? selectedSlot : SCHEDULE_SLOTS.find(slotEnabled);

  const stats = [
    [String(user.scheduleDays.length), 'Days / week'],
    [sessionLength(user.scheduleFrom, user.scheduleTo), 'Per session'],
    [memberSince(user.createdAt), 'Member since'],
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <ScrollView
        contentContainerStyle={{
          paddingBottom: (showSaveBar ? SAVE_BAR_SPACE : MEMBER_TAB_BAR_SPACE) + insets.bottom,
        }}>
        {/* Weight plates behind the athlete card, fading out behind the stats. */}
        <View style={[styles.platesFrame, { height: insets.top + 300 }]} pointerEvents="none">
          <View style={[styles.plates, { top: insets.top + 8 }]}>
            <WeightPlates size={230} />
          </View>
        </View>

        {/* Athlete card */}
        <View style={[styles.inner, { paddingTop: insets.top + 20 }]}>
          <Text style={[styles.brand, { color: theme.sportBrand }]}>GYM CONNECT</Text>
          {theme.sportBrand !== theme.sportLime && <View style={[styles.brandBar, { backgroundColor: theme.sportLime }]} />}

          <Animated.View entering={enter(0)} style={styles.athlete}>
            <PressScale
              onPress={pickAvatar}
              accessibilityLabel="Change profile photo"
              style={[styles.avatarRing, { borderColor: theme.sportLime }]}>
              <View style={[styles.avatar, { backgroundColor: theme.sportSurface }]}>
                {user.avatarUrl ? (
                  <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} contentFit="cover" />
                ) : (
                  <Text style={[styles.avatarInitials, { color: theme.sportText }]}>{initials(user.fullName)}</Text>
                )}
              </View>
              <View style={[styles.cameraBadge, { backgroundColor: theme.sportLime, borderColor: theme.sportBackground }]}>
                <SymbolView name={Icons.camera} size={16} tintColor={theme.sportOnLime} />
              </View>
            </PressScale>

            <View style={styles.flex}>
              <Text style={[styles.name, { color: theme.sportText }]} numberOfLines={2}>
                {user.fullName.toUpperCase()}
              </Text>
              <Text style={[styles.small, { color: theme.sportTextSecondary }]} numberOfLines={1}>
                {user.email}
              </Text>
              <View style={styles.pills}>
                <View style={[styles.pill, { backgroundColor: theme.sportLime }]}>
                  <SymbolView name={Icons.training} size={14} tintColor={theme.sportOnLime} />
                  <Text style={[styles.pillText, { color: theme.sportOnLime }]}>{user.fitnessLevel}</Text>
                </View>
                {branch && (
                  <View style={[styles.pill, styles.pillOutline, { borderColor: theme.sportTeal }]}>
                    <SymbolView name={Icons.branch} size={14} tintColor={theme.sportText} />
                    <Text style={[styles.pillText, { color: theme.sportText }]}>{shortBranchName(branch.name)}</Text>
                  </View>
                )}
              </View>
            </View>
          </Animated.View>
        </View>

        <View style={[styles.inner, styles.content]}>
          {/* Scoreboard */}
          <Animated.View
            entering={enter(1)}
            style={[styles.stats, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
            {stats.map(([value, label], i) => (
              <View key={label} style={[styles.stat, i > 0 && { borderLeftWidth: 1, borderColor: theme.sportBorder }]}>
                {/* Longer values like "Oct 2026" step down a size so they fit the cell. */}
                <Text
                  style={[styles.statValue, value.length > 4 && styles.statValueLong, { color: theme.sportText }]}
                  numberOfLines={1}>
                  {value}
                </Text>
                <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{label}</Text>
              </View>
            ))}
          </Animated.View>

          {/* Training */}
          <Section step={2} icon={Icons.training} title="Training">
            <Eyebrow>Fitness level</Eyebrow>
            <SportSegmented
              accessibilityLabel="Fitness level"
              options={FITNESS_LEVELS}
              value={user.fitnessLevel}
              onChange={setFitnessLevel}
            />
            <Eyebrow>Training styles</Eyebrow>
            <View style={styles.wrap}>
              {TRAINING_STYLES.map((style) => (
                <SportChip
                  key={style}
                  multiple
                  check
                  label={style}
                  selected={user.trainingStyles.includes(style)}
                  onPress={() => toggleTrainingStyle(style)}
                />
              ))}
            </View>
            <FieldError message={errors.trainingStyles} />
          </Section>

          {/* Schedule */}
          <Section step={3} icon={Icons.schedule} title="Schedule">
            <Eyebrow>Training days</Eyebrow>
            <View style={styles.days}>
              {WEEK_DAYS.map((day) => (
                <SportChip
                  key={day}
                  multiple
                  label={day[0]}
                  accessibilityLabel={day}
                  selected={user.scheduleDays.includes(day)}
                  onPress={() => toggleDay(day)}
                  containerStyle={styles.dayCell}
                  style={styles.day}
                />
              ))}
            </View>

            <Eyebrow>Session time</Eyebrow>
            <View style={styles.row}>
              {(
                [
                  ['from', 'From', user.scheduleFrom],
                  ['to', 'To', user.scheduleTo],
                ] as const
              ).map(([key, label, value]) => (
                <PressScale
                  key={key}
                  accessibilityLabel={`${label} ${formatTime(value)}, change`}
                  onPress={() => setSheet(key)}
                  containerStyle={styles.flex}
                  style={[
                    styles.timeBox,
                    {
                      backgroundColor: theme.sportBackground,
                      borderColor: key === 'to' && errors.scheduleTime ? theme.sportRed : theme.sportBorder,
                    },
                  ]}>
                  <View style={styles.flex}>
                    <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{label}</Text>
                    <Text style={[styles.time, { color: theme.sportText }]}>{formatTime(value)}</Text>
                  </View>
                  <SymbolView name={Icons.clock} size={20} tintColor={theme.sportIcon} />
                </PressScale>
              ))}
            </View>
            <FieldError message={errors.scheduleDays ?? errors.scheduleTime} />
          </Section>

          {/* Home branch */}
          <Section step={4} icon={Icons.branch} title="Home branch">
            {branch && (
              <PressScale
                accessibilityLabel={`Home branch ${shortBranchName(branch.name)}, change`}
                onPress={() => setSheet('branch')}
                style={[styles.branchBox, { backgroundColor: theme.sportBackground, borderColor: theme.sportBorder }]}>
                <BranchInfo branch={branch} />
                <SymbolView name={Icons.next} size={22} tintColor={theme.sportText} />
              </PressScale>
            )}

            <View style={[styles.row, styles.divider, { borderColor: theme.sportBorder }]}>
              <View style={styles.flex}>
                <Text style={[styles.bodyBold, { color: theme.sportText }]}>Show me in partner search</Text>
                <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                  Members at {branch ? shortBranchName(branch.name) : 'your branch'} can find you
                </Text>
              </View>
              <Switch
                accessibilityLabel="Show me in partner search"
                value={user.visibleInSearch}
                onValueChange={setVisibleInSearch}
                trackColor={{ true: theme.sportLime, false: theme.sportBorder }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={theme.sportBorder}
                // Web ignores thumbColor when on and uses its own teal; this keeps the knob white.
                {...{ activeThumbColor: '#FFFFFF' }}
              />
            </View>
          </Section>

          {/* Theme */}
          <Section step={5} icon={Icons.theme} title="Theme">
            <SportSegmented
              accessibilityLabel="Theme"
              options={APPEARANCE_MODES}
              value={data.appearance}
              onChange={setAppearance}
            />
          </Section>

          {error && (
            <Text style={[styles.body, styles.center, { color: theme.sportRed }]} accessibilityRole="alert">
              {error}
            </Text>
          )}

          {/* Log Out */}
          <Pressable
            accessibilityRole="button"
            onPress={() => Alert.alert('Log out', 'Sign out of Gym Connect?', [{text:'Cancel',style:'cancel'},{text:'Log out',onPress:logout}])}
            style={({ pressed }) => [
              styles.logout,
              {
                borderColor: theme.border,
                backgroundColor: theme.backgroundElement,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <SymbolView
              name={ICONS.logout}
              size={18}
              tintColor={theme.danger}
            />

            <ThemedText
              type="smallBold"
              style={{
                color: theme.danger
              }}
            >
              Log out
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>

      {/* Save / Discard bar: slides up in place of the nav bar while there are changes. */}
      {showSaveBar && (
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[
            styles.saveBar,
            { backgroundColor: theme.sportNav, borderColor: theme.sportBorder, paddingBottom: insets.bottom + 16 },
          ]}>
          {data.dirty ? (
            <>
              <View style={[styles.row, styles.flex]}>
                <View style={[styles.unsavedDot, { backgroundColor: theme.sportRed }]} />
                <Text style={[styles.bodyBold, { color: theme.sportText }]}>Unsaved changes</Text>
              </View>
              <PressScale
                accessibilityLabel="Discard changes"
                onPress={discard}
                style={[styles.barButton, styles.barOutline, { borderColor: theme.sportBorder }]}>
                <Text style={[styles.barButtonText, { color: theme.sportText }]}>Discard</Text>
              </PressScale>
              <PressScale
                accessibilityLabel="Save profile"
                onPress={save}
                disabled={data.saving}
                style={[styles.barButton, { backgroundColor: theme.sportLime }, data.saving && styles.busy]}>
                <Text style={[styles.barButtonText, { color: theme.sportOnLime }]}>{data.saving ? 'Saving…' : 'Save'}</Text>
              </PressScale>
            </>
          ) : (
            <View style={[styles.row, styles.savedRow]} accessibilityRole="alert">
              <View style={[styles.checkBadge, { backgroundColor: theme.sportLime }]}>
                <SymbolView name={Icons.check} size={16} tintColor={theme.sportOnLime} />
              </View>
              <Text style={[styles.barButtonText, { color: theme.sportText }]}>Profile saved</Text>
            </View>
          )}
        </Animated.View>
      )}

      {/* Choose home branch */}
      <BottomSheet sport visible={sheet === 'branch'} title="Choose your home branch" onClose={() => setSheet(null)}>
        {data.branches.map((b) => {
          const selected = b.id === user.homeBranchId;
          return (
            <PressScale
              key={b.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={shortBranchName(b.name)}
              onPress={() => {
                setHomeBranch(b.id);
                setSheet(null);
              }}
              style={[
                styles.branchBox,
                {
                  backgroundColor: theme.sportBackground,
                  borderColor: selected ? theme.sportLime : theme.sportBorder,
                  borderWidth: selected ? 2 : 1,
                },
              ]}>
              <BranchInfo branch={b} />
              {selected && (
                <View style={[styles.checkBadge, { backgroundColor: theme.sportLime }]}>
                  <SymbolView name={Icons.check} size={16} tintColor={theme.sportOnLime} />
                </View>
              )}
            </PressScale>
          );
        })}
      </BottomSheet>

      {/* Time picker */}
      <BottomSheet
        sport
        visible={pickingTime}
        title={sheet === 'from' ? 'Start time' : `End time · after ${formatTime(user.scheduleFrom)}`}
        onClose={() => setSheet(null)}
        scrollRef={timeScroll}>
        <View key={sheet} style={styles.wrap}>
          {SCHEDULE_SLOTS.map((slot) => (
            <SportChip
              key={slot}
              label={formatTime(slot)}
              selected={slot === selectedSlot}
              disabled={!slotEnabled(slot)}
              onLayout={
                slot === scrollTarget
                  ? (e) =>
                    timeScroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 32), animated: false })
                  : undefined
              }
              onPress={() => {
                if (sheet === 'from') {
                  setScheduleFrom(slot);
                  setSheet(isLaterTime(user.scheduleTo, slot) ? null : 'to');
                } else {
                  setScheduleTo(slot);
                  setSheet(null);
                }
              }}
              style={styles.slot}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

// Profile card: lime icon badge, condensed title, then its fields.
function Section({ step, icon, title, children }: { step: number; icon: IconName; title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={enter(step)}
      style={[styles.card, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
      <View style={styles.row}>
        <View style={[styles.cardIcon, { backgroundColor: theme.sportLime }]}>
          <SymbolView name={icon} size={20} tintColor={theme.sportOnLime} />
        </View>
        <Text style={[styles.cardTitle, { color: theme.sportText }]}>{title}</Text>
      </View>
      {children}
    </Animated.View>
  );
}

// Branch photo, name, address, hours and an Open/Closed badge (same rule as Branch Selection).
function BranchInfo({ branch }: { branch: Branch }) {
  const theme = useTheme();
  const open = isBranchOpen(branch.openingTime, branch.closingTime, new Date());
  return (
    <View style={[styles.row, styles.flex, styles.branchInfo]}>
      {branch.image && <RNImage source={branch.image} style={styles.branchImage} resizeMode="cover" />}
      <View style={styles.flex}>
        <Text style={[styles.branchName, { color: theme.sportText }]}>{shortBranchName(branch.name)}</Text>
        <Text style={[styles.small, { color: theme.sportTextSecondary }]} numberOfLines={1}>
          {branch.address}
        </Text>
        <View style={styles.hoursRow}>
          <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
            {formatTime(branch.openingTime)} – {formatTime(branch.closingTime)}
          </Text>
          <View style={[styles.status, { backgroundColor: open ? theme.sportLime : theme.sportRed }]}>
            <Text style={[styles.statusText, { color: open ? theme.sportOnLime : '#131313' }]}>
              {open ? 'Open' : 'Closed'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// Small uppercase label above a field.
function Eyebrow({ children }: { children: string }) {
  const theme = useTheme();
  return <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{children}</Text>;
}

// Validation message under a field.
function FieldError({ message }: { message?: string }) {
  const theme = useTheme();
  if (!message) return null;
  return (
    <View style={styles.row} accessibilityRole="alert">
      <SymbolView name={Icons.warning} size={16} tintColor={theme.sportRed} />
      <Text style={[styles.small, styles.flex, { color: theme.sportRed }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20 },
  content: { gap: 16, marginTop: 24 },

  platesFrame: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', opacity: 0.45 },
  plates: { position: 'absolute', right: -90 },
  brand: { fontFamily: SportFonts.headingBold, fontSize: 20, letterSpacing: 1.5 },
  brandBar: { width: 34, height: 4, borderRadius: 2, marginTop: 2 },

  athlete: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 24 },
  avatarRing: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, borderWidth: 3, padding: 4 },
  avatar: { flex: 1, borderRadius: AVATAR_SIZE / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  avatarInitials: { fontFamily: SportFonts.headingBold, fontSize: 34 },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: SportFonts.headingBold, fontSize: 30, lineHeight: 36, letterSpacing: 0.5 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999 },
  pillOutline: { borderWidth: 1.5, paddingVertical: 3.5 },
  pillText: { fontFamily: SportFonts.bodyBold, fontSize: 15 },

  body: { fontFamily: SportFonts.body, fontSize: 17, lineHeight: 22 },
  bodyBold: { fontFamily: SportFonts.bodyBold, fontSize: 17, lineHeight: 22 },
  small: { fontFamily: SportFonts.body, fontSize: 15, lineHeight: 19 },
  eyebrow: { fontFamily: SportFonts.bodyBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },

  stats: { flexDirection: 'row', borderWidth: 1, borderRadius: 18, paddingVertical: 16 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 6 },
  statValue: { fontFamily: SportFonts.heading, fontSize: 28, lineHeight: 34 },
  statValueLong: { fontSize: 22 },

  card: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 14 },
  cardIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: SportFonts.heading, fontSize: 24, lineHeight: 30 },

  days: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  dayCell: { flex: 1, maxWidth: 46 },
  day: { width: '100%', aspectRatio: 1, minHeight: 0, paddingHorizontal: 0 },
  timeBox: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 64, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14 },
  time: { fontFamily: SportFonts.heading, fontSize: 22, lineHeight: 28 },

  branchBox: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12 },
  branchInfo: { gap: 12 },
  branchImage: { width: 64, height: 64, borderRadius: 12 },
  branchName: { fontFamily: SportFonts.heading, fontSize: 20, lineHeight: 25 },
  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  status: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: 999 },
  statusText: { fontFamily: SportFonts.bodyBold, fontSize: 13 },
  divider: { borderTopWidth: 1, paddingTop: 14 },

  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 54, borderWidth: 1.5, borderRadius: 14 },
  logoutText: { fontFamily: SportFonts.heading, fontSize: 19 },

  saveBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, paddingTop: 16, paddingHorizontal: 20 },
  unsavedDot: { width: 10, height: 10, borderRadius: 5 },
  barButton: { minHeight: 48, paddingHorizontal: 20, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  barOutline: { borderWidth: 1.5 },
  barButtonText: { fontFamily: SportFonts.heading, fontSize: 18 },
  busy: { opacity: 0.6 },
  savedRow: { flex: 1, justifyContent: 'center', minHeight: 48 },
  checkBadge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },

  slot: { width: '31%', paddingHorizontal: 0 },
});
