import { loadEnv } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import config from '../deployment/app-config.json' with { type: 'json' };
const env = loadEnv('production', process.cwd(), 'VITE_');
const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Configure somente URL e chave pública do Supabase.');
const checks = [
  ['anonymousProfilesBlocked', '/rest/v1/profiles?select=user_id&limit=0', {}],
  ['snapshotAnonymousBlocked', '/rest/v1/rpc/rosalie_load', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }],
  ['authSettings', '/auth/v1/settings', {}],
  ['deleteAccountCors', '/functions/v1/delete-account', { method: 'OPTIONS', headers: { Origin: config.androidOrigin, 'Access-Control-Request-Method': 'POST' } }],
  ['deleteAccountOtherOriginBlocked', '/functions/v1/delete-account', { method: 'OPTIONS', headers: { Origin: 'https://untrusted.example.invalid', 'Access-Control-Request-Method': 'POST' } }],
];
const results = [];
for (const [name, path, options] of checks) {
  try {
    // A chave publicável vai em apikey; não é um JWT de usuário.
    const response = await fetch(url.replace(/\/$/, '') + path, { ...options, headers: { apikey: key, ...options.headers }, signal: AbortSignal.timeout(15000) });
    const out = { check: name, status: response.status, passed: false };
    if (name === 'authSettings' && response.ok) {
      const value = await response.json();
      out.signupEnabled = !value.disable_signup; out.emailConfirmationRequired = !value.mailer_autoconfirm;
      out.passed = out.signupEnabled && out.emailConfirmationRequired;
    } else if (name === 'deleteAccountCors') {
      out.allowedOrigin = response.headers.get('access-control-allow-origin') === config.androidOrigin;
      out.passed = response.status === 204 && out.allowedOrigin;
      if (response.status === 404) out.action = 'Implante delete-account no projeto Supabase.';
    } else if (name === 'deleteAccountOtherOriginBlocked') out.passed = response.status === 403 && !response.headers.has('access-control-allow-origin');
    else out.passed = [401, 403].includes(response.status);
    results.push(out);
  } catch (e) { results.push({ check: name, status: 'connection-failed', reason: e.cause?.code || e.name, passed: false }); }
}
mkdirSync('releases/android', { recursive: true });
writeFileSync('releases/android/backend-check.json', JSON.stringify({ checkedAt: new Date().toISOString(), backend: new URL(url).origin, results }, null, 2));
for (const result of results) console.log(JSON.stringify(result));
if (results.some(r => !r.passed)) process.exitCode = 1;
