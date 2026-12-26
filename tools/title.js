// Карьера после титула: защиты пояса. Обещано: побеждённые возвращаются с новой
// привычкой и сильнее, слабое место привычки настоящее, серия защит чем дальше,
// тем труднее, проигрыш забирает пояс, а рекорд и форма остаются. Пороги записаны до подбора чисел.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {tall:8, 
  weak:9,                 // знающий слабое место выигрывает чаще случайного игрока на столько пунктов
  apart:.25,              // привычки отличаются друг от друга и от прежнего почерка бойца
  grow:4,                 // от защиты к защите (0 → 4 → 8) шансы игрока падают не меньше чем на столько
  run:[1.5, 7],           // средняя серия защит у того, кто думает: не с первой же вылетает и не вечная
  fit:40,                 // запас до края экрана: на сервере строки выше
};
const N = +process.env.N || 240;
(async () => {
  const b = await chromium.launch(), errs = []; let bad = 0; const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async vp => { const p = await (await b.newContext(vp ? {viewport:vp} : {})).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); await p.evaluate(kit); return p; };
  const kit = () => {
    let ms = 0, z = 1; const mb = (g, s) => () => { s((g() + 0x6D2B79F5) | 0); const v = g(); let q = Math.imul(v ^ (v >>> 15), 1 | v); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
    Math.random = mb(() => ms, v => { ms = v; }); window.R = mb(() => z, v => { z = v; }); window.seed = v => { ms = v; z = v + 9; };
    window.any = () => { const L = legal(0), id = L[R() * L.length | 0]; return ACT[id].level ? {id, lvl:R() < .5 ? 'head' : 'body'} : {id}; };
    const at = (id, lvl) => legal(0).includes(id) ? (lvl ? {id, lvl} : {id}) : any();
    /* Ключи — ровно то, что написано в слабом месте привычки. */
    window.KEYH = [() => F[0].ctr ? at('uppercut', 'body') : at('block'), () => at('jab', 'head'), () => at('hook', 'body'), () => F[0].ctr ? at('hook', 'head') : at('block'),
      () => F[1].pending ? at('block') : at('jab', 'head'), () => F[0].ctr ? at('hook', 'head') : at('step')];
    /* know — игрок знает слабое место и половину ходов делает по нему */
    window.wise = k => F[1].wind > 0 && F[0].hp > F[1].hp && R() < .7 ? at('step') : F[1].pending ? at('block') : F[0].ctr ? at(R() < .5 ? 'hook' : 'uppercut', R() < .7 ? 'head' : 'body') : at(['hook', 'uppercut', 'jab', 'kick'][(k + (R() < .3 ? 1 : 0)) % 4], R() < .65 ? 'head' : 'body');
    /* wis — играет с головой: меняет удары и закрывается от замаха, а не жмёт наугад */
    window.fight = (foe, st, know, cnt, wis) => { careerOn = true; careerFoe = foe.k; careerDef = foe.def ? foe : null; game = 'klinch'; mode = 'cpu'; botLevel = foe.lvl; newFight(); F[0].hp = st.hp; F[0].inj = injCopy(st.inj); F[0].tr = st.tr; F[1].tr = foe.tr || null; const TR = Object.keys(st.tr);
      for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]){ choices[1] = botChoose(); if(cnt){ const q = choices[1].id + (choices[1].lvl ? '/' + choices[1].lvl : ''); cnt[q] = (cnt[q] || 0) + 1; } }
        const c1 = choices[1]; choices[1] = F[1].pending; if(!choices[0]) choices[0] = know && R() < .5 ? KEYH[foe.h]() : !wis && TR.length && R() < .3 ? at(TR[R() * TR.length | 0], R() < .5 ? 'head' : 'body') : wis ? wise(round) : any(); if(!ACT[choices[0].id].level) choices[0] = {id:choices[0].id}; if(F[0].pending) choices[0] = F[0].pending; choices[1] = c1; resolveRound();
        if(onCount(lastRec)) applyRise(lastRec, [lastRec.fell[0] && R() < (lastRec.kdN[0] === 1 ? .75 : .5) ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); }
      return !F[0].ko && F[0].hp > 0 && (F[1].ko || F[1].hp <= 0 || F[0].hp > F[1].hp); };
    window.mk = (h, n, def) => { const st = careerNew(); st.stage = 5; st.def = def; st.sd = 0; let t = 0; while(t % 6 !== h || titleFoe(Object.assign({}, st, {tf:t})).k !== n % 5) t++; st.tf = t; return st; };
  };
  const hab = async h => { const p = await open(); const r = await p.evaluate(([h, N]) => { const D = {}, run = (know, def, cnt) => { seed(500 + h); let w = 0; const M = def ? N : N * 5; for(let n = 0; n < M; n++){ const st = mk(h, n, def); w += fight(titleFoe(st), st, know, cnt) ? 1 : 0; } return +(100 * w / M).toFixed(1); };
      const o = {base:run(0, 0, D), key:run(1, 0), d4:run(1, 4), d8:run(1, 8), base4:run(0, 4)}; const s = Object.values(D).reduce((a, c) => a + c, 0); for(const q in D) D[q] /= s; o.D = D; return o; }, [h, N]); await p.close(); return r; };
  const old = async k => { const p = await open(); const r = await p.evaluate(([k, N]) => { const D = {}; seed(900 + k); for(let n = 0; n < N; n++){ const st = careerNew(); st.stage = k; fight(foeOf(st), st, 0, D); } const s = Object.values(D).reduce((a, c) => a + c, 0); for(const q in D) D[q] /= s; return D; }, [k, N / 2]); await p.close(); return r; };
  /* Серия: от титула до потерянного пояса, между боями одно дело — как в игре. */
  const streak = async wis => { const p = await open(); const r = await p.evaluate(([N, wis]) => { seed(4242); const L = [], seen = new Set(); let rep = 0, prev = -1;
      for(let c = 0; c < N; c++){ const st = careerNew(); st.stage = 5; st.tr = {hook:1, uppercut:1}; prev = -1;
        for(;;){ const f = foeOf(st); if(f.k === prev) rep++; prev = f.k; seen.add(f.k + ':' + f.h); const won = fight(f, st, st.dk, null, wis); if(!won || st.def > 40) break;
          st.def++; st.tf++; st.dk = 0; st.hp = clamp(F[0].hp + Math.round((MAX_HP - F[0].hp) * DEF_REST), CAREER_FLOOR, MAX_HP); st.inj = injCopy(F[0].inj); st.inj.head = st.inj.body = 0;
          if(careerHurt(st) && (st.hp < 80 || injKeys(st.inj).length)){ st.hp = Math.min(100, st.hp + CAMP_HEAL); st.inj = injNew(); } else if(R() < .5) st.dk = 1; else { const k = ['hook', 'uppercut', 'jab', 'kick'][R() * 4 | 0]; st.tr[k] = Math.min(TR_MAX, (st.tr[k] | 0) + 1); } }
        L.push(st.def); } careerOn = false; careerDef = null; L.sort((a, b) => a - b); return {avg:L.reduce((a, c) => a + c, 0) / L.length, max:L[L.length - 1], zero:100 * L.filter(x => !x).length / L.length, rep, pairs:seen.size}; }, [1000, wis]); await p.close(); return r; };
  /* Через интерфейс: титул → защита → счёт → проигрыш забирает пояс → пояс возвращается → перезагрузка. */
  const ui = async () => { const p = await open({width:393, height:660}); const q = await p.evaluate(FIT => { const o = {}, $ = s => document.querySelector(s), txt = () => document.getElementById('panel').textContent, tap = s => { const e = $(s); if(!e) throw new Error('нет кнопки ' + s); e.click(); };
      seed(3); localStorage.setItem('klinch.career', '{"stage":5,"hp":70,"wins":6,"losses":1,"seen":31,"kits":5,"kit":5}'); careerQuit(); phase = 'career'; render();
      const a = careerLoad(), f1 = foeOf(a); o['старое сохранение открылось'] = a.belt === 1 && a.def === 0 && a.stage === 5; o['зовёт защищать пояс'] = /ЗАЩИ/.test($('[data-go="career-fight"]').textContent) && txt().includes(f1.n);
      const seeBtn = () => { const pr = document.getElementById('panel').getBoundingClientRect(), r = $('[data-go="career-fight"]').getBoundingClientRect(); return r.bottom <= pr.bottom - FIT; }; o['кнопка боя видна без прокрутки'] = seeBtn();
      const end = win => { const i = win ? 1 : 0; F[i].hp = 0; F[i].ko = true; bouts.push({choices:[{id:'jab', lvl:'head'}, {id:'jab', lvl:'head'}], out:[{type:'atk', dmg:20, mult:1}, {type:'atk', dmg:20, mult:1}], hp:[F[0].hp, F[1].hp], st:[50, 50], round:1, ko:[F[0].ko, F[1].ko], win:{i:1 - i, pose:0}}); careerScore(); phase = 'over'; render(); };
      tap('[data-go="career-fight"]'); o['вышел тот, кого объявили'] = F[1].name === f1.n && careerDef && styleNow().w === HABITS[f1.h].w; o['соперник бьёт сильнее, как объявлено'] = f1.pow > 0 && Math.abs(trMul(1, {id:'hook'}) - 1 - f1.pow) < 1e-9 && Math.abs(trMul(1, {id:'spinLand'}) - 1 - f1.pow) < 1e-9; const rec0 = {eyes:'gong', round:1, choices:[]}; intro = {kind:'gong', rec:rec0, t:0, s:-1}; o['на выходе пояс на чемпионе'] = lookOf(0).belt === 5 && !lookOf(1).belt; careerDef.belt = 0; o['потерянный пояс на сопернике'] = lookOf(1).belt === 5 && !lookOf(0).belt && lookOf(1).hair === SKIN[1].look.hair; o['судья в своей одежде'] = lookOf(2) === (SKIN[2] && SKIN[2].look || LOOK0); careerDef.belt = 1; intro = null; o['в бою пояса нет'] = !lookOf(0).belt && !lookOf(1).belt; o['слабое место не выболтано'] = introSub(1) === f1.say;
      end(true); let s = careerLoad(); o['защита засчитана'] = s.def === 1 && s.best === 1 && s.tf === 1 && s.camp === 1; o['итог говорит о защите'] = /защит/i.test(txt()) && !/Лестница пройдена/.test(txt());
      tap('[data-go="career-next"]'); o['перед боем снова выбор'] = !!$('[data-go="camp-study"]') && !$('[data-go="career-fight"]'); const pn = document.getElementById('panel').getBoundingClientRect(); o['выбор виден без прокрутки'] = [...document.querySelectorAll('.btn.camp')].every(x => x.getBoundingClientRect().bottom <= pn.bottom - FIT);
      tap('[data-go="camp-study"]'); s = careerLoad(); const f2 = foeOf(s); o['изучение открыло слабое место'] = f2.seen === 1 && txt().includes(f2.weak); o['следующий — другой'] = f2.k !== f1.k && f2.h !== f1.h; o['он сильнее прежнего'] = f2.pow > f1.pow;
      tap('[data-go="career-fight"]'); end(false); s = careerLoad(); o['проигрыш забрал пояс'] = s.belt === 0 && s.def === 0 && s.best === 1 && s.dk === 1 && s.tf === 1; tap('[data-go="career-next"]'); o['зовёт вернуть пояс'] = /ВЕРН/.test($('[data-go="career-fight"]').textContent) && txt().includes(f2.n); o['кнопка реванша видна'] = seeBtn();
      tap('[data-go="career-fight"]'); end(true); s = careerLoad(); o['пояс вернулся, счёт с нуля'] = s.belt === 1 && s.def === 0 && s.best === 1 && s.tf === 2;
      s.def = 2; s.camp = 0; careerSave(s); tap('[data-go="career-next"]'); tap('[data-go="career-fight"]'); end(true); s = careerLoad(); o['за серию открылась форма'] = s.def === 3 && s.kits === 6 && s.kit === 6;
      tap('[data-go="career-next"]'); tap('[data-go="career-reset"]'); if($('[data-go="career-reset2"]')) tap('[data-go="career-reset2"]'); s = careerLoad(); o['новая карьера хранит рекорд и форму'] = s.stage === 0 && s.best === 3 && s.kits === 6 && s.def === 0; const t = careerNew(); t.stage = 5; t.def = 4; t.best = 6; t.belt = 1; careerSave(t); return o; }, T.fit);
    await p.reload(); q['счёт пережил перезагрузку'] = await p.evaluate(() => { const s = careerLoad(); return s.def === 4 && s.best === 6; }); await p.close(); return q; };
  const H = [], O = []; let S, S0, U; const jobs = [0, 1, 2, 3, 4, 5].map(h => async () => { H[h] = await hab(h); }).concat([0, 1, 2, 3, 4].map(k => async () => { O[k] = await old(k); }), async () => { S = await streak(1); }, async () => { S0 = await streak(0); }, async () => { U = await ui().catch(e => ({['интерфейс: ' + String(e).slice(0, 160)]:false})); });
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length) await jobs.shift()(); }));
  const dist = (a, c) => { let d = 0; new Set([...Object.keys(a), ...Object.keys(c)]).forEach(x => { d += Math.abs((a[x] || 0) - (c[x] || 0)) / 2; }); return d; };
  H.forEach((q, h) => { const top = Object.keys(q.D).sort((a, c) => q.D[c] - q.D[a]).slice(0, 3).map(x => x + ' ' + (100 * q.D[x]).toFixed(0) + '%').join(', '); say(q.key - q.base >= T.weak, 'привычка ' + h + ': случайный ' + q.base + '%, знает слабое место ' + q.key + '% (+' + (q.key - q.base).toFixed(1) + ', порог ' + T.weak + ') · на 4-й защите ' + q.d4 + '%, на 8-й ' + q.d8 + '% · ' + top); });
  let nh = [9, ''], no = [9, '']; H.forEach((q, i) => { H.forEach((r, j) => { if(j < i){ const d = dist(q.D, r.D); if(d < nh[0]) nh = [d, i + '–' + j]; } }); O.forEach((r, k) => { const d = dist(q.D, r); if(d < no[0]) no = [d, i + '–соперник ' + (k + 1)]; }); });
  say(nh[0] >= T.apart && no[0] >= T.apart, 'похожее всего: привычки ' + nh[1] + ' ' + nh[0].toFixed(2) + ', с прежним почерком ' + no[1] + ' ' + no[0].toFixed(2) + ' (порог ' + T.apart + ')');
  const av = k => H.reduce((a, q) => a + q[k], 0) / 6; say(av('key') - av('d4') >= T.grow && av('d4') - av('d8') >= T.grow, 'с каждой защитой труднее: ' + av('key').toFixed(1) + ' → ' + av('d4').toFixed(1) + ' → ' + av('d8').toFixed(1) + '% (шаг ≥ ' + T.grow + ')');
  say(S.avg >= T.run[0] && S.avg <= T.run[1] && !S.rep, 'серия защит в среднем ' + S.avg.toFixed(2) + ', лучшая ' + S.max + ', сразу теряют пояс ' + S.zero.toFixed(0) + '% (средняя от ' + T.run.join(' до ') + '); жмёт наугад — ' + S0.avg.toFixed(1) + '; подряд один и тот же ' + S.rep + ' раз, разных пар ' + S.pairs);
  /* Высокий шрифт: на сервере и на чужом телефоне строки выше и длиннее, чем здесь (замер сервера повторяется с .2–.6px между буквами). Худший из 30 боёв, все травмы разом, строка в полтора кегля. */
  const tall = await (async () => { const p = await open({width:393, height:660}); await p.addStyleTag({content:'#panel *{line-height:1.5 !important;letter-spacing:.4px}'}); const q = await p.evaluate(() => { const o = {'выбор':[999, 0], 'защита':[999, 0], 'реванш':[999, 0]};
      const V = {'выбор':[{def:3, camp:1, inj:Object.assign(injNew(), {shin:true, ribs:true, eye:true})}, '.btn.camp'], 'защита':[{def:3, dk:1}, '[data-go="career-fight"]'], 'реванш':[{belt:0, def:0, dk:1, did:'rest'}, '[data-go="career-fight"]']};
      for(let tf = 0; tf < 30; tf++) for(const n in V){ careerSave(Object.assign(careerNew(), {stage:5, hp:60, wins:7, losses:2, seen:31, kits:5, kit:5, tf, best:3}, V[n][0])); careerQuit(); phase = 'career'; render(); const P = document.getElementById('panel').getBoundingClientRect(); document.querySelectorAll(V[n][1]).forEach(e => { const m = P.bottom - e.getBoundingClientRect().bottom; if(m < o[n][0]) o[n] = [Math.round(m), tf]; }); } return o; }); await p.close(); return q; })();
  say(Object.values(tall).every(v => v[0] >= T.tall), 'шрифт выше обычного: до края ' + Object.keys(tall).map(k => k + ' ' + tall[k][0]).join(', ') + ' (порог ' + T.tall + ')');
  for(const k in U) if(!U[k]) say(false, k); say(Object.keys(U).every(k => U[k]), 'через интерфейс проверено: ' + Object.keys(U).length); say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ защита пояса: провалов ' + bad : '✔ защита пояса: привычки новые, слабые места настоящие, счёт и рекорд держатся'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
