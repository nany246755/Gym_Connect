// Public wger data normalized at the service boundary. No member data is sent.
export type ExerciseCredit = { author: string; licenseId?: number };
export type ExternalExercise = {
  id: number;
  name: string;
  description: string;
  category: string;
  muscles: string[];
  requirements: string[];
  credit: ExerciseCredit;
  image?: { url: string; credit: ExerciseCredit };
};
