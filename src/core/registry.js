'use strict';
// Central registry: merges all module data parts and builds lookup tables.
const modules = [
  ...require('./data/part1.js'),
  ...require('./data/part2.js'),
  ...require('./data/part3.js'),
  ...require('./data/part4.js'),
  ...require('./data/part5.js'),
  ...require('./data/part6.js'),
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

module.exports = { modules, commands, byModule, byFullName, resolveHyphen, featured, FEATURED_LIMIT };
