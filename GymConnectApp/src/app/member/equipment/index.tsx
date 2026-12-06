import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SportMemberHeader } from '@/components/member-page-header';
import { MEMBER_TAB_BAR_SPACE } from '@/components/member-tab-bar';
import { sportEquipmentStatusColors } from '@/constants/equipment-status-colors';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useBranch } from '@/context/BranchContext';
import EquipmentFloorGrid from '@/features/equipment/EquipmentFloorGrid';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { equipmentTileImage } from '@/logic/equipment';
import { useMemberEquipment } from '@/logic/use-member-equipment';
import { EQUIPMENT_STATUSES, type Equipment, type EquipmentStatus } from '@/types/equipment';

const branchPhotos: Record<string, number> = {
  'branch-001': require('../../../../assets/images/New Cairo Branch.png'),
  'branch-002': require('../../../../assets/images/Nasr City Branch.png'),
  'branch-003': require('../../../../assets/images/Sheikh Zayed Branch.png'),
  'branch-004': require('../../../../assets/images/Maadi Branch.png'),
};
const statusLabel: Record<EquipmentStatus, string> = {
  Available: 'Available', Occupied: 'Occupied', AvailableSoon: 'Available soon', Maintenance: 'Maintenance',
};

function EquipmentTile({ item, compact }: { item: Equipment; compact: boolean }) {
  const theme = useTheme();
  const colors = sportEquipmentStatusColors(theme, item.status);
  const image = equipmentTileImage(item);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.station}, ${statusLabel[item.status]}`}
      accessibilityHint="Opens equipment details" onPress={() => router.push({ pathname: '/member/equipment/[id]', params: { id: item.id } })}
      style={({ pressed }) => [compact ? styles.tile : styles.listTile, { backgroundColor: theme.sportSurface, borderColor: compact ? colors.foreground : theme.sportBorder, opacity: pressed ? 0.75 : 1 }]}>
      <View style={compact ? styles.tilePhoto : styles.listPhoto}>
        {image !== undefined ? <Image source={image} contentFit="contain" style={styles.photo} accessible={false} /> :
          <Ionicons name="barbell-outline" size={28} color={theme.sportTextSecondary} />}
      </View>
      <View style={compact ? styles.tileCopy : styles.listCopy}>
        <Text style={[compact ? styles.tileName : styles.listName, { color: theme.sportText }]} numberOfLines={compact ? 3 : 2}>{item.name}</Text>
        <Text style={[compact ? styles.station : styles.listStation, { color: theme.sportTextSecondary }]} numberOfLines={compact ? 1 : 2}>{compact ? item.station : `${item.zone} · ${item.station}`}</Text>
      </View>
      {compact ? <View style={[styles.cornerDot, { backgroundColor: colors.foreground }]} /> :
        <><View style={[styles.badge, { backgroundColor: colors.badge }]}><Text style={[styles.badgeText, { color: colors.badgeText }]}>{statusLabel[item.status]}</Text></View><Ionicons name="chevron-forward" size={17} color={theme.sportTextSecondary} /></>}
    </Pressable>
  );
}

export default function EquipmentAvailabilityScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const member = useSavedProfile();
  const { activeCheckIn, preferredBranchId, attendanceReady } = useBranch();
  const branchId = attendanceReady ? (activeCheckIn?.branchId ?? preferredBranchId) || null : null;
  const vm = useMemberEquipment(branchId, member.id);
  const filters = ['All', ...vm.availableZones];
  const photo = branchId ? branchPhotos[branchId] : undefined;
  const clearFilters = () => { vm.setSearchQuery(''); vm.setSelectedZone('All'); };
  const openBranch = () => router.push('/member/branch');
  const action = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, { backgroundColor: theme.sportLime }]}><Text style={[styles.actionText, { color: theme.sportOnLime }]}>{label}</Text></Pressable>
  );
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.scroll, { paddingBottom: MEMBER_TAB_BAR_SPACE + insets.bottom }]}>
        <View style={styles.content}>
          <SportMemberHeader heading="Choose your" highlight="equipment." subtitle="Find your station, check live availability and make every rep count." onBack={() => router.dismissTo('/member/dashboard')} />
          <Pressable accessibilityRole="button" accessibilityLabel="Open branch selection" accessibilityHint="Manage your active or preferred gym branch" onPress={openBranch}
            style={[styles.branchCard, { backgroundColor: theme.sportSurface, borderColor: theme.sportBranchSelectedBorder }]}>
            <Ionicons name="location-outline" size={24} color={theme.sportBranchSelectedBorder} />
            <View style={styles.branchCopy}>
              <Text style={[styles.branchName, { color: theme.sportText }]}>{!attendanceReady || vm.loading ? 'Loading branch…' : vm.branchName || (branchId ? 'Selected branch' : 'Choose a branch')}</Text>
              <Text style={[styles.branchSubtitle, { color: theme.sportTextSecondary }]}>{activeCheckIn ? 'Active check-in · Gym floor' : 'Gym floor & equipment'}</Text>
            </View>
            {photo !== undefined && <Image source={photo} contentFit="cover" style={styles.branchPhoto} accessible={false} />}
            <Ionicons name="chevron-forward" size={18} color={theme.sportText} />
          </Pressable>
          <View style={styles.filterSection}>
            <View style={[styles.searchBar, { backgroundColor: theme.sportBranchSearch }]}>
              <Ionicons name="search-outline" size={21} color={theme.sportBranchMutedAccent} />
              <TextInput accessibilityLabel="Search equipment" style={[styles.searchInput, { color: theme.sportText }]} placeholder="Search equipment or muscle group" placeholderTextColor={theme.sportTextSecondary} value={vm.searchQuery} onChangeText={vm.setSearchQuery} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
              {!!vm.searchQuery && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => vm.setSearchQuery('')} hitSlop={8}><Ionicons name="close-circle" size={22} color={theme.sportTextSecondary} /></Pressable>}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filters}>
              {filters.map(filter => {
                const selected = vm.selectedZone === filter;
                return <Pressable key={filter} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => vm.setSelectedZone(filter)} style={[styles.filter, { backgroundColor: selected ? theme.sportLime : theme.sportSurface, borderColor: selected ? theme.sportBranchSelectedBorder : theme.sportBorder }]}><Text style={[styles.filterText, { color: selected ? theme.sportOnLime : theme.sportText }]}>{filter}</Text></Pressable>;
              })}
            </ScrollView>
            <View style={styles.legend}>
              {EQUIPMENT_STATUSES.map(status => <View key={status} style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: sportEquipmentStatusColors(theme, status).foreground }]} /><Text style={[styles.legendText, { color: theme.sportTextSecondary }]}>{statusLabel[status]}</Text></View>)}
            </View>
          </View>
          {!attendanceReady || vm.loading ? <ActivityIndicator size="large" color={theme.sportBranchSelectedBorder} /> :
            vm.error ? <View style={[styles.empty, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}><Text accessibilityRole="alert" style={[styles.emptyText, { color: theme.sportBranchClosed }]}>{vm.error}</Text>{action('Retry', vm.retry)}</View> :
            !branchId ? <View style={[styles.empty, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}><Text style={[styles.emptyText, { color: theme.sportText }]}>Select a branch or set your preferred branch in Profile.</Text>{action('Choose branch', openBranch)}</View> :
            vm.equipment.length === 0 ? <Text style={[styles.emptyText, { color: theme.sportTextSecondary }]}>No equipment found at this branch.</Text> :
            vm.visibleEquipmentCount === 0 ? <View style={[styles.empty, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}><Text style={[styles.emptyText, { color: theme.sportText }]}>No matching equipment. Try another search or category.</Text>{action('Clear filters', clearFilters)}</View> :
            <EquipmentFloorGrid items={vm.filteredZones.flatMap(zone => zone.items)} renderTile={(item, mode) => <EquipmentTile item={item} compact={mode === 'floor'} />} />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 }, scroll: { alignItems: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 20, paddingTop: 12, gap: Spacing.four },
  branchCard: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, minHeight: 84, borderWidth: 1, borderRadius: 16 },
  branchCopy: { flex: 1, minWidth: 0, gap: 5 }, branchName: { fontSize: 18, fontWeight: '800' }, branchSubtitle: { fontSize: 12, lineHeight: 16 },
  branchPhoto: { width: 70, height: 57, borderRadius: 8 },
  filterSection: { gap: 16 }, searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 15, minHeight: 52 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 14, minHeight: 48, paddingVertical: 0 },
  filters: { gap: 8, alignItems: 'center' }, filter: { borderWidth: 1, borderRadius: 24, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16 }, filterText: { fontSize: 13, fontWeight: '700' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 9 }, legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 }, legendDot: { width: 10, height: 10, borderRadius: 5 }, legendText: { fontSize: 11 },
  tile: { flex: 1, borderWidth: 1.5, borderRadius: 12, alignItems: 'center', padding: 5, gap: 3, overflow: 'hidden' },
  tilePhoto: { width: '100%', flex: 1, minHeight: 28, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 7 }, photo: { width: '100%', height: '100%' },
  tileCopy: { alignItems: 'center', gap: 2, width: '100%' }, tileName: { fontSize: 11, lineHeight: 13, fontWeight: '700', textAlign: 'center' }, station: { fontSize: 10, textAlign: 'center' }, cornerDot: { position: 'absolute', right: 5, top: 5, width: 10, height: 10, borderRadius: 5 },
  listTile: { flexDirection: 'row', alignItems: 'center', minHeight: 78, gap: 9, borderRadius: 13, borderWidth: 1, padding: 8 }, listPhoto: { width: 65, height: 59, alignItems: 'center', justifyContent: 'center', borderRadius: 8, overflow: 'hidden' }, listCopy: { flex: 1, minWidth: 0, gap: 4 }, listName: { fontSize: 14, fontWeight: '700' }, listStation: { fontSize: 11 }, badge: { maxWidth: 96, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 16 }, badgeText: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  empty: { borderWidth: 1, borderRadius: 16, alignItems: 'center', gap: 12, padding: 20 }, emptyText: { fontSize: 14, lineHeight: 20, textAlign: 'center' }, action: { paddingHorizontal: 20, minHeight: 44, justifyContent: 'center', borderRadius: 24 }, actionText: { fontSize: 14, fontWeight: '700' },
});
