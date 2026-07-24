import { test, expect } from '@playwright/test';

test('login page visual appearance is unchanged (pixel screenshot)', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveScreenshot('login-page.png');
});

test('login page structure is unchanged (ARIA snapshot)', async ({ page }) => {
  await page.goto('/');
  await expect(page).toMatchAriaSnapshot();
});