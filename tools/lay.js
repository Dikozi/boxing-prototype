const { chromium } = require('./pw');
const FILE = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch();
  const VPS = [[320,568,'iPhone SE'],[360,640,'Android'],[390,844,'iPhone 14'],[412,915,'Pixel'],
               [1366,768,'ноутбук'],[1920,1080,'десктоп'],[3440,1440,'ультраширокий']];
  const CASES = [['stand',-1,0],['clinch',0,0],['guard',1,0],['guard',1,1],['side',1,0],['side',1,1],
                 ['mount',1,0],['mount',1,1],['back',1,0],['back',1,1],['sub',1,0],['sub',1,1]];
  let bad = 0;
  for (const [w,h,nm] of VPS){
    const p = await (await b.newContext({viewport:{width:w,height:h}})).newPage();
    const errs=[]; p.on('pageerror',e=>errs.push(''+e));
    await p.goto(FILE);
    const rows = [];
    // экран выбора бойца
    await p.evaluate(()=>{ game='mma'; mode='pvp'; pick=['allrnd','allrnd']; newFight(); active=0; phase='pick'; render(); });
    rows.push(await p.evaluate(()=>({ c:'выбор бойца', n:document.querySelectorAll('[data-arch]').length,
      ov:document.documentElement.scrollWidth>window.innerWidth,
      cut:[...document.querySelectorAll('[data-arch]')].some(e=>{const r=e.getBoundingClientRect();
           return r.right>window.innerWidth+1||r.width<40;}) })));
    // экран карьеры: пять карточек лестницы и кнопки не должны вылезать
    rows.push(await p.evaluate(()=>{
      try { localStorage.setItem('klinch.career', JSON.stringify({stage:2,hp:70,wins:2,losses:1})); } catch(e){}
      careerQuit(); phase='career'; render();
      const btn=[...document.querySelectorAll('#panel .btn, #panel .card')];
      const panel=document.getElementById('panel').getBoundingClientRect();
      return { c:'карьера', n:document.querySelectorAll('#panel .card').length,
        ov:document.documentElement.scrollWidth>window.innerWidth,
        cut:btn.some(e=>{const r=e.getBoundingClientRect(); return r.right>window.innerWidth+1||r.left<-1;}),
        scroll:document.getElementById('panel').scrollHeight>Math.ceil(panel.height)+1 };
    }));
    for (const [pos,top,who] of CASES){
      const r = await p.evaluate(([pos,top,who])=>{
        game='mma'; mode='pvp'; pick=['wrestler','striker']; newFight();
        if(pos==='sub'){ GR.pos='mount'; GR.top=1; GR.sub={by:1,kind:'armbar',tight:2}; }
        else { GR.pos=pos; GR.top=top; }
        setRP(GR.pos,GR.top); active=who; phase='choose'; render();
        const want = legal(who);
        const got = [...document.querySelectorAll('[data-pick]')].map(e=>e.dataset.pick);
        const btn = [...document.querySelectorAll('.act')];
        const panel = document.getElementById('panel').getBoundingClientRect();
        let clipped = 0, narrow = 0;
        btn.forEach(e=>{ const q=e.getBoundingClientRect();
          if(q.right>window.innerWidth+1||q.left<-1) clipped++;
          if(q.width<40||q.height<28) narrow++; });
        return { c:pos+'/'+(top===who?'верх':'низ'), want:want.length, got:got.length,
                 miss:want.filter(x=>got.indexOf(x)<0).join(','),
                 ov:document.documentElement.scrollWidth>window.innerWidth,
                 clipped, narrow,
                 scroll:document.getElementById('panel').scrollHeight>Math.ceil(panel.height)+1 };
      }, [pos,top,who]);
      rows.push(r);
    }
    const fails = rows.filter(r=>r.ov||r.clipped||r.narrow||r.cut||(r.miss&&r.miss.length));
    bad += fails.length;
    console.log(`${nm} ${w}x${h}: ${fails.length?'✖ '+JSON.stringify(fails):'✔ все ' + rows.length + ' экранов чисто'}` +
                (errs.length?'  ОШИБКИ '+errs.join('|'):''));
    await p.close();
  }
  /* СЧЁТ: полоса и кнопка целиком на экране без прокрутки, лежащий — в кадре.
     Один упал и упали оба, лёжа на боку телефона тоже. */
  await Promise.all([...VPS.slice(0,5),[844,390,'телефон на боку']].map(async ([w,h,nm])=>{
    const p = await (await b.newContext({viewport:{width:w,height:h}})).newPage(), errs=[]; p.on('pageerror',e=>errs.push(''+e));
    await p.goto(FILE); await p.waitForTimeout(200);
    for(const both of [0,1]){
      await p.evaluate(both=>{ seq=null; game='klinch'; mode='pvp'; beginFight(); cutStart=(id,q)=>{ if(q&&q.then) q.then(); }; F[0].hp=9; if(both) F[1].hp=9; rngS=fightSeed=5; round=3;
        choices=[both?{id:'hook',lvl:'head'}:{id:'jab',lvl:'body'},{id:'hook',lvl:'head'}]; resolveRound(); phase='reveal'; revealDone=false; render(); runRound(lastRec,()=>{}); }, both);
      await p.waitForTimeout(150); await p.evaluate(()=>skipSeq());
      await p.waitForFunction(()=>seq&&seq.cnt&&seq.cnt.t>300,null,{timeout:20000}); await p.waitForTimeout(250);
      const r = await p.evaluate(()=>{ const q=[...document.querySelectorAll('[data-rise],.kst')].map(e=>e.getBoundingClientRect()), P=document.getElementById('panel'), R=ring.getBoundingClientRect();
        const xs=[]; for(const z of B) if(z.down){ const J=z.drawJ||z.J; for(const a of [J.head,J.arms[0].hand,J.arms[1].hand,J.legs[0].foot,J.legs[1].foot]) xs.push(toScreen(a.x,a.y).x); }
        return {n:document.querySelectorAll('button[data-rise]').length, вне:q.filter(z=>z.bottom>innerHeight+.5||(z.top<R.bottom-1&&z.left<R.right-1)||z.right>innerWidth+.5||z.left<-.5).length, низкая:q.filter(z=>z.height<20).length,
          прокрутка:P.scrollHeight>P.clientHeight+1||document.documentElement.scrollWidth>innerWidth, край:Math.round(Math.min(Math.min(...xs),VW-Math.max(...xs))), ринг:Math.round(R.height)}; });
      const ok = r.n===1+both && !r.вне && !r.низкая && !r.прокрутка && r.край>=4 && r.ринг>=110 && !errs.length; if(!ok) bad++;
      console.log((ok?'✔':'✖')+` счёт ${nm} ${w}x${h}, ${both?'упали оба':'упал один'}: ${JSON.stringify(r)}`+(errs[0]||''));
      if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+w+'-'+both+'.png'});
    }
    await p.close();
  }));
  /* Смена размера сцены (прячется адресная строка) не даёт чёрного кадра.
     Свой наблюдатель зарегистрирован позже игрового, поэтому видит холст
     ровно таким, каким его покажут: после отрисовки и после подгонки. */
  {
    const p = await (await b.newContext({viewport:{width:390,height:844}})).newPage();
    await p.goto(FILE); await p.waitForTimeout(300);
    const r = await p.evaluate(async ()=>{
      game='box'; mode='pvp'; newFight(); resetRing(); phase='reveal'; render(); paintRing();
      await new Promise(q=>setTimeout(q,400));
      const c=document.createElement('canvas'); c.width=c.height=8; const g=c.getContext('2d',{willReadFrequently:true});
      const lum=()=>{ g.clearRect(0,0,8,8); g.drawImage(cv,0,0,8,8); return g.getImageData(0,0,8,8).data.reduce((a,v)=>a+v,0); };
      const seen=[]; let on=false; new ResizeObserver(()=>{ if(on) seen.push(lum()); }).observe(ring);
      await new Promise(q=>setTimeout(q,60)); on=true;
      for(let i=1;i<=6;i++){ ring.style.flex='none'; ring.style.height=(300+i*17)+'px'; await new Promise(q=>setTimeout(q,120)); }
      return {раз:seen.length, пустых:seen.filter(v=>v===0).length};
    });
    const ok = r.раз>=5 && r.пустых===0; if(!ok) bad++;
    console.log((ok?'✔':'✖')+' смена размера сцены: пустых кадров '+r.пустых+' из '+r.раз);
    await p.close();
  }
  console.log(bad? '=== ПРОБЛЕМ: '+bad : '=== ВЁРСТКА ЧИСТА НА ВСЕХ ЭКРАНАХ');
  await b.close();
})();
