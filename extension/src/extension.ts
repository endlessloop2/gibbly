import * as vscode from 'vscode';
import { BRAND, id } from './brand';
import { belongsToWorkspace, ClaudeBridge, ClaudeEvent, resolveEventsPath } from './claudeBridge';
import { registerEditorReactions } from './editorReactions';
import { lang, t } from './i18n';
import { PET_ALIASES, PETS, PetViews } from './petViewProvider';
import { mapClaudeEvent, Reaction } from './reactions';

const cfg = () => vscode.workspace.getConfiguration(BRAND.id);

/** Pasa los ids antiguos (gibon, mono, capibara, salchicha) a los nuevos en ajustes y nombres guardados. */
async function migrateLegacyIds(ctx: vscode.ExtensionContext) {
  const info = cfg().inspect<string>('pet');
  const targets: [string | undefined, vscode.ConfigurationTarget][] = [
    [info?.globalValue, vscode.ConfigurationTarget.Global],
    [info?.workspaceValue, vscode.ConfigurationTarget.Workspace],
  ];
  for (const [value, target] of targets) {
    if (value && PET_ALIASES[value]) await cfg().update('pet', PET_ALIASES[value], target);
  }
  const names = ctx.globalState.get<Record<string, string>>('names', {});
  if (Object.keys(names).some((k) => PET_ALIASES[k])) {
    const migrated: Record<string, string> = {};
    for (const [k, v] of Object.entries(names)) {
      const newKey = PET_ALIASES[k] || k;
      if (!PET_ALIASES[k] || !(newKey in names)) migrated[newKey] = v; // si ya hay nombre con el id nuevo, gana ese
    }
    await ctx.globalState.update('names', migrated);
  }
}

export function activate(ctx: vscode.ExtensionContext) {
  void migrateLegacyIds(ctx).catch(() => undefined);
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
      const pet = ev.pet ? PET_ALIASES[ev.pet] || ev.pet : undefined;
      if (pet && PETS[pet]) void cfg().update('pet', pet, vscode.ConfigurationTarget.Global);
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
    const l = lang();
    const items = Object.entries(PETS).map(([petId, p]) => ({
      label: `${p.emoji} ${p.label[l]}`,
      description: petId === views.pet ? t().current : undefined,
      petId,
    }));
    const pick = await vscode.window.showQuickPick(items, { placeHolder: t().pickPet });
    if (pick) await cfg().update('pet', pick.petId, vscode.ConfigurationTarget.Global);
  });

  command('rename', async () => {
    const pet = PETS[views.pet];
    const name = await vscode.window.showInputBox({
      prompt: t().renamePrompt(`${pet.emoji} ${pet.label[lang()]}`),
      value: views.name,
      validateInput: (v) => (v.trim().length > 20 ? t().maxLength : undefined),
    });
    if (name !== undefined) await views.setName(name.trim());
  });

  command('feed', () => views.post({ type: 'react', reaction: 'eat' }));

  command('tickle', () => views.post({ type: 'react', reaction: 'tickle' }));

  command('openInTab', () => views.openInTab());

  command('show', () => vscode.commands.executeCommand(`${PetViews.viewId}.focus`));

  command('testReactions', async () => {
    const label = t().testSteps;
    const steps: [Reaction, string][] = [
      ['greet', 'SessionStart'],
      ['think', 'UserPromptSubmit'],
      ['work', 'PreToolUse'],
      ['worried', 'PostToolUseFailure'],
      ['alert', 'PermissionRequest'],
      ['work', 'PostToolUse'],
      ['celebrate', 'Stop'],
      ['eat', label.feed],
      ['tickle', label.tickle],
      ['sleep', label.idle],
      ['greet', label.wake],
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
