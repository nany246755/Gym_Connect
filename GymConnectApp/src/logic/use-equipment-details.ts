import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { findEquipmentAlternatives, matchExternalExercises } from '@/logic/equipment-alternatives';
import { fetchAlternativeExercises } from '@/services/exercise-api-service';
import type { ExternalExercise } from '@/types/exercise';
import { getEquipment, watchConfirmedEquipment, updateEquipmentUsage, watchEquipmentItem } from '@/services/equipment-service';
import { submitEquipmentReport, type ReportableEquipmentStatus } from '@/services/equipment-report-service';
import { useBranch } from '@/context/BranchContext';
import { useSavedProfile } from '@/hooks/use-saved-profile';
import { getAllowedEquipmentActions, type EquipmentUsageAction } from '@/logic/equipment-usage';
import { watchWaitlist, joinWaitlist, leaveWaitlist, type WaitlistEntry } from '@/services/waitlist-service';
import type { Equipment, EquipmentStatus } from '@/types/equipment';

function isReportableStatus(status: EquipmentStatus): status is ReportableEquipmentStatus {
  return status === 'Available' || status === 'Occupied' || status === 'AvailableSoon';
}

type AlternativeInventory = {
  key: string;
  items: Equipment[];
  error: string | null;
};

export function useEquipmentDetails(id: string) {
  const profile = useSavedProfile();
  const {activeCheckIn}=useBranch();
  const [queue,setQueue]=useState<{ key: string; entries: WaitlistEntry[] } | null>(null);
  const [usageBusy,setUsageBusy]=useState(false);
  const [usageError,setUsageError]=useState<string|null>(null);
  // Correct ScrollView instance type.
  const scrollRef =
    useRef<ComponentRef<typeof ScrollView>>(null);

  const noteFocusedRef = useRef(false);

  // Used to discard results from outdated requests.
  const alternativeRequestRef = useRef(0);
  const exerciseAbortRef = useRef<AbortController | null>(null);

  const [equipment, setEquipment] =
    useState<Equipment | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [
    selectedStatus,
    setSelectedStatus,
  ] = useState<ReportableEquipmentStatus | null>(null);

  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const [
    submitError,
    setSubmitError,
  ] = useState<string | null>(null);

  const [reportSaved, setReportSaved] =
    useState(false);

  // NEW: Alternatives state.
  const [externalExercises, setExternalExercises] = useState<ExternalExercise[]>([]);
  const [alternativeInventory, setAlternativeInventory] = useState<AlternativeInventory | null>(null);
  const [inventoryReload, setInventoryReload] = useState(0);

  const [
    alternativesVisible,
    setAlternativesVisible,
  ] = useState(false);

  const [
    alternativesLoading,
    setAlternativesLoading,
  ] = useState(false);

  const [
    alternativesError,
    setAlternativesError,
  ] = useState<string | null>(null);

  // Existing keyboard fix for the optional note.
  useEffect(() => {
    const keyboardSubscription = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        if (noteFocusedRef.current) {
          scrollRef.current?.scrollToEnd({
            animated: true,
          });
        }
      }
    );

    return () => {
      keyboardSubscription.remove();
    };
  }, []);

  // Load the selected equipment.
  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
      setEquipment(null);
      setSelectedStatus(null);

      setNote('');
      setSubmitError(null);
      setReportSaved(false);

      // NEW: Reset alternatives for a different machine.
      alternativeRequestRef.current += 1;

      setExternalExercises([]);
      setAlternativeInventory(null);
      setAlternativesVisible(false);
      setAlternativesLoading(false);
      setAlternativesError(null);

      if (!id) {
        setError('No equipment was selected.');
        setLoading(false);

        return;
      }

      return getEquipment(id)
        .then((item) => {
          if (!active) return;

          if (!item) {
            setError('Equipment not found.');
            return;
          }

          setEquipment(item);

          setSelectedStatus(
            isReportableStatus(item.status)
              ? item.status
              : null
          );
        })
        .catch(() => {
          if (!active) return;

          setError(
            'Could not load equipment details.'
          );
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

    });
    return () => {
      active = false;
      alternativeRequestRef.current += 1;
      exerciseAbortRef.current?.abort();
    };
  }, [id, profile.id]);

  useEffect(()=>{if(!id)return;return watchEquipmentItem(id,item=>{if(item)setEquipment(item);else{setEquipment(null);setError('Equipment not found.');}},()=>setError('Could not refresh equipment.'));},[id]);
  const atBranch=!!equipment&&activeCheckIn?.branchId===equipment.branchId;
  const queueBranch=equipment?.branchId;
  const queueKey = JSON.stringify([id, queueBranch, profile.id, activeCheckIn?.checkedInAt]);
  useEffect(() => {
    if (!id || !atBranch || !queueBranch) return;
    let active = true;
    const stop = watchWaitlist(id, queueBranch, entries => {
      if (active) setQueue({ key: queueKey, entries });
    }, () => {
      if (active) setUsageError('Could not load the waiting list.');
    });
    return () => { active = false; stop(); };
  }, [id, atBranch, queueBranch, queueKey]);
  const queuePosition = atBranch && queue?.key === queueKey
    ? queue.entries.findIndex(entry => entry.userId === profile.id) + 1 : 0;
  const usageActions=equipment?getAllowedEquipmentActions(equipment,profile.id).filter(action=>atBranch||action==='finish'):[];
  const canJoinQueue=atBranch&&!!equipment&&['Occupied','AvailableSoon'].includes(equipment.status)&&equipment.occupiedBy!==profile.id;
  const performUsage=async(action:EquipmentUsageAction)=>{if(!equipment||usageBusy)return;setUsageBusy(true);setUsageError(null);try{const updated=await updateEquipmentUsage(equipment.id,action);setEquipment(updated);if(action==='start'&&queuePosition)await leaveWaitlist(equipment.id);}catch(e){setUsageError(e instanceof Error?e.message:'Could not update equipment.');}finally{setUsageBusy(false);}};
  const toggleQueue=async()=>{if(!equipment||usageBusy)return;setUsageBusy(true);setUsageError(null);try{if(queuePosition)await leaveWaitlist(equipment.id);else await joinWaitlist(equipment.id,equipment.branchId);}catch(e){setUsageError(e instanceof Error?e.message:'Could not update waiting list.');}finally{setUsageBusy(false);}};
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/member/equipment');
    }
  };

  // Existing status selection.
  const chooseStatus = (
    status: ReportableEquipmentStatus
  ) => {
    setSelectedStatus(status);
    setSubmitError(null);
    setReportSaved(false);
  };

  const changeNote = (value: string) => {
    setNote(value);
    setSubmitError(null);
    setReportSaved(false);
  };

  // Submit a separate member status report.
  const submitReport = async () => {
    if (
      !equipment ||
      !selectedStatus ||
      submitting ||
      reportSaved
    ) {
      return;
    }

    Keyboard.dismiss();

    setSubmitting(true);
    setSubmitError(null);

    try {
      await submitEquipmentReport({
        equipmentId: equipment.id,
        reportedStatus: selectedStatus,
        note,
      });

      setReportSaved(true);
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : 'Could not save your report. Try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Keep the live inventory separate from the external catalogue. Only the
  // catalogue is fetched on demand; availability stays subscribed while visible.
  const alternativeBranchId = equipment?.branchId;
  const inventoryKey = JSON.stringify([id, profile.id, alternativeBranchId, inventoryReload]);
  const currentInventory = alternativeInventory?.key === inventoryKey ? alternativeInventory : null;
  const inventoryLoading = alternativesVisible && !!alternativeBranchId && !currentInventory;
  const inventoryError = currentInventory?.error ?? null;

  useEffect(() => {
    if (!alternativesVisible || !alternativeBranchId) return;
    let active = true;
    const publish = (items: Equipment[], error: string | null) => {
      if (active) setAlternativeInventory({ key: inventoryKey, items, error });
    };
    const timer = setTimeout(() => {
      publish([], 'Could not confirm branch equipment. Tap Find alternatives to retry.');
    }, 15000);
    const unsubscribe = watchConfirmedEquipment(alternativeBranchId, items => {
      clearTimeout(timer);
      if (items === null) {
        publish([], 'Branch availability cannot be confirmed until Firestore reconnects.');
        return;
      }
      publish(items, null);
    }, () => {
      clearTimeout(timer);
      publish([], 'Could not load branch equipment. Tap Find alternatives to retry.');
    });
    return () => { active = false; clearTimeout(timer); unsubscribe(); };
  }, [alternativesVisible, alternativeBranchId, inventoryKey]);

  const alternatives = equipment && currentInventory && !inventoryError && !alternativesError
    ? matchExternalExercises(equipment, currentInventory.items, externalExercises) : [];
  const localAlternatives = equipment && currentInventory && !inventoryError && alternativesError
    ? findEquipmentAlternatives(equipment, currentInventory.items, 5) : [];

  const findAlternatives = async () => {
    if (!equipment || alternativesLoading) return;
    Keyboard.dismiss();
    const requestId = ++alternativeRequestRef.current;
    exerciseAbortRef.current?.abort();
    const controller = new AbortController();
    exerciseAbortRef.current = controller;
    setAlternativesVisible(true);
    setAlternativesLoading(true);
    setAlternativesError(null);
    setExternalExercises([]);
    setInventoryReload(value => value + 1);
    try {
      const results = await fetchAlternativeExercises(equipment, controller.signal);
      if (requestId === alternativeRequestRef.current) setExternalExercises(results);
    } catch {
      if (requestId === alternativeRequestRef.current) {
        setAlternativesError('Could not reach the wger exercise database. Try again or use local equipment suggestions below.');
      }
    } finally {
      if (requestId === alternativeRequestRef.current) setAlternativesLoading(false);
    }
  };

  // NEW: Open a matching alternative's details.
  const openAlternative = (alternativeId: string) => {
    router.push({
      pathname: '/member/equipment/[id]',
      params: {
        id: alternativeId,
      },
    });
  };


  return {
    usageActions,performUsage,usageBusy,usageError,queuePosition,canJoinQueue,toggleQueue,
    scrollRef,
    noteFocusedRef,
    equipment,
    loading,
    error,
    selectedStatus,
    note,
    submitting,
    submitError,
    reportSaved,
    alternatives,
    localAlternatives,
    inventoryError,
    alternativesVisible,
    alternativesLoading: alternativesLoading || inventoryLoading,
    alternativesError,
    goBack,
    chooseStatus,
    changeNote,
    submitReport,
    findAlternatives,
    openAlternative
  };
}
