# Gibbly: Claude Code plugin

This plugin connects Claude Code to **Gibbly**, a pixel-art pet (a golden gibbon, or the companion you pick) that lives in VS Code and Antigravity. Its hooks write each Claude Code event to `~/.gibbly/events.jsonl`: when it gets your prompt, uses a tool, fails, asks for permission or finishes. The Gibbly extension reads that file and animates the pet.

The plugin only records metadata (event, tool and folder), never the text of your prompts or files. Frequent hooks run in the background, so they don't slow Claude down.

Install it from Claude Code:

```
/plugin install gibbly --marketplace endlessloop2/gibbly
```

It needs the Gibbly extension in VS Code or Antigravity. See the [main README](../README.md) to install it.

Commands:

- `/gibbly:pet <gibbon|monkey|punch|reggie|capybara|dachshund>` switches the pet from Claude Code.
- `/gibbly:mascota <gibon|mono|punch|reggie|capibara|salchicha>` does the same in Spanish.

MIT License © 2026 endlessloop2.
