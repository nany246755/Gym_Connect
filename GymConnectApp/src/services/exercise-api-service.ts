import type { ExternalExercise, ExerciseCredit } from '@/types/exercise';
import type { Equipment } from '@/types/equipment';

const BASE = 'https://wger.de/api/v2/';
const PAGE_LIMIT = 50;
const MAX_PAGES = 12;
const CATEGORY: Record<string, number> = { Arms: 8, Legs: 9, Chest: 11, Back: 12, Shoulders: 13 };
type RecordValue = Record<string, unknown>;
const obj = (v: unknown): RecordValue => v && typeof v === 'object' && !Array.isArray(v) ? v as RecordValue : {};
const arr = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const str = (v: unknown): string => typeof v === 'string' ? v.trim() : '';
const num = (v: unknown): number | undefined => typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : undefined;

// React Native Text renders plain text; never execute third-party HTML.
function plainText(value: unknown): string {
  return str(value).replace(/<\/(?:p|li|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39);/gi, s => ({'&nbsp;':' ', '&amp;':'&', '&lt;':'<', '&gt;':'>', '&quot;':'"', '&apos;':"'", '&#39;':"'"}[s.toLowerCase()] ?? s)).trim();
}
function credit(v: RecordValue, fallback?: RecordValue): ExerciseCredit {
  return { author: str(v.license_author) || arr(v.author_history).map(str).filter(Boolean).join(', ') || str(fallback?.license_author) || 'wger contributors', licenseId: num(v.license) ?? num(obj(v.license).id) ?? num(obj(fallback?.license).id) };
}
export function normalizeExercise(raw: unknown): ExternalExercise | null {
  const v = obj(raw);
  const id = num(v.id);
  const english = arr(v.translations).map(obj).find(t => t.language === 2 && str(t.name));
  if (!id || !english || !Array.isArray(v.equipment) || !Array.isArray(v.muscles)) return null;
  const requirements = v.equipment.map(e => str(obj(e).name));
  if (requirements.some(r => !r)) return null;
  const image = arr(v.images).map(obj).find(i => /^https:\/\/wger\.de\//i.test(str(i.image)) && !!num(i.license) && !!str(i.license_author));
  return { id, name: str(english.name), description: plainText(english.description), category: str(obj(v.category).name),
    muscles: v.muscles.map(m => str(obj(m).name)).filter(Boolean), requirements, credit: credit(english, v),
    ...(image ? { image: { url: str(image.image), credit: credit(image) } } : {}) };
}

// Bounded, paginated GET requests. Only public exercise categories go to wger.
export async function fetchAlternativeExercises(equipment: Pick<Equipment, 'muscleGroup' | 'zone'>, signal?: AbortSignal): Promise<ExternalExercise[]> {
  const category = equipment.muscleGroup === 'FullBody' && equipment.zone.toLowerCase() === 'cardio' ? 15 : CATEGORY[equipment.muscleGroup];
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 15000);
  const seen = new Map<number, ExternalExercise>();
  let offset = 0;
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const url = `${BASE}exerciseinfo/?limit=${PAGE_LIMIT}&offset=${offset}&format=json${category ? `&category=${category}` : ''}`;
      const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
      if (!response.ok) throw new Error(`wger request failed (${response.status}).`);
      const body = obj(await response.json());
      if (!Array.isArray(body.results)) throw new Error('Unexpected wger response.');
      for (const raw of body.results) {
        const exercise = normalizeExercise(raw);
        if (exercise) seen.set(exercise.id, exercise);
      }
      if (!body.next || body.results.length === 0) break;
      offset += body.results.length;
    }
    return [...seen.values()];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
