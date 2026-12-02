import { useState } from 'react';
import { useSharedSpottingRequests } from './SpottingRequestsProvider';

export const SPOTTING_EXERCISES = [
  'Bench Press', 'Incline Bench Press', 'Squat', 'Deadlift', 'Shoulder Press',
];

export const SPOTTING_EQUIPMENT = [
  'Bench 01 · Strength Floor', 'Bench 02 · Strength Floor',
  'Bench 03 · Strength Floor', 'Squat Rack 01', 'Squat Rack 02',
];

type SubmitResult =
  | { type: 'success' }
  | { type: 'check-in' }
  | { type: 'not-ready' }
  | { type: 'error'; title: string; message: string };

export function validateSpotRequest(exercise: string, location: string, weight: string):
  | { valid: true; weightKg: number | undefined }
  | { valid: false; title: string; message: string } {
  if (!exercise || !location) {
    return { valid: false, title: 'Missing information', message: 'Please select an exercise and equipment location.' };
  }

  const weightKg = weight.trim() ? Number(weight.trim().replace(',', '.')) : undefined;
  if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg <= 0)) {
    return { valid: false, title: 'Invalid weight', message: 'Please enter a valid weight in kilograms.' };
  }
  return { valid: true, weightKg };
}

/** ViewModel: owns form state, validation and the spotting use-case. */
export function useCreateSpotRequestViewModel() {
  const { createRequest, myActiveRequest, canRequestSpot, attendanceReady, branchName } = useSharedSpottingRequests();
  const [exercise, setExercise] = useState('');
  const [location, setLocation] = useState('');
  const [weight, setWeight] = useState('');
  const [selector, setSelector] = useState<'exercise' | 'location' | null>(null);

  const submitRequest = async (): Promise<SubmitResult> => {
    if (!attendanceReady) return { type: 'not-ready' };
    if (!canRequestSpot) return { type: 'check-in' };

    const validation = validateSpotRequest(exercise, location, weight);
    if (!validation.valid) return { type: 'error', title: validation.title, message: validation.message };

    let created: boolean;
    try { created = await createRequest(exercise, location, validation.weightKg); } catch { return {type:'error',title:'Connection error',message:'Could not create spotting request. Try again.'}; }
    if (!created) {
      return { type: 'error', title: 'Active request', message: 'You already have an active spotting request.' };
    }
    return { type: 'success' };
  };

  return {
    exercise, setExercise, location, setLocation, weight, setWeight, selector, setSelector,
    options: selector === 'exercise' ? SPOTTING_EXERCISES : SPOTTING_EQUIPMENT,
    myActiveRequest, canRequestSpot, attendanceReady, branchName, submitRequest,
  };
}
