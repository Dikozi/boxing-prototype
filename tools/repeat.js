// Бот замечает повтор. Обещано: на третий одинаковый удар подряд он защищается или
// отвечает, поэтому менять удары выгоднее, чем долбить один; а кто заметил, что его
// прочли, и сменил удар, — выигрывает. До правки двойка весь бой (без сил — прямой в
// голову) брала 84 / 92 / 98 %, апперкот 88 / 88 / 83 %. Мерка — не случайный игрок: он
// тратит полраунда на замахи и защиту и проигрывает почти любому, кто просто бьёт.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  one:{easy:80, mid:65, hard:55},    // % побед лучшей долбёжки: один ход весь бой
  vary:{easy:5, mid:8, hard:8},      // на сколько пунктов чередование ударов выгоднее лучшей долбёжки
  third:{easy:35, mid:50, hard:60},  // % третьих одинаковых ударов подряд, на которые бот ответил в плюс себе
  grow:15,                           // и на столько пунктов чаще, чем на первый
  bait:4,                            // приучил к удару и сменил: выгоднее, чем продолжать тот же, на столько пунктов
};
const N = +process.env.N || 220, LV = ['easy', 'mid', 'hard'];
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const run = async lv => {
    const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    const r = await p.evaluate(([lv, N]) => {
      let ms = 1; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let ls = 1; const R = () => { ls = (ls + 0x6D2B79F5) | 0; let q = Math.imul(ls ^ (ls >>> 15), 1 | ls); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      const rnd = () => { const L = legal(0), id = L[Math.floor(R() * L.length)]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const good = [[0, 0], [0, 0], [0, 0]];          // на 1-й, 2-й, 3-й и дальше одинаковый удар: [ответ в плюс, всего]
      const fight = (pick, cnt) => { newFight(); let was = null, n = 0;
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){
          choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChoose(); const own = !choices[0]; if(own) choices[0] = pick(round - 1);
          resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && R() < (lastRec.kdN[0] === 1 ? .75 : .5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]);
          const c = lastRec.choices[0]; if(!own) continue; n = was === c.id ? n + 1 : 1; was = c.id;
          if(cnt && ACT[c.id].kind === 'attack' && c.id !== 'cross' && c.id !== 'spin' && !lastRec.before.pending[1]){ const g = good[Math.min(2, n - 1)]; g[1]++; if(lastRec.out[1].type === 'def' ? lastRec.out[0].mult < .5 : lastRec.out[1].dmg > lastRec.out[0].dmg) g[0]++; } }
        return F[1].ko || F[1].hp <= 0 ? 1 : F[0].ko || F[0].hp <= 0 ? 0 : F[0].hp > F[1].hp ? 1 : 0; };
      careerOn = false; game = 'klinch'; mode = 'cpu'; setBotLevel(lv);
      const rate = (pick, k, cnt) => { ms = 20241 + k; ls = 777 + k; let w = 0; for(let i = 0; i < N; i++) w += fight(pick, cnt); return +(100 * w / N).toFixed(1); };
      const base = rate(rnd, 0), out = {base, rep:[]};
      const one = (id, lvl) => () => legal(0).includes(id) ? (ACT[id].level ? {id, lvl:lvl || (R() < .5 ? 'head' : 'body')} : {id}) : {id:legal(0).includes('jab') ? 'jab' : legal(0)[0], lvl:lvl || 'head'};
      for(const id of ['jab', 'hook', 'uppercut', 'kick', 'spin', 'cross', 'duo', 'mix', 'block', 'slip', 'step']) for(const l of ACT[id].level ? ['head', 'body', ''] : ['']) out.rep.push([id + (l ? '/' + l : ''), rate(one(id, l), 1, !!l)]);
      const alt = (a, c) => i => (i % 2 ? a : c)();
      out.alt = [['hook+uppercut+jab', rate(i => one(['hook', 'uppercut', 'jab'][i % 3], 'head')(), 2)]].concat(['jab', 'hook', 'kick', 'mix'].map(x => ['uppercut+' + x, rate(alt(one('uppercut', 'head'), one(x, 'head')), 2)]));
      /* Приучил и сменил: два одинаковых, а третьим — лучший ответ на то, чем бот обычно отвечает. */
      out.bait = [['jab', 'hook'], ['uppercut', 'mix'], ['uppercut', 'duo'], ['uppercut', 'jab'], ['hook', 'uppercut'], ['jab', 'mix']].map(q => [q.join('→'), rate(i => (i % 3 === 2 ? one(q[1], 'body') : one(q[0], 'head'))(), 3)]);
      out.good = good.map(g => 100 * g[0] / Math.max(1, g[1])); return out;
    }, [lv, N]);
    await p.close(); return r;
  };
  const Q = await Promise.all(LV.map(run)), top = a => a.slice().sort((x, y) => y[1] - x[1]);
  Q.forEach((r, i) => { const lv = LV[i], w = top(r.rep), bt = top(r.bait);
    console.log(lv + ': случайный игрок ' + r.base + '% · одно и то же: ' + w.slice(0, 7).map(x => x.join(' ')).join(', ') + ' … ' + w[w.length - 1].join(' ') + ' · через раз: ' + top(r.alt).map(x => x.join(' ')).join(', ') + ' · приманка: ' + bt.map(x => x.join(' ')).join(', '));
    say(w[0][1] <= T.one[lv], lv + ': лучшая долбёжка ' + w[0].join(' ') + '% (порог ' + T.one[lv] + ')'); const al = top(r.alt); say(al[0][1] - w[0][1] >= T.vary[lv], lv + ': чередование ' + al[0].join(' ') + '% — выгоднее на ' + (al[0][1] - w[0][1]).toFixed(1) + ' (порог ' + T.vary[lv] + ')');
    say(r.good[2] >= T.third[lv] && r.good[2] - r.good[0] >= T.grow, lv + ': ответ в плюс на 1-й / 2-й / 3-й одинаковый удар: ' + r.good.map(x => x.toFixed(0)).join(' / ') + '% (третий ≥ ' + T.third[lv] + ')');
    const same = Object.fromEntries(r.rep), wb = r.bait.map(x => [x[0], x[1] - same[x[0].split('→')[0] + '/head']]).sort((x, y) => x[1] - y[1])[0]; say(wb[1] >= T.bait, lv + ': приучил и сменил удар — ' + bt[0].join(' ') + '%, худшая приманка лучше повтора на ' + wb[1].toFixed(1)); });
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ повтор: провалов ' + bad : '✔ повтор: бот замечает долбёжку, а сменить удар выгодно'); process.exit(bad ? 1 : 0);
})();
