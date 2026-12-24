// Реакция на пропущенный удар рукой: мерим КОСТИ модели (g3Bones), кадры шагаются вручную — число не зависит от машины.
// Было до правки (b45210f): после кросса соперник за 180 мс возвращался лицом в перчатку, висевшую в воздухе.
const { chromium } = require('./pw');
const FILE = process.argv[2] || require('path').resolve(__dirname, '..', 'index.html');
// dazed — мс, пока голова смещена больше чем на 35% отлёта (от позы перед ударом, стойки и пути между ними); off — отлёт головы, единиц; turn — разворот лица, градусы:
// плюс — от зрителя вглубь (хук спереди), минус — к зрителю (кросс с дальней стороны); up — запрокинута; fold — складывается вперёд
const T = {
  'jab/head':      {dazed:[90, 420],  off:3,  up:8},
  'jab/body':      {fold:8},
  'hook/head':     {dazed:[380, 900], off:7,  turn:40},
  'hook/body':     {dazed:[380, 900], fold:22},
  'uppercut/head': {dazed:[430, 950], off:8,  up:35},
  'uppercut/body': {dazed:[430, 950], fold:28},
  'crossLand/head':{dazed:[620, 1100], off:13, turn:-32, up:10},
  'kick/head':{}, 'kick/body':{}, 'spinLand/head':{}, 'spinLand/body':{}      // реакцию меряет spin.js, здесь — только ноги пропустившего
};
const ALL = {
  stick:130,   // мс после удара, пока перчатка касается соперника (ближе касания + 1.5) — кулак не висит у лица
  into:3.5,    // на сколько единиц голова, возвращаясь, заезжает вперёд за свою стойку
  home:420,    // мс, за которые бьющая рука возвращается к своему подбородку (ближе 15 единиц)
  jerk:4.5,    // смена скорости головы за кадр вне ±50 мс от удара: в рапиде физика шагала раз в три кадра, и тело шло рывками
  floor:.8,    // стопа пропустившего не уходит под настил
  base:9,      // между стопами не меньше стольких единиц (в стойке 24): ноги не сходятся вместе
  drag:2.2,    // стоящая на настиле стопа не едет: единиц за кадр
  room:16,     // голова складывающегося не входит в бьющего: от её центра до оси его корпуса и до центра головы (радиус головы 5.3)
  behind:7,    // перчатка пропустившего не уходит за спину: единиц позади оси корпуса, поперёк неё
  bone:1       // кости держат длину: кукла пружинит в шарнирах до 0.6, это не видно
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto('file://' + FILE); await p.waitForTimeout(500);
  const r = await p.evaluate(keys => {
    const out = [], dg = 180 / Math.PI; drawStage = function(){}; cutStart = function(){}; r3d = false;
    window.requestAnimationFrame = () => 0; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    const wr = a => { while(a > 180) a -= 360; while(a < -180) a += 360; return a; }, L3 = (a, c) => Math.hypot(a.x - c.x, a.y - c.y, (a.z || 0) - (c.z || 0));
    for(const key of keys) for(const me of [0, 1]){
      const [id, lvl] = key.split('/');
      game = 'klinch'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; for(const z of B){ z.breath = 0; z.driftN = 0; z.driftT = -9; z.drift = [0, 0]; } let ms = 7; Math.random = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; }; pacc = 0;   // дыхание и покачивание одинаковы от прогона к прогону
      lastT = 0; step(60);
      B[me].charge = id === 'crossLand' ? 'cross' : id === 'spinLand' ? 'spin' : B[me].charge; step(60);
      const D = dmgOf({id, lvl}), pair = (x, y) => me ? [y, x] : [x, y];
      const rec = {round:1, choices:pair({id, lvl}, {id:lvl === 'head' ? 'bblock' : 'block'}), out:pair({type:'atk', dmg:D, mult:1, why:'', ok:true}, {type:'def', dmg:0}),
                   hp:pair(100, 100 - D), st:[80, 80], ko:[false, false], before:{hp:[100, 100], st:[100, 100], pending:[null, null]}};
      const V = B[1 - me], A = B[me], f = A.face0, O0 = poseOf(V), h0 = {x:O0.head.x, y:O0.head.y}, ld = leadOf(id), C = CONTACT[id], P = [];
      playRound(rec, () => {}); const I = impactMs(rec); let g = 0, bone = 0;
      while(seq && g++ < 700){
        const t0 = seq.t; step(1); if(!seq || seq.t > I + 1500) break; if(seq.t === t0) continue;
        const J = V.drawJ, K = A.drawJ, q = g3Bones(J, V), t = seq.t - I;
        for(let k = 0; k < 2; k++) bone = Math.max(bone, Math.abs(L3(J.arms[k].sh, J.arms[k].el) - UPARM), Math.abs(L3(J.legs[k].hip, J.legs[k].knee) - THIGH), Math.abs(L3(J.legs[k].knee, J.legs[k].foot) - SHIN));
        const h = K.arms[ld].hand, bx = J.hip.x + (J.neck.x - J.hip.x) * .46, by = J.hip.y + (J.neck.y - J.hip.y) * .46;
        const seg = (a, c) => { const ux = c.x - a.x, uy = c.y - a.y, s = Math.max(0, Math.min(1, ((J.head.x - a.x) * ux + (J.head.y - a.y) * uy) / (ux * ux + uy * uy))); return Math.hypot(J.head.x - a.x - ux * s, J.head.y - a.y - uy * s); };
        /* поперёк корпуса, а не по горизонтали: у согнутого пополам горизонталь врёт */
        const ux = J.neck.x - J.hip.x, uy = J.neck.y - J.hip.y, ul = Math.hypot(ux, uy); let bh = -99;
        for(const a of J.arms){ const hx = a.hand.x - J.hip.x, hy = a.hand.y - J.hip.y, u = (hx * ux + hy * uy) / (ul * ul); if(u > -.2 && u < 1.6) bh = Math.max(bh, (-hx * uy + hy * ux) / ul * f); }
        P.push({t, bh, room:Math.min(seg(K.hip, K.neck), L3(J.head, K.head)), x:J.head.x, y:J.head.y, hx:q.head.x, hy:q.head.y, dh:L3(h, J.head), db:L3(h, {x:bx, y:by, z:0}), own:L3(h, {x:K.head.x + 4 * f, y:K.head.y + 5, z:0}),
                ln:Math.atan2((J.neck.x - J.hip.x) * f, J.hip.y - J.neck.y) * dg, hipx:J.hip.x, F:J.legs.map(z => ({x:z.foot.x, y:z.foot.y}))});
      }
      const pre = P.filter(q => q.t < 0), post = P.filter(q => q.t >= 0), l = pre[pre.length - 1];
      const az = q => Math.atan2(q.hx[2], -q.hx[0] * f) * dg, el = q => Math.asin(Math.max(-1, Math.min(1, q.hx[1]))) * dg;
      const sx = l.x - h0.x, sy = l.y - h0.y, sl = sx * sx + sy * sy || 1;       // расстояние до пути «поза перед ударом — стойка»
      const away = q => { const u = Math.max(0, Math.min(1, ((q.x - h0.x) * sx + (q.y - h0.y) * sy) / sl)); return Math.hypot(q.x - h0.x - sx * u, q.y - h0.y - sy * u); }, peak = Math.max(...post.map(away));
      let dazed = 0, stick = 0, jerk = 0, jt = 0, home = 9999, turn = 0;
      for(let i = 1; i < post.length; i++){ const q = post[i], e = q.t - post[i - 1].t;
        if(away(q) > .35 * peak) dazed = q.t;
        if(lvl === 'head' ? q.dh < C.d + 1.5 : q.db < C.bd + 1.5) stick += e;
        if(home === 9999 && q.t > 40 && q.own < 15) home = q.t;
        const w = -wr(az(q) - az(l)); if(q.t < 420 && Math.abs(w) > Math.abs(turn)) turn = w; }
      for(let i = 2; i < P.length; i++){ const a = P[i - 2], c = P[i - 1], d = P[i], e1 = (c.t - a.t) / 16.667, e2 = (d.t - c.t) / 16.667; if(e1 < .3 || e2 < .3 || Math.abs(d.t) < 50 || Math.abs(c.t) < 50) continue;
        const j = Math.hypot((d.x - c.x) / e2 - (c.x - a.x) / e1, (d.y - c.y) / e2 - (c.y - a.y) / e1); if(j > jerk){ jerk = j; jt = d.t; } }
      let floor = -99, base = 99, drag = 0, dt = 0;
      for(let i = 1; i < post.length; i++){ const q = post[i], w = post[i - 1], e = (q.t - w.t) / 16.667; floor = Math.max(floor, q.F[0].y - FLOOR, q.F[1].y - FLOOR); base = Math.min(base, (q.F[1].x - q.F[0].x) * f);
        if(e > .3) for(const k of [0, 1]) if(q.F[k].y > FLOOR - .5 && w.F[k].y > FLOOR - .5){ const s = Math.abs(q.F[k].x - w.F[k].x) / e; if(s > drag){ drag = s; dt = q.t; } } }
      const behind = Math.max(...post.map(q => q.bh)), bt = post.find(q => q.bh === behind).t;
      let room = 99, rt = 0; for(const q of post) if(q.room < room){ room = q.room; rt = q.t; }
      const near = post.filter(q => q.t < 420), off = Math.max(...near.map(q => (q.x - l.x) * f)), into = Math.max(0, ...post.filter(q => q.t > 120).map(q => (Math.min(h0.x * f, l.x * f) - q.x * f) - (lvl === 'body' && q.t < 1000 ? 99 : 0)));
      const up = Math.max(...near.map(q => el(q) - el(l))), fold = Math.max(...near.map(q => l.ln - q.ln)), hip = Math.max(...post.map(q => (q.hipx - l.hipx) * f));
      out.push({key, me, turn, dazed, stick, home, jerk, jt, off, into, up, fold, hip, bone, floor, base, drag, dt, room, rt, behind, bt, leg:!!C.leg, curve:[60, 120, 180, 240, 360, 480, 700, 900].map(t => { const q = post.find(z => z.t >= t); return q ? Math.round((q.x - h0.x) * f) : '-'; })});
    }
    return out;
  }, Object.keys(T));
  let bad = 0; const n = (v, d) => v.toFixed(d || 0);
  for(const q of r){
    const t = T[q.key], tn = q.turn, L = [];
    if(t.dazed) L.push(['приходит в себя', q.dazed, q.dazed >= t.dazed[0] && q.dazed <= t.dazed[1]]);
    if(t.off) L.push(['отлёт', q.off, q.off >= t.off]);
    if(!q.leg) L.push(['разворот', tn, !t.turn || (t.turn > 0 ? tn >= t.turn : tn <= t.turn)]);
    if(t.up) L.push(['вверх', q.up, q.up >= t.up]);
    if(t.fold) L.push(['сложился', q.fold, q.fold >= t.fold]);
    if(!q.leg) L.push(['липнет', q.stick, q.stick <= ALL.stick], ['рука дома', q.home, q.home <= ALL.home], ['навстречу', q.into, q.into <= ALL.into], ['рывок', q.jerk, q.jerk <= ALL.jerk]);
    L.push(['под настил', q.floor, q.floor <= ALL.floor], ['стойка', q.base, q.base >= ALL.base], ['едет', q.drag, q.drag <= ALL.drag], ['зазор', q.room, q.room >= ALL.room], ['за спиной', q.behind, q.behind <= ALL.behind], ['кости', q.bone, q.bone <= ALL.bone]);
    const w = L.filter(x => !x[2]).length; bad += w;
    console.log((w ? '! ' : '  ') + (q.key + '/' + (q.me ? 'красный' : 'синий')).padEnd(26) + L.map(x => (x[2] ? '' : '✖') + x[0] + ' ' + n(x[1], Math.abs(x[1]) < 10 ? 1 : 0)).join(' · ') + ' · таз ' + n(q.hip, 1) + ' · рывок в ' + n(q.jt) + ', зазор в ' + n(q.rt) + ', за спиной в ' + n(q.bt) + ' · ход головы ' + q.curve.join(' '));
  }
  if(errs.length){ bad += errs.length; console.log('ошибки', errs.slice(0, 2)); }
  console.log(bad ? '✖ реакция на удары рукой: мимо порога ' + bad : '✔ реакция: чем тяжелее удар, тем дольше приходит в себя, лицо уводит по ходу удара, кулак не висит');
  await b.close(); process.exit(bad ? 1 : 0);
})();
