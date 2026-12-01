import { defineConfig, loadEnv } from 'vite';
import { writeFileSync } from 'node:fs';
import { assertNoPrivateFrontendEnv, validatePublicBackend } from './src/security';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import appConfig from './deployment/app-config.json';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  assertNoPrivateFrontendEnv(env);
  const url = env.VITE_SUPABASE_URL || '', key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';
  validatePublicBackend(url, key);
  const release = env.VITE_APP_ENV === 'production';
  const native = env.VITE_RUNTIME_TARGET === 'native';
  if (release && (!url || !key)) throw new Error('Produção exige URL e chave pública do Supabase.');
  if (release) {
    const appUrl = new URL(env.VITE_PUBLIC_APP_URL || appConfig.publicUrl);
    if (appUrl.protocol !== 'https:' || appUrl.username || appUrl.password || appUrl.search || appUrl.hash || appUrl.pathname !== '/') throw new Error('Configure uma origem HTTPS para o aplicativo público.');
  }
  const origin = url ? new URL(url).origin : '';
  const csp = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${origin}; font-src 'self'; connect-src 'self' ${origin} ${origin.replace('https:', 'wss:')}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`;
  const headers = { 'Content-Security-Policy': csp, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'Cache-Control': 'no-store' };
  return {
    plugins: [react(), tailwindcss(), {
      name: 'rosalie-security-headers',
      transformIndexHtml(html) { return native ? html.replace('</head>', `<meta http-equiv="Content-Security-Policy" content="${csp.replace("frame-ancestors 'none'; ", '')}"></head>`) : html; },
      writeBundle() {
      const output = native ? 'dist-native' : 'dist';
      writeFileSync(output + '/security-headers.json', JSON.stringify(headers));
      writeFileSync(output + '/_headers', '/*\n' + Object.entries({ ...headers, 'Content-Security-Policy': csp + '; upgrade-insecure-requests', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }).map(([k,v]) => `  ${k}: ${v}`).join('\n') + '\n');
    } }],
    // HMR do Vite usa scripts de desenvolvimento; a CSP estrita é validada no preview da build.
    server: { headers: { 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }, watch: { ignored: ['**/.npm-cache/**','**/android/**','**/ios/**','**/releases/**','**/dist-native/**','**/.sites-checkout/**'] } },
    preview: { headers },
    optimizeDeps: { entries: ['index.html'], include: ['@capacitor/core', '@capacitor/app', '@capacitor/filesystem', '@capacitor/share'] },
    build: { outDir: native ? 'dist-native' : 'dist', rollupOptions: { output: { manualChunks: { charts: ['recharts'] } } } },
  };
});
