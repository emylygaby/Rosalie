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
  it('a interface de produção aceita Android e bloqueia navegador, desktop e iOS',async()=>{
    vi.stubEnv('VITE_APP_ENV','production');vi.stubEnv('VITE_RUNTIME_TARGET','android');
    const config=await import('../src/runtime');expect(config.appRuntimeAllowed('android')).toBe(true);
    for(const platform of ['web','ios','electron',''])expect(config.appRuntimeAllowed(platform)).toBe(false);
  });
  it('desenvolvimento permite conferir a interface localmente no navegador',async()=>{
    vi.stubEnv('VITE_APP_ENV','development');vi.stubEnv('VITE_ENABLE_DEMO','');vi.stubGlobal('window',{location:{origin:'http://127.0.0.1:5173'}});
    const config=await import('../src/runtime');expect(config.demoEnabled).toBe(true);expect(config.appRuntimeAllowed('web')).toBe(true);
  });
  it('produção ignora tentativa de habilitar demonstração por variável',async()=>{
    vi.stubEnv('VITE_APP_ENV','production');vi.stubEnv('VITE_ENABLE_DEMO','true');
    const config=await import('../src/runtime');expect(config.demoEnabled).toBe(false);
  });
  it('mobile usa arquivos locais e bloqueia backup Android e tráfego HTTP',()=>{
    const config=readFileSync('capacitor.config.ts','utf8');expect(config).not.toContain('server: { url:');expect(config).toContain("webDir: 'dist-native'");
    const manifest=readFileSync('android/app/src/main/AndroidManifest.xml','utf8');expect(manifest).toContain('android:allowBackup="false"');expect(manifest).toContain('android:usesCleartextTraffic="false"');
  });
});
