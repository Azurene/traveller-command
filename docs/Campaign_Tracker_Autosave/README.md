# Campaign Tracker — autosave edition

Open index.html and import campaign.json once (or import your latest backup). Every tracker change, discovery, note, session selection, undo and reset saves immediately to localStorage. Reopening the same page in the same browser/profile restores the last campaign. Backup JSON exports the complete campaign with a timestamp; Load / Restore JSON replaces the active campaign after confirmation. Reset also saves immediately, so back up first.

Browser storage is not a backup. Private browsing, clearing site data, changing browsers or moving the folder may lose access to it. Local file storage behavior varies by browser. If needed, run `python3 -m http.server 8000` in this folder and open http://localhost:8000 in your browser. Use the same address and port each time. No internet is required. If saving fails, the app displays a warning and retains changes in memory until you close the page; export JSON before closing. The original campaign.json is never overwritten. Use one active tab to avoid conflicting saves.


## Shared Campaign Core (2.0)

This application now uses the suite-wide storage adapter. Existing application JSON exports and imports remain supported. Open the launcher for unified backup and selective restoration. See [shared core guide](../shared/README.md). Reload old tabs before editing after a restore or upgrade.
