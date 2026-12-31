# Traveller Command 2.3 — Combat loadout

This update targets 2.2.1 Equipment Mass. No changes to package files, server, storage keys or backup version. Export a unified private backup before updating. Close Resource Command tabs before changing equipment from Character Command; an already-open Resource Command tab must reload before editing, as with other shared writes.

## Configure an item

Resource Command > Equipment & rewards > Stats & effects:

- Weapons: confirm condition and availability, set required hands (one or two), readiness, loaded ammunition/charges and linked spare ammunition records. The link is a referee-confirmed association, not automatic compatibility or ammunition consumption. The original remaining-supplies field is preserved separately.
- Attachments: set Installed and explicitly approve compatibility before mechanical modifiers apply. Existing attachment descriptions are not interpreted automatically. Set damage/range replacement text, numeric capacity/protection/radiation adjustments, traits to add/remove, and optional conditional attack DM with exact skill/speciality and condition. Do not repeat effects already included in the base statistics or mechanical effects. Conflicting replacement values retain the base and warn. Trait removal takes precedence over addition. No automatic rulebook compatibility database is supplied.
- Attachment mass: Included (already counted in base or a separate carried record), Additional (enter kg or Negligible), or Review. Installed additional mass is counted even if compatibility is not approved; unknown installed mass is flagged. Uninstalled accessories must be represented separately if carried. Each stack assumes identical configurations on every unit; separate differently configured units into separate inventory records. Only one weapon per stack can be wielded.
- Armour: specify worn quantity and activation. Installed approved protection/radiation adjustments apply to the recorded statistic, or to the first explicit effect of that kind if present. Existing stacking rules remain in force. Worn mass reduction and powered support apply to the combined recorded item and installed accessory mass. A stored item contributes no carried mass.

## Character dossier

The Combat loadout panel appears below characteristics. It shows effective protection/radiation, occupied hands, known load, weapon and armour cards, modified stats, attachments, ammunition and expandable base/reference information. Cards show configured item statistics even when not wielded or worn; the top defensive totals reflect active equipment only. Conditional attack modifiers are selectable in the existing quick check calculator only when the weapon is wielded, serviceable, hand slots valid and the exact skill matches. The referee still checks the condition and selects the modifier; it is not a universal attack bonus. Existing legacy weapon effects retain their old activation until explicit readiness is set.

Quick readiness and worn-quantity controls update the authoritative Resource Command inventory and record an equipment history entry; they do not change cash, transactions, ownership or permanent character stats. Holstered/slung/packed weapons count at full mass and are inactive. Stored weapons do not count. A two-handed weapon occupies both slots; conflicts are rejected when wielding. No combat action or reload timing is automated. Unknown hand requirements must be configured first. Lost/unavailable equipment cannot be made ready by these controls.

Save a named loadout to capture weapon readiness and armour worn quantity/availability for the linked account. Apply or delete a preset from the dossier. Presets do not restore ammunition, ownership, condition, attachment configuration or unrelated items. Unspecified weapon readiness is left unchanged when applying a preset. Missing/transferred items or hand conflicts reject the application without saving partial changes. New items are not automatically added to old presets. Loadouts are included in Resource Command and unified JSON backups.

## Tests

`node docs/shared/combat-loadout-tests.js` or the existing `npm run test:equipment` runs the new regression tests. `npm test` runs the existing suites if the dependency-free server patch is installed. Verify your actual browser persistence, cross-tab reload behavior and unified backup restoration before publishing.
