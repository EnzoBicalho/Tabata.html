
require("dotenv").config({
  path: require("node:path").join(__dirname, ".env")
});

const {
  Client,
  GatewayIntentBits
} = require("discord.js");

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({
  origin: process.env.PORTFOLIO_URL
}));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildPresences
  ]
});

let avatarStatus = "unknown";

// Clientes conectados ao SSE
const connectedClients = new Set();

// Envia o status atualizado para todos os navegadores
function broadcastPresence() {
  const payload = JSON.stringify({
    status: avatarStatus
  });

  for (const res of connectedClients) {
    res.write(`event: presence\n`);
    res.write(`data: ${payload}\n\n`);
  }
}

// Atualiza o status do Discord
function updatePresence(presence) {
  if (!presence) return;

  if (presence.userId !== process.env.DISCORD_USER_ID) {
    return;
  }

  const validStatuses = [
    "online",
    "idle",
    "dnd",
    "offline"
  ];

  if (!validStatuses.includes(presence.status)) {
    return;
  }

  // Evita notificações desnecessárias
  if (avatarStatus === presence.status) {
    return;
  }

  avatarStatus = presence.status;

  console.log("Discord status:", avatarStatus);

  broadcastPresence();
}

// Detecta mudanças de presença
client.on("presenceUpdate", (oldPresence, newPresence) => {
  updatePresence(newPresence || oldPresence);
});

// Conecta ao Discord
client.once("ready", () => {
  console.log(`Bot conectado: ${client.user.tag}`);

  const guild = client.guilds.cache.get(
    process.env.DISCORD_GUILD_ID
  );

  if (!guild) {
    console.error("Servidor não encontrado.");
    return;
  }

  const presence = guild.presences.cache.get(
    process.env.DISCORD_USER_ID
  );

  if (presence) {
    updatePresence(presence);
  } else {
    console.log("Presença ainda não disponível.");
  }
});

// Endpoint de presença tradicional
app.get("/presence", (req, res) => {
  res.set("Cache-Control", "no-store");

  res.json({
    status: avatarStatus
  });
});

// Endpoint SSE em tempo real
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.flushHeaders();

  connectedClients.add(res);

  // Envia o status atual ao conectar
  res.write(`event: presence\n`);
  res.write(`data: ${JSON.stringify({
    status: avatarStatus
  })}\n\n`);

  // Heartbeat para manter a conexão ativa
  const heartbeat = setInterval(() => {
    res.write(": keep-alive\n\n");
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    connectedClients.delete(res);
  });
});

// Verifica se a API e o bot estão funcionando
app.get("/health", (req, res) => {
  res.json({
    service: "discord-presence",
    discordConnected: client.isReady(),
    connectedClients: connectedClients.size,
    status: avatarStatus
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Presence API iniciada na porta ${PORT}.`);
});

client.login(process.env.DISCORD_BOT_TOKEN);
