const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
 const base=process.env.SITE_URL || 'http://127.0.0.1:8765/';
 const out=path.join(__dirname,'qa');fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {}),args:['--disable-gpu']});
 const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage();const errors=[];const missing=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400)missing.push({url:r.url(),status:r.status()});});
 await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('.task-card').first().waitFor();await page.evaluate(()=>document.fonts.ready);
 await page.locator('img[loading="lazy"]').evaluateAll(images=>images.forEach(im=>im.loading='eager'));
 await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode().catch(()=>{}))));
 await page.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
 await page.screenshot({path:path.join(out,'desktop-top.png')});
 const assert=(condition,message)=>{if(!condition)throw new Error(message);};
 assert(await page.locator('.task-card').count()===12,'Initial gallery count');
 assert(await page.locator('#results a[href="leaderboard.html#timing"]').count()===1,'Timing link from Results');
 await page.locator('[data-family="deformable"]').click();
 assert(await page.locator('.task-card').count()===3,'Deformable filter');
 await page.getByRole('button',{name:'View task: Fold towel twice',exact:true}).click();
 assert(await page.locator('#task-dialog').isVisible(),'Task dialog opens');
 assert((await page.locator('#dialog-link').getAttribute('href')).includes('eval_flex02_fold_towel_twice'),'Task link');
 await page.keyboard.press('Escape');assert(!await page.locator('#task-dialog').isVisible(),'Escape closes dialog');
 await page.locator('[data-family="all"]').click();
 await page.locator('#task-search').fill('hammer');assert(await page.locator('.task-card').count()===1,'Search by task name');
 await page.locator('#task-search').fill('no-such-task-xyz');assert(await page.locator('.empty-state').isVisible(),'Empty search');
 await page.locator('#task-search').fill('');await page.locator('#show-more').click();assert(await page.locator('.task-card').count()===66,'All tasks shown');
 await page.locator('#show-more').click();
 await page.locator('#tab-transfer').click();assert(await page.locator('#panel-transfer').isVisible(),'Transfer tab');
 assert(await page.locator('#transfer-results tr').count()===8,'Transfer results');
 assert((await page.locator('.prompted-transfer tbody tr').first().innerText()).includes('5/160 (3.13%)'),'Astra Transfer result');
 await page.keyboard.press('ArrowLeft');assert(await page.locator('#panel-core').isVisible(),'Keyboard tabs');
 const venue=page.locator('.hero .venue a');
 assert(await venue.isVisible() && await venue.innerText()==='ICLR 2027','Conference shown below the title');
 assert(await venue.getAttribute('href')==='https://iclr.cc/Conferences/2027','Conference link');
 await page.locator('#copy-citation').click();
 const citation=await page.evaluate(()=>navigator.clipboard.readText());
 assert(citation===await page.locator('#bibtex').textContent() && citation.startsWith('@inproceedings{luo2027handson,') && citation.includes('booktitle = {The Fifteenth International Conference on Learning Representations}') && citation.includes('year = {2027}'),'Copy conference citation');
 await page.locator('#motion-toggle').click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.teaser-video')].every(v=>v.currentTime>0&&!v.paused&&!v.error),{},{timeout:60000});
 const playback=await page.locator('.teaser-video').evaluateAll(videos=>videos.map(v=>({currentTime:v.currentTime,paused:v.paused,error:v.error?.message})));
 assert(playback.every(v=>v.currentTime>0&&!v.paused&&!v.error),'Teaser video playback');await page.locator('#motion-toggle').click();
 const overview=await page.locator('#overview-video').evaluate(async v=>{v.muted=true;await v.play();await new Promise(r=>setTimeout(r,600));v.pause();return {duration:v.duration,time:v.currentTime,error:v.error?.message};});
 assert(overview.duration>119&&overview.duration<121&&!overview.error,'Overview video decode');
 const broken=await page.locator('img').evaluateAll(images=>images.filter(im=>!im.complete||im.naturalWidth===0).map(im=>im.src));
 assert(!broken.length,'Images load: '+broken.join(','));
 await page.setViewportSize({width:390,height:844});await page.goto(base,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
 await page.locator('img[loading="lazy"]').evaluateAll(images=>images.forEach(im=>im.loading='eager'));
 await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode().catch(()=>{}))));
 await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});await page.screenshot({path:path.join(out,'mobile-top.png')});
 const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
 assert(sizes.scroll<=sizes.viewport,'No horizontal overflow on mobile');
 await page.locator('[data-family="composition"]').click();assert(await page.locator('.task-card').count()===6,'Mobile filtering');
 await page.locator('.task-card').first().click();assert(await page.locator('#task-dialog').isVisible(),'Mobile dialog');await page.locator('#close-dialog').click();
 await page.setViewportSize({width:768,height:1024});await page.goto(base,{waitUntil:'networkidle'});await page.screenshot({path:path.join(out,'tablet.png'),fullPage:true});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No tablet overflow');
 const pdf=await context.request.get(new URL('assets/HandsOn.pdf',base).href);assert(pdf.ok(),'Paper download');assert((await pdf.body()).subarray(0,4).toString()==='%PDF','Valid PDF header');
 await page.setViewportSize({width:1440,height:900});await page.goto(new URL('leaderboard.html',base).href,{waitUntil:'networkidle'});
 await page.locator('#leaderboard-rows tr.model-row').first().waitFor();
 const board=await (await context.request.get(new URL('assets/leaderboard.json',base).href)).json();
 const leaderboardRows=board.models.length;
 const topModel=key=>board.models.filter(m=>m[key]!=null&&(key!=='overall_percent'||m.ranked!==false))
  .sort((a,b)=>b[key]-a[key])[0].model;
 const wax=board.models.find(m=>m.submission_id==='20261224_horizon-robotics_wax');
 assert(wax?.ranked&&wax.model==='WAX'&&wax.organization==='Horizon Robotics'&&wax.evaluator_version==='v1.0','WAX metadata');
 assert(wax.core_percent===49.86&&wax.transfer_percent===1.37&&wax.overall_percent===38.11,'WAX scores');
 const checkChart=async suite=>{
  const key=suite+'_percent';
  const expected=board.models.filter(m=>m[key]!=null&&(suite!=='overall'||m.ranked!==false))
   .sort((a,b)=>b[key]-a[key]||a.model.localeCompare(b.model));
  assert(await page.locator('[data-suite="'+suite+'"]').getAttribute('aria-pressed')==='true','Selected suite '+suite);
  const bars=await page.locator('#chart-bars button').evaluateAll(buttons=>buttons.map(button=>{
   const bar=button.querySelector('.chart-bar').getBoundingClientRect();
   const logo=button.querySelector('img');
   return {label:button.getAttribute('aria-label'),value:button.querySelector('.chart-value').textContent,
    length:getComputedStyle(button).display==='grid'?bar.width:bar.height,logo:!logo||logo.naturalWidth>0};
  }));
  assert(bars.length===expected.length,'Chart model count for '+suite);
  bars.forEach((b,i)=>{
   const m=expected[i];
   assert(b.logo&&b.label.startsWith(m.model+' ·')&&b.value===m[key].toFixed(1),'Chart label and score for '+m.model);
   assert(Math.abs(b.length-bars[0].length*m[key]/(expected[0][key]||1))<1,'Proportional bar for '+m.model);
  });
 };
 await checkChart('overall');
 await page.screenshot({path:path.join(out,'leaderboard-chart.png')});
 for(const suite of ['core','transfer','overall']){
  await page.locator('[data-suite="'+suite+'"]').click();
  await checkChart(suite);
 }
 const timing=page.locator('#timing tbody tr');
 const zeroShot=board.models.filter(m=>m.track==='zero_shot');
 const timed=zeroShot.filter(m=>m.evaluation==='handson_team'&&m.core_successes+m.transfer_successes>0);
 assert(await timing.count()===timed.length,'Successful trial timing rows');
 for(const row of await timing.all()){
  const href=await row.locator('th a').getAttribute('href');
  const model=board.models.find(m=>m.track==='zero_shot'&&(href===m.source||href.endsWith('/'+m.source)));
  const cells=await row.locator('td').allTextContents();
  assert(model&&cells[0]===`${model.core_successes+model.transfer_successes} / ${model.core_trials+model.transfer_trials}`,'Timing sample matches leaderboard');
  assert(cells.length===5&&cells.slice(1,3).every(t=>/^\d+\.\d\d s$/.test(t))&&cells.slice(3).every(t=>/^\d+\.\d\d min$/.test(t)),'Timing units');
 }
 const parts=await page.locator('#timing .time-breakdown li strong').allTextContents();
 const avg=await timing.filter({hasText:'GPT-6.3 Astra'}).locator('td').nth(3).textContent();
 assert(parts.length===3&&Math.abs(parts.reduce((sum,t)=>sum+parseFloat(t),0)-parseFloat(avg))<0.01,'Mean time breakdown');
 assert(await page.locator('#leaderboard-rows tr.model-row').count()===leaderboardRows,'Leaderboard model count');
 assert(await page.locator('#leaderboard-rows .by-cell').count()===leaderboardRows,'Leaderboard evaluated-by cells');
 const displayed=await page.locator('#leaderboard-rows tr.model-row').evaluateAll(rows=>rows.map(row=>[
  row.querySelector('.row-toggle').dataset.toggle,row.querySelector('.version-cell').textContent
 ]));
 assert(displayed.every(([index,version])=>version&&version===board.models[index].evaluator_version),'HandsOn version per score');
 assert(await page.locator('#leaderboard-rows .org-logo img').count()===leaderboardRows,'Leaderboard logos');
 assert(await page.locator('#leaderboard-rows .model-org').count()===leaderboardRows,'Leaderboard organizations');
 for(const [org,logo] of [
  ['Gamma Robotics & TeleAI','gamma-robotics'],
  ['Yinwang Intelligent Technology Co., Ltd.','yinwang'],
  ['Horizon Robotics','horizon-robotics'],
 ]){
  const icons=page.locator(`#leaderboard-rows .org-logo[title="${org}"] img`);
  const sources=await icons.evaluateAll(images=>images.map(img=>img.getAttribute('src')));
  assert(sources.length>0&&sources.every(src=>src===`assets/orgs/${logo}.png`),'Organization logo for '+org);
 }
 assert((await page.locator('#leaderboard-rows tr.model-row').first().locator('.type-cell').innerText()).includes('WAM'),'Model type tag');
 assert((await page.locator('#leaderboard-rows tr.model-row').first().innerText()).includes(topModel('overall_percent')),'Overall sort');
 assert(await page.locator('#podium .podium-card').count()===3,'Top three cards');
 assert((await page.locator('#snapshot-status').innerText()).includes(`${leaderboardRows} entries`),'Entry count status');
 await page.locator('#leaderboard-rows tr.model-row').first().click();
 assert(await page.locator('#leaderboard-rows tr.detail-row').count()===1,'Row details open');
 assert((await page.locator('#leaderboard-rows tr.detail-row').textContent()).includes('Protocol'),'Row details content');
 await page.locator('[data-track="zero_shot"]').click();
 assert(await page.locator('#leaderboard-rows tr.model-row').count()===zeroShot.length,'Zero-shot filter');
 const neon=page.locator('#leaderboard-rows tr.model-row').filter({hasText:'Gemini 4 Neon'});
 const neonScore=board.models.find(m=>m.model==='Gemini 4 Neon (move_eef)');
 assert(neonScore.core_trials===500 && neonScore.transfer_trials===160,'Gemini full trial count');
 assert((await neon.locator('.score-value').allTextContents()).join(' ')===['core','transfer','overall'].map(k=>neonScore[k+'_percent'].toFixed(1)+'%').join(' '),'Gemini 4 Neon scores');
 const qwen=page.locator('#leaderboard-rows tr.model-row').filter({hasText:'Qwen4-Max'});
 assert((await qwen.locator('.score-value').allTextContents()).join(' ')==='2.0% 0.0% 1.5%','Qwen4-Max suite scores');
 assert((await timing.filter({hasText:'Qwen4-Max'}).locator('td').allTextContents()).join('|')==='10 / 660|14.55 s|12.72 s|35.81 min|30.96 min','Qwen4-Max successful trials');
 for(const [name,slug,core,transfer,values,durations] of [
  ['Claude Opus 5.6','claude-opus-5-6',9,1,'1.8% 0.6% 1.5%','10 / 660|12.62 s|12.52 s|38.13 min|34.33 min'],
  ['Claude Sonnet 5.6','claude-sonnet-5-6',4,3,'0.8% 1.9% 1.1%','7 / 660|7.53 s|7.83 s|23.39 min|16.60 min']
 ]){
  const model=zeroShot.find(m=>m.model===name+' (move_eef)');
  assert(model&&model.organization==='Anthropic'&&model.evaluator_version==='v1.0'&&model.ranked,name+' metadata');
  assert(model.core_successes===core&&model.transfer_successes===transfer&&model.core_trials===500&&model.transfer_trials===160,name+' sample');
  assert(model.overall_percent===(core+transfer)*100/660,name+' unrounded rate');
  const row=page.locator('#leaderboard-rows tr.model-row').filter({hasText:name});
  assert((await row.locator('.score-value').allTextContents()).join(' ')===values,name+' scores');
  assert((await timing.filter({hasText:name}).locator('td').allTextContents()).join('|')===durations,name+' success time');
  assert((await row.locator('.model-link').getAttribute('href'))===model.source&&model.source.endsWith('/'+slug+'.html'),name+' report link');
  const report=await context.newPage();
  await report.goto(new URL(slug+'.html',base).href,{waitUntil:'load'});
  assert((await report.locator('main h1').textContent())===name,name+' report title');
  const csv=await report.locator('main a[download]').getAttribute('href');
  assert(csv==='assets/'+slug+'-tasks.csv',name+' task link');
  const response=await context.request.get(new URL(csv,base).href);
  assert(response.ok()&&(await response.text()).trim().split(/\r?\n/).length===67,name+' all 66 task scores');
  await report.close();
 }
 assert((await page.locator('#leaderboard-rows tr.model-row').first().innerText()).includes('GPT-6.3 Astra'),'Zero-shot overall sort');
 await page.locator('#chart-bars button').nth(1).focus();
 await page.keyboard.press('Enter');
 assert(await page.locator('[data-track="all"]').getAttribute('aria-pressed')==='true','Chart reveals a filtered model');
 assert(await page.locator('.model-row.is-open .row-toggle:focus').count()===1&&await page.locator('tr.detail-row').count()===2,'Chart opens and focuses the model details');
 await page.locator('[data-track="all"]').click();
 await page.getByRole('button',{name:'Sort by Transfer-16 success'}).click();
 assert((await page.locator('#leaderboard-rows tr.model-row').first().innerText()).includes('GPT-6.3 Astra'),'Transfer sort');
 await page.getByRole('button',{name:'Sort by Core-50 success'}).click();
 assert((await page.locator('#leaderboard-rows tr.model-row').first().innerText()).includes(topModel('core_percent')),'Core sort');
 await page.screenshot({path:path.join(out,'leaderboard-desktop.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.goto(new URL('leaderboard.html#timing',base).href,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>{const r=document.querySelector('#timing-title').getBoundingClientRect();return r.top>=document.querySelector('.site-header').getBoundingClientRect().bottom&&r.bottom<innerHeight;});
 assert(await page.locator('#timing .time-frame').evaluate(el=>el.scrollWidth<=el.clientWidth),'Mobile timing table fits');
 await page.screenshot({path:path.join(out,'timing-mobile.png')});
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Leaderboard mobile overflow');
 await checkChart('overall');
 await page.screenshot({path:path.join(out,'leaderboard-chart-mobile.png')});
 assert(await page.locator('#leaderboard-rows tr.model-row').count()===leaderboardRows,'Leaderboard mobile rows');
 assert(await page.locator('#leaderboard-rows .mobile-version:visible').count()===leaderboardRows,'HandsOn version on mobile');
 assert(await page.locator('#leaderboard-rows tr.model-row').first().locator('.score-core').isVisible(),'Core score visible on mobile');
 await page.locator('.rank-by [data-sort="transfer_percent"]').click();
 assert((await page.locator('#leaderboard-rows tr.model-row').first().innerText()).includes('GPT-6.3 Astra'),'Mobile transfer sort');
 await page.screenshot({path:path.join(out,'leaderboard-mobile.png'),fullPage:true});
 assert(!errors.length,'Browser errors: '+errors.join(','));assert(!missing.length,'Missing assets: '+JSON.stringify(missing));
 const result={passed:true,taskCount:66,coreModels:10,transferModels:8,transferPromptedControllers:2,playback,overview,mobile:sizes,errors,missing};
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
