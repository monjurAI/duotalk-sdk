"""
Minimal Python example for the DuoTalk SMS Verification API.
Docs: https://theduotalk.io/developers
"""

import os
import time
import urllib.request
import json

API_URL = "https://theduotalk.io/api/v1.php"
API_KEY = os.environ.get("DUOTALK_API_KEY", "YOUR_DUOTALK_API_KEY")


def duotalk_post(payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        API_URL,
        data=data,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {API_KEY}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    # 1. Request a private virtual SMS number
    order = duotalk_post({
        "action": "get_number",
        "country": "US",
        "service": "custom",
        "type": "short_term",
    })
    print("Assigned virtual number:", order)

    # 2. Fetch the SMS OTP for that order
    order_id = order.get("order_id")
    if order_id:
        for _ in range(12):
            sms = duotalk_post({"action": "get_sms", "order_id": order_id})
            if sms.get("code") or sms.get("sms_code"):
                print("Received OTP:", sms)
                break
            time.sleep(5)
