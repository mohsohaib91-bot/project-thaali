(() => {
'use strict';

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');
const r1 = n => Math.round(n * 10) / 10;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dkey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dkey(d); };

const store = {
  get(k, d) { try { const v = localStorage.getItem('thaali.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('thaali.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

const MEALS = [
  { id: 'breakfast', name: 'Breakfast', color: 'var(--saffron)', hex: '#F2A33A' },
  { id: 'lunch', name: 'Lunch', color: 'var(--pista)', hex: '#8DBB6A' },
  { id: 'snacks', name: 'Snacks', color: 'var(--rose)', hex: '#F0628F' },
  { id: 'dinner', name: 'Dinner', color: 'var(--peri)', hex: '#8E9CF0' },
];
const mealById = id => MEALS.find(m => m.id === id) || MEALS[0];
const defaultMeal = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snacks' : 'dinner'; };

const ICON = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
};

/* ================= state ================= */
let profile = store.get('profile', null);
let logs = store.get('logs', {});
let weights = store.get('weights', []);
let water = store.get('water', {});
let settings = store.get('settings', { serverUrl: '', token: '' });
let recents = store.get('recents', []);
const today = () => dkey(new Date());
const ui = { tab: 'today', date: today(), range: 7, sheet: null, animated: false };

const save = () => { store.set('logs', logs); store.set('weights', weights); store.set('water', water); store.set('recents', recents); };
const dayEntries = k => logs[k] || [];
const sumOf = es => es.reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.p, c: a.c + e.c, f: a.f + e.f }), { kcal: 0, p: 0, c: 0, f: 0 });

function calcTarget(p) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * p.activity;
  const adj = p.goal === 'lose' ? -500 : p.goal === 'gain' ? 400 : 0;
  return Math.max(1200, Math.round((tdee + adj) / 10) * 10);
}
function macroTargets(p) {
  const kcal = p.target;
  const protein = Math.round(Math.min(p.weight * (p.goal === 'gain' ? 1.8 : 1.5), kcal * 0.3 / 4));
  const fat = Math.round(kcal * 0.28 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { p: protein, c: carbs, f: fat };
}
function streak() {
  let k = today(); let n = 0;
  if (!dayEntries(k).length) k = addDays(k, -1);
  while (dayEntries(k).length) { n++; k = addDays(k, -1); }
  return n;
}

/* ================= toast & sheet plumbing ================= */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}
function openSheet(s) {
  const wasOpen = !!ui.sheet;
  ui.sheet = s;
  if (!wasOpen) { try { history.pushState({ sheet: 1 }, ''); } catch { /* ignore */ } }
  renderSheet();
}
function closeSheet() {
  if (history.state && history.state.sheet) history.back();
  else { ui.sheet = null; renderSheet(); }
}
window.addEventListener('popstate', () => { ui.sheet = null; renderSheet(); });

/* ================= render: root ================= */
function render() {
  const app = $('#app');
  if (!profile) { renderOnboarding(); $('#nav').innerHTML = ''; return; }
  renderView(); renderNav();
}
function renderNav() {
  const tab = (id, label, icon) => `<button class="tab ${ui.tab === id ? 'on' : ''}" data-a="tab" data-id="${id}" aria-label="${label}" ${ui.tab === id ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`;
  $('#nav').innerHTML =
    tab('today', 'Today', ICON.today) + tab('progress', 'Progress', ICON.chart) +
    `<button class="fab" data-a="add" aria-label="Add food">${ICON.plus}</button>` +
    `<button class="tab" data-a="camera" aria-label="Snap a meal">${ICON.cam}<span>Snap</span></button>` + tab('profile', 'You', ICON.user);
}
function renderView() {
  const v = $('#view');
  v.innerHTML = ui.tab === 'today' ? viewToday() : ui.tab === 'progress' ? viewProgress() : viewProfile();
  if (ui.tab === 'today') animateRing();
  window.scrollTo(0, 0);
}

/* ================= Today ================= */
function plateSvg(es, target) {
  const R = 88, C = 2 * Math.PI * R;
  const tot = sumOf(es).kcal;
  let start = 0; const segs = [];
  for (const m of MEALS) {
    const k = sumOf(es.filter(e => e.meal === m.id)).kcal;
    if (k <= 0) continue;
    let len = Math.min(k / target, 1) * C;
    len = Math.min(len, C - start);
    if (len <= 0) continue;
    const draw = Math.max(len - (len > 10 ? 4 : 0), 1);
    segs.push(`<circle class="seg" cx="130" cy="130" r="${R}" fill="none" stroke="${m.hex}" stroke-width="16" stroke-linecap="round" transform="rotate(-90 130 130)" style="stroke-dasharray:0 ${C};stroke-dashoffset:${-start}" data-da="${draw} ${C - draw}"/>`);
    start += len;
  }
  const left = target - tot; const over = left < 0;
  return `<svg class="plate" viewBox="0 0 260 260" role="img" aria-label="${fmt(Math.abs(left))} calories ${over ? 'over' : 'left'} of ${fmt(target)}">
    <defs><radialGradient id="pg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#34418A"/><stop offset="1" stop-color="#222C6A"/></radialGradient></defs>
    <circle cx="130" cy="130" r="126" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/>
    <circle cx="130" cy="130" r="118" fill="url(#pg)" stroke="rgba(255,255,255,.1)" stroke-width="1"/>
    <circle cx="130" cy="130" r="88" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="16"/>
    ${segs.join('')}
    <text class="plate-num ${over ? 'over' : ''}" x="130" y="134" text-anchor="middle">${fmt(Math.abs(left))}</text>
    <text class="plate-lbl" x="130" y="156" text-anchor="middle">${over ? 'kcal over' : 'kcal left'}</text>
    <text class="plate-goal" x="130" y="176" text-anchor="middle">${fmt(tot)} of ${fmt(target)}</text>
  </svg>`;
}
function animateRing() {
  const segs = $$('.seg[data-da]');
  if (ui.animated) { segs.forEach(s => s.style.strokeDasharray = s.dataset.da); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => { segs.forEach(s => s.style.strokeDasharray = s.dataset.da); ui.animated = true; }));
}
function greeting() { const h = new Date().getHours(); const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; return profile.name ? `${g}, ${esc(profile.name)}` : g; }

function viewToday() {
  const es = dayEntries(ui.date); const tot = sumOf(es); const mt = macroTargets(profile);
  const isToday = ui.date === today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const week = days.map(k => {
    const d = fromKey(k);
    return `<button class="day ${k === ui.date ? 'sel' : ''} ${dayEntries(k).length ? 'has' : ''}" data-a="day" data-k="${k}" aria-label="${d.toDateString()}" ${k === ui.date ? 'aria-pressed="true"' : ''}>${d.toLocaleDateString('en-US', { weekday: 'short' })}<b>${d.getDate()}</b><i></i></button>`;
  }).join('');
  const s = streak();
  const dateLabel = isToday ? fromKey(ui.date).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }) : fromKey(ui.date).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }) + ' (past day)';
  const macro = (label, v, t, color) => `<div class="macro"><div class="m-top"><span>${label}</span><b>${fmt(v)}<small style="font-weight:500;color:var(--muted)"> / ${t} g</small></b></div><div class="bar"><span style="width:${Math.min(100, t ? v / t * 100 : 0)}%;background:${color}"></span></div></div>`;
  const meals = MEALS.map(m => {
    const list = es.filter(e => e.meal === m.id); const k = sumOf(list).kcal;
    return `<section class="meal"><div class="meal-head"><span class="katori" style="background:${m.color}"></span><h2>${m.name}</h2><span class="kc">${k ? fmt(k) + ' kcal' : ''}</span><button class="add-mini" data-a="add" data-meal="${m.id}" aria-label="Add to ${m.name}">${ICON.plus}</button></div>
    ${list.length ? `<div class="entries">${list.map(e => `<div class="entry"><div class="nm"><b>${esc(e.name)}${e.src === 'ai' ? '<span class="badge-ai">AI</span>' : ''}</b><small>${esc(e.serving)}</small></div><span class="k">${fmt(e.kcal)}</span><button class="x" data-a="del" data-id="${e.id}" aria-label="Remove ${esc(e.name)}">${ICON.x}</button></div>`).join('')}</div>` : `<p class="empty-line">Nothing logged yet.</p>`}</section>`;
  }).join('');
  const glasses = water[ui.date] || 0;
  return `<div class="hero"><div class="hero-top"><div><h1>${greeting()}</h1><div class="sub">${dateLabel}</div></div>${s ? `<div class="streak">${s} day streak</div>` : ''}</div>
    <div class="week" role="group" aria-label="Pick a day">${week}</div>${plateSvg(es, profile.target)}</div>
    <div class="sheet-body">
      <div class="macros">${macro('Protein', tot.p, mt.p, 'var(--saffron)')}${macro('Carbs', tot.c, mt.c, 'var(--pista)')}${macro('Fat', tot.f, mt.f, 'var(--rose)')}</div>
      ${meals}
      <div class="water"><h2>Water <span>${glasses} of 8 glasses</span></h2><div class="glasses">${Array.from({ length: 8 }, (_, i) => `<button class="glass ${i < glasses ? 'on' : ''}" data-a="water" data-n="${i + 1}" aria-label="${i + 1} glasses"></button>`).join('')}</div></div>
    </div>`;
}

/* ================= Progress ================= */
function viewProgress() {
  const n = ui.range; const days = Array.from({ length: n }, (_, i) => addDays(today(), i - (n - 1)));
  const data = days.map(k => ({ k, kcal: sumOf(dayEntries(k)).kcal, logged: dayEntries(k).length > 0 }));
  const logged = data.filter(d => d.logged);
  const avg = logged.length ? logged.reduce((a, d) => a + d.kcal, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, d) => a + sumOf(dayEntries(d.k)).p, 0) / logged.length : 0;
  const W = 340, H = 170, pad = 30, top = 10;
  const max = Math.max(profile.target * 1.25, ...data.map(d => d.kcal), 1);
  const bw = (W - pad) / n; const ty = top + (H - top - 22) * (1 - profile.target / max);
  const bars = data.map((d, i) => {
    const h = (H - top - 22) * d.kcal / max; const x = pad + i * bw + bw * 0.18; const w = bw * 0.64;
    const over = d.kcal > profile.target;
    const lbl = n === 7 ? fromKey(d.k).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3) : (i % 5 === 0 ? fromKey(d.k).getDate() : '');
    return `<rect x="${x}" y="${H - 22 - h}" width="${w}" height="${Math.max(h, d.logged ? 2 : 0)}" rx="${Math.min(6, w / 2)}" fill="${over ? '#F0628F' : '#8E9CF0'}"/><text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${lbl}</text>`;
  }).join('');
  const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Calories per day"><line x1="${pad}" x2="${W}" y1="${ty}" y2="${ty}" stroke="#E0457B" stroke-dasharray="4 4" stroke-width="1.5"/><text x="0" y="${ty + 3}">${fmt(profile.target)}</text>${bars}</svg>`;
  const ws = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  let wchart = '<p class="note">Log your weight to see your trend here.</p>';
  if (ws.length >= 2) {
    const vals = ws.map(w => w.kg); const lo = Math.min(...vals, profile.goalWeight) - 1, hi = Math.max(...vals, profile.goalWeight) + 1;
    const X = i => 12 + i * (W - 24) / (ws.length - 1), Y = v => 14 + (H - 40) * (1 - (v - lo) / (hi - lo));
    const path = ws.map((w, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(w.kg)}`).join(' ');
    wchart = `<svg class="chart" viewBox="0 0 ${W} ${H - 20}" role="img" aria-label="Weight over time"><line x1="0" x2="${W}" y1="${Y(profile.goalWeight)}" y2="${Y(profile.goalWeight)}" stroke="#8DBB6A" stroke-dasharray="4 4" stroke-width="1.5"/><text x="2" y="${Y(profile.goalWeight) - 4}">Goal ${profile.goalWeight} kg</text><path d="${path}" fill="none" stroke="#E0457B" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${ws.map((w, i) => `<circle cx="${X(i)}" cy="${Y(w.kg)}" r="4" fill="#E0457B"/>`).join('')}</svg>`;
  }
  const last = ws.length ? ws[ws.length - 1].kg : profile.weight; const first = ws.length ? ws[0].kg : profile.weight;
  const diff = r1(last - first);
  return `<div class="screen"><h1>Progress</h1><p class="lead">How your eating and weight are moving.</p>
    <div class="seg-control" role="group" aria-label="Range"><button class="${n === 7 ? 'on' : ''}" data-a="range" data-n="7">7 days</button><button class="${n === 30 ? 'on' : ''}" data-a="range" data-n="30">30 days</button></div>
    <div class="stats"><div class="stat"><b>${logged.length ? fmt(avg) : '–'}</b><span>avg kcal</span></div><div class="stat"><b>${logged.length}/${n}</b><span>days logged</span></div><div class="stat"><b>${logged.length ? fmt(avgP) + ' g' : '–'}</b><span>avg protein</span></div></div>
    <div class="panel"><h2>Calories per day</h2>${chart}<p class="note">Dashed line is your daily goal. Pink bars went over it.</p></div>
    <div class="panel"><h2>Weight</h2>${wchart}
      <p class="note">${ws.length ? `Now ${last} kg · ${diff === 0 ? 'no change yet' : (diff > 0 ? '+' : '') + diff + ' kg since you started'} · goal ${profile.goalWeight} kg` : `Goal ${profile.goalWeight} kg`}</p>
      <div class="row2" style="margin-top:12px"><input id="wIn" class="input" type="number" inputmode="decimal" step="0.1" min="20" max="300" placeholder="Today's weight (kg)" aria-label="Today's weight in kilograms"><button class="btn" style="margin:0;padding:12px" data-a="saveWeight">Save weight</button></div></div></div>`;
}

/* ================= Profile ================= */
function profileFields(p) {
  const sel = (v, cur) => v == cur ? 'selected' : '';
  return `
  <label class="field"><span>Your name <small>(optional)</small></span><input id="f-name" class="input" value="${esc(p.name || '')}" autocomplete="given-name"></label>
  <div class="row2"><label class="field"><span>Sex</span><select id="f-sex" class="input"><option value="male" ${sel('male', p.sex)}>Male</option><option value="female" ${sel('female', p.sex)}>Female</option></select></label>
  <label class="field"><span>Age</span><input id="f-age" class="input" type="number" inputmode="numeric" min="14" max="100" value="${p.age}"></label></div>
  <div class="row2"><label class="field"><span>Height <small>cm</small></span><input id="f-height" class="input" type="number" inputmode="numeric" min="100" max="250" value="${p.height}"></label>
  <label class="field"><span>Weight <small>kg</small></span><input id="f-weight" class="input" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${p.weight}"></label></div>
  <label class="field"><span>Goal weight <small>kg</small></span><input id="f-goalw" class="input" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${p.goalWeight}"></label>
  <label class="field"><span>Daily activity</span><select id="f-act" class="input">
    <option value="1.2" ${sel(1.2, p.activity)}>Mostly sitting (desk job)</option><option value="1.375" ${sel(1.375, p.activity)}>Light (walks, some chores)</option>
    <option value="1.55" ${sel(1.55, p.activity)}>Active (exercise 3 to 5 days)</option><option value="1.725" ${sel(1.725, p.activity)}>Very active (daily training or physical work)</option></select></label>
  <label class="field"><span>Goal</span><select id="f-goal" class="input"><option value="lose" ${sel('lose', p.goal)}>Lose weight</option><option value="maintain" ${sel('maintain', p.goal)}>Stay at my weight</option><option value="gain" ${sel('gain', p.goal)}>Gain weight</option></select></label>`;
}
function readProfile() {
  const g = id => $('#' + id).value;
  const p = { name: g('f-name').trim(), sex: g('f-sex'), age: +g('f-age'), height: +g('f-height'), weight: +g('f-weight'), goalWeight: +g('f-goalw'), activity: +g('f-act'), goal: g('f-goal') };
  if (![p.age, p.height, p.weight, p.goalWeight].every(n => n > 0)) { toast('Fill in age, height and weight'); return null; }
  p.target = calcTarget(p); return p;
}
function renderOnboarding() {
  const base = { name: '', sex: 'male', age: 30, height: 170, weight: 70, goalWeight: 65, activity: 1.375, goal: 'lose' };
  $('#view').innerHTML = `<div class="welcome"><h1>Log meals the way you eat them.</h1><p>Roti, biryani, chai or a burger. Add it in seconds and see where your day stands.</p><div class="dots">${MEALS.map(m => `<i style="background:${m.hex}"></i>`).join('')}</div></div>
  <div class="sheet-body"><h2 style="font-size:22px">Set your daily goal</h2><p class="note" style="margin-top:4px">We use this to work out your calories. You can change it any time.</p>${profileFields(base)}<button class="btn rose" data-a="start">Start tracking</button></div>`;
}
function viewProfile() {
  const mt = macroTargets(profile);
  return `<div class="screen"><h1>You</h1><p class="lead">Your goal is ${fmt(profile.target)} kcal a day (${mt.p} g protein, ${mt.c} g carbs, ${mt.f} g fat).</p>
    <div class="panel"><h2>Your details</h2>${profileFields(profile)}
      <label class="field"><span>Daily calories <small>auto-calculated, you can override</small></span><input id="f-target" class="input" type="number" inputmode="numeric" min="1000" max="6000" value="${profile.target}"></label>
      <button class="btn" data-a="saveProfile">Save changes</button></div>
    <div class="panel"><h2>AI photo estimate</h2><p class="note" style="margin-top:0">Connect the Thaali AI server to estimate calories from photos. Without it, the app matches your description against the built-in food list.</p>
      <label class="field"><span>Server address</span><input id="s-url" class="input" type="url" placeholder="https://your-server.example.com" value="${esc(settings.serverUrl)}"></label>
      <label class="field"><span>App token <small>optional</small></span><input id="s-token" class="input" type="password" autocomplete="off" value="${esc(settings.token)}"></label>
      <button class="btn ghost" data-a="saveSettings">Save server</button></div>
    <div class="panel"><h2>Your data</h2><p class="note" style="margin-top:0">Everything is stored on this phone only.</p>
      <button class="btn ghost" data-a="backup">Copy backup to clipboard</button><button class="btn danger" data-a="reset">Delete all data</button></div></div>`;
}

/* ================= Sheets ================= */
function renderSheet() {
  const el = $('#sheet');
  if (!ui.sheet) { el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; return; }
  el.hidden = false; document.body.style.overflow = 'hidden';
  const s = ui.sheet;
  el.innerHTML = `<div class="sheet-card" role="dialog" aria-modal="true">${s.type === 'add' ? (s.pick ? pickHtml(s) : addHtml(s)) : camHtml(s)}</div>`;
  if (s.type === 'add' && !s.pick) { const i = $('#q'); if (i && !s.noFocus) i.focus(); }
}
const mealPills = cur => `<div class="pill-row" role="group" aria-label="Meal">${MEALS.map(m => `<button class="pill ${cur === m.id ? 'on' : ''}" data-a="setMeal" data-id="${m.id}"><span class="katori" style="background:${m.color}"></span>${m.name}</button>`).join('')}</div>`;

function foodRow(f) {
  return `<button class="food" data-a="pick" data-id="${f.id}"><div class="nm"><b>${esc(f.name)}</b><small>${esc(f.serving)} · ${f.cat}</small></div><div class="k">${f.kcal}<small>kcal</small></div></button>`;
}
function searchFoods(q, cat) {
  const t = q.toLowerCase().split(/\s+/).filter(Boolean);
  let list = FOODS.filter(f => cat === 'All' || f.cat === cat);
  if (!t.length) return list;
  return list.map(f => {
    const name = f.name.toLowerCase(), hay = name + ' ' + f.aka.toLowerCase();
    if (!t.every(w => hay.includes(w))) return null;
    return { f, s: (name.startsWith(t[0]) ? 0 : hay.split(/\W+/).some(w => w.startsWith(t[0])) ? 1 : 2) };
  }).filter(Boolean).sort((a, b) => a.s - b.s).map(x => x.f);
}
function resultsHtml(s) {
  const list = searchFoods(s.q, s.cat);
  let out = '';
  if (!s.q && s.cat === 'All' && recents.length) {
    const rec = recents.map(id => FOODS[id]).filter(Boolean).slice(0, 5);
    out += `<div class="list-label">Recent</div>${rec.map(foodRow).join('')}<div class="list-label">All foods</div>`;
  }
  out += list.slice(0, 80).map(foodRow).join('');
  if (!list.length) out = `<div class="empty">No match for “${esc(s.q)}”.<br>Add it yourself below or try Snap to estimate from a description.</div>`;
  out += `<button class="btn ghost" data-a="custom">Add your own food</button>`;
  return out;
}
function addHtml(s) {
  return `<div class="sheet-head"><h2>Add food</h2><button class="icon-btn" data-a="close" aria-label="Close">${ICON.x}</button></div>
  <div class="sheet-scroll"><div style="margin-bottom:8px">${mealPills(s.meal)}</div>
    <div class="search">${ICON.search}<input id="q" class="input" type="search" placeholder="Search roti, biryani, chai, pizza…" value="${esc(s.q)}" autocomplete="off" aria-label="Search foods"></div>
    <div class="chips" role="group" aria-label="Category">${FOOD_CATS.map(c => `<button class="chip ${s.cat === c ? 'on' : ''}" data-a="cat" data-c="${esc(c)}">${c}</button>`).join('')}</div>
    <div id="results">${resultsHtml(s)}</div></div>`;
}
function pickHtml(s) {
  const f = s.pick, q = s.qty;
  if (f.id === 'custom') {
    return `<div class="sheet-head"><button class="icon-btn" data-a="unpick" aria-label="Back">${ICON.back}</button><h2>Your own food</h2><button class="icon-btn" data-a="close" aria-label="Close">${ICON.x}</button></div>
    <div class="sheet-scroll"><label class="field"><span>Name</span><input id="c-name" class="input" placeholder="e.g. Mom's aloo gobi"></label>
    <label class="field"><span>Calories</span><input id="c-kcal" class="input" type="number" inputmode="numeric" min="0" placeholder="kcal"></label>
    <div class="row2"><label class="field"><span>Protein <small>g</small></span><input id="c-p" class="input" type="number" inputmode="decimal" min="0" placeholder="0"></label><label class="field"><span>Carbs <small>g</small></span><input id="c-c" class="input" type="number" inputmode="decimal" min="0" placeholder="0"></label></div>
    <label class="field"><span>Fat <small>g</small></span><input id="c-f" class="input" type="number" inputmode="decimal" min="0" placeholder="0"></label>
    <div class="field"><span>Meal</span>${mealPills(s.meal)}</div><button class="btn rose" data-a="logCustom">Add to ${mealById(s.meal).name}</button></div>`;
  }
  return `<div class="sheet-head"><button class="icon-btn" data-a="unpick" aria-label="Back">${ICON.back}</button><h2>Portion</h2><button class="icon-btn" data-a="close" aria-label="Close">${ICON.x}</button></div>
  <div class="sheet-scroll"><div class="pick-name">${esc(f.name)}</div><div class="pick-serv">1 serving = ${esc(f.serving)}</div>
    <div class="stepper"><button data-a="qty" data-d="-0.5" aria-label="Less">−</button><output aria-live="polite">${q}</output><button data-a="qty" data-d="0.5" aria-label="More">+</button></div>
    <div class="big-k"><b>${fmt(f.kcal * q)}</b> kcal</div>
    <div class="nutri"><div><b>${r1(f.p * q)} g</b><span>Protein</span></div><div><b>${r1(f.c * q)} g</b><span>Carbs</span></div><div><b>${r1(f.f * q)} g</b><span>Fat</span></div></div>
    <div class="field"><span>Meal</span>${mealPills(s.meal)}</div><button class="btn rose" data-a="logPick">Add to ${mealById(s.meal).name}</button></div>`;
}
function camHtml(s) {
  const head = `<div class="sheet-head"><h2>Snap your meal</h2><button class="icon-btn" data-a="close" aria-label="Close">${ICON.x}</button></div>`;
  if (s.items && s.items.length) {
    const t = sumOf(s.items);
    return head + `<div class="sheet-scroll"><p class="note" style="margin:0 0 4px">${esc(s.note || 'Estimates are approximate. Remove or fix anything that looks off.')}</p>
      ${s.items.map((it, i) => `<div class="result-item"><div class="nm"><b>${esc(it.name)}</b><small>${esc(it.serving)} · P ${r1(it.p)} C ${r1(it.c)} F ${r1(it.f)} g${it.conf ? ' · ' + esc(it.conf) : ''}</small></div><b>${fmt(it.kcal)}</b><button class="x icon-btn" data-a="rmItem" data-i="${i}" aria-label="Remove ${esc(it.name)}">${ICON.x}</button></div>`).join('')}
      <div class="total-line"><span>Total</span><span>${fmt(t.kcal)} kcal</span></div>
      <div class="field"><span>Meal</span>${mealPills(s.meal)}</div>
      <button class="btn rose" data-a="logAI">Add to ${mealById(s.meal).name}</button><button class="btn ghost" data-a="camReset">Try again</button></div>`;
  }
  return head + `<div class="sheet-scroll">
    <button class="drop" data-a="shoot" aria-label="Take or choose a photo">${s.img ? `<img src="${s.img}" alt="Your meal">` : `${ICON.cam}<b>Take a photo</b><span>or choose one from your gallery</span>`}</button>
    <input id="file" type="file" accept="image/*" capture="environment" hidden>
    <label class="field"><span>What are you eating or drinking? <small>${settings.serverUrl ? 'Helps the AI get portions right' : 'Required without the AI server'}</small></span>
      <textarea id="desc" class="input" placeholder="e.g. 2 rotis, 1 bowl chicken karahi and a glass of lassi">${esc(s.desc || '')}</textarea></label>
    <div class="field"><span>Meal</span>${mealPills(s.meal)}</div>
    ${s.err ? `<p class="note" style="color:var(--danger);font-weight:600">${esc(s.err)}</p>` : ''}
    <button class="btn rose" data-a="estimate" ${s.busy ? 'disabled' : ''}>${s.busy ? '<span class="spin"></span>Estimating…' : 'Estimate calories'}</button></div>`;
}

/* ================= estimation ================= */
const NUMW = { half: .5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, a: 1, an: 1 };
function bestMatch(q) {
  const toks = q.split(/\s+/).map(w => w.replace(/s$/, '')).filter(w => w.length > 1);
  if (!toks.length) return null;
  let best = null, bs = 0;
  for (const f of FOODS) {
    const hay = (f.name + ' ' + f.aka).toLowerCase();
    const hits = toks.filter(t => hay.includes(t)).length;
    if (!hits) continue;
    const score = hits / toks.length + (f.name.toLowerCase().startsWith(toks[0]) ? 0.3 : 0) - Math.abs(f.name.split(/\s+/).length - toks.length) * 0.02;
    if (hits / toks.length >= 0.5 && score > bs) { bs = score; best = f; }
  }
  return best;
}
const itemFromFood = (f, qty, extra = {}) => ({ name: f.name, serving: `${qty} × ${f.serving}`, qty, kcal: f.kcal * qty, p: f.p * qty, c: f.c * qty, f: f.f * qty, ...extra });
function localEstimate(text) {
  const parts = text.toLowerCase().split(/,|\band\b|\+|&|\n|\bwith\b/).map(x => x.trim()).filter(Boolean);
  const items = [];
  for (const part of parts) {
    let qty = 1, rest = part;
    const m = part.match(/^(\d+(?:\.\d+)?|half|one|two|three|four|five|six|a|an)\s+(?:x\s*)?(.*)$/);
    if (m) { qty = NUMW[m[1]] ?? parseFloat(m[1]); rest = m[2]; }
    rest = rest.replace(/\b(cups?|bowls?|plates?|pieces?|pcs|glass(?:es)?|slices?|cans?|of|small|large|big)\b/g, ' ').replace(/\s+/g, ' ').trim();
    const f = bestMatch(rest || part);
    if (f && qty > 0 && qty <= 20) items.push(itemFromFood(f, qty, { conf: 'rough match' }));
  }
  return items;
}
async function readImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, 1024 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
async function serverEstimate(img, desc) {
  const res = await fetch(settings.serverUrl.replace(/\/$/, '') + '/estimate', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Token': settings.token || '' },
    body: JSON.stringify({ image: img ? img.split(',')[1] : null, mime: 'image/jpeg', description: desc }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The AI server returned an error.');
  return { items: (data.items || []).map(i => ({ name: i.name, serving: i.portion || '1 serving', kcal: +i.kcal || 0, p: +i.protein || 0, c: +i.carbs || 0, f: +i.fat || 0, conf: i.confidence ? i.confidence + ' confidence' : '' })), note: data.note };
}

/* ================= actions ================= */
function logEntry(meal, e) {
  const k = ui.date; (logs[k] = logs[k] || []).push({ id: uid(), meal, t: Date.now(), ...e }); save();
}
const A = {
  tab(el) { ui.tab = el.dataset.id; render(); },
  day(el) { ui.date = el.dataset.k; renderView(); },
  add(el) { openSheet({ type: 'add', meal: el.dataset.meal || defaultMeal(), q: '', cat: 'All', pick: null, qty: 1 }); },
  camera() { openSheet({ type: 'cam', meal: defaultMeal(), img: null, desc: '', items: null, busy: false, err: '' }); },
  close() { closeSheet(); },
  del(el) { logs[ui.date] = dayEntries(ui.date).filter(e => e.id !== el.dataset.id); save(); renderView(); toast('Removed'); },
  water(el) { const n = +el.dataset.n; water[ui.date] = (water[ui.date] || 0) === n ? n - 1 : n; save(); renderView(); },
  range(el) { ui.range = +el.dataset.n; renderView(); },
  setMeal(el) { ui.sheet.meal = el.dataset.id; keepDesc(); renderSheet(); },
  cat(el) { ui.sheet.cat = el.dataset.c; ui.sheet.noFocus = true; renderSheet(); ui.sheet.noFocus = false; },
  pick(el) { ui.sheet.pick = FOODS[+el.dataset.id]; ui.sheet.qty = 1; renderSheet(); },
  unpick() { ui.sheet.pick = null; renderSheet(); },
  custom() { ui.sheet.pick = { id: 'custom' }; renderSheet(); },
  qty(el) { ui.sheet.qty = Math.max(0.5, Math.min(20, ui.sheet.qty + +el.dataset.d)); renderSheet(); },
  logPick() {
    const s = ui.sheet, f = s.pick, q = s.qty;
    logEntry(s.meal, { name: f.name, serving: `${q} × ${f.serving}`, kcal: Math.round(f.kcal * q), p: r1(f.p * q), c: r1(f.c * q), f: r1(f.f * q), src: 'db' });
    recents = [f.id, ...recents.filter(i => i !== f.id)].slice(0, 8); save();
    closeSheet(); renderView(); toast(`Added to ${mealById(s.meal).name}`);
  },
  logCustom() {
    const name = $('#c-name').value.trim(), kcal = +$('#c-kcal').value;
    if (!name || !(kcal >= 0) || $('#c-kcal').value === '') { toast('Add a name and calories'); return; }
    logEntry(ui.sheet.meal, { name, serving: '1 serving', kcal: Math.round(kcal), p: +$('#c-p').value || 0, c: +$('#c-c').value || 0, f: +$('#c-f').value || 0, src: 'custom' });
    const m = ui.sheet.meal; closeSheet(); renderView(); toast(`Added to ${mealById(m).name}`);
  },
  shoot() { $('#file').click(); },
  async estimate() {
    const s = ui.sheet; keepDesc();
    if (!s.img && !s.desc.trim()) { s.err = 'Take a photo or describe what you ate.'; renderSheet(); return; }
    s.err = ''; s.busy = true; renderSheet();
    try {
      let res;
      if (settings.serverUrl) res = await serverEstimate(s.img, s.desc);
      else {
        if (!s.desc.trim()) throw new Error('Describe the meal so we can match it, or connect the AI server in You → AI photo estimate.');
        const items = localEstimate(s.desc);
        if (!items.length) throw new Error('No match in the food list. Try names like “2 roti, dal tadka”, or add it yourself from Add food.');
        res = { items, note: 'Matched from your description using the built-in food list. Connect the AI server to estimate from the photo too.' };
      }
      if (!res.items.length) throw new Error('Could not find any food. Add more detail to the description.');
      s.items = res.items; s.note = res.note;
    } catch (e) { s.err = e.message || 'Something went wrong. Try again.'; }
    s.busy = false; renderSheet();
  },
  rmItem(el) { ui.sheet.items.splice(+el.dataset.i, 1); if (!ui.sheet.items.length) ui.sheet.items = null; renderSheet(); },
  camReset() { ui.sheet.items = null; renderSheet(); },
  logAI() {
    const s = ui.sheet;
    s.items.forEach(it => logEntry(s.meal, { name: it.name, serving: it.serving, kcal: Math.round(it.kcal), p: r1(it.p), c: r1(it.c), f: r1(it.f), src: 'ai' }));
    closeSheet(); renderView(); toast(`Added to ${mealById(s.meal).name}`);
  },
  start() { const p = readProfile(); if (!p) return; profile = p; store.set('profile', p); weights = [{ date: today(), kg: p.weight }]; save(); render(); },
  saveProfile() {
    const p = readProfile(); if (!p) return;
    const t = +$('#f-target').value;
    if (t >= 1000 && t <= 6000 && t !== profile.target) p.target = t;
    const weightChanged = p.weight !== profile.weight;
    profile = p; store.set('profile', p);
    if (weightChanged) { weights = weights.filter(w => w.date !== today()); weights.push({ date: today(), kg: p.weight }); save(); }
    renderView(); toast('Saved');
  },
  saveWeight() {
    const kg = +$('#wIn').value; if (!(kg >= 20 && kg <= 300)) { toast('Enter your weight in kg'); return; }
    weights = weights.filter(w => w.date !== today()); weights.push({ date: today(), kg: r1(kg) });
    profile.weight = r1(kg); store.set('profile', profile); save(); renderView(); toast('Weight saved');
  },
  saveSettings() { settings = { serverUrl: $('#s-url').value.trim(), token: $('#s-token').value.trim() }; store.set('settings', settings); toast(settings.serverUrl ? 'Server saved' : 'Using built-in food list'); },
  async backup() {
    const txt = JSON.stringify({ profile, logs, weights, water }, null, 2);
    try { await navigator.clipboard.writeText(txt); toast('Backup copied'); } catch { toast('Could not copy on this device'); }
  },
  reset() {
    if (!confirm('Delete all your meals, weights and settings from this phone? This cannot be undone.')) return;
    try { Object.keys(localStorage).filter(k => k.startsWith('thaali.')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
    profile = null; logs = {}; weights = []; water = {}; recents = []; settings = { serverUrl: '', token: '' }; ui.tab = 'today'; render();
  },
};
function keepDesc() { const d = $('#desc'); if (d && ui.sheet) ui.sheet.desc = d.value; }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (el && A[el.dataset.a]) A[el.dataset.a](el, e);
  else if (e.target.id === 'sheet') closeSheet();
});
document.addEventListener('input', e => {
  if (e.target.id === 'q' && ui.sheet) { ui.sheet.q = e.target.value; $('#results').innerHTML = resultsHtml(ui.sheet); }
  if (e.target.id === 'desc' && ui.sheet) ui.sheet.desc = e.target.value;
});
document.addEventListener('change', async e => {
  if (e.target.id === 'file' && e.target.files[0] && ui.sheet) {
    keepDesc();
    try { ui.sheet.img = await readImage(e.target.files[0]); ui.sheet.err = ''; } catch { ui.sheet.err = 'Could not read that photo. Try another.'; }
    renderSheet();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) closeSheet(); });

render();
window.__thaali = { ui, A, get state() { return { profile, logs, weights } } };
})();
