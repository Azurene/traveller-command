# v3.1.2 — Core Rules Corrections

This release uses the printed pages of *Traveller Core Rulebook Update 2022*.
No populated rulebook catalogue is bundled with the public source.

| Rule | Printed pages | Behaviour |
|---|---|---|
| First-career basic training | 18 | Replaces the ordinary first-term skill roll; later careers retain the regular roll. Pre-commission and advancement awards are preserved. |
| Gambler | 46, 68 | Cash benefit DM+1 requires Gambler 1+, following the specific skill description. |
| Study Period | 55 | Uses effective characteristic DM and applicable physical-condition penalties. Study duration and permanent skill cap are unchanged. |
| Armour proficiency | 100 | DM−1 per missing level, DM−3 if entirely untrained. Applies to all checks while worn. |
| Armour protection | 100, 102 | General, laser and blade protection are displayed separately. Laser hits are entered manually on the owned item. |
| Armour layering | 100, 102, 107 | Highest ordinary protection, one permitted Reflec layer, explicitly approved additional layers and subdermal protection. Invalid ordinary combinations warn rather than removing equipment. |
| Expert software | 106–107, 110–112 | Ordinary hosts require an active Intelligent Interface; Wafer Jacks have a built-in interface and are Expert-only. All eligible active software consumes processing. |

## Private catalogue update

1. Export a full unified backup. Keep it and the separate private JSON outside the repository and `docs/`.
2. Apply the patch, run `npm test`, and start the application.
3. In Resource Command → Item catalogue → Merge JSON, select the separately supplied private update. Confirm merge and explicitly confirm replacement of matching IDs. Cancel at the replacement prompt to keep existing definitions instead. Review custom changes first; replacement overwrites matching catalogue definitions, not owned items.
4. For owned equipment, review changed catalogue revisions. Link catalogue → replace base statistics only when desired. The recorded laser-hit count is preserved when relinking. The new typed statistics can also be edited directly in a dossier.

The update adds optional string-valued statistics, not a database migration. Existing legacy protection strings are recognised. The private update includes 34 definitions (20 armour, 10 computer hosts, 1 interface and 3 Expert variants); it does not add new IDs. No purchase, cash, skill or completed term is rewritten.

## Referee decisions and limitations

- Wafer Jack capacity follows the table on p. 106 (rather than the conflicting descriptive Computer/2 on p. 107). The recorded host capacity remains editable. Custom hosts can explicitly specify a built-in interface; otherwise an ordinary host requires Intelligent Interface. Each active software record represents one running instance. Unknown bandwidth disables Expert benefits on that host. Software downshifting and advanced software effects are not automated.
- Armour proficiency uses learned skill, with the worst penalty applied when multiple suits are worn. Jack-of-all-Trades and exceptional stacking interactions remain Referee decisions. The protection model is advisory; damage resolution and automatic degradation are future work. For Ablat, general protection remains the floor after recorded laser hits. Other special armour effects (including Reflec's Stealth penalty) are still manual.
- Historical Lifepath records display a review reminder, not an automatic correction. In-progress legacy first-career skill steps offer a skip to survival. Full career-table and academy edge-case audits are deferred.
- Training uses the same effective characteristic model as the quick check, not equipment-granted skill levels. Permanent skill capacity is unchanged.
- Run `npm run test:rules`, `npm run test:static`, `npm test`, and verify actual browser workflows before publishing.
