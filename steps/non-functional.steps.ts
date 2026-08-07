import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { test } from './fixtures';

const { When, Then } = createBdd(test);

// Deliberately does not use the shared "I am on the ..." navigation step: that
// step navigates but throws the timing away, and this scenario needs the
// elapsed time in a later step.
When('I load the login page', async ({ page, timing }) => {
  const startTime = Date.now();
  await page.goto('/', { waitUntil: 'load' });
  timing.loadTimeMs = Date.now() - startTime;
});

Then('it should load within 10 seconds', async ({ timing }) => {
  expect(timing.loadTimeMs).toBeLessThan(10000);
});
