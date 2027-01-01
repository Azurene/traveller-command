# Equipment architecture (v2.6)

## What changed

`equipment-editor.js` owns the equipment and record dialog markup, form logic, resource validation, ledger balance calculation and inventory workflows. `equipment-editor.css` contains the shared editor styles. Resource Command creates the full editor with its existing commit callback. Character Command creates a restricted instance for an existing owned item, with a separate guard and commit callback. No iframe, postMessage bridge or second inventory is required. The shared module still contains Resource-specific acquisition, reconciliation and catalogue workflows; separating those services further is a later refactor.

- **Edit equipment** opens statistics, effects, attachments, condition, ammunition, mass and reference text.
- **Edit record** opens name, category, quantity, TL, availability, location and notes. Financial fields, ownership and reward status are disabled in the dossier. Use Resource Command for acquisitions, transfers, sales, catalogue links and financial changes.
- Dossier saves validate the complete resource candidate, compare the selected item against the original normalized state, check the original raw inventory against the current stored inventory, and use Campaign Core's revision guard. A failed save leaves the dialog open. Cancel does not save.
- Existing legacy metadata is normalized by the same resource validator in both applications. No automatic changes to prices, skills, equipment activation or attachment approvals are made.

## Calculation and compatibility

`MasterCatalogue` owns the compatibility issue checks for attachments, ammunition and software hosts. The details/link save path rejects known incompatibilities, missing linked records/definitions and foreign-owner links. Legacy records with no catalogue link can still be manually configured. Known incompatible imported records remain readable for repair; their mechanical benefits are excluded. Installed physical accessories still contribute mass even when incompatible or unapproved. Existing explicit custom approvals remain supported. This is not a comprehensive new rulebook audit.

`EquipmentEffects.calculate` resolves modified item statistics once per model and exposes them in `modifiedById`. Combat cards and conditional modifiers reuse those results. The dossier reuses a single model and resource snapshot for characteristics, skills, combat, encumbrance, resource references and quick checks on each render or refresh. A new check or change can obtain a fresh model. No long-lived cache is introduced; suite-wide caching and targeted rendering are planned separately.

## Catalogue revisions

New acquisitions and explicit catalogue links record `inventory.catalogueRevision`, a deterministic versioned fingerprint of the selected definition. This is a change-detection marker, not a cryptographic checksum or a full historical catalogue store. Legacy records without a fingerprint remain valid and display a legacy-link notice. If a definition changes, the editor and dossier flag the difference. Existing owned statistics are snapshots and remain unchanged until explicitly relinked with **Replace base statistics**. The default relink continues to fill missing fields only. Catalogue compatibility is evaluated against the currently imported definitions. No automatic retroactive changes to owned configurations are made. Catalogue IDs and revision markers are protected from dossier edits.

## Testing and privacy

Run `npm test` or `npm run test:equipment-architecture` with Node.js 22+. The new tests cover shared validation, revision tracking, compatibility, resolved models, guarded saves and native editor entry points. Chromium inline-source tests with simulated browser storage exercised native editing in both apps, cancellation, stale save rejection and catalogue acquisition. Actual browser origin persistence and GitHub Pages deployment require local testing. Concurrent localStorage read/check/write is still not atomic; IndexedDB remains a future stage.

Keep the private catalogue and unified backups outside the repository and `docs/`. No private data or new dependencies are included in this update. The optional revision field is backward compatible with existing JSON backups; no schema version or storage key changes.
