import { spawnSync } from 'node:child_process';
import { loadEnv } from 'vite';
const target = process.argv[2] || 'android';
if (target !== 'android') throw new Error('A distribuição atual é exclusiva por APK Android; não há build web/desktop/iOS.');
const values = loadEnv('production', process.cwd(), 'VITE_');
const env = { ...process.env, ...values, VITE_APP_ENV: 'production', VITE_ENABLE_DEMO: 'false', VITE_RUNTIME_TARGET: target };
for (const args of [['node_modules/typescript/bin/tsc','-b'], ['node_modules/vite/bin/vite.js','build']]) {
  const result = spawnSync(process.execPath, args, { env, stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) process.exit(result.status || 1);
}
