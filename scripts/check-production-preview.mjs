import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '5178', '--strictPort'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Preview local indisponível')), 15000);
    server.once('exit', () => { clearTimeout(timer); reject(new Error('Preview encerrou')); });
    server.stdout.on('data', chunk => { if (chunk.toString().includes('5178')) { clearTimeout(timer); resolve(); } });
  });
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage(), errors = [], backendRequests = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://*.supabase.co/**', route => { backendRequests.push(route.request().url()); return route.abort(); });
  for (const route of ['/', '/login', '/privacidade', '/redefinir-senha']) {
    await page.goto('http://127.0.0.1:5178' + route);
    await page.getByRole('heading', { name: 'Disponível no aplicativo Android', exact: true }).waitFor();
    assert.equal(await page.locator('input').count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Conhecer a demonstração' }).count(), 0);
    assert.match(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'), /object-src 'none'/);
  }
  assert.deepEqual(errors, []); assert.deepEqual(backendRequests, []);
  mkdirSync('releases/android', { recursive: true });
  writeFileSync('releases/android/browser-check.json', JSON.stringify({ productionBrowserBlocked: true, authInitialized: false, backendRequests: backendRequests.length, checkedAt: new Date().toISOString() }, null, 2));
  console.log('Build Android: navegador bloqueado nas quatro rotas, sem formulários nem requisições ao Supabase.');
} finally { await browser?.close(); server.kill(); }
