# Traveller — Resource Command

Local, offline referee resource tracker. No dependencies, accounts, database, external services or build step.

## Start

1. Extract the entire ZIP to a folder on your computer.
2. Keep `index.html`, `styles.css`, `app.js` and `campaign.json` together.
3. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
4. Use the application normally. Export a JSON backup at the end of each session.

The app includes a copy of the initial JSON in `index.html` so it can start even when a browser blocks reading adjacent JSON files from a `file://` URL. `campaign.json` is the same initial dataset in an editable, portable format. If you edit it manually, use **Import JSON** to load the edited version. Importing replaces the current campaign after confirmation.

## Saving and backups

- The app automatically writes changes to browser local storage when available. It does not write directly to `campaign.json` on disk.
- **Export JSON** creates a complete snapshot of settings, opening balances, all transactions and equipment. Keep that file as your authoritative backup.
- **Import JSON** restores a version 1 snapshot. Invalid data is rejected. Import replaces rather than merges.
- Storage for local files varies by browser. Private browsing, clearing site data, moving the folder, switching browsers or changing the local URL may affect access to saved data. Always keep a JSON backup.
- Use one browser tab at a time to avoid competing saves. This is a single-user local application, not a multiplayer service.
- If opening a local HTML file causes browser restrictions, optionally run a local server from the extracted folder (requires Python 3):

  ```sh
  python3 -m http.server 8000 --bind 127.0.0.1
  ```

  On Windows, `py -m http.server 8000 --bind 127.0.0.1` may be used instead. Open `http://127.0.0.1:8000/` in your browser. Stop the server with Ctrl+C. Use the same URL each time, and import a backup when moving from file mode to server mode.

## Workflow

| Action | From | To | Resource |
|---|---|---|---|
| Example Traveller spends 500 GU | Example Traveller | Outside party | Gold Units |
| Example Traveller contributes 10,000 GU | Example Traveller | Party fund | Gold Units |
| Example Traveller collects pension | Outside party | Example Traveller | Gold Units |
| Example Traveller receives a payment | Outside party | Example Traveller | Gold Units |
| Example Traveller redeems a ship share | Example Traveller | Outside party | Ship shares |
| Example Traveller receives a TAS dividend | Outside party | Example Traveller | High Passages |

Use a positive whole number for every amount. Transfers within the party preserve the combined total. Spending outside the party decreases it; external receipts increase it. The ledger rejects transactions, edits and deletions that would result in a negative current balance. It does not reconstruct historical balances by in-universe date; the session/date field is a label. To sell a High Passage, record the passage leaving and the actual GU proceeds as two transactions. Ship shares cannot be converted into cash under standard rules.

Equipment is tracked separately. Update the owner, quantity, model, value, TL, status, availability and location as needed. A mustering out reward is an entitlement, not a cash expense. For ordinary purchases, post the GU expense separately. The app flags excessive reward values and TLs; it does not verify item legality, compatibility, whether a vehicle is armed, or whether a skill conversion is valid. Those remain referee decisions.

## Initial data and campaign assumptions

- Public starter: an empty Party fund, no personal accounts or equipment. Restore your private backup or import a Lifepath character to add an account.
- GU replaces Credits 1:1. TL10 is the default equipment ceiling. Applying it to career rewards is a referee ruling; the rulebook caps are recorded separately.
- Pensions and TAS dividends are not accrued automatically. Post them when received.
- Sources: character creation sheets and prior campaign resource workbook; Traveller Core Rulebook Update 2022, pp. 46–48 (benefits), 97–135 (equipment), 136–148 (vehicles).

## Files

- `index.html`: interface and embedded initial JSON fallback.
- `styles.css`: responsive dark theme.
- `app.js`: ledger, validation, rendering, persistence and JSON import/export.
- `campaign.json`: initial campaign data; can also be imported to restore starting data.
- `README.md`: this guide.

## Character transfer update

Use **Import character** to merge a Lifepath export or choose a character from a Lifepath backup. **Restore backup JSON** is for this app’s own full backup and replaces its data after confirmation. Existing records are matched by permanent ID or confirmed name; reimport preserves existing fields unless explicitly selected. Back up before upgrading.
New accounts are added dynamically. Reimport does not replace cash, shares, transactions or gear. Debt is a manually recorded balance. Free-text gear and rewards require Referee review.

## Inventory and purchase reconciliation update

The inventory extension uses the same version-1 backup and localStorage key. Older backups gain empty catalogue and inventory metadata on import. The public starter is intentionally empty. Do not commit private backups, including the Session 1 migration or catalogue export.

- **Equipment & rewards > Acquire equipment**: choose a catalogue definition or enter a custom item. Select owner, payer, quantity, actual total and session. Purchase mode posts one expense and creates one inventory record atomically. Gift, recovered, career reward and correction modes create no expense. Unit value is a reference value; actual total paid is separate. Enter the actual total explicitly for multiple units or bundles.
- **Purchase reconciliation**: lists external cash expenses not linked to equipment. Select Add to inventory to link an existing expense without charging again. Mark service expenses as Not equipment. Include linked/excluded shows reviewed transactions and allows excluded expenses to be reopened. One inventory record per transaction; check for manually entered duplicates before linking. Bundled accessories can be listed in Stats. Existing manually entered inventory is not automatically matched.
- **Stats** on an equipment row: edit category-specific game statistics, rulebook reference, condition, optional remaining supplies and unit, attachments (installed, owned/not installed, or unconfirmed), and review notes. Quantities and remaining rounds/charges are separate manual counts. No automatic combat, reload, skill, armour or encumbrance calculations. Record a separately bought attachment using its own acquisition; the attachment list is descriptive, not an automatic transfer or consumption of another inventory record.
- **Edit** retains the original equipment form (owner, item, quantity, unit value, TL, cap, availability, notes). Use Transfer to log ownership changes. Transfer and Sell act on an entire stack; a sale posts proceeds and marks the record lost/consumed with quantity zero, retaining its history. Linked purchase and sale records cannot be deleted, and financial fields of linked transactions cannot be edited or deleted. Use a backup or documented correction if a link was mistaken. Manual edits and deletions of unlinked items are still available.
- **Item catalogue**: create/edit/delete templates, acquire from templates, merge or export a JSON array. Existing item stats are snapshots and do not change when a template changes. `catalogue.json` is an empty optional import template; it is not fetched automatically. All saved templates are included in full backups.
- **TL and compatibility**: warnings only, not automatic enforcement. Review item variants, software effects, reward limits, and attachment compatibility manually.
- **Character Command**: not changed. Expert software effects are recorded in equipment stats, not applied automatically to character skills. Review any manually entered equipment-granted skills separately.

### Upgrade

Export your current backup before applying the patch. From the repository root, run `git apply --check path/to/Resource_Command_Inventory_v2.patch`, then `git apply path/to/Resource_Command_Inventory_v2.patch`. The patch assumes `docs/Traveller_Resource_App/`. Alternatively replace the application files from the public ZIP. Restore the separate private migration only if your current state is still the supplied Session 1 snapshot; a full restore replaces data. If later changes exist, keep the current backup and use reconciliation plus catalogue merge instead.

### Verification

Node syntax checks and Chromium UI tests with inline-loaded scripts and simulated localStorage passed: old backup restore, existing expense reconciliation, migrated backup restore, catalogue creation, stats/attachment edits, new purchase, transfer, sale, linked transaction protection, simulated storage restoration, JSON export/import, gift, and insufficient funds rejection. Native localhost navigation was blocked by the test environment; verify real browser storage and deployment locally.

## Expanded equipment references (v2)

This release replaces the original inventory patch; apply only `Resource_Command_Inventory_v2.patch` to the original uploaded Resource Command files. No change to the storage key or backup version is required.

- **Equipment & rewards > Reference** opens a read-only reference with statistics, recorded acquisition and reward limits, original notes, unresolved review notes, expandable general and individual text, remaining supplies and attachments. Use **Edit stats & reference text** or **Stats** to make changes. The original **Edit** button still edits the base equipment fields and notes.
- **Item catalogue > Edit**: under General reference text, choose a suggested heading (or Custom section), click + Text section, enter a title and text, and save. Use the arrows to reorder sections or Remove to delete them. Sections are optional; each section you add must have a nonblank title and text. Catalogue cards display expandable sections directly. Text is plain text, with line breaks preserved, not rendered HTML or Markdown.
- **Acquire equipment**: selecting a catalogue template copies its general text along with statistics. Edit the copied sections if needed and add separate individual equipment / reward text. Switching catalogue templates replaces the draft general item fields; individual reference sections remain separate. The owned copy can be edited later without changing the catalogue. Later catalogue edits do not change existing owned copies.
- Search in the catalogue or equipment inventory includes section titles and text. All sections are stored in the same localStorage and full JSON backups. Catalogue JSON exports include the general sections. Older backups and catalogue files without the new arrays are accepted and receive empty arrays; old notes are preserved, not automatically converted. For existing owned items, reference text can be added in Stats.
- Data shape: catalogue item `referenceSections: [{title, text}]`; owned item `inventory.templateSections` (general snapshot) and `inventory.referenceSections` (individual text). The two arrays are ordered and independent.
- The separate private Session 1 v2 backup contains the previous migration plus editable short reference notes and paraphrased mustering out conditions (Core Rulebook Update 2022, p. 47). The original notes, item values, uncertainties, balances and ledger remain unchanged. These are general benefit options, not new entitlements. The private catalogue can also be imported separately; matching IDs are skipped, not overwritten. Do not publish either private JSON. No proprietary rulebook text or private campaign records are bundled in the public starter.

### v2 verification

Node syntax checks and Chromium tests with inline scripts and simulated localStorage passed for the prior inventory workflows and new reference display, editing, ordering, removal, search, safe plain-text rendering, template snapshots, validation, export, persistence simulation and restoration of the previous migration. Real localhost / GitHub Pages deployment and native browser persistence were not verified. Test on a disposable backup before publishing.


## Shared Campaign Core (2.0)

This application now uses the suite-wide storage adapter. Existing application JSON exports and imports remain supported. Open the launcher for unified backup and selective restoration. See [shared core guide](../shared/README.md). Reload old tabs before editing after a restore or upgrade.

## Equipment effects (v2.1)

See [Equipment effects setup and rules](../shared/EQUIPMENT_EFFECTS.md). Existing records remain inactive until explicitly configured. The unified backup includes the new Resource Command metadata.

## Worn equipment and carrying mass (2.2)

Stats & effects now records actual worn armour quantity, powered support and a descriptive carrying container. Character Command reads the same inventory to calculate actual and hypothetical load. See [Physical condition guide](../shared/PHYSICAL_CONDITION.md).

### Equipment mass (2.2.1)

Use Mass classification in Stats & effects, the catalogue or acquisition editor. Negligible items count at 0.1 kg per unit, listed mass uses kg, zero mass is explicit, and unknown values remain flagged. Catalogue changes affect future acquisitions only. See the [physical condition guide](../shared/PHYSICAL_CONDITION.md).

## Combat loadout (2.3)
See [Combat loadout](../shared/COMBAT_LOADOUT.md) for structured attachment effects, mass, weapon readiness and ammunition links.

## Shared native equipment editing (v2.6)

Character Command and Resource Command use the same native equipment details and record dialogs from the shared equipment editor. The restricted dossier editor validates the complete resource state and saves through the Shared Campaign Core before reporting success. It restricts edits to the selected owner's existing item and preserves the ledger, account data and acquisition/sale links. No new storage keys or dependencies.

See [Equipment architecture](../shared/EQUIPMENT_ARCHITECTURE.md). Linked catalogue definitions now record a revision fingerprint; relink explicitly to adopt changes.
