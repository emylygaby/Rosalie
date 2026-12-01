import {spawnSync}from'node:child_process';
import{mkdirSync,existsSync,writeFileSync,readFileSync}from'node:fs';
import{createHash}from'node:crypto';
import path from'node:path';
const root=process.cwd();
function run(args,cwd=root){const result=spawnSync(process.execPath,args,{cwd,stdio:'inherit',env:process.env,windowsHide:true});if(result.status!==0)process.exit(result.status||1);}
run(['scripts/build-release.mjs','web']);
run(['scripts/build-release.mjs','native']);
run(['node_modules/@capacitor/cli/bin/capacitor','sync']);
run(['scripts/build-android.mjs']);
run([path.join(root,'desktop/node_modules/electron-builder/cli.js'),'--config','electron-builder.cjs','--win','nsis','portable','--x64'],path.join(root,'desktop'));
run(['scripts/package-ios-source.mjs']);
mkdirSync('releases',{recursive:true});
const files=['windows/Rosalie-Setup-1.3.0-x64.exe','windows/Rosalie-1.3.0-x64-portatil.exe','android/Rosalie-1.3.0-homologacao.apk','ios/Rosalie-ios-projeto.zip'];
const hashes=files.map(file=>{const p=path.join('releases',file);if(!existsSync(p))throw new Error('Artefato ausente: '+file);return createHash('sha256').update(readFileSync(p)).digest('hex')+'  '+file;});
writeFileSync('releases/SHA256SUMS.txt',hashes.join('\n')+'\n');console.log('Pacotes de homologação e hashes SHA-256 gerados.');
