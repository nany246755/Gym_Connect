import { useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { router } from 'expo-router';
import { useBranch } from '@/context/BranchContext';
import { watchBranches } from '@/services/branch-service';
import { isBranchOpen } from '@/logic/branchAvailability';
import { distanceKm, hasCoordinates, type Coordinates } from '@/logic/branch-distance';
import { getDeviceLocation, getLocationPermission, requestLocationPermission, openBranchDirections, openLocationSettings } from '@/services/branch-location-service';
import { locationConsent } from '@/logic/location-consent';
import type { Branch, BranchWithStatus } from '@/types/branch';
import { requireUid } from '@/services/auth-service';

export function useBranchSelection() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchError, setBranchError] = useState<string | null>(null);
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const checkInPending = useRef(false);
  const locationPending = useRef(false);
  const mounted = useRef(true);
  const locationRequestId = useRef(0);
  useEffect(() => {
    mounted.current = true;
    const unsubscribe = locationConsent.subscribe(() => {
      // Invalidate an old request even if the OS alert or GPS promise is pending.
      locationRequestId.current += 1;
      locationPending.current = false;
      setLocation(null);
      setLocationError(null);
      setLocationBusy(false);
    });
    return () => {
      mounted.current = false;
      locationRequestId.current += 1;
      locationPending.current = false;
      unsubscribe();
    };
  }, []);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    setBranchesLoading(true);
    setBranchError(null);
    return watchBranches(items => {
      setBranches(items); setBranchesLoading(false);
    }, () => {
      setBranchError('Could not load gym branches. Check your connection and retry.');
      setBranchesLoading(false);
    });
  }, [reload]);
  const {
    activeCheckIn,
    attendanceReady,
    preferredBranchId,
    startDemoCheckIn,
    endDemoCheckIn,
  } = useBranch();

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // All branches start collapsed
  const [selectedBranchId, setSelectedBranchId] =
    useState<string | null>(null);

  // Branch availability
  const [now, setNow] = useState(() => new Date());

  // Check Out confirmation popup
  const [
    isCheckOutModalVisible,
    setIsCheckOutModalVisible,
  ] = useState(false);

  const [isCheckingOut, setIsCheckingOut] =
    useState(false);

  // Refresh branch availability
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30000);

    const subscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state === 'active') {
          setNow(new Date());
        }
      }
    );

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  // Calculate Open/Closed status automatically
  const branchesWithStatus: BranchWithStatus[] =
    branches.map((branch) => ({
      ...branch,
      // Preferred branch comes from the saved Profile selection.
      isPreferred: branch.id === preferredBranchId,
      distanceKm: location && hasCoordinates(branch) ? distanceKm(location, branch) : undefined,
      isOpen: branch.isActive !== false && isBranchOpen(
        branch.openingTime,
        branch.closingTime,
        now
      ),
    }));

  // Identify the active branch
  const activeBranch = activeCheckIn
    ? branchesWithStatus.find(
      (branch) => branch.id === activeCheckIn.branchId
    )
    : null;

  // Search branches
  const normalizedSearch = searchQuery
    .trim()
    .toLowerCase();

  const sortedBranches = [...branchesWithStatus].sort((a,b) =>
    location ? (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) : 0
  );
  const nearestBranch = location ? sortedBranches.find(b => b.distanceKm !== undefined && b.isActive !== false) : undefined;
  const filteredBranches = sortedBranches.filter(
    (branch) =>
      branch.name
        .toLowerCase()
        .includes(normalizedSearch) ||
      branch.location
        .toLowerCase()
        .includes(normalizedSearch)
  );

  const findNearestBranch = async () => {
    if (locationPending.current) return;
    let uid: string;
    try { uid = requireUid(); }
    catch { setLocationError('Please sign in first.'); return; }
    // Synchronize before creating the request ticket, since sync may reset state.
    locationConsent.syncIdentity(uid);
    const ticket = ++locationRequestId.current;
    const isCurrent = () => {
      try {
        return mounted.current && locationRequestId.current === ticket && requireUid() === uid;
      } catch { return false; }
    };
    locationPending.current = true;
    setLocationBusy(true);
    setLocationError(null);
    setLocation(null);
    try {
      const result = await locationConsent.request(uid, {
        getPermission: getLocationPermission,
        requestPermission: requestLocationPermission,
        getPosition: getDeviceLocation,
      }, isCurrent);
      if (!isCurrent()) return;
      if (result.status !== 'success') {
        if (result.status === 'denied') setLocationError('Location permission was denied. Tap Find nearest branch to try again.');
        if (result.status === 'blocked') setLocationError('Location access is disabled. Use Location settings to change your choice.');
        return;
      }
      const position = result.position;
      setLocation(position);
      const nearest = branches.filter((b): b is Branch & Coordinates => b.isActive !== false && hasCoordinates(b))
        .sort((a,b) => distanceKm(position, a) - distanceKm(position, b))[0];
      if (nearest) setSelectedBranchId(nearest.id);
    } catch (error) {
      if (isCurrent()) {
        setLocation(null);
        setLocationError(error instanceof Error ? error.message : 'Could not obtain your location. Please try again.');
      }
    } finally {
      if (isCurrent()) {
        locationPending.current = false;
        setLocationBusy(false);
      }
    }
  };
  const handleOpenLocationSettings = async () => {
    locationConsent.reset();
    setLocationError('Tap Find nearest branch after changing location settings.');
    try { await openLocationSettings(); }
    catch { if (mounted.current) setLocationError('Open your phone settings to change location access.'); }
  };
  const selectMapBranch = (id: string) => { setSearchQuery(''); setSelectedBranchId(id); };
  const directions = async (id: string) => {
    const branch = branches.find(b => b.id === id);
    if (!branch || !hasCoordinates(branch)) { Alert.alert('Location unavailable', 'Branch coordinates have not been configured.'); return; }
    try { await openBranchDirections(branch); }
    catch { Alert.alert('Directions unavailable', 'Could not open Google Maps.'); }
  };

  // Expand or collapse branch cards
  const handleBranchPress = (branchId: string) => {
    setSelectedBranchId((currentId) =>
      currentId === branchId ? null : branchId
    );
  };

  // Check In
  const handleDemoCheckIn = async (branchId: string) => {
    const branch = branchesWithStatus.find(
      (item) => item.id === branchId
    );

    if (!branch || !branch.isOpen) {
      Alert.alert('Branch unavailable', 'This branch is currently closed.');
      return;
    }

    if (!attendanceReady || activeCheckIn !== null || checkInPending.current) return;
    checkInPending.current = true;
    setCheckingIn(true);
    let success = false;
    try { success = await startDemoCheckIn(branchId); }
    finally { checkInPending.current = false; setCheckingIn(false); }

    if (success) {
      // Back to the dashboard, which now shows this branch as checked in.
      router.replace('/member/dashboard');
    } else {
      Alert.alert(
        'Check-in unavailable',
        'Your attendance could not be saved. Please try again.'
      );
    }
  };

  // Open Check Out confirmation
  const handleRequestCheckOut = () => {
    if (!activeCheckIn || isCheckingOut) {
      return;
    }

    setIsCheckingOut(false);
    setIsCheckOutModalVisible(true);
  };

  // Cancel Check Out
  const handleCancelCheckOut = () => {
    if (isCheckingOut) {
      return;
    }

    setIsCheckOutModalVisible(false);
  };

  // Confirm Check Out
  const handleConfirmCheckOut = async () => {
    if (!activeCheckIn || isCheckingOut) {
      return;
    }

    // Show loading state
    setIsCheckingOut(true);

    let success = false;
    try { success = await endDemoCheckIn(); }
    finally { setIsCheckingOut(false); }

    if (!success) {
      Alert.alert(
        'Check-out unavailable',
        'Your check-out could not be saved. Please try again.'
      );
      return;
    }

    setIsCheckOutModalVisible(false);
    // Back to the dashboard, which now shows "not checked in".
    router.replace('/member/dashboard');
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  return {
    now,
    activeCheckIn,
    attendanceReady, checkingIn, branchesLoading, branchError, retryBranches: () => setReload(n => n + 1),
    location, locationBusy, locationError, nearestBranch, findNearestBranch, handleOpenLocationSettings, selectMapBranch, directions,
    searchQuery,
    selectedBranchId,
    isCheckOutModalVisible,
    isCheckingOut,
    branchesWithStatus,
    activeBranch,
    filteredBranches,
    handleBranchPress,
    handleDemoCheckIn,
    handleRequestCheckOut,
    handleCancelCheckOut,
    handleConfirmCheckOut,
    clearSearch,
    setSearchQuery
  };
}
