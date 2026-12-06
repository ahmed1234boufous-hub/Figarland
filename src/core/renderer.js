'use strict';
// Rendering engine: every command response is a Components V2 container.
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const store = require('./store.js');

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

module.exports = { renderCommand, simpleBox, accentColor, toHex, text, sep, base, fill, footerFor, V2, EPHEMERAL_V2 };
