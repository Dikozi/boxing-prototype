// Лучший момент боя: после победы решающий удар сам показывается замедленно и с другого ракурса.
// Меряется: тот ли удар выбран, хватает ли замедления и облёта, виден ли удар с нового места,
// и главное — что показ ничего не меняет в результате боя и карьеры.
const { chromium } = require('./pw');
const FILE = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  dur:[2.8, 5.2],              // весь показ, секунд настоящего времени
  slow:[.2, .5],               // скорость не выше первого числа держится у касания не меньше второго, секунд
  turn:[35, 75],               // камера обходит на столько градусов
  jerk:.35,                    // скачок скорости облёта за кадр, градусов
  box:[.18, .82, .12, .75],    // точка удара держится в этой части экрана: x от-до, y от-до
  clear:0,                     // между камерой и точкой удара нет тела бьющего (запас в единицах сцены)
  gap:2.6,                     // касание честное и сбоку: перчатка от цели не дальше, единиц сцены
  fps:60
};
let bad = 0; const errs = [], say = (ok, s) => { if(!ok) bad++; console.log('  ' + (ok ? '✔ ' : '✖ ') + s); };
(async () => {
  const b = await chromium.launch();
  const open = async (o, stub) => { const p = await (await b.newContext(Object.assign({viewport:{width:393, height:660}}, o))).newPage(); p.on('pageerror', e => errs.push(('' + e).slice(0, 160))); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    await p.evaluate(kit); if(stub) await p.evaluate(() => { drawStage = () => {}; }); return p; };
  const kit = () => {
    introStart = (r, th) => th(); window.now = 1e6; window.step = n => { for(let i = 0; i < (n || 1); i++){ now += 1000 / 60; frame(now); } };
    window.seed = s => { let z = s; Math.random = () => { z = (z + 0x6D2B79F5) | 0; let q = Math.imul(z ^ (z >>> 15), 1 | z); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
    window.H = (id, lvl) => lvl ? {id, lvl} : {id};
    /* Бой настоящими правилами, но без сцены: список ходов, здоровье перед последним разменом — задано. */
    window.make = (g, md, L, hp, pre) => { seed(11); bestClear(); game = g; mode = md; careerOn = false; newFight(); resetRing(); rngS = fightSeed = 77; round = 1;
      L.forEach((c, i) => { if(i === L.length - 1 && hp){ F[0].hp = hp[0]; F[1].hp = hp[1]; } if(pre) pre(i); choices = c; resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [0, 0]); if(i < L.length - 1) round++; });
      phase = 'reveal'; revealDone = true; syncDisp(); for(const z of [0, 1]) B[z].down = !!F[z].ko; restoreFinish(); render(); step(30); };
    window.bestClear = () => { if(typeof best !== 'undefined' && best) bestStop(); };
    window.snap = () => JSON.stringify([F, disp, round, codeOf(), bouts.length, bouts.map(r => [r.hp, r.st, r.ko, r.rise, r.win]), B.map(z => [z.down, z.tired, z.winded, z.rocked, z.ctr, z.wind, z.charge, z.marks && [z.marks.head, z.marks.body, z.marks.heavy, z.marks.cut]]), Object.keys(localStorage).sort().map(k => k + localStorage[k])]);
    window.over = () => { bestGuard = 0; if(!document.querySelector('[data-go="over"]')){ round = MAX_ROUNDS; render(); } document.querySelector('[data-go="over"]').click(); };
    /* Замеры покадрово: время, скорость, угол, место удара на экране, загораживает ли бьющий, зазор. */
    window.watch = () => { const o = {on:!!best, n:0, rate:[], a:[], out:0, clear:99, gap:null, orb:0}; if(!best) return o; const who = best.who, v = 1 - who; o.rec = best.n; o.who = who; let pt = seq.t, g = 0;
      while(best && g++ < 900){ step(1); if(!best) break; const t = seq.t - seq.imp, r = (seq.t - pt) / (1000 / 60); pt = seq.t; o.n++; o.rate.push(r); if(ORB){ o.orb++; o.a.push(ORB.a * 57.2958); }
        const c = recOf(who).choices[who], C = CONTACT[c.id]; if(!C || t < -200 || t > 300) continue; const q = g3Bones(B[who].drawJ || poseOf(B[who]), B[who]), k = C.leg ? q.foot1.t : q['hand' + leadOf(c.id)].o;
        const P = ORB ? orbP(k[0], FLOOR - k[1], k[2]) : {x:k[0], y:FLOOR - k[1]}, s = toScreen(P.x, P.y); if(t > -120 && t < 60){ o.sx = [Math.min(o.sx ? o.sx[0] : 9, s.x / VW), Math.max(o.sx ? o.sx[1] : -9, s.x / VW)]; o.sy = [Math.min(o.sy ? o.sy[0] : 9, s.y / VH), Math.max(o.sy ? o.sy[1] : -9, s.y / VH)]; }
        if(ORB && t > -25 && t < 70){ const cam = [ORB.x + ORB.d * ORB.s, FLOOR - ORB.y + 18, ORB.d * ORB.c], d = [0, 1, 2].map(i => cam[i] - k[i]), L2 = d.reduce((a, x) => a + x * x, 0);
          [['head', 5.5], ['chest', 6.5], ['spine', 6], ['pelvis', 6]].forEach(e => { const m = q[e[0]].o, u = Math.max(0, Math.min(1, d.reduce((a, x, i) => a + x * (m[i] - k[i]), 0) / L2)), r2 = Math.hypot(...[0, 1, 2].map(i => m[i] - k[i] - d[i] * u)) - e[1]; if(u > .02 && r2 < o.clear){ o.clear = r2; o.by = e[0]; } }); }
        if(o.gap == null && t >= 0){ const w = g3Bones(B[v].drawJ || poseOf(B[v]), B[v]), body = c.lvl === 'body', JJ = B[v].drawJ || poseOf(B[v]), m = body ? [JJ.hip.x + (JJ.neck.x - JJ.hip.x) * .46, FLOOR - JJ.hip.y - (JJ.neck.y - JJ.hip.y) * .46, 0] : w.head.o, R = (body ? C.bd : C.d); const z = Math.hypot(k[0] - m[0], k[1] - m[1], k[2] - m[2]); o.gap = +(z - R).toFixed(2); } }
      o.sec = o.n / 60; o.turn = o.a.length ? Math.max(...o.a) - Math.min(...o.a) : 0; let j = 0; for(let i = 2; i < o.a.length; i++) j = Math.max(j, Math.abs(o.a[i] - 2 * o.a[i - 1] + o.a[i - 2])); o.jerk = j;
      o.slow = o.rate.filter(r => r <= .2).length / 60; delete o.rate; delete o.a; return o; };
  };
  /* 1. Каждый удар, оба угла: выбран, замедлен, виден, честно касается, след не оставлен. */
  const hits = async list => { const p = await open({}, 1); const R = await p.evaluate(list => list.map(([id, lvl, who]) => { const v = 1 - who, heavy = ACT[id].heavy || id === 'cross' || id === 'spin', L = []; const put = (a, b) => { const c = []; c[who] = a; c[v] = b; return c; };
      L.push(put(H('jab', 'head'), H('step'))); if(heavy) L.push(put(H(id, lvl), H('step'))); const land = {cross:'crossLand', spin:'spinLand'}[id];
      L.push(put(land ? {id:land, lvl} : H(id, ACT[id].level ? lvl : undefined), H('jab', 'body'))); make('klinch', 'pvp', L, who ? [6, 80] : [80, 6]);
      const s0 = snap(), fin = !!lastRec.win && lastRec.win.i === who; over(); const o = watch(); o.id = id + '/' + lvl + '/' + who; o.fin = fin; o.last = o.rec === bouts.length - 1; const s1 = snap(); o.same = s0 === s1; if(!o.same){ let i = 0; while(s0[i] === s1[i]) i++; o.diff = s0.slice(Math.max(0, i - 40), i + 40) + ' ≠ ' + s1.slice(Math.max(0, i - 10), i + 40); } o.over = phase === 'over' && !ORB && !seq && !!document.querySelector('[data-go="restart"]'); return o; }), list); await p.close(); return R; };
  /* 2. Случаи: очки, нокдаун, поражение, ничья, пропуск, «меньше движения», ММА, без объёма, карьера. */
  const cases = async () => { const p = await open({}, 1); const R = await p.evaluate(() => { const o = {}, $ = s => document.querySelector(s); const J = H('jab', 'body'), S = H('step'), U = H('hook', 'head');
      make('klinch', 'pvp', [[J, S], [U, J], [J, S]], null); F[0].hp = 70; F[1].hp = 40; lastRec.win = {i:0, pose:0}; over(); o['по очкам — самый тяжёлый удар победителя'] = !!best && best.n === 1 && best.who === 0; const t0 = performance.now(); ring.click(); o['тап по рингу пропускает'] = !best && !seq && !ORB && !!$('[data-go="restart"]');
      o['после показа первый тап не попадает по кнопке'] = (() => { const k = phase; $('[data-go="restart"]').click(); return phase === k; })();
      bestGuard = 0; const again = $('[data-go="best"]'); o['момент можно пересмотреть'] = !!again; if(again){ again.click(); o['кнопка запускает показ'] = !!best; const sk = $('[data-go="best-skip"]'); o['есть кнопка «к итогам»'] = !!sk; o['итог виден во время показа'] = /ПОБЕД/i.test(document.getElementById('panel').textContent); if(sk) sk.click(); o['«к итогам» закрывает показ'] = !best && !!$('[data-go="restart"]'); }
      make('klinch', 'cpu', [[J, S], [H('jab', 'head'), U]], [5, 90]); over(); o['проиграл боту — сам не показывает'] = !best && phase === 'over' && !!$('[data-go="restart"]'); o['но кнопка есть'] = !!$('[data-go="best"]');
      make('klinch', 'cpu', [[J, S], [U, J]], [90, 5]); over(); o['победил бота — показывает'] = !!best && best.who === 0; o['кадр без надписей урона и меток'] = (() => { let q = 0; while(best && q++ < 600){ step(1); if(document.querySelector('.pop')) return false; if(TAG.some(t => t.style.display !== 'none')) return false; } return true; })();
      make('klinch', 'pvp', [[J, S], [S, S]], null); lastRec.win = null; over(); o['ничья — нечего показывать'] = !best && !$('[data-go="best"]');
      make('mma', 'pvp', [[J, S], [U, J]], [90, 5]); over(); o['ММА: нокаут показывает'] = !!best && best.n === 1; let q = 0; while(best && q++ < 900) step(1); o['ММА: показ кончился сам'] = !best && phase === 'over';
      make('mma', 'pvp', [[J, S], [{id:'pound'}, {id:'bridge'}]], [90, 5], i => { if(i === 1){ GR.pos = 'mount'; GR.top = 0; } }); over(); q = 0; const gon = !!best && best.n === 1, gp = gon && RP.pos === 'mount'; while(best && q++ < 900) step(1); o['ММА: добивание в партере показано из партера'] = gp && !best;
      make('mma', 'pvp', [[U, J], [J, S]], null); lastRec.tap = 1; lastRec.win = {i:0, pose:0}; over(); o['ММА: сдача — лучший удар победителя'] = !!best && best.n === 0; bestClear();
      r3d = false; make('klinch', 'pvp', [[J, S], [U, J]], [90, 5]); over(); let orb = 0; q = 0; const on = !!best; while(best && q++ < 900){ step(1); if(ORB) orb++; } o['без объёма — замедление без облёта'] = on && !best && !orb; r3d = true;
      const st = careerNew(); careerSave(st); make('klinch', 'cpu', [[J, S], [U, J]], [90, 5]); careerOn = true; careerFoe = 0; careerScored = false; phase = 'reveal'; revealDone = true; render(); over(); const w1 = careerLoad(); o['карьера засчитана до показа'] = w1.wins === 1 && w1.stage === 1 && !!best; q = 0; while(best && q++ < 900) step(1); const w2 = careerLoad(); o['и ровно один раз'] = JSON.stringify(w1) === JSON.stringify(w2) && !!$('[data-go="career-next"]'); careerOn = false;
      return o; }); await p.close(); return R; };
  const calm = async () => { const p = await open({reducedMotion:'reduce'}, 1); const r = await p.evaluate(() => { make('klinch', 'pvp', [[H('jab', 'body'), H('step')], [H('hook', 'head'), H('jab', 'body')]], [90, 5]); over(); return !best && phase === 'over' && !document.querySelector('[data-go="best"]'); }); await p.close(); return {'«меньше движения» — без показа':r}; };
  /* 3. С настоящим рисованием: ошибок нет, а обычный кадр от облёта не изменился. */
  const draw = async () => { const p = await open({}); const r = await p.evaluate(() => { make('klinch', 'pvp', [[H('jab', 'body'), H('step')], [H('hook', 'head'), H('jab', 'body')]], [90, 5]); film = false; filmTier = 0; const px = () => { const a = document.createElement('canvas'); a.width = 98; a.height = 60; const c = a.getContext('2d'); c.drawImage(cv, 0, 0, 98, 60); return c.getImageData(0, 0, 98, 60).data; };
      over(); let g = 0; const ds = drawStage; drawStage = () => {}; while(best && seq.t < seq.imp && g++ < 600) step(1); drawStage = ds; step(1); const a = px(); let lit = 0; for(let i = 0; i < a.length; i += 4) if(a[i] + a[i + 1] + a[i + 2] > 120) lit++; const keep = ORB; ORB = null; drawStage(); const c = px(); let d = 0; for(let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - c[i]) > 24 ? 1 : 0; ORB = keep; return {lit:lit / 5880, diff:d / 5880, vol:r3d}; }); await p.close(); return r; };
  const ALL = []; for(const w of [0, 1]) for(const e of [['jab', 'head'], ['hook', 'head'], ['hook', 'body'], ['uppercut', 'head'], ['uppercut', 'body'], ['kick', 'head'], ['kick', 'body'], ['cross', 'head'], ['spin', 'head'], ['spin', 'body'], ['duo'], ['mix']]) ALL.push([e[0], e[1] || 'head', w]);
  const jobs = [0, 1, 2].map(k => hits(ALL.filter((_, i) => i % 3 === k))); const [h0, h1, h2, C, M, D] = await Promise.all(jobs.concat([cases().catch(e => ({['случаи: ' + ('' + e).slice(0, 200)]:false})), calm(), draw()]));
  const R = h0.concat(h1, h2), mm = f => { const v = R.map(f); return [Math.min(...v), Math.max(...v)]; }, w = (f, dir) => R.slice().sort((a, c) => dir * (f(a) - f(c)))[0];
  const no = R.filter(r => !r.on || !r.last || !r.fin); say(!no.length, 'показан сам и тот самый удар: ' + (R.length - no.length) + ' из ' + R.length + (no.length ? ' — мимо: ' + no.map(r => r.id + (r.fin ? '' : ' (нет нокаута)')).join(', ') : ''));
  const ds = mm(r => r.sec || 0), sl = mm(r => r.slow || 0), tu = mm(r => r.turn || 0); say(ds[0] >= T.dur[0] && ds[1] <= T.dur[1], 'длится ' + ds.map(x => x.toFixed(1)).join('…') + ' с (от ' + T.dur.join(' до ') + ')');
  say(sl[0] >= T.slow[1], 'у касания время вязнет впятеро и больше на ' + sl.map(x => x.toFixed(2)).join('…') + ' с (не меньше ' + T.slow[1] + ')');
  say(tu[0] >= T.turn[0] && tu[1] <= T.turn[1], 'камера обходит на ' + tu.map(x => x.toFixed(0)).join('…') + '° (от ' + T.turn.join(' до ') + '), рывок ' + mm(r => r.jerk || 0)[1].toFixed(2) + '° (порог ' + T.jerk + ')'); if(mm(r => r.jerk || 0)[1] > T.jerk) say(false, 'облёт дёргается: ' + w(r => r.jerk, -1).id);
  const off = R.filter(r => !r.sx || r.sx[0] < T.box[0] || r.sx[1] > T.box[1] || r.sy[0] < T.box[2] || r.sy[1] > T.box[3]); say(!off.length, 'удар держится в кадре: x ' + mm(r => r.sx ? r.sx[0] : 0)[0].toFixed(2) + '…' + mm(r => r.sx ? r.sx[1] : 9)[1].toFixed(2) + ', y ' + mm(r => r.sy ? r.sy[0] : 0)[0].toFixed(2) + '…' + mm(r => r.sy ? r.sy[1] : 9)[1].toFixed(2) + (off.length ? ' — вне: ' + off.map(r => r.id).join(', ') : ''));
  const hid = R.filter(r => r.clear < T.clear); say(!hid.length, 'бьющий не загораживает удар: запас от ' + mm(r => r.clear)[0].toFixed(1) + (hid.length ? ' — закрыто: ' + hid.map(r => r.id + ' ' + r.by + ' ' + r.clear.toFixed(1)).join(', ') : ''));
  const gp = R.filter(r => r.gap == null || Math.abs(r.gap) > T.gap); say(!gp.length, 'касание честное и с нового места: зазор ' + mm(r => r.gap).join('…') + ' (порог ' + T.gap + ')' + (gp.length ? ' — ' + gp.map(r => r.id + ' ' + r.gap).join(', ') : ''));
  const ch = R.filter(r => !r.same || !r.over); say(!ch.length, 'результат боя после показа тот же' + (ch.length ? ' — нет: ' + ch.slice(0, 3).map(r => r.id + ' ' + (r.diff || 'экран')).join(' | ') : ''));
  Object.assign(C, M); for(const k in C) if(!C[k]) say(false, k); say(Object.keys(C).every(k => C[k]), 'случаев проверено: ' + Object.keys(C).length);
  say(D.vol && D.lit > .25 && D.diff > .15, 'нарисовано: светлых точек ' + (100 * D.lit).toFixed(0) + '%, от обычного вида отличается ' + (100 * D.diff).toFixed(0) + '%'); say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ лучший момент: провалов ' + bad : '✔ лучший момент: сам, замедленно, с другого ракурса, счёт не тронут'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
