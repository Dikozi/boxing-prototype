// Канаты: удачная защита и отступление двигают бойцов по рингу. Обещано: пустых
// разменов (ничего не изменилось, кроме выносливости) почти нет, у канатов бывают,
// но не живут там, отступать бесконечно нельзя, а старые ссылки на бой целы.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  dead:10,                 // % пустых разменов, не больше (было 14–26)
  rope:[8, 35],            // % разменов стойки, начатых у канатов
  out:[1.2, 3.5],          // сколько разменов в среднем держат у канатов
  fair:[42, 58],           // одинаковые боты: % побед каждого угла
  cost:[3, 25],            // на столько пунктов реже выигрывает тот, кого первым прижали
  hold:45,                 // % боёв, больше не выиграть одним шагом назад и прямым
  slip:1.5, time:.45,      // стопа, которая стоит, едет по настилу не дальше (сцена в ед.); сколько секунд в среднем добавляет переход
};
/* Бои, записанные до канатов: по ссылке они обязаны кончиться так же. */
const OLD = [
  ['KL4.kp.allrnd.allrnd.nvimfb.08-09-03h09-04h02b05-00b0a-1e-09-09-09-07-00h09-02h07-08-1e-02h09-00h09-08-07-.705805', '[38,14,0,97,false,false,13]'],
  ['KL4.kp.allrnd.allrnd.t0tex4.03h08-04h09-09-03b1f-04b02b09-02b09-01b1f-02h02h03b05-04b0a-09-08-05-05-0a-0a-.960c65', '[12,20,24,22,false,false,13]'],
  ['KL4.mp.allrnd.allrnd.449kb3.1db00h05-01h0c-05-0f-0i-0b-02b0n-0t-1a-1b-0o-0q-05-09-0a-09-00h06-09-07-00h09-', '[28,16,28,69,false,false,13]'],
  ['KL4.mp.allrnd.allrnd.946i3w.1db05-0b-0a-01b0c-0h-0h-0f-0e-0g-0e-0w-0r-0x-0r-10-0r-0y-11-0t-0k-', '[0,4,10,33,true,false,11]']];
const N = +process.env.N || 400;
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async () => { const p = await (await b.newContext({viewport:{width:393, height:660}})).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    await p.evaluate(() => {
      window.mk = s => () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      window.swap = () => { F.reverse(); if(GR.top >= 0) GR.top = 1 - GR.top; GR.turned.reverse(); if(GR.sub) GR.sub.by = 1 - GR.sub.by; bouts.forEach(r => r.choices.reverse()); if(typeof RG !== 'undefined') RG = -RG || 0; };
      window.bot = () => game === 'mma' ? botChooseMMA() : botChoose();
      window.state = () => JSON.stringify([F.map(f => [f.hp, !!f.ctr, f.winded, f.rocked, f.pending, f.kd | 0]), GR.pos, GR.top, GR.ctrl, GR.sub, GR.turned, typeof RG === 'undefined' ? 0 : RG]);
      /* Один бой. pick(i) — ход игрока слева или null: тогда за него играет тот же бот. */
      window.bout = (g, lv, pick, see) => { careerOn = false; game = g; mode = 'cpu'; setBotLevel(lv); newFight(); let mem = [null, null];
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ const P = [F[0].pending, F[1].pending]; let a, c;
          if(!P[1]){ choices = [P[0] || null, null]; c = bot(); } else c = P[1];
          if(P[0]) a = P[0]; else if(pick) a = pick(round - 1); else { const k = [hardLast, botLastKey]; swap(); choices = [P[1] || null, null]; hardLast = mem[0]; botLastKey = mem[1]; a = bot(); mem = [hardLast, botLastKey]; swap(); hardLast = k[0]; botLastKey = k[1]; }
          choices = [a, c]; const s0 = see ? state() : ''; resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] ? riseAny() : 0, lastRec.fell[1] ? riseAny() : 0]); if(see) see(s0, state(), lastRec); }
        return F[0].ko || F[0].hp <= 0 ? (F[1].ko || F[1].hp <= 0 ? .5 : 0) : F[1].ko || F[1].hp <= 0 ? 1 : F[0].hp > F[1].hp ? 1 : F[0].hp < F[1].hp ? 0 : .5; };
      window.riseAny = () => Math.random() < .5 ? 6 : 0;
      window.anyMove = R => { const L = legal(0), id = L[Math.floor(R() * L.length)]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
    }); return p; };
  const flow = async (g, lv, pl) => { const p = await open(); const r = await p.evaluate(([g, lv, pl, N]) => { Math.random = mk(4242); const R = mk(99); let dead = 0, all = 0, st = 0, rope = 0, runs = 0, win = 0, moves = 0, first = [0, 0]; const why = {};
      for(let n = 0; n < N; n++){ let was = 0, one = 0; const w = bout(g, lv, pl === 'rnd' ? () => anyMove(R) : null, (a, c, rec) => { all++; if(a === c){ dead++; const k = rec.choices.map(q => q.id).sort().join('+'); why[k] = (why[k] || 0) + 1; }
            const q = rec.before.rg | 0; if((rec.rg | 0) !== q) moves++; if(!rec.mma || rec.before.pos === 'stand'){ st++; if(Math.abs(q) === 2){ rope++; if(was !== q) runs++; } } was = q; if(!one && Math.abs(q) === 2) one = q < 0 ? 1 : 2; });
        win += w; if(one){ first[1]++; first[0] += one === 1 ? w : 1 - w; } }
      return {moves:100 * moves / all, dead:100 * dead / all, rope:100 * rope / st, run:rope / Math.max(1, runs), win:100 * win / N, first:100 * first[0] / Math.max(1, first[1]), nf:first[1], why:Object.keys(why).sort((x, y) => why[y] - why[x]).slice(0, 4).map(k => k + ' ' + (100 * why[k] / all).toFixed(1)).join(', ')}; }, [g, lv, pl, N]); await p.close(); return r; };
  const turtle = async lv => { const p = await open(); const r = await p.evaluate(([lv, N]) => { Math.random = mk(77); let w = 0; for(let n = 0; n < N; n++) w += bout('klinch', lv, k => legal(0).includes('step') && k % 2 === 0 ? {id:'step'} : {id:'jab', lvl:'head'}); return 100 * w / N; }, [lv, N]); await p.close(); return r; };
  const jobs = [], res = {}; for(const g of ['klinch', 'mma']) for(const pl of ['rnd', 'mir']) for(const lv of ['easy', 'mid', 'hard']) jobs.push(async () => { res[g + ' ' + lv + '/' + pl] = await flow(g, lv, pl); });
  for(const lv of ['easy', 'mid', 'hard']) jobs.push(async () => { res['turtle ' + lv] = await turtle(lv); });
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length) await jobs.shift()(); }));
  for(const g of ['klinch', 'mma']) for(const lv of ['easy', 'mid', 'hard']) for(const pl of ['rnd', 'mir']){ const r = res[g + ' ' + lv + '/' + pl], mir = pl === 'mir';
    say(r.dead <= T.dead, g + ' ' + lv + '/' + (mir ? 'бот' : 'наугад') + ': пустых ' + r.dead.toFixed(1) + '% (порог ' + T.dead + ')' + (r.why ? ' · ' + r.why : ''));
    if(mir) say(r.rope >= T.rope[0] && r.rope <= T.rope[1] && r.run >= T.out[0] && r.run <= T.out[1], '   у канатов ' + r.rope.toFixed(1) + '% разменов (' + T.rope.join('–') + '), подряд ' + r.run.toFixed(2) + ' (' + T.out.join('–') + ')');
    if(mir) say(r.win >= T.fair[0] && r.win <= T.fair[1], '   углы равны: синий берёт ' + r.win.toFixed(0) + '%');
    if(mir && g === 'klinch') say(50 - r.first >= T.cost[0] && 50 - r.first <= T.cost[1], '   прижатый первым выигрывает ' + r.first.toFixed(0) + '% (' + r.nf + ' боёв)'); }
  say(['easy', 'mid', 'hard'].every(l => res['turtle ' + l] <= T.hold), 'отступать и бить прямым: ' + ['easy', 'mid', 'hard'].map(l => l + ' ' + res['turtle ' + l].toFixed(0) + '%').join(', ') + ' (порог ' + T.hold + ')');
  const sc = await (async () => { const p = await open(); const r = await p.evaluate(OLD => { const o = {}, H = (id, l) => l ? {id, lvl:l} : {id}; introStart = (r, th) => th(); drawStage = () => {}; let now = 5e6; const st = () => { now += 16.667; frame(now); };
      o.old = OLD.map(q => loadCode(q[0]) && JSON.stringify([F[0].hp, F[1].hp, F[0].st, F[1].st, F[0].ko, F[1].ko, bouts.length]) === q[1]);
      const go = (g, L, from) => { game = g; mode = 'pvp'; newFight(); if(from) RG = from; resetRing(); phase = 'reveal'; revealDone = false; let slip = 0, ext = 0; const ends = [];
        for(let i = 0; i < 40; i++) st();
        L.forEach((c, n) => { round = n + 1; choices = c; resolveRound(); let d = 0, q = 0, plant = {}; playRound(lastRec, () => { d = 1; }); while(!d && q++ < 1500){ st(); if(seq && seq.walk && RW.t < 1){ ext++; for(let i = 0; i < 2; i++) for(let k = 0; k < 2; k++){ const f = B[i].J.legs[k].foot, w = f.x - RW.x, id = i + '' + k; if(FLOOR - f.y < .25){ if(plant[id] == null) plant[id] = w; slip = Math.max(slip, Math.abs(w - plant[id])); } else plant[id] = null; } } } for(let i = 0; i < 12; i++) st(); ends.push(Math.abs(RW.x + RG * RING_W) < .01); });
        return {slip, ext:ext * 16.667 / 1000, ends:ends.every(Boolean)}; };
      const J = H('jab', 'head'), S = H('step'), A = go('klinch', [[S, J], [S, H('hook', 'head')]]); o.rg2 = RG === -2; o.slip = A.slip; o.one = A.ext / 2; o.ends = A.ends;
      active = 0; phase = 'choose'; render(); const txt = document.getElementById('panel').textContent, bt = [...document.querySelectorAll('#panel [data-act="step"], #panel button')].find(e => /Шаг назад/.test(e.textContent)); o.btn = !!bt && (bt.disabled || /off|dis/.test(bt.className)) && /канат/.test(bt.textContent); o.say = /Ты у канатов/.test(txt); o.legal = !legal(0).includes('step') && legal(1).includes('step'); active = 1; render(); o.sayOp = /у канатов: не отступит/.test(document.getElementById('panel').textContent); phase = 'reveal';
      round = 3; choices = [H('slip'), H('hook', 'head')]; resolveRound(); o.turn = RG === 0 && F[0].ctr; phase = 'over'; const rec = bouts[1]; sceneBefore(rec); o.back = RW.x === RING_W; snapEnd(rec); o.snap = RW.x === RING_W * 2;
      const M = go('mma', [[J, S], [J, S]]); o.mma = RG === 2 && M.ends; o.slip = Math.max(o.slip, M.slip); game = 'mma'; const ch = []; for(const e of [0, 2]){ let n = 0; for(let q = 0; q < 400; q++){ newFight(); rngS = q * 7919 + 1; RG = e; choices = [H('shoot'), H('block')]; resolveRound(); n += GR.pos !== 'stand'; } ch.push(n / 4); } o.shoot = ch;
      const c5 = (() => { game = 'klinch'; newFight(); [[S, J], [S, J], [H('bblock'), H('hook', 'body')], [J, S]].forEach((c, i) => { round = i + 1; choices = c; resolveRound(); }); const a = JSON.stringify([RG, F[0].hp, F[1].hp, F[0].st]); const c = codeOf(); newFight(); loadCode(c); return a === JSON.stringify([RG, F[0].hp, F[1].hp, F[0].st]); })(); o.code = c5; return o; }, OLD); await p.close(); return r; })();
  say(sc.old.every(Boolean), 'бои по прежним правилам целы: ' + sc.old.filter(Boolean).length + ' из ' + OLD.length + ', новый по ссылке тот же: ' + sc.code);
  say(sc.slip <= T.slip, 'стоящая стопа едет по настилу на ' + sc.slip.toFixed(2) + ' (порог ' + T.slip + ')'); say(sc.ends && sc.back && sc.snap && sc.code, 'ринг стоит там, где идёт бой: после размена, в повторе, при пропуске');
  const share = ['klinch mid/mir', 'klinch hard/mir'].map(k => res[k].moves), add = Math.max(...share) / 100 * sc.one; say(add <= T.time, 'переход добавляет размену в среднем ' + add.toFixed(2) + ' с (порог ' + T.time + '): сам ' + sc.one.toFixed(2) + ' с, в ' + share.map(x => x.toFixed(0)).join('/') + '% разменов');
  for(const k of ['rg2', 'btn', 'say', 'sayOp', 'legal', 'turn', 'mma']) if(!sc[k]) say(false, 'сцена и экран: ' + k); say(sc.shoot[1] - sc.shoot[0] >= 5, 'проход в ноги у канатов: ' + sc.shoot.join(' → ') + '%');
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ канаты: провалов ' + bad : '✔ канаты: защита двигает бой, отступать без конца нельзя'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
