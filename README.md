# Atlas Discord Bot

A Discord bot built with **discord.js v14** featuring **310 slash-command subcommands** organized into **31 command groups** — moderation, economy, leveling, tickets, polls, fun, and much more — all in a single lightweight file.

## Features

- 31 slash command groups x 10 subcommands each = 310 registered commands
- Working implementations for moderation, admin, economy, leveling, fun, polls and tickets
- Built-in in-memory warning, XP and coin systems (per guild + user)
- Permission checks for moderation actions
- Graceful fallback responses for groups that need external services (music, AI, images, etc.)

## Requirements

- Node.js >= 20
- A Discord application with a bot token

## Setup

1. Clone this repository and install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file (copy the example):

   ```bash
   cp .env.example .env
   ```

3. Fill in your values:

   | Variable        | Description                                              |
   | --------------- | -------------------------------------------------------- |
   | `DISCORD_TOKEN` | Bot token from the [Discord Developer Portal](https://discord.com/developers/applications) |
   | `CLIENT_ID`     | Application (client) ID of your Discord app              |
   | `BOT_NAME`      | Optional display name (defaults to `Atlas`)              |

   > Enable the **Server Members Intent** and **Message Content Intent** for your bot in the Developer Portal (Bot -> Privileged Gateway Intents), since the bot requests them.

4. Start the bot:

   ```bash
   npm start
   ```

   On startup the bot registers all 31 command groups (310 subcommands) as global application commands and prints a confirmation.

## Invite the bot

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

(Also available at any time via `/utility invite`.)

## Command groups

| Group             | Group             | Group         | Group          |
| ----------------- | ----------------- | ------------- | -------------- |
| moderation        | automod           | admin         | roles          |
| tickets           | economy           | leveling      | utility        |
| fun               | social            | welcome       | logging        |
| giveaway          | suggestions       | reactionroles | starboard      |
| reminders         | polls             | music         | ai             |
| images            | games             | logs          | custom         |
| config            | backup            | stats         | applications   |
| voice             | security          | utilityplus   |                |

Use `/utility help` in Discord to list all groups.

## Notes

- Warning, XP and coin data are kept **in memory only** and reset when the process restarts.
- Music, AI, image, backup, giveaway, reminder, security and voice groups are registered but return an explanatory notice until you wire up their external services (audio node, AI provider, scheduler, etc.).
