# Campaign Integration Foundation (3.1.1)

This release retains IndexedDB database `TravellerCommand`, object store `domains`, database version 1 and the existing application schemas. There is no new migration prompt. Existing metadata without `events` is valid; the first successful v3.1.1 write adds the optional event list. Close older tabs before upgrading. Old versions can write without producing events; do not mix versions. Back up before updating. The original legacy localStorage snapshot is not modified.

## Coordinated operations

`CampaignCore.captureDomains(ids)` captures detached application data, the database epoch and the revision of each requested domain. Include **every** domain the operation reads or writes, including read-only dependencies. A missing domain is represented by `null` and has a null revision. This does not change the ordinary application's save baseline. Do not edit a live app's in-memory state as part of a coordinated operation.

`await CampaignCore.commitDomains(changes, captured, event)` accepts complete proposed domain datasets (not JSON patches). It runs the existing native application validators in isolated validation frames before entering the IndexedDB transaction. Inside the transaction it rechecks all captured revisions and the epoch, validates the current and proposed record shapes, rejects newly introduced reference errors, and writes the changed domains and a single event atomically. No network or asynchronous validation occurs inside the active transaction. A failure preserves attempted drafts where available, reports a failed save, and requires recovery/reload before another coordinated operation. Existing domain save baselines are not advanced by this API: reload affected editing views before continuing. Other tabs are notified through the existing refresh mechanism.

Example for a future feature (synthetic values, not an action to run against a live campaign):

```js
const captured = CampaignCore.captureDomains(['characterCommand', 'resourceCommand', 'campaignTracker']);
const {characterCommand, resourceCommand} = captured.applications;
// Build complete, valid changes in these detached datasets.
// The tracker is a read-only dependency in this example.
await CampaignCore.commitDomains({characterCommand, resourceCommand}, captured, {
  category: 'character.registered',
  source: 'characterLifecycle',
  summary: 'Registered a completed character',
  entities: [{type: 'traveller', id: 'synthetic-id'}]
});
```

The new API is infrastructure for future gameplay features, not a character registration or combat feature itself. Existing single-domain save paths remain in place. Cross-domain reference checks on those paths are diagnostic only; ordinary edits, independent backups and historical references can legitimately be incomplete. New coordinated operations reject new error findings; pre-existing errors and warnings are reported but not silently repaired. Full application validators remain responsible for gameplay-specific constraints. The inspector is not a replacement for them.

## Coordinated character registration

Character Command now exposes **Register character** for completed saved Lifepath characters. The operation captures Lifepath, Character Command and Resource Command, creates a stable `traveller:<lifepath-id>` dossier/account link, imports career connections and benefit records, and commits the Character Command and Resource Command changes atomically. Lifepath remains read-only. Existing linked identities and case-insensitive name collisions are rejected; use the existing import workflows for deliberate updates. If Resource Command has not been initialized, registration creates its empty Party fund domain using the standard blank campaign settings. A successful registration records one referee event, `character.registered`.

## Entity registry

`CampaignCore.entities()` returns a typed lookup registry over the committed cache. Results are detached copies. A registry instance is a snapshot; obtain a new one after a commit or refresh. `get(type, id)` returns `{type, id, domain, record}` or `null` for missing/ambiguous IDs. `findByType(type)` returns unambiguous entries. `getInventory('account', accountId)` and `getInventory('traveller', dossierId)` return equipment; the Traveller lookup requires one explicit dossier-account link and never guesses by name. `getRelationships('traveller', dossierId)` or `getRelationships('npc', npcId)` returns relationships with owner IDs. `issues()` and `counts()` expose diagnostic findings. Entity types: traveller, npc (shared directory), foundryCharacter, lifepathCharacter, relationship, account, equipment, catalogue, transaction, session, tracker, countdown. A Foundry NPC and its shared directory alias are distinct typed records connected by sourceId. Duplicate IDs are scoped to type, not across unrelated types.

The inspector checks explicit relationship, owner, account, catalogue, ammunition, software host, acquisition, saved loadout, active session and clock allocation links. Optional or historical links (including missing catalogue definitions and imported Lifepath/Foundry sources) can be warnings. It does not infer missing links from names or guarantee rules compatibility, validate every training field, or repair any data.

## Event history and backups

Events begin with successful v3.1.1 saves. Existing application histories remain intact; there is no inferred historical backfill. Ordinary saves are generic `domain.saved` events (including autosaves); future coordinated operations can provide a category, source, summary and typed entity IDs. Events contain a UUID, commit revision, real UTC timestamp, active session and campaign elapsed seconds when available, affected domains and entity references. All events are Referee-only; this is not a player-safe export or an immutable forensic audit log. A failed or stale transaction creates no event. Restores append a `campaign.restored` event. No full data snapshots are embedded in events.

The optional `metadata.campaignEvents` and `metadata.eventHistoryScope: "full"` fields preserve unified backup version 1. Full exports include the log; selective exports omit it. Restoring a single full backup covering all saved and incoming domains merges event IDs with the current history (duplicates are ignored, conflicting same-ID content rejects the restore). Selective restores and combining several backup files retain existing history and append a restore event without importing foreign history. Importing a full backup from a different campaign will merge its events: use a separate browser profile for a different campaign. Historical revisions in imported events are informational and not current database revisions. Recovery candidates include event history only when all records and metadata pass preliminary inspection; raw recovery preserves readable records regardless.

Events are stored in optional metadata, not an additional object store. There is no automatic pruning; monitor serialized size and use backups. Record-level event storage/indexing and retention policies are future enhancements. This release does not claim a measured overall speed improvement.

## Read-only diagnostics

Open the launcher link or `http://localhost:3000/shared/campaign-integrity.html`. The page reads existing IndexedDB only, displays typed entity counts, paginated findings and event history, and measures database open/read time, registry scan time and serialized JSON size. Measurements are specific to that inspection; JSON size is not actual browser disk usage. If inspection fails, use Database Health & Recovery. The page is not password-protected; use a trusted Referee browser profile.

## Testing and deployment

Run `npm run test:integration`, `npm run test:static`, and `npm test` under Node 22. The integration tests use a transactional test double; the expanded native diagnostic at `/shared/indexeddb-check.html` exercises atomic multi-domain writes and events in an isolated browser database. Run it locally before publishing. The GitHub Actions workflow runs static checks and the complete suite on push and pull request, using only public synthetic fixtures. It does not deploy Pages or enforce branch protection. Configure required checks or a gated deployment separately if desired. Keep the populated private catalogue and all backups outside the repository. The privacy test remains a heuristic, not a comprehensive licensing review.
