import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ComponentProps } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SportMemberHeader } from '@/components/member-page-header';
import { sportEquipmentStatusColors } from '@/constants/equipment-status-colors';
import { MaxContentWidth } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { equipmentTileImage, MUSCLE_LABEL } from '@/logic/equipment';
import type { EquipmentAlternative, ExerciseAlternative } from '@/logic/equipment-alternatives';
import type { EquipmentUsageAction } from '@/logic/equipment-usage';
import { useEquipmentDetails } from '@/logic/use-equipment-details';
import { MAX_EQUIPMENT_REPORT_NOTE_LENGTH, type ReportableEquipmentStatus } from '@/services/equipment-report-service';
import type { Equipment, EquipmentStatus } from '@/types/equipment';

// Static educational descriptions, not inventory or availability data.
type EquipmentContent = {
  classification?: string;
  description: string;
};

const EQUIPMENT_CONTENT: Record<string, EquipmentContent> = {
  'bench press': {
    classification: 'Compound',
    description:
      'Bench press station for chest-focused strength training.',
  },

  'chest press': {
    classification: 'Compound',
    description:
      'Pressing machine used for chest-focused strength training.',
  },

  'lat pulldown': {
    classification: 'Compound',
    description:
      'Cable-based pulling machine used to train the back.',
  },

  'seated row': {
    classification: 'Compound',
    description:
      'Seated pulling machine for back-focused strength training.',
  },

  'squat rack': {
    classification: 'Compound',
    description:
      'Barbell rack commonly used for squats and other strength exercises.',
  },

  'shoulder press': {
    classification: 'Compound',
    description:
      'Overhead pressing equipment used for shoulder strength training.',
  },

  'leg press': {
    classification: 'Compound',
    description:
      'Lower-body pressing machine primarily used for leg training.',
  },

  'smith machine': {
    classification: 'Strength',
    description:
      'Guided barbell equipment used for a range of resistance exercises.',
  },

  'cable machine': {
    classification: 'Strength',
    description:
      'Adjustable cable station for a variety of resistance exercises.',
  },

  'dumbbell set': {
    classification: 'Free weights',
    description:
      'Free weights suitable for a wide range of strength exercises.',
  },

  treadmill: {
    classification: 'Cardio',
    description:
      'Cardio equipment used for walking and running workouts.',
  },

  'spin bike': {
    classification: 'Cardio',
    description:
      'Stationary cycling equipment used for cardiovascular exercise.',
  },
};

function getEquipmentContent(
  equipment: Equipment
): EquipmentContent {
  const key = equipment.name.trim().toLowerCase();

  return (
    EQUIPMENT_CONTENT[key] ?? {
      description:
        'Additional exercise information for this equipment is not yet available.',
    }
  );
}

// Only display an actual future availability estimate.
function getAvailabilityMessage(
  equipment: Equipment
): string | null {
  if (
    equipment.status !== 'Occupied' &&
    equipment.status !== 'AvailableSoon'
  ) {
    return null;
  }

  if (equipment.estimatedFreeAt) {
    const expectedTime = new Date(
      equipment.estimatedFreeAt
    ).getTime();

    const remaining = expectedTime - Date.now();

    if (
      Number.isFinite(expectedTime) &&
      remaining > 0
    ) {
      const minutes = Math.max(
        1,
        Math.ceil(remaining / 60000)
      );

      return `Available soon – approximately ${minutes} min`;
    }
  }

  if (equipment.status === 'AvailableSoon') {
    return 'Available soon';
  }

  return null;
}

const STATUS_LABELS: Record<EquipmentStatus, string> = {
  Available: 'Available', Occupied: 'Occupied', AvailableSoon: 'Available soon', Maintenance: 'Maintenance',
};
const REPORTABLE_STATUSES: ReportableEquipmentStatus[] = ['Available', 'Occupied', 'AvailableSoon'];
type IconName = ComponentProps<typeof Ionicons>['name'];
type ActionTone = 'lime' | 'teal' | 'red' | 'outline';
const USAGE_BUTTONS: Record<EquipmentUsageAction, { label: string; icon: IconName; tone: ActionTone }> = {
  start: { label: 'Start using equipment', icon: 'play-circle-outline', tone: 'lime' },
  almostFinished: { label: 'Almost finished', icon: 'pause-circle-outline', tone: 'teal' },
  continue: { label: 'Continue workout', icon: 'play-circle-outline', tone: 'teal' },
  finish: { label: 'Finish and release', icon: 'stop-circle-outline', tone: 'red' },
};

function ActionButton({ label, icon, tone, onPress, disabled = false, busy = false }: {
  label: string; icon: IconName; tone: ActionTone; onPress: () => void; disabled?: boolean; busy?: boolean;
}) {
  const theme = useTheme();
  const foreground = tone === 'outline' ? theme.sportBranchSelectedBorder : theme.sportOnLime;
  const background = tone === 'lime' ? theme.sportLime : tone === 'teal' ? theme.sportTeal : tone === 'red' ? theme.sportRed : theme.sportBackground;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }}
    disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => [styles.action, { backgroundColor: background, borderColor: tone === 'outline' ? foreground : background, opacity: disabled || busy ? 0.55 : pressed ? 0.8 : 1 }]}>
    {busy ? <ActivityIndicator color={foreground} /> : <Ionicons name={icon} size={22} color={foreground} />}
    <Text style={[styles.actionText, { color: foreground }]}>{label}</Text>
  </Pressable>;
}

function StatusBadge({ status }: { status: EquipmentStatus }) {
  const theme = useTheme();
  const colors = sportEquipmentStatusColors(theme, status);
  const background = status === 'Occupied' ? theme.sportRed : status === 'Maintenance' ? theme.sportEquipmentMaintenance : colors.badge;
  return <View style={[styles.badge, { backgroundColor: background }]}>
    <View style={[styles.dot, { backgroundColor: theme.sportOnLime }]} />
    <Text style={[styles.badgeText, { color: theme.sportOnLime }]}>{STATUS_LABELS[status]}</Text>
  </View>;
}

function MachineImage({ item, compact = false }: { item: Equipment; compact?: boolean }) {
  const theme = useTheme();
  const source = equipmentTileImage(item);
  return <View style={[compact ? styles.smallImage : styles.heroImage, { backgroundColor: theme.sportBackground }]}>
    {source !== undefined ? <Image source={source} style={styles.image} contentFit="contain" accessibilityLabel={`${item.name} image`} /> :
      <Ionicons name="barbell-outline" size={compact ? 28 : 64} color={theme.sportTextSecondary} />}
  </View>;
}

function AlternativeCard({ alternative, onPress }: { alternative: EquipmentAlternative; onPress: () => void }) {
  const theme = useTheme();
  const item = alternative.equipment;
  return <Pressable accessibilityRole="button" accessibilityLabel={`View ${item.name} details, ${STATUS_LABELS[item.status]}`}
    accessibilityHint={alternative.reason} onPress={onPress} style={({ pressed }) => [styles.alternativeCard, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder, opacity: pressed ? 0.8 : 1 }]}>
    <MachineImage item={item} compact />
    <View style={styles.flex}>
      <Text style={[styles.cardTitle, { color: theme.sportText }]}>{item.name}</Text>
      <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{item.zone} · {item.station}</Text>
    </View>
    <StatusBadge status={item.status} />
    <Ionicons name="chevron-forward" size={16} color={theme.sportTextSecondary} />
  </Pressable>;
}

function ExternalExerciseCard({ alternative, onOpen }: { alternative: ExerciseAlternative; onOpen: (id: string) => void }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const { exercise, equipment } = alternative;
  const image = exercise.image;
  const openSource = async (url: string) => {
    try { setLinkError(false); await Linking.openURL(url); }
    catch { setLinkError(true); }
  };
  return <View style={[styles.exerciseCard, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(v => !v)} style={styles.exerciseRow}>
      {image && !imageFailed ? <View style={styles.smallImage}><Image source={{ uri: image.url }} style={styles.image} contentFit="contain" onError={() => setImageFailed(true)} accessibilityLabel={`${exercise.name} demonstration`} /></View> : equipment[0] ? <MachineImage item={equipment[0]} compact /> : <View style={styles.smallImage}><Ionicons name="body-outline" size={32} color={theme.sportBranchMutedAccent} /></View>}
      <View style={styles.flex}>
        <Text style={[styles.cardTitle, { color: theme.sportText }]}>{exercise.name}</Text>
        <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{equipment.length ? equipment.map(e => `${e.name} · ${e.station}`).join(' / ') : 'Bodyweight · No equipment required'}</Text>
        <Text style={[styles.smallBold, { color: theme.sportBranchSelectedBorder }]}>{equipment.length ? 'Equipment available' : 'No machine required'}</Text>
      </View>
      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.sportTextSecondary} />
    </Pressable>
    {image && !imageFailed ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Image: {image.credit.author} · wger{image.credit.licenseId ? <Text onPress={() => { void openSource(`https://wger.de/api/v2/license/${image.credit.licenseId}/`); }}> · License</Text> : null}</Text> : null}
    {expanded && <View style={styles.section}>
      {exercise.muscles.length ? <Text style={[styles.small, { color: theme.sportBranchMutedAccent }]}>Primary muscles: {exercise.muscles.join(', ')}</Text> : null}
      <Text style={[styles.body, { color: theme.sportTextSecondary }]}>{exercise.description || 'Instructions are not provided for this exercise.'}</Text>
      {exercise.description ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Text: {exercise.credit.author} · wger (formatted as plain text){exercise.credit.licenseId ? <Text onPress={() => { void openSource(`https://wger.de/api/v2/license/${exercise.credit.licenseId}/`); }}> · License</Text> : null}</Text> : null}
      <Pressable accessibilityRole="link" onPress={() => { void openSource(`https://wger.de/api/v2/exerciseinfo/${exercise.id}/`); }}><Text style={[styles.smallBold, { color: theme.sportBranchMutedAccent }]}>View original wger exercise data ↗</Text></Pressable>
      {equipment.map(item => <ActionButton key={item.id} label={`View ${item.name}`} icon="arrow-forward-outline" tone="outline" onPress={() => onOpen(item.id)} />)}
    </View>}
    {linkError && <Text accessibilityRole="alert" style={[styles.small, { color: theme.sportTextSecondary }]}>Could not open the source link.</Text>}
  </View>;
}

function formatStartTime(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
}

export default function EquipmentDetailsScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    scrollRef, noteFocusedRef, equipment, loading, error, goBack,
    usageActions, usageBusy, usageError, performUsage, canJoinQueue, queuePosition, toggleQueue,
    selectedStatus, chooseStatus, note, changeNote, submitting, reportSaved, submitReport, submitError,
    alternatives, localAlternatives, inventoryError, alternativesVisible, alternativesLoading, alternativesError,
    findAlternatives, openAlternative,
  } = useEquipmentDetails(id);
  const content = equipment ? getEquipmentContent(equipment) : null;
  const ownSession = usageActions.some(action => action === 'finish');
  const inUse = equipment?.status === 'Occupied' || equipment?.status === 'AvailableSoon';
  const startTime = formatStartTime(equipment?.occupiedAt);
  const availabilityMessage = equipment ? getAvailabilityMessage(equipment) : null;
  const divider = <View style={[styles.divider, { backgroundColor: theme.sportBorder }]} />;

  // Alternatives come first when a machine is unavailable; otherwise keep the report directly below the usage actions.
  const alternativesSection = equipment ? (
    <View style={styles.section}>
      <ActionButton label="Find alternatives" icon="swap-horizontal-outline" tone="outline" busy={alternativesLoading} onPress={() => { void findAlternatives(); }} />
      {alternativesVisible && <>
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, styles.flex, { color: theme.sportText }]}>Alternative Exercises</Text>
          <Text style={[styles.smallBold, { color: theme.sportBranchMutedAccent }]}>{MUSCLE_LABEL[equipment.muscleGroup].toUpperCase()} ({alternatives.length})</Text>
        </View>
        {alternativesLoading ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Retrieving exercises from wger and checking branch availability…</Text>
          : inventoryError ? <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportBranchClosed }]}>{inventoryError}</Text>
          : alternativesError ? <>
              <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportTextSecondary }]}>{alternativesError}</Text>
              <Text style={[styles.sectionTitle, { color: theme.sportText }]}>Local equipment suggestions</Text>
              {localAlternatives.length ? localAlternatives.map(alternative => <AlternativeCard key={alternative.equipment.id} alternative={alternative} onPress={() => openAlternative(alternative.equipment.id)} />)
                : <Text style={[styles.small, { color: theme.sportTextSecondary }]}>No matching available machines at this branch.</Text>}
            </>
          : alternatives.length ? <>
              {alternatives.map(alternative => <ExternalExerciseCard key={alternative.exercise.id} alternative={alternative} onOpen={openAlternative} />)}
              <Text style={[styles.notice, { color: theme.sportTextSecondary }]}>Exercise information by wger · Branch availability from Firestore. Availability may change; confirm before use.</Text>
            </> : <Text style={[styles.body, { color: theme.sportTextSecondary }]}>No suitable exercises with confirmed equipment requirements were found in the retrieved wger results. Try again or choose another machine.</Text>}
      </>}
    </View>
  ) : null;

  return <SafeAreaView style={[styles.container, { backgroundColor: theme.sportBackground }]} edges={['top', 'left', 'right', 'bottom']}>
    <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.content}>
          <SportMemberHeader tagline="MAKE EVERY REP COUNT" onBack={goBack} backLabel="Back to equipment" />
          {loading ? <ActivityIndicator size="large" color={theme.sportBranchSelectedBorder} /> : error || !equipment || !content ?
            <View style={styles.section}>
              <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportText }]}>{error || 'Equipment not found.'}</Text>
              <ActionButton label="Back to equipment" icon="arrow-back-outline" tone="outline" onPress={goBack} />
            </View> : <>
              <MachineImage item={equipment} />
              <View style={styles.summary}>
                <View style={styles.titleRow}>
                  <Text accessibilityRole="header" style={[styles.title, { color: theme.sportText }]}>{equipment.name}</Text>
                  <StatusBadge status={equipment.status} />
                </View>
                <Text style={[styles.body, { color: theme.sportTextSecondary }]}>{equipment.zone} Zone · {equipment.station}</Text>
                <View style={styles.tags}>
                  {[MUSCLE_LABEL[equipment.muscleGroup], content.classification].filter((tag): tag is string => !!tag).map((tag, index) =>
                    <View key={`${tag}-${index}`} style={[styles.tag, { backgroundColor: theme.sportSoonBackground, borderColor: theme.sportSoonBorder }]}>
                      <Text style={[styles.smallBold, { color: theme.sportBranchMutedAccent }]}>{tag}</Text>
                    </View>)}
                </View>
                <Text style={[styles.body, { color: theme.sportTextSecondary }]}>{content.description}</Text>
              </View>
              <View style={styles.section}>
                {inUse && <View style={[styles.sessionCard, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
                  <View style={[styles.sessionIcon, { backgroundColor: theme.sportSoonBackground }]}>
                    <Ionicons name={ownSession ? 'person-circle-outline' : 'people-outline'} size={25} color={theme.sportBranchMutedAccent} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.cardTitle, { color: theme.sportText }]}>{ownSession ? 'You are using this equipment' : 'Currently in use'}</Text>
                    {ownSession && startTime ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Started at {startTime}</Text> : null}
                    {availabilityMessage ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{availabilityMessage}</Text> : !ownSession ? <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Availability time not provided</Text> : null}
                  </View>
                </View>}
                {equipment.status === 'Maintenance' && <Text style={[styles.body, { color: theme.sportTextSecondary }]}>This equipment is under maintenance.</Text>}
                {usageActions.map(action => <ActionButton key={action} {...USAGE_BUTTONS[action]} disabled={usageBusy} onPress={() => { void performUsage(action); }} />)}
                {(canJoinQueue || queuePosition > 0) && <ActionButton label={queuePosition ? `Leave waiting list (position ${queuePosition})` : 'Join waiting list'} icon="list-circle-outline" tone="teal" disabled={usageBusy} onPress={() => { void toggleQueue(); }} />}
                {!usageActions.length && !canJoinQueue && !queuePosition && equipment.status !== 'Maintenance' && <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Check in at this branch to claim equipment when available or join its waiting list.</Text>}
                {usageBusy && <ActivityIndicator color={theme.sportBranchSelectedBorder} />}
                {usageError && <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportBranchClosed }]}>{usageError}</Text>}
              </View>
              {(inUse && !ownSession) || equipment.status === 'Maintenance' ? alternativesSection : null}
              {divider}
              <View style={styles.section}>
                <View style={styles.reportHeading}>
                  <Ionicons name="chatbox-ellipses-outline" size={22} color={theme.sportText} />
                  <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.sportText }]}>Report equipment status</Text>
                </View>
                <View accessibilityRole="radiogroup" accessibilityLabel="Observed equipment status" style={styles.radioGroup}>
                  {REPORTABLE_STATUSES.map(status => {
                    const selected = selectedStatus === status;
                    const color = sportEquipmentStatusColors(theme, status).foreground;
                    return <Pressable key={status} accessibilityRole="radio" accessibilityLabel={STATUS_LABELS[status]} accessibilityState={{ checked: selected, disabled: submitting }} disabled={submitting}
                      onPress={() => chooseStatus(status)} style={styles.radioOption}>
                      <View style={[styles.radioOuter, { borderColor: selected ? color : theme.sportTextSecondary }]}>{selected && <View style={[styles.radioInner, { backgroundColor: color }]} />}</View>
                      <Text style={[styles.small, { color: theme.sportText }]}>{STATUS_LABELS[status]}</Text>
                    </Pressable>;
                  })}
                </View>
                <TextInput accessibilityLabel="Optional equipment report note" placeholder="Add a note (optional)…" placeholderTextColor={theme.sportTextSecondary} value={note} onChangeText={changeNote} maxLength={MAX_EQUIPMENT_REPORT_NOTE_LENGTH} multiline textAlignVertical="top" editable={!submitting}
                  onFocus={() => { noteFocusedRef.current = true; scrollRef.current?.scrollToEnd({ animated: true }); }} onBlur={() => { noteFocusedRef.current = false; }}
                  style={[styles.noteInput, { color: theme.sportText, backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]} />
                <Text style={[styles.counter, { color: theme.sportTextSecondary }]}>{note.length}/{MAX_EQUIPMENT_REPORT_NOTE_LENGTH}</Text>
                <ActionButton label={reportSaved ? 'Report saved' : 'Submit report'} icon={reportSaved ? 'checkmark-circle-outline' : 'send-outline'} tone="teal" disabled={!selectedStatus || reportSaved} busy={submitting} onPress={() => { void submitReport(); }} />
                {submitError && <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportBranchClosed }]}>{submitError}</Text>}
                {reportSaved && <Text accessibilityRole="alert" style={[styles.body, { color: theme.sportBranchMutedAccent }]}>Report saved for this session.</Text>}
                <Text style={[styles.notice, { color: theme.sportTextSecondary }]}>Reports do not change the official equipment status.</Text>
              </View>
              {(!inUse || ownSession) && equipment.status !== 'Maintenance' ? alternativesSection : null}
            </>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 }, flex: { flex: 1, minWidth: 0 },
  scroll: { paddingBottom: 28 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  heroImage: { width: '100%', height: 224, alignItems: 'center', justifyContent: 'center', borderRadius: 16, overflow: 'hidden' },
  smallImage: { width: 64, height: 64, borderRadius: 10, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  summary: { gap: 9 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  badge: { flexDirection: 'row', alignItems: 'center', flexShrink: 0, gap: 5, borderRadius: 30, paddingHorizontal: 10, paddingVertical: 7 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { borderWidth: 1, borderRadius: 30, paddingHorizontal: 12, paddingVertical: 5 },
  body: { fontSize: 15, lineHeight: 22 }, small: { fontSize: 12, lineHeight: 18 }, smallBold: { fontSize: 12, fontWeight: '700' },
  section: { gap: 12 }, sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '800' },
  action: { minHeight: 52, borderRadius: 26, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 9 },
  actionText: { fontSize: 15, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  sessionCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
  sessionIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
  divider: { height: 1 },
  reportHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  radioGroup: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, rowGap: 2 },
  radioOption: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  radioOuter: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  noteInput: { minHeight: 78, borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 14 },
  counter: { fontSize: 11, textAlign: 'right', marginTop: -6 },
  notice: { fontSize: 12, lineHeight: 18, textAlign: 'center' },
  exerciseCard: { borderWidth: 1, borderRadius: 14, padding: 10, gap: 10 },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alternativeCard: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, padding: 8 },
});
