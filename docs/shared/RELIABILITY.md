# v2.4.1 reliability update

Apply after v2.4. Export a unified private campaign backup and close other application tabs first. Run `npm test` (Node.js 22+) or `node docs/shared/reliability-tests.js`. Start with `npm start` at your existing origin. No server, package, storage-key or backup-format changes are required.

## Behaviour

- Linking fills null, absent and whitespace-only statistics, preserving explicit values (including zero and explicit unknown markers). Replace mode still replaces base statistics deliberately.
- Catalogue-linked installed accessories must not be known incompatible or reference missing definitions to contribute mechanical modifiers. Manual accessories still require explicit approval. Ambiguous combinations can be approved by the Referee. Physical mass remains separate from compatibility. Known incompatible linked ammunition is flagged and excluded from the combat spare-supplies display. Expert programs with known incompatible hosts do not grant skill benefits.
- Known accessory mass contributes to the load even if the base mass is unknown. The load remains incomplete.
- Resource Command saves candidate state before reporting success. On failure the previous in-memory state remains, and the editing form can report the error. Other applications may retain unsaved work in memory for export; this is not a suite-wide rollback engine.
- Recognized legacy tracker formats are migrated before shared validation; the tracker native validator still checks detailed contents. Unsupported future versions are rejected.
- Invalid saved data blocks ordinary autosaves for that tab. If the stored data is readable by the core but rejected by a native validator, restore a valid backup using the launcher and reload. If even the shared storage envelope cannot be parsed, the launcher may also be unable to snapshot it; preserve the raw browser storage before attempting recovery. Do not clear all website data casually.
- Revision checks reduce stale writes but are not atomic. Close other editing tabs before restoring backups; IndexedDB transactions remain a future refactor.

## Verification

Synthetic regression fixtures only. Run the automated tests and verify equipment edits, private catalogue linking, backup restoration and browser persistence locally. No proprietary catalogue content is bundled.
