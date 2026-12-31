# Changelog

## 1.0 - Repository edition

- Combined the four Connected Suite applications and Campaign Tracker Autosave into one static repository.
- Added a central launcher, relative navigation and GitHub Pages setup instructions.
- Removed private campaign starter records from deployable JSON, embedded seeds and documentation; supplied the original datasets separately for private restoration.
- Added empty-roster support in Character Command and empty-party support in Resource Command. Original storage keys and backup formats retained.
- Retained existing Lifepath character interchange and separate app storage.
- Added `.nojekyll` and backup-oriented `.gitignore` rules.

Validation: all JavaScript passed syntax checks; the existing transfer and Lifepath rule tests passed. All five app interfaces were exercised in Chromium using inlined source and simulated browser storage, including private starter restoration and individual character imports into all three receiving apps. Relative asset paths were checked on disk. Native local HTTP navigation was blocked by the test environment, so live GitHub Pages deployment and actual browser storage persistence were not verified.


## 2.0 — Shared Campaign Core (foundation)

- Central storage registry and generation-based selective restore, preserving old local saves.
- Launcher unified JSON export and restore, legacy backup consolidation and native application validation.
- Character Command reads current Resource Command balances and equipment references; explicit dossier/account links.
- Foundry NPC identities available in Character Command; linked identity fields owned by Foundry.
- Shared campaign session and elapsed time display; explicit session adoption in Character and Resource Command.
- Import saved Lifepath characters without a file in Character Command, Resource Command and Foundry.

## 2.1 — Equipment effects

- Added explicit equipment activation, structured catalogue/inventory effects and Expert host bandwidth validation.
- Character dossiers and party characteristic matrix derive effective scores; quick checks show equipment-assisted skill and characteristic DMs and opt-in conditional modifiers.
- Added armour/radiation, weapon and carried-load reference panels; no automatic combat resolution or permanent skill changes.
- Backward-compatible resource metadata; existing shared storage and unified backups retained. See `shared/EQUIPMENT_EFFECTS.md`.

## 2.1 — Dependency-free local development

- Replaced `http-server` with a loopback-only Node HTTP server outside `docs/`; retained `npm start` and port 3000 by default.
- Added configurable local port, cache-free static serving, `npm run dev`, and an aggregate `npm test` command including HTTP tests.
- Removed external npm dependencies and fixed host-specific backup validation guidance. No campaign schemas, storage keys or game mechanics changed.
