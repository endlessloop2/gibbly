// Nombre e identificadores del proyecto en un solo lugar.
// Para renombrar: cambia esto, "name"/"displayName" y los prefijos "gibbly." de package.json,
// y "name" en plugin/.claude-plugin/plugin.json y .claude-plugin/marketplace.json.
export const BRAND = {
  id: 'gibbly',
  displayName: 'Gibbly',
  /** Carpeta por defecto (dentro de ~) donde el plugin de Claude Code escribe eventos. */
  eventsDir: '.gibbly',
  /** Variable de entorno que sobrescribe esa carpeta (la misma que lee plugin/hooks/emit.js). */
  eventsDirEnv: 'GIBBLY_DIR',
} as const;

export const id = (name: string) => `${BRAND.id}.${name}`;
