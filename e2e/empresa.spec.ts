import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

// A competência far from today and from the other specs' months; its receitas land in the month after.
const FIRST_MONTH = '2028-02';
const RECEIPT_MONTH = '2028-03';

test('enables the company, records a competência and generates its receitas', async ({ page }) => {
  await signIn(page);
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('link', { name: 'Empresa' })).toBeHidden();

  await page.getByRole('link', { name: 'Configurações' }).first().click();
  const company = page.getByRole('region', { name: 'Empresa' });
  await company.getByLabel('Primeira competência').fill(FIRST_MONTH);
  await company.getByLabel('Salário mínimo').fill('1.500,00');
  await company.getByLabel('Alíquota efetiva do DAS').fill('6,00');
  await company.getByLabel('Honorários contábeis').fill('300,00');
  // The fields autosave after a short delay; wait for the request that carries them.
  const fieldsSaved = page.waitForResponse(
    (response) => response.url().includes('/api/company/settings') && response.request().method() === 'PUT',
  );
  await fieldsSaved;
  // The switch is a controlled checkbox, so it is clicked rather than checked.
  await company.getByRole('switch', { name: 'Ativar área da empresa' }).click();
  await expect(company.getByRole('switch', { name: 'Ativar área da empresa' })).toBeChecked();

  await expect(nav.getByRole('link', { name: 'Empresa' })).toBeVisible();
  await nav.getByRole('link', { name: 'Empresa' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Empresa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fevereiro 2028' })).toBeVisible();

  await page.getByLabel('Valor (R$)').fill('10.000,00');
  await page.getByLabel('Descrição (opcional)').fill('NF 001');
  await page.getByRole('button', { name: 'Adicionar faturamento' }).click();
  await expect(page.getByText('R$ 10.000,00').first()).toBeVisible();

  const values = page.getByRole('region', { name: 'Valores da competência' });
  await expect(values.getByLabel('Pró-labore bruto')).toHaveValue('1500,00');
  await values.getByRole('button', { name: 'Salvar' }).click();

  const result = page.getByRole('region', { name: 'Resultado' });
  await expect(result.getByText('Pró-labore líquido')).toBeVisible();
  await expect(result.getByText('R$ 1.335,00')).toBeVisible();
  await expect(result.getByText('R$ 7.600,00')).toBeVisible();

  await page.getByRole('button', { name: 'Gerar lançamentos' }).click();
  await expect(page.getByText(/^Lançamentos gerados em /)).toBeVisible();

  await page.goto(`/lancamentos?mes=${RECEIPT_MONTH}`);
  await expect(page.getByText('Pró-labore Fevereiro 2028')).toBeVisible();
  await expect(page.getByText('+ R$ 1.335,00')).toBeVisible();
  await expect(page.getByText('Dividendos Fevereiro 2028')).toBeVisible();
  await expect(page.getByText('+ R$ 7.600,00')).toBeVisible();

  // The instance is shared with the other specs: leave no company nav item and no extra receitas behind.
  for (const description of ['Pró-labore Fevereiro 2028', 'Dividendos Fevereiro 2028']) {
    await page.getByRole('button', { name: `Excluir ${description}` }).click();
    await page.getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(page.getByRole('button', { name: `Excluir ${description}` })).toBeHidden();
  }
  await page.getByRole('link', { name: 'Configurações' }).first().click();
  await page.getByRole('switch', { name: 'Ativar área da empresa' }).click();
  await expect(nav.getByRole('link', { name: 'Empresa' })).toBeHidden();
});
