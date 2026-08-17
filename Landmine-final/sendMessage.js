require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN);

console.log("CHAT_ID:", process.env.TELEGRAM_CHAT_ID);

const message = `🚨 LANDMINE DETECTED!
💥 Pressure : 28921 Pa
🏔️ Altitude : -4822.20 m
📍 Location : 11°17'06.8"N 77°37'19.3"E
🗺️ Google Maps: https://www.google.com/maps/?q=11.285232,77.622025`;

bot.sendMessage(process.env.TELEGRAM_CHAT_ID, message)
  .then(() => console.log("✅ Sent successfully"))
  .catch(err => console.error("❌ Full Error:", err.response?.body));