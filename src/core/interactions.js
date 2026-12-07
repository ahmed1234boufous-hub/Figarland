'use strict';
// Interaction router: slash commands, autocomplete, components and modals.
const { byModule, byFullName, resolveHyphen } = require('./registry.js');
const { renderCommand, simpleBox } = require('./renderer.js');
const panels = require('./panels.js');
const store = require('./store.js');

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

module.exports = { wire };
