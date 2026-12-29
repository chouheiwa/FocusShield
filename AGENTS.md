# FocusShield

Chrome MV3 extension that hides focus, visibility, and fullscreen state from pages.

- Build: `npm run build`; package: `npm run zip`; gate: `mise run gate`.
- Blockers run in the page main world at `document_start` via `chrome.scripting.registerContentScripts` in `background.js`.
- Keep blocker code silent: do not print logs or leave detectable globals in the page.
- UI copy is Chinese; docs and workflow text are English.
- Release workflow publishes `focus-shield.zip` from the manifest version on every push to `main`.
