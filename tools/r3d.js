// Объёмные бойцы: кости обязаны сидеть на суставах игры, оси — оставаться
// ортонормированными весь раунд, а отсутствие WebGL2 не должно ломать игру.
// Порог: 3D включено по умолчанию, а сторож кадра обязан уметь его снять —
// иначе на слабом телефоне объём остаётся без защиты. Включённое 3D меняет
// кадр заметно (>5% пикселей) и доигрывает бой до финала.
// Модель собирается кодом при старте: из файла геометрия не едет. На лице
// обязаны быть видны следы боя, палитра соперника по карьере — доезжать до
// объёма, а голова — отвечать на разные удары по-разному.
const { chromium } = require('./pw');
const FILE = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const MAXERR = 0.01;        // сустав и начало кости — одна точка, с точностью счёта
const ORTHO = 0.001;        // оси кости: единичные и взаимно перпендикулярные
const FACE = 12;            // % пикселей головы, которые обязаны измениться у избитого

(async () => {
  const b = await chromium.launch();
  let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };

  const jobs = [];
  // ---- 1) по умолчанию включено, модель собрана кодом ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({r3d:r3d, кнопка:!!document.getElementById('d3'), хвост:!!document.getElementById('tail-mesh'), треуг:(g3Init(), g3Model(false).n / 3 | 0),
                                       сторож: typeof filmWatch === 'function'}));
    say(r.r3d === true, 'по умолчанию объёмный режим ВКЛЮЧЁН');
    say(r.сторож, 'сторож кадра на месте');
    say(r.кнопка, 'кнопка переключения на месте');
    say(!r.хвост && r.треуг > 8000 && r.треуг < 40000, `модель собрана кодом: ${r.треуг} треугольников, в файле геометрии нет`);
    say(errs.length === 0, 'ошибок страницы нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 2) кости на суставах, оси ортонормированы — весь раунд ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas();
      await new Promise(r=>setTimeout(r,250));
      setR3D(true);
      const A = ACT.spinLand;
      const rec = {round:1, choices:[{id:'spinLand',lvl:'head'},{id:'bblock'}],
        out:[{type:'atk',dmg:A.dmg,mult:1,why:'',ok:true},{type:'def',dmg:0}],
        hp:[100,40], st:[80,80], ko:[false,false],
        before:{hp:[100,100], st:[100,100], pending:[null,null]}};
      let maxErr = 0, maxOrt = 0, nan = 0, frames = 0;
      const dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2];
      const len=a=>Math.sqrt(dot(a,a));
      function check(){
        for(let i=0;i<2;i++){
          const J = B[i].drawJ || poseOf(B[i]);
          const BN = g3Bones(J), BY = g3Bones(J, B[i]);        // BY — с разворотом и реакцией головы
          const want = {head:null};
          // начало кости обязано совпасть с суставом игры
          const pairs = [['armU0',J.arms[0].sh],['armL0',J.arms[0].el],['hand0',J.arms[0].hand],
                         ['armU1',J.arms[1].sh],['armL1',J.arms[1].el],['hand1',J.arms[1].hand],
                         ['legU0',J.legs[0].hip],['legL0',J.legs[0].knee],['foot0',J.legs[0].foot],
                         ['legU1',J.legs[1].hip],['legL1',J.legs[1].knee],['foot1',J.legs[1].foot]];
          for(const [nm,jt] of pairs){
            const o = BN[nm].t || BN[nm].o, w = [jt.x, FLOOR - jt.y, jt.z||0];
            const e = Math.max(Math.abs(o[0]-w[0]),Math.abs(o[1]-w[1]),Math.abs(o[2]-w[2]));
            if(!isFinite(e)) nan++; else if(e > maxErr) maxErr = e;
          }
          for(const src of [BN, BY]) for(const nm of G3B){
            const f = src[nm];
            for(const ax of ['x','y','z']){
              if(f[ax].some(v=>!isFinite(v))) { nan++; continue; }
              const d = Math.abs(len(f[ax]) - 1); if(d > maxOrt) maxOrt = d;
            }
            const p1=Math.abs(dot(f.x,f.y)), p2=Math.abs(dot(f.y,f.z)), p3=Math.abs(dot(f.x,f.z));
            const m=Math.max(p1,p2,p3); if(m > maxOrt) maxOrt = m;
          }
        }
        frames++;
      }
      playRound(rec, ()=>{});
      await new Promise(done => { const tick = () => {
        check();
        if(!seq || frames > 400) return done();
        requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      return {maxErr, maxOrt, nan, frames, gl:!!G3, отказ:g3fail};
    });
    console.log(`  кадров ${r.frames} · костей 16×2 · ошибка сустава ${r.maxErr.toExponential(1)} · ` +
                `ортонормальность ${r.maxOrt.toExponential(1)} · NaN ${r.nan}`);
    say(r.gl && !r.отказ, 'WebGL2 поднялся');
    say(r.nan === 0, 'ни одной нечисловой оси за раунд');
    say(r.maxErr < MAXERR, `начала костей сидят на суставах (< ${MAXERR})`);
    say(r.maxOrt < ORTHO, `оси костей ортонормированы (< ${ORTHO})`);
    say(errs.length === 0, 'ошибок страницы нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 3) включённое 3D действительно меняет кадр и доигрывает бой ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const d = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas();
      await new Promise(r=>setTimeout(r,250));
      const grab=()=>cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      setR3D(false); drawStage(); const a = Uint8ClampedArray.from(grab());
      setR3D(true);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      drawStage(); const c = grab();
      let diff=0, tot=0;
      for(let i=0;i<a.length;i+=4){ tot++;
        if(Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2]) > 24) diff++; }
      return 100*diff/tot;
    });
    console.log(`  кадр изменился на ${d.toFixed(1)}% пикселей`);
    say(d > 5, 'объёмный режим виден на картинке (>5%)');
    // бой целиком через интерфейс с включённым 3D
    await p.evaluate(()=>{ phase='start'; game='klinch'; render(); });
    await p.click('[data-go="game-klinch"]'); await p.click('[data-go="opp-cpu"]');
    let ph = '';
    for(let i=0;i<1400;i++){
      const s = await p.evaluate(()=>({ph:phase, anim:animating,
        picks:[...document.querySelectorAll('[data-pick]')].map(e=>e.dataset.pick),
        lvl:!!document.querySelector('[data-lvl]'),
        go:[...document.querySelectorAll('[data-go]')].map(e=>e.dataset.go)}));
      ph = s.ph; if(ph === 'over') break;
      if(s.anim){ await p.evaluate(()=>skipSeq()); await p.waitForTimeout(16); continue; }
      if(s.picks.length) await p.click(`[data-pick="${s.picks[(Math.random()*s.picks.length)|0]}"]`);
      else if(s.lvl) await p.click(Math.random()<.5?'[data-lvl="head"]':'[data-lvl="body"]');
      else if(s.go.includes('done')) await p.click('[data-go="done"]');
      else if(s.go.includes('choose') && !s.go.includes('next')) await p.click('[data-go="choose"]');
      else if(s.go.includes('next')) await p.click('[data-go="next"]');
      else if(s.go.includes('over')) await p.click('[data-go="over"]');
      else await p.waitForTimeout(30);
    }
    say(ph === 'over', 'бой с объёмными бойцами доигран до финала');
    say(errs.length === 0, 'ошибок за бой нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 4) без WebGL2 игра обязана работать по-старому ----
  jobs.push(async () => {
    const ctx = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
    await ctx.addInitScript(() => {
      const g = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(t){
        if(t === 'webgl2' || t === 'webgl') return null;
        return g.apply(this, arguments);
      };
    });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas();
      await new Promise(r=>setTimeout(r,200));
      setR3D(true);                      // просим объём — а его нет
      drawStage(); drawStage();
      const d = cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let ink = 0; for(let i=0;i<d.length;i+=64) if(d[i]+d[i+1]+d[i+2] > 60) ink++;
      return {r3d:r3d, отказ:g3fail, gl:!!G3, ink:ink};
    });
    say(r.r3d === false, 'без WebGL2 объёмный режим сам выключился');
    say(r.отказ === true, 'отказ записан, повторно не дёргается');
    say(r.ink > 100, 'ринг всё равно нарисован двумерным путём');
    say(errs.length === 0, 'ошибок без WebGL2 нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 5б) сторож снимает объём, когда ступени плёнки кончились ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      await new Promise(r=>setTimeout(r,200));
      setR3D(true);
      const шаги = [];
      // плёнка ещё есть: сторож обязан снимать ЕЁ, а не объём
      film = true; filmTier = 2;
      for(let i=0;i<FW_N;i++) filmWatch(FW_MS + 8);
      шаги.push({плёнка:filmTier, объём:r3d});
      for(let i=0;i<FW_N;i++) filmWatch(FW_MS + 8);
      шаги.push({плёнка:filmTier, объём:r3d});
      // ступени кончились — теперь очередь объёма
      for(let i=0;i<FW_N;i++) filmWatch(FW_MS + 8);
      шаги.push({плёнка:filmTier, объём:r3d, лёгкий:g3Lite});
      for(let i=0;i<FW_N;i++) filmWatch(FW_MS + 8);
      шаги.push({плёнка:filmTier, объём:r3d});
      return шаги;
    });
    console.log('  сторож по шагам: ' + r.map(x=>'плёнка '+x.плёнка+'/объём '+(x.объём?'вкл':'выкл')).join(' → '));
    say(r[0].объём === true && r[0].плёнка === 1, 'сперва снимается ступень плёнки, объём цел');
    say(r[2].объём === true && r[2].лёгкий === true, 'дальше объём облегчается, а не пропадает');
    say(r[3].объём === false, 'не держится и лёгкий — сторож снимает объём');
    say(errs.length === 0, 'ошибок у сторожа нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 6) тень: та же геометрия, уложенная на пол ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas();
      await new Promise(r=>setTimeout(r,250));
      setR3D(true);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const grab=()=>cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      G3_SHADOW = false; drawStage(); const off = Uint8ClampedArray.from(grab());
      G3_SHADOW = true;  drawStage(); const on  = grab();
      let diff=0, tot=0, низ=0;
      const полоса = Math.floor(cv.height*0.55);           // пол — нижняя часть кадра
      for(let y=0;y<cv.height;y++) for(let x=0;x<cv.width;x++){
        const i=(y*cv.width+x)*4; tot++;
        const d=Math.abs(off[i]-on[i])+Math.abs(off[i+1]-on[i+1])+Math.abs(off[i+2]-on[i+2]);
        if(d>12){ diff++; if(y>полоса) низ++; }
      }
      return {доля:+(100*diff/tot).toFixed(2), на_полу:+(100*низ/Math.max(1,diff)).toFixed(0)};
    });
    console.log(`  тень меняет ${r.доля}% кадра, из них ${r.на_полу}% приходится на пол`);
    say(r.доля > 0.3, 'тень видна на кадре (>0.3%)');
    say(r.на_полу >= 50, 'тень лежит на полу, а не висит в воздухе (≥50% её пикселей ниже середины)');
    say(errs.length === 0, 'ошибок с тенью нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  // ---- 7) следы на лице, палитра карьеры, реакция головы ----
  jobs.push(async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
    const errs = []; p.on('pageerror', e => errs.push('' + e));
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing(); phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas(); await new Promise(r=>setTimeout(r,400)); setR3D(true);
      window.requestAnimationFrame = () => 0; await new Promise(r=>setTimeout(r,60));      // кадр замер: меняются только следы
      const c = document.createElement('canvas'); drawStage(); c.width = G3.c.width; c.height = G3.c.height;
      const q = c.getContext('2d', {willReadFrequently:true}), kx = c.width / cv.width, k = viewSc() * DPR;
      const px = (x, y, w, h) => { g3Draw(); q.clearRect(0,0,c.width,c.height); q.drawImage(G3.c,0,0);      // прямоугольник сцены → пиксели
        return q.getImageData(((x - viewCx()) * k + cv.width/2) * kx | 0, ((y - viewCy()) * k + cv.height/2) * kx | 0, w * k * kx | 0, h * k * kx | 0).data; };
      const part = (a, d) => { let n = 0, m = 0; for(let i=0;i<a.length;i+=4){ if(a[i+3]<200) continue; n++; if(Math.abs(a[i]-d[i])+Math.abs(a[i+1]-d[i+1])+Math.abs(a[i+2]-d[i+2])>30) m++; } return n ? 100*m/n : -1; };
      const J = B[1].drawJ || B[1].J, H = [J.head.x-5, J.head.y-5, 10, 10.5], T = [J.hip.x-14, J.head.y-8, 28, FLOOR-J.head.y+8];
      const face = m => { B[1].marks = Object.assign({head:0,body:0,cut:false,heavy:0,cutT:-1e9}, m); return px(...H); };
      const clean = face({}), some = part(clean, face({head:20})), beat = part(clean, face({head:75,cut:true,heavy:3}));
      const own = px(...T), pals = CAREER.map((_, i) => { careerSkin(i); return part(own, px(...T)); }); careerSkin(-1);
      const yaw = {}, d = B[1];
      for(const id of ['jab','hook','uppercut','crossLand','kick','spinLand']){ d.hyaw.v = 0; d.hroll.v = 0; hit3(B[0], d, id, 'head', .6, 1, {x:J.head.x, y:J.head.y, z:0}); yaw[id] = [+d.hyaw.v.toFixed(1), +d.hroll.v.toFixed(1)]; }
      return {some, beat, pals, yaw};
    });
    console.log(`  лицо: лёгкие попадания изменили ${r.some.toFixed(0)}% головы, избитый — ${r.beat.toFixed(0)}%`);
    say(r.some > 3 && r.beat > FACE && r.beat > r.some, `следы боя видны на лице и растут с уроном (≥${FACE}%)`);
    console.log('  соперники карьеры отличаются от обычного красного на ' + r.pals.map(v => v.toFixed(0) + '%').join(', '));
    say(Math.min(...r.pals) > 25, 'палитра каждого соперника доезжает до объёма');
    console.log('  рывок головы [поворот, наклон]: ' + JSON.stringify(r.yaw));
    say(r.yaw.hook[0] * r.yaw.crossLand[0] < 0 && new Set(Object.values(r.yaw).map(String)).size === 6, 'голова отвечает на каждый удар по-своему, хук и кросс крутят её в разные стороны');
    say(errs.length === 0, 'ошибок страницы нет' + (errs.length ? ': ' + errs[0] : ''));
    await p.close();
  });

  /* Независимые проверки идут втроём, цена кадра — одна, чтобы соседи её не портили. */
  const lane = async () => { while(jobs.length) await jobs.shift()(); };
  await Promise.all([lane(), lane(), lane()]);

  // ---- 5) цена кадра: объём дороже, но не катастрофически ----
  await (async () => {
    const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3})).newPage();
    await p.goto(FILE); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => {
      game='box'; mode='pvp'; newFight(); resetRing();
      phase='reveal'; revealDone=false; render(); paintRing();
      ring.classList.add('full'); fitCanvas();
      await new Promise(r=>setTimeout(r,250));
      function bench(n){ drawStage();
        const t=[]; for(let i=0;i<n;i++){const a=performance.now(); drawStage(); t.push(performance.now()-a);}
        t.sort((x,y)=>x-y); return +t[n>>1].toFixed(2); }
      setR3D(false); const d2 = bench(70);
      setR3D(true);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const px = new Uint8Array(4), gl = G3.gl, wait = () => gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      const d3 = bench(40);
      g3Lite = true; const dl = bench(40); g3Lite = false; wait();
      return {d2, d3, dl, холст:cv.width+'x'+cv.height, гл:G3.w+'x'+G3.h};
    });
    const k = r.d3 / r.d2, kl = r.d3 / r.dl;
    console.log(`  кадр: двумерный ${r.d2} мс · объёмный ${r.d3} мс (×${k.toFixed(1)}) · облегчённый ${r.dl} мс (дешевле в ${kl.toFixed(1)}) · ` +
                `канва ${r.холст}, объёмный холст ${r.гл} (программный растеризатор, GPU нет)`);
    /* Порог ×4 относился к прежней модели без мышц, кожи и следов боя. Новая на
       раннере (Chromium 141 без видеокарты) дала ×24: общий шейдер считал на
       каждом пикселе все материалы. После разреза по материалам там ×8.6. */
    say(k < 10, 'объём дороже двумерного не более чем вдесятеро (без видеокарты)');
    say(kl >= 1.5, 'облегчённый объём дешевле полного хотя бы в полтора раза — сторожу есть куда отступать');
    await p.close();
  })();

  console.log(bad ? `✖ объём: провалов ${bad}` : '✔ объём: кости на суставах, тень на полу, отход без WebGL2 держит, бой доигран');
  await b.close();
})();
