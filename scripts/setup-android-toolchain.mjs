// Ferramentas locais de build, sem alterar JAVA_HOME ou PATH do Windows permanentemente.
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const base=path.resolve('.npm-cache/native-toolchain');mkdirSync(base,{recursive:true});
async function download(url,file,checksum){if(!existsSync(file)){console.log('Baixando '+path.basename(file));const response=await fetch(url);if(!response.ok)throw new Error('Falha ao baixar ferramentas: HTTP '+response.status);await pipeline(Readable.fromWeb(response.body),createWriteStream(file));}if(checksum&&createHash('sha256').update(readFileSync(file)).digest('hex')!==checksum)throw new Error('Checksum de ferramenta inválido. Remova somente o arquivo de download e tente novamente.');}
function unzip(file,destination){if(!destination.startsWith(base+path.sep))throw new Error('Destino fora do cache.');mkdirSync(destination,{recursive:true});const r=spawnSync('powershell.exe',['-NoLogo','-NonInteractive','-Command','Expand-Archive -LiteralPath $env:ROSALIE_ARCHIVE -DestinationPath $env:ROSALIE_DESTINATION -Force'],{env:{...process.env,ROSALIE_ARCHIVE:file,ROSALIE_DESTINATION:destination},stdio:'inherit',windowsHide:true});if(r.status!==0)throw new Error('Falha ao extrair ferramentas.');}
const jdkDir=path.join(base,'jdk');
if(!existsSync(jdkDir)||!readdirSync(jdkDir).some(n=>n.startsWith('jdk-'))){
  const response=await fetch('https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows');if(!response.ok)throw new Error('Falha ao consultar JDK.');const data=await response.json(),pkg=data[0]?.binary?.package;if(!pkg?.link||!pkg.checksum)throw new Error('Metadados JDK inválidos.');const file=path.join(base,'jdk21.zip');await download(pkg.link,file,pkg.checksum);unzip(file,jdkDir);
}
const javaHome=path.join(jdkDir,readdirSync(jdkDir).find(n=>n.startsWith('jdk-')));
const sdk=path.join(base,'sdk'),cli=path.join(sdk,'cmdline-tools','latest');
if(!existsSync(path.join(cli,'cmdline-tools','bin','sdkmanager.bat'))){const archive=path.join(base,'android-tools.zip');await download('https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip',archive,'90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a');unzip(archive,cli);}
const managerRoot=path.join(cli,'cmdline-tools');
const manager=path.join(managerRoot,'bin','sdkmanager.bat');
const env={...process.env,JAVA_HOME:javaHome,ANDROID_HOME:sdk,ANDROID_SDK_ROOT:sdk,ANDROID_USER_HOME:path.join(base,'android-user'),GRADLE_USER_HOME:path.join(base,'gradle'),ROSALIE_SDKMANAGER:manager};
mkdirSync(env.ANDROID_USER_HOME,{recursive:true});
console.log('Preparando Android SDK e licenças de build.');
const sdkArgs=['-Dcom.android.sdklib.toolsdir='+managerRoot,'-classpath',path.join(managerRoot,'lib','sdkmanager-classpath.jar'),'com.android.sdklib.tool.sdkmanager.SdkManagerCli','--sdk_root='+sdk];
const license=spawnSync(path.join(javaHome,'bin','java.exe'),[...sdkArgs,'--licenses'],{env,input:'y\n'.repeat(100),stdio:['pipe','ignore','inherit'],windowsHide:true});
if(license.status!==0)throw new Error('Confirme as licenças no Android Studio antes do build.');
const install=spawnSync(path.join(javaHome,'bin','java.exe'),[...sdkArgs,'platform-tools','platforms;android-36','build-tools;36.0.0'],{env,stdio:'inherit',windowsHide:true});
if(install.status!==0)throw new Error('Não foi possível preparar a plataforma Android.');
writeFileSync(path.join(base,'paths.json'),JSON.stringify({javaHome,sdk,gradleHome:env.GRADLE_USER_HOME},null,2));
console.log('Ferramentas Android prontas no cache local.');
