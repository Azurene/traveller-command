# Advanced Task Engine (3.1.3)

Reference: Mongoose Traveller Core Rulebook Update 2022, printed pp. 58–63 (task checks), p. 55 (Study Period). No rulebook tables or private catalogue data are bundled beyond numeric mechanics.

## Use

Open Character Command, select a Traveller, then Quick check calculator. Choose skill, speciality, characteristic and any conditional equipment effect. Effective skills, characteristics, armour proficiency, encumbrance, fatigue and gravity are supplied by the existing equipment and condition engine. Enter situational DM separately.

- **Boon/Bane (p. 61):** check either or both. Both cancel; additional sources of the same type do not stack. Normal checks accept a manual 2D total; Boon/Bane require three individual faces. Roll check generates dice. The preview shows exact ordinary target success probability before a roll, and Effect classification afterwards. A marginal failure remains a failure unless the Referee adjudicates a consequence.
- **Opposed (p. 62):** enter the opponent's combined DM, target, mode and dice or roll them. Compare Effects, not raw totals or ordinary success flags. Equal Effects are a standstill. Opponent modifiers are manual, not automatically retrieved from an NPC or other dossier. The displayed probability is for the primary check's target, not odds of winning the opposition.
- **Multiple tasks (p. 62):** each extra simultaneous task raises the difficulty one level. If the adjusted target would exceed the printed difficulty table, resolve manually rather than inventing a new level.
- **Task chains / working together (p. 63):** enter the previous Effect or comma-separated Effects of supporting participants. Each contributes the corresponding chain DM to the final check. Use last recorded Effect retrieves the most recent recorded task from Character Command history; confirm it is relevant. Do not enter the same support twice. The Referee decides which checks can be linked.
- **Timeframes (pp. 62–63):** choose the standard unit, then one step faster or slower (DM -2/+2). Endpoints cannot move beyond the printed table. Choose before rolling. Roll/enter a separate D6 for duration. Duration is not automatically applied. For parallel tasks advance only the actual elapsed interval once; record other checks without clock advancement. No automatic allocation to training or fatigue.
- **Record result:** explicitly confirm the roll and optionally clock advancement. Task details are added to Character Command's existing change log, with optional structured task metadata. A `task.resolved` global event contains a short summary. The transaction captures character, resource and tracker revisions, validates changed domains and commits history, clock and event together. A missing tracker must be initialized/saved before clock advancement. Clock thresholds and undo snapshots use the same helper as Campaign Tracker. Clock undo does not erase the historical check.

No automatic campaign edits occur while previewing or rolling. The application does not enforce physical dice honesty, prevent changing the task setup after rolling, or infer narrative consequences. Referee confirmation is authoritative. The record button requires a saved Traveller and rejects changed revisions; if a commit fails, follow the existing failed-draft recovery process. Reload other open tabs before editing the same domains.

Foundry's existing quick checks reuse the shared probability and roll engine; its NPC equipment modifiers remain manual. Lifepath uses the shared random dice helper without changing career-specific checks or natural-roll rules. Study Period checks reuse ordinary resolution; training remains an explicit eight-week workflow.

## Validation

Run `npm run test:tasks`, `npm run test:static`, `npm test`. The transaction tests use the existing IndexedDB test double. Test actual browser storage with the native diagnostic and a disposable campaign: record a check without time, then with time, confirm countdowns and history, reload and verify the global event. Test an opposed tie and a cancelled confirmation. The private catalogue requires no update.
