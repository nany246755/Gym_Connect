import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { useSharedPartners } from '@/features/partners/PartnersProvider';
import { useMessaging } from './MessagingContext';
import type { ChatMessage, Conversation } from './types';
import { Alert } from 'react-native';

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
  const {getMember}=useSharedPartners();
  const memberName = useCallback(
    (id: string) => id === profile.id ? profile.fullName : getMember(id)?.name ?? 'Gym member',
    [profile.id, profile.fullName, getMember],
  );
  const { partnerId: requestedPartnerId } = useLocalSearchParams<{ partnerId?: string }>();
  const {
    conversations, messages, isConnected, getOrCreateConversation,
    getConversationMessages, getUnreadCount, getTotalUnreadCount,
    markMessagesAsRead, sendMessage,
  } = useMessaging();

  // Demo-only member switch; remove when authentication supplies a real identity.
  const currentMemberId = profile.id;
  const [search, setSearch] = useState('');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const sendingRef = useRef(false);
  const handledPartnerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!requestedPartnerId || handledPartnerRef.current === requestedPartnerId) return;
    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      const conversation = await getOrCreateConversation(currentMemberId, requestedPartnerId);
      if (!active || !conversation) return;
      handledPartnerRef.current = requestedPartnerId;
      setSelectedConversationId(conversation.id);
      setMessageText('');
    });
    return () => { active = false; };
  }, [requestedPartnerId, getOrCreateConversation, currentMemberId]);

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
  
const handleSendMessage = async () => {
  if (sendingRef.current) {
    return;
  }

  if (!selectedConversationId || !partnerId) {
    Alert.alert(
      'Conversation unavailable',
      'Please open a valid conversation.'
    );
    return;
  }

  if (!canSend) {
    Alert.alert(
      'Messaging unavailable',
      'You must be connected with this member to send messages.'
    );
    return;
  }

  const text = messageText.trim();

  if (!text) {
    return;
  }

  if (text.length > 2000) {
    Alert.alert(
      'Message too long',
      'Your message cannot exceed 2000 characters.'
    );
    return;
  }

  sendingRef.current = true;
  setIsSending(true);

  try {
    const success = await sendMessage({
      conversationId: selectedConversationId,
      senderId: currentMemberId,
      receiverId: partnerId,
      text,
    });

    if (success) {
      setMessageText(previous =>
        previous.trim() === text ? '' : previous
      );
    }
  } catch (error) {
    console.error('Message sending failed:', error);

    Alert.alert(
      'Message not sent',
      'Could not send your message. Please try again.'
    );
  } finally {
    sendingRef.current = false;
    setIsSending(false);
  }
};


  return {
    currentMemberId, search, setSearch, selectedConversationId, messageText, setMessageText,
    memberName, conversationItems, filteredConversations, selectedConversation, partnerId,
    canSend, chatMessages, getTotalUnreadCount, openConversation, closeConversation, handleSendMessage, isSending, };
}
