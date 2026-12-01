// Mantém o atalho antigo sem voltar a gerar web, EXE ou projeto de distribuição iOS.
import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, ['scripts/build-android.mjs'], { stdio: 'inherit', env: process.env, windowsHide: true });
process.exit(result.status ?? 1);
