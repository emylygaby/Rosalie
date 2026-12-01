import { existsSync, readFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const release=process.argv.includes('--release');
if(release&&['ROSALIE_ANDROID_STORE_FILE','ROSALIE_ANDROID_STORE_PASSWORD','ROSALIE_ANDROID_KEY_ALIAS','ROSALIE_ANDROID_KEY_PASSWORD'].some(k=>!process.env[k]))throw new Error('Build público exige sua chave de assinatura Android. Configure as quatro variáveis ROSALIE_ANDROID_* sem colocá-las no Git.');
const cached='.npm-cache/native-toolchain/paths.json';
const tools=existsSync(cached)?JSON.parse(readFileSync(cached,'utf8')):null;
const env={...process.env};
if(tools){env.JAVA_HOME=tools.javaHome;env.ANDROID_HOME=tools.sdk;env.ANDROID_SDK_ROOT=tools.sdk;env.ANDROID_USER_HOME=path.resolve('.npm-cache/native-toolchain/android-user');env.GRADLE_USER_HOME=tools.gradleHome;}
if(!env.JAVA_HOME||!env.ANDROID_HOME)throw new Error('Instale o Android Studio e configure JAVA_HOME/ANDROID_HOME conforme docs/PRODUCAO.txt.');
env.PATH=path.join(env.JAVA_HOME,'bin')+path.delimiter+env.PATH;
const java=path.join(env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java');
const result=spawnSync(java,['-Xmx64m','-Xms64m','-Dorg.gradle.appname=gradlew','-jar','gradle/wrapper/gradle-wrapper.jar',release?'assembleRelease':'assembleDebug','--no-daemon'],{cwd:'android',env,stdio:'inherit',windowsHide:true});
if(result.status!==0)process.exit(result.status||1);
const source=path.resolve(release?'android/app/build/outputs/apk/release/app-release.apk':'android/app/build/outputs/apk/debug/app-debug.apk');
if(!existsSync(source))throw new Error('APK não encontrado. Para release, configure sua chave de assinatura.');
mkdirSync('releases/android',{recursive:true});const dest=path.resolve(release?'releases/android/Rosalie-1.3.0.apk':'releases/android/Rosalie-1.3.0-homologacao.apk');copyFileSync(source,dest);console.log('APK gerado: '+dest);
