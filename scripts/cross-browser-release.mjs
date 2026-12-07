import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright'
const base='http://127.0.0.1:3000';
await fs.mkdir('evidence',{recursive:true})
const results=[]
async function test(name,fn){try{await fn();results.push({name,pass:true});console.log('PASS',name)}catch(e){results.push({name,pass:false,error:String(e)});console.error('FAIL',name,e)}}
async function post(path,body,status=200){const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,status);return r.json()}
for(const [n,verdict] of [['2','verified_prime'],['17','verified_prime'],['91','composite'],['561','composite'],['2047','composite'],['18446744073709551557','verified_prime'],['18446744073709551615','composite'],['170141183460469231731687303715884105727','probably_prime'],['8'.repeat(2048),'composite']]){
 await test('check '+(n.length>60?'2048 digits':n),async()=>{const r=await post('/api/check',{n,k:20});assert.equal(r.n,n);assert.equal(r.verdict,verdict);assert.equal(r.digit_length,n.length);assert.equal(r.bit_length,BigInt(n).toString(2).length);assert.deepEqual(r.algorithms.map(a=>a.algorithm).sort(),['Fermat','Miller-Rabin']);for(const a of r.algorithms){assert.ok(a.rounds_run<=a.rounds_requested);assert.equal(a.logs.length,a.rounds_run)}})
}
await test('invalid n=1',()=>post('/api/check',{n:'1',k:20},422))
await test('invalid k=65',()=>post('/api/check',{n:'17',k:65},422))
await test('invalid 2049 digits',()=>post('/api/check',{n:'8'.repeat(2049),k:20},422))
await test('removed algorithm rejected',()=>post('/api/trace',{n:'561',algorithm:'Solovay-Strassen',educational:true,witness_a:'2'},422))
await test('educational fixed witnesses',async()=>{const a=await post('/api/trace',{n:'561',algorithm:'Fermat',educational:true,witness_a:'2'});const b=await post('/api/trace',{n:'561',algorithm:'Miller-Rabin',educational:true,witness_a:'5'});assert.equal(a.computed_pass,true);assert.equal(b.computed_pass,false)})
await test('executed trace matches saved log',async()=>{const r=await post('/api/check',{n:'170141183460469231731687303715884105727',k:5});const a=r.algorithms.find(a=>a.algorithm==='Miller-Rabin');assert.ok(a.logs.length);const t=await post('/api/trace',{n:r.n,algorithm:a.algorithm,log:a.logs[0]});assert.equal(t.matches_log,true)})
await test('repeated factorization',async()=>{const r=await post('/api/carmichael',{n:'45',k:5});assert.equal(r.is_carmichael,false);assert.deepEqual(r.factor_powers,[[3,2],[5,1]])})
await test('production static compression',async()=>{const html=await (await fetch(base)).text();const src=html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];assert.ok(src);const response=await fetch(new URL(src,base),{headers:{'accept-encoding':'gzip'}});assert.equal(response.status,200);assert.equal(response.headers.get('content-encoding'),'gzip');assert.ok((await response.text()).length>0);const plain=await fetch(new URL(src,base),{headers:{'accept-encoding':'identity'}});assert.equal(plain.headers.get('content-encoding'),null);assert.equal(await plain.text(),await (await fetch(new URL(src,base),{headers:{'accept-encoding':'gzip'}})).text())})
const engine=process.env.BROWSER_ENGINE || 'chromium';
const browser=await ({chromium,firefox,webkit}[engine]).launch();
try{
for(const [width,height] of [[360,800],[390,844],[1440,960]]){
 await test('long integer, result export, reduced motion '+width,async()=>{
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 try{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const initialScripts=[];page.on('request',req=>{if(req.resourceType()==='script')initialScripts.push(req.url())});await page.goto(base,{waitUntil:'networkidle'});await page.locator('#candidate-input').waitFor();assert.ok(!initialScripts.some(url=>/\/(?:charts|BenchmarkPage|ProbabilityExplorer|RuntimeChart)-[^/]+\.js/.test(url)),JSON.stringify(initialScripts));await fs.writeFile('evidence/'+width+'-initial-scripts.json',JSON.stringify(initialScripts,null,2))
 const input=page.getByLabel('Tekshiriladigan natural son (n)');
 const n='8'.repeat(2048)
 await input.fill(n)
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click()
 const result=page.locator('.verdict-banner.composite');await result.waitFor()
 const heightEvidence=await result.evaluate(el=>({height:Math.round(el.getBoundingClientRect().height),parts:[...el.children].map(e=>({className:e.className,height:Math.round(e.getBoundingClientRect().height)}))}));
 await fs.writeFile('evidence/'+width+'-long-verdict-layout.json',JSON.stringify(heightEvidence,null,2));
 await result.screenshot({path:'evidence/'+width+'-2048-collapsed.png',animations:'disabled'});
 assert.ok(heightEvidence.height<700,'Collapsed verdict must stay compact: '+JSON.stringify(heightEvidence));
 const explanation=result.locator('.evidence-disclosure');assert.equal(await explanation.count(),1);assert.equal(await explanation.getAttribute('open'),null);
 await explanation.locator('summary').click();assert.ok(await explanation.locator('.evidence-full-text').isVisible());assert.ok(await explanation.locator('.evidence-full-text').evaluate(el=>el.clientHeight<=192));
 await result.getByText('To‘liq sonni ko‘rish',{exact:true}).click()
 assert.equal(await result.locator('.verdict-full-number code').innerText(),n)
 const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.table-scroll,.residue-chain,.math-expression')).map(e=>({tag:e.tagName,cls:e.className?.toString().slice(0,100),right:Math.round(e.getBoundingClientRect().right)})).slice(0,20)}));assert.equal(overflow.scroll,width,JSON.stringify(overflow))
 const [download]=await Promise.all([page.waitForEvent('download'),result.getByRole('button',{name:'Natijani yuklab olish (JSON)'}).click()])
 const json=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.equal(json.n,n);assert.equal(await explanation.locator('.evidence-full-text').textContent(),json.explanation);await explanation.locator('summary').click();assert.equal(await explanation.getAttribute('open'),null)
 assert.equal(await page.locator('.verdict-banner').evaluate(el=>getComputedStyle(el).animationName),'none')
 await result.screenshot({path:'evidence/'+width+'-2048-digit.png',animations:'disabled'})
 assert.deepEqual(errors,[])
 }finally{await page.close()}
 })
}
}finally{await browser.close();await fs.writeFile('evidence/release-api-ui.json',JSON.stringify(results,null,2));console.log('RELEASE TOTAL',results.length,'FAILED',results.filter(r=>!r.pass).length)}
assert.ok(results.every(r=>r.pass),'Release API/UI gate failed')
