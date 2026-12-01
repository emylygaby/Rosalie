import { describe, expect, it, vi, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require=createRequire(import.meta.url);
const { externalUrl, localUrl } = require('../desktop/navigation.cjs');
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.resetModules();});
describe('aplicativos e produção',()=>{
  it('desktop mantém somente a origem interna como navegação privilegiada',()=>{
    expect(localUrl('app://rosalie/planner')).toBe(true);
    for(const value of ['app://outro/','file:///C:/Windows','https://rosalie.example','javascript:alert(1)','app://senha:segredo@rosalie'])expect(localUrl(value)).toBe(false);
  });
  it('links externos não executam esquemas locais nem URLs com credenciais',()=>{
    expect(externalUrl('https://loja.example/item')).toBe(true);expect(externalUrl('mailto:privacidade@example.test')).toBe(true);
    for(const value of ['http://loja.example','file:///C:/arquivo.exe','javascript:alert(1)','data:text/html,oi','https://user:pass@loja.example'])expect(externalUrl(value)).toBe(false);
  });
  it('produção não habilita a demonstração por omissão',async()=>{
    vi.stubEnv('VITE_APP_ENV','production');vi.stubEnv('VITE_ENABLE_DEMO','');
    const config=await import('../src/runtime');expect(config.productionMode).toBe(true);expect(config.demoEnabled).toBe(false);
  });
  it('callbacks de aplicativos usam HTTPS público, sem app:// nem localhost',async()=>{
    vi.stubEnv('VITE_APP_ENV','production');vi.stubEnv('VITE_PUBLIC_APP_URL','https://rosalie.example');
    const config=await import('../src/runtime');expect(config.authRedirect('/redefinir-senha')).toBe('https://rosalie.example/redefinir-senha');expect(config.authRedirect('/login')).toBe('https://rosalie.example/login');
  });
  it('desenvolvimento preserva a demonstração e os callbacks locais',async()=>{
    vi.stubEnv('VITE_APP_ENV','development');vi.stubEnv('VITE_ENABLE_DEMO','');vi.stubGlobal('window',{location:{origin:'http://127.0.0.1:5173'}});
    const config=await import('../src/runtime');expect(config.demoEnabled).toBe(true);expect(config.authRedirect('/login')).toBe('http://127.0.0.1:5173/login');
  });
  it('mobile usa arquivos locais e bloqueia backup Android e tráfego HTTP',()=>{
    const config=readFileSync('capacitor.config.ts','utf8');expect(config).not.toContain('server: { url:');expect(config).toContain("webDir: 'dist-native'");
    const manifest=readFileSync('android/app/src/main/AndroidManifest.xml','utf8');expect(manifest).toContain('android:allowBackup="false"');expect(manifest).toContain('android:usesCleartextTraffic="false"');
  });
});
