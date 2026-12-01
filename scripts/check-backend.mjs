import { loadEnv } from 'vite';
import config from '../deployment/app-config.json' with {type:'json'};
const env=loadEnv('production',process.cwd(),'VITE_');
const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_PUBLISHABLE_KEY||env.VITE_SUPABASE_ANON_KEY;
if(!url||!key)throw new Error('Configure somente URL e chave pública do Supabase.');
// A chave publicável não é um JWT de usuário. O gateway identifica o acesso
// anônimo por apikey; nenhuma sessão ou chave administrativa é usada aqui.
const headers={apikey:key};
const checks=[['anonymousProfilesBlocked','/rest/v1/profiles?select=user_id&limit=0',{}],['snapshotAnonymousBlocked','/rest/v1/rpc/rosalie_load',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}],['authSettings','/auth/v1/settings',{}],['deleteAccountCors','/functions/v1/delete-account',{method:'OPTIONS',headers:{Origin:config.publicUrl,'Access-Control-Request-Method':'POST'}}]];
let blocked=false;
for(const[name,path,options]of checks){try{const response=await fetch(url.replace(/\/$/,'')+path,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(15000)});const out={check:name,status:response.status};let passed=false;if(name==='authSettings'&&response.ok){const v=await response.json();out.signupEnabled=!v.disable_signup;out.emailConfirmationRequired=!v.mailer_autoconfirm;passed=out.signupEnabled&&out.emailConfirmationRequired;}else if(name==='deleteAccountCors'){out.allowedOrigin=response.headers.get('access-control-allow-origin')===config.publicUrl;passed=response.status===204&&out.allowedOrigin;}else passed=[401,403].includes(response.status);out.passed=passed;if(!passed)blocked=true;console.log(JSON.stringify(out));}catch(e){blocked=true;console.log(JSON.stringify({check:name,status:'connection-failed',reason:e.cause?.code||e.name,passed:false}));}}
if(blocked)process.exitCode=1;
