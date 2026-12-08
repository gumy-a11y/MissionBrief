import { defineConfig, loadEnv } from 'vite';

// Accepte les noms de variables posés à la main (VITE_…) comme ceux créés par
// l'intégration Supabase de Vercel (NEXT_PUBLIC_… / SUPABASE_…).
// Seules l'URL et la clé publique (publishable / anon) sont lues : jamais la clé service_role.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const clean = (v) => String(v || '').trim().replace(/^["']|["']$/g, '').trim();
  const pick = (...names) => clean(names.map((n) => env[n]).find((v) => clean(v)));
  return {
    build: { chunkSizeWarningLimit: 1500 },
    define: {
      __SB_URL__: JSON.stringify(pick('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')),
      __SB_KEY__: JSON.stringify(pick(
        'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY',
        'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY',
      )),
    },
  };
});
