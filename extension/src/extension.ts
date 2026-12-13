import * as vscode from 'vscode';
import { BRAND, id } from './brand';
import { belongsToWorkspace, ClaudeBridge, ClaudeEvent, resolveEventsPath } from './claudeBridge';
import { registerEditorReactions } from './editorReactions';
import { PETS, PetViews } from './petViewProvider';
import { mapClaudeEvent, Reaction } from './reactions';

const cfg = () => vscode.workspace.getConfiguration(BRAND.id);

export function activate(ctx: vscode.ExtensionContext) {
  const views = new PetViews(ctx);
  ctx.subscriptions.push(
    views,
    vscode.window.registerWebviewViewProvider(PetViews.viewId, views, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
  );

  // ── Puente con Claude Code ──────────────────────────────
  let bridge: ClaudeBridge | undefined;
  const onClaudeEvent = (ev: ClaudeEvent) => {
    if (ev.event === 'select') {
      if (ev.pet && PETS[ev.pet]) void cfg().update('pet', ev.pet, vscode.ConfigurationTarget.Global);
      return;
    }
    if (cfg().get<boolean>('onlyThisWorkspace', true) && !belongsToWorkspace(ev.cwd)) return;
    const { msg, taskDone } = mapClaudeEvent(ev);
    if (msg) views.post(msg);
    if (taskDone) void views.addTask();
  };
  const restartBridge = () => {
    bridge?.dispose();
    bridge = undefined;
    if (cfg().get<boolean>('reactToClaude', true)) {
      bridge = new ClaudeBridge(resolveEventsPath(cfg().get<string>('eventsPath', '')), onClaudeEvent);
    }
  };
  restartBridge();
  ctx.subscriptions.push({ dispose: () => bridge?.dispose() });

  // ── Editor ──────────────────────────────────────────────
  ctx.subscriptions.push(
    registerEditorReactions((m) => views.post(m), () => cfg().get<boolean>('reactToEditor', true)),
  );

  // ── Configuración ───────────────────────────────────────
  ctx.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration(BRAND.id)) return;
      if (e.affectsConfiguration(id('reactToClaude')) || e.affectsConfiguration(id('eventsPath'))) restartBridge();
      if (e.affectsConfiguration(id('pet'))) {
        views.pushConfig();
        views.post({ type: 'react', reaction: 'greet' });
      } else {
        views.pushConfig();
      }
    }),
  );

  // ── Comandos ────────────────────────────────────────────
  const command = (name: string, fn: () => unknown) =>
    ctx.subscriptions.push(vscode.commands.registerCommand(id(name), fn));

  command('selectPet', async () => {
    const items = Object.entries(PETS).map(([petId, p]) => ({
      label: `${p.emoji} ${p.label}`,
      description: petId === views.pet ? 'actual' : undefined,
      petId,
    }));
    const pick = await vscode.window.showQuickPick(items, { placeHolder: 'Elige tu mascota' });
    if (pick) await cfg().update('pet', pick.petId, vscode.ConfigurationTarget.Global);
  });

  command('rename', async () => {
    const name = await vscode.window.showInputBox({
      prompt: `Nuevo nombre para tu ${PETS[views.pet].label.toLowerCase()}`,
      value: views.name,
      validateInput: (v) => (v.trim().length > 20 ? 'Máximo 20 caracteres' : undefined),
    });
    if (name !== undefined) await views.setName(name.trim());
  });

  command('feed', () => views.post({ type: 'react', reaction: 'eat' }));

  command('tickle', () => views.post({ type: 'react', reaction: 'tickle' }));

  command('openInTab', () => views.openInTab());

  command('show', () => vscode.commands.executeCommand(`${PetViews.viewId}.focus`));

  command('testReactions', async () => {
    const steps: [Reaction, string][] = [
      ['greet', 'SessionStart'],
      ['think', 'UserPromptSubmit'],
      ['work', 'PreToolUse'],
      ['worried', 'PostToolUseFailure'],
      ['alert', 'PermissionRequest'],
      ['work', 'PostToolUse'],
      ['celebrate', 'Stop'],
      ['eat', 'Dar de comer'],
      ['tickle', 'Hacer cosquillas'],
      ['sleep', '5 min sin actividad'],
      ['greet', 'despertar'],
    ];
    await vscode.commands.executeCommand(`${PetViews.viewId}.focus`);
    for (const [reaction, label] of steps) {
      vscode.window.setStatusBarMessage(`${BRAND.displayName}: ${label} → ${reaction}`, 3200);
      views.post({ type: 'react', reaction, clear: reaction === 'celebrate' });
      await new Promise((r) => setTimeout(r, 3500));
    }
    views.post({ type: 'react', reaction: 'idle', clear: true });
  });
}

export function deactivate() {}
