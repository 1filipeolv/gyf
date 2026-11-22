import { Exercise } from '../types';

export type ParsedExercise = { rawName: string; sets: number; repsMin: number; repsMax: number };
export type ParsedDay = { name: string; exercises: ParsedExercise[] };

export type Match =
  | { status: 'ok'; exercise: Exercise }
  | { status: 'ambiguous'; candidates: Exercise[] }
  | { status: 'none' };

export const normalizeName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9()\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const stripParen = (s: string) => s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();

const BULLET = /^\s*(?:[-•*·]|\d+[.)])\s+/;
const EX_LINE = /^(.*?)[\s:–—-]*?(\d{1,2})\s*[x×]\s*(\d{1,3})(?:\s*(?:-|–|—|a|à|até)\s*(\d{1,3}))?\s*(?:reps?|repeticoes|repetições)?\.?$/i;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function parsePlanText(text: string): ParsedDay[] {
  const days: ParsedDay[] = [];
  let current: ParsedDay | null = null;

  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.replace(BULLET, '').match(EX_LINE);
    const name = m ? m[1].replace(BULLET, '').trim() : '';
    if (m && name) {
      if (!current) {
        current = { name: `Dia ${days.length + 1}`, exercises: [] };
        days.push(current);
      }
      const a = clamp(parseInt(m[3], 10), 1, 50);
      const b = m[4] ? clamp(parseInt(m[4], 10), 1, 50) : a;
      current.exercises.push({
        rawName: name,
        sets: clamp(parseInt(m[2], 10), 1, 10),
        repsMin: Math.min(a, b),
        repsMax: Math.max(a, b),
      });
    } else {
      const title = line.replace(BULLET, '').replace(/[:\s]+$/, '').trim();
      if (!title) continue;
      current = { name: title, exercises: [] };
      days.push(current);
    }
  }
  return days.filter((d) => d.exercises.length > 0);
}

export function matchExercise(raw: string, library: Exercise[]): Match {
  const q = normalizeName(raw);
  if (!q) return { status: 'none' };
  const exact = library.find((e) => normalizeName(e.name) === q);
  if (exact) return { status: 'ok', exercise: exact };
  const qb = stripParen(q);
  const base = library.filter((e) => stripParen(normalizeName(e.name)) === qb);
  if (base.length === 1) return { status: 'ok', exercise: base[0] };
  if (base.length > 1) return { status: 'ambiguous', candidates: base };
  return { status: 'none' };
}
