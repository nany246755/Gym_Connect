import { logout } from '@/services/auth-service';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { useBranch } from '@/context/BranchContext';
import { applyAppearance } from '@/logic/appearance';
import { friendlyError } from '@/logic/errors';
import { toggleInOrder, validateProfile } from '@/logic/profile';
import { loadAppearance, saveAppearance } from '@/services/appearance-storage';
import { getBranches } from '@/services/branch-service';
import { shrinkAvatar } from '@/services/avatar-storage';
import { getProfile, saveProfile } from '@/services/profile-service';
import type { Branch } from '@/types/branch';
import type { AppearanceMode } from '@/types/settings';
import {
  TRAINING_STYLES,
  WEEK_DAYS,
  type FitnessLevel,
  type TrainingStyle,
  type User,
  type WeekDay,
} from '@/types/user';

// Square, compressed photo; the same settings for camera and gallery.
const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };

// ViewModel for the Member Profile screen (FR-9). Draft changes require Save profile.
export function useProfile() {
  const { setPreferredBranchId } = useBranch();
  const [saved, setSaved] = useState<User | null>(null);
  const [draft, setDraft] = useState<User | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [appearance, setAppearanceState] = useState<AppearanceMode>('Default');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Shown inside the photo sheet when camera access is missing; canOpenSettings = the phone won't ask again.
  const [photoNotice, setPhotoNotice] = useState<{ message: string; canOpenSettings: boolean } | null>(null);

  // Loads the profile. State only changes when the request finishes, so it can start from an
  // effect without an extra render; "Try again" (retry) resets loading and the error first.
  const load = useCallback(() => {
    Promise.all([getProfile(), getBranches(), loadAppearance()])
      .then(([user, branchList, mode]) => {
        setSaved(user);
        setDraft(user);
        setBranches(branchList);
        setAppearanceState(mode);
      })
      .catch((e) => setError(friendlyError(e, 'Could not load your profile.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!justSaved) return;
    const id = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(id);
  }, [justSaved]);

  const edit = (change: (u: User) => Partial<User>) => {
    setDraft((u) => (u ? {
      ...u,
      ...change(u)
    } : u));
    setJustSaved(false);
  };

  const errors = draft ? validateProfile(draft) : {};

  // Shrinks the chosen photo so it can be kept on the phone; it's saved there when the member presses Save.
  const setAvatarFrom = async (result: ImagePicker.ImagePickerResult) => {
    const picked = !result.canceled ? result.assets[0]?.uri : undefined;
    if (!picked) return;
    try {
      const avatarUrl = await shrinkAvatar(picked);
      edit(() => ({ avatarUrl }));
    } catch (e) {
      setError(friendlyError(e, 'Couldn’t prepare that photo. Try another one.'));
    }
  };

  return {
    data: {
      user: draft,
      branches,
      appearance,
      dirty: JSON.stringify(draft) !== JSON.stringify(saved),
      saving,
      justSaved,
      // A wrong time order shows straight away; missing times (a new account) wait for Save.
      errors: showErrors ? errors : {
        scheduleTime: draft?.scheduleFrom && draft.scheduleTo ? errors.scheduleTime : undefined
      },
    },
    loading,
    error,
    retry: () => {
      setLoading(true);
      setError(null);
      load();
    },
    logout: () => { void logout().catch(() => setError('Could not sign out. Try again.')); },
    setFitnessLevel: (fitnessLevel: FitnessLevel) => edit(() => ({
      fitnessLevel
    })),
    toggleTrainingStyle: (style: TrainingStyle) =>
      edit((u) => ({
        trainingStyles: toggleInOrder(TRAINING_STYLES, u.trainingStyles, style)
      })),
    toggleDay: (day: WeekDay) =>
      edit((u) => ({
        scheduleDays: toggleInOrder(WEEK_DAYS, u.scheduleDays, day)
      })),
    setScheduleFrom: (scheduleFrom: string) => edit(() => ({
      scheduleFrom
    })),
    setScheduleTo: (scheduleTo: string) => edit(() => ({
      scheduleTo
    })),
    setHomeBranch: (homeBranchId: string) => edit(() => ({
      homeBranchId
    })),
    setVisibleInSearch: (visibleInSearch: boolean) => edit(() => ({
      visibleInSearch
    })),
    photoNotice,
    clearPhotoNotice: () => setPhotoNotice(null),
    pickAvatar: async () => {
      try {
        await setAvatarFrom(await ImagePicker.launchImageLibraryAsync(PHOTO_OPTIONS));
      } catch {
        setError('Couldn’t open your photos. Check the app’s photo permission and try again.');
      }
    },
    // Returns false when camera access is missing, so the sheet stays open to explain why.
    takeAvatarPhoto: async (): Promise<boolean> => {
      try {
        // Same order as Lab 07: ask → denied but can ask again → denied for good (Settings only).
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setPhotoNotice(
            permission.canAskAgain
              ? { message: 'Gym Connect needs the camera to take your profile photo. Tap Take photo and choose Allow.', canOpenSettings: false }
              : { message: 'Camera access is turned off for this app. Turn it on in Settings to take a photo.', canOpenSettings: true },
          );
          return false;
        }
        setPhotoNotice(null);
        await setAvatarFrom(await ImagePicker.launchCameraAsync({ ...PHOTO_OPTIONS, cameraType: ImagePicker.CameraType.front }));
      } catch {
        setError('Couldn’t open the camera. Try again, or choose a photo from your gallery.');
      }
      return true;
    },
    removeAvatar: () => edit(() => ({ avatarUrl: undefined })),
    openSettings: () => {
      void Linking.openSettings().catch(() => setError('Couldn’t open Settings. Open them from your phone’s home screen.'));
    },
    setAppearance: (mode: AppearanceMode) => {
      setAppearanceState(mode);
      applyAppearance(mode);
      saveAppearance(mode).catch(() => setError('Could not save your appearance setting.'));
    },
    save: async () => {
      setShowErrors(true);
      if (!draft || Object.keys(errors).length > 0) return;
      const clean = {
        ...draft,
        fullName: draft.fullName.trim()
      };
      setSaving(true);
      setError(null);
      try {
        await saveProfile(clean);
        // Update other screens only after the profile was successfully saved.
        setPreferredBranchId(clean.homeBranchId);
        setSaved(clean);
        setDraft(clean);
        setShowErrors(false);
        setJustSaved(true);
      } catch (e) {
        setError(friendlyError(e, 'Could not save your profile. Try again.'));
      } finally {
        setSaving(false);
      }
    },
    discard: () => {
      setDraft(saved);
      setShowErrors(false);
    },
  };
}
