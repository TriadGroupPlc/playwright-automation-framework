import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import 'dotenv/config';

// Converts .feature + .steps.ts files into real Playwright tests
const bddTestDir = defineBddConfig({
  features: 'features/*.feature',
  steps: 'steps/*.steps.ts',
});

export default defineConfig({
  // Run test files in parallel
  fullyParallel: true,

  // Fail the build on CI if test.only was left in by mistake
  forbidOnly: !!process.env.CI,

  // Retry failed tests on CI only (handles flakiness); no retries locally
  retries: process.env.CI ? 2 : 0,

  // CI runs one worker at a time; locally Playwright decides based on CPU
  workers: process.env.CI ? 1 : undefined,

  // HTML report, viewable via `npx playwright show-report`
  reporter: 'html',

  // Shared settings applied to every project below
  use: {
    baseURL: process.env.BASE_URL,
    // Capture a full trace only when a test fails and retries
    trace: 'on-first-retry',
  },

  projects: [
    // BDD-generated tests (from .feature files), one project per browser
    { name: 'bdd-chromium', testDir: bddTestDir, use: { ...devices['Desktop Chrome'] } },
    { name: 'bdd-firefox', testDir: bddTestDir, use: { ...devices['Desktop Firefox'] } },
    { name: 'bdd-webkit', testDir: bddTestDir, use: { ...devices['Desktop Safari'] } },

    // Hand-written functional tests (plain .spec.ts), one project per browser
    { name: 'spec-chromium', testDir: 'tests/functional', use: { ...devices['Desktop Chrome'] } },
    { name: 'spec-firefox', testDir: 'tests/functional', use: { ...devices['Desktop Firefox'] } },
    { name: 'spec-webkit', testDir: 'tests/functional', use: { ...devices['Desktop Safari'] } },

    // Accessibility tests (axe-core scans), one project per browser
    { name: 'a11y-chromium', testDir: 'tests/accessibility', use: { ...devices['Desktop Chrome'] } },
    { name: 'a11y-firefox', testDir: 'tests/accessibility', use: { ...devices['Desktop Firefox'] } },
    { name: 'a11y-webkit', testDir: 'tests/accessibility', use: { ...devices['Desktop Safari'] } },

    // Non-functional tests (performance, visual, responsive, security), one project per browser
    { name: 'nf-chromium', testDir: 'tests/non-functional', use: { ...devices['Desktop Chrome'] } },
    { name: 'nf-firefox', testDir: 'tests/non-functional', use: { ...devices['Desktop Firefox'] } },
    { name: 'nf-webkit', testDir: 'tests/non-functional', use: { ...devices['Desktop Safari'] } },
    
    // API tests (no browser needed — direct HTTP requests)
    { name: 'api', testDir: 'tests/api', use: { baseURL: process.env.API_BASE_URL } },
  ],
});