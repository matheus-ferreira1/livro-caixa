import {
  companyMonthConfirmedRequestSchema,
  companyMonthValuesRequestSchema,
  companyRevenueRequestSchema,
  companySettingsRequestSchema,
  isMonthKey,
} from '@livro-caixa/domain';
import { Router } from 'express';
import { z } from 'zod';
import type { Container } from '../../container';

const monthKey = z.string().refine(isMonthKey);

/** Empresa (US-15). Mounted behind the ledger's auth check. */
export function companyRouter(container: Container): Router {
  const router = Router();

  router.get('/company/settings', (_req, res) => {
    res.json(container.getCompanySettings.execute());
  });

  router.put('/company/settings', (req, res) => {
    res.json(container.updateCompanySettings.execute(companySettingsRequestSchema.parse(req.body)));
  });

  // Declared after the settings routes, which stay reachable while the company is off.
  router.use('/company', (_req, _res, next) => {
    container.requireCompanyEnabled.execute();
    next();
  });

  router.get('/company/months/:month', (req, res) => {
    res.json(container.getCompanyMonth.execute(monthKey.parse(req.params.month)));
  });

  router.put('/company/months/:month', (req, res) => {
    const month = monthKey.parse(req.params.month);
    const values = companyMonthValuesRequestSchema.parse(req.body);
    res.json(container.saveCompanyMonthValues.execute(month, values));
  });

  router.patch('/company/months/:month', (req, res) => {
    const month = monthKey.parse(req.params.month);
    const flags = companyMonthConfirmedRequestSchema.parse(req.body);
    res.json(container.setCompanyMonthConfirmed.execute(month, flags));
  });

  router.post('/company/months/:month/revenues', (req, res) => {
    const month = monthKey.parse(req.params.month);
    const revenue = container.addCompanyRevenue.execute(month, companyRevenueRequestSchema.parse(req.body));
    res.status(201).json(revenue);
  });

  router.put('/company/revenues/:id', (req, res) => {
    const input = companyRevenueRequestSchema.parse(req.body);
    res.json(container.updateCompanyRevenue.execute(req.params.id, input));
  });

  router.delete('/company/revenues/:id', (req, res) => {
    container.deleteCompanyRevenue.execute(req.params.id);
    res.status(204).end();
  });

  router.post('/company/months/:month/generate', (req, res) => {
    const transactions = container.generateCompanyEntries.execute(monthKey.parse(req.params.month));
    res.status(201).json({ transactions });
  });

  return router;
}
