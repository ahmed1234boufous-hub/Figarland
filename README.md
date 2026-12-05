# Modular Discord Bot

A modular, highly configurable Discord bot with **a dedicated dashboard for every module**, **per-command customization** (permissions, cooldowns, response templates, embeds), a **universal embed studio**, dynamic placeholders, audit history with revert, and configuration backup/restore — everything manageable from inside Discord.

Built with **discord.js v14**, **Node.js (CommonJS)** and **Prisma + SQLite** (PostgreSQL-ready). 14 modules, ~80 slash commands, plus 14 per-guild `/…-dashboard` commands.

---

## 1. Modules

| Module | Dashboard | Highlights |
| --- | --- | --- |
| 🛡️ Moderation | `/moderation-dashboard` | ban, softban, unban, kick, timeout/untimeout, warn, warnings, clearwarnings, purge (with filters), slowmode, lock/unlock, nick, role, case, cases, modstats — numbered cases, mod-log channel, DM-on-action |
| ☢️ Anti-Nuke & Anti-Raid | `/security-dashboard` | per-event thresholds (channel/role deletes, bans, kicks, webhooks) with actions alert/quarantine/timeout/kick/ban, whitelist, join-spike detection, lockdown, min account age |
| 🤖 Auto Moderation | `/automod-dashboard` | 9 rule types (spam, mention spam, invites, links, caps, blocked words, repeated chars, emoji spam, custom regex), per-rule actions, escalation, exemptions, `/automod test` |
| 👋 Welcome & Goodbye | `/welcome-dashboard` | templates with variables, embed or text style, DM greeting, autoroles, preview/test, disable-without-deleting, reset |
| 🎫 Tickets & Support | `/ticket-dashboard` | multiple panels with intake forms (modal), claim/transfer/priority, transcripts (.txt), log channel, inactivity auto-close, stats |
| 📈 Leveling & XP | `/leveling-dashboard` | message + voice XP, configurable curve/cooldown, level-role rewards (stack or replace), announcements, `/rank` card, `/leaderboard` (xp/economy/rep/invites) |
| 🎉 Giveaways | `/giveaway-dashboard` | entry requirements (role, level, account age), multiple winners, pause/resume, reroll, auto-draw, winner DMs |
| 🎭 Reaction Roles | `/roles-dashboard` | button panels and select-menu panels, toggle behavior, single-choice groups, style/emoji/label per option, hierarchy checks |
| 📜 Logging | `/logging-dashboard` | 10 event categories, shared or per-event channels, themed embeds, ignored channels/roles, `/logs test` |
| 💰 Economy | `/economy-dashboard` | wallet/bank, daily/weekly streaks, work, pay, shop with role rewards and stock, inventory, coinflip/rob/crime (individually disableable), full transaction log |
| 💡 Suggestions & Community | `/suggestion-dashboard` | suggestion workflow (pending/approved/denied/considered), polls with live vote buttons, reputation, starboard |
| 🧰 Utility & Information | `/utility-dashboard` | userinfo, serverinfo, avatar, banner, roleinfo, channelinfo, botinfo, membercount, inviteinfo, ping, AFK, reminders, `/embed`, `/say` |
| ⚡ Custom Commands & Auto Responders | `/customcmd-dashboard` | user-created slash commands (registered per guild, survive restarts), keyword autoresponders (exact/starts-with/contains), event triggers with actions |
| 🎪 Community Extras | `/community-dashboard` | birthdays, invite tracking, counting channel, sticky messages, temporary voice channels, forms, applications, events with RSVP, modmail, tags |
| 🏠 Global | `/dashboard` | index, module/command navigation, embed browser, permissions overview, variables reference, backup/restore, history, search |

> Music is intentionally omitted (the specification marks it optional; audio providers have separate ToS/copyright requirements).

## 2. Quick start

Requirements: **Node.js 18+** (20+ recommended), npm.

```bash
unzip discord-bot.zip && cd discord-bot
npm install

# 1. Configure
cp .env.example .env            # then edit .env (see below)

# 2. Create the database (SQLite file at prisma/data/bot.db)
npx prisma db push

# 3. Register slash commands with Discord (once, re-run after adding commands)
npm run deploy

# 4. Start
npm start
```

Per-guild dashboard commands (`/moderation-dashboard`, …) register **automatically** when the bot joins or starts in a server. Global commands can take up to an hour to appear everywhere; to test instantly in one server run `npm run deploy -- --guild YOUR_SERVER_ID`.

### `.env`

```ini
DISCORD_TOKEN=…      # Discord Developer Portal → your app → Bot → Reset Token
CLIENT_ID=…          # Developer Portal → General Information → Application ID
DATABASE_URL="file:./data/bot.db"   # SQLite default; see §8 for PostgreSQL
EMBED_COLOR=5865F2                  # optional
LOG_LEVEL=info                      # optional
```

## 3. Discord Developer Portal setup

1. Create the application at <https://discord.com/developers/applications>, add a **Bot**.
2. Enable **Privileged Gateway Intents**: `Server Members Intent` (joins/leaves, autoroles, welcome) and `Message Content Intent` (XP, automod, autoresponders, counting, sticky).
3. Invite the bot with the `bot` + `applications.commands` scopes:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot+applications.commands&permissions=1100484045911
```

The permission integer covers: view/send messages, embed links, attach files, read history, add reactions, manage messages/channels/roles/nicknames/webhooks/invites, kick/ban, moderate members (timeouts), and voice permissions for temporary voice channels. You can trim it to the modules you actually use.

## 4. How the dashboards work

Open any `/…-dashboard` (administrators by default; grant extra roles via `/dashboard permissions` → role picker). All panels are **ephemeral** — only you see them — and are **stateless** (they survive bot restarts).

- **Overview** — module toggle, enabled-command count, module-specific status, History, Advanced, module extras.
- **Commands** — every command of the module with on/off state; select one to open its editor.
- **Command editor** — independent settings for that one command:
  - *Toggle* — enable/disable just this command.
  - *Cooldown* — per user, in seconds (modal).
  - *Response text* — success template with `{variables}` + ephemeral switch (modal).
  - *Embed studio* — title, description, hex color, footer, image for the response (modal, validated against Discord limits). Clear with a button.
  - *Permissions* — allowed roles, blocked roles, allowed channels, blocked channels via native role/channel pickers (empty selection = unrestricted). Discord permission requirements (e.g. Ban Members) still apply and are shown.
- **Advanced** — module-specific settings (channels, templates, toggles) defined by each module's schema; edits are audit-logged.
- **History** — last configuration changes (who/what/when/before→after) with **one-click revert**.

Changing `/ban` never touches `/kick` — every command has its own row in the database.

### Global `/dashboard` subcommands

`home` · `module` · `command` · `embeds` (browse custom embeds across modules, preview) · `permissions` (dashboard access roles) · `variables` (placeholder reference) · `backup` (JSON export of all configs) · `restore` (attach a backup, confirm, apply) · `history` (all modules, revert) · `search` (find values in configs) · `images` (informational — see §9).

## 5. Dynamic variables

Usable in every response template, welcome/goodbye text, leveling announcements, tags and custom commands:

`{user}` `{username}` `{displayname}` `{avatar}` `{userid}` `{server}` `{servericon}` `{membercount}` `{createdate}` `{joindate}` `{boostcount}` `{channel}` `{channelname}` — plus per-context extras: `{level} {oldlevel} {xp} {requiredxp} {totalxp} {rank}` (leveling), `{reason} {moderator} {target} {duration} {case}` (moderation), `{amount} {currency}` (economy), `{prize} {winners}` (giveaways). Full list: `/dashboard variables`. Unknown variables are left untouched.

## 6. Custom slash commands

`/custom create name:<lowercase-name> response:<text>` creates a **real slash command in your guild** — supports `{variables}` and `|`-separated random pools. It is registered instantly and re-synced on every startup. Reserved names (built-ins, `-dashboard`) are rejected. `/autoresponder` adds keyword triggers for normal chat; `/trigger` automates `memberJoin`/keyword → assignRole/removeRole/sendMessage/notifyStaff.

## 7. Permissions model

Per command (in the module dashboard): allowed roles ⊕ blocked roles ⊕ allowed channels ⊕ blocked channels, plus the command's built-in Discord permission requirement. Administrators always bypass role restrictions. Moderation actions additionally enforce **role hierarchy** for the executor *and* the bot, and the server owner cannot be targeted. Dangerous operations (anti-nuke disable, lockdown, config restore, warning clears) check elevated permissions; dashboard panels re-verify access on every click.

## 8. Deployment (Railway / any Node host)

The bot is a single persistent Node process plus SQLite — perfect for small/medium servers. For production use per the spec:

- **Bot service**: Railway (or any always-on host). Do **not** run the Gateway bot as a serverless function.
- **PostgreSQL instead of SQLite**: create a Postgres instance (Railway/Neon), set `DATABASE_URL` to the Postgres connection string, change `provider = "sqlite"` → `"postgresql"` in `prisma/schema.prisma`, replace all `String` JSON columns' comments if you like (they work as-is), then `npx prisma db push` and restart. All code goes through the settings service, so nothing else changes.
- **Process manager**: `npm start` under systemd/Docker/Railway; logs to stdout. `npx prisma studio` for a DB web UI.
- Run `npm run deploy` once after changing command definitions.

## 9. Adding the image engine later

This build deliberately ships **text + embed pipelines only**. The rendering hook is isolated:

- Welcome/goodbye: `src/modules/welcome/index.js → render()` — attach a generated buffer via `payload.files`.
- Leveling rank/level-up: `src/modules/leveling/commands.js → /rank` and the level-up announcement in `src/modules/leveling/service.js`.
- Suggested renderer: `@napi-rs/canvas` (backgrounds, circular avatar masks, text layers, progress bars), stored templates in ModuleConfig, uploads under a `storage/` folder with object storage in production.
- `/welcome image`, `/welcome background`, `/dashboard images` already exist and explain the extension point.

## 10. Platform constraints (honest notes)

- Embed layout is fixed by Discord: the embed studio covers author/title/description/color/thumbnail/image/fields/footer/timestamp within Discord's limits (validated before saving). Custom fonts/layered graphics belong in a generated image (§9).
- Command-name renames and aliases are limited by Discord's application-command rules; per-guild custom commands are the supported aliasing mechanism.
- Invite attribution is approximate: vanity URLs, paused/infinite invites and race conditions can misattribute; the command output says so.
- Dashboard cooldown edits are clamped to 0–3600 s; longer gates (daily/weekly/work) use their own timestamps in the database.
- Anti-nuke cannot restore deleted channels/roles; it detects, acts and alerts. Keep a server template/backup for disaster recovery.
- Message content only arrives with the privileged intent enabled — otherwise automod/XP/autoresponders silently skip (joins/leaves/moderation still work).

## 11. Project structure

```
discord-bot/
├── prisma/schema.prisma        # 30+ models (configs, cases, tickets, economy, …)
├── scripts/
│   ├── deploy-commands.js      # registers global slash commands (REST)
│   └── validate.js             # offline contract + DB check (npm run validate)
└── src/
    ├── index.js                # client, intents, event wiring, boot
    ├── config.js               # env + DB URL resolution
    ├── modules.js              # shared module loader
    ├── core/                   # framework (no Discord login needed to test)
    │   ├── registry.js         #   module/command/component/hook registry
    │   ├── settings.js         #   per guild/module/command config service
    │   ├── dashboards.js       #   shared dashboard views + router
    │   ├── globalDashboard.js  #   /dashboard command
    │   ├── embeds.js           #   embed studio builder + limit validation
    │   ├── responses.js        #   per-command response templates
    │   ├── placeholders.js, permissions.js, cooldown.js, audit.js,
    │   ├── scheduler.js, db.js, logger.js
    ├── events/                 # ready, interactionCreate router, hook bridges
    └── modules/<key>/          # one folder per module:
        index.js                #   contract, defaults, settingsSchema, glue
        commands.js             #   slash command definitions
        service.js              #   business logic / DB access
        dashboard.js            #   dashboard summary lines + extras
```

## 12. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Used disallowed intents` | Enable both privileged intents in the Developer Portal (§3). |
| Commands don't appear | Run `npm run deploy`; global propagation can take up to 1 h — use `--guild` for instant testing. |
| Dashboard says no permission | You need Administrator or a role added in `/dashboard permissions`. |
| XP/automod not reacting | Message Content intent off, or channel/role ignored in module settings. |
| `Unable to open the database file` | Run `npx prisma db push` first; keep `DATABASE_URL` on the `file:./data/bot.db` default. |
| Module seems dead | Check the module toggle in its dashboard → Overview. |

— Built from the “Discord Bot — Commands & Dashboard Specification” blueprint. All settings are stored per server; every configuration change is audited and revertible.
