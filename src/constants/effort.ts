import { EffortLevel } from '../types';

export const DEFAULT_EFFORT: EffortLevel = 'near_limit';

export const EFFORT_MET: Record<EffortLevel, number> = { near_limit: 5, at_limit: 6 };

export const EFFORT_LABELS: Record<EffortLevel, string> = {
  near_limit: 'Quase no limite',
  at_limit: 'No limite',
};

export const EFFORT_HINTS: Record<EffortLevel, string> = {
  near_limit: '1 a 2 repetições sobrando',
  at_limit: '0 a 1 repetição sobrando (gasta um pouco mais)',
};

export const LOSS_RATES = [0.25, 0.5, 0.75];
export const DEFAULT_LOSS = 0.5;
export const MAX_DEFICIT_PCT = 0.25;
