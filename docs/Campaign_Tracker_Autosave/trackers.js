
'use strict';

/* ==========================================
   TRACKER MANAGEMENT
   ========================================== */

let editingTrackerId = null;

function trackerEditorError(message = '') {
  $('trackerEditorError').textContent = message;
}

function readTrackerRange() {

  const min = Number($('trackerMin').value);
  const max = Number($('trackerMax').value);
  const start = Number($('trackerStart').value);

  if (
    !$('trackerMin').value.trim() ||
    !$('trackerMax').value.trim() ||
    !$('trackerStart').value.trim() ||
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    !Number.isSafeInteger(start)
  ) {
    throw new Error(
      'Tracker levels must be whole numbers.'
    );
  }

  if (max <= min || max - min > 100) {
    throw new Error(
      'The maximum must exceed the minimum, ' +
      'with no more than 100 steps.'
    );
  }

  if (start < min || start > max) {
    throw new Error(
      'Starting level must be within the range.'
    );
  }

  return { min, max, start };
}

/* ==========================================
   OPEN AND CLOSE EDITOR
   ========================================== */

function openTrackerEditor(id = null) {

  if (!state) return;

  editingTrackerId = id;

  const tracker = id
    ? state.trackers.find(t => t.id === id)
    : null;

  if (id && !tracker) return;

  $('trackerEditorTitle').textContent =
    tracker ? 'Edit Tracker' : 'Create Tracker';

  $('trackerName').value = tracker?.name || '';
  $('trackerMin').value = tracker?.min ?? 0;
  $('trackerMax').value = tracker?.max ?? 5;
  $('trackerStart').value = tracker?.start ?? 0;

  $('trackerColor').value =
    /^#[0-9a-f]{6}$/i.test(tracker?.color || '')
      ? tracker.color
      : '#85c4d6';

  $('trackerGuidance').value =
    tracker?.guidance || '';

  $('trackerLevelFields').replaceChildren();

  trackerEditorError();

  buildTrackerLevels(tracker);

  TravellerUI.openDialog($('trackerEditor'));
}

function closeTrackerEditor() {
  $('trackerEditor').close();
  editingTrackerId = null;
}

/* ==========================================
   GENERATE LEVEL FIELDS
   ========================================== */

function buildTrackerLevels(tracker = null) {

  try {

    const { min, max } = readTrackerRange();

    const root = $('trackerLevelFields');

    // Preserve text already entered in the editor.
    const previous = new Map();

    for (const row of root.children) {

      previous.set(Number(row.dataset.level), {
        status: row.querySelector(
          '[data-field="status"]'
        ).value,

        description: row.querySelector(
          '[data-field="description"]'
        ).value
      });
    }

    root.replaceChildren();

    for (let level = min; level <= max; level++) {

      const row = el(
        'div',
        undefined,
        'tracker-level-editor'
      );

      row.dataset.level = level;

      const oldIndex = tracker
        ? level - tracker.min
        : -1;

      const existing = previous.get(level);

      const status = el('input');

      status.dataset.field = 'status';

      status.placeholder = `Status for level ${level}`;

      status.value =
        existing?.status ??
        tracker?.statuses[oldIndex] ??
        `Level ${level}`;

      status.required = true;

      const description = el('textarea');

      description.dataset.field = 'description';

      description.placeholder =
        'Describe what happens at this level';

      description.value =
        existing?.description ??
        tracker?.descriptions[oldIndex] ??
        '';

      row.append(
        el('h4', `Level ${level}`),
        el('label', 'Status'),
        status,
        el('label', 'Description'),
        description
      );

      root.append(row);
    }

    trackerEditorError();

  } catch (error) {

    trackerEditorError(error.message);
  }
}

/* ==========================================
   SAVE TRACKER
   ========================================== */

function createTrackerId() {

  let id;

  do {
    id = 'tracker-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2);
  } while (state.trackers.some(t => t.id === id));

  return id;
}

function saveTracker(event) {

  event.preventDefault();

  if (!state) return;

  try {

    const name = $('trackerName').value.trim();

    if (!name) {
      throw new Error('Tracker name is required.');
    }

    const { min, max, start } = readTrackerRange();

    const rows = Array.from(
      $('trackerLevelFields').children
    );

    // Require regenerated fields if the range changed.
    if (
      rows.length !== max - min + 1 ||
      rows.some(
        (row, i) => Number(row.dataset.level) !== min + i
      )
    ) {
      throw new Error(
        'Select Generate level fields after ' +
        'changing the tracker range.'
      );
    }

    const statuses = rows.map(row =>
      row.querySelector(
        '[data-field="status"]'
      ).value.trim()
    );

    const descriptions = rows.map(row =>
      row.querySelector(
        '[data-field="description"]'
      ).value.trim()
    );

    if (statuses.some(status => !status)) {
      throw new Error(
        'Every level requires a status.'
      );
    }

    const existing = state.trackers.find(
      t => t.id === editingTrackerId
    );

    // Preserve current progress when editing.
    const level = existing
      ? existing.level
      : start;

    if (level < min || level > max) {
      throw new Error(
        'The new range excludes the current level. ' +
        'Adjust the counter before changing its range.'
      );
    }

    const tracker = {
      ...existing,
      id: existing?.id || createTrackerId(),
      name,
      min,
      max,
      start,
      level,
      color: $('trackerColor').value,
      statuses,
      descriptions,
      guidance: $('trackerGuidance').value.trim()
    };

    // Validate a copy before modifying live data.
    const candidate = JSON.parse(
      JSON.stringify(state)
    );

    if (existing) {

      const index = candidate.trackers.findIndex(
        t => t.id === existing.id
      );

      candidate.trackers[index] = tracker;

    } else {

      candidate.trackers.push(tracker);
    }

    normalize(candidate);

    // Apply only the tracker changes.
    state.trackers = candidate.trackers;

    closeTrackerEditor();

    changed();

    renderTrackers();
    renderHistory();

  } catch (error) {

    trackerEditorError(error.message);
  }
}

/* ==========================================
   DUPLICATE TRACKER
   ========================================== */

function duplicateTracker(id) {

  const tracker = state.trackers.find(
    t => t.id === id
  );

  if (!tracker) return;

  const copy = JSON.parse(
    JSON.stringify(tracker)
  );

  copy.id = createTrackerId();
  copy.name += ' (Copy)';

  // Duplicates begin at their starting level.
  copy.level = copy.start;

  state.trackers.push(copy);

  changed();
  renderTrackers();
  renderHistory();
}

/* ==========================================
   DELETE TRACKER
   ========================================== */

function deleteTracker(id) {

  const tracker = state.trackers.find(
    t => t.id === id
  );

  if (!tracker) return;

  if (!confirm(
    `Delete "${tracker.name}"?\n\n` +
    'Its historical adjustments will be preserved, ' +
    'but the tracker itself will be removed.'
  )) {
    return;
  }

  state.trackers = state.trackers.filter(
    t => t.id !== id
  );

  changed();
  renderTrackers();
  renderHistory();
}

/* ==========================================
   INTEGRATE MANAGEMENT BUTTONS
   ========================================== */

function renderTrackerManagement() {

  if (!state) return;

  const cards = Array.from(
    $('cards').children
  ).filter(element =>
    element.tagName === 'ARTICLE'
  );

  state.trackers.forEach((tracker, index) => {

    const card = cards[index];

    if (!card) return;

    card.querySelector(
      '.tracker-management-controls'
    )?.remove();

    const controls = el(
      'div',
      undefined,
      'tracker-management-controls'
    );

    const edit = button('Edit', () =>
      openTrackerEditor(tracker.id)
    );

    const duplicate = button('Duplicate', () =>
      duplicateTracker(tracker.id)
    );

    const remove = button('Delete', () =>
      deleteTracker(tracker.id)
    );

    remove.classList.add('tracker-delete');

    controls.append(edit, duplicate, remove);

    card.append(controls);
  });
}

/* ==========================================
   EXISTING APPLICATION INTEGRATION
   ========================================== */

$('trackerForm').addEventListener(
  'submit',
  saveTracker
);

const originalTrackerRender = renderTrackers;

renderTrackers = function () {

  originalTrackerRender();

  renderTrackerManagement();
};

// Handle an already restored campaign.
if (state) {
  renderTrackers();
}
