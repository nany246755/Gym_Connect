import { initials } from '@/logic/profile';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MEMBER_TAB_BAR_SPACE } from '@/components/member-tab-bar';
import { useSocialTheme } from '@/hooks/use-social-theme';
import { calculateCompatibility } from '@/logic/partner-matching';
import { ShareWorkoutButton } from '@/features/partners/ShareWorkoutButton';
import { getBranchName } from '@/services/branch-service';
import { useSharedPartners } from '../../features/partners/PartnersProvider';
import type { GymMember, PartnerFilters, } from '../../features/partners/types';
import { ActionToast } from '@/components/ActionToast';
type Tab = 'discover' | 'requests' | 'connected';
type FilterField = 'trainingStyle' | 'fitnessLevel' | 'trainingDay' | 'trainingTime';
const FILTERS: {
  key: FilterField;
  title: string;
  values: string[];
}[] = [
    {
      key: 'trainingStyle',
      title: 'Training style',
      values: ['All', 'Powerlifting', 'Bodybuilding', 'Calisthenics', 'CrossFit', 'Cardio']
    },
    {
      key: 'fitnessLevel',
      title: 'Fitness level',
      values: ['All', 'Beginner', 'Intermediate', 'Advanced']
    },
    {
      key: 'trainingDay',
      title: 'Training day',
      values: ['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    },
    {
      key: 'trainingTime',
      title: 'Training time',
      values: ['All', 'Morning', 'Afternoon', 'Evening']
    },
  ];
function Avatar({
  member,
  size = 50,
  styles,
}: {
  member: GymMember;
  size?: number;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={[styles.avatar, {
      width: size,
      height: size,
      borderRadius: size / 2
    }]}>
      <Text style={[styles.avatarText, {
        fontSize: size * 0.3
      }]}>
        {member.initials || initials(member.name)}
      </Text>
    </View>
  );
}
export default function PartnersScreen() {
  const colors = useSocialTheme();
  const { height } = useWindowDimensions();
  const heroHeight = Math.min(210, Math.max(160, height * 0.23));
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentMember, branchName, filters, setFilters, resetFilters, matchedMembers,
    incomingRequests, outgoingRequests, connectedPartners, getMember, getConnection,
    sendRequest, acceptRequest, declineRequest, cancelRequest, disconnectPartner, 
  } = useSharedPartners();
  const [tab, setTab] = useState<Tab>('discover');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [filterField, setFilterField] = useState<FilterField | null>(null);
  const [disconnectTarget, setDisconnectTarget] = useState<{ connectionId: string;
  memberName: string;
  } | null>(null);
  const selectedMember = selectedMemberId ? getMember(selectedMemberId) : undefined;
  function updateFilter(key: FilterField, value: string) {
    setFilters(previous => ({
      ...previous,
      [key]: value
    } as PartnerFilters));
    setFilterField(null);
  }
  async function requestPartner(memberId: string) {
    const sent = await sendRequest(memberId);
    if (!sent) {
      Alert.alert('Request unavailable', 'You may already have a connection or pending request with this member.');
    }
  }
  function confirmDisconnect(connectionId: string, memberName: string) {
    setDisconnectTarget({
      connectionId,
      memberName
    });
  }
  function disconnectConfirmed() {
    if (!disconnectTarget) return;
    disconnectPartner(disconnectTarget.connectionId);
    setDisconnectTarget(null);
  }
  function openMessages(memberId: string) {
    router.push({
      pathname: '/member/messages',
      params: {
        partnerId: memberId,
      },
    });
  }
  function openConversationList() {
    router.push('/member/messages');
  }
  function discoverConnectionAction(member: GymMember) {
    const connection = getConnection(member.id);
    const pending = connection?.status === 'pending';
    const outgoing = pending && connection?.senderId === currentMember.id;
    const accepted = connection?.status === 'accepted';
    const incoming = pending && !outgoing;
    const disabled = !!connection && !accepted && !incoming;
    const label = accepted ? 'Message' : incoming ? 'Accept' : outgoing ? 'Pending' : connection ? 'Unavailable' : 'Connect';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        style={[
          disabled ? styles.secondaryButton : styles.primaryButton,
          styles.actionFlex,
          styles.discoverButton,
          disabled && { backgroundColor: colors.teal },
        ]}
        onPress={() => {
          if (accepted) openMessages(member.id);
          else if (incoming && connection) acceptRequest(connection.id);
          else if (!connection) void requestPartner(member.id);
        }}
      >
        <Text style={[styles.primaryText, disabled && { color: colors.black }]}>
          {label}
        </Text>
      </Pressable>
    );
  }
  function connectionAction(member: GymMember) {
    const connection = getConnection(member.id);
    // Member is not connected.
    if (!connection) {
      return (
        <Pressable
          style={styles.primaryButton}
          onPress={() => requestPartner(member.id)}
        >
          <Text style={styles.primaryText}>
            Send partner request
          </Text>
        </Pressable>
      );
    }
    // Accepted workout partner.
    if (connection.status === 'accepted') {
      return (
        <View style={styles.actionColumn}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => openMessages(member.id)}
          >
            <Text style={styles.primaryText}>
              Message partner
            </Text>
          </Pressable>
          {/* Native device feature: workout invitation */}
          <ShareWorkoutButton
            partnerName={member.name}
            branchName={getBranchName(member.branchId) ?? ''}
            isConnected={connection.status === 'accepted'}
          />
          <Pressable
            style={styles.secondaryButton}
            onPress={() =>
              confirmDisconnect(
                connection.id,
                member.name
              )
            }
          >
            <Text style={styles.secondaryText}>
              Disconnect
            </Text>
          </Pressable>

        </View>
      );
    }
    // Outgoing pending request.
    if (connection.senderId === currentMember.id) {
      return (
        <Pressable
          style={styles.secondaryButton}
          onPress={() => cancelRequest(connection.id)}
        >
          <Text style={styles.secondaryText}>
            Pending · Cancel request
          </Text>
        </Pressable>
      );
    }
    // Incoming connection request.
    return (
      <View style={styles.actionRow}>
        <Pressable
          style={[
            styles.secondaryButton,
            styles.actionFlex,
          ]}
          onPress={() => declineRequest(connection.id)}
        >
          <Text style={styles.secondaryText}>
            Decline
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.primaryButton,
            styles.actionFlex,
          ]}
          onPress={() => acceptRequest(connection.id)}
        >
          <Text style={styles.primaryText}>
            Accept
          </Text>
        </Pressable>

      </View>
    );
  }
  const activeFilter = FILTERS.find(
    item => item.key === filterField
  );
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!selectedMember && (
          <View style={[styles.hero, { minHeight: heroHeight }]}>
            <View pointerEvents="none" style={styles.heroDecoration}>
              <View style={styles.outerRing} />
              <View style={styles.innerRing} />
              <View style={styles.heroCircle}>
                <Ionicons name="people-outline" size={36} color={colors.black} />
              </View>
            </View>
            <View style={styles.heroContent}>
              <View style={styles.heroLabelRow}>
                <View style={styles.brandLine} />
                <Text style={styles.eyebrow}>BETTER WORKOUTS, SHARED</Text>
              </View>
              <Text style={styles.heroTitle}>Find your training{'\n'}<Text style={styles.heroAccent}>match.</Text></Text>
              <Text style={styles.heroDescription}>Connect with members who train like you at {branchName}.</Text>
              <View style={styles.statsRow}>
                <View style={styles.statChip}><Text style={styles.statValue}>{matchedMembers.length}</Text><Text style={styles.statLabel}>matches</Text></View>
                <View style={styles.statChip}><Text style={styles.statValue}>{connectedPartners.length}</Text><Text style={styles.statLabel}>partners</Text></View>
                {matchedMembers.length > 0 && (
                  <View style={styles.statChip}><Text style={styles.statValue}>{Math.max(...matchedMembers.map(item => item.compatibilityScore))}%</Text><Text style={styles.statLabel}>top match</Text></View>
                )}
              </View>
            </View>
          </View>
        )}
        <View style={styles.content}>
        {selectedMember ? (
          <View style={styles.profileView}>
            <Pressable onPress={() => setSelectedMemberId(null)} style={styles.backButton}>
              <Text style={styles.backText}>← Back to {tab}</Text>
            </Pressable>
            <View style={styles.card}>
              <View style={styles.profileIdentity}>
                <Avatar member={selectedMember} size={78} styles={styles} />
                <Text style={styles.profileName}>{selectedMember.name}</Text>
                <Text style={styles.subtle}>{selectedMember.fitnessLevel} · {selectedMember.trainingStyles.join(', ')}</Text>
                <View style={styles.matchBadge}>
                  <Text style={styles.matchText}>
                    {calculateCompatibility(selectedMember, currentMember)}% match
                  </Text>
                </View>
              </View>
              <View style={styles.factGrid}>
                <View style={styles.fact}><Text style={styles.factLabel}>Preferred schedule</Text><Text style={styles.factValue}>{selectedMember.schedule.preferredTime}</Text></View>
                <View style={styles.fact}><Text style={styles.factLabel}>Home branch</Text><Text style={styles.factValue}>{getBranchName(selectedMember.branchId)}</Text></View>
                <View style={styles.fact}><Text style={styles.factLabel}>Training days</Text><Text style={styles.factValue}>{selectedMember.schedule.days.map(day => day.slice(0, 3)).join(', ')}</Text></View>
                <View style={styles.fact}><Text style={styles.factLabel}>Fitness level</Text><Text style={styles.factValue}>{selectedMember.fitnessLevel}</Text></View>
              </View>
              <View style={styles.about}><Text style={styles.sectionEyebrow}>ABOUT</Text><Text style={styles.aboutText}>{selectedMember.bio?.trim() || 'No biography provided.'}</Text></View>
              {connectionAction(selectedMember)}
            </View>
          </View>
        ) : (
          <>
            <View style={styles.intro}>
              <View style={{
                flex: 1
              }}>
                <Text style={styles.sectionEyebrow}>TRAINING PARTNERS</Text>
                <Text style={styles.pageTitle}>Your gym community</Text>
              </View>
              <Pressable
                onPress={openConversationList}
                style={styles.messageNavigationButton}
                accessibilityRole="button"
                accessibilityLabel="Open all messages"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.onPrimary} />
                <Text style={styles.messageNavigationText}>Messages</Text>
              </Pressable>
            </View>

            <View style={styles.community}>
              <View style={styles.segmented}>
                {(['discover', 'requests', 'connected'] as Tab[]).map(value => (
                  <Pressable
                    key={value}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab === value }}
                    onPress={() => setTab(value)}
                    style={[styles.segment, tab === value && styles.segmentActive]}
                  >
                    <Text style={[styles.segmentText, tab === value && styles.segmentTextActive]}>
                      {value.charAt(0).toUpperCase() + value.slice(1)}
                      {value === 'requests' && incomingRequests.length > 0 ? ` (${incomingRequests.length})` : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {tab === 'discover' && (
                <View style={styles.tabContent}>
                  <Text style={styles.sectionEyebrow}>DISCOVER MEMBERS</Text>
                  <Text style={styles.sectionTitle}>People who match your style</Text>
                  <View style={styles.searchBox}>
                  <Ionicons name="search-outline" size={21} color={colors.textSecondary} />
                  <TextInput
                    accessibilityLabel="Search members"
                    style={styles.searchInput}
                    placeholder="Search by member name..."
                    placeholderTextColor={colors.textSecondary}
                    value={filters.searchQuery}
                    onChangeText={value => setFilters(previous => ({
                      ...previous,
                      searchQuery: value
                    }))}
                    autoCapitalize="none"
                  />
                  </View>
                  <View style={styles.filterWrap}>
                    {FILTERS.map(item => (
                      <Pressable key={item.key} style={styles.filterChip} onPress={() => setFilterField(item.key)}>
                        <Text style={styles.filterText}>
                          {item.title}: {filters[item.key]} ▾
                        </Text>
                      </Pressable>
                    ))}
                    <Pressable style={styles.clearButton} onPress={resetFilters}>
                      <Text style={styles.clearText}>Clear</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.resultCount}>{matchedMembers.length} members at {branchName}</Text>
                  {matchedMembers.length === 0 && (
                    <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="search-outline" size={27} color={colors.black} /></View><Text style={styles.emptyTitle}>No matching members</Text><Text style={styles.emptyDetail}>Try another training style or schedule.</Text><Pressable onPress={resetFilters}><Text style={styles.clearText}>Clear filters</Text></Pressable></View>
                  )}
                  {matchedMembers.map(({ member, compatibilityScore }) => (
                    <View key={member.id} style={styles.discoverCard}>
                      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                        <Svg width="100%" height="100%">
                          <Defs>
                            <LinearGradient id="memberCardGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <Stop offset="0%" stopColor={colors.isDark ? '#252926' : '#FFFFFF'} />
                              <Stop offset="100%" stopColor={colors.isDark ? '#1D211E' : '#F8FAF8'} />
                            </LinearGradient>
                          </Defs>
                          <Rect width="100%" height="100%" fill="url(#memberCardGradient)" />
                        </Svg>
                      </View>
                      <View style={styles.discoverMatchBadge}>
                        <Text style={styles.discoverMatchText}>{compatibilityScore}% MATCH</Text>
                      </View>
                      <View style={styles.discoverMemberRow}>
                        <Avatar member={member} size={50} styles={styles} />
                        <View style={styles.memberInfo}>
                          <Text style={styles.discoverName}>{member.name}</Text>
                          <Text style={styles.subtle}>{member.fitnessLevel} · {member.trainingStyles.join(', ')}</Text>
                          <Text style={styles.discoverSchedule}>
                            {member.schedule.days.map(day => day.slice(0, 3)).join(', ') || 'Days not set'} · {member.schedule.preferredTime} sessions
                          </Text>
                        </View>
                      </View>
                      <View style={styles.discoverChips}>
                        {member.trainingStyles.slice(0, 1).map(style => (
                          <View key={style} style={styles.discoverChip}>
                            <Ionicons name="flash-outline" size={16} color={colors.textSecondary} />
                            <Text style={styles.discoverChipText}>{style}</Text>
                          </View>
                        ))}
                        <View style={styles.discoverChip}>
                          <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                          <Text style={styles.discoverChipText}>{member.schedule.preferredTime}</Text>
                        </View>
                      </View>
                      <View style={styles.discoverActions}>
                        <Pressable
                          accessibilityRole="button"
                          style={[styles.secondaryButton, styles.actionFlex, styles.discoverButton]}
                          onPress={() => setSelectedMemberId(member.id)}
                        >
                          <Text style={styles.secondaryText}>View profile</Text>
                        </Pressable>
                        {discoverConnectionAction(member)}
                      </View>
                    </View>
                  ))}
                </View>
              )}
              {tab === 'requests' && (
                <View style={styles.tabContent}>
                  <Text style={styles.sectionEyebrow}>CONNECTION REQUESTS</Text>
                  <Text style={styles.sectionTitle}>Build your training circle</Text>
                  {incomingRequests.length === 0 && outgoingRequests.length === 0 && (
                    <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="people-outline" size={28} color={colors.black} /></View><Text style={styles.emptyTitle}>No pending requests</Text><Text style={styles.emptyDetail}>New partner invitations will appear here.</Text><Pressable onPress={() => setTab('discover')}><Text style={styles.clearText}>Discover members</Text></Pressable></View>
                  )}
                  <Text style={styles.sectionEyebrow}>INCOMING REQUESTS</Text>
                  <Text style={styles.sectionTitle}>Members who want to connect</Text>
                  {incomingRequests.length === 0 && <Text style={styles.emptyDetail}>No incoming requests.</Text>}
                  {incomingRequests.map(connection => {
                    const member = getMember(connection.senderId);
                    if (!member) return null;
                    return <View key={connection.id} style={styles.memberCard}>
                      <View style={styles.memberRow}><Avatar member={member} size={42} styles={styles} /><View style={styles.memberInfo}><Text style={styles.memberName}>{member.name}</Text><Text style={styles.subtle}>{member.fitnessLevel} · {member.trainingStyles.join(', ')}</Text></View></View>
                      <View style={styles.actionRow}>
                        <Pressable style={[styles.secondaryButton, styles.actionFlex]} onPress={() => declineRequest(connection.id)}><Text style={styles.secondaryText}>Decline</Text></Pressable>
                        <Pressable style={[styles.primaryButton, styles.actionFlex]} onPress={() => acceptRequest(connection.id)}><Text style={styles.primaryText}>Accept</Text></Pressable>
                      </View>
                    </View>;
                  })}
                  <Text style={[styles.sectionEyebrow, styles.sectionGap]}>OUTGOING REQUESTS</Text>
                  <Text style={styles.sectionTitle}>Requests you have sent</Text>
                  {outgoingRequests.length === 0 && <Text style={styles.emptyDetail}>No pending outgoing requests.</Text>}
                  {outgoingRequests.map(connection => {
                    const member = getMember(connection.receiverId);
                    if (!member) return null;
                    return <View key={connection.id} style={styles.memberCard}>
                      <View style={styles.memberRow}><Avatar member={member} size={42} styles={styles} /><View style={styles.memberInfo}><Text style={styles.memberName}>{member.name}</Text><Text style={styles.subtle}>Awaiting response</Text></View></View>
                      <Pressable onPress={() => cancelRequest(connection.id)}><Text style={styles.dangerText}>Cancel request</Text></Pressable>
                    </View>;
                  })}
                </View>
              )}
              {tab === 'connected' && (
                <View style={styles.tabContent}>
                  <Text style={styles.sectionEyebrow}>CONNECTED PARTNERS</Text>
                  <View style={styles.headingRow}>
                    <Text style={styles.sectionTitle}>Your training circle</Text>
                    <View style={styles.countPill}><Text style={styles.countText}>{connectedPartners.length} total</Text></View>
                  </View>
                  {connectedPartners.length === 0 && <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="people-outline" size={28} color={colors.black} /></View><Text style={styles.emptyTitle}>No connections yet</Text><Text style={styles.emptyDetail}>Explore compatible gym members and send a request.</Text><Pressable onPress={() => setTab('discover')}><Text style={styles.clearText}>Discover members</Text></Pressable></View>}
                  {connectedPartners.map(connection => {
                    const partnerId = connection.senderId === currentMember.id ? connection.receiverId : connection.senderId;
                    const member = getMember(partnerId);
                    if (!member) return null;
                    return <View key={connection.id} style={styles.memberCard}>
                      <View style={styles.memberRow}><Avatar member={member} size={42} styles={styles} /><View style={styles.memberInfo}><Text style={styles.memberName}>{member.name}</Text><Text style={styles.subtle}>{member.trainingStyles.join(', ')} · {member.schedule.preferredTime}</Text></View></View>
                      <View style={styles.actionRow}>
                        <Pressable style={[styles.secondaryButton, styles.actionFlex]} onPress={() => setSelectedMemberId(member.id)}><Text style={styles.secondaryText}>Profile</Text></Pressable>
                        <Pressable
                          style={[styles.primaryButton, styles.actionFlex]}
                          onPress={() => openMessages(member.id)}
                        >
                          <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.onPrimary} />
                          <Text style={styles.primaryText}>Message</Text>
                        </Pressable>
                      </View>
                    </View>;
                  })}
                </View>
              )}
            </View>
          </>
        )}
        </View>
      </ScrollView>

      <Modal visible={filterField !== null} transparent animationType="slide" onRequestClose={() => setFilterField(null)}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <View style={styles.handle} />
            <Text style={styles.modalTitle}>{activeFilter?.title}</Text>
            <ScrollView style={{  maxHeight: 360
            }}>
              {activeFilter?.values.map(value => (
                <Pressable key={value} style={styles.modalOption} onPress={() => updateFilter(activeFilter.key, value)}>
                  <Text style={[styles.modalOptionText, filters[activeFilter.key] === value && styles.modalSelected]}>{value}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={styles.modalClose} onPress={() => setFilterField(null)}><Text style={styles.subtle}>Close</Text></Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={disconnectTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDisconnectTarget(null)}
      >
        <View style={styles.disconnectOverlay}>
          <View style={styles.disconnectModal}>
            <View style={styles.disconnectIconCircle}>
              <Ionicons name="person-remove-outline" size={27} color={colors.text} />
            </View>

            <Text style={styles.disconnectTitle}>Disconnect partner?</Text>
            <Text style={styles.disconnectDescription}>
              Remove {disconnectTarget?.memberName} from your workout partners?
            </Text>
            <Text style={styles.disconnectNote}>
              Your previous messages will stay available, but you won&apos;t be able to send new ones unless you reconnect.
            </Text>

            <Pressable
              style={styles.keepConnectionButton}
              onPress={() => setDisconnectTarget(null)}
              accessibilityRole="button"
            >
              <Text style={styles.keepConnectionText}>Keep connection</Text>
            </Pressable>

            <Pressable
              style={styles.confirmDisconnectButton}
              onPress={disconnectConfirmed}
              accessibilityRole="button"
            >
              <Text style={styles.confirmDisconnectText}>Disconnect partner</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <ActionToast bottomOffset={MEMBER_TAB_BAR_SPACE + 12} />
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof useSocialTheme>) => StyleSheet.create({
  scrollContent: { paddingBottom: MEMBER_TAB_BAR_SPACE + 24 },
  hero: { backgroundColor: colors.hero, overflow: 'hidden', paddingHorizontal: 22, paddingVertical: 20, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  heroContent: { zIndex: 1, gap: 8 },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '90%' },
  brandLine: { width: 20, height: 2, backgroundColor: colors.lime },
  heroTitle: { color: colors.heroText, fontSize: 36, lineHeight: 39, fontWeight: '800', letterSpacing: -1.5, maxWidth: '86%' },
  heroAccent: { color: colors.accentText },
  heroDescription: { color: colors.heroSubtext, fontSize: 12, lineHeight: 18, maxWidth: '80%' },
  heroDecoration: { position: 'absolute', right: -90, top: -35, width: 240, height: 240, alignItems: 'center', justifyContent: 'center', opacity: 0.65 },
  outerRing: { position: 'absolute', width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: colors.border },
  innerRing: { position: 'absolute', width: 172, height: 172, borderRadius: 86, borderWidth: 1, borderColor: colors.border },
  heroCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.isDark ? '#718900' : colors.lime, alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  statChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: colors.hero },
  statValue: { color: colors.accentText, fontSize: 12, fontWeight: '800' },
  statLabel: { color: colors.textSecondary, fontSize: 10 },
  community: { gap: 4 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, backgroundColor: colors.backgroundElement, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.teal, alignSelf: 'center', marginBottom: 8 },
  disconnectOverlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    paddingHorizontal: 25
  },
  disconnectModal: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center'
  },
  disconnectIconCircle: {
    backgroundColor: colors.accentSoft,
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17
  },
  disconnectTitle: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 21,
    textAlign: 'center',
    marginBottom: 11
  },
  disconnectDescription: {
    color: colors.text,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12
  },
  disconnectNote: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 23
  },
  keepConnectionButton: {
    width: '100%',
    minHeight: 49,
    borderRadius: 13,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10
  },
  keepConnectionText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '800'
  },
  confirmDisconnectButton: {
    width: '100%',
    minHeight: 49,
    borderRadius: 13,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center'
  },
  confirmDisconnectText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700'
  },
  messageNavigationButton: {
    flexDirection: 'row',
    gap: 7,
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingHorizontal: 15,
    paddingVertical: 11,
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center'
  },
  messageNavigationText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '800'
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },

  content: {
    padding: 20,
    gap: 15
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4
  },
  eyebrow: {
    color: colors.textSecondary,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1.5,
    flexShrink: 1
  },
  pageTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.7,
    marginTop: 6
  },
  avatar: {
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    color: colors.onPrimary,
    fontWeight: '800'
  },
  card: {
    backgroundColor: colors.backgroundElement,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 21,
    padding: 17
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: colors.backgroundSelected,
    borderRadius: 12,
    gap: 2
  },
  segment: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 3,
    alignItems: 'center',
    borderRadius: 10
  },
  segmentActive: {
    backgroundColor: colors.tabSelected
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary
  },
  segmentTextActive: {
    color: colors.tabSelectedText
  },
  tabContent: {
    paddingTop: 26,
    gap: 13
  },
  sectionEyebrow: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.5,
    flexShrink: 1
  },
  searchInput: {
    flex: 1,
    minHeight: 50,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    paddingVertical: 9,
    paddingHorizontal: 11,
    backgroundColor: colors.backgroundElement
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text
  },
  clearButton: {
    justifyContent: 'center',
    paddingHorizontal: 5
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentText
  },
  resultCount: {
    color: colors.textSecondary,
    fontSize: 12
  },
  discoverCard: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.backgroundElement,
    padding: 15,
    paddingTop: 24,
    gap: 13,
  },
  discoverMatchBadge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: colors.lime,
    borderBottomLeftRadius: 11,
    paddingHorizontal: 9, paddingVertical: 7,
  },
  discoverMatchText: {
    color: colors.black, fontSize: 9, fontWeight: '800',
    letterSpacing: 0.3,
  },
  discoverMemberRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginTop: 2,
  },
  discoverName: {
    color: colors.text, fontSize: 16, fontWeight: '700',
  },
  discoverSchedule: {
    color: colors.textSecondary, fontSize: 11, lineHeight: 16,
  },
  discoverChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  discoverChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.isDark ? '#2A312D' : '#E3EEEC',
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20,
  },
  discoverChipText: { color: colors.textSecondary, fontSize: 11, fontWeight: '500' },
  discoverActions: { flexDirection: 'row', gap: 8 },
  discoverButton: { minHeight: 44, borderRadius: 10, paddingHorizontal: 6 },
  memberCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    padding: 15,
    gap: 13,
    backgroundColor: colors.backgroundElement
  },
  memberRow: {
    flexDirection: 'row',
    gap: 11,
    alignItems: 'center'
  },
  memberInfo: {
    flex: 1,
    gap: 3
  },
  memberName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700'
  },
  subtle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18
  },
  scheduleText: {
    color: colors.textSecondary,
    fontSize: 12
  },
  matchBadge: {
    backgroundColor: colors.lime,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignSelf: 'flex-start'
  },
  matchText: {
    color: colors.black,
    fontSize: 11,
    fontWeight: '800'
  },
  secondaryButton: {
    backgroundColor: colors.backgroundSelected,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 46,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  secondaryText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700'
  },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 46,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 12
  },
  primaryText: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: '800'
  },
  actionRow: {
    flexDirection: 'row',
    gap: 9
  },
  actionColumn: {
    gap: 10
  },
  actionFlex: {
    flex: 1
  },
  dangerText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
    paddingVertical: 4
  },
  sectionGap: {
    marginTop: 22
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  countPill: {
    backgroundColor: colors.accentSoft,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  countText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700'
  },
  empty: {
    alignItems: 'center',
    padding: 28,
    gap: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 16
  },
  emptyTitle: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16
  },
  emptyDetail: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19
  },
  profileView: {
    paddingTop: 4,
    gap: 16
  },
  backButton: {
    paddingVertical: 9
  },
  backText: {
    color: colors.accentText,
    fontWeight: '700',
    fontSize: 13
  },
  profileIdentity: {
    alignItems: 'center',
    gap: 9,
    marginVertical: 12
  },
  profileName: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.text
  },
  factGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginVertical: 15
  },
  fact: {
    width: '48%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 5,
    minHeight: 73
  },
  factLabel: {
    color: colors.textSecondary,
    fontSize: 11
  },
  factValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700'
  },
  about: {
    backgroundColor: colors.accentSoft,
    borderRadius: 13,
    padding: 14,
    gap: 8,
    marginBottom: 17
  },
  aboutText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end'
  },
  modalCard: {
    backgroundColor: colors.backgroundElement,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    paddingBottom: 36,
    gap: 10
  },
  modalTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 10
  },
  modalOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: colors.border
  },
  modalOptionText: {
    color: colors.text,
    fontSize: 14
  },
  modalSelected: {
    color: colors.accentText,
    fontWeight: '800'
  },
  modalClose: {
    alignItems: 'center',
    padding: 14
  },
});
