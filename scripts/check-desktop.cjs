const { _electron } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const testData=path.resolve('.npm-cache/desktop-smoke');require('node:fs').mkdirSync(testData,{recursive:true});
  const env = {...process.env, ROSALIE_SMOKE_TEST:'1', ROSALIE_TEST_DATA_DIR:testData}; delete env.ELECTRON_RUN_AS_NODE;
  const packaged=process.argv.includes('--packaged');
  const executablePath = packaged?path.resolve('releases/windows/win-unpacked/Rosalie.exe'):require('../desktop/node_modules/electron');
  const app = await _electron.launch({ executablePath, args:packaged?[]:[path.resolve('desktop/main.cjs')], env });
  try {
    const page = await app.firstWindow(); await page.getByRole('heading',{name:'Acesse sua conta',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Conhecer a demonstração'}).count(),0);
    const state = await page.evaluate(()=>({origin:location.origin,node:typeof window.require,crypto:!!crypto.subtle,secure:isSecureContext}));
    assert.equal(state.origin,'app://rosalie');assert.equal(state.node,'undefined');assert.equal(state.crypto,true);assert.equal(state.secure,true);
    require('node:fs').writeFileSync(packaged?'releases/validation-desktop-packaged.json':'releases/validation-desktop.json',JSON.stringify({ ...state, packaged, productionInterface:true, demoHidden:true, checkedAt:new Date().toISOString() },null,2));
    console.log('Desktop: interface de produção, contexto seguro, Web Crypto e isolamento verificados.');
  } finally { await app.close(); }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
