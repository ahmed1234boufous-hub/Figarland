'use strict';
// Builds the exact 100-command registration payload:
//   34 module root commands (each root carries its commands as subcommands + a panel subcommand)
// + 65 featured hyphenated shortcuts (/moderation-ban ...)
// + 1 /figarland catch-all with autocomplete.
const { SlashCommandBuilder } = require('discord.js');
const { modules, featured, commands, FEATURED_LIMIT } = require('./registry.js');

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
        sub.setName(unique(cmd.name)).setDescription(String(cmd.description).slice(0, 100));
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

module.exports = { registerCommands, buildRegistrations };
