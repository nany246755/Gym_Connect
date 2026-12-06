import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useBranchSelection } from '@/logic/use-branch-selection';
import { SportMemberHeader } from '@/components/member-page-header';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import BranchCard from '@/features/branches/BranchCard';
import BranchMap from '@/features/branches/BranchMap';

const clockBackground = require('../../../assets/images/branch-clock-gym.jpg');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', timeZone: 'Africa/Cairo',
});
const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo',
});

export default function BranchScreen() {
  const colors = useTheme();
  const scheme = useColorScheme();
  const vm = useBranchSelection();
  const branchCount = String(vm.filteredBranches.length).padStart(2, '0');
  const clockTime = timeFormat.format(vm.now).replace(/\s*(AM|PM)$/, '\u00A0$1');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.sportBackground }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.content}>
          <SportMemberHeader heading="Start your" highlight="session." showProfile
            onBack={() => router.replace('/member/dashboard')} />

          {/* Date and time use the same live clock as branch opening hours. */}
          <View style={[styles.clockCard, { backgroundColor: colors.sportBranchHero, borderColor: colors.sportBranchHeroBorder }]}>
            <Image source={clockBackground} resizeMode="cover" style={styles.clockPhoto} accessible={false} />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id="clockFade" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor={colors.sportBranchHero} stopOpacity={1} />
                    <Stop offset="46%" stopColor={colors.sportBranchHero} stopOpacity={1} />
                    <Stop offset="60%" stopColor={colors.sportBranchHero} stopOpacity={0.78} />
                    <Stop offset="79%" stopColor={colors.sportBranchHero} stopOpacity={0.12} />
                    <Stop offset="100%" stopColor={colors.sportBranchHero} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#clockFade)" />
              </Svg>
            </View>
            <View style={styles.clockContent}>
              <View style={styles.dateRow}>
                <View style={[styles.calendarIcon, { backgroundColor: colors.sportBranchHeroIcon }]}>
                  <Ionicons name="calendar-outline" color={colors.sportLime} size={24} />
                </View>
                <View>
                  <Text style={[styles.today, { color: colors.sportBranchHeroText }]}>Today</Text>
                  <Text style={[styles.date, { color: colors.sportBranchHeroText }]}>{dateFormat.format(vm.now)}</Text>
                </View>
              </View>
              <Text style={[styles.clockTime, { color: colors.sportBranchHeroText }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>{clockTime}</Text>
            </View>
          </View>

          {/* Actual Google map, not a decorative map image. */}
          <View style={[styles.mapCard, { backgroundColor: colors.sportSurface, borderColor: colors.sportBorder }]}>
            <BranchMap branches={vm.branchesWithStatus} selectedId={vm.selectedBranchId} location={vm.location} onSelect={vm.selectMapBranch} />
            <View style={styles.locationBody}>
              <View style={styles.locationRow}>
                <View style={styles.locationText}>
                  <Text style={[styles.locationLabel, { color: colors.sportBranchMutedAccent }]}>YOUR LOCATION</Text>
                  <Text style={[styles.locationTitle, { color: colors.sportText }]}>{vm.location ? 'Location found' : 'Location not shared'}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Find nearest branch"
                  accessibilityState={{ disabled: vm.locationBusy, busy: vm.locationBusy }}
                  disabled={vm.locationBusy}
                  onPress={() => void vm.findNearestBranch()}
                  style={({ pressed }) => [styles.nearestButton, { backgroundColor: colors.sportLime, opacity: pressed || vm.locationBusy ? 0.75 : 1 }]}
                >
                  {vm.locationBusy ? <ActivityIndicator color={colors.sportOnLime} /> : <Ionicons name="locate-outline" size={19} color={colors.sportOnLime} />}
                  <Text style={[styles.nearestButtonText, { color: colors.sportOnLime }]}>{vm.locationBusy ? 'Finding…' : 'Find nearest'}</Text>
                </Pressable>
              </View>
              {vm.locationError && <Text accessibilityRole="alert" style={[styles.message, { color: colors.sportBranchClosed }]}>{vm.locationError}</Text>}
              {(vm.location || vm.locationError) && !vm.locationBusy && (
                <Pressable accessibilityRole="button" accessibilityLabel="Change location permissions in phone settings" onPress={() => void vm.handleOpenLocationSettings()} style={styles.textAction}>
                  <Text style={[styles.link, { color: colors.sportBranchMutedAccent }]}>Location settings</Text>
                </Pressable>
              )}
              {vm.nearestBranch && (
                <View style={[styles.nearestResult, { borderTopColor: colors.sportBorder }]}>
                  <Ionicons name="location-outline" size={20} color={colors.sportBranchSelectedBorder} />
                  <View style={styles.locationText}>
                    <Text style={[styles.locationLabel, { color: colors.sportBranchMutedAccent }]}>NEAREST BRANCH</Text>
                    <Text style={[styles.message, { color: colors.sportText }]}>{vm.nearestBranch.name} · {vm.nearestBranch.distanceKm?.toFixed(1)} km (straight-line)</Text>
                  </View>
                </View>
              )}
              {vm.location && !vm.nearestBranch && <Text style={[styles.message, { color: colors.sportTextSecondary }]}>No active branch coordinates are configured yet.</Text>}
            </View>
          </View>

          <View style={styles.branchSection}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.sportText }]}>Choose a location</Text>
              <Text style={[styles.branchCount, { color: colors.sportBranchMutedAccent }]}>{branchCount} {vm.filteredBranches.length === 1 ? 'CLUB' : 'CLUBS'}</Text>
            </View>
            <View style={[styles.searchContainer, { backgroundColor: colors.sportBranchSearch }]}>
              <Ionicons name="search-outline" size={21} color={colors.sportBranchMutedAccent} />
              <TextInput
                style={[styles.searchInput, { color: colors.sportText }]}
                placeholder="Search by club or area"
                placeholderTextColor={colors.sportTextSecondary}
                accessibilityLabel="Search by club or area"
                value={vm.searchQuery}
                onChangeText={vm.setSearchQuery}
                autoCorrect={false}
                returnKeyType="search"
              />
              {vm.searchQuery.length > 0 && (
                <Pressable onPress={vm.clearSearch} accessibilityRole="button" accessibilityLabel="Clear branch search" hitSlop={10}>
                  <Ionicons name="close-circle" size={22} color={colors.sportBranchMutedAccent} />
                </Pressable>
              )}
            </View>
            {vm.branchesLoading && <ActivityIndicator color={colors.sportBranchSelectedBorder} />}
            {vm.branchError && (
              <View style={[styles.emptyState, { backgroundColor: colors.sportSurface }]}>
                <Text accessibilityRole="alert" style={[styles.message, { color: colors.sportText }]}>{vm.branchError}</Text>
                <Pressable accessibilityRole="button" onPress={vm.retryBranches} style={styles.textAction}><Text style={[styles.link, { color: colors.sportBranchMutedAccent }]}>Retry loading branches</Text></Pressable>
              </View>
            )}
            {(!vm.attendanceReady || vm.checkingIn) && <Text style={[styles.message, { color: colors.sportTextSecondary }]}>{vm.checkingIn ? 'Saving your check-in…' : 'Restoring attendance…'}</Text>}
            {vm.filteredBranches.map(branch => (
              <BranchCard
                key={branch.id}
                branch={branch}
                isSelected={vm.selectedBranchId === branch.id}
                onPress={() => vm.handleBranchPress(branch.id)}
                onCheckIn={vm.handleDemoCheckIn}
                onCheckOut={vm.handleRequestCheckOut}
                onDirections={() => void vm.directions(branch.id)}
                attendanceReady={vm.attendanceReady}
                busy={vm.checkingIn || vm.isCheckingOut}
                activeCheckInBranchId={vm.activeCheckIn?.branchId ?? null}
                checkedInAt={vm.activeCheckIn?.branchId === branch.id ? vm.activeCheckIn.checkedInAt : null}
              />
            ))}
            {!vm.branchesLoading && !vm.branchError && vm.filteredBranches.length === 0 && (
              <View style={[styles.emptyState, { backgroundColor: colors.sportSurface }]}>
                <Ionicons name="search-outline" size={28} color={colors.sportBranchMutedAccent} />
                <Text style={[styles.sectionTitle, { color: colors.sportText }]}>{vm.searchQuery.trim() ? 'No matching branches' : 'No branches available'}</Text>
                <Text style={[styles.emptyDescription, { color: colors.sportTextSecondary }]}>{vm.searchQuery.trim() ? 'Try another branch name or area.' : 'Please check again later.'}</Text>
                {!!vm.searchQuery && <Pressable onPress={vm.clearSearch} accessibilityRole="button" style={styles.textAction}><Text style={[styles.link, { color: colors.sportBranchMutedAccent }]}>Clear search</Text></Pressable>}
              </View>
            )}
            <View style={styles.reminder}>
              <Ionicons name="information-circle-outline" size={19} color={colors.sportBranchMutedAccent} />
              <Text style={[styles.reminderText, { color: colors.sportTextSecondary }]}>Don&apos;t forget to check out when leaving the gym.</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={vm.isCheckOutModalVisible} transparent animationType="fade" onRequestClose={vm.handleCancelCheckOut}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.sportBranchOverlay }]}>
          <View accessibilityViewIsModal style={[styles.modalCard, { backgroundColor: colors.sportSurface }]}>
            <View style={[styles.modalIcon, { backgroundColor: colors.sportBranchDangerSoft }]}>
              <Ionicons name="log-out-outline" size={30} color={colors.sportRed} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.sportText }]}>Confirm Check Out</Text>
            <Text style={[styles.modalDescription, { color: colors.sportTextSecondary }]}>{vm.isCheckingOut ? 'Processing your check-out…' : `Are you sure you want to check out of ${vm.activeBranch?.name ?? 'your current branch'}?`}</Text>
            <View style={styles.modalActions}>
              {!vm.isCheckingOut && (
                <Pressable accessibilityRole="button" onPress={vm.handleCancelCheckOut} style={[styles.modalButton, { backgroundColor: colors.sportTeal }]}>
                  <Text style={[styles.modalButtonText, { color: colors.sportOnLime }]}>Cancel</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: vm.isCheckingOut, busy: vm.isCheckingOut }} disabled={vm.isCheckingOut} onPress={vm.handleConfirmCheckOut} style={[styles.modalButton, { backgroundColor: colors.sportBranchCheckOut, opacity: vm.isCheckingOut ? 0.75 : 1 }]}>
                {vm.isCheckingOut && <ActivityIndicator color={colors.sportBranchOnCheckOut} />}
                <Text style={[styles.modalButtonText, { color: colors.sportBranchOnCheckOut }]}>{vm.isCheckingOut ? 'Checking out…' : 'Check Out'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: Spacing.five, alignItems: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  clockCard: { minHeight: 136, borderRadius: 18, overflow: 'hidden', borderWidth: 1, justifyContent: 'center' },
  clockPhoto: { position: 'absolute', right: 0, top: 0, width: '55%', height: '100%' },
  clockContent: { paddingHorizontal: 20, paddingVertical: 15, gap: 12 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  calendarIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  today: { fontSize: 14, fontWeight: '500' },
  date: { fontSize: 17, fontWeight: '700' },
  clockTime: { alignSelf: 'flex-start', maxWidth: '84%', fontSize: 46, lineHeight: 52, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  mapCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  locationBody: { padding: 14, gap: 10 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  locationText: { flex: 1, minWidth: 0, gap: 4 },
  locationLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  locationTitle: { fontSize: 17, fontWeight: '700' },
  nearestButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, paddingHorizontal: 13, borderRadius: 24 },
  nearestButtonText: { fontSize: 13, fontWeight: '800' },
  nearestResult: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  message: { fontSize: 13, lineHeight: 19 },
  textAction: { alignSelf: 'flex-start', paddingVertical: 8 },
  link: { fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
  branchSection: { gap: 12, marginTop: Spacing.three },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { fontSize: 21, fontWeight: '700', flexShrink: 1 },
  branchCount: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 53, borderRadius: 15, paddingHorizontal: 15, marginBottom: Spacing.two },
  searchInput: { flex: 1, minHeight: 48, paddingVertical: 0, fontSize: 14 },
  emptyState: { borderRadius: 16, padding: 18, alignItems: 'center', gap: 8 },
  emptyDescription: { fontSize: 13, textAlign: 'center' },
  reminder: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
  reminderText: { flex: 1, fontSize: 12, lineHeight: 18 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 400, borderRadius: 24, padding: 22, alignItems: 'center', gap: 14 },
  modalIcon: { width: 54, height: 54, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  modalDescription: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
  modalActions: { width: '100%', flexDirection: 'row', gap: 10, marginTop: 4 },
  modalButton: { flex: 1, minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 8 },
  modalButtonText: { fontSize: 15, fontWeight: '800' },
});
