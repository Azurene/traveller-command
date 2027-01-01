# traveller-command

> **v3.1.4:** [Task & Dice Workspace](docs/shared/TASK_WORKSPACE.md) and [coordinated character registration](docs/shared/INTEGRATION.md) — dedicated task checks, free dice, D66, party comparison, presets, explicit result recording and atomic Lifepath registration.

> **v3.1.3:** [Advanced Task Engine](docs/shared/ADVANCED_TASKS.md) — Boon/Bane, probabilities, task chains, opposed checks and confirmed clock advancement.

> **v3.1.2:** [Core Rules Corrections](docs/shared/CORE_RULES.md) — armour, software, training and Lifepath fixes.

> **v3.1.1 integration:** See [Campaign Integration Foundation](docs/shared/INTEGRATION.md) for coordinated transactions, event history, integrity diagnostics and CI. No database migration required.

> **v3.1 stabilization:** See [Database health, recovery and privacy checks](docs/shared/STABILIZATION.md). Existing IndexedDB databases do not need another migration.

> **v3.0 storage update:** IndexedDB is now authoritative after explicit migration. See [IndexedDB migration and recovery](docs/shared/INDEXEDDB.md) before upgrading. Older localStorage descriptions below describe historical releases.

Traveller campaign management suite. See [application documentation](docs/README.md).

## Local development

Requires Node.js 22 or newer; no external npm packages, Python or VS Code extensions are required. From the repository root:

```sh
npm start
```

Open the printed address (default `http://localhost:3000/`). Press Ctrl+C to stop. Only `docs/` is served, on the loopback interface. Use the same browser profile, hostname and port as before to retain saved campaign data. Back up through the launcher before changing origins.

```sh
npm run dev       # restart when the server code changes; refresh the browser manually
npm test          # architecture, core, equipment, transfers, Lifepath and HTTP tests
PORT=8000 npm start  # optional alternate port (macOS/Linux)
```

You can also run `node server.cjs` directly. `HOST` can be `127.0.0.1` (default), `::1` or `localhost`. The server is for private development only; do not store private backups inside `docs/`. The static site is still deployed from `docs/` on GitHub Pages, without Node or npm on the hosting service.

See [Shared Architecture v2.5](docs/shared/ARCHITECTURE.md) for module ownership, test commands and the future IndexedDB migration.

See [Equipment Architecture v2.6](docs/shared/EQUIPMENT_ARCHITECTURE.md) for the native equipment editor, catalogue revision links and calculation pipeline.

See [Performance Optimization v2.7](docs/shared/PERFORMANCE.md) for revision-aware caching, targeted rendering, pagination and map updates.

See [Interface Consolidation v2.8](docs/shared/INTERFACE.md) for shared styling, dialog behavior, accessibility and responsive layout guidance.
