import L from 'leaflet';
import { $, $$, esc, norm } from './util.js';
import { S, hooks } from './state.js';
import { GAZ, CENTER } from './data.js';
import { probeIGN, isIGN, ignPlan, ignOrtho, buildTerrain } from './terrain.js';
import { layerFor, elName, bearing } from './symbols.js';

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
const TOOLS = [['eq', 'Équipe amie', 'Éq. A'], ['gr', 'Groupe ami', 'Gr 1'], ['chef', 'Chef', ''], ['adj', 'Adjoint', ''], ['eni', 'ENI', 'ENI'], ['obj', 'Objectif', '1'], ['sect', 'Secteur', 'Secteur'], ['axe', 'Axe', 'Axe'], ['lim', 'Limite', 'Limite'], ['fus', 'Fuseau ami', 'Gr 2'], ['pt', 'Point', 'EVASAN']];
const HINT = { sect: 'Touchez la position, puis un point dans la direction surveillée.', axe: 'Touchez les points successifs, puis « Terminer ».', lim: 'Touchez les points successifs, puis « Terminer ».', fus: "Touchez les sommets du fuseau de l'unité amie (3 points minimum), nommez-la, puis « Terminer »." };
function closeManual() { const m = $('#manual'); if (!m) return; m.classList.add('hide'); $('#mtools').setAttribute('aria-pressed', 'false'); tool = null; tmpPts = []; tmpLayer && tmpLayer.clearLayers(); $('#map').classList.remove('pick'); }
function openManual() {
  $('#manual').classList.remove('hide'); $('#mtools').setAttribute('aria-pressed', 'true'); const pal = $('#pal');
  pal.innerHTML = TOOLS.map((t) => `<button data-t="${t[0]}" aria-pressed="${tool === t[0]}">${esc(t[1])}</button>`).join('');
  pal.onclick = (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return; tool = tool === b.dataset.t ? null : b.dataset.t; tmpPts = []; tmpLayer.clearLayers();
    const t = TOOLS.find((x) => x[0] === tool); $('#plbl').value = t ? t[2] : ''; $$('#pal button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.t === tool));
    $('#pend').classList.toggle('hide', !(tool === 'axe' || tool === 'lim' || tool === 'fus'));
    $('#phint').textContent = tool ? (HINT[tool] || "Touchez la carte pour placer l'élément.") : 'Choisissez un élément à placer.';
    $('#map').classList.toggle('pick', !!tool);
  };
  $('#pend').onclick = finishLine; if (!tool) $('#phint').textContent = 'Choisissez un élément, puis touchez la carte.';
}
function onMapClick(ev) {
  if (phase !== 'manoeuvre') return; if (G) { guideClick(ev); return; } if (!tool) return;
  const c = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)], lb = $('#plbl').value.trim(); let e = null;
  if (tool === 'eq') e = { kind: 'unit', side: 'ami', echelon: 'equipe', label: lb };
  else if (tool === 'gr') e = { kind: 'unit', side: 'ami', echelon: 'groupe', label: lb };
  else if (tool === 'eni') e = { kind: 'unit', side: 'eni', echelon: 'groupe', label: lb };
  else if (tool === 'chef') e = { kind: 'chef', role: 'chef' }; else if (tool === 'adj') e = { kind: 'chef', role: 'adjoint' };
  else if (tool === 'obj') e = { kind: 'objectif', label: lb }; else if (tool === 'pt') e = { kind: 'point', label: lb };
  else if (tool === 'sect') {
    tmpPts.push(c); tmpLayer.addLayer(L.circleMarker(c, { radius: 5, color: '#888' })); if (tmpPts.length < 2) return;
    const [a, b] = tmpPts, d = map.distance(a, b);
    S.els.push({ kind: 'secteur', label: lb, lat: a[0], lng: a[1], bearing: Math.round(bearing(a, b)), range: Math.round(d), width: 60, src: 'man' });
    tmpPts = []; tmpLayer.clearLayers(); save(); drawEls(); return;
  }
  else if (tool === 'axe' || tool === 'lim' || tool === 'fus') {
    tmpPts.push(c); tmpLayer.clearLayers();
    tmpLayer.addLayer((tool === 'fus' && tmpPts.length > 2 ? L.polygon : L.polyline)(tmpPts, { color: '#888', dashArray: '4 4' }));
    tmpPts.forEach((p) => tmpLayer.addLayer(L.circleMarker(p, { radius: 4, color: '#888' }))); return;
  }
  if (e) { e.lat = c[0]; e.lng = c[1]; e.src = 'man'; S.els.push(e); save(); drawEls(); }
}
function finishLine() {
  const need = tool === 'fus' ? 3 : 2; if (tmpPts.length < need) { $('#phint').textContent = `Il faut au moins ${need} points.`; return; }
  if (tool === 'fus') S.els.unshift({ kind: 'fuseau', side: 'ami', label: $('#plbl').value.trim(), points: tmpPts.slice(), src: 'man' });
  else S.els.push({ kind: tool === 'axe' ? 'axe' : 'limite', side: 'ami', label: $('#plbl').value.trim(), points: tmpPts.slice(), src: 'man' });
  tmpPts = []; tmpLayer.clearLayers(); save(); drawEls();
}

/* ---------- Placement guidé : points posés par le CDG + verbe de mission ---------- */
const P = (id, q, h, o = {}) => ({ id, q, h, type: 'pt', ...o }), Lg = (id, q, h, o = {}) => ({ id, q, h, type: 'line', ...o });
const ENI_ST = P('eni', "Position de l'ennemi", "Là où l'ennemi est signalé.", { opt: 1 });
const FIN = [{ id: 'fus', type: 'poly', opt: 1, lbl: 'Gr 2', q: 'Fuseaux des unités amies', h: "Touchez les sommets du fuseau d'une unité amie, nommez-la, puis « Terminer le fuseau ». Recommencez pour chaque unité, puis « Suivant »." },
  P('chef', 'Place du chef de groupe', 'Votre position dans le dispositif.'), P('adj', "Place de l'adjoint", '', { opt: 1 }), P('evasan', 'Point de regroupement des blessés (EVASAN)', '', { opt: 1 })];
const PLANS = {
  'Éclairer': [ENI_ST, P('gr', 'Position de départ du groupe', ''), Lg('axe', "Itinéraire d'éclairage", "Touchez les points successifs de l'itinéraire, puis « Terminer la ligne »."), P('obj', 'Point à atteindre', '', { opt: 1, lbl: 'Limite' })],
  'Reconnaître': [ENI_ST, P('gr', 'Position de départ du groupe', ''), Lg('axe', 'Itinéraire de reconnaissance', 'Points successifs, puis « Terminer la ligne ».'), P('obj', 'Point, axe ou zone à reconnaître', '', { lbl: 'RECO' })],
  'Surveiller': [ENI_ST, P('gr', 'Position de surveillance du groupe', ''), P('cible', 'Zone ou itinéraire à surveiller', 'Touchez le centre de la zone surveillée : le secteur est tracé depuis la position du groupe.'), P('eqa', 'Position Éq. A', 'Facultatif : précise le dispositif.', { opt: 1 }), P('eqb', 'Position Éq. B', '', { opt: 1 })],
  'Appuyer': [ENI_ST, P('gr', "Position d'appui du groupe", ''), P('cible', 'Objectif ou zone à battre par le feu', '', { lbl: '1' }), P('ami', 'Élément ami appuyé', '', { opt: 1 })],
  'Couvrir': [ENI_ST, P('gr', 'Position du groupe', ''), P('cible', 'Direction dangereuse à couvrir', 'Touchez un point dans la direction de la menace.'), P('ami', 'Unité amie couverte', '', { opt: 1 })],
  'Défendre': [ENI_ST, P('gr', 'Position défensive du groupe', ''), P('cible', "Direction d'attaque probable de l'ennemi", 'Le secteur de tir est tracé vers ce point.'), Lg('axe', "Axe d'effort ennemi (facultatif)", 'Points successifs, puis « Terminer la ligne ».', { opt: 1, eni: 1 })],
  "S'emparer de": [P('gr', 'Base de départ du groupe', ''), Lg('axe', "Axe d'assaut", "Points successifs jusqu'à l'objectif, puis « Terminer la ligne »."), P('obj', 'Objectif', '', { lbl: '1' }), { ...ENI_ST, q: "Ennemi sur l'objectif ou à proximité" }, P('app', "Position d'appui (facultatif)", '', { opt: 1 })],
  'Soutenir': [ENI_ST, P('gr', 'Position du groupe', ''), P('ami', 'Unité soutenue', ''), Lg('axe', 'Itinéraire de soutien', 'Points successifs, puis « Terminer la ligne ».', { opt: 1 })],
  'Rompre le contact': [ENI_ST, P('gr', 'Position actuelle du groupe', ''), Lg('axe', 'Itinéraire de repli', 'Points successifs, puis « Terminer la ligne ».'), P('pr', 'Point de regroupement', '', { lbl: 'PR' })],
};
function startGuide() {
  closeManual(); const m = S.data.mission; const plan = (PLANS[m] || PLANS['Surveiller']).concat(FIN);
  S.els = S.els.filter((e) => e.src !== 'guide'); drawEls(); save();
  G = { plan, i: 0, pts: {}, cur: [], m: m || 'Surveiller' }; $('#guide').classList.remove('hide'); $('#map').classList.add('pick');
  setStatus(m ? `Placement guidé — mission « ${esc(m)} » : touchez la carte pour chaque point demandé.` : 'Aucune mission choisie : le placement guidé suit la mission « Surveiller ».');
  $('#gskip').onclick = () => nextG(); $('#gstop').onclick = () => { stopGuide(); setStatus('Placement guidé arrêté.'); };
  $('#gundo').onclick = () => { G.cur.pop(); drawTmp(); };
  $('#gend').onclick = () => {
    const st = G.plan[G.i];
    if (st.type === 'poly') {
      if (G.cur.length < 3) { $('#gq small').textContent = 'Il faut au moins trois points.'; return; }
      (G.fus = G.fus || []).push({ label: $('#glbl').value.trim(), points: G.cur.slice() }); G.cur = []; buildFromGuide();
      const n = G.fus.length; $('#glbl').value = 'Gr ' + (n + 2); $('#gq small').textContent = `${n} fuseau${n > 1 ? 'x' : ''} placé${n > 1 ? 's' : ''}. Tracez le suivant ou touchez « Suivant ».`; drawTmp(); return;
    }
    if (G.cur.length < 2) { $('#gq small').textContent = 'Il faut au moins deux points.'; return; }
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
  const ml = st.type === 'line' || st.type === 'poly';
  $('#gskip').classList.toggle('hide', !st.opt); $('#gskip').textContent = st.type === 'poly' ? 'Suivant' : 'Passer';
  $('#gundo').classList.toggle('hide', !ml); $('#gend').classList.toggle('hide', !ml); $('#gend').textContent = st.type === 'poly' ? 'Terminer le fuseau' : 'Terminer la ligne';
  drawTmp();
}
function drawTmp() {
  tmpLayer.clearLayers(); if (!G || !G.cur.length) return;
  tmpLayer.addLayer((G.plan[G.i]?.type === 'poly' && G.cur.length > 2 ? L.polygon : L.polyline)(G.cur, { color: '#777', weight: 3, dashArray: '5 5' }));
  G.cur.forEach((p) => tmpLayer.addLayer(L.circleMarker(p, { radius: 5, color: '#777' })));
}
function guideClick(ev) {
  const st = G.plan[G.i], c = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)];
  if (st.type === 'line' || st.type === 'poly') { G.cur.push(c); drawTmp(); return; }
  G.pts[st.id] = c; if (st.lbl) G.lbls = Object.assign(G.lbls || {}, { [st.id]: $('#glbl').value.trim() }); nextG(true);
}
function nextG(changed) {
  if (changed) buildFromGuide(); G.i++; G.cur = [];
  if (G.i >= G.plan.length) { const n = S.els.filter((e) => e.src === 'guide').length; stopGuide(); setStatus(`Manœuvre dessinée à partir de vos points : ${n} éléments. Complétez avec « Outils libres » ou supprimez un élément dans la liste.`, 'ok'); return; }
  showG();
}
function buildFromGuide() {
  const p = G.pts, l = G.lbls || {}, m = G.m, gr = p.gr;
  const E = (G.fus || []).map((f) => ({ kind: 'fuseau', side: 'ami', label: f.label, points: f.points }));
  const sect = (from, to, label, w) => { const d = Math.max(map.distance(from, to) * 1.15, 150); E.push({ kind: 'secteur', label, lat: from[0], lng: from[1], bearing: Math.round(bearing(from, to)), range: Math.round(d), width: w || 60 }); };
  if (p.eni) E.push({ kind: 'unit', side: 'eni', echelon: 'groupe', label: 'ENI', lat: p.eni[0], lng: p.eni[1] });
  if (gr) E.push({ kind: 'unit', side: 'ami', echelon: 'groupe', label: S.sess?.groupe ? `Gr ${S.sess.groupe}` : 'Gr', lat: gr[0], lng: gr[1] });
  if (p.axe) E.push({ kind: 'axe', side: G.plan.find((s) => s.id === 'axe')?.eni ? 'eni' : 'ami', label: { 'Éclairer': 'Éclairage', 'Reconnaître': 'Reco', "S'emparer de": 'Assaut', 'Rompre le contact': 'Repli', 'Soutenir': 'Soutien', 'Défendre': 'Effort ENI' }[m] || 'Axe', points: p.axe });
  if (p.obj) E.push({ kind: 'objectif', label: l.obj || '1', lat: p.obj[0], lng: p.obj[1] });
  if (p.cible && gr) {
    sect(gr, p.cible, { Surveiller: 'Surveillance', Appuyer: 'Tir', Couvrir: 'Couverture', 'Défendre': 'Tir' }[m] || 'Secteur', m === 'Couvrir' ? 90 : 60);
    if (m === 'Appuyer') E.push({ kind: 'objectif', label: l.cible || '1', lat: p.cible[0], lng: p.cible[1] });
  }
  if (p.eqa) { E.push({ kind: 'unit', side: 'ami', echelon: 'equipe', label: 'Éq. A', lat: p.eqa[0], lng: p.eqa[1] }); if (p.cible) sect(p.eqa, p.cible, 'Éq. A', 45); }
  if (p.eqb) { E.push({ kind: 'unit', side: 'ami', echelon: 'equipe', label: 'Éq. B', lat: p.eqb[0], lng: p.eqb[1] }); if (p.cible) sect(p.eqb, p.cible, 'Éq. B', 45); }
  if (p.ami) E.push({ kind: 'unit', side: 'ami', echelon: 'section', label: 'Ami', lat: p.ami[0], lng: p.ami[1] });
  if (p.app) { E.push({ kind: 'unit', side: 'ami', echelon: 'equipe', label: 'Appui', lat: p.app[0], lng: p.app[1] }); if (p.obj) sect(p.app, p.obj, 'Appui', 40); }
  if (p.pr) E.push({ kind: 'point', label: l.pr || 'PR', lat: p.pr[0], lng: p.pr[1] });
  if (p.chef) E.push({ kind: 'chef', role: 'chef', lat: p.chef[0], lng: p.chef[1] });
  if (p.adj) E.push({ kind: 'chef', role: 'adjoint', lat: p.adj[0], lng: p.adj[1] });
  if (p.evasan) E.push({ kind: 'point', label: 'EVASAN', lat: p.evasan[0], lng: p.evasan[1] });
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
