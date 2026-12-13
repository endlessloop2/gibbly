---
description: Switch the Gibbly pet (gibbon, monkey, punch, reggie, capybara, dachshund)
argument-hint: <gibbon|monkey|punch|reggie|capybara|dachshund>
allowed-tools: Bash(node:*)
---

!`node "${CLAUDE_PLUGIN_ROOT}/hooks/emit.js" select "$ARGUMENTS"`

Tell the user the result above in one short sentence (the chosen pet, or the valid options). Do nothing else.
