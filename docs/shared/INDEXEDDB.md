# Traveller Command 3.0 — IndexedDB storage

For v3.1 health inspection, recovery exports, privacy checks and local acceptance tests, see [Database stabilization](STABILIZATION.md).

## Before upgrading

1. On v2.8, export a **full unified private JSON backup** from the launcher. Verify that it contains every saved application and keep it outside the repository and `docs/`.
2. Close all Traveller Command tabs (including older hosted versions on the same origin). Apply the v3.0 patch and run `npm test` using Node.js 22 or newer.
3. Start `npm start` and open the same browser profile and origin (`http://localhost:3000/` for the default local server). Use the launcher's isolated IndexedDB diagnostic before editing campaign data. The diagnostic is also directly accessible at `/shared/indexeddb-check.html` relative to the suite root.
4. If legacy saves exist, the first page displays a migration gate. Download its pre-migration backup, verify it, then choose **Validate and migrate** and confirm. The app validators run in isolated same-origin frames; no application writes to the database until validation succeeds. If no legacy data exists, an empty database is initialized.
5. Verify the balances, inventory/catalogue counts, relationships, training, clock, countdowns and NPC/Lifepath records against the pre-upgrade backup. Export a new full unified backup. Open the five apps and verify their individual records. A new origin/profile will need its own restore or migration.

## Storage design

- Native IndexedDB database `TravellerCommand`, version 1, object store `domains`, key path `id`. One row per saved application domain plus `@meta` (epoch and sequence). This intentionally retains the five native JSON schemas; it does not normalize each character, item or transaction into separate stores yet.
- `campaign-indexeddb.js` opens the database and executes read/write transactions. A save checks the expected domain revision and restore epoch inside the same read/write transaction that commits the new row and metadata. Strict durability is requested where supported. Success is acknowledged only after the transaction completes.
- `campaign-database-core.js` supplies a detached, synchronous read model hydrated from committed database records. Saves are asynchronous; same-page autosaves queue snapshots captured at invocation. Stale or failed writes block further autosave for that domain until reload. The global status bar shows pending saves and failures; a failed candidate can be downloaded as an **unsaved draft**. Do not restore a conflicting draft over newer data without reviewing/reconciling it.
- Resource Command and the native equipment editor commit a candidate before swapping live state or closing a successful edit. Other apps retain their existing editable in-memory state, with pending/error feedback and export available. Browser unload warnings are best-effort; wait for saves to finish before closing a tab.
- `campaign-bootstrap.js` initializes the database before application scripts run. The previous localStorage core remains for read-only legacy discovery and validation isolation, and for legacy regression tests. There is no automatic fallback to localStorage after IndexedDB initialization.
- `BroadcastChannel` announces committed changes; visible pages also refresh on focus/visibility and periodically. Read-only reference refreshes do not advance the application's write baseline. Same-domain conflicts require reload; they are not automatically merged. Different domains can commit independently. A restore increments the epoch and invalidates all previously opened edit baselines, including unselected domains.
- Unified export/restore retains schema `traveller-command`, version 1. The export reads a fresh committed snapshot and includes optional revision metadata. Selective restore validates the chosen domains, downloads a safety backup, and commits selected rows atomically against the revision seen before validation. Unselected domains are preserved.

## Migration and recovery

Legacy localStorage keys and the active generation are not deleted or updated. Migration checks that the legacy snapshot has not changed before the transaction begins. No transaction can span both localStorage and IndexedDB, so **close old-version tabs before migrating**. Do not edit using v2.8 and v3.0 concurrently. A failed migration leaves the original localStorage records intact and no partially initialized database. If a native validator rejects a domain, retain the pre-migration backup; correct the backup in v2.8 or use a known-good backup. The explicit recovery option initializes an empty IndexedDB database without deleting legacy data; then restore the known-good JSON from the launcher. If legacy JSON is corrupt, the gate offers a raw recovery export (not a normal unified backup).

To roll back to v2.8, first export the latest committed v3.0 unified backup (and any failed drafts separately), close tabs, revert the code, then restore the latest backup through the v2.8 launcher. Otherwise v2.8 will see the old localStorage snapshot, not v3.0 changes. The IndexedDB database remains present; on re-upgrade, restore the latest backup to it if the campaign has progressed in v2.8. Never clear site data to force migration unless you have verified private backups.

## Privacy and limits

The database is browser-origin/profile scoped, not encrypted or synchronized. The private catalogue and campaign records remain local; no populated catalogue or private campaign records are shipped in this patch. Same-origin scripts can access IndexedDB. Use a trusted browser profile, keep backups outside the public repository and server document root, and do not share a Referee profile with players. Browser quotas, private browsing, clearing site data and storage eviction can affect persistence. Regular private JSON exports are still essential.

This release uses domain-level transactions, not a fully normalized database. It reads domain snapshots in transactions and retains the existing v2.7 view/index optimizations. Record-level indexes and migrations to finer-grained stores are future work. Concurrent edits are rejected rather than merged. The application remains static and dependency-free, compatible with same-origin HTTP(S) hosting, including GitHub Pages; `file://` is not supported.

## Verification

`npm run test:indexeddb` exercises the production transaction and cache contracts with a test-only serialized IndexedDB double. `npm test` also runs all prior test groups. The browser diagnostic uses native IndexedDB with a randomly named synthetic database and removes it afterward; it never opens the real campaign database. Run it in each browser you plan to use. Verify the real migration and cross-tab behaviour locally: open two Resource Command tabs, save a test change in one, and verify a stale edit in the other is rejected. Use a disposable browser profile or synthetic campaign for this test, not your live campaign. Confirm reload persistence and selective restore. Native HTTP navigation was blocked in the development environment; the automated double and simulated Chromium UI checks do not substitute for the native diagnostic and real migration test.
