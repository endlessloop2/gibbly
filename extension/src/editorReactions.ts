import * as vscode from 'vscode';
import type { ReactMessage } from './reactions';

const SAVE_COOLDOWN = 45_000;
const DIAG_COOLDOWN = 20_000;

/**
 * Reacciones pequeñas a lo que haces en el editor, con pausas mínimas entre ellas
 * para que la mascota no resulte pesada:
 *  - al guardar → contenta (como mucho una vez cada 45 s)
 *  - aparecen errores en el archivo activo → preocupada
 *  - desaparecen todos los errores → "¡Arreglado!"
 */
export function registerEditorReactions(post: (m: ReactMessage) => void, enabled: () => boolean): vscode.Disposable {
  let lastSave = 0;
  let lastDiag = 0;
  let prevErrors = new Map<string, number>();

  const errorsIn = (uri: vscode.Uri) =>
    vscode.languages.getDiagnostics(uri).filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;

  return vscode.Disposable.from(
    vscode.workspace.onDidSaveTextDocument(() => {
      if (!enabled()) return;
      const now = Date.now();
      if (now - lastSave < SAVE_COOLDOWN) return;
      lastSave = now;
      post({ type: 'react', reaction: 'happy' });
    }),
    vscode.languages.onDidChangeDiagnostics((e) => {
      if (!enabled()) return;
      const active = vscode.window.activeTextEditor?.document.uri;
      if (!active || !e.uris.some((u) => u.toString() === active.toString())) return;
      const key = active.toString();
      const now = errorsIn(active);
      const before = prevErrors.get(key) ?? 0;
      prevErrors.set(key, now);
      if (prevErrors.size > 200) prevErrors = new Map([[key, now]]);
      if (Date.now() - lastDiag < DIAG_COOLDOWN) return;
      if (before === 0 && now > 0) {
        lastDiag = Date.now();
        post({ type: 'react', reaction: 'worried' });
      } else if (before > 0 && now === 0) {
        lastDiag = Date.now();
        post({ type: 'react', reaction: 'fixed' });
      }
    }),
  );
}
