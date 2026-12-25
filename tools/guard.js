// Рука, которая не бьёт, не проходит сквозь собственную шею и голову — ни в
// замахе, ни после удара.
const { chromium } = require('./pw');
const F = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const MIN = 4.3;      // ближе к оси шеи перчатка уже внутри неё (сумма радиусов около 5)
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(''+e)); await p.goto(F); await p.waitForTimeout(500);
 const r=await p.evaluate(async()=>{ window.requestAnimationFrame=()=>0; await new Promise(q=>setTimeout(q,150)); if(window.introStart) introStart=(r,th)=>th(); drawStage=()=>{}; let now=1e7; const out=[];
  const seg=(P,A,B)=>{ const d=[B.x-A.x,B.y-A.y,(B.z||0)-(A.z||0)], w=[P.x-A.x,P.y-A.y,(P.z||0)-(A.z||0)], L=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]; let t=(w[0]*d[0]+w[1]*d[1]+w[2]*d[2])/L; t=Math.max(0,Math.min(1,t)); return Math.hypot(w[0]-t*d[0],w[1]-t*d[1],w[2]-t*d[2]); };
  for(const [id,lvl] of [['jab','head'],['jab','body'],['hook','head'],['hook','body'],['uppercut','head'],['uppercut','body'],['kick','head'],['crossLand'],['spinLand','head']]) for(const who of [0,1]){ careerOn=false; game='klinch'; mode='pvp'; newFight(); resetRing(); const c=lvl?{id,lvl}:{id}, o={id:'jab',lvl:'head'}; choices=who?[o,c]:[c,o]; resolveRound(); lastRec.introSeen=true; const st=n=>{ for(let i=0;i<n;i++){ now+=16.667; frame(now); } }; st(60); runRound(lastRec,()=>{});
   const g=id==='uppercut'||id==='crossLand'?0:1; let m=[99], n=0; for(let i=0;i<260&&seq;i++){ st(1); if(!seq) break; const J=B[who].J, H=J.arms[g].hand, d=seg(H,J.neck,J.head); if(d<4.3) n++; if(d<m[0]) m=[+d.toFixed(1),Math.round(seq.t-seq.imp),'hand',[H.x-J.neck.x,H.y-J.neck.y,H.z||0].map(x=>+(x).toFixed(1)).join('/'),'yaw '+(+(B[who].yaw&&B[who].yaw.x||0)).toFixed(2)]; }
   out.push([m[0],id+' '+(lvl||'')+' угол '+who+': '+m.join(' ')+' кадров внутри: '+n]); } return out; }); const bad=r.filter(q=>q[0]<MIN); (bad.length?bad:r.slice().sort((a,c)=>a[0]-c[0]).slice(0,3)).forEach(q=>console.log((bad.length?'! ':'  ')+q[1]));
 console.log(bad.length||errs.length?'✖ защита: перчатка в шее, случаев '+bad.length:'✔ защита: рука без удара не входит в шею',' ошибок:',errs.length,errs.slice(0,2)); await b.close(); process.exit(bad.length||errs.length?1:0); })().catch(e=>{ console.log('✖ '+e); process.exit(1); });
