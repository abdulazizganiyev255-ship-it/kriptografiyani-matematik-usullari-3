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
for(const [width,height] of [[390,844],[1440,960]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('h1').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'evidence/'+width+'-initial.png',fullPage:true,animations:'disabled'});
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,action:document.querySelector('.workbench-submit-wrap button').getBoundingClientRect().bottom,background:getComputedStyle(document.body).backgroundColor}));
 assert.equal(layout.scroll,width);
 assert.ok(layout.action<=height,JSON.stringify(layout));
 await page.addScriptTag({content:axe});
 const scan=await page.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 await fs.writeFile('evidence/'+width+'-axe.json',JSON.stringify(scan,null,2));
 assert.deepEqual(scan,[],JSON.stringify(scan));
 const input=page.getByLabel('Tekshiriladigan natural son (n)');
 await input.fill('561');
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click();
 await page.getByText('Aniq murakkab son',{exact:true}).first().waitFor();
 await page.screenshot({path:'evidence/'+width+'-result.png',fullPage:true,animations:'disabled'});
 await page.getByRole('tab',{name:'Algoritmlar',exact:true}).click();
 await page.getByText('Algoritmlar bo‘yicha natijalar').waitFor();
 assert.ok(await page.getByText('Ferma',{exact:true}).count()>0);
 assert.ok(await page.getByText('Miller–Rabin',{exact:true}).count()>0);
 await page.screenshot({path:'evidence/'+width+'-algorithms.png',fullPage:true,animations:'disabled'});
 await page.getByRole('tab',{name:'Nazariy ehtimollik'}).click();
 await page.getByText('Nazariy xatolik chegaralari',{exact:true}).waitFor();
 await page.screenshot({path:'evidence/'+width+'-probability.png',fullPage:true,animations:'disabled'});
 assert.deepEqual(errors,[]);
 records.push({width,layout,axe:scan.map(v=>({id:v.id,count:v.nodes.length}))});
 console.log('PASS',JSON.stringify(records.at(-1)));
 await page.close();
}
}finally{await browser.close();await fs.writeFile('evidence/report.json',JSON.stringify(records,null,2));}
