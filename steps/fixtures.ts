import { test as base } from 'playwright-bdd';

// Scenario-scoped scratch space for steps that need to hand data to a later
// step in the same scenario. Created fresh per scenario, so nothing leaks
// between them or between parallel workers.
export type Timing = {
  loadTimeMs?: number;
};

export const test = base.extend<{ timing: Timing }>({
  timing: async ({}, use) => {
    await use({});
  },
});
