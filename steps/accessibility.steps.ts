import { createBdd } from 'playwright-bdd';
import { test } from 'playwright-bdd';
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

const { When, Then } = createBdd(test);

Then('there should be no WCAG 2.1 AA violations', async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});

// Drives the form with Tab and Enter only, asserting focus lands where it
// should at each step. Catches focus-order and keyboard-trap problems that a
// static rule scan cannot see.
When(
  'I navigate and log in using only the keyboard with username {string} and password {string}',
  async ({ page }, username: string, password: string) => {
    await page.keyboard.press('Tab');
    await expect(page.getByPlaceholder('Username')).toBeFocused();
    await page.keyboard.type(username);

    await page.keyboard.press('Tab');
    await expect(page.getByPlaceholder('Password')).toBeFocused();
    await page.keyboard.type(password);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Login' })).toBeFocused();

    await page.keyboard.press('Enter');
  }
);
