# Traveller Command 2.0 — Shared Campaign Core

> **v3.0 storage update:** IndexedDB is now authoritative after explicit migration. See [IndexedDB migration and recovery](INDEXEDDB.md) before upgrading. Older localStorage descriptions below describe historical releases.

This is the first integrated release. The five interfaces remain independent, but they read and write through a common versioned storage adapter. No database, server-side processing or new npm dependencies.

## Upgrade safely

1. Before applying the patch, export fresh individual backups from all apps you use. Keep them outside the repository. Close all old tabs.
2. Apply the patch from the repository root. Run `npm start`, and use the same origin/browser profile as before. Open the launcher.
3. The launcher discovers legacy browser saves without modifying them. Opening an app validates and migrates its saved state to the shared namespace; its original legacy key is retained. Unsaved starter data is not included in backups. Campaign Tracker still needs a campaign loaded to start.
4. Use **Export selected applications** to create a single private JSON backup. All saved apps are selected by default. An app with no save is marked missing, not silently replaced with a blank starter.
5. To transfer devices or origins, select the unified backup in **Restore or consolidate backups**, select domains, and confirm. You may also select several individual app backups at once. Duplicate domains in a batch are rejected; choose one version of each.
6. Restore validates each selected domain with its existing application validator in a hidden, read-only same-origin frame. The current saved data is downloaded as a safety backup before the restore. Reopen all application tabs afterward. Unselected domains are retained. Use an HTTP server (npm start or GitHub Pages), not file://, for this restore workflow.

## Architecture and ownership

`campaign-core.js` owns storage keys, legacy discovery, shared snapshots, selective restore, identity matching and cross-domain read helpers. Each application retains its original schema, validators and state management. Domain saves are separate keys within a shared generation, avoiding cross-domain whole-snapshot overwrites. A restore stages a complete new generation and then switches the active pointer. Old legacy saves remain untouched; they are not live mirrors of the new data. Do not downgrade to old code without exporting current backups first.

| Domain | Owns |
|---|---|
| Character Command | Traveller dossiers, skills, training, connections, map layout |
| Resource Command | Accounts, transactions, equipment, catalogue |
| Character Foundry | NPC dossiers and linked NPC identity fields |
| Campaign Tracker | Sessions, time, trackers, discoveries and countdowns |
| Lifepath | Character creation library |

Unified export: `schema: traveller-command`, `version: 1`, `metadata` (export timestamp, session, currency, TL, saved timestamps, tracker filename), `applications` (native application JSON objects). Missing domains are omitted. Each app's original export still works.

## Cross-application use

- **Character dossier:** Resources & equipment shows live GU balance calculated from opening balances and the ledger, shares, passages, inventory, statistics, attachments, reference sections and notes. It is read-only; edit in Resource Command. Accounts match by shared Lifepath ID or explicit dossier ID first. A unique compatible name is a provisional fallback and is labelled. In Resource Command > Campaign settings > Traveller dossier links, explicitly select the dossier and save. This does not rename accounts or modify ledger entries.
- **NPCs:** Character Command reads Foundry NPC identities on render. New active NPCs are added to the in-memory directory with stable Foundry-derived IDs; existing imported IDs are retained. Name, role, faction, location and status follow Foundry for linked NPCs; edit those fields there. Contact details, local notes and relationship-specific details stay in Character Command. Shared NPC identities are persisted on the next Character Command save; a unified backup can also reconstruct them from Foundry. Archived linked NPCs are labelled Archived; removed Foundry records are retained in the relationship directory. Same-name identities are never merged automatically. Existing unlinked connections can be linked manually through their editor.
- **Shared time:** The header displays the current tracker session and elapsed time. Character and Resource Command can explicitly adopt the tracker session label for subsequent logs. Existing historical labels are unchanged. Elapsed time is not automatically training credit.
- **Lifepath:** Use Import saved Lifepath in Character Command, Resource Command or Foundry to open the existing import preview and confirmation without exporting a file. Each destination is still confirmed separately. Existing ID matching and protection of progress apply.
- **Refresh:** On navigation/render, shared references are read from storage. An open dossier refreshes its resource panel on resource changes; the Connections directory refreshes on Foundry changes when no editor or filter is active. For other views (including the map), use Refresh shared view in Character or Resource Command. The header indicates cross-tab changes. If the same domain changed elsewhere, export any unsaved work and reload; stale writes are rejected. Avoid simultaneous edits to the same domain or restoring while other tabs are editing. Browser localStorage does not provide a transactional compare-and-swap, so simultaneous writes are not guaranteed safe.

## Privacy and limits

- Browser origin and profile are the storage boundary; localhost and GitHub Pages are separate. No cross-device or multiplayer synchronization. Same-origin apps can read the shared data; the Referee suite is not password-protected. Use a separate browser profile for players.
- No new private campaign records or rulebook text are bundled in this update. Keep unified JSON, individual backups and private maps outside the public repository. Existing repository content is not a licensing audit.
- Storage quota is browser-dependent; restore temporarily needs space for both generations. A failed staging write leaves the previous generation active. Export before any restore. If existing saved data is corrupt and cannot be read, preserve it separately and seek recovery rather than clearing browser storage blindly.
- Deferred: automatic training-time allocation, equipment-derived skill modifiers, atomic multi-domain Lifepath registration, fully normalized entity schema, global event history, multi-campaign profiles and live collaboration. The shared foundation does not change rules calculations or automatically grant skills.

## Verification

Run `node docs/shared/core-tests.js` from the repository root. The core tests use in-memory storage. Existing app validators and interfaces were exercised with the supplied Session 1 backups in Chromium using simulated localStorage. Native HTTP navigation was blocked in the development environment. The launcher restore and invalid-backup rejection were tested using inline validation frames with simulated storage; verify the native HTTP iframe loading and cross-tab persistence on your local npm server before deployment.

## Equipment effects (v2.1)

See [Equipment effects setup and rules](EQUIPMENT_EFFECTS.md). Resource Command owns all effect configuration; derived statistics are not persisted as character data.

## Physical condition (2.2)

See [PHYSICAL_CONDITION.md](PHYSICAL_CONDITION.md) for worn/carried equipment, fatigue, gravity, clock allocation and condition penalties. The existing equipment test command includes the new regression tests.

## Combat loadout (2.3)
See [Combat loadout](COMBAT_LOADOUT.md).

## Dossier equipment editing (v2.3.1)

Since v2.6, both applications mount the same native equipment dialogs from `equipment-editor.js`; the v2.3.1 iframe bridge has been removed. The resource validator, selected-record guard and shared storage stale-write protection are applied before acknowledging a save. The editor is intentionally limited to existing equipment. Run `node docs/shared/dossier-equipment-tests.js` from the repository root; it is also included in the existing equipment test suite.

## Master equipment catalogue (2.4)

See [MASTER_CATALOGUE.md](MASTER_CATALOGUE.md) for private import, compatibility, migration and limitations.

## Shared architecture (v2.5)

See [ARCHITECTURE.md](ARCHITECTURE.md). The core now delegates storage access and shared schema/migration logic to separate modules. Native app validators and the v2.4.1 save safeguards remain in place. IndexedDB and asynchronous transaction coordination are deferred.

## Equipment architecture (v2.6)

See [EQUIPMENT_ARCHITECTURE.md](EQUIPMENT_ARCHITECTURE.md) for native editing, compatibility validation, catalogue revision tracking and tests.

## Performance optimization (v2.7)

See [PERFORMANCE.md](PERFORMANCE.md) for cache semantics, indexed lookups, pagination, relationship-map updates and regression tests.

## Interface consolidation (v2.8)

See [INTERFACE.md](INTERFACE.md) for shared CSS ownership, native dialog helpers, accessible navigation, scrollable tables and the dossier view module.
