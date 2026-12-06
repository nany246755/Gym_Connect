import { initials } from '@/logic/profile';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo } from 'react';
import { ActionToast } from '@/components/ActionToast';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MEMBER_TAB_BAR_SPACE } from '@/components/member-tab-bar';
import { useSocialTheme, type SocialTheme } from '@/hooks/use-social-theme';
import { useSpottingScreenViewModel } from '@/features/spotting/useSpottingScreenViewModel';
import type {
  CancellationReason,
  SpottingRequest,
} from '@/features/spotting/types';

const CANCEL_REASONS: CancellationReason[] = [
  'No longer need assistance',
  'Spotter unavailable',
  'Leaving the gym',
  'Other',
];

export default function SpottingScreen() {
  const colors = useSocialTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { height } = useWindowDimensions();

  const heroHeight = Math.min(
    210,
    Math.max(160, height * 0.23)
  );

  const { tab: requestedTab } =
    useLocalSearchParams<{ tab?: string }>();

  const {
    myActiveRequest,
    availableRequests,
    acceptRequest,
    completeRequest,
    canRequestSpot,
    attendanceReady,
    branchName,
    tab,
    setTab,
    cancelId,
    setCancelId,
    myAcceptedSpotting,
    latestClosedRequest,
    timeRemaining,
    confirmCancel,
  } = useSpottingScreenViewModel(requestedTab);

  function openCreateRequest() {
    if (!attendanceReady) return;

    router.push(
      canRequestSpot
        ? '/member/spotting/create' as Href
        : '/member/branch'
    );
  }

  function requestCard(request: SpottingRequest) {
    return (
      <View key={request.id} style={styles.card}>

        <View style={styles.cardBody}>
          <View style={styles.requestTop}>

            <View style={styles.exerciseIcon}>
              <Ionicons
                name="barbell-outline"
                size={25}
                color={colors.textSecondary}
              />
            </View>

            <View style={styles.flex}>
              <Text style={styles.eyebrow}>
                SPOT NEEDED
              </Text>

              <Text style={styles.cardTitle}>
                {request.exercise}
              </Text>
            </View>

            <View style={styles.timerPill}>
              <View style={styles.redDot} />

              <Text style={styles.timerText}>
                {timeRemaining(request.expiresAt)}
              </Text>
            </View>

          </View>

          <Text style={styles.detail}>
            {request.location}
            {request.weightKg !== undefined
              ? ` · ${request.weightKg} kg`
              : ''}
          </Text>

        </View>

        <View style={styles.cardFooter}>

          <View style={styles.memberRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {initials(request.requesterName)}
              </Text>
            </View>

            <View style={styles.flex}>
              <Text style={styles.memberName}>
                {request.requesterName}
              </Text>

              <Text style={styles.smallMuted}>
                {branchName}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.acceptButton,
              pressed && styles.pressed,
            ]}
            onPress={() => acceptRequest(request.id)}
          >
            <Text style={styles.primaryText}>
              Accept request
            </Text>

            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.onPrimary}
            />
          </Pressable>

        </View>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* Compact hero section */}

        <View style={[styles.hero, { minHeight: heroHeight }]}>

          <View
            pointerEvents="none"
            style={styles.heroDecoration}
          >
            <View style={styles.outerRing} />
            <View style={styles.innerRing} />

            <View style={styles.shieldCircle}>
              <Ionicons
                name="shield-checkmark-outline"
                size={38}
                color={colors.black}
              />
            </View>

            <View style={styles.decorativeDot} />
          </View>

          <View style={styles.heroContent}>

            <View style={styles.heroEyebrowRow}>
              <View style={styles.brandLine} />

              <Text style={styles.eyebrow}>
                TRAIN SMARTER, TOGETHER
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              Never lift
              {'\n'}
              <Text style={styles.heroAccent}>
                alone.
              </Text>
            </Text>

            <Text style={styles.heroDescription}>
              Ask a nearby member for a spot and train with confidence.
              Help is only a tap away.
            </Text>

          </View>

          <View style={styles.heroRedLine} />

        </View>

        <View style={styles.content}>

          {/* Active requests / My requests */}

          <View style={styles.tabs}>

            <Pressable
              accessibilityRole="tab"
              accessibilityState={{
                selected: tab === 'active',
              }}
              onPress={() => setTab('active')}
              style={[
                styles.tab,
                tab === 'active' && styles.tabSelected,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === 'active' && styles.tabTextSelected,
                ]}
              >
                Active requests
              </Text>

              {availableRequests.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>
                    {availableRequests.length}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="tab"
              accessibilityState={{
                selected: tab === 'mine',
              }}
              onPress={() => setTab('mine')}
              style={[
                styles.tab,
                tab === 'mine' && styles.tabSelected,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === 'mine' && styles.tabTextSelected,
                ]}
              >
                My requests
              </Text>
            </Pressable>

          </View>

          {tab === 'active' ? (
            <>

              <View style={styles.sectionHeading}>

                <Text style={styles.eyebrow}>
                  NEAR YOU NOW
                </Text>

                <Text style={styles.sectionTitle}>
                  Members who need a hand
                </Text>

                <View style={styles.liveRow}>
                  <View style={styles.redDot} />

                  <Text style={styles.smallMuted}>
                    {availableRequests.length} live requests
                  </Text>
                </View>

              </View>

              {availableRequests.length > 0 ? (
                availableRequests.map(requestCard)
              ) : (
                <View style={styles.empty}>

                  <View style={styles.emptyIcon}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={30}
                      color={colors.black}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    No nearby requests
                  </Text>

                  <Text style={styles.emptyDescription}>
                    {canRequestSpot
                      ? `New requests from checked-in members at ${branchName} will appear here.`
                      : 'Check in to see spotting requests at your branch.'}
                  </Text>

                </View>
              )}

              <View style={styles.safetyCard}>

                <View style={styles.safetyIcon}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={23}
                    color={colors.black}
                  />
                </View>

                <View style={styles.flex}>
                  <Text style={styles.infoTitle}>
                    Spot safely
                  </Text>

                  <Text style={styles.detail}>
                    Confirm your spotter is ready before lifting.
                    Unaccepted requests expire after 2 minutes.
                  </Text>
                </View>

              </View>

            </>
          ) : (
            <>

              {/* My current request */}

              <View style={styles.sectionHeading}>
                <Text style={styles.eyebrow}>
                  YOUR REQUEST
                </Text>

                <Text style={styles.sectionTitle}>
                  {myActiveRequest
                    ? 'My current request'
                    : 'Ready when you are'}
                </Text>
              </View>

              {myActiveRequest ? (
                <View style={styles.card}>
                  <View style={styles.cardBody}>

                    <View style={styles.sectionRow}>
                      <Text style={styles.cardTitle}>
                        {myActiveRequest.exercise}
                      </Text>

                      <View
                        style={
                          myActiveRequest.status === 'accepted'
                            ? styles.statusPill
                            : styles.timerPill
                        }
                      >
                        <Text
                          style={
                            myActiveRequest.status === 'accepted'
                              ? styles.statusText
                              : styles.timerText
                          }
                        >
                          {myActiveRequest.status === 'accepted'
                            ? 'Matched'
                            : 'Waiting'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.detail}>
                      {myActiveRequest.location}
                    </Text>

                    {myActiveRequest.weightKg !== undefined && (
                      <Text style={styles.detail}>
                        {myActiveRequest.weightKg} kg
                      </Text>
                    )}

                    {myActiveRequest.status === 'pending' ? (
                      <View style={styles.infoBox}>

                        <Text style={styles.infoTitle}>
                          Waiting for a spotter
                        </Text>

                        <Text style={styles.largeTimer}>
                          {timeRemaining(myActiveRequest.expiresAt)}
                        </Text>

                        <Text style={styles.detail}>
                          Until this request expires
                        </Text>

                      </View>
                    ) : (
                      <>

                        <View style={styles.infoBox}>
                          <Text style={styles.infoTitle}>
                            Help is on the way
                          </Text>

                          <Text style={styles.detail}>
                            Accepted by a gym member.
                          </Text>
                        </View>

                        <Pressable
                          accessibilityRole="button"
                          style={styles.primaryButton}
                          onPress={() =>
                            completeRequest(myActiveRequest.id)
                          }
                        >
                          <Text style={styles.primaryText}>
                            Mark request as finished
                          </Text>
                        </Pressable>

                      </>
                    )}

                    <Pressable
                      accessibilityRole="button"
                      style={styles.dangerButton}
                      onPress={() => setCancelId(myActiveRequest.id)}
                    >
                      <Text style={styles.dangerText}>
                        Cancel request
                      </Text>
                    </Pressable>

                  </View>
                </View>
              ) : (
                <View style={styles.empty}>

                  <View style={styles.emptyIcon}>
                    <Ionicons
                      name="sparkles-outline"
                      size={28}
                      color={colors.black}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    No active request
                  </Text>

                  <Text style={styles.emptyDescription}>
                    When you need a hand with a set,
                    create a request in seconds.
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    disabled={!attendanceReady}
                    onPress={openCreateRequest}
                    style={styles.textAction}
                  >
                    <Text style={styles.linkText}>
                      Create request
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.accentText}
                    />
                  </Pressable>

                  {latestClosedRequest && (
                    <Text style={styles.previous}>
                      Previous request: {latestClosedRequest.status}
                    </Text>
                  )}

                </View>
              )}

              {/* Accepted spotting assignment */}

              {myAcceptedSpotting && (
                <>

                  <View style={styles.sectionHeading}>
                    <Text style={styles.eyebrow}>
                      YOUR ASSIGNMENT
                    </Text>

                    <Text style={styles.sectionTitle}>
                      My spotting assignment
                    </Text>
                  </View>

                  <View style={styles.card}>
                    <View style={styles.cardBody}>

                      <View style={styles.sectionRow}>

                        <Text style={styles.cardTitle}>
                          {myAcceptedSpotting.exercise}
                        </Text>

                        <View style={styles.statusPill}>
                          <Text style={styles.statusText}>
                            Accepted
                          </Text>
                        </View>

                      </View>

                      <Text style={styles.infoTitle}>
                        Helping {myAcceptedSpotting.requesterName}
                      </Text>

                      <Text style={styles.detail}>
                        {myAcceptedSpotting.location}
                      </Text>

                      {myAcceptedSpotting.weightKg !== undefined && (
                        <Text style={styles.detail}>
                          {myAcceptedSpotting.weightKg} kg
                        </Text>
                      )}

                      <View style={styles.infoBox}>
                        <Text style={styles.infoTitle}>
                          You're the spotter!
                        </Text>

                        <Text style={styles.detail}>
                          The requester will mark this assignment as completed.
                        </Text>
                      </View>

                      <Pressable
                        accessibilityRole="button"
                        style={styles.dangerButton}
                        onPress={() =>
                          setCancelId(myAcceptedSpotting.id)
                        }
                      >
                        <Text style={styles.dangerText}>
                          Withdraw from spotting
                        </Text>
                      </Pressable>

                    </View>
                  </View>

                </>
              )}

            </>
          )}

          {/* Assignment status banner */}

          {myAcceptedSpotting && tab === 'active' && (
            <View style={styles.assignmentBanner}>

              <View style={styles.assignmentIcon}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={24}
                  color={colors.black}
                />
              </View>

              <View style={styles.flex}>
                <Text style={styles.infoTitle}>
                  You're spotting {myAcceptedSpotting.requesterName}.
                </Text>

                <Text style={styles.detail}>
                  Meet at {myAcceptedSpotting.location}.
                </Text>
              </View>

            </View>
          )}

          {/* Main action */}

          <Pressable
            accessibilityRole="button"
            disabled={!attendanceReady}
            onPress={openCreateRequest}
            style={({ pressed }) => [
              styles.mainButton,
              (!attendanceReady || pressed) && styles.pressed,
            ]}
          >
            <Ionicons
              name="flash-outline"
              size={23}
              color={colors.onPrimary}
            />

            <Text style={styles.mainButtonText}>
              {!attendanceReady
                ? 'Loading check-in...'
                : canRequestSpot
                  ? 'Request a spotter'
                  : 'Check in to request a spotter'}
            </Text>
          </Pressable>

        </View>

      </ScrollView>

      {/* Cancellation reason modal */}

      <Modal
        transparent
        visible={cancelId !== null}
        animationType="slide"
        onRequestClose={() => setCancelId(null)}
      >
        <View style={styles.overlay}>

          <View style={styles.modal}>

            <View style={styles.handle} />

            <View style={styles.sectionRow}>
              <Text style={styles.eyebrow}>
                CANCEL REQUEST
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close cancellation options"
                onPress={() => setCancelId(null)}
              >
                <Ionicons
                  name="close"
                  color={colors.text}
                  size={26}
                />
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>
              Why are you cancelling?
            </Text>

            <Text style={styles.detail}>
              Select a reason to continue.
            </Text>

            {CANCEL_REASONS.map(reason => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                style={styles.modalChoice}
                onPress={() => confirmCancel(reason)}
              >
                <Text style={styles.modalChoiceText}>
                  {reason}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={colors.textSecondary}
                />
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              style={styles.primaryButton}
              onPress={() => setCancelId(null)}
            >
              <Text style={styles.primaryText}>
                Keep request
              </Text>
            </Pressable>

          </View>
        </View>
      </Modal>
    <ActionToast bottomOffset={MEMBER_TAB_BAR_SPACE + 12} />
    </SafeAreaView>
  );
}

const createStyles = (c: SocialTheme) =>
  StyleSheet.create({

    screen: {
      flex: 1,
      backgroundColor: c.background,
    },

    scrollContent: {
      paddingBottom: MEMBER_TAB_BAR_SPACE + 24,
    },

    flex: {
      flex: 1,
    },

    hero: {
      backgroundColor: c.hero,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      overflow: 'hidden',
      justifyContent: 'center',
      paddingHorizontal: 22,
      paddingVertical: 20,
    },

    heroContent: {
      zIndex: 1,
      width: '77%',
      gap: 9,
    },

    heroEyebrowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    brandLine: {
      height: 2,
      width: 20,
      backgroundColor: c.lime,
    },

    eyebrow: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.5,
    },

    heroTitle: {
      color: c.heroText,
      fontSize: 43,
      lineHeight: 46,
      fontWeight: '900',
      letterSpacing: -1.8,
    },

    heroAccent: {
      color: c.accentText,
    },

    heroDescription: {
      color: c.heroSubtext,
      fontSize: 12,
      lineHeight: 18,
      maxWidth: 270,
    },

    heroDecoration: {
      position: 'absolute',
      right: -77,
      top: 5,
      width: 230,
      height: 230,
      alignItems: 'center',
      justifyContent: 'center',
    },

    outerRing: {
      position: 'absolute',
      width: 220,
      height: 220,
      borderRadius: 110,
      borderWidth: 1,
      borderColor: c.border,
      opacity: 0.6,
    },

    innerRing: {
      position: 'absolute',
      width: 166,
      height: 166,
      borderRadius: 83,
      borderWidth: 1,
      borderColor: c.border,
    },

    shieldCircle: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: c.isDark
        ? '#718900'
        : '#DBFE01',
      alignItems: 'center',
      justifyContent: 'center',
    },

    decorativeDot: {
      position: 'absolute',
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: c.teal,
      bottom: 36,
      left: 46,
      opacity: 0.6,
    },

    heroRedLine: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: '27%',
      height: 3,
      backgroundColor: c.red,
    },

    content: {
      padding: 20,
      gap: 15,
    },

    tabs: {
      flexDirection: 'row',
      backgroundColor: c.backgroundSelected,
      borderRadius: 13,
      padding: 5,
      gap: 5,
    },

    tab: {
      flex: 1,
      minHeight: 44,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
    },

    tabSelected: {
      backgroundColor: c.tabSelected,
    },

    tabText: {
      color: c.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },

    tabTextSelected: {
      color: c.tabSelectedText,
    },

    countBadge: {
      minWidth: 21,
      height: 21,
      paddingHorizontal: 5,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.red,
    },

    countText: {
      color: c.black,
      fontSize: 11,
      fontWeight: '800',
    },

    sectionHeading: {
      gap: 7,
      marginTop: 10,
    },

    sectionTitle: {
      color: c.text,
      fontSize: 23,
      fontWeight: '700',
      letterSpacing: -0.7,
    },

    sectionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },

    liveRow: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-end',
      gap: 6,
    },

    redDot: {
      height: 7,
      width: 7,
      borderRadius: 4,
      backgroundColor: c.red,
    },

    card: {
      backgroundColor: c.backgroundElement,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 16,
      overflow: 'hidden',
    },

    cardBody: {
      padding: 17,
      gap: 11,
    },

    requestTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },

    exerciseIcon: {
      width: 47,
      height: 47,
      borderRadius: 13,
      backgroundColor: c.accentSoft,
      borderWidth: 1,
      borderColor: c.border,
      justifyContent: 'center',
      alignItems: 'center',
    },

    cardTitle: {
      color: c.text,
      fontSize: 19,
      fontWeight: '700',
      letterSpacing: -0.3,
      flexShrink: 1,
    },

    detail: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },

    timerPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: c.dangerSoft,
      borderRadius: 20,
      paddingVertical: 8,
      paddingHorizontal: 10,
    },

    timerText: {
      color: c.danger,
      fontSize: 12,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },

    cardFooter: {
      borderTopWidth: 1,
      borderTopColor: c.border,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: 14,
    },

    memberRow: {
      flex: 1,
      minWidth: 125,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },

    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.avatar,
    },

    avatarText: {
      color: c.avatarText,
      fontSize: 12,
      fontWeight: '800',
    },

    memberName: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800',
    },

    smallMuted: {
      color: c.textSecondary,
      fontSize: 10,
      marginTop: 2,
    },

    acceptButton: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
      borderRadius: 11,
      paddingHorizontal: 12,
      gap: 6,
    },

    primaryButton: {
      backgroundColor: c.primary,
      borderRadius: 12,
      minHeight: 48,
      paddingHorizontal: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },

    primaryText: {
      color: c.onPrimary,
      fontSize: 12,
      fontWeight: '800',
      textAlign: 'center',
    },

    mainButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary,
      borderRadius: 13,
      minHeight: 57,
      padding: 14,
      gap: 10,
      marginTop: 10,
    },

    mainButtonText: {
      color: c.onPrimary,
      fontWeight: '800',
      fontSize: 15,
      flexShrink: 1,
      textAlign: 'center',
    },

    pressed: {
      opacity: 0.6,
    },

    empty: {
      backgroundColor: c.backgroundElement,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 24,
      gap: 12,
      alignItems: 'center',
    },

    emptyIcon: {
      height: 60,
      width: 60,
      borderRadius: 30,
      backgroundColor: c.teal,
      alignItems: 'center',
      justifyContent: 'center',
    },

    emptyTitle: {
      color: c.text,
      fontSize: 19,
      fontWeight: '700',
      textAlign: 'center',
    },

    emptyDescription: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      textAlign: 'center',
    },

    textAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 44,
    },

    linkText: {
      color: c.accentText,
      fontSize: 13,
      fontWeight: '800',
    },

    previous: {
      color: c.textSecondary,
      fontSize: 12,
      textTransform: 'capitalize',
    },

    safetyCard: {
      flexDirection: 'row',
      backgroundColor: c.backgroundElement,
      borderColor: c.border,
      borderWidth: 1,
      borderRadius: 15,
      padding: 15,
      gap: 12,
      alignItems: 'center',
    },

    safetyIcon: {
      width: 43,
      height: 43,
      backgroundColor: c.teal,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },

    infoTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 4,
    },

    infoBox: {
      backgroundColor: c.accentSoft,
      borderRadius: 12,
      padding: 15,
      gap: 5,
    },

    largeTimer: {
      color: c.danger,
      fontSize: 29,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },

    statusPill: {
      backgroundColor: c.successSoft,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },

    statusText: {
      color: c.success,
      fontSize: 12,
      fontWeight: '800',
    },

    dangerButton: {
      backgroundColor: c.dangerSoft,
      borderRadius: 12,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 12,
    },

    dangerText: {
      color: c.danger,
      fontSize: 13,
      fontWeight: '800',
    },

    assignmentBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderWidth: 1,
      borderColor: c.accentText,
      borderRadius: 13,
      padding: 13,
      backgroundColor: c.backgroundSelected,
    },

    assignmentIcon: {
      width: 42,
      height: 42,
      borderRadius: 11,
      backgroundColor: c.lime,
      alignItems: 'center',
      justifyContent: 'center',
    },

    overlay: {
      flex: 1,
      backgroundColor: c.backdrop,
      justifyContent: 'flex-end',
    },

    modal: {
      backgroundColor: c.backgroundElement,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      padding: 23,
      paddingBottom: 38,
      gap: 14,
    },

    handle: {
      alignSelf: 'center',
      width: 38,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.teal,
      marginBottom: 5,
      opacity: 0.65,
    },

    modalChoice: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.backgroundSelected,
      borderRadius: 11,
      padding: 15,
    },

    modalChoiceText: {
      color: c.text,
      fontSize: 14,
      fontWeight: '600',
    },

  });
