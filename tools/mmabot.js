// Бот в ММА. Обещано: три уровня разные, повтор одного удара бот замечает, а думает
// он честно — не видит хода игрока и не портит бой своими прикидками. До правки
// средний и трудный были одним и тем же ботом (46 / 46 %), лёгкий почти не слабее
// (50 %), а апперкот весь бой брал 92 / 88 / 88 %.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  gap:6,                             // на столько пунктов каждый следующий уровень труднее для случайного игрока
  one:{easy:80, mid:65, hard:55},    // % побед лучшей долбёжки (вне стойки — случайный ход)
  vary:{easy:0, mid:5, hard:5},      // чередование ударов выгоднее лучшей долбёжки
  used:.8, top:25,                   // трудный трогает почти все доступные ходы, и ни один не чаще
  ms:12,                             // мс на раздумье (средний ход), чтобы на телефоне не было паузы
};
const N = +process.env.N || 200, LV = ['easy', 'mid', 'hard'];
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const run = async lv => {
    const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    const r = await p.evaluate(([lv, N]) => {
      const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let R; const mv = (id, l) => ACT[id].level ? {id, lvl:l || (R() < .5 ? 'head' : 'body')} : {id}, any = () => { const L = legal(0); return mv(L[Math.floor(R() * L.length)]); };
      const use = {}, can = {}; let ms = 0, n = 0, dirty = 0;
      const snap = () => JSON.stringify([F.map(f => Object.assign({}, f, {S:0, arch:0})), GR, bouts.length, rngS, round, choices, eyesDone, lastRec && lastRec.round, document.getElementById('log').childElementCount]);
      const rate = (pick, k, cnt) => { Math.random = mk(20241 + k); R = mk(777 + k); let w = 0;
        for(let f = 0; f < N; f++){ careerOn = false; game = 'mma'; mode = 'cpu'; setBotLevel(lv); newFight();
          for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null];
            if(!choices[1]){ const L = legal(1), s = cnt ? snap() : '', t = performance.now(); choices[1] = botChooseMMA(); ms += performance.now() - t; n++; if(cnt){ const c = choices[1]; choices[1] = null; if(snap() !== s) dirty++; choices[1] = c; L.forEach(id => can[id] = (can[id] || 0) + 1); use[c.id] = (use[c.id] || 0) + 1; } }
            if(!choices[0]) choices[0] = pick(round - 1); resolveRound(); }
          w += F[1].ko || F[1].hp <= 0 ? 1 : F[0].ko || F[0].hp <= 0 ? 0 : F[0].hp > F[1].hp ? 1 : 0; }
        return +(100 * w / N).toFixed(1); };
      const want = (id, l) => () => legal(0).includes(id) ? mv(id, l) : any(), out = {base:rate(any, 0, 1), rep:[], alt:[]};
      ['jab', 'hook', 'uppercut', 'kick', 'spin', 'cross', 'shoot', 'clinchIn'].forEach((id, i) => out.rep.push([id, rate(want(id, ACT[id].level ? 'head' : null), i + 1)]));
      [['hook', 'uppercut', 'jab'], ['uppercut', 'jab'], ['uppercut', 'kick', 'shoot'], ['jab', 'uppercut', 'hook', 'kick']].forEach((q, i) => out.alt.push([q.join('+'), rate(k => want(q[k % q.length], 'head')(), 20 + i)]));
      const tot = Object.values(use).reduce((a, c) => a + c, 0), often = Object.keys(can).filter(id => can[id] > N / 5), top = Object.keys(use).sort((a, c) => use[c] / can[c] - use[a] / can[a]);
      out.used = often.filter(id => use[id]).length / often.length; out.none = often.filter(id => !use[id]); const most = Object.keys(use).sort((a, c) => use[c] - use[a])[0]; out.top = [most, 100 * use[most] / tot]; out.ms = ms / n; out.dirty = dirty; return out;
    }, [lv, N]);
    await p.close(); return r;
  };
  const Q = await Promise.all(LV.map(run)), top = a => a.slice().sort((x, y) => y[1] - x[1]);
  Q.forEach((r, i) => { const lv = LV[i], w = top(r.rep), al = top(r.alt);
    console.log(lv + ': случайный ' + r.base + '% · одно и то же: ' + w.map(x => x.join(' ')).join(', ') + ' · чередование: ' + al.map(x => x.join(' ')).join(', ') + ' · чаще всего ' + r.top[0] + ' ' + r.top[1].toFixed(0) + '% · раздумье ' + r.ms.toFixed(2) + ' мс');
    say(w[0][1] <= T.one[lv], lv + ': лучшая долбёжка ' + w[0].join(' ') + '% (порог ' + T.one[lv] + ')');
    say(al[0][1] - w[0][1] >= T.vary[lv], lv + ': чередование ' + al[0].join(' ') + '% — разница ' + (al[0][1] - w[0][1]).toFixed(1) + ' (порог ' + T.vary[lv] + ')');
    say(r.ms <= T.ms && !r.dirty, lv + ': думает ' + r.ms.toFixed(2) + ' мс, бой после раздумья изменился раз: ' + r.dirty); });
  say(Q[0].base - Q[1].base >= T.gap && Q[1].base - Q[2].base >= T.gap, 'случайный игрок: ' + Q.map(q => q.base).join(' → ') + '% (шаг ≥ ' + T.gap + ')');
  say(Q[2].used >= T.used && Q[2].top[1] <= T.top, 'трудный трогает ' + (100 * Q[2].used).toFixed(0) + '% ходов' + (Q[2].none.length ? ' (ни разу: ' + Q[2].none.join(', ') + ')' : '') + ', чаще всего ' + Q[2].top[0] + ' ' + Q[2].top[1].toFixed(0) + '%');
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ бот ММА: провалов ' + bad : '✔ бот ММА: уровни разные, повтор замечает, бой не портит'); process.exit(bad ? 1 : 0);
})();
