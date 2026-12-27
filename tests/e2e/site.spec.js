import { test, expect } from '@playwright/test';

const PAGES = ['/', '/work.html', '/experience.html', '/awards.html', '/posts.html', '/volunteering.html', '/bootstrapping.html', '/artworks.html'];

test.beforeEach(async ({ context }) => {
  // Fixed preferences + no third-party traffic during tests.
  await context.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('language', 'en');
      localStorage.setItem('portfolio-theme', 'light');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await context.route(/clarity\.ms|googletagmanager|google-analytics|posthog/, (r) => r.abort());
});

for (const path of PAGES) {
  test(`${path}: standards mode, one h1, no console errors, no horizontal overflow`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|WebGL/.test(m.text()) && errors.push(m.text()));
    await page.goto(path);
    expect(await page.evaluate(() => document.compatMode)).toBe('CSS1Compat');
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test(`${path}: content is in the served HTML (SEO-02)`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(/<h1[\s>]/);
    expect(html).toContain('rel="canonical" href="https://www.arturovaine.com');
    expect(html).toContain('hreflang="pt-BR"');
    expect(html).not.toContain('arturovaine.github.io/');
  });
}

test('language switch goes to the /pt/ URL and remembers the choice', async ({ page }) => {
  await page.goto('/work.html');
  await page.getByRole('link', { name: 'Português' }).first().click();
  await expect(page).toHaveURL(/\/pt\/work\.html$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('h1')).toHaveText('Portfólio');
  // The saved choice drives the redirect on English URLs (skipped for automated
  // browsers via navigator.webdriver, so assert the stored preference here).
  expect(await page.evaluate(() => localStorage.getItem('language'))).toBe('pt');
  await page.getByRole('link', { name: 'English' }).first().click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/work\.html$/);
  expect(await page.evaluate(() => localStorage.getItem('language'))).toBe('en');
});

test('theme persists and is applied before paint (BUG-02)', async ({ page }) => {
  await page.goto('/');
  await page.locator('#themeToggle').click();
  await expect(page.locator('body')).not.toHaveClass(/light-theme/);
  const bodyClassAtParse = await page.evaluate(async () => {
    const html = await (await fetch('/work.html')).text();
    return html.includes('class="brutalist light-theme');
  });
  expect(bodyClassAtParse).toBe(true); // markup default…
  await page.goto('/work.html');
  await expect(page.locator('body')).not.toHaveClass(/light-theme/); // …overridden inline before paint
});

test('project filter, "view more" and modal dialog', async ({ page }) => {
  await page.goto('/work.html');
  const cards = page.locator('#projects .project');
  await expect(cards.locator('visible=true')).toHaveCount(6);
  await page.locator('#projects-more-btn').click();
  expect(await cards.locator('visible=true').count()).toBeGreaterThan(6);

  await cards.first().click();
  const dialog = page.locator('#project-modal');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.modal-status')).toHaveClass(/live|production|in-development|open-source|experiment/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(cards.first()).toBeFocused();
});

test('no analytics requests before consent; accepting loads them on this visit (PRIV-01..03)', async ({ page }) => {
  const thirdParty = [];
  page.on('request', (r) => /clarity\.ms|googletagmanager|posthog/.test(r.url()) && thirdParty.push(r.url()));
  // Analytics only run on the production host, so serve the local build under it.
  const local = new URL(test.info().project.use.baseURL);
  await page.route('https://www.arturovaine.com/**', async (route) => {
    const url = new URL(route.request().url());
    url.protocol = local.protocol;
    url.host = local.host;
    try {
      await route.fulfill({ response: await route.fetch({ url: url.href }) });
    } catch {
      // The reload or test teardown cancelled this request; nothing to serve.
    }
  });
  await page.goto('https://www.arturovaine.com/');
  await page.locator('#cookie-reject').click();
  await page.reload();
  await page.waitForTimeout(500);
  expect(thirdParty).toEqual([]);

  await page.locator('[data-cookie-settings]').click();
  await page.locator('#cookie-accept').click();
  await expect.poll(() => thirdParty.length).toBeGreaterThan(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('accessibility panel no longer blocks clicks after closing (A11Y-01)', async ({ page }) => {
    await page.goto('/');
    await page.locator('#a11y-toggle').click();
    await expect(page.locator('#a11y-panel')).toBeVisible();
    await page.locator('#a11y-close').click();
    await expect(page.locator('#a11y-panel')).toBeHidden();
  });

  test('logo carousel is static (A11Y-05)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#logo-carousel')).toHaveClass(/is-static/);
  });
});

test('header fits at tablet width (CSS-02)', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/');
  const overflow = await page.evaluate(() => {
    const row = document.querySelector('header .h-16');
    return row.scrollWidth - row.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.locator('#menuBtn')).toBeVisible();
  await expect(page.locator('#themeToggle')).toBeInViewport();
});

test('VLibras button on Portuguese pages only', async ({ page, context }) => {
  // Don't hit the government servers from CI: serve an empty loader instead.
  await context.route('https://vlibras.gov.br/**', (r) =>
    r.fulfill({ contentType: 'text/javascript', body: "window.VLibras={Widget:function(){var d=document.createElement('div');d.id='vlibras-access-wrapper';document.body.appendChild(d);}};" }),
  );
  await page.goto('/pt/');
  await expect(page.locator('#vlibras-access-wrapper')).toHaveCount(1);
  await page.goto('/');
  await expect(page.locator('#vlibras-access-wrapper')).toHaveCount(0);
});

test('hero search finds content and opens a project from the results', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('#site-search-input');
  await page.keyboard.press('/');
  await expect(input).toBeFocused();
  await input.fill('teto emergency');
  const first = page.locator('#site-search-results [role="option"]').first();
  await expect(first).toContainText('TETO');
  await input.press('ArrowDown');
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/work\.html#teto-emergency-housing$/);
  await expect(page.locator('dialog[open]')).toHaveCount(1);
});

test('hero search uses the Portuguese index on /pt/', async ({ page }) => {
  await page.goto('/pt/');
  await page.locator('#site-search-input').fill('premio');
  await expect(page.locator('#site-search-results a').first()).toHaveAttribute('href', /^\/pt\//);
  await page.locator('#site-search-input').fill('zzzqqq');
  await expect(page.locator('.site-search-empty')).toBeVisible();
});

test('search placeholder types examples; clicking completes the example and searches', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('#site-search-input');
  await expect(input).toHaveAttribute('placeholder', /^Search: \w{3,}/, { timeout: 5000 });
  const shown = (await input.getAttribute('placeholder')).replace(/^Search: |\|$/g, '');
  await input.click();
  const value = await input.inputValue();
  expect(value.startsWith(shown)).toBe(true);
  expect(value.length).toBeGreaterThanOrEqual(shown.length);
  await expect(page.locator('#site-search-results [role="option"]').first()).toBeVisible();
});

test('search placeholder stays still with reduced motion, and keyboard focus never fills it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const input = page.locator('#site-search-input');
  await page.waitForTimeout(2000);
  await expect(input).toHaveAttribute('placeholder', 'Search projects, experience, awards…');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(input).toHaveAttribute('placeholder', /^Search: \w{3,}/, { timeout: 5000 });
  await input.focus();
  await expect(input).toHaveValue('');
  await expect(input).toHaveAttribute('placeholder', 'Search projects, experience, awards…');
});

test('volunteering: the TETO house animation loads below the TETO section and can be driven', async ({ page }) => {
  test.setTimeout(90000); // headless browsers draw WebGL without a GPU, which is slow on a busy machine
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/volunteering.html');
  const house = page.locator('#teto + #teto-house');
  await house.scrollIntoViewIfNeeded();
  await expect(house).toHaveAttribute('data-ready', 'true', { timeout: 45000 });
  // The finished house is the default view; the steps appear once the assembly is asked for.
  await expect(house).toHaveAttribute('data-playing', 'false');
  await expect(house).toHaveAttribute('data-current', '8', { timeout: 15000 });
  await expect(house.locator('[data-step="3"]')).toBeHidden();
  await house.getByRole('button', { name: 'Watch it being built' }).click();
  await expect(house).toHaveAttribute('data-playing', 'true');
  await house.getByRole('button', { name: 'Pause' }).click();
  await house.locator('[data-step="3"]').click();
  await expect(house.locator('p[data-caption]')).toHaveText('Day 1 · 3 of 8 · Main beams', { timeout: 15000 });
  await expect(house.getByRole('button', { name: 'Resume' })).toBeVisible();
});

test('header: the logo sits beside Home and the menu fits on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.locator('.home-link .home-logo')).toBeVisible();
  const menu = await page.locator('#menuBtn').boundingBox();
  expect(menu.x + menu.width).toBeLessThanOrEqual(320);
});
