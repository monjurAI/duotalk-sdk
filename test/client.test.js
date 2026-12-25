import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { DuoTalkClient } from "../src/client.js";

const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_API_KEY = process.env.DUOTALK_API_KEY;

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    async json() {
      return body;
    },
    async text() {
      return typeof body === "string" ? body : JSON.stringify(body);
    },
  };
}

function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return handler(url, options, calls.length);
  };
  return calls;
}

describe("DuoTalkClient", () => {
  beforeEach(() => {
    delete process.env.DUOTALK_API_KEY;
  });

  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
    if (ORIGINAL_API_KEY === undefined) {
      delete process.env.DUOTALK_API_KEY;
    } else {
      process.env.DUOTALK_API_KEY = ORIGINAL_API_KEY;
    }
  });

  describe("constructor validation", () => {
    it("throws when no API key is provided and DUOTALK_API_KEY is unset", () => {
      assert.throws(
        () => new DuoTalkClient(),
        /Missing DuoTalk API key/
      );
    });

    it("accepts an explicit apiKey", () => {
      const client = new DuoTalkClient({ apiKey: "test_key_explicit" });
      assert.equal(client.apiKey, "test_key_explicit");
      assert.equal(client.baseUrl, "https://theduotalk.io/api/v1.php");
    });

    it("reads DUOTALK_API_KEY from the environment", () => {
      process.env.DUOTALK_API_KEY = "test_key_from_env";
      const client = new DuoTalkClient();
      assert.equal(client.apiKey, "test_key_from_env");
    });

    it("accepts a custom baseUrl", () => {
      const client = new DuoTalkClient({
        apiKey: "test_key",
        baseUrl: "https://example.test/api",
      });
      assert.equal(client.baseUrl, "https://example.test/api");
    });
  });

  describe("getBalance()", () => {
    it("POSTs get_balance with a Bearer token and returns JSON", async () => {
      const payload = { status: "ok", balance: "12.50", currency: "USD" };
      const calls = mockFetch(() => jsonResponse(payload));
      const client = new DuoTalkClient({ apiKey: "test_key" });

      const result = await client.getBalance();

      assert.deepEqual(result, payload);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://theduotalk.io/api/v1.php");
      assert.equal(calls[0].options.method, "POST");
      assert.equal(calls[0].options.headers["Content-Type"], "application/json");
      assert.equal(calls[0].options.headers.Authorization, "Bearer test_key");
      assert.deepEqual(JSON.parse(calls[0].options.body), { action: "get_balance" });
    });
  });

  describe("requestNumber()", () => {
    it("POSTs get_number with country, service, and default type", async () => {
      const payload = {
        order_id: "dt_98421",
        number: "+1 (555) 014-8920",
        country: "US",
        status: "waiting_sms",
      };
      const calls = mockFetch(() => jsonResponse(payload));
      const client = new DuoTalkClient({ apiKey: "test_key" });

      const result = await client.requestNumber({
        country: "US",
        service: "custom",
      });

      assert.deepEqual(result, payload);
      assert.deepEqual(JSON.parse(calls[0].options.body), {
        action: "get_number",
        country: "US",
        service: "custom",
        type: "short_term",
      });
    });

    it("forwards a custom number type", async () => {
      const calls = mockFetch(() =>
        jsonResponse({ order_id: "dt_1", number: "+1 (555) 014-0000" })
      );
      const client = new DuoTalkClient({ apiKey: "test_key" });

      await client.requestNumber({
        country: "GB",
        service: "telegram",
        type: "long_term",
      });

      assert.equal(JSON.parse(calls[0].options.body).type, "long_term");
    });
  });

  describe("getOtp()", () => {
    it("POSTs get_sms with the order_id", async () => {
      const payload = {
        order_id: "dt_98421",
        code: "482916",
        message: "Your verification code is 482916",
      };
      const calls = mockFetch(() => jsonResponse(payload));
      const client = new DuoTalkClient({ apiKey: "test_key" });

      const result = await client.getOtp({ orderId: "dt_98421" });

      assert.deepEqual(result, payload);
      assert.deepEqual(JSON.parse(calls[0].options.body), {
        action: "get_sms",
        order_id: "dt_98421",
      });
    });
  });

  describe("waitForOtp()", () => {
    it("polls until a code arrives", async () => {
      const calls = mockFetch((_url, _options, n) => {
        if (n < 3) {
          return jsonResponse({ order_id: "dt_98421", status: "waiting_sms" });
        }
        return jsonResponse({
          order_id: "dt_98421",
          code: "482916",
          message: "Your verification code is 482916",
        });
      });
      const client = new DuoTalkClient({ apiKey: "test_key" });

      const result = await client.waitForOtp({
        orderId: "dt_98421",
        intervalMs: 10,
        timeoutMs: 1000,
      });

      assert.equal(result.code, "482916");
      assert.equal(calls.length, 3);
    });

    it("accepts sms_code as a successful OTP field", async () => {
      mockFetch(() =>
        jsonResponse({ order_id: "dt_98421", sms_code: "111222" })
      );
      const client = new DuoTalkClient({ apiKey: "test_key" });

      const result = await client.waitForOtp({
        orderId: "dt_98421",
        intervalMs: 10,
        timeoutMs: 200,
      });

      assert.equal(result.sms_code, "111222");
    });

    it("throws when the OTP does not arrive before timeout", async () => {
      mockFetch(() =>
        jsonResponse({ order_id: "dt_98421", status: "waiting_sms" })
      );
      const client = new DuoTalkClient({ apiKey: "test_key" });

      await assert.rejects(
        () =>
          client.waitForOtp({
            orderId: "dt_98421",
            intervalMs: 15,
            timeoutMs: 40,
          }),
        /Timed out waiting for OTP on order dt_98421/
      );
    });
  });

  describe("HTTP error handling", () => {
    it("throws with status and body when the API returns a non-OK response", async () => {
      mockFetch(() =>
        jsonResponse("invalid api key", { ok: false, status: 401 })
      );
      const client = new DuoTalkClient({ apiKey: "bad_key" });

      await assert.rejects(
        () => client.getBalance(),
        /DuoTalk API HTTP 401: invalid api key/
      );
    });

    it("surfaces 500-level failures from requestNumber()", async () => {
      mockFetch(() =>
        jsonResponse("upstream unavailable", { ok: false, status: 503 })
      );
      const client = new DuoTalkClient({ apiKey: "test_key" });

      await assert.rejects(
        () => client.requestNumber({ country: "US", service: "custom" }),
        /DuoTalk API HTTP 503: upstream unavailable/
      );
    });
  });
});
