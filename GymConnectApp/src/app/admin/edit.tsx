import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/bottom-sheet';
import { PressScale } from '@/components/press-scale';
import { SportButton } from '@/components/sport-button';
import { SportChip } from '@/components/sport-chip';
import { Icons, type IconName } from '@/constants/icons';
import { MaxContentWidth, NoWebOutline, SportFonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTheme } from '@/hooks/use-theme';
import { MUSCLE_LABEL, STATUS_LABEL } from '@/logic/equipment';
import { useEquipmentForm } from '@/logic/use-equipment-form';
import { EQUIPMENT_STATUSES, MUSCLE_GROUPS, type EquipmentStatus } from '@/types/equipment';

// Sections slide up one after another when the screen opens.
const enter = (step: number) => FadeInDown.duration(380).delay(step * 60);

// Screen 9 — Admin Equipment Management: add / edit equipment (FR-10). `?id=` edits, no id adds.
export default function EquipmentFormScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { id, branchId } = useLocalSearchParams<{ id?: string; branchId?: string }>();
  const [sheet, setSheet] = useState<'branch' | 'zone' | null>(null);
  const [focused, setFocused] = useState<'name' | 'station' | null>(null);
  const keyboardVisible = useKeyboardVisible();
  const {
    data,
    loading,
    error,
    setName,
    setStation,
    setZone,
    toggleBranch,
    toggleAllBranches,
    setMuscleGroup,
    setStatus,
    pickPhoto,
    removePhoto,
    setFloorPlacementEnabled,
    setFloorPlacementField,
    save,
  } = useEquipmentForm(id, branchId);

  // Back to the inventory, even when this page was opened directly (no screen to go back to).
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/admin'));

  const statusDot: Record<EquipmentStatus, string> = {
    Available: theme.sportLime,
    Occupied: theme.sportRed,
    AvailableSoon: theme.sportSoonIcon,
    Maintenance: theme.sportMaintenanceIcon,
  };

  const item = data.item;
  if (loading || !item) {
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

  const chosen = data.branches.filter((b) => data.branchIds.includes(b.id));
  const allBranches = chosen.length === data.branches.length && chosen.length > 1;
  // "New Cairo", "New Cairo, Maadi", or "All branches".
  const branchName = allBranches ? 'All branches' : chosen.map((b) => b.name).join(', ');
  const { errors } = data;
  // Errors win (red); otherwise the field being typed in gets a lime border.
  const inputStyle = (field: 'name' | 'station', invalid?: string) => [
    styles.input,
    NoWebOutline,
    {
      color: theme.sportText,
      backgroundColor: theme.sportBackground,
      borderColor: invalid ? theme.sportRed : focused === field ? theme.sportLime : theme.sportBorder,
    },
  ];
  const saveTitle = data.saving
    ? 'Saving…'
    : !data.isNew
      ? 'Save'
      : chosen.length > 1
        ? `Add to ${chosen.length} branches`
        : 'Add';

  return (
    <View style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.inner, styles.scroll, { paddingTop: insets.top + 12 }]}
          keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.row}>
            <PressScale
              onPress={leave}
              accessibilityLabel="Back"
              hitSlop={6}
              style={[styles.backButton, { borderColor: theme.sportBorder, backgroundColor: theme.sportSurface }]}>
              <SymbolView name={Icons.back} size={20} tintColor={theme.sportText} />
            </PressScale>
            <Text style={[styles.brand, { color: theme.sportBrand }]}>GYM CONNECT / ADMIN</Text>
          </View>
          <Animated.View entering={enter(0)}>
            <Text style={[styles.title, { color: theme.sportText }]}>
              {data.isNew ? 'Add equipment' : 'Edit equipment'}
            </Text>
            <Text style={[styles.body, { color: theme.sportTextSecondary }]} numberOfLines={2}>
              {item.name.trim() || 'New equipment'} · {branchName}
            </Text>
          </Animated.View>

          {/* Photo */}
          <Section step={1}>
            <View style={[styles.photo, { backgroundColor: theme.sportBackground, borderColor: theme.sportBorder }]}>
              {data.image ? (
                <Image
                  source={data.image}
                  style={styles.photoImage}
                  contentFit="cover"
                  accessibilityLabel={`Photo of ${item.name.trim() || 'the equipment'}`}
                />
              ) : (
                <>
                  <SymbolView name={Icons.equipment} size={44} tintColor={theme.sportIcon} />
                  <Text style={[styles.small, { color: theme.sportTextSecondary }]}>No photo yet</Text>
                </>
              )}
            </View>
            <View style={styles.row}>
              <SportButton
                variant="outline"
                icon={Icons.camera}
                title={data.image ? 'Change photo' : 'Add photo'}
                onPress={pickPhoto}
                containerStyle={styles.flex}
              />
              {data.hasOwnPhoto && (
                <SportButton variant="dangerOutline" icon={Icons.remove} title="Remove" onPress={removePhoto} />
              )}
            </View>
          </Section>

          {/* Details */}
          <Section step={2} icon={Icons.edit} title="Details">
            <Field label="Equipment name" error={errors.name}>
              <TextInput
                value={item.name}
                onChangeText={setName}
                placeholder="Bench Press"
                placeholderTextColor={theme.sportTextSecondary}
                accessibilityLabel="Equipment name"
                autoCapitalize="words"
                maxLength={40}
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused(null)}
                style={inputStyle('name', errors.name)}
              />
            </Field>
            <Field label="Branch">
              <Select value={branchName} label="Branch" onPress={() => setSheet('branch')} />
            </Field>
            <View style={[styles.row, styles.top]}>
              <View style={styles.zoneColumn}>
                <Field label="Zone">
                  <Select value={`${item.zone} zone`} label="Zone" onPress={() => setSheet('zone')} />
                </Field>
              </View>
              <View style={styles.flex}>
                <Field label="Station" error={errors.station}>
                  <TextInput
                    value={item.station}
                    onChangeText={setStation}
                    placeholder="Rack 02"
                    placeholderTextColor={theme.sportTextSecondary}
                    accessibilityLabel="Station"
                    maxLength={20}
                    onFocus={() => setFocused('station')}
                    onBlur={() => setFocused(null)}
                    style={inputStyle('station', errors.station)}
                  />
                </Field>
              </View>
            </View>
          </Section>

          {/* Muscle group */}
          <Section step={3} icon={Icons.training} title="Muscle group" hint="Pick one">
            <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Muscle group">
              {MUSCLE_GROUPS.map((m) => (
                <SportChip
                  key={m}
                  check
                  label={MUSCLE_LABEL[m]}
                  selected={item.muscleGroup === m}
                  onPress={() => setMuscleGroup(m)}
                  containerStyle={styles.third}
                />
              ))}
            </View>
          </Section>

          {/* Status */}
          <Section step={4} icon={Icons.available} title="Status">
            <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Status">
              {EQUIPMENT_STATUSES.map((s) => (
                <SportChip
                  key={s}
                  label={STATUS_LABEL[s]}
                  dot={statusDot[s]}
                  selected={item.status === s}
                  onPress={() => setStatus(s)}
                  containerStyle={styles.half}
                />
              ))}
            </View>
            {!data.isNew && (
              <View style={styles.row}>
                <SymbolView name={Icons.warning} size={16} tintColor={theme.sportTextSecondary} />
                <Text style={[styles.small, styles.flex, { color: theme.sportTextSecondary }]}>
                  Changing the status overrides what members reported.
                </Text>
              </View>
            )}
          </Section>

          {/* Optional floor placement */}
          <Section step={5}>
            <View style={styles.row}>
              <View style={[styles.cardIcon, { backgroundColor: theme.sportLime }]}>
                <SymbolView name={Icons.branch} size={20} tintColor={theme.sportOnLime} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.cardTitle, { color: theme.sportText }]}>Floor position</Text>
                <Text style={[styles.small, { color: theme.sportTextSecondary }]}>Optional · show it on the gym floor</Text>
              </View>
              <Switch
                accessibilityLabel="Enable equipment floor position"
                value={item.floorPlacement !== undefined}
                onValueChange={setFloorPlacementEnabled}
                trackColor={{ false: theme.sportBorder, true: theme.sportLime }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={theme.sportBorder}
                // Web ignores thumbColor when on and uses its own teal; this keeps the knob white.
                {...{ activeThumbColor: '#FFFFFF' }}
              />
            </View>

            {item.floorPlacement && (
              <View style={styles.floorSettings}>
                <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                  Choose the starting cell and tile size on a four-column floor (up to 24 rows).
                </Text>
                <View style={styles.row}>
                  <PositionStepper
                    label="Row"
                    value={item.floorPlacement.row}
                    min={1}
                    max={24 - (item.floorPlacement.rowSpan ?? 1) + 1}
                    onChange={(value) => setFloorPlacementField('row', value)}
                  />
                  <PositionStepper
                    label="Column"
                    value={item.floorPlacement.column}
                    min={1}
                    max={4 - (item.floorPlacement.columnSpan ?? 1) + 1}
                    onChange={(value) => setFloorPlacementField('column', value)}
                  />
                </View>
                <View style={styles.row}>
                  <PositionStepper
                    label="Height · rows"
                    value={item.floorPlacement.rowSpan ?? 1}
                    min={1}
                    max={6}
                    onChange={(value) => setFloorPlacementField('rowSpan', value)}
                  />
                  <PositionStepper
                    label="Width · columns"
                    value={item.floorPlacement.columnSpan ?? 1}
                    min={1}
                    max={4}
                    onChange={(value) => setFloorPlacementField('columnSpan', value)}
                  />
                </View>
                <View style={[styles.summary, { backgroundColor: theme.sportAvailableBackground, borderColor: theme.sportAvailableBorder }]}>
                  <Text style={[styles.cardTitle, { color: theme.sportText }]}>
                    Row {item.floorPlacement.row}, Column {item.floorPlacement.column}
                  </Text>
                  <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                    {item.floorPlacement.rowSpan ?? 1} row(s) × {item.floorPlacement.columnSpan ?? 1} column(s)
                  </Text>
                </View>
                {data.isNew && data.branchIds.length > 1 && (
                  <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                    This placement applies to each selected branch. Saving checks for overlaps in every branch.
                  </Text>
                )}
              </View>
            )}
          </Section>

          {/* Shown here only while typing hides the save bar, which shows it otherwise. */}
          {error && keyboardVisible && (
            <View style={styles.row} accessibilityRole="alert">
              <SymbolView name={Icons.warning} size={16} tintColor={theme.sportRed} />
              <Text style={[styles.small, styles.flex, { color: theme.sportRed }]}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Hidden while typing so the form gets the space; it comes back when the keyboard closes. */}
        {!keyboardVisible && (
          <View
            style={[
              styles.saveBar,
              { backgroundColor: theme.sportNav, borderColor: theme.sportBorder, paddingBottom: insets.bottom + 16 },
            ]}>
            {/* A failed save explains itself right above the button that was pressed. */}
            {error && (
              <View style={styles.row} accessibilityRole="alert">
                <SymbolView name={Icons.warning} size={16} tintColor={theme.sportRed} />
                <Text style={[styles.small, styles.flex, { color: theme.sportRed }]} numberOfLines={3}>
                  {error}
                </Text>
              </View>
            )}
            <View style={styles.row}>
              <SportButton variant="outline" title="Cancel" onPress={leave} containerStyle={styles.flex} />
              <SportButton
                icon={Icons.check}
                title={saveTitle}
                disabled={data.saving}
                onPress={async () => {
                  if (await save()) leave();
                }}
                containerStyle={styles.saveButton}
              />
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      <BottomSheet
        sport
        visible={sheet === 'branch'}
        title={data.isNew ? 'Add to branches · pick one or more' : 'Branch'}
        onClose={() => setSheet(null)}>
        {data.isNew && (
          <SportChip
            multiple
            check
            label="All branches"
            selected={allBranches}
            onPress={toggleAllBranches}
            style={styles.sheetOption}
          />
        )}
        {data.branches.map((b) => (
          <SportChip
            key={b.id}
            multiple={data.isNew}
            check
            label={b.name}
            selected={data.branchIds.includes(b.id)}
            onPress={() => {
              toggleBranch(b.id);
              if (!data.isNew) setSheet(null); // editing picks one; adding stays open for more
            }}
            style={styles.sheetOption}
          />
        ))}
        {data.isNew && <SportButton title="Done" onPress={() => setSheet(null)} />}
      </BottomSheet>

      <BottomSheet
        sport
        visible={sheet === 'zone'}
        title={chosen.length > 1 ? 'Zones all chosen branches have' : `Zones at ${branchName}`}
        onClose={() => setSheet(null)}>
        {data.zones.map((z) => (
          <SportChip
            key={z}
            check
            label={`${z} zone`}
            selected={z === item.zone}
            onPress={() => {
              setZone(z);
              setSheet(null);
            }}
            style={styles.sheetOption}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

// Form card, optionally with a lime icon badge and title.
function Section({
  step,
  icon,
  title,
  hint,
  children,
}: {
  step: number;
  icon?: IconName;
  title?: string;
  hint?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={enter(step)}
      style={[styles.card, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
      {icon && title && (
        <View style={styles.row}>
          <View style={[styles.cardIcon, { backgroundColor: theme.sportLime }]}>
            <SymbolView name={icon} size={20} tintColor={theme.sportOnLime} />
          </View>
          <Text style={[styles.cardTitle, styles.flex, { color: theme.sportText }]}>{title}</Text>
          {hint && <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{hint}</Text>}
        </View>
      )}
      {children}
    </Animated.View>
  );
}

// Uppercase label above a field, and the field's error with a warning icon under it.
function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{label}</Text>
      {children}
      {error && (
        <View style={styles.row} accessibilityRole="alert">
          <SymbolView name={Icons.warning} size={15} tintColor={theme.sportRed} />
          <Text style={[styles.small, styles.flex, { color: theme.sportRed }]}>{error}</Text>
        </View>
      )}
    </View>
  );
}

// Looks like an input; opens a picker.
function Select({ value, label, onPress }: { value: string; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <PressScale
      accessibilityLabel={`${label} ${value}, change`}
      onPress={onPress}
      style={[styles.input, styles.select, { backgroundColor: theme.sportBackground, borderColor: theme.sportBorder }]}>
      <Text style={[styles.inputText, styles.flex, { color: theme.sportText }]} numberOfLines={1}>
        {value}
      </Text>
      <SymbolView name={Icons.chevronDown} size={18} tintColor={theme.sportText} />
    </PressScale>
  );
}

// Round − / + buttons around a big number, for the floor position.
function PositionStepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const theme = useTheme();
  const button = (sign: '−' | '+', disabled: boolean, next: number) => (
    <PressScale
      accessibilityLabel={`${sign === '−' ? 'Decrease' : 'Increase'} ${label}`}
      disabled={disabled}
      onPress={() => onChange(next)}
      style={[styles.stepperButton, { borderColor: theme.sportBorder, backgroundColor: theme.sportSurface }, disabled && styles.stepperDisabled]}>
      <Text style={[styles.stepperSymbol, { color: theme.sportText }]}>{sign}</Text>
    </PressScale>
  );
  return (
    <View style={styles.stepperGroup}>
      <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{label}</Text>
      <View style={[styles.stepper, { backgroundColor: theme.sportBackground, borderColor: theme.sportBorder }]}>
        {button('−', value <= min, value - 1)}
        <Text style={[styles.stepperValue, { color: theme.sportText }]}>{value}</Text>
        {button('+', value >= max, value + 1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  top: { alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20 },
  scroll: { gap: 16, paddingBottom: 32 },

  backButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: SportFonts.headingBold, fontSize: 18, letterSpacing: 1.5 },
  title: { fontFamily: SportFonts.headingBold, fontSize: 38, lineHeight: 46, marginTop: 4 },

  body: { fontFamily: SportFonts.body, fontSize: 17, lineHeight: 22 },
  small: { fontFamily: SportFonts.body, fontSize: 15, lineHeight: 19 },
  eyebrow: { fontFamily: SportFonts.bodyBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },

  card: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 14 },
  cardIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: SportFonts.heading, fontSize: 22, lineHeight: 28 },
  field: { gap: 6 },

  photo: { height: 200, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' },
  photoImage: { width: '100%', height: '100%' },
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, fontFamily: SportFonts.body, fontSize: 18 },
  inputText: { fontFamily: SportFonts.body, fontSize: 18 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  zoneColumn: { flex: 1.4 },
  third: { flexGrow: 1, flexBasis: '30%' },
  half: { flexGrow: 1, flexBasis: '45%' },

  floorSettings: { gap: 14 },
  summary: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 2 },
  stepperGroup: { flex: 1, gap: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 999, padding: 4 },
  stepperButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepperDisabled: { opacity: 0.35 },
  stepperSymbol: { fontFamily: SportFonts.heading, fontSize: 22, lineHeight: 26 },
  stepperValue: { flex: 1, textAlign: 'center', fontFamily: SportFonts.heading, fontSize: 24, fontVariant: ['tabular-nums'] },

  saveBar: { gap: 10, borderTopWidth: 1, paddingTop: 16, paddingHorizontal: 20 },
  saveButton: { flex: 2 },
  sheetOption: { justifyContent: 'flex-start' },
});
