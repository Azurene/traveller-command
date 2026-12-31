# Traveller Lifepath

Offline player-character creation companion for Traveller Core Rulebook Update 2022. Designed for J's campaign: Gold Units (GU), 1:1 with Credits, and TL10 as the default equipment ceiling. No existing player characters or NPCs are preloaded.

## Start

1. Extract the ZIP. Keep all files in the same folder.
2. Open `index.html` in your browser. No internet or external libraries are needed.
3. Select **New Traveller**, enter a name, then roll characteristics. You can reorder the six rolled values by editing the six score fields before confirming. The app checks the pool; manual scores require confirmation.
4. Choose background skills, then follow the Lifepath steps. The **Dice entry** control in the sidebar allows you to use physical dice instead of the built-in roller. Enter raw dice totals, not modified results.
5. Use **Manual adjustments** for event outcomes and Referee-approved corrections. Use **Benefits & gear** to record equipment choices and finances. Export the completed Markdown sheet for your campaign records.

## What is automated

- Human characteristic generation and DMs (p. 9), background skill count and level 0 awards.
- University and Army, Marine and Navy academies (pp. 16–17): entry, skill selection, graduation, honours and relevant career bonuses.
- All 12 standard careers (Agent, Army, Citizen, Drifter, Entertainer, Marine, Merchant, Navy, Noble, Rogue, Scholar, Scout) and all 36 assignments (pp. 21–45). Career tables are drawn from the supplied rulebook. Qualification, age penalties, draft, basic training, career training, survival, rank bonuses, advancement, commission and mustering out.
- Four-year terms, rank-related benefit rolls, maximum three cash rolls, Gambler cash modifier, characteristic increases, ship shares, TAS duplicate membership conversion, career pensions and ageing (pp. 46–49).
- Skill creation limits: level 4 and total levels no greater than 3 × (INT + EDU). General level 0 and specific specialities are distinct. For a fixed-level award, the higher existing level is retained; an unnumbered award increases by one.
- Career events, mishaps, education events and life events: rolls display the relevant rulebook entry, with notes and supplementary dice/check tools.

## Where player / Referee decisions are required

This is a guided creator, not an unattended character generator. Events and mishaps often offer choices, conditional rolls, injuries, contacts, additional training or forced career changes. Read the displayed entry, apply changes in Manual adjustments, record notes, and confirm the event. On failed survival, the default is loss of the term benefit and departure; override these only if the entry permits it. Use the event promotion/commission buttons only when the event grants one. Extra DMs and benefit entitlements can be entered manually. Event notes and the main event controls persist when switching tabs.

- Special careers (Prisoner, Psion), nonhuman species modifiers, anagathics, exceptional career changes, forced drafts, medical bills and unusual event sub-tables are handled manually with the book. The manual-term option records a four-year term but does not calculate its rank, career qualification history, benefits or skill awards. The Referee must adjust these as needed. Ageing crisis survival and medical debt need Referee review.
- Connections and group skill packages are manual. Connections allow up to two distinct linked Travellers, no Jack-of-all-Trades and no skill raised above 3 by that rule (p. 19). Coordinate these with the existing party. The ordinary skill editor does not enforce these special limits.
- Benefits with alternative outcomes prompt for a choice. Equipment benefits are recorded as entitlements; the app displays their original limits and the campaign TL ceiling but does not enforce item prices or availability, automatically exchange repeated benefits for skill increases, calculate spacecraft mortgages, or deduct purchases. Record the choice, adjust skills/resources, and consult pp. 47–48. The 10,000 GU pre-adventure purchase limit is per item (p. 46).
- Cash benefits are capped to table rows 1–7 when modified rolls exceed the table; this is a practical adjudication. Unused share dividends, multiple ship benefits, debt repayment and other special finances are manual. Ordinary ageing uses the number of total terms; below the printed minimum result the most severe listed result is applied.
- The app uses a human baseline; species is a descriptive field. For alternate species or augmented characteristics beyond 15, use the rulebook and record exceptions separately. No automated post-career training is included; use Character Command for that.

## Saving and backups

- Each confirmed action saves the entire library to `localStorage` under a dedicated key. Reopening the same browser and file location should restore it. A status label warns if saving fails.
- **Backup JSON** downloads the complete library, including the career tables, in-progress characters, pending awards, notes and roll history. **Restore JSON** validates basic structure and replaces the local library after confirmation. Back up first.
- **Character JSON** exports the selected character in a single-character Lifepath backup; restoring it replaces the current library, so preserve a full backup first. **Export sheet** downloads a standard Markdown sheet with tables, career history and roll history. It is not automatically compatible with the other campaign apps' JSON schemas.
- `campaign.json` is the editable initial dataset. `seed.js` contains the same data embedded for offline launch without a local-file fetch. To use edited JSON, select Restore JSON. Editing the original JSON does not overwrite local storage, and the browser never writes directly to that file.
- Local storage can be lost when clearing browser data, using private browsing, changing browsers, moving the folder, or switching between file and HTTP URLs. Backups are the portable source of truth.

If your browser blocks local-file storage, open a terminal in the extracted folder and run `python3 -m http.server 8000` (Windows: `py -m http.server 8000`), then visit `http://localhost:8000`. This serves only local files; no internet is needed. Keep the same URL/port for subsequent sessions.

## Files

- `index.html`: interface
- `styles.css`: responsive dark theme
- `engine.js`: rule calculations
- `app.js`: guided workflow, state, rendering and storage
- `campaign.json`: editable data
- `seed.js`: offline copy of initial data
- `tests.js`: optional Node.js logic smoke tests (`node tests.js`)

## Validation and scope

The rule data was extracted from the supplied 2022 rulebook, with rank table extraction corrections. All 36 standard assignment checks were parsed; JavaScript syntax and rule helper tests passed. A browser DOM test using inline assets and simulated storage exercised an Agent term from characteristics through mustering out and JSON restore. Direct navigation to local files and test HTTP URLs was blocked in the test environment, so actual native browser persistence and file download behavior were not independently verified. The full range of career events and unusual edge cases has not been exhaustively playtested. The app is a Referee aid; the book and Referee rulings take precedence.

## Character transfer update

Use **Export for other apps** for a portable character JSON. The original Character JSON and full backup formats are unchanged. The receiving apps also accept older Lifepath exports.


## Shared Campaign Core (2.0)

This application now uses the suite-wide storage adapter. Existing application JSON exports and imports remain supported. Open the launcher for unified backup and selective restoration. See [shared core guide](../shared/README.md). Reload old tabs before editing after a restore or upgrade.
