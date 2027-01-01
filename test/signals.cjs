// the entrance signals, set by hand
const A=require('./engine.cjs')();(async()=>{await A.loadMasks();const S=A.S;let bad=0;const ok=(n,c,x='')=>{console.log(c?'ok  ':'FAIL',n,x);if(!c)bad++};
A.start({wx:'calm',level:'busy',start:36000,seed:11,events:false,seat:{CH:'ai',PC:'me',TM:'ai'},date:'2026-06-15'});const until=(f,h=3)=>{const t=S.t;while(!f()&&S.t-t<h*3600)A.tick(.5);return f()};
const find=()=>S.ships.find(v=>v.visit&&v.ent==='E'&&v.need&&v.need.k==='PLAN'&&v.freq==='PC');until(find);let v=find();A.command(v,'PLAN');until(()=>v.need&&v.need.k==='ENTER');
ok('set out only',A.setSignal('E','out')[0]);ok('lights',A.signal('E','out')==='R'&&A.signal('E','in')==='W');let r=A.command(v,'ENTER');ok('entry refused',!r[0],r[1]);
ok('closed by typed order',A.phrase('eastern signals closed')[0]&&A.signal('E','out')==='F');r=A.command(v,'ENTER');ok('entry refused when closed',!r[0],r[1]);
A.phrase('east entrance automatic');ok('automatic',S.ent.E.mode==='auto');for(let i=0;i<4&&!v.clr.enter;i++){r=A.command(v,'ENTER');for(let k=0;k<20;k++)A.tick(.5)}ok('cleared in, lights change',v.clr.enter&&A.signal('E','out')==='W',r[1]||'');
r=A.setSignal('E','shut');ok('closing recalls a ship that can stop',S.ent.E.mode==='shut'&&(!v.clr.enter||/finish/.test(r[1])),r[1]);S.seat.PC='ai';for(let i=0;i<20;i++)A.tick(.5);ok('the AI opens it again',S.ent.E.mode==='auto');until(()=>v.st==='ALONGSIDE');ok('ship berths after all',v.st==='ALONGSIDE'&&!S.score.inc,'track points '+v.trail.length);process.exit(bad)})()
