import { test, expect } from '@playwright/test';

const BASE = 'https://heavensportfolio.com';

test('homepage loads with no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const response = await page.goto(BASE);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/.+/);
  await expect(page.locator('body')).toBeVisible();
  expect(errors).toEqual([]);
});

test('no broken internal links', async ({ page, request }) => {
  await page.goto(BASE);
  const hrefs = await page.$$eval('a[href]', as =>
    as.map(a => (a as HTMLAnchorElement).href)
  );
  const internal = [...new Set(hrefs)].filter(h => h.startsWith(BASE));

  for (const url of internal) {
    const res = await request.get(url);
    expect(res.status(), `Broken link: ${url}`).toBeLessThan(400);
  }
});

test('all images load', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForLoadState('networkidle');
  const broken = await page.$$eval('img', imgs =>
    imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)
  );
  expect(broken).toEqual([]);
});

test('mobile layout has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(BASE);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
});
