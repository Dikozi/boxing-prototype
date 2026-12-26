// Разбор после боя: две-три строки о том, что было на самом деле. Каждое число
// пробник считает по записям сам, другим кодом, и сверяет с тем, что написано.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  lines:3, chars:118, px:190,   // строк не больше, знаков в строке, высота карточки на айфоне 15 Pro при высоком шрифте сервера
  full:80,                      // % боёв от шести разменов, где строк три
  kinds:7,                      // сколько разных строк встречается (не одно и то же каждый раз)
  third:.55,                    // самая частая третья строка — не чаще такой доли
};
const N = +process.env.N || 400;
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async () => { const p = await (await b.newContext({viewport:{width:393, height:660}})).newPage(); p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); return p; };
  const one = async ([g, lv, who]) => { const p = await open(); const r = await p.evaluate(([g, lv, who, N]) => {
      let ms = 41; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      const out = {wrong:[], kinds:{}, third:{}, n:0, long:0, full:0, max:0, chars:0, ex:{}};
      const DEF = r => ACT[r.choices[1].id].kind === 'defense', id0 = r => r.choices[0].id, key = c => c.id + '/' + (ACT[c.id].level || /Land$/.test(c.id) ? c.lvl || '' : '');
      /* независимый счёт: те же вопросы к записям, но другим способом */
      const truth = { best:() => { const a = bouts.filter(r => r.out[0].type === 'atk'), h = a.filter(r => r.out[0].dmg > 0), by = {}; h.forEach(r => { by[id0(r)] = (by[id0(r)] || 0) + r.out[0].dmg; }); const mx = Math.max(0, ...Object.values(by));
          return d => d.hit === h.length && d.all === a.length && (!h.length || by[d.id] === mx && d.dmg === mx && d.n === h.filter(r => id0(r) === d.id).length && d.of === a.filter(r => id0(r) === d.id).length); },
        hurt:() => { const h = bouts.filter(r => r.out[1].dmg > 0), by = {}; h.forEach(r => { const k = key(r.choices[1]); by[k] = (by[k] || 0) + r.out[1].dmg; }); const mx = Math.max(0, ...Object.values(by));
          return d => by[d.key] === mx && d.dmg === mx && d.n === h.filter(r => key(r.choices[1]) === d.key).length && (!d.why || d.whyN === h.filter(r => key(r.choices[1]) === d.key && REV_WHY[id0(r)] === d.why).length && d.whyN >= 2 && d.whyN * 2 >= d.n); },
        rep:() => d => { const seq = bouts.filter(r => !/Land$/.test(id0(r))), s = seq.map(id0), i = d.at; const run = s.slice(i, i + d.n); return d.n >= 3 && run.length === d.n && run.every(x => x === d.id) && s[i - 1] !== d.id && s[i + d.n] !== d.id && DEF(seq[i + d.hit - 1]) && (seq[i + d.hit - 1].out[0].mult || 0) <= .5 && d.hit >= 3; },
        fade:() => d => { const a = bouts.filter(r => id0(r) === d.id && r.out[0].type === 'atk'), h = a.length >> 1, ok = q => q.filter(r => r.out[0].dmg > 0).length; return d.n === a.length && d.a === ok(a.slice(0, h)) && d.b === ok(a.slice(-h)) && d.h === h && d.a > d.b; },
        ctr:() => d => { const c = bouts.filter(r => r.before.ctr && r.before.ctr[0] && !/Land$/.test(id0(r)) && (!r.mma || r.before.pos === 'stand')); return d.n === c.length && d.used === c.filter(r => ACT[id0(r)].kind === 'attack' && !/^(cross|spin)$/.test(id0(r))).length; },
        tired:() => d => d.n === bouts.filter(r => r.out[0].type === 'atk' && r.before.st[0] < LOW_ST).length,
        rope:() => d => d.n === bouts.filter(r => r.before.rg === -2 && (!r.mma || r.before.pos === 'stand')).length,
        guess:() => d => { const q = bouts.filter(r => ACT[id0(r)].kind === 'defense' && r.out[1].type === 'atk'); return d.n === q.length && d.ok === q.filter(r => r.out[1].dmg === 0 || r.out[1].mult <= .5).length; },
        dud:() => d => { const q = bouts.filter(r => id0(r) === d.id && r.out[0].type === 'atk'); return q.length === d.of && d.of > 1 && q.every(r => !(r.out[0].dmg > 0)); },
        foe:() => d => { const q = bouts.filter(r => r.out[1].type === 'atk'), m = q.filter(r => key(r.choices[1]) === d.key).length; return d.of === q.length && d.n === m && q.every(r => q.filter(z => key(z.choices[1]) === key(r.choices[1])).length <= m); },
        under:() => d => d.n === bouts.filter(r => r.mma && /guard|side|mount|back/.test(r.before.pos) && r.before.top === 1).length,
        td:() => d => { const q = bouts.filter(r => r.choices[1].id === 'shoot'); return d.n === q.length && d.ok === q.filter(r => r.out[1].ok).length; },
        tap:() => d => bouts[bouts.length - 1].tap === 0 && d.kind === bouts[bouts.length - 1].before.sub.kind };
      for(let n = 0; n < N; n++){ game = g; mode = 'cpu'; setBotLevel(lv); pick = ['allrnd', 'allrnd']; newFight(); let fav = null;
        for(round = 1; round <= MAX_ROUNDS && !isOver(); round++){ choices = [F[0].pending || null, F[1].pending || null]; if(!choices[1]) choices[1] = g === 'mma' ? botChooseMMA() : botChoose();
          if(!choices[0]){ const L = legal(0); if(!fav || Math.random() < .3) fav = L[Math.random() * L.length | 0]; let id = who === 'stub' && L.includes(fav) ? fav : L[Math.random() * L.length | 0]; choices[0] = ACT[id].level ? {id, lvl:Math.random() < .6 ? 'head' : 'body'} : {id}; }
          resolveRound(); if(onCount(lastRec)) applyRise(lastRec, [lastRec.kdN[0] < 2 ? 6 : 0, lastRec.fell[1] ? riseCpu(lastRec) : 0]); }
        const L = review(0); out.n++; if(!L.length) out.wrong.push('пусто'); if(bouts.length >= 6){ out.long++; if(L.length === 3) out.full++; const t = L[2] && L[2].k; if(t) out.third[t] = (out.third[t] || 0) + 1; }
        out.max = Math.max(out.max, L.length); for(const q of L){ out.kinds[q.k] = (out.kinds[q.k] || 0) + 1; out.ex[q.k] = q.t; out.chars = Math.max(out.chars, q.t.length);
          if(!truth[q.k] || !truth[q.k]()(q.d)) out.wrong.push(q.k + ': ' + q.t + ' ' + JSON.stringify(q.d)); if(/undefined|NaN|null|\bобъект/.test(q.t)) out.wrong.push('мусор: ' + q.t);
          for(const v of Object.values(q.show || {})) if(!new RegExp('(^|\\D)' + v + '(\\D|$)').test(q.t)) out.wrong.push('числа ' + v + ' нет в строке: ' + q.t); } }
      return out; }, [g, lv, who, N]); await p.close(); return r; };
  const jobs = []; for(const g of ['klinch', 'mma']) for(const lv of ['mid', 'hard']) for(const w of ['rnd', 'stub']) jobs.push([g, lv, w]); const R = [];
  await Promise.all([0, 1, 2, 3].map(async () => { while(jobs.length) R.push(await one(jobs.shift())); }));
  const sum = f => R.reduce((s, r) => s + f(r), 0), all = {}, third = {}, ex = {}; R.forEach(r => { for(const k in r.kinds) all[k] = (all[k] || 0) + r.kinds[k]; for(const k in r.third) third[k] = (third[k] || 0) + r.third[k]; Object.assign(ex, r.ex); });
  Object.keys(ex).forEach(k => console.log('    ' + k.padEnd(6) + ex[k]));
  const wrong = R.flatMap(r => r.wrong), n3 = Object.values(third).reduce((a, c) => a + c, 0), top3 = Object.entries(third).sort((x, y) => y[1] - x[1])[0];
  say(!wrong.length, 'боёв ' + sum(r => r.n) + ', строк ' + Object.values(all).reduce((a, c) => a + c, 0) + ', неправды ' + wrong.length + (wrong[0] ? ': ' + wrong.slice(0, 3).join(' | ') : ''));
  say(Math.max(...R.map(r => r.max)) <= T.lines && 100 * sum(r => r.full) / sum(r => r.long) >= T.full, 'три строки в ' + (100 * sum(r => r.full) / sum(r => r.long)).toFixed(0) + '% боёв от шести разменов (≥ ' + T.full + '), больше ' + T.lines + ' не бывает');
  say(Object.keys(all).length >= T.kinds && top3[1] / n3 <= T.third, 'видов строк ' + Object.keys(all).length + ' (≥ ' + T.kinds + '), третья чаще всего «' + top3[0] + '» — ' + (100 * top3[1] / n3).toFixed(0) + '% (≤ ' + (100 * T.third).toFixed(0) + ')');
  const mc = Math.max(...R.map(r => r.chars)); say(mc <= T.chars, 'самая длинная строка ' + mc + ' знаков (порог ' + T.chars + ')');
  const p = await open(), u = await p.evaluate(() => { const o = {}, H = (id, l) => l ? {id, lvl:l} : {id}, play = (g, L) => { game = g; mode = 'cpu'; pick = ['allrnd', 'allrnd']; newFight(); L.forEach((c, i) => { round = i + 1; choices = c; resolveRound(); }); return review(0); };
      const U = H('uppercut', 'head'), a = play('klinch', [[U, H('bblock')], [U, H('step')], [U, H('block')], [H('slip'), H('jab', 'body')], [H('jab', 'head'), H('step')]]); o.said = (a.find(q => q.k === 'rep') || {}).t;
      const st = document.createElement('style'); st.textContent = '#panel *{line-height:1.5 !important;letter-spacing:.4px}'; document.head.append(st);
      phase = 'over'; render(); const c = document.querySelector('#panel .rv'); o.px = c ? Math.round(c.getBoundingClientRect().height) : -1; o.over = c ? [...c.querySelectorAll('*')].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') : true; o.first = c && c.compareDocumentPosition(document.querySelector('#panel .card.st')) & 4;
      mode = 'pvp'; render(); o.pvp = document.querySelectorAll('#panel .rv').length === 1 && /🔵/.test(document.querySelector('#panel .rv').textContent) && /🔴/.test(document.querySelector('#panel .rv').textContent);
      bouts = []; o.none = review(0).length === 0 && reviewCard() === ''; return o; }); await p.close();
  say(/Апперкот 3 раза подряд/.test(u.said || '') && /третьем/.test(u.said || ''), 'повтор назван: ' + u.said); say(u.px > 0 && u.px <= T.px && !u.over && u.first, 'карточка ' + u.px + ' px (порог ' + T.px + '), стоит до таблицы'); say(u.pvp && u.none, 'на двоих — про обоих, без боя пусто');
  say(!errs.length, 'ошибок нет ' + errs.slice(0, 2).join(' '));
  await b.close(); console.log(bad ? '✖ разбор: провалов ' + bad : '✔ разбор: коротко, по делу и правда'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
