// Концовка боя: второе дыхание и напряжение. Обещано: отставший отыгрывается заметно чаще,
// но ведущий остаётся фаворитом; подставляться ради него невыгодно; приходит один раз и по
// правилам; старые бои не меняются; к развязке музыка быстрее, зал громче, а исход по звуку
// не угадать раньше удара. Пороги записаны до подбора чисел.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  gain:{klinch:8, mma:5},      // на столько пунктов чаще отыгрывается отставший
  fav:42,                      // но не чаще этого: ведущий остаётся фаворитом
  share:[35, 80],              // в стольких процентах боёв он вообще есть
  wait:5,                      // подсказка «лучше отойти» — правда: ведущий, который отходит, держит победу чаще на столько
  tempo:[1.05, 1.13],          // музыка к развязке быстрее, но не мультяшно
  loud:1.4,                    // зал громче во столько раз против начала боя
  jump:3.6,                    // рывок кисти в крике, единиц за кадр 60 Гц
};
const N = +process.env.N || 1500;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = []; let bad = 0; const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async live => { const p = await (await b.newContext({viewport:{width:393, height:660}})).newPage(); p.on('pageerror', e => errs.push('' + e)); if(!live) await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); return p; };
  const come = async ([g, rv]) => { const p = await open(); const r = await p.evaluate(([g, rv, N]) => { let z = 5; const R = () => { z = (z + 0x6D2B79F5) | 0; let q = Math.imul(z ^ (z >>> 15), 1 | z); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; Math.random = R;
      const at = (i, id, lvl) => legal(i).includes(id) ? (lvl ? {id, lvl} : {id}) : null, any = i => { const L = legal(i), id = L[R() * L.length | 0]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
      const wise = i => F[1 - i].pending && R() < .8 ? at(i, 'block') || any(i) : F[i].ctr ? at(i, R() < .5 ? 'hook' : 'uppercut', R() < .7 ? 'head' : 'body') || any(i) : R() < .35 ? any(i) : at(i, ['hook', 'uppercut', 'jab', 'kick'][R() * 4 | 0], R() < .6 ? 'head' : 'body') || any(i);
      const play = (init, away) => { careerOn = false; game = g; mode = 'pvp'; newFight(); ruleV = rv; if(init) init(); let low = -1, L = -1; const got = [0, 0];
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [0, 1].map(i => F[i].pending || (away && L === i && F[1 - i].wind > 0 && R() < .7 && at(i, 'step')) || wise(i)); resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [0, 1].map(i => lastRec.fell[i] && R() < (lastRec.kdN[i] === 1 ? .7 : .45) ? 6 : 0));
          for(const i of [0, 1]){ if(lastRec.gust && lastRec.gust[i]){ got[i]++; if(L < 0) L = 1 - i; } if(low < 0 && !isOver() && F[i].hp <= WIND_HP && F[1 - i].hp - F[i].hp >= WIND_GAP) low = i; } }
        const win = i => F[i].ko !== F[1 - i].ko ? !F[i].ko : F[i].hp > F[1 - i].hp; return {L, held:L >= 0 && win(L), low, back:low >= 0 && win(low), first:win(0), over:Math.max(got[0], got[1]), any:got[0] + got[1]}; };
      let trig = 0, back = 0, over = 0, gust = 0; for(let n = 0; n < N; n++){ const q = play(); if(q.low >= 0){ trig++; back += q.back ? 1 : 0; } over = Math.max(over, q.over); gust += q.any ? 1 : 0; }
      /* Подставиться нарочно: с 25 здоровья и свежим дыханием против 60 — не лучше, чем с 40, когда оно ещё в запасе. */
      const from = (hp, w) => { z = 99; let k = 0; for(let n = 0; n < N; n++) k += play(() => { F[0].hp = hp; F[1].hp = 60; F[0].st = 50; F[1].st = 50; if(w){ F[0].wind = WIND_N; F[0].st += WIND_ST; F[0].windUsed = true; } }).first ? 1 : 0; return 100 * k / N; };
      const hold = aw => { z = 31; let t = 0, k = 0; for(let n = 0; n < N; n++){ const q = play(null, aw); if(q.L >= 0){ t++; k += q.held ? 1 : 0; } } return 100 * k / t; };
      return {stay:rv > 3 ? hold(false) : 0, away:rv > 3 ? hold(true) : 0, share:100 * trig / N, back:100 * back / trig, over, gust:100 * gust / N, low:rv > 3 ? from(25, true) : 0, mid:rv > 3 ? from(40, false) : 0}; }, [g, rv, N]); await p.close(); return r; };
  const rules = async () => { const p = await open(); const r = await p.evaluate(() => { const o = {}, D = id => ({id}), J = (id, lvl) => ({id, lvl:lvl || 'head'}), go = (a, c) => { choices = [a, c]; resolveRound(); round++; return lastRec; };
      const start = (g, hp, rd) => { game = g; mode = 'pvp'; newFight(); F[0].hp = hp[0]; F[1].hp = hp[1]; F[0].st = F[1].st = 40; if(rd) round = rd; };
      for(const g of ['klinch', 'mma']){ const t = g === 'mma' ? ' (ММА)' : '';
        start(g, [25, 60]); let q = go(D('step'), D('step')); o['приходит отставшему' + t] = q.gust[0] && !q.gust[1] && F[0].wind === 3 && F[0].st >= 40 + WIND_ST && q.st[0] === F[0].st;
        const w = [F[0].wind]; let s = go(J('jab'), D('step')); w.push(F[0].wind); go(D('step'), D('step')); w.push(F[0].wind); go(D('step'), D('step')); w.push(F[0].wind); go(D('step'), D('step')); w.push(F[0].wind); o['держится три размена' + t] = w.join() === '3,2,1,0,0'; o['второй раз не приходит' + t] = F[0].windUsed && !lastRec.gust[0];
        start(g, [25, 60]); go(D('step'), D('step')); q = go(J('hook'), D('cross')); start(g, [26, 40]); s = go(D('step'), D('step')); o['при 26 здоровья рано' + t] = !s.gust[0]; s = go(J('hook'), D('cross')); start(g, [25, 60]); ruleV = 3; go(D('step'), D('step')); s = go(J('hook'), D('cross')); o['удары сильнее' + t] = Math.abs(q.out[0].dmg - s.out[0].dmg * WIND_MUL) <= 1;
        start(g, [25, 39]); o['при малом отставании нет' + t] = !go(D('step'), D('step')).gust[0]; start(g, [25, 25]); q = go(D('step'), D('step')); o['поровну — никому' + t] = !q.gust[0] && !q.gust[1];
        start(g, [70, 90], 11); o['за три до конца — проигрывающему' + t] = go(D('step'), D('step')).gust[0]; start(g, [70, 90], 10); o['раньше — нет' + t] = !go(D('step'), D('step')).gust[0];
        start(g, [25, 60]); ruleV = 3; q = go(D('step'), D('step')); o['в старом бою нет' + t] = !q.gust[0] && !F[0].wind; }
      start('klinch', [0, 80]); F[0].hp = 10; F[1].hp = 80; go(D('step'), J('jab')); start('klinch', [12, 80]); let q = go(D('cross'), J('jab')); if(onCount(q)) applyRise(q, [4, 0]); o['поднялся со счёта — собрался'] = q.rise && q.rise[0] === 4 && q.gust[0] && F[0].wind === 3;
      /* Код боя: те же ходы дают то же дыхание. */
      game = 'klinch'; mode = 'pvp'; newFight(); rngS = fightSeed = 77; const seq = ['jab', 'hook', 'uppercut', 'step', 'jab', 'kick', 'hook', 'block']; for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || (round < 4 ? D('step') : J(seq[round % 3])), F[1].pending || (round < 4 ? D(round % 2 ? 'cross' : 'step') : J(seq[(round + 1) % 3]))]; resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] ? 5 : 0, lastRec.fell[1] ? 5 : 0]); }
      const f = r => JSON.stringify(r.map(x => [x.hp, x.st, x.gust, x.wind])), a = f(bouts), code = codeOf(); newFight(); o['код боя повторяет его'] = loadCode(code) && f(bouts) === a && /true/.test(a); return o; }); await p.close(); return r; };
  /* Звук и сцена вживую: шаги кадров свои, часы звука настоящие. */
  const scene = async () => { const p = await open(); const r = await p.evaluate(async () => { const o = {}, wait = ms => new Promise(q => setTimeout(q, ms)); audioTouch(); for(let i = 0; i < 40 && !AC; i++) await wait(50);
      let now = 1e6; const D = drawStage; drawStage = () => {}; const step = (n, fn) => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); if(fn) fn(i); } };
      introStart = (r, th) => th(); game = 'klinch'; mode = 'cpu'; newFight(); resetRing(); startRound(); render(); step(30);
      const buf = AC.createBuffer(1, AC.sampleRate * 40, AC.sampleRate); for(const k in MUS) delete MUS[k]; MUS.fight = buf; musicStop(); musicPlay('fight'); o.calm = [musRate, fightTense()]; await wait(MUS_XF * 1000 + 300);
      const base = () => { crowdLevel(.022); return .022 * hall().loud * (1 + 1.3 * fightHeat() + 1.1 * fightTense()); }; const l0 = base();
      F[0].hp = 30; F[1].hp = 62; syncDisp(); round = 7; render(); const i0 = musCur.info(), t0 = AC.currentTime; F[0].hp = 20; syncDisp(); render(); await wait(MUS_RAMP * 1000 + 400); const i1 = musCur.info(); o.fast = musRate; o.rate = i1.rate; o.seam = i1.end - i0.end < 0 && Math.abs(i1.at - (i1.end - MUS_XF)) < 1e-6; o.loud = base() / l0;
      /* До удара звук не выдаёт исход: запись уже решена, а на полосках ещё старое. */
      F[0].hp = 62; F[1].hp = 62; syncDisp(); round = 5; const q0 = fightTense(); F[0].hp = 3; o.honest = fightTense() === q0; 
      // размен, после которого приходит второе дыхание
      newFight(); resetRing(); F[0].hp = 40; F[1].hp = 80; syncDisp(); round = 4; phase = 'reveal'; choices = [{id:'step'}, {id:'cross'}]; F[1].pending = {id:'crossLand'}; choices = [{id:'jab', lvl:'body'}, {id:'uppercut', lvl:'head'}]; F[1].pending = null; resolveRound(); o.gust = lastRec.gust[0]; let n = 0; playRound(lastRec, () => { revealDone = true; }); let seen = 0, before = 0, tag = '', jump = 0, prev = null, mouth = 0, turn = 0, len = 0, puffs = 0;
      while(n++ < 900){ step(1); const g = B[0].gustT; if(seq && !seq.gust && document.querySelector('.pop.gust')) before++; if(document.querySelector('.pop.gust')) seen++; if(TAG[0]._on === 'wind') tag = TAG[0].textContent;
        const h = B[0].J.arms.map(a => [a.hand.x, a.hand.y]); if(g > 0){ len += 16.667; turn = Math.max(turn, Math.abs(B[0].yaw || 0)); if(prev) h.forEach((q, k) => { jump = Math.max(jump, Math.hypot(q[0] - prev[k][0], q[1] - prev[k][1])); }); prev = h; } puffs = Math.max(puffs, parts.length); if(!seq && len && g <= 0 && n > 60 && len > 200 && prev && ++o.tail > 40) break; if(o.tail == null) o.tail = 0; }
      o.pop = seen > 0; o.early = before; o.tag = tag; o.jump = jump; o.len = len; o.turn = turn; o.puffs = puffs; o.back = Math.abs(B[0].yaw || 0);
      phase = 'choose'; active = 0; render(); o.card = /ВТОРОЕ ДЫХАНИЕ/.test(document.getElementById('panel').textContent); const pend = {id:'hook'}; active = 1; render(); o.foe = /второе дыхание/.test(document.getElementById('panel').textContent); active = 0; render();
      const first = document.querySelector('#panel .act'), pr = document.getElementById('panel').getBoundingClientRect(); o.fit = first.getBoundingClientRect().bottom <= pr.bottom; 
      // началось следующее: крик не лезет в размен, пропуск тоже оставляет метку
      B[0].gustT = 800; choices = [{id:'jab', lvl:'head'}, {id:'step'}]; round = 5; resolveRound(); phase = 'reveal'; playRound(lastRec, () => {}); step(2); o.clean = !B[0].gustT; snapEnd(lastRec); o.skip = B[0].wind === F[0].wind && B[0].wind === 2; seq = null; F[1].hp = 0; F[1].ko = true; phase = 'over'; render(); o.calmed = musRate === 1; drawStage = D; return o; }); await p.close(); return r; };
  const [k3, k4, m3, m4, R, Q] = await Promise.all([come(['klinch', 3]), come(['klinch', 4]), come(['mma', 3]), come(['mma', 4]), rules(), scene()]);
  for(const [n, a, c, g] of [['бокс', k3, k4, 'klinch'], ['ММА', m3, m4, 'mma']]){
    say(c.back - a.back >= T.gain[g] && c.back <= T.fav, n + ': отставший отыгрывается в ' + a.back.toFixed(1) + ' → ' + c.back.toFixed(1) + '% (прибавка ≥ ' + T.gain[g] + ', потолок ' + T.fav + ')');
    say(c.gust >= T.share[0] && c.gust <= T.share[1] && c.over === 1 && !a.gust, n + ': приходит в ' + c.gust.toFixed(0) + '% боёв, одному бойцу не больше ' + c.over + ' раза'); say(c.low <= c.mid, n + ': подставиться невыгодно — с 25 здоровья и дыханием ' + c.low.toFixed(1) + '%, с 40 и дыханием в запасе ' + c.mid.toFixed(1) + '%');
    say(c.away - c.stay >= T.wait, n + ': ведущий, который отходит, держит победу в ' + c.away.toFixed(1) + '% против ' + c.stay.toFixed(1) + ' (порог +' + T.wait + ')'); }
  for(const k in R) if(!R[k]) say(false, k); say(Object.values(R).every(Boolean), 'правила: проверок ' + Object.keys(R).length);
  say(Q.calm[0] === 1 && Q.calm[1] === 0 && Q.fast >= T.tempo[0] && Q.fast <= T.tempo[1] && Math.abs(Q.rate - Q.fast) < 1e-9 && Q.seam && Q.calmed, 'музыка: спокойно ×1, к развязке ×' + Q.fast.toFixed(3) + ', стык пересчитан: ' + Q.seam + ', после боя снова ×1: ' + Q.calmed);
  say(Q.loud >= T.loud && Q.honest, 'зал громче в ' + Q.loud.toFixed(2) + ' раза (порог ' + T.loud + '), исход до удара не выдаёт: ' + Q.honest);
  say(Q.gust && Q.pop && !Q.early && Q.len > 900 && Q.len < 1500 && Q.jump <= T.jump && Q.turn > .6 && Q.back < .1 && Q.puffs > 0, 'сцена: надпись ' + Q.pop + ', раньше конца размена кадров ' + Q.early + ', длится ' + Q.len.toFixed(0) + ' мс, разворот ' + Q.turn.toFixed(2) + ' → ' + Q.back.toFixed(2) + ', рывок ' + Q.jump.toFixed(1) + ' (порог ' + T.jump + '), пар ' + Q.puffs);
  say(/ВТОРОЕ/.test(Q.tag) && Q.card && Q.foe && Q.fit && Q.clean && Q.skip, 'метка «' + Q.tag + '», подсказка себе ' + Q.card + ' и сопернику ' + Q.foe + ', первый ряд кнопок виден ' + Q.fit + ', в размен не лезет ' + Q.clean + ', пропуск оставляет метку ' + Q.skip);
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ концовка: провалов ' + bad : '✔ концовка: шанс отыграться есть, фаворит остаётся фаворитом, развязку слышно'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
