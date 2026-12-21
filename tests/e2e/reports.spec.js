import { test, expect } from '@playwright/test';

const TWO_VIEWS = ['/tutor-market-ml-deep-dive.html', '/italian-tutor-market.html'];
const PAGES = [...TWO_VIEWS, '/tutor-x-pricing-analysis.html'];

async function openMenu(page) {
  const toggle = page.locator('.rv-toggle');
  if (await toggle.isVisible()) await toggle.click();
}

for (const path of PAGES) {
  test(`${path}: floating menu follows the sections, no overflow or errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => r.status() >= 400 && errors.push(r.url()));
    await page.goto(path);
    if (!(await page.locator('.rv-toggle').isVisible())) {
      const menu = await page.locator('.rv-menu').boundingBox();
      const title = await page.locator('h1').boundingBox();
      expect(menu.x + menu.width).toBeLessThan(title.x);
    }
    const last = page.locator('.rv-menu a').last();
    await openMenu(page);
    await expect(last).toBeVisible();
    await last.click();
    await expect(last).toHaveAttribute('aria-current', 'location');
    await openMenu(page);
    await expect(last).toBeInViewport();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

for (const path of TWO_VIEWS) {
  test(`${path}: tabs switch the view and its menu`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('#view-plain')).toBeVisible();
    await expect(page.locator('#view-technical')).toBeHidden();
    await page.getByRole('tab', { name: 'Technical' }).click();
    await expect(page.locator('#view-technical')).toBeVisible();
    await expect(page.locator('#view-plain')).toBeHidden();
    await expect(page).toHaveURL(/view=technical/);
    await expect(page.locator('.rv-menu a').first()).toHaveAttribute('href', '#t-ideas');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#view-plain')).toBeVisible();
    await page.goto(`${path}#t-limits`);
    await expect(page.locator('#t-limits')).toBeInViewport();
  });
}

test('the old market report address opens the technical report', async ({ page }) => {
  await page.goto('/tutor-market-report.html');
  await expect(page).toHaveURL(/tutor-market-ml-deep-dive\.html\?view=technical/);
  await expect(page.locator('#view-technical')).toBeVisible();
});

test('the market selector switches reports and keeps the chosen kind', async ({ page }) => {
  await page.goto('/tutor-market-ml-deep-dive.html?view=technical');
  await page.locator('.rv-market').getByRole('link', { name: 'Italian' }).click();
  await expect(page).toHaveURL(/italian-tutor-market\.html\?view=technical/);
  await expect(page.locator('h1')).toContainText('Italian');
  await expect(page.locator('#view-technical')).toBeVisible();
});
