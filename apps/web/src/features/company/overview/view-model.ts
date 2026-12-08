import {
  formatCompactAmount,
  monthLabel,
  niceAxis,
  relativeDue,
  type ChartPoint,
  type CompanyOverviewResponse,
  type CompanyTimelineItem,
  type CompanyUpcomingItem,
  type DueTone,
  type Localization,
  type MonthKey,
} from '@livro-caixa/domain';
import { monthAxisLabel, tooltipAlignOf, type TooltipAlign } from '@/shared/lib/month-chart';
import type { TileSpec } from '@/shared/SummaryTiles';
import { fatorRView, kindLabelKey, shortDate } from '../view-model';

const TARGET_SEPARATOR = ' · ';

export function overviewTiles(
  data: CompanyOverviewResponse,
  { t, money, ...rest }: Localization,
): TileSpec[] {
  const fatorR = fatorRView(data.fatorR, data.month, { t, money, ...rest });
  const fatorRSub = [`${fatorR.projectionLabel}: ${fatorR.projectionValue}`, fatorR.target?.text]
    .filter(Boolean)
    .join(TARGET_SEPARATOR);
  return [
    {
      label: t('companyLedger.overview.balanceTile'),
      value: money.format(data.balanceCents),
      negative: data.balanceCents < 0,
      sub: t('companyLedger.overview.projectedEnd', money.format(data.projectedEndCents)),
      subNegative: data.projectedEndCents < 0,
    },
    {
      label: t('companyLedger.overview.dueTile'),
      value: money.format(data.dueInMonthCents),
      sub:
        data.dueInMonthCount === 0
          ? t('companyLedger.overview.dueNone')
          : t('companyLedger.overview.dueCount', data.dueInMonthCount),
    },
    {
      label: t('companyLedger.overview.freeTile'),
      value: money.format(data.freeToTransferCents),
      negative: data.freeToTransferCents < 0,
      sub: t('companyLedger.overview.freeHint'),
      extraSub:
        data.uncoveredFixedCostsCents > 0
          ? t('companyLedger.overview.uncoveredNext', money.format(data.uncoveredFixedCostsCents))
          : undefined,
    },
    { label: t('companyLedger.fatorR.heading'), value: fatorR.monthValue, sub: fatorRSub },
  ];
}

export interface UpcomingRowView {
  id: string;
  day: string;
  when: string;
  tone: DueTone;
  description: string;
  value: string;
  confirmLabel: string;
}

export function upcomingRows(
  items: readonly CompanyUpcomingItem[],
  today: string,
  { t, money }: Localization,
): UpcomingRowView[] {
  return items.map((item) => {
    const due = relativeDue(item.date, today, t);
    const description = item.description || t(kindLabelKey(item.kind));
    return {
      id: item.id,
      day: shortDate(item.date),
      when: due.label,
      tone: due.tone,
      description,
      value: money.format(item.valueCents),
      confirmLabel: `${t('companyLedger.overview.confirm')} ${description}`,
    };
  });
}

/** Every pending entry, whatever its month: the dues listed reach back to the overdue ones. */
export const moreLink = (month: MonthKey): string =>
  `/empresa/lancamentos?mes=${month}&modo=all&status=pending`;

export interface CashFlowRowView {
  id: string;
  day: string;
  description: string;
  value: string;
  tone: 'text-income' | 'text-expense';
  balance: string;
  negative: boolean;
  confirmed: boolean;
}

export interface CashFlowView {
  rows: CashFlowRowView[];
  banner: string | null;
}

const cashFlowRow = (item: CompanyTimelineItem, { t, money }: Localization): CashFlowRowView => ({
  id: item.id,
  day: shortDate(item.date),
  description: item.description || t(kindLabelKey(item.kind)),
  value: money.formatSigned(item.signedCents),
  tone: item.signedCents < 0 ? 'text-expense' : 'text-income',
  balance: money.format(item.balanceCents),
  negative: item.belowZero,
  confirmed: item.confirmed,
});

export function cashFlowView(data: CompanyOverviewResponse, l10n: Localization): CashFlowView {
  return {
    rows: data.timeline.map((item) => cashFlowRow(item, l10n)),
    banner:
      data.negativeFrom === null
        ? null
        : l10n.t('companyLedger.overview.negativeBanner', shortDate(data.negativeFrom)),
  };
}

export const nothingInMonth = (month: MonthKey, { t }: Localization): string =>
  t('companyLedger.overview.nothingInMonth', monthLabel(month, t));

export type SegmentKey = 'revenue' | 'revenue-pending' | 'costs' | 'costs-pending' | 'sent' | 'sent-pending';

export interface ChartSegment {
  key: SegmentKey;
  /** The cents, used as the flex weight so the parts share the bar's height. */
  grow: number;
  className: string;
}

// The pending part is the same color, lighter: a cue that does not rely on color alone is the tooltip.
const SEGMENT_CLASSES: Record<SegmentKey, string> = {
  revenue: 'bg-chart-income',
  'revenue-pending': 'bg-chart-income opacity-45',
  costs: 'bg-chart-expense',
  'costs-pending': 'bg-chart-expense opacity-45',
  sent: 'bg-settlement shadow-[0_-2px_0_var(--ink)]',
  'sent-pending': 'bg-settlement opacity-45',
};

const MIN_BAR_PX = 2;

export interface ChartTick {
  label: string;
  top: string;
  isZero: boolean;
}

export interface ChartGroup {
  month: MonthKey;
  label: string;
  current: boolean;
  tooltipAlign: TooltipAlign;
  title: string;
  hasData: boolean;
  revenueHeight: string;
  costsHeight: string;
  /** Top to bottom. */
  revenueSegments: ChartSegment[];
  costsSegments: ChartSegment[];
  revenue: string;
  costs: string;
  sent: string;
  ariaLabel: string;
}

const segmentsOf = (parts: [SegmentKey, number][]): ChartSegment[] =>
  parts
    .filter(([, cents]) => cents > 0)
    .map(([key, grow]) => ({ key, grow, className: SEGMENT_CLASSES[key] }));

const heightOf = (cents: number, topCents: number): string =>
  cents > 0 ? `max(${MIN_BAR_PX}px, ${((cents / topCents) * 100).toFixed(2)}%)` : '0px';

/** The second bar is the taxes and costs with the part sent to the personal account stacked on top. */
export function chartView(
  series: readonly ChartPoint[],
  { t, money, language }: Localization,
): { ticks: ChartTick[]; groups: ChartGroup[] } {
  const stackOf = (point: ChartPoint) => point.taxesAndCostsCents + point.sentToPersonalCents;
  const { ticks, topCents } = niceAxis(
    Math.max(0, ...series.map((point) => Math.max(point.revenueCents, stackOf(point)))),
  );
  return {
    ticks: ticks.map((cents) => ({
      label: formatCompactAmount(cents, language),
      top: `${(100 - (cents / topCents) * 100).toFixed(2)}%`,
      isZero: cents === 0,
    })),
    groups: series.map((point, index) => {
      const hasData = point.revenueCents > 0 || stackOf(point) > 0;
      const pendingCosts = point.pendingTaxesAndCostsCents;
      const pendingSent = point.pendingSentToPersonalCents;
      return {
        month: point.month,
        label: monthAxisLabel(point.month, index, t),
        current: index === series.length - 1,
        tooltipAlign: tooltipAlignOf(index, series.length),
        title: monthLabel(point.month, t),
        hasData,
        revenueHeight: heightOf(point.revenueCents, topCents),
        costsHeight: heightOf(stackOf(point), topCents),
        revenueSegments: segmentsOf([
          ['revenue-pending', point.pendingRevenueCents],
          ['revenue', point.revenueCents - point.pendingRevenueCents],
        ]),
        costsSegments: segmentsOf([
          ['sent-pending', pendingSent],
          ['sent', point.sentToPersonalCents - pendingSent],
          ['costs-pending', pendingCosts],
          ['costs', point.taxesAndCostsCents - pendingCosts],
        ]),
        revenue: money.format(point.revenueCents),
        costs: money.format(point.taxesAndCostsCents),
        sent: money.format(point.sentToPersonalCents),
        ariaLabel: hasData
          ? [
              monthLabel(point.month, t),
              `${t('companyLedger.chart.revenue')} ${money.format(point.revenueCents)}`,
              `${t('companyLedger.chart.taxesAndCosts')} ${money.format(point.taxesAndCostsCents)}`,
              `${t('companyLedger.chart.sentToPersonal')} ${money.format(point.sentToPersonalCents)}`,
            ].join(', ')
          : `${monthLabel(point.month, t)}, ${t('companyLedger.chart.empty')}`,
      };
    }),
  };
}
