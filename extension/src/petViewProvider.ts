import * as vscode from 'vscode';
import { BRAND, id } from './brand';
import { Lang, lang, t } from './i18n';
import type { ReactMessage } from './reactions';

interface PetInfo {
  label: Record<Lang, string>;
  emoji: string;
  defaultName: string;
  food: Record<Lang, string>;
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Sprites: {
  PETS: Record<string, PetInfo>;
  ALIASES: Record<string, string>;
  DEFAULT_PET: string;
  petId(id: unknown): string;
} = require('../media/sprites.js');

export const PETS = Sprites.PETS;
/** Ids antiguos (en español) → ids actuales. */
export const PET_ALIASES = Sprites.ALIASES;
/** Normaliza un id de mascota (acepta los antiguos); si no existe, la mascota por defecto. */
export const petId = Sprites.petId;

export interface PetConfig {
  type: 'config';
  pet: string;
  lang: Lang;
  name: string;
  scale: number;
  tasks: number;
}

/**
 * Gestiona todos los webviews donde vive la mascota: la vista del Explorer
 * y las pestañas abiertas con "Abrir en pestaña". Todos reciben los mismos mensajes.
 */
export class PetViews implements vscode.WebviewViewProvider, vscode.Disposable {
  static readonly viewId = id('petView');
  private readonly webviews = new Set<vscode.Webview>();
  private view?: vscode.WebviewView;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly ctx: vscode.ExtensionContext) {}

  // ── Estado ──────────────────────────────────────────────
  get pet(): string {
    return petId(vscode.workspace.getConfiguration(BRAND.id).get<string>('pet'));
  }
  get name(): string {
    const names = this.ctx.globalState.get<Record<string, string>>('names', {});
    return names[this.pet] || PETS[this.pet].defaultName;
  }
  async setName(name: string) {
    const names = { ...this.ctx.globalState.get<Record<string, string>>('names', {}) };
    names[this.pet] = name;
    await this.ctx.globalState.update('names', names);
    this.pushConfig();
  }
  get tasks(): number {
    return this.ctx.globalState.get<number>('tasks', 0);
  }
  async addTask() {
    await this.ctx.globalState.update('tasks', this.tasks + 1);
    this.pushConfig();
  }

  config(): PetConfig {
    const scale = vscode.workspace.getConfiguration(BRAND.id).get<number>('scale', 3);
    return { type: 'config', pet: this.pet, lang: lang(), name: this.name, scale, tasks: this.tasks };
  }

  // ── Mensajes ────────────────────────────────────────────
  post(msg: ReactMessage | PetConfig | { type: string; [k: string]: unknown }) {
    for (const w of this.webviews) void w.postMessage(msg);
  }

  pushConfig() {
    this.post(this.config());
    if (this.view) this.view.description = `${this.name} · ${t().tasks(this.tasks)}`;
  }

  // ── Vista del Explorer ──────────────────────────────────
  resolveWebviewView(view: vscode.WebviewView) {
    this.view = view;
    this.attach(view.webview);
    view.onDidDispose(() => {
      this.webviews.delete(view.webview);
      this.view = undefined;
    });
    this.pushConfig();
  }

  // ── Pestaña flotante ────────────────────────────────────
  openInTab() {
    const panel = vscode.window.createWebviewPanel(id('petPanel'), BRAND.displayName, vscode.ViewColumn.Beside, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.joinPath(this.ctx.extensionUri, 'media')],
    });
    panel.iconPath = vscode.Uri.joinPath(this.ctx.extensionUri, 'media', 'icon.png');
    this.attach(panel.webview);
    panel.onDidDispose(() => this.webviews.delete(panel.webview));
  }

  private attach(webview: vscode.Webview) {
    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.ctx.extensionUri, 'media')],
    };
    webview.html = this.html(webview);
    this.webviews.add(webview);
    this.disposables.push(
      webview.onDidReceiveMessage((m) => {
        if (m?.type === 'ready') void webview.postMessage(this.config());
      }),
    );
  }

  private html(webview: vscode.Webview): string {
    const media = (f: string) => webview.asWebviewUri(vscode.Uri.joinPath(this.ctx.extensionUri, 'media', f));
    const nonce = Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
    return `<!DOCTYPE html>
<html lang="${lang()}">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link href="${media('pet.css')}" rel="stylesheet">
  <title>${BRAND.displayName}</title>
</head>
<body>
  <div id="scene">
    <div id="bubble" class="hidden"></div>
    <canvas id="pet"></canvas>
    <div id="ground"></div>
  </div>
  <script nonce="${nonce}" src="${media('sprites.js')}"></script>
  <script nonce="${nonce}" src="${media('pet.js')}"></script>
</body>
</html>`;
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
