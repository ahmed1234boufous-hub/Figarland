'use strict';
/* Figarland - modular Discord bot
   34 modules | 505 registry commands | exactly 100 registered slash commands
   Every response renders as a Components V2 embed panel.
   Setup:  npm install  ->  set DISCORD_TOKEN in .env  ->  npm start */
require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Events } = require('discord.js');
const { wire } = require('./src/core/interactions.js');
const { registerCommands } = require('./src/core/register.js');
const store = require('./src/core/store.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  partials: [Partials.Channel],
});

client.once(Events.ClientReady, async () => {
  console.log(`Figarland online as ${client.user.tag}`);
  try {
    await registerCommands(client);
  } catch (err) {
    console.error('Command registration failed:', err.message || err);
  }
});

client.on(Events.InteractionCreate, i => wire(i));
client.on(Events.Error, e => console.error('Client error:', e.message));
process.on('unhandledRejection', e => console.error('Unhandled rejection:', e));
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { store.flush(); process.exit(0); });
}

if (!process.env.DISCORD_TOKEN) {
  console.error('No DISCORD_TOKEN found. Put it in .env or the environment.');
  process.exit(1);
}
client.login(process.env.DISCORD_TOKEN);
