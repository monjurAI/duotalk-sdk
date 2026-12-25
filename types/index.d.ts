/**
 * Type declarations for the DuoTalk Developer SDK.
 * Docs: https://theduotalk.io/developers
 */

export interface DuoTalkClientOptions {
  /** DuoTalk API key. Defaults to `process.env.DUOTALK_API_KEY`. */
  apiKey?: string;
  /** Override the default API endpoint. */
  baseUrl?: string;
}

export interface DuoTalkRequestPayload {
  action: string;
  [key: string]: unknown;
}

export interface GetBalanceResponse {
  status?: string;
  balance?: string;
  currency?: string;
  [key: string]: unknown;
}

export interface RequestNumberParams {
  /** ISO country code, e.g. `"US"`. */
  country: string;
  /** Service slug, e.g. `"custom"`. */
  service: string;
  /** Number lifetime. Defaults to `"short_term"`. */
  type?: string;
}

export interface RequestNumberResponse {
  order_id: string;
  number: string;
  country?: string;
  status?: string;
  [key: string]: unknown;
}

export interface GetOtpParams {
  orderId: string;
}

export interface OtpResponse {
  order_id?: string;
  code?: string;
  sms_code?: string;
  message?: string;
  status?: string;
  [key: string]: unknown;
}

export interface WaitForOtpParams {
  orderId: string;
  /** Delay between polls in milliseconds. Defaults to `5000`. */
  intervalMs?: number;
  /** Maximum wait time in milliseconds. Defaults to `120000`. */
  timeoutMs?: number;
}

export declare class DuoTalkClient {
  apiKey: string;
  baseUrl: string;

  constructor(options?: DuoTalkClientOptions);

  /** Low-level POST helper used by the public methods. */
  request(payload: DuoTalkRequestPayload): Promise<unknown>;

  /** Check current account balance. */
  getBalance(): Promise<GetBalanceResponse>;

  /** Request a private virtual SMS number for a country and service. */
  requestNumber(params: RequestNumberParams): Promise<RequestNumberResponse>;

  /** Fetch the incoming SMS verification code (OTP) for an active order. */
  getOtp(params: GetOtpParams): Promise<OtpResponse>;

  /** Poll until an SMS code arrives or timeout elapses. */
  waitForOtp(params: WaitForOtpParams): Promise<OtpResponse>;
}

export default DuoTalkClient;
