import { createBdd } from 'playwright-bdd';
import { test } from 'playwright-bdd';
import { LoginPage } from '../pages/LoginPage';
import { InventoryPage } from '../pages/InventoryPage';
import { expect } from '@playwright/test';

const { Given, When, Then } = createBdd(test);

// Product names are not credentials, so they sit as literal values in the
// Examples tables. Only the login itself reads from the environment.
Given('I am logged in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(process.env.SAUCE_USERNAME!, process.env.SAUCE_PASSWORD!);
});

Given('{string} is in the cart', async ({ page }, item: string) => {
  const inventoryPage = new InventoryPage(page);
  await inventoryPage.addItemToCart(item);
});

When('I add {string} to the cart', async ({ page }, item: string) => {
  const inventoryPage = new InventoryPage(page);
  await inventoryPage.addItemToCart(item);
});

When('I remove {string} from the cart', async ({ page }, item: string) => {
  const inventoryPage = new InventoryPage(page);
  await inventoryPage.removeItemFromCart(item);
});

Then('the cart badge should show {string}', async ({ page }, count: string) => {
  const inventoryPage = new InventoryPage(page);
  await expect(inventoryPage.cartBadge).toHaveText(count);
});

Then('the cart badge should not be visible', async ({ page }) => {
  const inventoryPage = new InventoryPage(page);
  await expect(inventoryPage.cartBadge).not.toBeVisible();
});
