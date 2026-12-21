const body = document.querySelector('#leaderboard-rows');
const columnCount = body.closest('table').tHead.rows[0].cells.length;
const status = document.querySelector('#snapshot-status');
const podium = document.querySelector('#podium');
const entryCount = document.querySelector('#entry-count');
const sortButtons = [...document.querySelectorAll('[data-sort]')];
const trackButtons = [...document.querySelectorAll('[data-track]')];
const TRACKS = {multi_task: 'Multi-task', single_task: 'Single-task', zero_shot: 'Zero-shot'};
const PLACES = ['1st', '2nd', '3rd'];
const LINKS = [['report', 'Report'], ['code', 'Code'], ['checkpoint', 'Weights'], ['artifacts', 'Raw runs']];
// Logos in assets/orgs/: a model family's own mark when it has one, otherwise its organization's.
const MODEL_LOGOS = [[/^OpenWAM\b/i, 'openwam'], [/^HY-Embodied\b/i, 'hunyuan']];
const ORG_LOGOS = {
  'Google DeepMind': 'gemini',
  'Alibaba': 'qwen',
  'LimX Dynamics': 'limx-dynamics',
  'PHANES AI': 'phanes-ai',
  'Anthropic': 'claude', 'Columbia University': 'columbia', 'Dexmal': 'dexmal', 'GigaAI': 'gigaai',
  'HKUST (Guangzhou)': 'hkust-gz', 'National University of Singapore': 'nus', 'OpenAI': 'openai',
  'Physical Intelligence': 'physical-intelligence', 'Robbyant': 'robbyant', 'Tencent': 'tencent',
  'Tsinghua University': 'tsinghua',
};
const TYPE_LABELS = {VLA: 'VLA', WAM: 'WAM', DP: 'Diffusion policy', IL: 'Imitation', VLM: 'VLM', LLM: 'LLM', Agent: 'Agent', RL: 'RL', Other: 'Other'};
const TYPE_KINDS = {VLA: 'vla', WAM: 'wam', VLM: 'agent', LLM: 'agent', Agent: 'agent'};
let models = [];
let scale = {};
let rank = new Map();
let sortKey = 'overall_percent';
let descending = true;
let track = 'all';
const open = new Set();

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function sourceUrl(source) {
  return source.startsWith('https://') ? source : `https://github.com/TsinghuaC3I/HandsOn/blob/main/${source}`;
}

function externalLink(href, text, className) {
  const link = element('a', className, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function isRanked(model) {
  return model.ranked ?? model.overall_percent !== null;
}

function percent(value) {
  return value === null || value === undefined ? '—' : `${value.toFixed(1)}%`;
}

function contributor(model) {
  return model.contributor || 'HandsOn team';
}

function trackName(model) {
  return TRACKS[model.track] ?? model.track;
}

// A VLM that acts through a controller is one "VLM agent" tag; other types map one to one.
function modelTypes(model) {
  const types = Array.isArray(model.model_type) ? model.model_type : [];
  const agent = types.includes('VLM') && types.includes('Agent');
  const tags = agent ? [['VLM agent', 'agent']] : [];
  types.filter(type => !(agent && (type === 'VLM' || type === 'Agent')))
    .forEach(type => tags.push([TYPE_LABELS[type] ?? type, TYPE_KINDS[type] ?? 'other']));
  return tags;
}

function typeTags(model) {
  const wrap = element('span', 'type-tags');
  modelTypes(model).forEach(([label, kind]) => wrap.append(element('span', `type-tag type-${kind}`, label)));
  return wrap;
}

function logoFile(model) {
  return MODEL_LOGOS.find(([pattern]) => pattern.test(model.model))?.[1] ?? ORG_LOGOS[model.organization];
}

function orgLogo(model) {
  const org = model.organization;
  const file = logoFile(model);
  const logo = element('span', 'org-logo');
  if (!org && !file) {
    logo.classList.add('org-empty');
  } else if (file) {
    const image = element('img');
    image.src = `assets/orgs/${file}.png`;
    image.alt = '';
    image.width = 30;
    image.height = 30;
    logo.append(image);
  } else {
    const initials = org.split(/[\s()]+/).filter(word => /^[A-Z0-9]/.test(word)).map(word => word[0]).join('').slice(0, 2);
    logo.classList.add('org-initials');
    logo.textContent = initials || org[0];
  }
  logo.title = org ?? '';
  logo.setAttribute('aria-hidden', 'true');
  return logo;
}

function rankBadge(model) {
  const place = rank.get(model);
  if (place === undefined) return element('span', 'rank-badge rank-none', '—');
  const badge = element('span', `rank-badge${place <= 3 ? ` rank-${place}` : ''}`, String(place).padStart(2, '0'));
  badge.setAttribute('aria-label', `Rank ${place}`);
  return badge;
}

function modelName(model) {
  const link = externalLink(sourceUrl(model.source), model.model, 'model-link');
  if (model.annotation) {
    const star = element('span', 'annotation-star', ' *');
    star.title = model.annotation;
    link.append(star);
  }
  return link;
}

function makeScore(value, column) {
  const cell = element('td', `score-col score-${column}`);
  if (value === null || value === undefined) {
    cell.append(element('span', 'score-empty', '—'));
    return cell;
  }
  cell.append(element('span', 'score-value', percent(value)));
  const trackBar = element('span', 'score-track');
  trackBar.setAttribute('aria-hidden', 'true');
  const fill = element('span', 'score-fill');
  fill.style.width = `${Math.min(100, (value / scale[column]) * 100)}%`;
  trackBar.append(fill);
  cell.append(trackBar);
  return cell;
}

function detailItem(label, value) {
  const item = element('div', 'detail-item');
  item.append(element('dt', '', label));
  const description = element('dd');
  if (value instanceof Node) description.append(value); else description.textContent = value;
  item.append(description);
  return item;
}

function details(model) {
  const list = element('dl', 'row-details');
  if (model.protocol) list.append(detailItem('Protocol', model.protocol));
  if (typeof model.core_trials === 'number') {
    const trials = [`Core-50 ${model.core_successes.toLocaleString('en')} / ${model.core_trials.toLocaleString('en')}`];
    if (typeof model.transfer_trials === 'number') {
      trials.push(`Transfer-16 ${model.transfer_successes.toLocaleString('en')} / ${model.transfer_trials.toLocaleString('en')}`);
    }
    list.append(detailItem('Successes / trials', trials.join(' · ')));
  }
  if (Array.isArray(model.ci95_percent)) {
    list.append(detailItem('Overall 95% interval', `${model.ci95_percent[0].toFixed(1)}–${model.ci95_percent[1].toFixed(1)}%`));
  }
  if (model.listed_at) list.append(detailItem('Submitted', model.listed_at));
  if (model.annotation) list.append(detailItem('Maintainer note', model.annotation));
  const links = element('span', 'detail-links');
  const available = LINKS.filter(([key]) => model.links?.[key]);
  if (available.length) {
    available.forEach(([key, label]) => links.append(externalLink(model.links[key], `${label} ↗`)));
    links.append(externalLink(sourceUrl(model.source), 'Submission ↗'));
  } else {
    links.append(externalLink(sourceUrl(model.source), 'Source ↗'));
  }
  list.append(detailItem('Links', links));
  return list;
}

function renderPodium() {
  podium.replaceChildren();
  const top = models.filter(isRanked).sort((a, b) => rank.get(a) - rank.get(b)).slice(0, 3);
  top.forEach(model => {
    const place = rank.get(model);
    const card = element('li', `podium-card podium-${place}`);
    const head = element('div', 'podium-head');
    head.append(rankBadge(model), element('span', 'podium-place', PLACES[place - 1] ?? `${place}th`));
    if (model.evaluator_version) head.append(element('span', 'podium-version', `HandsOn ${model.evaluator_version}`));
    const name = element('h3', 'podium-model');
    name.append(orgLogo(model), modelName(model));
    const kind = modelTypes(model).map(([label]) => label).join(' + ');
    const meta = element('p', 'podium-meta', [model.organization ?? contributor(model), kind, trackName(model)].filter(Boolean).join(' · '));
    const score = element('p', 'podium-score');
    score.append(element('span', 'podium-value', percent(model.overall_percent)), element('span', 'podium-label', 'Overall'));
    const split = element('p', 'podium-split', `Core-50 ${percent(model.core_percent)} · Transfer-16 ${percent(model.transfer_percent)}`);
    card.append(head, name, meta, score, split);
    podium.append(card);
  });
}

function toggle(model, button) {
  if (open.has(model)) open.delete(model); else open.add(model);
  render();
  document.querySelector(`[data-toggle="${models.indexOf(model)}"]`)?.focus();
}

function render() {
  const rows = models.filter(model => track === 'all' || model.track === track).sort((a, b) => {
    const left = a[sortKey] ?? null;
    const right = b[sortKey] ?? null;
    if (left === null && right === null) return a.model.localeCompare(b.model);
    if (left === null) return 1;
    if (right === null) return -1;
    return (descending ? right - left : left - right) || a.model.localeCompare(b.model);
  });
  body.replaceChildren();
  if (!rows.length) {
    const row = element('tr');
    const cell = element('td', 'loading-row', 'No entries in this track yet.');
    cell.colSpan = columnCount;
    row.append(cell);
    body.append(row);
  }
  rows.forEach(model => {
    const index = models.indexOf(model);
    const expanded = open.has(model);
    const row = element('tr', `model-row${rank.has(model) ? '' : ' unranked-row'}${expanded ? ' is-open' : ''}`);
    const rankCell = element('td', 'rank-cell');
    rankCell.append(rankBadge(model));
    const nameCell = element('th', 'model-cell');
    nameCell.scope = 'row';
    const identity = element('div', 'model-id');
    const text = element('div', 'model-text');
    text.append(modelName(model));
    if (model.organization) text.append(element('span', 'model-org', model.organization));
    const mobileNote = element('span', 'model-note');
    if (model.evaluator_version) mobileNote.append(element('span', 'mobile-version', `HandsOn ${model.evaluator_version}`));
    mobileNote.append(typeTags(model), element('span', '', `${trackName(model)} · by ${contributor(model)}`));
    text.append(mobileNote);
    identity.append(orgLogo(model), text);
    nameCell.append(identity);
    const versionCell = element('td', 'version-cell', model.evaluator_version ?? '—');
    const typeCell = element('td', 'type-cell');
    typeCell.append(typeTags(model));
    const trackCell = element('td', 'track-cell', trackName(model));
    const byCell = element('td', `by-cell${(model.evaluation ?? 'handson_team') === 'handson_team' ? '' : ' by-community'}`, contributor(model));
    const toggleCell = element('td', 'toggle-cell');
    const button = element('button', 'row-toggle');
    button.type = 'button';
    button.dataset.toggle = String(index);
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-controls', `details-${index}`);
    button.setAttribute('aria-label', `${expanded ? 'Hide' : 'Show'} details for ${model.model}`);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    button.addEventListener('click', event => { event.stopPropagation(); toggle(model, button); });
    toggleCell.append(button);
    row.append(rankCell, nameCell, versionCell, typeCell, trackCell, byCell,
      makeScore(model.core_percent, 'core'),
      makeScore(model.transfer_percent, 'transfer'),
      makeScore(model.overall_percent, 'overall'),
      toggleCell);
    row.addEventListener('click', event => {
      if (event.target.closest('a, button')) return;
      toggle(model, button);
    });
    body.append(row);
    if (expanded) {
      const detailRow = element('tr', 'detail-row');
      detailRow.id = `details-${index}`;
      const cell = element('td');
      cell.colSpan = columnCount;
      cell.append(details(model));
      detailRow.append(cell);
      body.append(detailRow);
    }
  });
  sortButtons.forEach(button => {
    const active = button.dataset.sort === sortKey;
    if (button.parentElement.tagName === 'TH') button.parentElement.setAttribute('aria-sort', active ? (descending ? 'descending' : 'ascending') : 'none');
    else button.setAttribute('aria-pressed', String(active));
    button.querySelector('.sort-icon').textContent = active ? (descending ? '↓' : '↑') : '';
  });
  trackButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.track === track)));
}

function validRow(model) {
  return model && typeof model.model === 'string' && typeof model.source === 'string' &&
    typeof model.core_percent === 'number' &&
    ['transfer_percent', 'overall_percent'].every(key => model[key] === null || typeof model[key] === 'number');
}

sortButtons.forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.sort;
  descending = key === sortKey ? !descending : true;
  sortKey = key;
  render();
}));

trackButtons.forEach(button => button.addEventListener('click', () => {
  track = button.dataset.track;
  render();
}));

fetch('assets/leaderboard.json', {cache: 'no-cache'})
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
    // Ranks follow overall success; ties share a rank when their displayed values are equal.
    const ranked = models.filter(isRanked)
      .sort((a, b) => b.overall_percent - a.overall_percent || a.model.localeCompare(b.model));
    ranked.forEach((model, index) => {
      const previous = ranked[index - 1];
      const tied = previous && previous.overall_percent.toFixed(1) === model.overall_percent.toFixed(1);
      rank.set(model, tied ? rank.get(previous) : index + 1);
    });
    // The board changes when results land or when the dated Updates list records a listing.
    const noted = [...document.querySelectorAll('.updates-list time[datetime]')].map(time => time.dateTime);
    const latest = [data.updated_utc.slice(0, 10), ...noted].sort().pop();
    const day = new Intl.DateTimeFormat('en', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(`${latest}T00:00:00Z`));
    const community = models.filter(model => (model.evaluation ?? 'handson_team') !== 'handson_team').length;
    entryCount.textContent = String(models.length);
    status.textContent = `Updated ${day} · ${models.length} entries · ${ranked.length} ranked` +
      (community ? ` · ${community} community ${community === 1 ? 'entry' : 'entries'}` : '');
    renderPodium();
    render();
    // The new rows can push a deep link below the viewport after the initial scroll.
    document.querySelector('.leaderboard-page section:target')?.scrollIntoView({behavior: 'instant'});
  })
  .catch(() => {
    status.textContent = 'Results unavailable';
    body.querySelector('.loading-row').textContent = 'The leaderboard could not load. See the GitHub results linked below.';
  });
