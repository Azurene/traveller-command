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
