import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadEnv } from 'vite';
const target = process.argv[2] || 'web';
if (!['web','native'].includes(target)) throw new Error('Use web ou native.');
const config = JSON.parse(readFileSync('deployment/app-config.json', 'utf8'));
const values = loadEnv('production', process.cwd(), 'VITE_');
const env = { ...process.env, ...values, VITE_APP_ENV: 'production', VITE_ENABLE_DEMO: 'false', VITE_RUNTIME_TARGET: target, VITE_PUBLIC_APP_URL: values.VITE_PUBLIC_APP_URL || config.publicUrl };
for (const args of [['node_modules/typescript/bin/tsc','-b'], ['node_modules/vite/bin/vite.js','build']]) {
  const result = spawnSync(process.execPath, args, { env, stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) process.exit(result.status || 1);
}
