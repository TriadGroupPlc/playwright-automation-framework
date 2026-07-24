import { test, expect } from '@playwright/test';

// Regression tripwire, not a performance benchmark: catches catastrophic
// slowdowns (e.g. a broken deploy) rather than measuring real page speed.

test('login page does not hang or fail to load (regression tripwire)', async ({ page }) => {
  const startTime = Date.now();
  await page.goto('/', { waitUntil: 'load' });
  const loadTime = Date.now() - startTime;

  expect(loadTime).toBeLessThan(10000);
});