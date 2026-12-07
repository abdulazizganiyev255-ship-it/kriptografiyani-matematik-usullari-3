import { chromium } from 'playwright';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const axe=createRequire(import.meta.url)('axe-core').source;
const base='http://127.0.0.1:3000';
await fs.mkdir('evidence',{recursive:true});
const browser=await chromium.launch();
const records=[];
try {
for(const [width,height] of [[360,800],[390,844],[768,1024],[1280,800],[1440,960]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('h1').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'evidence/'+width+'-initial.png',fullPage:true,animations:'disabled'});
 await page.screenshot({path:'evidence/'+width+'-viewport.png',animations:'disabled'});
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,action:document.querySelector('.workbench-submit-wrap button').getBoundingClientRect().bottom,background:getComputedStyle(document.body).backgroundColor}));
 assert.equal(layout.scroll,width);
 assert.ok(layout.action<=height,JSON.stringify(layout));
 await page.addScriptTag({content:axe});
 const scan=await page.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 await fs.writeFile('evidence/'+width+'-axe.json',JSON.stringify(scan,null,2));
 assert.deepEqual(scan,[],JSON.stringify(scan));
 const input=page.getByLabel('Tekshiriladigan natural son (n)');
 const rounds=page.getByRole('textbox',{name:'Raundlar soni',exact:true});
 const slider=page.getByRole('slider',{name:'Raundlar soni slayderi'});
 await slider.focus();await slider.press('Home');assert.equal(await rounds.inputValue(),'1');
 assert.ok(await page.getByRole('button',{name:'Raundlar sonini kamaytirish'}).isDisabled());
 await slider.press('End');assert.equal(await rounds.inputValue(),'64');
 assert.ok(await page.getByRole('button',{name:'Raundlar sonini oshirish'}).isDisabled());
 await page.getByRole('button',{name:'Raundlar sonini kamaytirish'}).click();assert.equal(await rounds.inputValue(),'63');
 await page.getByRole('button',{name:'Raundlar sonini oshirish'}).click();assert.equal(await rounds.inputValue(),'64');
 await rounds.fill('20');assert.equal(await slider.inputValue(),'20');
 await page.getByRole('button',{name:/Karmaykl soni:.*561/}).click();assert.equal(await input.inputValue(),'561');
 assert.equal(await page.getByRole('button',{name:/Karmaykl soni:.*561/}).getAttribute('aria-pressed'),'true');
 assert.equal(await page.getByText('Aniq murakkab son',{exact:true}).count(),0);
 if(width<=820){
 const nav=page.getByRole('navigation',{name:'Mobil ishchi bo‘limlar'});
 await nav.getByRole('button',{name:'Taqqoslash'}).click();await page.getByRole('heading',{name:'Algoritmlar samaradorligi laboratoriyasi'}).waitFor();
 await nav.getByRole('button',{name:'Tekshirish'}).click();assert.equal(await input.inputValue(),'561');
 await page.getByRole('button',{name:'Menyuni ochish'}).click();await page.getByRole('dialog',{name:'Yon navigatsiya'}).waitFor();
 await page.keyboard.press('Escape');await page.getByRole('dialog',{name:'Yon navigatsiya'}).waitFor({state:'hidden'});
 assert.equal(await page.getByRole('button',{name:'Menyuni ochish'}).evaluate(el=>el===document.activeElement),true);
 }
 await input.fill('561');
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click();
 await page.getByText('Aniq murakkab son',{exact:true}).first().waitFor();
 await page.screenshot({path:'evidence/'+width+'-result.png',fullPage:true,animations:'disabled'});
 await page.getByRole('tab',{name:'Algoritmlar',exact:true}).click();
 await page.getByText('Algoritmlar bo‘yicha natijalar').waitFor();
 assert.ok(await page.getByText('Ferma',{exact:true}).count()>0);
 assert.ok(await page.getByText('Miller–Rabin',{exact:true}).count()>0);
 const cards=page.locator('.algorithm-result-card');
 assert.equal(await cards.count(),2);
 for(const card of await cards.all()){const toggle=card.getByRole('button',{name:'Matematik dalillarni ko‘rish'});await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.ok(await card.locator('.algorithm-evidence').isVisible());}
 assert.ok(await page.getByText('Bo‘luvchi: 3',{exact:true}).first().isVisible());
 const scopedScan=await page.evaluate(async()=>{const r=await window.axe.run({include:[['.verdict-banner'],['.algorithm-comparison']]},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 await fs.writeFile('evidence/'+width+'-result-axe.json',JSON.stringify(scopedScan,null,2));
 assert.deepEqual(scopedScan,[],JSON.stringify(scopedScan));
 await page.screenshot({path:'evidence/'+width+'-algorithms.png',fullPage:true,animations:'disabled'});
 await page.getByRole('tab',{name:'Nazariy ehtimollik'}).click();
 await page.getByText('Nazariy xatolik chegaralari',{exact:true}).waitFor();
 await page.screenshot({path:'evidence/'+width+'-probability.png',fullPage:true,animations:'disabled'});
 for(const [n,label,kind] of [['17','Aniq tub son','verified_prime'],['170141183460469231731687303715884105727','Ehtimoliy tub son','probably_prime']]){
 await input.fill(n);await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click();
 await page.locator('.verdict-banner.'+kind).getByRole('heading',{name:label,exact:true}).waitFor();
 assert.equal(await page.locator('.verdict-number').getAttribute('title'),n);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 await page.locator('.verdict-banner').screenshot({path:'evidence/'+width+'-'+kind+'.png',animations:'disabled'});
 }
 await input.fill('91');assert.ok(await page.getByText('Kiritish maydonidagi qiymatlar o‘zgartirildi',{exact:false}).first().isVisible());
 assert.equal(await page.locator('.verdict-number').getAttribute('title'),'170141183460469231731687303715884105727');
 assert.deepEqual(errors,[]);
 records.push({width,layout,axe:scan.map(v=>({id:v.id,count:v.nodes.length}))});
 console.log('PASS',JSON.stringify(records.at(-1)));
 await page.close();
}
}finally{await browser.close();await fs.writeFile('evidence/report.json',JSON.stringify(records,null,2));}
