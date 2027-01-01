# v2.5.0 - Shared Architecture

> **v3.0 storage update:** IndexedDB is now authoritative after explicit migration. See [IndexedDB migration and recovery](INDEXEDDB.md) before upgrading. Older localStorage descriptions below describe historical releases.

Apply to the regenerated v2.4.1 Reliability release. Export a unified private backup and close old application tabs before updating. Use the same origin (normally http://localhost:3000/) and browser profile. No changes to storage keys, data schema versions, catalogue contents, server settings or dependencies. No new campaign data is bundled.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| traveller-utils.js | JSON-safe cloning, HTML escaping, signed numbers and IDs |
| traveller-rules.js | Existing characteristic DM, learned skill capacity and benefit-limit helpers |
| character-transfer.js | Shared Lifepath interchange, validation, matching and import UI |
| campaign-schema.js | Domain registry, shared envelope validation, legacy tracker migration and backup identification |
| campaign-storage.js | Synchronous localStorage key/value adapter |
| campaign-core.js | Domain revisions, baseline checks, reads/writes, restore generation, shared identity and balance helpers |
| release.js | Launcher release label; checked against package and lockfile versions |

All four transfer consumers use the same implementation. Application-specific transfer adapters remain in their app files. Shared rules are extracted from the previous implementation; this is not a new rulebook audit. Character and NPC skill records have different field shapes, so their native validators remain distinct. The two apostrophe spellings of Ship's Boat are now recognized by both transfer and Lifepath helpers.

All five applications and combat loadout writes use `CampaignCore.loadData(key)` / `saveData(key, data)`; `migrateData` handles existing legacy saves. The tracker retains its filename/state envelope. The raw-string API is retained for compatibility. `CampaignSchema` validates the common shape; native validators still validate detailed records, including restore validation frames. Save failures still follow the v2.4.1 behavior: Resource Command commits validated candidates before replacing state, other applications may retain unsaved work for export. No blanket rollback or new transaction guarantee is introduced.

## Storage migration boundary

The current adapter exposes synchronous `read`, `write`, `remove` for string keys. This isolates browser storage access but does not make a synchronous read/check/write atomic. IndexedDB is asynchronous; it cannot be substituted directly for this adapter. A later release must introduce an asynchronous domain-level store, await successful transaction completion before acknowledging a save, compare revisions inside readwrite transactions, and coordinate cross-tab invalidation. Migration must preserve the old data until the new database and exported snapshot have been verified. IndexedDB does not itself resolve conflicting edits, encrypt data or synchronize devices.

## Testing

`npm test` runs architecture, core, equipment, transfer, Lifepath and server groups. `npm run test:equipment` still runs all seven equipment-related groups. Individual commands: `test:effects`, `test:physical`, `test:mass`, `test:combat`, `test:dossier`, `test:catalogue`, `test:reliability`. Directly running equipment-effects-tests.js now runs only its own tests. `npm run test:architecture` checks shared helper identity and rule parity, storage adapter and object API, validation-frame isolation, legacy preservation, script order and release consistency.

After applying, verify the launcher version, open all five apps, import a saved Lifepath character into a test dossier, edit equipment from the dossier, refresh, and export/restore a unified backup using a disposable browser profile or test backup. The server tests cover HTTP delivery of the new modules; the test environment blocked native Chromium HTTP navigation, so full browser interactions must be checked locally.

## Deferred work

v2.6: consolidate equipment calculations and extract a native shared equipment editor; preserve versioned catalogue references and explicit overrides. v2.7: benchmark and optimize reads/rendering. v2.8: shared CSS and interface components. v3.0: asynchronous transactional storage and IndexedDB migration. This release does not move private files into the repository, relicense existing rulebook-derived Lifepath content, or alter gameplay rules.
