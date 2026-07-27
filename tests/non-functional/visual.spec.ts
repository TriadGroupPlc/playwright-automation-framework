import { test, expect } from '@playwright/test';

// Pixel baselines are platform- and browser-specific, so each project/OS pair
// needs its own committed PNG. Maintaining that across three browsers is more
// upkeep than it's worth here; the ARIA snapshot below covers structural
// regressions on all three. Baselines are regenerated via the
// "Update Visual Snapshots" workflow.
test('login page visual appearance is unchanged (pixel screenshot)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'nf-chromium', 'Pixel baseline maintained for Chromium only');
  await page.goto('/');
  await expect(page).toHaveScreenshot('login-page.png');
});

test('login page structure is unchanged (ARIA snapshot)', async ({ page }) => {
  await page.goto('/');
  await expect(page).toMatchAriaSnapshot();
});