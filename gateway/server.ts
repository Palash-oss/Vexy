import { Bot } from 'grammy';
import { Client as WhatsAppClient, LocalAuth } from 'whatsapp-web.js';
import { Client as DiscordClient, GatewayIntentBits } from 'discord.js';
import qrcode from 'qrcode-terminal';
import { ModelRouter, Intention } from './agents/model-router';
import 'dotenv/config';

const router = new ModelRouter();

/**
 * Unified Message Handler
 * Determines intent and sends prompt to ModelRouter
 */
async function handleMessage(text: string, source: string): Promise<string> {
  console.log(`[Gateway] Received from ${source}: ${text.substring(0, 50)}...`);
  
  // Simple heuristic for intent classification
  let intention: Intention = 'chat';
  if (text.toLowerCase().includes('code') || text.includes('function') || text.includes('import')) {
    intention = 'coding';
  } else if (text.toLowerCase().includes('look at this') || text.toLowerCase().includes('image')) {
    intention = 'vision';
  }

  try {
    const response = await router.process(intention, text);
    return response;
  } catch (error) {
    console.error(`[Gateway] Error processing message:`, error);
    return "The brain is currently overwhelmed. Please try again in a moment.";
  }
}

// --- Telegram Initialization ---
const tgToken = process.env.TELEGRAM_TOKEN;
if (tgToken) {
  const bot = new Bot(tgToken);
  bot.on('message:text', async (ctx) => {
    const reply = await handleMessage(ctx.message.text, 'Telegram');
    await ctx.reply(reply);
  });
  bot.start().then(() => console.log('[Channel] Telegram Bot Started'));
}

// --- WhatsApp Initialization ---
const waClient = new WhatsAppClient({
  authStrategy: new LocalAuth(),
  puppeteer: {
    args: ['--no-sandbox'],
  }
});

waClient.on('qr', (qr) => {
  console.log('[Channel] WhatsApp QR Code (Scan to Login):');
  qrcode.generate(qr, { small: true });
});

waClient.on('ready', () => {
  console.log('[Channel] WhatsApp Client Ready');
});

waClient.on('message', async (msg) => {
  const reply = await handleMessage(msg.body, 'WhatsApp');
  await msg.reply(reply);
});

waClient.initialize();

// --- Discord Initialization ---
const discordToken = process.env.DISCORD_TOKEN;
if (discordToken) {
  const client = new DiscordClient({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  });

  client.on('messageCreate', async (msg) => {
    if (msg.author.bot) return;
    const reply = await handleMessage(msg.content, 'Discord');
    await msg.reply(reply);
  });

  client.login(discordToken).then(() => console.log('[Channel] Discord Bot Started'));
}

console.log("🚀 Vexy Monolith Hub is Online.");
