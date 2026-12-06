import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { hasCoordinates } from '@/logic/branch-distance';
import type { BranchWithStatus } from '@/types/branch';

type BranchCardProps = {
  branch: BranchWithStatus;
  isSelected: boolean;
  onPress: () => void;
  onCheckIn: (branchId: string) => void;
  onCheckOut: () => void;
  onDirections: () => void;
  attendanceReady: boolean;
  busy: boolean;
  activeCheckInBranchId: string | null;
  checkedInAt: string | null;
};

const checkInTimeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo',
});

export default function BranchCard({ branch, isSelected, onPress, onCheckIn, onCheckOut, onDirections, attendanceReady, busy, activeCheckInBranchId, checkedInAt }: BranchCardProps) {
  const colors = useTheme();
  const checkedInHere = activeCheckInBranchId === branch.id;
  const hasActiveCheckIn = activeCheckInBranchId !== null;
  const canCheckIn = branch.isOpen && !hasActiveCheckIn;
  const disabled = busy || !attendanceReady || (!checkedInHere && !canCheckIn);
  const formattedTime = checkedInHere && checkedInAt && Number.isFinite(Date.parse(checkedInAt)) ? checkInTimeFormat.format(new Date(checkedInAt)) : null;
  const statusColor = branch.isOpen ? colors.sportBranchOpen : colors.sportBranchClosed;
  const actionLabel = checkedInHere ? 'Check Out' : canCheckIn ? 'Check In' : 'Check In Unavailable';
  const actionColor = disabled && !busy ? colors.sportBranchSearch : checkedInHere ? colors.sportBranchCheckOut : colors.sportLime;
  const actionText = disabled && !busy ? colors.sportTextSecondary : checkedInHere ? colors.sportBranchOnCheckOut : colors.sportOnLime;
  const showAvailability = checkedInHere || hasActiveCheckIn || !branch.isOpen || !attendanceReady;
  const availabilityMessage = checkedInHere ? 'You are checked in at this branch' : !attendanceReady ? 'Restoring attendance…' : hasActiveCheckIn ? 'Check out of your current branch first' : 'Branch is currently closed';

  return (
    <View style={[styles.card, { backgroundColor: colors.sportSurface, borderColor: isSelected || checkedInHere ? colors.sportBranchSelectedBorder : colors.sportBorder }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${branch.name}, ${isSelected ? 'collapse' : 'expand'} details`} accessibilityState={{ expanded: isSelected }} onPress={onPress} style={[styles.header, isSelected && styles.expandedHeader]}>
        {branch.image ? (
          <Image source={branch.image} resizeMode="cover" style={[styles.photo, isSelected && styles.photoExpanded]} accessible={false} />
        ) : (
          <View style={[styles.photo, styles.placeholder, isSelected && styles.photoExpanded, { backgroundColor: colors.sportBranchSearch }]}>
            <Ionicons name="image-outline" size={24} color={colors.sportBranchMutedAccent} />
          </View>
        )}
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={[styles.name, { color: colors.sportText }]}>{branch.name}</Text>
            <Ionicons name={isSelected ? 'chevron-up' : 'chevron-down'} size={20} color={colors.sportText} />
          </View>
          {branch.isPreferred && (
            <View style={[styles.preferred, { backgroundColor: colors.sportLime }]}>
              <Ionicons name="star" size={10} color={colors.sportOnLime} />
              <Text style={[styles.preferredText, { color: colors.sportOnLime }]}>Preferred</Text>
            </View>
          )}
          {isSelected && (
            <>
              <View style={styles.detailRow}><Ionicons name="location-outline" size={15} color={colors.sportTextSecondary} /><Text style={[styles.detail, { color: colors.sportTextSecondary }]}>{branch.location}</Text></View>
              <View style={styles.detailRow}><Ionicons name="time-outline" size={15} color={colors.sportTextSecondary} /><Text style={[styles.detail, { color: colors.sportTextSecondary }]}>{branch.operatingHours}</Text></View>
              <View style={styles.detailRow}><Ionicons name="people-outline" size={15} color={colors.sportTextSecondary} /><Text style={[styles.detail, { color: colors.sportTextSecondary }]}>{branch.checkedInCount} {branch.checkedInCount === 1 ? 'member' : 'members'} checked in</Text></View>
            </>
          )}
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text style={[styles.status, { color: statusColor }]}>{branch.isOpen ? 'Open' : 'Closed'}</Text>
            {!isSelected && checkedInHere && <Text style={[styles.status, { color: colors.sportBranchMutedAccent }]}> · Checked in</Text>}
          </View>
          {branch.distanceKm !== undefined && <Text style={[styles.detail, { color: colors.sportTextSecondary }]}>{branch.distanceKm.toFixed(1)} km away (straight-line)</Text>}
        </View>
      </Pressable>

      {isSelected && (
        <View style={styles.expandedContent}>
          {showAvailability && (
            <View style={[styles.availability, { backgroundColor: checkedInHere ? colors.sportBranchActive : colors.sportBranchSearch }]}>
              <Ionicons name={checkedInHere ? 'checkmark-circle' : 'information-circle-outline'} size={20} color={checkedInHere ? colors.sportBranchMutedAccent : colors.sportTextSecondary} />
              <View style={styles.availabilityInfo}>
                <Text style={[styles.availabilityText, { color: checkedInHere ? colors.sportBranchActiveText : colors.sportText }]}>{availabilityMessage}</Text>
                {formattedTime && <Text style={[styles.checkInTime, { color: colors.sportBranchActiveText }]}>Checked in at {formattedTime}</Text>}
              </View>
            </View>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} accessibilityState={{ disabled, busy }} disabled={disabled} onPress={() => { if (checkedInHere) onCheckOut(); else if (canCheckIn) onCheckIn(branch.id); }} style={({ pressed }) => [styles.actionButton, { backgroundColor: actionColor, opacity: pressed || disabled ? 0.7 : 1 }]}>
            {busy ? <ActivityIndicator color={actionText} /> : <Ionicons name={checkedInHere ? 'log-out-outline' : canCheckIn ? 'log-in-outline' : 'lock-closed-outline'} size={21} color={actionText} />}
            <Text style={[styles.actionText, { color: actionText }]}>{actionLabel}</Text>
          </Pressable>
          {hasCoordinates(branch) && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Directions in Google Maps to ${branch.name}`} onPress={onDirections} style={styles.directions}>
              <Text style={[styles.directionsText, { color: colors.sportBranchMutedAccent }]}>Directions in Google Maps</Text>
              <Ionicons name="open-outline" size={16} color={colors.sportBranchMutedAccent} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  expandedHeader: { alignItems: 'flex-start' },
  photo: { width: 76, height: 62, borderRadius: 10 },
  photoExpanded: { width: 108, height: 118 },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0, gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'space-between' },
  name: { fontSize: 15, fontWeight: '800', flex: 1 },
  preferred: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 7, paddingVertical: 3 },
  preferredText: { fontSize: 10, fontWeight: '800' },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detail: { fontSize: 12, lineHeight: 16, flexShrink: 1 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { fontSize: 12, fontWeight: '700' },
  expandedContent: { paddingHorizontal: 13, paddingBottom: 12, gap: 10 },
  availability: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12, padding: 10, gap: 8 },
  availabilityInfo: { flexShrink: 1, gap: 3 },
  availabilityText: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  checkInTime: { fontSize: 12, textAlign: 'center' },
  actionButton: { minHeight: 48, borderRadius: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  actionText: { fontSize: 16, fontWeight: '800' },
  directions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 36, gap: 5 },
  directionsText: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
});
