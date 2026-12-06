import { calculateCompatibility } from '@/logic/partner-matching';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { getBranchName } from '@/services/branch-service';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { toPartnerMember } from '@/logic/partner-profile';
import { watchConnections, watchPartnerMembers, getPartnerMember,
   requestConnection, acceptConnection, removeConnection } from '@/services/partner-service';

import type {
  GymMember,
  MemberMatch,
  PartnerConnection,
  PartnerFilters,
} from './types';
import { showToast } from '@/services/toast-service';

// Default filters: show everyone at the selected branch.
const DEFAULT_FILTERS: PartnerFilters = {
  trainingStyle: 'All',
  fitnessLevel: 'All',
  trainingDay: 'All',
  trainingTime: 'All',
  searchQuery: '',
};

export function usePartners() {
  const profile = useSavedProfile();
  const branchName = getBranchName(profile.homeBranchId);
  const currentMember = useMemo(() => toPartnerMember(profile), [profile]);
  const CURRENT_MEMBER_ID = profile.id;
  const CURRENT_BRANCH_ID = profile.homeBranchId;
  const [filters, setFilters] =
    useState<PartnerFilters>(DEFAULT_FILTERS);

  const [connections, setConnections] = useState<PartnerConnection[]>([]);
  const [members, setMembers] = useState<GymMember[]>([]);
  const [connectedProfiles,setConnectedProfiles] = useState<GymMember[]>([]);
  const fail=()=>Alert.alert('Partners','Could not load or update workout partners.');
  useEffect(()=>watchConnections(setConnections,fail),[CURRENT_MEMBER_ID]);
  useEffect(()=>watchPartnerMembers(CURRENT_BRANCH_ID,setMembers,fail),[CURRENT_BRANCH_ID]);
  useEffect(()=>{let active=true;const ids=[...new Set(connections.flatMap(c=>[c.senderId,c.receiverId]))].filter(id=>id!==CURRENT_MEMBER_ID);void Promise.all(ids.map(id=>getPartnerMember(id).catch(()=>undefined))).then(items=>{if(active)setConnectedProfiles(items.filter((m):m is GymMember=>!!m));});return()=>{active=false;};},[connections,CURRENT_MEMBER_ID]);

  // Discover members at the correct branch.
  const discoverableMembers = useMemo(() => {
    return members.filter(member =>
      member.id !== CURRENT_MEMBER_ID &&
      member.branchId === CURRENT_BRANCH_ID &&
      member.discoverable
    );
  }, [CURRENT_MEMBER_ID, CURRENT_BRANCH_ID, members]);

  // Apply filters and sort by compatibility.
  const matchedMembers = useMemo<MemberMatch[]>(() => {
    const filtered = discoverableMembers.filter(member => {
      const matchesName = member.name
        .toLowerCase()
        .includes(filters.searchQuery.trim().toLowerCase());

      const matchesStyle =
        filters.trainingStyle === 'All' ||
        member.trainingStyles.includes(filters.trainingStyle);

      const matchesLevel =
        filters.fitnessLevel === 'All' ||
        member.fitnessLevel === filters.fitnessLevel;

      const matchesDay =
        filters.trainingDay === 'All' ||
        member.schedule.days.includes(filters.trainingDay);

      const matchesTime =
        filters.trainingTime === 'All' ||
        member.schedule.preferredTime === filters.trainingTime;

      return (
        matchesName &&
        matchesStyle &&
        matchesLevel &&
        matchesDay &&
        matchesTime
      );
    });

    return filtered
      .map(member => ({
        member,
        compatibilityScore: calculateCompatibility(member, currentMember),
      }))
      .sort(
        (a, b) =>
          b.compatibilityScore - a.compatibilityScore
      );
  }, [discoverableMembers, filters, currentMember]);

  // Requests received from other members.
  const incomingRequests = connections.filter(
    connection =>
      connection.receiverId === CURRENT_MEMBER_ID &&
      connection.status === 'pending'
  );

  // Requests sent to other members.
  const outgoingRequests = connections.filter(
    connection =>
      connection.senderId === CURRENT_MEMBER_ID &&
      connection.status === 'pending'
  );

  // Accepted workout-partner connections.
  const connectedPartners = connections.filter(
    connection =>
      connection.status === 'accepted' &&
      (
        connection.senderId === CURRENT_MEMBER_ID ||
        connection.receiverId === CURRENT_MEMBER_ID
      )
  );

  // Find a member using their ID.
  function getMember(memberId: string): GymMember | undefined {
    if (memberId === CURRENT_MEMBER_ID) {
      return currentMember;
    }

    return [...members,...connectedProfiles].find(member => member.id === memberId);
  }

  // Find the connection between AJ and another member.
  function getConnection(memberId: string) {
    return connections.find(connection =>
      (
        connection.senderId === CURRENT_MEMBER_ID &&
        connection.receiverId === memberId
      ) ||
      (
        connection.receiverId === CURRENT_MEMBER_ID &&
        connection.senderId === memberId
      )
    );
  }

  
async function sendRequest(
  memberId: string
): Promise<boolean> {
  const member = getMember(memberId);

  if (
    !member ||
    memberId === CURRENT_MEMBER_ID ||
    !member.discoverable ||
    member.branchId !== CURRENT_BRANCH_ID ||
    getConnection(memberId)
  ) {
    return false;
  }

  try {
    const success = await requestConnection(
      memberId
    );

    if (success) {
      showToast(
        `Partner request sent to ${member.name}.`
      );
    }

    return success;

  } catch (error) {
    showToast(
      'Could not send partner request.',
      'error'
    );

    return false;
  }
}

async function acceptRequest(
  connectionId: string
) {
  const connection = connections.find(
    item => item.id === connectionId
  );

  const partner = connection
    ? getMember(connection.senderId)
    : undefined;

  try {
    await acceptConnection(connectionId);

    showToast(
      partner
        ? `You're now connected with ${partner.name}.`
        : 'Partner request accepted.'
    );

  } catch (error) {
    showToast(
      'Could not accept partner request.',
      'error'
    );
  }
}

async function declineRequest(
  connectionId: string
) {
  try {
    await removeConnection(connectionId);

    showToast(
      'Partner request declined.',
      'info'
    );

  } catch (error) {
    showToast(
      'Could not decline partner request.',
      'error'
    );
  }
}

async function cancelRequest(
  connectionId: string
) {
  try {
    await removeConnection(connectionId);

    showToast(
      'Partner request cancelled.',
      'info'
    );

  } catch (error) {
    showToast(
      'Could not cancel partner request.',
      'error'
    );
  }
}

async function disconnectPartner(
  connectionId: string
) {
  try {
    await removeConnection(connectionId);

    showToast(
      'Partner disconnected.',
      'info'
    );

  } catch (error) {
    showToast(
      'Could not disconnect partner.',
      'error'
    );
  }
}


  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  return {
    currentMember,
    branchName,
    filters,
    setFilters,
    resetFilters,

    matchedMembers,
    incomingRequests,
    outgoingRequests,
    connectedPartners,

    getMember,
    getConnection,

    sendRequest,
    acceptRequest,
    declineRequest,
    cancelRequest,
    disconnectPartner,
  };
}
