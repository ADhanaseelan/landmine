/**
 * telegram.js — Telegram Bot notification service
 * Sends alert messages when a landmine is detected.
 * Uses node-telegram-bot-api (polling disabled — send-only mode).
 */

let bot = null;

function getBot() {
  if (bot) return bot;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || token === 'YOUR_BOT_TOKEN_HERE') return null;

  try {
    const TelegramBot = require('node-telegram-bot-api');
    // polling: false → send-only, no webhook needed
    bot = new TelegramBot(token, { polling: false });
    console.log('📨 Telegram Bot initialized');
    return bot;
  } catch {
    console.warn('⚠️  node-telegram-bot-api not installed — Telegram alerts disabled');
    return null;
  }
}

/**
 * Send a landmine detection alert via Telegram.
 * @param {object} opts
 * @param {string} opts.soldierName
 * @param {string} opts.soldierID
 * @param {number} opts.pressureLevel  kPa
 * @param {number} opts.latitude
 * @param {number} opts.longitude
 */
async function sendAlert({ soldierName, soldierID, pressureLevel, latitude, longitude }) {
  const instance = getBot();
  if (!instance) return;

  const chatIds = (process.env.TELEGRAM_CHAT_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  if (chatIds.length === 0) {
    console.warn('⚠️  TELEGRAM_CHAT_IDS not set — no Telegram alert sent');
    return;
  }

  const mapsLink = `https://www.google.com/maps/?q=${latitude},${longitude}`;
  const now      = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const message = [
    '🚨 *LANDMINE DETECTED!*',
    '',
    `🪖 Soldier : \`${soldierName}\` (${soldierID})`,
    `💥 Pressure: \`${pressureLevel} kPa\``,
    `📍 Location: \`${latitude.toFixed(6)}, ${longitude.toFixed(6)}\``,
    `🗺️ [Open in Google Maps](${mapsLink})`,
    `🕐 Time    : \`${now}\``,
    '',
    '⚠️ _Immediate action required!_',
  ].join('\n');

  for (const chatId of chatIds) {
    try {
      await instance.sendMessage(chatId, message, {
        parse_mode:               'Markdown',
        disable_web_page_preview: false,
      });
      console.log(`📨 Telegram alert sent to chat ${chatId}`);
    } catch (err) {
      console.error(`❌ Telegram send failed (chat ${chatId}):`, err.message);
    }
  }
}

module.exports = { sendAlert };
