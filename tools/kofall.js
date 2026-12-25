// Нокаут: сперва видно, как голова отвечает на удар, потом само падение; лежащий в кадре.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const r=await p.evaluate(async ()=>{
    const ang=(a,b2,c)=>{ const ux=a.x-b2.x, uy=a.y-b2.y, vx=c.x-b2.x, vy=c.y-b2.y;
      return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)+1e-9))))*180/Math.PI; };
    game='box'; mode='pvp'; newFight(); resetRing();
    phase='reveal'; revealDone=false; render(); paintRing();
    const rc={round:1,choices:[{id:'crossLand',lvl:'head'},{id:'step'}],
      out:[{type:'atk',dmg:50,mult:1,why:'',ok:true},{type:'def',dmg:0}],
      hp:[100,0],st:[70,20],ko:[false,true],before:{hp:[100,49],st:[100,40],pending:[null,null]}};
    const D=B[1], tr=[];
    playRound(rc,()=>{});
    await new Promise(res=>{ const tick=()=>{ if(!seq) return res();
      const J=D.drawJ||poseOf(D);
      let e=180; for(let k=0;k<2;k++) e=Math.min(e, ang(J.arms[k].sh,J.arms[k].el,J.arms[k].hand), ang(J.legs[k].hip,J.legs[k].knee,J.legs[k].foot));
      tr.push({t:seq.t, hit:seq.hit, rd:!!D.rd, wait:!!D.koWait, down:!!D.down, hurt:!!D.hurt, out:Math.max(Math.abs(toScreen(J.head.x,0).x-VW/2), Math.abs(toScreen(B[0].drawJ.head.x,0).x-VW/2))+HEAD_R*viewSc()-VW/2, ang:e, hipY:FLOOR-J.hip.y});
      requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    const firstRd=tr.findIndex(q=>q.rd), hit=tr.findIndex(q=>q.hit);
    const visible=tr.filter(q=>q.rd).length, react=tr.filter(q=>q.wait && q.hurt).length;
    const minAng=Math.min(...tr.filter(q=>q.rd).map(q=>q.ang), 180);
    const last=tr[tr.length-1];
    return {голова_за_краем_px:+Math.max(...tr.filter(q=>q.t>=tr[tr.length-1].t-200).map(q=>q.out)).toFixed(0), кадров:tr.length, попадание_кадр:hit, физика_с_кадра:firstRd, падение_видно_кадров:visible, реакция_до_падения_кадров:react, пауза_до_падения_мс:Math.round(tr[firstRd].t-tr[hit].t), мин_угол_в_падении:+minAng.toFixed(0), лежит_в_конце:last.down && last.hipY<8, таз_в_конце:+last.hipY.toFixed(1)};
  });
  console.log(JSON.stringify(r));
  const ok = r.голова_за_краем_px<=0 && r.физика_с_кадра>r.попадание_кадр && r.реакция_до_падения_кадров>=6 && r.пауза_до_падения_мс<=420 && r.падение_видно_кадров>=20 && r.лежит_в_конце;
  console.log(ok?'✔ нокаут: реакция на удар, потом падение, всё на виду':'✖ нокаут: падение не видно или не состоялось', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
