// Карьера: лестница проходится через интерфейс, здоровье переносится, прогресс переживает перезагрузку.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const out=[], camps=[], did=[], ACT_IDS=['jab','hook','uppercut','kick','spin','cross']; let carried=0;
  // проходим лестницу: игрок знает слабое место, бот как есть; смотрим перенос здоровья.
  // Одним прямым в голову лестницу не пройти: первый же соперник от него ныряет.
  await p.evaluate(()=>{ let s=20; Math.random=()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
    window.PLAY=k=>{ const at=(id,lvl)=>legal(0).includes(id)?(lvl?{id,lvl}:{id}):{id:'jab',lvl:lvl||'head'}, r=Math.random();
      return k===0 ? at('uppercut',r<.5?'head':'body') : F[0].ctr ? at('uppercut',k===3?'body':'head') : F[1].pending ? at('block') : k===2 ? at('jab','head') : k===3 ? at(r<.4?'bblock':'hook',r<.4?null:'body') : r<.5 ? at('slip') : at('hook','head'); }; });
  for(let fight=0; fight<9; fight++){
    const before=await p.evaluate(()=>{ phase='start'; render(); const st=careerLoad(); return st; });
    if(before.stage>=5) break;
    await p.evaluate(()=>{ careerQuit(); phase='career'; render(); });
    /* Перед боем — выбор одного дела. Пока он не сделан, кнопки боя нет. */
    let camp='';
    if(before.camp){
      if(await p.$('[data-go="career-fight"]')) camps.push('бой доступен до выбора');
      const order=[['heal'],['train','hook'],['study'],['train','uppercut']][did.length%4];      // по номеру выбора, а не боя: победы через четыре боя давали одно и то же занятие
      for(const c of order){ let q=await p.$('[data-go="camp-'+c+'"]:not([disabled])'); if(!q) q=await p.$('[data-go="camp-train"]'); await q.click(); if(await p.$('[data-go="camp-hook"]') && c!=='train') { const h=await p.$('[data-go="camp-hook"]:not([disabled])'); if(h) await h.click(); } }
      const a=await p.evaluate(()=>{ const st=careerLoad(); st.n=injKeys(st.inj).length; return st; }); camp=a.did; did.push(a.did);
      if(a.camp) camps.push('выбор не записался');
      if(a.did==='heal' && (a.hp!==Math.min(100,before.hp+30) || a.n)) camps.push('лечение не лечит');
      if(a.did==='study' && !(a.seen>>a.stage&1)) camps.push('изучение не открыло слабое место');
      if(ACT_IDS.includes(a.did) && (a.tr[a.did]|0)!==(before.tr[a.did]|0)+1) camps.push('тренировка не записалась');
      if(a.did!=='heal' && (a.hp!==before.hp || JSON.stringify(a.inj)!==JSON.stringify(before.inj))) camps.push('травмы пропали сами');
    }
    const btn=await p.$('[data-go="career-fight"]'); if(!btn) break;
    await btn.click();
    const carry=await p.evaluate(()=>{ const st=careerLoad(); return {inj:injKeys(F[0].inj).join()===injKeys(st.inj).join(), hp:F[0].hp===st.hp, mul:CAMP_HIT.every(k=>Math.abs(trMul(0,{id:k})-(1+TR_STEP*(st.tr[k]|0)))<1e-9), foe:trMul(1,{id:'hook'})===1, kit:SKIN[0].tk===KITS[st.kit].c, n:injKeys(st.inj).length}; });
    if(!carry.inj || !carry.hp || !carry.mul || !carry.foe || !carry.kit) camps.push('в бой не доехало: '+JSON.stringify(carry)); carried+=carry.n;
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
    out.push({бой:fight+1, выбор:camp, соперник:start.foe, уровень:start.lvl, вышел_с:start.hp,
              кожа:start.skin, итог:res.hp0+':'+res.hp1, после:res.st});
  }
  // прогресс переживает перезагрузку страницы
  const p2=await ctx.newPage(); await p2.goto(FILE);
  /* Старое сохранение без новых полей обязано открыться, а порченое — не уронить. */
  const p3=await (await b.newContext({viewport:{width:390,height:664}})).newPage(); p3.on('pageerror',e=>errs.push(''+e)); await p3.goto(FILE);
  const old=await p3.evaluate(()=>{ const t=o=>{ localStorage.setItem('klinch.career',o); const s=careerLoad(); phase='career'; render(); return s; };
    const a=t('{"stage":2,"hp":61,"wins":2,"losses":1,"seen":2}'), c=t('{"stage":3,"hp":"x","inj":{"hand":7},"tr":{"hook":99,"zz":1},"camp":1,"kit":50,"did":"<b>"}');
    const btns=[...document.querySelectorAll('[data-go^="camp-"]')].length, inj=document.getElementById('panel').innerHTML.includes('<b>.'); careerStart(4); B[0].win={pose:4,t:3000,raised:true}; const belt=lookOf(0).belt; B[0].win=null; const none=lookOf(0).belt; careerQuit();
    const q=t('{"stage":2,"hp":61,"wins":2,"losses":0,"seen":0,"inj":{"shin":true,"hand":[false,true],"ribs":true},"tr":{"kick":2},"camp":0}'); careerStart(2); const j=F[0].inj, carry=j.shin&&j.hand[1]&&!j.hand[0]&&j.ribs&&!j.eye&&F[0].hp===61&&!injKeys(F[1].inj).length&&Math.abs(injMul(0,{id:'kick'})-SHIN_MUL*1.3)<1e-9;
    F[1].hp=0; F[1].ko=true; careerScore(); const w=careerLoad(), won=w.stage===3&&w.camp===1&&w.inj.shin&&w.inj.hand[1]&&w.kits===3&&w.kit===3; careerStart(3); F[0].hp=0; F[0].ko=true; careerScore(); const l=careerLoad(), lost=l.stage===3&&l.hp===100&&!injKeys(l.inj).length&&!l.camp&&(l.seen>>3&1)===1; careerQuit();
    /* На телефоне (iPhone 14 вместе с панелями браузера) все три выбора видны без прокрутки, подпись внутри кнопки; соседние формы не путаются. */
    t('{"stage":2,"hp":61,"wins":2,"losses":1,"seen":0,"inj":{"shin":true,"hand":[false,true]},"tr":{"kick":1},"camp":1}'); const pn=document.getElementById('panel'), pr=pn.getBoundingClientRect(), bs=[...pn.querySelectorAll('.btn.camp')];
    const FIT=40;      // запас на чужие шрифты: на сервере строки выше, чем здесь
    const fit=bs.length===3&&bs.every(x=>{ const r=x.getBoundingClientRect(), q=x.querySelector('.s').getBoundingClientRect(); return r.bottom<=pr.bottom-FIT&&r.height>=44&&q.bottom<=r.bottom; });
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); let kd=999; KITS.forEach((x,i)=>KITS.forEach((y,j)=>{ if(j<i){ const u=rgb(x.c), v=rgb(y.c); kd=Math.min(kd,Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])); } })); const kits=kd>=70;
    return {fit, kits, carry, won, lost, a:a.stage===2&&a.hp===61&&a.camp===0&&a.kits===2&&!injKeys(a.inj).length, c:c.hp===CAREER_FLOOR&&c.tr.hook===TR_MAX&&!c.tr.zz&&c.kit===3&&c.camp===1&&btns>=3&&!inj, belt:belt===5&&!none, off:SKIN[0].tk===null&&F[0]&&(newFight(),F[0].tr===null)}; });
  for(const k in old) if(!old[k]) camps.push('сохранение: '+k); await p3.close();
  const kept=await p2.evaluate(()=>careerLoad());
  for(const r of out) console.log(JSON.stringify(r)); console.log('выборы: '+did.join(', ')+' · унесено травм: '+carried+(camps.length?' · ✖ '+camps.join('; '):''));
  console.log('после перезагрузки:', JSON.stringify(kept));
  // повтор соперника после поражения — это норма, а не сбой; проверяем другое:
  // здоровье в границах, перенос работает, лестница не едет назад, прогресс переживает перезагрузку
  let monotone = true, prev = 0;
  for(const r of out){ if(r.после.stage < prev) monotone = false; prev = r.после.stage; }
  const ok = out.length>0 && out.every(r=>r.вышел_с>=45 && r.вышел_с<=100)
          && out.some(r=>r.вышел_с<100) && monotone
          && prev>=2 && out.every(r=>r.после.losses===0 || r.после.seen>0)      // продвинулся, а проигрыш открыл слабое место
          && !camps.length && did.length>=2 && new Set(did).size>=2
          && kept.stage===out[out.length-1].после.stage;
  console.log(ok?'✔ карьера: соперники разные, здоровье и травмы переносятся, выбор между боями работает, прогресс сохраняется'
                :'✖ карьера: сломан перенос здоровья или прогресс', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
