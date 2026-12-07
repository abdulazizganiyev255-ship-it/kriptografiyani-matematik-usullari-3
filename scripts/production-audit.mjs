import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const require = createRequire(import.meta.url);
const axe = require('axe-core').source;
const sites = [
 ['01','https://primeguard-laboratory.vercel.app',3],
 ['02','https://primeguard-matematik-usullar-2.vercel.app',3],
 ['03','https://primeguard-proof-lab-3.vercel.app',2]
];
const report=[]; let failures=0;
async function gate(site,name,fn) {
 try {const evidence=await fn();report.push({site,name,pass:true,evidence});console.log('PASS',site,name,JSON.stringify(evidence??null));}
 catch(e){failures++;report.push({site,name,pass:false,error:String(e)});console.error('FAIL',site,name,String(e));}
}
async function api(base,path,body,status=200){
 const r=await fetch(base+'/api/'+path,{...(body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(45000)});
 const txt=await r.text();assert.equal(r.status,status,txt.slice(0,300));return JSON.parse(txt);
}
function algorithms(data,count){assert.deepEqual(data.algorithms.map(x=>x.algorithm).sort(),(count===2?['Fermat','Miller-Rabin']:['Fermat','Miller-Rabin','Solovay-Strassen']).sort());}
await fs.mkdir('evidence',{recursive:true});
const browser=await chromium.launch({headless:true});
for(const [id,base,count] of sites){
 await gate(id,'health',async()=>{const x=await api(base,'health');assert.equal(x.status,'ok');return x;});
 for(const [n,verdict] of [['2','verified_prime'],['17','verified_prime'],['561','composite'],['2047','composite'],['18446744073709551557','verified_prime'],['18446744073709551615','composite'],['170141183460469231731687303715884105727','probably_prime']]){
  await gate(id,'check '+n,async()=>{const x=await api(base,'check',{n,k:8});assert.equal(x.n,n);assert.equal(x.verdict,verdict);algorithms(x,count);return {verdict,algorithms:x.algorithms.map(a=>a.algorithm)};});
 }
 await gate(id,'invalid input',async()=>{await api(base,'check',{n:'1',k:8},422);});
 await gate(id,'carmichael',async()=>{const x=await api(base,'carmichael',{n:'561',k:8});assert.equal(x.is_carmichael,true);assert.equal(x.fermat_fooled,true);assert.deepEqual(x.factors,[3,11,17]);algorithms(x,count);return {factors:x.factors};});
 await gate(id,'benchmark',async()=>{const x=await api(base,'benchmark',{bit_sizes:[64],k:5,trials:3});assert.equal(x.rows.length,count*2);if(id!=='01') {assert.equal(x.candidates.length,2);assert.equal(x.trials_log.length,count*6);}return {rows:x.rows.length};});
 await gate(id,'trace replay',async()=>{const x=await api(base,'check',{n:'170141183460469231731687303715884105727',k:5});const a=x.algorithms.find(a=>a.algorithm==='Miller-Rabin');assert.ok(a.logs.length);const y=await api(base,'trace',{n:x.n,algorithm:a.algorithm,log:a.logs[0]});assert.equal(y.matches_log,true);assert.equal(y.computed_pass,true);return {steps:y.steps.length};});
 if(id==='03'){
  await gate(id,'educational Fermat 561',async()=>{const x=await api(base,'trace',{n:'561',algorithm:'Fermat',educational:true,witness_a:'2'});assert.equal(x.computed_pass,true);});
  await gate(id,'educational Miller-Rabin 561',async()=>{const x=await api(base,'trace',{n:'561',algorithm:'Miller-Rabin',educational:true,witness_a:'5'});assert.equal(x.computed_pass,false);});
  await gate(id,'removed algorithm rejected',async()=>{await api(base,'trace',{n:'561',algorithm:'Solovay-Strassen',educational:true,witness_a:'2'},422);});
 }
 for(const [width,height] of [[390,844],[1440,960]]){
  await gate(id,'browser '+width,async()=>{
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    const res=await page.goto(base,{waitUntil:'networkidle',timeout:45000});assert.equal(res.status(),200);
    await page.locator('h1').first().waitFor({state:'visible'});await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'evidence/'+id+'-'+width+'-initial.png',fullPage:true,animations:'disabled'});
    const layout=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,heading:document.querySelector('h1')?.innerText}));
    assert.ok(layout.scrollWidth<=width+1,JSON.stringify(layout));
    if(id==='03') {assert.equal(await page.getByText(/Solovay|Strassen/i).count(),0);assert.equal(await page.locator('.proof-method').count(),2);}
    await page.addScriptTag({content:axe});const a11y=await page.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
    await fs.writeFile('evidence/'+id+'-'+width+'-axe.json',JSON.stringify(a11y,null,2));
    assert.deepEqual(errors,[]);
    return {layout,a11y:a11y.map(v=>({id:v.id,nodes:v.nodes.length}))};
   }finally{await page.close();}
  });
 }
 if(id!=='01'){
  await gate(id,'browser check and result navigation',async()=>{
   const page=await browser.newPage({viewport:{width:1440,height:960}});
   try{await page.goto(base,{waitUntil:'networkidle'});const input=page.getByLabel('Tekshiriladigan natural son (n)');await input.fill('561');await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click();await page.getByText('Aniq murakkab son',{exact:true}).first().waitFor({timeout:30000});await page.screenshot({path:'evidence/'+id+'-1440-result.png',fullPage:true});await page.getByRole('tab',{name:'Algoritmlar'}).click();await page.getByText('Algoritmlar bo‘yicha natijalar',{exact:true}).waitFor();await page.screenshot({path:'evidence/'+id+'-1440-algorithms.png',fullPage:true});await page.getByRole('tab',{name:'Nazariy ehtimollik'}).click();await page.getByText('Nazariy xatolik chegaralari',{exact:true}).waitFor();await page.screenshot({path:'evidence/'+id+'-1440-probability.png',fullPage:true});return '561 verdict and detail tabs';}finally{await page.close();}
  });
 }
}
await browser.close();await fs.writeFile('evidence/report.json',JSON.stringify(report,null,2));console.log('TOTAL',report.length,'FAILED',failures);if(failures)process.exitCode=1;
