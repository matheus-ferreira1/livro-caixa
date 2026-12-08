import type { MonthKey } from '../dates/dates';
import { FATOR_R_TARGET_PERCENT, type MonthTotals } from './fator-r';
import { isMonthBefore, monthsBetween } from './month-dates';
import { roundedHalfUpDivision } from './month-computation';

const PERCENT_DIVISOR = 100;
const BASIS_POINTS_PER_UNIT = 10_000;
/** The legal window is the 12 months before the month; the projection's is the 12 ending at it. */
const WINDOW_MONTHS = 12;

export interface LegalFatorR {
  /** Basis points: 4182 is 41,8%. Null while the window has no revenue, shown as "—". */
  monthBps: number | null;
  /** The Fator R of the next month: Σ pró-labore(M−11..M) ÷ Σ revenue(M−11..M). */
  projectedBps: number | null;
  /** Follows the month value, else the projection; null when both are "—". */
  met: boolean | null;
}

interface Window {
  bps: number | null;
  met: boolean;
}

/** Only months from the first competência on count, so at the start of the activity the window is shorter. */
function windowOf(
  history: readonly MonthTotals[],
  month: MonthKey,
  firstMonth: MonthKey,
  offsets: { from: number; to: number },
): Window {
  const rows = history.filter((row) => {
    const behind = monthsBetween(row.month, month);
    return behind >= offsets.from && behind <= offsets.to && !isMonthBefore(row.month, firstMonth);
  });
  const revenueCents = rows.reduce((total, row) => total + row.revenueCents, 0);
  const proLaboreCents = rows.reduce((total, row) => total + row.proLaboreCents, 0);
  if (revenueCents === 0) return { bps: null, met: false };
  return {
    bps: roundedHalfUpDivision(proLaboreCents * BASIS_POINTS_PER_UNIT, revenueCents),
    // Compared in integers so exactly 28,00% counts as met.
    met: proLaboreCents * PERCENT_DIVISOR >= FATOR_R_TARGET_PERCENT * revenueCents,
  };
}

export function legalFatorR(
  month: MonthKey,
  history: readonly MonthTotals[],
  firstMonth: MonthKey,
): LegalFatorR {
  const current = windowOf(history, month, firstMonth, { from: 1, to: WINDOW_MONTHS });
  const projected = windowOf(history, month, firstMonth, { from: 0, to: WINDOW_MONTHS - 1 });
  const judged = current.bps !== null ? current : projected;
  return {
    monthBps: current.bps,
    projectedBps: projected.bps,
    met: judged.bps === null ? null : judged.met,
  };
}
