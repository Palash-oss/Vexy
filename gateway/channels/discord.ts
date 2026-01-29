import { Client, GatewayIntentBits } from "discord.js";
import { ModelRouter } from "../agents/model-router";

export async function initDiscord(router: ModelRouter) {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return console.warn("Discord token missing");

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
  });

  client.once("ready", () => console.log("✅ Discord Bot Ready"));

  client.on("messageCreate", async (msg) => {
    if (msg.author.bot) return;
    const response = await router.process("chat", msg.content);
    await msg.reply(response);
  });

  client.login(token);
}
