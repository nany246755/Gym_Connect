import { useEffect, useRef, useState } from 'react';
import { useSharedSpottingRequests } from './SpottingRequestsProvider';
import { watchEquipment } from '@/services/equipment-service';
import type { Equipment } from '@/types/equipment';
import { showToast } from '@/services/toast-service';

export const SPOTTING_EXERCISES = [
  'Bench Press',
  'Incline Bench Press',
  'Squat',
  'Deadlift',
  'Shoulder Press',
];

type SubmitResult =
  | { type: 'success' }
  | { type: 'check-in' }
  | { type: 'not-ready' }
  | { type: 'error'; title: string; message: string };

export function validateSpotRequest(
  exercise: string,
  location: string,
  weight: string
):
  | { valid: true; weightKg: number | undefined }
  | { valid: false; title: string; message: string } {

  if (!exercise.trim() || !location.trim()) {
    return {
      valid: false,
      title: 'Missing information',
      message: 'Please select an exercise and equipment location.',
    };
  }

  const weightKg = weight.trim()
    ? Number(weight.trim().replace(',', '.'))
    : undefined;

  if (
    weightKg !== undefined &&
    (
      !Number.isFinite(weightKg) ||
      weightKg <= 0 ||
      weightKg > 1000
    )
  ) {
    return {
      valid: false,
      title: 'Invalid weight',
      message:
        'Please enter a weight greater than 0 and no greater than 1000 kg, or leave it empty.',
    };
  }

  return { valid: true, weightKg };
}

function getEquipmentLabel(item: Equipment): string {
  return [item.name, item.station, item.zone]
    .filter(Boolean)
    .join(' · ');
}

function handleSpottingError(error: unknown): SubmitResult {
  const code = (error as { code?: string } | null)?.code;

  switch (code) {
    case 'permission-denied':
      return {
        type: 'error',
        title: 'Permission denied',
        message:
          'Make sure you are checked into the correct gym branch.',
      };

    case 'unauthenticated':
      return {
        type: 'error',
        title: 'Session expired',
        message: 'Please sign in again.',
      };

    case 'unavailable':
    case 'deadline-exceeded':
      return {
        type: 'error',
        title: 'Connection error',
        message: 'Check your internet connection and try again.',
      };

    case 'aborted':
      return {
        type: 'error',
        title: 'Request conflict',
        message: 'Please try submitting your request again.',
      };

    default:
      return {
        type: 'error',
        title: 'Something went wrong',
        message: 'Could not create your spotting request.',
      };
  }
}

export function useCreateSpotRequestViewModel() {
  const {
    createRequest,
    myActiveRequest,
    canRequestSpot,
    attendanceReady,
    branchId,
    branchName,
  } = useSharedSpottingRequests();

  const [exercise, setExercise] = useState('');
  const [location, setLocation] = useState('');
  const [weight, setWeight] = useState('');

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [equipmentError, setEquipmentError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLock = useRef(false);

  const [selector, setSelector] = useState<
    'exercise' | 'location' | null
  >(null);

  useEffect(() => {
    setEquipment([]);
    setLocation('');
    setEquipmentError(null);
    setEquipmentLoading(false);

    if (!branchId || !attendanceReady) {
      return;
    }

    setEquipmentLoading(true);

    return watchEquipment(
      branchId,
      (items) => {
        setEquipment(items);
        setEquipmentLoading(false);
        setEquipmentError(null);
      },
      (error) => {
        console.error('Equipment loading error:', error);
        setEquipment([]);
        setEquipmentLoading(false);
        setEquipmentError('Could not load equipment.');
      }
    );
  }, [branchId, attendanceReady]);

  const equipmentOptions = equipment
    .filter((item) => item.status !== 'Maintenance')
    .map((item) => getEquipmentLabel(item));

  const submitRequest = async (): Promise<SubmitResult> => {
    if (submissionLock.current) {
      return {
        type: 'error',
        title: 'Request in progress',
        message: 'Please wait while your request is being submitted.',
      };
    }

    if (!attendanceReady) {
      return { type: 'not-ready' };
    }

    if (!canRequestSpot) {
      return { type: 'check-in' };
    }

    const validation = validateSpotRequest(
      exercise,
      location,
      weight
    );

    if (!validation.valid) {
      return {
        type: 'error',
        title: validation.title,
        message: validation.message,
      };
    }

    const matchingEquipment = equipment.filter(
      (item) =>
        item.status !== 'Maintenance' &&
        getEquipmentLabel(item) === location
    );

    if (matchingEquipment.length !== 1) {
      return {
        type: 'error',
        title: 'Invalid equipment selection',
        message: 'Please select a unique, available equipment location.',
      };
    }

    const selectedEquipment = matchingEquipment[0];

    submissionLock.current = true;
    setIsSubmitting(true);

    try {
      const created = await createRequest(
        exercise,
        location,
        validation.weightKg,
        selectedEquipment.id
      );

      if (!created) {
        return {
          type: 'error',
          title: 'Active request',
          message: 'You already have an active spotting request or are no longer checked in.',
        };
      }
      showToast(
  'Spotting request sent successfully.',
  'success'
);

return { type: 'success' };
      return { type: 'success' };

    } catch (error) {
      console.error('Failed to create spotting request:', error);
      return handleSpottingError(error);

    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    exercise,
    setExercise,
    location,
    setLocation,
    weight,
    setWeight,
    selector,
    setSelector,

    options:
      selector === 'exercise'
        ? SPOTTING_EXERCISES
        : equipmentOptions,

    myActiveRequest,
    canRequestSpot,
    attendanceReady,
    branchName,
    equipmentLoading,
    equipmentError,
    isSubmitting,
    submitRequest,
  };
}
