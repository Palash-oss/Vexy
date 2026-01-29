import { Client, LocalAuth } from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import { ModelRouter } from "../agents/model-router";

export async function initWhatsApp(router: ModelRouter) {
  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { args: ["--no-sandbox"] }
  });

  client.on("qr", (qr) => {
    console.log("WhatsApp QR Received:");
    qrcode.generate(qr, { small: true });
  });

  client.on("ready", () => console.log("✅ WhatsApp Client Ready"));

  client.on("message", async (msg) => {
    if (msg.fromMe) return;
    const response = await router.process("chat", msg.body);
    await msg.reply(response);
  });

  client.initialize();
}
