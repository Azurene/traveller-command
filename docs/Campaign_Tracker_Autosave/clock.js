
'use strict';

/* ==========================================
   TRAVELLER CAMPAIGN CLOCK
   All time values are stored in seconds.
   ========================================== */

function getCampaignClock() {
  if (!state) return null;

  state.clock ??= {
    elapsed: 0,
    countdowns: [],
    history: []
  };

  return state.clock;
}

function formatCampaignTime(seconds) {
  seconds = Math.max(0, Math.floor(seconds));

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const secs = seconds % 60;

  return `${days}d ` +
    `${String(hours).padStart(2, '0')}h ` +
    `${String(minutes).padStart(2, '0')}m ` +
    `${String(secs).padStart(2, '0')}s`;
}

function saveCampaignClock() {
  changed();
  renderCampaignClock();
}

/* ==========================================
   TIME ADVANCEMENT
   ========================================== */

function advanceCampaignTime(seconds, reason) {
  const clock = getCampaignClock();

  if (!clock) return;

  seconds = Number(seconds);

  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    alert('Enter a valid positive duration.');
    return;
  }

  if (!Number.isSafeInteger(clock.elapsed + seconds)) {
    alert('Duration is too large.');
    return;
  }

  reason = reason ||
    $('clockReason').value.trim() ||
    'Time advanced';

  const entry = {
    id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),
    type: 'advance',
    seconds,
    reason,
    sessionId: state.activeSession,
    previousElapsed: clock.elapsed,
    previousCountdowns: JSON.parse(
      JSON.stringify(clock.countdowns)
    ),
    recordedAt: new Date().toISOString(),
    triggeredEvents: []
  };

  clock.elapsed += seconds;

  for (const countdown of clock.countdowns) {

    if (countdown.status !== 'active') continue;

    countdown.remaining = Math.max(
      0,
      countdown.remaining - seconds
    );

    for (const threshold of countdown.thresholds) {

      if (!threshold.triggered &&
        countdown.remaining <= threshold.remaining) {

        threshold.triggered = true;

        entry.triggeredEvents.push({
          countdown: countdown.name,
          event: threshold.description
        });
      }
    }

    if (countdown.remaining === 0) {

      countdown.status = 'expired';

      entry.triggeredEvents.push({
        countdown: countdown.name,
        event: countdown.consequence ||
          'Countdown expired.'
      });
    }
  }

  clock.history.unshift(entry);

  $('clockReason').value = '';

  saveCampaignClock();
}

function advanceCustomTime() {

  const amount = Number(
    $('clockCustomAmount').value
  );

  const unit = Number(
    $('clockCustomUnit').value
  );

  advanceCampaignTime(amount * unit);
}

function rollTaskTime() {

  const multiplier = Number(
    $('clockTaskTimeframe').value
  );

  const roll = Math.floor(Math.random() * 6) + 1;

  const seconds = roll * multiplier;

  const reason =
    $('clockReason').value.trim() ||
    'Traveller task';

  $('clockTaskResult').textContent =
    `Rolled ${roll}: ${formatCampaignTime(seconds)}`;

  advanceCampaignTime(
    seconds,
    `${reason} (timeframe roll: ${roll})`
  );
}

/* ==========================================
   COUNTDOWN MANAGEMENT
   ========================================== */

function createCountdown() {

  const clock = getCampaignClock();

  if (!clock) return;

  const name = prompt('Countdown name:');

  if (!name || !name.trim()) return;

  const input = prompt(
    'Countdown duration in hours:',
    '72'
  );

  if (input === null) return;

  const duration = Math.round(Number(input) * 3600);

  if (!Number.isSafeInteger(duration) || duration <= 0) {
    alert('Enter a valid positive duration.');
    return;
  }

  const consequence = prompt(
    'What happens when the countdown expires?',
    ''
  );

  if (consequence === null) return;

  clock.countdowns.push({
    id: Date.now().toString(36) +
      Math.random().toString(36).slice(2),
    name: name.trim(),
    description: '',
    duration,
    remaining: duration,
    status: 'paused',
    consequence,
    thresholds: [],
    createdAt: clock.elapsed
  });

  saveCampaignClock();
}

function findCountdown(id) {

  return getCampaignClock()?.countdowns.find(
    countdown => countdown.id === id
  );
}

function setCountdownStatus(id, status) {

  const countdown = findCountdown(id);

  if (!countdown) return;

  if (!['active', 'paused', 'completed', 'cancelled']
    .includes(status)) return;

  if (!['active', 'paused']
    .includes(countdown.status)) return;

  if (status === 'active' && countdown.remaining <= 0) {
    return;
  }

  if (['completed', 'cancelled'].includes(status)) {

    if (!confirm(`${status}: ${countdown.name}?`)) {
      return;
    }
  }

  countdown.status = status;

  saveCampaignClock();
}

function editCountdown(id) {

  const countdown = findCountdown(id);

  if (!countdown) return;

  const name = prompt(
    'Countdown name:',
    countdown.name
  );

  if (!name || !name.trim()) return;

  const description = prompt(
    'Referee notes:',
    countdown.description || ''
  );

  if (description === null) return;

  const consequence = prompt(
    'Final consequence:',
    countdown.consequence
  );

  if (consequence === null) return;

  countdown.name = name.trim();
  countdown.description = description;
  countdown.consequence = consequence;

  saveCampaignClock();
}

function adjustCountdown(id) {

  const countdown = findCountdown(id);

  if (!countdown) return;

  if (!['active', 'paused'].includes(countdown.status)) {
    return;
  }

  const input = prompt(
    'Hours remaining:',
    String(countdown.remaining / 3600)
  );

  if (input === null) return;

  const remaining = Math.round(Number(input) * 3600);

  if (!Number.isSafeInteger(remaining) || remaining <= 0) {
    alert('Enter a positive duration.');
    return;
  }

  countdown.remaining = remaining;

  countdown.duration = Math.max(
    countdown.duration,
    remaining
  );

  // Previously triggered events remain triggered.
  for (const threshold of countdown.thresholds) {

    if (!threshold.triggered &&
      remaining <= threshold.remaining) {

      threshold.triggered = true;

      alert(
        `${countdown.name}: threshold reached.\n\n` +
        threshold.description
      );
    }
  }

  saveCampaignClock();
}

function deleteCountdown(id) {

  const clock = getCampaignClock();
  const countdown = findCountdown(id);

  if (!countdown) return;

  if (!confirm(`Delete "${countdown.name}"?`)) return;

  clock.countdowns = clock.countdowns.filter(
    item => item.id !== id
  );

  saveCampaignClock();
}

/* ==========================================
   TIMED CONSEQUENCES
   ========================================== */

function addCountdownThreshold(id) {

  const countdown = findCountdown(id);

  if (!countdown) return;

  const input = prompt(
    'Trigger consequence when this many hours remain:',
    '24'
  );

  if (input === null) return;

  const remaining = Math.round(Number(input) * 3600);

  if (!Number.isSafeInteger(remaining) ||
    remaining <= 0 ||
    remaining >= countdown.duration) {

    alert(
      'Threshold must be between zero ' +
      'and the starting duration.'
    );

    return;
  }

  const description = prompt(
    'What happens when this threshold is reached?'
  );

  if (!description || !description.trim()) return;

  const triggered = countdown.remaining <= remaining;

  countdown.thresholds.push({
    remaining,
    description: description.trim(),
    triggered
  });

  countdown.thresholds.sort(
    (a, b) => b.remaining - a.remaining
  );

  if (triggered) {
    alert('This threshold has already been reached.');
  }

  saveCampaignClock();
}

function removeCountdownThreshold(id, index) {

  const countdown = findCountdown(id);

  if (!countdown || !countdown.thresholds[index]) return;

  if (!confirm('Remove this timed consequence?')) return;

  countdown.thresholds.splice(index, 1);

  saveCampaignClock();
}

/* ==========================================
   UNDO TIME ADVANCEMENT
   ========================================== */

function undoCampaignTime() {

  const clock = getCampaignClock();

  if (!clock || !clock.history.length) return;

  const entry = clock.history[0];

  if (!confirm(
    'Undo the last time advancement?\n\n' +
    'Countdowns will return to their previous state. ' +
    'Countdown edits made since that advancement ' +
    'will also be reverted.'
  )) return;

  clock.elapsed = entry.previousElapsed;

  clock.countdowns = JSON.parse(
    JSON.stringify(entry.previousCountdowns)
  );

  clock.history.shift();

  saveCampaignClock();
}

/* ==========================================
   RENDER COUNTDOWN CARDS
   ========================================== */

function renderCampaignClock() {

  const clock = getCampaignClock();

  if (!clock) return;

  $('clockElapsed').textContent =
    formatCampaignTime(clock.elapsed);

  const root = $('countdownCards');

  root.replaceChildren();

  if (!clock.countdowns.length) {

    root.append(
      el('p', 'No secret countdowns configured.')
    );
  }

  for (const countdown of clock.countdowns) {

    const card = el(
      'article',
      undefined,
      'countdown-card'
    );

    const fraction =
      countdown.remaining / countdown.duration;

    if (countdown.status === 'expired') {
      card.classList.add('countdown-expired');
    }

    card.append(
      el('h3', countdown.name),
      el('small', countdown.status.toUpperCase())
    );

    const time = el(
      'div',
      formatCampaignTime(countdown.remaining),
      'countdown-time'
    );

    if (fraction <= 0.25) {
      time.classList.add('countdown-critical');
    } else if (fraction <= 0.5) {
      time.classList.add('countdown-warning');
    }

    card.append(time);

    const progress = el(
      'div',
      undefined,
      'countdown-progress'
    );

    const fill = el(
      'div',
      undefined,
      'countdown-progress-fill'
    );

    fill.style.width =
      `${Math.max(0, Math.min(100, fraction * 100))}%`;

    if (fraction <= 0.25) {
      fill.style.background = '#e08383';
    } else if (fraction <= 0.5) {
      fill.style.background = '#e1a36b';
    }

    progress.append(fill);
    card.append(progress);

    if (countdown.description) {
      card.append(
        el('p', countdown.description)
      );
    }

    card.append(
      el(
        'p',
        'Final consequence: ' +
        (countdown.consequence || 'Not specified'),
        'countdown-event'
      )
    );

    if (countdown.status === 'expired') {

      card.append(
        el(
          'strong',
          'DEADLINE REACHED — Resolve consequence.',
          'countdown-critical'
        )
      );
    }

    if (countdown.thresholds.length) {

      card.append(
        el('h3', 'Timed consequences')
      );
    }

    countdown.thresholds.forEach((threshold, index) => {

      const event = el(
        'div',
        undefined,
        'countdown-event'
      );

      const label = threshold.triggered
        ? 'TRIGGERED'
        : 'PENDING';

      event.append(
        el(
          'strong',
          `${label} — ` +
          `${formatCampaignTime(threshold.remaining)} remaining`
        ),
        el('p', threshold.description),
        button('Remove', () =>
          removeCountdownThreshold(countdown.id, index)
        )
      );

      card.append(event);
    });

    const controls = el(
      'div',
      undefined,
      'clock-controls'
    );

    if (countdown.status === 'paused') {

      controls.append(
        button('Start / Resume', () =>
          setCountdownStatus(countdown.id, 'active')
        )
      );
    }

    if (countdown.status === 'active') {

      controls.append(
        button('Pause', () =>
          setCountdownStatus(countdown.id, 'paused')
        )
      );
    }

    if (['active', 'paused'].includes(countdown.status)) {

      controls.append(
        button('Complete', () =>
          setCountdownStatus(countdown.id, 'completed')
        ),
        button('Cancel', () =>
          setCountdownStatus(countdown.id, 'cancelled')
        ),
        button('Adjust time', () =>
          adjustCountdown(countdown.id)
        ),
        button('+ Threshold', () =>
          addCountdownThreshold(countdown.id)
        )
      );
    }

    controls.append(
      button('Edit', () =>
        editCountdown(countdown.id)
      ),
      button('Delete', () =>
        deleteCountdown(countdown.id)
      )
    );

    card.append(controls);
    root.append(card);
  }

  renderClockHistory();
}

/* ==========================================
   RENDER TIME HISTORY
   ========================================== */

function renderClockHistory() {

  const clock = getCampaignClock();

  const root = $('clockHistory');

  root.replaceChildren();

  if (!clock.history.length) {

    root.append(
      el('p', 'No time advancements recorded.')
    );
  }

  for (const entry of clock.history) {

    const item = el(
      'div',
      undefined,
      'clock-history-entry'
    );

    item.append(
      el(
        'strong',
        `+${formatCampaignTime(entry.seconds)}`
      ),
      el('div', entry.reason),
      el(
        'small',
        `Session ${entry.sessionId} · ` +
        `Elapsed: ${formatCampaignTime(
          entry.previousElapsed + entry.seconds
        )}`
      )
    );

    for (const event of entry.triggeredEvents || []) {

      item.append(
        el(
          'p',
          `${event.countdown}: ${event.event}`,
          'countdown-warning'
        )
      );
    }

    root.append(item);
  }
}

/* ==========================================
   EXISTING APPLICATION INTEGRATION
   ========================================== */

$('tabs').addEventListener('click', event => {

  const tab = event.target.closest(
    '[data-tab="campaignClock"]'
  );

  if (tab && state) {
    renderCampaignClock();
  }
});

const originalRenderAll = renderAll;

renderAll = function () {

  originalRenderAll();

  if (state) {
    renderCampaignClock();
  }
};

// Handle campaigns restored before clock.js loads.

if (state) {
  renderCampaignClock();
}
