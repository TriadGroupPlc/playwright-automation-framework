# Playwright Automation Framework

## Overview

A reusable, multi-category QA automation framework built on Playwright, intended for org-wide adoption rather than a single project. It covers functional, accessibility, non-functional, load, security, and API testing from one codebase and one dependency set.

The framework deliberately mixes two authoring styles rather than standardising on one:

- **BDD (Gherkin)** for behaviour that benefits from being readable by non-engineers — primarily login flows, where the scenarios double as living documentation of expected behaviour.
- **Plain Playwright specs** for everything else — cart operations, accessibility scans, performance checks, visual regression, API calls. These are cases where a Gherkin layer would add indirection without adding clarity.

Forcing every test into BDD tends to produce step definitions that exist only to satisfy the format. Keeping both styles available means each test is written at the altitude that suits it.

The current suite runs against [SauceDemo](https://www.saucedemo.com) for UI tests and [reqres.in](https://reqres.in) for API tests, both configured via environment variables so the target can be repointed without code changes.

## Tech Stack

| Concern | Tool | Notes |
|---|---|---|
| Test runner | `@playwright/test` | Drives every category except load testing |
| Language (tests) | TypeScript | Functional, BDD steps, accessibility, non-functional, API |
| Language (load) | Plain JavaScript | Artillery processor only — see note below |
| BDD | `playwright-bdd` | Not Cucumber.js |
| Load testing | `artillery` | UI load via its Playwright engine |
| Accessibility | `@axe-core/playwright` | WCAG 2.1 A/AA rule sets |
| Security scanning | OWASP ZAP | Via GitHub Actions; no local install required |
| Config / secrets | `dotenv` | Loaded in `playwright.config.ts` |

**Why the load test is plain JavaScript.** Artillery loads its processor file directly through Node, so it cannot import the TypeScript Page Object classes in `pages/` without additional transpilation tooling (`ts-node` or equivalent), which this project does not set up. `load/ui-load-test.js` therefore re-implements the login interaction inline using Playwright's locator API rather than importing `LoginPage.ts`. This is a real duplication and is listed under Known Limitations.

**Why `playwright-bdd` rather than Cucumber.js.** Cucumber.js runs its own execution engine and produces its own reports, which means maintaining two runners, two reporting formats, and two sets of configuration. `playwright-bdd` compiles `.feature` files into standard Playwright test files, so BDD scenarios execute through the same runner, honour the same `playwright.config.ts` (projects, retries, tracing, base URL), and appear in the same HTML report as everything else.

## Project Structure

```
.
├── features/                       Gherkin feature files
│   └── login.feature
├── steps/                          Step definitions for the above
│   └── login.steps.ts
├── pages/                          Page Object Models (shared)
│   ├── LoginPage.ts
│   └── InventoryPage.ts
├── tests/
│   ├── functional/                 Plain Playwright specs
│   │   └── login.spec.ts
│   ├── accessibility/              axe-core scans + keyboard navigation
│   │   └── login.a11y.spec.ts
│   ├── non-functional/
│   │   ├── performance.spec.ts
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

`.features-gen/` holds the Playwright test files compiled from `features/`. It is generated output and is not committed — see [Running Tests](#running-tests) for when it needs regenerating.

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

`npx playwright install` downloads the Chromium, Firefox, and WebKit browser binaries. It is separate from `npm install` and is required before the first run.

### Environment variables

Create a `.env` file at the project root. It is gitignored and must never be committed. All seven variables below are required:

```
BASE_URL=https://www.saucedemo.com
API_BASE_URL=https://reqres.in

SAUCE_USERNAME=standard_user
SAUCE_PASSWORD=secret_sauce
SAUCE_INVALID_USERNAME=invalid_user
SAUCE_INVALID_PASSWORD=wrong_password

REQRES_API_KEY=<your reqres.in API key>
```

| Variable | Used by |
|---|---|
| `BASE_URL` | Shared `baseURL` for all browser projects; Artillery load test target |
| `API_BASE_URL` | `baseURL` for the `api` project only |
| `SAUCE_USERNAME` / `SAUCE_PASSWORD` | Functional specs, accessibility specs, BDD valid-login step, load test |
| `SAUCE_INVALID_USERNAME` / `SAUCE_INVALID_PASSWORD` | BDD invalid-login step |
| `REQRES_API_KEY` | API authentication test |

There is no committed `.env.example`; the block above is the reference. A missing variable does not raise a clear error — it surfaces as an empty string, so a login test will fail on an unexpected page state rather than on a configuration message. Check `.env` first when tests fail in unfamiliar ways.

### BDD test generation

Playwright never reads `.feature` files. `playwright-bdd` compiles them into real Playwright specs under `.features-gen/`, and only those generated files are executed.

This is handled automatically. `package.json` defines a `pretest` script, which npm runs before `test` on every invocation, so `npm test` always regenerates the BDD specs from the current contents of `features/` and `steps/` first. A fresh clone needs no extra step, and there is nothing to remember after editing a feature file.

To regenerate without running tests:

```bash
npx bddgen
```

One caveat: the hook is tied to `npm test` specifically. Invoking Playwright directly with `npx playwright test` bypasses npm scripts, so it uses whatever happens to be in `.features-gen/` already — or finds no BDD tests at all on a clean checkout, reporting a lower test count without erroring. Prefer `npm test` unless you have a reason not to.

## Running Tests

### Everything

```bash
npm test
```

`npm test` maps to `playwright test`, preceded automatically by `bddgen` through the `pretest` hook, so BDD scenarios are always compiled from their current source before the run.

The full suite is 44 tests across 13 Playwright projects.

### By category

Projects are named `<category>-<browser>`. Pass one or more `--project` flags:

```bash
# BDD scenarios
npx playwright test --project=bdd-chromium
npx playwright test --project=bdd-chromium --project=bdd-firefox --project=bdd-webkit

# Functional specs
npx playwright test --project=spec-chromium

# Accessibility
npx playwright test --project=a11y-chromium

# Non-functional (performance, visual, responsive, security)
npx playwright test --project=nf-chromium

# API (no browser)
npx playwright test --project=api
```

Full project list:

| Category | Projects |
|---|---|
| BDD | `bdd-chromium`, `bdd-firefox`, `bdd-webkit` |
| Functional | `spec-chromium`, `spec-firefox`, `spec-webkit` |
| Accessibility | `a11y-chromium`, `a11y-firefox`, `a11y-webkit` |
| Non-functional | `nf-chromium`, `nf-firefox`, `nf-webkit` |
| API | `api` |

Flags can be passed through `npm test` after `--`:

```bash
npm test -- --project=spec-chromium
npm test -- --headed
npm test -- --list
```

### Viewing the report

```bash
npm run test:report
```

Maps to `playwright show-report`, which serves the HTML report from the last run and blocks until interrupted. Traces are captured on first retry only, so a trace exists for a test that failed and was retried.

### Load test

```bash
npm run test:load
```

Maps to `artillery run --dotenv .env load/ui-load-test.yml`. The `--dotenv` flag is required, not optional: `ui-load-test.yml` resolves its target through `{{ $processEnvironment.BASE_URL }}`, and Artillery validates that config before the processor file gets a chance to call `dotenv`. Running `artillery run load/ui-load-test.yml` without the flag fails with `"config.target" is required`.

The current profile is 30 seconds at an arrival rate of 2 virtual users per second, each running the `loginFlow` function through a real browser.

### Security scan

There is no local command. The ZAP baseline scan runs only through GitHub Actions:

**Actions** tab → **ZAP Baseline Security Scan** → **Run workflow**

## Testing Categories Covered

### Functional

Login and cart operations against SauceDemo.

- **BDD** (`features/login.feature`) — two scenarios: successful login with valid credentials, and failed login with invalid credentials. Credential values are not written in the Gherkin; the steps read them from environment variables, so the feature file reads `When I log in with valid credentials`.
- **Plain specs** (`tests/functional/login.spec.ts`) — three tests: login with valid credentials, add an item to the cart, remove an item from the cart. Both cart tests log in first via the `LoginPage` Page Object, then assert on the cart badge count.

### Accessibility

`tests/accessibility/login.a11y.spec.ts`, two tests:

- An axe-core scan of the login page asserting zero violations across the `wcag2a`, `wcag2aa`, `wcag21a`, and `wcag21aa` rule sets.
- A keyboard navigation test that tabs through username → password → login button, verifying focus lands correctly at each step and that Enter submits the form. This catches focus-order and keyboard-trap problems that a static rule scan cannot.

### Non-functional

Four specs, all under `tests/non-functional/`:

- **Performance** — a regression tripwire, not a benchmark. Asserts the login page loads within 10 seconds. It is designed to catch a catastrophic regression such as a broken deploy, not to measure real-world page speed. Use the load test for actual performance figures.
- **Visual regression** — two complementary approaches. A pixel screenshot comparison, scoped to Chromium only (see Known Limitations), and an ARIA snapshot that captures the page's accessibility tree as text. The ARIA snapshot is platform-independent, so it runs on all three browsers and catches structural changes without any of the font-rendering fragility of pixel comparison.
- **Responsive** — asserts the login form is usable at a 375×667 mobile viewport and a 1920×1080 desktop viewport.
- **Security headers** — asserts the page is served over HTTPS. A second test checking for `strict-transport-security` is present but skipped, with the reason documented inline; see Known Limitations.

### Load

Artillery driving a real browser through its Playwright engine, rather than firing bare HTTP requests. This means the reported metrics are genuine browser measurements — Core Web Vitals including TTFB, FCP, LCP, INP, and CLS — captured while the login flow executes under concurrent load. HTTP-level load tools cannot produce these, since the numbers depend on rendering.

### Security

OWASP ZAP baseline scan, run through GitHub Actions so no local ZAP or Docker installation is needed. The baseline scan is passive: it spiders the target and reports on headers, cookies, information disclosure, and similar issues without attempting active exploitation.

The action's defaults apply, which means findings are filed as a GitHub Issue titled *ZAP Scan Baseline Report*, and the scan does not fail the workflow (`fail_action` defaults to `false`) — it reports rather than gates.

### API

`tests/api/products.api.spec.ts`, testing API-key authentication against reqres.in using Playwright's `request` fixture — no browser is launched. Two tests: a request without an API key must return 401, and a request with a valid key must return 200. The `api` project overrides `baseURL` to `API_BASE_URL`, since it targets a different host from the UI tests.

## CI/CD

Three workflows under `.github/workflows/`:

| Workflow | Trigger | Purpose |
|---|---|---|
| `playwright.yml` | Push and PR to `main` / `master` | Full test suite |
| `update-snapshots.yml` | `workflow_dispatch` (manual) | Regenerate the Linux visual baseline |
| `zap-baseline-scan.yml` | `workflow_dispatch` (manual) | OWASP ZAP baseline scan |

`playwright.yml` invokes `npm test` rather than `npx playwright test`, so the `pretest` hook regenerates the BDD specs on the runner — they are not committed, and calling Playwright directly would silently omit them. It runs on `ubuntu-latest` with `forbidOnly` enabled, two retries, and a single worker, then uploads the HTML report as an artifact regardless of outcome. The retries absorb genuine flakiness; the single worker keeps timing-sensitive tests stable on a shared runner.

`update-snapshots.yml` regenerates the Chromium pixel baseline on Linux — matching the CI runner's font rendering, which a Windows or macOS machine cannot reproduce — and uploads the PNG as an artifact. It deliberately does not commit: a baseline defines what "correct" looks like, so it should be reviewed by a person before it becomes the reference. Download the artifact, check the screenshot, then commit it to `tests/non-functional/visual.spec.ts-snapshots/`.

### Required repository configuration

CI will not pass until these are set under **Settings → Secrets and variables → Actions**. Note the two separate tabs.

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
| `SAUCE_INVALID_USERNAME` |
| `SAUCE_INVALID_PASSWORD` |
| `REQRES_API_KEY` |

The split is intentional. Secrets are masked in workflow logs — every occurrence is replaced with `***`. That is exactly what you want for credentials, and actively unhelpful for a base URL: masked URLs make failure output hard to read, and would redact the target from the ZAP scan report, which is a report *about* that URL. Variables are not masked, so they stay legible.

A second consequence: Variables are available to `pull_request` runs from forks, whereas Secrets are not. Tests depending on credentials will fail on fork PRs. This is a GitHub security boundary, not a configuration error.

## Known Limitations / Trade-offs

**Login logic is duplicated.** The canonical implementation is `pages/LoginPage.ts` in TypeScript. `load/ui-load-test.js` re-implements the same interaction inline in plain JavaScript, because Artillery cannot import TypeScript without transpilation tooling that is not configured here. If the login UI changes — a renamed placeholder, a restructured form — both files must be updated. Nothing enforces this, and the load test failing is the only signal you would get.

**The HSTS check is skipped, not passing.** `tests/non-functional/security.spec.ts` contains a skipped test for the `strict-transport-security` header. SauceDemo's static content is served through infrastructure that does not set it. This is a genuine gap in the site under test, not a defect in the test — the assertion is correct and left in place, skipped, with the reason documented inline. Any real application under test should have this check enabled and passing.

**Pixel visual regression covers Chromium only.** Pixel baselines are specific to both browser and operating system, so full coverage would mean maintaining nine PNGs (three browsers × three platforms) and regenerating them on every legitimate UI change. The pixel test is therefore scoped to `nf-chromium`. The ARIA structural snapshot still runs on all three browsers, so cross-browser structural regressions are caught; per-browser *rendering* differences are not.

**The WebKit keyboard-focus test is intermittently flaky in CI.** `login form is fully keyboard accessible` occasionally fails on WebKit under Linux, where the first `Tab` press can race the document acquiring focus. It passes on retry and does not fail the build, so it has not been root-caused. It relies on the retry policy rather than being deterministic.

**No TypeScript configuration.** There is no `tsconfig.json` and `@types/node` is not installed, so editors report `Cannot find name 'process'` in files reading environment variables. Playwright transpiles without type-checking, so this does not affect test execution — it is editor noise only. Adding `@types/node` clears it.
