import { $, $$, esc, norm, stamp, copyText } from './util.js';
import { S, hooks } from './state.js';
import { STEPS, MISSIONS, EXEMPLE, SECTIONS, groupsOf, seatLabel } from './data.js';
import { STEPS_OPO, MISSIONS_SECTION, EXEMPLE_OPO, ZMSPCP, MOICP, T1_STEPS } from './opo.js';
import { readOnlyMap } from './carte.js';

let roMap = null;
export function destroyOrdre() { if (roMap) { roMap.remove(); roMap = null; } }

/* ---------- Cadres d'ordre ---------- */
const FRAMES = { SMEPP: STEPS, OPO_CDS: STEPS_OPO };
const EXAMPLES = { SMEPP: EXEMPLE, OPO_CDS: EXEMPLE_OPO };
const frameOf = (m) => FRAMES[m?.cadre] || STEPS;
const isOPO = (m) => m?.cadre === 'OPO_CDS';
const fld = (f) => (Array.isArray(f) ? { k: f[0], l: f[1] } : f);
const sectionOf = (seat) => { const n = +String(seat || '').split('-')[1]; return n ? Math.floor(n / 10) * 10 : null; };
const val = (v) => (v == null ? '' : String(v).trim());

/* ======================================================================
   Onglet « Ma mission » : questionnaire puis mémo
   ====================================================================== */
export function renderMaMission(root) {
  destroyOrdre();
  if (S.mission.statut === 'enregistree' && !S.editing) { renderMemoOwn(root); return; }
  renderStep(root);
}

function progHTML(steps) {
  return `<div class="prog${steps.length > 8 ? ' long' : ''}" aria-label="Progression">` + steps.map((s, i) => `<button class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}" data-go="${i}" title="${esc(s.t)}">${esc(s.k)}</button>`).join('') + '</div>';
}
const area = (path, l, v, ph) => `<label class="f" for="f_${path}">${esc(l)}</label><textarea class="in" id="f_${path}" data-path="${path}"${ph ? ` placeholder="${esc(ph)}"` : ''}>${esc(v || '')}</textarea>`;
const line = (path, l, v, ph) => `<label class="f" for="f_${path}">${esc(l)}</label><input class="in" id="f_${path}" data-path="${path}" value="${esc(v || '')}"${ph ? ` placeholder="${esc(ph)}"` : ''}>`;

function fieldHTML(f0) {
  const f = fld(f0);
  if (f.g) return `<div class="grp">${esc(f.g)}</div>`;
  if (f.special === 'mission') {
    const list = isOPO(S.mission) ? MISSIONS_SECTION : MISSIONS, mm = list.find((x) => x[0] === S.data.mission);
    return `<label class="f" for="mq">${esc(f.l || 'Mission du groupe')}</label><div class="cb"><input class="in" id="mq" role="combobox" aria-expanded="true" aria-controls="mlist" aria-autocomplete="list" placeholder="Tapez pour rechercher (ex. surv…)" autocomplete="off"><ul id="mlist" role="listbox"></ul></div>
      <div id="chosen">${mm ? `<div class="chosen"><b>${esc(mm[0])}</b><div class="note">${esc(mm[1])}</div></div>` : ''}</div>`;
  }
  if (f.special === 'sections') {
    const mine = S.sess.section, sec = S.data.sections || {};
    return `<div class="grp">${esc(f.l)}</div>` + SECTIONS.filter((n) => n !== mine).map((n) => {
      const d = sec[n] || {};
      return `<div class="blk"><p class="blkh">Section ${n}</p>${line(`sections.${n}.mission`, 'Mission', d.mission)}
        <div class="two">${line(`sections.${n}.deb`, "Position en début d'action", d.deb)}${line(`sections.${n}.fin`, "Position en fin d'action", d.fin)}</div></div>`;
    }).join('');
  }
  if (f.special === 'groupes') {
    const grp = S.data.grp || {};
    return `<div class="grp">${esc(f.l)}</div><p class="note">Pour chaque groupe : sa mission (elle détermine son graphisme sur la carte), puis un ordre ZMSPCP (mission statique) ou MOICP (mission dynamique).</p>` +
      groupsOf(S.sess.section).map((n) => {
        const d = grp[n] || {}, mode = d.mode || '';
        const letters = mode === 'zmspcp' ? ZMSPCP : mode === 'moicp' ? MOICP : [];
        return `<div class="blk"><p class="blkh">Groupe ${n}</p>
          <label class="f" for="f_grp.${n}.verbe">Mission du groupe</label>
          <select class="in" id="f_grp.${n}.verbe" data-path="grp.${n}.verbe"><option value="">— Choisir —</option>${MISSIONS.map((m) => `<option ${d.verbe === m[0] ? 'selected' : ''}>${esc(m[0])}</option>`).join('')}</select>
          <label class="f">Format</label>
          <div class="seg three" data-choice="grp.${n}.mode">${[['zmspcp', 'ZMSPCP'], ['moicp', 'MOICP'], ['ne', 'Non engagé']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${mode === v}">${l}</button>`).join('')}</div>
          ${letters.map(([k, l]) => area(`grp.${n}.${k}`, `${l[0]} — ${l}`, d[k])).join('')}</div>`;
      }).join('');
  }
  if (f.type === 'choice') {
    const v = S.data[f.k];
    return `<label class="f">${esc(f.l)}</label><div class="seg wrap" data-choice="${f.k}">${f.opts.map((o) => `<button type="button" data-v="${esc(o)}" aria-pressed="${v === o}">${esc(o)}</button>`).join('')}</div>`;
  }
  if (f.type === 'line') return line(f.k, f.l, S.data[f.k], f.ph);
  return area(f.k, f.l, S.data[f.k], f.ph);
}
function setPath(path, v) {
  const p = path.split('.'); let o = S.data;
  for (let i = 0; i < p.length - 1; i++) { if (typeof o[p[i]] !== 'object' || o[p[i]] === null) o[p[i]] = {}; o = o[p[i]]; }
  o[p[p.length - 1]] = v;
}
const getPath = (path) => path.split('.').reduce((o, k) => (o || {})[k], S.data);
function setStep(root, i) { const steps = frameOf(S.mission); S.step = Math.max(0, Math.min(steps.length - 1, i)); hooks.saveStep(); renderStep(root); scrollTo(0, 0); }

function renderStep(root) {
  const m = S.mission, steps = frameOf(m);
  if (S.step >= steps.length) S.step = 0;
  const st = steps[S.step];
  let body = '';
  if (st.recap) {
    body += `<div class="doc">${docHTML(steps, S.data, { recap: true, seat: m.seat })}</div>`;
    body += `<div class="tools">${isOPO(m) ? '<button class="btn ghost" id="toMap">Ouvrir la carte</button>' : ''}<button class="btn" id="doSave">${m.statut === 'enregistree' ? 'Enregistrer les modifications' : 'Enregistrer la mission'}</button></div>`;
  } else body += (st.mission ? fieldHTML({ special: 'mission', l: 'Mission du groupe' }) : '') + (st.fields || []).map(fieldHTML).join('');

  root.innerHTML = progHTML(steps) + `<div class="step">
      <p class="eyebrow">${isOPO(m) ? 'OPO' : 'SMEPP'} · Mission ${m.numero}${m.statut === 'enregistree' ? ' · modification' : ' · brouillon'}</p>
      <h2>${esc(st.t)}</h2>${st.sub ? `<p class="sub">${esc(st.sub)}</p>` : ''}
      ${S.step === 0 ? `<div class="tools"><button class="btn ghost sm" id="fillEx">Remplir avec l'exemple fictif</button></div>` : ''}
      ${body}</div>
    <div class="nav"><button class="btn ghost" id="prev" ${S.step === 0 ? 'disabled' : ''}>Précédent</button>${st.recap ? '' : '<button class="btn" id="next">Suivant</button>'}</div>`;

  const on = $('.prog .on', root); if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollLeft = on.offsetLeft - 40;
  $$('.prog [data-go]', root).forEach((b) => { b.onclick = () => setStep(root, +b.dataset.go); });
  $$('textarea[data-path]', root).forEach((t) => {
    const fit = () => { t.style.height = 'auto'; t.style.height = Math.max(80, t.scrollHeight + 2) + 'px'; }; fit();
    t.addEventListener('input', () => { setPath(t.dataset.path, t.value); fit(); hooks.save(); });
  });
  $$('input[data-path], select[data-path]', root).forEach((t) => t.addEventListener('input', () => { setPath(t.dataset.path, t.value); hooks.save(); }));
  $$('[data-choice] button', root).forEach((b) => {
    b.onclick = () => {
      const path = b.parentElement.dataset.choice, cur = getPath(path), nv = cur === b.dataset.v ? '' : b.dataset.v;
      setPath(path, nv); hooks.save();
      if (path.endsWith('.mode')) { const y = scrollY; renderStep(root); scrollTo(0, y); return; }
      $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === nv));
    };
  });
  if ($('#mq')) setupCombo();
  const fx = $('#fillEx'); if (fx) fx.onclick = () => { S.data = JSON.parse(JSON.stringify(EXAMPLES[m.cadre] || EXEMPLE)); hooks.save(); renderStep(root); };
  $('#prev').onclick = () => setStep(root, S.step - 1);
  const nx = $('#next'); if (nx) nx.onclick = () => setStep(root, S.step + 1);
  const tm = $('#toMap'); if (tm) tm.onclick = () => hooks.go('carte');
  const ds = $('#doSave'); if (ds) ds.onclick = () => hooks.enregistrer();
}

function setupCombo() {
  const opo = isOPO(S.mission), src = opo ? MISSIONS_SECTION : MISSIONS;
  const q = $('#mq'), ul = $('#mlist'); let act = -1, list = [];
  const draw = () => {
    const v = norm(q.value);
    list = src.filter((m) => norm(m.join(' ')).includes(v)); act = Math.min(act, list.length - 1);
    let fam = '';
    ul.innerHTML = list.length ? list.map((m, i) => {
      const head = opo && m[2] !== fam ? `<li class="fam" aria-hidden="true">${esc((fam = m[2]))}</li>` : '';
      return head + `<li role="option" id="mo${i}" data-i="${i}" aria-selected="${i === act || m[0] === S.data.mission}"><b>${esc(m[0])}</b><small>${esc(m[1])}</small></li>`;
    }).join('') : '<li>Aucune mission ne correspond.</li>';
    q.setAttribute('aria-activedescendant', act >= 0 ? 'mo' + act : '');
  };
  const pick = (m) => { S.data.mission = m[0]; hooks.save(); $('#chosen').innerHTML = `<div class="chosen"><b>${esc(m[0])}</b><div class="note">${esc(m[1])}</div></div>`; q.value = ''; draw(); $('#f_mission_txt')?.focus(); };
  q.addEventListener('input', () => { act = 0; draw(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, list.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && list[act]) { pick(list[act]); e.preventDefault(); }
  });
  ul.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) pick(list[+li.dataset.i]); });
  draw();
}

/* ======================================================================
   Rendu « document » d'un ordre (relecture, lecture, extrait Temps 1)
   ====================================================================== */
function grpLines(d, seat) {
  const own = groupsOf(sectionOf(seat) || 10).map(String), keys = own.concat(Object.keys(d.grp || {}).filter((k) => !own.includes(k)));
  return keys.map((n) => [n, (d.grp || {})[n]]).filter(([, x]) => x && (x.verbe || x.mode || x.m))
    .map(([n, x]) => {
      const letters = x.mode === 'zmspcp' ? ZMSPCP : x.mode === 'moicp' ? MOICP : [];
      return `<div class="docgrp"><p><b>Groupe ${esc(n)}</b>${x.verbe ? ' · ' + esc(x.verbe) : ''}${x.mode ? ` <span class="badge">${x.mode === 'ne' ? 'non engagé' : x.mode.toUpperCase()}</span>` : ''}</p>
        ${letters.filter(([k]) => val(x[k])).map(([k, l]) => `<p><span class="lb">${esc(l)}</span>${esc(x[k])}</p>`).join('')}</div>`;
    }).join('');
}
function sectionsLines(d) {
  return Object.entries(d.sections || {}).filter(([, x]) => x && (val(x.mission) || val(x.deb) || val(x.fin)))
    .map(([n, x]) => `<p><b>Section ${esc(n)}</b> — ${esc(x.mission || '')}${x.deb || x.fin ? `<br><span class="dim">${esc(x.deb || '?')} → ${esc(x.fin || '?')}</span>` : ''}</p>`).join('');
}
// opts : { recap, only: [codes d'écran], extra: [{ titre, keys: [[k, libellé]] }], seat }
export function docHTML(steps, data, opts = {}) {
  const d = data || {};
  const out = steps.filter((s) => !s.recap && (!opts.only || opts.only.includes(s.k))).map((s) => {
    let empty = 0;
    const items = (s.mission ? [{ special: 'mission', l: 'Mission du groupe' }] : []).concat(s.fields || []).map(fld).map((f) => {
      if (f.g) return { g: true, h: `<p class="docg">${esc(f.g)}</p>` };
      let h = '';
      if (f.special === 'mission') h = val(d.mission) ? `<p><span class="lb">${esc(f.l)}</span> <b>${esc(d.mission)}</b></p>` : '';
      else if (f.special === 'sections') { const x = sectionsLines(d); h = x ? `<p class="docg">${esc(f.l)}</p>${x}` : ''; }
      else if (f.special === 'groupes') { const x = grpLines(d, opts.seat); h = x ? `<p class="docg">${esc(f.l)}</p>${x}` : ''; }
      else h = val(d[f.k]) ? `<p><span class="lb">${esc(f.l)}</span>${esc(d[f.k])}</p>` : '';
      if (!h) empty++;
      return { h };
    });
    // un intertitre n'est gardé que s'il est suivi d'au moins un champ renseigné
    const rows = items.filter((it, i) => { if (!it.h) return false; if (!it.g) return true; const nx = items.slice(i + 1).find((n) => n.h); return !!nx && !nx.g; }).map((it) => it.h).join('');
    if (!rows && !opts.recap) return '';
    const title = `${/^[0-9]/.test(s.k) ? s.k.replace('+', '') + ' — ' : ''}${s.t}${s.sub && !/^\d \/ \d$/.test(s.sub) ? ' ' + s.sub : ''}`;
    return `<section><h3>${esc(title)}</h3>${rows || '<p class="vide">Rien de renseigné.</p>'}${opts.recap && empty && rows ? `<p class="note">${empty} champ${empty > 1 ? 's' : ''} non renseigné${empty > 1 ? 's' : ''}.</p>` : ''}</section>`;
  });
  const extra = (opts.extra || []).map((x) => {
    const rows = x.keys.filter(([k]) => val(d[k])).map(([k, l]) => `<p><span class="lb">${esc(l)}</span>${esc(d[k])}</p>`).join('');
    return `<section><h3>${esc(x.titre)}</h3>${rows || '<p class="vide">Rien de renseigné.</p>'}</section>`;
  });
  return out.join('') + extra.join('');
}

/* ---------- Mémo SMEPP (CDG) ---------- */
function memoSMEPP(d) {
  const v = (k) => (d[k] ? `<p>${esc(d[k])}</p>` : '<p class="vide">Non renseigné</p>');
  const lv = (l, k) => `<p><span class="lb">${esc(l)}</span>${d[k] ? esc(d[k]) : '<i>non renseigné</i>'}</p>`;
  return `<div class="kp">
    <section class="hi"><h3>Comptes rendus attendus</h3>${v('cat_cr')}</section>
    <section class="hi"><h3>Liaisons</h3>${v('liaisons')}</section>
    <section><h3>Ennemi</h3>${lv('Initial', 'eni_i')}${lv('Secondaire', 'eni_s')}${lv('Total', 'eni_t')}</section>
    <section><h3>Articulation et missions aux équipes</h3>${lv('Articulation', 'artic')}${lv('Missions', 'mis_eq')}</section>
    <section><h3>Conduite à tenir</h3>${lv('EVASAN', 'cat_evasan')}${lv("Règles d'engagement", 'cat_re')}</section>
    <section><h3>Place du groupe et du chef</h3>${lv('Groupe', 'place_gr')}${lv('Chef', 'place_chef')}${lv('Adjoint', 'place_adj')}</section>
    <section><h3>Environnement</h3>${lv('Amis', 'ami')}${lv('Météo', 'meteo')}${lv('Population', 'popu')}</section>
  </div>`;
}
/* ---------- Mémo OPO (CDS) : points clés ---------- */
function memoOPO(d, seat) {
  const lv = (l, k) => (val(d[k]) ? `<p><span class="lb">${esc(l)}</span>${esc(d[k])}</p>` : '');
  const card = (t, h, hi) => `<section${hi ? ' class="hi"' : ''}><h3>${esc(t)}</h3>${h || '<p class="vide">Non renseigné</p>'}</section>`;
  return `<div class="kp">
    ${card('Effet majeur', lv('Je veux', 'effet'), true)}
    ${card('Temps 1', lv('1er temps', 't1'), true)}
    ${card('Missions des groupes (temps 1)', lv('SOA', 'soa') + grpLines(d, seat), true)}
    ${card('Coordination', lv('Lignes de coordination', 'lima') + lv('Limites entre groupes', 'lim_grp') + lv('Ouverture du feu', 'feu_ouv') + lv('LATTA', 'latta'))}
    ${card('Liaisons', lv('Régime radio', 'radio') + lv('Réseaux', 'evf') + lv('Indicatifs', 'indicatifs'))}
    ${card('EVASAN', lv('Regroupement', 'evasan_reg') + lv('Ramassage', 'evasan_ram'))}
    ${card('Repli', lv('Repli', 'repli') + lv('Itinéraire', 'repli_iti') + lv('Point de regroupement', 'repli_pr'))}
    ${card('Horaires', lv('Horaires', 'horaires'))}
  </div>`;
}
export function resume(d, cadre, notes) {
  const L = cadre === 'OPO_CDS'
    ? [`OPO — ${d.mission || ''} : ${d.mission_txt || ''}`, `Je veux : ${d.effet || '-'}`, `1er temps : ${d.t1 || '-'}`,
      ...Object.entries(d.grp || {}).filter(([, x]) => x && x.verbe).map(([n, x]) => `Groupe ${n} : ${x.verbe}${x.m ? ' — ' + x.m : ''}`),
      `Coordination : ${d.lima || '-'}`, `Radio : ${d.radio || '-'}${d.indicatifs ? ' — ' + d.indicatifs : ''}`, `EVASAN : ${d.evasan_reg || '-'}`, `Horaires : ${d.horaires || '-'}`]
    : [`MISSION ${d.mission || ''} — ${d.mission_txt || ''}`, `Comptes rendus : ${d.cat_cr || '-'}`, `Liaisons : ${d.liaisons || '-'}`,
      `EVASAN : ${d.cat_evasan || '-'}`, `Règles d'engagement : ${d.cat_re || '-'}`, `Place du chef : ${d.place_chef || '-'}`];
  return [...L, ...((notes || []).length ? ['Notes :', ...notes.slice().reverse().map((n) => `${n.h} ${n.t}`)] : [])].join('\n');
}
const headHTML = (d) => `${d.mission ? `<span class="verb">${esc(d.mission)}</span>` : ''}<p class="mtxt">${esc(d.mission_txt || 'Libellé de mission non renseigné.')}</p>`;

function renderMemoOwn(root) {
  const m = S.mission, opo = isOPO(m);
  root.innerHTML = `<div class="fiche">
    <p class="eyebrow">${opo ? 'OPO' : 'SMEPP'} · Mission ${m.numero} · enregistrée${m.saved_at ? ' le ' + esc(stamp(new Date(m.saved_at))) : ''}</p>
    ${headHTML(S.data)}
    ${opo ? '<div id="romap" class="map ro" aria-label="Carte de la section, temps 1"></div>' : ''}
    ${opo ? memoOPO(S.data, m.seat) : memoSMEPP(S.data)}
    ${opo ? `<details class="full"><summary>Ordre complet</summary><div class="doc">${docHTML(STEPS_OPO, S.data, { seat: m.seat })}</div></details>` : ''}
    <p class="note" id="fmsg" role="status"></p>
  </div>
  <div class="nav"><button class="btn ghost" id="fcopy">Copier</button><button class="btn" id="fedit">Modifier l'ordre</button></div>`;
  $('#fedit').onclick = () => { S.editing = true; S.step = 0; renderStep(root); scrollTo(0, 0); };
  $('#fcopy').onclick = () => copyText(resume(S.data, m.cadre, S.notes)).then(() => { $('#fmsg').textContent = 'Résumé copié.'; }, () => { $('#fmsg').textContent = 'Copie impossible ici.'; });
  if (opo) roMap = readOnlyMap($('#romap'), S.els, S.zone);
}

/* ======================================================================
   Ordre consulté (lecture seule) et extrait « Temps 1 »
   ====================================================================== */
export function renderOrdreLecture(root, row, onBack) {
  destroyOrdre();
  const d = row.data || {}, opo = row.cadre === 'OPO_CDS';
  root.innerHTML = `<div class="fiche">
    <div class="backrow"><button class="btn ghost sm" id="back">‹ Retour</button><span class="eyebrow">${esc(seatLabel(row.seat, true))} · ${opo ? 'OPO' : 'SMEPP'} · Mission ${row.numero}</span></div>
    ${headHTML(d)}
    <p class="note">Ordre enregistré${row.saved_at ? ' le ' + esc(stamp(new Date(row.saved_at))) : ''} · lecture seule</p>
    ${opo ? `<div id="romap" class="map ro" aria-label="Carte de la section, temps 1"></div><div class="doc">${docHTML(STEPS_OPO, d, { seat: row.seat })}</div>` : memoSMEPP(d)}
  </div>`;
  $('#back').onclick = onBack;
  if (opo) roMap = readOnlyMap($('#romap'), row.els || [], row.zone);
}
export function renderTemps1(root, t, onBack) {
  destroyOrdre();
  const d = t.data || {};
  root.innerHTML = `<div class="fiche">
    ${onBack ? `<div class="backrow"><button class="btn ghost sm" id="back">‹ Retour</button><span class="eyebrow">${esc(seatLabel(t.seat, true))} · Temps 1 · Mission ${t.numero}</span></div>` : ''}
    ${headHTML(d)}
    <p class="note">Extrait de l'OPO de votre chef de section${t.saved_at ? ', enregistré le ' + esc(stamp(new Date(t.saved_at))) : ''} : parties 1 et 2, effet majeur et temps 1.</p>
    <div id="romap" class="map ro" aria-label="Carte de la section, temps 1"></div>
    <div class="doc">${docHTML(STEPS_OPO, d, { only: T1_STEPS, seat: t.seat, extra: [{ titre: '3A — Effet majeur et temps 1', keys: [['effet', 'Je veux — effet majeur'], ['t1', 'Dans un 1er temps']] }] })}</div>
  </div>`;
  const b = $('#back'); if (b) b.onclick = onBack;
  roMap = readOnlyMap($('#romap'), t.els || [], t.zone);
}
