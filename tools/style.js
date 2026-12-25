// Соперники карьеры: у каждого свой почерк, обещанное в описании правда, слабое
// место настоящее, лестница идёт вверх. Пороги написаны ДО подбора чисел.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  apart:.25,      // насколько различаются почерки любых двух соперников (доля ходов, которые пришлось бы поменять)
  weak:9,         // знающий слабое место выигрывает чаще случайного игрока на столько пунктов
  own:4,          // и ключ к сопернику лучше чужих ключей, в среднем, на столько
  drop:12         // случайный игрок против последнего выигрывает реже, чем против первого
};
(async () => {
  const b = await chromium.launch(), errs = [], N = 500;
  const one = async k => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    const r = await p.evaluate(([k, N]) => {
      let ms = 0; const rs = v => { ms = v; }; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let z = 1; const R = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; };
      const any = () => { const L = legal(0), id = L[R() * L.length | 0]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const at = (id, lvl) => legal(0).includes(id) ? (lvl ? {id, lvl} : {id}) : {id:'jab', lvl:lvl || 'head'};
      const strong = lvl => R() < .5 ? at('hook', lvl) : at('uppercut', lvl);
      let last = null;
      /* Ключи к соперникам — ровно то, что написано в «слабом месте». Половину
         ходов игрок по-прежнему делает наугад: подсказка помогает, а не играет за него. */
      const KEY = [
        () => at('uppercut', R() < .5 ? 'head' : 'body'),
        () => F[0].ctr ? strong('head') : F[1].pending ? at('block') : at(R() < .5 ? 'slip' : 'block'),
        () => F[1].pending ? at('block') : at('jab', 'head'),
        () => F[0].ctr ? strong('body') : R() < .35 ? at('bblock') : R() < .5 ? at('hook', 'body') : at('kick', 'body'),
        () => { const l = bouts.length && bouts[bouts.length - 1].choices[0]; return !l || l.lvl === 'body' ? at(R() < .5 ? 'hook' : 'jab', 'head') : l.id === 'uppercut' ? at(R() < .5 ? 'hook' : 'kick', 'body') : at('uppercut', 'head'); }
      ];
      const run = how => { let w = 0; const D = {}; let tot = 0; rs(4000 + k); z = 77;
        for(let n = 0; n < N; n++){ careerOn = true; careerFoe = k; game = 'klinch'; mode = 'cpu'; botLevel = CAREER[k].lvl; newFight(); last = any();
          for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChoose();
            const his = choices[1]; if(!F[1].pending){ const q = his.id + (his.lvl ? '/' + his.lvl : ''); D[q] = (D[q] || 0) + 1; tot++; }
            const hid = choices[1]; if(!choices[0]) choices[0] = how === 'rep' ? (last.id === 'cross' || last.id === 'spin' || !legal(0).includes(last.id) ? at('hook', 'head') : last) : how >= 0 && R() < .5 ? KEY[how]() : any(); choices[1] = hid;
            resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && R() < (lastRec.kdN[0] === 1 ? .75 : .5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); }
          w += F[0].ko !== F[1].ko ? (F[1].ko ? 1 : 0) : F[0].hp === F[1].hp ? .5 : F[0].hp > F[1].hp ? 1 : 0; }
        for(const q in D) D[q] /= tot; return {w:+(w / N * 100).toFixed(1), D}; };
      const base = run(-1), out = {n:CAREER[k].n, base:base.w, D:base.D, keys:[0, 1, 2, 3, 4].map(h => run(h).w), rep:run('rep').w};
      // стойка между разменами своя, а к размену возвращается общая
      careerOn = true; careerFoe = k; let now = 1e6; drawStage = () => {}; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
      mode = 'cpu'; newFight(); resetRing(); phase = 'choose'; step(140); const J = B[1].J; out.pose = [J.arms[0].hand.x - J.neck.x, J.arms[0].hand.y - J.neck.y, J.arms[1].hand.y - J.neck.y, J.neck.x - J.hip.x].map(x => +x.toFixed(1)); return out;
    }, [k, N]); await p.close(); return r; };
  const jobs = [0, 1, 2, 3, 4], r = []; const w = async () => { while(jobs.length){ const k = jobs.shift(); r[k] = await one(k); } }; await Promise.all([w(), w(), w(), w()]);
  const bad = [], sh = (d, f) => Object.keys(d).filter(f).reduce((a, k) => a + d[k], 0);
  for(const q of r){ const k = r.indexOf(q), oth = [0, 1, 2, 3].filter(h => h !== k).map(h => q.keys[h]);
    const top = Object.keys(q.D).sort((a, c) => q.D[c] - q.D[a]).slice(0, 4).map(x => x + ' ' + (q.D[x] * 100).toFixed(0) + '%').join(', ');
    q.gain = q.keys[k] - q.base; q.own = k < 4 ? q.keys[k] - oth.reduce((a, c) => a + c, 0) / 3 : null;
    console.log(q.n.padEnd(10) + ' случайный игрок ' + q.base + '% · ' + (k < 4 ? 'знает слабое место ' + q.keys[k] + '%, чужие ключи ' + oth.join('/') : 'знает слабое место ' + q.keys[4] + '%, долбит одно ' + q.rep + '%') + ' · чаще всего: ' + top + ' · стойка ' + q.pose.join('/'));
    if(q.gain < T.weak) bad.push(q.n + ': слабое место даёт ' + q.gain.toFixed(1)); if(k === 4 && q.keys[4] - q.rep < T.weak) bad.push(q.n + ': повторять одно почти так же выгодно, ' + q.rep); if(k < 4 && q.own < T.own) bad.push(q.n + ': свой ключ не лучше чужих ' + q.own.toFixed(1)); }
  let near = [9, '']; for(let i = 0; i < 5; i++) for(let j = 0; j < i; j++){ const K = new Set([...Object.keys(r[i].D), ...Object.keys(r[j].D)]); let d = 0; K.forEach(x => { d += Math.abs((r[i].D[x] || 0) - (r[j].D[x] || 0)) / 2; }); if(d < near[0]) near = [d, r[i].n + '–' + r[j].n]; }
  console.log('самые похожие почерки: ' + near[1] + ' ' + near[0].toFixed(2)); if(near[0] < T.apart) bad.push('почерки похожи: ' + near[1] + ' ' + near[0].toFixed(2));
  const head = d => sh(d, x => /head|cross$/.test(x)) / sh(d, x => /head|body|cross$/.test(x)), say = [
    ['КУВАЛДА бьёт в голову', head(r[1].D), .75], ['КУВАЛДА не защищается', 1 - sh(r[1].D, x => /^(block|bblock|slip|step)$/.test(x)), .85], ['КИМ ныряет', r[0].D.slip || 0, .25],
    ['БАРРАКУДА: замах на кросс', r[2].D.cross || 0, .22], ['ГРАНИТ бьёт в корпус', 1 - head(r[3].D), .65], ['ГРАНИТ прячет голову', r[3].D.block || 0, .15]];
  for(const [n, v, t] of say){ if(v < t) bad.push(n + ' ' + v.toFixed(2) + ' < ' + t); } console.log(say.map(x => x[0] + ' ' + (x[1] * 100).toFixed(0) + '%').join(' · '));
  console.log('лестница для случайного игрока: ' + r.map(q => q.base).join(' → ')); if(r[0].base - r[4].base < T.drop) bad.push('лестница не растёт'); 
  for(let i = 0; i < 5; i++) for(let j = 0; j < i; j++){ const d = Math.max(...r[i].pose.map((v, k) => Math.abs(v - r[j].pose[k]))); if(d < 2) bad.push('стойки похожи: ' + r[i].n + '–' + r[j].n); }
  bad.forEach(x => console.log('! ' + x));
  console.log(bad.length || errs.length ? '✖ соперники: отклонений ' + bad.length : '✔ соперники: у каждого свой почерк и своё слабое место', ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
