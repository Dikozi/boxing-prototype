// Уровни бота: доля побед случайного игрока должна строго убывать лёгкий → средний → трудный,
// И трудный обязан ПОКАЗЫВАТЬ ИГРУ, а не одно действие. Самый сильный соперник,
// сводящийся к спаму одного удара, бьётся одним выученным ответом и прячет
// от игрока большую часть механик.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const p=await (await b.newContext()).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const N=2000;
  const r=await p.evaluate((N)=>{
    let seed=12345; const lcg=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
    /* Зерно закреплено: на 600 случайных боях разброс доли был ±2 пункта, разности
       ±2.8 при пороге 5 — проверка падала на неизменных правилах (36.8 против 33.3).
       Теперь одни и те же правила дают одно и то же число. */
    let ms=20241; Math.random=()=>{ ms=(ms+0x6D2B79F5)|0; let q=Math.imul(ms^(ms>>>15),1|ms); q=(q+Math.imul(q^(q>>>7),61|q))^q; return ((q^(q>>>14))>>>0)/4294967296; };
    const playerPick=()=>{ const L=legal(0); const id=L[Math.floor(lcg()*L.length)]; return ACT[id].level ? {id, lvl: lcg()<.5?'head':'body'} : {id}; };
    const out={}, mix={};
    let доступно=0;
    for(const lvl of ['easy','mid','hard']){
      let wins=0, koW=0, rounds=0; seed=12345;
      for(let n=0;n<N;n++){
        game='klinch'; mode='cpu'; setBotLevel(lvl); newFight();
        if(!доступно) доступно = legal(1).length;
        for(round=1; round<=MAX_ROUNDS && !isOver(); round++){
          choices=[null,null]; for(let i=0;i<2;i++) if(F[i].pending) choices[i]=F[i].pending;
          if(!choices[1]) choices[1]=botChoose(); if(!choices[0]) choices[0]=playerPick();
          const bid = choices[1] && choices[1].id;
          if(bid){ (mix[lvl] || (mix[lvl]={}))[bid] = ((mix[lvl]||{})[bid]||0)+1; }
          resolveRound(); rounds++;
          if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && lcg()<(lastRec.kdN[0]===1?.75:.5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]);   // счёт: игрок встаёт как в замере count.js
        }
        const w = F[1].ko || F[1].hp<=0 ? 0 : (F[0].ko || F[0].hp<=0 ? 1 : (F[0].hp>F[1].hp ? 0 : 1));
        if(w===0){ wins++; if(F[1].ko||F[1].hp<=0) koW++; }
      }
      out[lvl]={побед_игрока:+(100*wins/N).toFixed(1), из_них_нокаутом:koW, раундов_в_среднем:+(rounds/N).toFixed(1)};
    }
    setBotLevel('mid');
    const rep={};
    for(const lvl in mix){
      const m=mix[lvl], tot=Object.values(m).reduce((a,c)=>a+c,0);
      const top=Object.keys(m).sort((a,c)=>m[c]-m[a]);
      game='klinch'; newFight(); const стоечные = legal(1);      // список ходов свежего бойца: у выдохшегося в последнем бою двух не хватало
      rep[lvl]={разных: стоечные.filter(id=>m[id]).length, доступно:доступно, всего_ключей: top.length,
                самое_частое:top[0], доля_самого_частого:+(100*m[top[0]]/tot).toFixed(1),
                не_выбрал: legal(1).filter(id=>!m[id]),
                доли: top.slice(0,6).map(k=>k+' '+(100*m[k]/tot).toFixed(0)+'%').join(', ')};
    }
    return {out, rep};
  }, N);
  const r0 = r.out, rep = r.rep;
  console.log('случайный игрок против бота, '+N+' боёв на уровень');
  for(const k in r0) console.log('  '+k.padEnd(5), JSON.stringify(r0[k]));
  console.log('репертуар — сколько из ' + rep.hard.доступно + ' действий стойки бот вообще трогает:');
  for(const k in rep) console.log('  '+k.padEnd(5)+' '+String(rep[k].разных).padStart(2)+'/'+rep[k].доступно+
    ' · самое частое '+rep[k].самое_частое+' '+rep[k].доля_самого_частого+'%'+
    (rep[k].не_выбрал.length ? ' · ни разу: '+rep[k].не_выбрал.join(',') : ''));
  const e=r0.easy.побед_игрока, m=r0.mid.побед_игрока, h=r0.hard.побед_игрока;
  const порядок = e>=m+5 && m>=h+5;
  // Порог репертуара: трудный обязан трогать почти всё, что ему доступно,
  // и не сваливаться в одно действие. 9 из 10 — с запасом на один заведомо
  // слабый вариант; 30% — вдвое больше равномерной доли, но вдвое меньше
  // нынешнего спама вертушкой.
  const широк = rep.hard.разных >= Math.max(9, rep.hard.доступно - 1) && rep.hard.доля_самого_частого <= 30;
  const ok = порядок && широк;
  console.log(порядок?'  ✔ уровни различимы: лёгкий > средний > трудный с зазором ≥ 5 пунктов'
                     :'  ✖ уровни не различаются или порядок нарушен');
  console.log(широк?'  ✔ трудный показывает игру: разных ≥ 9, ни одно действие не выше 30%'
                   :'  ✖ трудный сузился: разных '+rep.hard.разных+' (нужно ≥ '+Math.max(9, rep.hard.доступно-1)+
                     '), самое частое '+rep.hard.доля_самого_частого+'% (нужно ≤ 30)');
  console.log(ok?'✔ бот: уровни различимы и трудный не вырождается':'✖ бот: отклонение', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
