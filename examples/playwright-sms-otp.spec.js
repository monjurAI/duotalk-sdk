/**
 * Playwright E2E: SMS OTP verification with a DuoTalk private virtual number.
 *
 * Copy this file into your Playwright suite (for example `tests/sms-otp.spec.js`).
 *
 * Required environment variables (never hardcode secrets):
 *   DUOTALK_API_KEY  — DuoTalk API key from https://theduotalk.io/developers
 *   TEST_APP_URL     — Base URL of the app under test, e.g. http://localhost:3000
 *
 * Install:
 *   npm install -D @playwright/test
 *   npm install duotalk-sdk
 *
 * Run:
 *   DUOTALK_API_KEY=... TEST_APP_URL=http://localhost:3000 npx playwright test tests/sms-otp.spec.js
 */

import { test, expect } from "@playwright/test";
import { DuoTalkClient } from "duotalk-sdk";

const APP_URL = process.env.TEST_APP_URL;

test.describe("SMS OTP signup with a DuoTalk virtual number", () => {
  test("requests a number, submits the 6-digit OTP, and lands in a verified session", async ({
    page,
  }) => {
    if (!process.env.DUOTALK_API_KEY) {
      throw new Error("Set DUOTALK_API_KEY before running this test.");
    }
    if (!APP_URL) {
      throw new Error("Set TEST_APP_URL to the app under test.");
    }

    const client = new DuoTalkClient({
      apiKey: process.env.DUOTALK_API_KEY,
    });

    // 1. Request a private virtual SMS number for this test run.
    const order = await client.requestNumber({
      country: "US",
      service: "custom",
      type: "short_term",
    });

    expect(order.order_id, "DuoTalk should return an order_id").toBeTruthy();
    expect(order.number, "DuoTalk should return a phone number").toBeTruthy();

    // 2. Open the signup flow and fill the phone input with the virtual number.
    await page.goto(`${APP_URL}/signup`);
    await page.getByLabel(/phone/i).fill(order.number);
    await page.getByRole("button", { name: /send code|continue|verify/i }).click();

    // 3. Poll DuoTalk until the SMS OTP arrives (or the timeout elapses).
    const sms = await client.waitForOtp({
      orderId: order.order_id,
      intervalMs: 3000,
      timeoutMs: 120000,
    });

    // 4. Extract the 6-digit OTP from `code`, `sms_code`, or the raw SMS body.
    const raw = String(sms.code || sms.sms_code || sms.message || "");
    const match = raw.match(/\b(\d{6})\b/);
    expect(match, `Expected a 6-digit OTP in: ${raw}`).toBeTruthy();
    const otp = match[1];

    // 5. Submit the OTP and assert the user is verified / logged in.
    await page.getByLabel(/code|otp|verification/i).fill(otp);
    await page.getByRole("button", { name: /verify|confirm|submit/i }).click();

    await expect(page).toHaveURL(/dashboard|home|verified|welcome/i);
    await expect(
      page.getByText(/verified|welcome|success|logged in/i)
    ).toBeVisible();
  });
});
