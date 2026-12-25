// Между боями карьеры: лечиться, ставить удар или изучать соперника. Каждый
// выбор обязан чего-то стоить, и ни один не должен быть верным всегда.
// Пороги записаны до подбора чисел.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const GAIN = 4;         // на столько пунктов выбор поднимает шансы в следующем бою против «ничего»
const DOMIN = 16;       // лучший выбор не отрывается от второго больше чем на столько
const HURT = 6;         // унесённые травмы и здоровье стоят не меньше: бой калекой против боя целым
const N = +process.argv[3] || 700;
(async () => {
  const b = await chromium.launch(), errs = [];
  const one = async (k, how) => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    const r = await p.evaluate(([k, how, N]) => {
      let ms = 9000 + k; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      let z = 11; const R = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; };
      const any = () => { const L = legal(0), id = L[R() * L.length | 0]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const at = (id, lvl) => legal(0).includes(id) ? (lvl ? {id, lvl} : {id}) : {id:'jab', lvl:lvl || 'head'};
      const strong = lvl => R() < .5 ? at('hook', lvl) : at('uppercut', lvl);
      const KEY = [ () => at('uppercut', R() < .5 ? 'head' : 'body'),
        () => F[0].ctr ? strong('head') : F[1].pending ? at('block') : at(R() < .5 ? 'slip' : 'block'),
        () => F[1].pending ? at('block') : at('jab', 'head'),
        () => F[0].ctr ? strong('body') : R() < .35 ? at('bblock') : R() < .5 ? at('hook', 'body') : at('kick', 'body'),
        () => { const l = bouts.length && bouts[bouts.length - 1].choices[0]; return !l || l.lvl === 'body' ? at(R() < .5 ? 'hook' : 'jab', 'head') : l.id === 'uppercut' ? at(R() < .5 ? 'hook' : 'kick', 'body') : at('uppercut', 'head'); } ];
      /* Игрок: половина ходов с головой, если слабое место открыто; поставленный
         удар бьёт чаще остальных. Остальное наугад. */
      const fight = (foe, st) => { careerOn = true; careerFoe = foe; game = 'klinch'; mode = 'cpu'; botLevel = CAREER[foe].lvl; newFight(); F[0].hp = st.hp; F[0].inj = injCopy(st.inj); F[0].tr = st.tr; const T = Object.keys(st.tr)[0];
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChoose(); const hid = choices[1];
          if(!choices[0]) choices[0] = st.seen && R() < .5 ? KEY[foe]() : T && R() < .3 ? at(T, T === 'cross' ? null : R() < .5 ? 'head' : 'body') : any(); choices[1] = hid;
          resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && R() < (lastRec.kdN[0] === 1 ? .75 : .5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); }
        return !F[0].ko && F[0].hp > 0 && (F[1].ko || F[1].hp <= 0 || F[0].hp > F[1].hp); };
      /* Состояние перед боем — настоящее: чем кончился выигранный бой с предыдущим. */
      let w = 0, n = 0, hp = 0, inj = 0, tries = 0; const HIT = ['jab', 'hook', 'uppercut', 'kick', 'cross'];
      while(n < N && tries++ < N * 6){ const st0 = {hp:100, inj:injNew(), tr:{}, seen:0}; if(!fight(k - 1, st0)) continue;
        const st = {hp:clamp(F[0].hp + Math.round((MAX_HP - F[0].hp) * .5), CAREER_FLOOR, MAX_HP), inj:injCopy(F[0].inj), tr:{}, seen:0}; st.inj.head = st.inj.body = 0; hp += st.hp; inj += injKeys(st.inj).length;
        if(how === 'heal'){ st.hp = Math.min(100, st.hp + CAMP_HEAL); st.inj = injNew(); } if(how === 'train') st.tr = {[HIT[n % HIT.length]]:1}; if(how === 'study') st.seen = 1;
        n++; if(fight(k, st)) w++; }
      return {w:100 * w / n, hp:hp / n, inj:inj / n, n};
    }, [k, how, N]); await p.close(); return r; };
  const H = ['none', 'heal', 'train', 'study'], jobs = [], T = {}; for(const k of [1, 2, 3, 4]) for(const h of H) jobs.push([k, h]);
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length){ const [k, h] = jobs.shift(); (T[k] = T[k] || {})[h] = await one(k, h); } }));
  const avg = {}; H.forEach(h => { avg[h] = [1, 2, 3, 4].reduce((a, k) => a + T[k][h].w, 0) / 4; });
  const nm = ['', 'КУВАЛДА', 'БАРРАКУДА', 'ГРАНИТ', 'КОВАЧ']; let bad = 0; const best = {};
  for(const k of [1, 2, 3, 4]){ const q = T[k], o = H.slice(1).sort((a, c) => q[c].w - q[a].w); best[o[0]] = (best[o[0]] || 0) + 1;
    console.log(nm[k].padEnd(10) + ' выходит с ' + q.none.hp.toFixed(0) + ' здоровья и ' + q.none.inj.toFixed(1) + ' травмы · ничего ' + q.none.w.toFixed(0) + '% · лечиться ' + q.heal.w.toFixed(0) + '% · удар ' + q.train.w.toFixed(0) + '% · изучать ' + q.study.w.toFixed(0) + '%'); }
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  console.log('в среднем: ничего ' + avg.none.toFixed(1) + ' · лечиться ' + avg.heal.toFixed(1) + ' · удар ' + avg.train.toFixed(1) + ' · изучать ' + avg.study.toFixed(1));
  say(avg.heal - avg.none >= HURT, 'здоровье и травмы стоят ' + (avg.heal - avg.none).toFixed(1) + ' пункта (порог ' + HURT + ')');
  for(const h of ['heal', 'train', 'study']) say(avg[h] - avg.none >= GAIN, h + ' поднимает шансы на ' + (avg[h] - avg.none).toFixed(1) + ' (порог ' + GAIN + ')');
  const o = [avg.heal, avg.train, avg.study].sort((a, c) => c - a); say(o[0] - o[1] <= DOMIN, 'лучший выбор впереди второго на ' + (o[0] - o[1]).toFixed(1) + ' (порог ' + DOMIN + ')');
  say(Object.keys(best).length > 1, 'лучший выбор у разных соперников разный: ' + JSON.stringify(best)); say(!errs.length, 'ошибок нет ' + (errs[0] || ''));
  await b.close(); console.log(bad ? '✖ выбор между боями: провалов ' + bad : '✔ выбор между боями: каждый чего-то стоит'); process.exit(bad ? 1 : 0);
})();
