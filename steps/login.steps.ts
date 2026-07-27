import {createBdd } from 'playwright-bdd';
import { test } from 'playwright-bdd';
import { LoginPage } from '../pages/LoginPage';
import { expect } from '@playwright/test';


const { Given, When, Then } = createBdd(test);

Given('I am on the login page', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
});

When ('I log in with valid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.login(process.env.SAUCE_USERNAME!, process.env.SAUCE_PASSWORD!);
});

When ('I log in with invalid credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.login(process.env.SAUCE_INVALID_USERNAME!, process.env.SAUCE_INVALID_PASSWORD!);
});

Then('I should be redirected to the inventory page', async ({ page }) => {
    await expect(page).toHaveURL(/.*inventory.html/);
});

Then('I should see an error message', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await expect(loginPage.errorMessage).toBeVisible();

});
