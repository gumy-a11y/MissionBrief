import { $, $$, esc, norm, stamp, copyText } from './util.js';
import { S, hooks } from './state.js';
import { STEPS, MISSIONS, EXEMPLE, GAZ, seatLabel } from './data.js';
import { isIGN } from './terrain.js';
import { countByType } from './symbols.js';
import { readOnlyMap } from './carte.js';

let roMap = null;
export function destroyOrdre() { if (roMap) { roMap.remove(); roMap = null; } }

/* ======================================================================
   Onglet « Ma mission » (CDG) : questionnaire SMEPP puis mémo
   ====================================================================== */
export function renderMaMission(root) {
  destroyOrdre();
  if (S.mission.statut === 'enregistree' && !S.editing) { renderMemoOwn(root); return; }
  renderStep(root);
}

function progHTML() {
  return '<div class="prog" aria-label="Progression">' + STEPS.map((s, i) => `<button class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}" data-go="${i}" title="${esc(s.t)}">${esc(s.k)}</button>`).join('') + '</div>';
}
function fieldHTML(f) {
  if (f.g) return `<div class="grp">${esc(f.g)}</div>`;
  const [k, l] = f;
  return `<label class="f" for="f_${k}">${esc(l)}</label><textarea class="in" id="f_${k}" data-k="${k}">${esc(S.data[k] || '')}</textarea>`;
}
function setStep(root, i) { S.step = Math.max(0, Math.min(STEPS.length - 1, i)); hooks.saveStep(); renderStep(root); scrollTo(0, 0); }

function renderStep(root) {
  const st = STEPS[S.step], m = S.mission;
  let body = '';
  if (st.mission) {
    const mm = MISSIONS.find((x) => x[0] === S.data.mission);
    body += `<label class="f" for="mq">Mission du groupe</label><div class="cb"><input class="in" id="mq" role="combobox" aria-expanded="true" aria-controls="mlist" aria-autocomplete="list" placeholder="Tapez pour rechercher (ex. surv…)" autocomplete="off"><ul id="mlist" role="listbox"></ul></div>
    <div id="chosen">${mm ? `<div class="chosen"><b>${esc(mm[0])}</b><div class="note">${esc(mm[1])}</div></div>` : ''}</div>`;
  }
  if (st.recap) {
    body += '<dl class="recap">' + STEPS.filter((s) => s.fields).flatMap((s) => [...(s.mission ? [['mission', 'Mission du groupe']] : []), ...s.fields.filter((f) => !f.g)])
      .map(([k, l]) => `<dt>${esc(l)}</dt><dd class="${S.data[k] ? '' : 'vide'}">${esc(S.data[k] || 'Non renseigné')}</dd>`).join('') + '</dl>';
    body += `<div class="tools"><button class="btn ghost" id="toMap">Ouvrir la carte</button><button class="btn" id="doSave">${m.statut === 'enregistree' ? 'Enregistrer les modifications' : 'Enregistrer la mission'}</button></div>`;
  } else if (st.fields) body += st.fields.map(fieldHTML).join('');

  root.innerHTML = progHTML() + `<div class="step">
      <p class="eyebrow">Mission ${m.numero}${m.statut === 'enregistree' ? ' · modification' : ' · brouillon'}</p>
      <h2>${esc(st.t)}</h2>${st.sub ? `<p class="sub">${esc(st.sub)}</p>` : ''}
      ${S.step === 0 ? `<div class="tools"><button class="btn ghost sm" id="fillEx">Remplir avec l'exemple fictif</button></div>` : ''}
      ${body}</div>
    <div class="nav"><button class="btn ghost" id="prev" ${S.step === 0 ? 'disabled' : ''}>Précédent</button>${st.recap ? '' : '<button class="btn" id="next">Suivant</button>'}</div>`;

  $$('.prog [data-go]', root).forEach((b) => { b.onclick = () => setStep(root, +b.dataset.go); });
  $$('textarea', root).forEach((t) => {
    const fit = () => { t.style.height = 'auto'; t.style.height = Math.max(96, t.scrollHeight + 2) + 'px'; }; fit();
    t.addEventListener('input', () => { S.data[t.dataset.k] = t.value; fit(); hooks.save(); });
  });
  if (st.mission) setupCombo();
  const fx = $('#fillEx'); if (fx) fx.onclick = () => { S.data = { ...EXEMPLE }; hooks.save(); renderStep(root); };
  $('#prev').onclick = () => setStep(root, S.step - 1);
  const nx = $('#next'); if (nx) nx.onclick = () => setStep(root, S.step + 1);
  const tm = $('#toMap'); if (tm) tm.onclick = () => hooks.go('carte');
  const ds = $('#doSave'); if (ds) ds.onclick = () => hooks.enregistrer();
}

function setupCombo() {
  const q = $('#mq'), ul = $('#mlist'); let act = -1, list = [];
  const draw = () => {
    const v = norm(q.value); list = MISSIONS.filter((m) => norm(m[0] + ' ' + m[1]).includes(v)); act = Math.min(act, list.length - 1);
    ul.innerHTML = list.length ? list.map((m, i) => `<li role="option" id="mo${i}" data-i="${i}" aria-selected="${i === act || m[0] === S.data.mission}"><b>${esc(m[0])}</b><small>${esc(m[1])}</small></li>`).join('') : '<li>Aucune mission ne correspond.</li>';
    q.setAttribute('aria-activedescendant', act >= 0 ? 'mo' + act : '');
  };
  const pick = (m) => { S.data.mission = m[0]; hooks.save(); $('#chosen').innerHTML = `<div class="chosen"><b>${esc(m[0])}</b><div class="note">${esc(m[1])}</div></div>`; q.value = ''; draw(); $('#f_mission_txt').focus(); };
  q.addEventListener('input', () => { act = 0; draw(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, list.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && list[act]) { pick(list[act]); e.preventDefault(); }
  });
  ul.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) pick(list[+li.dataset.i]); });
  draw();
}

/* ---------- Mémo ---------- */
function zoneInfo(z) {
  const c = [(z[0][0] + z[1][0]) / 2, (z[0][1] + z[1][1]) / 2];
  const w = (z[1][1] - z[0][1]) * 111.32 * Math.cos(c[0] * Math.PI / 180), h = (z[1][0] - z[0][0]) * 111.32;
  const f = (n) => n.toFixed(1).replace('.', ',');
  const lieux = isIGN() ? [] : GAZ.filter((g) => g.c[0] >= z[0][0] && g.c[0] <= z[1][0] && g.c[1] >= z[0][1] && g.c[1] <= z[1][1] && g.n !== 'D12').map((g) => g.n);
  return { txt: `${c[0].toFixed(4)} N · ${c[1].toFixed(4)} E — ${f(w)} × ${f(h)} km`, lieux };
}
function memoCards(d, els, zone) {
  const v = (k) => (d[k] ? `<p>${esc(d[k])}</p>` : '<p class="vide">Non renseigné</p>');
  const lv = (l, k) => `<p><span class="lb">${esc(l)}</span> ${d[k] ? esc(d[k]) : '<i>non renseigné</i>'}</p>`;
  const zi = zone ? zoneInfo(zone) : null, cnt = countByType(els || []);
  return `<div class="kp">
    <section class="hi"><h3>Comptes rendus attendus</h3>${v('cat_cr')}</section>
    <section class="hi"><h3>Liaisons</h3>${v('liaisons')}</section>
    <section class="hi"><h3>Zone de la mission</h3>${zi ? `<p class="mono">${esc(zi.txt)}</p>${zi.lieux.length ? `<p><span class="lb">Lieux</span> ${esc(zi.lieux.join(', '))}</p>` : ''}` : '<p class="vide">Zone non validée</p>'}</section>
    <section><h3>Ennemi</h3>${lv('Initial', 'eni_i')}${lv('Secondaire', 'eni_s')}${lv('Total', 'eni_t')}</section>
    <section><h3>Articulation et missions aux équipes</h3>${lv('Articulation', 'artic')}${lv('Missions', 'mis_eq')}</section>
    <section><h3>Conduite à tenir</h3>${lv('EVASAN', 'cat_evasan')}${lv("Règles d'engagement", 'cat_re')}</section>
    <section><h3>Place du groupe et du chef</h3>${lv('Groupe', 'place_gr')}${lv('Chef', 'place_chef')}${lv('Adjoint', 'place_adj')}</section>
    <section><h3>Environnement</h3>${lv('Amis', 'ami')}${lv('Météo', 'meteo')}${lv('Population', 'popu')}</section>
    <section><h3>Éléments sur la carte</h3>${(els || []).length ? `<div class="chips">${Object.entries(cnt).map(([k, n]) => `<span>${esc(k)} <b>${n}</b></span>`).join('')}</div>` : '<p class="vide">Aucun élément placé</p>'}</section>
  </div>`;
}
export function resume(d, zone, notes) {
  const zi = zone ? zoneInfo(zone) : null;
  return [`MISSION ${d.mission || ''} — ${d.mission_txt || ''}`, `Zone : ${zi ? zi.txt : '-'}`, `Comptes rendus : ${d.cat_cr || '-'}`, `Liaisons : ${d.liaisons || '-'}`,
    `EVASAN : ${d.cat_evasan || '-'}`, `Règles d'engagement : ${d.cat_re || '-'}`, `Place du chef : ${d.place_chef || '-'}`,
    ...((notes || []).length ? ['Notes :', ...notes.slice().reverse().map((n) => `${n.h} ${n.t}`)] : [])].join('\n');
}
function headHTML(d) {
  return `${d.mission ? `<span class="verb">${esc(d.mission)}</span>` : ''}<p class="mtxt">${esc(d.mission_txt || 'Libellé de mission non renseigné.')}</p>`;
}

function renderMemoOwn(root) {
  const m = S.mission;
  root.innerHTML = `<div class="fiche">
    <p class="eyebrow">Mission ${m.numero} · enregistrée${m.saved_at ? ' le ' + esc(stamp(new Date(m.saved_at))) : ''}</p>
    ${headHTML(S.data)}
    <div id="romap" class="map ro" aria-label="Carte de la manœuvre"></div>
    ${memoCards(S.data, S.els, S.zone)}
    <p class="note" id="fmsg" role="status"></p>
  </div>
  <div class="nav"><button class="btn ghost" id="fcopy">Copier</button><button class="btn" id="fedit">Modifier l'ordre</button></div>`;
  $('#fedit').onclick = () => { S.editing = true; S.step = 0; renderStep(root); scrollTo(0, 0); };
  $('#fcopy').onclick = () => copyText(resume(S.data, S.zone, S.notes)).then(() => { $('#fmsg').textContent = 'Résumé copié.'; }, () => { $('#fmsg').textContent = 'Copie impossible ici.'; });
  roMap = readOnlyMap($('#romap'), S.els, S.zone);
}

/* ======================================================================
   Ordre consulté (lecture seule)
   ====================================================================== */
export function renderOrdreLecture(root, row, onBack) {
  destroyOrdre();
  const d = row.data || {};
  root.innerHTML = `<div class="fiche">
    <div class="backrow"><button class="btn ghost sm" id="back">‹ Retour</button><span class="eyebrow">${esc(seatLabel(row.seat, true))} · Mission ${row.numero}</span></div>
    ${headHTML(d)}
    <p class="note">Ordre enregistré${row.saved_at ? ' le ' + esc(stamp(new Date(row.saved_at))) : ''} · lecture seule</p>
    <div id="romap" class="map ro" aria-label="Carte de la manœuvre"></div>
    ${memoCards(d, row.els, row.zone)}
  </div>`;
  $('#back').onclick = onBack;
  roMap = readOnlyMap($('#romap'), row.els || [], row.zone);
}
