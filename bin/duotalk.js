#!/usr/bin/env node
import { DuoTalkClient } from "../src/client.js";

const [cmd, ...args] = process.argv.slice(2);

function usage() {
  console.log(`DuoTalk CLI (https://theduotalk.io/developers)

Usage:
  duotalk balance
  duotalk number <country> <service>
  duotalk otp <orderId>

Environment:
  DUOTALK_API_KEY   Your DuoTalk API key (Bearer token)
`);
}

if (!cmd || cmd === "-h" || cmd === "--help") {
  usage();
  process.exit(0);
}

const client = new DuoTalkClient();

if (cmd === "balance") {
  console.log(JSON.stringify(await client.getBalance(), null, 2));
} else if (cmd === "number") {
  const [country, service] = args;
  if (!country || !service) {
    usage();
    process.exit(1);
  }
  console.log(JSON.stringify(await client.requestNumber({ country, service }), null, 2));
} else if (cmd === "otp") {
  const [orderId] = args;
  if (!orderId) {
    usage();
    process.exit(1);
  }
  console.log(JSON.stringify(await client.getOtp({ orderId }), null, 2));
} else {
  usage();
  process.exit(1);
}
