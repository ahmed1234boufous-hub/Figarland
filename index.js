'use strict';
/* ════════════════════════════════════════════════════════════════════
   NOVA — a large, single-file, fully customizable Discord bot
   Setup:  npm install  →  set DISCORD_TOKEN  →  npm start
   Token:  env var DISCORD_TOKEN, or a .env file next to this script
   Extra:  optional config.json next to this file overrides CONFIG below
   Intents to enable in the Developer Portal: Server Members + Message Content
   ════════════════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');
const {
  Client, GatewayIntentBits, Partials, Collection, EmbedBuilder, SlashCommandBuilder,
  PermissionFlagsBits: P, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType,
  ActivityType, REST, Routes, StringSelectMenuBuilder, MessageFlags, Events,
} = require('discord.js');

// ── tiny .env loader (no dotenv needed) ─────────────────────────────
try {
  for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

// ════════════════════════════════════════════════════════════════════
//  CONFIG — change anything here (or override via config.json)
// ════════════════════════════════════════════════════════════════════
const CONFIG = {
  token: process.env.DISCORD_TOKEN || '',
  devGuildId: process.env.GUILD_ID || '',        // set for instant command updates in one server
  botName: 'Nova',
  color: '#5865F2',                              // default embed color (servers can override)
  footer: 'Nova • fully customizable',
  prefix: '!',                                   // prefix for custom commands
  presence: 'online',                            // online | idle | dnd | invisible
  statusInterval: 30000,
  statuses: [                                    // rotating status; vars: {guilds} {users} {commands}
    { type: 'Playing', text: 'with /help' },
    { type: 'Watching', text: '{guilds} servers' },
    { type: 'Listening', text: '{users} members' },
    { type: 'Competing', text: '{commands} commands' },
  ],
  defaultCooldown: 3,                            // seconds between uses of any command
  features: {                                    // global module switches (servers can also toggle)
    moderation: true, economy: true, leveling: true, fun: true, tickets: true,
    giveaways: true, customCommands: true, logging: true, welcome: true,
  },
  welcome: {
    message: '👋 Welcome {user} to **{server}**! You are member **#{count}**.',
    leave: '😢 **{username}** has left **{server}**.',
  },
  moderation: { warnTimeoutAt: 3, warnTimeoutMinutes: 60 },
  economy: {
    currency: '🪙', startBalance: 100,
    daily: [200, 400], dailyCooldownH: 24,
    work: [40, 140], workCooldownM: 60,
  },
  leveling: {
    xp: [10, 20], cooldown: 60, base: 100, growth: 50,
    message: '🎉 {user} reached **level {level}**!',
    rewards: {},                                 // e.g. { 5: 'ROLE_ID', 10: 'ROLE_ID' }
  },
  shop: [                                        // add roleId to make an item grant a role
    { id: 'cookie', name: 'Cookie', emoji: '🍪', price: 50, desc: 'Tasty and totally useless.' },
    { id: 'coffee', name: 'Coffee', emoji: '☕', price: 120, desc: 'Fuel for late-night chatting.' },
    { id: 'trophy', name: 'Trophy', emoji: '🏆', price: 2500, desc: 'Flex on everyone.' },
    { id: 'crown', name: 'Crown', emoji: '👑', price: 10000, desc: 'For true royalty.' },
  ],
};
(function deepMerge() {
  try {
    const over = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
    const walk = (t, s) => { for (const k of Object.keys(s)) (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k]) ? walk(t[k], s[k]) : (t[k] = s[k]); };
    walk(CONFIG, over);
  } catch {}
})();

// ════════════════════════════════════════════════════════════════════
//  Storage (simple JSON file, debounced writes)
// ════════════════════════════════════════════════════════════════════
const DB_FILE = path.join(__dirname, 'data.json');
let db = { guilds: {}, users: {}, reminders: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; } catch {}
let saveTimer;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 1500); };
const flush = () => { try { fs.writeFileSync(DB_FILE, JSON.stringify(db)); } catch (e) { console.error('Save failed', e); } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { flush(); process.exit(0); });
process.on('unhandledRejection', e => console.error('Unhandled:', e));

const G = id => (db.guilds[id] ??= { s: {}, warns: {}, cc: {}, gw: {}, disabled: [] });
const U = (gid, uid) => (db.users[`${gid}:${uid}`] ??= { bal: CONFIG.economy.startBalance, bank: 0, xp: 0, lvl: 0, daily: 0, work: 0, inv: {}, afk: null });
const featureOn = (gid, f) => CONFIG.features[f] !== false && !G(gid).disabled.includes(f);

// ════════════════════════════════════════════════════════════════════
//  Helpers
// ════════════════════════════════════════════════════════════════════
const EPH = MessageFlags.Ephemeral;
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => Number(n).toLocaleString('en-US');
const money = n => `${CONFIG.economy.currency} ${fmt(n)}`;
const ts = (ms, f = 'R') => `<t:${Math.floor(ms / 1000)}:${f}>`;
const color = gid => (gid && G(gid).s.color) || CONFIG.color;
const fill = (tpl, v) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);
const need = l => CONFIG.leveling.base + l * CONFIG.leveling.growth + 5 * l * l;
const bar = (p, n = 12) => '█'.repeat(Math.round(p * n)) + '░'.repeat(n - Math.round(p * n));
const isHex = s => /^#?[0-9a-f]{6}$/i.test(s);
const hex = s => (s.startsWith('#') ? s : '#' + s);
const emb = (gid, title, desc) => {
  const e = new EmbedBuilder().setColor(color(gid)).setFooter({ text: CONFIG.footer }).setTimestamp();
  if (title) e.setTitle(title);
  if (desc) e.setDescription(desc);
  return e;
};
const parseDur = s => {
  let t = 0;
  for (const [, n, u] of String(s).toLowerCase().matchAll(/(\d+)\s*(s|m|h|d|w)/g)) t += n * { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 }[u];
  return t;
};
const human = ms => {
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, `${s}s`].filter(Boolean).join(' ');
};
const amt = (s, max) => {
  s = String(s).toLowerCase().replace(/[,_]/g, '');
  if (s === 'all') return max;
  const n = parseInt(s);
  return Number.isFinite(n) && n > 0 ? n : NaN;
};
const dm = (user, text) => user.send(text).catch(() => {});
const canAct = (i, m) => !!m && m.id !== i.user.id && m.id !== i.guild.ownerId &&
  (i.user.id === i.guild.ownerId || i.member.roles.highest.position > m.roles.highest.position) &&
  m.roles.highest.position < i.guild.members.me.roles.highest.position;
async function modLog(guild, e) {
  const id = G(guild.id).s.logChannel;
  if (!id || !featureOn(guild.id, 'logging')) return;
  guild.channels.cache.get(id)?.send({ embeds: [e] }).catch(() => {});
}
const done = (i, title, user, reason, extra = '') => {
  const e = emb(i.guildId, title, `**User:** ${user} (${user.tag})\n**Moderator:** ${i.user}\n**Reason:** ${reason}${extra}`);
  modLog(i.guild, e);
  return i.reply({ embeds: [e] });
};

// ════════════════════════════════════════════════════════════════════
//  Command registry
// ════════════════════════════════════════════════════════════════════
const commands = new Collection();
const cooldowns = new Map();
const S = () => new SlashCommandBuilder().setDMPermission(false);
const add = (category, data, run, opts = {}) => commands.set(data.name, { category, data, run, ...opts });
const userOpt = (o, req = false, d = 'Target user') => o.setName('user').setDescription(d).setRequired(req);
const strOpt = (n, d, req = false) => o => o.setName(n).setDescription(d).setRequired(req);
const CAT_EMOJI = { General: '🧭', Fun: '🎉', Economy: '💰', Leveling: '📈', Moderation: '🛡️', Utility: '🧰', Admin: '⚙️' };

// ───────────────────────── GENERAL ─────────────────────────
add('General', S().setName('ping').setDescription('Check bot latency'), async i => {
  const t = Date.now();
  await i.reply({ embeds: [emb(i.guildId, '🏓 Pong!', 'Measuring…')] });
  i.editReply({ embeds: [emb(i.guildId, '🏓 Pong!', `Round trip: **${Date.now() - t}ms**\nWebSocket: **${Math.round(client.ws.ping)}ms**`)] });
});

const helpPayload = (gid, cat) => {
  const cats = [...new Set(commands.map(c => c.category))];
  const e = emb(gid, `${CAT_EMOJI[cat] || '📚'} ${CONFIG.botName} Help${cat ? ` — ${cat}` : ''}`);
  e.setDescription(cat
    ? commands.filter(c => c.category === cat).map(c => `\`/${c.data.name}\` — ${c.data.description}`).join('\n')
    : `I have **${commands.size}** commands in **${cats.length}** categories.\nPick a category below to explore.`);
  const menu = new StringSelectMenuBuilder().setCustomId('help:cat').setPlaceholder('Choose a category')
    .addOptions(cats.map(c => ({ label: c, value: c, emoji: CAT_EMOJI[c] || '📁', default: c === cat })));
  return { embeds: [e], components: [new ActionRowBuilder().addComponents(menu)] };
};
add('General', S().setName('help').setDescription('Browse all commands'), i => i.reply(helpPayload(i.guildId)));

add('General', S().setName('botinfo').setDescription('About the bot'), i => {
  const mem = process.memoryUsage().rss / 1048576;
  i.reply({
    embeds: [emb(i.guildId, `🤖 ${CONFIG.botName}`).addFields(
      { name: 'Uptime', value: human(client.uptime), inline: true },
      { name: 'Servers', value: fmt(client.guilds.cache.size), inline: true },
      { name: 'Commands', value: fmt(commands.size), inline: true },
      { name: 'Memory', value: `${mem.toFixed(1)} MB`, inline: true },
      { name: 'Node', value: process.version, inline: true },
      { name: 'discord.js', value: `v${require('discord.js').version}`, inline: true },
    ).setThumbnail(client.user.displayAvatarURL())],
  });
});

add('General', S().setName('serverinfo').setDescription('Info about this server'), async i => {
  const g = i.guild, owner = await g.fetchOwner();
  const ch = t => g.channels.cache.filter(c => c.type === t).size;
  i.reply({
    embeds: [emb(i.guildId, g.name).setThumbnail(g.iconURL()).addFields(
      { name: 'Owner', value: `${owner}`, inline: true },
      { name: 'Created', value: ts(g.createdTimestamp), inline: true },
      { name: 'Members', value: fmt(g.memberCount), inline: true },
      { name: 'Channels', value: `💬 ${ch(ChannelType.GuildText)} • 🔊 ${ch(ChannelType.GuildVoice)}`, inline: true },
      { name: 'Roles', value: fmt(g.roles.cache.size), inline: true },
      { name: 'Boosts', value: `${g.premiumSubscriptionCount || 0} (Tier ${g.premiumTier})`, inline: true },
    )],
  });
});

add('General', S().setName('userinfo').setDescription('Info about a user').addUserOption(o => userOpt(o)), async i => {
  const u = i.options.getUser('user') ?? i.user;
  const m = await i.guild.members.fetch(u.id).catch(() => null);
  const e = emb(i.guildId, u.tag).setThumbnail(u.displayAvatarURL()).addFields(
    { name: 'ID', value: u.id, inline: true },
    { name: 'Created', value: ts(u.createdTimestamp), inline: true },
  );
  if (m) {
    const roles = m.roles.cache.filter(r => r.id !== i.guild.id).sort((a, b) => b.position - a.position).first(10).map(r => `${r}`);
    e.addFields({ name: 'Joined', value: ts(m.joinedTimestamp), inline: true }, { name: 'Roles', value: roles.join(' ') || 'None' });
  }
  i.reply({ embeds: [e] });
});

add('General', S().setName('avatar').setDescription("Show someone's avatar").addUserOption(o => userOpt(o)), i => {
  const u = i.options.getUser('user') ?? i.user;
  i.reply({ embeds: [emb(i.guildId, `${u.username}'s avatar`).setImage(u.displayAvatarURL({ size: 1024 }))] });
});

// ───────────────────────── FUN ─────────────────────────
const BALL = ['Absolutely.', 'It is certain.', 'Without a doubt.', 'Signs point to yes.', 'Ask again later.', 'Cannot predict now.', "Don't count on it.", 'My sources say no.', 'Very doubtful.', 'Not a chance.'];
const JOKES = ['Why do programmers prefer dark mode? Because light attracts bugs.', 'I told my computer I needed a break. Now it won\'t stop sending me Kit-Kat ads.', 'There are 10 kinds of people: those who understand binary and those who don\'t.', 'Why did the developer go broke? He used up all his cache.', 'A SQL query walks into a bar, sees two tables and asks: "Can I join you?"', 'Debugging: being the detective in a crime movie where you are also the murderer.'];
const FACTS = ['Honey never spoils — edible honey was found in ancient Egyptian tombs.', 'Octopuses have three hearts.', 'Bananas are berries, but strawberries are not.', 'A day on Venus is longer than its year.', 'Sharks existed before trees.', 'The first computer bug was a real moth found in a relay in 1947.'];
const TRIVIA = [
  { q: 'What is the capital of Japan?', a: ['Seoul', 'Tokyo', 'Beijing', 'Osaka'], c: 1 },
  { q: 'Which planet is the Red Planet?', a: ['Venus', 'Jupiter', 'Mars', 'Mercury'], c: 2 },
  { q: 'How many bits are in a byte?', a: ['4', '16', '8', '32'], c: 2 },
  { q: 'Who wrote "Hamlet"?', a: ['Shakespeare', 'Dickens', 'Homer', 'Twain'], c: 0 },
  { q: 'What is the largest ocean?', a: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], c: 3 },
  { q: 'Which language runs in web browsers?', a: ['Python', 'JavaScript', 'C#', 'Rust'], c: 1 },
  { q: 'H2O is the formula for…?', a: ['Salt', 'Hydrogen', 'Water', 'Oxygen'], c: 2 },
  { q: 'How many continents are there?', a: ['5', '6', '8', '7'], c: 3 },
];
const ACTIONS = { hug: ['🤗', 'hugs'], slap: ['👋', 'slaps'], pat: ['🫳', 'pats'], bonk: ['🔨', 'bonks'], highfive: ['🙌', 'high-fives'], cookie: ['🍪', 'gives a cookie to'] };

add('Fun', S().setName('8ball').setDescription('Ask the magic 8-ball').addStringOption(strOpt('question', 'Your question', true)), i =>
  i.reply({ embeds: [emb(i.guildId, '🎱 Magic 8-Ball', `**Q:** ${i.options.getString('question')}\n**A:** ${pick(BALL)}`)] }), { feature: 'fun' });

add('Fun', S().setName('coinflip').setDescription('Flip a coin'), i =>
  i.reply({ embeds: [emb(i.guildId, '🪙 Coin flip', `It's **${pick(['Heads', 'Tails'])}**!`)] }), { feature: 'fun' });

add('Fun', S().setName('dice').setDescription('Roll dice like 2d6+3').addStringOption(strOpt('notation', 'e.g. 1d20, 2d6+3')), i => {
  const m = (i.options.getString('notation') ?? '1d6').match(/^(\d{1,2})d(\d{1,4})([+-]\d+)?$/i);
  if (!m) return i.reply({ content: 'Use a format like `2d6+3`.', flags: EPH });
  const rolls = Array.from({ length: +m[1] }, () => rand(1, +m[2]));
  const total = rolls.reduce((a, b) => a + b, 0) + (+m[3] || 0);
  i.reply({ embeds: [emb(i.guildId, '🎲 Dice', `Rolls: ${rolls.join(', ')}${m[3] ? ` (${m[3]})` : ''}\nTotal: **${total}**`)] });
}, { feature: 'fun' });

add('Fun', S().setName('rps').setDescription('Rock, paper, scissors').addStringOption(o =>
  o.setName('move').setDescription('Your move').setRequired(true).addChoices({ name: 'Rock', value: 'rock' }, { name: 'Paper', value: 'paper' }, { name: 'Scissors', value: 'scissors' })), i => {
  const me = i.options.getString('move'), bot = pick(['rock', 'paper', 'scissors']);
  const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
  const res = me === bot ? "It's a tie!" : beats[me] === bot ? 'You win! 🎉' : 'I win! 😎';
  i.reply({ embeds: [emb(i.guildId, '✊ Rock Paper Scissors', `You: **${me}**\nMe: **${bot}**\n\n${res}`)] });
}, { feature: 'fun' });

add('Fun', S().setName('choose').setDescription('Let me pick for you').addStringOption(strOpt('options', 'Comma-separated options', true)), i => {
  const opts = i.options.getString('options').split(',').map(s => s.trim()).filter(Boolean);
  if (opts.length < 2) return i.reply({ content: 'Give me at least 2 options.', flags: EPH });
  i.reply({ embeds: [emb(i.guildId, '🤔 I choose…', `**${pick(opts)}**`)] });
}, { feature: 'fun' });

add('Fun', S().setName('reverse').setDescription('Reverse some text').addStringOption(strOpt('text', 'Text', true)), i =>
  i.reply({ content: [...i.options.getString('text')].reverse().join('').slice(0, 1900), allowedMentions: { parse: [] } }), { feature: 'fun' });

add('Fun', S().setName('ship').setDescription('Check compatibility')
  .addUserOption(o => o.setName('first').setDescription('First user').setRequired(true))
  .addUserOption(o => o.setName('second').setDescription('Second user (default: you)')), i => {
  const a = i.options.getUser('first'), b = i.options.getUser('second') ?? i.user;
  let h = 0; for (const ch of [a.id, b.id].sort().join('')) h = (h * 31 + ch.charCodeAt(0)) % 101;
  i.reply({ embeds: [emb(i.guildId, '💘 Compatibility', `${a} ❤️ ${b}\n\`${bar(h / 100, 15)}\` **${h}%**`)] });
}, { feature: 'fun' });

add('Fun', S().setName('joke').setDescription('Tell a joke'), i => i.reply({ embeds: [emb(i.guildId, '😂 Joke', pick(JOKES))] }), { feature: 'fun' });
add('Fun', S().setName('fact').setDescription('Random fact'), i => i.reply({ embeds: [emb(i.guildId, '🧠 Did you know?', pick(FACTS))] }), { feature: 'fun' });

add('Fun', S().setName('action').setDescription('Interact with someone')
  .addStringOption(o => o.setName('type').setDescription('What to do').setRequired(true).addChoices(...Object.keys(ACTIONS).map(k => ({ name: k, value: k }))))
  .addUserOption(o => userOpt(o, true)), i => {
  const [em, verb] = ACTIONS[i.options.getString('type')];
  i.reply({ content: `${em} ${i.user} ${verb} ${i.options.getUser('user')}!`, allowedMentions: { users: [i.options.getUser('user').id] } });
}, { feature: 'fun' });

add('Fun', S().setName('trivia').setDescription('Answer a trivia question for coins'), async i => {
  const t = pick(TRIVIA), rw = CONFIG.economy.currency;
  const row = new ActionRowBuilder().addComponents(t.a.map((a, n) => new ButtonBuilder().setCustomId(`tv:${n}`).setLabel(a).setStyle(ButtonStyle.Secondary)));
  await i.reply({ embeds: [emb(i.guildId, '❓ Trivia', `${t.q}\n*15 seconds — correct answers earn ${rw} 50*`)], components: [row] });
  const msg = await i.fetchReply();
  try {
    const b = await msg.awaitMessageComponent({ filter: x => x.user.id === i.user.id, time: 15000 });
    const ok = +b.customId.split(':')[1] === t.c;
    if (ok && featureOn(i.guildId, 'economy')) { U(i.guildId, i.user.id).bal += 50; save(); }
    await b.update({ embeds: [emb(i.guildId, ok ? '✅ Correct!' : '❌ Wrong!', `${t.q}\nAnswer: **${t.a[t.c]}**`)], components: [] });
  } catch { i.editReply({ embeds: [emb(i.guildId, '⌛ Time\'s up!', `Answer: **${t.a[t.c]}**`)], components: [] }); }
}, { feature: 'fun', cooldown: 10 });

add('Fun', S().setName('say').setDescription('Make the bot say something').setDefaultMemberPermissions(P.ManageMessages)
  .addStringOption(strOpt('text', 'What to say', true)), async i => {
  await i.reply({ content: '✅ Sent.', flags: EPH });
  i.channel.send({ content: i.options.getString('text').slice(0, 2000), allowedMentions: { parse: [] } });
});

// ───────────────────────── ECONOMY ─────────────────────────
const JOBS = ['debugged a stubborn server', 'delivered pizzas', 'walked some dogs', 'streamed for strangers', 'fixed a neighbor\'s Wi-Fi', 'painted a mural', 'moderated a chaotic chat'];
const SYM = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];
const eco = { feature: 'economy' };

add('Economy', S().setName('balance').setDescription('Check a balance').addUserOption(o => userOpt(o)), i => {
  const u = i.options.getUser('user') ?? i.user, d = U(i.guildId, u.id);
  i.reply({ embeds: [emb(i.guildId, `${u.username}'s wallet`).addFields(
    { name: 'Wallet', value: money(d.bal), inline: true }, { name: 'Bank', value: money(d.bank), inline: true }, { name: 'Net worth', value: money(d.bal + d.bank), inline: true })] });
}, eco);

add('Economy', S().setName('daily').setDescription('Claim your daily reward'), i => {
  const d = U(i.guildId, i.user.id), cd = CONFIG.economy.dailyCooldownH * 36e5;
  if (Date.now() - d.daily < cd) return i.reply({ content: `⏳ Come back ${ts(d.daily + cd)}.`, flags: EPH });
  const n = rand(...CONFIG.economy.daily); d.bal += n; d.daily = Date.now(); save();
  i.reply({ embeds: [emb(i.guildId, '🎁 Daily reward', `You received **${money(n)}**!`)] });
}, eco);

add('Economy', S().setName('work').setDescription('Work for some coins'), i => {
  const d = U(i.guildId, i.user.id), cd = CONFIG.economy.workCooldownM * 6e4;
  if (Date.now() - d.work < cd) return i.reply({ content: `⏳ You can work again ${ts(d.work + cd)}.`, flags: EPH });
  const n = rand(...CONFIG.economy.work); d.bal += n; d.work = Date.now(); save();
  i.reply({ embeds: [emb(i.guildId, '💼 Work', `You ${pick(JOBS)} and earned **${money(n)}**.`)] });
}, eco);

add('Economy', S().setName('deposit').setDescription('Move coins to your bank').addStringOption(strOpt('amount', 'Number or "all"', true)), i => {
  const d = U(i.guildId, i.user.id), n = amt(i.options.getString('amount'), d.bal);
  if (!(n > 0) || n > d.bal) return i.reply({ content: '❌ Invalid amount.', flags: EPH });
  d.bal -= n; d.bank += n; save(); i.reply({ embeds: [emb(i.guildId, '🏦 Deposited', `Moved **${money(n)}** to your bank.`)] });
}, eco);

add('Economy', S().setName('withdraw').setDescription('Take coins from your bank').addStringOption(strOpt('amount', 'Number or "all"', true)), i => {
  const d = U(i.guildId, i.user.id), n = amt(i.options.getString('amount'), d.bank);
  if (!(n > 0) || n > d.bank) return i.reply({ content: '❌ Invalid amount.', flags: EPH });
  d.bank -= n; d.bal += n; save(); i.reply({ embeds: [emb(i.guildId, '🏦 Withdrawn', `Took **${money(n)}** from your bank.`)] });
}, eco);

add('Economy', S().setName('pay').setDescription('Send coins to someone').addUserOption(o => userOpt(o, true)).addIntegerOption(o => o.setName('amount').setDescription('Amount').setMinValue(1).setRequired(true)), i => {
  const t = i.options.getUser('user'), n = i.options.getInteger('amount'), d = U(i.guildId, i.user.id);
  if (t.bot || t.id === i.user.id) return i.reply({ content: '❌ Pick someone else.', flags: EPH });
  if (n > d.bal) return i.reply({ content: '❌ Not enough coins.', flags: EPH });
  d.bal -= n; U(i.guildId, t.id).bal += n; save();
  i.reply({ embeds: [emb(i.guildId, '💸 Payment sent', `${i.user} → ${t}: **${money(n)}**`)] });
}, eco);

add('Economy', S().setName('gamble').setDescription('Bet coins on a coin flip (45% win)').addStringOption(strOpt('bet', 'Number or "all"', true)), i => {
  const d = U(i.guildId, i.user.id), n = amt(i.options.getString('bet'), d.bal);
  if (!(n > 0) || n > d.bal) return i.reply({ content: '❌ Invalid bet.', flags: EPH });
  const win = Math.random() < 0.45; d.bal += win ? n : -n; save();
  i.reply({ embeds: [emb(i.guildId, win ? '🎉 You won!' : '💀 You lost!', `${win ? '+' : '-'}${money(n)}\nBalance: **${money(d.bal)}**`)] });
}, eco);

add('Economy', S().setName('slots').setDescription('Spin the slot machine').addStringOption(strOpt('bet', 'Number or "all"', true)), i => {
  const d = U(i.guildId, i.user.id), n = amt(i.options.getString('bet'), d.bal);
  if (!(n > 0) || n > d.bal) return i.reply({ content: '❌ Invalid bet.', flags: EPH });
  const r = [pick(SYM), pick(SYM), pick(SYM)], uniq = new Set(r).size;
  const mult = uniq === 1 ? (r[0] === '7️⃣' ? 10 : 5) : uniq === 2 ? 1.5 : 0;
  const payout = Math.floor(n * mult); d.bal += payout - n; save();
  i.reply({ embeds: [emb(i.guildId, '🎰 Slots', `**[ ${r.join(' | ')} ]**\n\n${payout ? `You won **${money(payout)}**!` : `You lost **${money(n)}**.`}\nBalance: **${money(d.bal)}**`)] });
}, eco);

add('Economy', S().setName('rob').setDescription('Attempt to rob someone (risky!)').addUserOption(o => userOpt(o, true)), i => {
  const t = i.options.getUser('user'), me = U(i.guildId, i.user.id), vic = U(i.guildId, t.id);
  if (t.bot || t.id === i.user.id) return i.reply({ content: '❌ Invalid target.', flags: EPH });
  if (vic.bal < 100) return i.reply({ content: '😅 They\'re not worth robbing.', flags: EPH });
  if (Math.random() < 0.4) {
    const n = Math.floor(vic.bal * rand(10, 30) / 100); vic.bal -= n; me.bal += n; save();
    i.reply({ embeds: [emb(i.guildId, '🥷 Success!', `You stole **${money(n)}** from ${t}!`)] });
  } else {
    const fine = Math.min(me.bal, Math.max(50, Math.floor(me.bal * 0.1))); me.bal -= fine; save();
    i.reply({ embeds: [emb(i.guildId, '🚨 Busted!', `You were caught and fined **${money(fine)}**.`)] });
  }
}, { ...eco, cooldown: 300 });

add('Economy', S().setName('shop').setDescription('Browse the shop'), i =>
  i.reply({ embeds: [emb(i.guildId, '🛒 Shop', CONFIG.shop.map(s => `${s.emoji} **${s.name}** — ${money(s.price)}\n└ ${s.desc}${s.roleId ? ' *(grants a role)*' : ''}`).join('\n\n') || 'Empty.')] }), eco);

add('Economy', S().setName('buy').setDescription('Buy an item')
  .addStringOption(o => o.setName('item').setDescription('Item').setRequired(true).addChoices(...CONFIG.shop.slice(0, 25).map(s => ({ name: s.name, value: s.id }))))
  .addIntegerOption(o => o.setName('quantity').setDescription('How many').setMinValue(1).setMaxValue(10)), async i => {
  const it = CONFIG.shop.find(s => s.id === i.options.getString('item')); if (!it) return i.reply({ content: '❌ Unknown item.', flags: EPH });
  const q = it.roleId ? 1 : (i.options.getInteger('quantity') ?? 1), d = U(i.guildId, i.user.id), cost = it.price * q;
  if (d.bal < cost) return i.reply({ content: `❌ You need ${money(cost)}.`, flags: EPH });
  if (it.roleId) { if (i.member.roles.cache.has(it.roleId)) return i.reply({ content: 'You already own that role.', flags: EPH }); await i.member.roles.add(it.roleId); }
  d.bal -= cost; d.inv[it.id] = (d.inv[it.id] || 0) + q; save();
  i.reply({ embeds: [emb(i.guildId, '✅ Purchased', `${it.emoji} **${q}× ${it.name}** for ${money(cost)}`)] });
}, eco);

add('Economy', S().setName('inventory').setDescription('See your items').addUserOption(o => userOpt(o)), i => {
  const u = i.options.getUser('user') ?? i.user, inv = U(i.guildId, u.id).inv;
  const lines = Object.entries(inv).filter(([, n]) => n > 0).map(([id, n]) => { const s = CONFIG.shop.find(x => x.id === id); return `${s?.emoji || '📦'} **${s?.name || id}** × ${n}`; });
  i.reply({ embeds: [emb(i.guildId, `🎒 ${u.username}'s inventory`, lines.join('\n') || 'Empty.')] });
}, eco);

// ───────────────────────── LEVELING ─────────────────────────
add('Leveling', S().setName('rank').setDescription('Show your level card').addUserOption(o => userOpt(o)), i => {
  const u = i.options.getUser('user') ?? i.user, d = U(i.guildId, u.id), n = need(d.lvl);
  const all = Object.entries(db.users).filter(([k]) => k.startsWith(i.guildId + ':')).sort((a, b) => (b[1].lvl - a[1].lvl) || (b[1].xp - a[1].xp));
  const pos = all.findIndex(([k]) => k === `${i.guildId}:${u.id}`) + 1;
  i.reply({ embeds: [emb(i.guildId, `${u.username}'s rank`, `**Level ${d.lvl}** • Rank #${pos}\n\`${bar(d.xp / n)}\` ${fmt(d.xp)}/${fmt(n)} XP`).setThumbnail(u.displayAvatarURL())] });
}, { feature: 'leveling' });

add('Leveling', S().setName('leaderboard').setDescription('Top members')
  .addStringOption(o => o.setName('type').setDescription('Ranking').addChoices({ name: 'Level / XP', value: 'xp' }, { name: 'Wealth', value: 'bal' })), i => {
  const type = i.options.getString('type') ?? 'xp';
  const rows = Object.entries(db.users).filter(([k]) => k.startsWith(i.guildId + ':')).map(([k, u]) => ({ id: k.split(':')[1], u }))
    .sort((a, b) => type === 'xp' ? (b.u.lvl - a.u.lvl) || (b.u.xp - a.u.xp) : (b.u.bal + b.u.bank) - (a.u.bal + a.u.bank)).slice(0, 10);
  const medals = ['🥇', '🥈', '🥉'];
  const text = rows.map((r, n) => `${medals[n] || `**${n + 1}.**`} <@${r.id}> — ${type === 'xp' ? `Level ${r.u.lvl} (${fmt(r.u.xp)} XP)` : money(r.u.bal + r.u.bank)}`).join('\n');
  i.reply({ embeds: [emb(i.guildId, type === 'xp' ? '🏆 Level leaderboard' : '💎 Richest members', text || 'Nobody yet!')], allowedMentions: { parse: [] } });
});

// ───────────────────────── MODERATION ─────────────────────────
const mod = { feature: 'moderation' };
const reasonOpt = o => o.setName('reason').setDescription('Reason');

add('Moderation', S().setName('kick').setDescription('Kick a member').setDefaultMemberPermissions(P.KickMembers)
  .addUserOption(o => userOpt(o, true)).addStringOption(reasonOpt), async i => {
  const m = await i.guild.members.fetch(i.options.getUser('user').id).catch(() => null);
  if (!canAct(i, m)) return i.reply({ content: "❌ I can't act on that member.", flags: EPH });
  const reason = i.options.getString('reason') ?? 'No reason provided';
  await dm(m.user, `You were kicked from **${i.guild.name}**: ${reason}`);
  await m.kick(`${i.user.tag}: ${reason}`);
  done(i, '👢 Member kicked', m.user, reason);
}, mod);

add('Moderation', S().setName('ban').setDescription('Ban a user').setDefaultMemberPermissions(P.BanMembers)
  .addUserOption(o => userOpt(o, true)).addStringOption(reasonOpt)
  .addIntegerOption(o => o.setName('delete_days').setDescription('Days of messages to delete (0-7)').setMinValue(0).setMaxValue(7)), async i => {
  const u = i.options.getUser('user'), m = await i.guild.members.fetch(u.id).catch(() => null);
  if (m && !canAct(i, m)) return i.reply({ content: "❌ I can't act on that member.", flags: EPH });
  const reason = i.options.getString('reason') ?? 'No reason provided';
  await dm(u, `You were banned from **${i.guild.name}**: ${reason}`);
  await i.guild.members.ban(u.id, { reason: `${i.user.tag}: ${reason}`, deleteMessageSeconds: (i.options.getInteger('delete_days') ?? 0) * 86400 });
  done(i, '🔨 User banned', u, reason);
}, mod);

add('Moderation', S().setName('unban').setDescription('Unban a user by ID').setDefaultMemberPermissions(P.BanMembers)
  .addStringOption(strOpt('user_id', 'User ID', true)).addStringOption(reasonOpt), async i => {
  const id = i.options.getString('user_id').trim(), reason = i.options.getString('reason') ?? 'No reason provided';
  const u = await client.users.fetch(id).catch(() => null);
  if (!u) return i.reply({ content: '❌ User not found.', flags: EPH });
  await i.guild.members.unban(id, `${i.user.tag}: ${reason}`).catch(() => { throw new Error('Not banned'); });
  done(i, '♻️ User unbanned', u, reason);
}, mod);

add('Moderation', S().setName('timeout').setDescription('Timeout a member').setDefaultMemberPermissions(P.ModerateMembers)
  .addUserOption(o => userOpt(o, true)).addStringOption(strOpt('duration', 'e.g. 10m, 2h, 1d', true)).addStringOption(reasonOpt), async i => {
  const m = await i.guild.members.fetch(i.options.getUser('user').id).catch(() => null);
  const ms = parseDur(i.options.getString('duration')), reason = i.options.getString('reason') ?? 'No reason provided';
  if (!canAct(i, m)) return i.reply({ content: "❌ I can't act on that member.", flags: EPH });
  if (ms < 1000) return i.reply({ content: '❌ Invalid duration.', flags: EPH });
  const dur = Math.min(ms, 28 * 864e5);
  await m.timeout(dur, `${i.user.tag}: ${reason}`);
  done(i, '🔇 Member timed out', m.user, reason, `\n**Duration:** ${human(dur)}`);
}, mod);

add('Moderation', S().setName('untimeout').setDescription('Remove a timeout').setDefaultMemberPermissions(P.ModerateMembers)
  .addUserOption(o => userOpt(o, true)), async i => {
  const m = await i.guild.members.fetch(i.options.getUser('user').id).catch(() => null);
  if (!m) return i.reply({ content: '❌ Member not found.', flags: EPH });
  await m.timeout(null); done(i, '🔊 Timeout removed', m.user, '—');
}, mod);

add('Moderation', S().setName('warn').setDescription('Warn a member').setDefaultMemberPermissions(P.ModerateMembers)
  .addUserOption(o => userOpt(o, true)).addStringOption(strOpt('reason', 'Reason', true)), async i => {
  const u = i.options.getUser('user'), reason = i.options.getString('reason');
  const w = (G(i.guildId).warns[u.id] ??= []); w.push({ mod: i.user.id, reason, at: Date.now() }); save();
  await dm(u, `⚠️ You were warned in **${i.guild.name}**: ${reason}`);
  let extra = `\n**Total warnings:** ${w.length}`;
  const lim = CONFIG.moderation.warnTimeoutAt;
  if (lim && w.length >= lim && w.length % lim === 0) {
    const m = await i.guild.members.fetch(u.id).catch(() => null);
    if (m?.moderatable) { await m.timeout(CONFIG.moderation.warnTimeoutMinutes * 6e4, 'Auto: too many warnings'); extra += `\n🔇 Auto-timeout for ${CONFIG.moderation.warnTimeoutMinutes}m.`; }
  }
  done(i, '⚠️ Member warned', u, reason, extra);
}, mod);

add('Moderation', S().setName('warnings').setDescription("View a member's warnings").setDefaultMemberPermissions(P.ModerateMembers)
  .addUserOption(o => userOpt(o, true)), i => {
  const u = i.options.getUser('user'), w = G(i.guildId).warns[u.id] || [];
  i.reply({ embeds: [emb(i.guildId, `⚠️ Warnings for ${u.username}`, w.map((x, n) => `**${n + 1}.** ${x.reason} — <@${x.mod}> ${ts(x.at)}`).join('\n') || 'No warnings.')], allowedMentions: { parse: [] } });
}, mod);

add('Moderation', S().setName('clearwarns').setDescription("Clear a member's warnings").setDefaultMemberPermissions(P.ModerateMembers)
  .addUserOption(o => userOpt(o, true)), i => {
  delete G(i.guildId).warns[i.options.getUser('user').id]; save();
  i.reply({ embeds: [emb(i.guildId, '🧽 Warnings cleared', `Cleared all warnings for ${i.options.getUser('user')}.`)] });
}, mod);

add('Moderation', S().setName('purge').setDescription('Bulk delete messages').setDefaultMemberPermissions(P.ManageMessages)
  .addIntegerOption(o => o.setName('amount').setDescription('1-100').setMinValue(1).setMaxValue(100).setRequired(true))
  .addUserOption(o => userOpt(o, false, 'Only this user')), async i => {
  await i.deferReply({ flags: EPH });
  let msgs = await i.channel.messages.fetch({ limit: 100 });
  const t = i.options.getUser('user'); if (t) msgs = msgs.filter(m => m.author.id === t.id);
  const del = await i.channel.bulkDelete([...msgs.values()].slice(0, i.options.getInteger('amount')), true);
  i.editReply(`🧹 Deleted **${del.size}** messages.`);
  modLog(i.guild, emb(i.guildId, '🧹 Purge', `${i.user} deleted ${del.size} messages in ${i.channel}`));
}, mod);

add('Moderation', S().setName('slowmode').setDescription('Set channel slowmode').setDefaultMemberPermissions(P.ManageChannels)
  .addIntegerOption(o => o.setName('seconds').setDescription('0 to disable').setMinValue(0).setMaxValue(21600).setRequired(true)), async i => {
  await i.channel.setRateLimitPerUser(i.options.getInteger('seconds'));
  i.reply({ embeds: [emb(i.guildId, '🐌 Slowmode', `Set to **${i.options.getInteger('seconds')}s**.`)] });
}, mod);

for (const [name, lock] of [['lock', true], ['unlock', false]]) {
  add('Moderation', S().setName(name).setDescription(`${lock ? 'Lock' : 'Unlock'} this channel`).setDefaultMemberPermissions(P.ManageChannels), async i => {
    await i.channel.permissionOverwrites.edit(i.guild.roles.everyone, { SendMessages: lock ? false : null });
    i.reply({ embeds: [emb(i.guildId, lock ? '🔒 Channel locked' : '🔓 Channel unlocked', `${i.channel} is now ${lock ? 'locked' : 'open'}.`)] });
  }, mod);
}

add('Moderation', S().setName('nickname').setDescription("Change a member's nickname").setDefaultMemberPermissions(P.ManageNicknames)
  .addUserOption(o => userOpt(o, true)).addStringOption(strOpt('nick', 'New nickname (empty to reset)')), async i => {
  const m = await i.guild.members.fetch(i.options.getUser('user').id).catch(() => null);
  if (!canAct(i, m)) return i.reply({ content: "❌ I can't act on that member.", flags: EPH });
  await m.setNickname(i.options.getString('nick') ?? null);
  i.reply({ embeds: [emb(i.guildId, '✏️ Nickname updated', `${m} is now **${m.displayName}**.`)] });
}, mod);

// ───────────────────────── UTILITY ─────────────────────────
const snipes = new Map();
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'];
const pollCmd = S().setName('poll').setDescription('Create a poll').addStringOption(strOpt('question', 'Question', true));
[1, 2, 3, 4].forEach(n => pollCmd.addStringOption(o => o.setName(`option${n}`).setDescription(`Option ${n}`).setRequired(n <= 2)));
add('Utility', pollCmd, async i => {
  const opts = [1, 2, 3, 4].map(n => i.options.getString(`option${n}`)).filter(Boolean);
  await i.reply({ embeds: [emb(i.guildId, `📊 ${i.options.getString('question')}`, opts.map((o, n) => `${NUM[n]} ${o}`).join('\n\n')).setAuthor({ name: i.user.username, iconURL: i.user.displayAvatarURL() })] });
  const msg = await i.fetchReply();
  for (let n = 0; n < opts.length; n++) await msg.react(NUM[n]).catch(() => {});
});

add('Utility', S().setName('remind').setDescription('Set a reminder')
  .addStringOption(strOpt('time', 'e.g. 30m, 2h, 1d', true)).addStringOption(strOpt('text', 'What to remind you about', true)), i => {
  const ms = parseDur(i.options.getString('time'));
  if (ms < 5000 || ms > 365 * 864e5) return i.reply({ content: '❌ Use a duration between 5s and 365d.', flags: EPH });
  db.reminders.push({ user: i.user.id, channel: i.channelId, at: Date.now() + ms, text: i.options.getString('text').slice(0, 500) }); save();
  i.reply({ embeds: [emb(i.guildId, '⏰ Reminder set', `I'll remind you ${ts(Date.now() + ms)}.`)] });
});

add('Utility', S().setName('embed').setDescription('Send a custom embed').setDefaultMemberPermissions(P.ManageMessages)
  .addStringOption(strOpt('title', 'Title', true)).addStringOption(strOpt('description', 'Description', true))
  .addStringOption(strOpt('color', 'Hex color like #ff8800')).addStringOption(strOpt('image', 'Image URL')).addStringOption(strOpt('thumbnail', 'Thumbnail URL')).addStringOption(strOpt('footer', 'Footer text')), async i => {
  const c = i.options.getString('color'), e = new EmbedBuilder().setTitle(i.options.getString('title')).setDescription(i.options.getString('description').replace(/\\n/g, '\n'))
    .setColor(c && isHex(c) ? hex(c) : color(i.guildId));
  if (i.options.getString('image')) e.setImage(i.options.getString('image'));
  if (i.options.getString('thumbnail')) e.setThumbnail(i.options.getString('thumbnail'));
  if (i.options.getString('footer')) e.setFooter({ text: i.options.getString('footer') });
  await i.channel.send({ embeds: [e] });
  i.reply({ content: '✅ Embed sent.', flags: EPH });
});

add('Utility', S().setName('afk').setDescription('Set yourself as AFK').addStringOption(strOpt('reason', 'Why you are away')), i => {
  U(i.guildId, i.user.id).afk = { reason: (i.options.getString('reason') ?? 'AFK').slice(0, 100), at: Date.now() }; save();
  i.reply({ embeds: [emb(i.guildId, '💤 You are now AFK', i.options.getString('reason') ?? 'AFK')] });
});

add('Utility', S().setName('snipe').setDescription('Show the last deleted message here'), i => {
  const s = snipes.get(i.channelId);
  if (!s) return i.reply({ content: 'Nothing to snipe!', flags: EPH });
  i.reply({ embeds: [emb(i.guildId, '🎯 Sniped', s.content).setAuthor({ name: s.author, iconURL: s.avatar }).setFooter({ text: `Deleted ${human(Date.now() - s.at)} ago` })] });
});

add('Utility', S().setName('calc').setDescription('Calculate an expression').addStringOption(strOpt('expression', 'e.g. (5+3)*2^3', true)), i => {
  const ex = i.options.getString('expression').replace(/\^/g, '**');
  if (!/^[\d\s+\-*/%().]+$/.test(ex) || ex.length > 100) return i.reply({ content: '❌ Only numbers and + - * / % ^ ( ) are allowed.', flags: EPH });
  let r; try { r = Function(`"use strict";return (${ex})`)(); } catch { r = NaN; }
  if (!Number.isFinite(r)) return i.reply({ content: '❌ Could not evaluate that.', flags: EPH });
  i.reply({ embeds: [emb(i.guildId, '🧮 Calculator', `\`${i.options.getString('expression')}\` = **${r}**`)] });
});

// ───────────────────────── ADMIN ─────────────────────────
const chOpt = (o, n, d, req) => o.setName(n).setDescription(d).addChannelTypes(ChannelType.GuildText).setRequired(!!req);
add('Admin', S().setName('config').setDescription('Customize the bot for this server').setDefaultMemberPermissions(P.ManageGuild)
  .addSubcommand(s => s.setName('view').setDescription('Show current settings'))
  .addSubcommand(s => s.setName('logs').setDescription('Set the log channel').addChannelOption(o => chOpt(o, 'channel', 'Log channel', true)))
  .addSubcommand(s => s.setName('welcome').setDescription('Set welcome channel and message').addChannelOption(o => chOpt(o, 'channel', 'Channel', true)).addStringOption(strOpt('message', 'Vars: {user} {username} {server} {count}')))
  .addSubcommand(s => s.setName('leave').setDescription('Set the leave message').addStringOption(strOpt('message', 'Vars: {username} {server} {count}', true)))
  .addSubcommand(s => s.setName('autorole').setDescription('Role for new members (omit to disable)').addRoleOption(o => o.setName('role').setDescription('Role')))
  .addSubcommand(s => s.setName('color').setDescription('Embed color for this server').addStringOption(strOpt('hex', 'e.g. #ff66aa', true)))
  .addSubcommand(s => s.setName('levels').setDescription('Level-up channel (omit = same channel)').addChannelOption(o => chOpt(o, 'channel', 'Channel')))
  .addSubcommand(s => s.setName('prefix').setDescription('Prefix for custom commands').addStringOption(strOpt('prefix', 'Prefix, e.g. !', true)))
  .addSubcommand(s => s.setName('module').setDescription('Enable or disable a module')
    .addStringOption(o => o.setName('name').setDescription('Module').setRequired(true).addChoices(...Object.keys(CONFIG.features).map(k => ({ name: k, value: k }))))
    .addBooleanOption(o => o.setName('enabled').setDescription('On or off').setRequired(true)))
  .addSubcommand(s => s.setName('reset').setDescription('Reset all settings for this server')), async i => {
  const gs = G(i.guildId), s = gs.s, sc = i.options.getSubcommand(), ok = t => i.reply({ embeds: [emb(i.guildId, '✅ Updated', t)] });
  if (sc === 'view') {
    const c = id => (id ? `<#${id}>` : '`not set`');
    return i.reply({ embeds: [emb(i.guildId, '⚙️ Server configuration').addFields(
      { name: 'Logs', value: c(s.logChannel), inline: true }, { name: 'Welcome', value: c(s.welcomeChannel), inline: true },
      { name: 'Level-ups', value: s.levelChannel ? c(s.levelChannel) : 'same channel', inline: true },
      { name: 'Autorole', value: s.autorole ? `<@&${s.autorole}>` : '`not set`', inline: true },
      { name: 'Prefix', value: `\`${s.prefix ?? CONFIG.prefix}\``, inline: true }, { name: 'Color', value: `\`${s.color ?? CONFIG.color}\``, inline: true },
      { name: 'Welcome text', value: s.welcomeMsg ?? CONFIG.welcome.message }, { name: 'Leave text', value: s.leaveMsg ?? CONFIG.welcome.leave },
      { name: 'Disabled modules', value: gs.disabled.join(', ') || 'none' })] });
  }
  if (sc === 'logs') { s.logChannel = i.options.getChannel('channel').id; ok(`Logs → <#${s.logChannel}>`); }
  else if (sc === 'welcome') { s.welcomeChannel = i.options.getChannel('channel').id; if (i.options.getString('message')) s.welcomeMsg = i.options.getString('message'); ok(`Welcome → <#${s.welcomeChannel}>`); }
  else if (sc === 'leave') { s.leaveMsg = i.options.getString('message'); ok('Leave message updated.'); }
  else if (sc === 'autorole') { const r = i.options.getRole('role'); s.autorole = r?.id ?? null; ok(r ? `Autorole → ${r}` : 'Autorole disabled.'); }
  else if (sc === 'color') { const h = i.options.getString('hex'); if (!isHex(h)) return i.reply({ content: '❌ Use a hex color like `#ff66aa`.', flags: EPH }); s.color = hex(h); ok(`Color → \`${s.color}\``); }
  else if (sc === 'levels') { s.levelChannel = i.options.getChannel('channel')?.id ?? null; ok(s.levelChannel ? `Level-ups → <#${s.levelChannel}>` : 'Level-ups post in the same channel.'); }
  else if (sc === 'prefix') { s.prefix = i.options.getString('prefix').slice(0, 3); ok(`Prefix → \`${s.prefix}\``); }
  else if (sc === 'module') {
    const n = i.options.getString('name'), on = i.options.getBoolean('enabled');
    gs.disabled = gs.disabled.filter(x => x !== n); if (!on) gs.disabled.push(n); ok(`Module **${n}** is now ${on ? 'enabled' : 'disabled'}.`);
  } else if (sc === 'reset') { gs.s = {}; gs.disabled = []; ok('All settings were reset.'); }
  save();
});

add('Admin', S().setName('customcommand').setDescription('Manage custom prefix commands').setDefaultMemberPermissions(P.ManageGuild)
  .addSubcommand(s => s.setName('add').setDescription('Add or update a command').addStringOption(strOpt('name', 'Command name', true)).addStringOption(strOpt('response', 'Vars: {user} {mention} {server} {args} {random}', true)))
  .addSubcommand(s => s.setName('remove').setDescription('Remove a command').addStringOption(strOpt('name', 'Command name', true)))
  .addSubcommand(s => s.setName('list').setDescription('List custom commands')), i => {
  const cc = G(i.guildId).cc, sc = i.options.getSubcommand(), name = i.options.getString('name')?.toLowerCase();
  if (sc === 'list') return i.reply({ embeds: [emb(i.guildId, '🧩 Custom commands', Object.keys(cc).map(k => `\`${G(i.guildId).s.prefix ?? CONFIG.prefix}${k}\``).join(', ') || 'None yet.')] });
  if (sc === 'add') {
    if (!/^[a-z0-9_-]{1,20}$/.test(name)) return i.reply({ content: '❌ Name: 1-20 chars (a-z, 0-9, _ -).', flags: EPH });
    if (!cc[name] && Object.keys(cc).length >= 50) return i.reply({ content: '❌ Limit of 50 commands.', flags: EPH });
    cc[name] = i.options.getString('response').slice(0, 1500); save();
    return i.reply({ embeds: [emb(i.guildId, '✅ Command saved', `\`${G(i.guildId).s.prefix ?? CONFIG.prefix}${name}\``)] });
  }
  if (!cc[name]) return i.reply({ content: '❌ No such command.', flags: EPH });
  delete cc[name]; save(); i.reply({ embeds: [emb(i.guildId, '🗑️ Command removed', `\`${name}\``)] });
}, { feature: 'customCommands' });

add('Admin', S().setName('ticketpanel').setDescription('Post a ticket panel in this channel').setDefaultMemberPermissions(P.ManageGuild)
  .addRoleOption(o => o.setName('support_role').setDescription('Role that can see tickets'))
  .addChannelOption(o => o.setName('category').setDescription('Category for tickets').addChannelTypes(ChannelType.GuildCategory))
  .addStringOption(strOpt('message', 'Panel text')), async i => {
  G(i.guildId).s.ticket = { role: i.options.getRole('support_role')?.id, category: i.options.getChannel('category')?.id }; save();
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:open').setLabel('Open a ticket').setEmoji('🎫').setStyle(ButtonStyle.Primary));
  await i.channel.send({ embeds: [emb(i.guildId, '🎫 Support', i.options.getString('message') ?? 'Need help? Press the button below to open a private ticket.')], components: [row] });
  i.reply({ content: '✅ Panel posted.', flags: EPH });
}, { feature: 'tickets' });

const rpCmd = S().setName('rolepanel').setDescription('Post a self-assign role panel').setDefaultMemberPermissions(P.ManageRoles).addStringOption(strOpt('title', 'Panel title', true));
[1, 2, 3, 4, 5].forEach(n => rpCmd.addRoleOption(o => o.setName(`role${n}`).setDescription(`Role ${n}`).setRequired(n === 1)));
add('Admin', rpCmd, async i => {
  const roles = [1, 2, 3, 4, 5].map(n => i.options.getRole(`role${n}`)).filter(Boolean);
  const row = new ActionRowBuilder().addComponents(roles.map(r => new ButtonBuilder().setCustomId(`rr:${r.id}`).setLabel(r.name.slice(0, 80)).setStyle(ButtonStyle.Secondary)));
  await i.channel.send({ embeds: [emb(i.guildId, `🎭 ${i.options.getString('title')}`, 'Press a button to toggle a role.')], components: [row] });
  i.reply({ content: '✅ Panel posted.', flags: EPH });
});

add('Admin', S().setName('giveaway').setDescription('Manage giveaways').setDefaultMemberPermissions(P.ManageGuild)
  .addSubcommand(s => s.setName('start').setDescription('Start a giveaway').addStringOption(strOpt('prize', 'Prize', true)).addStringOption(strOpt('duration', 'e.g. 1h, 2d', true))
    .addIntegerOption(o => o.setName('winners').setDescription('Number of winners').setMinValue(1).setMaxValue(10)))
  .addSubcommand(s => s.setName('end').setDescription('End a giveaway now').addStringOption(strOpt('message_id', 'Giveaway message ID', true)))
  .addSubcommand(s => s.setName('reroll').setDescription('Pick new winners').addStringOption(strOpt('message_id', 'Giveaway message ID', true))), async i => {
  const sc = i.options.getSubcommand();
  if (sc === 'start') {
    const dur = parseDur(i.options.getString('duration'));
    if (dur < 10000 || dur > 30 * 864e5) return i.reply({ content: '❌ Duration must be 10s–30d.', flags: EPH });
    const prize = i.options.getString('prize'), winners = i.options.getInteger('winners') ?? 1, end = Date.now() + dur;
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('gw:enter').setLabel('Enter').setEmoji('🎉').setStyle(ButtonStyle.Success));
    await i.reply({ embeds: [emb(i.guildId, '🎉 GIVEAWAY', `**${prize}**\nEnds ${ts(end)}\nWinners: **${winners}**\nHosted by ${i.user}`)], components: [row] });
    const msg = await i.fetchReply();
    G(i.guildId).gw[msg.id] = { channelId: i.channelId, prize, end, winners, entries: [], ended: false }; save();
  } else {
    const id = i.options.getString('message_id'), g = G(i.guildId).gw[id];
    if (!g) return i.reply({ content: '❌ Giveaway not found.', flags: EPH });
    if (sc === 'end' && g.ended) return i.reply({ content: '❌ Already ended.', flags: EPH });
    if (sc === 'reroll' && !g.ended) return i.reply({ content: '❌ It has not ended yet.', flags: EPH });
    await endGiveaway(i.guildId, id); i.reply({ content: '✅ Done.', flags: EPH });
  }
}, { feature: 'giveaways' });

async function endGiveaway(gid, mid) {
  const g = G(gid).gw[mid]; if (!g) return;
  const ch = client.guilds.cache.get(gid)?.channels.cache.get(g.channelId);
  const pool = [...g.entries], winners = [];
  while (winners.length < g.winners && pool.length) winners.push(pool.splice(rand(0, pool.length - 1), 1)[0]);
  g.ended = true; save();
  const list = winners.map(w => `<@${w}>`).join(', ');
  const msg = await ch?.messages.fetch(mid).catch(() => null);
  msg?.edit({ embeds: [emb(gid, '🎉 GIVEAWAY ENDED', `**${g.prize}**\nWinners: ${list || 'nobody'}`)], components: [] }).catch(() => {});
  ch?.send(winners.length ? `🎉 Congratulations ${list}! You won **${g.prize}**!` : `😔 No valid entries for **${g.prize}**.`).catch(() => {});
}

// ════════════════════════════════════════════════════════════════════
//  Client + events
// ════════════════════════════════════════════════════════════════════
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Message, Partials.Channel],
  allowedMentions: { parse: ['users'], repliedUser: false },
});

let statusIdx = 0;
function setStatus() {
  const s = CONFIG.statuses[statusIdx++ % CONFIG.statuses.length]; if (!s) return;
  const vars = { guilds: client.guilds.cache.size, users: fmt(client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)), commands: commands.size };
  client.user.setPresence({ status: CONFIG.presence, activities: [{ name: fill(s.text, vars), type: ActivityType[s.type] ?? ActivityType.Playing }] });
}

client.once(Events.ClientReady, async () => {
  console.log(`✅ Logged in as ${client.user.tag} • ${commands.size} commands`);
  try {
    const body = commands.map(c => c.data.toJSON());
    const rest = new REST().setToken(CONFIG.token);
    await rest.put(CONFIG.devGuildId ? Routes.applicationGuildCommands(client.user.id, CONFIG.devGuildId) : Routes.applicationCommands(client.user.id), { body });
    console.log(`📡 Registered ${body.length} slash commands${CONFIG.devGuildId ? ' (dev guild)' : ' globally'}`);
  } catch (e) { console.error('Command registration failed:', e); }
  setStatus(); setInterval(setStatus, CONFIG.statusInterval);

  setInterval(async () => {                      // scheduler: reminders, giveaways, cleanup
    const now = Date.now();
    for (const r of db.reminders.filter(r => r.at <= now)) {
      const ch = await client.channels.fetch(r.channel).catch(() => null);
      const text = `<@${r.user}> ⏰ Reminder: ${r.text}`;
      if (ch?.send) ch.send({ content: text, allowedMentions: { users: [r.user] } }).catch(() => {});
      else client.users.fetch(r.user).then(u => u.send(text)).catch(() => {});
    }
    if (db.reminders.some(r => r.at <= now)) { db.reminders = db.reminders.filter(r => r.at > now); save(); }
    for (const [gid, gs] of Object.entries(db.guilds)) for (const [mid, g] of Object.entries(gs.gw)) if (!g.ended && g.end <= now) await endGiveaway(gid, mid);
    for (const [k, v] of cooldowns) if (v < now) cooldowns.delete(k);
  }, 10000);
});

async function runCommand(i) {
  const c = commands.get(i.commandName); if (!c) return;
  if (!i.inGuild()) return i.reply({ content: 'Use this in a server.', flags: EPH });
  if (c.feature && !featureOn(i.guildId, c.feature)) return i.reply({ content: `🚫 The **${c.feature}** module is disabled here.`, flags: EPH });
  const key = `${c.data.name}:${i.user.id}`, now = Date.now(), until = cooldowns.get(key) || 0;
  if (until > now) return i.reply({ content: `⏳ Slow down! Try again ${ts(until)}.`, flags: EPH });
  cooldowns.set(key, now + (c.cooldown ?? CONFIG.defaultCooldown) * 1000);
  await c.run(i);
}

async function onButton(i) {
  const [k, a] = i.customId.split(':');
  if (k === 'rr') {
    const has = i.member.roles.cache.has(a);
    await (has ? i.member.roles.remove(a) : i.member.roles.add(a));
    return i.reply({ content: `${has ? '➖ Removed' : '➕ Added'} <@&${a}>`, flags: EPH, allowedMentions: { parse: [] } });
  }
  if (k === 'gw') {
    const g = G(i.guildId).gw[i.message.id];
    if (!g || g.ended) return i.reply({ content: '❌ This giveaway has ended.', flags: EPH });
    const had = g.entries.includes(i.user.id);
    g.entries = had ? g.entries.filter(x => x !== i.user.id) : [...g.entries, i.user.id]; save();
    return i.reply({ content: had ? '➖ You left the giveaway.' : `🎉 You're in! (${g.entries.length} entries)`, flags: EPH });
  }
  if (k === 'ticket' && a === 'open') {
    if (!featureOn(i.guildId, 'tickets')) return i.reply({ content: 'Tickets are disabled.', flags: EPH });
    const existing = i.guild.channels.cache.find(c => c.topic === `ticket:${i.user.id}`);
    if (existing) return i.reply({ content: `You already have a ticket: ${existing}`, flags: EPH });
    const t = G(i.guildId).s.ticket || {};
    const allow = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles];
    const ch = await i.guild.channels.create({
      name: `ticket-${i.user.username}`.slice(0, 90), type: ChannelType.GuildText, topic: `ticket:${i.user.id}`,
      parent: t.category || null,
      permissionOverwrites: [
        { id: i.guild.id, deny: [P.ViewChannel] }, { id: i.user.id, allow },
        { id: client.user.id, allow: [...allow, P.ManageChannels] },
        ...(t.role ? [{ id: t.role, allow }] : []),
      ],
    });
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:close').setLabel('Close ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger));
    await ch.send({ content: `${i.user}${t.role ? ` <@&${t.role}>` : ''}`, embeds: [emb(i.guildId, '🎫 Ticket opened', 'Describe your issue and staff will be with you shortly.')], components: [row], allowedMentions: { parse: ['users', 'roles'] } });
    return i.reply({ content: `✅ Ticket created: ${ch}`, flags: EPH });
  }
  if (k === 'ticket' && a === 'close') {
    const owner = i.channel.topic?.replace('ticket:', '');
    if (i.user.id !== owner && !i.member.permissions.has(P.ManageChannels)) return i.reply({ content: '❌ Only staff or the ticket owner can close this.', flags: EPH });
    await i.reply({ embeds: [emb(i.guildId, '🔒 Closing', 'This ticket will be deleted in 5 seconds.')] });
    setTimeout(() => i.channel.delete().catch(() => {}), 5000);
  }
}

client.on('interactionCreate', async i => {
  try {
    if (i.isChatInputCommand()) return await runCommand(i);
    if (i.isStringSelectMenu() && i.customId === 'help:cat') return await i.update(helpPayload(i.guildId, i.values[0]));
    if (i.isButton()) return await onButton(i);
  } catch (err) {
    console.error(err);
    const m = { content: `❌ ${err.message?.includes('Missing') ? 'I am missing permissions for that.' : 'Something went wrong.'}`, flags: EPH };
    (i.replied || i.deferred ? i.followUp(m) : i.reply(m)).catch(() => {});
  }
});

const xpCd = new Map();
client.on('messageCreate', async m => {
  if (m.author.bot || !m.guild) return;
  const gid = m.guild.id, gs = G(gid);
  // AFK handling
  const me = db.users[`${gid}:${m.author.id}`];
  if (me?.afk) { me.afk = null; save(); m.reply('👋 Welcome back, I removed your AFK.').then(x => setTimeout(() => x.delete().catch(() => {}), 5000)).catch(() => {}); }
  for (const u of m.mentions.users.values()) {
    const a = db.users[`${gid}:${u.id}`]?.afk;
    if (a) m.reply({ content: `💤 **${u.username}** is AFK: ${a.reason} (${ts(a.at)})`, allowedMentions: { parse: [] } }).catch(() => {});
  }
  // Leveling
  if (featureOn(gid, 'leveling')) {
    const L = CONFIG.leveling, k = `${gid}:${m.author.id}`;
    if (Date.now() - (xpCd.get(k) || 0) >= L.cooldown * 1000) {
      xpCd.set(k, Date.now());
      const u = U(gid, m.author.id); u.xp += rand(...L.xp);
      let up = false; while (u.xp >= need(u.lvl)) { u.xp -= need(u.lvl); u.lvl++; up = true; }
      save();
      if (up) {
        const ch = (gs.s.levelChannel && m.guild.channels.cache.get(gs.s.levelChannel)) || m.channel;
        ch.send({ content: fill(L.message, { user: `<@${m.author.id}>`, username: m.author.username, level: u.lvl }), allowedMentions: { users: [m.author.id] } }).catch(() => {});
        if (L.rewards[u.lvl]) m.member?.roles.add(L.rewards[u.lvl]).catch(() => {});
      }
    }
  }
  // Custom prefix commands
  const prefix = gs.s.prefix ?? CONFIG.prefix;
  if (featureOn(gid, 'customCommands') && m.content.startsWith(prefix)) {
    const [name, ...args] = m.content.slice(prefix.length).trim().split(/\s+/);
    const resp = gs.cc[name?.toLowerCase()];
    if (resp) m.channel.send({
      content: fill(resp, { user: m.author.username, mention: `<@${m.author.id}>`, server: m.guild.name, channel: `<#${m.channel.id}>`, args: args.join(' '), count: m.guild.memberCount, random: rand(1, 100) }).slice(0, 2000),
      allowedMentions: { users: [m.author.id] },
    }).catch(() => {});
  }
});

const memberVars = m => ({ user: `<@${m.id}>`, username: m.user.username, server: m.guild.name, count: m.guild.memberCount });
client.on('guildMemberAdd', m => {
  const gs = G(m.guild.id);
  if (gs.s.autorole) m.roles.add(gs.s.autorole).catch(() => {});
  modLog(m.guild, emb(m.guild.id, '📥 Member joined', `${m} (${m.user.tag})\nAccount created ${ts(m.user.createdTimestamp)}`));
  if (!featureOn(m.guild.id, 'welcome') || !gs.s.welcomeChannel) return;
  m.guild.channels.cache.get(gs.s.welcomeChannel)?.send({
    embeds: [emb(m.guild.id, null, fill(gs.s.welcomeMsg ?? CONFIG.welcome.message, memberVars(m))).setThumbnail(m.user.displayAvatarURL())],
    allowedMentions: { users: [m.id] },
  }).catch(() => {});
});
client.on('guildMemberRemove', m => {
  const gs = G(m.guild.id);
  modLog(m.guild, emb(m.guild.id, '📤 Member left', `${m.user.tag} (${m.id})`));
  if (!featureOn(m.guild.id, 'welcome') || !gs.s.welcomeChannel) return;
  m.guild.channels.cache.get(gs.s.welcomeChannel)?.send({ embeds: [emb(m.guild.id, null, fill(gs.s.leaveMsg ?? CONFIG.welcome.leave, memberVars(m)))] }).catch(() => {});
});
client.on('messageDelete', m => {
  if (!m.guild || m.author?.bot || !m.content) return;
  snipes.set(m.channelId, { content: m.content.slice(0, 1500), author: m.author.tag, avatar: m.author.displayAvatarURL(), at: Date.now() });
  modLog(m.guild, emb(m.guild.id, '🗑️ Message deleted', `**Author:** ${m.author} in ${m.channel}\n${m.content.slice(0, 1500)}`));
});
client.on('messageUpdate', (o, n) => {
  if (!n.guild || n.author?.bot || !o.content || o.content === n.content) return;
  modLog(n.guild, emb(n.guild.id, '✏️ Message edited', `**Author:** ${n.author} in ${n.channel} [Jump](${n.url})\n**Before:** ${o.content.slice(0, 900)}\n**After:** ${(n.content || '').slice(0, 900)}`));
});

if (!CONFIG.token) {
  console.error('❌ No token found. Set DISCORD_TOKEN (env var or .env file) and try again.');
  process.exit(1);
}
client.login(CONFIG.token);
