// Карьера в ММА: пять соперников с разными школами. Описание и слабое место —
// правда, лестница растёт, пройти её можно любым бойцом, а боксёрская карьера и
// её сохранение живут отдельно. Пороги написаны ДО подбора чисел.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  apart:.22,        // насколько различаются почерки любых двух соперников (доля ходов)
  weak:9, own:4,    // знающий слабое место берёт больше случайного на столько пунктов; и этот же ключ на остальных соперниках в среднем даёт меньше на столько:
                    // апперкот хорош против всех, поэтому «ключ лучше чужих ключей» о самом сопернике ничего не говорит. Чемпиона, как и в боксе, сравниваем с повтором одного удара
  drop:15, up:4,    // случайный игрок против последнего выигрывает реже, чем против первого; и ни один следующий не легче прошлого заметно
  arch:22,          // разброс побед по выбранному бойцу (лучший минус худший, в среднем по лестнице)
  title:[6, 45],    // % побед случайного игрока в защитах: не стена и не прогулка
};
const N = +process.env.N || 340;
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async vp => { const p = await (await b.newContext(vp ? {viewport:vp} : {})).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); return p; };
  /* Половину ходов игрок делает наугад: подсказка помогает, а не играет за него.
     Чемпион читает последние ходы, и там стойка вся по ключу: со случайной половиной повтора нет, читать нечего. */
  const lib = () => { window.mk = s => () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
    window.sim = (k, how, arch, N, def) => { setTrack('mma'); Math.random = mk(900 + k); const R = mk(77);
      const any = () => { const L = legal(0), id = L[R() * L.length | 0]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const one = (...a) => { for(const q of a){ const [id, l] = q.split('/'); if(legal(0).includes(id)) return ACT[id].level ? {id, lvl:l || 'head'} : {id}; } return any(); };
      const top = () => one('cinch', 'rnc', 'armbar', 'takeback', 'tomount', 'pass', 'gpunch'), up = () => one('escape', 'standup', 'shed', 'toguard', 'sweep'), G = () => GR.top === 0 ? top() : up();
      let zz = 0; const hit = () => one(R() < .5 ? 'hook/head' : 'uppercut/head');
      const KEY = [
        () => GR.pos === 'stand' ? one('jab/head') : GR.pos === 'clinch' ? one('breakout') : G(),
        () => GR.pos === 'stand' ? one('shoot') : GR.pos === 'clinch' ? one('throw') : G(),
        () => GR.pos === 'stand' ? (F[0].ctr ? hit() : one(R() < .5 ? 'sprawl' : 'uppercut/head')) : GR.pos === 'clinch' ? one('breakout') : G(),
        () => GR.pos === 'stand' ? one('uppercut/head') : GR.pos === 'clinch' ? any() : GR.top === 0 ? any() : one('escape', 'gblock', 'neckdef'),
        () => GR.pos === 'stand' ? one(['hook/head', 'uppercut/head', 'jab/head'][zz++ % 3]) : any(),
        () => GR.pos === 'stand' ? one('hook/head') : any()
      ];
      const o = {w:0, D:{}, tot:0, stand:0, kick:0, shoot:0, all:0, cl:0, sub:0, lost:0, gr:0, len:0};
      for(let n = 0; n < N; n++){ careerOn = true; careerFoe = k; careerDef = def ? titleFoe({stage:5, tf:n, sd:0, def:def - 1, dk:0, seen:0}) : null; if(careerDef) careerFoe = careerDef.k; game = 'mma'; mode = 'cpu'; botLevel = vsNow().lvl; pick = [arch, CAREER[careerFoe].arch]; newFight(); F[1].tr = careerDef ? careerDef.tr : null; let g = 0;
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = botChooseMMA(); const his = choices[1]; o.len++;
          if(!F[1].pending){ const q = his.id + (his.lvl ? '/' + his.lvl : ''); o.D[q] = (o.D[q] || 0) + 1; o.tot++; o.all++; if(GR.pos === 'stand'){ o.stand++; if(/kick|spin/.test(his.id)) o.kick++; if(his.id === 'shoot') o.shoot++; } }
          if(GR.pos === 'clinch') o.cl++; if(!choices[0]) choices[0] = how >= 0 && (how > 3 || R() < .5) ? KEY[how]() : any(); resolveRound(); if(GR.pos !== 'stand' && GR.pos !== 'clinch') g = 1; }
        const w = F[0].ko !== F[1].ko ? (F[1].ko ? 1 : 0) : F[0].hp === F[1].hp ? .5 : F[0].hp > F[1].hp ? 1 : 0; o.w += w; o.gr += g; if(w === 0){ o.lost++; if(lastRec.tap === 0) o.sub++; } }
      for(const q in o.D) o.D[q] /= o.tot; o.w = 100 * o.w / N; careerOn = false; careerDef = null; return o; }; };
  const run = async a => { const p = await open(); await p.evaluate(lib); const r = await p.evaluate(a => sim(...a), a); await p.close(); return r; };
  const names = await (async () => { const p = await open(), r = await p.evaluate(() => { setTrack('mma'); return CAREER.map(c => [c.n, c.arch, c.lvl]); }); await p.close(); return r; })();
  const base = [], keys = names.map(() => []), arch = {}, jobs = [], tit = [], rep = {}, A = ['striker', 'wrestler', 'grap', 'tank'];
  names.forEach((_, k) => { jobs.push(async () => { base[k] = await run([k, -1, 'allrnd', N * 2]); }); names.forEach((_, h) => jobs.push(async () => { keys[k][h] = (await run([k, h, 'allrnd', N])).w; }));
    A.forEach(a => jobs.push(async () => { (arch[a] = arch[a] || [])[k] = (await run([k, -1, a, N / 2 | 0])).w; })); });
  jobs.push(async () => { rep.w = (await run([4, 5, 'allrnd', N])).w; });
  [1, 8].forEach((d, i) => jobs.push(async () => { tit[i] = (await run([0, -1, 'allrnd', N, d])).w; }));
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length) await jobs.shift()(); }));
  const f = v => v.toFixed(0), av = L => L.reduce((s, v) => s + v, 0) / L.length;
  names.forEach((q, k) => { const top = Object.entries(base[k].D).sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => x[0] + ' ' + f(x[1] * 100)).join(', '), oth = keys[k].filter((_, h) => h !== k), B = base[k];
    console.log('  ' + q[0].padEnd(10) + q[1].padEnd(9) + 'случайный ' + f(B.w) + '%, ключ ' + f(keys[k][k]) + '%, чужие ' + oth.map(f).join('/') + ' · партер ' + f(100 * B.gr / (2 * N)) + '% боёв · ' + (B.len / 2 / N).toFixed(1) + ' разм. · ' + top);
    const g = keys[k][k] - B.w, el = k < 4 ? av(names.map((_, j) => j).filter(j => j !== k && j < 4).map(j => keys[j][k] - base[j].w)) : rep.w - B.w;
    say(g >= T.weak && g - el >= T.own, q[0] + ': слабое место даёт +' + f(g) + ' (≥ ' + T.weak + '), ' + (k < 4 ? 'на других тот же ключ ' : 'повтор одного удара ') + f(el) + ' (меньше на ≥ ' + T.own + ')'); });
  let near = [9, '']; for(let i = 0; i < 5; i++) for(let j = 0; j < i; j++){ let d = 0; new Set([...Object.keys(base[i].D), ...Object.keys(base[j].D)]).forEach(x => { d += Math.abs((base[i].D[x] || 0) - (base[j].D[x] || 0)) / 2; }); if(d < near[0]) near = [d, names[i][0] + '–' + names[j][0]]; }
  say(near[0] >= T.apart, 'самые похожие почерки: ' + near[1] + ' ' + near[0].toFixed(2) + ' (≥ ' + T.apart + ')');
  const [kl, v, br, ud] = base, sh = [['кикбоксёр бьёт ногами', 100 * v.kick / v.stand, 35], ['борец идёт в ноги', 100 * br.shoot / br.stand, 25], ['первый вяжет в клинче', 100 * kl.cl / kl.all, 25], ['мастер болевых побеждает сдачей', 100 * ud.sub / ud.lost, 30]];
  sh.forEach(q => say(q[1] >= q[2], q[0] + ': ' + f(q[1]) + '% (≥ ' + q[2] + ')'));
  say(base[0].w - base[4].w >= T.drop && base.every((q, k) => !k || q.w <= base[k - 1].w + T.up), 'лестница растёт: ' + base.map(q => f(q.w)).join(' → ') + '%');
  const am = Object.assign({allrnd:av(base.map(q => q.w))}, Object.fromEntries(A.map(a => [a, av(arch[a])]))), vals = Object.values(am); say(Math.max(...vals) - Math.min(...vals) <= T.arch, 'пройти можно любым бойцом: ' + Object.entries(am).map(q => q[0] + ' ' + f(q[1])).join(', ') + ' (разброс ≤ ' + T.arch + ')');
  say(tit.every(t => t >= T.title[0] && t <= T.title[1]) && tit[1] < tit[0], 'защиты пояса ММА: первая ' + f(tit[0]) + '%, восьмая ' + f(tit[1]) + '% (' + T.title.join('–') + ')');
  const ui = await (async () => { const p = await open({width:393, height:660}); const r = await p.evaluate(async () => { const o = {}, $ = s => document.querySelector(s), go = g => $('#panel [data-go="' + g + '"]').click(), wait = ms => new Promise(q => setTimeout(q, ms));
      introStart = (r, th) => th(); const LS = k => JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem('klinch.career', JSON.stringify({stage:3, hp:72, wins:3, losses:1, seen:2, kits:3, kit:1, tr:{hook:1}, inj:{shin:true, hand:[false, true]}}));       // прежнее сохранение: ни бойца, ни вкладки в нём нет
      phase = 'start'; render(); bestGuard = -1; go('career'); o.old = /НА РИНГ: ГРАНИТ/.test($('#panel').textContent) && track === 'klinch'; go('track-mma'); o.first = /НА РИНГ: ОБРУЧ/.test($('#panel').textContent) && !/Твой боец/.test($('#panel').textContent); o.keep = localStorage.getItem('klinch.track') === 'mma';
      go('career-fight'); o.pick = phase === 'pick' && !!$('#panel [data-go="career"]') && document.querySelectorAll('#panel [data-arch]').length === ARCH.length; $('#panel [data-arch="grap"]').click(); o.on = careerOn && game === 'mma' && F[0].S.id === 'grap' && F[1].S.id === 'tank' && F[1].name === 'ОБРУЧ' && hallId() === 'plant';
      const fin = win => { const l = win ? 1 : 0; F[l].hp = 1; choices = [{id:'sprawl'}, {id:'sprawl'}]; choices[1 - l] = {id:'jab', lvl:'head'}; round = 1; resolveRound(); careerScore(); phase = 'over'; render(); };
      F[0].hp = 60; F[0].inj.shin = true; fin(true); o.belt = /ЖЕЛЕЗНЫЙ ПОЯС ТВОЙ/.test($('#panel').textContent); go('career-next'); const a = LS('klinch.career.mma'); o.won = a.stage === 1 && a.arch === 'grap' && a.hp === 80 && a.inj.shin && a.camp === 1; o.apart = LS('klinch.career').stage === 3 && LS('klinch.career').hp === 72;
      go('camp-train'); o.camp = !!$('#panel [data-go="camp-shoot"]') && !!$('#panel [data-go="camp-sub"]') && !$('#panel [data-go="camp-spin"]'); go('camp-sub'); o.did = LS('klinch.career.mma').tr.sub === 1 && /приёмы — шанс \+15%/.test($('#panel').textContent) && /Твой боец: 🦾 грэпплер/.test($('#panel').textContent);
      go('career-fight'); o.once = phase !== 'pick' && F[1].name === 'ВИХРЬ' && F[0].S.id === 'grap'; fin(false); o.lost = /Слабое место/.test($('#panel').textContent) && LS('klinch.career.mma').seen === 2; go('career-next');
      const ch = (k, tr) => { let n = 0; for(let q = 0; q < 1500; q++){ mode = 'pvp'; pick = ['allrnd', 'allrnd']; game = 'mma'; newFight(); F[0].tr = tr; rngS = q * 7919 + 1; if(k === 'kimura'){ GR.pos = 'guard'; GR.top = 0; } choices = [{id:k}, {id:k === 'kimura' ? 'upkick' : 'jab', lvl:'head'}]; resolveRound(); n += k === 'kimura' ? !!(GR.sub && GR.sub.by === 0) : GR.pos === 'guard'; } return n / 15; };
      o.gain = [ch('shoot', null), ch('shoot', {shoot:2}), ch('kimura', null), ch('kimura', {sub:2})]; careerQuit(); mode = 'cpu'; newFight();
      /* раскладка: главная кнопка каждого экрана видна без прокрутки, и при высоком шрифте сервера тоже */
      o.fit = {}; const see = (n, st) => { careerSave(Object.assign(careerNew(), {arch:'wrestler', wins:4, losses:1}, st)); phase = 'career'; render(); const B = $('#panel .btn.gold') || $('#panel .btn.camp'), P = $('#panel'); P.scrollTop = 0; o.fit[n] = Math.round(innerHeight - B.getBoundingClientRect().bottom); };
      for(const tall of [0, 1]){ if(tall){ const c = document.createElement('style'); c.textContent = '#panel *{line-height:1.5 !important;letter-spacing:.4px}'; document.head.append(c); } const m = tall ? ' (высокий шрифт)' : '';
        see('лестница' + m, {stage:2, tr:{shoot:1, sub:2, hook:1}, inj:Object.assign(injNew(), {shin:true, hand:[true, true]}), did:'heal', hp:71}); see('перед боем' + m, {stage:3, hp:60, camp:1, inj:Object.assign(injNew(), {ribs:true})}); see('чемпион' + m, {stage:5, belt:1, def:4, best:6, tf:7, dk:1, seen:31, kits:5, kit:5, tr:{shoot:2, sub:1}, did:'sub'}); }
      o.title = /Сильнее на/.test($('#panel').textContent) && /К ПОЯСУ|ЗАЩИЩАТЬ ПОЯС/.test($('#panel').textContent); return o; }); await p.close(); return r; })();
  for(const [k, t] of [['keep', 'вкладка запоминается'], ['old', 'прежнее сохранение бокса открывается как было'], ['first', 'вкладка ММА начинает свою лестницу'], ['pick', 'бойца выбираешь перед первым боем'], ['on', 'бой: свой боец, школа, имя и зал соперника'], ['belt', 'победа даёт пояс'], ['won', 'здоровье, травмы и боец уходят в следующий бой'], ['apart', 'карьера бокса от этого не меняется'], ['camp', 'тренировка: проход и приёмы вместо вертушки и кросса'], ['did', 'что натренировал — написано'], ['once', 'второй раз бойца не спрашивают'], ['lost', 'поражение открывает слабое место'], ['title', 'экран чемпиона']]) if(!ui[k]) say(false, t);
  say(ui.gain[1] - ui.gain[0] >= 6 && ui.gain[3] - ui.gain[2] >= 6, 'тренировка работает: проход ' + ui.gain.slice(0, 2).map(f).join(' → ') + '%, приём ' + ui.gain.slice(2).map(f).join(' → ') + '%');
  say(Object.values(ui.fit).every(v => v >= 8), 'главная кнопка на экране, запас до низа: ' + Object.entries(ui.fit).map(q => q[0] + ' ' + q[1]).join(', '));
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ карьера ММА: провалов ' + bad : '✔ карьера ММА: пять школ, слабые места настоящие, лестница растёт'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
