// État partagé de l'application.
// data / els / zone / notes sont les champs de la mission en cours (S.mission).
export const S = {
  user: null,        // id Supabase de l'utilisateur connecté
  profile: null,     // { identifiant, mode, taille }
  mode: 'jour',
  taille: 'normal',
  sess: null,        // { session_id, code, expires_at, role, section, groupe, seat }
  mission: null,     // ligne « missions » en cours (la sienne)
  data: {}, els: [], zone: null, notes: [],
  step: 0,           // étape du questionnaire
  editing: false,    // modification d'un ordre déjà enregistré
  tab: 'mission',    // carte | note | mission
  view: null,        // null (onglets) | { type: 'backlog' } | { type: 'ordre', id }
};

// Fonctions fournies par main.js aux autres modules.
export const hooks = {
  save: () => {},        // enregistrement automatique (différé)
  enregistrer: () => {}, // « Enregistrer la mission »
  newMission: () => {},
  go: () => {},          // changer d'onglet
};
