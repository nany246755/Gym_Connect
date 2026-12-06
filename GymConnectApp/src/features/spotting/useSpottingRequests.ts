import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useBranch } from '@/context/BranchContext';
import { getBranchName } from '@/services/branch-service';
import { watchSpotting, createSpotting, changeSpotting, } from '@/services/spotting-service';
import { auth } from '@/config/firebase';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { firstName } from '@/logic/dashboard';
import { canUseSpotting, expireSpottingRequests, } from '@/logic/spotting';
import type { CancellationReason, SpottingRequest, } from './types';
import { showToast } from '@/services/toast-service';

export function useSpottingRequests() {
  const profile = useSavedProfile();

  const {
    activeCheckIn,
    attendanceReady,
  } = useBranch();

  const branchId = activeCheckIn?.branchId;

  const canRequestSpot = canUseSpotting(
    attendanceReady,
    branchId
  );

  const branchName = getBranchName(branchId);
  const currentUserId = auth.currentUser?.uid ?? profile.id;

  const [raw, setRaw] = useState<SpottingRequest[]>([]);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    setRaw([]);

    if (!auth.currentUser || !attendanceReady) {
      return;
    }

    try {
      return watchSpotting(
        branchId,
        setRaw,
        (error) => {
          console.error('Spotting listener error:', error);

          Alert.alert(
            'Spotting requests',
            'Could not load spotting requests. Please try again.'
          );
        }
      );
    } catch (error) {
      console.error('Spotting initialization error:', error);
    }
  }, [branchId, currentUserId, attendanceReady]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const requests = expireSpottingRequests(raw, now);

  const myActiveRequest = requests.find(
    (request) =>
      request.requesterId === currentUserId &&
      ['pending', 'accepted'].includes(request.status)
  );

  const availableRequests = requests.filter(
    (request) =>
      canRequestSpot &&
      request.branchId === branchId &&
      request.requesterId !== currentUserId &&
      request.status === 'pending'
  );

  async function createRequest(
    exercise: string,
    location: string,
    weightKg?: number,
    equipmentId?: string
  ) {
    if (!canRequestSpot || !branchId || myActiveRequest) {
      return false;
    }

    return createSpotting(
      branchId,
      firstName(profile.fullName),
      exercise,
      location,
      weightKg,
      equipmentId
    );
  }

  
async function change(
  id: string,
  action: 'accept' | 'complete' | 'cancel',
  reason?: CancellationReason
) {
  const request = requests.find(
    item => item.id === id
  );

  try {
    await changeSpotting(id, action, reason);

    switch (action) {
      case 'accept':
        showToast(
          request
            ? `You're spotting ${request.requesterName}. Meet at ${request.location}.`
            : 'Spotting request accepted.'
        );
        break;

      case 'complete':
        showToast(
          'Spotting session completed.'
        );
        break;

      case 'cancel':
        if (
          request?.acceptedBy === currentUserId &&
          request.requesterId !== currentUserId
        ) {
          showToast(
            "You've withdrawn from spotting.",
            'info'
          );
        } else {
          showToast(
            'Request cancelled.',
            'info'
          );
        }
        break;
    }

  } catch (error) {
    showToast(
      error instanceof Error
        ? error.message
        : 'Could not update spotting request.',
      'error'
    );
  }
}


  return {
    canRequestSpot,
    attendanceReady,
    branchId,
    branchName,
    requests,
    now,
    currentUserId,
    myActiveRequest,
    availableRequests,
    createRequest,
    acceptRequest: (id: string) => change(id, 'accept'),
    completeRequest: (id: string) => change(id, 'complete'),
    cancelRequest: (id: string, reason: CancellationReason) =>
      change(id, 'cancel', reason),
  };
}
