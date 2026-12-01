import {spawn}from'node:child_process';
import{chromium}from'@playwright/test';
import assert from'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5178','--strictPort'],{windowsHide:true,stdio:['ignore','pipe','pipe']});let browser;
try{await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error('Preview indisponível')),15000);server.once('exit',()=>{clearTimeout(t);reject(new Error('Preview encerrou'));});server.stdout.on('data',b=>{if(b.toString().includes('5178')){clearTimeout(t);resolve();}});});
browser=await chromium.launch({channel:'chrome'});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const response=await page.goto('http://127.0.0.1:5178/login');await page.getByRole('heading',{name:'Acesse sua conta',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Conhecer a demonstração'}).count(),0);assert.match(response.headers()['content-security-policy'],/frame-ancestors 'none'/);assert.equal(response.headers()['referrer-policy'],'no-referrer');
await page.goto('http://127.0.0.1:5178/privacidade');await page.getByRole('heading',{name:'Aviso de privacidade',exact:true}).waitFor();
await page.goto('http://127.0.0.1:5178/redefinir-senha');await page.getByRole('heading',{name:'Uma nova senha',exact:true}).waitFor();assert.deepEqual(errors,[]);console.log('Preview de produção: sem demonstração, rotas públicas e cabeçalhos verificados.');
}finally{await browser?.close();server.kill();}
