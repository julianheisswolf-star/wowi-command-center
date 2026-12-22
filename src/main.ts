// @ts-nocheck -- UI-Schicht aus dem ursprünglichen Single-File-Prototyp; Rechenlogik liegt typisiert in src/lib.
import marktImBuild from './data/markt.json';
import einwaende from './data/einwaende.json';
import { top20, RINGE } from './lib/ranking';
import { parFor } from './lib/lohnsteuer';
import { abrechnungMonat, anspruch, fixFuer, nettoZusatz, provisionFuer, satz, vocJahr } from './lib/gehalt';
import { ausBestand, migrieren, zuBestand } from './lib/abgleich';
import { wolke } from './wolke';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (v) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(v));
const keur = (v) => v >= 1e6 ? (v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mio. €' : Math.round(v / 1000) + ' T€';
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const de = (s) => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
const today = () => iso(new Date());
const addD = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const wday = (n) => { const d = new Date(); let k = n; while (k > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) k--; } while (k < 0) { d.setDate(d.getDate() - 1); if (d.getDay() % 6) k++; } return iso(d); };
const addM = (m) => { const d = new Date(); d.setMonth(d.getMonth() + m); return iso(d); };
let tt; const toast = (m, zurueck) => {
  const t = $('toast'); t.textContent = m; t.classList.add('on'); t.classList.toggle('akt', !!zurueck);
  if (zurueck) { const b = document.createElement('button'); b.type = 'button'; b.className = 'linkb'; b.textContent = 'Rückgängig'; b.onclick = () => { zurueck(); t.classList.remove('on', 'akt'); }; t.append(' ', b); }
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on', 'akt'), zurueck ? 5000 : 2400);
};
// Handy-Ansicht: gleiche Seite, aber Tab-Leiste statt Leitstand (Grenze wie in styles.css)
const handyMQ = matchMedia('(max-width:760px),(max-height:500px)');
const handy = () => handyMQ.matches;

/* ---------- Beispieldaten ---------- */
// Laufzeit-Daten aus dem eingebetteten JSON (wird täglich ersetzt), sonst Stand zum Build
const markt = (() => { try { return JSON.parse(document.getElementById('markt-data')?.textContent || ''); } catch { return marktImBuild; } })();
const MARKT = markt;
const TIERS = RINGE.map((r) => ({ l: r.l }));
const CO = top20(markt).map((c) => ({ ...c, rank: c.rang, tier: c.ring }));

const FUNNEL = [['Qualifizierte Leads', 28], ['Erstgespräch', 21], ['Bestandsanalyse', 16], ['Angebot', 9], ['Abschluss', 6]];

const OBJ_CAT = einwaende.kategorien;
const OBJ = einwaende.einwaende;

const MAILS = [
  { f: 'Frau Becker · Rhön-Wohnbau', s: 'Verbrauchsdaten Gas 2025 im Anhang', t: '15:58', tag: 'Rhön-Wohnbau', u: 1 },
  { f: 'Herr Vogt · FrankenEnergie', s: 'Rückfragen zum Vertragsentwurf Messdienst', t: '14:12', tag: 'Verhandlung', u: 1 },
  { f: 'Marktradar WES', s: 'KW 50: Cal-27 Strom leicht schwächer, TTF stabil', t: '11:30', tag: 'Markt', u: 1 },
  { f: 'Sekretariat Mainfranken Wohnbau', s: 'Terminbestätigung Vorstandspräsentation', t: '09:47', tag: 'Termin', u: 0 },
  { f: 'HubSpot', s: '3 Deals ohne Aktivität seit 14 Tagen', t: '08:05', tag: 'CRM', u: 0 },
  { f: 'Main-Taunus Immobilien', s: 'AW: Angebot Allgemeinstrom', t: 'Gestern', tag: 'Angebot', u: 0 }
];

const KEY = 'wowi-command-center-julian-v1';
const seedTasks = () => [
  { id: 1, t: 'Follow-up Main-Taunus: offenes Angebot', d: wday(-1), p: 'hoch', x: false },
  { id: 2, t: 'Bestandsanalyse Rhön-Wohnbau (2.400 WE) abschließen', d: today(), p: 'hoch', x: false },
  { id: 3, t: 'Werra Wohnungsgesellschaft anrufen: Kündigungsfrist', d: today(), p: 'hoch', x: false },
  { id: 4, t: 'Vertragsentwurf FrankenEnergie an Rechtsabteilung', d: wday(2), p: 'mittel', x: false },
  { id: 5, t: 'Präsentation Mainfranken Wohnbau vorbereiten', d: wday(3), p: 'mittel', x: false },
  { id: 6, t: 'Verbrauchsdaten Nordhessen Wohnen anfordern', d: wday(4), p: 'niedrig', x: false },
  { id: 7, t: 'Referenzliste Messdienst aktualisieren', d: wday(5), p: 'niedrig', x: false }
];
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || !Array.isArray(S.tasks)) S = { tasks: seedTasks() };
migrieren(S);
const merken = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let cloud;
const save = () => { merken(); cloud?.senden(); };
const neu = (o) => Object.assign(o, { u: Date.now() });   // Zeitstempel für den Abgleich
const aufgabe = (t, p, d = today()) => { S.tasks.push(neu({ id: Date.now(), t, d, p, x: false })); save(); renderTasks(); };
const APPTS = [
  { d: today(), t: '10:00', ti: 'Bestandsanalyse vor Ort', c: 'Rhön-Wohnbau eG' },
  { d: today(), t: '14:30', ti: 'Telefon: Angebot nachfassen', c: 'Main-Taunus Immobilien AG' },
  { d: today(), t: '17:00', ti: 'Rückruf Kündigungsfrist', c: 'Werra Wohnungsgesellschaft' },
  { d: wday(1), t: '09:30', ti: 'Erstgespräch', c: 'Taunus Grundbesitz KG' },
  { d: wday(2), t: '09:00', ti: 'Vertragsverhandlung Messdienst', c: 'FrankenEnergie Wohnen GmbH' },
  { d: wday(3), t: '13:00', ti: 'Vorstandspräsentation', c: 'Mainfranken Wohnbau eG' },
  { d: wday(4), t: '11:00', ti: 'Team-Meeting Vertrieb', c: '' },
  { d: wday(7), t: '10:00', ti: 'Jahresgespräch', c: 'Thüringer Hausverwaltung GmbH' }
];

/* ---------- Uhr & Ticker ---------- */
const kw = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); };
let lastMin = '';
function tick() {
  const d = new Date();
  $('time').innerHTML = `${pad(d.getHours())}<span>:</span>${pad(d.getMinutes())}<span>:</span>${pad(d.getSeconds())}`;
  $('date').textContent = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · KW ' + kw(d);
  const m = d.getHours() + ':' + d.getMinutes(); if (m !== lastMin) { lastMin = m; renderAppts(); }
}
const openT = () => S.tasks.filter((t) => !t.x && !t.del);
function renderTicker() {
  const ot = openT(); const over = ot.filter((t) => t.d < today()).length; const ap = APPTS.filter((a) => a.d === today()).length;
  const weSum = CO.reduce((a, c) => a + (c.we || 0), 0);
  $('ticker').innerHTML = [
    ['Termine heute', ap, ''], ['Offene Aufgaben', ot.length + (over ? ' · ' + over + '!' : ''), over ? 'o' : ''],
    ['Top 20 · WE', Math.round(weSum / 1000) + ' Tsd.', 'o'], ['Strom Cal-27 (Beispiel)', '145,25', ''], ['TTF (Beispiel)', '80,20', '']
  ].map(([l, v, c]) => `<span class="chip ${c}">${l}<b class="num">${esc(v)}</b></span>`).join('');
}

/* ---------- Aufgaben ---------- */
let tf = 'open';
function renderTasks() {
  const po = { hoch: 0, mittel: 1, niedrig: 2 };
  const list = S.tasks.filter((t) => !t.del && (tf === 'done' ? t.x : !t.x)).sort((a, b) => a.d.localeCompare(b.d) || po[a.p] - po[b.p]);
  $('tasks').innerHTML = list.length ? list.map((t) => {
    const over = !t.x && t.d < today(); const td = t.d === today();
    return `<div class="task ${t.x ? 'done' : ''}"><span class="pr ${t.p}" title="Priorität ${t.p}"></span><input type="checkbox" data-id="${t.id}" ${t.x ? 'checked' : ''} aria-label="erledigt"><span class="t" title="${esc(t.t)}">${esc(t.t)}</span><span class="due ${over ? 'over' : ''}">${over ? 'überfällig' : td ? 'heute' : de(t.d).slice(0, 6)}</span><button type="button" class="weg" data-weg="${t.id}" aria-label="Aufgabe löschen: ${esc(t.t)}">×</button></div>`;
  }).join('') : `<div class="due" style="padding:.5rem">${tf === 'done' ? 'Noch nichts erledigt.' : 'Alles erledigt.'}</div>`;
  renderTicker();
}
$('tasks').addEventListener('change', (e) => { const t = S.tasks.find((x) => x.id == e.target.dataset.id); if (!t) return; t.x = e.target.checked; neu(t); save(); renderTasks(); if (t.x) toast('Erledigt: ' + t.t); });
$('tasks').addEventListener('click', (e) => {
  const b = e.target.closest('[data-weg]'); if (!b) return; const id = b.dataset.weg;
  const setze = (del) => { const t = S.tasks.find((x) => x.id == id); if (!t) return; t.del = del; neu(t); save(); renderTasks(); };
  setze(true); toast('Aufgabe gelöscht.', () => setze(false));
});
$('tf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tf = b.dataset.f; [...$('tf').children].forEach((x) => x.classList.toggle('on', x === b)); renderTasks(); });
$('taskForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('taskIn').value.trim(); if (!v) return; aufgabe(v, 'mittel', handy() && $('taskD').value || today()); $('taskIn').value = ''; $('taskD').value = today(); toast('Aufgabe angelegt'); });

/* ---------- Mails ---------- */
function renderMails() {
  $('mailCount').textContent = MAILS.filter((m) => m.u).length + ' ungelesen';
  $('mails').innerHTML = MAILS.map((m, i) => `<div class="mail ${m.u ? '' : 'read'}" data-i="${i}"><span class="dot"></span><span class="f">${esc(m.f)}</span><span class="tm">${esc(m.t)}</span><span class="s">${esc(m.s)}</span><span class="tg">${esc(m.tag)}</span></div>`).join('');
}
$('mails').addEventListener('click', (e) => { const r = e.target.closest('.mail'); if (!r) return; MAILS[r.dataset.i].u = 0; renderMails(); });

/* ---------- Sales Circle: Top 20 nach Priorität ---------- */
let sel = null;
const top = () => CO;
function renderRadar() {
  const box = $('radar'); const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  const R = Math.min(W, H) / 2 - 14; const cx = W / 2, cy = H / 2;
  const ring = (i) => R * (0.4 + i * 0.19);
  const maxW = Math.max(...CO.map((c) => c.we || 3000));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sales Circle Top 20"><defs>
    <radialGradient id="rg"><stop offset="0" stop-color="#F39200" stop-opacity=".22"/><stop offset="1" stop-color="#F39200" stop-opacity="0"/></radialGradient>
    <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F39200" stop-opacity="0"/><stop offset="1" stop-color="#F39200" stop-opacity=".35"/></linearGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#rg)"/>`;
  TIERS.forEach((t, i) => { const r = ring(i); s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,${i % 2 ? .07 : .12})" stroke-dasharray="${i % 2 ? '2 5' : '0'}"/><text x="${cx}" y="${cy - r + 11}" text-anchor="middle" fill="#6E6E6C" font-size="${Math.max(9, R / 26)}" font-family="Chakra Petch">${t.l.toUpperCase()}</text>`; });
  for (let a = 0; a < 12; a++) { const t = a * Math.PI / 6; s += `<line x1="${cx + Math.cos(t) * ring(0) * .55}" y1="${cy + Math.sin(t) * ring(0) * .55}" x2="${cx + Math.cos(t) * R}" y2="${cy + Math.sin(t) * R}" stroke="rgba(255,255,255,.04)"/>`; }
  s += `<g transform="translate(${cx} ${cy})"><g class="sweep"><path d="M0 0 L${R} 0 A${R} ${R} 0 0 0 ${R * Math.cos(-.55)} ${R * Math.sin(-.55)} Z" fill="url(#sw)"/><line x1="0" y1="0" x2="${R}" y2="0" stroke="#FFB547" stroke-opacity=".6"/></g></g>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${ring(0) * .62}" fill="#0B0B0D" stroke="#F39200" stroke-opacity=".7"/>
    <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#fff" font-family="Chakra Petch" font-weight="700" font-size="${R / 10}">TOP ${CO.length}</text>
    <text x="${cx}" y="${cy + R / 13}" text-anchor="middle" fill="#9A9A98" font-size="${Math.max(8, R / 24)}">Stand ${de(MARKT.stand)}</text>`;
  TIERS.forEach((t, i) => {
    const arr = CO.filter((c) => c.tier === i); const n = arr.length; if (!n) return;
    const gap = .38, span = 2 * Math.PI - 2 * gap, off = (i % 2 ? .5 : 0) * span / n;   // oben frei für Ringbeschriftung, Ringe versetzt
    arr.forEach((c, j) => {
      const t0 = -Math.PI / 2 + gap + ((n === 1 ? span / 2 : span * (j + .5) / n) + off) % span;
      const r = ring(i); const x = cx + Math.cos(t0) * r, y = cy + Math.sin(t0) * r; const rad = Math.max(R / 22, 5 + Math.sqrt((c.we || 3000) / maxW) * R / 17);
      c.x = x; c.y = y;
      const lbl = c.n.replace(/\s*\(.*\)|\s*\|.*| eG$| AG$| Holding$/g, '').split(' ').slice(0, 2).join(' ');
      s += `<g class="node ${sel === c.id ? 'sel' : ''}" data-id="${c.id}" tabindex="0" role="button" aria-label="${esc(c.n)}, Score ${c.score}"><circle cx="${x}" cy="${y}" r="${Math.max(rad, 16)}" fill="transparent"/>
        ${c.hot ? `<circle class="pulse" cx="${x}" cy="${y}" r="${rad}" fill="none" stroke="#F39200"/>` : ''}
        <circle class="c" cx="${x}" cy="${y}" r="${rad}" fill="${c.hot ? '#F39200' : '#2A2A2C'}" fill-opacity="${c.hot ? .9 : 1}" stroke="${c.hot ? '#FFB547' : '#8C8C8A'}" style="${c.hot ? 'filter:drop-shadow(0 0 6px #F39200)' : ''}"/>
        <text x="${x}" y="${y + Math.max(3, R / 70)}" text-anchor="middle" fill="${c.hot ? '#000' : '#fff'}" font-family="Chakra Petch" font-weight="700" font-size="${Math.max(handy() ? 11 : 8, R / 28)}">${c.rank}</text>${(handy() ? c.hot || sel === c.id : c.rank <= 9) ? `<text x="${x}" y="${i === 0 && y < cy ? y - rad - 6 : y + rad + Math.max(10, R / 22)}" text-anchor="middle" fill="${c.hot ? '#FFD39A' : '#CFCFCB'}" font-size="${Math.max(handy() ? 12 : 8.5, R / 27)}" font-weight="600">${esc(lbl)}</text>` : ''}<title>${c.rank}. ${esc(c.n)} · Score ${c.score}</title></g>`;
    });
  });
  box.innerHTML = s + '</svg>';
}
$('radarSub').textContent = 'Zahl = Rang · Größe = Bestand (WE) · Orange = aktuelles Signal';
function pick(id, zeigen) { sel = id; renderRadar(); renderPrio(); if (zeigen && handy()) document.querySelector('.pc.sel')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
$('radar').addEventListener('click', (e) => { const g = e.target.closest('.node'); if (g) pick(g.dataset.id, true); });
$('radar').addEventListener('keydown', (e) => { const g = e.target.closest('.node'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.id, true); } });
const weTxt = (c) => c.we ? c.we.toLocaleString('de-DE') + ' WE' : 'WE unbekannt';
function renderPrio() {
  const t = top(); if (!sel) sel = t[0].id;
  const D = $('detail'); $('prio').after(D);          // vor dem Neuzeichnen aus der Liste holen
  $('prio').innerHTML = t.slice(0, handy() ? 20 : 4).map((c, i) => `<button type="button" class="pc ${sel === c.id ? 'sel' : ''}" data-id="${c.id}"><div class="n"><span>${i + 1}. ${esc(c.n)}</span><span class="num">${c.score}</span></div><div class="m">${esc(c.ort)} · ${weTxt(c)} · ${esc(c.typ)}</div></button>`).join('');
  const c = CO.find((x) => x.id === sel);
  $('detail').innerHTML = `<b class="big">${esc(c.n)}</b><div class="kv"><span>Region</span><span>${esc(c.ort)}</span><span>Bestand</span><span>${weTxt(c)}</span><span>Träger</span><span>${esc(c.typ)}${c.typ === 'Genossenschaft' || c.typ === 'kirchlich' ? '' : ' · Vergaberecht prüfen'}</span><span>Signal</span><span style="color:${c.hot ? '#FFB547' : '#9A9A98'}">${esc(c.s || 'kein aktuelles Signal')}</span><span>Score</span><span>${c.score} / 100 · Rang ${c.rank}</span></div><div>▸ ${esc(c.next)}</div><div style="margin-top:.45rem;display:flex;gap:.4rem;align-items:center"><button type="button" class="btn" id="mkTask">Als Aufgabe</button><a class="linkb" href="https://www.google.com/search?q=${encodeURIComponent(c.n)}" target="_blank" rel="noopener">Recherche öffnen</a></div>`;
  if (handy()) document.querySelector('.pc.sel')?.after(D);   // Handy: Details direkt unter der Firma
}
$('prio').addEventListener('click', (e) => { const b = e.target.closest('.pc'); if (b) pick(b.dataset.id); });
$('detail').addEventListener('click', (e) => { if (e.target.id !== 'mkTask') return; const c = CO.find((x) => x.id === sel); aufgabe(`${c.n}: ${c.next}`, c.hot ? 'hoch' : 'mittel'); toast('Aufgabe angelegt: ' + c.n); });

/* ---------- Funnel ---------- */
function renderFunnel() {
  const mx = FUNNEL[0][1];
  $('funnel').innerHTML = FUNNEL.map(([l, v], i) => `<div class="fr"><span class="l">${l}</span><span class="bar"><i style="width:${Math.max(18, v / mx * 100)}%"><b class="num">${v}</b></i></span><span class="cr num">${i ? Math.round(v / FUNNEL[i - 1][1] * 100) + ' %' : ''}</span></div>`).join('') +
    `<div class="fr" style="margin-top:.15rem"><span class="l">Lead → Abschluss</span><span></span><span class="cr num">${Math.round(FUNNEL[4][1] / mx * 100)} %</span></div>`;
}

/* ---------- Einwände (Wissensbasis v0.1) ---------- */
let oCat = 'A', oSel = 'A1';
function renderObj() {
  $('ocats').innerHTML = Object.entries(OBJ_CAT).map(([k, l]) => `<button type="button" data-c="${k}" class="${k === oCat ? 'on' : ''}" title="${esc(l)}">${k} ${esc(l)}</button>`).join('');
  const q = handy() ? $('oQ').value.trim().toLowerCase() : '';
  $('ocats').hidden = !!q;
  const list = q ? OBJ.filter((o) => [o.q, o.a, o.f, o.w].join(' ').toLowerCase().includes(q)) : OBJ.filter((o) => o.id[0] === oCat);
  const A = $('ans'); $('objs').after(A); A.hidden = !list.length;
  if (!list.length) { $('objs').innerHTML = '<div class="due">Kein Einwand gefunden. Anderes Stichwort versuchen.</div>'; return; }
  if (!list.some((o) => o.id === oSel)) oSel = list[0].id;
  $('objs').innerHTML = list.map((o) => `<button type="button" class="oi ${o.id === oSel ? 'sel' : ''}" data-i="${o.id}"><span class="id">${o.id}</span><span class="q" title="${esc(o.q)}">„${esc(o.q)}“</span></button>`).join('');
  const o = OBJ.find((x) => x.id === oSel);
  $('ans').innerHTML = `${esc(o.a)}<br><em>Rückfrage:</em> ${esc(o.f)}<span class="hi">Dahinter: ${esc(o.w)}${o.h ? ' · Offen: ' + esc(o.h) : ''}</span>`;
  if (handy()) document.querySelector('.oi.sel')?.after(A);   // Handy: Antwort direkt unter dem Einwand
}
$('oQ').addEventListener('input', renderObj);
$('ocats').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) { oCat = b.dataset.c; renderObj(); } });
$('objs').addEventListener('click', (e) => { const b = e.target.closest('.oi'); if (b) { oSel = b.dataset.i; renderObj(); } });

/* ---------- Kalender ---------- */
let cm = new Date(); cm.setDate(1); let cs = today();
function renderCal() {
  $('calT').textContent = cm.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const first = (cm.getDay() + 6) % 7; const days = new Date(cm.getFullYear(), cm.getMonth() + 1, 0).getDate();
  const prevDays = new Date(cm.getFullYear(), cm.getMonth(), 0).getDate();
  let h = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => `<span class="wd">${d}</span>`).join('');
  for (let i = first; i > 0; i--) h += `<button type="button" class="o" tabindex="-1">${prevDays - i + 1}</button>`;
  for (let d = 1; d <= days; d++) { const s = `${cm.getFullYear()}-${pad(cm.getMonth() + 1)}-${pad(d)}`; h += `<button type="button" data-d="${s}" class="${s === today() ? 'td' : ''} ${s === cs ? 'sl' : ''} ${APPTS.some((a) => a.d === s) ? 'ev' : ''}">${d}</button>`; }
  const rest = (7 - (first + days) % 7) % 7; for (let i = 1; i <= rest; i++) h += `<button type="button" class="o" tabindex="-1">${i}</button>`;
  $('cal').innerHTML = h; renderAppts();
}
function renderAppts() {
  const d = new Date(); const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
  const list = APPTS.filter((a) => a.d >= cs).sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t)).slice(0, 4);
  $('appts').innerHTML = list.length ? list.map((a) => { const isT = a.d === today(); const past = isT && a.t < hm; const nx = isT && !past && list.filter((x) => x.d === today() && x.t >= hm)[0] === a;
    return `<div class="ap ${past ? 'past' : ''} ${nx ? 'now' : ''}"><span class="tt num">${isT ? a.t : de(a.d).slice(0, 6)}<br><span style="color:#9A9A98;font-weight:500">${isT ? 'heute' : a.t}</span></span><span><span class="ti" style="display:block">${esc(a.ti)}</span><span class="cu" style="display:block">${esc(a.c || 'intern')}</span></span></div>`; }).join('') : '<div class="due">Keine Termine.</div>';
}
$('cal').addEventListener('click', (e) => { const b = e.target.closest('button[data-d]'); if (!b) return; cs = b.dataset.d; renderCal(); });
$('calPrev').onclick = () => { cm.setMonth(cm.getMonth() - 1); renderCal(); };
$('calNext').onclick = () => { cm.setMonth(cm.getMonth() + 1); renderCal(); };

/* ---------- Gehalt & Provision: Daten & Anzeige ---------- */
const PY = S.pay;
const opt = () => ({ kvz: +PY.kvz || 0, zkf: +PY.zkf || 0, kist: +PY.kist || 0, kind: !!PY.kind });
const vertraege = () => PY.ver.filter((v) => !v.del);
const mi = (y, m) => y * 12 + m;                       // Monatsindex (m = 0..11)
const miS = (s) => { const [y, m] = s.split('-').map(Number); return mi(y, m - 1); };
const miLbl = (k) => new Date(Math.floor(k / 12), k % 12, 1).toLocaleDateString('de-DE', { month: 'short', year: 'numeric' });
const nowMi = () => { const d = new Date(); return mi(d.getFullYear(), d.getMonth()); };
let pm = nowMi();
const E = () => ({ ...opt(), start: PY.start || '', ver: vertraege() });
const fixFor = (k) => fixFuer(k, E());
const provFor = (k) => provisionFuer(k, E());
const rateFor = satz;
const vocYear = (y) => vocJahr(y, E());
const abrMonat = (k) => abrechnungMonat(k, E());
const bonusPct = (v) => Math.round(rateFor(v) * 100) - 6;
const eur2 = (v) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(v);

function renderProv() {
  const y = Math.floor(pm / 12), A = abrMonat(pm, opt());
  $('pmLbl').textContent = miLbl(pm);
  $('pNet').textContent = eur2(A.net);
  $('pSub').innerHTML = `aus ${eur(A.b)} brutto${A.P.fin ? '' : ' · <span class="warn">Tarif 2027 vorläufig</span>'}${PY.start ? '' : ' · <button type="button" class="linkb" data-open="ein">Eintritt fehlt</button>'}`;
  $('pBrk').innerHTML = `<div><span>Fixgehalt</span><b class="num">${eur2(A.fix)}</b></div><div class="o"><span>Provision</span><b class="num">${eur2(A.prov)}</b></div>
    <div class="m"><span>Steuern (LSt, KiSt, Soli)</span><b class="num">−${eur2(A.st)}</b></div><div class="m"><span>Sozialversicherung</span><b class="num">−${eur2(A.sv)}</b></div>`;
  const v = vocYear(y), add = +$('what').value, max = 2000000;
  const nx = v < 1000001 ? 1000001 : v < 1500001 ? 1500001 : null;
  $('pVy').innerHTML = `<span>VoC ${y} <b class="num">${eur(v)}</b> · Satz <b class="num">${Math.round(rateFor(v) * 100)} %</b></span><span>${nx ? `bis ${Math.round(rateFor(nx) * 100)} % noch <b class="num">${eur(nx - v)}</b>` : 'Höchster Satz'}</span>`;
  $('track').innerHTML = `<i style="width:${Math.min(v, max) / max * 100}%"></i><span class="w" style="left:${Math.min(v, max) / max * 100}%;width:${Math.max(0, Math.min(add, max - v)) / max * 100}%"></span>
    <span class="mk" style="left:50%">1,0 Mio. → 7 %</span><span class="mk" style="left:75%">1,5 Mio. → 8 %</span>`;
  $('whatV').textContent = eur(add);
  const extra = anspruch(v + add) - anspruch(v), netX = nettoZusatz(extra, A.b, y, opt());
  $('whatOut').innerHTML = `Provision <b class="num">${eur(extra)}</b> brutto, im Folgemonat auf einen Schlag → ca. <b class="num">${eur(netX)}</b> netto${rateFor(v + add) > rateFor(v) ? `<br><span class="up">Sprung auf ${Math.round(rateFor(v + add) * 100)} % für den ganzen Jahres-VoC</span>` : ''}`;
}
$('what').addEventListener('input', renderProv);
$('pmPrev').onclick = () => { pm--; renderProv(); };
$('pmNext').onclick = () => { pm++; renderProv(); };
$('pmLbl').onclick = () => { pm = nowMi(); renderProv(); };

/* Modal */
let ovT = 'abr';
const neg = (v) => v > 0 ? '−' + eur2(v) : eur2(0);
const dz = (v) => String(v).replace('.', ',');
const row = (l, v, c = '') => `<tr class="${c}"><td>${l}</td><td class="r">${v}</td></tr>`;
function renderOv() {
  document.querySelectorAll('#ovTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === ovT));
  const y = Math.floor(pm / 12), o = opt(), A = abrMonat(pm, o); let h = '';
  if (ovT === 'abr') {
    const v = vocYear(y);
    h = `<p>Abrechnungsmonat <b>${miLbl(pm)}</b> · Steuerklasse IV · Kinderfreibeträge ${dz(o.zkf)} · Kirchensteuer ${o.kist} % · KV-Zusatzbeitrag ${dz(o.kvz)} %</p><table>
      ${row('Fixgehalt' + (fixFor(pm) === 4000 ? ' (Probezeit)' : ''), eur2(A.fix))}${row('Provision (Abschlüsse des Vormonats, Einmalzahlung)', eur2(A.prov))}${row('Gesamtbrutto', eur2(A.b), 'sum')}
      ${row('Lohnsteuer', neg(A.lst))}${row('Solidaritätszuschlag', neg(A.solz))}${row('Kirchensteuer', neg(A.kist))}
      ${row('Krankenversicherung (7,3 % + ½ Zusatzbeitrag)', neg(A.kv))}${row('Pflegeversicherung (1,8 %' + (o.kind ? '' : ' + Kinderlosenzuschlag') + ')', neg(A.pv))}${row('Rentenversicherung (9,3 %)', neg(A.rv))}${row('Arbeitslosenversicherung (1,3 %)', neg(A.av))}
      ${row('Auszahlung netto', eur2(A.net), 'sum')}</table>
      <p><b>VoC ${y}</b> bisher ${eur(v)} → Provisionssatz ${Math.round(rateFor(v) * 100)} % auf den gesamten Jahres-VoC, Anspruch ${eur(anspruch(v))}.${A.prov ? ` Abzüge auf die Provision in diesem Monat: Steuern ${eur2(A.pst)}, Sozialversicherung ${eur2(A.psv)}.` : ''}</p>
      ${A.P.fin ? '' : '<p class="warn">Für 2027 sind die Sozialversicherungswerte final (BBG KV 6.375 €, RV 8.850 €/Monat), der Steuertarif 2027 noch nicht: das BMF hat den Programmablaufplan 2027 noch nicht final veröffentlicht. Bis dahin rechnet das Cockpit mit dem Tarif 2026 und dem geplanten Arbeitnehmer-Pauschbetrag 1.430 €.</p>'}
      <p style="color:#9A9A98">Rechenweg: Lohnsteuer nach BMF-Programmablaufplan 2026 (gegen die amtliche Prüftabelle getestet). Fixgehalt als laufender Bezug, Provision als sonstiger Bezug (Jahreslohnsteuer-Methode, anteilige Beitragsbemessungsgrenze). Kirchensteuer und Soli mit Kinderfreibetrag. Abweichungen zur echten Abrechnung entstehen durch Rundung, Sachbezüge (z. B. Dienstwagen), Freibeträge in den ELStAM und die tatsächliche Krankenkasse.</p>`;
  } else if (ovT === 'ver') {
    h = `<p>Abgeschlossene oder prolongierte Verträge. Die Provision für die ganze Laufzeit wird im Folgemonat des Abschlusses komplett ausgezahlt. Satz: bis 1 Mio. € Jahres-VoC 6 %, ab 1.000.001 € 7 %, ab 1.500.001 € 8 % auf den gesamten Jahres-VoC; der Aufschlag wird beim Überschreiten nachgezahlt (Annahme). Der Abschlussmonat bestimmt das Jahr.</p>
      <table class="stapel"><tr><th>Kunde</th><th class="r">VoC</th><th class="r">Laufzeit</th><th class="r">Abschluss</th><th class="r">Provision 6 %</th><th></th></tr>
      ${vertraege().length ? vertraege().map((v) => `<tr><td>${esc(v.k)}</td><td class="r" data-l="VoC">${eur(v.voc)}</td><td class="r" data-l="Laufzeit">${v.lz} Mon.</td><td class="r" data-l="Abschluss">${esc(v.ab)}</td><td class="r" data-l="Provision 6 %">${eur(v.voc * 0.06)}</td><td class="r"><button type="button" class="btn g" data-del="${esc(v.id)}">Löschen</button></td></tr>`).join('') : '<tr><td colspan="6" style="color:#9A9A98">Noch keine Verträge erfasst. Netto zeigt aktuell nur das Fixgehalt.</td></tr>'}</table>
      <form id="verF" class="fm" style="margin-top:.8rem"><label>Kunde<input name="k" required></label><label>VoC in €<input name="voc" type="number" min="1" step="1" required></label><label>Laufzeit in Monaten<input name="lz" type="number" min="1" max="120" value="36" required></label><label>Abschlussmonat<input name="ab" type="month" required value="${today().slice(0, 7)}"></label><label>&nbsp;<button class="btn" type="submit">Vertrag hinzufügen</button></label></form>`;
  } else if (ovT === 'ein') {
    h = `<form id="einF" class="fm"><label>Eintrittsdatum (Probezeit 6 Monate)<input name="start" type="date" value="${esc(PY.start)}"></label>
      <label>Kirchensteuer<select name="kist"><option value="9" ${PY.kist == 9 ? 'selected' : ''}>9 % (Hessen, Thüringen)</option><option value="8" ${PY.kist == 8 ? 'selected' : ''}>8 % (Bayern)</option><option value="0" ${PY.kist == 0 ? 'selected' : ''}>keine</option></select></label>
      <label>KV-Zusatzbeitrag meiner Kasse in %<input name="kvz" type="number" step="0.01" min="0" max="6" value="${PY.kvz}"></label>
      <label>Kinderfreibeträge (ELStAM)<input name="zkf" type="number" step="0.5" min="0" max="6" value="${PY.zkf}"></label>
      <label>Elterneigenschaft Pflegeversicherung<select name="kind"><option value="1" ${PY.kind ? 'selected' : ''}>Kind vorhanden</option><option value="0" ${PY.kind ? '' : 'selected'}>kinderlos</option></select></label>
      <label>&nbsp;<button class="btn" type="submit">Speichern</button></label></form>
      <p style="color:#9A9A98">Fest hinterlegt: Steuerklasse IV, verheiratet, gesetzlich versichert (BKK firmus 2,18 %), Fixgehalt 4.000 € bis Ende Probezeit, danach 4.500 € brutto. Werte liegen in diesem Browser und in deinem privaten Speicher dieses Artifacts, damit Handy und PC dasselbe zeigen.</p>`;
  } else {
    h = `<p><b>Anlage 1 in Kurzform</b></p><ul>
      <li>Provision auf den VoC (Deckungsbeitrag bzw. Honorar abzüglich externer Kosten über die Vertragslaufzeit), für Neukunden und Prolongationen: bis 1 Mio. € 6 %, ab 1.000.001 € 7 %, ab 1.500.001 € 8 %, jeweils auf den <b>gesamten</b> Jahres-VoC. Jedes Jahr startet bei 0 €.</li>
      <li>Laut deiner Aussage wird die Provision für die ganze Vertragslaufzeit im Folgemonat ausgezahlt. In Anlage 1 steht dagegen „aufgeteilt auf die abgeschlossene Vertragslaufzeit“. Lass dir die Einmalauszahlung schriftlich bestätigen.</li>
      <li>Basis Prognoseverbrauch. Spitzabrechnung bis 30.04. des Folgejahres, ±10 % Korridor abgegolten, darüber anteilige Nach- oder Rückzahlung.</li></ul>
      <p><b>Prüfpunkte, die du mit wowi klären solltest</b></p><ul>
      <li><b>Fallbeil-Effekt:</b> 1.000.000 € VoC bringt 0 € Bonus, 1.000.001 € bringt 10.000 €. Bei 1.500.001 € springt der Bonus um weitere 15.000 €. Abschlüsse kurz vor Jahresende entscheiden über fünfstellige Beträge, also Abschlussmonat und Zählweise schriftlich klären.</li>
      <li><b>Rückforderungsrisiko wächst mit der Einmalzahlung:</b> Du bekommst z. B. 4 Jahre Provision sofort, trägst aber 4 Jahre lang das Risiko von Insolvenz, Objektverkauf, Sonderkündigung und Mindermengen. Leg dir einen Teil zurück, gerade bei langen Laufzeiten.</li>
      <li><b>Steuer:</b> Eine große Einmalzahlung wird als sonstiger Bezug versteuert. Die Lohnsteuer ist im Auszahlungsmonat hoch; in Steuerklasse IV ist das korrekt, eine Fünftelregelung gibt es für Provisionen nicht.</li>
      <li><b>Nachzahlung beim Stufensprung:</b> Wann der Aufschlag von 1 % bzw. 2 % auf den bisherigen Jahres-VoC gezahlt wird, ist nicht geregelt. Das Cockpit zahlt ihn im Folgemonat des Überschreitens.</li>
      <li><b>Einseitige Änderung</b> mit 3 Monaten Frist: Solche Klauseln sind in Formulararbeitsverträgen oft unwirksam (§ 308 Nr. 4 BGB). Keine Rechtsberatung, aber ein Punkt für ein Gespräch mit einem Fachanwalt, bevor es relevant wird.</li>
      <li><b>Kinderfreibetrag 0,5 bei Steuerklasse IV:</b> Für ein gemeinsames Kind steht in IV meist 1,0 je Elternteil. Prüf deine ELStAM; es wirkt sich nur auf Kirchensteuer und Soli aus, also wenige Euro.</li>
      <li><b>Steuerklasse IV/IV</b> bei stark schwankender Provision: Prüf mit deinem Partner Faktorverfahren oder III/V, sonst holst du viel erst über die Steuererklärung zurück.</li></ul>`;
  }
  $('ovB').innerHTML = h;
}
const openOv = (t) => { ovT = t || 'abr'; renderOv(); $('ov').classList.add('on'); };
const closeOv = () => $('ov').classList.remove('on');
$('pOpen').onclick = () => openOv('abr');
document.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openOv(b.dataset.open); });
$('ovX').onclick = closeOv;
$('ov').addEventListener('click', (e) => { if (e.target.id === 'ov') closeOv(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOv(); });
$('ovTabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-t]'); if (b) { ovT = b.dataset.t; renderOv(); } });
$('ovB').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (!b) return; const id = b.dataset.del;
  const setze = (del) => { const v = PY.ver.find((x) => String(x.id) === id); if (!v) return; v.del = del; neu(v); save(); renderOv(); renderProv(); };
  setze(true); toast('Vertrag gelöscht.', () => setze(false)); });
$('ovB').addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === 'verF') { PY.ver.push(neu({ id: Date.now(), k: f.get('k').trim(), voc: +f.get('voc'), lz: +f.get('lz'), ab: f.get('ab') })); toast('Vertrag gespeichert'); }
  else { PY.start = f.get('start') || ''; PY.kist = +f.get('kist'); PY.kvz = +f.get('kvz'); PY.zkf = +f.get('zkf'); PY.kind = f.get('kind') === '1'; neu(PY); toast('Einstellungen gespeichert'); }
  save(); renderOv(); renderProv();
});

/* ---------- Handy: Tab-Leiste ---------- */
function zeige(v) {
  document.body.dataset.view = v;
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false'));
  scrollTo(0, 0);
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) zeige(b.dataset.v); });
$('taskD').value = today();
handyMQ.addEventListener('change', () => { renderPrio(); renderObj(); renderRadar(); });

/* Nach dem täglichen Update lädt eine offene Seite neu: Tab und angefangene Eingaben behalten */
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ v: document.body.dataset.view, t: $('taskIn').value, w: $('what').value, q: $('oQ').value }));
const zurueckholen = (d) => { if (!d?.v) return; zeige(d.v); $('taskIn').value = d.t || ''; $('what').value = d.w; $('oQ').value = d.q || ''; renderObj(); renderProv(); };

/* ---------- Start ---------- */
renderTasks(); renderMails(); renderPrio(); renderFunnel(); renderObj(); renderCal(); renderProv(); tick();
setInterval(tick, 1000);
const ro = new ResizeObserver(renderRadar); ro.observe($('radar'));
if (hot?.ready) hot.ready(zurueckholen); else zurueckholen(hot?.data);

cloud = wolke({
  lesen: () => zuBestand(S),
  uebernehmen: (b) => {
    if (JSON.stringify(b) === JSON.stringify(zuBestand(S))) return;
    ausBestand(S, b); merken(); renderTasks(); renderProv();
    if ($('ov').classList.contains('on') && !$('ovB').contains(document.activeElement)) renderOv();
  },
  status: (t) => { $('sync').textContent = t; },
});
