# Task & Dice Workspace (3.1.3a)

Package version: `3.1.3+workspace.1` (SemVer build metadata; the next numbered release is 3.1.4).

Open **Task & Dice** in Character Command, use the launcher shortcut (new browser tab), or choose **Open Task & Dice** in a dossier. All paths use the existing Advanced Task Engine (Core Rulebook Update 2022, pp. 58–63). No additional campaign domain, schema migration, dependencies or catalogue data are introduced.

- Select a saved Traveller, an active Foundry NPC, or Manual check. Traveller checks use the same equipment, skill and physical-condition calculation as dossiers. NPC checks use recorded characteristics and skills; enter NPC equipment/condition DMs manually. Manual checks use Other DM as the complete modifier before task chain/time modifiers.
- The existing advanced controls support opposed checks, Boon/Bane, task chains, duration and confirmed clock advancement. Record a result explicitly to commit history, event and any confirmed clock change atomically. NPC and manual results are recorded in Character Command history without modifying NPC records. A successful recording clears the dice to prevent accidental duplicate records.
- Free rolls accept `2D`, `4D-2`, `1D20`, `D66`, `3D Boon` and `3D Bane`; 1–100 dice, 2–100 sides, modifier ±999. D66 preserves dice order. Free rolls never advance the clock. Explicitly record a free roll to add it to campaign history and the event log. A recorded free roll cannot be recorded again without another roll.
- Party comparison uses the same check inputs for all saved Travellers, excludes individual conditional equipment effects, and reports incomplete loads. It compares ordinary target success probabilities, not opposed-win odds.
- Recent rolls are private, in-memory, tab-local (30 entries); manual task rolls can be kept using the dedicated button. Use the last private or recorded Effect for task chains. Saved presets and last participant/skill/characteristic selection use a separate browser preference key, not the campaign database or unified backups. Check presets retain skill, speciality, characteristic, difficulty, action classification, Boon/Bane and Other DM, not rolled dice, timing, clock confirmation or supporting Effects. Free presets store the expression only. Preferences may be lost when website data is cleared.
- Ctrl/Command+Enter rolls a task check; Alt+R rolls free dice. Shortcuts apply only inside the workspace and not in open dialogs. Changing participants clears check dice and clock confirmation. Relevant external domain updates clear existing dice and refresh the calculation. If the session has changed, reload before recording.

## Validation

Run `npm run test:workspace`, `npm run test:static`, then `npm test`. Open `Traveller_Character_App/index.html#task-dice` from the running server. Test with a disposable campaign before recording actual results, especially clock advancement and cross-tab updates. Native browser database persistence requires local verification.
