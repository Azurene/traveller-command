'use strict';
const $ = id => document.getElementById(id);
let state = null, filename = 'campaign.json', dirty = false;
const STORAGE_KEY = 'traveller.campaignTracker.v3.autosave';
function saveLocal() {
  try { CampaignCore.setItem(STORAGE_KEY, JSON.stringify({ filename, state, savedAt: new Date().toISOString() })); dirty = false; message('Saved locally at ' + new Date().toLocaleTimeString() + '. Export JSON for a portable backup.'); return true; }
  catch (err) { dirty = true; message('Browser save unavailable: ' + err.message + '. Export JSON before closing.', 'error'); return false; }
}
const isText = v => typeof v === 'string';
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function requireThat(ok, message) { if (!ok) throw new Error(message); }
function uniqueIds(items, label) { const ids = new Set(); for (const x of items) { requireThat(isObject(x) && isText(x.id) && x.id.trim(), `${label}: each item needs a nonempty id.`); requireThat(!ids.has(x.id), `${label}: duplicate id ${x.id}.`); ids.add(x.id); } }
function normalize(s) {
  requireThat(isObject(s), 'The JSON root must be an object.');
  // Accept the previous application format as well as the new ID-based format.
  if (Array.isArray(s.trackers) && !s.sessions && Array.isArray(s.clues)) {
    const old = s; const sid = String(old.session ?? '1');
    s = { ...old, activeSession: sid, trackers: old.trackers.map((t, i) => ({ ...t, id: `tracker-${i + 1}`, min: 0, max: t.statuses.length - 1, level: old.levels?.[i] ?? t.start })), sessions: [{ id: sid, title: old.campaign?.subtitle || `Session ${sid}`, discoveryTitle: old.campaign?.discoveryTitle, clues: old.clues.map((text, i) => ({ id: `clue-${i + 1}`, text, done: old.checks?.[i] ?? false })), notes: (old.noteFields || []).map((label, i) => ({ id: `note-${i + 1}`, label, text: old.notes?.[i] ?? '' })) }], history: (old.history || []).map(h => ({ trackerId: `tracker-${h.i + 1}`, trackerName: old.trackers[h.i]?.name, from: h.from, to: h.to, reason: h.reason, sessionId: String(h.session ?? sid), time: h.time || '' })) };
    for (const k of ['levels', 'clues', 'checks', 'noteFields', 'notes', 'session']) delete s[k];
  }
  requireThat(Array.isArray(s.trackers), 'trackers must be an array.'); uniqueIds(s.trackers, 'Trackers');
  requireThat(Array.isArray(s.sessions) && s.sessions.length > 0, 'sessions must contain at least one session.'); uniqueIds(s.sessions, 'Sessions');
  for (const t of s.trackers) {
    requireThat(isText(t.name) && t.name.trim(), `Tracker ${t.id}: name is required.`);
    t.min ??= 0; t.max ??= t.min + (t.statuses?.length ?? 0) - 1; t.start ??= t.min; t.level ??= t.start;
    requireThat(Number.isSafeInteger(t.min) && Number.isSafeInteger(t.max) && t.max >= t.min && t.max - t.min <= 100, `${t.name}: min/max must be integers with a range of 0–100 steps.`);
    const valid = v => Number.isSafeInteger(v) && v >= t.min && v <= t.max;
    requireThat(valid(t.start) && valid(t.level), `${t.name}: start and level must be within min/max.`);
    for (const k of ['statuses', 'descriptions']) requireThat(Array.isArray(t[k]) && t[k].length === t.max - t.min + 1 && t[k].every(isText), `${t.name}: ${k} must have ${t.max - t.min + 1} text entries.`);
  }
  for (const session of s.sessions) {
    requireThat(isText(session.title), `Session ${session.id}: title is required.`);
    session.clues ??= []; session.notes ??= [];
    requireThat(Array.isArray(session.clues) && Array.isArray(session.notes), `Session ${session.id}: clues and notes must be arrays.`);
    uniqueIds(session.clues, `Session ${session.id} clues`); uniqueIds(session.notes, `Session ${session.id} notes`);
    for (const c of session.clues) { c.done ??= false; requireThat(isText(c.text) && typeof c.done === 'boolean', `Clue ${c.id}: text and boolean done required.`); }
    for (const n of session.notes) { n.text ??= ''; requireThat(isText(n.label) && isText(n.text), `Note ${n.id}: label and text must be strings.`); }
  }
  s.activeSession ??= s.sessions[0].id; requireThat(s.sessions.some(x => x.id === s.activeSession), 'activeSession must match a session id.');
  s.history ??= []; requireThat(Array.isArray(s.history) && s.history.every(h => isObject(h) && isText(h.trackerId) && Number.isSafeInteger(h.from) && Number.isSafeInteger(h.to) && isText(h.reason)), 'Invalid history entry.');

  /* ==========================================
     CAMPAIGN CLOCK VALIDATION
     ========================================== */

  s.clock ??= {
    elapsed: 0,
    countdowns: [],
    history: []
  };

  const clock = s.clock;

  requireThat(
    isObject(clock),
    'Invalid campaign clock.'
  );

  requireThat(
    Number.isSafeInteger(clock.elapsed) &&
    clock.elapsed >= 0,
    'Invalid elapsed campaign time.'
  );

  requireThat(
    Array.isArray(clock.countdowns),
    'Countdowns must be an array.'
  );

  requireThat(
    Array.isArray(clock.history),
    'Clock history must be an array.'
  );

  function validateCountdowns(items) {

    uniqueIds(items, 'Countdowns');

    for (const c of items) {

      requireThat(
        isText(c.name) && c.name.trim(),
        'Countdown name required.'
      );

      requireThat(
        Number.isSafeInteger(c.duration) &&
        c.duration > 0,
        'Invalid countdown duration.'
      );

      requireThat(
        Number.isSafeInteger(c.remaining) &&
        c.remaining >= 0 &&
        c.remaining <= c.duration,
        'Invalid remaining countdown time.'
      );

      requireThat(
        ['active', 'paused', 'expired',
          'completed', 'cancelled'].includes(c.status),
        'Invalid countdown status.'
      );

      requireThat(
        !['active', 'paused'].includes(c.status) ||
        c.remaining > 0,
        'An active or paused countdown must have time remaining.'
      );

      requireThat(
        c.status !== 'expired' || c.remaining === 0,
        'An expired countdown must have zero time remaining.'
      );

      c.description ??= '';
      c.consequence ??= '';
      c.thresholds ??= [];

      requireThat(
        isText(c.description) &&
        isText(c.consequence),
        'Invalid countdown description.'
      );

      requireThat(
        Array.isArray(c.thresholds),
        'Invalid countdown thresholds.'
      );

      for (const t of c.thresholds) {

        requireThat(
          isObject(t) &&
          Number.isSafeInteger(t.remaining) &&
          t.remaining > 0 &&
          t.remaining < c.duration &&
          isText(t.description) &&
          typeof t.triggered === 'boolean',
          'Invalid countdown threshold.'
        );
      }

      c.thresholds.sort(
        (a, b) => b.remaining - a.remaining
      );
    }
  }

  validateCountdowns(clock.countdowns);

  const clockIds = new Set();
  for (const entry of clock.history) {
    if (entry?.id !== undefined) { requireThat(isText(entry.id) && entry.id.trim() && !clockIds.has(entry.id), 'Invalid or duplicate clock event ID.'); clockIds.add(entry.id); }

    requireThat(
      isObject(entry) &&
      Number.isSafeInteger(entry.seconds) &&
      entry.seconds > 0 &&
      Number.isSafeInteger(entry.previousElapsed) &&
      entry.previousElapsed >= 0 &&
      Number.isSafeInteger(
        entry.previousElapsed + entry.seconds
      ) &&
      isText(entry.reason) &&
      Array.isArray(entry.previousCountdowns),
      'Invalid clock history.'
    );

    validateCountdowns(entry.previousCountdowns);

    entry.triggeredEvents ??= [];

    requireThat(
      Array.isArray(entry.triggeredEvents) &&
      entry.triggeredEvents.every(event =>
        isObject(event) &&
        isText(event.countdown) &&
        isText(event.event)
      ),
      'Invalid timed events.'
    );
  }

  s.version = 3;
  return s;

}
const session = () => state.sessions.find(s => s.id === state.activeSession);
function message(text, kind = '') { $('message').textContent = text; $('message').className = kind; }
function changed() { dirty = true; saveLocal(); }
function el(tag, text, cls) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
function button(text, fn) { const b = el('button', text); b.onclick = fn; return b; }
function load(data, name) { const next = normalize(data); state = next; filename = name; dirty = false; $('empty').hidden = true; $('workspace').hidden = false; $('export').disabled = false; $('report').disabled = false; const c = state.campaign || {}; $('title').textContent = c.title || 'Campaign Tracker'; $('eyebrow').textContent = c.eyebrow || 'GM utility'; $('subtitle').textContent = c.subtitle || ''; document.title = $('title').textContent; $('reason').value = ''; renderAll(); saveLocal(); }
function change(t, value) { if (value < t.min || value > t.max || value === t.level) return; state.history.unshift({ trackerId: t.id, trackerName: t.name, from: t.level, to: value, reason: $('reason').value.trim() || 'Manual adjustment', sessionId: state.activeSession, time: new Date().toISOString() }); t.level = value; $('reason').value = ''; changed(); renderTrackers(); renderHistory(); }
function renderTrackers() { const root = $('cards'); root.replaceChildren(); if (!state.trackers.length) root.append(el('p', 'No trackers configured.')); for (const t of state.trackers) { const a = el('article'), head = el('div', undefined, 'row spread'), score = el('span', `${t.level} / ${t.max}`, 'score'); const color = /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '#85c4d6'; score.style.color = color; head.append(el('h3', t.name), score); a.append(head); const bar = el('div', undefined, 'segments'); for (let j = t.min + 1; j <= t.max; j++) { const b = button('', () => change(t, j)); b.title = `Set ${j}`; b.setAttribute('aria-label', `${t.name}: set ${j}`); if (j <= t.level) b.style.background = color; bar.append(b); } a.append(bar); const status = el('div', t.statuses[t.level - t.min], 'status'); status.style.color = color; a.append(status, el('p', t.descriptions[t.level - t.min], 'description')); const controls = el('div', undefined, 'row controls'), minus = button('− Decrease', () => change(t, t.level - 1)), plus = button('+ Increase', () => change(t, t.level + 1)); minus.disabled = t.level === t.min; plus.disabled = t.level === t.max; controls.append(minus, plus); a.append(controls); const details = el('details'); details.append(el('summary', 'Adjustment guidance'), el('p', t.guidance || 'No guidance supplied.')); t.statuses.forEach((s, i) => details.append(el('div', `${i + t.min} — ${s}: ${t.descriptions[i]}`))); a.append(details); root.append(a); } }
function renderClues() { const s = session(), root = $('checks'); $('discoveryTitle').textContent = s.discoveryTitle || 'Discoveries'; root.replaceChildren(); const count = s.clues.filter(c => c.done).length; $('progressText').textContent = `${count} / ${s.clues.length} completed`; $('progress').max = s.clues.length || 1; $('progress').value = count; for (const c of s.clues) { const label = el('label', undefined, 'check'), b = el('input'), text = el('span', c.text, c.done ? 'done' : ''); b.type = 'checkbox'; b.checked = c.done; b.onchange = () => { c.done = b.checked; changed(); renderClues(); }; label.append(b, text); root.append(label); } if (!s.clues.length) root.append(el('p', 'No discoveries configured for this session.')); }
function renderNotes() { const root = $('fields'); root.replaceChildren(); for (const [i, n] of session().notes.entries()) { const l = el('label', n.label), t = el('textarea'); t.id = `note-${i}`; l.htmlFor = t.id; t.value = n.text; t.oninput = () => { n.text = t.value; changed(); }; root.append(l, t); } if (!session().notes.length) root.append(el('p', 'No note fields configured for this session.')); }
function renderHistory() { const root = $('log'); root.replaceChildren(); const h = state.history[0], t = h && state.trackers.find(t => t.id === h.trackerId); $('undo').disabled = !t || t.level !== h.to || h.from < t.min || h.from > t.max; if (!h) root.append(el('p', 'No tracker changes recorded.')); for (const h of state.history) { const t = state.trackers.find(t => t.id === h.trackerId), a = el('div', undefined, 'entry'); a.append(el('strong', `${t?.name || h.trackerName || h.trackerId} · ${h.from} → ${h.to}`), el('div', h.reason), el('small', `Session ${h.sessionId ?? '—'}${h.time ? ' · ' + h.time : ''}`)); root.append(a); } }
function renderAll() { const select = $('sessionSelect'); select.replaceChildren(); for (const s of state.sessions) { const o = el('option', s.title); o.value = s.id; select.append(o); } select.value = state.activeSession; renderTrackers(); renderClues(); renderNotes(); renderHistory(); }
$('sessionSelect').onchange = e => { state.activeSession = e.target.value; changed(); renderClues(); renderNotes(); };
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (!b) return; for (const x of $('tabs').querySelectorAll('button')) { const active = x === b; x.classList.toggle('active', active); x.setAttribute('aria-pressed', String(active)); $(x.dataset.tab).hidden = !active; } });
$('open').onclick = () => { if (!state || confirm('Loading a JSON backup replaces the current campaign and its local save. Export first if you need to keep it. Continue?')) $('file').click(); };
$('file').onchange = async e => { const f = e.target.files[0]; try { if (f) load(JSON.parse(await f.text()), f.name); } catch (err) { message('Could not load JSON: ' + err.message, 'error'); } finally { e.target.value = ''; } };
function download(name, text, type) { const url = URL.createObjectURL(new Blob([text], { type })), a = el('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
$('export').onclick = () => { download(filename.replace(/\.json$/i, '') + '-backup-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json', JSON.stringify(state, null, 2) + '\n', 'application/json'); message('JSON backup download requested. Keep the downloaded file.'); };

$('report').onclick = () => {

  const s = session();

  const clock = state.clock || {
    elapsed: 0,
    countdowns: [],
    history: []
  };

  const sessionTimeHistory = clock.history.filter(
    entry => entry.sessionId === s.id
  );

  const sessionElapsed = sessionTimeHistory.reduce(
    (total, entry) => total + entry.seconds,
    0
  );

  const lines = [

    state.campaign?.title || 'Campaign',

    s.title,

    'REFEREE ONLY - CONFIDENTIAL',

    '',

    '========================================',
    'CAMPAIGN CLOCK',
    '========================================',

    `Total campaign time: ${formatCampaignTime(clock.elapsed)
    }`,

    `Time recorded this session: ${formatCampaignTime(sessionElapsed)
    }`,

    '',

    '========================================',
    'CONSEQUENCE TRACKERS',
    '========================================',

    ...state.trackers.map(t =>
      `${t.name}: ${t.level}/${t.max} - ` +
      `${t.statuses[t.level - t.min]}`
    ),

    '',

    '========================================',
    'DISCOVERIES',
    '========================================',

    ...s.clues.map(c =>
      `${c.done ? '[x]' : '[ ]'} ${c.text}`
    ),

    '',

    '========================================',
    'SESSION NOTES',
    '========================================',

    ...s.notes.map(n =>
      `${n.label}\n${n.text}\n`
    ),

    '',

    '========================================',
    'SECRET COUNTDOWNS',
    '========================================'
  ];

  if (!clock.countdowns.length) {

    lines.push('No countdowns configured.');
  }

  for (const countdown of clock.countdowns) {

    lines.push(

      '',

      countdown.name,

      `Status: ${countdown.status.toUpperCase()}`,

      `Duration: ${formatCampaignTime(countdown.duration)
      }`,

      `Remaining: ${formatCampaignTime(countdown.remaining)
      }`,

      `Notes: ${countdown.description || 'None'
      }`,

      `Final consequence: ${countdown.consequence || 'Not specified'
      }`
    );

    for (const threshold of countdown.thresholds) {

      lines.push(

        `${threshold.triggered
          ? '[TRIGGERED]'
          : '[PENDING]'} ` +

        `${formatCampaignTime(
          threshold.remaining
        )} remaining - ` +

        threshold.description
      );
    }
  }

  lines.push(

    '',

    '========================================',
    'SESSION CONSEQUENCE HISTORY',
    '========================================',

    ...state.history
      .filter(h => h.sessionId === s.id)
      .map(h =>
        `${h.trackerName || h.trackerId}: ` +
        `${h.from} -> ${h.to} - ${h.reason}`
      ),

    '',

    '========================================',
    'SESSION TIME HISTORY',
    '========================================'
  );

  if (!sessionTimeHistory.length) {

    lines.push('No time advancements recorded.');
  }

  for (const entry of [...sessionTimeHistory].reverse()) {

    lines.push(

      '',

      `+${formatCampaignTime(entry.seconds)}`,

      `Activity: ${entry.reason}`,

      `Campaign elapsed: ${formatCampaignTime(
        entry.previousElapsed + entry.seconds
      )
      }`
    );

    for (const event of entry.triggeredEvents || []) {

      lines.push(
        `TIMED EVENT: ${event.countdown} - ` +
        event.event
      );
    }
  }

  const text = lines.join('\n');

  download(
    'session-report.txt',
    text,
    'text/plain'
  );
};

$('undo').onclick = () => { const h = state.history[0], t = h && state.trackers.find(t => t.id === h.trackerId); if (!t || t.level !== h.to || h.from < t.min || h.from > t.max) return; t.level = h.from; state.history.shift(); changed(); renderTrackers(); renderHistory(); };

$('reset').onclick = () => {

  if (!confirm(
    'Reset all campaign progress?\n\n' +
    'This includes tracker levels, discoveries, notes, ' +
    'history, elapsed time and countdown progress.\n\n' +
    'Countdown configurations will be preserved.'
  )) return;

  // Reset consequence trackers.
  for (const t of state.trackers) {
    t.level = t.start;
  }

  // Reset session discoveries and notes.
  for (const s of state.sessions) {

    for (const c of s.clues) {
      c.done = false;
    }

    for (const n of s.notes) {
      n.text = '';
    }
  }

  // Reset consequence history.
  state.history = [];

  // Reset campaign clock.
  if (state.clock) {

    state.clock.elapsed = 0;
    state.clock.history = [];

    for (const countdown of state.clock.countdowns) {

      countdown.remaining = countdown.duration;
      countdown.status = 'paused';
      countdown.createdAt = 0;

      for (const threshold of countdown.thresholds) {
        threshold.triggered = false;
      }
    }
  }

  $('reason').value = '';

  if ($('clockReason')) {
    $('clockReason').value = '';
  }

  if ($('clockTaskResult')) {
    $('clockTaskResult').textContent = '';
  }

  changed();
  renderAll();
};

window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// Restore the last campaign without requiring a file picker.
try { const raw = CampaignCore.getItem(STORAGE_KEY); if (raw) { const saved = JSON.parse(raw); load(saved.state, saved.filename || 'campaign.json'); if (!dirty) message('Restored locally saved campaign.'); } } catch (err) { message('Could not restore browser save: ' + err.message + '. Load a JSON backup to continue.', 'error'); }

CampaignViews.attach("campaignTracker");
