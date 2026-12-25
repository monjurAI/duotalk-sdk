/**
 * Cypress E2E: SMS OTP verification with a DuoTalk private virtual number.
 *
 * DuoTalkClient uses Node `fetch`, so call it from `cy.task()` in
 * `cypress.config.js` — never from the browser bundle.
 *
 * ---------------------------------------------------------------------------
 * cypress.config.js
 * ---------------------------------------------------------------------------
 *
 *   const { defineConfig } = require("cypress");
 *
 *   module.exports = defineConfig({
 *     e2e: {
 *       baseUrl: process.env.TEST_APP_URL || "http://localhost:3000",
 *       setupNodeEvents(on) {
 *         on("task", {
 *           async duotalkRequestNumber({ country = "US", service = "custom" } = {}) {
 *             const { DuoTalkClient } = await import("duotalk-sdk");
 *             const client = new DuoTalkClient({
 *               apiKey: process.env.DUOTALK_API_KEY,
 *             });
 *             return client.requestNumber({ country, service, type: "short_term" });
 *           },
 *           async duotalkWaitForOtp({ orderId, intervalMs = 3000, timeoutMs = 120000 }) {
 *             const { DuoTalkClient } = await import("duotalk-sdk");
 *             const client = new DuoTalkClient({
 *               apiKey: process.env.DUOTALK_API_KEY,
 *             });
 *             return client.waitForOtp({ orderId, intervalMs, timeoutMs });
 *           },
 *         });
 *       },
 *     },
 *   });
 *
 * Required environment variables (never hardcode secrets):
 *   DUOTALK_API_KEY  — DuoTalk API key from https://theduotalk.io/developers
 *   TEST_APP_URL     — Base URL of the app under test
 *
 * Run:
 *   DUOTALK_API_KEY=... TEST_APP_URL=http://localhost:3000 npx cypress run --spec cypress/e2e/sms-otp.cy.js
 */

describe("SMS OTP signup with a DuoTalk virtual number", () => {
  it("requests a number, submits the 6-digit OTP, and lands in a verified session", () => {
    // 1. Request a private virtual SMS number from the Node task.
    cy.task("duotalkRequestNumber", { country: "US", service: "custom" }).then(
      (order) => {
        expect(order.order_id, "DuoTalk order_id").to.exist;
        expect(order.number, "DuoTalk virtual number").to.exist;

        // 2. Fill the signup phone input with the virtual number.
        cy.visit("/signup");
        cy.get('input[name="phone"], input[type="tel"], [aria-label*="phone" i]')
          .first()
          .clear()
          .type(order.number);
        cy.contains("button", /send code|continue|verify/i).click();

        // 3. Poll DuoTalk until the SMS OTP arrives.
        cy.task(
          "duotalkWaitForOtp",
          { orderId: order.order_id, intervalMs: 3000, timeoutMs: 120000 },
          { timeout: 130000 }
        ).then((sms) => {
          // 4. Extract the 6-digit OTP from `code`, `sms_code`, or the SMS body.
          const raw = String(sms.code || sms.sms_code || sms.message || "");
          const match = raw.match(/\b(\d{6})\b/);
          expect(match, `Expected a 6-digit OTP in: ${raw}`).to.exist;
          const otp = match[1];

          // 5. Submit the OTP and assert verification / login success.
          cy.get(
            'input[name="code"], input[name="otp"], input[autocomplete="one-time-code"]'
          )
            .first()
            .clear()
            .type(otp);
          cy.contains("button", /verify|confirm|submit/i).click();

          cy.url().should("match", /dashboard|home|verified|welcome/i);
          cy.contains(/verified|welcome|success|logged in/i).should("be.visible");
        });
      }
    );
  });
});
