# Gibbly

**English** · [Español](README.es.md)

A pixel-art gibbon (or the companion you pick) that lives in VS Code and Antigravity and reacts to what Claude Code is doing. It thinks when you send a prompt and types while Claude edits. It worries when something fails, waves when Claude needs your permission and celebrates when the task is done.

![Gibbly pets reacting to a Claude Code session](docs/demo.gif)

It works on its own too. Without Claude Code it wanders around, naps, eats and reacts to your saves and errors.

Gibbly speaks English and Spanish. It follows VS Code's display language, or you can pick one with the `gibbly.language` setting.

## Pets

![The six pets](docs/pets.png)

| Pet | Setting value | What it's like | Food |
|---|---|---|---|
| 🧸 Golden gibbon (default) | `gibbon` | Inspired by a plush toy: grey face, white tuft, very long arms and hands clasped in front. Walks with its arms up and sings when it celebrates | fig |
| 🐒 Purple monkey | `monkey` | Early-2000s desktop-assistant vibes; original design | banana |
| 🐵 Punch | `punch` | Baby Japanese macaque | banana |
| 🦭 Reggie | `reggie` | Sea lion with its tongue out; barks and claps its flippers | fish |
| 🍊 Capybara | `capybara` | Very zen; celebrates with a tangerine on its head | grass |
| 🐕 Dachshund | `dachshund` | Wags its tail and perks up an ear when you're needed | bone |

## How it works

```
Claude Code ──hook──▶ plugin/hooks/emit.js ──▶ ~/.gibbly/events.jsonl ──▶ extension ──▶ animated pet
```

Gibbly has two parts:

1. **The Claude Code plugin** (`plugin/`) registers hooks. On every event, `emit.js` appends one JSON line to `~/.gibbly/events.jsonl`.
2. **The VS Code extension** (`extension/`) follows that file and passes each event to the pet, which switches animation.

| Claude Code event | The pet… |
|---|---|
| `SessionStart` | says hi |
| `UserPromptSubmit` | thinks (`…` bubble) |
| `PreToolUse` / `PostToolUse` | types on its laptop |
| `PostToolUseFailure`, `StopFailure` or a tool error | worries |
| `PermissionRequest`, `Notification`, `AskUserQuestion` | waves at you with a `!` |
| `Stop` | celebrates and adds one to its task counter |
| 5 minutes of inactivity | falls asleep (`zzZ`) |

You don't need the plugin to use the pet. Without it, the pet still wanders, sleeps, cheers when you save and worries when errors show up in the active file. It just doesn't react to Claude.

### Privacy

The plugin only records metadata: the event name, the tool name, the working folder and a short session id. It never stores your prompts or file contents. The file stays on your machine, is trimmed when it grows past 256 KB, and nothing is sent over the network.

## Installation

### 1. Extension in VS Code

Gibbly isn't on the VS Code Marketplace or Open VSX yet, so for now build the `.vsix` from source (needs Node.js 20+):

```bash
git clone https://github.com/endlessloop2/gibbly.git
cd gibbly/extension
npm install
npm run package                        # creates extension/gibbly.vsix
code --install-extension gibbly.vsix --force
```

Open the Explorer: a **Gibbly** section appears at the bottom. You can drag it to the bottom panel or to the secondary sidebar.

### 2. Extension in Antigravity

Antigravity is a VS Code fork, so it uses the same `.vsix`. Open Extensions, click `…`, choose **Install from VSIX…** and select `extension/gibbly.vsix`.

> **WSL:** the extension runs on the workspace side (`extensionKind: workspace`). If Claude Code runs in WSL, the editor has to be connected to WSL so both see the same `~/.gibbly`. If that isn't possible, point both at the same path with the `GIBBLY_DIR` environment variable (plugin) and the `gibbly.eventsPath` setting (extension).

### 3. Claude Code plugin

Inside Claude Code (2.1.275 or later):

```
/plugin install gibbly --marketplace endlessloop2/gibbly
```

On older versions, add the marketplace first:

```
/plugin marketplace add endlessloop2/gibbly
/plugin install gibbly@gibbly
```

Or from the terminal:

```bash
claude plugin marketplace add endlessloop2/gibbly
claude plugin install gibbly@gibbly
```

The hooks load when you start a new Claude Code session. The plugin works with Claude Code anywhere it runs: the terminal, VS Code or Antigravity.

## Usage

The commands are in the Command Palette (`Ctrl+Shift+P`) and on the view's toolbar:

| Command | What it does |
|---|---|
| **Gibbly: Choose Pet** | Pick a pet: gibbon, monkey, Punch, Reggie, capybara or dachshund |
| **Gibbly: Rename Pet** | Give it a name (each pet keeps its own) |
| **Gibbly: Feed** | Feed it a fig, banana, fish, grass or a bone, depending on the pet |
| **Gibbly: Tickle** | Tickle it with a feather (😊 icon on the view) |
| **Gibbly: Try All Reactions** | Plays every animation; handy for trying it without Claude |
| **Gibbly: Open in Tab** | Shows the pet in an editor tab |

Click the pet and it hops and says something. If it's asleep, it wakes up.

**Tickling:** rub the mouse back and forth over the pet, or press the 😊 button.
- It laughs with squeezed eyes `> <` and hugs its belly. The four-legged pets kick their legs instead.
- The more tickles in a row, the harder it laughs.
- On the fifth tickle within a few seconds, it runs off to the other side of the panel. While Claude is working it only laughs and stays put.

You can also switch pets from Claude Code with `/gibbly:pet reggie` (or, in Spanish, `/gibbly:mascota reggie`).

### Settings

| Setting | Default | Description |
|---|---|---|
| `gibbly.pet` | `gibbon` | Pet: `gibbon`, `monkey`, `punch`, `reggie`, `capybara` or `dachshund` |
| `gibbly.language` | `auto` | Language of the speech bubbles and messages: `auto` (follows VS Code), `en` or `es` |
| `gibbly.scale` | `3` | Pixel size (2 to 5) |
| `gibbly.reactToClaude` | `true` | React to Claude Code events |
| `gibbly.onlyThisWorkspace` | `true` | Ignore Claude sessions from other folders |
| `gibbly.reactToEditor` | `true` | React to saves and errors |
| `gibbly.eventsPath` | `""` | Custom path to `events.jsonl` |

## Development

```
gibbly/
├── .claude-plugin/marketplace.json   plugin marketplace
├── docs/                             README images (generated)
├── plugin/                           Claude Code plugin
│   ├── hooks/hooks.json              events → emit.js (Stop is synchronous; the rest async)
│   ├── hooks/emit.js                 writes events.jsonl, no dependencies
│   ├── commands/pet.md               /gibbly:pet
│   └── commands/mascota.md           /gibbly:mascota (Spanish)
└── extension/                        VS Code / Antigravity extension
    ├── package.nls.json              command and setting titles in English (package.nls.es.json: Spanish)
    ├── src/extension.ts              activation, commands and settings
    ├── src/i18n.ts                   extension messages in English and Spanish
    ├── src/claudeBridge.ts           tails events.jsonl and filters by workspace
    ├── src/reactions.ts              Claude event → reaction
    ├── src/editorReactions.ts        saves / errors
    ├── src/petViewProvider.ts        webviews (view + tabs)
    ├── media/sprites.js              pixel art for the 6 pets + their phrases in both languages
    ├── media/pet.js                  state machine, walking and bubbles
    └── scripts/preview.js            PNG sprite sheets, icons and README images
```

```bash
cd extension
npm run watch                 # rebuilds on save; F5 in VS Code opens a test window
npm run preview               # PNGs of every pet and state in extension/preview/
node scripts/preview.js preview --scale 6 --pets gibbon --states idle,celebrate   # zoom in
npm run icon                  # regenerates the extension (128 px) and plugin (512 px) icons
npm run docs                  # regenerates docs/pets.png and docs/demo.gif
npm run package               # typecheck + build + .vsix
```

Test the hook without Claude:

```bash
echo '{"hook_event_name":"Stop","cwd":"'"$PWD"'"}' | node plugin/hooks/emit.js
tail -1 ~/.gibbly/events.jsonl
```

### Adding a pet

1. In `media/sprites.js`, write its drawing function (or reuse `drawPrimate` with a new palette). Then add the pet to `PETS` with its name, food and phrases, each in English (`en`) and Spanish (`es`).
2. Add its id to the `enum` of `gibbly.pet` in `extension/package.json`, with its description in `package.nls.json` and `package.nls.es.json`. Also add it to `PETS` in `plugin/hooks/emit.js`.
3. Check it with `npm run preview`.

### Renaming the project

The name appears in these places:

- `extension/src/brand.ts`: id, display name, events folder and environment variable.
- `extension/package.json`: `name`, `displayName` and the `gibbly.` prefix of commands, the view and settings.
- `plugin/.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: the `name` field.
- `plugin/hooks/emit.js`: the `.gibbly` folder and the `GIBBLY_DIR` variable.

If you rename it, avoid "Claude" in the name, because it's an Anthropic trademark.

## License

[MIT](LICENSE) © 2026 endlessloop2
