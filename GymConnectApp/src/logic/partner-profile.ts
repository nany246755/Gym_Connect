
import { initials } from '@/logic/profile';

import type {
  User,
  WeekDay,
} from '@/types/user';

import type {
  GymMember,
  TrainingDay,
  TrainingTime,
} from '@/features/partners/types';

const DAY_NAMES: Record<WeekDay, TrainingDay> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

// Convert a 24-hour start time into a training period.
function timeOfDay(from: string): TrainingTime {
  const hour = Number(from.slice(0, 2));

  if (hour < 12) {
    return 'Morning';
  }

  if (hour < 17) {
    return 'Afternoon';
  }

  return 'Evening';
}

// Convert a saved member profile into a partner profile.
export function toPartnerMember(user: User): GymMember {
  return {
    id: user.id,
    name: user.fullName,
    initials: initials(user.fullName),
    photoUrl: user.avatarUrl,

    branchId: user.homeBranchId,
    fitnessLevel: user.fitnessLevel,

    trainingStyles: [
      ...new Set(user.trainingStyles),
    ],

    schedule: {
      days: user.scheduleDays.map(
        (day) => DAY_NAMES[day]
      ),
      preferredTime: timeOfDay(user.scheduleFrom),
    },

    bio: 'No biography provided.',
    discoverable: user.visibleInSearch,
  };
}
