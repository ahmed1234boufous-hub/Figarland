'use strict';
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

module.exports = { get, set, clear, moduleGet, moduleSet, commandEnabled, resetModule, flush };
