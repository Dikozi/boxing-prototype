// Баланс правил: турнир чистых стратегий в боксе. Каждая стратегия играет
// против всех остальных с набором зёрен; доля очков показывает, есть ли у
// действия своя ниша. Ловит выродившиеся правила: удар, который не окупается
// НИКОГДА, и удар, который бьёт всё. Замер до правки, порог после.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async()=>{
  const b=await chromium.launch();
  const p=await (await b.newContext()).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(''+e));
  await p.goto(FILE);
  const r=await p.evaluate(()=>{
    const ATK=[['прямой/гол',{id:'jab',lvl:'head'}],['прямой/корп',{id:'jab',lvl:'body'}],
               ['хук/гол',{id:'hook',lvl:'head'}],['хук/корп',{id:'hook',lvl:'body'}],
               ['аппер/гол',{id:'uppercut',lvl:'head'}],['аппер/корп',{id:'uppercut',lvl:'body'}],
               ['нога/гол',{id:'kick',lvl:'head'}],['нога/корп',{id:'kick',lvl:'body'}],
               ['вертушка/гол',{id:'spin',lvl:'head'}],['вертушка/корп',{id:'spin',lvl:'body'}],
               ['кросс',{id:'cross'}]];
    const SER=[['двойка',{id:'duo'}],['связка',{id:'mix'}]];
    const DEF=[['блок',{id:'block'}],['блок корп',{id:'bblock'}],['нырок',{id:'slip'}],['шаг',{id:'step'}]];
    const ALL=ATK.concat(DEF);
    function fight(a,bq,seed){
      game='box'; mode='pvp'; pick=['wrestler','striker']; newFight(); rngS=fightSeed=seed;
      for(let r=1;r<=MAX_ROUNDS && !isOver();r++){
        round=r;
        // поплывшему часть ударов недоступна: раунд он пережидает прямым
        const mk=(k,st)=>F[k].pending || (legal(k).indexOf(st.id)<0 ? {id:'jab', lvl:st.lvl||'head'} : ACT[st.id].level ? {id:st.id, lvl:st.lvl} : {id:st.id});
        choices=[mk(0,a),mk(1,bq)]; resolveRound();
      }
      if(F[0].ko !== F[1].ko) return F[1].ko ? 1 : 0;           // перелом кончает бой и при полном здоровье
      if(F[0].hp<=0 && F[1].hp<=0) return .5;
      if(F[1].hp<=0) return 1; if(F[0].hp<=0) return 0;
      return F[0].hp>F[1].hp ? 1 : (F[0].hp<F[1].hp ? 0 : .5);
    }
    const N=12, table=set=>{ const res={}; for(const [na,sa] of set){
      let pts=0, games=0;
      for(const [nb,sb] of set){ if(na===nb) continue;
        for(let s=0;s<N;s++){ pts+=fight(sa,sb,1000+s*37); games++; } }
      res[na]=+(pts/games).toFixed(3);
    } return res; };
    /* Старые удары меряются в своём прежнем поле и с прежним порогом: серии не
       имеют права изменить их отношения. Серии — в общем поле, где они есть. */
    return {res:table(ALL), full:table(ALL.concat(SER)), атак:ATK.length};
  });
  const rows=Object.entries(r.res).sort((a,c)=>c[1]-a[1]);
  console.log('доля очков: 1.0 — обыгрывает всех, 0.0 — проигрывает всем');
  for(const [k,v] of rows) console.log('  '+k.padEnd(14), v.toFixed(3));
  const atk=rows.slice(0, r.атак).map(x=>x[1]).concat(rows.filter((x,i)=>i>=r.атак).map(x=>x[1]));
  const A=Object.entries(r.res).filter(([k])=>!/^блок|^нырок|^шаг/.test(k)).map(x=>x[1]);
  const lo=Math.min(...A), hi=Math.max(...A);
  console.log('атаки: худшая', lo.toFixed(3), 'лучшая', hi.toFixed(3), 'разброс', (hi-lo).toFixed(3));
  /* Серия — сильный ход, но не лучший: в общем поле не слабее половины и не
     сильнее лучшего одиночного удара. */
  const f=r.full, one=Math.max(...Object.entries(f).filter(([k])=>!/^блок|^нырок|^шаг|^двойка|^связка/.test(k)).map(x=>x[1])), ser=[f['двойка'], f['связка']];
  console.log('серии в общем поле: двойка', ser[0], 'связка', ser[1], 'лучший одиночный', one);
  const okS = ser.every(v=>v>=.5 && v<=one-.03);
  const ok = lo >= .28 && (hi - lo) <= .55 && okS;
  console.log(ok ? '✔ баланс: у каждой атаки есть своя ниша, разброс в пределах'
                 : '✖ баланс: атака без ниши или слишком широкий разброс', ' ошибок:', errs.length, errs.slice(0,2));
  await b.close();
})();
