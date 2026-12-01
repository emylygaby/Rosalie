import { defineConfig, loadEnv } from 'vite';
import { writeFileSync } from 'node:fs';
import { assertNoPrivateFrontendEnv, validatePublicBackend } from './src/security';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  assertNoPrivateFrontendEnv(env);
  const url = env.VITE_SUPABASE_URL || '', key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';
  validatePublicBackend(url, key);
  const release = env.VITE_APP_ENV === 'production';
  const native = env.VITE_RUNTIME_TARGET === 'android';
  if (command === 'build' && (!release || !native)) throw new Error('A distribuição é exclusiva por APK. Use npm run build:native para preparar os arquivos Android.');
  if (release && (!url || !key)) throw new Error('Produção exige URL e chave pública do Supabase.');
  const origin = url ? new URL(url).origin : '';
  const csp = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${origin}; font-src 'self'; connect-src 'self' ${origin} ${origin.replace('https:', 'wss:')}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`;
  const headers = { 'Content-Security-Policy': csp, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'Cache-Control': 'no-store' };
  return {
    plugins: [react(), tailwindcss(), {
      name: 'rosalie-security-headers',
      transformIndexHtml(html) { return native ? html.replace('</head>', `<meta http-equiv="Content-Security-Policy" content="${csp.replace("frame-ancestors 'none'; ", '')}"></head>`) : html; },
      writeBundle() {
      const output = 'dist-native';
      writeFileSync(output + '/security-headers.json', JSON.stringify(headers));
    } }],
    // HMR do Vite usa scripts de desenvolvimento; a CSP estrita é validada no preview da build.
    server: { headers: { 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }, watch: { ignored: ['**/.npm-cache/**','**/android/**','**/ios/**','**/releases/**','**/dist-native/**','**/.sites-checkout/**'] } },
    preview: { headers },
    optimizeDeps: { entries: ['index.html'], include: ['@capacitor/core', '@capacitor/app', '@capacitor/filesystem', '@capacitor/share'] },
    build: { outDir: 'dist-native', rollupOptions: { output: { manualChunks: { charts: ['recharts'] } } } },
  };
});
