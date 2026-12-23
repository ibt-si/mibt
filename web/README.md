# MiBT — Web PWA (`web/`)

Offline-first SvelteKit + Svelte 5 Progressive Web App port of the MiBT («Бортовой журнал») Android application. All journal data and optional voice rehearsals stay locally in the browser's IndexedDB (`Dexie.js`) with zero backend or telemetry.

## Commands (Bun)

TypeScript 7's checker API requires Node.js 22+ on `PATH`. Bun still installs packages and runs the scripts; those scripts execute under Node.

Run from `web/`:

```bash
bun install
bun run dev                    # local dev server
bun run test                   # Vitest unit & IndexedDB suite
bun run check                  # svelte-check + TypeScript strict check
bun run build                  # static SPA + PWA build to build/
BASE_PATH=/mibt bun run build  # GitHub Pages subpath build
bun run preview                # preview built bundle locally
```

Icons and PWA PNGs are exported offline from Android drawables via `python3 tools/export_web_icons.py` from the repository root.
