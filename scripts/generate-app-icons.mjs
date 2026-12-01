import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
mkdirSync('public/icons', { recursive: true });
const svg = readFileSync('public/favicon.svg','utf8');
const browser = await chromium.launch({ channel: 'chrome' });
try { const page = await browser.newPage(); for (const size of [48,72,96,144,192,512,1024]) {
  const png = await page.evaluate(async ({svg,size}) => { const img=new Image(); img.src='data:image/svg+xml;base64,'+btoa(svg); await img.decode();const c=document.createElement('canvas');c.width=size;c.height=size;const ctx=c.getContext('2d');ctx.fillStyle='#7D3654';ctx.fillRect(0,0,size,size);ctx.drawImage(img,0,0,size,size);return c.toDataURL('image/png').split(',')[1]; }, {svg,size});
  const bytes=Buffer.from(png,'base64');if([192,512].includes(size))writeFileSync(`public/icons/icon-${size}.png`, bytes);
  const density={48:'mdpi',72:'hdpi',96:'xhdpi',144:'xxhdpi',192:'xxxhdpi'}[size];
  if(density&&existsSync('android/app/src/main/res')){const folder=`android/app/src/main/res/mipmap-${density}`;mkdirSync(folder,{recursive:true});for(const name of ['ic_launcher','ic_launcher_round','ic_launcher_foreground'])writeFileSync(`${folder}/${name}.png`,bytes);}
  if(size===1024&&existsSync('ios/App/App/Assets.xcassets/AppIcon.appiconset'))writeFileSync('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',bytes);
} } finally { await browser.close(); }
