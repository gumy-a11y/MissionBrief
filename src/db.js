import { createClient } from '@supabase/supabase-js';

/* global __SB_URL__, __SB_KEY__ */
const url = __SB_URL__; // injectés à la construction (voir vite.config.js)
const key = __SB_KEY__;

export const sb = url && key ? createClient(url, key) : null;

// Supabase exige une adresse mail : l'identifiant est converti en adresse interne, jamais affichée.
const DOMAIN = import.meta.env.VITE_AUTH_EMAIL_DOMAIN || 'missionbrief.app';
const idToEmail = (id) => `${id}@${DOMAIN}`;

export const ID_RE = /^[a-z0-9._-]{3,30}$/;

function frError(e) {
  const m = (e && e.message) || '';
  if (/signups? (are|is) (disabled|not allowed)/i.test(m)) return new Error("Création de compte désactivée sur le serveur : activez le fournisseur Email et l'inscription des nouveaux utilisateurs dans Supabase.");
  if (/invalid login credentials/i.test(m)) return new Error('Identifiant ou mot de passe incorrect.');
  if (/already registered|already exists/i.test(m)) return new Error('Cet identifiant est déjà utilisé.');
  if (/email not confirmed/i.test(m)) return new Error("Compte non activé : la confirmation d'e-mail doit être désactivée dans Supabase.");
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return new Error('Mot de passe trop faible (8 caractères minimum).');
  if (/database error/i.test(m)) return new Error('Création du compte refusée par le serveur (identifiant invalide ou déjà utilisé).');
  if (/fetch|network/i.test(m)) return new Error('Serveur injoignable. Vérifiez la connexion réseau.');
  if (/rate limit/i.test(m)) return new Error('Trop de tentatives. Réessayez dans quelques minutes.');
  return new Error(m || 'Erreur inattendue.');
}

export async function signUp(id, password, role) {
  const { data, error } = await sb.auth.signUp({
    email: idToEmail(id),
    password,
    options: { data: { identifiant: id, role } },
  });
  if (error) throw frError(error);
  if (!data.session) throw new Error("Compte créé mais non activé : désactivez la confirmation d'e-mail dans Supabase (Authentication > Sign In / Providers > Email).");
  return data.user;
}

export async function signIn(id, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email: idToEmail(id), password });
  if (error) throw frError(error);
  return data.user;
}

export async function signOut() {
  if (sb) await sb.auth.signOut();
}

export async function currentUser() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ? data.session.user : null;
}

export async function loadProfile(user) {
  const meta = user.user_metadata || {};
  const fallback = { identifiant: meta.identifiant || '', role: meta.role || 'CDG', mode: null, taille: null };
  const { data, error } = await sb.from('profiles').select('identifiant, role, mode, taille').eq('id', user.id).maybeSingle();
  if (error || !data) return fallback;
  return data;
}

export async function savePrefs(userId, prefs) {
  if (!sb) return;
  await sb.from('profiles').update(prefs).eq('id', userId);
}

export async function upsertMission(m) {
  const { error } = await sb.from('missions').upsert({ ...m, cadre: 'SMEPP' });
  if (error) throw frError(error);
}

export async function updateNotes(id, notes) {
  const { error } = await sb.from('missions').update({ notes }).eq('id', id);
  if (error) throw frError(error);
}
