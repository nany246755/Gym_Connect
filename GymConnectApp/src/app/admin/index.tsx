import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/bottom-sheet';
import { PressScale } from '@/components/press-scale';
import { SportButton } from '@/components/sport-button';
import { SportChip } from '@/components/sport-chip';
import { Icons, type IconName } from '@/constants/icons';
import { MaxContentWidth, NoWebOutline, SportFonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { equipmentImage, isStuck, MUSCLE_LABEL, occupiedFor, STATUS_LABEL, type StatusFilter } from '@/logic/equipment';
import { useEquipmentInventory } from '@/logic/use-equipment-inventory';
import { EQUIPMENT_STATUSES, type Equipment, type EquipmentStatus } from '@/types/equipment';

const FILTERS: StatusFilter[] = ['All', ...EQUIPMENT_STATUSES];

// Sections slide up one after another when the screen opens.
const enter = (step: number) => FadeInDown.duration(380).delay(step * 60);

// Screen 9 — Admin Equipment Management: inventory (FR-10).
export default function EquipmentInventoryScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<'branch' | Equipment | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const { data, loading, error, setBranch, setStatus, setQuery, reset, remove, logout, resolveReport } = useEquipmentInventory();

  // Word + icon + colour for every status (never colour alone).
  const statusLook: Record<EquipmentStatus, { icon: IconName; badge: string; onBadge: string; bg: string; border: string }> = {
    Available: {
      icon: Icons.check,
      badge: theme.sportLime,
      onBadge: theme.sportOnLime,
      bg: theme.sportAvailableBackground,
      border: theme.sportAvailableBorder,
    },
    Occupied: {
      icon: Icons.close,
      badge: theme.sportRed,
      onBadge: '#FFFFFF',
      bg: theme.sportOccupiedBackground,
      border: theme.sportOccupiedBorder,
    },
    AvailableSoon: {
      icon: Icons.clock,
      badge: theme.sportSoonIcon,
      onBadge: theme.sportBackground,
      bg: theme.sportSoonBackground,
      border: theme.sportSoonBorder,
    },
    Maintenance: {
      icon: Icons.warning,
      badge: theme.sportMaintenanceIcon,
      onBadge: theme.sportBackground,
      bg: theme.sportMaintenanceBackground,
      border: theme.sportMaintenanceBorder,
    },
  };

  const branch = data.branch;
  const removing = sheet && sheet !== 'branch' ? sheet : null;

  const header = (
    <>
      <View style={[styles.hero, {
        backgroundColor: theme.hero,
        paddingTop: insets.top + Spacing.three
      }]}>
        <View style={styles.inner}>
          <View style={styles.row}>
            <SymbolView name={Icons.equipment} size={16} tintColor={theme.accent} />
            <ThemedText type="smallBold" style={{
              color: theme.heroText
            }}>
              GYM CONNECT / ADMIN
            </ThemedText>
            <Pressable onPress={logout}><ThemedText style={{color:theme.heroText}}>Sign out</ThemedText></Pressable>
          </View>
          <View style={[styles.row, styles.titleRow]}>
            <ThemedText type="subtitle" style={[styles.flex, {
              color: theme.heroText
            }]}>
              Equipment
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Branch ${branch?.name ?? ''}, change`}
              onPress={() => setSheet('branch')}
              style={[styles.branchPill, {
                backgroundColor: theme.heroText
              }]}>
              <SymbolView name={Icons.branch} size={16} tintColor={theme.hero} />
              <ThemedText type="smallBold" style={{
                color: theme.hero
              }}>
                {branch?.name ?? '…'}
              </ThemedText>
              <SymbolView name={Icons.chevronDown} size={14} tintColor={theme.hero} />
            </Pressable>
          </View>
        </View>
      </View>

      <Animated.View entering={enter(0)} style={styles.titleRow}>
        <Text style={[styles.title, styles.flex, { color: theme.sportText }]}>Equipment</Text>
        <PressScale
          accessibilityLabel={`Branch ${branch?.name ?? ''}, change`}
          onPress={() => setSheet('branch')}
          style={[styles.branchPill, { borderColor: theme.sportTeal, backgroundColor: theme.sportSurface }]}>
          <SymbolView name={Icons.branch} size={16} tintColor={theme.sportText} />
          <Text style={[styles.bodyBold, { color: theme.sportText }]} numberOfLines={1}>
            {branch?.name.replace(/ Branch$/, '') ?? '…'}
          </Text>
          <SymbolView name={Icons.chevronDown} size={16} tintColor={theme.sportText} />
        </PressScale>
      </Animated.View>

      {/* Status board */}
      <Animated.View entering={enter(1)} style={styles.section}>
        <View style={styles.row}>
          <Text style={[styles.eyebrow, styles.flex, { color: theme.sportTextSecondary }]}>
            {branch?.name} overview
          </Text>
          <Text style={[styles.eyebrow, { color: theme.sportTextSecondary }]}>{data.total} items</Text>
        </View>
        <View style={styles.board}>
          {EQUIPMENT_STATUSES.map((s) => {
            const look = statusLook[s];
            return (
              <View
                key={s}
                style={[styles.tile, { backgroundColor: look.bg, borderColor: look.border }]}
                accessibilityLabel={`${data.counts[s]} ${STATUS_LABEL[s]}`}>
                <View style={styles.row}>
                  <View style={[styles.badge, { backgroundColor: look.badge }]}>
                    <SymbolView name={look.icon} size={15} tintColor={look.onBadge} />
                  </View>
                  <Text style={[styles.tileCount, { color: s === 'Occupied' ? theme.sportRed : theme.sportText }]}>
                    {data.counts[s]}
                  </Text>
                </View>
                <Text style={[styles.bodyBold, { color: theme.sportText }]} numberOfLines={1}>
                  {STATUS_LABEL[s]}
                </Text>
              </View>
            );
          })}
        </View>
      </Animated.View>

        {data.reports.length>0&&<View style={{gap:8,marginVertical:12}}>
          <ThemedText type="smallBold">Pending equipment observations</ThemedText>
          {data.reports.map(report=><View key={report.id} style={{gap:6,padding:8,backgroundColor:theme.backgroundElement,borderRadius:8}}>
            <ThemedText>{report.equipmentId} · {report.reportedStatus}</ThemedText>
            <ThemedText type="small">{report.note||'No note provided.'}</ThemedText>
            <Button title="Mark reviewed" variant="secondary" onPress={()=>void resolveReport(report.id)} />
          </View>)}
        </View>}
        <View
          style={[
            styles.search,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: searchFocused ? theme.textSecondary : theme.border
            },
          ]}>
          <SymbolView name={Icons.search} size={18} tintColor={theme.textSecondary} />
          <TextInput
            value={data.query}
            onChangeText={setQuery}
            placeholder="Search equipment or station"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Search equipment or station"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            style={[styles.flex, styles.searchInput, NoWebOutline, {
              color: theme.text
            }]}
          />
        </View>

      {/* Filters scroll sideways so every status stays one tap away. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={styles.filterScroll}
        accessibilityRole="radiogroup"
        accessibilityLabel="Filter by status">
        {FILTERS.map((f) => (
          <SportChip
            key={f}
            label={f === 'All' ? 'All' : STATUS_LABEL[f]}
            dot={f === 'All' ? undefined : statusLook[f].badge}
            selected={data.status === f}
            onPress={() => setStatus(f)}
          />
        ))}
      </ScrollView>

      <View style={styles.row}>
        <Text style={[styles.sectionTitle, styles.flex, { color: theme.sportText }]}>
          {data.status === 'All' ? 'All equipment' : STATUS_LABEL[data.status]}
        </Text>
        <Text style={[styles.small, { color: theme.sportTextSecondary }]}>{data.items.length} items</Text>
        <PressScale
          accessibilityLabel="Add equipment"
          onPress={() => router.push({ pathname: '/admin/edit', params: { branchId: branch?.id } })}
          style={[styles.addButton, { backgroundColor: theme.sportLime }]}>
          <SymbolView name={Icons.add} size={20} tintColor={theme.sportOnLime} />
          <Text style={[styles.addText, { color: theme.sportOnLime }]}>Add</Text>
        </PressScale>
      </View>
      {error && (
        <Text style={[styles.small, { color: theme.sportRed }]} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.sportBackground }]}>
        <ActivityIndicator color={theme.sportLime} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <FlatList
        data={data.items}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={[styles.inner, styles.empty]}>
            <SymbolView name={Icons.search} size={34} tintColor={theme.sportTextSecondary} />
            <Text style={[styles.cardTitle, { color: theme.sportText }]}>No equipment matches</Text>
            <SportButton
              variant="outline"
              title="Clear filters"
              onPress={() => {
                setStatus('All');
                setQuery('');
              }}
            />
          </View>
        }
        renderItem={({ item }) => {
          const stuck = isStuck(item, data.now);
          const look = statusLook[item.status];
          const image = equipmentImage(item);
          return (
            <View style={styles.inner}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.sportSurface, borderColor: stuck ? theme.sportRed : theme.sportBorder },
                  stuck && styles.cardStuck,
                ]}>
                <View style={[styles.row, styles.itemTop]}>
                  <View style={[styles.thumb, { backgroundColor: theme.sportBackground }]}>
                    {image ? (
                      <Image source={image} style={styles.thumbImage} contentFit="cover" />
                    ) : (
                      <SymbolView name={Icons.equipment} size={26} tintColor={theme.sportIcon} />
                    )}
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.cardTitle, { color: theme.sportText }]}>{item.name}</Text>
                    <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                      {item.zone} zone · {item.station}
                    </Text>
                    <Text style={[styles.eyebrow, styles.muscle, { color: theme.sportTextSecondary }]}>
                      {MUSCLE_LABEL[item.muscleGroup]}
                    </Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: look.bg, borderColor: look.border }]}>
                    <View style={[styles.dot, { backgroundColor: look.badge }]} />
                    <Text style={[styles.statusText, { color: theme.sportText }]}>{STATUS_LABEL[item.status]}</Text>
                  </View>
                </View>

                {stuck && (
                  <>
                    <View style={[styles.warning, { backgroundColor: theme.sportOccupiedBackground }]}>
                      <SymbolView name={Icons.warning} size={18} tintColor={theme.sportRed} />
                      <Text style={[styles.bodyBold, styles.flex, { color: theme.sportText }]}>
                        Occupied for {occupiedFor(item, data.now)} · check the station
                      </Text>
                    </View>
                    <SportButton icon={Icons.reset} title="Reset to Available" onPress={() => reset(item)} />
                  </>
                )}

                <View style={[styles.row, styles.actions, { borderColor: theme.sportBorder }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${item.name}`}
                    onPress={() => router.push({ pathname: '/admin/edit', params: { id: item.id } })}
                    style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                    <SymbolView name={Icons.edit} size={18} tintColor={theme.sportText} />
                    <Text style={[styles.bodyBold, { color: theme.sportText }]}>Edit</Text>
                  </Pressable>
                  <View style={[styles.actionDivider, { backgroundColor: theme.sportBorder }]} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name}`}
                    onPress={() => setSheet(item)}
                    style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                    <SymbolView name={Icons.remove} size={18} tintColor={theme.sportRed} />
                    <Text style={[styles.bodyBold, { color: theme.sportRed }]}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />


      <BottomSheet sport visible={sheet === 'branch'} title="Choose a branch" onClose={() => setSheet(null)}>
        {data.branches.map((b) => (
          <SportChip
            key={b.id}
            check
            label={b.name}
            selected={b.id === branch?.id}
            onPress={() => {
              setBranch(b.id);
              setSheet(null);
            }}
            style={styles.sheetOption}
          />
        ))}
      </BottomSheet>

      <BottomSheet sport visible={!!removing} onClose={() => setSheet(null)}>
        {removing && (
          <View style={styles.removeSheet}>
            <View style={styles.row}>
              <View style={[styles.removeIcon, { backgroundColor: theme.sportOccupiedBackground }]}>
                <SymbolView name={Icons.remove} size={24} tintColor={theme.sportRed} />
              </View>
              <View style={styles.flex} />
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setSheet(null)} hitSlop={16}>
                <SymbolView name={Icons.close} size={22} tintColor={theme.sportTextSecondary} />
              </Pressable>
            </View>
            <Text style={[styles.removeTitle, { color: theme.sportText }]}>Remove {removing.name}?</Text>
            <Text style={[styles.body, { color: theme.sportTextSecondary }]}>
              This removes {removing.name} from {branch?.name}’s inventory. Members will no longer see it. This action
              can’t be undone.
            </Text>
            <View style={styles.row}>
              <SymbolView name={Icons.branch} size={16} tintColor={theme.sportTextSecondary} />
              <Text style={[styles.small, { color: theme.sportTextSecondary }]}>
                {removing.zone} zone · {removing.station}
              </Text>
            </View>
            <SportButton
              variant="danger"
              icon={Icons.remove}
              title="Remove equipment"
              onPress={() => {
                remove(removing);
                setSheet(null);
              }}
            />
            <SportButton variant="outline" title="Keep equipment" onPress={() => setSheet(null)} />
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: 20 },
  list: { gap: 14 },
  header: { gap: 18, paddingBottom: 4 },

  brand: { fontFamily: SportFonts.headingBold, fontSize: 18, letterSpacing: 1.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: SportFonts.headingBold, fontSize: 40, lineHeight: 48 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    maxWidth: 180,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 999,
  },

  body: { fontFamily: SportFonts.body, fontSize: 17, lineHeight: 22 },
  bodyBold: { fontFamily: SportFonts.bodyBold, fontSize: 17, lineHeight: 22 },
  small: { fontFamily: SportFonts.body, fontSize: 15, lineHeight: 19 },
  eyebrow: { fontFamily: SportFonts.bodyBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },
  sectionTitle: { fontFamily: SportFonts.heading, fontSize: 26, lineHeight: 32 },

  section: { gap: 10 },
  board: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderRadius: 16, padding: 14, gap: 4 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileCount: { fontFamily: SportFonts.heading, fontSize: 30, lineHeight: 36 },

  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, minHeight: 52 },
  searchInput: { fontFamily: SportFonts.body, fontSize: 18, minHeight: 48 },
  filterScroll: { marginHorizontal: -20 },
  filters: { gap: 8, paddingHorizontal: 20 },

  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 12 },
  cardStuck: { borderWidth: 1.5 },
  itemTop: { alignItems: 'flex-start' },
  thumb: { width: 72, height: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImage: { width: 72, height: 72 },
  cardTitle: { fontFamily: SportFonts.heading, fontSize: 20, lineHeight: 26 },
  muscle: { marginTop: 4 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 10, borderWidth: 1, borderRadius: 999 },
  statusText: { fontFamily: SportFonts.bodyBold, fontSize: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 10 },
  actions: { borderTopWidth: 1, paddingTop: 4 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  actionDivider: { width: 1, height: 24 },
  pressed: { opacity: 0.6 },

  empty: { alignItems: 'center', gap: 14, paddingVertical: 40 },

  addButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingLeft: 12, paddingRight: 16, borderRadius: 999 },
  addText: { fontFamily: SportFonts.heading, fontSize: 18 },

  sheetOption: { justifyContent: 'flex-start' },
  removeSheet: { gap: 14, paddingBottom: 8 },
  removeIcon: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  removeTitle: { fontFamily: SportFonts.heading, fontSize: 28, lineHeight: 34 },
});
