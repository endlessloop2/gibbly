# Gibbly

[English](README.md) · **Español**

Un gibón pixel art (o el compañero que elijas) que vive en VS Code y en Antigravity y reacciona a lo que hace Claude Code: piensa cuando le escribes, teclea cuando Claude edita, se preocupa si algo falla, te avisa cuando Claude necesita permiso y celebra cuando termina.

Gibbly habla español e inglés. Sigue el idioma de VS Code, o puedes elegirlo con el ajuste `gibbly.language`.

![Las mascotas de Gibbly reaccionando a una sesión de Claude Code](docs/demo.gif)

## Mascotas

![Las seis mascotas](docs/pets.png)

| Mascota | Descripción | Comida |
|---|---|---|
| 🧸 Gibón dorado (por defecto) | Inspirado en un peluche: cara gris, mechón blanco, brazos larguísimos y las manos juntas por delante. Camina con los brazos en alto y celebra cantando | higo |
| 🐒 Mono morado | Estilo asistente de escritorio de los 2000; diseño original | plátano |
| 🐵 Punch | Macaco japonés bebé | plátano |
| 🦭 Reggie | León marino con la lengua afuera; ladra y aplaude con las aletas | pescado |
| 🍊 Capibara | Muy zen; celebra con una mandarina en la cabeza | pastito |
| 🐕 Perro salchicha | Mueve la cola, levanta la oreja cuando te llaman | hueso |

## Cómo funciona

```
Claude Code ──hook──▶ plugin/hooks/emit.js ──▶ ~/.gibbly/events.jsonl ──▶ extensión ──▶ mascota animada
```

1. **El plugin de Claude Code** (`plugin/`) registra hooks. En cada evento, `emit.js` añade una línea JSON a `~/.gibbly/events.jsonl`. Solo guarda metadatos (evento, herramienta, carpeta), nunca el texto de tus prompts ni de tus archivos.
2. **La extensión** (`extension/`) sigue ese archivo y le pasa cada evento a la mascota, que cambia de animación.

| Evento de Claude Code | Reacción |
|---|---|
| `SessionStart` | saluda |
| `UserPromptSubmit` | piensa (globo `…`) |
| `PreToolUse` / `PostToolUse` | teclea en su portátil |
| `PostToolUseFailure`, `StopFailure` o herramienta con error | se preocupa |
| `PermissionRequest`, `Notification`, `AskUserQuestion` | te avisa con `!` |
| `Stop` | celebra y suma una tarea al contador |
| 5 min sin actividad | se duerme (`zzZ`) |

Sin el plugin la mascota también funciona: pasea, duerme, se alegra al guardar y se preocupa si aparecen errores en el archivo activo.

## Instalación

### 1. Extensión en VS Code

Gibbly todavía no está en el VS Code Marketplace ni en Open VSX, así que por ahora hay que generar el `.vsix` desde el código (necesitas Node.js 20+):

```bash
git clone https://github.com/endlessloop2/gibbly.git
cd gibbly/extension
npm install
npm run package                        # genera extension/gibbly.vsix
code --install-extension gibbly.vsix --force
```

Abre el Explorer: abajo aparece la sección **Gibbly**. Puedes arrastrarla al panel inferior o a la barra lateral secundaria.

### 2. Extensión en Antigravity

Antigravity es un fork de VS Code, así que usa el mismo `.vsix`: abre Extensions, pulsa `…`, elige **Install from VSIX…** y selecciona `extension/gibbly.vsix`.

> **WSL:** la extensión corre del lado del workspace (`extensionKind: workspace`). Si Claude Code corre en WSL, el editor tiene que estar conectado a WSL para que ambos vean el mismo `~/.gibbly`. Si no es posible, apunta los dos a la misma ruta con la variable de entorno `GIBBLY_DIR` (plugin) y el ajuste `gibbly.eventsPath` (extensión).

### 3. Plugin de Claude Code

Dentro de Claude Code (2.1.275 o posterior):

```
/plugin install gibbly --marketplace endlessloop2/gibbly
```

En versiones anteriores, primero agrega el marketplace:

```
/plugin marketplace add endlessloop2/gibbly
/plugin install gibbly@gibbly
```

O desde la terminal:

```bash
claude plugin marketplace add endlessloop2/gibbly
claude plugin install gibbly@gibbly
```

Los hooks se cargan al iniciar una sesión nueva de Claude Code.

## Uso

Los comandos están en la paleta (`Ctrl+Shift+P`) y en los iconos de la vista. Aparecen en el idioma de VS Code; estos son sus nombres en español:

| Comando | Qué hace |
|---|---|
| **Gibbly: Elegir mascota** | Cambia entre gibón, mono, Punch, Reggie, capibara y salchicha |
| **Gibbly: Renombrar mascota** | Le pone nombre (cada mascota guarda el suyo) |
| **Gibbly: Dar de comer** | Higo, plátano, pescado, pastito o hueso, según la mascota |
| **Gibbly: Hacer cosquillas** | Le hace cosquillas con una pluma (icono 😊 de la vista) |
| **Gibbly: Probar reacciones** | Recorre todas las animaciones; útil para probar sin Claude |
| **Gibbly: Abrir en pestaña** | Muestra la mascota en una pestaña del editor |

Si haces clic sobre la mascota, salta y te dice algo. Si está dormida, se despierta.

**Cosquillas:** frota el ratón de un lado a otro sobre la mascota, o usa el botón 😊. Se ríe con los ojos apretados `> <` y se abraza la barriga; si es un cuadrúpedo, patalea. Cuantas más cosquillas seguidas le hagas, más fuerte se ríe. A la quinta en pocos segundos se escapa corriendo al otro lado del panel. Mientras Claude está trabajando no huye, solo se ríe.

Desde Claude Code también puedes cambiar de mascota con `/gibbly:mascota reggie` (en inglés: `/gibbly:pet reggie`).

### Ajustes

| Ajuste | Por defecto | Descripción |
|---|---|---|
| `gibbly.pet` | `gibbon` | Mascota: `gibbon` (gibón), `monkey` (mono), `punch`, `reggie`, `capybara` (capibara) o `dachshund` (salchicha). Los ids antiguos en español siguen funcionando |
| `gibbly.language` | `auto` | Idioma de los globos y mensajes: `auto` (el de VS Code), `en` o `es` |
| `gibbly.scale` | `3` | Tamaño de cada píxel (2 a 5) |
| `gibbly.reactToClaude` | `true` | Reaccionar a los eventos de Claude Code |
| `gibbly.onlyThisWorkspace` | `true` | Ignorar sesiones de Claude de otras carpetas |
| `gibbly.reactToEditor` | `true` | Reaccionar al guardar y a los errores |
| `gibbly.eventsPath` | `""` | Ruta alternativa de `events.jsonl` |

## Desarrollo

```
gibbly/
├── .claude-plugin/marketplace.json   marketplace del plugin
├── docs/                             imágenes del README (generadas)
├── plugin/                           plugin de Claude Code
│   ├── hooks/hooks.json              eventos → emit.js (Stop síncrono; el resto async)
│   ├── hooks/emit.js                 escribe events.jsonl, sin dependencias
│   ├── commands/pet.md               /gibbly:pet (inglés)
│   └── commands/mascota.md           /gibbly:mascota
└── extension/                        extensión VS Code / Antigravity
    ├── package.nls.json              títulos de comandos y ajustes en inglés (package.nls.es.json: español)
    ├── src/extension.ts              activación, comandos y ajustes
    ├── src/i18n.ts                   mensajes de la extensión en inglés y español
    ├── src/claudeBridge.ts           sigue events.jsonl (tail) y filtra por workspace
    ├── src/reactions.ts              evento de Claude → reacción
    ├── src/editorReactions.ts        guardar / errores
    ├── src/petViewProvider.ts        webviews (vista + pestañas)
    ├── media/sprites.js              dibujo pixel art de las 6 mascotas + sus frases en los dos idiomas
    ├── media/pet.js                  máquina de estados, paseo y globos
    └── scripts/preview.js            hojas de sprites en PNG, iconos e imágenes del README
```

```bash
cd extension
npm run watch                 # recompila al guardar; F5 en VS Code abre una ventana de prueba
npm run preview               # PNGs de todas las mascotas y estados en extension/preview/
node scripts/preview.js preview --scale 6 --pets gibbon --states idle,celebrate   # zoom
npm run icon                  # regenera los iconos de la extensión (128 px) y del plugin (512 px)
npm run docs                  # regenera docs/pets.png y docs/demo.gif
npm run package               # typecheck + build + .vsix
```

Probar el hook sin Claude:

```bash
echo '{"hook_event_name":"Stop","cwd":"'"$PWD"'"}' | node plugin/hooks/emit.js
tail -1 ~/.gibbly/events.jsonl
```

### Añadir una mascota

1. En `media/sprites.js`, escribe la función de dibujo (o reutiliza `drawPrimate` con otra paleta) y añade la mascota a `PETS` con su nombre, comida y frases, cada uno en inglés (`en`) y español (`es`).
2. Agrega su id al `enum` de `gibbly.pet` en `extension/package.json`, con su descripción en `package.nls.json` y `package.nls.es.json`. Agrégalo también a `PETS` en `plugin/hooks/emit.js`.
3. Revísala con `npm run preview`.

### Renombrar el proyecto

El nombre aparece en estos sitios:

- `extension/src/brand.ts`: id, nombre visible, carpeta de eventos y variable de entorno.
- `extension/package.json`: `name`, `displayName` y el prefijo `gibbly.` de comandos, vista y ajustes.
- `plugin/.claude-plugin/plugin.json` y `.claude-plugin/marketplace.json`: el campo `name`.
- `plugin/hooks/emit.js`: la carpeta `.gibbly` y la variable `GIBBLY_DIR`.

Si lo renombras, evita "Claude" en el nombre, porque es una marca de Anthropic.

## Licencia

[MIT](LICENSE) © 2026 endlessloop2
