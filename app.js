// Monon : écrans, code d'ouverture, chiffrement et sauvegarde.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $('#root'), dlg = $('#dlg'), toastEl = $('#toast');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TRIAL = window.self !== window.top || /claude/.test(location.hostname);
const IPHONE = /iPhone|iPad/.test(navigator.userAgent);
const INSTALLED = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const today = () => iso(new Date());
const has1 = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- icônes ----------
const P = {
  food: 'M5 3v7a3 3 0 0 0 6 0V3M8 3v18M17 3c-2 2-3 5-3 9h4v9M18 3v9', transport: 'M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3M7.5 14h.01M16.5 14h.01',
  home: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6', bills: 'M13 2L5 13h6l-1 9 9-12h-6z', health: 'M12 21C5 16 3 12 3 8.500a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2C21 12 19 16 12 21zM12 9v6M9 12h6',
  family: 'M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 2.500-6 6-6s6 2 6 6M16 11a3 3 0 1 0-1-5.800M17 14c3 .3 5 2.300 5 6', fun: 'M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 8v10',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 6 7 4.500S10 2 12 7c2-5 5-4 5-2.500S15 7 12 7', dof: 'M12 3v18M7 8h10', misc: 'M5 12h.01M12 12h.01M19 12h.01',
  salary: 'M3 7h18v13H3zM8 7V4h8v3M3 13h18', received: 'M12 3v12M7 10l5 5 5-5M4 21h16', business: 'M3 17l6-6 4 4 8-9M15 6h6v6', other: 'M12 5v14M5 12h14',
  mv: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', cash: 'M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  h: 'M3 11l9-8 9 8M5 10v11h14V10', st: 'M5 21V11M12 21V4M19 21v-7', sv: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', se: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', off: 'M3 3l18 18M10 5.200A10 10 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.700M6 7a18 18 0 0 0-4 5s4 7 10 7a10 10 0 0 0 4-.8M10 10a3 3 0 0 0 4 4',
  del: 'M8 5h13v14H8l-6-7zM12 9l5 6M17 9l-5 6', bin: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const badge = (n, c) => `<span class="ic" style="--c:${c}">${ic(n)}</span>`;

// ---------- chiffrement ----------
const LS = 'monon.v1';
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
async function mkKey(pw, salt, it) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(k, obj) { const iv = rnd(12); return { iv: b64(iv), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(obj)))) }; }
async function open(k, o) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(o.iv) }, k, un64(o.d)))); }
const IT = 600000;
let key = null, salt = null, S = null, mem = null, queue = Promise.resolve();
const store = { get() { try { return localStorage.getItem(LS) || mem; } catch { return mem; } }, set(v) { mem = v; localStorage.setItem(LS, v); }, del() { mem = null; try { localStorage.removeItem(LS); } catch {} } };
function save() {
  if (!S) return Promise.resolve(false);
  const snap = JSON.parse(JSON.stringify(S)), k = key, sl = salt;
  return queue = queue.then(async () => {
    try { store.set(JSON.stringify({ v: 1, it: IT, salt: b64(sl), ...await seal(k, snap) })); return true; }
    catch { toast('Impossible d’enregistrer sur ce téléphone. Fais une sauvegarde.'); return false; }
  });
}
const fresh = () => ({ v: 1, tx: [], words: {}, limits: {}, goals: [], open: null, cur: 'F', hide: false, theme: 'auto', bk: null, bkpw: '' });
function valid(o) {
  if (!o || !Array.isArray(o.tx) || !Array.isArray(o.goals)) return null;
  const num = x => typeof x === 'number' && isFinite(x), dt = x => /^\d{4}-\d\d-\d\d$/.test(x);
  const okCat = c => typeof c === 'string' && has1(CATS, c.split(':')[0]), okPay = p => has1(PAYS, p);
  const s = { ...fresh(), ...o };
  if (!CUR[s.cur]) s.cur = 'F';
  s.tx = o.tx.filter(x => num(x.a) && dt(x.d) && okPay(x.p) && (x.t === 'mv' ? okPay(x.q) : ['in', 'out'].includes(x.t) && okCat(x.c)));
  s.goals = o.goals.filter(g => num(g.target) && Array.isArray(g.dep) && (g.by === 'month' ? g.monthly > 0 : dt(g.date)));
  return s;
}

// ---------- montants ----------
const CUR = { F: ['Franc CFA', ' F', 0], EUR: ['Euro', ' €', 2], USD: ['Dollar', ' $', 2], MRU: ['Ouguiya (Mauritanie)', ' MRU', 2] };
const money = (v, hide = S.hide) => {
  if (hide) return '•••••';
  const [, sym, dp] = CUR[S.cur], neg = v < 0; v = Math.abs(v);
  return (neg ? '−' : '') + v.toLocaleString('fr-FR', { maximumFractionDigits: dp, minimumFractionDigits: v % 1 ? dp : 0 }) + sym.replace(' ', '\u00a0');
};
const plain = v => v == null || v === '' ? '' : v.toLocaleString('fr-FR').replace(/\u202f/g, ' ');
const dlong = s => { const d = day(s); return d.getDate() + ' ' + MONTHS[d.getMonth()] + (s.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.getFullYear() : ''); };
const dname = s => s === today() ? 'Aujourd’hui' : s === addDays(today(), -1) ? 'Hier' : cap(DAYS[(day(s).getDay() + 6) % 7]) + '. ' + dlong(s);
const cat = c => { const [k, s] = (c || 'misc').split(':'); const o = CATS[k]; return { ...o, k, full: s && o.subs?.[s] ? o.n + ' · ' + o.subs[s] : o.n }; };
const main = c => c.split(':')[0];
const flat = tx => tx.map(x => x.c ? { ...x, c: main(x.c) } : x);

// ---------- fenêtres ----------
if (!dlg.showModal) { document.documentElement.classList.add('nodlg'); Object.defineProperty(dlg, 'open', { get() { return dlg.hasAttribute('open'); } }); dlg.showModal = () => dlg.setAttribute('open', ''); dlg.close = () => dlg.removeAttribute('open'); }
let redraw = null;
function sheet(title, html) {
  dlg.innerHTML = `<form class="sh" novalidate><div class="hd"><h2 id="dt">${title}</h2><button type="button" class="icb" data-a="close" aria-label="Fermer">${ic('x')}</button></div>${html}</form>`;
  dlg.scrollTop = 0;
  if (!dlg.open) dlg.showModal();
}
const shut = () => { redraw = null; F = null; if (dlg.open) dlg.close(); dlg.innerHTML = ''; };
let tt;
function toast(msg, undo) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Annuler</button>' : ''}`; toastEl.hidden = false;
  if (undo) $('button', toastEl).onclick = () => { undo(); toastEl.hidden = true; };
  clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, undo ? 6000 : 3500);
}
const err = m => { const e = $('.err', dlg); if (e) { e.textContent = m; e.scrollIntoView({ block: 'nearest' }); } return false; };
const fld = (label, html) => `<label class="f"><span>${label}</span>${html}</label>`;
const ERR = '<p class="err" role="alert"></p>';
const amtIn = (id, v = '', extra = '') => `<input id="${id}" name="${id}" inputmode="${CUR[S.cur][2] ? 'decimal' : 'numeric'}" autocomplete="off" value="${esc(plain(v))}" ${extra}>`;
const catOpts = (sel, t) => ['out', 'in'].filter(x => !t || x === t).map(x => {
  const o = Object.entries(CATS).filter(([, c]) => c.t === x).flatMap(([k, c]) => c.subs ? Object.entries(c.subs).map(([s, n]) => [k + ':' + s, c.n + ' · ' + n]) : [[k, c.n]])
    .map(([v, n]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${n}</option>`).join('');
  return t ? o : `<optgroup label="${x === 'out' ? 'Sorties' : 'Entrées'}">${o}</optgroup>`;
}).join('');
const payOpts = sel => Object.entries(PAYS).map(([k, n]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${n}</option>`).join('');

// ---------- accueil ----------
let tab = 'home', B = { k: 'month', o: 0, sel: null }, F = null, draft = '';
const monthTx = () => inRange(flat(S.tx), today().slice(0, 7) + '-01', today());
const balances = () => { const f = flows(S.tx); for (const k in f) f[k] += S.open?.[k] || 0; return f; };
const byNew = (a, b) => b.d.localeCompare(a.d) || b.at - a.at;
function txRow(x) {
  if (x.t === 'mv') return `<li><button class="row" data-a="edit" data-id="${esc(x.id)}">${badge('mv', '#8391a7')}<span class="g"><b>Transfert</b><span>${PAYS[x.p]} vers ${PAYS[x.q]}</span></span><b class="num">${money(x.a)}</b></button></li>`;
  const c = cat(x.c);
  return `<li><button class="row" data-a="edit" data-id="${esc(x.id)}">${badge(c.k, c.c)}<span class="g"><b>${esc(x.n || c.full)}</b><span>${c.full}, ${PAYS[x.p]}</span></span><b class="num ${x.t}">${S.hide ? '' : x.t === 'in' ? '+' : '−'}${money(x.a)}</b></button></li>`;
}
function txList(tx) {
  let d = '', h = '';
  for (const x of tx) { if (x.d !== d) { h += (d ? '</ul>' : '') + `<p class="dayh">${dname(x.d)}</p><ul>`; d = x.d; } h += txRow(x); }
  return h + (d ? '</ul>' : '');
}
function alerts() {
  const m = monthTx(), used = Object.fromEntries(byCat(m, 'out')), out = [];
  for (const [c, l] of Object.entries(S.limits)) {
    const u = used[c] || 0, n = cat(c).n;
    if (u > l) out.push(`<b>${n} : limite dépassée.</b> ${money(u)} dépensés sur ${money(l)} ce mois-ci.`);
    else if (u >= l * .8) out.push(`<b>${n} : bientôt la limite.</b> Il te reste ${money(l - u)} ce mois-ci.`);
  }
  return out.map(x => `<button class="note" data-a="limits">${x}</button>`).join('');
}
function home() {
  const b = balances(), tot = b.cash + b.wave + b.om + b.bank, put = S.goals.reduce((s, g) => s + saved(g), 0);
  const m = monthTx(), last = [...S.tx].sort(byNew).slice(0, 6);
  const col = { cash: '#0b7a4b', wave: '#0077b8', om: '#c24a00', bank: '#2b2f77' };
  const old = S.tx.length >= 10 && (!S.bk || S.bk < addDays(today(), -14));
  return `<header class="top"><h1>Monon</h1><button class="icb" data-a="hide" aria-label="${S.hide ? 'Afficher' : 'Masquer'} les montants">${ic(S.hide ? 'off' : 'eye')}</button></header>
  <div class="cards" tabindex="0" aria-label="Mes comptes">
    <div class="acc" style="background:#1557ff"><div>${S.open ? 'Mon solde' : 'Entrées moins sorties'}<b class="num" id="tot" data-v="${tot}">${money(tot)}</b></div>
      <div class="two"><div><span>Mis de côté</span>${money(put)}</div><div><span>Disponible</span>${money(tot - put)}</div></div></div>
    ${Object.keys(PAYS).map(k => `<div class="acc" style="background:${col[k]}"><div>${PAYS[k]}<b class="num">${money(b[k])}</b></div><div class="two"><div><span>Mouvements ce mois-ci</span>${m.filter(x => x.p === k || x.q === k).length}</div></div></div>`).join('')}
  </div>
  ${S.open ? '' : `<button class="note info" data-a="accounts"><b>Indique ce que tu as aujourd’hui.</b> Sans ça, le solde ne peut pas être juste.</button>`}
  <form class="say" id="say"><label for="q" class="small soft">Écris, ou touche le micro de ton clavier et parle</label>
    <textarea id="q" rows="2" enterkeyhint="done" placeholder="200 pour le taxi, 1 500 de Quaker">${esc(draft)}</textarea><button class="btn">Ranger</button></form>
  ${alerts()}
  ${old ? `<button class="note info" data-a="backup"><b>Pense à ta sauvegarde.</b> ${S.bk ? 'La dernière date du ' + dlong(S.bk) + '.' : 'Tu n’en as encore jamais fait.'}</button>` : ''}
  <section><h2>Ce mois-ci</h2><div class="pair" style="margin-top:10px"><div class="kpi"><span class="soft small">Entrées</span><b class="num in">${money(sum(m, 'in'))}</b></div><div class="kpi"><span class="soft small">Sorties</span><b class="num out">${money(sum(m, 'out'))}</b></div></div></section>
  <section><div class="hd"><h2>Dernières opérations</h2>${S.tx.length ? '<button class="link" data-a="all">Tout voir</button>' : ''}</div>
  ${last.length ? txList(last) : `<p class="empty">Rien pour l’instant. Note ta première dépense juste au-dessus.</p>${TRIAL ? '<button class="btn alt" data-a="demo">Remplir avec des exemples</button>' : ''}`}</section>`;
}

// ---------- bilans ----------
function stats() {
  const t = today(), p = period(B.k, B.o, t), all = flat(S.tx), tx = inRange(all, p.from, p.to), prev = inRange(all, p.prevFrom, p.prevTo);
  const out = sum(tx, 'out'), inn = sum(tx, 'in'), po = sum(prev, 'out'), cats = byCat(tx, 'out');
  const bars = [];
  if (B.k === 'year') for (let i = 0; i < 12; i++) { const k = p.from.slice(0, 5) + pad(i + 1); bars.push([cap(MONTHS[i]), MONTHS[i][0].toUpperCase(), sum(tx.filter(x => x.d.startsWith(k)), 'out')]); }
  else for (let d = p.from, i = 0; d <= p.to; d = addDays(d, 1), i++) { const n = day(d).getDate(); bars.push([dname(d), B.k === 'week' ? DAYS[i] : n === 1 || n % 5 === 0 ? n : '', sum(tx.filter(x => x.d === d), 'out')]); }
  const max = Math.max(...bars.map(b => b[2]), 1);
  if (B.sel == null || B.sel >= bars.length) B.sel = bars.findIndex(b => b[2] === max);
  if (B.sel < 0) B.sel = 0;
  const than = B.k === 'week' ? 'la semaine d’avant' : B.k === 'month' ? 'le mois d’avant' : 'l’année d’avant';
  const diff = po ? Math.round((out - po) / po * 100) : null;
  const daysN = Math.round((day(p.live ? t : p.to) - day(p.from)) / 864e5) + 1;
  const pays = Object.keys(PAYS).map(k => [k, sum(tx.filter(x => x.p === k), 'out')]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const mid = B.k === 'month';
  return `<header class="top"><h1>Bilans</h1></header>
  <div class="seg">${[['week', 'Semaine'], ['month', 'Mois'], ['year', 'Année']].map(([k, n]) => `<button data-a="per" data-k="${k}" aria-pressed="${B.k === k}">${n}</button>`).join('')}</div>
  <div class="hd" style="margin-top:12px"><button class="icb" data-a="prev" aria-label="Période précédente">${ic('l')}</button><h2>${p.label}</h2><button class="icb" data-a="next" aria-label="Période suivante" ${B.o >= 0 ? 'disabled style="opacity:.3"' : ''}>${ic('r')}</button></div>
  <section style="margin-top:14px"><p class="soft">Dépensé</p><p class="big num">${money(out)}</p>
  ${diff == null || !out ? '' : `<p>${diff === 0 ? 'Autant que' : `<b class="${diff > 0 ? 'out' : 'in'}">${Math.abs(diff)} % ${diff > 0 ? 'de plus' : 'de moins'}</b> que`} ${than}${p.live ? ', au même stade' : ''}.</p>`}
  <div class="pair" style="margin-top:14px"><div class="kpi"><span class="soft small">Entrées</span><b class="num in">${money(inn)}</b></div><div class="kpi"><span class="soft small">${inn - out < 0 ? 'Dépassement' : 'Il est resté'}</span><b class="num ${inn - out < 0 ? 'out' : ''}">${money(Math.abs(inn - out))}</b></div></div></section>
  ${!tx.some(x => x.t !== 'mv') ? '<p class="empty">Aucune opération sur cette période.</p>' : `
  ${out ? `<section><div class="hd"><h2>${B.k === 'year' ? 'Mois par mois' : 'Jour par jour'}</h2></div><p><b>${bars[B.sel][0]}</b> : <span class="num">${money(bars[B.sel][2])}</span></p>
  <div class="bars">${bars.map((b, i) => `<button data-a="bar" data-i="${i}" aria-pressed="${i === B.sel}" aria-label="${b[0]} : ${money(b[2])}"><i style="height:${b[2] / max * 100}%"></i></button>`).join('')}</div>
  <div class="ax" aria-hidden="true">${bars.map(b => `<span>${b[1]}</span>`).join('')}</div>
  <p class="soft small" style="margin-top:10px">En moyenne ${money(Math.round(out / daysN))} par jour.</p></section>
  <section><h2>Où part l’argent</h2><div class="stack" aria-hidden="true">${cats.map(([c, v]) => `<i style="flex:${v};background:${cat(c).c}"></i>`).join('')}</div>
  <ul>${cats.map(([c, v]) => {
    const o = cat(c), l = mid && S.limits[c];
    const subs = o.subs ? Object.entries(o.subs).map(([s, n]) => [n, sum(inRange(S.tx, p.from, p.to).filter(x => x.c === c + ':' + s), 'out')]).filter(x => x[1]).map(([n, a]) => n + ' ' + money(a)).join(', ') : '';
    return `<li><button class="row" data-a="cat" data-c="${c}">${badge(c, o.c)}<span class="g"><b>${o.n}</b><span>${Math.round(v / out * 100)} %${subs ? ' : ' + subs : ''}${l ? ' (limite ' + money(l) + ')' : ''}</span>${l ? `<span class="meter" style="--c:${v > l ? 'var(--out)' : o.c}"><i style="width:${Math.min(100, v / l * 100)}%"></i></span>` : ''}</span><b class="num">${money(v)}</b></button></li>`;
  }).join('')}</ul></section>
  <section><h2>Payé avec</h2><ul>${pays.map(([k, v]) => `<li><div class="row"><span class="g"><b>${PAYS[k]}</b><span class="meter" style="--c:var(--blue)"><i style="width:${v / out * 100}%"></i></span></span><b class="num">${money(v)}</b></div></li>`).join('')}</ul></section>` : ''}
  ${inn ? `<section><h2>D’où vient l’argent</h2><ul>${byCat(tx, 'in').map(([c, v]) => `<li><button class="row" data-a="cat" data-c="${c}">${badge(c, cat(c).c)}<span class="g"><b>${cat(c).n}</b><span>${Math.round(v / inn * 100)} %</span></span><b class="num in">${money(v)}</b></button></li>`).join('')}</ul></section>` : ''}`}
  <section><button class="btn alt" data-a="csv">Exporter pour l’analyse par Claude</button></section>`;
}

// ---------- épargne ----------
function real(goal, monthly) {
  const r = realMonthly(S.tx, today());
  if (!r) return 'Je n’ai pas encore assez de données pour te dire si c’est réaliste. Note tes entrées et tes sorties, et reviens voir.';
  const others = S.goals.filter(g => g !== goal && g.id !== goal?.id).map(g => plan(g, today())).filter(p => !p.done).reduce((s, p) => s + p.monthly, 0);
  const free = r.v - others, src = r.n ? `en moyenne sur ${r.n > 1 ? 'tes ' + r.n + ' derniers mois terminés' : 'le dernier mois terminé'}` : 'ce mois-ci, pour l’instant';
  const base = `Il te reste ${money(r.v)} ${src}${others ? `, dont ${money(others)} par mois déjà prévus pour tes autres objectifs` : ''}.`;
  if (monthly > free) return `<b class="out">C’est trop par rapport à ce qui te reste.</b> ${base}`;
  if (monthly > free * .8) return `<b>C’est faisable, mais serré.</b> ${base}`;
  return `<b class="in">C’est réaliste.</b> ${base}`;
}
function goals() {
  const t = today();
  return `<header class="top"><h1>Épargne</h1></header>
  ${S.goals.length ? S.goals.map(g => {
    const p = plan(g, t), s = saved(g), pc = Math.min(100, Math.max(0, Math.floor(s / g.target * 100))), C = 2 * Math.PI * 46;
    const line = p.done ? '<b class="in">Objectif atteint. Bravo !</b>' : p.late ? `<b class="out">La date prévue est passée.</b> Il manque ${money(p.rest)}. Modifie l’objectif.` : g.by === 'month' ? `À ${money(p.monthly)} par mois, tu y arrives vers le <b>${p.date ? dlong(p.date) : 'plus de 100 ans'}</b>.` : `Mets <b>${money(p.monthly)}</b> par mois pour y arriver le ${dlong(p.date)}.`;
    return `<article class="goal"><div class="gt"><svg class="ring" viewBox="0 0 108 108" role="img" aria-label="${pc} %"><circle class="t" cx="54" cy="54" r="46"/><circle class="p" cx="54" cy="54" r="46" transform="rotate(-90 54 54)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pc / 100)}" ${pc ? '' : 'style="opacity:0"'}/><text x="54" y="62">${pc}%</text></svg>
    <div><h2>${esc(g.name)}</h2><p class="num"><b>${money(s)}</b></p><p class="soft num">sur ${money(g.target)}</p></div></div><p style="margin-top:14px">${line}</p>
    <div class="pair"><button class="btn" data-a="put" data-id="${esc(g.id)}">Mettre de côté</button><button class="btn alt" data-a="goal" data-id="${esc(g.id)}">Modifier</button></div></article>`;
  }).join('') : '<p class="empty">Aucun objectif. Dis ce que tu veux acheter ou combien tu veux avoir, et je calcule le reste.</p>'}
  <section><button class="btn ${S.goals.length ? 'alt' : ''}" data-a="goal">Nouvel objectif</button></section>`;
}
function goalSheet() {
  const G = F, t = today(), back = '<button type="button" class="btn alt" data-a="gback">Retour</button>';
  if (G.step === 0) return sheet('Nouvel objectif', `<p>Qu’est-ce que tu as en tête ?</p><div class="choice"><button type="button" data-a="gkind" data-k="buy"><b>Acheter quelque chose</b><span class="soft">Un téléphone, une voiture, un voyage</span></button><button type="button" data-a="gkind" data-k="sum"><b>Avoir une somme de côté</b><span class="soft">Par exemple d’ici la fin de l’année</span></button></div>`);
  if (G.step === 1) return sheet(G.kind === 'buy' ? 'Ton achat' : 'Ta somme', fld(G.kind === 'buy' ? 'Qu’est-ce que tu veux acheter ?' : 'Quel nom pour cette épargne ?', `<input id="gname" maxlength="40" value="${esc(G.name)}">`) + fld(G.kind === 'buy' ? 'Combien ça coûte ?' : 'Combien tu veux avoir ?', amtIn('gtarget', G.target, 'class="amt"')) + ERR + '<button class="btn">Continuer</button>' + (G.id ? '<button type="button" class="btn red" data-a="gdel">Supprimer cet objectif</button>' : back));
  if (G.step === 2) return sheet('Ton rythme', `<p>Tu préfères partir de quoi ?</p><div class="choice"><button type="button" data-a="gby" data-k="month"><b>Ce que je peux mettre par mois</b><span class="soft">Je te dis la date où tu y arrives</span></button><button type="button" data-a="gby" data-k="date"><b>La date où je le veux</b><span class="soft">Je te dis combien mettre par mois</span></button></div>` + back);
  const p = (G.by === 'month' ? G.monthly > 0 : G.date > t) ? plan(G, t) : null;
  sheet('Ton plan', (G.by === 'month' ? fld('Combien tu peux mettre par mois ?', amtIn('gmonthly', G.monthly, 'class="amt"')) : fld('Tu le veux pour quand ?', `<input id="gdate" type="date" min="${addDays(t, 1)}" value="${G.date || ''}">`)) + `<div id="gout"></div>${ERR}<button class="btn">Enregistrer l’objectif</button>` + back);
  goalOut(p);
}
function goalOut() {
  const G = F, t = today(), el = $('#gout'); if (!el) return;
  const ok = G.by === 'month' ? G.monthly > 0 : G.date > t; if (!ok) { el.innerHTML = ''; return; }
  const p = plan(G, t);
  el.innerHTML = p.done ? '<p class="note info">Tu as déjà cette somme de côté.</p>' : `<div class="note info">${G.by === 'month' ? (p.date ? `<p>Tu y arrives vers le</p><p class="big" style="font-size:28px">${dlong(p.date)}</p><p class="soft">soit ${p.n} mois</p>` : '<p>À ce rythme, il faudrait plus de 100 ans.</p>') : `<p>Il faut mettre</p><p class="big num" style="font-size:28px">${money(p.monthly, false)}</p><p class="soft">par mois, pendant ${p.n} mois</p>`}<p style="margin-top:10px">${real(G, p.monthly)}</p></div>
  <button type="button" class="link" data-a="gflip">${G.by === 'month' ? 'Je le veux à une date précise' : 'Je préfère choisir le montant par mois'}</button>`;
}

// ---------- réglages ----------
function settings() {
  const r = (a, n, v) => `<li><button class="row" data-a="${a}"><span class="g"><b>${n}</b><span>${v}</span></span>${ic('r')}</button></li>`;
  const nl = Object.keys(S.limits).length, nw = Object.keys(S.words).length;
  return `<header class="top"><h1>Réglages</h1></header><section style="margin-top:6px"><h2>Mon argent</h2><ul>
  ${r('accounts', 'Mes comptes', S.open ? 'Corriger ce que j’ai vraiment' : 'Pas encore renseignés')}${r('limits', 'Limites par catégorie', nl ? nl + (nl > 1 ? ' limites actives' : ' limite active') : 'Aucune limite')}${r('words', 'Mots appris', nw ? nw + (nw > 1 ? ' mots' : ' mot') : 'Aucun pour l’instant')}${r('cur', 'Monnaie', CUR[S.cur][0])}</ul></section>
  <section><h2>Mes données</h2><ul>${r('backup', 'Sauvegarder', S.bk ? 'Dernière fois le ' + dlong(S.bk) : 'Jamais fait')}${r('restore', 'Restaurer une sauvegarde', 'Remplace ce qui est dans l’appli')}${r('csv', 'Exporter pour l’analyse', 'Un tableau à donner à Claude')}</ul></section>
  <section><h2>Affichage</h2><div class="seg" style="margin-top:10px">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, n]) => `<button data-a="theme" data-k="${k}" aria-pressed="${S.theme === k}">${n}</button>`).join('')}</div></section>
  <section><h2>Sécurité</h2><ul>${r('pin', 'Changer mon code', '6 chiffres')}${r('lock', 'Verrouiller maintenant', 'Sinon, après 2 minutes en arrière-plan')}${r('wipe', 'Tout effacer', 'Supprime toutes les données de ce téléphone')}</ul></section>
  <p class="soft small" style="margin-top:22px">Monon, version 1. Tes données sont chiffrées et restent sur ce téléphone.</p>`;
}

// ---------- affichage ----------
let shown = null;
function render() {
  if (!S) return;
  const y = scrollY;
  applyTheme();
  root.innerHTML = `<main id="app">${{ home, stats, goals, settings }[tab]()}</main><nav aria-label="Menu"><div>${[['home', 'h', 'Accueil'], ['stats', 'st', 'Bilans'], 0, ['goals', 'sv', 'Épargne'], ['settings', 'se', 'Réglages']].map(x => x ? `<button data-a="tab" data-k="${x[0]}" ${tab === x[0] ? 'aria-current="page"' : ''}>${ic(x[1])}${x[2]}</button>` : `<button class="add" data-a="new" aria-label="Ajouter une opération">${ic('plus')}</button>`).join('')}</div></nav>`;
  scrollTo(0, y);
  const el = $('#tot');
  if (el && !S.hide) {
    const to = +el.dataset.v, from = shown ?? 0; shown = to;
    if (from !== to && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const t0 = performance.now(), f = n => { const k = Math.min(1, (n - t0) / 700); if (!S || !el.isConnected) return; el.textContent = money(k < 1 ? Math.round(from + (to - from) * (1 - (1 - k) ** 3)) : to); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }
  }
}
const sysTheme = document.documentElement.dataset.theme;
function applyTheme() {
  const h = document.documentElement, t = S?.theme || 'auto';
  if (t !== 'auto') h.dataset.theme = t; else if (sysTheme) h.dataset.theme = sysTheme; else delete h.dataset.theme;
}
const commit = () => { save(); render(); };

// ---------- saisie ----------
function review(items) {
  F = { kind: 'review', items };
  sheet(items.length > 1 ? items.length + ' opérations' : 'C’est bien ça ?', items.map((x, i) => `<div class="pi" data-i="${i}">
    ${items.length > 1 ? `<div class="w del"><b>${esc(x.n) || 'Opération ' + (i + 1)}</b><button type="button" class="link" data-a="rdel" data-i="${i}">Retirer</button></div>` : ''}
    <input class="n w" aria-label="Quoi" maxlength="60" placeholder="Quoi" value="${esc(x.n)}">
    <input class="a w ${x.a == null ? 'miss' : ''}" aria-label="Montant" inputmode="${CUR[S.cur][2] ? 'decimal' : 'numeric'}" placeholder="Montant" value="${esc(plain(x.a))}" style="font-size:24px;font-weight:700">
    ${x.c ? '' : `<p class="w small">Je ne sais pas où ranger ${x.n ? '« ' + esc(x.n) + ' »' : 'ça'}. Choisis, je retiendrai.</p>`}
    <select class="c w ${x.c ? '' : 'miss'}" aria-label="Catégorie">${x.c ? '' : '<option value="">Choisir une catégorie</option>'}${catOpts(x.c)}</select>
    <select class="p" aria-label="Moyen de paiement">${payOpts(x.p)}</select><input class="d" aria-label="Date" type="date" value="${x.d}" required></div>`).join('') + ERR + '<button class="btn">Enregistrer</button>');
}
const readReview = () => F.items = $$('.pi', dlg).map((el, i) => ({ ...F.items[i], n: $('.n', el).value.trim(), a: $('.a', el).value.trim() ? parseAmount($('.a', el).value) : null, c: $('.c', el).value || null, p: $('.p', el).value, d: $('.d', el).value }));
function saveReview() {
  const orig = F.items.map(x => x.c); readReview();
  for (const x of F.items) { if (!(x.a > 0)) return err('Il manque un montant.'); if (!x.c) return err('Choisis une catégorie.'); if (!x.d) return err('Il manque la date.'); }
  const at = Date.now(), ids = [];
  F.items.forEach((x, i) => {
    if (x.c !== orig[i] && x.n) learn(S.words, x.n, x.c);
    const id = uid(); ids.push(id);
    S.tx.push({ id, t: cat(x.c).t, a: x.a, c: x.c, n: x.n, p: x.p, d: x.d, at: at + i });
  });
  draft = ''; shut(); commit();
  toast(ids.length > 1 ? ids.length + ' opérations rangées' : 'Rangé dans ' + cat(S.tx[S.tx.length - 1].c).n, () => { S.tx = S.tx.filter(x => !ids.includes(x.id)); commit(); });
}
function txForm() {
  const x = F;
  sheet(x.id ? 'Modifier' : 'Ajouter', `<fieldset class="seg" aria-label="Type">${[['out', 'Sortie'], ['in', 'Entrée'], ['mv', 'Transfert']].map(([k, n]) => `<label><input type="radio" name="t" value="${k}" ${x.t === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
  ${fld('Montant', amtIn('a', x.a, 'class="amt" placeholder="0"'))}
  ${x.t === 'mv' ? '<p class="soft small" style="margin-top:8px">Pour un retrait ou un dépôt entre tes comptes. Ça ne compte pas comme une dépense.</p>' + fld('Depuis', `<select id="p">${payOpts(x.p)}</select>`) + fld('Vers', `<select id="q2">${payOpts(x.q || 'wave')}</select>`)
    : fld('Quoi', `<input id="n" maxlength="60" value="${esc(x.n)}" placeholder="${x.t === 'in' ? 'Salaire de décembre' : 'Taxi, loyer, pain'}">`) + fld('Catégorie', `<select id="c"><option value="">Choisir</option>${catOpts(x.c, x.t)}</select>`) + fld(x.t === 'in' ? 'Reçu par' : 'Payé avec', `<select id="p">${payOpts(x.p)}</select>`)}
  ${fld('Date', `<input id="d" type="date" value="${x.d}">`)}${ERR}<button class="btn">Enregistrer</button>${x.id ? '<button type="button" class="btn red" data-a="tdel">Supprimer</button>' : ''}`);
}
function readTx() {
  const v = i => $('#' + i, dlg)?.value;
  Object.assign(F, { a: v('a').trim() ? parseAmount(v('a')) : '', p: v('p'), d: v('d') });
  if ($('#n', dlg)) F.n = v('n').trim(); if ($('#c', dlg)) F.c = v('c'); if ($('#q2', dlg)) F.q = v('q2');
}
function saveTx() {
  readTx(); const x = F;
  if (!(x.a > 0)) return err('Indique un montant.'); if (!x.d) return err('Indique la date.');
  if (x.t === 'mv' ? x.p === x.q : !x.c) return err(x.t === 'mv' ? 'Choisis deux comptes différents.' : 'Choisis une catégorie.');
  const o = { id: x.id || uid(), t: x.t, a: x.a, p: x.p, d: x.d, at: x.at || Date.now(), ...(x.t === 'mv' ? { q: x.q, n: '' } : { c: x.c, n: x.n || '' }) };
  if (x.t !== 'mv' && o.n && guess(o.n, S.words) !== o.c) learn(S.words, o.n, o.c);
  const i = S.tx.findIndex(y => y.id === o.id); if (i < 0) S.tx.push(o); else S.tx[i] = o;
  const re = x.back; shut(); commit(); toast('Enregistré'); if (re) re();
}
function listSheet(title, filter) {
  const draw = () => {
    const q = norm($('#sq', dlg)?.value || ''), tx = S.tx.filter(filter).filter(x => !q || norm([x.n, x.c ? cat(x.c).full : 'transfert', PAYS[x.p], x.a].join(' ')).includes(q)).sort(byNew);
    $('#res', dlg).innerHTML = tx.length ? txList(tx.slice(0, 200)) + (tx.length > 200 ? '<p class="empty">Seules les 200 plus récentes sont affichées. Utilise la recherche.</p>' : '') : '<p class="empty">Rien trouvé.</p>';
  };
  F = { kind: 'list', back: () => listSheet(title, filter) };
  sheet(title, `<div class="f"><input id="sq" type="search" aria-label="Rechercher" placeholder="Rechercher"></div><div id="res"></div>`); redraw = draw; draw();
}

// ---------- sauvegarde ----------
async function backupFile() {
  const sl = rnd(16), k = await mkKey(S.bkpw, sl, IT), { bkpw, ...data } = S;
  return JSON.stringify({ app: 'monon', v: 1, it: IT, salt: b64(sl), ...await seal(k, data) });
}
function csv() {
  const q = s => '"' + String(s).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"', nb = v => String(v).replace('.', ',');
  return '\ufeffDate;Type;Montant;Monnaie;Catégorie;Description;Moyen de paiement;Vers\r\n' + [...S.tx].sort((a, b) => a.d.localeCompare(b.d) || a.at - b.at).map(x => [x.d, x.t === 'in' ? 'Entrée' : x.t === 'out' ? 'Sortie' : 'Transfert', nb(x.a), CUR[S.cur][0], x.c ? q(cat(x.c).full) : '', q(x.n || ''), PAYS[x.p], x.q ? PAYS[x.q] : ''].join(';')).join('\r\n');
}
function fileSheet(title, text, name, type, info, done) {
  let file = new File([text], name, { type });
  if (navigator.canShare && !navigator.canShare({ files: [file] })) file = new File([text], name.replace(/\.\w+$/, '.txt'), { type: 'text/plain' });
  const can = !TRIAL && navigator.canShare?.({ files: [file] });
  F = { kind: 'file', file, text, done };
  sheet(title, `<p>${info}</p>${TRIAL ? '<p class="note info">Dans cette version d’essai, l’envoi du fichier est bloqué. Il marchera dans l’appli installée. Tu peux copier le texte.</p>' : ''}${ERR}${can ? '<button type="button" class="btn" data-a="share">Envoyer le fichier</button>' : TRIAL ? '' : '<button type="button" class="btn" data-a="dl">Télécharger le fichier</button>'}<button type="button" class="btn alt" data-a="copy">Copier le texte</button>`);
}
function backupSheet() {
  if (!S.bkpw) { F = { kind: 'bkpw' }; return sheet('Protéger ta sauvegarde', `<p>Le fichier quitte ton téléphone. Il lui faut un vrai mot de passe, plus long que ton code à 6 chiffres.</p><p style="margin-top:10px"><b>Note-le quelque part.</b> Sans lui, personne ne peut ouvrir la sauvegarde, même pas toi.</p>${fld('Mot de passe (10 caractères minimum)', '<input id="w1" type="password" autocomplete="new-password">')}${fld('Encore une fois', '<input id="w2" type="password" autocomplete="new-password">')}${ERR}<button class="btn">Continuer</button>`); }
  sheet('Sauvegarder', '<p>Préparation du fichier…</p>');
  backupFile().then(t => { if (S) fileSheet('Sauvegarde prête', t, 'monon-sauvegarde-' + today() + '.json', 'application/json', 'Touche le bouton, choisis Gmail et envoie-toi le fichier. Il est chiffré avec ton mot de passe de sauvegarde.', () => { S.bk = today(); commit(); }); });
}
function restoreSheet(locked) {
  F = { kind: 'restore', locked };
  sheet('Restaurer', `<p>${locked && !store.get() ? 'Choisis le fichier que tu t’es envoyé.' : '<b>Tout ce qui est dans l’appli sera remplacé</b> par le contenu du fichier.'}</p>${fld('Fichier de sauvegarde', '<input id="rf" type="file">')}${fld('Mot de passe de sauvegarde', '<input id="rw" type="password" autocomplete="off">')}${ERR}<button class="btn">Restaurer</button>`);
}
async function doRestore() {
  const f = $('#rf').files[0], w = $('#rw').value, locked = F.locked, b = $('.btn', dlg);
  if (!f) return err('Choisis le fichier.'); if (!w) return err('Écris le mot de passe.');
  b.disabled = true; err('');
  let o, data;
  try { o = JSON.parse(await f.text()); if (o.app !== 'monon' || !(o.it > 0 && o.it <= 5e6)) throw 0; } catch { b.disabled = false; return err('Ce fichier n’est pas une sauvegarde Monon.'); }
  try { data = valid(await open(await mkKey(w, un64(o.salt), o.it), o)); if (!data) throw 0; } catch { b.disabled = false; return err('Mot de passe incorrect, ou fichier abîmé.'); }
  data.bkpw = w; shut();
  if (locked) return pinNew(data);
  S = data; shown = null; await save(); tab = 'home'; render(); toast('Sauvegarde restaurée');
}

// ---------- code d'ouverture ----------
let pin = '', pinCb = null, tries = 0, until = 0, busy = false;
const LOGO = '<img class="logo" src="icon-180.png" alt="">';
function pinScreen(title, sub, cb, foot = '') {
  pin = ''; pinCb = cb; busy = false;
  root.innerHTML = `<main class="lock">${LOGO}<h1>${title}</h1><p class="soft" id="ps" role="status">${sub}</p><div class="dots" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="k" data-k="${n}">${n}</button>`).join('')}<span></span><button data-a="k" data-k="0">0</button><button class="no" data-a="k" data-k="x" aria-label="Effacer">${ic('del')}</button></div>${foot}</main>`;
}
async function press(k) {
  if (busy || !pinCb) return;
  if (k === 'x') pin = pin.slice(0, -1); else if (pin.length < 6) pin += k;
  $$('.dots i').forEach((e, i) => e.classList.toggle('on', i < pin.length));
  if (pin.length === 6) { busy = true; const p = pin; await new Promise(r => setTimeout(r, 60)); await pinCb(p); }
}
const again = m => { pin = ''; busy = false; $('#ps').textContent = m; $$('.dots i').forEach(e => e.classList.remove('on')); };
const WEAK = p => /^(\d)\1{5}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);
function pinNew(data, old) {
  pinScreen(old ? 'Nouveau code' : 'Crée ton code', '6 chiffres pour ouvrir Monon', p => {
    if (WEAK(p)) return again('Trop facile à deviner. Choisis-en un autre.');
    pinScreen('Encore une fois', 'Retape le même code', async q => {
      if (q !== p) { pinNew(data, old); $('#ps').textContent = 'Les deux codes sont différents. Recommence.'; return; }
      await queue; const sl = rnd(16); key = await mkKey(p, sl, IT); salt = sl; S = data; pinCb = null;
      await save(); if (!TRIAL) navigator.storage?.persist?.().catch(() => {});
      shown = null; tab = 'home'; render(); if (old) toast('Code changé');
    });
  }, old ? '<button class="link" data-a="cancelpin">Annuler</button>' : '<button class="link" data-a="restore0">J’ai déjà une sauvegarde</button>');
}
function lock() {
  key = S = null; shown = null; B = { k: 'month', o: 0, sel: null }; shut(); toastEl.hidden = true;
  const raw = store.get(); if (!raw) return welcome();
  pinScreen('Monon', 'Entre ton code', async p => {
    const left = Math.ceil((until - Date.now()) / 1000); if (left > 0) return again('Trop d’essais. Attends ' + left + ' secondes.');
    let o, k, data;
    try { o = JSON.parse(raw); k = await mkKey(p, un64(o.salt), o.it); data = valid(await open(k, o)); } catch {}
    if (!data) { if (++tries >= 5) { until = Date.now() + 30000 * (tries - 4); return again('Trop d’essais. Attends ' + 30 * (tries - 4) + ' secondes.'); } return again('Code incorrect'); }
    tries = 0; key = k; salt = un64(o.salt); S = data; pinCb = null; render();
  }, '<button class="link" data-a="forgot">Code oublié</button>');
}
function welcome(skip) {
  if (!TRIAL && IPHONE && !INSTALLED && !skip) { root.innerHTML = `<main class="lock">${LOGO}<h1>Installe Monon d’abord</h1><p class="soft">Tes données restent dans l’appli installée, pas dans Safari.</p><ol class="steps"><li>Ouvre cette page dans <b>Safari</b></li><li>Touche le bouton <b>Partager</b></li><li>Choisis <b>Sur l’écran d’accueil</b>, puis Ajouter</li><li>Ouvre Monon depuis la nouvelle icône</li></ol><button class="link" data-a="skip">Continuer sans installer</button></main>`; return; }
  root.innerHTML = `<main class="lock">${LOGO}<h1>Monon</h1><p class="soft">Tes entrées, tes dépenses et ton épargne. Sur ton téléphone, et nulle part ailleurs.</p>${TRIAL ? '<p class="note info" style="text-align:left"><b>Version d’essai.</b> Elle sert à tester. Garde tes vrais chiffres pour l’appli installée, rien ne sera transféré.</p>' : ''}<button class="btn" data-a="start" style="margin-top:14px">Commencer</button><button class="btn alt" data-a="restore0">J’ai une sauvegarde</button></main>`;
}

// ---------- exemples (version d'essai) ----------
function demo() {
  const t = today(), add = (n, tp, a, c, l, p, q) => { const d = addDays(t, -n); S.tx.push({ id: uid(), t: tp, a, c, n: l, p, d, at: Date.now() - n * 1e6 + S.tx.length, ...(q ? { q } : {}) }); };
  const fixed = [[1, 'in', 400000, 'salary', 'Salaire', 'bank'], [2, 'mv', 120000, null, '', 'bank', 'cash'], [2, 'mv', 60000, null, '', 'bank', 'wave'], [3, 'out', 120000, 'home', 'Loyer', 'bank'], [4, 'out', 40000, 'dof:dime', 'Dîme', 'bank'], [6, 'out', 15000, 'bills', 'Woyofal', 'wave'], [9, 'out', 20000, 'family', 'Maman', 'wave'], [12, 'in', 45000, 'business', 'Business', 'wave'], [14, 'out', 12500, 'health', 'Pharmacie', 'cash'], [18, 'out', 9000, 'fun', 'Restaurant entre amis', 'wave'], [21, 'out', 5000, 'gift', 'Don', 'cash'], [24, 'out', 2000, 'dof:offrande', 'Offrande', 'cash']];
  const now = day(t);
  for (let m = 0; m < 3; m++) for (const [d, ...r] of fixed) { const x = new Date(now.getFullYear(), now.getMonth() - m, d), n = Math.round((now - x) / 864e5); if (n >= 0) add(n, ...r); }
  for (let i = 0; i < 80; i++) { if (i % 3 !== 2) add(i, 'out', 500 + (i * 700) % 2000, 'transport', 'Taxi', 'cash'); if (i % 2 === 0) add(i, 'out', 1500 + (i * 900) % 5200, 'food', ['Courses', 'Quaker', 'Marché', 'Poulet'][i % 8 / 2], i % 4 ? 'cash' : 'wave'); }
  S.open = { cash: 60000, wave: 20000, om: 15000, bank: 100000 }; S.limits = { food: 60000, transport: 25000 };
  S.goals = [{ id: uid(), kind: 'buy', name: 'Nouveau téléphone', target: 350000, by: 'month', monthly: 50000, date: '', dep: [{ a: 120000, d: t }] }];
  commit(); toast('Exemples ajoutés, tout est inventé');
}

// ---------- actions ----------
const A = {
  k: e => press(e.dataset.k), start: () => pinNew(fresh()), skip: () => welcome(true), restore0: () => restoreSheet(true), cancelpin: () => { pinCb = null; render(); },
  close: shut, tab: e => { root.classList.remove('still'); tab = e.dataset.k; render(); scrollTo(0, 0); }, hide: () => { S.hide = !S.hide; commit(); }, demo,
  new: () => { F = { kind: 'tx', t: 'out', a: '', c: '', n: '', p: 'cash', d: today() }; txForm(); setTimeout(() => $('#a', dlg)?.focus(), 50); },
  edit: e => { const x = S.tx.find(y => y.id === e.dataset.id); if (!x) return; const back = F?.kind === 'list' ? F.back : null; redraw = null; F = { ...x, kind: 'tx', back }; txForm(); },
  tdel: () => { const i = S.tx.findIndex(x => x.id === F.id), [x] = S.tx.splice(i, 1), re = F.back; shut(); commit(); if (re) re(); toast('Supprimé', () => { S.tx.push(x); shut(); commit(); }); },
  rdel: e => { readReview(); F.items.splice(+e.dataset.i, 1); review(F.items); },
  all: () => listSheet('Opérations', () => true),
  cat: e => { const c = e.dataset.c, p = period(B.k, B.o, today()); listSheet(cat(c).n, x => x.c && main(x.c) === c && x.d >= p.from && x.d <= p.to); },
  per: e => { root.classList.remove('still'); B = { k: e.dataset.k, o: 0, sel: null }; render(); }, prev: () => { B.o--; B.sel = null; render(); }, next: () => { if (B.o < 0) B.o++; B.sel = null; render(); }, bar: e => { B.sel = +e.dataset.i; root.classList.add('still'); render(); $(`.bars [data-i="${B.sel}"]`)?.focus({ preventScroll: true }); },
  accounts: () => { F = { kind: 'accounts' }; const b = balances(); sheet('Mes comptes', `<p>Écris ce que tu as vraiment, maintenant. Monon part de là.</p>${Object.entries(PAYS).map(([k, n]) => fld(n, amtIn('o' + k, S.open ? b[k] : '', 'placeholder="0"'))).join('')}${ERR}<button class="btn">Enregistrer</button>`); },
  limits: () => { F = { kind: 'limits' }; sheet('Limites par mois', `<p>Laisse vide s’il n’y a pas de limite. Monon te prévient à partir de 80 %.</p>${Object.entries(CATS).filter(([, c]) => c.t === 'out').map(([k, c]) => fld(c.n, amtIn('l' + k, S.limits[k] ?? '', 'placeholder="Pas de limite"'))).join('')}${ERR}<button class="btn">Enregistrer</button>`); },
  words: () => { const w = Object.entries(S.words); F = { kind: 'words' }; sheet('Mots appris', w.length ? `<ul>${w.map(([k, c], i) => `<li><div class="row"><span class="g"><b>${esc(k)}</b><span>${cat(c).full}</span></span><button type="button" class="icb" data-a="wdel" data-i="${i}" aria-label="Oublier ${esc(k)}">${ic('bin')}</button></div></li>`).join('')}</ul>` : '<p class="empty">Quand tu ranges un mot que Monon ne connaît pas, elle le retient ici.</p>'); },
  wdel: e => { delete S.words[Object.keys(S.words)[+e.dataset.i]]; commit(); A.words(); },
  cur: () => { F = { kind: 'cur' }; sheet('Monnaie', `<p>Ça change seulement le symbole. Les montants déjà notés ne sont pas convertis.</p><div class="choice">${Object.entries(CUR).map(([k, c]) => `<button type="button" data-a="setcur" data-k="${k}"><b>${c[0]}${S.cur === k ? ' (choisie)' : ''}</b></button>`).join('')}</div>`); },
  setcur: e => { S.cur = e.dataset.k; shut(); commit(); }, theme: e => { S.theme = e.dataset.k; commit(); },
  backup: backupSheet, restore: () => restoreSheet(false),
  csv: () => { if (!S.tx.length) return toast('Rien à exporter pour l’instant'); fileSheet('Export prêt', csv(), 'monon-export-' + today() + '.csv', 'text/csv', 'Un tableau de toutes tes opérations. <b>Il n’est pas chiffré</b> : donne-le seulement à Claude, dans ton compte.', null); },
  share: async () => { try { await navigator.share({ files: [F.file] }); F?.done?.(); shut(); toast('Fichier envoyé'); } catch (e) { if (e.name !== 'AbortError') err('L’envoi n’a pas marché. Essaie « Copier le texte ».'); } },
  dl: () => { const a = document.createElement('a'), u = URL.createObjectURL(F.file); a.href = u; a.download = F.file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); F.done?.(); shut(); toast('Fichier téléchargé'); },
  copy: async () => { try { await navigator.clipboard.writeText(F.text); toast('Copié'); shut(); } catch { err('La copie est bloquée ici.'); } },
  pin: () => pinScreen('Code actuel', 'Entre ton code d’aujourd’hui', async p => { const o = JSON.parse(store.get()); try { await open(await mkKey(p, un64(o.salt), o.it), o); } catch { return again('Code incorrect'); } pinNew(S, true); }, '<button class="link" data-a="cancelpin">Annuler</button>'),
  lock, forgot: () => { F = { kind: 'forgot' }; sheet('Code oublié', `<p>Ton code n’est enregistré nulle part. Personne ne peut le retrouver.</p><p style="margin-top:10px">Si tu as une sauvegarde, restaure-la et choisis un nouveau code. Sinon, il faut tout effacer.</p><button type="button" class="btn" data-a="restore0">Restaurer une sauvegarde</button><button type="button" class="btn red" data-a="wipe">Tout effacer</button>`); },
  wipe: () => { F = { kind: 'wipe' }; sheet('Tout effacer ?', `<p>Toutes tes opérations, tes objectifs et ton code seront supprimés de ce téléphone. <b>On ne peut pas revenir en arrière.</b></p>${fld('Écris EFFACER pour confirmer', '<input id="wz" autocomplete="off" autocapitalize="characters">')}${ERR}<button class="btn">Effacer définitivement</button>`); },
  goal: e => { const g = S.goals.find(x => x.id === e.dataset.id); F = g ? { ...g, dep: [...g.dep], step: 1 } : { step: 0, kind: 'buy', name: '', target: '', by: '', monthly: '', date: '', dep: [] }; F.g = true; goalSheet(); },
  gkind: e => { F.kind = e.dataset.k; F.name = F.kind === 'sum' ? F.name || 'Mon épargne' : F.name === 'Mon épargne' ? '' : F.name; F.step = 1; goalSheet(); },
  gby: e => { F.by = e.dataset.k; if (F.by === 'date' && !F.date) { const y = today(), end = y.slice(0, 4) + '-12-31'; F.date = monthsBetween(y, end) >= 1 ? end : (+y.slice(0, 4) + 1) + '-12-31'; } F.step = 3; goalSheet(); },
  gflip: () => { const p = plan(F, today()); if (F.by === 'month') { F.by = 'date'; F.date = p.date || addMonths(today(), 12); } else { F.by = 'month'; F.monthly = p.monthly || F.monthly; } goalSheet(); },
  gback: () => { F.step--; goalSheet(); },
  gdel: () => { const i = S.goals.findIndex(x => x.id === F.id), [g] = S.goals.splice(i, 1); shut(); commit(); toast('Objectif supprimé', () => { S.goals.push(g); commit(); }); },
  put: e => { const g = S.goals.find(x => x.id === e.dataset.id), p = plan(g, today()); F = { kind: 'put', id: g.id, dir: 1 }; sheet(esc(g.name), `<fieldset class="seg" aria-label="Sens"><label><input type="radio" name="dir" value="1" checked><span>Mettre de côté</span></label><label><input type="radio" name="dir" value="-1"><span>Reprendre</span></label></fieldset>${fld('Montant', amtIn('pa', p.done ? '' : Math.min(p.monthly, p.rest), 'class="amt"'))}<p class="soft small" style="margin-top:8px">L’argent reste sur ton compte. Monon le réserve pour cet objectif.</p>${ERR}<button class="btn">Enregistrer</button>`); },
};
function submit() {
  const v = i => $('#' + i, dlg)?.value.trim() ?? '';
  if (F?.g) {
    if (F.step === 1) { F.name = v('gname'); F.target = parseAmount(v('gtarget')); if (!F.name) return err('Donne un nom.'); if (!(F.target > 0)) return err('Indique le montant.'); F.step = F.by ? 3 : 2; return goalSheet(); }
    if (F.step === 3) {
      if (F.by === 'month' ? !(F.monthly > 0) : !(F.date > today())) return err(F.by === 'month' ? 'Indique un montant par mois.' : 'Choisis une date à venir.');
      const { step, g, ...o } = F; if (!o.id) { o.id = uid(); S.goals.push(o); } else S.goals[S.goals.findIndex(x => x.id === o.id)] = o;
      shut(); tab = 'goals'; commit(); return toast('Objectif enregistré');
    }
    return;
  }
  switch (F?.kind) {
    case 'review': return saveReview(); case 'tx': return saveTx(); case 'restore': return doRestore();
    case 'accounts': { const f = flows(S.tx), o = {}; for (const k in PAYS) { const r = v('o' + k), neg = /^[-−]/.test(r), n = r ? parseAmount(r.replace(/^[-−]/, '')) : 0; if (Number.isNaN(n)) return err(PAYS[k] + ' : montant illisible.'); o[k] = (neg ? -n : n) - f[k]; } S.open = o; shut(); commit(); return toast('Comptes à jour'); }
    case 'limits': { const o = {}; for (const k in CATS) { const r = v('l' + k); if (!r) continue; const n = parseAmount(r); if (Number.isNaN(n)) return err(CATS[k].n + ' : montant illisible.'); if (n > 0) o[k] = n; } S.limits = o; shut(); commit(); return toast('Limites enregistrées'); }
    case 'put': { const n = parseAmount(v('pa')), g = S.goals.find(x => x.id === F.id), s = +$('[name=dir]:checked', dlg).value; if (!(n > 0)) return err('Indique un montant.'); if (s < 0 && n > saved(g)) return err('Tu n’as que ' + money(saved(g), false) + ' de côté.'); g.dep.push({ a: s * n, d: today() }); shut(); commit(); return toast(s > 0 ? 'Mis de côté' : 'Repris'); }
    case 'bkpw': { const a = $('#w1').value, b = $('#w2').value; if (a.length < 10) return err('10 caractères minimum.'); if (a !== b) return err('Les deux mots de passe sont différents.'); S.bkpw = a; save(); return backupSheet(); }
    case 'wipe': if (norm(v('wz')) !== 'effacer') return err('Écris le mot EFFACER.'); queue = queue.then(() => store.del()); key = S = null; tries = until = 0; draft = ''; shut(); applyTheme(); return queue.then(() => welcome());
  }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id !== 'say') return submit();
  const t = $('#q').value.trim(); if (!t) return $('#q').focus();
  $('#q').blur(); const it = parseText(t, S.words, today()); if (it.length) review(it);
});
document.addEventListener('input', e => {
  const i = e.target.id;
  if (i === 'q') draft = e.target.value;
  if (i === 'sq') redraw?.();
  if (i === 'gmonthly') { F.monthly = parseAmount(e.target.value) || ''; goalOut(); }
  if (i === 'gdate') { F.date = e.target.value; goalOut(); }
});
document.addEventListener('change', e => { if (e.target.name === 't' && F?.kind === 'tx') { readTx(); F.t = e.target.value; if (F.t !== 'mv' && F.c && cat(F.c).t !== F.t) F.c = ''; if (F.t === 'mv' && !F.q) F.q = F.p === 'wave' ? 'cash' : 'wave'; txForm(); $(`[name=t][value=${F.t}]`, dlg).focus(); } });
document.addEventListener('keydown', e => {
  if (pinCb && !dlg.open) { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('x'); }
  if (e.target.id === 'q' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#say .btn').click(); }
});
dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });

// Verrouillage après 2 minutes en arrière-plan, et nouveau jour au retour.
let hid = 0, seen = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hid = Date.now(); return; }
  if (S && hid && Date.now() - hid > 120000) lock(); else if (S && seen !== today() && !dlg.open) render();
  seen = today();
});
if (!window.crypto?.subtle) root.innerHTML = '<main class="lock"><h1>Monon</h1><p>Cette page doit être ouverte en HTTPS.</p></main>';
else lock();
if (!TRIAL && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
