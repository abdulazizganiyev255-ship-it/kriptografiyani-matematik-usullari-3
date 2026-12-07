import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
const axe=createRequire(import.meta.url)('axe-core').source
const browser=await chromium.launch()
const base='http://127.0.0.1:3000'
const results=[]
await fs.mkdir('evidence',{recursive:true})
async function run(name,viewport,fn){
 const page=await browser.newPage({viewport,reducedMotion:'reduce'})
 try{
  await page.goto(base,{waitUntil:'networkidle'})
  await page.evaluate(()=>document.fonts.ready)
  await fn(page)
  results.push({name,pass:true})
  console.log('PASS',name)
 }catch(e){
  results.push({name,pass:false,error:String(e)})
  console.error('FAIL',name,e)
  await page.screenshot({path:'evidence/'+name+'-failure.png',animations:'disabled'}).catch(()=>{})
 }finally{await page.close()}
}
async function noOverflow(page,stage='unspecified'){
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.table-scroll,.residue-chain,.math-expression,.trace-step-list')).map(e=>({tag:e.tagName,cls:String(e.className).slice(0,100),right:Math.round(e.getBoundingClientRect().right)})).slice(0,20)}))
 await fs.writeFile('evidence/reflow-'+stage+'.json',JSON.stringify(layout,null,2))
 assert.equal(layout.scroll,layout.width,JSON.stringify(layout))
}
async function focusState(page){
 return page.evaluate(()=>{
 const el=document.activeElement
 const r=el.getBoundingClientRect()
 const x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2))
 const top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom)
 const y=(top+bottom)/2
 const hit=document.elementFromPoint(x,y)
 const visible=bottom>top&&r.right>0&&r.left<innerWidth
 return {tag:el.tagName,label:(el.getAttribute('aria-label')||el.textContent||el.id||'').trim().slice(0,100),visible,unobscured:visible&&Boolean(hit&&(el.contains(hit)||hit.contains(el))),rect:{top:r.top,bottom:r.bottom}}
 })
}
await run('reflow-320',{width:320,height:800},async page=>{
 await noOverflow(page,'320-initial')
 await page.screenshot({path:'evidence/320-initial.png',fullPage:true,animations:'disabled'})
 await page.getByLabel('Tekshiriladigan natural son (n)').fill('561')
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click()
 await page.locator('.verdict-banner.composite').waitFor()
 await noOverflow(page,'320-verdict')
 await page.getByRole('tab',{name:'Algoritmlar',exact:true}).click()
 await page.locator('.algorithm-result-card').first().waitFor()
 await noOverflow(page,'320-algorithms')
 await page.screenshot({path:'evidence/320-result.png',fullPage:true,animations:'disabled'})
})
await run('keyboard-desktop',{width:1440,height:960},async page=>{
 const steps=[]
 // Traverse real tab order from the initial document; check the focused target at each step.
 for(let i=0;i<50;i++){
  await page.keyboard.press('Tab')
  const state=await focusState(page);steps.push(state)
 }
 await fs.writeFile('evidence/desktop-focus-order.json',JSON.stringify(steps,null,2))
 const bad=steps.filter(s=>s.tag!=='BODY'&&(!s.visible||!s.unobscured))
 assert.deepEqual(bad,[],JSON.stringify(bad))
 const input=page.getByLabel('Tekshiriladigan natural son (n)')
 await input.fill('561')
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click()
 await page.locator('.verdict-banner.composite').waitFor()
 await page.getByRole('button',{name:'Raund qadamlarini ko‘rish'}).click()
 await page.locator('#round-explorer').waitFor()
 const placement=await page.evaluate(()=>({explorer:document.querySelector('#round-explorer').getBoundingClientRect().top,header:document.querySelector('.sidebar').getBoundingClientRect().bottom}))
 await fs.writeFile('evidence/desktop-scroll-placement.json',JSON.stringify(placement,null,2))
 assert.ok(placement.explorer>=placement.header-2,JSON.stringify(placement))
 await page.screenshot({path:'evidence/desktop-explorer-scroll.png',animations:'disabled'})
})
await run('keyboard-drawer',{width:390,height:844},async page=>{
 const opener=page.getByRole('button',{name:'Menyuni ochish'})
 await opener.focus()
 await page.keyboard.press('Enter')
 const dialog=page.getByRole('dialog',{name:'Yon navigatsiya'})
 await dialog.waitFor()
 const trace=[]
 for(const key of [...Array(12).fill('Tab'),...Array(12).fill('Shift+Tab')]){
  await page.keyboard.press(key)
  trace.push(await dialog.evaluate(el=>el.contains(document.activeElement)))
 }
 await fs.writeFile('evidence/drawer-focus-trap.json',JSON.stringify(trace))
 assert.ok(trace.every(Boolean),'Focus escaped drawer')
 await page.keyboard.press('Escape')
 await dialog.waitFor({state:'hidden'})
 assert.ok(await opener.evaluate(el=>el===document.activeElement))
})
await run('long-evidence-keyboard',{width:390,height:844},async page=>{
 await page.getByLabel('Tekshiriladigan natural son (n)').fill('8'.repeat(2048))
 await page.getByRole('button',{name:'Sonni tekshirish',exact:true}).click()
 const result=page.locator('.verdict-banner.composite');await result.waitFor()
 const summary=result.locator('.evidence-disclosure summary')
 await summary.focus();await page.keyboard.press('Enter')
 const evidence=result.locator('.evidence-full-text');await evidence.waitFor()
 await page.keyboard.press('Tab')
 assert.ok(await evidence.evaluate(el=>el===document.activeElement))
 const before=await evidence.evaluate(el=>({top:el.scrollTop,height:el.clientHeight,scrollHeight:el.scrollHeight}))
 assert.ok(before.scrollHeight>before.height,'Evidence must be scrollable')
 await page.keyboard.press('PageDown')
 await page.waitForFunction(()=>document.querySelector('.verdict-banner .evidence-full-text').scrollTop>0,undefined,{timeout:3000})
 const after=await evidence.evaluate(el=>({top:el.scrollTop,height:el.clientHeight,scrollHeight:el.scrollHeight}))
 await fs.writeFile('evidence/evidence-keyboard-scroll.json',JSON.stringify({before,after},null,2))
 assert.ok(after.top>before.top)
 await page.keyboard.press('Home')
 await page.waitForFunction(()=>document.querySelector('.verdict-banner .evidence-full-text').scrollTop===0,undefined,{timeout:3000})
 await noOverflow(page,'390-long-evidence')
 await page.addScriptTag({content:axe})
 const scan=await page.evaluate(async()=>{const r=await window.axe.run('.verdict-banner',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))})
 await fs.writeFile('evidence/long-evidence-axe.json',JSON.stringify(scan,null,2))
 assert.deepEqual(scan,[])
})
await browser.close()
await fs.writeFile('evidence/g09-report.json',JSON.stringify(results,null,2))
assert.ok(results.every(r=>r.pass),'G09 extended accessibility gate failed')
