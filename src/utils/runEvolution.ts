import { Run } from '../types';
import { RUN_PROGRAM_WEEKS } from '../constants/runProgram';
import { addDays } from './date';
import { weekStartKey } from './foodStatus';
import { longestRun, paceLabel, programState } from './running';

export type RunWeekKm = { start: string; km: number };

export type RunBlock = {
  total: number;
  weekly: RunWeekKm[];
  thisWeekKm: number;
  avgPace: string | null;
  longest: Run | null;
  hr: { date: string; hr: number }[];
  pain: { date: string; pain: number }[];
  programWeek: number | null;
  programWeeks: number;
  sessionsThisWeek: number;
  finished: boolean;
};

export function runBlock(runs: Run[], startDate: string | undefined, today: string, weeks = 12): RunBlock {
  const sorted = [...runs].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  const thisMonday = weekStartKey(today);
  const weekly: RunWeekKm[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(thisMonday, -7 * i);
    const end = addDays(start, 6);
    const km = sorted.filter((r) => r.date >= start && r.date <= end).reduce((a, r) => a + r.distanceKm, 0);
    weekly.push({ start, km: Math.round(km * 10) / 10 });
  }
  const first = weekly.findIndex((w) => w.km > 0);
  const km = sorted.reduce((a, r) => a + r.distanceKm, 0);
  const sec = sorted.reduce((a, r) => a + r.durationSec, 0);
  const st = programState(runs, startDate, today);
  return {
    total: sorted.length,
    weekly: first < 0 ? [] : weekly.slice(first),
    thisWeekKm: weekly[weekly.length - 1]?.km ?? 0,
    avgPace: paceLabel(sec, km),
    longest: longestRun(sorted),
    hr: sorted.filter((r) => !!r.avgHr).slice(-12).map((r) => ({ date: r.date, hr: r.avgHr as number })),
    pain: sorted.filter((r) => typeof r.shinPain === 'number').slice(-12).map((r) => ({ date: r.date, pain: r.shinPain as number })),
    programWeek: st.started ? st.week : null,
    programWeeks: RUN_PROGRAM_WEEKS,
    sessionsThisWeek: st.sessionsDone.length,
    finished: st.finished,
  };
}
