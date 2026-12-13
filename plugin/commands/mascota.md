---
description: Cambia la mascota de Gibbly (gibon, mono, punch, reggie, capibara, salchicha)
argument-hint: <gibon|mono|punch|reggie|capibara|salchicha>
allowed-tools: Bash(node:*)
---

!`node "${CLAUDE_PLUGIN_ROOT}/hooks/emit.js" select "$ARGUMENTS"`

Dile al usuario en español, en una sola frase corta, el resultado de arriba (la mascota elegida o las opciones válidas). No hagas nada más.
