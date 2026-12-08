import {
  categoryPatchSchema,
  COMPANY_ENTRY_KINDS,
  companyConfirmProLaboreRequestSchema,
  companyEntriesQuerySchema,
  companyEntryConfirmedRequestSchema,
  companyEntryRequestSchema,
  companyLedgerMonthRequestSchema,
  companyLedgerSettingsRequestSchema,
  companyOverviewQuerySchema,
  companySyncRequestSchema,
  isMonthKey,
} from '@livro-caixa/domain';
import { Router } from 'express';
import { z } from 'zod';
import type { Container } from '../../container';

const monthKey = z.string().refine(isMonthKey);

/** A manual entry is replaced whole; a derived one sends only date, value and description. */
const companyEntryUpdateSchema = z.object({
  kind: z.enum(COMPANY_ENTRY_KINDS).optional(),
  date: z.string(),
  issueDate: z.string().nullable().optional(),
  valueCents: z.number(),
  description: z.string().default(''),
  categoryId: z.string().nullable().optional(),
  confirmed: z.boolean().optional(),
});

/** Empresa (US-16). Mounted behind the ledger's auth check. */
export function companyRouter(container: Container): Router {
  const router = Router();

  router.get('/company/settings', (_req, res) => {
    res.json(container.getCompanySettings.execute());
  });

  router.put('/company/settings', (req, res) => {
    res.json(container.updateCompanySettings.execute(companyLedgerSettingsRequestSchema.parse(req.body)));
  });

  // Declared after the settings routes, which stay reachable while the company is off.
  router.use('/company', (_req, _res, next) => {
    container.requireCompanyEnabled.execute();
    next();
  });

  router.post('/company/sync', (req, res) => {
    res.json(container.syncCompany.execute(companySyncRequestSchema.parse(req.body).today));
  });

  // The contract's `today` is not read: relative due labels come from the client.
  router.get('/company/overview', (req, res) => {
    res.json(container.getCompanyOverview.execute(companyOverviewQuerySchema.parse(req.query).month));
  });

  router.get('/company/entries', (req, res) => {
    res.json(container.listCompanyEntries.execute(companyEntriesQuerySchema.parse(req.query)));
  });

  router.post('/company/entries', (req, res) => {
    const entry = container.createCompanyEntry.execute(companyEntryRequestSchema.parse(req.body));
    res.status(201).json({ entry });
  });

  router.put('/company/entries/:id', (req, res) => {
    const entry = container.updateCompanyEntry.execute(
      req.params.id,
      companyEntryUpdateSchema.parse(req.body),
    );
    res.json({ entry });
  });

  router.delete('/company/entries/:id', (req, res) => {
    container.deleteCompanyEntry.execute(req.params.id);
    res.status(204).end();
  });

  router.patch('/company/entries/:id/confirmed', (req, res) => {
    const { confirmed } = companyEntryConfirmedRequestSchema.parse(req.body);
    res.json({ entry: container.setCompanyEntryConfirmed.execute(req.params.id, confirmed) });
  });

  router.post('/company/entries/:id/personal', (req, res) => {
    res.status(201).json({ entry: container.recreatePersonalReceita.execute(req.params.id) });
  });

  router.get('/company/months/:month', (req, res) => {
    res.json(container.getCompanyMonth.execute(monthKey.parse(req.params.month)));
  });

  router.put('/company/months/:month', (req, res) => {
    const month = monthKey.parse(req.params.month);
    res.json(
      container.saveCompanyMonthValues.execute(month, companyLedgerMonthRequestSchema.parse(req.body)),
    );
  });

  router.post('/company/months/:month/confirm-pro-labore', (req, res) => {
    const month = monthKey.parse(req.params.month);
    res.json(
      container.confirmProLabore.execute(month, companyConfirmProLaboreRequestSchema.parse(req.body ?? {})),
    );
  });

  router.post('/company/months/:month/recalculate', (req, res) => {
    res.json(container.recalculateCompanyMonth.execute(monthKey.parse(req.params.month)));
  });

  router.get('/company/categories', (_req, res) => {
    res.json(container.listCompanyCategories.execute());
  });

  router.post('/company/categories', (req, res) => {
    const category = container.createCompanyCategory.execute(categoryPatchSchema.parse(req.body));
    res.status(201).json({ category });
  });

  router.patch('/company/categories/:id', (req, res) => {
    const category = container.updateCompanyCategory.execute(
      req.params.id,
      categoryPatchSchema.parse(req.body),
    );
    res.json({ category });
  });

  router.delete('/company/categories/:id', (req, res) => {
    container.deleteCompanyCategory.execute(req.params.id);
    res.status(204).end();
  });

  return router;
}
