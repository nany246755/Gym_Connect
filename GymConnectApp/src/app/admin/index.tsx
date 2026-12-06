
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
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
import {
  MaxContentWidth,
  NoWebOutline,
  SportFonts,
} from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import {
  equipmentImage,
  isStuck,
  MUSCLE_LABEL,
  occupiedFor,
  STATUS_LABEL,
  type StatusFilter,
} from '@/logic/equipment';
import { useEquipmentInventory } from '@/logic/use-equipment-inventory';
import {
  EQUIPMENT_STATUSES,
  type Equipment,
  type EquipmentStatus,
} from '@/types/equipment';

const FILTERS: StatusFilter[] = ['All', ...EQUIPMENT_STATUSES];

// Sections slide up one after another when the screen opens.
const enter = (step: number) =>
  FadeInDown.duration(380).delay(step * 60);

// Screen 9 — Admin Equipment Management: inventory (FR-10).
export default function EquipmentInventoryScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();

  const [sheet, setSheet] = useState<'branch' | Equipment | null>(
    null
  );
  const [searchFocused, setSearchFocused] = useState(false);

  const {
    data,
    loading,
    error,
    setBranch,
    setStatus,
    setQuery,
    reset,
    remove,
    logout,
    resolveReport,
    retry,
  } = useEquipmentInventory();

  // Word + icon + colour for every status.
  const statusLook: Record<
    EquipmentStatus,
    {
      icon: IconName;
      badge: string;
      onBadge: string;
      bg: string;
      border: string;
    }
  > = {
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
    <View
      style={[
        styles.inner,
        styles.header,
        { paddingTop: insets.top + 16 },
      ]}
    >
      {/* Admin branding and sign out */}
      <View style={styles.row}>
        <SymbolView
          name={Icons.equipment}
          size={20}
          tintColor={theme.sportTeal}
        />

        <Text
          style={[
            styles.brand,
            styles.flex,
            { color: theme.sportText },
          ]}
        >
          GYM CONNECT / ADMIN
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          onPress={() => void logout()}
          style={({ pressed }) => [
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.bodyBold,
              { color: theme.sportRed },
            ]}
          >
            Sign out
          </Text>
        </Pressable>
      </View>

      {/* Equipment title and branch selection */}
      <Animated.View
        entering={enter(0)}
        style={styles.titleRow}
      >
        <Text
          style={[
            styles.title,
            styles.flex,
            { color: theme.sportText },
          ]}
        >
          Equipment
        </Text>

        <PressScale
          accessibilityLabel={`Branch ${
            branch?.name ?? ''
          }, change`}
          onPress={() => setSheet('branch')}
          style={[
            styles.branchPill,
            {
              borderColor: theme.sportTeal,
              backgroundColor: theme.sportSurface,
            },
          ]}
        >
          <SymbolView
            name={Icons.branch}
            size={16}
            tintColor={theme.sportText}
          />

          <Text
            style={[
              styles.bodyBold,
              { color: theme.sportText },
            ]}
            numberOfLines={1}
          >
            {branch?.name.replace(/ Branch$/, '') ?? '…'}
          </Text>

          <SymbolView
            name={Icons.chevronDown}
            size={16}
            tintColor={theme.sportText}
          />
        </PressScale>
      </Animated.View>

      {/* Status board */}
      <Animated.View
        entering={enter(1)}
        style={styles.section}
      >
        <View style={styles.row}>
          <Text
            style={[
              styles.eyebrow,
              styles.flex,
              { color: theme.sportTextSecondary },
            ]}
          >
            {branch?.name} overview
          </Text>

          <Text
            style={[
              styles.eyebrow,
              { color: theme.sportTextSecondary },
            ]}
          >
            {data.total} items
          </Text>
        </View>

        <View style={styles.board}>
          {EQUIPMENT_STATUSES.map((s) => {
            const look = statusLook[s];

            return (
              <View
                key={s}
                style={[
                  styles.tile,
                  {
                    backgroundColor: look.bg,
                    borderColor: look.border,
                  },
                ]}
                accessibilityLabel={`${data.counts[s]} ${
                  STATUS_LABEL[s]
                }`}
              >
                <View style={styles.row}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: look.badge },
                    ]}
                  >
                    <SymbolView
                      name={look.icon}
                      size={15}
                      tintColor={look.onBadge}
                    />
                  </View>

                  <Text
                    style={[
                      styles.tileCount,
                      {
                        color:
                          s === 'Occupied'
                            ? theme.sportRed
                            : theme.sportText,
                      },
                    ]}
                  >
                    {data.counts[s]}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.bodyBold,
                    { color: theme.sportText },
                  ]}
                  numberOfLines={1}
                >
                  {STATUS_LABEL[s]}
                </Text>
              </View>
            );
          })}
        </View>
      </Animated.View>

      {/* Firebase equipment reports */}
      {data.reports.length > 0 && (
        <View style={styles.reportsSection}>
          <Text
            style={[
              styles.sectionTitle,
              { color: theme.sportText },
            ]}
          >
            Pending equipment observations
          </Text>

          {data.reports.map((report) => (
            <View
              key={report.id}
              style={[
                styles.reportCard,
                {
                  backgroundColor: theme.sportSurface,
                  borderColor: theme.sportBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.bodyBold,
                  { color: theme.sportText },
                ]}
              >
                {report.equipmentId} ·{' '}
                {report.reportedStatus}
              </Text>

              <Text
                style={[
                  styles.small,
                  { color: theme.sportTextSecondary },
                ]}
              >
                {report.note || 'No note provided.'}
              </Text>

              <SportButton
                title="Mark reviewed"
                variant="outline"
                onPress={() =>
                  void resolveReport(report.id)
                }
              />
            </View>
          ))}
        </View>
      )}

      {/* Equipment search */}
      <View
        style={[
          styles.search,
          {
            backgroundColor: theme.sportSurface,
            borderColor: searchFocused
              ? theme.sportTeal
              : theme.sportBorder,
          },
        ]}
      >
        <SymbolView
          name={Icons.search}
          size={18}
          tintColor={theme.sportTextSecondary}
        />

        <TextInput
          value={data.query}
          onChangeText={setQuery}
          placeholder="Search equipment or station"
          placeholderTextColor={theme.sportTextSecondary}
          accessibilityLabel="Search equipment or station"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          style={[
            styles.flex,
            styles.searchInput,
            NoWebOutline,
            { color: theme.sportText },
          ]}
        />
      </View>

      {/* Equipment status filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={styles.filterScroll}
        accessibilityRole="radiogroup"
        accessibilityLabel="Filter by status"
      >
        {FILTERS.map((f) => (
          <SportChip
            key={f}
            label={f === 'All' ? 'All' : STATUS_LABEL[f]}
            dot={
              f === 'All'
                ? undefined
                : statusLook[f].badge
            }
            selected={data.status === f}
            onPress={() => setStatus(f)}
          />
        ))}
      </ScrollView>

      {/* Equipment list title and add button */}
      <View style={styles.row}>
        <Text
          style={[
            styles.sectionTitle,
            styles.flex,
            { color: theme.sportText },
          ]}
        >
          {data.status === 'All'
            ? 'All equipment'
            : STATUS_LABEL[data.status]}
        </Text>

        <Text
          style={[
            styles.small,
            { color: theme.sportTextSecondary },
          ]}
        >
          {data.items.length} items
        </Text>

        <PressScale
          accessibilityLabel="Add equipment"
          onPress={() =>
            router.push({
              pathname: '/admin/edit',
              params: { branchId: branch?.id },
            })
          }
          style={[
            styles.addButton,
            { backgroundColor: theme.sportLime },
          ]}
        >
          <SymbolView
            name={Icons.add}
            size={20}
            tintColor={theme.sportOnLime}
          />

          <Text
            style={[
              styles.addText,
              { color: theme.sportOnLime },
            ]}
          >
            Add
          </Text>
        </PressScale>
      </View>

      {/* Firebase and operation errors */}
      {error && (
        <View style={[styles.errorBox, { backgroundColor: theme.sportOccupiedBackground, borderColor: theme.sportOccupiedBorder }]} accessibilityRole="alert">
          <SymbolView name={Icons.warning} size={18} tintColor={theme.sportRed} />
          <Text style={[styles.small, styles.flex, { color: theme.sportText }]}>{error}</Text>
          <SportButton variant="outline" icon={Icons.reset} title="Try again" onPress={retry} />
        </View>
      )}
    </View>
  );

  // Loading state
  if (loading) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: theme.sportBackground },
        ]}
      >
        <ActivityIndicator color={theme.sportLime} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.sportBackground },
      ]}
    >
      <StatusBar
        style={scheme === 'dark' ? 'light' : 'dark'}
      />

      <FlatList
        data={data.items}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={[styles.inner, styles.empty]}>
            <SymbolView
              name={Icons.search}
              size={34}
              tintColor={theme.sportTextSecondary}
            />

            <Text
              style={[
                styles.cardTitle,
                { color: theme.sportText },
              ]}
            >
              No equipment matches
            </Text>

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
                  {
                    backgroundColor: theme.sportSurface,
                    borderColor: stuck
                      ? theme.sportRed
                      : theme.sportBorder,
                  },
                  stuck && styles.cardStuck,
                ]}
              >
                {/* Equipment information */}
                <View style={[styles.row, styles.itemTop]}>
                  <View
                    style={[
                      styles.thumb,
                      {
                        backgroundColor:
                          theme.sportBackground,
                      },
                    ]}
                  >
                    {image ? (
                      <Image
                        source={image}
                        style={styles.thumbImage}
                        contentFit="cover"
                      />
                    ) : (
                      <SymbolView
                        name={Icons.equipment}
                        size={26}
                        tintColor={theme.sportIcon}
                      />
                    )}
                  </View>

                  <View style={styles.flex}>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: theme.sportText },
                      ]}
                    >
                      {item.name}
                    </Text>

                    <Text
                      style={[
                        styles.small,
                        {
                          color: theme.sportTextSecondary,
                        },
                      ]}
                    >
                      {item.zone} zone · {item.station}
                    </Text>

                    <Text
                      style={[
                        styles.eyebrow,
                        styles.muscle,
                        {
                          color: theme.sportTextSecondary,
                        },
                      ]}
                    >
                      {MUSCLE_LABEL[item.muscleGroup]}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: look.bg,
                        borderColor: look.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: look.badge },
                      ]}
                    />

                    <Text
                      style={[
                        styles.statusText,
                        { color: theme.sportText },
                      ]}
                    >
                      {STATUS_LABEL[item.status]}
                    </Text>
                  </View>
                </View>

                {/* Long equipment occupation warning */}
                {stuck && (
                  <>
                    <View
                      style={[
                        styles.warning,
                        {
                          backgroundColor:
                            theme.sportOccupiedBackground,
                        },
                      ]}
                    >
                      <SymbolView
                        name={Icons.warning}
                        size={18}
                        tintColor={theme.sportRed}
                      />

                      <Text
                        style={[
                          styles.bodyBold,
                          styles.flex,
                          { color: theme.sportText },
                        ]}
                      >
                        Occupied for{' '}
                        {occupiedFor(item, data.now)} ·
                        check the station
                      </Text>
                    </View>

                    <SportButton
                      icon={Icons.reset}
                      title="Reset to Available"
                      onPress={() => void reset(item)}
                    />
                  </>
                )}

                {/* Equipment management actions */}
                <View
                  style={[
                    styles.row,
                    styles.actions,
                    { borderColor: theme.sportBorder },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${item.name}`}
                    onPress={() =>
                      router.push({
                        pathname: '/admin/edit',
                        params: { id: item.id },
                      })
                    }
                    style={({ pressed }) => [
                      styles.action,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={Icons.edit}
                      size={18}
                      tintColor={theme.sportText}
                    />

                    <Text
                      style={[
                        styles.bodyBold,
                        { color: theme.sportText },
                      ]}
                    >
                      Edit
                    </Text>
                  </Pressable>

                  <View
                    style={[
                      styles.actionDivider,
                      {
                        backgroundColor:
                          theme.sportBorder,
                      },
                    ]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name}`}
                    onPress={() => setSheet(item)}
                    style={({ pressed }) => [
                      styles.action,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={Icons.remove}
                      size={18}
                      tintColor={theme.sportRed}
                    />

                    <Text
                      style={[
                        styles.bodyBold,
                        { color: theme.sportRed },
                      ]}
                    >
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Branch selection bottom sheet */}
      <BottomSheet
        sport
        visible={sheet === 'branch'}
        title="Choose a branch"
        onClose={() => setSheet(null)}
      >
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

      {/* Equipment removal confirmation */}
      <BottomSheet
        sport
        visible={!!removing}
        onClose={() => setSheet(null)}
      >
        {removing && (
          <View style={styles.removeSheet}>
            <View style={styles.row}>
              <View
                style={[
                  styles.removeIcon,
                  {
                    backgroundColor:
                      theme.sportOccupiedBackground,
                  },
                ]}
              >
                <SymbolView
                  name={Icons.remove}
                  size={24}
                  tintColor={theme.sportRed}
                />
              </View>

              <View style={styles.flex} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={() => setSheet(null)}
                hitSlop={16}
              >
                <SymbolView
                  name={Icons.close}
                  size={22}
                  tintColor={theme.sportTextSecondary}
                />
              </Pressable>
            </View>

            <Text
              style={[
                styles.removeTitle,
                { color: theme.sportText },
              ]}
            >
              Remove {removing.name}?
            </Text>

            <Text
              style={[
                styles.body,
                { color: theme.sportTextSecondary },
              ]}
            >
              This removes {removing.name} from{' '}
              {branch?.name}’s inventory. Members will no
              longer see it. This action can’t be undone.
            </Text>

            <View style={styles.row}>
              <SymbolView
                name={Icons.branch}
                size={16}
                tintColor={theme.sportTextSecondary}
              />

              <Text
                style={[
                  styles.small,
                  { color: theme.sportTextSecondary },
                ]}
              >
                {removing.zone} zone · {removing.station}
              </Text>
            </View>

            <SportButton
              variant="danger"
              icon={Icons.remove}
              title="Remove equipment"
              onPress={() => {
                void remove(removing);
                setSheet(null);
              }}
            />

            <SportButton
              variant="outline"
              title="Keep equipment"
              onPress={() => setSheet(null)}
            />
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  flex: {
    flex: 1,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },

  list: {
    gap: 14,
  },

  header: {
    gap: 18,
    paddingBottom: 4,
  },

  brand: {
    fontFamily: SportFonts.headingBold,
    fontSize: 18,
    letterSpacing: 1.5,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  title: {
    fontFamily: SportFonts.headingBold,
    fontSize: 40,
    lineHeight: 48,
  },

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

  body: {
    fontFamily: SportFonts.body,
    fontSize: 17,
    lineHeight: 22,
  },

  bodyBold: {
    fontFamily: SportFonts.bodyBold,
    fontSize: 17,
    lineHeight: 22,
  },

  small: {
    fontFamily: SportFonts.body,
    fontSize: 15,
    lineHeight: 19,
  },

  eyebrow: {
    fontFamily: SportFonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },

  sectionTitle: {
    fontFamily: SportFonts.heading,
    fontSize: 26,
    lineHeight: 32,
  },

  section: {
    gap: 10,
  },

  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },

  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tileCount: {
    fontFamily: SportFonts.heading,
    fontSize: 30,
    lineHeight: 36,
  },

  reportsSection: {
    gap: 8,
    marginVertical: 12,
  },

  reportCard: {
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
  },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 52,
  },

  searchInput: {
    fontFamily: SportFonts.body,
    fontSize: 18,
    minHeight: 48,
  },

  filterScroll: {
    marginHorizontal: -20,
  },

  filters: {
    gap: 8,
    paddingHorizontal: 20,
  },

  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },

  cardStuck: {
    borderWidth: 1.5,
  },

  itemTop: {
    alignItems: 'flex-start',
  },

  thumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  thumbImage: {
    width: 72,
    height: 72,
  },

  cardTitle: {
    fontFamily: SportFonts.heading,
    fontSize: 20,
    lineHeight: 26,
  },

  muscle: {
    marginTop: 4,
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 999,
  },

  statusText: {
    fontFamily: SportFonts.bodyBold,
    fontSize: 14,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 10,
  },

  actions: {
    borderTopWidth: 1,
    paddingTop: 4,
  },

  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
  },

  actionDivider: {
    width: 1,
    height: 24,
  },

  pressed: {
    opacity: 0.6,
  },

  empty: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 40,
  },

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 999,
  },

  addText: {
    fontFamily: SportFonts.heading,
    fontSize: 18,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },

  sheetOption: {
    justifyContent: 'flex-start',
  },

  removeSheet: {
    gap: 14,
    paddingBottom: 8,
  },

  removeIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  removeTitle: {
    fontFamily: SportFonts.heading,
    fontSize: 28,
    lineHeight: 34,
  },
});
