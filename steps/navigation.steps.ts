import { createBdd } from 'playwright-bdd';
import { test } from 'playwright-bdd';
import { LoginPage } from '../pages/LoginPage';

const { Given } = createBdd(test);

// Shared entry point for every feature file. "inventory page" performs a real
// login, because that is the only way to reach it. Credentials come from the
// environment rather than the feature file, since this step takes no arguments.
Given('I am on the {string}', async ({ page }, pageName: string) => {
  const loginPage = new LoginPage(page);

  switch (pageName) {
    case 'login page':
      await loginPage.goto();
      return;

    case 'inventory page':
      await loginPage.goto();
      await loginPage.login(process.env.SAUCE_USERNAME!, process.env.SAUCE_PASSWORD!);
      return;

    default:
      throw new Error(
        `Unknown page "${pageName}". Known pages are "login page" and "inventory page".`
      );
  }
});
