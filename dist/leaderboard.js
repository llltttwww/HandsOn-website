const body = document.querySelector('#leaderboard-rows');
const status = document.querySelector('#snapshot-status');
const audit = document.querySelector('#fable-audit');
const buttons = [...document.querySelectorAll('[data-sort]')];
const STATUS = {
  handson_team: {label: 'HandsOn team', title: 'Evaluated by the HandsOn maintainers'},
  self_reported: {label: 'Self-reported', title: 'Run by its authors with the released evaluator, checked by CI and reviewed by the maintainers'},
};
const TRACKS = {multi_task: 'Multi-task policy', single_task: 'Single-task policies', zero_shot: 'Zero-shot controller'};
let models = [];
let scale = {};
let sortKey = 'overall_percent';
let descending = true;

function sourceUrl(source) {
  return source.startsWith('https://') ? source : `https://github.com/TsinghuaC3I/HandsOn/blob/main/${source}`;
}

function isRanked(model) {
  return model.ranked ?? model.overall_percent !== null;
}

function makeScore(value, column) {
  const cell = document.createElement('td');
  cell.className = `score-${column}`;
  if (value === null || value === undefined) {
    cell.textContent = '—';
    return cell;
  }
  const number = document.createElement('span');
  number.className = 'score-value';
  number.textContent = `${value.toFixed(1)}%`;
  cell.append(number);
  const track = document.createElement('span');
  track.className = 'score-track';
  track.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  fill.className = 'score-fill';
  fill.style.width = `${Math.min(100, (value / scale[column]) * 100)}%`;
  track.append(fill);
  cell.append(track);
  return cell;
}

function modelNote(model) {
  if ((model.evaluation ?? 'handson_team') !== 'handson_team') {
    return [model.contributor, TRACKS[model.track]].filter(Boolean).join(' · ');
  }
  return model.model.startsWith('Fable') ? 'Post-hoc 100-response cutoff' :
    model.model.startsWith('GPT-6.2 Astra') ? 'Prompted · 100 calls per trial' :
    model.model.startsWith('GPT') ? 'Prompted · mixed call budgets' :
    model.track === 'single_task' || model.model.startsWith('DP') ? 'Core-only reference' : 'Trained checkpoint';
}

function render() {
  // Ties share a rank when their displayed overall values are equal.
  const ranked = models.filter(isRanked)
    .sort((a, b) => b.overall_percent - a.overall_percent || a.model.localeCompare(b.model));
  const rank = new Map();
  ranked.forEach((model, index) => {
    const previous = ranked[index - 1];
    const tied = previous && previous.overall_percent.toFixed(1) === model.overall_percent.toFixed(1);
    rank.set(model, tied ? rank.get(previous) : index + 1);
  });
  const rows = [...models].sort((a, b) => {
    const left = a[sortKey] ?? null;
    const right = b[sortKey] ?? null;
    if (left === null && right === null) return a.model.localeCompare(b.model);
    if (left === null) return 1;
    if (right === null) return -1;
    return (descending ? right - left : left - right) || a.model.localeCompare(b.model);
  });
  body.replaceChildren();
  rows.forEach(model => {
    const row = document.createElement('tr');
    if (!rank.has(model)) row.className = 'unranked-row';
    const rankCell = document.createElement('td');
    rankCell.className = 'rank-cell';
    rankCell.textContent = rank.has(model) ? String(rank.get(model)).padStart(2, '0') : '—';
    const nameCell = document.createElement('th');
    nameCell.scope = 'row';
    const link = document.createElement('a');
    link.href = sourceUrl(model.source);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = model.model;
    if (model.annotation) {
      const star = document.createElement('span');
      star.className = 'annotation-star';
      star.textContent = ' *';
      star.title = model.annotation;
      link.append(star);
    }
    const note = document.createElement('span');
    note.className = 'model-note';
    const evaluation = STATUS[model.evaluation] ?? STATUS.handson_team;
    const badge = document.createElement('span');
    badge.className = `status-badge status-${model.evaluation ?? 'handson_team'}`;
    badge.textContent = evaluation.label;
    badge.title = evaluation.title;
    note.append(badge, document.createTextNode(modelNote(model) + (model.annotation ? ` · * ${model.annotation}` : '')));
    nameCell.append(link, note);
    row.append(rankCell, nameCell,
      makeScore(model.core_percent, 'core'),
      makeScore(model.transfer_percent, 'transfer'),
      makeScore(model.overall_percent, 'overall'));
    body.append(row);
  });
  buttons.forEach(button => {
    const active = button.dataset.sort === sortKey;
    if (button.parentElement.tagName === 'TH') button.parentElement.setAttribute('aria-sort', active ? (descending ? 'descending' : 'ascending') : 'none');
    else button.setAttribute('aria-pressed', String(active));
    button.querySelector('.sort-icon').textContent = active ? (descending ? '↓' : '↑') : '';
  });
}

function validRow(model) {
  return model && typeof model.model === 'string' && typeof model.source === 'string' &&
    typeof model.core_percent === 'number' &&
    ['transfer_percent', 'overall_percent'].every(key => model[key] === null || typeof model[key] === 'number');
}

buttons.forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.sort;
  descending = key === sortKey ? !descending : true;
  sortKey = key;
  render();
}));

fetch('assets/leaderboard.json')
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then(data => {
    if (data.schema !== 'handson_unified_leaderboard_v1' || !Array.isArray(data.models) ||
        !data.models.length || !data.models.every(validRow)) throw new Error('Unexpected leaderboard data');
    models = data.models;
    // Bars fill relative to the best value in each column (rounded up to a whole percent).
    for (const [column, key] of [['core', 'core_percent'], ['transfer', 'transfer_percent'], ['overall', 'overall_percent']]) {
      const best = Math.max(...models.map(model => model[key] ?? 0));
      scale[column] = Math.max(1, Math.ceil(best * 1.03));
    }
    const day = new Intl.DateTimeFormat('en', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(data.updated_utc));
    const submitted = models.filter(model => (model.evaluation ?? 'handson_team') !== 'handson_team').length;
    status.textContent = `Updated ${day} · Fable original audit ${data.fable_audited_original_trials}/660` +
      (submitted ? ` · ${submitted} community ${submitted === 1 ? 'entry' : 'entries'}` : '');
    audit.textContent = `${data.fable_audited_original_trials}/660 original trials passed native audit at this snapshot.`;
    render();
  })
  .catch(() => {
    status.textContent = 'Results unavailable';
    body.querySelector('.loading-row').textContent = 'The leaderboard could not load. See the GitHub results linked below.';
  });
