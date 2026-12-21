import { test, expect } from '@playwright/test';

const URL = '/tutor-market-explorer.html';

test('explorer: each market has its own data, filters and ideas', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await expect(page.locator('#chips')).toContainText('8,991 of 8,991');
  await expect(page.locator('#panel')).not.toContainText('Italian', { useInnerText: true });
  // On small screens the filters start folded.
  if (!(await page.locator('#f_badge').isVisible())) await page.locator('.side summary').click();
  await page.selectOption('#f_badge', '1');
  await expect(page.locator('.chip')).toHaveCount(1);
  await expect(page.locator('#ao')).toContainText('your own country');
  await page.getByRole('tab', { name: 'Italian' }).click();
  await expect(page.locator('#ao')).toContainText('verified');
  await expect(page.locator('#chips')).toContainText('4,035 of 4,035');
  await expect(page.locator('.chip')).toHaveCount(0);
  await expect(page.locator('#f_type')).toBeVisible();
  await expect(page.locator('#about')).toContainText('4,035');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('explorer: clicking a bar filters the page and the link keeps it', async ({ page, context }) => {
  await page.goto(URL);
  await page.locator('#pivot .hit').first().click();
  await expect(page.locator('.chip')).toHaveCount(1);
  const count = await page.locator('#chips b').textContent();
  const copy = await context.newPage();
  await copy.goto(page.url());
  await expect(copy.locator('#chips b')).toHaveText(count);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.chip')).toHaveCount(0);
});

test('explorer: the address stays short and readable, and old links still open', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('tab', { name: 'Italian' }).click();
  await expect(page).toHaveURL(/#italian$/);
  await page.goto('about:blank');
  await page.goto(`${URL}#italian&reviews=11-20&price=20-38`);
  await expect(page.locator('.chip')).toHaveCount(2);
  await page.goto('about:blank');
  await page.goto(`${URL}#${encodeURIComponent(JSON.stringify({ m: 0, f: { badge: [1] } }))}`);
  await expect(page.locator('#chips')).toContainText('of 4,035');
  await expect(page.locator('.chip')).toHaveCount(1);
});
