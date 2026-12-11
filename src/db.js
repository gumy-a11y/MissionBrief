import { createClient } from '@supabase/supabase-js';

/* global __SB_URL__, __SB_KEY__ */
const url = __SB_URL__; // injectés à la construction (voir vite.config.js)
const key = __SB_KEY__;

export const sb = url && key ? createClient(url, key) : null;

// Supabase exige une adresse mail : l'identifiant est converti en adresse interne, jamais affichée.
const DOMAIN = import.meta.env.VITE_AUTH_EMAIL_DOMAIN || 'missionbrief.app';
const idToEmail = (id) => `${id}@${DOMAIN}`;

export const ID_RE = /^[a-z0-9._-]{3,30}$/;

const CODES = {
  CODE_INCONNU: 'Code mission inconnu. Vérifiez la saisie.',
  SESSION_EXPIREE: 'Cette session a expiré (30 jours après sa création).',
  PLACE_OCCUPEE: 'Cette place est déjà prise dans la session par un autre utilisateur.',
  ROLE_INVALIDE: 'Rôle ou numéro invalide.',
  NON_MEMBRE: "Vous n'êtes pas membre de cette session.",
  NON_CONNECTE: 'Vous devez être connecté.',
  CADRE_INDISPONIBLE: "Le cadre d'ordre du CDU arrive en V4.",
};

function frError(e) {
  const m = (e && e.message) || '';
  for (const k of Object.keys(CODES)) if (m.includes(k)) return new Error(CODES[k]);
  if (/signups? (are|is) (disabled|not allowed)/i.test(m)) return new Error("Création de compte désactivée sur le serveur : activez le fournisseur Email et l'inscription des nouveaux utilisateurs dans Supabase.");
  if (/invalid login credentials/i.test(m)) return new Error('Identifiant ou mot de passe incorrect.');
  if (/already registered|already exists/i.test(m)) return new Error('Cet identifiant est déjà utilisé.');
  if (/email not confirmed/i.test(m)) return new Error("Compte non activé : la confirmation d'e-mail doit être désactivée dans Supabase.");
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return new Error('Mot de passe trop faible (8 caractères minimum).');
  if (/database error/i.test(m)) return new Error('Création du compte refusée par le serveur (identifiant invalide ou déjà utilisé).');
  if (/fetch|network/i.test(m)) return new Error('Serveur injoignable. Vérifiez la connexion réseau.');
  if (/rate limit/i.test(m)) return new Error('Trop de tentatives. Réessayez dans quelques minutes.');
  if (/function .* does not exist|relation .* does not exist|schema cache/i.test(m)) return new Error('Base de données non à jour : exécutez le script supabase/migrations/0002_v2_sessions.sql.');
  return new Error(m || 'Erreur inattendue.');
}
const ok = ({ data, error }) => { if (error) throw frError(error); return data; };

/* ---------- Comptes ---------- */
export async function signUp(id, password) {
  const { data, error } = await sb.auth.signUp({ email: idToEmail(id), password, options: { data: { identifiant: id } } });
  if (error) throw frError(error);
  if (!data.session) throw new Error("Compte créé mais non activé : désactivez la confirmation d'e-mail dans Supabase (Authentication > Sign In / Providers > Email).");
  return data.user;
}
export async function signIn(id, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: idToEmail(id), password });
  if (error) throw frError(error);
  return data.user;
}
export async function signOut() { if (sb) await sb.auth.signOut(); }
export async function currentUser() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ? data.session.user : null;
}
export async function loadProfile(user) {
  const { data } = await sb.from('profiles').select('identifiant, mode, taille').eq('id', user.id).maybeSingle();
  return data || { identifiant: (user.user_metadata || {}).identifiant || '', mode: null, taille: null };
}
export async function savePrefs(userId, prefs) { if (sb) await sb.from('profiles').update(prefs).eq('id', userId); }

/* ---------- Sessions ---------- */
export const createSession = async () => ok(await sb.rpc('create_session'));
export const sessionInfo = async (code) => ok(await sb.rpc('session_info', { p_code: code }));
export const joinSession = async (code, role, section, groupe) =>
  ok(await sb.rpc('join_session', { p_code: code, p_role: role, p_section: section ?? null, p_groupe: groupe ?? null }));
export async function mySessions() {
  const rows = ok(await sb.from('members').select('role, section, groupe, seat, joined_at, sessions(id, code, expires_at)').order('joined_at', { ascending: false }));
  const now = Date.now();
  return (rows || []).filter((r) => r.sessions && new Date(r.sessions.expires_at).getTime() > now)
    .map((r) => ({ session_id: r.sessions.id, code: r.sessions.code, expires_at: r.sessions.expires_at, role: r.role, section: r.section, groupe: r.groupe, seat: r.seat }));
}

/* ---------- Missions ---------- */
const LIST_COLS = 'id, author, seat, role, section, groupe, numero, statut, verbe, updated_at, saved_at';
export const listMissions = async (sessionId) =>
  ok(await sb.from('missions').select(LIST_COLS).eq('session_id', sessionId).order('seat').order('numero'));
export const getMission = async (id) => ok(await sb.from('missions').select('*').eq('id', id).maybeSingle());
export const createMission = async (sessionId) =>
  ok(await sb.from('missions').insert({ session_id: sessionId }).select('*').single());
export const temps1Section = async (sessionId) => ok(await sb.rpc('temps1_section', { p_session: sessionId })) || [];
export async function updateMission(id, patch) { ok(await sb.from('missions').update(patch).eq('id', id)); }
export async function deleteMission(id) { ok(await sb.from('missions').delete().eq('id', id)); }
