import * as vscode from 'vscode';
import { BRAND } from './brand';

export type Lang = 'en' | 'es';

/**
 * Idioma de la mascota y de los mensajes de la extensión.
 * El ajuste `gibbly.language` manda; en "auto" se sigue el idioma de VS Code.
 * (Los títulos de comandos y ajustes los traduce VS Code con package.nls.*.json.)
 */
export function lang(): Lang {
  const setting = vscode.workspace.getConfiguration(BRAND.id).get<string>('language', 'auto');
  if (setting === 'en' || setting === 'es') return setting;
  return vscode.env.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

const en = {
  current: 'current',
  pickPet: 'Pick your pet',
  renamePrompt: (pet: string) => `New name for ${pet}`,
  maxLength: 'At most 20 characters',
  tasks: (n: number) => (n === 1 ? '1 task' : `${n} tasks`),
  testSteps: { feed: 'Feed', tickle: 'Tickle', idle: '5 min of inactivity', wake: 'wake up' },
};

const es: typeof en = {
  current: 'actual',
  pickPet: 'Elige tu mascota',
  renamePrompt: (pet: string) => `Nuevo nombre para ${pet}`,
  maxLength: 'Máximo 20 caracteres',
  tasks: (n: number) => (n === 1 ? '1 tarea' : `${n} tareas`),
  testSteps: { feed: 'Dar de comer', tickle: 'Hacer cosquillas', idle: '5 min sin actividad', wake: 'despertar' },
};

const STRINGS: Record<Lang, typeof en> = { en, es };

/** Textos en el idioma actual. */
export function t(): typeof en {
  return STRINGS[lang()];
}
