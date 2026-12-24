// Тряпичная кукла: сгибаются ли локти и колени и не выворачиваются ли —
// по нарисованному скелету (под физикой это ragJ). Кадры шагаются вручную: 16.7 мс — обычный
// телефон, 50 мс — медленный. Живой цикл давал 3.7–10.5 на одном и том же файле: сдвиг делился
// на неровное время кадра, а рывок самого удара на медленной машине считался прыжком после него.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const r=await p.evaluate(async ()=>{
    // стаггер (тяжёлый удар, здоровья много) и нокаут (здоровье кончается)
    const CASES=[['crossLand',50,'head',100],['kick',44,'head',100],['spinLand',58,'head',60],['crossLand',50,'head',48]];
    const ang=(a,b2,c)=>{ const ux=a.x-b2.x, uy=a.y-b2.y, vx=c.x-b2.x, vy=c.y-b2.y;
      return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)+1e-9))))*180/Math.PI; };
    const out=[]; drawStage=function(){}; cutStart=function(){}; r3d=false;
    window.requestAnimationFrame=()=>0; let clock=1e6;
    for(const DT of [16.667, 50]) for(const [id,dmg,lvl,hp] of CASES){
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      const ko = hp-dmg<=0;
      const rc={round:1,choices:[{id:id,lvl:lvl},{id:'block'}],
        out:[{type:'atk',dmg:dmg,mult:1,why:'',ok:true},{type:'def',dmg:0}],
        hp:[100,Math.max(0,hp-dmg)],st:[70,80],ko:[false,ko],
        before:{hp:[100,hp],st:[100,100],pending:[null,null]}};
      const D=B[1]; let frames=0, rag=0, minE=180, maxE=0, minK=180, maxK=0, tip=0, tipHit=0, prev=null, prevT=0, prevRd=0, tipAt='', minKAt='';
      let straightE=0, straightK=0;
      for(const z of B){ z.breath=0; z.driftN=0; z.driftT=-9; z.drift=[0,0]; } let ms=7; Math.random=()=>{ ms=(ms*1664525+1013904223)>>>0; return ms/4294967296; };
      pacc=0; lastT=0; for(let i=0;i<60;i++){ clock+=16.667; frame(clock); }
      playRound(rc,()=>{});
      for(let g=0; seq && g<1500; g++){ clock+=DT; frame(clock); if(!seq) break;
        const J=D.drawJ || poseOf(D); frames++;
        const now=clock, rt=D.rd?D.rd.t:0;
        // rd.t === 0: физика только что стартовала в конце этого же кадра, а нарисован ещё позный скелет
        if(D.rd && D.rd.t > 0){ rag++;
          for(let k=0;k<2;k++){
            const e=ang(J.arms[k].sh,J.arms[k].el,J.arms[k].hand), kn=ang(J.legs[k].hip,J.legs[k].knee,J.legs[k].foot);
            minE=Math.min(minE,e); maxE=Math.max(maxE,e); if(kn<minK){ minK=kn; minKAt='rd.t='+D.rd.t+' dt='+(now-prevT).toFixed(0); } maxK=Math.max(maxK,kn);
            if(e>176) straightE++; if(kn>176) straightK++;
          }
        }
        // сдвиг приводится к кадру 16.7 мс
        if(prev){ const dt=Math.max(1, now-prevT), sc=16.667/dt;
          for(let k=0;k<2;k++){ const v=Math.max(sc*Math.hypot(J.arms[k].hand.x-prev.arms[k].hand.x, J.arms[k].hand.y-prev.arms[k].hand.y),
                                              sc*Math.hypot(J.legs[k].foot.x-prev.legs[k].foot.x, J.legs[k].foot.y-prev.legs[k].foot.y));
            // Первые 36 мс физики — сам импульс удара: там конечность и должна рвануть.
            // Кадр, НАЧАВШИЙСЯ внутри импульса, — тоже он, каким бы длинным ни был.
            // Прыжок ищем ПОСЛЕ импульса: там движение обязано быть непрерывным.
            if(D.rd && D.rd.t>0 && prevRd<=36){ tipHit=Math.max(tipHit, v); }
            else if(v>tip){ tip=v; tipAt=(D.rd?'rd.t='+(D.rd.t|0):'поза')+' dt='+dt.toFixed(0)+' seq.t='+(seq?seq.t|0:'-'); } } }
        prev=JSON.parse(JSON.stringify(J)); prevT=now; prevRd=rt; }
      out.push({удар:id, режим:ko?'нокаут':'стаггер', кадров_физики:rag, локоть_мин:+minE.toFixed(0), локоть_макс:+maxE.toFixed(0),
                колено_мин:+minK.toFixed(0), колено_макс:+maxK.toFixed(0), прямых_локтей:+(straightE/Math.max(1,rag*2)).toFixed(2),
                прямых_коленей:+(straightK/Math.max(1,rag*2)).toFixed(2), макс_скорость_конца:+tip.toFixed(1), в_импульсе:+tipHit.toFixed(1), кадр_макс_мс:Math.round(DT), где_макс:tipAt, где_колено_мин:minKAt});
    }
    return out;
  });
  console.log('углы в градусах (180 — прямая конечность); доля прямых — доля кадров физики с суставом > 176°');
  console.log('удар'.padEnd(11)+'режим    физ.кадров  локоть мин/макс  колено мин/макс  прямых Л/К  после импульса, ед/кадр@60  кадр, мс');
  let ok=true;
  for(const x of r){
    // сгиб до 12° — пятка к тазу, так бывает у лежащего; переразгибание (> 190°) — дефект
    const bend = x.локоть_мин<165 && x.колено_мин<165, safe = x.локоть_макс<=190 && x.колено_макс<=190 && x.локоть_мин>=12 && x.колено_мин>=12;
    if(x.кадров_физики>0 && !(bend&&safe)) ok=false;
    if(x.макс_скорость_конца>7) ok=false;
    console.log(x.удар.padEnd(11)+x.режим.padEnd(9)+String(x.кадров_физики).padStart(10)+
      (x.локоть_мин+'/'+x.локоть_макс).padStart(17)+(x.колено_мин+'/'+x.колено_макс).padStart(17)+
      (x.прямых_локтей+'/'+x.прямых_коленей).padStart(12)+String(x.макс_скорость_конца).padStart(10)+String(x.кадр_макс_мс).padStart(9));
  }
  for(const x of r) console.log('   ', x.удар, x.режим, 'в импульсе:', x.в_импульсе, '| макс после:', x.где_макс, '| колено мин:', x.где_колено_мин);
  console.log(ok?'✔ кукла гнётся в суставах и не выворачивается':'✖ кукла: сустав не гнётся, выворачивается или конечность прыгает', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
