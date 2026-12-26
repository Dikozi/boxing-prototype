// Контратака и отдача в руку. Правило: кто и когда её получает, на сколько
// хватает, что она меняет. Смысл: угадывать защиту выгодно, закрываться вслепую — нет.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = { read:5, blind:0 };     // читающий соперника с защитой против него же без защиты, пунктов; слепая защита не выгоднее атаки
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async init => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push('' + e)); if(init) await p.addInitScript(init); await p.goto(FILE); return p; };
  const rules = (async () => { const p = await open(() => { window.requestAnimationFrame = () => 0; window.__v = []; navigator.vibrate = x => { __v.push(x); return true; }; });
    const r = await p.evaluate(() => { const bad = [], ok = (n, c, x) => { if(!c) bad.push(n + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
      const start = g => { careerOn = false; game = g || 'klinch'; mode = 'pvp'; newFight(); rngS = 7; round = 1; };
      const go = (a, c) => { choices = [a, c]; resolveRound(); round++; return lastRec; };
      const J = (id, lvl) => ({id, lvl:lvl || 'head'}), D = id => ({id});
      const earn = [['block', J('uppercut'), 1], ['block', J('jab'), 1], ['block', J('hook'), 1], ['block', J('kick'), 1], ['block', J('jab', 'body'), 0], ['bblock', J('kick', 'body'), 1], ['bblock', J('jab'), 0],
        ['slip', J('jab'), 1], ['slip', J('kick'), 1], ['slip', J('uppercut'), 0], ['slip', J('hook', 'body'), 0], ['step', J('jab'), 0], ['block', D('step'), 0], ['block', D('cross'), 0], ['slip', D('block'), 0]];
      for(const [d, a, want] of earn) for(const i of [0, 1]){ start(); const r = i ? go(a, D(d)) : go(D(d), a); ok('за ' + d + ' против ' + a.id + '/' + (a.lvl || '') + ' угол ' + i, F[i].ctr === !!want && !F[1 - i].ctr && r.ctr[i] === !!want, F[i].ctr); }
      start(); go(D('slip'), J('jab')); let r = go(J('hook'), J('jab')); const base = (() => { start(); return go(J('hook'), J('jab')); })();
      ok('контратака сильнее в 1.5', r.out[0].dmg === Math.round(base.out[0].dmg * CTR_MUL) && r.out[0].ctr, [r.out[0].dmg, base.out[0].dmg]); ok('ответный сбит', r.out[1].dmg === Math.round(base.out[1].dmg * CTR_STOP) && r.out[1].late, [r.out[1].dmg, base.out[1].dmg]);
      start(); go(D('slip'), J('jab')); go(D('step'), D('step')); ok('держится один размен', !F[0].ctr); r = go(J('hook'), J('jab')); ok('через размен уже обычный удар', r.out[0].dmg === base.out[0].dmg, r.out[0].dmg);
      start(); go(D('slip'), J('jab')); go(D('cross'), D('step')); r = go(F[0].pending, D('step')); ok('замах её тратит', !r.out[0].ctr);
      start(); go(D('slip'), J('jab')); r = go(J('uppercut'), D('slip')); start(); const u = go(J('uppercut'), D('slip')); ok('с нырком навстречу не выше ×2', r.out[0].dmg <= Math.round(ACT.uppercut.dmg * 2) && r.out[0].dmg > u.out[0].dmg, [r.out[0].dmg, u.out[0].dmg]);
      start('mma'); r = go(D('slip'), J('jab')); ok('в ММА за нырок тоже', F[0].ctr && r.ctr[0] && !F[1].ctr); r = go(J('hook'), J('jab')); ok('в ММА она бьёт и сбивает', r.out[0].ctr && r.out[1].late, [r.out[0].dmg, r.out[1].dmg]);
      start('mma'); go(D('sprawl'), D('shoot')); ok('в ММА за спраул по проходу', F[0].ctr); start('mma'); ruleV = 3; go(D('slip'), J('jab')); ok('в ММА по правилам KL3 её нет', !F[0].ctr);
      const rec = lastRec; start(); go(D('slip'), J('jab')); go(J('hook'), J('jab')); go(D('block'), J('uppercut')); const hp = [F[0].hp, F[1].hp], code = codeOf(); 
      ok('код боя новой версии', /^KL5\./.test(code), code.slice(0, 4)); newFight(); ok('код читается', loadCode(code)); ok('бой по коду тот же', F[0].hp === hp[0] && F[1].hp === hp[1] && F[0].ctr, [F[0].hp, F[1].hp, hp]);
      ok('старый код не играется', !loadCode(code.replace('KL5', 'KL2')));
      // отдача в руку: рисунок растёт с силой удара, перелом двойной, в повторе молчит, выключатель слушается
      const sum = q => q.reduce((a, c, i) => a + (i % 2 ? 0 : c), 0), hit = (id, dmg, x) => sum(hapOf({choices:[{id, lvl:'head'}, {id:'step'}], out:[Object.assign({type:'atk', dmg, mult:1}, x || {}), {type:'def'}], ko:[0, 0]}));
      const row = [hit('jab', 20), hit('hook', 26), hit('uppercut', 32), hit('crossLand', 50), hit('spinLand', 58)]; ok('рисунок растёт с силой', row.every((v, i) => !i || v > row[i - 1]), row); ok('перелом заметнее любого удара', sum(HAP.broke) > row[4] && HAP.broke.length > 2);
      phase = 'reveal'; __v.length = 0; buzz(10); ok('дрожит', __v.length === 1); phase = 'replay'; buzz(10); ok('в повторе молчит', __v.length === 1); phase = 'reveal'; hapOn = false; buzz(10); ok('выключатель', __v.length === 1);
      return {bad, row}; }); await p.close(); return r; })();
  const live = (async () => { const p = await open(() => { Object.defineProperty(navigator, 'vibrate', {value:undefined}); });      // айфон: вибрации нет
    const r = await p.evaluate(async () => { const bad = []; introStart = (r, th) => th(); careerOn = false; game = 'klinch'; mode = 'pvp'; newFight(); resetRing(); active = 0; phase = 'choose'; render(); const say = []; const op = popAt; popAt = function(x, y, t){ say.push(t); return op.apply(this, arguments); };
      let now = 1e6; const run = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } }; window.requestAnimationFrame = () => 0; await new Promise(q => setTimeout(q, 120)); const tag = i => TAG[i].style.display !== 'none' ? TAG[i].textContent : '';
      const play = async (a, c) => { choices = [a, c]; nextChooser(0); await new Promise(q => setTimeout(q, 420)); let n = 0; while(!(revealDone && !animating) && n++ < 900) run(1); };
      await play({id:'slip'}, {id:'jab', lvl:'head'}); run(5); if(!/КОНТРАТАКА/.test(tag(0))) bad.push('после нырка над бойцом нет метки: ' + tag(0)); if(tag(1)) bad.push('лишняя метка');
      round++; phase = 'choose'; active = 0; choices = [null, null]; render(); const t = document.getElementById('panel').textContent; if(!/КОНТРАТАКА/.test(t) || !/↯ 39/.test(t)) bad.push('на экране выбора нет карточки или цифр'); if(!/ВИБРАЦИЯ/.test(t) === false) bad.push('лишний выключатель');
      say.length = 0; await play({id:'hook', lvl:'head'}, {id:'jab', lvl:'head'}); run(5); if(!say.some(x => /↯/.test(x))) bad.push('удар не подписан: ' + say.join()); if(tag(0)) bad.push('метка осталась'); if(!/контратака/.test(document.getElementById('log').textContent)) bad.push('в журнале нет');
      phase = 'start'; render(); if(/ВИБРАЦИЯ/.test(document.getElementById('panel').textContent)) bad.push('выключатель вибрации там, где её нет'); return bad; }); await p.close(); return r; })();
  const worth = async acc => { const p = await open(() => { window.requestAnimationFrame = () => 0; }); const r = await p.evaluate(acc => { let s = 4242; const R = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const D = ['block', 'bblock', 'slip', 'step'], A = ['jab', 'uppercut', 'hook', 'kick', 'spin', 'cross'];
      const rnd = (i, p) => { if(F[i].pending) return F[i].pending; const L = legal(i), G = (R() < p ? D : A).filter(x => L.includes(x)), id = G.length ? G[R() * G.length | 0] : 'jab'; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const right = o => ACT[o.id].kind !== 'attack' || o.id === 'cross' || o.id === 'spin' ? {id:'jab', lvl:'head'} : o.id === 'crossLand' ? {id:'block'} : (o.lvl || 'head') === 'body' ? {id:'bblock'} : {id:o.id === 'uppercut' ? 'block' : 'slip'};
      const out = []; for(const pp of [0, .3, .45]){ let w = 0; const N = 1500; for(let n = 0; n < N; n++){ careerOn = false; game = 'klinch'; mode = 'pvp'; newFight(); rngS = (R() * 1e9) | 0; for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ const o = rnd(1, .2); let m; if(F[0].pending) m = F[0].pending; else if(F[0].ctr){ m = rnd(0, 0); if(m.id === 'cross' || m.id === 'spin') m = {id:'hook', lvl:'head'}; } else if(R() < pp){ m = R() < acc ? right(o) : rnd(0, 1); if(!legal(0).includes(m.id)) m = rnd(0, 1); } else m = rnd(0, 0); choices = [m, o]; resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [0, 1].map(k => lastRec.fell[k] && R() < (lastRec.kdN[k] === 1 ? .7 : .45) ? 6 : 0)); } w += F[0].ko !== F[1].ko ? (F[1].ko ? 1 : 0) : F[0].hp === F[1].hp ? .5 : F[0].hp > F[1].hp ? 1 : 0; } out.push(+(w / N * 100).toFixed(1)); } return out; }, acc); await p.close(); return r; };
  const [ru, li, rd, bl] = await Promise.all([rules, live, worth(.6), worth(0)]), bad = ru.bad.concat(li);
  console.log('доля защиты 0 / .3 / .45 — угадывает 6 из 10: ' + rd.join(' / ') + '% побед · вслепую: ' + bl.join(' / ') + '%'); console.log('отдача в руку, мс: прямой, хук, апперкот, кросс, с разворота: ' + ru.row.join(', '));
  if(rd[2] - rd[0] < T.read) bad.push('угадывать защиту невыгодно: +' + (rd[2] - rd[0]).toFixed(1)); if(bl[2] - bl[0] > T.blind) bad.push('выгодно закрываться вслепую');
  bad.forEach(x => console.log('! ' + x)); console.log(bad.length || errs.length ? '✖ контратака: отклонений ' + bad.length : '✔ контратака: даётся за угаданную защиту, держится размен, слепая защита не выгодна', ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
