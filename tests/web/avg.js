const {chromium}=require('playwright');const assert=require('assert');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(()=>{if(!localStorage['waktu-open'])localStorage['waktu-open']='{\"goals\":true,\"all\":true}'});await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');
 await p.click('[data-v=report]');await p.locator('[data-detail=kerja]').first().click();
 const k=async()=>[await p.innerText('.dhead small'),...await p.locator('.kpi b').allInnerTexts()].join(' | ');
 console.log('minggu ini:',await k());await p.click('[data-pnav="-1"]');const l=await k();console.log('minggu lalu:',l);assert.match(l,/5 days \| 40:00 \| 8:00/);
 await p.click('[data-pnav="-1"]');console.log('kosong:',await k());assert.deepEqual(errs,[]);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
