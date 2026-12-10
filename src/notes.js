import { $, esc, hhmm, stamp } from './util.js';
import { S, hooks } from './state.js';

/* Onglet « Note » : notes horodatées de la mission en cours */
export function renderNotes(root) {
  const m = S.mission;
  root.innerHTML = `<div class="step">
    <p class="eyebrow">Mission ${m.numero}${S.data.mission ? ' · ' + esc(S.data.mission) : ''}</p>
    <h2>Notes</h2>
    <div class="nadd"><textarea class="in" id="ntxt" placeholder="Saisir une note (observation, CR reçu, modification…)"></textarea><button class="btn" id="nadd">Ajouter</button></div>
    <ul class="nlist" id="nlist"></ul>
    <p class="note">Ajout de photos : prévu dans une version ultérieure.</p>
  </div>`;
  const draw = () => {
    $('#nlist').innerHTML = (S.notes || []).length
      ? S.notes.map((n, i) => `<li><time>${esc(n.h)}</time><p>${esc(n.t)}</p><button data-dn="${i}" aria-label="Supprimer la note">✕</button></li>`).join('')
      : '<li class="empty-li">Aucune note pour cette mission.</li>';
  };
  const add = () => {
    const t = $('#ntxt').value.trim(); if (!t) return; const d = new Date();
    S.notes = [{ h: hhmm(d), j: stamp(d), t }, ...(S.notes || [])]; $('#ntxt').value = ''; hooks.save(); draw();
  };
  $('#nadd').onclick = add;
  $('#ntxt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); } });
  $('#nlist').onclick = (e) => { const b = e.target.closest('[data-dn]'); if (!b) return; S.notes.splice(+b.dataset.dn, 1); hooks.save(); draw(); };
  draw();
}
