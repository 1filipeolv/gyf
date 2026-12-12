import { toDateKey } from './date';
import { mmss } from './runUi';

export class ImportError extends Error {}

export type ParsedActivity = {
  format: 'tcx' | 'gpx';
  sport: string | null;
  notRun: boolean;
  date: string;
  durationSec: number;
  distanceKm: number;
  avgHr?: number;
  maxHr?: number;
  durationNote: string | null;
};

export type FormFill = { date: string; distance: string; duration: string; avgHr: string; maxHr: string };

const MIN_SEC = 60;
const MAX_KM = 100;
const HR_MIN = 30;
const HR_MAX = 250;
const EARTH_M = 6371000;

const inner = (xml: string, name: string): string[] => {
  const re = new RegExp(`<(?:\\w+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:\\w+:)?${name}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
};

const firstInner = (xml: string, name: string): string | null => inner(xml, name)[0] ?? null;

const numOf = (s: string | null | undefined): number | null => {
  if (s === null || s === undefined) return null;
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : null;
};

const hrOk = (n: number | null | undefined): number | undefined => (typeof n === 'number' && n >= HR_MIN && n <= HR_MAX ? Math.round(n) : undefined);

const ms = (iso: string): number | null => {
  const t = Date.parse(iso.trim());
  return Number.isFinite(t) ? t : null;
};

const rad = (d: number) => (d * Math.PI) / 180;

export const haversineM = (a: { lat: number; lon: number }, b: { lat: number; lon: number }): number => {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
};

type Raw = { sport: string | null; startIso: string | null; durationSec: number; distanceM: number; avgHr?: number; maxHr?: number; note: string | null };

function parseTcx(xml: string): Raw {
  const sport = /<Activity\b[^>]*\bSport="([^"]+)"/i.exec(xml)?.[1] ?? null;
  const laps = inner(xml, 'Lap');
  let sec = 0;
  let dist = 0;
  let hrWeighted = 0;
  let hrWeight = 0;
  let maxHr: number | undefined;
  laps.forEach((lap) => {
    const head = lap.replace(/<Track\b[\s\S]*?<\/Track>/gi, '');
    const s = numOf(firstInner(head, 'TotalTimeSeconds')) ?? 0;
    const d = numOf(firstInner(head, 'DistanceMeters')) ?? 0;
    const a = hrOk(numOf(firstInner(firstInner(head, 'AverageHeartRateBpm') ?? '', 'Value')));
    const x = hrOk(numOf(firstInner(firstInner(head, 'MaximumHeartRateBpm') ?? '', 'Value')));
    sec += s;
    dist += d;
    if (a !== undefined) {
      hrWeighted += a * (s || 1);
      hrWeight += s || 1;
    }
    if (x !== undefined) maxHr = Math.max(maxHr ?? 0, x);
  });
  const points = inner(xml, 'Trackpoint');
  const times = points.map((p) => firstInner(p, 'Time')).filter((t): t is string => !!t);
  if (sec <= 0 || dist <= 0) {
    const t0 = times.length ? ms(times[0]) : null;
    const t1 = times.length ? ms(times[times.length - 1]) : null;
    if (t0 !== null && t1 !== null) sec = (t1 - t0) / 1000;
    const dists = points.map((p) => numOf(firstInner(p, 'DistanceMeters'))).filter((n): n is number => n !== null);
    if (dists.length) dist = Math.max(...dists);
  }
  if (!hrWeight) {
    const hrs = points.map((p) => hrOk(numOf(firstInner(firstInner(p, 'HeartRateBpm') ?? '', 'Value')))).filter((n): n is number => n !== undefined);
    if (hrs.length) {
      hrWeighted = hrs.reduce((a, b) => a + b, 0);
      hrWeight = hrs.length;
      maxHr = Math.max(maxHr ?? 0, ...hrs);
    }
  }
  const startIso = firstInner(xml, 'Id') ?? /<Lap\b[^>]*\bStartTime="([^"]+)"/i.exec(xml)?.[1] ?? times[0] ?? null;
  return { sport, startIso, durationSec: sec, distanceM: dist, avgHr: hrWeight ? hrOk(hrWeighted / hrWeight) : undefined, maxHr, note: null };
}

function parseGpx(xml: string): Raw {
  const sportRaw = firstInner(firstInner(xml, 'trk') ?? '', 'type');
  const sport = sportRaw && !/^\d+$/.test(sportRaw.trim()) ? sportRaw.trim() : null;
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/gi;
  const pts: { lat: number; lon: number; t: number | null; hr?: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const lat = numOf(/\blat="([^"]+)"/i.exec(m[1])?.[1]);
    const lon = numOf(/\blon="([^"]+)"/i.exec(m[1])?.[1]);
    if (lat === null || lon === null) continue;
    const time = firstInner(m[2], 'time');
    const hr = hrOk(numOf(/<(?:\w+:)?hr>\s*([\d.]+)\s*<\/(?:\w+:)?hr>/i.exec(m[2])?.[1]));
    pts.push({ lat, lon, t: time ? ms(time) : null, hr });
  }
  let distM = 0;
  for (let i = 1; i < pts.length; i++) distM += haversineM(pts[i - 1], pts[i]);
  const timed = pts.filter((p) => p.t !== null) as { t: number; hr?: number }[];
  const sec = timed.length >= 2 ? (timed[timed.length - 1].t - timed[0].t) / 1000 : 0;
  const hrs = pts.map((p) => p.hr).filter((n): n is number => n !== undefined);
  const startIso = timed.length ? new Date(timed[0].t).toISOString() : firstInner(firstInner(xml, 'metadata') ?? '', 'time');
  return {
    sport,
    startIso,
    durationSec: sec,
    distanceM: distM,
    avgHr: hrs.length ? hrOk(hrs.reduce((a, b) => a + b, 0) / hrs.length) : undefined,
    maxHr: hrs.length ? Math.max(...hrs) : undefined,
    note: 'A duração vai do primeiro ao último ponto e pode incluir pausas.',
  };
}

const NOT_RUN = /bik|cycl|ride|swim|row|ski|skat|paddle|golf|tennis/i;

export function parseActivityFile(text: string, fileName?: string): ParsedActivity {
  const body = text.replace(/^\uFEFF/, '').trim();
  if (!body) throw new ImportError('O arquivo está vazio.');
  if (/\.fit$/i.test(fileName ?? '') || body.slice(8, 12) === '.FIT') {
    throw new ImportError('Arquivos .fit ainda não são aceitos. Exporte a atividade em .gpx ou .tcx.');
  }
  let format: 'tcx' | 'gpx';
  if (/<TrainingCenterDatabase\b/i.test(body)) format = 'tcx';
  else if (/<gpx\b/i.test(body)) format = 'gpx';
  else throw new ImportError('Não parece um arquivo .gpx ou .tcx. Use uma atividade exportada do Strava ou do relógio.');

  let raw: Raw;
  try {
    raw = format === 'tcx' ? parseTcx(body) : parseGpx(body);
  } catch {
    throw new ImportError('Não consegui ler este arquivo.');
  }
  if (!(raw.durationSec > 0) || !(raw.distanceM > 0)) throw new ImportError('Não achei tempo e distância nesta atividade.');
  if (raw.durationSec < MIN_SEC) throw new ImportError('A atividade é muito curta (menos de 1 minuto).');
  const km = raw.distanceM / 1000;
  if (km > MAX_KM) throw new ImportError('A distância passa de 100 km. Confira o arquivo.');
  const t = raw.startIso ? ms(raw.startIso) : null;
  if (t === null) throw new ImportError('Não achei a data da atividade.');
  return {
    format,
    sport: raw.sport,
    notRun: !!raw.sport && NOT_RUN.test(raw.sport),
    date: toDateKey(new Date(t)),
    durationSec: Math.round(raw.durationSec),
    distanceKm: Math.round(km * 100) / 100,
    avgHr: raw.avgHr,
    maxHr: raw.maxHr,
    durationNote: raw.note,
  };
}

export function formFill(p: ParsedActivity): FormFill {
  return {
    date: p.date,
    distance: String(p.distanceKm).replace('.', ','),
    duration: mmss(p.durationSec),
    avgHr: p.avgHr ? String(p.avgHr) : '',
    maxHr: p.maxHr ? String(p.maxHr) : '',
  };
}

export const STRAVA_APP_URL = 'strava://';
export const STRAVA_WEB_URL = 'https://www.strava.com/';
