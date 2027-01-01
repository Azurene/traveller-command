# Traveller — Character Command

An offline companion to the Resource Command app for your Travellers. Built with plain HTML, CSS and JavaScript. No libraries, network requests, accounts or installation are required.

## Launch

1. Extract the entire ZIP to a permanent folder.
2. Open `index.html` in your browser. Keep all files together.
3. Use the same browser, profile and folder path each time. Do not use private browsing if you want persistent storage.
4. Export JSON at the end of each session. Import a saved JSON backup to resume on another browser or computer.

If your browser blocks storage or scripts for local files, use a local server instead. With Python installed, open a terminal in the repository root and run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

On Windows, `py -m http.server 8765 --bind 127.0.0.1` may be appropriate. Open `http://127.0.0.1:8765/` and choose Character Command. Stop the server with Ctrl+C. Use the same address/port each time; file and HTTP storage are separate. Export and import to migrate between them.

## Views

- Party overview: characteristic and skill matrices, live training count and missing specialities. Search all 39 core skills. Select a name to open their dossier.
- Character dossier: permanent and current scores, automatic DMs, recorded skills, notes, check calculator and printable overview. Add or adjust skills with a reason; confirm missing specialities before applying positive-level bonuses. Current scores can be reduced for injuries and restored for recovery.
- Training & study: start one project per Traveller, record completed weeks, resolve study checks and apply earned skill increases automatically.
- Change log: session-labelled changes, training outcomes, and manual edits. Enter the session/date at the top before recording changes.
- Rules & settings: reminders and reset to the empty starter (with confirmation).

## Training example

A Traveller has Deception 1. Start a Deception training project. The target is level 2, requiring two successful Study Periods. Record eight fully completed weeks and resolve the check using the actual 2D total (or the built-in roll button), EDU DM and any Referee-approved situational DM. On failure the eight weeks are consumed, but earlier successful periods remain. On the second success, the app changes Deception to 2 and closes the project.

A new skill starts at 0 after one successful Study Period. If the skill has specialities, choose one when training to level 1. Other branches are treated as level 0 once any branch is known. Athletics uses STR, DEX or END rather than EDU. Jack-of-all-Trades cannot be trained. The cap is 3 × (base INT + base EDU) total positive skill levels. No level-4 creation cap is imposed on post-career training. Training does not automatically increase characteristics. The Referee may manually edit scores or skills for other approved reasons.

Training weeks need not be consecutive; only count full weeks with at least eight hours of study daily. Do not count the same time twice. One active project per Traveller is a workflow choice; cancelling discards the current project progress. Use the minus-week control to correct a mistakenly logged week before resolving it. A resolved check is logged; if a major mistake occurs, restore a pre-change backup or make an explicitly documented manual correction. The app does not automatically track campaign calendar time.

## Data and sources

This public starter contains no character records. Restore your own Character Command backup or import individual Lifepath characters. Recorded DM differences are flagged against permanent scores; a difference may reflect a later characteristic edit.

Rules: Traveller Core Rulebook Update 2022, pp. 9 (characteristics), 16 (creation skill limits), 55 (post-career training), 58–72 (skills and tasks). Permanent scores are used for the skill cap as a Referee-friendly interpretation; current scores drive checks. The quick check calculator handles standard checks, not Boons, Banes or task chains. Permanent scores above 15 require Referee approval for exceptions; the app allows scores up to 99. This app is independent of Resource Command and does not change financial or equipment data.

## Files

- `index.html`: interface.
- `styles.css`: responsive dark theme and print layout.
- `app.js`: state, rules, validation and rendering.
- `campaign.json`: initial data in editable JSON format. Import this file to restore the empty starter or import a modified compatible seed.
- `seed.js`: identical initial JSON data wrapped in a JavaScript assignment so opening the HTML directly does not require fetch or a server.
- `README.md`: this guide.

Live data is saved in localStorage, not written directly to campaign.json. The export button downloads the complete current state (including training and change log). If storage is unavailable the app displays a warning and can still work in memory; export before closing. Avoid editing the same campaign in multiple tabs concurrently; there is no multi-user synchronisation. Import replaces current data after confirmation; export first.

## Verification

The app was exercised in Chromium with the HTML, CSS and scripts loaded into a test page and simulated localStorage. Tested: all 39 skills, characteristic edits, task checks, a level-2 training project with both successes and a failure, new Athletics 0 training using DEX, speciality confirmation, export/import and rejection of invalid JSON. Native file and local-server navigation were blocked by the test environment's browser policy, so actual on-disk browser persistence was not independently verified.

## Character transfer update

Use **Import character** to merge a Lifepath export or choose a character from a Lifepath backup. **Restore backup JSON** is for this app’s own full backup and replaces its data after confirmation. Existing records are matched by permanent ID or confirmed name; reimport preserves existing fields unless explicitly selected. Back up before upgrading.
The party can grow as characters are imported. Active training prevents replacement of skills.

## Connections update

- Each dossier has a Connections section and a quick-jump button. The sidebar Connections directory searches across all Travellers, including incoming links. Use the dossier map to navigate to linked Travellers.
- Add a named NPC, organisation or another Traveller; select a linked Traveller from the dropdown to establish an ID-based directional connection. Incoming connections are visible in the target dossier but do not imply reciprocal feelings. Unlinked names are searchable; matching names are not automatically merged or linked to Foundry.
- Use Edit to update relationship type, status, affiliation, location, dates, optional trust/loyalty (0–5), favors, known information and GM notes. Log interaction records the session/date and details. Archive hides a connection from the active map while retaining its history; restore it via Archived connections or the directory filter.
- New manual connections are private by default. Export known connections produces a Markdown list of only the selected Traveller's outgoing, nonarchived, explicitly known connections, with name/type/status/known information. Review it before sharing. The full app, print overview, history and JSON backups are GM-only, not password protected.
- New Lifepath imports automatically add career connections. On reimport, select Add missing career connections if desired; matching original imported records or existing name/type combinations are skipped. Existing relationships, including archived records, are not overwritten. Older Character Command backups acquire empty connection arrays and local dossier IDs automatically; existing free-text notes are not parsed. Add existing career contacts manually or reimport their Lifepath files. No live synchronization with Foundry.
- Storage key and backup version are unchanged. Keep private backups outside the public repository. Export a full backup before replacing files. Replace only index.html, app.js, styles.css, README.md and add connections.js; the supplied seed.js and campaign.json are unchanged public templates. As of v2.5, the transfer module lives in ../shared/character-transfer.js; update the entire suite together. Keep the parent suite-nav.css and launcher in place. No npm dependencies required.

### Upgrade verification

The connections update passed Node syntax checks and Chromium interface tests with simulated localStorage: old backup restoration, add/edit/link, incoming relationships, interactions, archive/restore, directory search, known-only Markdown export, storage restoration, full JSON round trip, Lifepath import/reimport, and starting training. Actual localhost navigation was blocked by the test environment; verify using your own npm server before publishing. Add `**/*_Known_Connections.md` to the repository-root .gitignore if you save these exports inside the repository (prefer storing exports outside it).

## Shared NPC directory update

Open **Connections** in the sidebar. Create a shared NPC, or import NPC identities from a Character Foundry version 1 JSON backup. The import previews names and skips archived NPCs and previously imported Foundry IDs; same-name entries are not automatically merged. Only identity fields are imported, not skills, finances, secrets or notes. No live synchronization.

- Select **Assign Travellers** on an NPC card, choose one or several eligible Travellers, set the initial relationship and optionally mark it known. Each Traveller receives an independent relationship. Existing and archived links are excluded; a matching unlinked name must be linked manually through its Edit form.
- Existing unlinked records can select a Shared NPC in Edit, or use Create shared NPC from this. Existing notes, history and ratings are preserved. One linked relationship per Traveller/NPC is allowed, including archived records. To resolve duplicate legacy records, review and archive/unlink them manually; no automatic merges.
- Edit NPC changes shared identity fields in all linked GM views. The individual recorded name and relationship-specific details remain separate (including the known name used in the known-only Markdown export).
- View shared NPC from a dossier opens the NPC card and its associated Travellers. Log group interaction copies a session-labelled event into each selected nonarchived relationship without changing trust, loyalty, visibility or relationship type.
- Backups retain the existing schema/version and storage key. New root `npcDirectory` and relationship `npcId` fields are initialized automatically for older backups; unlinked records stay unlinked. All full backups and shared NPC details are Referee-only. The public starter remains empty.
- No NPC deletion/merge or live Foundry sync in this version. Edit status to record an NPC's departure or death; archive individual relationships as needed.

### Installation

Export a fresh Character Command JSON backup before applying the patch. From the Git root, run `git apply --check <patch>` then `git apply <patch>` if it passes. The patch expects `docs/Traveller_Character_App/`. Alternatively replace the changed files from the application ZIP. Preserve the parent suite navigation stylesheet. Start your existing npm server and open Character Command. Existing data migrates when loaded; use Export JSON to keep a new backup. A separate private Session 1 migration is optional and must not replace newer progress.

### Verification of this update

Node syntax checks and Chromium tests (HTML and scripts injected, simulated localStorage) passed: old backup restoration, Foundry import/reimport, multi-Traveller assignment and select-all, duplicate protection including archived links, individual edits, shared location updates, group interactions, legacy linking and promotion, known-only Markdown export, JSON round trip and private migration. Original skills, characteristics and historical entries were checked during migration. Native localhost navigation was blocked; test actual browser persistence on your own npm server. The separate private migration links two uniquely matching names from the supplied backups; review these links. No additional relationships are created. Keep the private migration outside Git.


## Relationship map update

Open **Relationship map** in the sidebar, or use the shortcut in a dossier or Connections directory. The map reads existing directional relationships, not a second inventory of connections. Shared NPC IDs produce one node; unlinked names remain separate nodes until explicitly linked in the Connections editor.

- Drag nodes to arrange them, drag empty space to pan, scroll over the map or use the zoom buttons, and use Fit map to recenter. Select a node or arrow for details; open a dossier, NPC directory entry, or the existing relationship editor from the inspector. Keyboard: Tab to a node or edge, Enter/Space to inspect, arrow keys to move a focused node (Shift for larger steps). The accessible list offers another way to select nodes and edges.
- Search names, affiliations or locations; focus on a single person's direct relationships; filter by type, known-to-owner or GM-only; optionally include archived relationships or unassigned NPCs. Relationship labels can be hidden. Archived arrows are dashed. Clear filters restores the full active view.
- Manual node positions are saved in the same campaign JSON and localStorage. Reset layout clears only these positions. Filters, pan, zoom and selection are temporary. Old backups acquire an empty optional relationshipMap field. Invalid layout entries are discarded without changing relationship records.
- Export SVG saves the current filtered graph (fit to visible nodes, not the current zoom) with a legend. This is a **Referee-only** export: even known-to-owner filters can reveal shared NPC identities or other Travellers' connections. Use the existing per-Traveller known-connections Markdown export for player handouts. Keep all exports outside the public repository, or ignore `**/*_PRIVATE.svg`.
- No dependencies, network requests or private campaign data are added. This is an incremental update to the Shared NPC Connections version. Back up before upgrading.

### Relationship map verification

Node syntax checks and Chromium tests passed for empty state, older and shared-NPC backups, multiple directional relationships to one NPC, separate unlinked identities, archived and visibility filters, focus and search, node/edge inspection, opening the relationship editor, pointer dragging, keyboard movement, zoom/pan, layout reset, JSON export/restore, SVG export and mobile layout. The browser environment blocked native localhost navigation, so the interface was loaded with the same scripts and simulated localStorage. Verify real persistence and deployment in your browser. Large dense maps may require manual arrangement, zoom or filtering; the default layout is two-sided rather than a force-directed simulation.

## Relationship directions update

In Connections, select Edit on any existing relationship (or select a line in Relationship map and choose Edit relationship). Choose a direction relative to the dossier owner:

- Outgoing: owner to target (one arrowhead).
- Incoming: target to owner (one reversed arrowhead).
- Mutual: same relationship and ratings in both directions (two arrowheads).
- Undirected: association without arrowheads.
- Independent both ways: two separate arrows with independent type, status, trust, loyalty, favors, visibility and notes. The incoming fields appear when this mode is selected.

Direction is also available in shared NPC group assignment. The map can filter by direction; outgoing and incoming include the matching side of independent relationships. The Connections directory filters by record mode and displays full Referee cards, even when filtering for known relationships. Known-connections Markdown exports include only explicitly known active sides owned by the selected Traveller, not GM notes, hidden sides or history. Review before sharing.

Existing records migrate to outgoing without changing IDs, NPC links, ratings, history or map layout. Independent sides are part of one relationship record, with shared establishment metadata, archive state and chronological history; logging from a map line labels the relevant side. Switching away from independent mode retains the incoming fields privately for later reuse. Existing reciprocal Traveller records are not merged automatically; they may produce parallel lines. Group assignment creates independent copies for each selected Traveller. No storage key or backup version changes. All maps and full backups remain GM-only. Export a backup before updating.


## Shared Campaign Core (2.0)

This application now uses the suite-wide storage adapter. Existing application JSON exports and imports remain supported. Open the launcher for unified backup and selective restoration. See [shared core guide](../shared/README.md). Reload old tabs before editing after a restore or upgrade.

## Equipment effects (v2.1)

See [Equipment effects setup and rules](../shared/EQUIPMENT_EFFECTS.md). Existing records remain inactive until explicitly configured. The unified backup includes the new Resource Command metadata.

## Encumbrance and physical condition (2.2)

The dossier shows actual and hypothetical worn/carried mass, fatigue, gravity and condition history. Log activity from the Campaign Clock or manually; the quick check calculator includes applicable penalties. See [Physical condition guide](../shared/PHYSICAL_CONDITION.md).

### Equipment mass (2.2.1)

The actual and preview loadouts include negligible mass at 0.1 kg per carried unit. Unknown values remain flagged, and worn armour rules are unchanged. Configure mass in Resource Command.

## Combat loadout (2.3)
See [Combat loadout](../shared/COMBAT_LOADOUT.md) for modified item statistics, quick readiness, worn armour and saved loadouts.

## Edit equipment without leaving the dossier (v2.6)

Use **Edit equipment** on a combat card or expand an item in Resources & equipment. The shared native Stats & effects dialog opens inside the dossier, including attachments, weapon readiness, ammunition, condition, mass, activation, worn quantities and reference text. **Edit record** changes name, category, quantity, TL, availability, location and notes. Owner, reward status, financial values, purchases, sales and transfers remain in Resource Command. Changes are written to the existing resource account, not a second inventory; the dossier recalculates on close. Cancel discards edits. A stale save or storage failure leaves the form open; copy any unsaved input, close and reopen before retrying. Use the same HTTP(S) origin (e.g. localhost or GitHub Pages); direct file opening is not a supported suite storage environment. Close/reload any separate Resource Command tabs before editing.

The dossier now uses a single equipment model for the characteristics, combat, physical condition, equipment-assisted skills and quick-check views during each render or refresh. See [Equipment architecture](../shared/EQUIPMENT_ARCHITECTURE.md).
