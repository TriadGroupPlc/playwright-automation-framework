import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('login page has no WCAG 2.1 AA violations', async ({ page }) => {
  await page.goto('/');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});

test('login form is fully keyboard accessible', async ({ page }) => {
  await page.goto('/');

  await page.keyboard.press('Tab');
  await expect(page.getByPlaceholder('Username')).toBeFocused();
  await page.keyboard.type('standard_user');

  await page.keyboard.press('Tab');
  await expect(page.getByPlaceholder('Password')).toBeFocused();
  await page.keyboard.type('secret_sauce');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Login' })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/.*inventory.html/);
});