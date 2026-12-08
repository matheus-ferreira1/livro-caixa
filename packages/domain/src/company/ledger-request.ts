import { z } from 'zod';
import { isIsoDate, isMonthKey, type IsoDate, type MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import { PAGE_SIZES } from '../transactions/list-query';
import type { ChartPoint } from './balance';
import type { LegalFatorR } from './fator-r-legal';
import {
  COMPANY_ENTRY_KINDS,
  MANUAL_ENTRY_KINDS,
  type CompanyEntryKind,
  type CompanyLedgerSettings,
  type EntryDirection,
} from './ledger';

/**
 * The HTTP contract of the company cash book (US-16). Every route is behind the session; while the company
 * is off, all of them except the two settings routes answer 404 "Área da empresa desativada.". The schemas
 * check shape and type only, so a malformed amount reaches the domain validators and gets its own catalog
 * message (`ledger-input.ts`); a body that fails a schema is the generic 400 "Dados inválidos.". The route
 * table, errors and status codes are in US-16 of docs/user-stories.md.
 */

const monthKey = z.string().refine(isMonthKey);
const isoDate = z.string().refine(isIsoDate);
/** A number, not an integer: a typed amount that is not whole cents is the validator's "Informe um valor válido.". */
const looseCents = z.number();

/** Each section of Configurações saves only its own fields, so every field is optional. */
export const companyLedgerSettingsRequestSchema = z.object({
  enabled: z.boolean().optional(),
  firstMonth: monthKey.nullable().optional(),
  minimumWageCents: looseCents.optional(),
  initialMonths: z.number().int().optional(),
  dasRateBps: z.number().int().optional(),
  accountingCents: looseCents.optional(),
  proLaboreCategoryId: z.string().nullable().optional(),
  dividendsCategoryId: z.string().nullable().optional(),
  openingBalanceCents: looseCents.optional(),
  openingBalanceDate: z.string().nullable().optional(),
  proLaboreDay: z.number().optional(),
  accountingDay: z.number().optional(),
  dividendsDelayDays: z.number().optional(),
});

export type CompanyLedgerSettingsRequest = z.infer<typeof companyLedgerSettingsRequestSchema>;

/** `POST /api/company/sync`; "today" comes from the client. */
export const companySyncRequestSchema = z.object({ today: isoDate });

export type CompanySyncRequest = z.infer<typeof companySyncRequestSchema>;

/** `POST /api/company/entries` and, for a manual entry, `PUT /api/company/entries/:id` (the kind cannot change). */
export const companyEntryRequestSchema = z.object({
  kind: z.enum(MANUAL_ENTRY_KINDS),
  date: z.string(),
  issueDate: z.string().nullable().optional(),
  valueCents: looseCents,
  description: z.string().default(''),
  categoryId: z.string().nullable().optional(),
  confirmed: z.boolean().default(false),
});

export type CompanyEntryRequest = z.infer<typeof companyEntryRequestSchema>;

/** `PUT /api/company/entries/:id` of a derived entry: only these three can change. */
export const companyDerivedEntryRequestSchema = z.object({
  date: z.string(),
  valueCents: looseCents,
  description: z.string().default(''),
});

export type CompanyDerivedEntryRequest = z.infer<typeof companyDerivedEntryRequestSchema>;

export const companyEntryConfirmedRequestSchema = z.object({ confirmed: z.boolean() });

/** `PUT /api/company/months/:month`; `irrfCents` and `proLaboreCents` only once the pró-labore is confirmed. */
export const companyLedgerMonthRequestSchema = z.object({
  dasRateBps: z.number().int().optional(),
  accountingCents: looseCents.optional(),
  irrfCents: looseCents.optional(),
  proLaboreCents: looseCents.optional(),
});

export type CompanyLedgerMonthRequest = z.infer<typeof companyLedgerMonthRequestSchema>;

export const companyConfirmProLaboreRequestSchema = z.object({ proLaboreCents: looseCents.optional() });

export type CompanyConfirmProLaboreRequest = z.infer<typeof companyConfirmProLaboreRequestSchema>;

export const ENTRY_SORT_KEYS = ['date', 'description', 'value'] as const;
export const ENTRY_STATUS_FILTERS = ['all', 'confirmed', 'pending'] as const;
export const DEFAULT_ENTRIES_PAGE_SIZE = PAGE_SIZES[0];

/** The query string of `GET /api/company/entries`; every parameter is optional and falls back to a default. */
export const companyEntriesQuerySchema = z.object({
  month: z.union([monthKey, z.literal('all')]).default('all'),
  kind: z.enum(['all', ...COMPANY_ENTRY_KINDS]).default('all'),
  status: z.enum(ENTRY_STATUS_FILTERS).default('all'),
  q: z.string().default(''),
  sort: z.enum(ENTRY_SORT_KEYS).default('date'),
  dir: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((size): size is (typeof PAGE_SIZES)[number] => (PAGE_SIZES as readonly number[]).includes(size))
    .default(DEFAULT_ENTRIES_PAGE_SIZE),
});

export type CompanyEntriesQuery = z.infer<typeof companyEntriesQuerySchema>;

/** `GET /api/company/overview?month=&today=` and the month routes' path. */
export const companyOverviewQuerySchema = z.object({ month: monthKey, today: isoDate });

export type CompanyOverviewQuery = z.infer<typeof companyOverviewQuerySchema>;

export type CompanyLedgerSettingsResponse = CompanyLedgerSettings;

export interface CompanySyncResponse {
  createdMonths: MonthKey[];
}

export interface CompanyEntryResponse {
  id: string;
  kind: CompanyEntryKind;
  direction: EntryDirection;
  month: MonthKey;
  date: IsoDate;
  issueDate: IsoDate | null;
  valueCents: Cents;
  description: string;
  categoryId: string | null;
  confirmed: boolean;
  derived: boolean;
  complement: boolean;
  adjusted: boolean;
  dismissed: boolean;
  /** The plan's value when it differs from a confirmed or adjusted derived entry. */
  plannedValueCents: Cents | null;
  /** A dividend whose invoice was deleted. */
  orphaned: boolean;
  /** Dated before the opening balance: "Fora do saldo". */
  beforeOpening: boolean;
  /** Only pró-labore and dividends: the linked receita, or "missing" after it was deleted. */
  personal: 'linked' | 'missing' | null;
}

export interface CompanyEntriesResponse {
  items: CompanyEntryResponse[];
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
  totals: { inCents: Cents; outCents: Cents };
}

export interface CompanyTimelineItem {
  id: string;
  date: IsoDate;
  kind: CompanyEntryKind;
  description: string;
  signedCents: Cents;
  balanceCents: Cents;
  confirmed: boolean;
  belowZero: boolean;
}

export interface CompanyUpcomingItem {
  id: string;
  kind: CompanyEntryKind;
  description: string;
  date: IsoDate;
  valueCents: Cents;
}

export type CompanyFatorRResponse = LegalFatorR;

export interface CompanyOverviewResponse {
  month: MonthKey;
  balanceCents: Cents;
  projectedEndCents: Cents;
  dueInMonthCents: Cents;
  dueInMonthCount: number;
  freeToTransferCents: Cents;
  uncoveredFixedCostsCents: Cents;
  fatorR: CompanyFatorRResponse;
  upcoming: { items: CompanyUpcomingItem[]; moreCount: number };
  timeline: CompanyTimelineItem[];
  /** The first date of the month at which the balance is below zero. */
  negativeFrom: IsoDate | null;
  series: ChartPoint[];
}

export type ProLaboreSuggestionReasonResponse = 'initial' | 'factor' | 'minimum';

export interface CompanyLedgerMonthResponse {
  month: MonthKey;
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  saved: boolean;
  values: {
    dasRateBps: number;
    accountingCents: Cents;
    proLaboreCents: Cents;
    proLaboreConfirmed: boolean;
    irrfCents: Cents;
  };
  revenues: CompanyEntryResponse[];
  computed: {
    revenueCents: Cents;
    dasCents: Cents;
    inssCents: Cents;
    netProLaboreCents: Cents;
    coveredFixedCostsCents: Cents;
    dividendsCents: Cents;
    toPersonalCents: Cents;
    uncoveredFixedCostsCents: Cents;
  };
  suggestion: { proLaboreCents: Cents; reason: ProLaboreSuggestionReasonResponse };
  fatorR: CompanyFatorRResponse;
  /** The derived entries of the competência, dismissed ones included. */
  entries: CompanyEntryResponse[];
}
