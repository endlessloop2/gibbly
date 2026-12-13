# Gibbly: plugin de Claude Code

Este plugin conecta Claude Code con **Gibbly**, una mascota pixel art (un gibón dorado, o el compañero que elijas) que vive en VS Code y en Antigravity. Sus hooks escriben cada evento de Claude Code en `~/.gibbly/events.jsonl`: cuándo recibe tu prompt, cuándo usa una herramienta, cuándo falla, cuándo pide permiso y cuándo termina. La extensión Gibbly lee ese archivo y anima a la mascota.

El plugin solo guarda metadatos (evento, herramienta y carpeta), nunca el texto de tus prompts ni de tus archivos. Los hooks frecuentes corren en segundo plano, así que no frenan a Claude.

Necesita la extensión Gibbly instalada en VS Code o Antigravity. Lee el [README principal](../README.md) para instalarla.

Comando incluido: `/gibbly:mascota <gibon|mono|punch|reggie|capibara|salchicha>` cambia la mascota desde Claude Code.

Licencia MIT © 2026 endlessloop2.
