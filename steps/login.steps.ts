import { createBdd } from 'playwright-bdd';
import { test } from 'playwright-bdd';
import { LoginPage } from '../pages/LoginPage';
import { expect } from '@playwright/test';

const { Given, When, Then } = createBdd(test);

// Examples table values are used as written. A value in the form ${SOME_VAR}
// is read from process.env instead, so genuinely sensitive credentials can be
// referenced from a feature file without appearing in it. The demo logins for
// SauceDemo are public (the site prints them on the login page) and are kept
// literal so the Examples tables stay readable.
function resolveValue(value: string): string {
  const reference = /^\$\{(\w+)\}$/.exec(value);
  if (!reference) return value;

  const name = reference[1];
  const resolved = process.env[name];
  if (resolved === undefined) {
    throw new Error(
      `Feature file references \${${name}}, but ${name} is not set in the environment.`
    );
  }
  return resolved;
}

Given('I am on the login page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
});

When(
  'I log in with username {string} and password {string}',
  async ({ page }, username: string, password: string) => {
    const loginPage = new LoginPage(page);
    await loginPage.login(resolveValue(username), resolveValue(password));
  }
);

Then('I should be redirected to the inventory page', async ({ page }) => {
  await expect(page).toHaveURL(/.*inventory.html/);
});

Then('I should see an error message', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await expect(loginPage.errorMessage).toBeVisible();
});
