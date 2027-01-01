// every emergency and harbour job, run to its end three ways: by the AI, by a player pressing the first button, and ignored. node test/jobs.cjs [kind ...]
const A=require('./engine.cjs')(),K=process.argv.slice(2);(async()=>{await A.loadMasks();const S=A.S;let bad=0;
for(const k of K.length?K:['mob','strait','fire','drag','lines','fuel','dredge','dive'])for(const how of ['ai','me','none']){const gale=k==='drag'||k==='lines';let j=null,t0,dry=0,far=0;
 A.start({wx:gale?'gale':'calm',level:'normal',start:36000,seed:7,events:false,seat:{CH:'ai',PC:how==='ai'?'ai':'me',TM:'ai',NV:'ai'},date:'2026-06-15'});
 for(let i=0;i<(k==='drag'?5:2)*7200&&!j;i++){if(how!=='ai'){S.seat.PC='ai'}A.tick(.5);if(i%120===0&&i>2400){const r=A.START[k]();if(r)j=r===true?{k,d:S.ships.find(v=>v.loose)}:r}}
 if(!j){console.log('FAIL',k,how,'never started');bad++;continue}
 for(let i=0;i<30&&j.k==='drag'&&!j.id;i++){S.seat.CH='me';for(let q=0;q<20;q++)A.tick(.5);if(how==='ai')S.seat.CH='ai';const f=S.jobs.find(x=>x.k==='drag');if(f)j=f}
 if(k==='drag'&&how!=='ai'){S.seat.CH='me'}t0=S.t;const p0=S.score.pts;const n=how==='none'&&(k==='lines'||k==='fire'||k==='drag')?1:2;
 for(let i=0;i<n*7200&&!j.over;i++){S.seat.PC=how==='ai'?'ai':'me';if(how==='me'&&i%40===0)for(const a of A.jobActs(j))if(!['NO','OFF','LATER'].includes(a[0]))A.jobDo(j.id,a[0],a[2]);A.tick(.5);for(const c of S.craft)if(['lifeboat','rescue','barge','dredger'].includes(c.k)&&A.isLand(c.x,c.y)){if(!dry++)console.log('on land',c.n,Math.round(c.x)+','+Math.round(c.y),'to',(c.way||[]).map(p=>p.map(Math.round).join()).join(' '))}}
 const mins=Math.round((S.t-t0)/60),end=j.over;S.seat.PC=S.seat.CH='ai';for(let i=0;i<1.2*7200;i++)A.tick(.5);const home=S.craft.filter(c=>['lifeboat','rescue','barge','dredger'].includes(c.k)).every(c=>A.dist([c.x,c.y],[c.hx,c.hy])<30),paused=S.ships.some(v=>v.pause),left=S.ships.filter(v=>v.adrift||v.fire>0).length;
 const ok=(end||how==='none'&&(k==='lines'||k==='drag'||k==='fuel'))&&!dry&&!paused&&S.lines<=(A.PORT.craft.lines||3)&&home&&!(how==='ai'&&S.score.inc);if(!ok)bad++;console.log(ok?'ok  ':'FAIL',k,how,end?mins+' min':'still open','home',home,'dry',dry,'paused',paused,'left',left,'lines',S.lines,'inc',S.inc.map(x=>x.text).join('; '))}
process.exit(bad)})().catch(e=>{console.error(e);process.exit(1)})
