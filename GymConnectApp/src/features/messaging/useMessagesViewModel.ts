import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { mockUser } from '@/data/mock-user';
import { useMessaging } from './MessagingContext';
import type { ChatMessage, Conversation } from './types';

type DemoMemberId = 'user-andro' | 'member-maya';
const MEMBER_NAMES: Record<string, string> = {
  'user-andro': mockUser.fullName,
  'member-maya': 'Maya Brooks',
  'member-omar': 'Omar Hassan',
  'member-jordan': 'Jordan Lee',
  'member-sarah': 'Sarah Ahmed',
  'member-alex': 'Alex Rivera',
};

export interface ConversationItem {
  conversation: Conversation;
  partnerId: string;
  partnerName: string;
  lastMessage?: ChatMessage;
  unreadCount: number;
  isConnected: boolean;
}

/** ViewModel: conversation selection, filtering, unread status and send actions. */
export function useMessagesViewModel() {
  const profile = useSavedProfile();
  const memberName = useCallback(
    (id: string) => id === profile.id ? profile.fullName : MEMBER_NAMES[id] ?? id,
    [profile.id, profile.fullName],
  );
  const { partnerId: requestedPartnerId } = useLocalSearchParams<{ partnerId?: string }>();
  const {
    conversations, messages, isConnected, getOrCreateConversation,
    getConversationMessages, getUnreadCount, getTotalUnreadCount,
    markMessagesAsRead, sendMessage,
  } = useMessaging();

  // Demo-only member switch; remove when authentication supplies a real identity.
  const [currentMemberId, setCurrentMemberId] = useState<DemoMemberId>('user-andro');
  const [search, setSearch] = useState('');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const handledPartnerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!requestedPartnerId || handledPartnerRef.current === requestedPartnerId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const conversation = getOrCreateConversation('user-andro', requestedPartnerId);
      if (!conversation) return;
      handledPartnerRef.current = requestedPartnerId;
      setCurrentMemberId('user-andro');
      setSelectedConversationId(conversation.id);
      setMessageText('');
    });
    return () => { active = false; };
  }, [requestedPartnerId, getOrCreateConversation]);

  const conversationItems = useMemo<ConversationItem[]>(() => conversations
    .filter(conversation => conversation.participantIds.includes(currentMemberId))
    .map(conversation => {
      const partnerId = conversation.participantIds.find(id => id !== currentMemberId) ?? '';
      const conversationMessages = messages
        .filter(message => message.conversationId === conversation.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return {
        conversation, partnerId, partnerName: memberName(partnerId),
        lastMessage: conversationMessages[0],
        unreadCount: getUnreadCount(conversation.id, currentMemberId),
        isConnected: isConnected(currentMemberId, partnerId),
      };
    })
    .sort((a, b) => new Date(b.conversation.updatedAt).getTime() - new Date(a.conversation.updatedAt).getTime()),
    [conversations, messages, currentMemberId, getUnreadCount, isConnected, memberName]);

  const filteredConversations = useMemo(() => conversationItems.filter(item =>
    item.partnerName.toLowerCase().includes(search.trim().toLowerCase()),
  ), [conversationItems, search]);

  const selectedConversation = conversations.find(item => item.id === selectedConversationId);
  const partnerId = selectedConversation?.participantIds.find(id => id !== currentMemberId) ?? '';
  const canSend = selectedConversation ? isConnected(currentMemberId, partnerId) : false;
  const chatMessages = selectedConversationId ? getConversationMessages(selectedConversationId) : [];
  const unreadInOpenChat = selectedConversationId ? getUnreadCount(selectedConversationId, currentMemberId) : 0;

  useEffect(() => {
    if (selectedConversationId && unreadInOpenChat > 0) {
      markMessagesAsRead(selectedConversationId, currentMemberId);
    }
  }, [selectedConversationId, currentMemberId, unreadInOpenChat, markMessagesAsRead]);

  const openConversation = (id: string) => {
    setMessageText('');
    setSelectedConversationId(id);
  };
  const closeConversation = () => {
    setSelectedConversationId(null);
    setMessageText('');
  };
  const switchDemoMember = () => {
    closeConversation();
    setSearch('');
    setCurrentMemberId(previous => previous === 'user-andro' ? 'member-maya' : 'user-andro');
  };
  const handleSendMessage = () => {
    if (!selectedConversationId || !partnerId || !canSend || !messageText.trim()) return;
    const success = sendMessage({
      conversationId: selectedConversationId,
      senderId: currentMemberId,
      receiverId: partnerId,
      text: messageText,
    });
    if (success) setMessageText('');
  };

  return {
    currentMemberId, search, setSearch, selectedConversationId, messageText, setMessageText,
    memberName, conversationItems, filteredConversations, selectedConversation, partnerId,
    canSend, chatMessages, getTotalUnreadCount,
    openConversation, closeConversation, switchDemoMember, handleSendMessage,
  };
}
