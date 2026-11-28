'use strict';
require('dotenv').config();

function required(name) {
  const v = process.env[name];
  if (!v) {
    // Do not crash at import time — index.js checks these before login.
    return undefined;
  }
  return v;
}

module.exports = {
  get token() { return required('DISCORD_TOKEN'); },
  get clientId() { return required('CLIENT_ID'); },
  embedColor: parseInt((process.env.EMBED_COLOR || '5865F2').replace('#', ''), 16) || 0x5865F2,
  errorColor: 0xED4245,
  successColor: 0x57F287,
  warnColor: 0xFEE75C,
  logLevel: (process.env.LOG_LEVEL || 'info').toLowerCase(),
  // Max messages fetched for transcripts / purge safety valves
  maxTranscriptMessages: 1000,
};
