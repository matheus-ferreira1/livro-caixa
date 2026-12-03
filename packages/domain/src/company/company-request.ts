import { z } from 'zod';
import { isIsoDate, isMonthKey } from '../dates/dates';
import type { Transaction } from '../transactions/transaction';
import type { CompanyMonth, CompanyRevenue, CompanySettings } from './company';
import type { FatorR, ProLaboreSuggestion } from './fator-r';
import type { CompanyMonthResult } from './month-computation';

/**
 * The HTTP contract of the company area (US-15). Every route is behind the session; while the company
 * is disabled all of them except the two settings routes answer 404 "Área da empresa desativada.".
 * Month and revenue ids that do not exist are 404 too. Any body that fails a schema below is the
 * generic 400 "Dados inválidos."; the schemas check shape and type only, and the range rules
 * (rate 0-100%, amounts, IRRF ceiling, description length, categories) stay in company-input.ts
 * so each failure carries its own catalog message, as `{ error: { code, message } }` 400s.
 *
 * GET    /api/company/settings                  -> -                               -> CompanySettingsResponse   200
 * PUT    /api/company/settings                  -> companySettingsRequestSchema    -> CompanySettingsResponse   200, 400
 * GET    /api/company/months/:month             -> -                               -> CompanyMonthResponse      200, 400 (bad key), 404
 * PUT    /api/company/months/:month             -> companyMonthValuesRequestSchema -> CompanyMonthResponse      200, 400, 404
 * PATCH  /api/company/months/:month             -> companyMonthConfirmedRequestSchema -> CompanyMonthResponse   200, 400, 404
 * POST   /api/company/months/:month/revenues    -> companyRevenueRequestSchema     -> CompanyRevenueResponse    201, 400, 404
 * PUT    /api/company/revenues/:id              -> companyRevenueRequestSchema     -> CompanyRevenueResponse    200, 400, 404
 * DELETE /api/company/revenues/:id              -> -                               -> (empty)                   204, 404
 * POST   /api/company/months/:month/generate    -> (no body)                       -> CompanyGenerateResponse   201, 400, 404, 409
 *
 * Generate checks, in order (validateGenerate): disabled 404, first month unset 400, month before the
 * first 400, already generated 409, a missing or non-income category 400, nothing to generate 400.
 * The first write to a competência (PUT, PATCH, adding a revenue, generate) creates its record.
 */

const monthKey = z.string().refine(isMonthKey);
const isoDate = z.string().refine(isIsoDate);
const cents = z.number().int();

/** Each section of Configurações saves only its own fields, so every field is optional. */
export const companySettingsRequestSchema = z.object({
  enabled: z.boolean().optional(),
  firstMonth: monthKey.nullable().optional(),
  minimumWageCents: cents.optional(),
  initialMonths: z.number().int().optional(),
  dasRateBps: z.number().int().optional(),
  accountingCents: cents.optional(),
  proLaboreCategoryId: z.string().nullable().optional(),
  dividendsCategoryId: z.string().nullable().optional(),
});

export type CompanySettingsRequest = z.infer<typeof companySettingsRequestSchema>;

/** The editable values of one competência; the IRRF is optional and defaults to 0. */
export const companyMonthValuesRequestSchema = z.object({
  dasRateBps: z.number().int(),
  accountingCents: cents,
  proLaboreCents: cents,
  irrfCents: cents.default(0),
  receiptDate: isoDate,
});

export type CompanyMonthValuesRequest = z.infer<typeof companyMonthValuesRequestSchema>;

/** The "confirmado" toggles of the company costs; at least one flag per request. */
export const companyMonthConfirmedRequestSchema = z
  .object({
    dasConfirmed: z.boolean().optional(),
    inssConfirmed: z.boolean().optional(),
    irrfConfirmed: z.boolean().optional(),
    accountingConfirmed: z.boolean().optional(),
  })
  .refine((flags) => Object.values(flags).some((flag) => flag !== undefined));

export type CompanyMonthConfirmedRequest = z.infer<typeof companyMonthConfirmedRequestSchema>;

/** Body of both the revenue POST and PUT. */
export const companyRevenueRequestSchema = z.object({
  valueCents: cents,
  description: z
    .string()
    .transform((text) => text.trim())
    .default(''),
});

export type CompanyRevenueRequest = z.infer<typeof companyRevenueRequestSchema>;

export type CompanySettingsResponse = CompanySettings;

export type CompanyRevenueResponse = CompanyRevenue;

/**
 * One competência as the page shows it. `values` holds the stored record, or the defaults built from
 * the settings and the suggestion while `saved` is false; `values.generatedAt` is the generation time.
 */
export interface CompanyMonthResponse {
  saved: boolean;
  values: CompanyMonth;
  revenues: CompanyRevenueResponse[];
  result: CompanyMonthResult;
  suggestion: ProLaboreSuggestion;
  fatorR: FatorR;
  /** The month is within the first N competências, so the suggestion is the minimum wage. */
  initialPeriod: boolean;
}

/** The two pending receitas created in the personal ledger, in order: pró-labore, then dividends. */
export interface CompanyGenerateResponse {
  transactions: Transaction[];
}
