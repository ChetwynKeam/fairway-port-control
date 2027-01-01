// every Academy exercise, played through by its own commands
const A=require('./engine.cjs')();(async()=>{await A.loadMasks();const S=A.S;let bad=0;for(const L of A.LESSONS.filter(l=>!process.argv[2]||process.argv.slice(2).includes(l.id))){A.startLesson(L);const t0=S.t;let err='';while(!S.lesson.over&&S.t-t0<5*3600){const s=L.steps[S.lesson.i];if(s.do&&S.tick%20<.5){const c=s.do();if(Array.isArray(c)){const r=A.command(S.ships.find(v=>v.n===c[0]),c[1],c[2]);if(!r[0])err=r[1]}}A.tick(.5)}
console.log(S.lesson.over?'ok  ':'FAIL',L.id,Math.round((S.t-t0)/60)+' min','step',S.lesson.i,'incidents',S.score.inc,err);if(!S.lesson.over||S.score.inc)bad++}
if(A.PORT.id==='portsmouth')process.exit(bad);
// typed orders
A.start({wx:'sw',level:'normal',start:36000,seed:11,seat:{CH:'me',PC:'me',TM:'ai'},date:'2026-06-15'});for(let i=0;i<1200;i++)A.tick(.5);const v=S.ships.find(v=>v.visit&&v.leg==='ARR'&&A.moving(v)&&v.freq==='CH');
for(const t of [v.n+' reduce to twelve knots',v.c+' resume normal speed',v.c+' contact port control',v.c+' berth 9',v.n+' plan approved',v.c+' hold outside',v.c+' two tugs','zzz fly','d opale berth seven'])console.log(t,'→',JSON.stringify(A.phrase(t)),v.order,v.berth);process.exit(bad)})()
