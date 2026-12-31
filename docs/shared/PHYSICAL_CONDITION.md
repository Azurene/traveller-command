# Traveller Command 2.2 — Encumbrance & physical condition

Rules reference: Traveller Core Rulebook Update 2022, pp. 80–81 (fatigue and gravity), 97 (negligible mass), 98 (encumbrance), 100 (powered armour). No proprietary equipment catalogue or campaign data is bundled.

## Equipment (Resource Command)

Open Equipment & rewards → Stats & effects. Select Listed (positive numeric kg), Negligible (0.1 kg/unit), Zero, or Unknown mass. Then record actual availability, condition, activation and worn armour quantity. A blank worn quantity infers one worn unit from Equipped/Active; explicitly enter 0 to carry all units separately. Set the activation to Equipped for normal armour and Active for powered armour. Worn mass reduction is independent of condition; protection and powered support require serviceable, activated equipment. An active Battle Dress supports its own worn mass; an explicit powered-support flag permits Referee-approved equivalents. Stored, lost or otherwise unavailable gear does not count. Transfers and sales clear worn quantity, container and activation. An item's container/sling/holster is a descriptive label, not a separate inventory hierarchy; record the container's own mass as an item. Unknown mass is not silently treated as a complete load.

## Character dossier

Encumbrance & physical condition lists actual mass per item, mass per unit if worn, quantity worn and total contribution. Use Preview worn to try a different configuration without modifying the inventory or check results. Change the real load in Resource Command. Armour properly worn counts at one quarter of its listed mass; unworn units count at full mass. Active powered Battle Dress counts zero for worn units. Normal capacity is effective STR + END + Athletics (Strength and Endurance) levels + approved carry effects. Maximum is twice normal capacity. Above normal capacity, physical actions take DM−2; above maximum, the Referee must adjudicate. Unknown masses or missing account links are flagged. No automatic gravity multiplier or container capacity rules are imposed.

## Physical condition

Log activity in chronological order. Select an existing complete Campaign Clock interval or enter a manual duration. Neither action advances the campaign clock. Each clock interval can be allocated once per Traveller; the same interval can be allocated to different Travellers. Do not also record the same duration manually. The current load and effective END are assumed to represent the interval; ordinary awake activity under a known overloaded load counts as heavy labour. For an unknown load, select heavy labour manually if appropriate. If an interval contains mixed activities, record separate manual durations instead of allocating that interval as well. Clock undo/reset/restore can invalidate references; the dossier warns, but does not silently rewrite condition history. Undo the latest condition event or restore a consistent backup as needed.

Fatigue triggers strictly after END+18 hours awake, END hours heavy labour, or END consecutive melee attacks. It persists until adequate rest (Referee-confirmed; no fixed rest duration imposed). Rest clears awake, heavy labour and melee counters. End melee sequence resets only the consecutive count. Mark fatigued supports other causes. Continued exhausting activity while fatigued and possible unconsciousness remain Referee decisions. Logged events capture END at the time of recording; later attribute changes do not rewrite history. Heavy labour accumulates until adequate rest, a bookkeeping interpretation.

Gravity is tracked per Traveller. Enter gravity and the 1D acclimatisation result; high gravity >=1.4 G penalises skill checks, low gravity <=0.7 G (including zero) penalises physical skill checks, until acclimatised. Duration is 1D weeks or 1D days with the appropriate Athletics speciality (Strength high, Dexterity low). A known level 0 branch qualifies in this implementation. Allocated activity/rest time counts toward acclimatisation; set gravity again when changing environments. Zero-G movement and other hazards remain manual.

The quick check calculator applies encumbrance, fatigue and gravity separately. Auto classifies STR/DEX/END checks as physical; explicitly override for unusual tasks. Fatigue affects all checks; gravity affects skill checks only. Study Period characteristic checks also apply fatigue and physical encumbrance when appropriate. Penalties are cumulative. Permanent characteristics, skills and training caps remain unchanged. Do not duplicate these penalties in Other DM.

## Backups and tests

New fields are optional in old backups and migrate on load. Existing equipment remains unchanged; blank worn quantity uses the legacy activation inference for one unit, not every unit in a stack. Physical condition events start empty (no historical fatigue assumed). Data lives in the existing Character Command and Resource Command domains, included in unified backups. No new storage key or dependency. Export before updating.

Run `node docs/shared/physical-condition-tests.js` or the existing `npm run test:equipment` (which now includes the condition tests). Also run `node docs/shared/core-tests.js`, `node docs/transfer-tests.js` and `node docs/Traveller_Lifepath/tests.js`.

## Equipment mass classifications (2.2.1)

Ten negligible items approximate 1 kg (p. 97). Fractional contributions are added across all carried stacks, without rounding each stack to a whole kg. Unknown and zero are distinct. Older numeric strings and explicit negligible markers are recognised; blank, ambiguous or unrecognised values remain unknown. A confirmed negligible item can be set in either the catalogue or Stats & effects. Acquisitions copy the template; changing a catalogue entry does not rewrite existing owned equipment. The existing `stats.mass` string stores the classification (e.g. `Negligible`, `0`, `0.5`, or an unresolved note). No new backup schema or storage key. Worn armour and powered armour rules still apply. Costs and financial validation are unchanged.
