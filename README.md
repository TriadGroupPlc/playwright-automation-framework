# Playwright Automation Framework

## Overview

A reusable QA automation framework built on Playwright, meant to be picked up by other teams rather than tied to one project. It covers functional, accessibility, non-functional, load, security and API testing from a single codebase and one set of dependencies.

Functional and accessibility testing are written entirely in BDD (Gherkin). Login, cart and accessibility scenarios live in `features/`, where they stay readable to people who don't write tests and double as documentation of expected behaviour. There are no plain specs for either.

Performance checks are also written in BDD, in `features/non-functional.feature`. The remaining technical categories are plain Playwright specs: visual regression, responsive layout and API calls. Those assert on pixel diffs and HTTP status codes, which don't describe user behaviour and gain nothing from a Gherkin layer.

The suite currently runs against [SauceDemo](https://www.saucedemo.com) for UI tests and [reqres.in](https://reqres.in) for API tests. Both are set through environment variables, so you can repoint them without touching code.

## Tech Stack

| Purpose | Tool | Notes |
|---|---|---|
| Test runner | `@playwright/test` | Drives every category except load testing |
| Language (tests) | TypeScript | Functional, BDD steps, accessibility, non-functional, API |
| Language (load) | Plain JavaScript | Artillery processor only; see below |
| BDD | `playwright-bdd` | Not Cucumber.js |
| Load testing | `artillery` | UI load via its Playwright engine |
| Accessibility | `@axe-core/playwright` | WCAG 2.1 A/AA rule sets |
| Security scanning | OWASP ZAP | Via GitHub Actions; no local install required |
| Config / secrets | `dotenv` | Loaded in `playwright.config.ts` |

**Why the load test is plain JavaScript.** Artillery loads its processor file straight through Node, so it can't import the TypeScript Page Object classes in `pages/` without transpilation tooling like `ts-node`, which isn't set up here. `load/ui-load-test.js` therefore re-implements the login interaction inline with Playwright locators instead of importing `LoginPage.ts`. That's real duplication, and it's covered under Known Limitations.

**Why `playwright-bdd` and not Cucumber.js.** Cucumber.js brings its own execution engine and its own reports, so you end up maintaining two runners, two report formats and two sets of config. `playwright-bdd` compiles `.feature` files into ordinary Playwright test files. BDD scenarios then run through the same runner, pick up the same `playwright.config.ts` (projects, retries, tracing, base URL), and land in the same HTML report as everything else.

## Project Structure

```
.
├── features/                       Gherkin feature files
│   ├── accessibility.feature
│   ├── cart.feature
│   ├── login.feature
│   └── non-functional.feature
├── steps/                          Step definitions for the above
│   ├── accessibility.steps.ts
│   ├── cart.steps.ts
│   ├── fixtures.ts                 Shared custom `test` instance
│   ├── login.steps.ts
│   ├── navigation.steps.ts         Shared "I am on the ..." step
│   └── non-functional.steps.ts
├── pages/                          Page Object Models (shared)
│   ├── LoginPage.ts
│   └── InventoryPage.ts
├── tests/
│   ├── non-functional/
│   │   ├── responsive.spec.ts
│   │   ├── security.spec.ts
│   │   ├── visual.spec.ts
│   │   └── visual.spec.ts-snapshots/    Committed visual baselines
│   └── api/                        HTTP-only tests, no browser
│       └── products.api.spec.ts
├── load/
│   ├── ui-load-test.yml            Artillery scenario config
│   ├── ui-load-test.js             Artillery processor (plain JS)
│   └── report.json                 Generated output (gitignored)
├── .github/workflows/
│   ├── playwright.yml              Full suite on push / PR
│   ├── update-snapshots.yml        Regenerate visual baselines (manual)
│   └── zap-baseline-scan.yml       OWASP ZAP scan (manual)
├── .features-gen/                  Generated Playwright specs (gitignored)
├── playwright.config.ts
├── package.json
└── .env                            Local only (gitignored)
```

`.features-gen/` holds the Playwright test files compiled from `features/`. It's generated output and isn't committed. See [Running Tests](#running-tests) for how it gets regenerated.

## Getting Started

### Prerequisites

- Node.js LTS
- npm

### Install

```bash
git clone https://github.com/TriadGroupPlc/playwright-automation-framework.git
cd playwright-automation-framework
npm install
npx playwright install --with-deps
```

`npx playwright install` pulls down the Chromium, Firefox and WebKit binaries. It's separate from `npm install` and you need it before the first run.

### Environment variables

Create a `.env` file at the project root. It's gitignored and should never be committed. All five variables below are required:

```
BASE_URL=https://www.saucedemo.com
API_BASE_URL=https://reqres.in

SAUCE_USERNAME=standard_user
SAUCE_PASSWORD=secret_sauce

REQRES_API_KEY=<your reqres.in API key>
```

| Variable | Used by |
|---|---|
| `BASE_URL` | Shared `baseURL` for all browser projects; Artillery load test target |
| `API_BASE_URL` | `baseURL` for the `api` project only |
| `SAUCE_USERNAME` / `SAUCE_PASSWORD` | The shared BDD navigation step, load test |
| `REQRES_API_KEY` | API authentication test |

There's no `.env.example` committed; the block above is the reference. A missing variable won't give you a clear error. It comes through as an empty string, so a login test fails on an unexpected page state rather than on a config message. If tests start failing in ways that make no sense, check `.env` first.

### BDD test generation

Playwright never reads `.feature` files. `playwright-bdd` compiles them into real Playwright specs under `.features-gen/`, and only those generated files get executed.

This happens automatically. `package.json` defines a `pretest` script, which npm runs before `test` on every invocation, so `npm test` always regenerates from whatever is currently in `features/` and `steps/`. A fresh clone needs no extra step, and there's nothing to remember after editing a feature file.

To regenerate on its own:

```bash
npx bddgen
```

One caveat. The hook is attached to `npm test`. Running `npx playwright test` directly skips npm scripts entirely, so you get whatever is already sitting in `.features-gen/`, or on a clean checkout no BDD tests at all and a lower test count with no error to explain it. Use `npm test` unless you have a reason not to.

## Running Tests

### Everything

```bash
npm test
```

That maps to `playwright test`, with `bddgen` running first through the `pretest` hook, so BDD scenarios are always built from current source.

The full suite is 68 tests across 7 Playwright projects.

### By category

Projects are named `<category>-<browser>`. Pass one or more `--project` flags:

```bash
# All BDD scenarios (functional and accessibility)
npx playwright test --project=bdd-chromium
npx playwright test --project=bdd-chromium --project=bdd-firefox --project=bdd-webkit

# One feature only, by its Feature name
npx playwright test --project=bdd-chromium -g "Accessibility"
npx playwright test --project=bdd-chromium -g "Cart"

# Non-functional (performance, visual, responsive, security)
npx playwright test --project=nf-chromium

# API (no browser)
npx playwright test --project=api
```

Full project list:

| Category | Projects |
|---|---|
| BDD (functional, accessibility) | `bdd-chromium`, `bdd-firefox`, `bdd-webkit` |
| Non-functional | `nf-chromium`, `nf-firefox`, `nf-webkit` |
| API | `api` |

Flags can be passed through `npm test` after `--`:

```bash
npm test -- --project=bdd-chromium
npm test -- --headed
npm test -- --list
```

### Viewing the report

```bash
npm run test:report
```

Maps to `playwright show-report`. It serves the HTML report from the last run and blocks until you stop it. Traces are only captured on first retry, so you'll have a trace for anything that failed and was retried.

### Load test

```bash
npm run test:load
```

Maps to `artillery run --dotenv .env load/ui-load-test.yml`. You need the `--dotenv` flag. `ui-load-test.yml` resolves its target through `{{ $processEnvironment.BASE_URL }}`, and Artillery validates that config before the processor file gets a chance to call `dotenv`. Run `artillery run load/ui-load-test.yml` without it and you get `"config.target" is required`.

The current profile is 30 seconds at an arrival rate of 2 virtual users per second, each running the `loginFlow` function through a real browser.

### Security scan

No local command for this one. The ZAP baseline scan only runs through GitHub Actions:

**Actions** tab → **ZAP Baseline Security Scan** → **Run workflow**

## Testing Categories Covered

### Functional

Login and cart operations against SauceDemo, written entirely in Gherkin. One feature file per domain.

`features/cart.feature` holds two Scenario Outlines, each covering three products: adding an item and checking the cart badge reads `1`, and removing an item and checking the badge disappears. The remove outline seeds its own state through an `And "<item>" is in the cart` step rather than depending on the add scenario having run, so the scenarios stay independent and can run in any order.

`features/login.feature` holds two Scenario Outlines: one for a successful login, one for the ways a login can fail. The failing outline covers an unknown user, a locked-out account, an empty username, an empty password, and a valid user with the wrong password. It asserts only that an error appears, not which error, so adding a row is cheap.

Credentials sit as literal values in the Examples tables. SauceDemo prints them on its own login page, so there's nothing to protect, and keeping them literal is what makes the tables readable and easy to extend. For anything that is genuinely sensitive, the step definition resolves a value written as `${SOME_VAR}` from the environment instead:

```gherkin
Examples:
  | username          | password          |
  | ${ADMIN_USERNAME} | ${ADMIN_PASSWORD} |
```

Anything not in that form is passed through as written. A `${VAR}` reference to a variable that isn't set throws, rather than silently logging in as an empty string.

Product names in `cart.feature` are plain literals. They aren't credentials, so there's nothing to keep out of the file.

Step definitions live in `steps/`, one file per feature, and they drive the Page Object classes in `pages/` rather than locators directly.

`steps/navigation.steps.ts` is the exception, holding a single step shared by every feature:

```gherkin
Given I am on the "login page"
Given I am on the "inventory page"
```

`inventory page` performs a real login with `SAUCE_USERNAME` and `SAUCE_PASSWORD`, since that is the only way to reach it. An unrecognised page name throws and names the ones it knows, rather than leaving the browser on a blank page for a later step to fail on confusingly.

### Accessibility

`features/accessibility.feature`, written in Gherkin like the functional suites and running in the same `bdd-*` projects.

A Scenario Outline runs an axe-core scan against both the login page and the inventory page, asserting zero violations across the `wcag2a`, `wcag2aa`, `wcag21a` and `wcag21aa` rule sets. Adding another page is one row in the Examples table, provided the shared navigation step knows how to reach it.

A separate Scenario drives the login form with Tab and Enter only, checking focus lands in the right place at each step and that Enter submits. It stays a plain Scenario rather than an Outline because there is one keyboard path through the form, not a set of cases. It catches focus-order and keyboard-trap problems a static rule scan will miss.

### Non-functional

Three specs under `tests/non-functional/`, plus performance in `features/non-functional.feature`.

**Performance** is a tripwire rather than a benchmark, and is written in Gherkin. It asserts the login page loads inside 10 seconds, which is there to catch something catastrophic like a broken deploy. Use the load test if you want real numbers. It does not use the shared `I am on the "..."` navigation step, because that step navigates without exposing how long it took; the `When` step does its own timed `page.goto` and hands the elapsed time to the `Then` step through a scenario-scoped fixture.

**Visual regression** works two ways. There's a pixel screenshot comparison scoped to Chromium (see Known Limitations), and an ARIA snapshot that captures the page's accessibility tree as text. The ARIA snapshot is platform-independent, so it runs on all three browsers and picks up structural changes without any of the font-rendering fragility that comes with pixel comparison.

**Responsive** checks the login form is usable at a 375×667 mobile viewport and a 1920×1080 desktop viewport.

**Security headers** asserts the page is served over HTTPS. There's a second test for `strict-transport-security` that sits skipped, with the reason written inline. See Known Limitations.

### Load

Artillery drives a real browser through its Playwright engine instead of firing bare HTTP requests. The reported metrics are therefore genuine browser measurements: Core Web Vitals covering TTFB, FCP, LCP, INP and CLS, captured while the login flow runs under concurrent load. An HTTP-level load tool can't produce these, because the numbers depend on rendering.

### Security

OWASP ZAP baseline scan, run through GitHub Actions so nobody needs ZAP or Docker installed locally. The baseline scan is passive. It spiders the target and reports on headers, cookies, information disclosure and similar issues, without attempting active exploitation.

The action runs on its defaults, so findings get filed as a GitHub Issue titled *ZAP Scan Baseline Report*, and the scan won't fail the workflow (`fail_action` defaults to `false`). It reports findings without blocking anything.

### API

`tests/api/products.api.spec.ts` covers API-key authentication against reqres.in using Playwright's `request` fixture, so no browser starts. Two tests: a request with no API key should return 401, and a request with a valid key should return 200. The `api` project overrides `baseURL` to `API_BASE_URL`, since it points at a different host from the UI tests.

## CI/CD

Three workflows under `.github/workflows/`:

| Workflow | Trigger | Purpose |
|---|---|---|
| `playwright.yml` | Push and PR to `main` / `master` | Full test suite |
| `update-snapshots.yml` | `workflow_dispatch` (manual) | Regenerate the Linux visual baseline |
| `zap-baseline-scan.yml` | `workflow_dispatch` (manual) | OWASP ZAP baseline scan |

`playwright.yml` calls `npm test` instead of `npx playwright test`. That matters. The `pretest` hook regenerates the BDD specs on the runner, and since those specs aren't committed, calling Playwright directly would quietly leave them out. The job runs on `ubuntu-latest` with `forbidOnly` enabled, two retries and a single worker, then uploads the HTML report as an artifact whatever the outcome. Retries soak up genuine flakiness. One worker keeps timing-sensitive tests stable on a shared runner.

`update-snapshots.yml` regenerates the Chromium pixel baseline on Linux, matching the CI runner's font rendering, which no Windows or macOS machine can reproduce. It uploads the PNG as an artifact and stops there. Not committing is deliberate: a baseline defines what "correct" looks like, so somebody should look at it before it becomes the reference. Download the artifact, check the screenshot, then commit it to `tests/non-functional/visual.spec.ts-snapshots/`.

### Required repository configuration

CI won't pass until these exist under **Settings → Secrets and variables → Actions**. Note the two separate tabs.

**Variables** tab:

| Variable | Value |
|---|---|
| `BASE_URL` | `https://www.saucedemo.com` |
| `API_BASE_URL` | `https://reqres.in` |

**Secrets** tab:

| Secret |
|---|
| `SAUCE_USERNAME` |
| `SAUCE_PASSWORD` |
| `REQRES_API_KEY` |

The split is deliberate. Secrets get masked in workflow logs, with every occurrence replaced by `***`. That's what you want for credentials. For a base URL it's actively unhelpful: masked URLs make failure output hard to read, and would redact the target from the ZAP scan report, which is a report about that URL. Variables aren't masked, so they stay readable.

There's a second consequence. Variables are available to `pull_request` runs from forks; Secrets aren't. Any test depending on credentials will fail on a fork PR. That's a GitHub security boundary and no amount of config changes it.

## Known Limitations / Trade-offs

**Login logic is duplicated.** `pages/LoginPage.ts` is the canonical implementation. `load/ui-load-test.js` re-implements the same interaction inline in plain JavaScript, because Artillery can't import TypeScript without transpilation tooling that isn't configured here. Change the login UI (rename a placeholder, restructure the form) and both files need updating. Nothing enforces that. The only signal you get is the load test breaking.

**The HSTS check is skipped rather than passing.** `tests/non-functional/security.spec.ts` contains a skipped test for the `strict-transport-security` header. SauceDemo's static content is served through infrastructure that doesn't set it. The assertion itself is correct and the gap is in the site, so the test stays in place, skipped, with the reason documented inline. Any real application under test should have this check enabled and passing.

**The inventory page fails its WCAG scan, and that row is skipped.** `features/accessibility.feature` scans both the login page and the inventory page. The inventory row is skipped because SauceDemo's product-sort dropdown has no accessible name, failing axe's `select-name` rule at critical impact and breaking WCAG 4.1.2. It fails identically on all three browsers, so it is deterministic rather than flaky. As with the HSTS check, the assertion is correct and the defect is in the site, so the row stays in place tagged `@skip` with the reason documented inline rather than being deleted. The login page row still runs on all three browsers.

**Pixel visual regression covers Chromium only.** Pixel baselines are specific to both browser and operating system, so full coverage would mean maintaining nine PNGs (three browsers × three platforms) and regenerating all of them on every legitimate UI change. The pixel test is scoped to `nf-chromium` instead. The ARIA structural snapshot still runs on all three browsers, so structural regressions get caught everywhere. Per-browser rendering differences don't.

**The WebKit keyboard-focus scenario is flaky in CI.** `Login form is usable with the keyboard alone` fails occasionally under `bdd-webkit` on Linux, where the first `Tab` press can race the document acquiring focus. It passes on retry and doesn't fail the build, so it hasn't been root-caused. It leans on the retry policy instead of being deterministic.

**No TypeScript configuration.** There's no `tsconfig.json` and `@types/node` isn't installed, so editors flag `Cannot find name 'process'` in any file reading environment variables. Playwright transpiles without type-checking, so test execution is unaffected. It's editor noise. Installing `@types/node` clears it.
