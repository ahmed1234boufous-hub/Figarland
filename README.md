# Figarland

A modular Discord bot: **34 modules**, **505 commands**, and a **per-module control panel** where you can fully manage every command - toggle it, rewrite its embed (title, description, color, footer, image), test it, and reset it. Every response renders as a **Components V2** embed-style panel.

## How 500+ commands fit the 100-command limit

Discord allows max **100 registered application commands**, so Figarland uses three layers:

| Layer | Example | Count |
|---|---|---|
| Module roots (subcommands) | `/moderation ban`, `/economy daily` | 34 |
| Hyphenated shortcuts | `/moderation-ban`, `/economy-daily` | 65 |
| Catch-all runner | `/figarland command:leveling-rank` (autocomplete over all commands) | 1 |

That is **exactly 100 registered commands** giving access to **505 registry commands**.

## Modules

moderation, utility, leveling, economy, giveaways, tickets, automod, logging, welcome, music, fun, images, security, starboard, suggestions, polls, reminders, tags, reaction-roles, embeds, afk, server-management, applications, ai, birthdays, counting, transcripts, quotes, temp-channels, verification, invites, notes, status, scheduler.

## Panels

Run `/<module> panel` (e.g. `/moderation panel`) to open a module's control panel. Inside you can:

- **Pick any command** and edit its embed via a modal: title, description, accent color, footer, image URL
- **Enable / disable** individual commands or the whole module
- **Test run** a command to preview its panel response
- **Reset** a single command or the entire module
- **Set the module accent color** used by every response in that module

All overrides are stored per-server in `data/panel-config.json` (auto-created, git-ignored).

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `DISCORD_TOKEN`
3. Invite the bot with the `bot` + `applications.commands` scopes
4. `npm start`

Requires Node 18+ and discord.js v14.19+ (Components V2 support).

## Command layers

- `/<module> <command>` - native subcommands with autocomplete
- `/<module>-<command>` - direct shortcut for featured commands
- `/figarland command:<full-name>` - runs any of the 505 commands, with autocomplete
- `/<module> panel` - the module control panel
