// Monon : calculs et rangement automatique. Aucun affichage ici.
const CATS = {
  food:      { n: 'Nourriture', c: '#f08c00', t: 'out' },
  transport: { n: 'Transport',  c: '#2f6bff', t: 'out' },
  home:      { n: 'Logement',   c: '#7c4dff', t: 'out' },
  bills:     { n: 'Factures',   c: '#009fc2', t: 'out' },
  health:    { n: 'Santé',      c: '#e5484d', t: 'out' },
  family:    { n: 'Famille',    c: '#e0559b', t: 'out' },
  fun:       { n: 'Loisirs',    c: '#12a594', t: 'out' },
  gift:      { n: 'Don',        c: '#a5713d', t: 'out' },
  dof:       { n: 'DOF',        c: '#4c9a2a', t: 'out', subs: { dime: 'Dîme', offrande: 'Offrande' } },
  misc:      { n: 'Divers',     c: '#8391a7', t: 'out' },
  salary:    { n: 'Salaire',    c: '#0a8f55', t: 'in' },
  received:  { n: 'Don reçu',   c: '#12a594', t: 'in' },
  business:  { n: 'Business',   c: '#2f6bff', t: 'in' },
  other:     { n: 'Autres',     c: '#8391a7', t: 'in' },
};
const PAYS = { cash: 'Espèces', wave: 'Wave', om: 'Orange Money', bank: 'Virement bancaire' };

const WORDS = {
  food: 'quaker,lait,pain,riz,huile,sucre,sel,oeuf,poulet,poisson,viande,boeuf,mouton,tomate,oignon,legume,fruit,banane,mangue,orange,pomme,pates,spaghetti,farine,beurre,fromage,yaourt,yogourt,cafe,cafe touba,the,attaya,jus,boisson,coca,soda,biscuit,chocolat,gateau,eau minerale,bouteille eau,bouteille d eau,kirene,marche,boutique,supermarche,courses,auchan,carrefour,restaurant,resto,manger,repas,petit dejeuner,dejeuner,diner,sandwich,burger,pizza,chawarma,shawarma,dibi,thieb,thiep,thieboudienne,tiep,yassa,mafe,nem,fataya,manioc,plantain,cereale,cube,maggi,mayonnaise,sardine,glace,bouffe,nourriture,snack,patisserie,boulangerie',
  transport: 'taxi,bus,car,car rapide,ndiaga ndiaye,clando,yango,uber,heetch,indrive,ter,brt,dem dikk,tata,jakarta,moto,carburant,essence,gasoil,peage,parking,transport,train,avion,billet avion,billet d avion,ticket bus,sept place,vidange,garage,trajet,course taxi',
  home: 'loyer,maison,logement,appartement,caution,chambre,meuble,matelas,menage,plombier,electricien,savon,lessive,balai,vaisselle,marmite,ampoule,rideau',
  bills: 'facture,eau,electricite,courant,senelec,woyofal,sen eau,seeg,internet,wifi,forfait,credit telephone,credit orange,credit,telephone,recharge,data,sonatel,gaz,canal,canal plus,abonnement internet,assurance,impot',
  health: 'pharmacie,medicament,medecin,docteur,hopital,clinique,consultation,analyse,laboratoire,dentiste,lunettes,ordonnance,paracetamol,doliprane,vaccin,radio,sante',
  family: 'famille,maman,papa,mere,pere,frere,soeur,oncle,tante,cousin,cousine,grand mere,grand pere,neveu,niece,parent,enfant,ecole,scolarite',
  fun: 'cinema,sortie,netflix,spotify,abonnement,jeu,concert,plage,piscine,bar,biere,vin,fete,anniversaire,match,sport,salle de sport,gym,livre,voyage,hotel,loisir,claude,youtube',
  gift: 'don,donation,aumone,charite,mendiant,cadeau,sadaka',
  misc: 'coiffeur,coiffure,vetement,habit,chemise,pantalon,chaussure,robe,tissu,tailleur,parfum,creme,imprimerie,photocopie,impression,frais,retrait',
  salary: 'salaire,paie,prime,bulletin',
  business: 'business,vente,client,commerce,benefice,commission,prestation',
};
const DOF = { dime: 'dime,dixieme', offrande: 'offrande,quete,action de grace,semence' };
const PAYWORDS = [['orange money', 'om'], ['om', 'om'], ['wave', 'wave'], ['virement bancaire', 'bank'], ['virement', 'bank'], ['banque', 'bank'], ['carte bancaire', 'bank'], ['carte', 'bank'], ['especes', 'cash'], ['espece', 'cash'], ['cash', 'cash'], ['liquide', 'cash']];

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = s => norm(s).split(' ').map(w => w.length > 3 ? w.replace(/[sx]$/, '') : w).join(' ');
const has = (hay, needle) => (' ' + hay + ' ').includes(' ' + needle + ' ');

const DICT = [];
for (const [c, l] of Object.entries(WORDS)) for (const w of l.split(',')) DICT.push([stem(w), c]);
for (const [s, l] of Object.entries(DOF)) for (const w of l.split(',')) DICT.push([stem(w), 'dof:' + s]);
DICT.push(['dof', 'dof:dime']);
DICT.sort((a, b) => b[0].length - a[0].length);

// ---------- nombres ----------
const UNITS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
const MULT = { cent: 100, cents: 100, mille: 1000, mil: 1000, k: 1000, million: 1e6, millions: 1e6 };

function digits(s) { // 2 500, 5.000 ou 1,500 : milliers. 12,5 : décimales.
  s = s.replace(/[\s\u00a0\u202f]/g, '');
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return +s.replace(/[.,]/g, '');
  return +s.replace(',', '.');
}
function parseAmount(s) {
  const m = String(s).trim().replace(/[\s\u00a0\u202f]/g, '').match(/^\d+(?:[.,]\d+)*/);
  if (!m) return NaN;
  const v = digits(m[0]);
  return Math.round(v * 100) / 100;
}
function numbersToDigits(text) {
  let s = text.replace(/[’`]/g, "'").replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}(?!\d))/g, '$1');
  s = s.replace(/\d+(?:[.,]\d+)*/g, m => { const tail = m.match(/[.,]$/) ? m.slice(-1) : ''; return digits(m) + tail; });
  s = s.replace(/(\d)\s*(k|mille|millions?)(?![a-zà-ÿ])/gi, '$1 $2');
  const parts = s.split(/(\s+|-(?=[a-zà-ÿ])|[,;])/i);
  const out = []; let run = [], sep = '';
  const flush = () => {
    if (!run.length) return;
    let total = 0, cur = 0, big = false;
    for (const w of run) {
      if (w === 'et') continue;
      if (/^\d/.test(w)) cur += +w;
      else if (UNITS[w] != null) {
        if (UNITS[w] === 20 && cur % 100 === 4) cur += 76; else cur += UNITS[w];
      } else {
        const m = MULT[w]; big = true;
        if (m === 100) cur = Math.floor(cur / 100) * 100 + (cur % 100 || 1) * 100;
        else { total += (cur || 1) * m; cur = 0; }
      }
    }
    const v = total + cur;
    const isDigit = run.length === 1 && /^\d/.test(run[0]);
    out.push(isDigit || big || v >= 10 ? String(v) : raw.join(''));
    run = []; raw = [];
  };
  let raw = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; if (!p) continue;
    if (/^(\s+|-)$/.test(p)) { if (run.length) sep = p; else out.push(p); continue; }
    const w = p.toLowerCase();
    const next = (parts[i + 2] || '').toLowerCase();
    const isNum = /^\d+(\.\d+)?$/.test(w);
    const ok = isNum ? !run.length || MULT[run[run.length - 1]] : UNITS[w] != null || MULT[w] || (w === 'et' && run.length && ['un', 'une', 'onze'].includes(next) && UNITS[run[run.length - 1]] >= 20);
    if (ok && !(w === 'k' && !run.length)) { if (sep) raw.push(sep); sep = ''; run.push(w); raw.push(p); }
    else { const had = run.length; flush(); if (had && sep) out.push(sep); sep = ''; out.push(p); }
  }
  flush(); if (sep) out.push(sep);
  return out.join('');
}

// ---------- dates ----------
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
function addMonths(s, n) {
  const d = day(s), k = d.getDate(), r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  r.setDate(Math.min(k, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
  return iso(r);
}
function monthsBetween(a, b) { let n = 0; while (n < 1200 && addMonths(a, n + 1) <= b) n++; return n; }

// ---------- rangement automatique ----------
const STOP = new Set('j ai je viens de d du des le la les l un une pour a au aux avec par en sur dans mon ma mes ce cette chez et puis plus aussi vient on m ont franc francs cfa f fcfa xof acheter achete achetee depense depenser depensee paye payer payee pris prendre donne donner envoye envoyer offert recu recois gagne encaisse vendu touche hier avant aujourd hui matin soir midi montant prix somme argent coute c n qu est etait ca fait mis'.split(' '));
function guess(text, words = {}) {
  const s = stem(text);
  const mine = Object.entries(words).sort((a, b) => b[0].length - a[0].length).find(([w]) => has(s, w));
  if (mine) return mine[1];
  const hit = DICT.find(([w]) => has(s, w));
  return hit ? hit[1] : null;
}
function direction(text) {
  const s = norm(text);
  if (/\b(recu|recois|encaisse|gagne|vendu|touche)\b|\bm (a|ont) (donne|envoye|offert|rembourse|paye|verse|fait un don)\b|\brembourse(ment)?\b/.test(s)) return 'in';
  if (/\b(depense|achete|acheter|paye|payer|donne|envoye|offert|pris)\b/.test(s)) return 'out';
  return null;
}
function parseOne(text, words, today) {
  let s = text;
  let pay = 'cash', n = norm(s);
  for (const [w, p] of PAYWORDS) if (has(n, w)) {
    pay = p;
    s = s.replace(new RegExp("(^|[^a-zà-ÿ])(?:(?:par|avec|en|via|sur)\\s+)?(?:(?:la|ma)\\s+)?" + w.replace(/ /g, '\\s+').replace(/e/g, '[eèé]') + '(?![a-zà-ÿ])', 'i'), '$1 ');
    break;
  }
  n = norm(s);
  const d = /\bavant hier\b/.test(n) ? addDays(today, -2) : /\bhier\b/.test(n) ? addDays(today, -1) : today;
  const nums = [...s.matchAll(/\d+(?:\.\d+)?/g)].map(m => ({ v: +m[0], i: m.index, l: m[0].length, cur: /^\s*(f\b|fr\b|francs?|fcfa|cfa|xof|euros?|€|\$)/i.test(s.slice(m.index + m[0].length)) }));
  const best = nums.filter(x => x.cur)[0] || nums.slice().sort((a, b) => b.v - a.v)[0];
  let label = best ? s.slice(0, best.i) + ' ' + s.slice(best.i + best.l) : s;
  const toks = label.replace(/(^|[\s])([ldjmcsn]|qu)['’]/gi, '$1$2 ').split(/[\s,;.:!?]+/).filter(Boolean);
  const isStop = w => STOP.has(norm(w));
  while (toks.length && isStop(toks[0])) toks.shift();
  while (toks.length && isStop(toks[toks.length - 1])) toks.pop();
  label = toks.join(' ').slice(0, 60);
  let cat = guess(label, words), t = direction(text);
  if (cat) {
    const ct = CATS[cat.split(':')[0]].t;
    if (!t) t = ct;
    else if (t !== ct) cat = t === 'in' ? (/\b(vendu|vente)\b/.test(n) ? 'business' : /\bm (a|ont)\b|\bcadeau|\bdon\b/.test(n) ? 'received' : 'other') : null;
  } else if (t === 'in') cat = /\bvendu\b/.test(n) ? 'business' : /\bm (a|ont) (donne|envoye|offert|fait un don)\b/.test(n) ? 'received' : 'other';
  else if (/\bdonne\b/.test(n)) cat = 'gift';
  t = t || 'out';
  label = label ? label[0].toUpperCase() + label.slice(1) : cat ? CATS[cat.split(':')[0]].n : '';
  return { t, a: best ? best.v : null, c: cat, n: label, p: pay, d };
}
function parseText(text, words = {}, today = iso(new Date())) {
  const s = numbersToDigits(text.trim());
  const seg = s.split(/\s*[;\n]\s*|\s*,\s*|\.\s+|\s+(?:et|puis|ensuite)\s+/i).filter(x => x && x.trim());
  const num = x => /\d/.test(x);
  const first = seg.find(num);
  const amountFirst = first && /^\D{0,24}\d+\D+$/.test(first) && !guess(first.split(/\d/)[0], words);
  const out = []; let wait = '';
  seg.forEach(x => {
    if (num(x)) { out.push(wait ? wait + ' et ' + x : x); wait = ''; }
    else if (out.length && (amountFirst || PAYWORDS.some(([w]) => has(norm(x), w)))) out[out.length - 1] += ' et ' + x;
    else wait = wait ? wait + ' et ' + x : x;
  });
  if (wait) { if (out.length) out[out.length - 1] += ' et ' + wait; else out.push(wait); }
  const lead = out.length > 1 ? direction(out[0]) : null;
  return out.map(x => {
    const g = guess(x, words);
    const inherit = lead === 'in' && !direction(x) && !g;
    return parseOne(inherit ? 'reçu ' + x : x, words, today);
  });
}
function learn(words, label, cat) {
  const k = stem(label).split(' ').filter(w => w && !STOP.has(w) && !/^\d+$/.test(w));
  if (!k.length) return;
  words[stem(label)] = cat;
  if (k[0].length > 2 && !DICT.some(([w]) => w === k[0])) words[k[0]] = cat;
}

// ---------- bilans ----------
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const cap = s => s[0].toUpperCase() + s.slice(1);
function period(kind, off, today) {
  const t = day(today); let from, to, label, prevFrom;
  if (kind === 'week') {
    from = addDays(today, -((t.getDay() + 6) % 7) + 7 * off); to = addDays(from, 6); prevFrom = addDays(from, -7);
    const a = day(from), b = day(to);
    label = off === 0 ? 'Cette semaine' : 'Du ' + a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MONTHS[a.getMonth()] : '') + ' au ' + b.getDate() + ' ' + MONTHS[b.getMonth()];
  } else if (kind === 'month') {
    const f = new Date(t.getFullYear(), t.getMonth() + off, 1);
    from = iso(f); to = iso(new Date(f.getFullYear(), f.getMonth() + 1, 0)); prevFrom = addMonths(from, -1);
    label = cap(MONTHS[f.getMonth()]) + ' ' + f.getFullYear();
  } else {
    const y = t.getFullYear() + off; from = y + '-01-01'; to = y + '-12-31'; prevFrom = (y - 1) + '-01-01'; label = String(y);
  }
  const live = today >= from && today <= to;
  let prevTo = addDays(from, -1);
  if (live) {
    const same = kind === 'year' ? addMonths(today, -12) : kind === 'month' ? addMonths(today, -1) : addDays(today, -7);
    if (same < prevTo) prevTo = same;
  }
  return { from, to, label, live, prevFrom, prevTo };
}
const inRange = (tx, a, b) => tx.filter(x => x.d >= a && x.d <= b);
const sum = (tx, t) => tx.reduce((s, x) => s + (x.t === t ? x.a : 0), 0);
function byCat(tx, t) {
  const m = {};
  for (const x of tx) if (x.t === t) m[x.c] = (m[x.c] || 0) + x.a;
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}
function flows(tx) {
  const f = { cash: 0, wave: 0, om: 0, bank: 0 };
  for (const x of tx) {
    if (x.t === 'in') f[x.p] += x.a;
    else if (x.t === 'out') f[x.p] -= x.a;
    else { f[x.p] -= x.a; f[x.q] += x.a; }
  }
  return f;
}
// Ce qui reste vraiment par mois : moyenne des 3 derniers mois terminés, sinon le mois en cours.
function realMonthly(tx, today) {
  const cur = today.slice(0, 7), m = {};
  for (const x of tx) if (x.t !== 'mv') { const k = x.d.slice(0, 7); m[k] = (m[k] || 0) + (x.t === 'in' ? x.a : -x.a); }
  const done = Object.keys(m).filter(k => k < cur).sort().slice(-3);
  if (done.length) return { v: Math.round(done.reduce((s, k) => s + m[k], 0) / done.length), n: done.length };
  return m[cur] != null && sum(tx, 'in') > 0 ? { v: m[cur], n: 0 } : null;
}
// ---------- épargne ----------
const saved = g => g.dep.reduce((s, x) => s + x.a, 0);
function plan(g, today) {
  const rest = Math.max(0, g.target - saved(g));
  if (!rest) return { rest, done: true };
  if (g.by === 'month') {
    const n = Math.ceil(rest / g.monthly);
    return { rest, n, monthly: g.monthly, date: n <= 1200 ? addMonths(today, n) : null };
  }
  const n = Math.max(1, monthsBetween(today, g.date));
  return { rest, n, monthly: Math.ceil(rest / n), date: g.date, late: g.date < today };
}

if (typeof module !== 'undefined') module.exports = { CATS, PAYS, parseText, parseAmount, numbersToDigits, learn, guess, period, addMonths, monthsBetween, flows, realMonthly, plan, byCat, sum, inRange, iso, day, addDays };
