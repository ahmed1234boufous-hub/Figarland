'use strict';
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

module.exports = { STRING, INTEGER, BOOLEAN, USER, CHANNEL, ROLE, MENTIONABLE, NUMBER, ATTACHMENT, o, c };
