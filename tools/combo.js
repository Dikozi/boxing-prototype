// Серии ударов: двойка и «корпус, потом голова». Правила — серия больнее и
// дороже одиночного удара, угаданная открывает бьющего. Смысл — иногда выгодна,
// всегда невыгодна. Сцена — два касания подряд, каждое своей рукой.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  over:3,          // урон серии по открытому сопернику больше лучшего мгновенного удара хотя бы на столько
  spam:10,         // долбить одну серию хуже, чем долбить лучший одиночный удар, на столько пунктов побед против среднего бота
  gapMs:[240, 460],// между касаниями, мс игрового времени: два удара, а не один и не две паузы
  touch:1.2,       // отклонение от касания в кадре каждого попадания
  jerk:7,          // смена скорости бьющей кисти за кадр вне ±40 мс от касаний
  body:7,          // скорость головы бьющего, единиц за кадр
  foot:9           // стопа за кадр: шаг между ударами не телепорт
};
const OLD = [      // бои, записанные до серий: обязаны разыграться цифра в цифру
  ['KL3.kp.allrnd.allrnd.dqxl27.07-09-00h07-00h08-01h08-07-09-07-01h05-05-0a-0a-06-03h07-04h06-03b1db04b00b1dh.705960b60c05', '[0,14,39,20,true,false,13]'],
  ['KL3.kp.allrnd.allrnd.u2zt1u.08-1dh07-1db02b08-07-1db09-00b08-05-05-0a-0a-09-05-01b0a-07-08-07-05-07-0a-07-.905c05', '[38,14,2,69,false,false,13]']];
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async live => { const p = await (await b.newContext({viewport:{width:390, height:844}})).newPage(); p.on('pageerror', e => errs.push('' + e)); if(!live) await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); return p; };
  const rules = async () => { const p = await open(); const r = await p.evaluate(([T, OLD]) => { const bad = [], ok = (n, c, x) => { if(!c) bad.push(n + (x === undefined ? '' : ' ' + JSON.stringify(x))); }, tab = [];
      const start = () => { careerOn = false; game = 'klinch'; mode = 'pvp'; newFight(); rngS = 9; round = 1; }, go = (a, c) => { choices = [a, c]; resolveRound(); round++; return lastRec; }, H = id => ({id, lvl:'head'});
      const one = Math.max(...['jab', 'hook', 'uppercut', 'kick'].map(k => ACT[k].dmg)), cost = Math.max(...['jab', 'hook', 'uppercut', 'kick'].map(k => ACT[k].st)), guess = {};
      for(const id of ['duo', 'mix']){ start(); const o = go({id}, {id:'cross'}); ok(id + ' больнее одиночного', o.out[0].dmg >= one + T.over, o.out[0].dmg); ok(id + ' дороже одиночного', ACT[id].st > cost, ACT[id].st); guess[id] = [];
        for(const d of ['block', 'bblock', 'slip', 'step']) for(const i of [0, 1]){ start(); const q = i ? go({id:d}, {id}) : go({id}, {id:d}), v = q.out[i]; if(!i) tab.push(id + '/' + d + ' ' + v.hits.map(h => h.dmg).join('+') + (F[1].ctr ? ' ↯' : ''));
          if(F[1 - i].ctr){ if(!i) guess[id].push(d); ok(id + '/' + d + ': угаданная почти не бьёт', v.dmg <= 8, v.dmg); ok(id + '/' + d + ': промах стоит сил', q.st[i] === MAX_ST - ACT[id].st - COMBO_WHIFF - (d === 'step' ? MISS_ST : 0) + REST, q.st); } else ok(id + '/' + d + ': неугаданная достаёт', v.dmg >= 10, v.dmg); }
        for(const [c, w] of [['jab', 0], ['uppercut', .5], ['kick', .5]]){ start(); const q = go({id}, H(c)); ok(id + ' против ' + c + ': второй удар', q.out[0].hits[1].dmg === Math.round(COMBO[id][1].dmg * w) && q.out[0].cut, q.out[0].hits); }
        start(); F[0].st = LOW_ST - 1; ok(id + ' без сил недоступна', !legal(0).includes(id)); start(); F[0].rocked = true; ok(id + ' в сотрясении недоступна', !legal(0).includes(id));
        start(); F[1].hp = 9; const k = go({id}, {id:'cross'}); ok(id + ': упал с первого — второго нет', k.out[0].hits.length === 1 && F[1].hp === 0, k.out[0].hits); }
      ok('у каждой серии есть ответ', guess.duo.length > 0 && guess.mix.length > 0, guess); ok('ответы разные', !guess.duo.some(d => guess.mix.includes(d)), guess);
      start(); go({id:'slip'}, {id:'duo'}); let q = go(H('hook'), H('jab')); ok('после угаданной двойки — контратака', q.out[0].ctr && q.out[0].dmg === 39, q.out[0].dmg);
      start(); go({id:'mix'}, {id:'duo'}); const c = codeOf(), s = JSON.stringify([F[0].hp, F[1].hp, F[0].st, F[1].st]); ok('серия в коде боя', loadCode(c) && JSON.stringify([F[0].hp, F[1].hp, F[0].st, F[1].st]) === s, c);
      game = 'mma'; newFight(); ok('в ММА серий нет', !legal(0).includes('duo')); game = 'klinch';
      for(const [code, want] of OLD){ const l = loadCode(code), got = JSON.stringify([F[0].hp, F[1].hp, F[0].st, F[1].st, F[0].ko, F[1].ko, bouts.length]); ok('старый бой тот же', l && got === want, got); }
      return {bad, tab}; }, [T, OLD]); await p.close(); return r; };
  const worth = async (share, only) => { const p = await open(); const r = await p.evaluate(([share, only]) => { let ms = 5000; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let z = 5; const R = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; const N = 1500; let w = 0;
      for(let n = 0; n < N; n++){ careerOn = false; game = 'klinch'; mode = 'cpu'; botLevel = 'mid'; newFight(); for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChoose();
          if(!choices[0] && only && !COMBO[only]) choices[0] = {id:legal(0).includes(only) ? only : 'jab', lvl:R() < .5 ? 'head' : 'body'}; else if(!choices[0]){ const all = legal(0), S = all.filter(id => only ? id === only : COMBO[id]), L = all.filter(id => !COMBO[id]), id = S.length && R() < share ? S[R() * S.length | 0] : L[R() * L.length | 0]; choices[0] = ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; }
          resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && R() < .6 ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); }
        w += F[0].ko !== F[1].ko ? (F[1].ko ? 1 : 0) : F[0].hp === F[1].hp ? .5 : F[0].hp > F[1].hp ? 1 : 0; }
      return +(100 * w / N).toFixed(1); }, [share, only]); await p.close(); return r; };
  const scene = async () => { const p = await open(true); await p.waitForTimeout(300); const r = await p.evaluate(() => { const out = []; drawStage = () => {}; introStart = (r, th) => th(); window.requestAnimationFrame = () => 0; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
      for(const id of ['duo', 'mix']) for(const me of [0, 1]) for(const d of ['bblock', 'block', 'slip', 'step', 'jab', 'uppercut', 'cross', 'ko']){
        careerOn = false; game = 'klinch'; mode = 'pvp'; newFight(); rngS = 5; round = 1; resetRing(); phase = 'reveal'; lastT = 0; step(80); if(d === 'ko'){ F[1 - me].hp = 30; F[1 - me].kd = 2; }
        const his = d === 'ko' ? {id:'cross'} : ACT[d].level ? {id:d, lvl:'head'} : {id:d}; choices = me ? [his, {id}] : [{id}, his]; resolveRound(); const rec = lastRec; playRound(rec, () => {});
        const V = viewOf(rec), hit = [[], []], P = [], pops = []; const pa = popAt; popAt = (x, y, s) => { pops.push(s); pa(x, y, s); }; let g = 0;
        const blow = n => { const c = (n ? V : V.pre).choices[me], C = CONTACT[c.id]; return {k:leadOf(c.id), lvl:c.lvl, want:(c.lvl === 'head' ? C.d : C.bd) + girth(1 - me, c.lvl === 'head'), dmg:(n ? V : V.pre).out[me].dmg, t:n ? V._imp : V.t0[me], shut:shutBy(c, rec.choices[1 - me])}; }, Q = [blow(0), blow(1)];
        while(seq && g++ < 700){ const t0 = seq.t; step(1); if(!seq || seq.t > Q[1].t + 420) break; if(seq.t === t0) continue; const J = B[me].drawJ || poseOf(B[me]), O = B[1 - me].drawJ || poseOf(B[1 - me]);
          /* Берётся ближний из двух кадров вокруг удара: в кадре после него голова уже отлетает. */
          Q.forEach((q, n) => { if(hit[n].length > 1 || seq.t < q.t - 17) return; const h = J.arms[q.k].hand, G = O.arms[0].hand, X = q.shut ? G.x : q.lvl === 'head' ? O.head.x : O.hip.x + (O.neck.x - O.hip.x) * .46, Y = q.shut ? G.y : q.lvl === 'head' ? O.head.y + .6 : O.hip.y + (O.neck.y - O.hip.y) * .46;
            const d = Math.hypot(h.x - X, h.y - Y, (h.z || 0) - (q.shut ? (G.z || 0) * .5 : 0)) - (q.shut ? 7.6 : q.want); if(!hit[n].length || Math.abs(d) < Math.abs(hit[n][0])) hit[n][0] = d; if(seq.t >= q.t) hit[n].push(1); });
          P.push([seq.t, ...[0, 1].flatMap(k => [J.arms[k].hand.x, J.arms[k].hand.y, J.arms[k].hand.z || 0]), J.head.x, J.head.y, J.legs[0].foot.x, J.legs[1].foot.x]); }
        popAt = pa; const nums = pops.filter(s => /−\d/.test(s)).length; let jerk = 0, jt = 0, body = 0, foot = 0, pv = null;
        for(let i = 1; i < P.length; i++){ const e = (P[i][0] - P[i - 1][0]) / 16.667; if(e < .3){ P[i] = P[i - 1]; continue; } const v = P[i].slice(1).map((x, j) => (x - P[i - 1][j + 1]) / e); body = Math.max(body, Math.hypot(v[6], v[7])); foot = Math.max(foot, Math.abs(v[8]), Math.abs(v[9]));
          if(pv && Q.every(q => Math.abs(P[i][0] - q.t) > 40)) { const k = 3 * Q[P[i][0] < Q[0].t + COMBO_SW[id] ? 0 : 1].k; const a = Math.hypot(v[k] - pv[k], v[k + 1] - pv[k + 1], v[k + 2] - pv[k + 2]); if(a > jerk){ jerk = a; jt = P[i][0]; } } pv = v; }
        out.push({id:id + ' против ' + d + (me ? ' (красный)' : ''), at:Q.map((q, n) => q.dmg > 0 || q.shut ? hit[n][0] : null), ms:Q[1].t - Q[0].t, hands:Q[0].k !== Q[1].k, nums, want:Q.filter(q => q.dmg > 0).length, jerk, jt, body, foot, hp:disp[1 - me].hp === rec.hp[1 - me], down:d !== 'ko' || B[1 - me].down}); seq = null; ragResetAll(); }
      return out; }); await p.close(); return r; };
  const [R, w0, w3, wd, wm, wu, SC] = await Promise.all([rules(), worth(0), worth(.3), worth(1, 'duo'), worth(1, 'mix'), worth(1, 'uppercut'), scene()]); let bad = 0; const say = (ok, t) => { if(!ok) bad++; if(!ok || t[0] !== ' ') console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  console.log(R.tab.join(' · ')); R.bad.forEach(x => say(false, x));
  say(w3 > w0, 'случайный игрок против среднего бота: без серий ' + w0 + '% · серия каждый третий ход ' + w3 + '%');
  say(wu - Math.max(wd, wm) >= T.spam, 'один и тот же ход весь бой: двойка ' + wd + '% · связка ' + wm + '% · апперкот ' + wu + '%');
  for(const q of SC){ const f = v => v == null ? 'мимо' : (v >= 0 ? '+' : '') + v.toFixed(1); const ok = q.at.every(v => v == null || Math.abs(v) <= T.touch) && q.ms >= T.gapMs[0] && q.ms <= T.gapMs[1] && q.hands && q.nums >= q.want && q.jerk <= T.jerk && q.body <= T.body && q.foot <= T.foot && q.hp && q.down;
    if(!ok) bad++; console.log((ok ? '  ' : '! ') + q.id.padEnd(30) + ' касания ' + q.at.map(f).join(' / ').padEnd(14) + ' через ' + Math.round(q.ms) + ' мс · рывок ' + q.jerk.toFixed(1) + ' (' + Math.round(q.jt) + ') · голова ' + q.body.toFixed(1) + ' · стопа ' + q.foot.toFixed(1) + (q.hp ? '' : ' · здоровье не сошлось') + (q.down ? '' : ' · не упал') + (q.nums >= q.want ? '' : ' · цифр ' + q.nums + ' из ' + q.want)); }
  if(errs.length) console.log('ошибки: ' + errs.slice(0, 2)); await b.close();
  console.log(bad || errs.length ? '✖ серии: отклонений ' + bad : '✔ серии: больнее и дороже, угаданная открывает, два чистых касания'); process.exit(bad || errs.length ? 1 : 0);
})();
