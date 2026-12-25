// Как выглядят новые размены: голень в голень, апперкот по присевшему,
// сотрясение, сорванный замах, защита с заплывшим глазом, перелом.
// Записи — настоящие, из resolveRound. Пороги написаны ДО правки.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const R = [], ok = (n, v, good) => R.push([n, typeof v === 'number' ? +v.toFixed(2) : v, good]);
    drawStage = function(){}; cutStart = function(){}; r3d = false; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    const V = (a, c) => [c.x - a.x, c.y - a.y, (c.z || 0) - (a.z || 0)], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], cl = x => Math.max(0, Math.min(1, x));
    const seg = (a, c, e, g) => { let m = 1e9, at = 0; for(let i = 0; i <= 40; i++) for(let k = 0; k <= 40; k++){ const s = i / 40, t = k / 40, d = Math.hypot(a.x + (c.x - a.x) * s - e.x - (g.x - e.x) * t, a.y + (c.y - a.y) * s - e.y - (g.y - e.y) * t, (a.z || 0) + ((c.z || 0) - (a.z || 0)) * s - (e.z || 0) - ((g.z || 0) - (e.z || 0)) * t); if(d < m){ m = d; at = s; } } return [m, at]; };
    /* бой с нужным исходом: перебор зёрен, а не подделка записи */
    const find = (ch, want, prep) => { for(let s = 1; s < 6000; s++){ newFight(); rngS = fightSeed = s; round = 1; if(prep) prep(); choices = ch.map(c => Object.assign({}, c)); resolveRound(); if(want(lastRec)) return lastRec; } throw new Error('нет такого размена: ' + JSON.stringify(ch)); };
    const start = (rec, ch) => { let ms = 7; Math.random = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; }; resetRing(); phase = 'reveal'; for(const z of B){ z.breath = 0; z.driftN = 0; z.driftT = -9; z.drift = [0, 0]; } pacc = 0; lastT = 0; dazeT = 0; if(ch) for(const k of [0, 1]) if(ch[k]) B[k].charge = ch[k]; step(50); playRound(rec, () => {}); };
    const till = t => { let g = 0; while(seq && seq.t - seq.imp < t && g++ < 900) step(1); };
    game = 'klinch'; mode = 'pvp';
    for(const [id, lvl] of [['kick', 'head'], ['kick', 'body'], ['spinLand', 'head']]){
      const rec = find([{id, lvl}, {id, lvl}], q => !q.broke, () => { if(id === 'spinLand') F[0].pending = {id:'spinLand', lvl:'head', from:'spin'}, F[1].pending = {id:'spinLand', lvl:'head', from:'spin'}; }); start(rec, id === 'spinLand' ? ['spin', 'spin'] : null); till(0);
      const [d, at] = seg(B[0].J.legs[1].knee, B[0].J.legs[1].foot, B[1].J.legs[1].knee, B[1].J.legs[1].foot), n = id + '/' + lvl;
      ok('столкновение ' + n + ': между голенями', d, d <= 4.2); ok('  место на голени (0 колено, 1 стопа)', at, at >= .35 && at <= .82);
      ok('  до головы соперника', Math.hypot(B[0].J.legs[1].foot.x - B[1].J.head.x, B[0].J.legs[1].foot.y - B[1].J.head.y), Math.hypot(B[0].J.legs[1].foot.x - B[1].J.head.x, B[0].J.legs[1].foot.y - B[1].J.head.y) >= 9);
      till(120); ok('  следов на лице и корпусе', JSON.stringify(B[0].marks) === JSON.stringify(marksNew()) && JSON.stringify(marksUpTo(0, 9)) === JSON.stringify(marksNew()) ? 'нет' : 'есть', JSON.stringify(B[0].marks) === JSON.stringify(marksNew()));
      till(1500); ok('  оба на ногах', !B[0].down && !B[1].down, !B[0].down && !B[1].down); seq = null;
    }
    for(const lvl of ['head', 'body']) for(const me of [0, 1]){
      const ch = me ? [{id:'slip'}, {id:'uppercut', lvl}] : [{id:'uppercut', lvl}, {id:'slip'}], rec = find(ch, q => q.out[me].dmg > 0); start(rec); till(0);
      const J = B[1 - me].J, h = B[me].J.arms[1].hand, sp = lvl === 'head' ? J.head : null;
      const d = sp ? Math.hypot(h.x - sp.x, h.y - sp.y) : seg(h, h, J.hip, J.neck)[0];
      ok('апперкот по нырку ' + lvl + (me ? '/красный' : '/синий') + ': урон', rec.out[me].dmg, rec.out[me].dmg === (lvl === 'head' ? 48 : 35)); ok('  перчатка от цели', d, d <= (lvl === 'head' ? 11 : 12.5)); ok('  снизу', h.y - (sp || J.hip).y, lvl === 'body' || h.y > sp.y + 2); seq = null;
    }
    { const rec = find([{id:'uppercut', lvl:'head'}, {id:'slip'}], q => q.rocked[1]); start(rec); till(30); ok('сотрясение: картинка двоится, мс', dazeT, dazeT > 900); till(1e9); step(30);
      let mn = 1e9, mx_ = -1e9; for(let i = 0; i < 240; i++){ step(1); mn = Math.min(mn, B[1].J.head.x); mx_ = Math.max(mx_, B[1].J.head.x); } ok('  шатает в стойке, размах головы', mx_ - mn, mx_ - mn >= 4 && B[1].rocked); ok('  двоится потом', dazeT, dazeT <= 0); seq = null; }
    { const rec = find([{id:'uppercut', lvl:'head'}, {id:'cross', lvl:'head'}], q => q.out[1].spoiled, () => { F[1].inj.head = 60; }); start(rec); till(1e9); ok('замах сорван: заряд снят', String(B[1].charge), !B[1].charge && !F[1].pending); snapEnd(rec); ok('  и после пропуска', String(B[1].charge), !B[1].charge); }
    { const rec = find([{id:'kick', lvl:'head'}, {id:'block'}], q => q.out[0].blind, () => { F[1].inj.eye = true; }); start(rec); till(0); const J = B[1].J, d = Math.hypot(B[0].J.legs[1].foot.x - J.head.x, B[0].J.legs[1].foot.y - J.head.y); ok('глаз заплыл: удар дошёл до головы', d, d <= 9.5); seq = null; }
    { const rec = find([{id:'kick', lvl:'head'}, {id:'kick', lvl:'head'}], q => q.broke); start(rec); till(200); ok('перелом: до хруста стоит', !B[rec.broke.i].down, !B[rec.broke.i].down); let g = 0; while(seq && g++ < 900) step(1);
      ok('  лежит, победитель стоит', B[rec.broke.i].down && !B[1 - rec.broke.i].down, B[rec.broke.i].down && !B[1 - rec.broke.i].down); ok('  здоровье не обнулено', F[rec.broke.i].hp, F[rec.broke.i].hp > 0); ok('  бой окончен', verdict().s, /перелом/.test(verdict().s)); }
    return R;
  });
  let bad = 0; for(const [n, v, g] of r){ if(!g) bad++; console.log((g ? '  ' : '✖ ') + n + ' — ' + v); }
  console.log(bad || errs.length ? '✖ столкновения: мимо порога ' + bad : '✔ столкновения, нырок под апперкот, сотрясение и перелом читаются', ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.log('✖ ' + e); process.exit(1); });
