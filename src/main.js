import 'leaflet/dist/leaflet.css';
import './style.css';
import { $, $$, esc, store, hhmm, ddmm, copyText } from './util.js';
import { S, hooks } from './state.js';
import { ROLES, SECTIONS, groupsOf, seatLabel } from './data.js';
import * as db from './db.js';
import { renderCarte, destroyCarte, redrawCarte } from './carte.js';
import { renderMaMission, renderOrdreLecture, renderTemps1, destroyOrdre } from './ordre.js';
import { renderNotes } from './notes.js';

/* ======================================================================
   Écrans, thème, messages
   ====================================================================== */
const SCREENS = ['auth', 'sess', 'role', 'app'];
function show(id) { SCREENS.forEach((s) => $('#' + s).classList.toggle('hide', s !== id)); closeDrawer(); closeSheet(); scrollTo(0, 0); }

let toastT = null;
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 3500); }

let prefTimer = null;
function pushPrefs() { if (!S.user) return; clearTimeout(prefTimer); prefTimer = setTimeout(() => db.savePrefs(S.user, { mode: S.mode, taille: S.taille }), 600); }
function setMode(m, silent) {
  S.mode = m; document.documentElement.dataset.mode = m;
  $$('[data-seg=mode] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === m));
  const p = store.get('mb.prefs') || {}; p.mode = m; store.set('mb.prefs', p);
  if (!silent) { pushPrefs(); if (!$('#app').classList.contains('hide')) { if (S.tab === 'carte' && !S.view) redrawCarte(); else render(); } }
}
function setTaille(t, silent) {
  S.taille = t; document.documentElement.classList.toggle('grand', t === 'grand');
  $$('[data-seg=taille] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === t));
  const p = store.get('mb.prefs') || {}; p.taille = t; store.set('mb.prefs', p); if (!silent) pushPrefs();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-seg] button'); if (!b) return;
  const k = b.parentElement.dataset.seg; if (k === 'mode') setMode(b.dataset.v); if (k === 'taille') setTaille(b.dataset.v);
});
{ const p = store.get('mb.prefs') || {}; setMode(p.mode || 'jour', true); setTaille(p.taille || 'normal', true); }

// Décor : courbes de niveau
$$('.topo').forEach((svg) => {
  svg.setAttribute('viewBox', '0 0 400 800'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  let g = ''; for (let i = 0; i < 14; i++) { const r = 40 + i * 26; let d = ''; for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, w = r + 9 * Math.sin(t * 3 + i) + 6 * Math.cos(t * 5 - i); d += (a ? 'L' : 'M') + (250 + w * Math.cos(t)).toFixed(1) + ' ' + (330 + w * 0.8 * Math.sin(t)).toFixed(1); } g += `<path d="${d}Z"/>`; }
  svg.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="1.2">${g}</g>`;
});

/* ======================================================================
   1. Connexion
   ====================================================================== */
let authMode = 'in';
$('#pwT').onclick = () => { const i = $('#upw'); const v = i.type === 'password'; i.type = v ? 'text' : 'password'; $('#pwT').textContent = v ? 'Masquer' : 'Voir'; };
$$('[data-auth] button').forEach((b) => { b.onclick = () => {
  authMode = b.dataset.a; $$('[data-auth] button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const up = authMode === 'up'; $('#upOnly').classList.toggle('hide', !up); $('#uidHint').classList.toggle('hide', !up);
  $('#authT').textContent = up ? 'Créer un compte' : 'Connexion'; $('#loginBtn').textContent = up ? 'Créer le compte' : 'Se connecter';
  $('#upw').autocomplete = up ? 'new-password' : 'current-password'; $('#loginMsg').textContent = '';
}; });
async function doLogin() {
  const id = $('#uid').value.trim().toLowerCase(), pw = $('#upw').value, msg = $('#loginMsg'), btn = $('#loginBtn');
  msg.textContent = '';
  if (!id || !pw) { msg.textContent = 'Saisissez votre identifiant et votre mot de passe.'; return; }
  if (id.includes('@')) { msg.textContent = "L'identifiant n'est pas une adresse mail."; return; }
  if (!db.sb) { msg.textContent = 'Configuration du serveur manquante (Supabase).'; return; }
  if (authMode === 'up') {
    if (!db.ID_RE.test(id)) { msg.textContent = 'Identifiant invalide : 3 à 30 caractères, lettres minuscules sans accent, chiffres, point ou tiret.'; return; }
    if (pw.length < 8) { msg.textContent = 'Mot de passe trop court (8 caractères minimum).'; return; }
    if (pw !== $('#upw2').value) { msg.textContent = 'Les deux mots de passe ne correspondent pas.'; return; }
  }
  btn.disabled = true; btn.textContent = authMode === 'up' ? 'Création…' : 'Connexion…';
  try {
    const user = authMode === 'up' ? await db.signUp(id, pw) : await db.signIn(id, pw);
    $('#upw').value = ''; $('#upw2').value = '';
    await afterLogin(user, true);
  } catch (e) { msg.textContent = e.message || 'Erreur inattendue.'; }
  finally { btn.disabled = false; btn.textContent = authMode === 'up' ? 'Créer le compte' : 'Se connecter'; }
}
$('#loginBtn').addEventListener('click', doLogin);
['#uid', '#upw', '#upw2'].forEach((s) => $(s).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLogin(); } }));

async function afterLogin(user, fromLogin) {
  S.user = user.id; S.profile = await db.loadProfile(user);
  if (fromLogin) pushPrefs(); else if (S.profile.mode) { setMode(S.profile.mode, true); setTaille(S.profile.taille || 'normal', true); }
  const last = store.get('mb.last.' + S.user);
  if (last) {
    try { const r = (await db.mySessions()).find((x) => x.code === last.code); if (r) { await enterSession(r); return; } } catch (e) { /* on passe à l'écran session */ }
  }
  showSessionScreen();
}
async function logout() {
  await flush(); try { await db.signOut(); } catch (e) { /* ignoré */ }
  stopClock(); destroyCarte(); destroyOrdre();
  Object.assign(S, { user: null, profile: null, sess: null, mission: null, data: {}, els: [], zone: null, notes: [], view: null });
  show('auth');
}

/* ======================================================================
   2. Code mission
   ====================================================================== */
const fmtCode = (v) => { const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); return c.length > 3 ? c.slice(0, 3) + '-' + c.slice(3) : c; };
const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5));

function showSessionScreen(prefill = '', msg = '') {
  show('sess');
  const c = $('#sessCard');
  c.innerHTML = `<p class="eyebrow">Session mission</p>
    <h1>Entrer un code</h1>
    <p class="lead">Chaque mission de l'unité est une session identifiée par un code, valable 30 jours.</p>
    <label class="f" for="codeIn">Code mission</label>
    <div class="coderow"><input class="in code" id="codeIn" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="7" placeholder="ABC-123" value="${esc(prefill)}"><button class="btn" id="codeGo">Continuer</button></div>
    <div class="msg" id="sessMsg" role="alert">${esc(msg)}</div>
    <div class="or"><span>ou</span></div>
    <button class="btn ghost w" id="newCode">Créer un nouveau code</button>
    <div id="newBox" class="newbox hide"></div>
    <div id="mine"></div>
    <button class="linkbtn" id="sessLogout">Se déconnecter</button>`;
  const inp = $('#codeIn');
  inp.addEventListener('input', () => { inp.value = fmtCode(inp.value); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goCode(); } });
  $('#codeGo').onclick = goCode;
  $('#sessLogout').onclick = logout;
  $('#newCode').onclick = async () => {
    const b = $('#newCode'); b.disabled = true; b.textContent = 'Création…';
    try {
      const code = await db.createSession();
      const box = $('#newBox'); box.classList.remove('hide');
      box.innerHTML = `<p class="eyebrow">Nouveau code</p><p class="bigcode" id="nc">${esc(code)}</p>
        <p class="note">Transmettez ce code aux chefs de l'unité. Valable 30 jours.</p>
        <div class="tools"><button class="btn ghost sm" id="ncCopy">Copier</button><button class="btn sm" id="ncUse">Entrer ce code</button></div>`;
      $('#ncCopy').onclick = () => copyText(code).then(() => toast('Code copié.'), () => toast('Copie impossible.', true));
      $('#ncUse').onclick = () => { inp.value = code; goCode(); };
      b.classList.add('hide');
    } catch (e) { $('#sessMsg').textContent = e.message; b.disabled = false; b.textContent = 'Créer un nouveau code'; }
  };
  loadMine();
  if (!prefill) setTimeout(() => inp.focus(), 50);
}
async function loadMine() {
  let list = []; try { list = await db.mySessions(); } catch (e) { return; }
  if (!list.length || !$('#mine')) return;
  $('#mine').innerHTML = `<p class="eyebrow mt">Mes sessions en cours</p><ul class="slist">${list.map((r, i) => `<li><button data-i="${i}">
      <span class="mono">${esc(r.code)}</span><span>${esc(seatLabel(r.seat))}</span><span class="dim">${daysLeft(r.expires_at)} j</span></button></li>`).join('')}</ul>`;
  $('#mine').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) enterSession(list[+b.dataset.i]); };
}
async function goCode() {
  const code = fmtCode($('#codeIn').value), msg = $('#sessMsg');
  if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(code)) { msg.textContent = 'Le code compte 6 caractères (ex. ABC-123).'; return; }
  const b = $('#codeGo'); b.disabled = true;
  try { const info = await db.sessionInfo(code); showRoleScreen(info); }
  catch (e) { msg.textContent = e.message; }
  finally { b.disabled = false; }
}

/* ======================================================================
   3. Choix du rôle
   ====================================================================== */
function showRoleScreen(info, inSession = false) {
  show('role');
  const taken = new Set(info.taken || []);
  const cur = { role: null, section: null, groupe: null };
  if (info.my_seat) {
    const [r, n] = info.my_seat.split('-'); cur.role = r;
    if (r === 'CDS') cur.section = +n; if (r === 'CDG') { cur.groupe = +n; cur.section = Math.floor(+n / 10) * 10; }
  }
  const c = $('#roleCard');
  const draw = () => {
    const secFull = (s) => taken.has('CDS-' + s);
    const grpFull = (g) => taken.has('CDG-' + g);
    c.innerHTML = `<p class="eyebrow">Session <span class="mono">${esc(info.code)}</span> · expire le ${ddmm(new Date(info.expires_at))}</p>
      <h1>${inSession ? 'Changer de rôle' : 'Votre rôle'}</h1>
      ${info.my_seat ? `<p class="note">Place actuelle : <b>${esc(seatLabel(info.my_seat, true))}</b>. Les missions déjà rédigées restent attachées à cette place et la libérer la rend disponible pour un autre chef.</p>` : ''}
      <div class="roles">${['CDU', 'CDS', 'CDG'].map((r) => { const full = r === 'CDU' && taken.has('CDU');
        return `<button class="rolec" data-r="${r}" aria-pressed="${cur.role === r}" ${full ? 'disabled' : ''}><b>${r}</b><span>${esc(ROLES[r])}</span>${full ? '<em>occupé</em>' : ''}</button>`; }).join('')}</div>
      ${cur.role === 'CDS' || cur.role === 'CDG' ? `<label class="f">${cur.role === 'CDS' ? 'Votre section' : 'Section de votre groupe'}</label>
        <div class="seg four" data-pick="section">${SECTIONS.map((s) => `<button data-v="${s}" aria-pressed="${cur.section === s}" ${cur.role === 'CDS' && secFull(s) ? 'disabled' : ''}>${s}</button>`).join('')}</div>` : ''}
      ${cur.role === 'CDG' && cur.section ? `<label class="f">Votre groupe</label>
        <div class="seg four" data-pick="groupe">${groupsOf(cur.section).map((g) => `<button data-v="${g}" aria-pressed="${cur.groupe === g}" ${grpFull(g) ? 'disabled' : ''}>${g}</button>`).join('')}</div>` : ''}
      <p class="note">${taken.size ? 'Les places grisées sont déjà prises dans cette session.' : ''}</p>
      <button class="btn w mt" id="joinGo" ${ready() ? '' : 'disabled'}>Entrer dans la session</button>
      <div class="msg" id="roleMsg" role="alert"></div>
      <button class="linkbtn" id="roleBack">${inSession ? 'Annuler, revenir à la session' : 'Changer de code'}</button>`;
    $$('.rolec', c).forEach((b) => { b.onclick = () => { cur.role = b.dataset.r; cur.section = null; cur.groupe = null; draw(); }; });
    $$('[data-pick] button', c).forEach((b) => { b.onclick = () => { const k = b.parentElement.dataset.pick; cur[k] = +b.dataset.v; if (k === 'section') cur.groupe = null; draw(); }; });
    $('#roleBack').onclick = () => { if (inSession && S.sess) { show('app'); render(); } else showSessionScreen(info.code); };
    $('#joinGo').onclick = async () => {
      const btn = $('#joinGo'); btn.disabled = true; btn.textContent = 'Connexion à la session…';
      try {
        const r = await db.joinSession(info.code, cur.role, cur.section, cur.groupe);
        const changed = inSession && info.my_seat && info.my_seat !== r.seat;
        await enterSession(r); if (changed) toast(`Rôle modifié : ${seatLabel(r.seat, true)}.`);
      }
      catch (e) { $('#roleMsg').textContent = e.message; btn.disabled = false; btn.textContent = 'Entrer dans la session'; }
    };
  };
  const ready = () => cur.role === 'CDU' || (cur.role === 'CDS' && cur.section) || (cur.role === 'CDG' && cur.groupe);
  draw();
}

/* ======================================================================
   4. Session : missions, enregistrement
   ====================================================================== */
const curKey = () => `mb.cur.${S.user}.${S.sess.session_id}`;
function loadMission(row) {
  S.mission = row; S.data = row.data || {}; S.els = row.els || []; S.zone = row.zone || null; S.notes = row.notes || [];
  S.step = store.get('mb.step.' + row.id) ?? 0; S.editing = false; saveState = 'saved'; lastSaved = row.updated_at ? new Date(row.updated_at) : null;
  store.set(curKey(), row.id);
}
async function enterSession(r) {
  S.sess = r; store.set('mb.last.' + S.user, { code: r.code });
  Object.assign(S, { mission: null, data: {}, els: [], zone: null, notes: [], view: null, tab: 'mission', editing: false });
  if (r.role === 'CDG' || r.role === 'CDS') {
    let row = null; const curId = store.get(curKey());
    try {
      if (curId) { row = await db.getMission(curId); if (row && row.author !== S.user) row = null; }
      if (!row) { const mine = (await db.listMissions(r.session_id)).filter((x) => x.author === S.user); if (mine.length) row = await db.getMission(mine[mine.length - 1].id); }
    } catch (e) { toast(e.message, true); }
    if (row) loadMission(row);
  }
  show('app'); render(); startClock();
}
async function changeRole() {
  await flush(); closeDrawer(); closeSheet();
  try { showRoleScreen(await db.sessionInfo(S.sess.code), true); } catch (e) { toast(e.message, true); }
}
function leaveSession() { flush(); stopClock(); destroyCarte(); destroyOrdre(); store.del('mb.last.' + S.user); const code = S.sess?.code || ''; S.sess = null; showSessionScreen('', ''); if (code) toast(`Session ${code} quittée. Vous pourrez y revenir avec son code.`); }

let saveTimer = null, saveState = 'idle', lastSaved = null;
hooks.save = () => { if (!S.mission) return; saveState = 'pending'; drawStrip(); clearTimeout(saveTimer); saveTimer = setTimeout(flush, 1000); };
hooks.saveStep = () => { if (S.mission) store.set('mb.step.' + S.mission.id, S.step); };
const patchOf = () => ({ data: S.data, els: S.els, zone: S.zone, notes: S.notes, verbe: S.data.mission || null });
async function flush() {
  clearTimeout(saveTimer); if (!S.mission || saveState !== 'pending') return;
  const m = S.mission, patch = patchOf(); saveState = 'saving'; drawStrip();
  try { await db.updateMission(m.id, patch); Object.assign(m, patch); saveState = saveTimer && saveState === 'pending' ? 'pending' : 'saved'; lastSaved = new Date(); }
  catch (e) { saveState = 'error'; toast(e.message, true); }
  drawStrip();
}
hooks.enregistrer = async () => {
  if (!S.mission) return; clearTimeout(saveTimer);
  const patch = { ...patchOf(), statut: 'enregistree', saved_at: new Date().toISOString() };
  saveState = 'saving'; drawStrip();
  try {
    await db.updateMission(S.mission.id, patch); Object.assign(S.mission, patch); saveState = 'saved'; lastSaved = new Date(); S.editing = false;
    toast(`Mission ${S.mission.numero} enregistrée : visible des chefs autorisés.`); go('mission');
  } catch (e) { saveState = 'error'; drawStrip(); toast(e.message, true); }
};
hooks.newMission = async () => {
  await flush();
  try { const row = await db.createMission(S.sess.session_id); loadMission(row); S.step = 0; hooks.saveStep(); go('mission'); toast(`Mission ${row.numero} créée.`); }
  catch (e) { toast(e.message, true); }
};
hooks.go = (t) => go(t);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
window.addEventListener('pagehide', () => flush());

/* ---------- Bandeau d'état ---------- */
let clockT = null;
function startClock() { stopClock(); drawStrip(); clockT = setInterval(drawStrip, 20000); }
function stopClock() { clearInterval(clockT); clockT = null; }
function drawStrip() {
  const s = $('#strip'); if (!s || !S.sess) return;
  const m = S.mission, enr = m && m.statut === 'enregistree';
  const st = !m ? '' : saveState === 'pending' ? 'Modifications…' : saveState === 'saving' ? 'Enregistrement…'
    : saveState === 'error' ? '<button class="retry" id="retry">Non enregistré · réessayer</button>'
      : `${enr ? 'Enregistrée' : 'Brouillon'}${lastSaved ? ' · ' + hhmm(lastSaved) : ''}`;
  s.innerHTML = `<span class="mono">${esc(S.sess.code)}</span><span>${esc(seatLabel(S.sess.seat))}</span>${m ? `<span>Mission ${m.numero}</span>` : ''}<span class="st${saveState === 'error' ? ' err' : ''}">${st}</span><time class="mono">${hhmm()}</time>`;
  const r = $('#retry'); if (r) r.onclick = () => { saveState = 'pending'; flush(); };
}

/* ======================================================================
   5. Onglets et vues
   ====================================================================== */
$$('.tabs [role=tab]').forEach((b) => { b.onclick = () => go(b.dataset.tab); });
function go(tab) { flush(); S.view = null; S.tab = tab; render(); scrollTo(0, 0); }

function render() {
  if (!S.sess) return;
  destroyCarte(); destroyOrdre();
  $$('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', !S.view && b.dataset.tab === S.tab));
  drawStrip();
  const v = $('#view');
  if (S.view?.type === 'backlog') { renderBacklog(v); return; }
  if (S.view?.type === 'ordre') { renderOrdre(v, S.view.id); return; }
  if (S.view?.type === 't1') { renderT1View(v, S.view.id); return; }
  const role = S.sess.role;
  if (role === 'CDU') { renderAttente(v, role); return; }
  if (role === 'CDG' && S.tab === 'carte') { renderCarteSection(v); return; }
  if (!S.mission) {
    v.innerHTML = `<div class="step empty"><p class="eyebrow">${esc(seatLabel(S.sess.seat, true))}</p><h2>Aucune mission en cours</h2>
      <p class="lead">Créez le premier ordre de votre ${role === 'CDS' ? 'section (OPO)' : 'groupe (SMEPP)'} dans cette session, ou reprenez-en un depuis le backlog.</p>
      <div class="tools"><button class="btn" id="eNew">Nouvelle mission</button><button class="btn ghost" id="eBack">Backlog</button></div></div>`;
    $('#eNew').onclick = hooks.newMission; $('#eBack').onclick = () => openView({ type: 'backlog' });
    return;
  }
  if (S.tab === 'carte') renderCarte(v); else if (S.tab === 'note') renderNotes(v); else renderMaMission(v);
}
function renderAttente(v, role) {
  const txt = {
    mission: [`Cadre d'ordre OPO ${role}`, `La rédaction de l'ordre du ${role} arrive en V4.`],
    carte: [`Carte du ${role}`, `La carte du ${role} arrive avec son cadre d'ordre (V4).`],
    note: ['Notes', `Les notes sont rattachées à un ordre : disponibles pour le ${role} en V4.`],
  }[S.tab];
  v.innerHTML = `<div class="step empty"><p class="eyebrow">${esc(seatLabel(S.sess.seat, true))}</p><h2>${esc(txt[0])}</h2>
    <p class="lead">${esc(txt[1])}</p><p>En attendant, consultez les ordres que vous êtes autorisé à voir.</p>
    <div class="tools"><button class="btn" id="aOrd">Voir les ordres</button></div></div>`;
  $('#aOrd').onclick = () => openDrawer(true);
}
function openView(view) { flush(); S.view = view; closeDrawer(); render(); scrollTo(0, 0); }

/* ---------- Temps 1 de la section (CDG) ---------- */
let t1Cache = null;
async function loadT1() { try { t1Cache = await db.temps1Section(S.sess.session_id); } catch (e) { t1Cache = []; toast(e.message, true); } return t1Cache; }
async function renderCarteSection(v) {
  v.innerHTML = '<div class="step"><p class="note"><span class="spin"></span>Chargement de la carte de la section…</p></div>';
  const list = await loadT1();
  if (S.view || S.tab !== 'carte') return;
  if (!list.length) {
    v.innerHTML = `<div class="step empty"><p class="eyebrow">Section ${S.sess.section} · Temps 1</p><h2>Carte de la section</h2>
      <p class="lead">Votre chef de section n'a pas encore enregistré son OPO dans cette session. Sa carte du temps 1 s'affichera ici.</p></div>`;
    return;
  }
  const pick = (i) => {
    renderTemps1(v, list[i], null);
    if (list.length > 1) {
      const bar = document.createElement('div'); bar.className = 'chipsel';
      bar.innerHTML = list.map((t, j) => `<button class="btn ghost sm" aria-pressed="${j === i}" data-j="${j}">Mission ${t.numero}</button>`).join('');
      bar.onclick = (e) => { const b = e.target.closest('[data-j]'); if (b) pick(+b.dataset.j); };
      v.querySelector('.fiche').prepend(bar);
    }
  };
  pick(0);
}
async function renderT1View(v, id) {
  v.innerHTML = '<div class="step"><p class="note"><span class="spin"></span>Chargement…</p></div>';
  const t = (await loadT1()).find((x) => x.id === id);
  if (S.view?.id !== id) return;
  if (!t) { v.innerHTML = '<div class="step"><p class="msg">Extrait introuvable ou non consultable.</p></div>'; return; }
  renderTemps1(v, t, () => { S.view = null; render(); });
}

async function renderOrdre(v, id) {
  v.innerHTML = '<div class="step"><p class="note"><span class="spin"></span>Chargement de l\'ordre…</p></div>';
  try {
    const row = await db.getMission(id);
    if (!row) { v.innerHTML = '<div class="step"><p class="msg">Ordre introuvable ou non consultable.</p></div>'; return; }
    if (S.view?.id !== id) return;
    renderOrdreLecture(v, row, () => { S.view = null; render(); });
  } catch (e) { v.innerHTML = `<div class="step"><p class="msg">${esc(e.message)}</p></div>`; }
}

/* ---------- Règles de consultation (V2) ---------- */
function regle() {
  const { role, section } = S.sess;
  if (role === 'CDU') return 'Tous les ordres enregistrés de la session.';
  if (role === 'CDS') return `Ordres des groupes de la section ${section} et des autres chefs de section.`;
  return `Temps 1 de votre chef de section et ordres des autres groupes de la section ${section}.`;
}
const groupBySeat = (rows) => { const g = {}; rows.forEach((r) => { (g[r.seat] = g[r.seat] || []).push(r); }); return Object.entries(g); };

async function renderBacklog(v) {
  v.innerHTML = '<div class="step"><p class="note"><span class="spin"></span>Chargement du backlog…</p></div>';
  let rows = [];
  try { rows = await db.listMissions(S.sess.session_id); } catch (e) { v.innerHTML = `<div class="step"><p class="msg">${esc(e.message)}</p></div>`; return; }
  if (S.view?.type !== 'backlog') return;
  const mine = rows.filter((r) => r.author === S.user), others = rows.filter((r) => r.author !== S.user);
  const t1 = S.sess.role === 'CDG' ? await loadT1() : [];
  if (S.view?.type !== 'backlog') return;
  const row = (r, own) => `<li><div><b>Mission ${r.numero}</b> · ${esc(r.verbe || 'sans verbe')}
      <span class="badge ${r.statut}">${r.statut === 'enregistree' ? 'Enregistrée' : 'Brouillon'}</span>
      <small class="dim">mise à jour ${ddmm(new Date(r.updated_at))} ${hhmm(new Date(r.updated_at))}</small></div>
      <button class="btn ghost sm" data-${own ? 'take' : 'see'}="${r.id}">${own ? (S.mission?.id === r.id ? 'En cours' : 'Reprendre') : 'Consulter'}</button></li>`;
  v.innerHTML = `<div class="step">
    <p class="eyebrow">Session <span class="mono">${esc(S.sess.code)}</span></p><h2>Backlog</h2>
    <p class="lead">Missions de la session que vous pouvez consulter. ${esc(regle())}</p>
    ${t1.length ? `<h3 class="bh">Section ${S.sess.section} · Temps 1</h3><ul class="blist">${t1.map((t) => `<li><div><b>Mission ${t.numero}</b> · ${esc(t.data?.mission || 'sans verbe')}<small class="dim">extrait de l'OPO du chef de section</small></div><button class="btn ghost sm" data-t1="${t.id}">Consulter</button></li>`).join('')}</ul>` : ''}
    ${S.sess.role !== 'CDU' ? `<div class="tools"><button class="btn" id="bNew">Nouvelle mission</button></div>
      <h3 class="bh">Mes missions</h3><ul class="blist">${mine.length ? mine.map((r) => row(r, true)).join('') : '<li class="empty-li">Aucune mission.</li>'}</ul>` : ''}
    ${groupBySeat(others).map(([seat, rs]) => `<h3 class="bh">${esc(seatLabel(seat, true))}</h3><ul class="blist">${rs.map((r) => row(r, false)).join('')}</ul>`).join('')}
    ${!others.length && !t1.length ? '<p class="note">Aucun ordre d\'un autre chef n\'est consultable pour l\'instant.</p>' : ''}
  </div>`;
  const bn = $('#bNew'); if (bn) bn.onclick = hooks.newMission;
  v.onclick = async (e) => {
    const t = e.target.closest('[data-take]'), s = e.target.closest('[data-see]'), t1b = e.target.closest('[data-t1]');
    if (t1b) { openView({ type: 't1', id: t1b.dataset.t1 }); return; }
    if (t) { if (S.mission?.id !== t.dataset.take) { await flush(); try { loadMission(await db.getMission(t.dataset.take)); } catch (x) { toast(x.message, true); return; } } go('mission'); }
    if (s) openView({ type: 'ordre', id: s.dataset.see });
  };
}

/* ======================================================================
   Menu ☰
   ====================================================================== */
function closeDrawer() { $('#drawer').classList.add('hide'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }
async function openDrawer(expand) {
  const d = $('#drawer'); d.classList.remove('hide'); $('#menuBtn').setAttribute('aria-expanded', 'true');
  const s = S.sess;
  $('#dbody').innerHTML = `<div class="dhead">
      <button class="ico close" id="dClose" aria-label="Fermer le menu">✕</button>
      <p class="eyebrow">Session</p>
      <div class="dcode"><span class="bigcode">${esc(s.code)}</span><button class="btn ghost sm" id="dCopy">Copier</button></div>
      <p class="dim">${esc(seatLabel(s.seat, true))} · expire le ${ddmm(new Date(s.expires_at))}</p>
    </div>
    <nav class="dnav">
      <button class="ditem" id="dOrd" aria-expanded="${!!expand}">Les ordres<span class="chev">›</span></button>
      <div class="dsub ${expand ? '' : 'hide'}" id="dSub"><p class="note"><span class="spin"></span>Chargement…</p></div>
      <button class="ditem" id="dBack">Backlog</button>
      ${s.role !== 'CDU' ? '<button class="ditem" id="dNew">Nouvelle mission</button>' : ''}
      <button class="ditem" id="dRole">Changer de rôle</button>
      <button class="ditem" id="dSess">Changer de session</button>
    </nav>`;
  $('#dClose').onclick = closeDrawer;
  $('#dCopy').onclick = () => copyText(s.code).then(() => toast('Code copié.'), () => toast('Copie impossible.', true));
  $('#dOrd').onclick = () => { const sub = $('#dSub'), open = sub.classList.toggle('hide'); $('#dOrd').setAttribute('aria-expanded', String(!open)); };
  $('#dBack').onclick = () => openView({ type: 'backlog' });
  const dn = $('#dNew'); if (dn) dn.onclick = () => { closeDrawer(); hooks.newMission(); };
  $('#dSess').onclick = () => { closeDrawer(); leaveSession(); };
  $('#dRole').onclick = changeRole;
  try {
    const rows = (await db.listMissions(s.session_id)).filter((r) => r.author !== S.user && r.statut === 'enregistree');
    const t1 = s.role === 'CDG' ? await loadT1() : [];
    const sub = $('#dSub'); if (!sub) return;
    sub.innerHTML = `<p class="note">${esc(regle())}</p>`
      + (t1.length ? `<p class="dgrp">Section ${s.section} · Temps 1</p>${t1.map((t) => `<button class="dlink" data-t1="${t.id}">Mission ${t.numero} · ${esc(t.data?.mission || 'sans verbe')}</button>`).join('')}` : '')
      + (rows.length
      ? groupBySeat(rows).map(([seat, rs]) => `<p class="dgrp">${esc(seatLabel(seat, true))}</p>${rs.map((r) => `<button class="dlink" data-id="${r.id}">Mission ${r.numero} · ${esc(r.verbe || 'sans verbe')}</button>`).join('')}`).join('')
      : (t1.length ? '' : '<p class="note">Aucun ordre consultable pour l\'instant.</p>'));
    sub.onclick = (e) => { const b = e.target.closest('[data-id]'), c = e.target.closest('[data-t1]'); if (b) openView({ type: 'ordre', id: b.dataset.id }); if (c) openView({ type: 't1', id: c.dataset.t1 }); };
  } catch (e) { const sub = $('#dSub'); if (sub) sub.innerHTML = `<p class="msg">${esc(e.message)}</p>`; }
}
$('#menuBtn').onclick = () => ($('#drawer').classList.contains('hide') ? openDrawer(false) : closeDrawer());
$('#drawer').addEventListener('click', (e) => { if (e.target.id === 'drawer') closeDrawer(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeSheet(); } });

/* ---------- Réglages ⚙ ---------- */
function openSheet() { $('#sheetSess').textContent = S.sess ? `${S.sess.code} · ${seatLabel(S.sess.seat, true)}` : '—'; $('#sheet').classList.remove('hide'); }
function closeSheet() { $('#sheet').classList.add('hide'); }
$('#gearBtn').onclick = openSheet; $('#closeSheet').onclick = closeSheet; $('#logout').onclick = () => { closeSheet(); logout(); };
$('#changeSess').onclick = () => { closeSheet(); leaveSession(); };
$('#changeRole').onclick = changeRole;
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });

/* ======================================================================
   Démarrage
   ====================================================================== */
(async () => {
  let u = null; try { u = await db.currentUser(); } catch (e) { /* hors ligne */ }
  if (u) { try { await afterLogin(u, false); } catch (e) { show('auth'); } } else show('auth');
  $('#boot').remove();
})();
