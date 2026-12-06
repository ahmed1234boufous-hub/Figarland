# Figarland Bot — a single-file Discord bot

One file, zero database setup: **`index.js`** is a complete, highly customizable Discord bot built with **discord.js v14**. All data is stored in a simple local `data.json` file, all settings are editable from inside Discord with `/config`, and the bot now ships **64 slash commands across 11 modules**.

## 1. Modules

| Module | What it does |
| --- | --- |
| 🧭 General | ping, help (category browser), botinfo, serverinfo, userinfo, avatar, servericon |
| 🎉 Fun | 8ball, coinflip, dice, rps, choose, reverse, ship, joke, fact, topic, action (hug/slap/pat/bonk…), trivia, say |
| 💰 Economy | balance, daily, work, deposit, withdraw, pay, gamble, slots, rob, shop, buy, inventory |
| 📈 Leveling | XP on chat, `/rank` card, `/leaderboard` (levels or wealth), level roles + level-up channel |
| 🛡️ Moderation | kick, ban, unban, timeout, untimeout, warn (+ auto-timeout), warnings, clearwarns, purge, slowmode, lock/unlock, nickname |
| 🧰 Utility | poll, remind, embed, afk, snipe, calc, roleinfo |
| ⚙️ Admin | `/config` (logs, welcome, autorole, color, prefix, module toggles…), custom prefix commands, ticket panel, role panel, giveaways |
| 👋 Welcome | `/welcome` — channel, message, leave message, DM greeting, autorole, live test |
| 🤖 Automod | `/automod` — invite links, links, blocked words, mention spam, anti-spam, punishments |
| 💡 Suggestions | `/suggest` + `/suggestions` — voting buttons, staff approve/decline, stats |
| 🎂 Birthdays | `/birthday` — set/list/upcoming + automatic daily congratulations |

## 2. New in v1.1

### 👋 Welcome commands (`/welcome`, Manage Server)
- `/welcome channel` — where greetings are posted
- `/welcome message` — supports `{user}` `{username}` `{server}` `{count}`
- `/welcome leave` — goodbye message with the same variables
- `/welcome dm enabled:<on/off> [message]` — private DM greeting for new members
- `/welcome autorole [role]` — role granted on join (omit role to disable)
- `/welcome test` — posts a real preview in the configured channel
- `/welcome view` — shows the current setup

### 🤖 Automod (`/automod`, Manage Server)
Rules: **invite links** (on by default), **all links**, **blocked words** (word-boundary match), **mention spam**, **anti-spam** (N messages in M seconds). Punishments: delete only, or delete + 10-minute timeout after 3 strikes. Staff with *Manage Messages* are always exempt; every action is reported to the log channel.

- `/automod toggle rule:<rule> enabled:<bool>` · `/automod mentions limit:<n>` · `/automod spam messages:<n> seconds:<n>` · `/automod punish action:<delete|timeout>`
- `/automod words_add words:"a, b, c"` · `words_remove` · `words_list` · `words_clear` · `automod view`

### 💡 Suggestions (`/suggest`, `/suggestions`)
- Admin sets the target channel with `/suggestions channel`
- Anyone runs `/suggest text:<idea>` — the bot posts a numbered suggestion embed with 👍/👎 vote buttons and live counts
- Staff (Manage Server) press ✅ Approve / ❌ Decline — the embed turns green/red and the author gets a DM
- `/suggestions stats` shows totals by status; `/config module name:suggestions` disables the whole module

### 🎂 Birthdays (`/birthday`)
- `/birthday set day:<1-31> month:<1-12> [year]` — save yours (year is optional, shows age)
- `/birthday list` · `/birthday upcoming` — next 10 birthdays with countdowns
- `/birthday show [user]` · `/birthday clear`
- Admin: `/birthday channel` + `/birthday message` — once a day the bot congratulates everyone whose birthday it is (`{user}` `{server}` variables)

### Extra commands
`/servericon` (General), `/roleinfo` (Utility), `/topic` (Fun conversation starter).

## 3. Quick start

```bash
npm install
cp .env.example .env      # then paste your bot token
npm start
```

1. Create the app at <https://discord.com/developers/applications>, add a **Bot**, copy the token into `.env`.
2. Enable **privileged intents**: *Server Members Intent* (welcome/autorole) and *Message Content Intent* (XP, automod, custom commands).
3. Invite with `bot` + `applications.commands` scopes. Set `GUILD_ID` in `.env` while testing — commands then appear instantly in that one server instead of up to an hour globally.

## 4. Configuration

- **In-file**: everything lives in the `CONFIG` object at the top of `index.js` (colors, economy rates, XP curve, shop items, welcome texts…).
- **`config.json`** (optional, next to `index.js`): deep-merges over `CONFIG` — change the bot name, statuses, shop and more without touching the code. The token always comes from the environment.
- **Per server**: `/config` sets log channel, welcome channel/text, autorole, embed color, level-up channel, prefix, and toggles any module on/off with `/config module`. Reset with `/config reset`.
- Storage: a single `data.json` (debounced writes, flushed on exit). Keep it out of git — it is already in `.gitignore`.

## 5. Custom prefix commands

`/customcommand add name:<name> response:<text>` creates prefix commands (default `!`, per server via `/config prefix`). Responses support `{user}` `{mention}` `{server}` `{channel}` `{args}` `{count}` `{random}`.

## 6. Notes

- Node.js 18+ required; only dependency is `discord.js`.
- `/help` lists every command by category — new modules show up automatically.
- Global slash-command changes can take up to an hour to propagate; use `GUILD_ID` for instant updates.
