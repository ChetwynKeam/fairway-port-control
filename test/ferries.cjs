// Local ferries (PORT.shuttles): none may wait outside for more than an hour, and two that share a berth may not overlap. PORT=portsmouth node test/ferries.cjs [seed wx]
const A=require('./engine.cjs')();if(!A.PORT.shuttles){console.log('ok   no local ferries here');process.exit(0)}
(async()=>{await A.loadMasks();const S=A.S,a=process.argv.slice(2),L=a.length?[a]:[['54','sw'],['59','ne']];for(const [sd,wx] of L){A.start({wx,level:'normal',start:9*3600,seed:+sd,seat:{CH:'ai',PC:'ai',TM:'ai',NV:'ai'},date:'2026-06-15'});const W={};let max=0,who='',over=0;
for(let i=0;i<7*3600;i++){A.tick(1);if(i%30)continue;const Q=S.ships.filter(v=>v.kind==='shuttle'&&!v.gone);for(const v of Q){W[v.n]=v.st!=='ALONGSIDE'&&v.m.v<.1?(W[v.n]||0)+.5:0;if(W[v.n]>max){max=W[v.n];who=v.n}}
for(const v of Q)for(const o of Q)if(v.id<o.id&&v.rt==='car'&&o.rt==='car'&&A.hullGap(v.T,[v.m.x,v.m.y,v.m.h],o.T,[o.m.x,o.m.y,o.m.h])<3)over++}
const ok=max<=60&&!over&&!S.inc.length;console.log(ok?'ok  ':'FAIL',wx,'seed',sd,'longest wait',max,'min',who,'overlaps',over,'inc',S.inc.length);if(!ok)process.exitCode=1}})();
