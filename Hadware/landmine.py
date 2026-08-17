import serial
from serial.tools import list_ports
import time
import sys
import os
import pandas as pd
import webbrowser
from datetime import datetime
from twilio.rest import Client

# -------------------------------------------------------------
# ⚠️ INSERT YOUR REAL TWILIO CREDENTIALS HERE (KEEP SECRET!)
TWILIO_ACCOUNT_SID = "YOUR_REAL_SID_HERE"
TWILIO_AUTH_TOKEN = "YOUR_REAL_AUTH_TOKEN_HERE"

# Twilio phone numbers
FROM_NUMBER = "+16182695621"   # Twilio number
TO_NUMBERS = [
    "+919750239227",   # first mobile number
    "+916383694530"    # second mobile number
]
# -------------------------------------------------------------

client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

print("Scanning COM ports for ESP32...")

ports = list_ports.comports()

esp_port = None
for p in ports:
    if ("USB" in p.description) or ("Silicon" in p.description) or \
       ("CP210" in p.description) or ("CH340" in p.description):
        esp_port = p.device
        break

if esp_port is None:
    print("ERROR: ESP32 not found. Plug USB and try again.")
    sys.exit()

print(f"FOUND ESP32 on: {esp_port}")

# Open serial port
ser = serial.Serial(esp_port, 115200, timeout=1)

time.sleep(2)
ser.reset_input_buffer()
print("COM buffer cleared – ready!")

# Excel file for logs
excel_file = "landmine_log.xlsx"

# -------------------- SEND SMS --------------------
def send_sms(lat, lon):
    google_link = f"https://www.google.com/maps/?q={lat},{lon}"
    body_text = f"⚠️ LANDMINE DETECTED!\n\nLocation:\n{google_link}"

    print("SENDING SMS ALERT...")

    for num in TO_NUMBERS:
        client.messages.create(
            body=body_text,
            from_=FROM_NUMBER,
            to=num
        )
        print(f"SMS sent to {num}")

    print("SMS process completed.")

# -------------------- SAVE TO EXCEL --------------------
def log_to_excel(date, time_str, lat, lon):
    new_row = {"Date": date, "Time": time_str, "Latitude": lat, "Longitude": lon}

    if os.path.exists(excel_file):
        df = pd.read_excel(excel_file)
        df = pd.concat([df, pd.DataFrame([new_row])], ignore_index=True)
    else:
        df = pd.DataFrame([new_row])

    df.to_excel(excel_file, index=False)
    print("Logged event to Excel.")

# -------------------- MAIN LOOP --------------------
while True:
    line = ser.readline().decode(errors='ignore').strip()

    if not line:
        continue

    print("RX:", line)

    parts = line.split(",")

    # Expected input: ALERT,lat,lon
    if parts[0] == "ALERT" and len(parts) == 3:
        lat = float(parts[1])
        lon = float(parts[2])

        # If GPS not fixed
        if lat == 0.0 or lon == 0.0:
            print("IGNORED - GPS FIX NOT READY")
            continue

        now = datetime.now()
        d = now.strftime("%Y-%m-%d")
        t = now.strftime("%H:%M:%S")

        # Actions
        send_sms(lat, lon)
        log_to_excel(d, t, lat, lon)

        # Open map in browser
        url = f"https://www.google.com/maps/?q={lat},{lon}"
        print("Opening Google Maps...")
        webbrowser.open(url)

        print("Waiting 7 seconds to avoid duplicate alerts...")
        time.sleep(7)

    time.sleep(0.02)
