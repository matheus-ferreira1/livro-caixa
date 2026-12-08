import { expect, type Page, test } from '@playwright/test';
import { signIn } from './helpers';

// Months far from today and from the other specs, so this spec never shares data with them. The browser clock is
// pinned inside them because the area syncs up to the client's "today" and the due labels count from it.
const FIRST_MONTH = '2028-03';
const INVOICE_MONTH = '2028-04';
const TODAY = new Date('2028-04-08T12:00:00');

const INVOICE = 'Nota 1 cliente';
const PHONE = { width: 375, height: 812 };

/** Every field saves on its own after a short delay, like the rest of Configurações. */
async function fillCompanySettings(page: Page) {
  await page.goto('/configuracoes');
  const section = page.getByRole('region', { name: 'Empresa' });
  await section.getByLabel('Primeira competência').fill(FIRST_MONTH);
  await section.getByLabel('Salário mínimo').fill('1621,00');
  await section.getByLabel('Alíquota efetiva do DAS').fill('6');
  await section.getByLabel('Honorários contábeis').fill('159,00');
  await section.getByLabel('Dia do pagamento do pró-labore').fill('3');
  await section.getByLabel('Saldo inicial da conta PJ').fill('0');
  await section.getByLabel('Data do saldo inicial').fill(`${FIRST_MONTH}-01`);
  await expect(page.getByText('Configurações da empresa salvas.').first()).toBeVisible();

  // The rates go in before enabling: the competências created on enabling keep the values they start with.
  // The switch follows the stored value, so it turns on only once the server answers.
  const companySwitch = section.getByRole('switch', { name: 'Ativar área da empresa' });
  await companySwitch.click();
  await expect(companySwitch).toBeChecked();
  await expect(page.getByRole('link', { name: 'Empresa' })).toBeVisible();
}

async function addInvoice(page: Page) {
  await page.goto(`/empresa/competencia?mes=${INVOICE_MONTH}`);
  await page.getByRole('link', { name: 'Adicionar faturamento' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Data de emissão').fill(`${INVOICE_MONTH}-03`);
  await expect(sheet.getByText('A data de emissão define a competência: Abril 2028.')).toBeVisible();
  await sheet.getByLabel('Valor (R$)').fill('7753,20');
  await sheet.getByLabel('Descrição (opcional)').fill(INVOICE);
  await sheet.getByRole('checkbox', { name: 'Confirmado' }).check();
  await sheet.getByRole('button', { name: 'Adicionar lançamento' }).click();
  await expect(page.getByText('Lançamento adicionado.')).toBeVisible();
}

/** At 375px the invoice row once pushed its delete button onto a line of its own, away from the edit button. */
async function expectInvoiceActionsOnOneLineOnPhone(page: Page) {
  const desktop = page.viewportSize();
  await page.setViewportSize(PHONE);
  await page.goto(`/empresa/competencia?mes=${INVOICE_MONTH}`);
  const edit = page.getByRole('link', { name: `Editar ${INVOICE}` });
  const remove = page.getByRole('button', { name: `Excluir ${INVOICE}` });
  await expect(remove).toBeVisible();
  // Polled, so a row still settling after the navigation cannot decide the check.
  await expect
    .poll(async () => {
      const [editBox, removeBox] = await Promise.all([edit.boundingBox(), remove.boundingBox()]);
      return editBox && removeBox ? removeBox.y - editBox.y : null;
    })
    .toBe(0);
  if (desktop) await page.setViewportSize(desktop);
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
});

test('runs the company cash book from the invoice to the personal receitas', async ({ page }) => {
  await signIn(page);
  await fillCompanySettings(page);
  await addInvoice(page);
  await expectInvoiceActionsOnOneLineOnPhone(page);

  // The derived entries land on their due dates: the March costs in April, the April DAS on 20/05 (a Saturday,
  // so the previous business day) and the invoice's dividends two days after it is received.
  await page.goto('/empresa/lancamentos?modo=all');
  const list = page.getByRole('region', { name: 'Lista de lançamentos' });
  for (const [description, day, weekday, amount] of [
    ['Pró-labore Março 2028', '03/04', 'seg', 'R$ 1.442,69'],
    ['Dividendos Abril 2028', '05/04', 'qua', 'R$ 5.508,01'],
    ['INSS Março 2028', '20/04', 'qui', 'R$ 178,31'],
    ['DAS Abril 2028', '19/05', 'sex', 'R$ 465,19'],
  ] as const) {
    // The innermost block holding both the description and the amount is the row itself.
    const row = list.locator('div').filter({ hasText: description }).filter({ hasText: amount }).last();
    await expect(row).toContainText(day);
    await expect(row).toContainText(weekday);
  }

  await page.goto(`/empresa/competencia?mes=${FIRST_MONTH}`);
  await page.getByRole('button', { name: 'Confirmar pró-labore' }).click();
  await expect(page.getByText('Pró-labore confirmado.')).toBeVisible();

  // The pró-labore and the dividends reach the personal ledger as pending receitas.
  await page.goto(`/lancamentos?mes=${INVOICE_MONTH}`);
  await expect(page.getByText('Pró-labore Março 2028')).toBeVisible();
  await expect(page.getByText('Dividendos Abril 2028')).toBeVisible();

  // Visão geral: the account tiles and confirming a due from the upcoming list.
  await page.goto(`/empresa?mes=${INVOICE_MONTH}`);
  await expect(page.getByText('Saldo da conta PJ')).toBeVisible();
  await expect(page.getByText('A pagar no mês')).toBeVisible();
  await expect(page.getByText('Livre para transferir')).toBeVisible();
  const upcoming = page.getByRole('region', { name: 'Próximos vencimentos' });
  await upcoming.getByRole('button', { name: 'Confirmar INSS Março 2028' }).click();
  await expect(page.getByText('“INSS Março 2028” confirmado')).toBeVisible();
  await expect(upcoming.getByRole('button', { name: 'Confirmar INSS Março 2028' })).toHaveCount(0);

  // Deleting the invoice takes its pending dividend with it, here and in the personal ledger.
  await page.goto(`/empresa/competencia?mes=${INVOICE_MONTH}`);
  await page.getByRole('button', { name: `Excluir ${INVOICE}` }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect(page.getByText('Lançamento excluído.')).toBeVisible();
  await expect(page.getByText('Nenhum faturamento emitido em Abril 2028.')).toBeVisible();

  await page.goto('/empresa/lancamentos?modo=all');
  await expect(page.getByText('Pró-labore Março 2028')).toBeVisible();
  await expect(page.getByText('Dividendos Abril 2028')).toHaveCount(0);
  await page.goto(`/lancamentos?mes=${INVOICE_MONTH}`);
  await expect(page.getByText('Pró-labore Março 2028')).toBeVisible();
  await expect(page.getByText('Dividendos Abril 2028')).toHaveCount(0);

  await leaveNoTrace(page);
});

/**
 * The specs share one database, and the ones after this read the whole personal ledger and the nav, so the
 * pró-labore receitas go and the company is turned off. Turning it off keeps the company's own data.
 */
async function leaveNoTrace(page: Page) {
  for (const [month, description] of [
    [INVOICE_MONTH, 'Pró-labore Março 2028'],
    ['2028-05', 'Pró-labore Abril 2028'],
  ] as const) {
    await page.goto(`/lancamentos?mes=${month}`);
    await page.getByRole('button', { name: `Excluir ${description}` }).click();
    await page.getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(page.getByText('Ainda não há lançamentos neste mês.')).toBeVisible();
  }

  await page.goto('/configuracoes');
  const companySwitch = page.getByRole('switch', { name: 'Ativar área da empresa' });
  await companySwitch.click();
  await expect(companySwitch).not.toBeChecked();
  await expect(page.getByRole('link', { name: 'Empresa' })).toHaveCount(0);
}
