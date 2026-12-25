# DuoTalk Developer SDK & CLI

An open-source, MIT-licensed Node.js SDK, CLI, and Python starter for the **[DuoTalk secure SMS verification API for privacy](https://theduotalk.io/developers)**.

Built for developers, QA teams, and privacy-focused workflows that need private virtual phone numbers and programmatic SMS OTP retrieval without exposing a personal phone number.

## Features

- Zero-dependency Node.js 18+ client (`src/client.js`)
- Command-line helper (`bin/duotalk.js`) for checking balance, requesting virtual numbers, and reading OTPs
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

### Node.js Example

```js
import { DuoTalkClient } from "./src/client.js";

const client = new DuoTalkClient({
  apiKey: process.env.DUOTALK_API_KEY,
});

// Request a private virtual SMS number
const order = await client.requestNumber({
  country: "US",
  service: "custom",
});

// Wait for the SMS verification code in your private DuoTalk inbox
const otp = await client.waitForOtp({ orderId: order.order_id });
console.log(otp);
```

### CLI Usage

```bash
node bin/duotalk.js balance
node bin/duotalk.js number US custom
node bin/duotalk.js otp <order_id>
```

### Python Example

```bash
DUOTALK_API_KEY="your_duotalk_api_key_here" python3 examples/python_otp.py
```

## Links

- Website: [DuoTalk](https://theduotalk.io/)
- Developer API & Documentation: [theduotalk.io/developers](https://theduotalk.io/developers)
- Business & Volume Plans: [theduotalk.io/business](https://theduotalk.io/business)

## License

MIT © 2026 [DuoTalk](https://theduotalk.io/). Use of the DuoTalk API is subject to DuoTalk's acceptable use policy.
