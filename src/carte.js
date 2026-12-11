import L from 'leaflet';
import { $, $$, esc, norm } from './util.js';
import { S, hooks } from './state.js';
import { GAZ, CENTER, SECTIONS, groupsOf } from './data.js';
import { probeIGN, isIGN, ignPlan, ignOrtho, buildTerrain } from './terrain.js';
import { layerFor, elName, bearing, dest } from './symbols.js';

/* ======================================================================
   Onglet « Carte » : zone de manœuvre, placement guidé, outils libres
   ====================================================================== */
let map = null, elLayer = null, tmpLayer = null, tool = null, tmpPts = [], phase = 'zone', G = null;
const save = () => hooks.save();

export function destroyCarte() { G = null; tool = null; tmpPts = []; if (map) { map.remove(); map = null; } }
export function redrawCarte() { if (map) drawEls(); }

export function renderCarte(root) {
  root.innerHTML = `<div class="mapwrap">
    <div class="mapbar"><input class="in" id="sq" placeholder="Rechercher un lieu (commune, lieu-dit…)" autocomplete="off"><button class="btn" id="sgo">Chercher</button></div>
    <ul class="results hide" id="sres"></ul>
    <div class="status" id="mstat" role="status"></div>
    <div class="guide hide" id="guide" aria-live="polite">
      <div class="gstep" id="gstep"></div><div class="gq" id="gq"></div>
      <div class="gact"><input class="in hide" id="glbl" placeholder="Désignation"><button class="btn ghost hide" id="gundo">Annuler le point</button><button class="btn ghost hide" id="gskip">Passer</button><button class="btn hide" id="gend">Terminer la ligne</button><button class="btn ghost" id="gstop">Arrêter</button></div>
    </div>
    <div id="map" class="map"></div>
    <div class="mrow hide" id="mrow"><button class="btn ghost" id="mguide">Placement guidé</button><button class="btn ghost" id="mtools" aria-pressed="false">Outils libres</button></div>
    <div id="manual" class="hide">
      <div class="pal" id="pal"></div>
      <div class="palrow"><input class="in" id="plbl" placeholder="Désignation"><button class="btn hide" id="pend">Terminer</button></div>
      <p class="note pad" id="phint"></p>
    </div>
    <ul class="els" id="els"></ul>
  </div>
  <div class="nav" id="mnav"></div>`;
  $('#sgo').onclick = search;
  $('#sq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
  initMap();
}

async function initMap() {
  destroyCarte();
  map = L.map('map', { zoomControl: true, attributionControl: true, maxZoom: 18 });
  elLayer = L.layerGroup().addTo(map); tmpLayer = L.layerGroup().addTo(map);
  setStatus('<span class="spin"></span>Chargement du fond de carte…');
  const ok = await probeIGN();
  if (!map) return;
  if (ok) { const plan = ignPlan().addTo(map); L.control.layers({ 'Plan IGN': plan, 'Photographies aériennes': ignOrtho() }, null, { position: 'topright' }).addTo(map); }
  else buildTerrain(map).addTo(map);
  if (S.zone) map.fitBounds(S.zone); else if (ok) map.setView([46.6, 2.4], 6); else map.setView(CENTER, 14);
  map.on('click', onMapClick);
  setTimeout(() => map && map.invalidateSize(), 50);
  drawEls();
  phase = S.zone ? 'manoeuvre' : 'zone'; setPhase();
  if (!ok) setStatus("Fond IGN inaccessible : carte d'exercice fictive affichée. " + (S.zone ? '' : 'Cadrez la zone de manœuvre puis validez.'));
  else if (!S.zone) setStatus('Cherchez la zone de manœuvre, cadrez-la (zoom), puis validez.');
  else setStatus(S.els.length ? 'Manœuvre chargée. « Placement guidé » la redessine, « Outils libres » la complète.' : 'Zone validée. Lancez le placement guidé.');
}
function setStatus(h, cl) { const s = $('#mstat'); if (!s) return; s.className = 'status' + (cl ? ' ' + cl : ''); s.innerHTML = h; }
function setPhase() {
  const nav = $('#mnav'); if (!nav) return;
  if (phase === 'zone') {
    $('#manual').classList.add('hide'); $('#mrow').classList.add('hide'); stopGuide();
    nav.innerHTML = '<button class="btn" id="mval">Valider la zone</button>';
    $('#mval').onclick = validateZone;
  } else {
    nav.innerHTML = '<button class="btn ghost" id="mzone">Modifier la zone</button><button class="btn" id="msave">Enregistrer la mission</button>';
    $('#mrow').classList.remove('hide');
    $('#mzone').onclick = () => { stopGuide(); phase = 'zone'; setPhase(); setStatus('Recadrez la zone puis validez.'); };
    $('#mguide').onclick = () => startGuide();
    $('#msave').onclick = () => { stopGuide(); closeManual(); hooks.enregistrer(); };
    $('#mtools').onclick = () => { const on = $('#manual').classList.contains('hide'); stopGuide(); if (on) openManual(); else closeManual(); };
  }
}
function validateZone() {
  const b = map.getBounds(); S.zone = [[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]]; save();
  phase = 'manoeuvre'; setPhase();
  if (!S.els.length) startGuide(); else setStatus('Zone validée. La manœuvre existante est conservée.', 'ok');
}

async function search() {
  const q = $('#sq').value.trim(), ul = $('#sres'); if (!q) return; let res = [], note = '';
  if (isIGN()) {
    try {
      const r = await fetch('https://data.geopf.fr/geocodage/search?limit=6&q=' + encodeURIComponent(q)); const j = await r.json();
      res = (j.features || []).map((f) => ({ n: f.properties.label, c: [f.geometry.coordinates[1], f.geometry.coordinates[0]], z: f.properties.type === 'municipality' ? 14 : 16 }));
    } catch (e) { note = 'Recherche IGN indisponible, lieux du terrain fictif proposés.'; }
  }
  if (!isIGN() || note) { const v = norm(q); res = GAZ.filter((g) => norm(g.n).includes(v)).map((g) => ({ n: g.n, c: g.c, z: 15 })); }
  ul.classList.remove('hide');
  ul.innerHTML = (note ? `<li class="note">${esc(note)}</li>` : '') + (res.length ? res.map((r, i) => `<li data-i="${i}">${esc(r.n)}</li>`).join('') : '<li class="note">Aucun résultat.</li>');
  ul.onclick = (e) => { const li = e.target.closest('li[data-i]'); if (!li) return; const r = res[+li.dataset.i]; map.setView(r.c, r.z); ul.classList.add('hide'); };
}

function drawEls() {
  if (!elLayer) return; elLayer.clearLayers();
  S.els.forEach((e) => { try { elLayer.addLayer(layerFor(e)); } catch (x) { /* élément invalide ignoré */ } });
  const ul = $('#els'); if (!ul) return;
  ul.innerHTML = S.els.map((e, i) => `<li><span>${esc(elName(e))}${e.src === 'guide' ? ' <em>guidé</em>' : ''}</span><button data-del="${i}" aria-label="Supprimer">✕</button></li>`).join('');
  ul.onclick = (ev) => { const b = ev.target.closest('[data-del]'); if (!b) return; S.els.splice(+b.dataset.del, 1); save(); drawEls(); };
}

/* ---------- Outils libres ---------- */
const TOOLS = [['gr', 'Groupe ami', 'Gr 11'], ['sec', 'Section amie', 'S 20'], ['cds', 'Chef de section', ''], ['eq', 'Équipe / renfort', 'Eryx'], ['eni', 'ENI', 'ENI'], ['obj', 'Objectif', '1'], ['sect', 'Secteur', 'Secteur'], ['axe', 'Axe', 'Axe'], ['lim', 'Limite', 'Limite'], ['lima', 'Lima', 'Rouge'], ['fus', 'Fuseau ami', 'Gr 12'], ['pt', 'Point', 'EVASAN']];
const HINT = { sect: 'Touchez la position, puis un point dans la direction surveillée.', axe: 'Touchez les points successifs, puis « Terminer ».', lim: 'Touchez les points successifs, puis « Terminer ».', lima: 'Touchez les points successifs de la ligne, puis « Terminer ».', fus: "Touchez les sommets du fuseau de l'unité amie (3 points minimum), nommez-la, puis « Terminer »." };
function closeManual() { const m = $('#manual'); if (!m) return; m.classList.add('hide'); $('#mtools').setAttribute('aria-pressed', 'false'); tool = null; tmpPts = []; tmpLayer && tmpLayer.clearLayers(); $('#map').classList.remove('pick'); }
function openManual() {
  $('#manual').classList.remove('hide'); $('#mtools').setAttribute('aria-pressed', 'true'); const pal = $('#pal');
  pal.innerHTML = TOOLS.map((t) => `<button data-t="${t[0]}" aria-pressed="${tool === t[0]}">${esc(t[1])}</button>`).join('');
  pal.onclick = (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return; tool = tool === b.dataset.t ? null : b.dataset.t; tmpPts = []; tmpLayer.clearLayers();
    const t = TOOLS.find((x) => x[0] === tool); $('#plbl').value = t ? t[2] : ''; $$('#pal button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.t === tool));
    $('#pend').classList.toggle('hide', !['axe', 'lim', 'lima', 'fus'].includes(tool));
    $('#phint').textContent = tool ? (HINT[tool] || "Touchez la carte pour placer l'élément.") : 'Choisissez un élément à placer.';
    $('#map').classList.toggle('pick', !!tool);
  };
  $('#pend').onclick = finishLine; if (!tool) $('#phint').textContent = 'Choisissez un élément, puis touchez la carte.';
}
function onMapClick(ev) {
  if (phase !== 'manoeuvre') return; if (G) { guideClick(ev); return; } if (!tool) return;
  const c = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)], lb = $('#plbl').value.trim(); let e = null;
  if (tool === 'eq') e = { kind: 'unit', side: 'ami', echelon: 'aucun', label: lb };
  else if (tool === 'gr') e = { kind: 'unit', side: 'ami', echelon: 'groupe', label: lb };
  else if (tool === 'eni') e = { kind: 'unit', side: 'eni', echelon: 'aucun', label: lb };
  else if (tool === 'sec') e = { kind: 'unit', side: 'ami', echelon: 'section', label: lb };
  else if (tool === 'cds') e = { kind: 'chef', role: 'cds' };
  else if (tool === 'obj') e = { kind: 'objectif', label: lb }; else if (tool === 'pt') e = { kind: 'point', label: lb };
  else if (tool === 'sect') {
    tmpPts.push(c); tmpLayer.addLayer(L.circleMarker(c, { radius: 5, color: '#888' })); if (tmpPts.length < 2) return;
    const [a, b] = tmpPts, d = map.distance(a, b);
    S.els.push({ kind: 'secteur', label: lb, lat: a[0], lng: a[1], bearing: Math.round(bearing(a, b)), range: Math.round(d), width: 60, src: 'man' });
    tmpPts = []; tmpLayer.clearLayers(); save(); drawEls(); return;
  }
  else if (['axe', 'lim', 'lima', 'fus'].includes(tool)) {
    tmpPts.push(c); tmpLayer.clearLayers();
    tmpLayer.addLayer((tool === 'fus' && tmpPts.length > 2 ? L.polygon : L.polyline)(tmpPts, { color: '#888', dashArray: '4 4' }));
    tmpPts.forEach((p) => tmpLayer.addLayer(L.circleMarker(p, { radius: 4, color: '#888' }))); return;
  }
  if (e) { e.lat = c[0]; e.lng = c[1]; e.src = 'man'; S.els.push(e); save(); drawEls(); }
}
function finishLine() {
  const need = tool === 'fus' ? 3 : 2; if (tmpPts.length < need) { $('#phint').textContent = `Il faut au moins ${need} points.`; return; }
  if (tool === 'fus') S.els.unshift({ kind: 'fuseau', side: 'ami', label: $('#plbl').value.trim(), points: tmpPts.slice(), src: 'man' });
  else S.els.push({ kind: tool === 'axe' ? 'axe' : tool === 'lima' ? 'lima' : 'limite', side: 'ami', label: $('#plbl').value.trim(), points: tmpPts.slice(), src: 'man' });
  tmpPts = []; tmpLayer.clearLayers(); save(); drawEls();
}

/* ---------- Placement guidé du CDS : points posés + missions (section et groupes) ---------- */
const P = (id, q, h, o = {}) => ({ id, q, h, type: 'pt', ...o }), Lg = (id, q, h, o = {}) => ({ id, q, h, type: 'line', ...o });
const LH = 'Touchez les points successifs, puis « Terminer la ligne ».';
// Points demandés selon la mission de la section (sec = position de la section)
const SECTION_STEPS = {
  'Éclairer': [Lg('sec_axe', "Itinéraire d'éclairage de la section", LH)],
  'Reconnaître': [Lg('sec_axe', 'Itinéraire de reconnaissance', LH), P('sec_obj', 'Point ou zone à reconnaître', '', { lbl: 'RECO' })],
  'Surveiller': [P('sec_cible', 'Zone surveillée par la section', 'Le secteur est tracé depuis la position de la section.')],
  'Couvrir': [P('sec_cible', 'Direction de la menace à couvrir', '')],
  'Guider': [Lg('sec_axe', "Itinéraire de guidage", LH), P('sec_ami', 'Unité guidée', '', { opt: 1 })],
  "S'emparer de": [P('sec_obj', 'Objectif de la section', '', { lbl: '1' })],
  'Fixer': [P('sec_cible', "Ennemi à fixer", '')],
  'Détruire': [P('sec_cible', 'Objectif à détruire', '')],
  'Tenir': [],
  'Interdire': [P('sec_cible', 'Point ou axe interdit', "Touchez l'endroit où l'ennemi doit être arrêté.")],
  'Appuyer': [P('sec_cible', 'Objectif ou zone à battre par le feu', '')],
  'Rompre le contact': [Lg('sec_axe', 'Itinéraire de repli', LH), P('sec_pr', 'Point de regroupement', '', { lbl: 'PR' })],
};
// Points demandés selon la mission de chaque groupe (gN = position du groupe)
const GROUP_STEPS = (n, v) => ({
  'Éclairer': [Lg(`g${n}_axe`, `Gr ${n} — itinéraire d'éclairage`, LH, { opt: 1 })],
  'Reconnaître': [Lg(`g${n}_axe`, `Gr ${n} — itinéraire de reconnaissance`, LH, { opt: 1 }), P(`g${n}_obj`, `Gr ${n} — point à reconnaître`, '', { opt: 1 })],
  'Surveiller': [P(`g${n}_cible`, `Gr ${n} — zone surveillée`, 'Le secteur est tracé depuis la position du groupe.', { opt: 1 })],
  'Appuyer': [P(`g${n}_cible`, `Gr ${n} — zone à battre par le feu`, '', { opt: 1 })],
  'Couvrir': [P(`g${n}_cible`, `Gr ${n} — direction de la menace`, '', { opt: 1 })],
  'Défendre': [P(`g${n}_cible`, `Gr ${n} — direction d'attaque probable`, '', { opt: 1 })],
  "S'emparer de": [P(`g${n}_obj`, `Gr ${n} — objectif`, '', { opt: 1 })],
  'Soutenir': [P(`g${n}_ami`, `Gr ${n} — unité soutenue`, '', { opt: 1 })],
  'Rompre le contact': [Lg(`g${n}_axe`, `Gr ${n} — itinéraire de repli`, LH, { opt: 1 })],
}[v] || []);
function planCDS() {
  const d = S.data, sec = S.sess.section, grp = d.grp || {}, secs = d.sections || {};
  const plan = [P('eni_imm', 'ENI immédiat', "Position de l'ennemi immédiat."), P('eni_ult', 'ENI ultérieur', '', { opt: 1 }),
    Lg('h1', "H1 — mode d'action ennemi le plus contraignant", LH, { opt: 1 }),
    P('sec', d.mission === "S'emparer de" ? 'Base de départ de la section' : d.mission === 'Tenir' ? 'Point tenu par la section' : 'Position de la section', ''),
    ...(SECTION_STEPS[d.mission] || [])];
  groupsOf(sec).forEach((n) => {
    const g = grp[n] || {}; if (g.mode === 'ne') return;
    plan.push(P(`g${n}`, `Groupe ${n}${g.verbe ? ' — ' + g.verbe.toLowerCase() : ''} : position`, 'Facultatif si le groupe n\'est pas engagé.', { opt: 1 }), ...GROUP_STEPS(n, g.verbe));
  });
  SECTIONS.filter((n) => n !== sec).forEach((n) => {
    const x = secs[n] || {};
    plan.push(P(`s${n}_deb`, `Section ${n} — position en début d'action`, x.deb || '', { opt: 1 }), P(`s${n}_fin`, `Section ${n} — position en fin d'action`, x.fin || '', { opt: 1 }));
  });
  plan.push({ id: 'lima', type: 'line', rep: 1, opt: 1, lbl: 'Rouge', q: 'Lignes de coordination (Lima)', h: 'Tracez chaque ligne puis « Terminer la ligne » ; touchez « Suivant » quand toutes sont placées.' },
    P('evasan', 'Point de regroupement des blessés (EVASAN)', '', { opt: 1 }),
    { id: 'renf', type: 'pt', rep: 1, opt: 1, lbl: d.renf_ac && !/n[ée]ant/i.test(d.renf_ac) ? 'Eryx' : 'Renfort', q: 'Renforts', h: 'Nommez le renfort puis touchez sa position ; recommencez pour chacun, puis « Suivant ».' },
    P('cds', 'Place du chef de section', ''));
  return plan;
}
function startGuide() {
  closeManual(); const m = S.data.mission;
  S.els = S.els.filter((e) => e.src !== 'guide'); drawEls(); save();
  G = { plan: planCDS(), i: 0, pts: {}, reps: {}, lbls: {}, cur: [] }; $('#guide').classList.remove('hide'); $('#map').classList.add('pick');
  setStatus(m ? `Placement guidé — mission de la section « ${esc(m)} » : touchez la carte pour chaque point demandé.` : "Mission de la section non choisie (rubrique 2) : seules les positions sont demandées.");
  $('#gskip').onclick = () => nextG(); $('#gstop').onclick = () => { stopGuide(); setStatus('Placement guidé arrêté.'); };
  $('#gundo').onclick = () => { G.cur.pop(); drawTmp(); };
  $('#gend').onclick = () => {
    const st = G.plan[G.i];
    if (G.cur.length < 2) { $('#gq small').textContent = 'Il faut au moins deux points.'; return; }
    if (st.rep) {
      (G.reps[st.id] = G.reps[st.id] || []).push({ label: $('#glbl').value.trim(), points: G.cur.slice() }); G.cur = []; buildFromGuide();
      const k = G.reps[st.id].length; $('#glbl').value = ''; $('#gq small').textContent = `${k} ligne${k > 1 ? 's' : ''} placée${k > 1 ? 's' : ''}. Tracez la suivante ou touchez « Suivant ».`; drawTmp(); return;
    }
    G.pts[st.id] = G.cur.slice(); G.cur = []; nextG(true);
  };
  showG(); $('#guide').scrollIntoView({ block: 'nearest' });
}
function stopGuide() { G = null; const g = $('#guide'); if (g) g.classList.add('hide'); tmpLayer && tmpLayer.clearLayers(); const m = $('#map'); m && m.classList.remove('pick'); }
function showG() {
  const st = G.plan[G.i];
  $('#gstep').textContent = `Point ${G.i + 1} / ${G.plan.length}${st.opt ? ' · facultatif' : ''}`;
  $('#gq').innerHTML = esc(st.q) + `<small>${esc(st.h || (st.type === 'line' ? '' : 'Touchez la carte à cet endroit.'))}</small>`;
  const gl = $('#glbl'); gl.classList.toggle('hide', !st.lbl); gl.value = st.lbl || '';
  const ml = st.type === 'line';
  $('#gskip').classList.toggle('hide', !st.opt); $('#gskip').textContent = st.rep ? 'Suivant' : 'Passer';
  $('#gundo').classList.toggle('hide', !ml); $('#gend').classList.toggle('hide', !ml); $('#gend').textContent = 'Terminer la ligne';
  drawTmp();
}
function drawTmp() {
  tmpLayer.clearLayers(); if (!G || !G.cur.length) return;
  tmpLayer.addLayer(L.polyline(G.cur, { color: '#777', weight: 3, dashArray: '5 5' }));
  G.cur.forEach((p) => tmpLayer.addLayer(L.circleMarker(p, { radius: 5, color: '#777' })));
}
function guideClick(ev) {
  const st = G.plan[G.i], c = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)];
  if (st.type === 'line') { G.cur.push(c); drawTmp(); return; }
  if (st.rep) {
    (G.reps[st.id] = G.reps[st.id] || []).push({ label: $('#glbl').value.trim(), pt: c }); buildFromGuide();
    const k = G.reps[st.id].length; $('#gq small').textContent = `${k} placé${k > 1 ? 's' : ''}. Changez le nom et touchez la carte pour un autre, ou « Suivant ».`; return;
  }
  G.pts[st.id] = c; if (st.lbl) G.lbls[st.id] = $('#glbl').value.trim(); nextG(true);
}
function nextG(changed) {
  if (changed) buildFromGuide(); G.i++; G.cur = [];
  if (G.i >= G.plan.length) { const n = S.els.filter((e) => e.src === 'guide').length; stopGuide(); setStatus(`Carte de la section dessinée à partir de vos points : ${n} éléments. Complétez avec « Outils libres » ou supprimez un élément dans la liste.`, 'ok'); return; }
  showG();
}
function buildFromGuide() {
  const p = G.pts, l = G.lbls, d = S.data, sec = S.sess.section, E = [];
  const unit = (pt, side, echelon, label) => pt && E.push({ kind: 'unit', side, echelon, label, lat: pt[0], lng: pt[1] });
  const sect = (from, to, label, w) => { const r = Math.max(map.distance(from, to) * 1.15, 150); E.push({ kind: 'secteur', label, lat: from[0], lng: from[1], bearing: Math.round(bearing(from, to)), range: Math.round(r), width: w || 60 }); };
  const task = (t, from, to, who) => from && to && E.push({ kind: 'tache', task: t, from, to, who });
  const axe = (pts, label, side = 'ami') => pts && pts.length > 1 && E.push({ kind: 'axe', side, label, points: pts });
  // Ennemi
  unit(p.eni_imm, 'eni', 'aucun', 'ENI imm.'); unit(p.eni_ult, 'eni', 'aucun', 'ENI ult.'); axe(p.h1, 'H1', 'eni');
  // Section
  const S0 = p.sec, who = `S ${sec}`;
  unit(S0, 'ami', 'section', who);
  if (S0) {
    const v = d.mission;
    if (v === 'Éclairer') axe(p.sec_axe, 'Éclairage');
    if (v === 'Reconnaître') { axe(p.sec_axe, 'Reco'); if (p.sec_obj) E.push({ kind: 'objectif', label: l.sec_obj || 'RECO', lat: p.sec_obj[0], lng: p.sec_obj[1] }); }
    if (v === 'Surveiller' && p.sec_cible) sect(S0, p.sec_cible, `Surveillance ${who}`, 70);
    if (v === 'Couvrir') task('cover', S0, p.sec_cible, who);
    if (v === 'Guider') { axe(p.sec_axe, 'Guidage'); unit(p.sec_ami, 'ami', 'aucun', 'Guidé'); }
    if (v === "S'emparer de" && p.sec_obj) { task('seize', S0, p.sec_obj, who); E.push({ kind: 'objectif', label: l.sec_obj || '1', lat: p.sec_obj[0], lng: p.sec_obj[1] }); }
    if (v === 'Fixer') task('fix', S0, p.sec_cible, who);
    if (v === 'Détruire') task('destroy', S0, p.sec_cible, who);
    if (v === 'Tenir') task('retain', dest(S0[0], S0[1], 180, 300), S0, who);
    if (v === 'Interdire') task('block', S0, p.sec_cible, who);
    if (v === 'Appuyer') task('support', S0, p.sec_cible, who);
    if (v === 'Rompre le contact') { axe(p.sec_axe, 'Repli'); if (p.sec_pr) E.push({ kind: 'point', label: l.sec_pr || 'PR', lat: p.sec_pr[0], lng: p.sec_pr[1] }); }
  }
  // Groupes
  groupsOf(sec).forEach((n) => {
    const gp = p[`g${n}`], v = (d.grp || {})[n]?.verbe, w = `Gr ${n}`; if (!gp) return;
    unit(gp, 'ami', 'groupe', w);
    const cible = p[`g${n}_cible`], obj = p[`g${n}_obj`];
    if (v === 'Éclairer') axe(p[`g${n}_axe`], `Éclairage ${w}`);
    if (v === 'Reconnaître') { axe(p[`g${n}_axe`], `Reco ${w}`); if (obj) E.push({ kind: 'objectif', label: 'RECO', lat: obj[0], lng: obj[1] }); }
    if (v === 'Surveiller' && cible) sect(gp, cible, w, 50);
    if (v === 'Appuyer') task('support', gp, cible, w);
    if (v === 'Couvrir') task('cover', gp, cible, w);
    if (v === 'Défendre' && cible) sect(gp, cible, `Tir ${w}`, 60);
    if (v === "S'emparer de" && obj) { task('seize', gp, obj, w); E.push({ kind: 'objectif', label: w, lat: obj[0], lng: obj[1] }); }
    if (v === 'Soutenir' && p[`g${n}_ami`]) axe([gp, p[`g${n}_ami`]], `Soutien ${w}`);
    if (v === 'Rompre le contact') axe(p[`g${n}_axe`], `Repli ${w}`);
  });
  // Autres sections : début → fin
  SECTIONS.filter((n) => n !== sec).forEach((n) => {
    const a = p[`s${n}_deb`], b = p[`s${n}_fin`], lab = `S ${n}`;
    unit(a, 'ami', 'section', lab);
    if (b && (!a || map.distance(a, b) > 30)) { unit(b, 'ami', 'section', lab); if (a) E.push({ kind: 'axe', side: 'ami', label: '', points: [a, b] }); }
  });
  // Coordination, soutien, renforts, chef
  (G.reps.lima || []).forEach((x) => E.push({ kind: 'lima', label: x.label, points: x.points }));
  if (p.evasan) E.push({ kind: 'point', label: 'EVASAN', lat: p.evasan[0], lng: p.evasan[1] });
  (G.reps.renf || []).forEach((x) => unit(x.pt, 'ami', 'aucun', x.label || 'Renfort'));
  if (p.cds) E.push({ kind: 'chef', role: 'cds', lat: p.cds[0], lng: p.cds[1] });
  S.els = S.els.filter((e) => e.src !== 'guide').concat(E.map((e) => ({ ...e, src: 'guide' }))); save(); drawEls();
}

/* ======================================================================
   Carte en lecture seule (mémo, ordres consultés)
   ====================================================================== */
export function readOnlyMap(el, els, zone) {
  const m = L.map(el, { maxZoom: 18, zoomControl: true });
  probeIGN().then((ok) => {
    if (!m._container || !m._container.isConnected) return;
    if (ok) ignPlan().addTo(m); else buildTerrain(m).addTo(m);
    const g = L.layerGroup().addTo(m); (els || []).forEach((e) => { try { g.addLayer(layerFor(e)); } catch (x) { /* ignoré */ } });
    let fb = null; try { if (els && els.length) fb = L.featureGroup(g.getLayers().flatMap((x) => x.getLayers())).getBounds(); } catch (x) { /* ignoré */ }
    if (fb && fb.isValid()) m.fitBounds(fb, { padding: [24, 24], maxZoom: 16 }); else if (zone) m.fitBounds(zone); else m.setView(CENTER, 14);
    if (zone) L.rectangle(zone, { color: '#81613c', weight: 2, dashArray: '8 6', fill: false, interactive: false }).addTo(m);
    setTimeout(() => m.invalidateSize(), 50);
  });
  return m;
}
