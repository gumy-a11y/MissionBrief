import { defineConfig, loadEnv } from 'vite';

// Accepte les noms de variables posés à la main (VITE_…) comme ceux créés par
// l'intégration Supabase de Vercel (NEXT_PUBLIC_… / SUPABASE_…).
// Seules l'URL et la clé publique (publishable / anon) sont lues : jamais la clé service_role.
// Valeurs par défaut du projet Supabase « Mission Brief ».
// La clé publishable est publique par conception (elle est envoyée au navigateur) :
// la protection des données repose sur les règles RLS de la base.
const DEFAULT_URL = 'https://wbdchsrudeapybpdwkjr.supabase.co';
const DEFAULT_KEY = 'sb_publishable_l0_iX5GZwOV86zWHf1TxxA_O6nDGo0i';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const clean = (v) => String(v || '').trim().replace(/^["']|["']$/g, '').trim();
  const pick = (...names) => clean(names.map((n) => env[n]).find((v) => clean(v)));
  return {
    build: { chunkSizeWarningLimit: 1500 },
    define: {
      __SB_URL__: JSON.stringify(pick('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL') || DEFAULT_URL),
      __SB_KEY__: JSON.stringify(pick(
        'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY',
        'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY',
      ) || DEFAULT_KEY),
    },
  };
});
