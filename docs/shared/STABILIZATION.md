# Traveller Command 3.1 — Database stabilization

## Upgrade from 3.0

Export a full unified backup and any unsaved drafts, close all suite tabs, apply the patch, and run `npm test` with Node 22+. Keep the same browser profile and origin. This release does not change the IndexedDB name, version, object store, application data schema, or unified backup format. There is no new migration for an already initialized 3.0 database.

## Health and recovery

Open **Database health & recovery** on the launcher or directly at `shared/database-health.html` relative to the suite root. The startup error screen also links here. The page opens an existing database without creating a missing one, reads records in a readonly transaction, and closes the connection. It never deletes or repairs the database in place. It displays metadata/revision checks and preliminary domain-shape checks, not a complete semantic audit.

- **Raw database recovery**: diagnostic JSON containing the readable object-store rows, including unrecognized records. This is not a normal restorable backup. If the database cannot be opened/read, no raw database export is possible. Non-JSON corruption may not serialize faithfully.
- **Recovery candidate**: unified-format JSON containing only domains passing preliminary shape/migration checks. Suspect revisions are flagged but do not prevent salvage of otherwise shape-valid data. This may omit damaged domains and is not guaranteed to pass full application validation. Review against a known-good backup before restoring.
- **Raw legacy saves**: original localStorage strings for the known suite keys, including legacy generations. These are diagnostic recovery data, not a normal unified backup.
- **Persistent storage**: optionally request `navigator.storage.persist()` through an explicit button. Browser support and grant decisions vary. A grant can reduce eviction risk, but cannot prevent user deletion, browser/profile loss or all storage failures. The estimate covers the entire origin, not just Traveller Command.

If startup is blocked, export all available recovery files and keep them outside the repository. Do not clear the original profile or edit its IndexedDB records manually. In a separate browser profile, open the same suite, initialize the empty database, restore a known-good backup through the launcher, and selectively restore any reviewed recovery candidate domains that are newer. Compare character IDs, account balances, catalogue counts, inventory, relationships and campaign time before using the recovered campaign. If no valid backup or candidate is available, preserve the original data for further investigation. There is no destructive repair or reset button in this release.

## Save consistency

Fresh backups reject if a save is pending when the request begins or when the fresh read completes. Saves attempted during a restore are rejected and the valid candidate is retained as a failed draft. Metadata and record revisions are checked before a write or restore commits, including unrelated records. Invalid metadata or records block startup rather than triggering an empty initialization. UI observer errors do not turn a successful database commit into a failed save. Missing tracker metadata no longer consults legacy storage for the current session. The global status bar preserves save errors across background refreshes and clears transient refresh errors on successful refresh. These checks do not merge conflicting edits.

## Native browser verification (required locally)

1. Start `npm start` and open `http://localhost:3000/shared/indexeddb-check.html`. Run the diagnostic. It uses a randomly named synthetic database, not the campaign database. Verify all PASS lines and cleanup. It tests missing-database read-only open, transaction abort, initialization, competing writes on separate connections, stale restore, selective restore, reopen persistence and read-only recovery extraction.
2. Open `http://localhost:3000/shared/database-health.html` in the same browser profile as your campaign. Confirm the origin, expected saved domains, and metadata status. Request persistence if desired; a refusal is not a migration failure.
3. Use a **disposable browser profile** with synthetic campaign data to test actual cross-tab behaviour: open Resource Command twice, make and save a harmless edit in one tab, then try to save a conflicting edit from the older tab without reloading. Verify the older save is rejected, the failed draft can be exported, and the newer committed value remains after both tabs reload. Test an independent Campaign Tracker change and a Resource Command change; both should persist. Close and reopen the browser and verify saved records. Test a selective restore and confirm unselected domains remain intact. Never intentionally create a conflict in the live campaign.
4. In your real profile, verify balances, catalogue, dossiers, equipment, relationships and countdowns against the pre-upgrade backup. Export a fresh unified backup and retain the earlier one.

Node tests use a transactional test double, not native IndexedDB. Native browser navigation was blocked in the development environment, so native persistence, cross-tab notification and real migration are not claimed as verified. The diagnostic and local procedure are the acceptance tests for those behaviours.

## Publication safety

`npm run test:privacy` checks the Git index (staged content) and the actual `docs/` tree, including ignored files. It flags known private paths/extensions, recognizable backup/catalogue JSON and populated known public starter records. It prints paths and reasons, not record contents. Run it after staging and before committing or pushing. `npm test` includes it; a Git checkout is required. The local HTTP server rejects recognized private paths, including decoded URLs and resolved symlink targets. This is defense in depth, not authentication or a content-based firewall. GitHub Pages does not use this server. Never place private data in `docs/`, even if ignored. The check cannot detect every renamed or embedded secret, previously committed history, or determine licensing rights. Existing Lifepath career data and other rulebook-derived public content still require a separate licensing review; no new proprietary catalogue definitions are included.
