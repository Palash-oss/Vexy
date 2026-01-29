import { Bot } from "grammy";
import { ModelRouter } from "../agents/model-router";

export async function initTelegram(router: ModelRouter) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return console.warn("Telegram token missing");

  const bot = new Bot(token);
  
  bot.command("start", (ctx) => ctx.reply("Vexy Online. How can I help?"));
  
  bot.on("message:text", async (ctx) => {
    const response = await router.process("chat", ctx.message.text);
    await ctx.reply(response);
  });

  bot.start();
  console.log("✅ Telegram Bot Started");
}
