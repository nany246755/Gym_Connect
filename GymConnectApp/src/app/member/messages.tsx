import { initials } from '@/logic/profile';
// Gym Connect - FR08 Messages
// Conversations List + Individual Chat
import {
  router,
  useLocalSearchParams,
} from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Ionicons } from '@expo/vector-icons';
import { useSocialTheme, type SocialTheme } from '@/hooks/use-social-theme';

import {
  AccessibilityInfo,
  BackHandler,
  Image,
  Keyboard,
  ScrollView,
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { firstName } from '@/logic/dashboard';
import { useMessagesViewModel, type ConversationItem } from '@/features/messaging/useMessagesViewModel';
import type { ChatMessage } from '@/features/messaging/types';
import { useSharedPartners } from '@/features/partners/PartnersProvider';
import { calculateCompatibility } from '@/logic/partner-matching';
import { getBranchName } from '@/services/branch-service';
import { ShareWorkoutButton } from '@/features/partners/ShareWorkoutButton';

function ScreenTransition({ children, direction }: {
  children: ReactNode;
  direction: 'left' | 'right';
}) {
  const colors = useSocialTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const distance = Math.min(width * 0.45, 180);

  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    const preference = Platform.OS === 'web'
      ? Promise.resolve(false)
      : AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
    preference.then(reduced => {
      if (!active) return;
      if (reduced) {
        progress.setValue(1);
        return;
      }
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      });
      animation.start();
    });
    return () => {
      active = false;
      animation?.stop();
    };
  }, [progress]);

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: colors.background }}>
      <Animated.View style={{ flex: 1, opacity: progress.interpolate({
        inputRange: [0, 1], outputRange: [0.25, 1],
      }), transform: [{ translateX: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [direction === 'right' ? distance : -distance, 0],
      }) }] }}>
        {children}
      </Animated.View>
    </View>
  );
}

// ==========================================
// DESIGN SYSTEM
// ==========================================

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function formatTime(value?: string): string {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// ==========================================
// MAIN SCREEN CONTENT
// ==========================================

function MessagesContent() {
  const colors = useSocialTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { height } = useWindowDimensions();
  const {
    currentMemberId, search, setSearch, messageText, setMessageText,
    memberName, filteredConversations, selectedConversation, partnerId,
    canSend, chatMessages, getTotalUnreadCount,
    openConversation, closeConversation, handleSendMessage,
  } = useMessagesViewModel();
  // Scrolling belongs to the View; conversation state and actions belong to its ViewModel.
  const chatListRef = useRef<FlatList<ChatMessage>>(null);
  const { getMember, currentMember } = useSharedPartners();
  const [profileOpen, setProfileOpen] = useState(false);
  const [chatDirection, setChatDirection] = useState<'left' | 'right'>('right');
  const partner = partnerId ? getMember(partnerId) : undefined;

  function openPartnerProfile() {
    if (!partnerId) return;
    Keyboard.dismiss();
    setProfileOpen(true);
  }

  function closePartnerProfile() {
    setChatDirection('left');
    setProfileOpen(false);
  }

  useEffect(() => {
    if (!profileOpen || Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setChatDirection('left');
      setProfileOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [profileOpen]);

  // ==========================================
  // CHAT MESSAGE BUBBLE
  // ==========================================

  function renderMessage({ item, index }: { item: ChatMessage; index: number }) {
    const isMine = item.senderId === currentMemberId;
    const date = new Date(item.createdAt);
    const day = date.toDateString();
    const showDate = index === 0 || day !== new Date(chatMessages[index - 1].createdAt).toDateString();
    const dateLabel = day === new Date().toDateString() ? 'Today' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    return (
      <>
      {showDate && !Number.isNaN(date.getTime()) && (
        <View style={styles.dateRow}>
          <View style={styles.dateLine} />
          <Text style={styles.dateText}>{dateLabel}</Text>
          <View style={styles.dateLine} />
        </View>
      )}
      <View
        style={[
          styles.messageRow,
          isMine
            ? styles.messageRowMine
            : styles.messageRowOther,
        ]}
      >
        {!isMine && (
          <View style={styles.smallAvatar}>
            <Text style={styles.smallAvatarText}>{initials(memberName(partnerId))}</Text>
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isMine
              ? styles.bubbleMine
              : styles.bubbleOther,
          ]}
        >
          <Text
            style={[
              styles.messageBody,
              isMine
                ? styles.messageBodyMine
                : styles.messageBodyOther,
            ]}
          >
            {item.text}
          </Text>

          <View style={styles.messageMeta}>
            <Text
              style={[
                styles.messageTime,
                isMine && styles.messageTimeMine,
              ]}
            >
              {formatTime(item.createdAt)}
            </Text>

            {isMine && (
              <Text style={styles.messageStatus}>
                {item.status === 'read'
                  ? '✓✓ Read'
                  : '✓ Sent'}
              </Text>
            )}
          </View>
        </View>
      </View>
      </>
    );
  }

  // ==========================================
  // INDIVIDUAL CHAT SCREEN
  // ==========================================

  if (selectedConversation && profileOpen) {
    const facts = partner ? [
      ['Preferred schedule', partner.schedule.preferredTime],
      ['Home branch', getBranchName(partner.branchId) ?? partner.branchId],
      ['Training days', partner.schedule.days.map(day => day.slice(0, 3)).join(', ') || 'Not specified'],
      ['Fitness level', partner.fitnessLevel],
    ] : [];

    return (
      <ScreenTransition key="partner-profile" direction="right">
        <SafeAreaView style={styles.screen}>
          <ScrollView contentContainerStyle={styles.partnerProfileContent}>
            <Pressable accessibilityRole="button" onPress={closePartnerProfile} style={styles.profileBack}>
              <Ionicons name="arrow-back" size={22} color={colors.textSecondary} />
              <Text style={styles.profileBackText}>Back to chat</Text>
            </Pressable>
            <Text style={styles.eyebrow}>TRAINING PARTNER</Text>
            <View style={styles.partnerProfileCard}>
              <View style={styles.profileIdentity}>
                {partner?.photoUrl ? (
                  <Image source={{ uri: partner.photoUrl }} style={styles.profileAvatar} />
                ) : (
                  <View style={styles.profileAvatar}>
                    <Text style={styles.profileAvatarText}>{initials(memberName(partnerId))}</Text>
                  </View>
                )}
                <Text style={styles.profileName}>{memberName(partnerId)}</Text>
                {partner ? (
                  <>
                    <Text style={styles.profileDescription}>{partner.fitnessLevel} · {partner.trainingStyles.join(', ')}</Text>
                    <View style={styles.profileMatch}><Text style={styles.profileMatchText}>{calculateCompatibility(partner, currentMember)}% MATCH</Text></View>
                  </>
                ) : <Text style={styles.profileDescription}>Partner profile details are currently unavailable.</Text>}
              </View>
              {partner ? (
                <>
                  <View style={styles.profileFacts}>
                    {facts.map(([label, value]) => (
                      <View key={label} style={styles.profileFact}>
                        <Text style={styles.profileFactLabel}>{label}</Text>
                        <Text style={styles.profileFactValue}>{value}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={styles.profileAbout}>
                    <Text style={styles.eyebrow}>ABOUT</Text>
                    <Text style={styles.profileDescription}>{partner.bio?.trim() || 'No biography provided.'}</Text>
                  </View>
                </>
              ) : null}
              <Pressable accessibilityRole="button" style={styles.profileMessageButton} onPress={closePartnerProfile}>
                <Ionicons name="chatbubble-outline" size={19} color={colors.onPrimary} />
                <Text style={styles.profileMessageText}>Back to conversation</Text>
              </Pressable>
              {partner && canSend ? <ShareWorkoutButton partnerName={partner.name} branchName={getBranchName(partner.branchId) ?? ''} isConnected={canSend} /> : null}
            </View>
          </ScrollView>
        </SafeAreaView>
      </ScreenTransition>
    );
  }

  if (selectedConversation) {
    return (
      <ScreenTransition key="chat" direction={chatDirection}>
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          {/* CHAT HEADER */}

          <View style={styles.chatHeader}>
            <Pressable
              onPress={() => { setChatDirection('right'); closeConversation(); }}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Back to conversations"
            >
              <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [ styles.chatProfileLink, { opacity: pressed ? 0.75 : 1 } ]}
              onPress={openPartnerProfile}
              accessibilityRole="button"
              accessibilityLabel={`View ${memberName(partnerId)} profile`}
            >
              {partner?.photoUrl ? (
                <Image source={{ uri: partner.photoUrl }} style={styles.chatHeaderAvatar} />
              ) : (
                <View style={styles.chatHeaderAvatar}>
                  <Text style={styles.chatHeaderAvatarText}>{initials(memberName(partnerId))}</Text>
                </View>
              )}
              <View style={styles.chatHeaderDetails}>
                <Text style={styles.chatHeaderName}>{memberName(partnerId)}</Text>
                <Text style={styles.chatHeaderSubtitle}>{canSend ? 'Connected workout partner' : 'Disconnected'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* DISCONNECTED NOTICE */}

          {!canSend && (
            <View style={styles.disconnectNotice}>
              <Text style={styles.disconnectNoticeText}>
                You are no longer connected. Your chat
                history is available, but you cannot
                send new messages.
              </Text>
            </View>
          )}

          {/* CHAT MESSAGES */}

          <FlatList
            ref={chatListRef}
            data={chatMessages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            style={styles.chatList}
            contentContainerStyle={
              styles.chatListContent
            }
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              chatListRef.current?.scrollToEnd({
                animated: false,
              })
            }
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <View style={styles.emptyIcon}><Ionicons name="chatbubble-ellipses-outline" size={30} color={colors.black} /></View>

                <Text style={styles.emptyChatTitle}>
                  Start the conversation
                </Text>

                <Text style={styles.emptyChatDescription}>
                  {canSend
                    ? `Say hello to ${memberName(
                      partnerId
                    )}!`
                    : 'No messages in this conversation.'}
                </Text>
              </View>
            }
          />

          {/* MESSAGE COMPOSER */}

          <View style={styles.composerContainer}>
            <TextInput
              style={[
                styles.messageInput,
                !canSend && styles.disabledInput,
              ]}
              value={messageText}
              onChangeText={setMessageText}
              placeholder={
                canSend
                  ? 'Type a message...'
                  : 'Messaging unavailable'
              }
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={1000}
              editable={canSend}
            />

            <Pressable
              onPress={handleSendMessage}
              disabled={
                !canSend || !messageText.trim()
              }
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={[
                styles.sendButton,
                (!canSend || !messageText.trim()) &&
                styles.sendButtonDisabled,
              ]}
            >
              <Ionicons name="send-outline" size={22} color={colors.onPrimary} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      </ScreenTransition>
    );
  }

  // ==========================================
  // CONVERSATION CARD
  // ==========================================

  function renderConversation({
    item,
  }: {
    item: ConversationItem;
  }) {
    const isOwnLastMessage =
      item.lastMessage?.senderId === currentMemberId;

    return (
      <Pressable
        style={styles.conversationCard}
        onPress={() =>
          openConversation(item.conversation.id)
        }
        accessibilityRole="button"
        accessibilityLabel={`Open chat with ${item.partnerName}`}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {initials(item.partnerName)}
          </Text>
        </View>

        <View style={styles.conversationContent}>
          <View style={styles.conversationTop}>
            <Text
              style={styles.conversationName}
              numberOfLines={1}
            >
              {item.partnerName}
            </Text>

            <Text style={styles.listTime}>
              {formatTime(
                item.lastMessage?.createdAt
              )}
            </Text>
          </View>

          <View style={styles.conversationBottom}>
            <Text
              style={[
                styles.messagePreview,
                item.unreadCount > 0 &&
                styles.unreadPreview,
              ]}
              numberOfLines={1}
            >
              {item.lastMessage
                ? `${isOwnLastMessage ? 'You: ' : ''
                }${item.lastMessage.text}`
                : 'Start a conversation'}
            </Text>

            {item.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {item.unreadCount > 99
                    ? '99+'
                    : item.unreadCount}
                </Text>
              </View>
            )}
          </View>

          {!item.isConnected && (
            <View style={styles.disconnectedTag}>
              <Text style={styles.disconnectedTagText}>
                Disconnected
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  }

  // ==========================================
  // CONVERSATION LIST SCREEN
  // ==========================================

  return (
    <ScreenTransition key="inbox" direction="left">
    <SafeAreaView style={styles.screen}>
      <View style={[styles.header, { minHeight: Math.min(180, height * 0.23) }] }>
        <View pointerEvents="none" style={styles.heroRing} />
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>TRAIN TOGETHER</Text>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSubtitle}>Connect. Train. Grow.</Text>
          <Text style={styles.accountLabel}>{firstName(memberName(currentMemberId)).toUpperCase()}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/member/partners')}
          style={styles.partnersShortcut}
          accessibilityRole="button"
          accessibilityLabel="Back to Workout Partners"
        >
          <Ionicons name="arrow-back" size={17} color={colors.onPrimary} />
          <Text style={styles.partnersShortcutText}>Partners</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeading}>
        <View style={styles.flex}>
          <Text style={styles.eyebrow}>YOUR INBOX</Text>
          <Text style={styles.sectionTitle}>Conversations</Text>
        </View>
        {getTotalUnreadCount(currentMemberId) > 0 && (
          <View style={styles.headerUnread}>
            <Text style={styles.headerUnreadText} accessibilityLabel="Unread messages">
              {getTotalUnreadCount(currentMemberId) > 99 ? '99+' : getTotalUnreadCount(currentMemberId)}
            </Text>
          </View>
        )}
      </View>

      {/* SEARCH */}

      <View style={styles.searchWrapper}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={22} color={colors.textSecondary} />

          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      {/* CONVERSATIONS */}

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) =>
          item.conversation.id
        }
        renderItem={renderConversation}
        contentContainerStyle={
          styles.conversationListContent
        }
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyList}>
            <View style={styles.emptyIcon}><Ionicons name="chatbubbles-outline" size={30} color={colors.black} /></View>

            <Text style={styles.emptyChatTitle}>
              No conversations found
            </Text>

            <Text style={styles.emptyChatDescription}>
              {search
                ? 'Try another member name.'
                : 'Connect with a workout partner to start chatting.'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
    </ScreenTransition>
  );
}

// ==========================================
// PROVIDER
// ==========================================

export default function MessagesScreen() {
  const { partnerId } = useLocalSearchParams<{ partnerId?: string }>();
  return <MessagesContent key={partnerId ?? 'inbox'} />;
}

// ==========================================
// STYLES
// ==========================================

const createStyles = (c: SocialTheme) => StyleSheet.create({
  chatProfileLink: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  partnerProfileContent: { padding: 20, paddingBottom: 40, gap: 16 },
  profileBack: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  profileBackText: { color: c.textSecondary, fontSize: 14, fontWeight: '700' },
  partnerProfileCard: { backgroundColor: c.backgroundElement, borderColor: c.border, borderWidth: 1, borderRadius: 20, padding: 18, gap: 16 },
  profileIdentity: { alignItems: 'center', gap: 10, paddingVertical: 12 },
  profileAvatar: { width: 78, height: 78, borderRadius: 39, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center' },
  profileAvatarText: { color: c.black, fontSize: 25, fontWeight: '800' },
  profileName: { color: c.text, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  profileDescription: { color: c.textSecondary, fontSize: 13, lineHeight: 20 },
  profileMatch: { backgroundColor: c.lime, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  profileMatchText: { color: c.black, fontSize: 12, fontWeight: '800' },
  profileFacts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  profileFact: { width: '48%', borderWidth: 1, borderColor: c.border, borderRadius: 12, padding: 12, gap: 6, minHeight: 73 },
  profileFactLabel: { color: c.textSecondary, fontSize: 11 },
  profileFactValue: { color: c.text, fontSize: 13, fontWeight: '700' },
  profileAbout: { backgroundColor: c.accentSoft, borderRadius: 13, padding: 14, gap: 8 },
  profileMessageButton: { backgroundColor: c.lime, minHeight: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 },
  profileMessageText: { color: c.onPrimary, fontSize: 14, fontWeight: '800' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  dateLine: { flex: 1, height: 1, backgroundColor: c.border },
  dateText: { color: c.textSecondary, fontSize: 11 },
  heroCopy: { flex: 1, gap: 5 },
  eyebrow: { color: c.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  accountLabel: { color: c.textSecondary, fontSize: 10, fontWeight: '700', marginTop: 5 },
  heroRing: { position: 'absolute', right: -80, top: -65, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: c.border, backgroundColor: c.isDark ? '#20291D' : '#E1EBCD' },
  emptyIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  smallAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.accentSoft, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  smallAvatarText: { color: c.textSecondary, fontSize: 9, fontWeight: '700' },
  partnersShortcut: {
    backgroundColor: c.lime,
    paddingHorizontal: 14,
    minHeight: 42,
    paddingVertical: 10,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    flexDirection: 'row',
    gap: 7,
  },

  partnersShortcutText: {
    color: c.onPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  flex: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor: c.background,
  },

  header: {
    backgroundColor: c.hero,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    overflow: 'hidden',
    gap: 12,
  },

  headerTitle: {
    color: c.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1.2,
  },

  headerSubtitle: {
    color: c.textSecondary,
    fontSize: 13,
    marginTop: 5,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  headerUnread: {
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.teal,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },

  headerUnreadText: {
    color: c.black,
    fontWeight: '800',
    fontSize: 13,
  },

  demoSwitch: {
    backgroundColor: c.backgroundSelected,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  demoSwitchText: {
    color: c.backgroundElement,
    fontWeight: '800',
    fontSize: 12,
  },

  searchWrapper: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },

  searchBox: {
    height: 56,
    borderRadius: 16,
    backgroundColor: c.backgroundElement,
    borderWidth: 1,
    borderColor: c.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 12,
  },

  searchSymbol: {
    fontSize: 26,
    color: c.textSecondary,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: c.text,
  },

  sectionHeading: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: c.text,
    flexShrink: 1,
    letterSpacing: -0.6,
    marginTop: 7,
  },

  sectionCount: {
    fontSize: 13,
    fontWeight: '700',
    color: c.textSecondary,
  },

  conversationListContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    flexGrow: 1,
  },

  conversationCard: {
    backgroundColor: c.backgroundElement,
    borderRadius: 15,
    padding: 14,
    marginBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },

  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: c.teal,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  avatarText: {
    color: c.black,
    fontSize: 17,
    fontWeight: '800',
  },

  conversationContent: {
    flex: 1,
  },

  conversationTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },

  conversationName: {
    flex: 1,
    color: c.text,
    fontSize: 16,
    fontWeight: '800',
    marginRight: 8,
  },

  listTime: {
    color: c.textSecondary,
    fontSize: 11,
  },

  conversationBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  messagePreview: {
    flex: 1,
    color: c.textSecondary,
    fontSize: 13,
    marginRight: 8,
  },

  unreadPreview: {
    color: c.text,
    fontWeight: '700',
  },

  unreadBadge: {
    minWidth: 23,
    height: 23,
    borderRadius: 12,
    paddingHorizontal: 5,
    backgroundColor: c.red,
    alignItems: 'center',
    justifyContent: 'center',
  },

  unreadBadgeText: {
    color: c.black,
    fontSize: 11,
    fontWeight: '800',
  },

  disconnectedTag: {
    alignSelf: 'flex-start',
    backgroundColor: c.backgroundSelected,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginTop: 8,
  },

  disconnectedTagText: {
    color: c.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  chatHeader: {
    backgroundColor: c.backgroundElement,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },

  backButton: {
    width: 38,
    alignItems: 'flex-start',
    justifyContent: 'center',
    minHeight: 44,
  },

  backButtonText: {
    color: c.backgroundElement,
    fontSize: 36,
    lineHeight: 40,
  },

  chatHeaderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  chatHeaderAvatarText: {
    color: c.black,
    fontWeight: '800',
    fontSize: 14,
  },

  chatHeaderDetails: {
    flex: 1,
  },

  chatHeaderName: {
    color: c.text,
    fontSize: 18,
    fontWeight: '800',
  },

  chatHeaderSubtitle: {
    color: c.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },

  disconnectNotice: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: c.dangerSoft,
    borderRadius: 12,
    padding: 13,
  },

  disconnectNoticeText: {
    color: c.danger,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },

  chatList: {
    flex: 1,
  },

  chatListContent: {
    paddingHorizontal: 16,
    paddingVertical: 22,
    flexGrow: 1,
  },

  messageRow: {
    width: '100%',
    marginBottom: 13,
  },

  messageRowMine: {
    alignItems: 'flex-end',
  },

  messageRowOther: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
  },

  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 18,
  },

  bubbleMine: {
    backgroundColor: c.lime,
    borderBottomRightRadius: 5,
  },

  bubbleOther: {
    backgroundColor: c.backgroundElement,
    borderWidth: 1,
    borderColor: c.border,
    borderBottomLeftRadius: 5,
  },

  messageBody: {
    fontSize: 14,
    lineHeight: 21,
  },

  messageBodyMine: {
    color: c.black,
  },

  messageBodyOther: {
    color: c.text,
  },

  messageMeta: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 7,
  },

  messageTime: {
    color: c.textSecondary,
    fontSize: 10,
  },

  messageTimeMine: {
    color: '#405653',
  },

  messageStatus: {
    color: '#8A2917',
    fontSize: 10,
    fontWeight: '700',
  },

  composerContainer: {
    backgroundColor: c.backgroundElement,
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },

  messageInput: {
    flex: 1,
    backgroundColor: c.backgroundSelected,
    borderRadius: 24,
    minHeight: 46,
    maxHeight: 115,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: c.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: c.border,
  },

  disabledInput: {
    opacity: 0.5,
  },

  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sendButtonDisabled: {
    opacity: 0.7,
  },

  sendButtonText: {
    color: c.black,
    fontSize: 21,
    fontWeight: '800',
  },

  emptyList: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 65,
  },

  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  emptyChatIcon: {
    fontSize: 40,
    marginBottom: 15,
  },

  emptyChatTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: c.text,
    textAlign: 'center',
  },

  emptyChatDescription: {
    fontSize: 13,
    color: c.textSecondary,
    textAlign: 'center',
    marginTop: 9,
    lineHeight: 20,
  },
});
