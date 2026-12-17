// Runs on your PC (Node 18+). Waits for a "run" message from the web page, then starts CommandLineStarter.exe goonomicon.
// Usage: node listener.js --key XXXX-XXXX-XXXX-XXXX-XXXX [--exe "C:\path\CommandLineStarter.exe"]
const { webcrypto: crypto } = require('crypto');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const LOG = path.join(__dirname, 'listener.log');
const log = (t) => { const l = new Date().toLocaleString() + '  ' + t; console.log(l); try { fs.appendFileSync(LOG, l + '\n'); } catch {} };
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
// settings come from the command line, or from listener.cfg next to this file (written by install-startup.bat)
const cfg = {};
try { fs.readFileSync(path.join(__dirname, 'listener.cfg'), 'utf8').split(/\r?\n/).forEach((l) => { const i = l.indexOf('='); if (i > 0) cfg[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^"|"$/g, ''); }); } catch { /* no cfg file */ }
const KEY = (arg('key') || cfg.key || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const EXE = arg('exe') || cfg.exe || path.join(__dirname, 'CommandLineStarter.exe');
const ARGS = ['goonomicon']; // fixed here on purpose: a message can only trigger this, never choose a command
if (KEY.length !== 20) { log('Need --key (the 20-character key from the web page)'); process.exit(1); }
const enc = new TextEncoder(), dec = new TextDecoder();
const sha = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const unb64u = (t) => Uint8Array.from(Buffer.from(String(t).trim().replace(/-/g, '+').replace(/_/g, '/'), 'base64'));
(async () => {
  const hex = [...(await sha('starter/topic/' + KEY))].slice(0, 20).map((x) => x.toString(16).padStart(2, '0')).join('');
  const topic = 'starter-' + hex;
  const aes = await crypto.subtle.importKey('raw', await sha('starter/aes/' + KEY), 'AES-GCM', false, ['decrypt']);
  const open = async (text) => { try { const a = unb64u(text); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.subarray(0, 12) }, aes, a.subarray(12)))); } catch { return null; } };
  const seen = new Set(); let last = 'latest';
  const startedAt = Date.now() / 1000; // ntfy replays the newest old message on connect: anything sent before we started is ignored
  log('Listening on topic ' + topic + '. Will run: ' + EXE + ' ' + ARGS.join(' '));
  if (!fs.existsSync(EXE) && path.isAbsolute(EXE)) log('WARNING: exe not found at ' + EXE + ' (use --exe with the full path)');
  let wait = 5000; // pause before reconnecting, doubles after each quick failure (max 5 minutes)
  for (;;) {
    const began = Date.now();
    const ctl = new AbortController();
    let idle; // only give up on a connection that has gone silent (the server sends a keepalive about every 45s)
    const alive = () => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 150000); };
    try {
      alive();
      const r = await fetch('https://ntfy.envs.net/' + topic + '/json?since=' + last, { signal: ctl.signal });
      if (!r.ok) { log('ntfy.envs.net answered ' + r.status); throw new Error('http'); }
      log('connected to ntfy.envs.net');
      const rd = r.body.getReader(); let buf = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break;
        alive();
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop();
        for (const line of lines) {
          let m; try { m = JSON.parse(line); } catch { continue; }
          if (m.event !== 'message') continue;
          if (m.id) last = m.id;
          if (seen.has(m.id) || seen.has(m.message)) continue; seen.add(m.id); seen.add(m.message); // same press sent twice only runs once
          if (m.time < startedAt) { log('ignored an old message from before startup'); continue; }
          const o = await open(m.message);
          log('message received, ' + (o ? 'decrypted ok' : 'could NOT decrypt (key mismatch?)'));
          if (!o || o.k !== 'run' || Date.now() / 1000 - m.time > 60) continue;
          log('starting ' + EXE);
          // "start" makes Windows open a fresh console window for the program, like double-clicking it, and it runs from its own folder
          const p = process.platform === 'win32'
            ? spawn('cmd.exe', ['/d', '/c', 'start', '', EXE, ...ARGS], { cwd: path.dirname(EXE), detached: true, stdio: 'ignore' })
            : spawn(EXE, ARGS, { cwd: path.dirname(EXE), detached: true, stdio: 'ignore' });
          p.on('error', (e) => log('Could not start: ' + e.message));
          p.unref();
        }
      }
    } catch (e) { if (e.message !== 'http') log('connection problem: ' + (e.name === 'AbortError' ? 'connection went silent' : e.message)); }
    clearTimeout(idle);
    if (Date.now() - began > 60000) wait = 5000;
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 2, 300000);
  }
})();
