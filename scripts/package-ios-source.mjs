import {zipSync}from'fflate';
import {existsSync,readFileSync,readdirSync,mkdirSync,writeFileSync,statSync}from'node:fs';
import path from'node:path';
const entries={};
const excluded=new Set(['node_modules','.git','Pods','build','output','DerivedData','.gradle']);
function add(file){if(!existsSync(file))return;const name=path.basename(file);if(excluded.has(name)||name.startsWith('.env')||/\.(jks|keystore|p12|pfx|p8|pem|key|mobileprovision)$/.test(name))return;const st=statSync(file);if(st.isDirectory()){for(const child of readdirSync(file))add(path.join(file,child));}else entries['Rosalie/'+file.split(path.sep).join('/')]=readFileSync(file);}
for(const file of ['ios','src','public','deployment','supabase','scripts','tests','desktop/main.cjs','desktop/navigation.cjs','desktop/package.json','README.md','docs/PRODUCAO.txt','docs/ENTREGA-1.3.txt','capacitor.config.ts','vite.config.ts','tsconfig.json','tsconfig.edge.json','vitest.config.ts','playwright.config.ts','package.json','package-lock.json','index.html','.gitignore'])add(file);
mkdirSync('releases/ios',{recursive:true});const bytes=zipSync(entries,{level:6});writeFileSync('releases/ios/Rosalie-ios-projeto.zip',bytes);console.log('Pacote de código iOS gerado, sem credenciais privadas.');
