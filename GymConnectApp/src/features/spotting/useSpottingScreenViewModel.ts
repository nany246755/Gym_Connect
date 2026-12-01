import { useEffect, useState } from 'react';
import { useSharedSpottingRequests } from './SpottingRequestsProvider';
import type { CancellationReason } from './types';

type SpottingTab = 'active' | 'mine';

/** ViewModel: the screen renders requests, but no longer selects or mutates them itself. */
export function useSpottingScreenViewModel(requestedTab?: string) {
  const [tab, setTab] = useState<SpottingTab>(requestedTab === 'mine' ? 'mine' : 'active');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const spotting = useSharedSpottingRequests();

  useEffect(() => {
    setTab(requestedTab === 'mine' ? 'mine' : 'active');
  }, [requestedTab]);

  const myAcceptedSpotting = spotting.requests.find(request =>
    request.acceptedBy === spotting.currentUserId && request.status === 'accepted'
  );
  const latestClosedRequest = spotting.requests.find(request =>
    request.requesterId === spotting.currentUserId &&
    (request.status === 'expired' || request.status === 'cancelled' || request.status === 'completed')
  );

  const timeRemaining = (expiresAt: number) => {
    const seconds = Math.max(0, Math.ceil((expiresAt - spotting.now) / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };

  const confirmCancel = (reason: CancellationReason) => {
    if (cancelId) spotting.cancelRequest(cancelId, reason);
    setCancelId(null);
  };

  return { ...spotting, tab, setTab, cancelId, setCancelId, myAcceptedSpotting, latestClosedRequest, timeRemaining, confirmCancel };
}
