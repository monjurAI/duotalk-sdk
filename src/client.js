/**
 * DuoTalk Developer SDK (MIT Licensed)
 * Docs: https://theduotalk.io/developers
 */

const DEFAULT_BASE_URL = "https://theduotalk.io/api/v1.php";

export class DuoTalkClient {
  constructor({ apiKey = process.env.DUOTALK_API_KEY, baseUrl = DEFAULT_BASE_URL } = {}) {
    if (!apiKey) {
      throw new Error("Missing DuoTalk API key. Set DUOTALK_API_KEY or pass { apiKey }.");
    }
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  async request(payload) {
    const res = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`DuoTalk API HTTP ${res.status}: ${await res.text()}`);
    }
    return res.json();
  }

  /** Check current account balance. */
  async getBalance() {
    return this.request({ action: "get_balance" });
  }

  /** Request a private virtual SMS number for a country and service. */
  async requestNumber({ country, service, type = "short_term" }) {
    return this.request({
      action: "get_number",
      country,
      service,
      type,
    });
  }

  /** Fetch the incoming SMS verification code (OTP) for an active order. */
  async getOtp({ orderId }) {
    return this.request({
      action: "get_sms",
      order_id: orderId,
    });
  }

  /** Poll until an SMS code arrives or timeout elapses. */
  async waitForOtp({ orderId, intervalMs = 5000, timeoutMs = 120000 }) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const result = await this.getOtp({ orderId });
      if (result?.code || result?.sms_code) {
        return result;
      }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
    throw new Error(`Timed out waiting for OTP on order ${orderId}`);
  }
}
