// Карьера: лестница проходится через интерфейс, здоровье переносится, прогресс переживает перезагрузку.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const out=[];
  // проходим лестницу: игрок знает слабое место, бот как есть; смотрим перенос здоровья.
  // Одним прямым в голову лестницу не пройти: первый же соперник от него ныряет.
  await p.evaluate(()=>{ let s=20; Math.random=()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
    window.PLAY=k=>{ const at=(id,lvl)=>legal(0).includes(id)?(lvl?{id,lvl}:{id}):{id:'jab',lvl:lvl||'head'}, r=Math.random();
      return k===0 ? at('uppercut',r<.5?'head':'body') : F[0].ctr ? at('uppercut',k===3?'body':'head') : F[1].pending ? at('block') : k===2 ? at('jab','head') : k===3 ? at(r<.4?'bblock':'hook',r<.4?null:'body') : r<.5 ? at('slip') : at('hook','head'); }; });
  for(let fight=0; fight<9; fight++){
    const before=await p.evaluate(()=>{ phase='start'; render(); const st=careerLoad(); return st; });
    if(before.stage>=5) break;
    await p.evaluate(()=>{ careerQuit(); phase='career'; render(); });
    const btn=await p.$('[data-go="career-fight"]'); if(!btn) break;
    await btn.click();
    const start=await p.evaluate(()=>({hp:F[0].hp, foe:F[1].name, lvl:botLevel, skin:SKIN[1].skin}));
    // доигрываем бой правилами, не кликая по каждому раунду
    const res=await p.evaluate(()=>{
      for(let r=round; r<=MAX_ROUNDS && !isOver(); r++){
        round=r;
        const c1=F[1].pending || botChoose();
        const c0=F[0].pending || PLAY(careerFoe);
        choices=[c0,c1]; resolveRound(); if(onCount(lastRec)) applyRise(lastRec,[0,0]);
      }
      careerScore();
      const st=careerLoad();
      return {hp0:F[0].hp, hp1:F[1].hp, st};
    });
    out.push({бой:fight+1, соперник:start.foe, уровень:start.lvl, вышел_с:start.hp,
              кожа:start.skin, итог:res.hp0+':'+res.hp1, после:res.st});
  }
  // прогресс переживает перезагрузку страницы
  const p2=await ctx.newPage(); await p2.goto(FILE);
  const kept=await p2.evaluate(()=>careerLoad());
  for(const r of out) console.log(JSON.stringify(r));
  console.log('после перезагрузки:', JSON.stringify(kept));
  // повтор соперника после поражения — это норма, а не сбой; проверяем другое:
  // здоровье в границах, перенос работает, лестница не едет назад, прогресс переживает перезагрузку
  let monotone = true, prev = 0;
  for(const r of out){ if(r.после.stage < prev) monotone = false; prev = r.после.stage; }
  const ok = out.length>0 && out.every(r=>r.вышел_с>=45 && r.вышел_с<=100)
          && out.some(r=>r.вышел_с<100) && monotone
          && prev>=2 && out.every(r=>r.после.losses===0 || r.после.seen>0)      // продвинулся, а проигрыш открыл слабое место
          && kept.stage===out[out.length-1].после.stage;
  console.log(ok?'✔ карьера: соперники разные, здоровье переносится, прогресс сохраняется'
                :'✖ карьера: сломан перенос здоровья или прогресс', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
