import { shiftMonth, type MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import { compareCashOrder, type CompanyEntry } from './ledger';
import { dasOf } from './month-computation';

/** What a competência costs regardless of revenue: its gross pró-labore plus its accounting fee. */
export interface CostMonth {
  month: MonthKey;
  dasRateBps: number;
  fixedCostsCents: Cents;
}

export type AllocationInvoice = Pick<
  CompanyEntry,
  'id' | 'kind' | 'month' | 'date' | 'valueCents' | 'createdAt'
>;

export interface AllocatedInvoice {
  id: string;
  month: MonthKey;
  date: string;
  valueCents: Cents;
  dasShareCents: Cents;
  /** Fixed costs of earlier competências charged to this invoice. */
  chargedFixedCents: Cents;
  dividendCents: Cents;
}

export interface CashAllocation {
  /** In the same-date order, by receipt date. */
  invoices: AllocatedInvoice[];
  /** Per competência: how much of its fixed costs invoices have covered. */
  chargedByCostMonth: Map<MonthKey, Cents>;
  /** Per competência: fixed costs no invoice has covered yet ("a cobrir pela próxima nota"). */
  uncoveredByMonth: Map<MonthKey, Cents>;
}

/** The DAS of each invoice: the difference of the cumulative DAS, so the shares add up to the competência's. */
function dasShares(
  invoices: readonly AllocationInvoice[],
  rateOf: (month: MonthKey) => number,
): Map<string, Cents> {
  const cumulativeByMonth = new Map<MonthKey, Cents>();
  const shares = new Map<string, Cents>();
  for (const invoice of invoices) {
    const before = cumulativeByMonth.get(invoice.month) ?? 0;
    const after = before + invoice.valueCents;
    const rate = rateOf(invoice.month);
    shares.set(invoice.id, dasOf(after, rate) - dasOf(before, rate));
    cumulativeByMonth.set(invoice.month, after);
  }
  return shares;
}

/**
 * The cash-basis allocation of US-16: the fixed costs of competência C are charged to the invoices received
 * from the first day of C+1 on, oldest competência first, each invoice taking at most what its DAS share
 * leaves. What it cannot cover stays outstanding and moves to the next invoice. Pass every invoice for the
 * plan, or only the received ones for the cash in hand.
 */
export function allocateCashBasis(
  costs: readonly CostMonth[],
  invoices: readonly AllocationInvoice[],
): CashAllocation {
  const ordered = [...invoices].sort(compareCashOrder);
  const rates = new Map(costs.map((cost) => [cost.month, cost.dasRateBps]));
  const shares = dasShares(ordered, (month) => rates.get(month) ?? 0);

  const room = new Map(
    ordered.map((invoice) => [invoice.id, invoice.valueCents - (shares.get(invoice.id) ?? 0)]),
  );
  const chargedToInvoice = new Map<string, Cents>();
  const chargedByCostMonth = new Map<MonthKey, Cents>();
  const uncoveredByMonth = new Map<MonthKey, Cents>();

  for (const cost of [...costs].sort((a, b) => a.month.localeCompare(b.month))) {
    const firstEligibleDate = `${shiftMonth(cost.month, 1)}-01`;
    let outstanding = cost.fixedCostsCents;
    for (const invoice of ordered) {
      if (outstanding === 0) break;
      if (invoice.date < firstEligibleDate) continue;
      const charge = Math.min(room.get(invoice.id) ?? 0, outstanding);
      if (charge <= 0) continue;
      room.set(invoice.id, (room.get(invoice.id) ?? 0) - charge);
      chargedToInvoice.set(invoice.id, (chargedToInvoice.get(invoice.id) ?? 0) + charge);
      outstanding -= charge;
    }
    chargedByCostMonth.set(cost.month, cost.fixedCostsCents - outstanding);
    uncoveredByMonth.set(cost.month, outstanding);
  }

  return {
    invoices: ordered.map((invoice) => {
      const dasShareCents = shares.get(invoice.id) ?? 0;
      const chargedFixedCents = chargedToInvoice.get(invoice.id) ?? 0;
      return {
        id: invoice.id,
        month: invoice.month,
        date: invoice.date,
        valueCents: invoice.valueCents,
        dasShareCents,
        chargedFixedCents,
        dividendCents: Math.max(0, invoice.valueCents - dasShareCents - chargedFixedCents),
      };
    }),
    chargedByCostMonth,
    uncoveredByMonth,
  };
}
