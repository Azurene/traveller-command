# Traveller Campaign Toolkit

> **v3.1.4:** [Task & Dice Workspace](shared/TASK_WORKSPACE.md) and [coordinated character registration](shared/INTEGRATION.md) — dedicated task checks, free dice, D66, party comparison, presets, explicit result recording and atomic Lifepath registration.

> **v3.1.3:** [Advanced Task Engine](shared/ADVANCED_TASKS.md) — Boon/Bane, probabilities, task chains, opposed checks and confirmed clock advancement.

> **v3.1.2:** [Core Rules Corrections](shared/CORE_RULES.md) — armour, software, training and Lifepath fixes.

> **v3.1.1 integration:** See [Campaign Integration Foundation](shared/INTEGRATION.md) for coordinated transactions, event history, integrity diagnostics and CI. No database migration required.

> **v3.1 stabilization:** See [Database health, recovery and privacy checks](shared/STABILIZATION.md). Existing IndexedDB databases do not need another migration.

> **v3.0 storage update:** IndexedDB is now authoritative after explicit migration. See [IndexedDB migration and recovery](shared/INDEXEDDB.md) before upgrading. Older localStorage descriptions below describe historical releases.

One static repository containing five Traveller applications with a shared campaign core. The `docs/index.html` file is the launcher. No build step, production server-side code, account system, API keys or external libraries are required.

This repository edition deliberately starts with empty personal records and generic templates. It retains GU, TL10, the Connected Suite character transfer format, and the original localStorage keys. The private campaign starter data is delivered in a **separate ZIP**. Do not commit that ZIP or your own backups to this repository.

## Applications

| Folder | Application | Function |
| --- | --- | --- |
| `Traveller_Lifepath/` | Lifepath | Guided player character creation and portable JSON export |
| `Traveller_Character_Foundry/` | Character Foundry | NPC generator and character dossiers |
| `Traveller_Character_App/` | Character Command | Attributes, skills, training and party comparisons |
| `Traveller_Resource_App/` | Resource Command | GU, accounts, inventory, benefits and transactions |
| `Campaign_Tracker_Autosave/` | Campaign Tracker | Consequence trackers, session discoveries, notes and history |

The Campaign Tracker is the previously packaged Autosave Edition. The separately supplied optional countdown code is not included because no integrated version was provided. If you installed it yourself, preserve that modified source before upgrading. Its saved JSON extension fields can still be retained in a backup; this version does not display or advance them.

## Publish to GitHub Pages

1. Keep the repository layout intact: `docs/` contains the launcher and all five applications. Keep `docs/.nojekyll` and the repository-root `.gitignore`; your file manager may hide dotfiles.
2. Review the source and your rights to redistribute the game-rule data before making the repository or site public. No rulebook PDF or private character sheets are included. This is an unofficial utility, not an official Traveller product. No redistribution license for third-party material is granted by this package.
3. Commit to `main`. In the repository's Settings > Pages, choose **Deploy from a branch**, then `main` and `/docs`. Save. GitHub will publish a URL such as `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
4. Open the root URL to use the launcher. Share the direct `Traveller_Lifepath/` URL with players if desired. The other applications are still reachable by URL: the launcher labels are not access controls.

Alternatively, from inside the extracted folder, with Git installed and an empty remote repository created:

```sh
git init
git add .
git commit -m "Initial Traveller campaign toolkit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## Run locally

From the repository root (the directory containing `package.json`), with Node.js 22 or newer:

```sh
npm start
```

No npm install is required. Open the printed address, normally `http://localhost:3000/`. The built-in Node server serves `docs/` only, binds to loopback and disables caching. Refresh the browser after editing application files; stop the server with Ctrl+C. Use `PORT=8000 npm start` on macOS/Linux to choose another port, or `node server.cjs` to start without npm. Keep the same origin and browser profile to retain your data; use the unified backup to move between origins. The shared restore workflow requires HTTP(S), not `file://`.

## Migrate existing campaign data

Before switching to the hosted site, export a complete JSON backup from **each** existing app. These are your authoritative live records. Opening the hosted site will not automatically retrieve data saved in local files or on another origin.

Use each application's full backup restore control to import its corresponding backup. Do not use **Import character** for an entire app backup, except when deliberately selecting one Lifepath character to merge. If you have no newer backups, use the corresponding JSON file from the separate private starter ZIP; those are original starting datasets, not current session progress. Resource Command starts with only an empty Party fund, Character Command starts with no Travellers, and Campaign Tracker requires loading a JSON file. The generic `campaign.json` files are safe blank starters, not your live campaign.

| App | Restore control |
| --- | --- |
| Lifepath | Restore JSON |
| Foundry | Restore backup JSON |
| Character Command | Restore backup JSON |
| Resource Command | Restore backup JSON |
| Campaign Tracker | Load / Restore JSON |

Confirm the expected character counts, GU balances, equipment and tracker levels before making changes. Export fresh backups after migrating.

## Add a new player

1. Player creates their character in Lifepath and chooses **Export for other apps**.
2. Referee receives the individual character JSON privately.
3. In Foundry, Character Command and Resource Command, use **Import character** to add the same character. Review the preview before confirming.
4. Reimport matches by permanent ID or explicitly confirmed name. Existing data is preserved by default. Active training blocks skill replacement; Resource Command does not replace cash or the transaction ledger on reimport.

The apps do not automatically synchronize subsequent changes. Free-text equipment and benefit choices require Referee review. See each app's README for its original rule and workflow details.

## Storage and confidentiality

- Browser storage is scoped to the website origin and browser profile. The five apps use distinct keys, but scripts on the same origin can access that origin's storage. A shared browser profile is not a privacy boundary. Use a dedicated Referee browser profile and do not share it with players.
- No private data is uploaded to GitHub by the applications. Backups are ordinary, unencrypted downloads. Keep them outside the repository and do not publish them as site assets. `.gitignore` is a safeguard, not access control, and does not protect files already tracked or manually uploaded through GitHub.
- A private repository does not by itself guarantee private Pages hosting. Check your plan and site visibility before publishing. There is no Referee login in this suite.
- GitHub Pages updates preserve local data only when the origin and storage keys remain the same. Clearing site data, using another browser/device or switching origin requires restoring a JSON backup. Avoid editing the same app in multiple tabs.
- Reset buttons reset to the bundled starter, which is intentionally empty for private records. Restore your own backup to recover your campaign.

## Tests

With Node.js installed, from the repository root:

```sh
npm test
```

All applications retain their own source and JSON formats. The launcher uses relative links so project Pages subpaths work without configuration. Publish the `docs/` folder from `main`; the development server is not part of the published site.


## Traveller Command 2.0 — shared campaign core

See [Shared Campaign Core](shared/README.md) for migration, unified backup, domain ownership, cross-app references and limitations. Start the suite with `npm start` from the repository root. Use the launcher for unified backup/restore. Keep the same browser profile and origin. Close old application tabs before upgrading or restoring.

## Equipment effects (v2.1)

See [Equipment effects](shared/EQUIPMENT_EFFECTS.md) for activation, effective characteristics, Expert software and the quick check calculator.

### Task & Dice Workspace (3.1.4)

Open the launcher shortcut or Character Command's Task & Dice tab for a dedicated roller. See [workspace documentation](shared/TASK_WORKSPACE.md) for presets, NPC limitations, private rolls and recording behaviour.
