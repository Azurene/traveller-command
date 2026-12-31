# Traveller Character Foundry

Offline referee utility for quickly creating NPCs and manually building more detailed characters for Traveller Core Rulebook Update 2022.

## Start

1. Extract the ZIP and keep all files together.
2. Double-click `index.html` in a normal browser window.
3. Select a role, experience level, faction and location. Click **Generate & save**.
4. Edit the character in the dossier tabs. Changes to text fields save as you type; numeric fields save when committed (e.g. Tab or clicking elsewhere).
5. Use **Backup JSON** after each session. Restore a backup with **Restore / load JSON**.

No account, external library, internet connection or server is required by the app. Browser support for local-file storage varies. If your browser blocks `file:` storage, the app warns you; you can still export JSON. Alternatively, if Python 3 is installed, open a terminal in this folder and run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/` in the browser. On Windows, `py -m http.server 8765 --bind 127.0.0.1` may work instead. Stop the server with Ctrl+C. Keep using the same browser profile and URL; changing the port, folder, browser or origin can change which storage is available. Export a backup before switching.

## Creation methods

- **Quick NPC (experience):** Uses the simplified experience baseline on pp. 92–93. Select Green (0), Average (1), Experienced (2), or Elite (3). Each starts at 7 in all six characteristics; the successive experience stages add 1, 2 and 3 points across the role's priority characteristics, cumulatively. The app supplies the corresponding combatant/non-combatant baseline skill package, then adds role-specific skills at the same level. Transport, speciality and characteristic assignments are suggested defaults, not mandatory choices.
- **Rolled character (2D6):** Rolls six characteristic scores in order, starts at age 18 with no skills. Assign background skills manually using the allowance shown on Overview (EDU DM + 3), then record career terms and outcomes.
- **Blank / manual builder:** Starts at age 18 with scores of 7 and no skills. Edit every field as needed.

Quick NPC role templates, suggested gear, names, ages and narrative hooks are original referee aids, not official career tables. They do not establish campaign canon. Generated gear is a placeholder until you choose actual models, TLs, prices and game statistics. The starter library is empty; existing player and NPC records are not automatically imported.

## Dossier tabs

- Overview: identity, faction, location, narrative status, characteristics, automatic DMs, UPP, background skill allowance, skill capacity, cash, shares and pension.
- Skills & checks: all 39 core skills, speciality entry, editable levels, untrained and Jack-of-all-Trades modifiers, 2D6 checks, Boons/Banes, success probability and Effect. The calculator uses the chosen characteristic, not a fixed skill/attribute pairing.
- Story & relationships: public description and personality; private motives, secrets, allies, rivals, contacts and GM notes.
- Career & benefits: manually record terms, rank, events, rewards, and use 1D6, 2D6 or D66 dice. This is not a fully automated lifepath generator. Consult the rulebook for qualification, education, advancement, survival, mishaps, events, ageing, mustering out and skills packages. Record changes to age, skills, attributes and resources separately.
- Equipment: quantity, TL, unit value and notes; TL warnings use the configurable campaign purchasing ceiling. No cash is deducted automatically.

Use the library search and filters to find characters. Duplicate a character to reuse a template. Archive to hide an inactive record without deleting it. Delete requires confirmation. The GM Markdown dossier includes stats, career, resources and private notes. The public Markdown profile omits private fields and game statistics; review its public identity, location, faction and description before sharing.

## Local storage and backups

The app saves the complete library and settings to `localStorage` under `traveller-character-foundry-v1`. It restores the last valid saved library on opening. It is separate from Campaign Tracker, Resource Command and Character Command; there is no automatic synchronization. If stored data is malformed, autosave pauses until a valid JSON file is restored. If storage fails, export JSON before closing.

`campaign.json` is the editable starter dataset. `seed.js` is an embedded copy for offline double-click use, so the app does not need to fetch local JSON. To use edits to `campaign.json`, select **Restore / load JSON** and choose the edited file. A previously saved browser library takes precedence on launch. Import replaces the whole library after confirmation; export your current library first. Invalid JSON is rejected without changing the current library. Backups contain both character records and role/settings data. The application cannot directly overwrite your JSON file on disk.

For custom templates, export your current library, edit its `settings.roles` array, then restore it. Each role has a unique `name`, `combatant` boolean, three distinct `priority` attributes, `profession`, `skills` array of `{skill, specialty}` objects and a semicolon-separated `gear` suggestion string. You can also edit `settings.skills`, names, traits, motives and secrets. Keep the schema and version fields unchanged. Use the in-app settings dialog for currency, TL, faction and location suggestions.

All files are local and unencrypted. JSON backups include GM secrets. Keep them private; do not send a complete backup to players. Clearing browser storage or using a different browser may remove access to saved data. Avoid simultaneous editing in multiple tabs (last save wins).

## Rule references and scope

- Core Rulebook p. 9: characteristics, DMs and background skills.
- p. 18: career skill limits; p. 55: post-career training (not automated here).
- pp. 58–72: skills, specialities and task checks.
- pp. 92–93: NPC experience baseline and referee customization.
- Campaign defaults: Gold Units (GU), 1:1 with Credits; TL10 purchasing ceiling. Faction and location suggestions are editable.

The app warns about the Traveller total skill-level limit and, for PC records, skill levels above the normal creation cap of 4. It allows referee overrides. Scores above 15 are permitted for exceptional or augmented characters. Training progress belongs in Character Command; this app focuses on creation and NPC records.

## Verification

JavaScript syntax and automated logic tests passed for all eight experience/type combinations, characteristic DMs, skill speciality and untrained handling, Jack-of-all-Trades, JSON validation, storage round-trip using a mock, corrupted-storage protection, manual and rolled creation, and private-field omission from public exports. Direct browser navigation to local files and localhost was blocked in the development environment, so real-browser UI, downloads and persistence have not been independently verified there.

## Character transfer update

Use **Import character** to merge a Lifepath export or choose a character from a Lifepath backup. **Restore backup JSON** is for this app’s own full backup and replaces its data after confirmation. Existing records are matched by permanent ID or confirmed name; reimport preserves existing fields unless explicitly selected. Back up before upgrading.
Imported background is private by default. Source creation rolls are retained in the dossier backup; gear selections are review placeholders.


## Shared Campaign Core (2.0)

This application now uses the suite-wide storage adapter. Existing application JSON exports and imports remain supported. Open the launcher for unified backup and selective restoration. See [shared core guide](../shared/README.md). Reload old tabs before editing after a restore or upgrade.
