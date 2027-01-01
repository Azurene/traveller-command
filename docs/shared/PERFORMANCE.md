# Performance optimization (v2.7)

This release preserves the five applications, domain storage keys, backup format, catalogue privacy, gameplay formulas and Node server. It does not implement IndexedDB or transactional multi-tab writes.

## Changes

- Campaign Core retains at most one parsed entry per application in memory. Every read still checks the current generation and raw storage value; unchanged data is reused. Public reads return detached copies. Saves invalidate the affected entry, and restores clear the cache. Reference reads do not update the write baseline. Invalid data is not replaced by an older cached value.
- Resource lookup indexes are built for individual snapshots, not kept over mutable editor state. Purchase reconciliation uses a transaction-to-equipment map and an exclusion set; party overview reads Resource Command once per render. Equipment calculations use a per-calculation catalogue ID map. Quick checks reuse a derived model only while the resource revision and relevant character inputs match; the model is discarded if the revision changes during calculation.
- Resource Command renders only the selected page; other pages refresh when opened. The ledger shows 50 records per page, catalogue 30 definitions, and Character Command change log 50 entries. Search covers all matching records, not just the displayed page. Search changes reset the relevant page; deletions clamp page numbers. Exports and validation still include all data.
- Catalogue, ledger, equipment and map text searches debounce rapid typing by 120 ms. The shared read-only catalogue search remains capped at 40 matches and can be refined.
- Relationship-map dragging updates the moved node and its incident edge paths/labels in place, at most once per animation frame. Pointer completion flushes the final position; cancellation restores the original node. Full redraws still occur for filter/selection changes and export. Default layout ranks are computed once per graph.

## Tests and limitations

Run `npm run test:performance` or `npm test`. The new tests cover cache reuse (20 reads of an unchanged synthetic 1,000-item snapshot parse the stored entry once), detached reads, stale-write rejection, restore generation changes, corrupted storage, indexes, pagination, quick-check invalidation and debounce cancellation. These are operation-count checks, not a wall-clock speed guarantee.

Manual browser checks: open each application; verify ledger and catalogue page navigation, search, reconciliation, equipment edits, quick-check recalculation after a resource change, character history, relationship map drag/cancel, SVG export, and full backup/restore. No private campaign data is bundled. LocalStorage is still synchronous and non-transactional; cache checks do not fix concurrent read-check-write races. Long histories still occupy storage and some other lists still render in full. IndexedDB, further UI consolidation and broader benchmarking remain future work.
