# Traveller Campaign Toolkit

One static repository containing five independent Traveller applications. The root `index.html` is the launcher. No build step, server-side code, account system, API keys or external libraries are required.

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

1. Extract the repository ZIP. Open the `traveller-campaign` folder and upload its **contents** (not an extra enclosing folder) into your GitHub repository's root. Keep all application directories intact. Ensure `.nojekyll` and `.gitignore` are included; your file manager may hide dotfiles.
2. Review the source and your rights to redistribute the game-rule data before making the repository or site public. No rulebook PDF or private character sheets are included. This is an unofficial utility, not an official Traveller product. No redistribution license for third-party material is granted by this package.
3. Commit to `main`. In the repository's Settings > Pages, choose **Deploy from a branch**, then `main` and `/ (root)`. Save. GitHub will publish a URL such as `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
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

Open the root `index.html` in a browser. For more predictable storage behavior, serve the entire repository from a local HTTP server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit `http://127.0.0.1:8000/`. Keep using the same origin and browser profile. Local file and HTTP storage are separate.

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
node transfer-tests.js
node Traveller_Lifepath/tests.js
```

All applications retain their own source and JSON formats. The root launcher uses relative links so project Pages subpaths work without configuration.


## Traveller Command 2.0 — shared campaign core

See [Shared Campaign Core](shared/README.md) for migration, unified backup, domain ownership, cross-app references and limitations. Start the suite with `npm start` from the repository root. Use the launcher for unified backup/restore. Keep the same browser profile and origin. Close old application tabs before upgrading or restoring.

## Equipment effects (v2.1)

See [Equipment effects](shared/EQUIPMENT_EFFECTS.md) for activation, effective characteristics, Expert software and the quick check calculator.
