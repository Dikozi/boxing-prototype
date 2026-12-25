// Нокдаун со счётом: правила до цифры, код боя, частоты, трудность зелёной
// зоны, поза подъёма и живой путь через интерфейс. Пороги написаны ДО правки.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const LIM = {раундов:[6.5, 9.5], до_конца:[0, 14], встал_CPU:[35, 75], камбэк:[6, 35], нокдаунов:[1, 2.2]};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); await p.waitForTimeout(300);
  const rules = await p.evaluate(() => {
    const bad = [], ok = (n, v, w) => { if(JSON.stringify(v) !== JSON.stringify(w)) bad.push(n + ': ' + JSON.stringify(v) + ' вместо ' + JSON.stringify(w)); };
    const C = (id, lvl) => lvl ? {id, lvl} : {id}, go = (a, c) => { choices = [a, c]; resolveRound(); round++; return lastRec; };
    game = 'klinch'; mode = 'pvp'; newFight(); fightSeed = rngS = 5;
    const fall = () => { F[1].hp = 5; F[1].rocked = false; return go(C('hook', 'head'), C('uppercut', 'body')); };
    let r = fall(); ok('упал: счёт', [r.fell, r.kdN, F[1].hp, r.win, isOver(), onCount(r)], [[false, true], [0, 1], 0, undefined, true, true]);
    applyRise(r, [0, 4]); ok('встал на 4', [F[1].hp, F[1].ko, r.ko[1], r.hp[1], isOver(), F[1].rocked], [22, false, false, 22, false, false]);
    r = fall(); ok('второй раз', [r.fell[1], r.kdN[1]], [true, 2]); applyRise(r, [0, 9]); ok('встал на 9 во второй раз', F[1].hp, 8);
    r = fall(); ok('третий — без счёта', [onCount(r), F[1].ko, !!r.win], [false, true, true]);
    newFight(); r = fall(); applyRise(r, [0, 0]); ok('не встал', [F[1].ko, isOver(), !!r.win, r.win && r.win.i], [true, true, true, 0]);
    newFight(); F[0].hp = F[1].hp = 5; r = go(C('hook', 'head'), C('hook', 'head')); ok('оба упали — счёт обоим', [r.fell, F[0].ko, F[1].ko, r.win], [[true, true], true, true, undefined]);
    applyRise(r, [4, 6]); ok('оба встали', [F[0].hp, F[1].hp, isOver(), r.win], [22, 18, false, undefined]);
    for(const [up, w] of [[[5, 0], 0], [[0, 5], 1], [[0, 0], -1]]){ newFight(); F[0].hp = F[1].hp = 5; r = go(C('hook', 'head'), C('hook', 'head')); applyRise(r, up); ok('двойное ' + up, [F[0].ko, F[1].ko, isOver(), r.win ? r.win.i : -1], [!up[0], !up[1], true, w]); }
    newFight(); round = MAX_ROUNDS; r = fall(); applyRise(r, [0, 5]); ok('последний раунд', !!lastRec.win, true);
    game = 'mma'; newFight(); F[1].hp = 3; r = go(C('hook', 'head'), C('jab', 'body')); ok('в ММА счёта нет', !onCount(r), true);
    // код боя
    let ms = 777; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
    const M = 1500, S = {раундов:0, до_конца:0, встал_CPU:0, камбэк:0, нокдаунов:0}; let falls = 0, cpuFall = 0, cpuUp = 0, dn = 0, back = 0, codeBad = 0, coded = 0;
    for(let n = 0; n < M; n++){ game = 'klinch'; mode = 'cpu'; botLevel = 'mid'; newFight(); const down = [0, 0];
      for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || botRandomLegal(0), F[1].pending || botChoose()]; resolveRound();
        if(onCount(lastRec)){ const up = [0, 1].map(k => { if(!lastRec.fell[k]) return 0; falls++; down[k] = 1; const n1 = lastRec.kdN[k] === 1, u = k ? riseCpu(lastRec) : (Math.random() < (n1 ? .75 : .5) ? 4 + (Math.random() * 5 | 0) : 0); if(k && n1){ cpuFall++; if(u) cpuUp++; } return u; }); applyRise(lastRec, up); } }
      S.раундов += bouts.length; if(!F[0].ko && !F[1].ko) S.до_конца++;
      const w = F[0].ko && F[1].ko ? -1 : F[0].ko === F[1].ko ? (F[0].hp > F[1].hp ? 0 : 1) : F[0].ko ? 1 : 0; for(const k of [0, 1]) if(down[k]){ dn++; if(w === k && !F[k].ko) back++; }
      if(n % 10 === 0){ const a = JSON.stringify(bouts.map(x => [x.hp, x.st, x.ko, x.rise, x.rocked])), code = codeOf(); coded++; if(!loadCode(code) || JSON.stringify(bouts.map(x => [x.hp, x.st, x.ko, x.rise, x.rocked])) !== a) codeBad++; } }
    S.раундов = +(S.раундов / M).toFixed(2); S.до_конца = +(S.до_конца / M * 100).toFixed(1); S.встал_CPU = +(cpuUp / cpuFall * 100).toFixed(1); S.камбэк = +(back / dn * 100).toFixed(1); S.нокдаунов = +(falls / M).toFixed(2);
    ok('код боя расходится', codeBad, 0); return {bad, S, coded};
  });
  for(const k in LIM) if(rules.S[k] < LIM[k][0] || rules.S[k] > LIM[k][1]) rules.bad.push('частота «' + k + '» ' + rules.S[k] + ' вне ' + LIM[k].join('…'));
  console.log('частоты:', JSON.stringify(rules.S), ' кодов сверено:', rules.coded);
  const bad = rules.bad;
  // --- СЦЕНА: настоящий размен, кадры вручную
  const T = {jerk:3.6, floor:.9, sit:[14, 34], knee:[34, 58], stand:62, first:[85, 98], second:[55, 82], novice:50, mash:25, up:[.3, 2.6]};
  const sc = await p.evaluate(() => {
    const R = {rows:[], play:{}}; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    cutStart = (id, q) => { if(q && q.then) q.then(); }; r3d = false;
    const seedR = s => { let ms = s; Math.random = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; }; };
    const drop = (v, kdN, md, dmgLvl) => { seedR(7); game = 'klinch'; mode = md || 'pvp'; newFight(); resetRing(); phase = 'reveal'; revealDone = false; for(const z of B){ z.breath = 0; z.driftN = 0; z.driftT = -9; z.drift = [0, 0]; } pacc = 0; lastT = 0;
      rngS = fightSeed = 5; round = 3; F[v].hp = 9; F[v].kd = kdN - 1; const L = dmgLvl || 'head'; choices = v ? [{id:'hook', lvl:L}, {id:'jab', lvl:'body'}] : [{id:'jab', lvl:'body'}, {id:'hook', lvl:L}]; resolveRound(); step(50); R.fin = 0; playRound(lastRec, () => { R.fin++; revealDone = true; }); let g = 0; while(!(seq && seq.cnt) && g++ < 900) step(1); return lastRec; };
    const ds = drawStage; drawStage = function(){};
    // 1. подъём по ступеням: высота головы, рывки, настил, край кадра (само падение меряют pain и kofall)
    for(const v of [0, 1]) for(const L of ['head', 'body']){
      drop(v, 1, 'pvp', L); const hy = [], q = {v, L, jerk:0, floor:-99, times:[]}; let pr = null, g = 0; const hit = [1400, 3000, 4600]; const h0 = [];
      while(seq && g++ < 900){ const c = seq.cnt, w = c && c.who[v]; if(w && hit.length && c.t >= hit[0]){ hy.push(FLOOR - B[v].J.head.y); w.lock = 0; w.x = .5; cntTap(v); hit.shift(); if(!hit.length) q.t0 = now; }
        step(1); if(!seq) break; const J = B[v].drawJ || B[v].J, O = B[1 - v].drawJ || B[1 - v].J, pts = Z => [Z.head, Z.hip, Z.arms[0].hand, Z.arms[1].hand, Z.arms[0].el, Z.arms[1].el, Z.legs[0].knee, Z.legs[1].knee, Z.legs[0].foot, Z.legs[1].foot];
        const now_ = pts(J).concat(pts(O)); const phys = !!B[v].rd; if(pr && !phys) now_.forEach((a, k) => { const d = Math.hypot(a.x - pr[k].x, a.y - pr[k].y); if(d > q.jerk){ q.jerk = d; q.who = (k < 10 ? 'упавший ' : 'соперник ') + ['голова', 'таз', 'кисть0', 'кисть1', 'локоть0', 'локоть1', 'колено0', 'колено1', 'стопа0', 'стопа1'][k % 10] + ' u=' + (seq.cnt ? seq.cnt.who[v].u.toFixed(1) : 'конец'); } });
        pr = now_.map(a => ({x:a.x, y:a.y})); if(!phys) now_.forEach((a, k) => { if(a.y - FLOOR > q.floor){ q.floor = a.y - FLOOR; q.fw = k + ' u=' + (seq.cnt ? seq.cnt.who[v].u.toFixed(1) : 'конец'); } });
        if(!B[v].down && q.t1 == null) q.t1 = now; }
      hy.push(FLOOR - B[v].J.head.y); q.hy = hy; q.up = (q.t1 - q.t0) / 1000; q.fin = R.fin; q.hp = disp[v].hp; q.hpF = F[v].hp; q.dx = Math.abs(B[v].J.hip.x - POS[v]); q.ox = Math.abs(B[1 - v].J.hip.x - POS[1 - v]); R.rows.push(q); }
    // 2. трудность: игрок с ошибкой 55 мс и слепое колотьё
    const play = (kdN, how, sd) => { let up = 0; const N = 300; let z = 99 + kdN; const rnd = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }, gs = () => { let s = 0; for(let i = 0; i < 12; i++) s += rnd(); return s - 6; };
      const keep = applyRise, kp = cntPaint; let res = 0; applyRise = (rec, n) => { res = n[0]; rec.ko = [!res, false]; }; cntPaint = () => {};
      for(let n = 0; n < N; n++){ drop.c = seq = {rec:{fell:[true, false], kdN:[kdN, 0], ko:[true, false], rocked:[false, false], winded:[false, false], out:[{dmg:0}, {dmg:26}], hp:[0, 90], st:[50, 50], round:3}, hold:true, t:2000, imp:520, end:1e9}; res = 0; B[0].reset(); B[1].reset(); B[0].down = true; mode = 'pvp'; cntStart(); let next = -1, aim = null;
        while(seq.cnt && seq.cnt.done == null){ const c = seq.cnt, w0 = c.who[0]; cntStep(16.667); if(c.t < 0) continue; if(how === 'mash'){ if(next < 0) next = c.t + 200 + rnd() * 300; if(c.t >= next){ cntTap(0); next = c.t + 200 + rnd() * 300; } }
          else { if(aim == null && w0.lock <= 0 && c.t > 250){ const u = w0.p % 1, w = (u < .5 ? .5 - u : 1.5 - u) * w0.v; aim = c.t + w + gs() * (sd || 55); } if(aim != null && c.t >= aim){ cntTap(0); aim = null; } } }
        if(res) up++; } applyRise = keep; cntPaint = kp; seq = null; return +(up / N * 100).toFixed(1); };
    R.play = {first:play(1), second:play(2), novice:play(1, '', 90), mash:play(1, 'mash')};
    // 3. CPU, повтор, пропуск
    let rec = drop(1, 1, 'cpu'); const cpu0 = !!document.querySelector('[data-rise]'); ring.click(); const fast = seq.cnt.fast === true; let g = 0; while(seq && g++ < 1500) step(1); R.cpu = {кнопки_нет:!cpu0, быстрее:fast, итог:rec.rise != null && R.fin === 1};
    rec = drop(0, 1, 'cpu'); const a = JSON.stringify([rec.hp, rec.ko]); R.btn = !!document.querySelector('[data-rise]'); applyRise(rec, [5, 0]); seq = null; B[0].reset(); B[1].reset(); R.fin = 0; const F0 = JSON.stringify(F.map(f => [f.hp, f.st, f.ko])); playRound(rec, () => { R.fin++; }); g = 0; let cnts = 0; while(seq && g++ < 1500){ step(1); if(seq && seq.cnt) cnts++; } R.replay = {счёт_виден:cnts > 30, конец:R.fin === 1, бой_цел:JSON.stringify(F.map(f => [f.hp, f.st, f.ko])) === F0, стоит:!B[0].down};
    // пропуск удара ведёт к счёту, а не мимо него
    seedR(7); mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; rngS = fightSeed = 5; round = 3; F[0].hp = 9; choices = [{id:'jab', lvl:'body'}, {id:'hook', lvl:'head'}]; resolveRound(); R.fin = 0; playRound(lastRec, () => { R.fin++; }); step(5); ring.click(); R.skip = {счёт:!!(seq && seq.cnt), кнопка:!!document.querySelector('[data-rise]')}; ring.click(); R.skip.не_пропал = !!(seq && seq.cnt); g = 0; while(seq && g++ < 2000) step(1); R.skip.не_встал = lastRec.rise && lastRec.rise[0] === 0 && F[0].ko && R.fin === 1;
    // 4. упали оба: у каждого своя кнопка, своя полоса и свой исход
    const both = (hits, md) => { seedR(7); game = 'klinch'; mode = md; newFight(); resetRing(); phase = 'reveal'; revealDone = false; rngS = fightSeed = 5; round = 3; F[0].hp = F[1].hp = 9; choices = [{id:'hook', lvl:'head'}, {id:'hook', lvl:'head'}]; resolveRound(); R.fin = 0; playRound(lastRec, () => { R.fin++; revealDone = true; }); let g = 0; while(!(seq && seq.cnt) && g++ < 900) step(1);
      const o = {кнопок:document.querySelectorAll('button[data-rise]').length, полос:document.querySelectorAll('.kbar').length, лежат:B[0].down && B[1].down}; let k = [0, 0]; g = 0; while(seq && g++ < 1500){ const c = seq.cnt; if(c) for(const i of [0, 1]) if(c.who[i] && c.who[i].me && k[i] < hits[i] && c.t > 1000 + k[i] * 900 + i * 300){ k[i]++; c.who[i].lock = 0; c.who[i].x = .5; cntTap(i); } step(1); }
      o.fin = R.fin; o.rise = lastRec.rise.map(x => x > 0); o.ko = [F[0].ko, F[1].ko]; o.down = [B[0].down, B[1].down]; o.disp = [disp[0].hp === F[0].hp, disp[1].hp === F[1].hp]; return o; };
    R.both = [[[3, 3], [true, true]], [[3, 0], [true, false]], [[0, 0], [false, false]]].map(([h, w]) => { const o = both(h, 'pvp'); return {h, o, ok:o.кнопок === 2 && o.полос === 2 && o.лежат && o.fin === 1 && JSON.stringify(o.rise) === JSON.stringify(w) && JSON.stringify(o.ko) === JSON.stringify(w.map(x => !x)) && JSON.stringify(o.down) === JSON.stringify(o.ko) && o.disp[0] && o.disp[1]}; });
    const oc = both([3, 0], 'cpu'); R.bothCpu = oc.кнопок === 1 && oc.fin === 1 && oc.rise[0];
    drawStage = ds; return R;
  });
  for(const q of sc.rows){ const n = (q.v ? 'красный' : 'синий') + '/' + q.L, h = q.hy.map(x => +x.toFixed(0));
    console.log('подъём ' + n + ': высота головы ' + h.join(' → ') + ' · рывок ' + q.jerk.toFixed(2) + ' (' + q.who + ') · под настил ' + q.floor.toFixed(2) + ' (' + q.fw + ') · на ноги за ' + q.up.toFixed(2) + ' с');
    const ck = (t, g) => { if(!g) bad.push(n + ': ' + t); };
    ck('сел ' + h[1], h[1] >= T.sit[0] && h[1] <= T.sit[1]); ck('на колене ' + h[2], h[2] >= T.knee[0] && h[2] <= T.knee[1]); ck('стоит ' + h[3], h[3] >= T.stand); ck('рывок ' + q.jerk.toFixed(2), q.jerk <= T.jerk); ck('под настилом ' + q.floor.toFixed(2), q.floor <= T.floor);
    ck('встаёт за ' + q.up.toFixed(2), q.up >= T.up[0] && q.up <= T.up[1]); ck('здоровье на полосе ' + q.hp, q.hp === q.hpF && q.hp > 0); ck('не на метке ' + q.dx.toFixed(1) + '/' + q.ox.toFixed(1), q.dx <= 2 && q.ox <= 2); ck('размен закончен ' + q.fin, q.fin === 1); }
  console.log('трудность: точный игрок', sc.play.first + '% первый, ' + sc.play.second + '% второй; неточный (90 мс) ' + sc.play.novice + '%; слепое колотьё', sc.play.mash + '%');
  for(const k of ['first', 'second']) if(sc.play[k] < T[k][0] || sc.play[k] > T[k][1]) bad.push('трудность ' + k + ' ' + sc.play[k] + ' вне ' + T[k].join('…')); if(sc.play.novice < T.novice) bad.push('неточный игрок ' + sc.play.novice); if(sc.play.mash > T.mash) bad.push('колотьё ' + sc.play.mash);
  for(const k of ['cpu', 'replay', 'skip']) for(const j in sc[k]) if(!sc[k][j]) bad.push(k + ': ' + j); if(!sc.btn) bad.push('нет кнопки у упавшего');
  sc.both.forEach(x => { if(!x.ok) bad.push('упали оба, попаданий ' + x.h + ': ' + JSON.stringify(x.o)); }); if(!sc.bothCpu) bad.push('упали оба против CPU');
  console.log('упали оба:', sc.both.filter(x => x.ok).length + ' из 3 исходов верны, против CPU', sc.bothCpu ? 'верно' : 'НЕТ');
  bad.forEach(x => console.log('! ' + x));
  console.log(!bad.length && !errs.length ? '✔ нокдаун: правила, код боя, счёт и подъём' : '✖ нокдаун: отклонений ' + bad.length, ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
