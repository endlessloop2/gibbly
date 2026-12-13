import type { ClaudeEvent } from './claudeBridge';

/** Reacciones que entiende el webview (media/pet.js). */
export type Reaction =
  | 'think' | 'work' | 'alert'                 // persistentes hasta el siguiente evento
  | 'celebrate' | 'worried' | 'greet' | 'eat' | 'happy' | 'fixed' | 'tickle' // momentáneas
  | 'idle' | 'sleep';

export interface ReactMessage {
  type: 'react';
  reaction: Reaction;
  /** Termina el estado persistente actual (p. ej. Claude terminó su turno). */
  clear?: boolean;
  say?: string;
}

/** Herramientas con las que Claude espera una respuesta tuya. */
const ASKS_USER = new Set(['AskUserQuestion', 'ExitPlanMode']);

export interface Mapped {
  msg?: ReactMessage;
  /** Claude terminó una tarea: suma al contador. */
  taskDone?: boolean;
}

export function mapClaudeEvent(ev: ClaudeEvent): Mapped {
  switch (ev.event) {
    case 'SessionStart':
      return { msg: { type: 'react', reaction: 'greet' } };
    case 'UserPromptSubmit':
      return { msg: { type: 'react', reaction: 'think' } };
    case 'PreToolUse':
      if (ev.tool && ASKS_USER.has(ev.tool)) return { msg: { type: 'react', reaction: 'alert' } };
      return { msg: { type: 'react', reaction: 'work' } };
    case 'PostToolUse':
      // Sin error vuelve a "work" (p. ej. tras aprobar un permiso, la alerta debe desaparecer).
      return { msg: { type: 'react', reaction: ev.error ? 'worried' : 'work' } };
    case 'PostToolUseFailure':
      return { msg: { type: 'react', reaction: 'worried' } };
    case 'PermissionRequest':
    case 'Notification':
      return { msg: { type: 'react', reaction: 'alert' } };
    case 'Stop':
      return { msg: { type: 'react', reaction: 'celebrate', clear: true }, taskDone: true };
    case 'StopFailure':
      return { msg: { type: 'react', reaction: 'worried', clear: true } };
    case 'SessionEnd':
      return { msg: { type: 'react', reaction: 'idle', clear: true } };
    default:
      return {};
  }
}
