const body = document.querySelector('#leaderboard-rows');
const status = document.querySelector('#snapshot-status');
const audit = document.querySelector('#fable-audit');
const buttons = [...document.querySelectorAll('[data-sort]')];
let models = [];
let sortKey = 'overall_percent';
let descending = true;

function sourceUrl(source) {
  return source.startsWith('https://') ? source : `https://github.com/TsinghuaC3I/HandsOn/blob/main/${source}`;
}

function makeScore(value, column) {
  const cell = document.createElement('td');
  cell.className = `score-${column}`;
  if (value === null) {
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
  fill.style.width = `${Math.min(100, (value / {core: 30, transfer: 2, overall: 23}[column]) * 100)}%`;
  track.append(fill);
  cell.append(track);
  return cell;
}

function render() {
  const ranked = [...models].filter(model => model.overall_percent !== null)
    .sort((a, b) => b.overall_percent - a.overall_percent || a.model.localeCompare(b.model));
  const rank = new Map();
  ranked.forEach((model, index) => {
    const previous = ranked[index - 1];
    rank.set(model.model, previous && previous.overall_percent === model.overall_percent ? rank.get(previous.model) : index + 1);
  });
  const rows = [...models].sort((a, b) => {
    const left = a[sortKey];
    const right = b[sortKey];
    if (left === null) return 1;
    if (right === null) return -1;
    return (descending ? right - left : left - right) || a.model.localeCompare(b.model);
  });
  body.replaceChildren();
  rows.forEach(model => {
    const row = document.createElement('tr');
    if (model.overall_percent === null) row.className = 'unranked-row';
    const rankCell = document.createElement('td');
    rankCell.className = 'rank-cell';
    rankCell.textContent = rank.has(model.model) ? String(rank.get(model.model)).padStart(2, '0') : '—';
    const nameCell = document.createElement('th');
    nameCell.scope = 'row';
    const link = document.createElement('a');
    link.href = sourceUrl(model.source);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = model.model;
    const note = document.createElement('span');
    note.className = 'model-note';
    note.textContent = model.model.startsWith('Fable') ? 'Post-hoc 100-response cutoff' :
      model.model.startsWith('GPT') ? 'Prompted · mixed call budgets' :
      model.model.startsWith('DP') ? 'Core-only reference' : 'Trained checkpoint';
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
    if (data.schema !== 'handson_unified_leaderboard_v1' || data.models.length !== 11) throw new Error('Unexpected leaderboard data');
    models = data.models;
    const day = new Intl.DateTimeFormat('en', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(data.updated_utc));
    status.textContent = `Updated ${day} · Fable original audit ${data.fable_audited_original_trials}/660`;
    audit.textContent = `${data.fable_audited_original_trials}/660 original trials passed native audit at this snapshot.`;
    render();
  })
  .catch(() => {
    status.textContent = 'Results unavailable';
    body.querySelector('.loading-row').textContent = 'The leaderboard could not load. See the GitHub results linked below.';
  });
