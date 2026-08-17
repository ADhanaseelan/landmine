/*
  ╔══════════════════════════════════════════════════╗
  ║   Landmine Detection System — ESP32              ║
  ║   Sensors : GPS (UART2), BMP085 (I2C)            ║
  ║   Alerts  : Telegram Bot + Firebase RTDB (REST)  ║
  ╚══════════════════════════════════════════════════╝

  NOTE: Firebase RTDB rules must allow writes:
  {
    "rules": { ".read": true, ".write": true }
  }
  Set at → Firebase Console → Realtime Database → Rules
*/

#include <WiFi.h>
#include <TinyGPSPlus.h>
#include <Wire.h>
#include <Adafruit_BMP085.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

// ---------------------- PINS ----------------------
#define METAL_PIN   32
#define MOTOR_PIN   18

// ---------------------- WIFI ----------------------
#define WIFI_SSID     "dhanush"
#define WIFI_PASSWORD "password"

// ---------------------- FIREBASE (REST only — no heavy library) ----------------------
#define DB_HOST "dmine-detection-default-rtdb.asia-southeast1.firebasedatabase.app"

// ---------------------- TELEGRAM ----------------------
#define BOT_TOKEN "8624725499:AAEpUoS9Fxiuws6OOmj9MEFf41JNmCg6GOU"
#define CHAT_ID   "5716264100"

// ---------------------- OBJECTS ----------------------
HardwareSerial   GPS_Serial(2);
TinyGPSPlus      gps;
Adafruit_BMP085  bmp;
WiFiClientSecure secClient;

bool lastMetal     = false;
unsigned long lastSafeUpdate = 0;
const unsigned long SAFE_INTERVAL = 10000; // update Firebase every 10s when safe

// ======================================================
//  WIFI
// ======================================================
void wifiConnect() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print(F("[WiFi] Connecting"));
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print('.');
    delay(500);
  }
  Serial.println(F(" Connected!"));
}

// ======================================================
//  SHARED HTTP POST (used for both Firebase & Telegram)
// ======================================================
bool httpPost(const String& url, const String& body) {
  HTTPClient http;
  http.begin(secClient, url);
  http.addHeader(F("Content-Type"), F("application/json"));
  int code = http.POST(body);
  http.end();
  return (code == 200 || code == 204 || code == 201);
}

// ======================================================
//  FIREBASE — PUT to RTDB via REST API
// ======================================================
void pushFirebase(int status, float lat, float lon, float pres, float alt) {
  String url = "https://";
  url += DB_HOST;
  url += F("/landmine.json");

  // Build JSON manually (no ArduinoJson lib needed)
  String body = F("{\"status\":");
  body += status;
  body += F(",\"latitude\":");  body += String(lat, 6);
  body += F(",\"longitude\":"); body += String(lon, 6);
  body += F(",\"pressure\":");  body += String(pres, 2);
  body += F(",\"altitude\":");  body += String(alt, 2);
  body += '}';

  bool ok = httpPost(url, body);
  Serial.println(ok ? F("[Firebase] ✓ Sent") : F("[Firebase] ✗ Failed"));
}

// ======================================================
//  FIREBASE — status only (for safe mode, cheaper call)
// ======================================================
void pushStatus(int status) {
  String url = "https://";
  url += DB_HOST;
  url += F("/landmine/status.json");
  httpPost(url, String(status));
}

// ======================================================
//  TELEGRAM — Text Message
// ======================================================
void tgSend(const String& msg) {
  String url = F("https://api.telegram.org/bot");
  url += BOT_TOKEN;
  url += F("/sendMessage");

  String body = F("{\"chat_id\":\"");
  body += CHAT_ID;
  body += F("\",\"text\":\"");
  body += msg;
  body += F("\",\"parse_mode\":\"HTML\"}");

  bool ok = httpPost(url, body);
  Serial.println(ok ? F("[Telegram] ✓ Sent") : F("[Telegram] ✗ Failed"));
}

// ======================================================
//  TELEGRAM — Live Location Pin
// ======================================================
void tgLocation(float lat, float lon) {
  String url = F("https://api.telegram.org/bot");
  url += BOT_TOKEN;
  url += F("/sendLocation");

  String body = F("{\"chat_id\":\"");
  body += CHAT_ID;
  body += F("\",\"latitude\":");  body += String(lat, 6);
  body += F(",\"longitude\":"); body += String(lon, 6);
  body += '}';

  httpPost(url, body);
  Serial.println(F("[Telegram] ✓ Location pin sent"));
}

// ======================================================
//  SETUP
// ======================================================
void setup() {
  Serial.begin(115200);

  GPS_Serial.begin(9600, SERIAL_8N1, 16, 17);
  Wire.begin(21, 22);
  bmp.begin();

  pinMode(METAL_PIN, INPUT_PULLDOWN);
  pinMode(MOTOR_PIN, OUTPUT);
  digitalWrite(MOTOR_PIN, LOW);

  secClient.setInsecure();  // Skip SSL verify (ok for IoT)

  wifiConnect();

  tgSend(F("✅ <b>Landmine Detection System</b> is Online and Monitoring..."));
  Serial.println(F("[System] Started — Monitoring..."));
}

// ======================================================
//  LOOP
// ======================================================
void loop() {

  if (WiFi.status() != WL_CONNECTED) wifiConnect();

  // Feed GPS buffer
  while (GPS_Serial.available())
    gps.encode(GPS_Serial.read());

  // Read sensors
  bool  metal = digitalRead(METAL_PIN);
  float lat   = gps.location.isValid() ? (float)gps.location.lat() : 0.0f;
  float lon   = gps.location.isValid() ? (float)gps.location.lng() : 0.0f;
  float pres  = bmp.readPressure() / 100.0f;   // Pa → hPa
  float alt   = bmp.readAltitude();

  // ======================================================
  //  SERIAL MONITOR — Always print SAFE or UNSAFE
  // ======================================================
  if (!metal) {
    // ✅ SAFE
    Serial.println(F("------------------------------------------"));
    Serial.println(F("✅  STATUS   : SAFE"));
    Serial.printf( "   Latitude  : %.6f\n", lat);
    Serial.printf( "   Longitude : %.6f\n", lon);
    Serial.printf( "   Pressure  : %.2f hPa\n", pres);
    Serial.printf( "   Altitude  : %.2f m\n",   alt);
    Serial.println(F("   GPS Fix   : ") );
    Serial.println(gps.location.isValid() ? F("   GPS Fix   : YES ✓") : F("   GPS Fix   : NO (waiting...)"));
    Serial.println(F("------------------------------------------"));

    // Firebase status update every 10s
    if (millis() - lastSafeUpdate >= SAFE_INTERVAL) {
      pushStatus(0);
      lastSafeUpdate = millis();
    }

  } else {
    // 🚨 UNSAFE — print every loop while metal is present
    Serial.println(F("=========================================="));
    Serial.println(F("🚨  STATUS   : *** UNSAFE — METAL DETECTED ***"));
    Serial.printf( "   Latitude  : %.6f\n", lat);
    Serial.printf( "   Longitude : %.6f\n", lon);
    Serial.printf( "   Pressure  : %.2f hPa\n", pres);
    Serial.printf( "   Altitude  : %.2f m\n",   alt);
    Serial.println(gps.location.isValid() ? F("   GPS Fix   : YES ✓") : F("   GPS Fix   : NO (waiting...)"));
    Serial.println(F("=========================================="));
  }

  // ======================================================
  //  LANDMINE ALERT — Telegram + Firebase (rising edge)
  // ======================================================
  if (metal && !lastMetal) {

    digitalWrite(MOTOR_PIN, HIGH);   // Start vibration

    // Push full data to Firebase
    pushFirebase(1, lat, lon, pres, alt);

    // Build Google Maps link
    String mapsLink;
    if (lat != 0.0f && lon != 0.0f)
      mapsLink = "https://www.google.com/maps?q=" + String(lat, 6) + "," + String(lon, 6);
    else
      mapsLink = "(GPS not fixed yet)";

    // Build Telegram alert message
    String msg = F("🚨 <b>⚠ LANDMINE DETECTED ⚠</b>\n");
    msg += F("━━━━━━━━━━━━━━━━━\n");
    msg += F("📍 Lat:  <code>"); msg += String(lat, 6); msg += F("</code>\n");
    msg += F("📍 Lon:  <code>"); msg += String(lon, 6); msg += F("</code>\n");
    msg += F("🌡 Pres: <code>"); msg += String(pres, 2); msg += F(" hPa</code>\n");
    msg += F("⛰ Alt:  <code>"); msg += String(alt, 2);  msg += F(" m</code>\n");
    msg += F("━━━━━━━━━━━━━━━━━\n");
    msg += F("🗺 <b>Google Map:</b>\n");
    msg += mapsLink;

    // Send Telegram text alert
    tgSend(msg);

    // Send live location pin (if GPS is valid)
    if (lat != 0.0f && lon != 0.0f)
      tgLocation(lat, lon);

    delay(4800);
    digitalWrite(MOTOR_PIN, LOW);    // Stop vibration

    Serial.println(F("[System] Cooldown 7s — waiting before next scan..."));
    delay(7000);
    lastSafeUpdate = millis();
  }

  lastMetal = metal;
  delay(300);
}
