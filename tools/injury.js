// Травмы и сотрясение: правила до цифры и частоты. Пороги написаны ДО правки.
// Частоты — случайный игрок против среднего бота, зёрна закреплены.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const LIM = {                    // [от, до]
  любая:[45, 85],                // % боёв, где случилась хоть одна травма: реже — игрок их не увидит
  перелом:[3, 13],               // % боёв, оконченных переломом ноги
  кисть:[7, 35], голень:[8, 40], рёбра:[10, 50], глаз:[12, 55],   // % боёв
  поплыл:[.35, 1.6]              // раз за бой: чаще — бойцы плавали бы постоянно
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto(FILE);
  const r = await p.evaluate(() => {
    const bad = [], ok = (n, v, w) => { if(JSON.stringify(v) !== JSON.stringify(w)) bad.push(n + ': ' + JSON.stringify(v) + ' вместо ' + JSON.stringify(w)); };
    const fight = (seed, g) => { game = g || 'klinch'; mode = 'pvp'; pick = ['allrnd', 'allrnd']; newFight(); rngS = fightSeed = seed; round = 1; };
    const go = (a, c) => { choices = [a, c]; resolveRound(); round++; return lastRec; };
    const C = (id, lvl) => lvl ? {id, lvl} : {id};
    // 1. апперкот по присевшему — в полтора раза, куда бы ни бил
    for(const [l, w] of [['head', 48], ['body', 35]]){ fight(5); ok('апперкот по присевшему, ' + l, go(C('uppercut', l), C('slip')).out[0].dmg, w); }
    fight(5); ok('хук в голову по присевшему', go(C('hook', 'head'), C('slip')).out[0].dmg, 0);
    fight(5); ok('нога в голову по присевшему', go(C('kick', 'head'), C('slip')).out[0].dmg, 0);
    // 2. голень в голень: оба получают, никто не остаётся целым, у одного бывает перелом
    let br = 0, both = 0, dmg = null; const N = 600;
    for(let s = 0; s < N; s++){ fight(1000 + s); const q = go(C('kick', 'head'), C('kick', 'head')); dmg = [q.out[0].dmg, q.out[1].dmg];
      if(q.broke){ br++; ok('перелом кончает бой', [isOver(), F[q.broke.i].ko, F[1 - q.broke.i].ko, q.ko[q.broke.i]], [true, true, false, true]);
        const v = verdict(); if(v.t !== winTitle(1 - q.broke.i)) bad.push('победитель при переломе: ' + v.t); }
      else if(q.inj[0].shin && q.inj[1].shin) both++; }
    ok('голень в голень, урон', dmg, [16, 16]); ok('перелом или ушиб у обоих', br + both, N);
    const pb = br / N * 100; if(pb < 34 || pb > 46) bad.push('перелом при встречных ногах ' + pb.toFixed(0) + '%, ждали около 40');
    fight(5); const df = go(C('kick', 'head'), C('kick', 'body')); ok('ноги на разных уровнях не сталкиваются', [df.out[0].dmg, df.out[1].dmg, !!df.out[0].clash], [32, 23, false]);
    // 3. нога в блок: первый раз ушиб, дальше бьёт слабее
    fight(5); go(C('kick', 'body'), C('bblock')); ok('ушиб голени', F[0].inj.shin, true); ok('ушибленной ногой слабее', go(C('kick', 'head'), C('bblock')).out[0].dmg, 24);
    // 4. разбитая кисть бьёт слабее только этой рукой
    fight(5); F[0].inj.hand[1] = true; ok('разбитая задняя', [go(C('uppercut', 'head'), C('bblock')).out[0].dmg, go(C('jab', 'head'), C('bblock')).out[0].dmg], [19, 20]);
    // 5. сотрясение: кросс всегда качает, после него нет ног и нырка, замах сорван, держится один раунд
    fight(5); F[1].pending = null; const cr = go({id:'crossLand'}, C('spin', 'head'));
    ok('кросс качает', cr.rocked, [false, true]); ok('замах сорван', F[1].pending, null);
    ok('поплывшему нельзя', ['kick', 'spin', 'cross', 'slip'].filter(k => legal(1).indexOf(k) >= 0), []); if(legal(1).indexOf('block') < 0 || legal(1).indexOf('jab') < 0) bad.push('поплывшему нечем ответить');
    go(C('step'), C('block')); ok('проходит за раунд', F[1].rocked, false);
    // 6. рёбра и глаз копятся от пропущенного
    fight(5); let g = 0; while(!F[1].inj.ribs && g++ < 5) go(C('hook', 'body'), C('jab', 'head')); ok('рёбра', F[1].inj.ribs, true);
    fight(5); g = 0; while(!F[1].inj.eye && g++ < 5) go(C('hook', 'head'), C('jab', 'body')); ok('глаз', F[1].inj.eye, true);
    // 7. карьера: перелом у игрока — поражение, даже если здоровья больше
    // 8. частоты
    let ms = 777; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
    const M = 2000, S = {любая:0, перелом:0, кисть:0, голень:0, рёбра:0, глаз:0, поплыл:0, раундов:0};
    for(let n = 0; n < M; n++){ game = 'klinch'; mode = 'cpu'; botLevel = 'mid'; newFight();
      for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || botRandomLegal(0), F[1].pending]; if(!choices[1]) choices[1] = botChoose();
        resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && Math.random() < (lastRec.kdN[0] === 1 ? .75 : .5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); S.раундов++; if(lastRec.rocked[0]) S.поплыл++; if(lastRec.rocked[1]) S.поплыл++; }
      const I = [F[0].inj, F[1].inj], any = f => I.some(f) ? 1 : 0, bk = F[0].broke || F[1].broke ? 1 : 0;
      const h = any(q => q.hand[0] || q.hand[1]), s = any(q => q.shin), rb = any(q => q.ribs), e = any(q => q.eye);
      S.перелом += bk; S.кисть += h; S.голень += s; S.рёбра += rb; S.глаз += e; S.любая += bk || h || s || rb || e ? 1 : 0; }
    for(const k in S) S[k] = k === 'поплыл' || k === 'раундов' ? +(S[k] / M).toFixed(2) : +(S[k] / M * 100).toFixed(1);
    return {bad, S};
  });
  for(const k in LIM) if(r.S[k] < LIM[k][0] || r.S[k] > LIM[k][1]) r.bad.push('частота «' + k + '» ' + r.S[k] + ' вне ' + LIM[k].join('…'));
  console.log('частоты (% боёв; поплыл и раундов — за бой):', JSON.stringify(r.S));
  [...new Set(r.bad)].slice(0, 20).forEach(x => console.log('! ' + x));
  console.log(!r.bad.length && !errs.length ? '✔ травмы: правила до цифры, частоты в пределах' : '✖ травмы: отклонений ' + new Set(r.bad).size, ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(r.bad.length || errs.length ? 1 : 0);
})();
