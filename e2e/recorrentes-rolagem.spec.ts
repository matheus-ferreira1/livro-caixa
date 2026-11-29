import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

// Months far from today and from the other specs, so this spec never shares data with them.
const SOURCE_MONTH = '2033-01';
const NEXT_MONTH = '2033-02';

// More rows than the dialog fits at either viewport, so the list has to scroll.
const SERIES_COUNT = 14;
// Far past the list's height, so one wheel turn reaches the end.
const WHEEL_DISTANCE = 5_000;

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 375, height: 812 },
];

async function createMonthlySeries(page: Page, count: number): Promise<string[]> {
  const { categories } = await (await page.request.get('/api/categories')).json();
  const category = categories.find((candidate: { type: string }) => candidate.type === 'despesa');
  const ids: string[] = [];
  for (let index = 1; index <= count; index++) {
    const response = await page.request.post('/api/transactions', {
      data: {
        date: `${SOURCE_MONTH}-10`,
        description: `Conta fixa ${index}`,
        type: 'despesa',
        valueCents: 100_00,
        categoryId: category.id,
        split: false,
        confirmed: false,
        recurring: true,
      },
    });
    expect(response.ok()).toBe(true);
    const { transaction } = await response.json();
    ids.push(transaction.id);
  }
  return ids;
}

test('the recurring review scrolls to its last row on desktop and phone', async ({ page }) => {
  await signIn(page);
  const ids = await createMonthlySeries(page, SERIES_COUNT);

  // Removed afterwards, so a rerun on the same server finds exactly SERIES_COUNT rows again.
  try {
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`/lancamentos?mes=${NEXT_MONTH}`);

      await page.getByRole('button', { name: 'Gerar recorrentes' }).click();
      const review = page.getByRole('dialog', { name: 'Gerar lançamentos recorrentes' });
      const rows = review.getByRole('checkbox', { name: /^Incluir Conta fixa/ });
      await expect(rows).toHaveCount(SERIES_COUNT);

      // The wheel, as a user scrolls: a programmatic scrollIntoView would also move a clipped box.
      await rows.first().hover();
      await page.mouse.wheel(0, WHEEL_DISTANCE);
      // Fully visible: a row still partly clipped cannot be clicked.
      await expect(rows.last(), viewport.name).toBeInViewport({ ratio: 1 });
    }
  } finally {
    for (const id of ids) await page.request.delete(`/api/transactions/${id}`);
  }
});
