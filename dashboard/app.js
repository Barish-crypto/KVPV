'use strict';

const el = id => document.getElementById(id);
let state = null;
let actor = '';
let busy = false;

async function api(path, payload) {
  const options = payload === undefined
    ? { method: 'GET' }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) };
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok || result?.ok !== true) throw Error(result?.error || '_server_error');
  return result.state;
}

function error(message) {
  el('error').textContent = message ? String(message?.message || message) : '';
}

async function refresh() {
  try {
    error('');
    const next = await api('/api/state');
    if (!next || !Array.isArray(next.modules) || !Array.isArray(next.actors)) throw Error('Dữ liệu module không hợp lệ');
    state = next;
    actor = actor && state.actors.some(row => row.actor === actor) ? actor : (state.actors[0]?.actor || '');
    renderActors();
    render();
    el('conn').textContent = state.actors.length
      ? 'Local · ' + state.modules.length + ' module'
      : 'Chưa có nhân vật';
  } catch (e) {
    error(e);
    el('list').innerHTML = '<div class="empty">Không tải được state. Kiểm tra server dashboard đang chạy.</div>';
  }
}

function renderActors() {
  const select = el('actor');
  select.replaceChildren(...state.actors.map(row => {
    const option = document.createElement('option');
    option.value = row.actor;
    option.textContent = 'Nhân vật ' + row.actor;
    return option;
  }));
  select.value = actor;
}

function currentModules() {
  return state.actors.find(row => row.actor === actor)?.modules || {};
}

function render() {
  if (!state) return;
  const settings = currentModules();
  const modules = state.modules || [];
  const query = el('search').value.trim().toLowerCase();
  const filter = el('filter').value;
  const visible = modules.filter(module => {
    const on = settings[module.file] === true;
    if (filter === 'on' && !on) return false;
    if (filter === 'off' && on) return false;
    if (!query) return true;
    return (module.file + ' ' + module.label).toLowerCase().includes(query);
  });

  el('total').textContent = String(modules.length);
  el('onCount').textContent = String(modules.filter(module => settings[module.file] === true).length);
  el('offCount').textContent = String(modules.filter(module => settings[module.file] !== true).length);

  if (!visible.length) {
    el('list').innerHTML = '<div class="empty">Không có module phù hợp bộ lọc.</div>';
    return;
  }
  const groups = new Map();
  for (const module of visible) {
    if (!groups.has(module.group)) groups.set(module.group, []);
    groups.get(module.group).push(module);
  }
  const nodes = [];
  for (const [group, rows] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const section = document.createElement('div');
    section.className = 'group';
    const heading = document.createElement('h2');
    heading.textContent = group + ' · ' + rows.length + ' module';
    section.appendChild(heading);
    const grid = document.createElement('div');
    grid.className = 'items';
    for (const module of rows) grid.appendChild(item(module, settings[module.file] === true));
    section.appendChild(grid);
    nodes.push(section);
  }
  el('list').replaceChildren(...nodes);
}

function item(module, on) {
  const row = document.createElement('div');
  row.className = 'item' + (on ? '' : ' off');
  const name = document.createElement('div');
  name.className = 'name';
  const file = document.createElement('strong');
  file.textContent = module.file;
  const apiName = document.createElement('span');
  apiName.textContent = module.label;
  name.append(file, apiName);
  const button = document.createElement('button');
  button.className = 'switch';
  button.type = 'button';
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label', (on ? 'Tắt ' : 'Bật ') + module.file);
  button.disabled = busy || !actor;
  button.addEventListener('click', () => void toggle(module.file, !on));
  row.append(name, button);
  return row;
}

async function apply(next) {
  state = next;
  if (!state.actors.some(row => row.actor === actor)) actor = state.actors[0]?.actor || '';
  renderActors();
  render();
}

async function toggle(file, enabled) {
  if (busy || !actor) return;
  busy = true;
  el('list').style.pointerEvents = 'none';
  try {
    error('');
    await apply(await api('/api/toggle', { actor, file, enabled }));
  } catch (e) {
    error(e);
  } finally {
    busy = false;
    el('list').style.pointerEvents = '';
  }
}

async function setAll(enabled) {
  if (busy || !actor) return;
  if (!enabled && !window.confirm('Tắt toàn bộ module cho nhân vật này? Bạn có thể bật lại bằng nút "Bật tất cả".')) return;
  busy = true;
  el('list').style.pointerEvents = 'none';
  try {
    error('');
    await apply(await api('/api/set-all', { actor, enabled }));
  } catch (e) {
    error(e);
  } finally {
    busy = false;
    el('list').style.pointerEvents = '';
  }
}

el('actor').addEventListener('change', event => { actor = event.target.value; render(); });
el('search').addEventListener('input', render);
el('filter').addEventListener('change', render);
el('refresh').addEventListener('click', () => void refresh());
el('allOn').addEventListener('click', () => void setAll(true));
el('allOff').addEventListener('click', () => void setAll(false));

void refresh();
