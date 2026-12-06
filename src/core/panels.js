'use strict';
// Per-module control panels: manage every command (toggle, edit embed, test, reset)
// plus module-wide settings. Stored per guild in src/core/store.js.
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const store = require('./store.js');
const { modules } = require('./registry.js');
const { renderCommand, simpleBox, accentColor, text, sep, base, EPHEMERAL_V2 } = require('./renderer.js');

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

module.exports = {
  PAGE, panelBox, detailBox, confirmBox, helpBox, modHelpBox,
  editModal, modColorModal, handleComponent, handleModal,
};
