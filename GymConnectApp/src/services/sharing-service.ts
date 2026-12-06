
import { Share } from 'react-native';

interface WorkoutInvitation {
  partnerName: string;
  branchName: string;
}

export async function shareWorkoutInvitation({
  partnerName,
  branchName,
}: WorkoutInvitation): Promise<void> {
  if (!partnerName.trim() || !branchName.trim()) {
    throw new Error(
      'Partner or gym information is missing.'
    );
  }

  const message = [
    `Hey ${partnerName.trim()}!`,
    '',
    'Would you like to train together?',
    `Let's meet at ${branchName.trim()}.`,
    '',
    'Sent via GymConnect.',
  ].join('\n');

  await Share.share({
    title: 'GymConnect Workout Invitation',
    message,
  });
}
