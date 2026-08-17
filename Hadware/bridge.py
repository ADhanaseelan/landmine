"""
bridge.py — Hardware ↔ Backend + Telegram Alert Integration
=============================================================
Reads SAFE/ALERT messages from the ESP32 over USB Serial and:
  1. Forwards to the REST API → MongoDB → live frontend dashboard
  2. Sends a Telegram Bot message with GPS map link on ALERT

Wiring recap:
  ESP32 Pin 32  ← Metal detector (HYDZ, LOW = metal found)
  ESP32 Pin 16  ← GPS RX  (NEO-6M TX)
  ESP32 Pin 17  ← GPS TX  (NEO-6M RX)
  ESP32 Pin 18  → Vibration motor (via transistor)
  ESP32 USB     → this PC (COM3 / auto-detected)

Serial protocol from DJL.ino:
  SAFE,<lat>,<lon>   — sent every 500 ms
  ALERT,<lat>,<lon>  — sent on metal detection (rising edge)

Usage:
  pip install pyserial requests
  python bridge.py --soldier SOLD-001 --port COM3
"""

import argparse
import serial
import serial.tools.list_ports
import time
import requests
import sys
from datetime import datetime

# ─────────────────────────────────────────────────────────────────────────────
# ✅ CONFIG — Fill in your values here
# ─────────────────────────────────────────────────────────────────────────────
API_BASE   = "http://localhost:5000"   # Backend URL (keep as-is for local)
BAUD_RATE  = 115200

# ── Telegram Bot ──────────────────────────────────────────────────────────────
# Step 1: Open Telegram → search "@BotFather" → /newbot → copy the token
# Step 2: Send any message to your bot → open this URL in browser to get chat_id:
#         https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates
TELEGRAM_BOT_TOKEN = "8624725499:AAEpUoS9Fxiuws6OOmj9MEFf41JNmCg6GOU"       # e.g. "7123456789:AAF..."
TELEGRAM_CHAT_IDS  = [
    "5716264100",    # e.g. "123456789"  (personal chat)
    # "ANOTHER_CHAT_ID",    # add more recipients here
]
# ─────────────────────────────────────────────────────────────────────────────

# Pressure values mapped to metal detector state
# Backend ALERT_THRESHOLD = 40 kPa (in backend/.env)
SAFE_PRESSURE  = 8.0    # kPa — below threshold → safe
ALERT_PRESSURE = 75.0   # kPa — above threshold → triggers alert

COOLDOWN_SECS  = 10     # seconds to wait before next alert (avoid duplicates)


# ─── Telegram ─────────────────────────────────────────────────────────────────
def send_telegram(lat: float, lon: float, soldier_id: str):
    """Send a Telegram alert message with Google Maps link."""
    if TELEGRAM_BOT_TOKEN == "YOUR_BOT_TOKEN_HERE":
        print("  ⚠️  Telegram not configured — skipping (set TELEGRAM_BOT_TOKEN)")
        return

    maps_link = f"https://www.google.com/maps?q={lat},{lon}"
    now_str   = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    message = (
        f"🚨 *LANDMINE DETECTED!*\n\n"
        f"🪖 Soldier: `{soldier_id}`\n"
        f"📍 Location: `{lat:.6f}, {lon:.6f}`\n"
        f"🗺️ [Open in Google Maps]({maps_link})\n"
        f"🕐 Time: `{now_str}`\n\n"
        f"⚠️ _Immediate action required!_"
    )

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"

    for chat_id in TELEGRAM_CHAT_IDS:
        try:
            r = requests.post(url, json={
                "chat_id":    chat_id,
                "text":       message,
                "parse_mode": "Markdown",
            }, timeout=8)
            if r.json().get("ok"):
                print(f"  📨 Telegram sent to chat {chat_id}")
            else:
                print(f"  ⚠️  Telegram error: {r.json().get('description')}")
        except Exception as e:
            print(f"  ❌ Telegram failed: {e}")


# ─── Backend API ──────────────────────────────────────────────────────────────
def call_api(soldier_id: str, pressure: float, lat: float, lon: float):
    """PATCH /api/soldiers/:id/status — updates DB + triggers frontend update."""
    url     = f"{API_BASE}/api/soldiers/{soldier_id}/status"
    payload = {"pressure": pressure, "latitude": lat, "longitude": lon}
    try:
        r    = requests.patch(url, json=payload, timeout=5)
        data = r.json()
        if data.get("success"):
            status = data["data"]["status"]
            alert  = data.get("alertTriggered", False)
            print(f"  ✅ API OK  → status={status}  alertTriggered={alert}")
            return data.get("alertTriggered", False)
        else:
            print(f"  ⚠️  API error: {data.get('error')}")
    except requests.exceptions.ConnectionError:
        print(f"  ❌ Cannot reach backend at {API_BASE}. Is 'npm run dev' running?")
    except Exception as e:
        print(f"  ❌ API call failed: {e}")
    return False


# ─── Serial Port Auto-detect ──────────────────────────────────────────────────
def find_esp32_port():
    keywords = ["USB", "Silicon", "CP210", "CH340", "UART", "ESP32"]
    for p in serial.tools.list_ports.comports():
        if any(k in p.description for k in keywords):
            return p.device
    return None


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="ESP32 → Backend + Telegram bridge")
    parser.add_argument("--soldier", required=True,
                        help="Soldier ID registered in DB (e.g. SOLD-001)")
    parser.add_argument("--port", default=None,
                        help="COM port (e.g. COM3). Auto-detected if omitted.")
    parser.add_argument("--safe-interval", type=int, default=10,
                        help="Send SAFE to API every N serial lines (default 10 ≈ 5 s)")
    args = parser.parse_args()

    # ── Port detection ────────────────────────────────────────────────────────
    port = args.port or find_esp32_port()
    if port is None:
        print("❌ ESP32 not found. Check USB or specify: --port COM3")
        sys.exit(1)
    print(f"🔌 ESP32 found on {port}")

    # ── Open serial ───────────────────────────────────────────────────────────
    try:
        ser = serial.Serial(port, BAUD_RATE, timeout=1)
    except serial.SerialException as e:
        print(f"❌ Cannot open {port}: {e}")
        sys.exit(1)

    time.sleep(2)
    ser.reset_input_buffer()

    telegram_ok = TELEGRAM_BOT_TOKEN != "YOUR_BOT_TOKEN_HERE"
    print(f"\n✅ Bridge running for soldier [{args.soldier}]")
    print(f"   Backend  : {API_BASE}")
    print(f"   Telegram : {'✅ configured' if telegram_ok else '⚠️  NOT configured (set TELEGRAM_BOT_TOKEN)'}")
    print("   Press CTRL+C to stop.\n")

    last_alert_time = 0
    safe_counter    = 0

    try:
        while True:
            raw = ser.readline()
            if not raw:
                continue

            line = raw.decode(errors="ignore").strip()
            if not line:
                continue

            print(f"[{datetime.now().strftime('%H:%M:%S')}] RX: {line}")

            parts = line.split(",")
            if len(parts) != 3:
                continue

            event = parts[0].upper()
            try:
                lat = float(parts[1])
                lon = float(parts[2])
            except ValueError:
                continue

            # ── ALERT ─────────────────────────────────────────────────────────
            if event == "ALERT":
                now = time.time()

                if lat == 0.0 and lon == 0.0:
                    print("  ⏭️  Skipping — GPS not fixed yet")
                    continue

                if (now - last_alert_time) < COOLDOWN_SECS:
                    remaining = int(COOLDOWN_SECS - (now - last_alert_time))
                    print(f"  ⏭️  Cooldown — {remaining}s remaining")
                    continue

                print(f"  🚨 METAL DETECTED  lat={lat:.6f}  lon={lon:.6f}")

                # 1. Update backend → MongoDB → Frontend live update
                call_api(args.soldier, ALERT_PRESSURE, lat, lon)

                # 2. Send Telegram alert
                send_telegram(lat, lon, args.soldier)

                last_alert_time = now
                safe_counter    = 0

            # ── SAFE ──────────────────────────────────────────────────────────
            elif event == "SAFE":
                safe_counter += 1
                if safe_counter >= args.safe_interval:
                    if lat != 0.0 or lon != 0.0:
                        call_api(args.soldier, SAFE_PRESSURE, lat, lon)
                    safe_counter = 0

    except KeyboardInterrupt:
        print("\n\n🛑 Bridge stopped.")
    finally:
        ser.close()
        print("🔌 Serial port closed.")


if __name__ == "__main__":
    main()
