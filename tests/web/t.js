// sentuhan asli di HP: klik susulan tidak boleh mengenai lembar yang baru terbuka
const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const web=async(b,width,height)=>{const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await c.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');const bad=[];
 for(const id of ['internet','scroll-gajelas'])for(let y=.1;y<1;y+=.16)for(const x of [.15,.5,.85]){const t=p.locator(`[data-act=${id}]`);const r=await p.evaluate(i=>{const e=document.querySelector('[data-act='+i+']');e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return {x:q.x,y:q.y,width:q.width,height:q.height}},id);await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);await p.waitForTimeout(60);
  const on=await p.locator('.tile.on').count(),sh=await p.locator('.sheet').count();if(on||!sh)bad.push([id,x,+y.toFixed(2),on?await p.locator('.tile.on').getAttribute('data-act'):'tertutup']);
  if(sh)await p.keyboard.press('Escape');else if(on){await p.evaluate(()=>document.querySelector('.tile.on').click());await p.waitForTimeout(30)}}
 console.log(width,height,'salah:',JSON.stringify(bad));
 assert.deepEqual(bad,[]);
 // sentuhan berikutnya tetap berfungsi
 await p.locator('[data-act=internet]').tap();await p.locator('[data-swap=nihonggo]').tap();assert.equal(await p.locator('.tile.on').getAttribute('data-act'),'nihonggo');await p.locator('[data-act=nihonggo]').tap();
 await p.locator('[data-act=internet]').tap();await p.locator('[data-why=tired]').tap();assert.equal(await p.locator('.tile.on').getAttribute('data-act'),'internet');await p.locator('[data-act=internet]').tap();
 await p.locator('[data-act=scroll-gajelas]').tap();await p.locator('#f-x').tap();assert.equal(await p.locator('.sheet').count(),0);
 const g=await p.$$eval('.tlg',r=>r.map(x=>x.getBoundingClientRect()).map(x=>[x.left,x.top]));assert.equal(g.length,2);assert(g[0][0]===g[1][0]&&g[1][1]>g[0][1]);
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(3600);await p.screenshot({path:D+'t'+height+'.png'});assert(!/December/.test(await p.innerText('#app')));assert(await p.$$eval('.tlg',r=>r.every(x=>x.offsetHeight<26)),'jatah melipat');await p.locator('[data-act=nihonggo]').tap();await p.waitForTimeout(300);await p.screenshot({path:D+'tr'+height+'.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([web(b,360,800),web(b,390,700)]);await b.close();rs.forEach(r=>console.log(r.status,(r.reason?.message||'').slice(0,300)));process.exit(rs.some(r=>r.reason)?1:0)})();
