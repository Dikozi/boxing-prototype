// Нокаут по причине: упавший держится за то, куда прилетело, и корчится.
// Лицо — обе перчатки на лице, корпус — на животе, перелом — на голени.
// Кадры вручную, случайность засеяна. Пороги написаны ДО правки.
const { chromium } = require('./pw');
const FILE = process.argv[2] || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const T = {
  start:1500,   // мс от касания настила до рук на больном месте
  hold:9,       // перчатка от больного места (радиус перчатки 4.3 + поверхность тела)
  share:.85,    // доля времени, когда обе перчатки там
  writhe:4,     // размах движения колен и корпуса за 2.4 с: корчится, а не лежит статуей
  jerk:2.6,     // сдвиг кисти, стопы и головы за кадр после начала: не дёргается
  floor:.9,     // ничего не уходит под настил
  elbow:18,     // локоть и колено не складываются в точку
  inhead:6.5    // перчатка не внутри головы: от центра до центра
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(FILE); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const out = [], L = (a, c) => Math.hypot(a.x - c.x, a.y - c.y, (a.z || 0) - (c.z || 0)), dg = 180 / Math.PI;
    const ang = (a, m, c) => { const u = [a.x - m.x, a.y - m.y, (a.z || 0) - (m.z || 0)], v = [c.x - m.x, c.y - m.y, (c.z || 0) - (m.z || 0)];
      return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-9)))) * dg; };
    drawStage = function(){}; cutStart = function(){}; r3d = false; window.requestAnimationFrame = () => 0; let now = 1e6;
    const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    const CASES = [['лицо', 'crossLand', 'head'], ['лицо', 'uppercut', 'head'], ['корпус', 'kick', 'body'], ['корпус', 'hook', 'body'], ['голень', 'kick', 'head']];
    for(const [why, id, lvl] of CASES) for(const me of [0, 1]){
      game = 'klinch'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal';
      let ms = 7; Math.random = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; };
      for(const z of B){ z.breath = 0; z.driftN = 0; z.driftT = -9; z.drift = [0, 0]; } pacc = 0; lastT = 0; step(40);
      const pair = (a, c) => me ? [c, a] : [a, c], v = why === 'голень' ? me : 1 - me;      // v — кто лежит
      const ko = [v === 0, v === 1], hp = why === 'голень' ? [84, 84] : pair(100, 0);
      const def = why === 'голень' ? {id:'kick', lvl} : {id:lvl === 'body' ? 'block' : 'bblock'};
      const atk = {type:'atk', dmg:why === 'голень' ? 16 : 40, mult:why === 'голень' ? .5 : 1, why:'', ok:true}; if(why === 'голень') atk.clash = true;
      const rec = {round:3, choices:pair({id, lvl}, def), out:pair(atk, why === 'голень' ? Object.assign({}, atk) : {type:'def', dmg:0}), hp, st:[70, 70], ko, winded:[false, false], rocked:[false, false], hurts:[],
        broke:why === 'голень' ? {i:v, limb:'leg', k:1, why:'clash'} : null, inj:[injNew(), injNew()], win:{i:1 - v, pose:0}, before:{hp:[100, 40], st:[80, 80], pending:[null, null], winded:[false, false]}};
      bouts = [rec]; F[v].ko = true; F[0].hp = hp[0]; F[1].hp = hp[1]; if(why === 'голень') F[v].broke = 'leg';
      playRound(rec, () => { phase = 'over'; });
      let g = 0, down = -1, held = -1, n = 0, on = 0, jerk = 0, fl = -99, el = 180, ih = 99, pr = null; const X = [[], [], []];
      for(; g < 1400; g++){ step(1); const V = B[v], J = V.drawJ || poseOf(V);
        if(down < 0){ if(V.down && J.hip.y > FLOOR - 9 && (why === 'голень' || J.neck.y > FLOOR - 14)) down = g; pr = null; continue; }
        const sp = why === 'лицо' ? J.head : why === 'корпус' ? {x:J.hip.x + (J.neck.x - J.hip.x) * .42, y:J.hip.y + (J.neck.y - J.hip.y) * .42, z:0}
          : {x:(J.legs[1].knee.x + J.legs[1].foot.x) / 2, y:(J.legs[1].knee.y + J.legs[1].foot.y) / 2, z:((J.legs[1].knee.z || 0) + (J.legs[1].foot.z || 0)) / 2};
        const d = [0, 1].map(k => L(J.arms[k].hand, sp)), lim = why === 'лицо' ? 12.5 : why === 'корпус' ? 13 : 9, near = Math.max(d[0], d[1]) <= lim;
        if(held < 0){ if(near) held = g; pr = null; if(g - down > 260) break; continue; }
        if(g < held + 20) continue;
        n++; if(near) on++;
        for(let k = 0; k < 2; k++){ fl = Math.max(fl, J.arms[k].hand.y - FLOOR, J.arms[k].el.y - FLOOR, J.legs[k].foot.y - FLOOR, J.legs[k].knee.y - FLOOR);
          el = Math.min(el, ang(J.arms[k].sh, J.arms[k].el, J.arms[k].hand), ang(J.legs[k].hip, J.legs[k].knee, J.legs[k].foot)); ih = Math.min(ih, L(J.arms[k].hand, J.head)); }
        if(pr) for(const [a, c] of [[J.head, pr.head], [J.arms[0].hand, pr.arms[0].hand], [J.arms[1].hand, pr.arms[1].hand], [J.legs[0].foot, pr.legs[0].foot], [J.legs[1].foot, pr.legs[1].foot]]) jerk = Math.max(jerk, Math.hypot(a.x - c.x, a.y - c.y));
        pr = JSON.parse(JSON.stringify(J)); X[0].push(J.legs[0].knee.y); X[1].push(J.legs[1].knee.x); X[2].push(J.neck.y);
        if(n > 145) break; }
      const span = q => q.length ? Math.max(...q) - Math.min(...q) : 0;
      out.push({why, id:id + '/' + lvl, me:v, start:held < 0 ? 9999 : (held - down) * 16.7, share:n ? on / n : 0, writhe:Math.max(...X.map(span)), jerk, floor:fl, elbow:el, inhead:ih}); seq = null; }
    return out;
  });
  let bad = 0;
  for(const q of r){ const c = [['за больное место через', q.start, q.start <= T.start], ['держится', q.share, q.share >= T.share], ['корчится', q.writhe, q.writhe >= T.writhe], ['рывок', q.jerk, q.jerk <= T.jerk],
      ['под настил', q.floor, q.floor <= T.floor], ['сустав', q.elbow, q.elbow >= T.elbow], ['от центра головы', q.inhead, q.inhead >= T.inhead]], f = c.filter(x => !x[2]).length; bad += f;
    console.log((f ? '! ' : '  ') + (q.why + ' ' + q.id + (q.me ? '/красный' : '/синий')).padEnd(34) + c.map(x => (x[2] ? '' : '✖') + x[0] + ' ' + (+x[1]).toFixed(Math.abs(x[1]) < 10 ? 2 : 0)).join(' · ')); }
  console.log(bad || errs.length ? '✖ боль: мимо порога ' + bad : '✔ боль: держится за место удара, корчится, не дёргается и не проваливается', ' ошибок:', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
