
import type { Equipment } from '@/types/equipment';
import type { ExternalExercise } from '@/types/exercise';

// An alternative is an available machine
// that trains the same muscle group,
// in the same branch as the selected equipment.

export type EquipmentAlternative = {
  equipment: Equipment;
  reason: string;
};

// Find suitable available equipment alternatives.
//
// This function only reads equipment data.
// It does not modify the inventory or any status.
export function findEquipmentAlternatives(
  selectedEquipment: Equipment,
  branchEquipment: Equipment[],
  limit: number = 5
): EquipmentAlternative[] {
  // Return no results when an invalid limit is supplied.
  if (!Number.isFinite(limit) || limit <= 0) {
    return [];
  }

  const alternatives = branchEquipment.filter(
    (item) => {
      // Never recommend the same machine.
      if (item.id === selectedEquipment.id) {
        return false;
      }

      // Alternatives must exist at the same branch.
      if (
        item.branchId !== selectedEquipment.branchId
      ) {
        return false;
      }

      // Match the muscle group being trained.
      if (
        item.muscleGroup !==
        selectedEquipment.muscleGroup
      ) {
        return false;
      }

      // Only recommend currently available machines.
      // Occupied, AvailableSoon, and Maintenance
      // are not immediately available alternatives.
      if (item.status !== 'Available') {
        return false;
      }

      return true;
    }
  );

  // Keep results in a consistent order.
  alternatives.sort((a, b) => {
    const nameComparison = a.name.localeCompare(
      b.name
    );

    if (nameComparison !== 0) {
      return nameComparison;
    }

    return a.station.localeCompare(b.station);
  });

  // Return a limited number of matching machines.
  return alternatives
    .slice(0, Math.floor(limit))
    .map((equipment) => ({
      equipment,
      reason: 'Same muscle group · Available now',
    }));
}

export type ExerciseAlternative = {
  exercise: ExternalExercise;
  equipment: Equipment[];
};
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Category is a broad training-group proxy, not an exact biomechanical equivalence.
const groupCategories: Record<string, string[]> = {
  Chest: ['chest'], Back: ['back'], Legs: ['legs', 'calves'], Shoulders: ['shoulders'], Arms: ['arms'],
};

// Explicit capabilities only. A generic barbell does not imply a free rack,
// and a bench press station is not a freely movable bench.
function candidates(requirement: string, exercise: ExternalExercise): string[] {
  const req = normalize(requirement);
  const name = normalize(exercise.name);
  if (req === 'dumbbell' || req === 'dumbbells') return ['dumbbell set', 'dumbbell rack', 'dumbbells'];
  if (req === 'kettlebell' || req === 'kettlebells') return ['kettlebells', 'kettlebell'];
  if (req === 'incline bench') return ['incline bench'];
  if (req === 'bench') return /incline|decline/.test(name) ? [] : /bench press/.test(name) && exercise.requirements.some(r => normalize(r) === 'barbell') ? ['bench press'] : ['flat bench', 'adjustable bench', 'bench'];
  if (req === 'barbell') {
    if (/bench press/.test(name) && !/incline|decline|floor|smith/.test(name)) return ['bench press'];
    if (/\bsquat\b/.test(name) && !/smith|hack|split/.test(name)) return ['squat rack', 'power rack'];
    return ['barbell', 'barbell set'];
  }
  if (/^(cable|cable machine|cable crossover|cable tower)$/.test(req)) return ['cable machine', 'cable crossover', 'cable tower'];
  if (['lat pulldown','leg press','seated row','shoulder press','smith machine','treadmill','spin bike','rowing machine','preacher curl','chest press','chest fly','pull up bar','gym mat','swiss ball','resistance band','exercise bike'].includes(req)) return [req];
  return [];
}

function isMultiGroup(exercise: ExternalExercise): boolean {
  const muscles = exercise.muscles.map(normalize).join(' ');
  return [ /pectoralis|serratus/, /latissimus|trapezius/, /quadriceps|femoris|gluteus|gastrocnemius|soleus/, /deltoid/, /biceps brachii|triceps|brachialis/, /abdominis|obliquus/ ].filter(pattern => pattern.test(muscles)).length >= 2;
}

export function matchExternalExercises(selected: Equipment, inventory: Equipment[], exercises: ExternalExercise[], limit = 5): ExerciseAlternative[] {
  const available = inventory.filter(item => item.branchId === selected.branchId && item.id !== selected.id && item.status === 'Available');
  const group = groupCategories[selected.muscleGroup];
  const usedNames = new Set<string>();
  const matches: ExerciseAlternative[] = [];
  if (!Number.isFinite(limit) || limit <= 0) return [];
  for (const exercise of exercises) {
    const category = normalize(exercise.category);
    if (group ? !group.includes(category) : selected.muscleGroup === 'FullBody' ? (selected.zone.toLowerCase() === 'cardio' ? category !== 'cardio' : category !== 'full body' && category !== 'fullbody' && !isMultiGroup(exercise)) : true) continue;
    const name = normalize(exercise.name);
    if (name === normalize(selected.name) || usedNames.has(name) || !exercise.requirements.length) continue;
    const bodyweight = exercise.requirements.every(r => ['none bodyweight exercise','none bodyweight','bodyweight','none'].includes(normalize(r)));
    const required: Equipment[] = [];
    if (bodyweight) {
      // Reject explicitly bodyweight records that nevertheless name apparatus.
      if (/\b(bench|bar|rack|rings|machine|cable|ball|band|chair|box|wall|step|dumbbell|kettlebell|suspension|weighted|pull up|chin up|dip|dips|hanging)\b/.test(name)) continue;
    } else {
      let valid = true;
      for (const requirement of exercise.requirements) {
        const names = candidates(requirement, exercise);
        const item = available.find(e => names.includes(normalize(e.name)));
        if (!item) { valid = false; break; }
        if (!required.some(e => e.id === item.id)) required.push(item);
      }
      if (!valid) continue;
      // Do not infer that a bench is available just because dumbbells are available.
      if (/\b(incline|decline|bench)\b/.test(name) && !required.some(e => /bench/.test(normalize(e.name)))) continue;
    }
    usedNames.add(name);
    matches.push({ exercise, equipment: required });
  }
  // Prioritize exercises with a confirmed available machine over bodyweight.
  return matches.sort((a,b) => Number(b.equipment.length > 0) - Number(a.equipment.length > 0)).slice(0, Math.floor(limit));
}
