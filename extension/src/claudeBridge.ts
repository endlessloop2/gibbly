import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { BRAND } from './brand';

/** Una línea de events.jsonl, tal como la escribe plugin/hooks/emit.js. */
export interface ClaudeEvent {
  ts: number;
  event: string;
  tool?: string;
  cwd?: string;
  session?: string;
  error?: boolean;
  kind?: string;
  pet?: string;
}

export function resolveEventsPath(configured: string): string {
  if (configured.trim()) {
    const p = configured.trim();
    return p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p;
  }
  const dir = process.env[BRAND.eventsDirEnv] || path.join(os.homedir(), BRAND.eventsDir);
  return path.join(dir, 'events.jsonl');
}

/**
 * Sigue el final de events.jsonl (como `tail -f`) y emite cada evento nuevo.
 * Usa fs.watchFile (sondeo de stat), que funciona aunque el archivo aún no exista
 * y es fiable en WSL y en sistemas de archivos remotos.
 */
export class ClaudeBridge implements vscode.Disposable {
  private offset = 0;
  private skipUpTo = 0;
  private lastTs = 0;
  private readonly listener: (cur: fs.Stats) => void;

  constructor(private readonly file: string, private readonly onEvent: (e: ClaudeEvent) => void) {
    // Empezamos al final: no reproducimos eventos antiguos.
    try {
      this.offset = fs.statSync(file).size;
    } catch {
      this.offset = 0;
    }
    this.listener = (cur) => this.read(cur.size);
    fs.watchFile(file, { interval: 300, persistent: false }, this.listener);
  }

  private read(size: number) {
    if (size < this.offset) {
      // emit.js recortó el archivo: lo releemos entero, saltando lo ya visto.
      this.offset = 0;
      this.skipUpTo = this.lastTs;
    }
    if (size <= this.offset) return;

    let buf: Buffer;
    try {
      const fd = fs.openSync(this.file, 'r');
      try {
        buf = Buffer.alloc(size - this.offset);
        fs.readSync(fd, buf, 0, buf.length, this.offset);
      } finally {
        fs.closeSync(fd);
      }
    } catch {
      return;
    }
    // Solo procesamos líneas completas; el resto se lee en la próxima vuelta.
    const end = buf.lastIndexOf(0x0a);
    if (end < 0) return;
    this.offset += end + 1;

    for (const line of buf.subarray(0, end).toString('utf8').split('\n')) {
      if (!line.trim()) continue;
      let ev: ClaudeEvent;
      try {
        ev = JSON.parse(line);
      } catch {
        continue;
      }
      if (typeof ev.ts !== 'number' || typeof ev.event !== 'string') continue;
      if (this.skipUpTo && ev.ts <= this.skipUpTo) continue;
      this.lastTs = Math.max(this.lastTs, ev.ts);
      try {
        this.onEvent(ev);
      } catch (err) {
        console.error('[gibbly] error procesando evento', err);
      }
    }
    this.skipUpTo = 0;
  }

  dispose() {
    fs.unwatchFile(this.file, this.listener);
  }
}

function isWithin(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** ¿El cwd de la sesión de Claude pertenece a este workspace (o lo contiene)? */
export function belongsToWorkspace(cwd: string | undefined): boolean {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders?.length || !cwd) return true;
  return folders.some((f) => isWithin(cwd, f.uri.fsPath) || isWithin(f.uri.fsPath, cwd));
}
