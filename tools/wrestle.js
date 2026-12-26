// Борьба в ММА. Обещано: трудный соперник борется, и борется по-своему — борец
// переводит, грэпплер душит, ударник держит стойку; проход ныряет под удар, а
// апперкот его ловит. До правки трудный шёл в ноги в 0.9 % ходов, сдачей
// кончались 0–3 % его боёв, маунта и спины почти не было.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  ground:{all:40, wrestler:55, grap:45}, stay:40,   // % боёв, дошедших до партера: все школы, борец, грэпплер; ударник не больше
  sub:{all:[6, 22], grap:14},                       // % боёв, законченных сдачей
  dom:12,                                           // % боёв борца, где он взял маунт или спину
  stand:[40, 75],                                   // % разменов в стойке: не сплошная возня и не один бокс
  spam:50,                                          // % боёв, больше не выиграть одними проходами в ноги
  under:.5, upper:.8,                               // какая доля удара доходит до прошедшего под ним; шанс прохода под апперкот к шансу под хук
};
const N = +process.env.N || 220;
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE);
    await p.evaluate(() => { window.mk = s => () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }); return p; };
  const run = async (lv, a, how) => { const p = await open(); const r = await p.evaluate(([lv, a, how, N]) => { Math.random = mk(5150 + a); const R = mk(31 + a), o = {n:0, ground:0, sub:0, dom:0, stand:0, all:0, win:0, shot:0};
      const any = () => { const L = legal(0), id = L[Math.floor(R() * L.length)]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      for(let n = 0; n < N; n++){ careerOn = false; game = 'mma'; mode = 'cpu'; setBotLevel(lv); pick = ['allrnd', ARCH[a].id]; newFight(); let gr = 0, dm = 0;
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChooseMMA(); if(!choices[0]) choices[0] = how && legal(0).includes(how) ? {id:how} : any();
          o.all++; if(GR.pos === 'stand') o.stand++; if(choices[1].id === 'shoot') o.shot++; resolveRound(); if(GR.pos !== 'stand' && GR.pos !== 'clinch') gr = 1; if(GR.top === 1 && (GR.pos === 'mount' || GR.pos === 'back')) dm = 1; }
        o.n++; o.ground += gr; o.dom += dm; if(lastRec.tap >= 0) o.sub++; if(F[1].ko || !F[0].ko && F[0].hp > F[1].hp) o.win++; }
      const pc = (x, y) => 100 * x / y; return {id:ARCH[a].id, ground:pc(o.ground, o.n), sub:pc(o.sub, o.n), dom:pc(o.dom, o.n), stand:pc(o.stand, o.all), win:pc(o.win, o.n), shot:pc(o.shot, o.all)}; }, [lv, a, how, N]); await p.close(); return r; };
  const jobs = [], H = [], M = [], W = {}; for(let a = 0; a < 5; a++){ jobs.push(async () => { H[a] = await run('hard', a, ''); }); jobs.push(async () => { M[a] = await run('mid', a, ''); }); }
  for(const lv of ['easy', 'mid', 'hard']) jobs.push(async () => { W[lv] = (await run(lv, 3, 'shoot')).win; });
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length) await jobs.shift()(); }));
  const av = (Q, k) => Q.reduce((s, q) => s + q[k], 0) / Q.length, of = id => H.find(q => q.id === id), f = v => v.toFixed(0);
  H.forEach(q => console.log('  ' + q.id.padEnd(9) + 'партер в ' + f(q.ground) + '% боёв, сдача ' + f(q.sub) + '%, маунт и спина ' + f(q.dom) + '%, стойка ' + f(q.stand) + '% разменов, проходы ' + q.shot.toFixed(1) + '% ходов'));
  say(av(H, 'ground') >= T.ground.all && of('wrestler').ground >= T.ground.wrestler && of('grap').ground >= T.ground.grap && of('striker').ground <= T.stay, 'трудный борется по школе: все ' + f(av(H, 'ground')) + '% (≥ ' + T.ground.all + '), борец ' + f(of('wrestler').ground) + ' (≥ ' + T.ground.wrestler + '), грэпплер ' + f(of('grap').ground) + ' (≥ ' + T.ground.grap + '), ударник ' + f(of('striker').ground) + ' (≤ ' + T.stay + ')');
  say(av(M, 'ground') >= T.ground.all, 'средний тоже: ' + f(av(M, 'ground')) + '%');
  say(av(H, 'sub') >= T.sub.all[0] && av(H, 'sub') <= T.sub.all[1] && of('grap').sub >= T.sub.grap, 'сдачей кончаются ' + av(H, 'sub').toFixed(1) + '% боёв (' + T.sub.all.join('–') + '), у грэпплера ' + f(of('grap').sub) + '% (≥ ' + T.sub.grap + ')');
  say(of('wrestler').dom >= T.dom, 'борец берёт маунт или спину в ' + f(of('wrestler').dom) + '% боёв (≥ ' + T.dom + ')');
  say(av(H, 'stand') >= T.stand[0] && av(H, 'stand') <= T.stand[1], 'в стойке ' + f(av(H, 'stand')) + '% разменов (' + T.stand.join('–') + ')');
  say(['easy', 'mid', 'hard'].every(l => W[l] <= T.spam), 'одни проходы в ноги берут ' + ['easy', 'mid', 'hard'].map(l => f(W[l])).join(' / ') + '% (порог ' + T.spam + ')');
  const p = await open(), q = await p.evaluate(() => { game = 'mma'; mode = 'pvp'; const go = (id, seeds) => { let ok = 0, d = 0, full = 0, un = 0; for(let s = 0; s < seeds; s++){ newFight(); rngS = fightSeed = s * 7919 + 3; choices = [{id:'shoot'}, {id, lvl:'head'}]; resolveRound(); const o = lastRec.out[1]; if(GR.pos === 'guard'){ ok++; d += o.dmg; if(o.under) un++; } else full = Math.max(full, o.dmg); } return {p:ok / seeds, d:d / Math.max(1, ok), full, un:un === ok}; }; return {hook:go('hook', 400), up:go('uppercut', 400)}; }); await p.close();
  say(q.hook.d / q.hook.full <= T.under && q.hook.un, 'прошёл под хук: доходит ' + q.hook.d.toFixed(0) + ' из ' + q.hook.full + ' (порог ' + T.under + ')'); say(q.up.p / q.hook.p <= T.upper && q.up.d / q.up.full > .9, 'апперкот ловит: проход удаётся ' + f(100 * q.up.p) + '% против ' + f(100 * q.hook.p) + '% под хук, и урон приходит целиком');
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ борьба: провалов ' + bad : '✔ борьба: школы разные, партер живой, проход работает как проход'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
