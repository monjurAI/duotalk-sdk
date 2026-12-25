import { DuoTalkClient } from "../src/client.js";

async function main() {
  const client = new DuoTalkClient({
    apiKey: process.env.DUOTALK_API_KEY || "YOUR_DUOTALK_API_KEY",
  });

  // 1. Request a private virtual SMS number
  const order = await client.requestNumber({
    country: "US",
    service: "custom",
    type: "short_term",
  });
  console.log("Assigned virtual number:", order);

  // 2. Poll for the incoming SMS verification code
  if (order?.order_id) {
    const sms = await client.waitForOtp({ orderId: order.order_id });
    console.log("Received OTP:", sms);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
