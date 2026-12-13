#!/usr/bin/env node
// Gibbly: puente Claude Code → mascota.
// Lee el JSON del hook por stdin y añade UNA línea a events.jsonl.
// Solo guarda metadatos (evento, herramienta, cwd), nunca el contenido de prompts ni archivos.
// Nunca falla: cualquier error se ignora y sale con código 0 para no bloquear a Claude.
//
// Uso manual:  node emit.js select <gibbon|monkey|punch|reggie|capybara|dachshund>
//               (también acepta los nombres en español: gibon, mono, capibara, salchicha)
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const MAX_BYTES = 256 * 1024;
const PETS = ['gibbon', 'monkey', 'punch', 'reggie', 'capybara', 'dachshund'];
const ALIASES = { gibon: 'gibbon', mono: 'monkey', capibara: 'capybara', salchicha: 'dachshund' };

function eventsFile() {
  const dir = process.env.GIBBLY_DIR || path.join(os.homedir(), '.gibbly');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'events.jsonl');
}

function append(record) {
  const file = eventsFile();
  try {
    if (fs.statSync(file).size > MAX_BYTES) {
      // Conserva solo las últimas líneas para que el archivo no crezca sin límite.
      const tail = fs.readFileSync(file, 'utf8').split('\n').slice(-50).join('\n');
      fs.writeFileSync(file, tail);
    }
  } catch { /* el archivo aún no existe */ }
  fs.appendFileSync(file, JSON.stringify(record) + '\n');
}

function looksLikeError(resp) {
  if (!resp || typeof resp !== 'object') return false;
  return resp.is_error === true || resp.success === false || resp.interrupted === true;
}

function fromHook(input) {
  const event = input.hook_event_name || 'Unknown';
  const record = {
    ts: Date.now(),
    event,
    tool: input.tool_name || undefined,
    cwd: input.cwd || process.cwd(),
    session: input.session_id ? String(input.session_id).slice(0, 8) : undefined,
  };
  if (event === 'PostToolUse' && looksLikeError(input.tool_response)) record.error = true;
  if (event === 'Notification' && input.notification_type) record.kind = String(input.notification_type);
  return record;
}

function readStdin(timeoutMs) {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve('');
    let data = '';
    const timer = setTimeout(() => resolve(data), timeoutMs);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => { data += c; });
    process.stdin.on('end', () => { clearTimeout(timer); resolve(data); });
    process.stdin.on('error', () => { clearTimeout(timer); resolve(data); });
  });
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'select') {
    const key = String(arg || '').toLowerCase().trim();
    const pet = ALIASES[key] || key;
    if (!PETS.includes(pet)) {
      console.log(`Unknown pet "${arg || ''}". Options: ${PETS.join(', ')}`);
      return;
    }
    append({ ts: Date.now(), event: 'select', pet, cwd: process.cwd() });
    console.log(`Pet switched to: ${pet}`);
    return;
  }
  const raw = await readStdin(2000);
  let input = {};
  try { input = raw ? JSON.parse(raw) : {}; } catch { return; }
  append(fromHook(input));
}

main().catch(() => {}).finally(() => process.exit(0));
