# Interface consolidation (v2.8)

The launcher and all five applications share presentation primitives. No campaign data, rules, save keys or backup formats change. The local server still defaults to port 3000; no new npm packages are required.

## Stylesheet ownership and load order

1. `ui-base.css`: semantic token aliases, box sizing, focus rings and hidden-state behavior. App palettes remain defined by their own styles.
2. `command-layout.css` (Character and Resource Command only): common sidebar, navigation, typography, buttons, forms, metrics, panels, tables, dialogs and responsive breakpoints. The former duplicate command layout has been extracted without changing rule order.
3. Local `styles.css` and feature styles: application-specific overrides, relationships, native equipment editor and campaign panels. Resource Command's local stylesheet is an intentional extension point.
4. `ui-components.css`: skip link, dialog sizing, keyboard-scrollable table regions, mobile wrapping and reduced-motion support.

Use `--tc-*` tokens in new shared components. Do not put app-specific layout rules into `ui-base.css`. Keep existing IDs and event attributes stable.

## Interface helpers

`TravellerUI.openDialog(dialog, opener?)` labels a native dialog from its heading when necessary and applies shared dialog styling. The browser handles modal focus and Escape. If the opener has been removed by a successful render, the helper restores focus to main content when native restoration fails. It does not intercept submit, save, cancel or validation handlers.

`TravellerUI.setCurrent(buttons, predicate)` keeps active styling and `aria-current` in agreement. Character selection uses `aria-pressed`; the tracker retains its existing pressed-button navigation. A scoped mutation observer enhances existing table wrappers as they are added, including dynamic rows. It does not observe attributes or trigger campaign rendering. Table wrappers have keyboard access even when initially hidden, which may add an extra tab stop to tables that do not need horizontal scrolling.

The skip link focuses the main landmark. Quick-check results have a polite live region. Shared controls wrap on narrow screens and reduced-motion preferences are respected.

`Traveller_Character_App/dossier-view.js` contains the read-only dossier template, characteristic cards and effective-skill presentation. It is loaded before `app.js` and uses the existing controller helpers at render time. This is an incremental separation, not a complete component framework; the controller still owns state, quick checks and mutations.

## Verification

Run `npm run test:interface` for entry-point, stylesheet, navigation, dialog-label and table-semantics regressions; `npm test` includes all suites. In the browser, verify keyboard skip links, Escape/cancel and focus restoration, native equipment editing, active navigation, table scrolling, relationship-map navigation, quick-check updates, and layouts at desktop and mobile widths. Test backups and actual persistence at your usual origin.

No IndexedDB changes are included. The browser tests are targeted smoke tests, not a comprehensive WCAG conformance audit. Native dialog and assistive-technology behavior should also be checked in your normal browser. No copyrighted catalogue or campaign records are included in the update.
