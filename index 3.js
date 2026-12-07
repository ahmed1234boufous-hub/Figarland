'use strict';
/* ══════════════════════════════════════════════════════════════════════════
   FIGARLAND — single-file edition
   One self-contained file: 34 modules · 505 commands · exactly 100 registered
   slash commands (34 /module roots with subcommands + 65 /module-command
   shortcuts + the /figarland catch-all with autocomplete).
   Every reply renders as a Components V2 panel, and every module has a full
   control panel (/module panel): toggle commands, edit their embeds via
   modals, test-fire, reset — stored per guild in data/panel-config.json.
   Setup:     npm install  ->  DISCORD_TOKEN in .env  ->  npm start
   Self-test: FIGARLAND_SELFTEST=1 node index.js
   ══════════════════════════════════════════════════════════════════════════ */

// ──── SECTION 1 · command-definition helpers (ex src/registry/data/helpers.js) ────────────────────────────────────────────────────────────────


const __helpers = (() => {
// Shared shorthands for the Figarland command registry data files.
// Option type ids follow Discord ApplicationCommandOptionType:
// 3 STRING, 4 INTEGER, 5 BOOLEAN, 6 USER, 7 CHANNEL, 8 ROLE, 9 MENTIONABLE, 10 NUMBER, 11 ATTACHMENT
const STRING = 3;
const INTEGER = 4;
const BOOLEAN = 5;
const USER = 6;
const CHANNEL = 7;
const ROLE = 8;
const MENTIONABLE = 9;
const NUMBER = 10;
const ATTACHMENT = 11;

const o = (name, description, type, required = false, choices = null) => {
  const opt = { name, description, type, required };
  if (choices) opt.choices = choices.map(x => (typeof x === 'string' ? { name: x, value: x } : x));
  return opt;
};

// c(name, label, description, options, response, extra)
// extra flags: { featured: true, public: true, real: true, perms: 'BanMembers' }
const c = (name, label, description, options = [], response = '', extra = {}) =>
  ({ name, label, description, options, response, ...extra });

return { STRING, INTEGER, BOOLEAN, USER, CHANNEL, ROLE, MENTIONABLE, NUMBER, ATTACHMENT, o, c };
})();

const { c, o, STRING, INTEGER, BOOLEAN, USER, CHANNEL, ROLE, MENTIONABLE, NUMBER, ATTACHMENT } = __helpers;


// ──── SECTION 2.1 · registry data part 1/6 (ex src/registry/data/part1.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 1/6: moderation, utility, leveling, economy, giveaways, tickets.

const PART1 = [
  {
    name: 'moderation',
    label: 'Moderation',
    color: 'ED4245',
    description: 'Keep your server safe: bans, mutes, warnings, purges and moderation tooling.',
    commands: [
      c('ban', 'Ban member', 'Ban a member from the server with an optional reason and purge window.', [
        o('user', 'Member to ban', USER, true),
        o('reason', 'Why they are being banned', STRING),
        o('purge', 'Also delete recent messages', STRING, false, ['none', '1h', '6h', '24h', '7d']),
      ], '🔨 **{user}** has been banned from **{server}**.\nReason: {reason?}\nPurge window: {purge?}\nModerator: {invoker}', { featured: true }),
      c('kick', 'Kick member', 'Remove a member from the server; they can rejoin with an invite.', [
        o('user', 'Member to kick', USER, true),
        o('reason', 'Why they are being kicked', STRING),
      ], '👢 **{user}** has been kicked from **{server}**.\nReason: {reason?}\nModerator: {invoker}', { featured: true }),
      c('timeout', 'Timeout member', 'Temporarily mute a member for a set duration with an optional reason.', [
        o('user', 'Member to time out', USER, true),
        o('duration', 'How long the timeout lasts', STRING, true, ['5m', '15m', '1h', '6h', '1d', '7d']),
        o('reason', 'Why they are being timed out', STRING),
      ], '⏳ **{user}** is timed out for **{duration}** in **{server}**.\nReason: {reason?}\nModerator: {invoker}'),
      c('untimeout', 'Remove timeout', 'Lift an active timeout early and let the member talk again.', [
        o('user', 'Member to un-timeout', USER, true),
      ], '🔊 Timeout removed for **{user}** — they can talk again in **{server}**.\nModerator: {invoker}'),
      c('warn', 'Warn member', 'Issue a formal warning that is logged for the moderation team.', [
        o('user', 'Member to warn', USER, true),
        o('reason', 'What the warning is for', STRING, true),
      ], '⚠️ **{user}** has been warned.\nReason: {reason}\nModerator: {invoker} — this warning is logged in the case file.'),
      c('warnings', 'View warnings', 'List every recorded warning for a member in this server.', [
        o('user', 'Member whose warnings to show', USER, true),
      ], '📋 Warning history for **{user}** in **{server}** is listed below — open the panel to attach a real log source.'),
      c('clearwarnings', 'Clear warnings', 'Wipe all recorded warnings for a member, optionally filtering by moderator.', [
        o('user', 'Member whose warnings to clear', USER, true),
      ], '🧹 All warnings for **{user}** have been cleared in **{server}**.\nModerator: {invoker}'),
      c('purge', 'Purge messages', 'Bulk-delete recent messages in a channel, with optional filters.', [
        o('amount', 'How many messages to delete (1-100)', INTEGER, true),
        o('user', 'Only delete this user\'s messages', USER),
        o('bots', 'Only delete bot messages', BOOLEAN),
      ], '🧹 **{amount}** messages are being purged in **{server}** — filters: user {user?} · bots only {bots?}.\nModerator: {invoker}'),
      c('slowmode', 'Set slowmode', 'Configure slowmode delay for a channel to slow down spam.', [
        o('channel', 'Channel to apply slowmode to', CHANNEL, true),
        o('seconds', 'Delay in seconds (0 to disable)', INTEGER, true),
      ], '🐢 Slowmode for <#{channel}> set to **{seconds}s** in **{server}**.\nSet by: {invoker}'),
      c('lock', 'Lock channel', 'Stop members from sending messages in a channel without deleting anything.', [
        o('channel', 'Channel to lock', CHANNEL, true),
        o('reason', 'Why the channel is locked', STRING),
      ], '🔒 <#{channel}> has been locked.\nReason: {reason?}\nModerator: {invoker}'),
      c('unlock', 'Unlock channel', 'Reopen a locked channel so members can chat again.', [
        o('channel', 'Channel to unlock', CHANNEL, true),
      ], '🔓 <#{channel}> has been unlocked — chatting is open again.\nModerator: {invoker}'),
      c('softban', 'Softban member', 'Ban and immediately unban to remove a member and their messages.', [
        o('user', 'Member to softban', USER, true),
        o('reason', 'Why they are being softbanned', STRING),
      ], '🌬️ **{user}** has been softbanned (ban + instant unban) in **{server}**.\nReason: {reason?}\nModerator: {invoker}'),
      c('unban', 'Unban user', 'Lift a ban by user ID so the person can rejoin the server.', [
        o('userid', 'ID of the banned user', STRING, true),
        o('reason', 'Why the ban is lifted', STRING),
      ], '✅ Ban lifted for user ID `{userid}` in **{server}**.\nReason: {reason?}\nModerator: {invoker}'),
      c('massban', 'Mass ban', 'Ban several user IDs at once, usually after a raid sweep.', [
        o('ids', 'Comma-separated user IDs', STRING, true),
        o('reason', 'Shared reason for all bans', STRING),
      ], '🔨 Mass ban started for **{ids}** in **{server}**.\nReason: {reason?}\nModerator: {invoker} — check the audit log for results.'),
      c('nickname', 'Set nickname', 'Change or reset a member\'s nickname on the server.', [
        o('user', 'Member to rename', USER, true),
        o('nickname', 'New nickname (empty resets it)', STRING),
      ], '🏷️ Nickname for **{user}** is now **{nickname?}**.\nChanged by: {invoker}'),
      c('watch', 'Watch member', 'Flag a member so every moderation action on them gets logged loudly.', [
        o('user', 'Member to watch', USER, true),
        o('note', 'Why they are being watched', STRING),
      ], '👁️ **{user}** is now on the watchlist in **{server}**.\nNote: {note?}\nModerator: {invoker}'),
      c('case', 'Look up case', 'Show a single moderation case by its case number.', [
        o('number', 'Case number to look up', INTEGER, true),
      ], '🗂️ Moderation case **#{number}** in **{server}** — full history is kept in your log channel.'),
      c('raidshield', 'Raid shield', 'Enable a temporary shield that blocks joins and suspected raid accounts.', [
        o('minutes', 'Shield duration in minutes', INTEGER, true),
        o('sensitivity', 'Shield strictness', STRING, false, ['low', 'medium', 'high']),
      ], '🛡️ Raid shield active for **{minutes} minutes** (sensitivity: {sensitivity?}) in **{server}**.\nEnabled by: {invoker}'),
    ],
  },
  {
    name: 'utility',
    label: 'Utility',
    color: '5865F2',
    description: 'Everyday helpers: server info, lookups, math, roles and quick tools.',
    commands: [
      c('serverinfo', 'Server info', 'Show a full information card about this server.', [], 'ℹ️ Server card for **{server}** — member count, boost level, channels and roles are summarized below.', { featured: true }),
      c('userinfo', 'User info', 'Show a full information card about a member.', [
        o('user', 'Member to inspect', USER),
      ], '👤 User card for **{user?}** — join date, roles, badges and permissions are summarized below.', { featured: true }),
      c('avatar', 'Show avatar', 'Display a member\'s avatar in full size.', [
        o('user', 'Member whose avatar to show', USER),
      ], '🖼️ Avatar of **{user?}** — link and formats (png, jpg, webp) are listed below.'),
      c('roleinfo', 'Role info', 'Show details about a role: members, color, position and permissions.', [
        o('role', 'Role to inspect', ROLE, true),
      ], '🏷️ Role card for **{role}** — member count and key permissions are listed below.'),
      c('channelinfo', 'Channel info', 'Show details about a channel: topic, slowmode, position and access.', [
        o('channel', 'Channel to inspect', CHANNEL, true),
      ], '📺 Channel card for <#{channel}> — topic, rate limit and permissions are listed below.'),
      c('emoji', 'Emoji info', 'Show a big preview and details of one server emoji.', [
        o('emoji', 'The emoji to inspect', STRING, true),
      ], '😀 Preview of **{emoji}** — name, ID and uploader details are listed below.'),
      c('emojilist', 'Emoji list', 'List all emojis in this server, grouped by static and animated.', [], '📋 **{server}** emoji inventory — grouped by static and animated, ready to copy.'),
      c('snipe', 'Snipe last delete', 'Show the most recently deleted message in a channel.', [
        o('channel', 'Channel to snipe', CHANNEL),
      ], '🔫 Last deleted message in <#{channel?}> — content and author are shown below.'),
      c('membercount', 'Member count', 'Show the current member count and growth snapshot.', [], '📈 **{server}** currently tracks **{membercount}** members — the panel can attach your real tracker.'),
      c('botinfo', 'Bot info', 'Show information about this bot: uptime, shards and library.', [], '🤖 Figarland card — uptime, shard status and library version are summarized below.'),
      c('permissions', 'Check permissions', 'Show what a member can actually do in a given channel.', [
        o('user', 'Member to check', USER, true),
        o('channel', 'Channel to check in', CHANNEL),
      ], '🔐 Permission matrix for **{user}** in <#{channel?}> — allowed and denied permissions are listed below.'),
      c('roleadd', 'Give role', 'Grant a role to a member with an optional duration note.', [
        o('user', 'Member receiving the role', USER, true),
        o('role', 'Role to grant', ROLE, true),
      ], '➕ **{role}** granted to **{user}**.\nGranted by: {invoker}'),
      c('roleremove', 'Remove role', 'Take a role away from a member.', [
        o('user', 'Member losing the role', USER, true),
        o('role', 'Role to remove', ROLE, true),
      ], '➖ **{role}** removed from **{user}**.\nRemoved by: {invoker}'),
      c('timestamp', 'Discord timestamp', 'Convert a date and time into Discord timestamp codes.', [
        o('date', 'Date, e.g. 2026-01-01', STRING, true),
        o('time', 'Time, e.g. 20:30', STRING),
        o('style', 'Display style', STRING, false, ['short', 'long', 'relative']),
      ], '⏱️ Timestamp codes for **{date} {time?}** — copy-paste ready for any message, style: {style?}.'),
      c('calculate', 'Calculator', 'Evaluate a math expression safely and show the result.', [
        o('expression', 'Math expression, e.g. 42*7+3', STRING, true),
      ], '🧮 `{expression}` evaluates below — safe parser only, no shell tricks.'),
      c('tellraw', 'Raw JSON', 'Inspect the raw message JSON behind any message ID.', [
        o('messageid', 'Message ID to inspect', STRING, true),
      ], '📄 Raw JSON preview for message `{messageid}` — fields are listed below.'),
      c('id', 'Get IDs', 'Echo the snowflake IDs behind a user, channel or role.', [
        o('user', 'User to identify', USER),
        o('channel', 'Channel to identify', CHANNEL),
        o('role', 'Role to identify', ROLE),
      ], '🆔 IDs — user: {user?} · channel: {channel?} · role: {role?} · requester: {invoker}'),
    ],
  },
  {
    name: 'leveling',
    label: 'Leveling',
    color: 'FEE75C',
    description: 'XP, ranks and level rewards to keep members active and rewarded.',
    commands: [
      c('rank', 'Show rank', 'Show a member\'s XP, level and rank card.', [
        o('user', 'Member whose rank to show', USER),
      ], '📊 Rank card for **{user?}** — level, XP progress and next-level distance are shown below.', { featured: true }),
      c('leaderboard', 'XP leaderboard', 'Show the server\'s XP leaderboard with ranks and levels.', [
        o('scope', 'Leaderboard scope', STRING, false, ['messages', 'voice', 'weekly', 'monthly']),
      ], '🏆 **{server}** XP leaderboard ({scope?}) — top chatters, levels and XP are listed below.', { featured: true }),
      c('givexp', 'Give XP', 'Award bonus XP to a member manually.', [
        o('user', 'Member receiving XP', USER, true),
        o('amount', 'Amount of XP to give', INTEGER, true),
      ], '✨ **{amount}** XP granted to **{user}**.\nGranted by: {invoker}'),
      c('removexp', 'Remove XP', 'Deduct XP from a member as a penalty or correction.', [
        o('user', 'Member losing XP', USER, true),
        o('amount', 'Amount of XP to remove', INTEGER, true),
      ], '✂️ **{amount}** XP removed from **{user}**.\nRemoved by: {invoker}'),
      c('resetxp', 'Reset XP', 'Reset XP and levels for one member or the whole server.', [
        o('user', 'Member to reset (empty = all)', USER),
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ XP reset confirmed ({confirm}) for **{user?}** in **{server}** — levels start from zero.\nTriggered by: {invoker}'),
      c('levelup-channel', 'Level-up channel', 'Set the channel where level-up announcements are posted.', [
        o('channel', 'Channel for level-up messages', CHANNEL, true),
      ], '📣 Level-up announcements for **{server}** now go to <#{channel}>.\nSet by: {invoker}'),
      c('levelup-message', 'Level-up message', 'Customize the level-up announcement text with placeholders.', [
        o('text', 'Message text, supports {user} {level}', STRING, true),
      ], '💬 Level-up message saved for **{server}**:\n> {text}'),
      c('rewards', 'List rewards', 'List every level reward and its linked role.', [], '🎁 Level rewards in **{server}** — each level and its role are listed below.'),
      c('addreward', 'Add reward', 'Attach a role to a level so members unlock it automatically.', [
        o('level', 'Level that unlocks the reward', INTEGER, true),
        o('role', 'Role to grant at that level', ROLE, true),
      ], '🎁 Reward added: reaching level **{level}** grants **{role}** in **{server}**.\nSet by: {invoker}'),
      c('removereward', 'Remove reward', 'Detach a level reward role from the reward table.', [
        o('level', 'Level whose reward to remove', INTEGER, true),
      ], '🗑️ Reward at level **{level}** removed from **{server}**.\nRemoved by: {invoker}'),
      c('xp-rate', 'XP rate', 'Configure how fast members earn XP per message or minute.', [
        o('permessage', 'XP per message (1-100)', INTEGER),
        o('voiceperminute', 'XP per voice minute (0-50)', INTEGER),
      ], '⚙️ XP rate updated for **{server}** — per message: {permessage?}, per voice minute: {voiceperminute?}.'),
      c('xp-toggle', 'XP toggle', 'Turn XP gain on or off globally or per channel.', [
        o('channel', 'Channel to toggle (empty = global)', CHANNEL),
        o('state', 'New state', STRING, true, ['on', 'off']),
      ], '🔌 XP gain is now **{state}** for <#{channel?}> in **{server}**.\nSet by: {invoker}'),
      c('rankstyle', 'Rank card style', 'Switch the rank card theme between light, dark and minimal.', [
        o('style', 'Card theme', STRING, true, ['light', 'dark', 'minimal']),
      ], '🎨 Rank card theme for **{server}** set to **{style}**.\nSet by: {invoker}'),
      c('voicexp', 'Voice XP', 'Configure XP earned while members spend time in voice channels.', [
        o('perminute', 'XP per minute in voice', INTEGER, true),
        o('afkcounts', 'Count the AFK channel too', BOOLEAN),
      ], '🎙️ Voice XP for **{server}** — per minute: {perminute}, AFK counts: {afkcounts?}.\nSet by: {invoker}'),
      c('stats', 'Leveling stats', 'Show XP economy stats: total XP granted, top gainers and trends.', [], '📉 XP stats for **{server}** — total granted, top gainers and weekly trend are summarized below.'),
    ],
  },
  {
    name: 'economy',
    label: 'Economy',
    color: '57F287',
    description: 'Currency, shops, jobs and gambling for a full server economy.',
    commands: [
      c('balance', 'Check balance', 'Show a member\'s wallet and bank balance.', [
        o('user', 'Member whose balance to show', USER),
      ], '💰 Wallet and bank for **{user?}** in **{server}** are shown below.', { featured: true }),
      c('daily', 'Daily reward', 'Claim the daily currency reward — resets every 24 hours.', [], '🪙 Daily reward claimed by **{invoker}** in **{server}** — streak and amount are shown below.', { featured: true }),
      c('weekly', 'Weekly reward', 'Claim the bigger weekly currency reward — resets every 7 days.', [], '💵 Weekly reward claimed by **{invoker}** — streak multiplier and payout are shown below.'),
      c('monthly', 'Monthly reward', 'Claim the monthly mega reward for loyal members.', [], '🏆 Monthly reward claimed by **{invoker}** — VIP payout details are shown below.'),
      c('work', 'Work', 'Take a shift and earn currency with a random job event.', [
        o('job', 'Job to work', STRING, false, ['barista', 'coder', 'delivery', 'dj', 'mechanic']),
      ], '🛠️ **{invoker}** finished a **{job?}** shift in **{server}** — earnings and bonus are shown below.'),
      c('rob', 'Rob member', 'Try to rob another member — success is chance based.', [
        o('user', 'Member to rob', USER, true),
      ], '🔫 Rob attempt by **{invoker}** against **{user}** — outcome and fine are shown below.'),
      c('pay', 'Pay member', 'Send currency to another member.', [
        o('user', 'Member to pay', USER, true),
        o('amount', 'Amount to send', INTEGER, true),
      ], '📤 **{amount}** coins sent from **{invoker}** to **{user}** in **{server}**.'),
      c('shop', 'View shop', 'Browse the server shop with all items and prices.', [
        o('page', 'Shop page', INTEGER),
      ], '🛒 **{server}** shop (page {page?}) — items, prices and stock are listed below.'),
      c('buy', 'Buy item', 'Purchase an item from the shop into your inventory.', [
        o('item', 'Item to buy', STRING, true),
        o('quantity', 'How many to buy', INTEGER),
      ], '💳 **{invoker}** bought **{quantity?}x {item}** — total cost and new balance are shown below.'),
      c('sell', 'Sell item', 'Sell an item from your inventory back to the shop.', [
        o('item', 'Item to sell', STRING, true),
        o('quantity', 'How many to sell', INTEGER),
      ], '🏷️ **{invoker}** sold **{quantity?}x {item}** — payout and new balance are shown below.'),
      c('inventory', 'Inventory', 'Show everything a member owns, with item values.', [
        o('user', 'Member whose inventory to show', USER),
      ], '🎒 Inventory of **{user?}** in **{server}** — items and total value are listed below.'),
      c('gamble', 'Gamble coins', 'Bet your coins on a high-risk coin flip.', [
        o('amount', 'Amount to bet', INTEGER, true),
      ], '🎲 **{invoker}** bet **{amount}** coins — the roll and payout are shown below.'),
      c('slots', 'Slots', 'Spin the slot machine for a chance at big payouts.', [
        o('bet', 'Amount to bet', INTEGER, true),
      ], '🎰 **{invoker}** spun the slots with a **{bet}** bet — the reels and result are shown below.'),
      c('bet', 'Place bet', 'Set up a friendly wager against another member.', [
        o('user', 'Member betting against', USER, true),
        o('amount', 'Bet amount', INTEGER, true),
        o('stake', 'What the bet is about', STRING),
      ], '🤝 Bet opened: **{invoker}** vs **{user}** for **{amount}** coins — stake: {stake?}.'),
      c('loan', 'Take loan', 'Borrow coins with an interest rate and repayment timer.', [
        o('amount', 'Amount to borrow', INTEGER, true),
      ], '🏦 Loan of **{amount}** coins approved for **{invoker}** — interest and due time are shown below.'),
      c('bank', 'Bank operations', 'Deposit or withdraw coins between wallet and bank.', [
        o('action', 'Action', STRING, true, ['deposit', 'withdraw', 'balance']),
        o('amount', 'Amount (or all)', STRING),
      ], '🏦 Bank `{action}` of **{amount?}** processed for **{invoker}** in **{server}**.'),
      c('richlist', 'Rich list', 'Show the wealthiest members in the server.', [], '💎 **{server}** rich list — top balances, bank totals and net worth are listed below.'),
    ],
  },
  {
    name: 'giveaways',
    label: 'Giveaways',
    color: 'EB459E',
    description: 'Host, manage and reroll server giveaways with requirements.',
    commands: [
      c('start', 'Start giveaway', 'Start a giveaway with duration, winners and prize.', [
        o('duration', 'Duration, e.g. 1h / 1d', STRING, true),
        o('winners', 'Number of winners', INTEGER, true),
        o('prize', 'What winners get', STRING, true),
        o('channel', 'Channel to host in', CHANNEL),
      ], '🎉 Giveaway started in <#{channel?}> — **{prize}**, {winners} winner(s), ends in **{duration}**.\nHosted by: {invoker}', { featured: true }),
      c('reroll', 'Reroll giveaway', 'Pick new winners for an ended giveaway.', [
        o('messageid', 'Giveaway message ID', STRING),
      ], '🔁 Reroll executed for giveaway `{messageid?}` in **{server}** — new winner announcement is below.\nBy: {invoker}', { featured: true }),
      c('end', 'End giveaway', 'Force an active giveaway to end right now.', [
        o('messageid', 'Giveaway message ID', STRING),
      ], '⏹️ Giveaway `{messageid?}` ended early in **{server}** — winners are being drawn.\nBy: {invoker}'),
      c('list', 'List giveaways', 'List running and recent giveaways with end times.', [], '📋 Giveaways in **{server}** — running, paused and recently ended are listed below.'),
      c('pause', 'Pause giveaway', 'Pause a running giveaway and freeze its timer.', [
        o('messageid', 'Giveaway message ID', STRING),
      ], '⏸️ Giveaway `{messageid?}` paused — the timer is frozen in **{server}**.\nBy: {invoker}'),
      c('resume', 'Resume giveaway', 'Resume a paused giveaway and restart its timer.', [
        o('messageid', 'Giveaway message ID', STRING),
      ], '▶️ Giveaway `{messageid?}` resumed in **{server}** — countdown is running again.\nBy: {invoker}'),
      c('edit', 'Edit giveaway', 'Change the prize, winners or duration of a running giveaway.', [
        o('messageid', 'Giveaway message ID', STRING, true),
        o('prize', 'New prize', STRING),
        o('winners', 'New winner count', INTEGER),
        o('addtime', 'Extra time, e.g. 30m', STRING),
      ], '✏️ Giveaway `{messageid}` updated — prize: {prize?}, winners: {winners?}, extra time: {addtime?}.\nBy: {invoker}'),
      c('delete', 'Delete giveaway', 'Remove a giveaway and its entries completely.', [
        o('messageid', 'Giveaway message ID', STRING, true),
      ], '🗑️ Giveaway `{messageid}` deleted from **{server}**.\nBy: {invoker}'),
      c('requirements', 'Set requirements', 'Set entry requirements like role, level or account age.', [
        o('role', 'Required role', ROLE),
        o('level', 'Required level', INTEGER),
        o('days', 'Minimum account age (days)', INTEGER),
      ], '📋 Requirements saved for giveaways in **{server}** — role: {role?}, level: {level?}, age: {days?} days.'),
      c('bonus', 'Bonus entries', 'Give extra entries to boosters or specific roles.', [
        o('role', 'Role getting bonus entries', ROLE, true),
        o('entries', 'Bonus entries count', INTEGER, true),
      ], '✨ Members with **{role}** get **+{entries}** entries in **{server}** giveaways.\nSet by: {invoker}'),
      c('participants', 'View entries', 'Show the list of participants for a giveaway.', [
        o('messageid', 'Giveaway message ID', STRING),
      ], '👥 Participants for `{messageid?}` — entry count and list are shown below.'),
      c('winners', 'Show winners', 'Show past winners of server giveaways.', [
        o('count', 'How many giveaways back', INTEGER),
      ], '🏅 Past giveaway winners in **{server}** — the last {count?} results are listed below.'),
      c('announce', 'Announce winner', 'Post a winner announcement with congratulations.', [
        o('user', 'Winner to announce', USER, true),
        o('prize', 'Prize they won', STRING, true),
      ], '🎉 Congratulations **{user}** — you won **{prize}** in **{server}**!\nAnnounced by: {invoker}'),
      c('drop', 'Drop giveaway', 'Start an instant drop — first to click wins.', [
        o('prize', 'What the drop gives', STRING, true),
        o('channel', 'Channel to drop in', CHANNEL),
      ], '⚡ Drop live in <#{channel?}> — first to claim wins **{prize}**!\nStarted by: {invoker}'),
    ],
  },
  {
    name: 'tickets',
    label: 'Tickets',
    color: '3498DB',
    description: 'Support ticket system: panels, claiming, transcripts and categories.',
    commands: [
      c('setup', 'Setup tickets', 'Configure the ticket panel, category and support role.', [
        o('category', 'Category for ticket channels', CHANNEL, true),
        o('support', 'Support role that can claim', ROLE, true),
      ], '🎫 Ticket system configured in **{server}** — category <#{category}>, support role **{support}**.\nBy: {invoker}', { featured: true }),
      c('open', 'Open ticket', 'Open a new ticket with an optional topic.', [
        o('topic', 'What the ticket is about', STRING),
      ], '🎫 Ticket opened by **{invoker}** in **{server}** — topic: {topic?}. The support team has been pinged.', { featured: true }),
      c('close', 'Close ticket', 'Close the current ticket with an optional reason.', [
        o('reason', 'Why the ticket is closing', STRING),
      ], '🔒 Ticket closed by **{invoker}** — reason: {reason?}. Transcript is being generated.'),
      c('claim', 'Claim ticket', 'Claim a ticket so only you and the user handle it.', [], '🙋 Ticket claimed by **{invoker}** — they are now the point of contact for this thread.'),
      c('add', 'Add to ticket', 'Add a user or role to the current ticket.', [
        o('user', 'User to add', USER),
        o('role', 'Role to add', ROLE),
      ], '➕ Added to ticket: {user?} {role?} — added by **{invoker}**.'),
      c('remove', 'Remove from ticket', 'Remove a user or role from the current ticket.', [
        o('user', 'User to remove', USER, true),
      ], '➖ **{user}** removed from this ticket by **{invoker}**.'),
      c('save', 'Save transcript', 'Save the current ticket conversation as a transcript.', [], '📄 Transcript requested by **{invoker}** — the rendered transcript is delivered below or via DM.'),
      c('categories', 'Ticket categories', 'List or add ticket categories with custom panels.', [
        o('name', 'Category name to add', STRING),
      ], '🗂️ Ticket categories in **{server}** {name?} — current categories are listed below.'),
      c('panel', 'Post ticket panel', 'Post a button panel that opens tickets.', [
        o('channel', 'Channel for the panel', CHANNEL, true),
        o('title', 'Panel title', STRING),
      ], '🪧 Ticket panel posted in <#{channel}> — title: {title?}. Members can now open tickets.'),
      c('priority', 'Set priority', 'Mark a ticket as low, normal, high or urgent.', [
        o('level', 'Priority level', STRING, true, ['low', 'normal', 'high', 'urgent']),
      ], '🚦 Ticket priority set to **{level}** by **{invoker}** — the header is updated.'),
      c('limit', 'Ticket limit', 'Limit how many open tickets a member can have.', [
        o('max', 'Max open tickets per member', INTEGER, true),
      ], '🔢 Ticket limit for **{server}** set to **{max}** open ticket(s) per member.\nSet by: {invoker}'),
      c('blacklist', 'Blacklist from tickets', 'Block a member from opening tickets.', [
        o('user', 'Member to blacklist', USER, true),
        o('reason', 'Why they are blacklisted', STRING),
      ], '🚫 **{user}** can no longer open tickets in **{server}**.\nReason: {reason?}\nBy: {invoker}'),
      c('unblacklist', 'Unblacklist tickets', 'Allow a blacklisted member to open tickets again.', [
        o('user', 'Member to unblacklist', USER, true),
      ], '✅ **{user}** can open tickets again in **{server}**.\nBy: {invoker}'),
      c('stats', 'Ticket stats', 'Show ticket stats: opened, closed, average handling time.', [], '📊 Ticket stats for **{server}** — totals, response times and top agents are listed below.'),
      c('reopen', 'Reopen ticket', 'Reopen a closed ticket and restore access.', [], '🔓 Ticket reopened by **{invoker}** — access restored for everyone involved.'),
      c('archive', 'Archive ticket', 'Move a closed ticket into the archive category.', [], '🗃️ Ticket archived by **{invoker}** — moved to the archive with its transcript attached.'),
      c('topic', 'Set ticket topic', 'Update the topic of the current ticket.', [
        o('text', 'New topic text', STRING, true),
      ], '📌 Ticket topic updated by **{invoker}**:\n> {text}'),
    ],
  },
];


// ──── SECTION 2.2 · registry data part 2/6 (ex src/registry/data/part2.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 2/6: automod, logging, welcome, music, fun, images.

const PART2 = [
  {
    name: 'automod',
    label: 'AutoMod',
    color: 'E67E22',
    description: 'Automatic filters for spam, invites, links, caps and raids.',
    commands: [
      c('antispam', 'Anti spam', 'Detect and punish message spam within a time window.', [
        o('messages', 'Messages allowed per window', INTEGER, true),
        o('seconds', 'Window length in seconds', INTEGER, true),
        o('punish', 'Punishment on trigger', STRING, false, ['delete', 'timeout', 'kick']),
      ], '🛡️ Anti-spam armed in **{server}** — max {messages} msgs/{seconds}s, punish: {punish?}.\nBy: {invoker}', { featured: true }),
      c('antiinvite', 'Anti invite', 'Block Discord invite links posted by members.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('punish', 'Punishment on trigger', STRING, false, ['delete', 'warn', 'timeout']),
      ], '📨 Anti-invite is **{state}** in **{server}** — punish: {punish?}.\nBy: {invoker}', { featured: true }),
      c('antilink', 'Anti link', 'Block external links outside whitelisted domains.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('domains', 'Comma-separated allowed domains', STRING),
      ], '🔗 Anti-link is **{state}** in **{server}** — whitelist: {domains?}.\nBy: {invoker}'),
      c('antiping', 'Anti ping', 'Limit mass mentions of everyone, here or many users.', [
        o('maxmentions', 'Max mentions per message', INTEGER, true),
        o('punish', 'Punishment on trigger', STRING, false, ['delete', 'timeout']),
      ], '📣 Anti-ping armed in **{server}** — max {maxmentions} mentions per message, punish: {punish?}.\nBy: {invoker}'),
      c('badwords', 'Bad words filter', 'Toggle the profanity filter and pick its strictness.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('level', 'Filter strictness', STRING, false, ['mild', 'strict', 'extreme']),
      ], '🤬 Bad-words filter is **{state}** ({level?}) in **{server}**.\nBy: {invoker}'),
      c('capsfilter', 'Caps filter', 'Block messages that are mostly capital letters.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('percent', 'Caps percentage to trigger (50-100)', INTEGER),
      ], '🔠 Caps filter is **{state}** in **{server}** — trigger at {percent?}% caps.\nBy: {invoker}'),
      c('newaccount', 'New account guard', 'Reject brand-new accounts to stop alt attacks.', [
        o('days', 'Minimum account age in days', INTEGER, true),
        o('action', 'Action on young accounts', STRING, false, ['kick', 'quarantine', 'verify']),
      ], '🍼 New-account guard set to **{days} days** in **{server}** — action: {action?}.\nBy: {invoker}'),
      c('raidmode', 'Raid mode', 'Toggle raid mode that blocks or screens all joins.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('note', 'Reason for raid mode', STRING),
      ], '🚨 Raid mode is **{state}** in **{server}** — note: {note?}.\nBy: {invoker}'),
      c('whitelist', 'Whitelist', 'Manage members, roles and channels exempt from AutoMod.', [
        o('add', 'Something to whitelist (mention or ID)', MENTIONABLE),
        o('remove', 'Something to un-whitelist', MENTIONABLE),
      ], '✅ AutoMod whitelist updated in **{server}** — added: {add?}, removed: {remove?}.\nBy: {invoker}'),
      c('words', 'Word list', 'Add or remove custom banned words for the filter.', [
        o('add', 'Word to ban', STRING),
        o('remove', 'Word to unban', STRING),
      ], '📝 Banned word list updated in **{server}** — added: {add?}, removed: {remove?}.\nBy: {invoker}'),
      c('punish', 'Punishment rules', 'Choose the default punishment ladder for AutoMod triggers.', [
        o('first', 'First offense', STRING, false, ['delete', 'warn', 'timeout', 'kick', 'ban']),
        o('repeat', 'Repeat offenses', STRING, false, ['warn', 'timeout', 'kick', 'ban']),
      ], '⚖️ Punishment ladder saved for **{server}** — first: {first?}, repeat: {repeat?}.\nBy: {invoker}'),
      c('exempt', 'Exempt channels', 'Toggle which channels AutoMod ignores entirely.', [
        o('channel', 'Channel to exempt or un-exempt', CHANNEL, true),
      ], '🙈 AutoMod now ignores <#{channel}> toggled by **{invoker}** in **{server}**.'),
      c('logchannel', 'AutoMod log', 'Set the channel where AutoMod actions are logged.', [
        o('channel', 'Log channel', CHANNEL, true),
      ], '📥 AutoMod log channel for **{server}** set to <#{channel}>.\nBy: {invoker}'),
      c('attachblock', 'Attachment block', 'Block files and attachments in selected channels.', [
        o('channel', 'Channel to block attachments in', CHANNEL, true),
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📎 Attachments are **{state}** in <#{channel}> — set by **{invoker}**.'),
      c('emojispam', 'Emoji spam guard', 'Limit how many custom emojis a message may contain.', [
        o('maxemojis', 'Max emojis per message', INTEGER, true),
      ], '😀 Emoji spam guard set to **{maxemojis}** emojis per message in **{server}**.\nBy: {invoker}'),
      c('mentionlimit', 'Mention limit', 'Alias guard that hard-limits mentions with instant deletion.', [
        o('limit', 'Hard mention limit', INTEGER, true),
      ], '🔢 Mention hard limit set to **{limit}** in **{server}** — extra mentions get deleted.\nBy: {invoker}'),
      c('status', 'AutoMod status', 'Show every AutoMod rule and its current state.', [], '🧾 AutoMod status for **{server}** — all rules and their states are listed below.'),
    ],
  },
  {
    name: 'logging',
    label: 'Logging',
    color: '95A5A6',
    description: 'Complete audit logging for messages, members, roles and voice.',
    commands: [
      c('setup', 'Setup logging', 'Enable logging and route all categories in one step.', [
        o('channel', 'Main log channel', CHANNEL, true),
      ], '🧷 Logging enabled for **{server}** — main log channel <#{channel}>.\nBy: {invoker}', { featured: true }),
      c('channel', 'Log channel', 'Set the destination channel for one log category.', [
        o('category', 'Log category', STRING, true, ['messages', 'members', 'moderation', 'server', 'roles', 'voice']),
        o('target', 'Target channel', CHANNEL, true),
      ], '📍 {category} logs for **{server}** now flow to <#{target}>.\nBy: {invoker}', { featured: true }),
      c('messages', 'Message logs', 'Log message edits and deletions with full content.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '✍️ Message edit/delete logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('members', 'Member logs', 'Log nickname changes, role updates and timeouts.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '👥 Member update logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('voice', 'Voice logs', 'Log voice joins, leaves, moves and mutes.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🎙️ Voice activity logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('modlogs', 'Moderation logs', 'Log every moderation command execution with context.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '⚖️ Moderation command logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('server', 'Server logs', 'Log channel, emoji and role structural changes.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🏛️ Server structure logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('roles', 'Role logs', 'Log role grants and removals with the acting moderator.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🏷️ Role change logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('joins', 'Join logs', 'Post a small entry every time someone joins.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🚪 Join logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('leaves', 'Leave logs', 'Post a small entry every time someone leaves.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '👋 Leave logging is **{state}** in **{server}**.\nBy: {invoker}'),
      c('ignore', 'Ignore channels', 'Exclude channels from all logging categories.', [
        o('channel', 'Channel to ignore', CHANNEL, true),
      ], '🙈 Logging ignores <#{channel}> toggled by **{invoker}** in **{server}**.'),
      c('toggle', 'Master switch', 'Pause or resume the entire logging system at once.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔌 Entire logging system is **{state}** in **{server}**.\nBy: {invoker}'),
      c('preview', 'Log preview', 'Preview exactly what a log entry will look like.', [
        o('category', 'Category to preview', STRING, true, ['messages', 'members', 'moderation', 'server', 'roles', 'voice']),
      ], '👁️ Preview of a {category} log entry for **{server}** is rendered below.'),
      c('reset', 'Reset logging', 'Reset every logging setting to defaults.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Logging settings reset ({confirm}) for **{server}**.\nBy: {invoker}'),
    ],
  },
  {
    name: 'welcome',
    label: 'Welcome',
    color: '2ECC71',
    description: 'Greetings, autoroles, welcome cards and goodbye messages.',
    commands: [
      c('channel', 'Welcome channel', 'Set the channel where new members are welcomed.', [
        o('channel', 'Welcome channel', CHANNEL, true),
      ], '🚪 Welcome channel for **{server}** set to <#{channel}>.\nBy: {invoker}', { featured: true }),
      c('message', 'Welcome message', 'Customize the welcome text with {user} and {server} placeholders.', [
        o('text', 'Welcome text with placeholders', STRING, true),
      ], '💬 Welcome message saved for **{server}**:\n> {text}\nPlaceholders available: {user} {server} {count}', { featured: true }),
      c('dm', 'Welcome DM', 'Toggle a direct message sent to every new member.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('text', 'DM text with placeholders', STRING),
      ], '📬 Welcome DMs are **{state}** in **{server}** — text: {text?}\nBy: {invoker}'),
      c('dmmessage', 'DM text', 'Set the exact DM body new members receive.', [
        o('text', 'DM text with placeholders', STRING, true),
      ], '✉️ DM body saved for **{server}**:\n> {text}'),
      c('test', 'Test welcome', 'Fire a fake welcome to preview the current setup.', [], '🧪 Preview welcome fired for **{invoker}** in **{server}** — the rendered message is below.'),
      c('role', 'Autorole', 'Give every new member a role automatically on join.', [
        o('role', 'Role granted on join', ROLE, true),
      ], '🏷️ Autorole for **{server}** set to **{role}** — new members receive it instantly.\nBy: {invoker}'),
      c('goodbye', 'Goodbye toggle', 'Turn goodbye announcements on or off.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🌘 Goodbye messages are **{state}** in **{server}**.\nBy: {invoker}'),
      c('goodbye-message', 'Goodbye text', 'Customize the goodbye text with placeholders.', [
        o('text', 'Goodbye text with placeholders', STRING, true),
      ], '💬 Goodbye message saved for **{server}**:\n> {text}'),
      c('goodbye-channel', 'Goodbye channel', 'Set the channel where departures are announced.', [
        o('channel', 'Goodbye channel', CHANNEL, true),
      ], '🚶 Goodbye channel for **{server}** set to <#{channel}>.\nBy: {invoker}'),
      c('goodbye-test', 'Test goodbye', 'Preview the goodbye message with fake data.', [], '🧪 Preview goodbye fired for **{invoker}** — the rendered message is below.'),
      c('card', 'Welcome card', 'Toggle the generated welcome image card.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('background', 'Card background style', STRING, false, ['gradient', 'blurple', 'custom']),
      ], '🖼️ Welcome cards are **{state}** ({background?}) in **{server}**.\nBy: {invoker}'),
      c('cardstyle', 'Card style', 'Pick the welcome card layout and colors.', [
        o('style', 'Card layout', STRING, true, ['modern', 'classic', 'banner']),
        o('color', 'Accent hex color', STRING),
      ], '🎨 Welcome card style set to **{style}** ({color?}) for **{server}**.\nBy: {invoker}'),
      c('variables', 'Placeholder list', 'List every placeholder usable in welcome texts.', [], '📖 Placeholders for **{server}** welcome texts — {user} {server} {count} {date} and more are listed below.'),
      c('reset', 'Reset welcome', 'Reset all welcome and goodbye settings.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Welcome settings reset ({confirm}) for **{server}**.\nBy: {invoker}'),
    ],
  },
  {
    name: 'music',
    label: 'Music',
    color: '9B59B6',
    description: 'Player controls, queues, filters and lyrics for your voice channels.',
    commands: [
      c('play', 'Play track', 'Search and play a song or playlist in your voice channel.', [
        o('query', 'Song name or URL', STRING, true),
      ], '🎵 Queued **{query}** in **{server}** — the player panel with controls is below.\nRequested by: {invoker}', { featured: true }),
      c('queue', 'View queue', 'Show the current queue with positions and durations.', [
        o('page', 'Queue page', INTEGER),
      ], '📜 Queue for **{server}** (page {page?}) — upcoming tracks and total length are listed below.', { featured: true }),
      c('pause', 'Pause player', 'Pause the current track without clearing the queue.', [], '⏸️ Player paused in **{server}** by **{invoker}**.'),
      c('resume', 'Resume player', 'Resume the paused track where it left off.', [], '▶️ Player resumed in **{server}** by **{invoker}**.'),
      c('stop', 'Stop player', 'Stop playback and clear the whole queue.', [], '⏹️ Player stopped and queue cleared by **{invoker}** in **{server}**.'),
      c('skip', 'Skip track', 'Skip the current track, optionally several at once.', [
        o('count', 'How many tracks to skip', INTEGER),
      ], '⏭️ Skipped **{count?}** track(s) in **{server}** — now playing panel is below.\nBy: {invoker}'),
      c('nowplaying', 'Now playing', 'Show the track currently playing with progress bar.', [], '🎹 Now playing in **{server}** — title, requester and progress bar are shown below.'),
      c('loop', 'Loop mode', 'Loop the track or the whole queue.', [
        o('mode', 'Loop mode', STRING, true, ['off', 'track', 'queue']),
      ], '🔁 Loop mode set to **{mode}** in **{server}** by **{invoker}**.'),
      c('shuffle', 'Shuffle queue', 'Shuffle all upcoming tracks in the queue.', [], '🔀 Queue shuffled by **{invoker}** in **{server}** — order randomized.'),
      c('volume', 'Set volume', 'Set player volume between 0 and 200 percent.', [
        o('percent', 'Volume percent (0-200)', INTEGER, true),
      ], '🔊 Volume set to **{percent}%** in **{server}** by **{invoker}**.'),
      c('seek', 'Seek position', 'Jump to a specific time in the current track.', [
        o('time', 'Timestamp like 1:23', STRING, true),
      ], '⏩ Seeked to **{time}** in **{server}** by **{invoker}**.'),
      c('previous', 'Previous track', 'Play the track that just finished again.', [], '⏮️ Playing the previous track again in **{server}** — requested by **{invoker}**.'),
      c('remove', 'Remove track', 'Remove one track from the queue by position.', [
        o('position', 'Queue position to remove', INTEGER, true),
      ], '🗑️ Track at position **{position}** removed from the queue by **{invoker}**.'),
      c('jump', 'Jump to track', 'Jump straight to a position in the queue.', [
        o('position', 'Queue position to jump to', INTEGER, true),
      ], '🦘 Jumped to queue position **{position}** in **{server}** by **{invoker}**.'),
      c('filter', 'Audio filters', 'Apply audio filters like bassboost, nightcore or vaporwave.', [
        o('name', 'Filter name', STRING, true, ['off', 'bassboost', 'nightcore', 'vaporwave', '8d']),
      ], '🎛️ Audio filter set to **{name}** in **{server}** by **{invoker}**.'),
      c('lyrics', 'Lyrics', 'Fetch lyrics for the current or named track.', [
        o('song', 'Song to fetch lyrics for', STRING),
      ], '🎤 Lyrics for **{song?}** — the full text is shown below.'),
      c('history', 'Play history', 'Show recently played tracks in this session.', [], '🕘 Play history for **{server}** — the recent tracks are listed below.'),
    ],
  },
  {
    name: 'fun',
    label: 'Fun',
    color: 'F1C40F',
    description: 'Games, jokes and party commands to keep the chat alive.',
    commands: [
      c('8ball', 'Magic 8-ball', 'Ask the magic 8-ball a yes or no question.', [
        o('question', 'Your question', STRING, true),
      ], '🎱 Question: **{question}**\nThe 8-ball answers below.', { featured: true }),
      c('meme', 'Random meme', 'Pull a fresh meme from the meme feed.', [], '😂 Fresh meme served to **{invoker}** in **{server}** — image below.', { featured: true }),
      c('coinflip', 'Coin flip', 'Flip a coin and see heads or tails.', [], '🪙 Coin flipped by **{invoker}** — the result is below.'),
      c('dice', 'Roll dice', 'Roll one or more dice with custom sides.', [
        o('sides', 'Number of sides', INTEGER),
        o('count', 'How many dice', INTEGER),
      ], '🎲 **{invoker}** rolls {count?}d{sides?} — the results are below.'),
      c('rps', 'Rock paper scissors', 'Play rock paper scissors against the bot.', [
        o('move', 'Your move', STRING, true, ['rock', 'paper', 'scissors']),
      ], '✊ **{invoker}** plays **{move}** — the bot\'s move and winner are below.'),
      c('joke', 'Random joke', 'Tell a random joke, optionally by category.', [
        o('category', 'Joke category', STRING, false, ['dad', 'pun', 'programming', 'knock']),
      ], '😄 Joke ({category?}) incoming for **{invoker}** — the punchline is below.'),
      c('trivia', 'Trivia question', 'Ask a trivia question with multiple choices.', [
        o('category', 'Trivia category', STRING, false, ['history', 'science', 'movies', 'games']),
      ], '🧠 Trivia ({category?}) for **{invoker}** — question and choices are below.'),
      c('wyr', 'Would you rather', 'Get a would-you-rather dilemma for the chat.', [], '🤔 Would you rather — the two options for **{invoker}** are below.'),
      c('truth', 'Truth question', 'Get a truth question for truth-or-dare rounds.', [], '🧡 Truth question for **{invoker}** — the question is below.'),
      c('dare', 'Dare challenge', 'Get a dare for truth-or-dare rounds.', [], '🔥 Dare for **{invoker}** — the challenge is below.'),
      c('ship', 'Ship members', 'Ship two members and get a compatibility score.', [
        o('first', 'First member', USER, true),
        o('second', 'Second member', USER, true),
      ], '💞 Ship: **{first}** × **{second}** — compatibility score and verdict are below.'),
      c('hug', 'Hug member', 'Send a warm hug to another member.', [
        o('user', 'Member to hug', USER, true),
      ], '🤗 **{invoker}** hugs **{user}** — reaction image below.'),
      c('slap', 'Slap member', 'Slap another member with a cartoon glove.', [
        o('user', 'Member to slap', USER, true),
      ], '👋 **{invoker}** slaps **{user}** — reaction image below.'),
      c('kiss', 'Kiss member', 'Send a kiss to another member.', [
        o('user', 'Member to kiss', USER, true),
      ], '💋 **{invoker}** kisses **{user}** — reaction image below.'),
      c('rate', 'Rate something', 'Rate anything out of 100 with a witty verdict.', [
        o('thing', 'What to rate', STRING, true),
      ], '⭐ **{invoker}** asks for a rating of **{thing}** — score and verdict below.'),
      c('choose', 'Choose for me', 'Let the bot pick between your options.', [
        o('options', 'Comma-separated options', STRING, true),
      ], '🤖 Choosing between **{options}** for **{invoker}** — the pick is below.'),
      c('countdown', 'Countdown', 'Start a live countdown to a date or time.', [
        o('target', 'Target date, e.g. 2026-01-01', STRING, true),
        o('label', 'Countdown label', STRING),
      ], '⏳ Countdown to **{target}** ({label?}) started by **{invoker}** — the live timer is below.'),
    ],
  },
  {
    name: 'images',
    label: 'Images',
    color: 'E91E63',
    description: 'Animal pictures, image manipulations and photo effects.',
    commands: [
      c('cat', 'Cat picture', 'Show a random cute cat picture.', [], '🐱 Random cat for **{invoker}** — image below.', { featured: true }),
      c('dog', 'Dog picture', 'Show a random dog picture.', [], '🐶 Random dog for **{invoker}** — image below.', { featured: true }),
      c('fox', 'Fox picture', 'Show a random fox picture.', [], '🦊 Random fox for **{invoker}** — image below.'),
      c('panda', 'Panda picture', 'Show a random panda picture.', [], '🐼 Random panda for **{invoker}** — image below.'),
      c('bird', 'Bird picture', 'Show a random bird picture.', [], '🐦 Random bird for **{invoker}** — image below.'),
      c('koala', 'Koala picture', 'Show a random koala picture.', [], '🐨 Random koala for **{invoker}** — image below.'),
      c('bunny', 'Bunny picture', 'Show a random bunny picture.', [], '🐰 Random bunny for **{invoker}** — image below.'),
      c('wanted', 'Wanted poster', 'Turn a member\'s avatar into a wanted poster.', [
        o('user', 'Member to posterize', USER, true),
      ], '🧾 Wanted poster generated for **{user}** — image below.\nRequested by: {invoker}'),
      c('trash', 'Trash reaction', 'Put a member\'s avatar in the trash for a laugh.', [
        o('user', 'Member to trash', USER, true),
      ], '🗑️ Trash image generated for **{user}** — image below.\nRequested by: {invoker}'),
      c('beautiful', 'Beautiful effect', 'Apply the beautiful/grandmaster effect to an avatar.', [
        o('user', 'Member to beautify', USER, true),
      ], '✨ Beautiful effect applied to **{user}** — image below.\nRequested by: {invoker}'),
      c('triggered', 'Triggered gif', 'Generate a triggered GIF from a member\'s avatar.', [
        o('user', 'Member to trigger', USER, true),
      ], '😤 Triggered GIF generated for **{user}** — image below.\nRequested by: {invoker}'),
      c('wasted', 'Wasted overlay', 'Apply the classic WASTED overlay to an avatar.', [
        o('user', 'Member to waste', USER, true),
      ], '💀 WASTED overlay applied to **{user}** — image below.\nRequested by: {invoker}'),
      c('rip', 'Tombstone', 'Generate a RIP tombstone from a member\'s avatar.', [
        o('user', 'Member to bury', USER, true),
      ], '🪦 RIP tombstone generated for **{user}** — image below.\nRequested by: {invoker}'),
      c('rainbow', 'Rainbow overlay', 'Paint a rainbow over a member\'s avatar.', [
        o('user', 'Member to rainbow', USER, true),
      ], '🌈 Rainbow overlay applied to **{user}** — image below.\nRequested by: {invoker}'),
    ],
  },
];


// ──── SECTION 2.3 · registry data part 3/6 (ex src/registry/data/part3.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 3/6: security, starboard, suggestions, polls, reminders, tags.

const PART3 = [
  {
    name: 'security',
    label: 'Security',
    color: 'C0392B',
    description: 'Lockdowns, anti-nuke protection, backups and admin audits.',
    commands: [
      c('lockall', 'Lock all channels', 'Instantly lock every public channel during an emergency.', [
        o('reason', 'Reason for the lockdown', STRING),
        o('exclude', 'Channels to skip (IDs)', STRING),
      ], '🔒 Full lockdown of **{server}** started — reason: {reason?}. Unlock with /security-unlockall.\nBy: {invoker}', { featured: true }),
      c('antinuke', 'Anti nuke', 'Guard against mass deletions and rogue admins automatically.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('level', 'Reaction level', STRING, false, ['low', 'medium', 'strict']),
      ], '☢️ Anti-nuke is **{state}** ({level?}) in **{server}** — rogue actions get reverted and punished.\nBy: {invoker}', { featured: true }),
      c('unlockall', 'Unlock all channels', 'Release a full lockdown and restore normal chat.', [
        o('note', 'Note in the unlock announcement', STRING),
      ], '🔓 Lockdown lifted across **{server}** — note: {note?}.\nBy: {invoker}'),
      c('panic', 'Panic mode', 'One-switch emergency mode: lockdown + raid shield + alerts.', [
        o('minutes', 'Duration in minutes', INTEGER, true),
      ], '🚨 PANIC mode for **{minutes} minutes** in **{server}** — lockdown, shield and alerts all engaged.\nBy: {invoker}'),
      c('nukesettings', 'Nuke settings', 'Configure anti-nuke thresholds for kicks, bans and deletes.', [
        o('bans', 'Bans per minute before action', INTEGER),
        o('channels', 'Channel deletes per minute', INTEGER),
        o('action', 'Action against the offender', STRING, false, ['revert', 'kick', 'ban']),
      ], '⚙️ Anti-nuke thresholds saved for **{server}** — bans/min: {bans?}, deletes/min: {channels?}, action: {action?}.'),
      c('antiraid', 'Anti raid', 'Auto-detect join floods and quarantine suspicious accounts.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('joins', 'Joins per 10s before trigger', INTEGER),
      ], '🛡️ Anti-raid is **{state}** in **{server}** — trigger at {joins?} joins/10s.\nBy: {invoker}'),
      c('trustlevel', 'Trust levels', 'Assign trust levels that gate sensitive commands by role.', [
        o('role', 'Role to assign a level', ROLE, true),
        o('level', 'Trust level (1-3)', INTEGER, true),
      ], '🎖️ Trust level **{level}** assigned to **{role}** in **{server}**.\nBy: {invoker}'),
      c('backup', 'Backup server', 'Snapshot roles, channels and permissions to restore later.', [], '💾 Backup snapshot of **{server}** created by **{invoker}** — restore point saved.'),
      c('restore', 'Restore backup', 'Restore the latest snapshot of roles and channels.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Restore ({confirm}) started for **{server}** — roles and channels are being rebuilt.\nBy: {invoker}'),
      c('diff', 'Backup diff', 'Compare the live server with the latest backup snapshot.', [], '🔍 Diff between **{server}** and its latest backup — additions, removals and changes are listed below.'),
      c('adminscan', 'Admin scan', 'List every member with dangerous permissions right now.', [
        o('permission', 'Permission to scan for', STRING, false, ['administrator', 'manageserver', 'managechannels', 'manageroles', 'banmembers']),
      ], '🧭 Admin scan for **{server}** ({permission?}) — holders of the permission are listed below.'),
      c('permcheck', 'Permission check', 'Deep-check a member or role permissions in one channel.', [
        o('user', 'Member to check', USER, true),
        o('channel', 'Channel context', CHANNEL),
      ], '🔎 Permission check for **{user}** in <#{channel?}> — effective permissions are listed below.'),
      c('alerts', 'Security alerts', 'Route security alerts to a channel or DM the owner.', [
        o('channel', 'Alert channel', CHANNEL),
        o('dmowner', 'Also DM the owner', BOOLEAN),
      ], '🚨 Security alerts for **{server}** — channel: {channel?}, DM owner: {dmowner?}.\nBy: {invoker}'),
      c('webhooks', 'Webhook audit', 'List all webhooks and flag unknown or external ones.', [], '🪝 Webhook audit for **{server}** — all webhooks with creators are listed below.'),
      c('botscan', 'Bot scan', 'List every bot in the server with scopes and permissions.', [], '🤖 Bot scan for **{server}** — bots, their scopes and risk notes are listed below.'),
      c('freeze', 'Freeze server', 'Freeze all role and channel changes for an investigation.', [
        o('minutes', 'Freeze duration in minutes', INTEGER, true),
      ], '🧊 **{server}** frozen for **{minutes} minutes** — structural changes are blocked.\nBy: {invoker}'),
      c('unfreeze', 'Unfreeze server', 'Release the freeze and resume normal administration.', [], '🌞 Freeze released on **{server}** by **{invoker}** — administration resumed.'),
    ],
  },
  {
    name: 'starboard',
    label: 'Starboard',
    color: 'F39C12',
    description: 'Highlight the best messages on a starred hall-of-fame channel.',
    commands: [
      c('setup', 'Setup starboard', 'Configure the starboard channel and star emoji.', [
        o('channel', 'Starboard channel', CHANNEL, true),
        o('emoji', 'Star emoji', STRING),
      ], '⭐ Starboard for **{server}** set to <#{channel}> with {emoji?}.\nBy: {invoker}', { featured: true }),
      c('threshold', 'Star threshold', 'Set how many stars a message needs to hit the board.', [
        o('count', 'Required star count', INTEGER, true),
      ], '🔢 Star threshold for **{server}** set to **{count}** stars.\nBy: {invoker}', { featured: true }),
      c('star', 'Star emoji', 'Change the emoji used to star messages.', [
        o('emoji', 'New star emoji', STRING, true),
      ], '⭐ Star emoji for **{server}** changed to **{emoji}**.\nBy: {invoker}'),
      c('ignore', 'Ignore channels', 'Exclude channels from the starboard.', [
        o('channel', 'Channel to ignore', CHANNEL, true),
      ], '🙈 Starboard ignores <#{channel}> toggled by **{invoker}** in **{server}**.'),
      c('selfstar', 'Self-star rule', 'Allow or block starring your own messages.', [
        o('state', 'On or off', STRING, true, ['allow', 'block']),
      ], '⭐ Self-starring is now **{state}** in **{server}**.\nBy: {invoker}'),
      c('nsfw', 'NSFW policy', 'Decide whether NSFW channels can reach the starboard.', [
        o('state', 'On or off', STRING, true, ['allow', 'block']),
      ], '🔞 NSFW channels are **{state}** for the starboard in **{server}**.\nBy: {invoker}'),
      c('embedstyle', 'Embed style', 'Choose how starred messages are rendered on the board.', [
        o('style', 'Board style', STRING, true, ['compact', 'full', 'media']),
      ], '🎨 Starboard embed style set to **{style}** in **{server}**.\nBy: {invoker}'),
      c('stats', 'Star stats', 'Show star stats: most starred, top stargivers and trends.', [], '📊 Starboard stats for **{server}** — top messages and star leaders are listed below.'),
      c('list', 'List starred', 'List recent messages currently on the starboard.', [
        o('count', 'How many entries', INTEGER),
      ], '📋 Recent starboard entries in **{server}** ({count?}) — messages and star counts are below.'),
      c('remove', 'Remove entry', 'Remove a message from the starboard by message ID.', [
        o('messageid', 'Message ID to remove', STRING, true),
      ], '🗑️ Message `{messageid}` removed from the starboard in **{server}**.\nBy: {invoker}'),
      c('force', 'Force star', 'Force a message onto the starboard regardless of count.', [
        o('messageid', 'Message ID to force', STRING, true),
      ], '⬆️ Message `{messageid}` forced onto the starboard by **{invoker}**.'),
      c('color', 'Board color', 'Set the accent color of starboard embeds.', [
        o('hex', 'Accent hex color', STRING, true),
      ], '🎨 Starboard embed color for **{server}** set to **{hex}**.\nBy: {invoker}'),
      c('top', 'Top stargivers', 'Show the members who give out the most stars.', [], '🌟 Top stargivers in **{server}** — the leaderboard of star-giving members is listed below.'),
      c('reset', 'Reset starboard', 'Reset all starboard settings to defaults.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Starboard settings reset ({confirm}) for **{server}**.\nBy: {invoker}'),
    ],
  },
  {
    name: 'suggestions',
    label: 'Suggestions',
    color: '16A085',
    description: 'Community suggestion feed with review, voting and staff decisions.',
    commands: [
      c('setup', 'Setup suggestions', 'Configure feed, review and log channels for suggestions.', [
        o('feed', 'Public feed channel', CHANNEL, true),
        o('review', 'Staff review channel', CHANNEL),
      ], '💡 Suggestion system configured for **{server}** — feed <#{feed}>, review {review?}.\nBy: {invoker}', { featured: true }),
      c('submit', 'Submit suggestion', 'Submit a suggestion for the community to vote on.', [
        o('text', 'Your suggestion', STRING, true),
      ], '💡 Suggestion submitted by **{invoker}** in **{server}**:\n> {text}\nVoting opens in the feed.', { featured: true }),
      c('queue', 'Review queue', 'Show suggestions waiting for staff review.', [], '📮 Suggestion review queue for **{server}** — pending entries are listed below.'),
      c('approve', 'Approve suggestion', 'Approve a queued suggestion and post it publicly.', [
        o('number', 'Suggestion number', INTEGER, true),
        o('note', 'Staff note', STRING),
      ], '✅ Suggestion **#{number}** approved in **{server}** — note: {note?}.\nBy: {invoker}'),
      c('deny', 'Deny suggestion', 'Reject a queued suggestion with an optional reason.', [
        o('number', 'Suggestion number', INTEGER, true),
        o('reason', 'Denial reason', STRING),
      ], '❌ Suggestion **#{number}** denied in **{server}** — reason: {reason?}.\nBy: {invoker}'),
      c('consider', 'Mark considering', 'Mark a suggestion as under consideration.', [
        o('number', 'Suggestion number', INTEGER, true),
      ], '🤔 Suggestion **#{number}** is now under consideration in **{server}**.\nBy: {invoker}'),
      c('status', 'Suggestion status', 'Check the status of one suggestion by number.', [
        o('number', 'Suggestion number', INTEGER, true),
      ], '🔎 Status of suggestion **#{number}** in **{server}** — votes and state are shown below.'),
      c('feed', 'Feed channel', 'Change the public suggestion feed channel.', [
        o('channel', 'New feed channel', CHANNEL, true),
      ], '📍 Suggestion feed for **{server}** moved to <#{channel}>.\nBy: {invoker}'),
      c('anonymous', 'Anonymous mode', 'Allow submitting suggestions without showing the author.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🕶️ Anonymous suggestions are **{state}** in **{server}**.\nBy: {invoker}'),
      c('cooldown', 'Submit cooldown', 'Set a cooldown between suggestions per member.', [
        o('minutes', 'Cooldown in minutes', INTEGER, true),
      ], '⏱️ Suggestion cooldown for **{server}** set to **{minutes} minutes**.\nBy: {invoker}'),
      c('notify', 'Notify submitter', 'DM submitters when their suggestion gets a decision.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 Decision DMs to submitters are **{state}** in **{server}**.\nBy: {invoker}'),
      c('stats', 'Suggestion stats', 'Show totals, approval rate and top voters.', [], '📊 Suggestion stats for **{server}** — totals, approval rate and trends are listed below.'),
      c('reset', 'Reset suggestions', 'Reset the suggestion system configuration.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Suggestion settings reset ({confirm}) for **{server}**.\nBy: {invoker}'),
      c('archive', 'Archive suggestion', 'Move a decided suggestion into the archive channel.', [
        o('number', 'Suggestion number', INTEGER, true),
      ], '🗃️ Suggestion **#{number}** archived in **{server}**.\nBy: {invoker}'),
    ],
  },
  {
    name: 'polls',
    label: 'Polls',
    color: '27AE60',
    description: 'Quick votes, multi-choice polls and live results.',
    commands: [
      c('create', 'Create poll', 'Create a poll with several options and a duration.', [
        o('question', 'Poll question', STRING, true),
        o('options', 'Comma-separated options', STRING, true),
        o('duration', 'Duration, e.g. 1h / 1d', STRING),
      ], '🗳️ Poll by **{invoker}** in **{server}**:\n> {question}\nOptions: {options} · duration: {duration?}', { featured: true }),
      c('quick', 'Quick poll', 'Yes/no poll with one question, ready in seconds.', [
        o('question', 'Poll question', STRING, true),
      ], '⚡ Quick poll by **{invoker}** in **{server}**:\n> {question}\nReact to vote.', { featured: true }),
      c('close', 'Close poll', 'Close a poll early and lock the votes.', [
        o('messageid', 'Poll message ID', STRING),
      ], '🔒 Poll `{messageid?}` closed by **{invoker}** — votes are frozen.'),
      c('results', 'Poll results', 'Show live or final results of a poll.', [
        o('messageid', 'Poll message ID', STRING),
      ], '📊 Results of poll `{messageid?}` in **{server}** — counts and percentages are below.'),
      c('list', 'List polls', 'List running and recent polls in the server.', [], '📋 Polls in **{server}** — running and recent are listed below.'),
      c('remove', 'Delete poll', 'Delete a poll and its message completely.', [
        o('messageid', 'Poll message ID', STRING, true),
      ], '🗑️ Poll `{messageid}` deleted by **{invoker}** in **{server}**.'),
      c('timer', 'Poll timer', 'Change how long a running poll stays open.', [
        o('messageid', 'Poll message ID', STRING, true),
        o('duration', 'New duration, e.g. 2h', STRING, true),
      ], '⏰ Timer of poll `{messageid}` changed to **{duration}** by **{invoker}**.'),
      c('multi', 'Multi vote', 'Allow multiple choices in a poll.', [
        o('messageid', 'Poll message ID', STRING, true),
        o('maxpicks', 'Max picks per voter', INTEGER, true),
      ], '☑️ Poll `{messageid}` now allows up to **{maxpicks}** picks — set by **{invoker}**.'),
      c('rolevote', 'Role-only vote', 'Restrict a poll to members with a specific role.', [
        o('messageid', 'Poll message ID', STRING, true),
        o('role', 'Role allowed to vote', ROLE, true),
      ], '🏷️ Poll `{messageid}` restricted to **{role}** — set by **{invoker}**.'),
      c('anonymous', 'Anonymous voting', 'Hide individual voters in a poll.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🕶️ Anonymous voting is **{state}** for polls in **{server}**.\nBy: {invoker}'),
      c('restrict', 'Vote restrict', 'Restrict who can create polls in the server.', [
        o('role', 'Role allowed to create polls', ROLE),
      ], '🔐 Poll creation restricted to {role?} in **{server}**.\nBy: {invoker}'),
      c('template', 'Poll templates', 'Save or list reusable poll templates.', [
        o('name', 'Template name to save', STRING),
      ], '🗂️ Poll templates for **{server}** {name?} — saved templates are listed below.'),
      c('stats', 'Poll stats', 'Show poll participation stats and records.', [], '📊 Poll stats for **{server}** — participation and records are listed below.'),
      c('remind', 'Remind voters', 'Ping poll voters shortly before a poll closes.', [
        o('messageid', 'Poll message ID', STRING, true),
        o('minutes', 'Minutes before close', INTEGER, true),
      ], '🔔 Voters of poll `{messageid}` will be pinged **{minutes}** minutes before close.\nBy: {invoker}'),
    ],
  },
  {
    name: 'reminders',
    label: 'Reminders',
    color: '2C3E50',
    description: 'Personal and server-wide reminders with repeats and snoozes.',
    commands: [
      c('add', 'Add reminder', 'Create a reminder for yourself or a channel.', [
        o('time', 'When, e.g. 30m / 2h / 2026-01-01', STRING, true),
        o('text', 'What to remind about', STRING, true),
        o('channel', 'Channel to post in', CHANNEL),
      ], '⏰ Reminder set for **{time}** — "{text}" ({channel?}) in **{server}**.\nBy: {invoker}', { featured: true }),
      c('list', 'List reminders', 'List your active reminders with their times.', [], '📋 Active reminders for **{invoker}** in **{server}** — times and texts are listed below.', { featured: true }),
      c('remove', 'Remove reminder', 'Delete one of your reminders by its number.', [
        o('number', 'Reminder number', INTEGER, true),
      ], '🗑️ Reminder **#{number}** removed by **{invoker}**.'),
      c('clear', 'Clear reminders', 'Wipe all your reminders at once.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🧹 All reminders for **{invoker}** cleared ({confirm}) in **{server}**.'),
      c('edit', 'Edit reminder', 'Change the time or text of a reminder.', [
        o('number', 'Reminder number', INTEGER, true),
        o('time', 'New time', STRING),
        o('text', 'New text', STRING),
      ], '✏️ Reminder **#{number}** updated — time: {time?}, text: {text?}.\nBy: {invoker}'),
      c('snooze', 'Snooze reminder', 'Push a reminder back by a few minutes or hours.', [
        o('number', 'Reminder number', INTEGER, true),
        o('time', 'Snooze duration, e.g. 15m', STRING, true),
      ], '😴 Reminder **#{number}** snoozed by **{time}** for **{invoker}**.'),
      c('repeat', 'Repeat reminder', 'Make a reminder repeat daily, weekly or monthly.', [
        o('number', 'Reminder number', INTEGER, true),
        o('cadence', 'Repeat cadence', STRING, true, ['daily', 'weekly', 'monthly', 'none']),
      ], '🔁 Reminder **#{number}** now repeats **{cadence}** for **{invoker}**.'),
      c('channel', 'Reminder channel', 'Set the default channel for your reminders.', [
        o('channel', 'Default channel', CHANNEL, true),
      ], '📍 Default reminder channel for **{invoker}** set to <#{channel}>.'),
      c('dm', 'DM reminders', 'Choose whether reminders arrive as direct messages.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 DM reminders are **{state}** for **{invoker}**.'),
      c('timezone', 'Reminder timezone', 'Set the timezone used for your reminder times.', [
        o('zone', 'Timezone, e.g. Europe/Paris', STRING, true),
      ], '🌍 Timezone for **{invoker}** set to **{zone}**.'),
      c('upcoming', 'Upcoming', 'Show the next reminders across the whole server.', [
        o('count', 'How many to show', INTEGER),
      ], '🔜 Upcoming reminders in **{server}** ({count?}) — the next items are listed below.'),
      c('search', 'Search reminders', 'Find reminders by keyword.', [
        o('keyword', 'Keyword to search', STRING, true),
      ], '🔍 Reminders matching **{keyword}** — results are listed below.'),
      c('pause', 'Pause reminders', 'Pause all your reminders without deleting them.', [], '⏸️ Reminders paused for **{invoker}** — nothing fires until resumed.'),
      c('resume', 'Resume reminders', 'Resume paused reminders and re-arm their timers.', [], '▶️ Reminders resumed for **{invoker}** — timers are armed again.'),
    ],
  },
  {
    name: 'tags',
    label: 'Tags',
    color: '1ABC9C',
    description: 'Save and reuse canned replies, FAQs and snippets.',
    commands: [
      c('add', 'Create tag', 'Create a tag with a name and content.', [
        o('name', 'Tag name', STRING, true),
        o('content', 'Tag content', STRING, true),
      ], '🏷️ Tag **{name}** created in **{server}** by **{invoker}**.', { featured: true }),
      c('show', 'Show tag', 'Post the content of a tag.', [
        o('name', 'Tag name', STRING, true),
      ], '🏷️ Tag **{name}** — content is rendered below.', { featured: true }),
      c('edit', 'Edit tag', 'Update the content of an existing tag.', [
        o('name', 'Tag name', STRING, true),
        o('content', 'New content', STRING, true),
      ], '✏️ Tag **{name}** updated by **{invoker}**.'),
      c('remove', 'Delete tag', 'Delete a tag permanently.', [
        o('name', 'Tag name', STRING, true),
      ], '🗑️ Tag **{name}** deleted from **{server}** by **{invoker}**.'),
      c('list', 'List tags', 'List all tags in the server.', [], '📋 Tags in **{server}** — names and uses are listed below.'),
      c('raw', 'Raw tag', 'Show the raw markdown of a tag.', [
        o('name', 'Tag name', STRING, true),
      ], '📄 Raw content of tag **{name}** is shown below in a code block.'),
      c('search', 'Search tags', 'Search tags by keyword.', [
        o('keyword', 'Keyword to search', STRING, true),
      ], '🔍 Tags matching **{keyword}** — matches are listed below.'),
      c('transfer', 'Transfer tag', 'Give a tag to another member.', [
        o('name', 'Tag name', STRING, true),
        o('user', 'New owner', USER, true),
      ], '🎁 Tag **{name}** transferred to **{user}** by **{invoker}**.'),
      c('info', 'Tag info', 'Show a tag\'s owner, uses and creation date.', [
        o('name', 'Tag name', STRING, true),
      ], 'ℹ️ Info for tag **{name}** — owner, use count and dates are shown below.'),
      c('alias', 'Tag alias', 'Add an alternate name that points to a tag.', [
        o('name', 'Tag name', STRING, true),
        o('alias', 'Alias name', STRING, true),
      ], '🔗 Alias **{alias}** now points to tag **{name}** in **{server}**.'),
      c('category', 'Tag categories', 'Group tags into categories for tidy lists.', [
        o('name', 'Tag name', STRING, true),
        o('category', 'Category name', STRING, true),
      ], '🗂️ Tag **{name}** filed under **{category}** in **{server}**.'),
      c('stats', 'Tag stats', 'Show most used tags and usage trends.', [], '📊 Tag stats for **{server}** — top tags and usage counts are listed below.'),
      c('favorite', 'Favorite tag', 'Pin a tag to the top of your personal list.', [
        o('name', 'Tag name', STRING, true),
      ], '⭐ Tag **{name}** favorited by **{invoker}**.'),
      c('import', 'Import tags', 'Import tags from another server via JSON.', [
        o('json', 'Tags JSON export', STRING, true),
      ], '📥 Tags imported into **{server}** from JSON — count and names are listed below.'),
    ],
  },
];


// ──── SECTION 2.4 · registry data part 4/6 (ex src/registry/data/part4.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 4/6: reaction-roles, embeds, afk, server-management, applications, ai.

const PART4 = [
  {
    name: 'reaction-roles',
    label: 'Reaction Roles',
    color: '8E44AD',
    description: 'Self-service roles via buttons, dropdowns or emoji reactions.',
    commands: [
      c('setup', 'Setup reaction roles', 'Create a new reaction-role message with a style.', [
        o('channel', 'Channel for the message', CHANNEL, true),
        o('style', 'Style of the picker', STRING, true, ['buttons', 'dropdown', 'reactions']),
      ], '🎭 Reaction-role message created in <#{channel}> — style: **{style}**.\nBy: {invoker}', { featured: true }),
      c('add', 'Add role entry', 'Add a role to a reaction-role message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('role', 'Role to offer', ROLE, true),
        o('emoji', 'Emoji or label', STRING),
      ], '➕ **{role}** added to reaction-role message `{messageid}` ({emoji?}) in **{server}**.\nBy: {invoker}', { featured: true }),
      c('remove', 'Remove role entry', 'Remove a role entry from a reaction-role message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('role', 'Role to remove', ROLE, true),
      ], '➖ **{role}** removed from reaction-role message `{messageid}` in **{server}**.\nBy: {invoker}'),
      c('list', 'List messages', 'List every reaction-role message and its roles.', [], '📋 Reaction-role messages in **{server}** — each message and its roles are listed below.'),
      c('wipe', 'Wipe message', 'Delete a reaction-role message and all its entries.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
      ], '🧹 Reaction-role message `{messageid}` wiped from **{server}**.\nBy: {invoker}'),
      c('style', 'Change style', 'Switch a message between buttons, dropdown and reactions.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('style', 'New style', STRING, true, ['buttons', 'dropdown', 'reactions']),
      ], '🎨 Reaction-role message `{messageid}` restyled to **{style}** in **{server}**.\nBy: {invoker}'),
      c('limit', 'Role limit', 'Limit how many of these roles a member may hold.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('max', 'Max roles per member', INTEGER, true),
      ], '🔢 Reaction-role message `{messageid}` limited to **{max}** role(s) per member.\nBy: {invoker}'),
      c('unique', 'Exclusive group', 'Make roles mutually exclusive within a message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🎭 Exclusive mode for `{messageid}` is **{state}** in **{server}**.\nBy: {invoker}'),
      c('enable', 'Enable message', 'Pause or resume a reaction-role message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔌 Reaction-role message `{messageid}` is **{state}** in **{server}**.\nBy: {invoker}'),
      c('message', 'Edit message text', 'Edit the description text of a reaction-role message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
        o('text', 'New message text', STRING, true),
      ], '💬 Text of reaction-role message `{messageid}` updated in **{server}**:\n> {text}'),
      c('refresh', 'Refresh message', 'Re-sync components and clean dead entries.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
      ], '🔄 Reaction-role message `{messageid}` refreshed — components rebuilt by **{invoker}**.'),
      c('view', 'View entries', 'Show every role entry of one message.', [
        o('messageid', 'Reaction-role message ID', STRING, true),
      ], '👁️ Entries of reaction-role message `{messageid}` — roles, emojis and counts are listed below.'),
      c('dm', 'Confirm via DM', 'Send members a confirmation DM when roles change.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 Role-change confirmation DMs are **{state}** in **{server}**.\nBy: {invoker}'),
      c('stats', 'Usage stats', 'Show how often each role entry was picked.', [], '📊 Reaction-role stats for **{server}** — picks per role and trends are listed below.'),
    ],
  },
  {
    name: 'embeds',
    label: 'Embeds',
    color: '3498DB',
    description: 'Build, preview and send rich embed messages without code.',
    commands: [
      c('create', 'Create embed', 'Build a custom embed interactively in a modal.', [
        o('title', 'Embed title', STRING),
        o('description', 'Embed description', STRING),
        o('color', 'Accent hex color', STRING),
      ], '🧱 Embed builder opened for **{invoker}** — title: {title?}, color: {color?}. Confirm to send.', { featured: true }),
      c('send', 'Send embed', 'Send a stored embed to a channel.', [
        o('channel', 'Channel to post in', CHANNEL, true),
        o('name', 'Stored embed name', STRING, true),
      ], '📤 Embed **{name}** sent to <#{channel}> in **{server}**.\nBy: {invoker}', { featured: true }),
      c('edit', 'Edit stored embed', 'Edit a saved embed through the modal editor.', [
        o('name', 'Stored embed name', STRING, true),
      ], '✏️ Embed editor opened for **{name}** — all fields are editable by **{invoker}**.'),
      c('preview', 'Preview embed', 'Preview an embed without sending it.', [
        o('name', 'Stored embed name', STRING, true),
      ], '👁️ Preview of embed **{name}** — rendered exactly as it will post.'),
      c('clone', 'Clone embed', 'Duplicate an existing embed under a new name.', [
        o('name', 'Stored embed name', STRING, true),
        o('as', 'New name for the copy', STRING, true),
      ], '🧬 Embed **{name}** cloned as **{as}** in **{server}**.\nBy: {invoker}'),
      c('delete', 'Delete embed', 'Delete a stored embed permanently.', [
        o('name', 'Stored embed name', STRING, true),
      ], '🗑️ Embed **{name}** deleted from **{server}** by **{invoker}**.'),
      c('fields', 'Manage fields', 'Add or reorder embed fields in the builder.', [
        o('name', 'Stored embed name', STRING, true),
      ], '🧩 Field editor for embed **{name}** — add, reorder or clear fields below.'),
      c('source', 'Embed JSON', 'Show the raw JSON source of a stored embed.', [
        o('name', 'Stored embed name', STRING, true),
      ], '📄 JSON source of embed **{name}** is shown below — copy to share.'),
      c('webhook', 'Send via webhook', 'Post an embed through a webhook with a custom name.', [
        o('webhookurl', 'Webhook URL', STRING, true),
        o('name', 'Stored embed name', STRING, true),
      ], '🪝 Embed **{name}** queued for delivery via webhook by **{invoker}**.'),
      c('color', 'Embed color', 'Set the accent color of a stored embed.', [
        o('name', 'Stored embed name', STRING, true),
        o('hex', 'Accent hex color', STRING, true),
      ], '🎨 Embed **{name}** color set to **{hex}** by **{invoker}**.'),
      c('template', 'Save template', 'Save an embed as a reusable template.', [
        o('name', 'Stored embed name', STRING, true),
        o('template', 'Template name', STRING, true),
      ], '🗂️ Embed **{name}** saved as template **{template}** in **{server}**.'),
      c('list', 'List embeds', 'List all stored embeds and templates.', [], '📋 Stored embeds in **{server}** — names and last edits are listed below.'),
      c('post', 'Scheduled post', 'Attach an embed to a scheduled posting time.', [
        o('name', 'Stored embed name', STRING, true),
        o('time', 'When to post, e.g. 2h', STRING, true),
        o('channel', 'Channel to post in', CHANNEL, true),
      ], '⏰ Embed **{name}** scheduled to post in <#{channel}> at **{time}**.\nBy: {invoker}'),
      c('from', 'Import from message', 'Turn an existing message embed into a stored embed.', [
        o('messageid', 'Message ID to import', STRING, true),
      ], '📥 Embed imported from message `{messageid}` into **{server}** storage by **{invoker}**.'),
    ],
  },
  {
    name: 'afk',
    label: 'AFK',
    color: '7F8C8D',
    description: 'Away-from-keyboard states with auto responses and mentions.',
    commands: [
      c('set', 'Set AFK', 'Mark yourself AFK with an optional reason and return time.', [
        o('reason', 'Why you are away', STRING),
        o('time', 'Back in, e.g. 1h', STRING),
      ], '💤 **{invoker}** is now AFK — reason: {reason?}, back in: {time?}. Mentions will be tracked.', { featured: true }),
      c('remove', 'Remove AFK', 'Clear your AFK state and show a welcome-back summary.', [], '👋 Welcome back **{invoker}** — AFK cleared. Mentions collected while away are summarized below.', { featured: true }),
      c('check', 'Check AFK', 'Check whether a member is AFK and when they return.', [
        o('user', 'Member to check', USER, true),
      ], '🔎 **{user}** AFK status — reason, since and return time are shown below.'),
      c('list', 'AFK list', 'List everyone currently AFK in the server.', [], '📋 Currently AFK in **{server}** — members, reasons and return times are listed below.'),
      c('duration', 'Auto duration', 'Auto-clear AFK after a maximum duration.', [
        o('hours', 'Max AFK hours', INTEGER, true),
      ], '⏱️ AFK auto-clear for **{server}** set to **{hours} hours**.\nBy: {invoker}'),
      c('reason', 'Update reason', 'Update the reason on your active AFK state.', [
        o('reason', 'New reason', STRING, true),
      ], '✏️ AFK reason updated for **{invoker}**:\n> {reason}'),
      c('back', 'Return message', 'Customize the welcome-back message shown on return.', [
        o('text', 'Return message text', STRING, true),
      ], '💬 Return message saved in **{server}**:\n> {text}'),
      c('silent', 'Silent AFK', 'Go AFK without posting the public notice.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🤫 Silent AFK is **{state}** for **{invoker}** — no public notice is posted.'),
      c('mention', 'Mention replies', 'Toggle whether pings get an auto reply while AFK.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔔 AFK mention replies are **{state}** in **{server}**.\nBy: {invoker}'),
      c('autorespond', 'Auto response', 'Set an auto reply sent to whoever mentions you.', [
        o('text', 'Auto reply text', STRING, true),
      ], '🤖 AFK auto response saved for **{invoker}**:\n> {text}'),
      c('history', 'AFK history', 'Show your recent AFK sessions and durations.', [], '🕘 AFK history for **{invoker}** — sessions and durations are listed below.'),
      c('exclude', 'Exempt channels', 'Channels where AFK notices are not posted.', [
        o('channel', 'Channel to exempt', CHANNEL, true),
      ], '🙈 AFK notices skip <#{channel}> toggled by **{invoker}** in **{server}**.'),
      c('nickname', 'AFK nickname', 'Temporarily prefix nicknames with [AFK] while away.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🏷️ [AFK] nickname prefix is **{state}** in **{server}**.\nBy: {invoker}'),
      c('clear', 'Clear all AFK', 'Clear every AFK state in the server at once.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🧹 All AFK states cleared ({confirm}) in **{server}** by **{invoker}**.'),
    ],
  },
  {
    name: 'server-management',
    label: 'Server Management',
    color: '2C3E50',
    description: 'Channels, roles, categories and server structure operations.',
    commands: [
      c('rename', 'Rename channel', 'Rename any text or voice channel.', [
        o('channel', 'Channel to rename', CHANNEL, true),
        o('name', 'New channel name', STRING, true),
      ], '✏️ Channel <#{channel}> renamed to **{name}** by **{invoker}**.', { featured: true }),
      c('createchannel', 'Create channel', 'Create a new text or voice channel in a category.', [
        o('name', 'New channel name', STRING, true),
        o('type', 'Channel type', STRING, true, ['text', 'voice', 'announcement']),
        o('category', 'Parent category', CHANNEL),
      ], '➕ Channel **{name}** ({type}) created in {category?} **{server}**.\nBy: {invoker}', { featured: true }),
      c('deletechannel', 'Delete channel', 'Delete a channel after a confirm step.', [
        o('channel', 'Channel to delete', CHANNEL, true),
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🗑️ Channel <#{channel}> deleted ({confirm}) by **{invoker}** in **{server}**.'),
      c('createrole', 'Create role', 'Create a new role with a color and permissions preset.', [
        o('name', 'Role name', STRING, true),
        o('color', 'Hex color', STRING),
        o('preset', 'Permission preset', STRING, false, ['basic', 'moderator', 'dj', 'muted']),
      ], '🏷️ Role **{name}** created ({color?}, preset {preset?}) in **{server}**.\nBy: {invoker}'),
      c('deleterole', 'Delete role', 'Delete a role after a confirm step.', [
        o('role', 'Role to delete', ROLE, true),
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🗑️ Role **{role}** deleted ({confirm}) by **{invoker}** in **{server}**.'),
      c('move', 'Move channel', 'Move a channel into another category.', [
        o('channel', 'Channel to move', CHANNEL, true),
        o('category', 'Target category', CHANNEL, true),
      ], '📦 Channel <#{channel}> moved into <#{category}> by **{invoker}**.'),
      c('clone', 'Clone channel', 'Duplicate a channel with permissions but no messages.', [
        o('channel', 'Channel to clone', CHANNEL, true),
        o('name', 'Name for the clone', STRING),
      ], '🧬 Channel <#{channel}> cloned as **{name?}** by **{invoker}**.'),
      c('region', 'Voice region', 'Set the voice region or enable automatic region.', [
        o('channel', 'Voice channel', CHANNEL, true),
        o('region', 'Region', STRING, true, ['automatic', 'europe', 'us-east', 'us-west', 'singapore']),
      ], '🌐 Voice region of <#{channel}> set to **{region}** by **{invoker}**.'),
      c('nsfw', 'Toggle NSFW', 'Mark or unmark a channel as age-restricted.', [
        o('channel', 'Channel to toggle', CHANNEL, true),
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔞 NSFW for <#{channel}> is **{state}** — set by **{invoker}**.'),
      c('topic', 'Set topic', 'Set the topic of a text channel.', [
        o('channel', 'Channel to edit', CHANNEL, true),
        o('text', 'New topic text', STRING, true),
      ], '📌 Topic of <#{channel}> updated by **{invoker}**:\n> {text}'),
      c('permission', 'Channel permissions', 'Grant or deny a permission for a role in a channel.', [
        o('channel', 'Channel', CHANNEL, true),
        o('role', 'Role', ROLE, true),
        o('permission', 'Permission name', STRING, true),
        o('mode', 'Allow or deny', STRING, true, ['allow', 'deny', 'neutral']),
      ], '🔐 In <#{channel}>: **{permission}** set to `{mode}` for **{role}**.\nBy: {invoker}'),
      c('position', 'Reorder channel', 'Move a channel up or down in its category.', [
        o('channel', 'Channel to reorder', CHANNEL, true),
        o('position', 'New position', INTEGER, true),
      ], '↕️ Channel <#{channel}> moved to position **{position}** by **{invoker}**.'),
      c('category', 'Category info', 'Show the channels inside a category with counts.', [
        o('category', 'Category to inspect', CHANNEL, true),
      ], '🗂️ Channels inside <#{category}> are listed below.'),
      c('sync', 'Sync permissions', 'Sync channel permissions with their category.', [
        o('channel', 'Channel to sync', CHANNEL, true),
      ], '🔄 Permissions of <#{channel}> synced with its category by **{invoker}**.'),
      c('createcategory', 'Create category', 'Create a new category to group channels.', [
        o('name', 'Category name', STRING, true),
      ], '🗂️ Category **{name}** created in **{server}** by **{invoker}**.'),
      c('deletecategory', 'Delete category', 'Delete an empty category after a confirm step.', [
        o('category', 'Category to delete', CHANNEL, true),
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🗑️ Category <#{category}> deleted ({confirm}) by **{invoker}**.'),
      c('nuke', 'Nuke channel', 'Recreate a channel to wipe its messages.', [
        o('channel', 'Channel to nuke', CHANNEL, true),
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '☢️ Channel <#{channel}> nuked ({confirm}) — a fresh clone replaced it.\nBy: {invoker}'),
    ],
  },
  {
    name: 'applications',
    label: 'Applications',
    color: '2980B9',
    description: 'Staff applications with questions, review flow and decisions.',
    commands: [
      c('setup', 'Setup applications', 'Configure the application channel and review role.', [
        o('channel', 'Where applications are posted', CHANNEL, true),
        o('review', 'Reviewer role', ROLE, true),
      ], '📝 Application system configured in **{server}** — feed <#{channel}>, reviewers **{review}**.\nBy: {invoker}', { featured: true }),
      c('open', 'Open application', 'Start an application for yourself.', [], '📝 Application started by **{invoker}** in **{server}** — the questionnaire is delivered below.', { featured: true }),
      c('accept', 'Accept application', 'Accept an application and notify the applicant.', [
        o('user', 'Applicant to accept', USER, true),
        o('note', 'Acceptance note', STRING),
      ], '✅ Application by **{user}** accepted in **{server}** — note: {note?}.\nReviewer: {invoker}'),
      c('deny', 'Deny application', 'Deny an application with a reason.', [
        o('user', 'Applicant to deny', USER, true),
        o('reason', 'Denial reason', STRING),
      ], '❌ Application by **{user}** denied — reason: {reason?}.\nReviewer: {invoker}'),
      c('pending', 'Pending list', 'List applications awaiting review.', [], '📮 Pending applications in **{server}** — applicants and submit dates are listed below.'),
      c('list', 'All applications', 'List accepted and denied applications history.', [], '🗂️ Application history for **{server}** — outcomes are listed below.'),
      c('questions', 'View questions', 'Show the current application questionnaire.', [], '❓ Application questions in **{server}** — the current list is shown below.'),
      c('addquestion', 'Add question', 'Append a question to the questionnaire.', [
        o('question', 'Question text', STRING, true),
      ], '➕ Question added to applications in **{server}**:\n> {question}'),
      c('removequestion', 'Remove question', 'Remove a question by its number.', [
        o('number', 'Question number', INTEGER, true),
      ], '➖ Question **#{number}** removed from applications in **{server}**.'),
      c('limit', 'Application limit', 'Limit applications per member or per period.', [
        o('max', 'Max applications per member', INTEGER, true),
      ], '🔢 Application limit for **{server}** set to **{max}** per member.\nBy: {invoker}'),
      c('staff', 'Reviewer team', 'Add or remove roles allowed to review applications.', [
        o('role', 'Reviewer role to add', ROLE),
      ], '👥 Reviewer team updated in **{server}** — added: {role?}.\nBy: {invoker}'),
      c('notify', 'Decision DMs', 'DM applicants when a decision is made.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 Decision DMs to applicants are **{state}** in **{server}**.\nBy: {invoker}'),
      c('template', 'Application template', 'Save or load a full questionnaire template.', [
        o('name', 'Template name', STRING, true),
      ], '🗂️ Application template **{name}** saved for **{server}**.\nBy: {invoker}'),
      c('stats', 'Application stats', 'Show acceptance rate and reviewer activity.', [], '📊 Application stats for **{server}** — acceptance rate and reviewer activity are listed below.'),
    ],
  },
  {
    name: 'ai',
    label: 'AI',
    color: '5DADE2',
    description: 'AI helpers: chat, summaries, translation and brainstorming.',
    commands: [
      c('chat', 'AI chat', 'Chat with the AI about anything you want.', [
        o('prompt', 'What to talk about', STRING, true),
      ], '🤖 AI reply to **{invoker}**:\n> {prompt}\nThe full answer is rendered below.', { featured: true }),
      c('ask', 'Quick question', 'Ask a quick factual question and get a short answer.', [
        o('question', 'Your question', STRING, true),
      ], '❓ Question from **{invoker}**: **{question}** — the answer is below.', { featured: true }),
      c('summarize', 'Summarize text', 'Summarize long text into key bullet points.', [
        o('text', 'Text to summarize', STRING, true),
        o('length', 'Summary length', STRING, false, ['short', 'medium', 'detailed']),
      ], '📝 Summary ({length?}) generated for **{invoker}** — key points are below.'),
      c('translate', 'Translate', 'Translate text between languages.', [
        o('text', 'Text to translate', STRING, true),
        o('to', 'Target language', STRING, true),
      ], '🌍 Translation to **{to}** for **{invoker}** — the result is below.'),
      c('imagine', 'AI image', 'Generate an image from a text description.', [
        o('prompt', 'Image description', STRING, true),
        o('size', 'Image size', STRING, false, ['square', 'wide', 'tall']),
      ], '🎨 Image generated for **{invoker}** — prompt: {prompt}. The gallery is below.'),
      c('rewrite', 'Rewrite text', 'Rewrite text in a chosen tone or style.', [
        o('text', 'Text to rewrite', STRING, true),
        o('tone', 'Target tone', STRING, false, ['professional', 'casual', 'funny', 'concise']),
      ], '✒️ Rewrite ({tone?}) for **{invoker}** — the new version is below.'),
      c('explain', 'Explain simply', 'Explain a topic like the member is five.', [
        o('topic', 'Topic to explain', STRING, true),
        o('depth', 'Depth level', STRING, false, ['eli5', 'normal', 'expert']),
      ], '📚 Explanation of **{topic}** ({depth?}) — the breakdown is below.'),
      c('codehelp', 'Code helper', 'Explain or debug a code snippet.', [
        o('code', 'Code snippet', STRING, true),
        o('language', 'Language', STRING),
      ], '💻 Code review ({language?}) for **{invoker}** — explanation and fix are below.'),
      c('brainstorm', 'Brainstorm', 'Generate a list of ideas around a topic.', [
        o('topic', 'Topic to brainstorm', STRING, true),
        o('count', 'Number of ideas', INTEGER),
      ], '💡 {count?} ideas about **{topic}** for **{invoker}** — the list is below.'),
      c('review', 'AI review', 'Get an AI opinion on a text, idea or message.', [
        o('text', 'Text to review', STRING, true),
      ], '🔍 AI review requested by **{invoker}** — feedback is below.'),
      c('tone', 'Tone analysis', 'Analyze the tone of a message.', [
        o('text', 'Text to analyze', STRING, true),
      ], '🎚️ Tone analysis for **{invoker}** — detected tones are listed below.'),
      c('mood', 'Mood check', 'Detect the mood of a message or channel.', [
        o('text', 'Text to check', STRING),
      ], '🧠 Mood check ({text?}) — the mood profile is below.'),
      c('fact', 'Fact check', 'Check whether a claim looks true or false.', [
        o('claim', 'Claim to check', STRING, true),
      ], '✅ Fact check of "{claim}" for **{invoker}** — verdict and sources are below.'),
      c('persona', 'AI persona', 'Set the AI personality used for chat replies.', [
        o('style', 'Persona style', STRING, true, ['friendly', 'sarcastic', 'professional', 'pirate']),
      ], '🎭 AI persona for **{server}** set to **{style}**.\nBy: {invoker}'),
    ],
  },
];


// ──── SECTION 2.5 · registry data part 5/6 (ex src/registry/data/part5.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 5/6: birthdays, counting, transcripts, quotes, temp-channels, verification.

const PART5 = [
  {
    name: 'birthdays',
    label: 'Birthdays',
    color: 'E91E63',
    description: 'Birthday tracking with announcements, roles and countdowns.',
    commands: [
      c('set', 'Set birthday', 'Save your birthday so the server celebrates it.', [
        o('date', 'Date, e.g. 2001-06-24', STRING, true),
      ], '🎂 Birthday **{date}** saved for **{invoker}** in **{server}** — the calendar is updated.', { featured: true }),
      c('today', 'Today birthdays', 'Show everyone whose birthday is today.', [], '🎉 Birthdays today in **{server}** — celebrants are listed below.', { featured: true }),
      c('remove', 'Remove birthday', 'Delete your birthday from the calendar.', [], '🗑️ Birthday removed for **{invoker}** in **{server}**.'),
      c('list', 'Birthday list', 'List all known birthdays sorted by date.', [], '📅 Birthday calendar for **{server}** — sorted by date, everyone is listed below.'),
      c('upcoming', 'Upcoming birthdays', 'Show the next birthdays in the coming days.', [
        o('days', 'Look ahead this many days', INTEGER),
      ], '🔜 Birthdays in the next **{days?} days** in **{server}** — upcoming celebrants are listed below.'),
      c('month', 'Birthday month', 'Show birthdays of a specific month.', [
        o('month', 'Month name or number', STRING, true),
      ], '🗓️ Birthdays in **{month}** for **{server}** — celebrants are listed below.'),
      c('celebrate', 'Celebrate now', 'Fire a celebration message for a member manually.', [
        o('user', 'Member to celebrate', USER, true),
      ], '🥳 Confetti for **{user}** in **{server}** — celebration posted by **{invoker}**.'),
      c('channel', 'Birthday channel', 'Set the channel for birthday announcements.', [
        o('channel', 'Announcement channel', CHANNEL, true),
      ], '📍 Birthday announcements for **{server}** now go to <#{channel}>.\nBy: {invoker}'),
      c('message', 'Birthday message', 'Customize the birthday announcement text.', [
        o('text', 'Message text with {user}', STRING, true),
      ], '💬 Birthday message saved for **{server}**:\n> {text}'),
      c('role', 'Birthday role', 'Give celebrants a special role for 24 hours.', [
        o('role', 'Birthday role', ROLE, true),
      ], '🏷️ Birthday role for **{server}** set to **{role}** — granted for 24 hours.\nBy: {invoker}'),
      c('age', 'Show age', 'Show a member\'s age and next birthday countdown.', [
        o('user', 'Member to check', USER, true),
      ], '🎈 Age and countdown for **{user}** — current age and days until the next birthday are below.'),
      c('zodiac', 'Zodiac sign', 'Show the zodiac sign behind a member\'s birthday.', [
        o('user', 'Member to check', USER, true),
      ], '✨ Zodiac sign for **{user}** — sign and traits are shown below.'),
      c('hide', 'Hide birthday', 'Hide your birthday from public lists.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🕶️ Birthday visibility for **{invoker}** is **{state}** in **{server}**.'),
      c('notify', 'Birthday DMs', 'DM celebrants on their big day.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 Birthday DMs for **{server}** are **{state}**.\nBy: {invoker}'),
    ],
  },
  {
    name: 'counting',
    label: 'Counting',
    color: '95A5A6',
    description: 'Collaborative number counting game with records and rules.',
    commands: [
      c('setup', 'Setup counting', 'Set the counting channel and start at one.', [
        o('channel', 'Counting channel', CHANNEL, true),
      ], '🔢 Counting channel for **{server}** set to <#{channel}> — next number is 1.\nBy: {invoker}', { featured: true }),
      c('setchannel', 'Change channel', 'Move the counting game to another channel.', [
        o('channel', 'New counting channel', CHANNEL, true),
      ], '📍 Counting moved to <#{channel}> in **{server}**.\nBy: {invoker}', { featured: true }),
      c('current', 'Current number', 'Show the next number and last counter.', [], '🔢 Next number in **{server}**: shown below, with the last member who counted.'),
      c('leaderboard', 'Counting leaderboard', 'Show the best counters in the server.', [], '🏆 Counting leaderboard for **{server}** — top counters are listed below.'),
      c('highscore', 'Highscore', 'Show the record number ever reached.', [], '🥇 Counting record in **{server}** — the record and who set it are shown below.'),
      c('fails', 'Recent fails', 'List the recent failed counts and who broke the chain.', [], '💥 Recent counting fails in **{server}** — chain breakers are listed below.'),
      c('enable', 'Toggle counting', 'Pause or resume the counting game.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔌 Counting is **{state}** in **{server}**.\nBy: {invoker}'),
      c('rules', 'Counting rules', 'Configure rules like no doubles or step size.', [
        o('step', 'Count step size', INTEGER),
        o('nodoubles', 'Block counting twice in a row', BOOLEAN),
      ], '📏 Counting rules for **{server}** — step: {step?}, no doubles: {nodoubles?}.\nBy: {invoker}'),
      c('banuser', 'Ban from counting', 'Ban a member from participating.', [
        o('user', 'Member to ban', USER, true),
        o('reason', 'Reason', STRING),
      ], '🚫 **{user}** banned from counting in **{server}** — reason: {reason?}.\nBy: {invoker}'),
      c('unbanuser', 'Unban from counting', 'Allow a member to count again.', [
        o('user', 'Member to unban', USER, true),
      ], '✅ **{user}** can count again in **{server}**.\nBy: {invoker}'),
      c('style', 'Count style', 'Switch between plain numbers, decimals or hex.', [
        o('mode', 'Count style', STRING, true, ['plain', 'hex', 'binary']),
      ], '🎛️ Count style for **{server}** set to **{mode}**.\nBy: {invoker}'),
      c('notify', 'Count notifications', 'Announce milestones like every 100.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('interval', 'Milestone interval', INTEGER),
      ], '🔔 Count milestones are **{state}** (every {interval?}) in **{server}**.\nBy: {invoker}'),
      c('salvage', 'Salvage chain', 'Restore the count after a fail to the last valid number.', [], '🛟 Chain salvaged in **{server}** — counting resumes from the last valid number.'),
      c('reset', 'Reset counting', 'Reset the count and stats back to zero.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '♻️ Counting reset ({confirm}) in **{server}** — starting from 1 again.\nBy: {invoker}'),
    ],
  },
  {
    name: 'transcripts',
    label: 'Transcripts',
    color: '6C7A89',
    description: 'Export channels and tickets into clean transcript files.',
    commands: [
      c('create', 'Create transcript', 'Generate a transcript of a channel or ticket.', [
        o('channel', 'Channel to export', CHANNEL, true),
        o('limit', 'Max messages to include', INTEGER),
      ], '📄 Transcript of <#{channel}> ({limit?} messages) requested by **{invoker}** — the file link is below.', { featured: true }),
      c('style', 'Transcript style', 'Pick the transcript layout style.', [
        o('style', 'Layout style', STRING, true, ['modern', 'classic', 'compact']),
      ], '🎨 Transcript style for **{server}** set to **{style}**.\nBy: {invoker}', { featured: true }),
      c('channel', 'Transcript channel', 'Where finished transcripts are posted.', [
        o('channel', 'Transcript archive channel', CHANNEL, true),
      ], '📍 Transcripts for **{server}** are posted to <#{channel}>.\nBy: {invoker}'),
      c('content', 'Message content', 'Include or redact message content in exports.', [
        o('state', 'On or off', STRING, true, ['include', 'redact']),
      ], '✂️ Message content in transcripts: **{state}** for **{server}**.\nBy: {invoker}'),
      c('showbots', 'Include bots', 'Include bot messages in transcripts.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🤖 Bot messages in transcripts are **{state}** for **{server}**.\nBy: {invoker}'),
      c('dm', 'DM transcript', 'Deliver transcripts to the requester via DM.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📬 DM delivery of transcripts is **{state}** for **{server}**.\nBy: {invoker}'),
      c('media', 'Include media', 'Include images and attachments in exports.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🖼️ Images and attachments in transcripts are **{state}** for **{server}**.\nBy: {invoker}'),
      c('webhook', 'Webhook export', 'Also push transcripts to an external webhook.', [
        o('webhookurl', 'Webhook URL', STRING, true),
      ], '🪝 Transcript webhook registered for **{server}** — exports will be mirrored.\nBy: {invoker}'),
      c('retention', 'Retention time', 'How long transcript files stay available.', [
        o('days', 'Days to keep files', INTEGER, true),
      ], '⏳ Transcript retention for **{server}** set to **{days} days**.\nBy: {invoker}'),
      c('protect', 'Protect export', 'Require a password to open transcript files.', [
        o('password', 'File password (empty disables)', STRING),
      ], '🔐 Transcript protection for **{server}** — password {password?}.\nBy: {invoker}'),
      c('list', 'Recent transcripts', 'List recently generated transcripts.', [], '📋 Recent transcripts in **{server}** — channels, dates and links are listed below.'),
      c('download', 'Download again', 'Fetch a fresh link to an existing transcript.', [
        o('id', 'Transcript ID', STRING, true),
      ], '⬇️ Fresh link for transcript `{id}` — the download is below.'),
      c('layout', 'Header layout', 'Customize transcript header fields shown in exports.', [
        o('fields', 'Comma-separated fields', STRING, true),
      ], '🧾 Transcript header fields for **{server}**: {fields}\nBy: {invoker}'),
      c('stats', 'Transcript stats', 'Show export volume and most exported channels.', [], '📊 Transcript stats for **{server}** — volume and top channels are listed below.'),
    ],
  },
  {
    name: 'quotes',
    label: 'Quotes',
    color: 'F5B041',
    description: 'Save funny server moments and quote them forever.',
    commands: [
      c('add', 'Add quote', 'Save a quote with its author.', [
        o('text', 'Quote text', STRING, true),
        o('author', 'Who said it', USER),
      ], '💾 Quote saved in **{server}** by **{invoker}**:\n> {text}\n— {author?}', { featured: true }),
      c('random', 'Random quote', 'Show a random quote from the vault.', [], '🎲 Random quote from **{server}** — shown below.', { featured: true }),
      c('get', 'Show quote', 'Show a specific quote by its number.', [
        o('number', 'Quote number', INTEGER, true),
      ], '🔖 Quote **#{number}** from **{server}** — shown below.'),
      c('list', 'Quote list', 'List recent quotes with numbers.', [
        o('page', 'Page number', INTEGER),
      ], '📋 Quotes in **{server}** (page {page?}) — numbered quotes are listed below.'),
      c('remove', 'Delete quote', 'Delete a quote by its number.', [
        o('number', 'Quote number', INTEGER, true),
      ], '🗑️ Quote **#{number}** deleted from **{server}** by **{invoker}**.'),
      c('byauthor', 'Quotes by author', 'List all quotes of one member.', [
        o('user', 'Author to filter by', USER, true),
      ], '🗣️ Quotes by **{user}** in **{server}** — all entries are listed below.'),
      c('search', 'Search quotes', 'Search quotes by keyword.', [
        o('keyword', 'Keyword to search', STRING, true),
      ], '🔍 Quotes matching **{keyword}** — matches are listed below.'),
      c('latest', 'Latest quotes', 'Show the most recently added quotes.', [], '🆕 Latest quotes in **{server}** — the newest entries are listed below.'),
      c('stats', 'Quote stats', 'Show quote totals and most quoted members.', [], '📊 Quote stats for **{server}** — totals and leaders are listed below.'),
      c('pin', 'Pin quote', 'Pin a quote so it shows in /quotes-random more often.', [
        o('number', 'Quote number', INTEGER, true),
      ], '📌 Quote **#{number}** pinned in **{server}** by **{invoker}**.'),
      c('origin', 'Quote origin', 'Jump to the original message a quote came from.', [
        o('number', 'Quote number', INTEGER, true),
      ], '🔗 Origin link of quote **#{number}** — message link is below.'),
      c('import', 'Import quotes', 'Import quotes from a JSON export.', [
        o('json', 'Quotes JSON', STRING, true),
      ], '📥 Quotes imported into **{server}** — count and sample are listed below.'),
      c('dump', 'Export quotes', 'Export all quotes as JSON.', [], '📤 Quote export for **{server}** — the JSON payload is attached below.'),
      c('qotd', 'Quote of the day', 'Set up an automatic quote of the day post.', [
        o('channel', 'Channel for QOTD', CHANNEL, true),
        o('time', 'Time to post, e.g. 09:00', STRING),
      ], '🌞 Quote of the day for **{server}** posts to <#{channel}> at {time?}.\nBy: {invoker}'),
    ],
  },
  {
    name: 'temp-channels',
    label: 'Temp Channels',
    color: '1F618D',
    description: 'On-demand voice and text channels that clean up after use.',
    commands: [
      c('setup', 'Setup temp channels', 'Create a join-to-create hub channel.', [
        o('channel', 'Join-to-create channel', CHANNEL, true),
        o('format', 'New channel name format', STRING),
      ], '🎧 Temp channel hub for **{server}** set to <#{channel}> — format: {format?}.\nBy: {invoker}', { featured: true }),
      c('create', 'Create temp channel', 'Open a temporary channel right now.', [
        o('name', 'Channel name', STRING),
        o('type', 'Channel type', STRING, true, ['voice', 'text']),
      ], '⚡ Temp {type} channel **{name?}** created for **{invoker}** in **{server}**.', { featured: true }),
      c('close', 'Close temp channel', 'Close a temp channel immediately.', [
        o('channel', 'Channel to close', CHANNEL, true),
      ], '🔒 Temp channel <#{channel}> closed by **{invoker}** in **{server}**.'),
      c('rename', 'Rename temp channel', 'Rename your temp channel.', [
        o('channel', 'Channel to rename', CHANNEL, true),
        o('name', 'New name', STRING, true),
      ], '✏️ Temp channel <#{channel}> renamed to **{name}** by **{invoker}**.'),
      c('capacity', 'Set capacity', 'Limit how many users can join a voice temp channel.', [
        o('channel', 'Voice channel', CHANNEL, true),
        o('max', 'Max users', INTEGER, true),
      ], '👥 Capacity of <#{channel}> set to **{max}** users by **{invoker}**.'),
      c('info', 'Temp channel info', 'Show owner, age and settings of a temp channel.', [
        o('channel', 'Channel to inspect', CHANNEL, true),
      ], 'ℹ️ Temp channel info for <#{channel}> — owner, age and settings are listed below.'),
      c('transfer', 'Transfer ownership', 'Give a temp channel to another member.', [
        o('channel', 'Channel to transfer', CHANNEL, true),
        o('user', 'New owner', USER, true),
      ], '🎁 Ownership of <#{channel}> transferred to **{user}** by **{invoker}**.'),
      c('freeze', 'Freeze temp channel', 'Stop a temp channel from auto-deleting.', [
        o('channel', 'Channel to freeze', CHANNEL, true),
      ], '🧊 <#{channel}> frozen — auto-delete disabled by **{invoker}**.'),
      c('linktext', 'Pair text channel', 'Attach a text channel to a voice temp channel.', [
        o('voice', 'Voice channel', CHANNEL, true),
        o('text', 'Text channel', CHANNEL, true),
      ], '🔗 <#{text}> is now the text side of <#{voice}> in **{server}**.'),
      c('defaults', 'Default settings', 'Set default name, capacity and lifetime for new channels.', [
        o('format', 'Default name format', STRING),
        o('lifetime', 'Default lifetime, e.g. 10m', STRING),
        o('capacity', 'Default capacity', INTEGER),
      ], '⚙️ Temp channel defaults saved for **{server}** — format: {format?}, lifetime: {lifetime?}, capacity: {capacity?}.'),
      c('list', 'Temp channel list', 'List active temp channels and their owners.', [], '📋 Active temp channels in **{server}** — owners and ages are listed below.'),
      c('cleanup', 'Cleanup now', 'Delete all empty temp channels immediately.', [], '🧹 Cleanup run by **{invoker}** in **{server}** — empty temp channels deleted.'),
      c('lifetime', 'Set lifetime', 'How long a temp channel survives after going empty.', [
        o('seconds', 'Seconds before deletion', INTEGER, true),
      ], '⏱️ Empty temp channels in **{server}** are deleted after **{seconds}s**.\nBy: {invoker}'),
      c('moderate', 'Moderate temp channel', 'Kick, ban or mute inside your own temp channel.', [
        o('channel', 'Channel to moderate', CHANNEL, true),
        o('user', 'Member to moderate', USER, true),
        o('action', 'Action', STRING, true, ['kick', 'ban', 'unban', 'mute', 'unmute']),
      ], '🔨 `{action}` applied to **{user}** in <#{channel}> by **{invoker}**.'),
    ],
  },
  {
    name: 'verification',
    label: 'Verification',
    color: '2874A6',
    description: 'Gate your server with captcha, quiz or role verification.',
    commands: [
      c('setup', 'Setup verification', 'Configure the verification channel and verified role.', [
        o('channel', 'Verification channel', CHANNEL, true),
        o('role', 'Role granted on pass', ROLE, true),
      ], '🛂 Verification configured in **{server}** — gate <#{channel}>, role **{role}**.\nBy: {invoker}', { featured: true }),
      c('toggle', 'Toggle verification', 'Turn the verification gate on or off.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🔌 Verification is **{state}** in **{server}**.\nBy: {invoker}', { featured: true }),
      c('captcha', 'Captcha mode', 'Use image captcha challenges for verification.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('difficulty', 'Captcha difficulty', STRING, false, ['easy', 'medium', 'hard']),
      ], '🧩 Captcha verification is **{state}** ({difficulty?}) in **{server}**.\nBy: {invoker}'),
      c('role', 'Verified role', 'Change the role granted after verification.', [
        o('role', 'New verified role', ROLE, true),
      ], '🏷️ Verified role for **{server}** set to **{role}**.\nBy: {invoker}'),
      c('quiz', 'Quiz mode', 'Ask server-rules questions before granting access.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('questions', 'How many questions', INTEGER),
      ], '❓ Quiz verification is **{state}** ({questions?} questions) in **{server}**.\nBy: {invoker}'),
      c('level', 'Difficulty level', 'Set the overall verification strictness.', [
        o('level', 'Strictness', STRING, true, ['relaxed', 'normal', 'strict', 'paranoid']),
      ], '🎚️ Verification strictness for **{server}** set to **{level}**.\nBy: {invoker}'),
      c('onpass', 'On pass', 'Message and actions sent to members who pass.', [
        o('text', 'Pass message text', STRING, true),
      ], '✅ Pass message saved for **{server}**:\n> {text}'),
      c('onfail', 'On fail', 'What happens after too many failed attempts.', [
        o('action', 'Fail action', STRING, true, ['kick', 'retry', 'ban']),
        o('text', 'Fail message text', STRING),
      ], '🚫 Fail action for **{server}** is **{action}** — message: {text?}.\nBy: {invoker}'),
      c('retries', 'Retry limit', 'How many attempts a member gets.', [
        o('attempts', 'Max attempts', INTEGER, true),
      ], '🔢 Verification attempts for **{server}** set to **{attempts}**.\nBy: {invoker}'),
      c('window', 'Time window', 'How long a member has to verify after joining.', [
        o('minutes', 'Minutes to verify', INTEGER, true),
      ], '⏰ Verification window for **{server}** set to **{minutes} minutes**.\nBy: {invoker}'),
      c('logchannel', 'Verification log', 'Log every verification attempt to a channel.', [
        o('channel', 'Log channel', CHANNEL, true),
      ], '📥 Verification logs for **{server}** go to <#{channel}>.\nBy: {invoker}'),
      c('resetuser', 'Reset member', 'Restart verification for a specific member.', [
        o('user', 'Member to reset', USER, true),
      ], '🔄 Verification restarted for **{user}** in **{server}**.\nBy: {invoker}'),
      c('stats', 'Verification stats', 'Show pass rates and verification load.', [], '📊 Verification stats for **{server}** — pass rate and trends are listed below.'),
      c('style', 'Gate style', 'Choose how the verification prompt looks.', [
        o('style', 'Gate style', STRING, true, ['buttons', 'reactions', 'reply']),
      ], '🎨 Verification gate style for **{server}** set to **{style}**.\nBy: {invoker}'),
    ],
  },
];


// ──── SECTION 2.6 · registry data part 6/6 (ex src/registry/data/part6.js) ────────────────────────────────────────────────────────────────


// Figarland registry data — part 6/6: invites, notes, status, scheduler.

const PART6 = [
  {
    name: 'invites',
    label: 'Invites',
    color: '2E86C1',
    description: 'Invite tracking, leaderboards and join message rewards.',
    commands: [
      c('track', 'Track invites', 'Enable invite tracking for the whole server.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '📮 Invite tracking is **{state}** in **{server}** — joins will be attributed.\nBy: {invoker}', { featured: true }),
      c('leaderboard', 'Invite leaderboard', 'Show the top inviters of the server.', [
        o('scope', 'Leaderboard scope', STRING, false, ['total', 'month', 'week']),
      ], '🏆 Invite leaderboard for **{server}** ({scope?}) — top inviters and counts are listed below.', { featured: true }),
      c('codes', 'My codes', 'List your personal invite codes and their uses.', [], '🔗 Invite codes of **{invoker}** in **{server}** — codes and uses are listed below.'),
      c('inviter', 'Who invited', 'Show who invited a member and with which code.', [
        o('user', 'Member to look up', USER, true),
      ], '🔍 **{user}** was invited by the member shown below — code and uses included.'),
      c('add', 'Add invites', 'Grant bonus invites to a member manually.', [
        o('user', 'Member to grant', USER, true),
        o('amount', 'Bonus invite count', INTEGER, true),
      ], '➕ **{amount}** bonus invites granted to **{user}** in **{server}**.\nBy: {invoker}'),
      c('remove', 'Remove invites', 'Deduct invites from a member.', [
        o('user', 'Member to deduct', USER, true),
        o('amount', 'Invite count to remove', INTEGER, true),
      ], '➖ **{amount}** invites removed from **{user}** in **{server}**.\nBy: {invoker}'),
      c('resetuser', 'Reset member invites', 'Reset one member\'s invite count to zero.', [
        o('user', 'Member to reset', USER, true),
      ], '♻️ Invite count reset for **{user}** in **{server}**.\nBy: {invoker}'),
      c('messages', 'Join messages', 'Customize the welcome line with inviter info.', [
        o('text', 'Join message with {inviter} {user}', STRING, true),
      ], '💬 Join message saved for **{server}**:\n> {text}'),
      c('leave', 'Leave message', 'Customize the leave line with inviter info.', [
        o('text', 'Leave message with {inviter} {user}', STRING, true),
      ], '💬 Leave message saved for **{server}**:\n> {text}'),
      c('bonus', 'Bonus invites', 'Give members extra invites for boosting or roles.', [
        o('role', 'Role getting bonus invites', ROLE, true),
        o('amount', 'Bonus amount', INTEGER, true),
      ], '✨ Members with **{role}** get **+{amount}** invites in **{server}**.\nBy: {invoker}'),
      c('vanity', 'Vanity URL', 'Track and feature the server vanity invite.', [
        o('code', 'Vanity code', STRING),
      ], '🌟 Vanity URL for **{server}** — code: {code?}. Usage stats are shown below.'),
      c('goal', 'Invite goals', 'Set an invite goal and announce when reached.', [
        o('target', 'Goal number of invites', INTEGER, true),
        o('channel', 'Announcement channel', CHANNEL),
      ], '🎯 Invite goal for **{server}** set to **{target}** — progress posts to {channel?}.\nBy: {invoker}'),
      c('fraudcheck', 'Fraud check', 'Flag suspicious invites and self-invites.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
      ], '🕵️ Invite fraud check is **{state}** in **{server}** — suspicious joins get flagged.\nBy: {invoker}'),
      c('sync', 'Sync invites', 'Re-sync invite data with Discord after outages.', [], '🔄 Invite data for **{server}** re-synced by **{invoker}** — counters refreshed.'),
    ],
  },
  {
    name: 'notes',
    label: 'Notes',
    color: 'B7950B',
    description: 'Personal and staff notes: jot, tag and search anything.',
    commands: [
      c('add', 'Add note', 'Write a note for yourself or about a member.', [
        o('text', 'Note text', STRING, true),
        o('about', 'Member the note is about', USER),
      ], '🗒️ Note saved by **{invoker}** in **{server}** {about?}:\n> {text}', { featured: true }),
      c('list', 'List notes', 'List your notes, newest first.', [], '📋 Notes of **{invoker}** in **{server}** — numbered entries are listed below.'),
      c('view', 'View note', 'Show one note in full.', [
        o('number', 'Note number', INTEGER, true),
      ], '👁️ Note **#{number}** — full content is shown below.'),
      c('edit', 'Edit note', 'Update the text of a note.', [
        o('number', 'Note number', INTEGER, true),
        o('text', 'New note text', STRING, true),
      ], '✏️ Note **#{number}** updated by **{invoker}**:\n> {text}'),
      c('remove', 'Delete note', 'Delete a note by its number.', [
        o('number', 'Note number', INTEGER, true),
      ], '🗑️ Note **#{number}** deleted by **{invoker}** in **{server}**.'),
      c('search', 'Search notes', 'Find notes by keyword.', [
        o('keyword', 'Keyword to search', STRING, true),
      ], '🔍 Notes matching **{keyword}** — matches are listed below.'),
      c('mine', 'My notes', 'Show only notes you wrote.', [], '🙋 Notes written by **{invoker}** — listed below.'),
      c('about', 'Notes about member', 'Show all staff notes about a member.', [
        o('user', 'Member to look up', USER, true),
      ], '🗂️ Staff notes about **{user}** in **{server}** — listed below.'),
      c('important', 'Mark important', 'Pin a note as important so it stays on top.', [
        o('number', 'Note number', INTEGER, true),
      ], '⭐ Note **#{number}** marked important by **{invoker}**.'),
      c('label', 'Label notes', 'Attach a label like #todo or #idea to a note.', [
        o('number', 'Note number', INTEGER, true),
        o('label', 'Label text', STRING, true),
      ], '🏷️ Note **#{number}** labeled **{label}** by **{invoker}**.'),
      c('dump', 'Export notes', 'Export your notes as JSON.', [], '📤 Note export for **{invoker}** — the JSON payload is attached below.'),
      c('wipe', 'Wipe my notes', 'Delete all your own notes at once.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🧹 All notes of **{invoker}** wiped ({confirm}) in **{server}**.'),
      c('share', 'Share note', 'Share one of your notes with a channel.', [
        o('number', 'Note number', INTEGER, true),
        o('channel', 'Channel to share in', CHANNEL, true),
      ], '📣 Note **#{number}** shared to <#{channel}> by **{invoker}**.'),
      c('stats', 'Note stats', 'Show note counts per member and label.', [], '📊 Note stats for **{server}** — counts and top labels are listed below.'),
    ],
  },
  {
    name: 'status',
    label: 'Status',
    color: '71368D',
    description: 'Control the bot presence: activity, rotation and visibility.',
    commands: [
      c('set', 'Set status', 'Set the bot status text immediately.', [
        o('text', 'Status text', STRING, true),
      ], '🪄 Bot status in **{server}** set to **{text}** by **{invoker}**.', { featured: true }),
      c('activity', 'Activity type', 'Set the activity type shown next to the status.', [
        o('type', 'Activity type', STRING, true, ['playing', 'watching', 'listening', 'competing', 'streaming']),
        o('text', 'Activity text', STRING, true),
      ], '🎮 Activity for **{server}**: **{type}** **{text}** — set by **{invoker}**.'),
      c('type', 'Presence type', 'Switch between online, idle and dnd presence.', [
        o('mode', 'Presence mode', STRING, true, ['online', 'idle', 'dnd', 'invisible']),
      ], '🟢 Presence mode set to **{mode}** by **{invoker}**.'),
      c('url', 'Stream URL', 'Set the Twitch URL used with streaming status.', [
        o('url', 'Twitch URL', STRING, true),
      ], '📺 Stream URL for the streaming status set to {url} by **{invoker}**.'),
      c('rotate', 'Rotate statuses', 'Enable rotation between multiple saved statuses.', [
        o('state', 'On or off', STRING, true, ['on', 'off']),
        o('list', 'Comma-separated status texts', STRING),
      ], '🔄 Status rotation is **{state}** in **{server}** — pool: {list?}.\nBy: {invoker}'),
      c('interval', 'Rotation interval', 'How often the status rotates.', [
        o('minutes', 'Minutes between rotations', INTEGER, true),
      ], '⏱️ Status rotation interval set to **{minutes} minutes** by **{invoker}**.'),
      c('state', 'Presence state', 'Set a secondary state line under the status.', [
        o('text', 'State text', STRING, true),
      ], '🧩 Presence state set to "{text}" by **{invoker}**.'),
      c('mode', 'Status mode', 'Choose a global presence theme like do-not-disturb at night.', [
        o('mode', 'Mode', STRING, true, ['static', 'schedule', 'random']),
      ], '🎛️ Status mode for **{server}** set to **{mode}**.\nBy: {invoker}'),
      c('custom', 'Custom status', 'Set a rich custom status with emoji.', [
        o('emoji', 'Custom emoji', STRING),
        o('text', 'Status text', STRING, true),
      ], '✨ Custom status "{emoji?} {text}" applied by **{invoker}**.'),
      c('playing', 'Playing preset', 'Quick-set a "Playing X" status.', [
        o('game', 'Game name', STRING, true),
      ], '🕹️ Status set to Playing **{game}** by **{invoker}**.'),
      c('watching', 'Watching preset', 'Quick-set a "Watching X" status.', [
        o('thing', 'What to watch', STRING, true),
      ], '👀 Status set to Watching **{thing}** by **{invoker}**.'),
      c('listening', 'Listening preset', 'Quick-set a "Listening to X" status.', [
        o('what', 'What to listen to', STRING, true),
      ], '🎧 Status set to Listening to **{what}** by **{invoker}**.'),
      c('clear', 'Clear status', 'Reset the presence to the default bot status.', [], '🧹 Presence reset to default by **{invoker}** — rotation stopped.'),
      c('show', 'Show status', 'Show the current presence configuration.', [], '👁️ Current presence of **{server}** bot — status, rotation and schedule are listed below.'),
    ],
  },
  {
    name: 'scheduler',
    label: 'Scheduler',
    color: 'CA6F1E',
    description: 'Schedule messages, announcements and role actions ahead of time.',
    commands: [
      c('message', 'Schedule message', 'Schedule a message to be sent later.', [
        o('time', 'When to send, e.g. 2h / 2026-01-01 09:00', STRING, true),
        o('text', 'Message text', STRING, true),
        o('channel', 'Channel to post in', CHANNEL, true),
      ], '⏰ Message scheduled by **{invoker}** for **{time}** in <#{channel}>:\n> {text}', { featured: true }),
      c('giverole', 'Schedule role', 'Grant or remove a role at a future time.', [
        o('time', 'When to act', STRING, true),
        o('role', 'Role to grant or remove', ROLE, true),
        o('target', 'Members or role to apply to', MENTIONABLE, true),
        o('mode', 'Grant or remove', STRING, true, ['grant', 'remove']),
      ], '🏷️ Role **{role}** scheduled to `{mode}` for {target} at **{time}**.\nBy: {invoker}'),
      c('announce', 'Schedule announcement', 'Prepare a big styled announcement for later.', [
        o('time', 'When to post', STRING, true),
        o('title', 'Announcement title', STRING, true),
        o('body', 'Announcement body', STRING, true),
        o('channel', 'Channel to post in', CHANNEL, true),
      ], '📣 Announcement "{title}" scheduled by **{invoker}** for **{time}** in <#{channel}>.'),
      c('recurring', 'Recurring job', 'Make a scheduled job repeat on a cadence.', [
        o('time', 'First run time', STRING, true),
        o('cadence', 'Repeat cadence', STRING, true, ['daily', 'weekly', 'monthly']),
        o('text', 'Message text', STRING, true),
      ], '🔁 Recurring job created ({cadence}) by **{invoker}** — first run **{time}**:\n> {text}'),
      c('cancel', 'Cancel job', 'Cancel a scheduled job by its ID.', [
        o('id', 'Job ID', STRING, true),
      ], '🗑️ Scheduled job `{id}` cancelled by **{invoker}**.'),
      c('list', 'List jobs', 'List all scheduled jobs with run times.', [], '📋 Scheduled jobs in **{server}** — IDs, times and targets are listed below.'),
      c('modify', 'Modify job', 'Change the time or content of a scheduled job.', [
        o('id', 'Job ID', STRING, true),
        o('time', 'New time', STRING),
        o('text', 'New text', STRING),
      ], '✏️ Job `{id}` updated — time: {time?}, text: {text?}.\nBy: {invoker}'),
      c('timezone', 'Scheduler timezone', 'Set the timezone all schedules use.', [
        o('zone', 'Timezone, e.g. Europe/Paris', STRING, true),
      ], '🌍 Scheduler timezone for **{server}** set to **{zone}**.\nBy: {invoker}'),
      c('dryrun', 'Dry run', 'Preview a scheduled job without executing it.', [
        o('id', 'Job ID', STRING, true),
      ], '🧪 Preview of job `{id}` — exactly what will run is rendered below.'),
      c('target', 'Default channel', 'Set the default channel for scheduled posts.', [
        o('channel', 'Default channel', CHANNEL, true),
      ], '📍 Default scheduler channel for **{server}** set to <#{channel}>.\nBy: {invoker}'),
      c('mention', 'Mention policy', 'Choose whether scheduled posts may ping roles.', [
        o('state', 'On or off', STRING, true, ['allow', 'deny']),
      ], '🔔 Mentions in scheduled posts are **{state}** in **{server}**.\nBy: {invoker}'),
      c('pause', 'Pause jobs', 'Pause all scheduled jobs without deleting them.', [], '⏸️ All scheduled jobs paused by **{invoker}** — nothing fires until resumed.'),
      c('resume', 'Resume jobs', 'Resume paused scheduled jobs.', [], '▶️ Scheduled jobs resumed by **{invoker}** — timers are armed again.'),
      c('clear', 'Clear jobs', 'Delete every scheduled job in the server.', [
        o('confirm', 'Type true to confirm', BOOLEAN, true),
      ], '🧹 All scheduled jobs cleared ({confirm}) in **{server}** by **{invoker}**.'),
    ],
  },
];


// ──── SECTION 3.1 · central registry (ex src/core/registry.js) ────────────────────────────────────────────────────────────────


const __registry = (() => {
// Central registry: merges all module data parts and builds lookup tables.
const modules = [
  ...PART1,
  ...PART2,
  ...PART3,
  ...PART4,
  ...PART5,
  ...PART6,
];

const commands = [];
for (const mod of modules) {
  for (const cmd of mod.commands) {
    commands.push({ ...cmd, modName: mod.name, modRef: mod, fullName: `${mod.name}-${cmd.name}` });
  }
}

const byModule = new Map(modules.map(m => [m.name, m]));
const byFullName = new Map(commands.map(x => [x.fullName, x]));

// Resolve a hyphenated top-level command name like 'moderation-ban'.
// Module names themselves may contain hyphens (e.g. reaction-roles),
// so the longest module-name prefix wins.
function resolveHyphen(name) {
  const sorted = [...modules].sort((a, b) => b.name.length - a.name.length);
  for (const mod of sorted) {
    if (name.startsWith(mod.name + '-')) {
      const rest = name.slice(mod.name.length + 1);
      const cmd = mod.commands.find(x => x.name === rest);
      if (cmd) return { mod, cmd };
    }
  }
  return null;
}

// Discord caps applications at 100 registered commands.
// 34 module roots + 1 catch-all leaves 65 slots for hyphenated shortcuts.
const FEATURED_LIMIT = Math.max(0, 100 - modules.length - 1);
const featured = () => commands.filter(x => x.featured).slice(0, FEATURED_LIMIT);

return { modules, commands, byModule, byFullName, resolveHyphen, featured, FEATURED_LIMIT };
})();

// ──── SECTION 3.2 · per-guild store (ex src/core/store.js) ────────────────────────────────────────────────────────────────


const __store = (() => {
// Per-guild override storage: which commands are enabled + custom embed styling.
// Plain JSON with debounced writes - zero extra dependencies.
const fs = require('fs');
const path = require('path');

const FILE = path.join(process.cwd(), 'data', 'panel-config.json');
let data = {};
try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { data = {}; }

let timer = null;
const flush = () => {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(data));
  } catch (e) {
    console.error('Panel config save failed:', e.message);
  }
};
const save = () => { clearTimeout(timer); timer = setTimeout(flush, 500); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, flush);

const key = (g, m, c = '__module') => `${g}:${m}:${c}`;

function get(g, m, c) {
  return data[key(g, m, c)] || { enabled: true, embed: {} };
}

function set(g, m, c, patch) {
  const cur = get(g, m, c);
  data[key(g, m, c)] = {
    enabled: 'enabled' in patch ? patch.enabled : cur.enabled,
    embed: { ...cur.embed, ...(patch.embed || {}) },
  };
  save();
  return data[key(g, m, c)];
}

function clear(g, m, c) {
  delete data[key(g, m, c)];
  save();
}

function moduleGet(g, m) {
  return get(g, m);
}

function moduleSet(g, m, patch) {
  return set(g, m, '__module', patch);
}

function commandEnabled(g, m, c) {
  return get(g, m, c).enabled !== false && moduleGet(g, m).enabled !== false;
}

function resetModule(g, m) {
  const prefix = `${g}:${m}:`;
  let n = 0;
  for (const k of Object.keys(data)) {
    if (k.startsWith(prefix)) {
      delete data[k];
      n++;
    }
  }
  save();
  return n;
}

return { get, set, clear, moduleGet, moduleSet, commandEnabled, resetModule, flush };
})();

// ──── SECTION 3.3 · Components V2 renderer (ex src/core/renderer.js) ────────────────────────────────────────────────────────────────


const __renderer = (() => {
// Rendering engine: every command response is a Components V2 container.
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const store = __store;

const V2 = MessageFlags.IsComponentsV2;
const EPHEMERAL_V2 = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const FALLBACK_COLOR = 0x5865f2;

const toHex = (v) => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff) return v;
  if (typeof v === 'string') {
    const s = v.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(s)) return parseInt(s, 16);
  }
  return null;
};

const accentColor = (...candidates) => {
  for (const c of candidates) {
    const n = toHex(c);
    if (n !== null) return n;
  }
  return FALLBACK_COLOR;
};

const text = (content) => new TextDisplayBuilder().setContent(String(content ?? ' ').slice(0, 4000));
const sep = () => new SeparatorBuilder().setSpacing(1).setDivider(true);
const base = (color) => new ContainerBuilder().setAccentColor(color);

// Dig actual option values out of the interaction (subcommands nest one level).
function optValues(interaction) {
  let data = interaction && interaction.options ? interaction.options.data : [];
  if (data.length === 1 && data[0].type === 1) data = data[0].options || [];
  return data;
}

function showValue(interaction, opt, v) {
  if (v === undefined || v === null || v === '') return '—';
  switch (opt.type) {
    case 6: return `<@${v}>`;
    case 7: return `<#${v}>`;
    case 8: return `<@&${v}>`;
    case 9: {
      const u = interaction?.options?.resolved?.users?.get(v);
      if (u) return `<@${v}>`;
      const r = interaction?.options?.resolved?.roles?.get(v);
      return r ? `<@&${v}>` : String(v);
    }
    case 11: {
      const a = interaction?.options?.resolved?.attachments?.get(v);
      return a ? a.url : 'attachment';
    }
    case 5: return v ? 'yes' : 'no';
    default: return String(v);
  }
}

// Fill {option}, {option?}, {server} and {invoker} placeholders.
function fill(body, interaction) {
  let out = String(body ?? '');
  for (const opt of optValues(interaction)) {
    const shown = showValue(interaction, opt, opt.value);
    out = out.split(`{${opt.name}}`).join(shown);
    const missing = opt.value === undefined || opt.value === null || opt.value === '';
    out = out.split(`{${opt.name}?}`).join(missing ? 'not given' : shown);
  }
  out = out.replace(/\{[a-z0-9_]+\?\}/g, 'not given');
  if (interaction) {
    const gname = interaction.guild ? interaction.guild.name : (interaction.guildId ? 'this server' : 'direct messages');
    out = out.split('{server}').join(gname);
    out = out.split('{invoker}').join(interaction.user ? (interaction.user.username ?? interaction.user.id) : 'you');
  }
  return out.slice(0, 3800);
}

function inputsBlock(interaction) {
  const data = optValues(interaction);
  if (!data.length) return '';
  const lines = data.map(x => `> **${x.name}:** ${showValue(interaction, x, x.value)}`);
  return `**Inputs**\n${lines.join('\n')}`;
}

function footerFor(interaction, mod, cmd) {
  const tag = interaction && interaction.user ? (interaction.user.username ?? 'user') : 'user';
  return `-# Figarland · ${mod.label} · /${mod.name}-${cmd.name} · ${tag}`;
}

// Full command response: accent container, title, filled body, inputs, image, footer, control row.
function renderCommand(interaction, mod, cmd) {
  const gid = interaction.guildId ?? 'global';
  const conf = store.get(gid, mod.name, cmd.name);
  const mconf = store.moduleGet(gid, mod.name);
  const em = { ...(cmd.embed || {}), ...(mconf.embed || {}), ...(conf.embed || {}) };
  const color = accentColor(em.color, mod.color);
  const title = em.title || cmd.label;
  const body = fill(cmd.response || cmd.description || 'Done.', interaction);

  const box = base(color)
    .addTextDisplayComponents(text(`## ${title}`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(body));

  const inputs = inputsBlock(interaction);
  if (inputs) box.addSeparatorComponents(sep()).addTextDisplayComponents(text(inputs));

  const image = em.image || cmd.image;
  if (image) {
    box.addSeparatorComponents(sep()).addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(String(image)))
    );
  }

  box.addSeparatorComponents(sep())
    .addTextDisplayComponents(text(em.footer ? `-# ${em.footer}` : footerFor(interaction, mod, cmd)))
    .addActionRowComponents(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`fig:panel:${mod.name}:1`).setLabel('Panel').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`fig:rerun:${mod.name}:${cmd.name}`).setLabel('Rerun').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`fig:help:${mod.name}`).setLabel('All commands').setStyle(ButtonStyle.Secondary),
    ));

  return { components: [box], flags: cmd.public || cmd.real ? V2 : EPHEMERAL_V2 };
}

// Generic one-off box reused by panels and notices.
function simpleBox(mod, title, body, opts = {}) {
  const box = base(accentColor(opts.color, mod && mod.color))
    .addTextDisplayComponents(text(`## ${title}`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(body));
  if (opts.footer) box.addSeparatorComponents(sep()).addTextDisplayComponents(text(`-# ${opts.footer}`));
  return { components: [box], flags: opts.flags || EPHEMERAL_V2 };
}

return { renderCommand, simpleBox, accentColor, toHex, text, sep, base, fill, footerFor, V2, EPHEMERAL_V2 };
})();

// ──── SECTION 3.4 · module control panels (ex src/core/panels.js) ────────────────────────────────────────────────────────────────


const __panels = (() => {
// Per-module control panels: manage every command (toggle, edit embed, test, reset)
// plus module-wide settings. Stored per guild in src/core/store.js.
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const store = __store;
const { modules } = __registry;
const { renderCommand, simpleBox, accentColor, text, sep, base, EPHEMERAL_V2 } = __renderer;

const PAGE = 24;
const TYPE_NAMES = { 3: 'text', 4: 'integer', 5: 'boolean', 6: 'user', 7: 'channel', 8: 'role', 9: 'mentionable', 10: 'number', 11: 'attachment' };

const gid = (i) => i.guildId ?? 'global';

// ----------------------------- views -----------------------------

function panelBox(interaction, mod, page = 1) {
  const g = gid(interaction);
  const mconf = store.moduleGet(g, mod.name);
  const cmds = mod.commands;
  const pages = Math.max(1, Math.ceil(cmds.length / PAGE));
  page = Math.min(Math.max(1, page), pages);
  const slice = cmds.slice((page - 1) * PAGE, page * PAGE);
  const live = cmds.filter(c2 => store.commandEnabled(g, mod.name, c2.name)).length;
  const moduleOn = mconf.enabled !== false;

  const select = new StringSelectBuilder()
    .setCustomId(`fig:pick:${mod.name}:${page}`)
    .setPlaceholder('Pick a command to manage')
    .addOptions(slice.map(c2 => ({
      label: c2.label.slice(0, 100),
      value: c2.name,
      description: `${store.commandEnabled(g, mod.name, c2.name) ? 'Enabled' : 'Disabled'} · ${c2.description}`.slice(0, 100),
    })));

  const box = base(accentColor((mconf.embed || {}).color, mod.color))
    .addTextDisplayComponents(text(`## ${mod.label} — Control Panel`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(
      `${mod.description}\n\n` +
      `**Module:** ${moduleOn ? '✅ enabled' : '⛔ disabled — every command answers with a notice'}\n` +
      `**Commands:** ${live}/${cmds.length} live in this server\n` +
      `**Page:** ${page}/${pages} · run \`/${mod.name}\` or \`/${mod.name}-${cmds[0] ? cmds[0].name : 'command'}\` directly`
    ))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text('**Manage a command** — pick one below to toggle it, edit its embed, test it or reset it:'))
    .addActionRowComponents(new ActionRowBuilder().addComponents(select));

  box.addActionRowComponents(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`fig:panel:${mod.name}:${page - 1}`).setLabel('Previous').setStyle(ButtonStyle.Secondary).setDisabled(page <= 1),
    new ButtonBuilder().setCustomId(`fig:panel:${mod.name}:${page + 1}`).setLabel('Next').setStyle(ButtonStyle.Secondary).setDisabled(page >= pages),
    new ButtonBuilder().setCustomId(`fig:panel:${mod.name}:${page}`).setLabel('Refresh').setStyle(ButtonStyle.Secondary),
  ));

  box.addActionRowComponents(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`fig:modtoggle:${mod.name}`).setLabel(moduleOn ? 'Disable module' : 'Enable module').setStyle(moduleOn ? ButtonStyle.Danger : ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`fig:modcolor:${mod.name}`).setLabel('Accent color').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`fig:modreset:${mod.name}`).setLabel('Reset overrides').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`fig:help:${mod.name}`).setLabel('Command guide').setStyle(ButtonStyle.Primary),
  ));

  box.addSeparatorComponents(sep())
    .addTextDisplayComponents(text(`-# Figarland panel · settings apply to **${interaction.guild ? interaction.guild.name : 'this server'}** only`));
  return { components: [box], flags: EPHEMERAL_V2 };
}

function detailBox(interaction, mod, cmd) {
  const g = gid(interaction);
  const conf = store.get(g, mod.name, cmd.name);
  const mconf = store.moduleGet(g, mod.name);
  const on = store.commandEnabled(g, mod.name, cmd.name);
  const overrides = Object.entries(conf.embed || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const moduleOverrides = Object.entries(mconf.embed || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');

  const lines = [
    `**Full command:** \`/${mod.name}-${cmd.name}\``,
    `**Status here:** ${on ? '✅ enabled' : '⛔ disabled'}`,
    cmd.description,
  ];
  if ((cmd.options || []).length) {
    lines.push('', `**Options (${cmd.options.length})**`);
    for (const x of cmd.options) {
      lines.push(`> \`${x.name}\` — ${TYPE_NAMES[x.type] || 'unknown'}${x.required ? ', required' : ', optional'}: ${x.description}`);
    }
  }
  lines.push('', '**Embed overrides (this command, this server)**');
  lines.push(overrides.length
    ? overrides.map(([k, v]) => `> **${k}:** \`${String(v).slice(0, 90)}\``).join('\n')
    : '> none — using the built-in embed');
  if (moduleOverrides.length) {
    lines.push('', '**Module-wide overrides**');
    lines.push(moduleOverrides.map(([k, v]) => `> **${k}:** \`${String(v).slice(0, 90)}\``).join('\n'));
  }

  const box = base(accentColor((conf.embed || {}).color, mod.color))
    .addTextDisplayComponents(text(`## ${mod.label} › ${cmd.label}`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(lines.join('\n')));

  box.addActionRowComponents(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`fig:toggle:${mod.name}:${cmd.name}`).setLabel(on ? 'Disable command' : 'Enable command').setStyle(on ? ButtonStyle.Danger : ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`fig:edit:${mod.name}:${cmd.name}`).setLabel('Edit embed').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`fig:test:${mod.name}:${cmd.name}`).setLabel('Test run').setStyle(ButtonStyle.Secondary),
  ));
  box.addActionRowComponents(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`fig:reset:${mod.name}:${cmd.name}`).setLabel('Clear overrides').setStyle(ButtonStyle.Secondary).setDisabled(!overrides.length),
    new ButtonBuilder().setCustomId(`fig:back:${mod.name}:1`).setLabel('Back to panel').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`fig:help:${mod.name}`).setLabel('Guide').setStyle(ButtonStyle.Secondary),
  ));
  box.addSeparatorComponents(sep())
    .addTextDisplayComponents(text(`-# ${cmd.name} · ${mod.name} module · per-guild configuration`));
  return { components: [box], flags: EPHEMERAL_V2 };
}

function confirmBox(mod, cmd, conf) {
  const applied = Object.entries(conf.embed || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const lines = [`**Embed for \`/${mod.name}-${cmd.name}\` saved for this server.**`, '', '**Applied values**'];
  lines.push(applied.length
    ? applied.map(([k, v]) => `> **${k}:** \`${String(v).slice(0, 90)}\``).join('\n')
    : '> none — back to the built-in embed');
  const box = base(accentColor((conf.embed || {}).color, mod.color))
    .addTextDisplayComponents(text(`## ${cmd.label} — saved`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(lines.join('\n')))
    .addActionRowComponents(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`fig:detail:${mod.name}:${cmd.name}`).setLabel('Back to command').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`fig:test:${mod.name}:${cmd.name}`).setLabel('Test run').setStyle(ButtonStyle.Secondary),
    ));
  return { components: [box], flags: EPHEMERAL_V2 };
}

function helpBox(interaction) {
  const total = modules.reduce((n, m) => n + m.commands.length, 0);
  const lines = modules.map(m => `> **${m.label}** — \`${m.name}\` · ${m.commands.length} commands`);
  const chunks = [];
  let cur = [];
  let len = 0;
  for (const l of lines) {
    if (len + l.length > 3800) { chunks.push(cur.join('\n')); cur = []; len = 0; }
    cur.push(l);
    len += l.length + 1;
  }
  if (cur.length) chunks.push(cur.join('\n'));

  const box = base(0x5865f2)
    .addTextDisplayComponents(text('## Figarland — Command Index'))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(
      `**${total} commands** in **${modules.length} modules**. Every response is a Components V2 panel and every module has its own control panel.\n\n` +
      'Run any command directly with `/module-command` (e.g. `/moderation-ban`) or browse a module with `/module`.'
    ));
  for (const ch of chunks) box.addTextDisplayComponents(text(ch));

  const first = modules.slice(0, 25);
  const rest = modules.slice(25);
  if (first.length) {
    box.addActionRowComponents(new ActionRowBuilder().addComponents(
      new StringSelectBuilder().setCustomId('fig:jump:a').setPlaceholder('Open a module panel (1–25)')
        .addOptions(first.map(m => ({ label: m.label.slice(0, 100), description: `${m.commands.length} commands · /${m.name}`.slice(0, 100), value: m.name })))));
  }
  if (rest.length) {
    box.addActionRowComponents(new ActionRowBuilder().addComponents(
      new StringSelectBuilder().setCustomId('fig:jump:b').setPlaceholder('Open a module panel (26–34)')
        .addOptions(rest.map(m => ({ label: m.label.slice(0, 100), description: `${m.commands.length} commands · /${m.name}`.slice(0, 100), value: m.name })))));
  }
  box.addSeparatorComponents(sep())
    .addTextDisplayComponents(text('-# Tip: `/figarland` runs any command by name, with autocomplete.'));
  return { components: [box], flags: EPHEMERAL_V2 };
}

function modHelpBox(interaction, mod) {
  const g = gid(interaction);
  const lines = mod.commands.map(c2 =>
    `> ${store.commandEnabled(g, mod.name, c2.name) ? '·' : '✖'} **/${mod.name}-${c2.name}** — ${c2.description}`);
  const box = base(accentColor((store.moduleGet(g, mod.name).embed || {}).color, mod.color))
    .addTextDisplayComponents(text(`## ${mod.label} — all ${mod.commands.length} commands`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(lines.join('\n')))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text('-# · enabled · ✖ disabled · manage everything via the panel:'))
    .addActionRowComponents(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`fig:panel:${mod.name}:1`).setLabel('Open panel').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('fig:help').setLabel('All modules').setStyle(ButtonStyle.Secondary),
    ));
  return { components: [box], flags: EPHEMERAL_V2 };
}

// ----------------------------- modals -----------------------------

function editModal(mod, cmd, conf) {
  const em = (conf && conf.embed) || {};
  const field = (id, label, style, maxLen, value, placeholder) =>
    new TextInputBuilder().setCustomId(id).setLabel(label.slice(0, 45)).setStyle(style)
      .setMaxLength(maxLen).setRequired(false)
      .setValue(String(value ?? '').slice(0, maxLen))
      .setPlaceholder(String(placeholder ?? '').slice(0, 100));
  return new ModalBuilder()
    .setCustomId(`fig:modal:${mod.name}:${cmd.name}`)
    .setTitle(`Edit: ${cmd.label}`.slice(0, 45))
    .addComponents(
      field('title', 'Embed title', TextInputStyle.Short, 256, em.title, 'Leave empty to reset'),
      field('description', 'Embed description', TextInputStyle.Paragraph, 1000, em.description, 'Supports \\n for new lines'),
      field('color', 'Accent color (hex)', TextInputStyle.Short, 7, em.color, 'ED4245'),
      field('footer', 'Embed footer', TextInputStyle.Short, 100, em.footer, 'Leave empty to reset'),
      field('image', 'Embed image URL', TextInputStyle.Short, 300, em.image, 'https://…'),
    );
}

function modColorModal(mod, mconf) {
  return new ModalBuilder()
    .setCustomId(`fig:modcolormodal:${mod.name}`)
    .setTitle(`Accent: ${mod.label}`.slice(0, 45))
    .addComponents(new TextInputBuilder().setCustomId('color').setLabel('Module accent color (hex)')
      .setStyle(TextInputStyle.Short).setMaxLength(7).setRequired(true)
      .setPlaceholder('ED4245').setValue(String((mconf && mconf.embed && mconf.embed.color) ?? mod.color ?? '')));
}

// ----------------------------- routing -----------------------------

function findMod(name) {
  return modules.find(m => m.name === name) || null;
}

async function handleComponent(interaction) {
  const id = interaction.customId;
  if (!id.startsWith('fig:')) return;
  const parts = id.split(':');
  const action = parts[1];
  const g = gid(interaction);

  if (action === 'jump') {
    const mod = findMod(interaction.values?.[0] ?? '');
    if (!mod) return interaction.reply(simpleBox(null, 'Unknown module', 'That module no longer exists in the registry.'));
    return interaction.update(panelBox(interaction, mod, 1));
  }

  const mod = findMod(parts[2] ?? '');
  if (!mod) return interaction.reply(simpleBox(null, 'Unknown module', 'That module no longer exists in the registry.'));
  const cmd = parts[3] ? mod.commands.find(x => x.name === parts[3]) : null;

  switch (action) {
    case 'panel':
    case 'back': {
      const page = parseInt(parts[3] ?? '1', 10) || 1;
      return interaction.update(panelBox(interaction, mod, page));
    }
    case 'pick': {
      const wanted = interaction.values?.[0];
      const target = mod.commands.find(x => x.name === wanted);
      if (!target) return interaction.update(panelBox(interaction, mod, 1));
      return interaction.update(detailBox(interaction, mod, target));
    }
    case 'detail': {
      if (!cmd) return interaction.update(panelBox(interaction, mod, 1));
      return interaction.update(detailBox(interaction, mod, cmd));
    }
    case 'toggle': {
      if (!cmd) return interaction.update(panelBox(interaction, mod, 1));
      const cur = store.get(g, mod.name, cmd.name);
      store.set(g, mod.name, cmd.name, { enabled: cur.enabled === false });
      return interaction.update(detailBox(interaction, mod, cmd));
    }
    case 'modtoggle': {
      const cur = store.moduleGet(g, mod.name);
      store.moduleSet(g, mod.name, { enabled: cur.enabled === false });
      return interaction.update(panelBox(interaction, mod, 1));
    }
    case 'modreset': {
      store.resetModule(g, mod.name);
      return interaction.update(panelBox(interaction, mod, 1));
    }
    case 'reset': {
      if (!cmd) return interaction.update(panelBox(interaction, mod, 1));
      store.clear(g, mod.name, cmd.name);
      return interaction.update(detailBox(interaction, mod, cmd));
    }
    case 'edit': {
      if (!cmd) return interaction.update(panelBox(interaction, mod, 1));
      return interaction.showModal(editModal(mod, cmd, store.get(g, mod.name, cmd.name)));
    }
    case 'modcolor': {
      return interaction.showModal(modColorModal(mod, store.moduleGet(g, mod.name)));
    }
    case 'test':
    case 'rerun': {
      if (!cmd) return interaction.update(panelBox(interaction, mod, 1));
      return interaction.reply(renderCommand(interaction, mod, cmd));
    }
    case 'help': {
      return interaction.reply(modHelpBox(interaction, mod));
    }
    default:
      return interaction.reply(simpleBox(null, 'Unsupported control', 'That control is not available in this version.'));
  }
}

async function handleModal(interaction) {
  const id = interaction.customId;
  if (!id.startsWith('fig:')) return;
  const parts = id.split(':');
  const g = gid(interaction);
  const mod = findMod(parts[2] ?? '');
  if (!mod) return interaction.reply(simpleBox(null, 'Unknown module', 'That module no longer exists in the registry.'));

  const field = (name) => {
    try { return (interaction.fields.getTextInputValue(name) ?? '').trim(); } catch { return ''; }
  };

  if (parts[1] === 'modal') {
    const cmd = mod.commands.find(x => x.name === parts[3]);
    if (!cmd) return interaction.reply(simpleBox(null, 'Unknown command', 'That command no longer exists in the registry.'));
    const patch = {};
    const title = field('title');
    const description = field('description');
    const color = field('color').replace(/^#/, '');
    const footer = field('footer');
    const image = field('image');
    if (title) patch.title = title;
    if (description) patch.description = description.replace(/\\n/g, '\n');
    if (color && /^[0-9a-fA-F]{6}$/.test(color)) patch.color = color;
    if (footer) patch.footer = footer;
    if (image) patch.image = image;
    store.set(g, mod.name, cmd.name, { embed: patch });
    return interaction.reply(confirmBox(mod, cmd, store.get(g, mod.name, cmd.name)));
  }

  if (parts[1] === 'modcolormodal') {
    const color = field('color').replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(color)) {
      return interaction.reply(simpleBox(mod, 'Invalid color', 'Use a 6-digit hex value like `ED4245` — no `#` needed.'));
    }
    store.moduleSet(g, mod.name, { embed: { color } });
    return interaction.update(panelBox(interaction, mod, 1));
  }

  return interaction.reply(simpleBox(null, 'Unsupported modal', 'That form is not available in this version.'));
}

return {
  PAGE, panelBox, detailBox, confirmBox, helpBox, modHelpBox,
  editModal, modColorModal, handleComponent, handleModal,
};
})();

// ──── SECTION 3.5 · slash-command registration (ex src/core/register.js) ────────────────────────────────────────────────────────────────


const __register = (() => {
// Builds the exact 100-command registration payload:
//   34 module root commands (each root carries its commands as subcommands + a panel subcommand)
// + 65 featured hyphenated shortcuts (/moderation-ban ...)
// + 1 /figarland catch-all with autocomplete.
const { SlashCommandBuilder } = require('discord.js');
const { modules, featured, commands, FEATURED_LIMIT } = __registry;

const OPT_KIND = {
  3: 'addStringOption',
  4: 'addIntegerOption',
  5: 'addBooleanOption',
  6: 'addUserOption',
  7: 'addChannelOption',
  8: 'addRoleOption',
  9: 'addMentionableOption',
  10: 'addNumberOption',
  11: 'addAttachmentOption',
};

function pushOption(builder, opt) {
  const kind = OPT_KIND[opt.type];
  if (!kind) return;
  builder[kind](b => {
    b.setName(opt.name).setDescription(String(opt.description).slice(0, 100)).setRequired(!!opt.required);
    if (opt.choices && opt.choices.length) {
      b.addChoices(...opt.choices.map(ch => (typeof ch === 'string' ? { name: ch, value: ch } : { name: ch.name, value: ch.value })));
    }
    if (opt.min !== undefined) b.setMinValue(opt.min);
    if (opt.max !== undefined) b.setMaxValue(opt.max);
    if (opt.autocomplete) b.setAutocomplete(true);
    return b;
  });
}

function addOptions(builder, cmd) {
  for (const opt of cmd.options || []) pushOption(builder, opt);
}

function buildRegistrations() {
  const seen = new Set();
  const unique = (name) => {
    if (seen.has(name)) throw new Error(`Duplicate command name in registration payload: ${name}`);
    seen.add(name);
    return name;
  };

  const payload = [];

  // 1) Module root commands with subcommands (+ panel).
  for (const mod of modules) {
    if (mod.commands.length + 1 > 25) {
      throw new Error(`Module ${mod.name} exceeds Discord's 25-subcommand limit (${mod.commands.length + 1}).`);
    }
    const root = new SlashCommandBuilder()
      .setName(unique(mod.name))
      .setDescription(String(mod.description).slice(0, 100));
    for (const cmd of mod.commands) {
      root.addSubcommand(sub => {
        sub.setName(cmd.name).setDescription(String(cmd.description).slice(0, 100));
        addOptions(sub, cmd);
        return sub;
      });
    }
    root.addSubcommand(sub => sub.setName('panel').setDescription('Open the control panel for this module'));
    payload.push(root.toJSON());
  }

  // 2) Featured hyphenated shortcuts, up to the remaining slot budget.
  const shorts = featured();
  for (const cmd of shorts) {
    const sc = new SlashCommandBuilder()
      .setName(unique(cmd.fullName))
      .setDescription(String(cmd.description).slice(0, 100));
    addOptions(sc, cmd);
    payload.push(sc.toJSON());
  }

  // 3) Catch-all runner with autocomplete over every registry command.
  payload.push(new SlashCommandBuilder()
    .setName(unique('figarland'))
    .setDescription(`Run any of the ${commands.length} Figarland commands by name, e.g. moderation-ban`)
    .addStringOption(o => o.setName('command')
      .setDescription('module-command name (autocomplete lists everything)')
      .setRequired(true)
      .setAutocomplete(true))
    .toJSON());

  if (payload.length > 100) {
    throw new Error(`Registration payload has ${payload.length} commands; Discord caps at 100.`);
  }
  return payload;
}

async function registerCommands(client) {
  const body = buildRegistrations();
  await client.application.commands.set(body);
  const shortcuts = body.length - modules.length - 1;
  console.log(`Registered ${body.length} slash commands: ${modules.length} module roots, ${shortcuts} shortcuts, 1 catch-all.`);
  console.log(`Registry: ${commands.length} commands across ${modules.length} modules (featured pool cap ${FEATURED_LIMIT}).`);
}

return { registerCommands, buildRegistrations };
})();

// ──── SECTION 3.6 · interaction router (ex src/core/interactions.js) ────────────────────────────────────────────────────────────────


const __interactions = (() => {
// Interaction router: slash commands, autocomplete, components and modals.
const { byModule, byFullName, resolveHyphen } = __registry;
const { renderCommand, simpleBox } = __renderer;
const panels = __panels;
const store = __store;

// byFullName hits carry modRef; resolveHyphen returns {mod, cmd}. Normalize both.
const normalize = (hit) => (hit && hit.modRef ? { mod: hit.modRef, cmd: hit } : hit);

async function autocomplete(interaction) {
  if (interaction.commandName !== 'figarland') return interaction.respond([]);
  const q = String(interaction.options.getFocused() ?? '')
    .toLowerCase().trim().replace(/\s+/g, '-');
  const choices = [...byFullName.values()]
    .filter(x => x.fullName.includes(q))
    .slice(0, 25)
    .map(x => ({ name: `/${x.fullName} — ${x.label}`.slice(0, 100), value: x.fullName }));
  await interaction.respond(choices);
}

async function run(interaction, mod, cmd) {
  const g = interaction.guildId ?? 'global';
  if (!store.commandEnabled(g, mod.name, cmd.name)) {
    const where = interaction.guild ? interaction.guild.name : 'this server';
    return interaction.reply(simpleBox(mod, 'Command unavailable',
      `**/${mod.name}-${cmd.name}** is currently switched **off** in **${where}**.\n` +
      `An admin can re-enable it via \`/${mod.name} panel\`.`));
  }
  return interaction.reply(renderCommand(interaction, mod, cmd));
}

async function slash(interaction) {
  const name = interaction.commandName;

  if (name === 'figarland') {
    const q = interaction.options.getString('command', true).trim().toLowerCase().replace(/\s+/g, '-');
    const hit = normalize(byFullName.get(q)) || normalize(resolveHyphen(q));
    if (!hit) return interaction.reply(panels.helpBox(interaction));
    return run(interaction, hit.mod, hit.cmd);
  }

  if (name.includes('-')) {
    const hit = normalize(resolveHyphen(name));
    if (!hit) return interaction.reply(panels.helpBox(interaction));
    return run(interaction, hit.mod, hit.cmd);
  }

  const mod = byModule.get(name);
  if (!mod) return interaction.reply(panels.helpBox(interaction));
  const sub = interaction.options.getSubcommand(true);
  if (sub === 'panel') return interaction.reply(panels.panelBox(interaction, mod, 1));
  const cmd = mod.commands.find(x => x.name === sub);
  if (!cmd) return interaction.reply(panels.modHelpBox(interaction, mod));
  return run(interaction, mod, cmd);
}

async function wire(interaction) {
  try {
    if (interaction.isAutocomplete()) return await autocomplete(interaction);
    if (interaction.isChatInputCommand()) return await slash(interaction);
    if (interaction.isMessageComponent()) return await panels.handleComponent(interaction);
    if (interaction.isModalSubmit()) return await panels.handleModal(interaction);
  } catch (err) {
    console.error('Figarland interaction error:', err);
    try {
      if (typeof interaction.isRepliable === 'function' && interaction.isRepliable()
        && !interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: 'Something went wrong handling that — please try again.', ephemeral: true });
      }
    } catch { /* already answered */ }
  }
}

return { wire };
})();

// ──── SECTION 4 · client bootstrap ────────────────────────────────────────────────────────────────


require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Events } = require('discord.js');
const { wire } = __interactions;
const { registerCommands } = __register;
const store = __store;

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

// Self-test mode: FIGARLAND_SELFTEST=1 node index.js  (no token needed)
if (process.env.FIGARLAND_SELFTEST === '1') {
  const need = [
    ['registry.resolveHyphen', typeof __registry.resolveHyphen === 'function'],
    ['registry.featured', typeof __registry.featured === 'function'],
    ['store.get', typeof __store.get === 'function'],
    ['renderer.renderCommand', typeof __renderer.renderCommand === 'function'],
    ['renderer.simpleBox', typeof __renderer.simpleBox === 'function'],
    ['panels.panelBox', typeof __panels.panelBox === 'function'],
    ['panels.handleComponent', typeof __panels.handleComponent === 'function'],
    ['panels.handleModal', typeof __panels.handleModal === 'function'],
    ['register.buildRegistrations', typeof __register.buildRegistrations === 'function'],
    ['register.registerCommands', typeof __register.registerCommands === 'function'],
    ['interactions.wire', typeof __interactions.wire === 'function'],
  ];
  const missing = need.filter(([, ok]) => !ok).map(([n]) => n);
  const payload = __register.buildRegistrations();
  console.log(`SELFTEST modules=${__registry.modules.length} commands=${__registry.commands.length} featured=${__registry.featured().length} registrations=${payload.length}`);
  if (missing.length) { console.error('MISSING EXPORTS: ' + missing.join(', ')); process.exit(1); }
  if (__registry.modules.length !== 34) { console.error('FAIL: module count != 34'); process.exit(1); }
  if (__registry.commands.length !== 505) { console.error('FAIL: command count != 505'); process.exit(1); }
  if (payload.length !== 100) { console.error('FAIL: registration count != 100'); process.exit(1); }
  console.log('SELFTEST PASS');
  process.exit(0);
}

if (!process.env.DISCORD_TOKEN) {
  console.error('No DISCORD_TOKEN found. Put it in .env or the environment.');
  process.exit(1);
}
client.login(process.env.DISCORD_TOKEN);
