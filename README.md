# DuoTalk Developer SDK & CLI

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Node 18+](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](https://nodejs.org/)
[![CI](https://github.com/monjurAI/duotalk-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/monjurAI/duotalk-sdk/actions/workflows/ci.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/monjurAI/duotalk-sdk/pulls)
[![Docs](https://img.shields.io/badge/docs-theduotalk.io%2Fdevelopers-6f42c1.svg)](https://theduotalk.io/developers)

An open-source, MIT-licensed Node.js SDK, CLI, and Python starter for the **[DuoTalk secure SMS verification API for privacy](https://theduotalk.io/developers)**.

Built for developers, QA teams, and privacy-focused workflows that need private virtual phone numbers and programmatic SMS OTP retrieval without exposing a personal phone number.

![DuoTalk CLI Demo](./assets/duotalk-cli-demo.gif)

## Features

- Zero-dependency Node.js 18+ client (`src/client.js`) with TypeScript declarations
- Command-line helper (`bin/duotalk.js`) for checking balance, requesting virtual numbers, and reading OTPs
- Playwright and Cypress SMS OTP E2E templates for CI
- Pure-stdlib Python example (`examples/python_otp.py`)
- Simple Bearer-token authentication against `POST https://theduotalk.io/api/v1.php`
- Built for privacy, automated QA testing, and verifying your own accounts

## Quick Start

1. Get your API key from **[DuoTalk Developers](https://theduotalk.io/developers)**.
2. Copy `.env.example` to `.env` and set your key:

```bash
cp .env.example .env
export DUOTALK_API_KEY="your_duotalk_api_key_here"
```

3. Install from source (npm publish is prepared separately):

```bash
git clone https://github.com/monjurAI/duotalk-sdk.git
cd duotalk-sdk
```

## Node.js SDK

```js
import { DuoTalkClient } from "./src/client.js";

const client = new DuoTalkClient({
  apiKey: process.env.DUOTALK_API_KEY,
});

// Check account balance
const balance = await client.getBalance();

// Request a private virtual SMS number
const order = await client.requestNumber({
  country: "US",
  service: "custom",
});

// Wait for the SMS verification code in your private DuoTalk inbox
const otp = await client.waitForOtp({ orderId: order.order_id });
console.log({ balance, order, otp });
```

See [`examples/node-otp.js`](./examples/node-otp.js) for a complete runnable script.

## CLI Usage

```bash
node bin/duotalk.js balance
node bin/duotalk.js number US custom
node bin/duotalk.js otp <order_id>
```

After a global or `npx` install, the same commands are available as `duotalk balance`, `duotalk number US custom`, and `duotalk otp <order_id>`.

## Playwright E2E SMS OTP Testing

Use a fresh DuoTalk virtual number in each Playwright run, poll `waitForOtp()`, extract the 6-digit code, and assert that signup verification succeeded.

```js
import { test, expect } from "@playwright/test";
import { DuoTalkClient } from "duotalk-sdk";

test("verifies SMS OTP with a DuoTalk number", async ({ page }) => {
  const client = new DuoTalkClient({ apiKey: process.env.DUOTALK_API_KEY });
  const order = await client.requestNumber({ country: "US", service: "custom" });

  await page.goto(`${process.env.TEST_APP_URL}/signup`);
  await page.getByLabel(/phone/i).fill(order.number);
  await page.getByRole("button", { name: /send code|continue/i }).click();

  const sms = await client.waitForOtp({ orderId: order.order_id });
  const otp = String(sms.code || sms.sms_code || sms.message || "").match(/\b(\d{6})\b/)[1];

  await page.getByLabel(/code|otp/i).fill(otp);
  await page.getByRole("button", { name: /verify|confirm/i }).click();
  await expect(page.getByText(/verified|welcome|success/i)).toBeVisible();
});
```

Full template: [`examples/playwright-sms-otp.spec.js`](./examples/playwright-sms-otp.spec.js)

Required env vars: `DUOTALK_API_KEY`, `TEST_APP_URL`. Never hardcode API keys.

## Cypress E2E SMS OTP Testing

Call `DuoTalkClient` from `cy.task()` in `cypress.config.js`, then drive the signup UI from the spec:

```js
// cypress.config.js (setupNodeEvents)
on("task", {
  async duotalkRequestNumber() {
    const { DuoTalkClient } = await import("duotalk-sdk");
    const client = new DuoTalkClient({ apiKey: process.env.DUOTALK_API_KEY });
    return client.requestNumber({ country: "US", service: "custom" });
  },
  async duotalkWaitForOtp({ orderId }) {
    const { DuoTalkClient } = await import("duotalk-sdk");
    const client = new DuoTalkClient({ apiKey: process.env.DUOTALK_API_KEY });
    return client.waitForOtp({ orderId });
  },
});
```

```js
cy.task("duotalkRequestNumber").then((order) => {
  cy.visit("/signup");
  cy.get('input[type="tel"]').type(order.number);
  cy.contains("button", /send code|continue/i).click();

  cy.task("duotalkWaitForOtp", { orderId: order.order_id }).then((sms) => {
    const otp = String(sms.code || sms.sms_code || sms.message || "").match(/\b(\d{6})\b/)[1];
    cy.get('input[autocomplete="one-time-code"]').type(otp);
    cy.contains("button", /verify|confirm/i).click();
    cy.contains(/verified|welcome|success/i).should("be.visible");
  });
});
```

Full template: [`examples/cypress-sms-otp.cy.js`](./examples/cypress-sms-otp.cy.js)

## GitHub Actions CI/CD

Store `DUOTALK_API_KEY` as a repository secret and run Playwright OTP tests on every push and pull request. A ready-to-copy workflow lives at [`examples/github-actions-otp-e2e.yml`](./examples/github-actions-otp-e2e.yml).

```yaml
env:
  DUOTALK_API_KEY: ${{ secrets.DUOTALK_API_KEY }}
  TEST_APP_URL: http://127.0.0.1:3000
steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-node@v4
    with:
      node-version: "20"
  - run: npm ci
  - run: npx playwright install --with-deps chromium
  - run: npx playwright test tests/sms-otp.spec.js
```

This SDK's own unit tests run in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Python Example

```bash
DUOTALK_API_KEY="your_duotalk_api_key_here" python3 examples/python_otp.py
```

The Python starter uses only the standard library. See [`examples/python_otp.py`](./examples/python_otp.py).

## TypeScript Support

Type declarations ship in [`types/index.d.ts`](./types/index.d.ts):

```ts
import { DuoTalkClient, RequestNumberResponse, OtpResponse } from "duotalk-sdk";

const client = new DuoTalkClient({ apiKey: process.env.DUOTALK_API_KEY });
const order: RequestNumberResponse = await client.requestNumber({
  country: "US",
  service: "custom",
});
const otp: OtpResponse = await client.waitForOtp({ orderId: order.order_id });
```

`package.json` exposes `"types": "./types/index.d.ts"` for editors and `tsc`.

## Links

- Website: [DuoTalk](https://theduotalk.io/)
- Developer API & Documentation: [theduotalk.io/developers](https://theduotalk.io/developers)
- Business & Volume Plans: [theduotalk.io/business](https://theduotalk.io/business)

## Contributing

Pull requests are welcome. Please keep examples free of real API keys, add or update tests for client changes, and run:

```bash
npm test
npm run check
python3 -m py_compile examples/python_otp.py
npm pack --dry-run
```

## License

MIT © 2026 [DuoTalk](https://theduotalk.io/). Use of the DuoTalk API is subject to DuoTalk's acceptable use policy.
