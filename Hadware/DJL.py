import serial
import time
import sys
import os
import pandas as pd
import webbrowser
from datetime import datetime
from twilio.rest import Client
from dotenv import load_dotenv

load_dotenv()

# -------------------------------------------------------------
# Load credentials from .env file (never hardcode secrets!)
TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID')
TWILIO_AUTH_TOKEN  = os.environ.get('TWILIO_AUTH_TOKEN')
FROM_NUMBER        = os.environ.get('TWILIO_FROM_NUMBER', '+16182695621')
TO_NUMBERS = [
    "+919750239227",    # your first number
    "+916383694530"     # second number here
]
# -------------------------------------------------------------

client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

print("Opening COM3...")
for i in range(0, 101, 10):
    sys.stdout.write(f"\rConnecting: {i}%")
    sys.stdout.flush()
    time.sleep(0.1)

print("\nCOM3 OPEN OK!")
print("Reading data...")

ser = serial.Serial("COM3", 115200, timeout=1)
excel_file = "landmine_log.xlsx"

def send_sms(lat, lon):
    google_link = f"https://www.google.com/maps/?q={lat},{lon}"
    body_text = f"LANDMINE DETECTED!\n{google_link}"

    for num in TO_NUMBERS:
        client.messages.create(
            body=body_text,
            from_=FROM_NUMBER,
            to=num
        )
        print(f"SMS sent to {num}")

def log_to_excel(date, time_str, lat, lon):
    new_row = {"Date": date, "Time": time_str, "Latitude": lat, "Longitude": lon}

    if os.path.exists(excel_file):
        df = pd.read_excel(excel_file)
        df = pd.concat([df, pd.DataFrame([new_row])], ignore_index=True)
    else:
        df = pd.DataFrame([new_row])

    df.to_excel(excel_file, index=False)
    print("Logged to Excel")

while True:
    line = ser.readline().decode().strip()
    if not line:
        continue

    print("RX:", line)
    parts = line.split(",")

    # EXPECTED: ALERT,lat,lon
    if parts[0] == "ALERT" and len(parts) == 3:
        lat = float(parts[1])
        lon = float(parts[2])

        # ignore alert if gps not valid
        if lat == 0.0 and lon == 0.0:
            print("IGNORED - GPS NO FIX YET")
            continue

        now = datetime.now()
        d = now.strftime("%Y-%m-%d")
        t = now.strftime("%H:%M:%S")

        send_sms(lat, lon)
        log_to_excel(d, t, lat, lon)

        # auto open google maps
        url = f"https://www.google.com/maps/?q={lat},{lon}"
        print("Opening Google Maps...")
        webbrowser.open(url)

        print("WAITING 7 seconds to avoid duplicate alerts...")
        time.sleep(7)

    time.sleep(0.02)
