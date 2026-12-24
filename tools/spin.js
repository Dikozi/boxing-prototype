// Удары ногой с разворотом тела — вертушка, пятка в корпус, круговой: мерим КОСТИ модели (g3Bones) вместе с разворотом
// тела, а не плоский скелет — contact.js разворота не видит вовсе.
// Было до правки (7a5a104): нога выстреливала прямо (дуга 14–40°), таз смотрел на
// соперника, а не боком, после попадания стопа висела у лица 415 мс.
const { chromium } = require('./pw');
const FILE = process.argv[2] || require('path').resolve(__dirname, '..', 'index.html');
const T = {
  arc:75,      // голова: дуга стопы вокруг опорной ноги за последние 130 мс, градусы; плюс — от зрителя вглубь, пяткой вперёд
  karc:50,     // круговой: дуга стопы, наоборот — из глубины к зрителю, подъёмом вперёд
  line:25,     // корпус: наоборот, пятка идёт прямо — не больше стольких градусов
  side:55,     // угол между «передом» таза и линией на соперника в касании: бьют боком
  hang:90,     // мс, которые стопа после удара стоит на месте в воздухе (выше 20 над настилом, медленнее 1.2 за кадр)
  stick:120,   // мс после удара, пока стопа касается соперника (ближе касания + 1.5)
  carry:9,     // голова: на сколько единиц стопа проносится вглубь за точку удара за 260 мс
  gap:1.6,     // отклонение от касания в кадре попадания, с учётом разворота
  slide:3.2,   // смещение опорной стопы за последние 200 мс до касания
  elbow:2.5,   // локоть выше плеча на замахе и в развороте, единиц
  look:45,     // за 60 мс до касания взгляд уже на цели, градусы
  neck:125,    // голова против груди: дальше шея не поворачивается (в стойке 71, через плечо на замахе ~115)
  jerk:9,      // смена скорости стопы в объёме за кадр вне ±40 мс от удара
  victim:24,   // голова: на сколько градусов удар разворачивает пропустившего
  dazed:480    // мс, пока голова пропустившего не вернулась к стойке на 4 единицы
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto('file://' + FILE); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const out = [], dg = 180 / Math.PI; drawStage = function(){}; cutStart = function(){}; r3d = false;
    window.requestAnimationFrame = () => 0; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    const wr = a => { while(a > 180) a -= 360; while(a < -180) a += 360; return a; }, D3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    for(const id of ['spinLand', 'kick']) for(const df of ['попал', 'блок', 'мимо']) for(const lvl of ['head', 'body']) for(const me of [0, 1]){
      if(df !== 'попал' && me) continue;
      game = 'klinch'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; for(const z of B){ z.breath = 0; z.driftN = 0; z.driftT = -9; z.drift = [0, 0]; } let ms = 7; Math.random = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; }; pacc = 0;   // дыхание и покачивание одинаковы от прогона к прогону
      lastT = 0; step(60);
      if(id === 'spinLand') B[me].charge = 'spin'; step(60); const spin = id === 'spinLand';
      const hit = df === 'попал', shut = df === 'блок', D = Math.round(ACT[id].dmg * (hit ? 1 : shut ? .5 : 0)), pair = (x, y) => me ? [y, x] : [x, y];
      const def = df === 'мимо' ? 'step' : (lvl === 'head') === hit ? 'bblock' : 'block';
      const rec = {round:1, choices:pair({id, lvl}, {id:def}), out:pair({type:'atk', dmg:D, mult:hit ? 1 : shut ? .5 : 0, why:'', ok:true}, {type:'def', dmg:0}),
                   hp:pair(100, 100 - D), st:[80, 80], ko:[false, false], before:{hp:[100, 100], st:[100, 100], pending:[null, null]}};
      const O0 = poseOf(B[1 - me]).head.x; let elbow = -99, elt = 0;
      const elb = J => { for(const a of J.arms){ const e = a.sh.y - a.el.y; if(e > elbow){ elbow = e; elt = seq ? seq.t - seq.imp : -999; } } };
      elb(poseOf(B[me]));
      playRound(rec, () => {}); const IMP = impactMs(rec), C = CONTACT[id], P = []; let g = 0;
      while(seq && g++ < 700){
        const t0 = seq.t; step(1); if(!seq || seq.t > IMP + 900) break; if(seq.t === t0) continue;
        const J = B[me].drawJ, O = B[1 - me].drawJ, q = g3Bones(J, B[me]), o = g3Bones(O, B[1 - me]), t = seq.t - IMP;
        if(t < 0) elb(J);
        /* Стопа в мире: сустав, а не центр сетки — у него сдвиг на носок. */
        const px = v3w(J.legs[0].foot), rot = v => { const y = B[me].yaw, c = Math.cos(y), s = Math.sin(y), w = v3sub(v, px); return v3add(px, [w[0] * c + w[2] * s, w[1], w[2] * c - w[0] * s]); };
        const ft = rot(v3w(J.legs[1].foot)), tgt = lvl === 'head' ? [O.head.x, FLOOR - O.head.y - .6, 0] : v3w({x:O.hip.x + (O.neck.x - O.hip.x) * .46, y:O.hip.y + (O.neck.y - O.hip.y) * .46});
        P.push({t, f:ft, s:px, tgt, px:q.pelvis.x, hx:q.head.x, ax:q.chest.x, hd:q.head.o, vx:o.pelvis.x, vcx:o.chest.x, ox:O.head.x, oy:O.head.y, G:v3w(O.arms[0].hand)});
      }
      const F = B[me].face0, at = P.find(q => q.t >= 0), pre = P.filter(q => q.t < 0), post = P.filter(q => q.t >= 0);
      const az = q => Math.atan2(q.f[2] - q.s[2], (q.f[0] - q.s[0]) * F) * dg, near = P.filter(q => q.t > -130 && q.t <= at.t);
      let arc = 0; for(let i = 1; i < near.length; i++) arc += wr(az(near[i]) - az(near[i - 1]));
      const side = Math.acos(Math.max(-1, Math.min(1, at.px[0] * F))) * dg;
      let hang = 0, stick = 0; for(let i = 1; i < post.length; i++){ const q = post[i], e = q.t - post[i - 1].t, s = D3(q.f, post[i - 1].f) / Math.max(1, e) * 16.667;
        if(q.t > 40 && q.f[1] > 20 && s < 1.2) hang += e;
        if(D3(q.f, [q.ox, FLOOR - q.oy, 0]) < C.d + 1.5 || D3(q.f, q.tgt) < C.bd + 1.5) stick += e; }
      const zz = post.filter(q => q.t < 260).map(q => (q.f[2] - at.f[2]) * (spin ? -1 : 1)), carry = Math.max(...zz);
      const want = shut ? 6.8 : lvl === 'head' ? C.d : C.bd, gap = df === 'мимо' ? 0 : (shut ? Math.hypot(at.f[0] - at.G[0], at.f[1] - at.G[1], at.f[2] - at.G[2] * .5) : D3(at.f, at.tgt)) - want;
      const st = P.filter(q => q.t > -200 && q.t <= at.t); let slide = 0; for(const q of st) slide = Math.max(slide, Math.hypot(q.s[0] - st[st.length - 1].s[0], q.s[1] - st[st.length - 1].s[1]));
      const lk = pre.filter(q => q.t > -76)[0], ha = v => Math.atan2(v[2], v[0] * F) * dg, neck = Math.max(...pre.map(q => Math.abs(wr(ha(q.hx) - ha(q.ax))))), look = Math.abs(Math.atan2(lk.hx[2], lk.hx[0] * F) * dg);
      let jerk = 0, jt = 0, top = 0, tt = 0; const v = [];
      for(let i = 1; i < P.length; i++){ const e = (P[i].t - P[i - 1].t) / 16.667; if(e < .3){ P[i] = P[i - 1]; continue; } v.push([(P[i].f[0] - P[i - 1].f[0]) / e, (P[i].f[1] - P[i - 1].f[1]) / e, (P[i].f[2] - P[i - 1].f[2]) / e, P[i].t]); }
      for(let i = 1; i < v.length; i++){ const a = Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1], v[i][2] - v[i - 1][2]), sp = Math.hypot(v[i][0], v[i][1], v[i][2]); if(sp > top){ top = sp; tt = v[i][3]; } if(Math.abs(v[i][3]) > 40 && a > jerk){ jerk = a; jt = v[i][3]; } }
      const V0 = -F, fa = q => Math.atan2(q.vcx[2], q.vcx[0] * V0) * dg, vic = Math.max(...post.map(q => Math.abs(wr(fa(q) - fa(pre[pre.length - 1])))));
      let back = 0; for(const q of post) if(Math.abs(q.ox - O0) > 4) back = q.t;
      out.push({spin, id:(spin ? 'с разворота/' : 'круговой/') + df + '/' + (lvl === 'head' ? 'голова' : 'корпус') + '/' + (me ? 'красный' : 'синий'), hit, shut, head:lvl === 'head', arc:-arc, side, hang, stick, carry, gap, slide, elbow, elt, look, neck, jerk, jt, top, tt, vic, back}); seq = null;
    }
    return out;
  });
  let bad = 0; const n = (v, d) => v.toFixed(d || 0);
  for(const q of r){
    const L = [
      !q.spin ? ['дуга', -q.arc, -q.arc >= T.karc] : q.head ? ['дуга', q.arc, q.arc >= T.arc] : ['прямо', q.arc, Math.abs(q.arc) <= T.line],
      ['боком', q.side, q.side >= T.side], ['висит', q.hang, q.hang <= T.hang], ['липнет', q.stick, q.shut || q.stick <= T.stick], ['касание', q.gap, Math.abs(q.gap) <= T.gap],
      ['опора', q.slide, q.slide <= T.slide], ['локоть', q.elbow, q.elbow <= T.elbow], ['взгляд', q.look, q.look <= T.look], ['шея', q.neck, q.neck <= T.neck], ['рывок', q.jerk, q.jerk <= T.jerk]];
    if(q.head && !q.shut) L.push(['пронос', q.carry, q.carry >= T.carry]);
    if(q.hit && q.head) L.push(['развернуло', q.vic, q.vic >= (q.spin ? T.victim : 15)]);
    if(q.hit) L.push(['приходит в себя', q.back, q.back >= (q.spin ? T.dazed : 380)]);
    const w = L.filter(x => !x[2]).length; bad += w;
    console.log((w ? '! ' : '  ') + q.id.padEnd(34) + L.map(x => (x[2] ? '' : '✖') + x[0] + ' ' + n(x[1], Math.abs(x[1]) < 20 ? 1 : 0)).join(' · ') + ` · локоть в ${n(q.elt)}, рывок в ${n(q.jt)}, пик ${n(q.top, 1)} в ${n(q.tt)}`);
  }
  console.log(bad || errs.length ? `✖ разворот: мимо порога ${bad} ` + (errs[0] || '') : `✔ разворот: вертушка и круговой идут дугой, пятка в корпус — прямо, нога не виснет, пропустившего разворачивает`);
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
