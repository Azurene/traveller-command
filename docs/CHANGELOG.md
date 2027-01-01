# Changelog

## 3.1.4 — Task & Dice Workspace

- Promoted the dedicated Task & Dice workspace from the `3.1.3+workspace.1` build to the numbered `3.1.4` release.
- Added the workspace to the primary release documentation and launcher release identity.
- Added atomic Lifepath registration from Character Command into Character Command and Resource Command, including stable links, benefit review records and duplicate protection.
- Added a read-only Referee Campaign Dashboard for active session, time, trackers, countdowns, party, resources, events and integrity warnings.
- Retained the existing IndexedDB schema, backup format, local-only storage model and dependency-free deployment.

## 3.1.3 — Advanced Task Engine

- Shared dice, probability, Effect, opposed and task-chain rules (pp. 61–63).
- Character dossier task controls, history and optional atomic clock advancement.
- Foundry checks and Lifepath dice reuse the shared engine.
- Preserve existing IndexedDB schema, catalogue and SHA-256 workflow.

## 3.1.2 — Core Rules Corrections

- Correct first-career training and Gambler cash benefit eligibility.
- Apply armour proficiency, typed protection and software interface/processing requirements.
- Use effective characteristics for Study Period checks; support explicit catalogue replacement.
- Add page-referenced regression tests and private catalogue update instructions.

## 3.1.1 — Campaign Integration Foundation

- Atomic multi-domain transaction API with full application validation, captured read dependencies and new-reference error checks.
- Referee-only campaign event history committed alongside successful saves and restores; optional full backup metadata, selective export isolation.
- Typed entity registry, read-only integrity inspector and inspection-time diagnostics.
- GitHub Actions validation, static source/link checks and integration regression tests; expanded isolated native database diagnostic.
- Existing IndexedDB schema and private catalogue remain unchanged. No new dependencies.

## 3.1.0 — Database Stabilization

- Read-only database health and recovery page, raw/candidate exports, optional persistent storage request.
- Backup/save race checks, restore/save exclusion, revision validation before commits and observer error isolation.
- No legacy fallback for missing tracker metadata; startup recovery link and refresh status fixes.
- Expanded isolated native diagnostic and stabilization tests; Git-index/served-tree privacy check and local server private-path guard.
- No database schema, storage origin or backup format changes. Native browser verification remains a local acceptance step.

## 3.0.0 — IndexedDB Migration

- Native IndexedDB domain transactions with revision checks and atomic selective restore.
- Explicit legacy migration with private safety export and original localStorage retained.
- Asynchronous save paths, pending/error feedback, failed-draft recovery, and cross-tab refresh.
- Unified JSON backup format retained; isolated browser diagnostic and transaction-contract tests added.
- No external dependencies, private catalogue content or server configuration changes.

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

## v2.4.1 — Reliability

- Catalogue links fill blank/missing statistics while retaining explicit existing values.
- Combat calculations recheck linked accessory compatibility, exclude incompatible modifiers, and flag missing definitions; incompatible Expert hosts are excluded. Installed physical accessory mass is still counted even when its mechanical modifiers are disabled.
- Known accessory mass is counted even when base mass is unresolved.
- Resource Command validates and persists candidate changes before replacing live state or reporting success.
- Legacy Campaign Tracker formats are migrated before shared backup shape validation. Native validation remains required.
- Guard against overwriting invalid saved data; require a current baseline for writes to existing records and recheck before saving. These checks are not atomic; IndexedDB remains a future release.
- Added dependency-free reliability regression tests. No private catalogue or campaign data included.

## v2.5.0 - Shared Architecture

- Consolidated four character-transfer modules into one shared implementation; reused characteristic DM, skill capacity, reward limits and common utilities.
- Extracted campaign schema/migration helpers and synchronous storage adapter; introduced an object-based save/load API while preserving existing keys, schemas and native validation.
- Added independent equipment regression commands and architecture tests; synchronized package, lockfile and launcher release version.
- No IndexedDB migration yet. No new dependencies or private catalogue data. See `shared/ARCHITECTURE.md`.

## 2.6.0 - Equipment architecture

- Both Character and Resource Command mount the same native equipment editor; removed the iframe bridge and duplicate record editing logic.
- Central compatibility checks for installed attachments, ammunition and software hosts; shared resource validation and guarded dossier writes.
- Reuse one resolved equipment model per dossier render or refresh; keep physical mass accounting independent of mechanical approval.
- Track catalogue definition revisions on acquisition/relink without changing owned statistics or acquisition history.
- Add equipment architecture regression tests. Existing storage keys, JSON backup version, private catalogue import and dependency-free server remain unchanged.

## 2.7.0 - Performance optimization

- Revision-aware parsed campaign cache with detached reads and existing stale-save guards.
- Snapshot indexes, one resource read per party render and cached quick-check equipment models.
- Active-page Resource Command rendering, catalogue/ledger/change-log pagination and debounced search.
- Incremental relationship-map dragging and precomputed layout ranks.
- Performance regression tests; no data migration or new dependencies.

## 2.8.0 - Interface consolidation

- Extract common Character and Resource Command layout; share semantic UI tokens and interaction styles across all six entry points.
- Standardize native dialog opening, accessible names and focus recovery without changing save handlers.
- Add skip links, current-view semantics, keyboard-scrollable tables, quick-check announcements and narrow-screen wrapping.
- Extract read-only dossier presentation and add interface regression tests. Existing storage, backups, gameplay rules and server remain unchanged.

## 3.1.3a — Task & Dice Workspace

- Dedicated Character Command tab and launcher shortcut, with dossier quick-check access retained.
- Shared Traveller calculations, Foundry NPC/manual checks, party comparison, free dice and D66, private recent rolls and browser-local presets.
- Explicit atomic task/free-roll history recording; no database migration. See `shared/TASK_WORKSPACE.md`.
