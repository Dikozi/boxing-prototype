// Контакт: в момент попадания поверхность перчатки (стопы) касается поверхности
// тела, до и после неё конечность не проходит сквозь соперника, а сама поправка
// не дёргает бойца. Кадры шагаются вручную по 16.7 мс — от загрузки машины
// результат не зависит.
// Было до поправки (a422fa9): кросс входил в лицо (4.3 при честных ~9.5), нога
// не доставала (13.2), рывок кисти 3.7, скорость головы бьющего 5.6.
const { chromium } = require('./pw');
const FILE = process.argv[2] || require('path').resolve(__dirname, '..', 'index.html');
const GAP = 1.0;       // отклонение от касания в кадре попадания
const DEEP = 2.2;      // насколько глубже касания конечность может войти за весь размен
const JERK = 6;        // смена скорости кисти за кадр вне ±40 мс от удара
const RAG = 3;         // сдвиг кисти и стопы побитого в кадре, где поза отдана физике (замер 1.2; с перекрытой wrapA было 28)
const LONG = .5;       // вылет руки в касании, доля полной длины: рука не складывается в плечо
const BODY = 7;        // скорость головы бьющего, единиц за кадр: таз не телепортируется
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:390, height:844}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto('file://' + FILE); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const out = []; drawStage = function(){};  r3d = false;
    window.requestAnimationFrame = () => 0; let now = 1e6; const step = n => { for(let i = 0; i < n; i++){ now += 16.667; frame(now); } };
    /* Обычное тело и все соперники карьеры: у широкого кулак не тонет в животе,
       перед худым не висит. Внешность получают оба — бьют и его, и он. */
    for(const lk of [null].concat(CAREER.map(c => c.sk.look))) for(const id of ['jab', 'hook', 'uppercut', 'crossLand', 'kick', 'spinLand']) for(const lvl of ['head', 'body', 'блок']) for(const me of [0, 1]){
      if(lvl === 'блок' && me) continue;
      SKIN[0].look = SKIN[1].look = lk; game = 'klinch'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; lastT = 0; step(60);
      if(id === 'crossLand') B[me].charge = 'cross'; if(id === 'spinLand') B[me].charge = 'spin'; step(40);
      const shut = lvl === 'блок', D = ACT[id].dmg * (shut ? .5 : 1), pair = (x, y) => me ? [y, x] : [x, y];
      const rec = {round:1, choices:pair({id, lvl:shut ? 'head' : lvl}, {id:lvl === 'head' ? 'bblock' : 'block'}), out:pair({type:'atk', dmg:D, mult:1, why:'', ok:true}, {type:'def', dmg:0}),
                   hp:pair(100, 100 - D), st:[80, 80], ko:[false, false], before:{hp:[100, 100], st:[100, 100], pending:[null, null]}};
      playRound(rec, () => {});
      const C = CONTACT[id], leg = !!C.leg, k = leg ? 1 : leadOf(id), IMP = impactMs(rec), P = [], want = shut ? (leg ? 6.8 : 7.6) : (lvl === 'head' ? C.d : C.bd) + girth(1 - me, lvl === 'head');
      let rag = 0, pD = null, ext = 0, nt = 0, near = 1e9, at = null, g = 0;
      while(seq && g++ < 500){
        const t0 = seq.t; step(1); if(!seq || seq.t > IMP + 420) break; if(seq.t === t0) continue;
        const J = B[me].drawJ || poseOf(B[me]), O = B[1 - me].drawJ || poseOf(B[1 - me]), h = leg ? J.legs[1].foot : J.arms[k].hand;
        const cx0 = lvl === 'head' ? O.head.x : O.hip.x + (O.neck.x - O.hip.x) * .46, cy0 = lvl === 'head' ? O.head.y + .6 : O.hip.y + (O.neck.y - O.hip.y) * .46;
        const G = O.arms[0].hand;                 // передняя перчатка: в неё и приходит удар по блоку
        const d = shut ? Math.hypot(h.x - G.x, h.y - G.y, (h.z || 0) - (G.z || 0) * .5) : Math.hypot(h.x - cx0, h.y - cy0, h.z || 0);
        const A1 = leg ? J.legs[1] : J.arms[k], S1 = leg ? A1.hip : A1.sh; if(at === null && seq.t >= IMP) ext = Math.hypot(S1.x - h.x, S1.y - h.y, (S1.z || 0) - (h.z || 0)) / (leg ? THIGH + SHIN : REACH);
        if(d - want < near){ near = d - want; nt = seq.t - IMP; } if(at === null && seq.t >= IMP) at = d - want;
        /* Первый кадр куклы рисуется ДО первого шага физики: он обязан совпасть с позой. */
        const D = B[1 - me], tips = [O.arms[0].hand, O.arms[1].hand, O.legs[0].foot, O.legs[1].foot];
        if(pD && D.rd && !pD.rd) tips.forEach((a, i) => { rag = Math.max(rag, Math.hypot(a.x - pD.t[i].x, a.y - pD.t[i].y)); });
        pD = {rd:!!D.rd, t:tips.map(a => ({x:a.x, y:a.y}))};
        P.push([seq.t, h.x, h.y, h.z || 0, J.head.x, J.head.y]);
      }
      let v = [], jerk = 0, jt = 0, body = 0;
      for(let i = 1; i < P.length; i++){ const e = (P[i][0] - P[i - 1][0]) / 16.667; if(e < .3) { P[i] = P[i - 1]; continue; }
        v.push([(P[i][1] - P[i - 1][1]) / e, (P[i][2] - P[i - 1][2]) / e, (P[i][3] - P[i - 1][3]) / e, P[i][0]]); body = Math.max(body, Math.hypot(P[i][4] - P[i - 1][4], P[i][5] - P[i - 1][5]) / e); }
      for(let i = 1; i < v.length; i++){ const a = Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1], v[i][2] - v[i - 1][2]); if(Math.abs(v[i][3] - IMP) > 40 && a > jerk){ jerk = a; jt = v[i][3] - IMP; } }
      out.push({id:id + '/' + lvl + '/' + (me ? 'красный' : 'синий') + (lk ? ' ' + CAREER.find(c => c.sk.look === lk).n : ''), at, near, nt, ext, jerk, jt, body, rag}); seq = null;
    }
    return out;
  });
  let bad = 0; const f = v => (v >= 0 ? '+' : '') + v.toFixed(1);
  console.log('удар'.padEnd(40) + 'касание  глубже (мс)    рывок (мс)     голова   вылет   кукла');
  for(const q of r){ const ok = Math.abs(q.at) <= GAP && (/блок/.test(q.id) || q.near >= -DEEP) && q.ext >= LONG && q.jerk <= JERK && q.body <= BODY && q.rag <= RAG; if(!ok) bad++;
    if(!ok || !/ [А-Я]/.test(q.id)) console.log((ok ? '  ' : '! ') + q.id.padEnd(38) + f(q.at).padStart(6) + f(q.near).padStart(8) + (' (' + Math.round(q.nt) + ')').padEnd(7) + q.jerk.toFixed(1).padStart(7) + (' (' + Math.round(q.jt) + ')').padEnd(8) + q.body.toFixed(1).padStart(8) + q.ext.toFixed(2).padStart(8) + q.rag.toFixed(1).padStart(8)); }
  console.log(bad || errs.length ? `✖ контакт: мимо порога ${bad} из ${r.length}` + (errs[0] || '')
                    : `✔ контакт: все ${r.length} ударов касаются поверхности (±${GAP}), не прошивают тело и не дёргаются`);
  /* Партер: удары сверху. «Град ударов» бил воздух на 13 единиц выше головы — рука короче расстояния до лежащего. */
  const G = await p.evaluate(() => { introStart = (r, th) => th(); drawStage = () => {}; window.requestAnimationFrame = () => 0; const out = [], W = {guard:['gpunch', 'gbody'], side:['elbow'], mount:['pound'], back:['bpunch']}; let now = 5e6; const st = () => { now += 16.667; frame(now); };
    for(const pos in W) for(const id of W[pos]) for(const top of [0, 1]){ game = 'mma'; mode = 'pvp'; newFight(); resetRing(); GR.pos = pos; GR.top = top; setRP(pos, top, null); phase = 'reveal'; revealDone = false; round = 3; rngS = fightSeed = 9; choices = []; choices[top] = {id}; choices[1 - top] = {id:legal(1 - top).find(x => ACT[x].kind !== 'defense')};
      for(let i = 0; i < 60; i++) st(); resolveRound(); const dmg = lastRec.out[top].dmg; playRound(lastRec, () => {}); let at = null, near = 99, g = 0; while(seq && seq.t < seq.imp + 450 && g++ < 600){ st(); if(!seq) break; const h = (B[top].drawJ || poseOf(B[top])).arms[1].hand, V = B[1 - top].drawJ || poseOf(B[1 - top]), m = id === 'gbody' ? {x:(V.hip.x + V.neck.x) / 2, y:(V.hip.y + V.neck.y) / 2} : V.head, d = Math.hypot(h.x - m.x, h.y - m.y) - 9.3; if(at == null && seq.t >= seq.imp) at = d; if(seq.t > seq.imp && RP.pos === pos && RP.top === top) near = Math.min(near, d); }
      out.push({id:id + '/' + (top ? 'красный' : 'синий'), at, near, dmg}); seq = null; } return out; });
  for(const q of G) if(!(q.dmg > 0) || Math.abs(q.at) > GAP || q.near < -2){ bad++; console.log('! партер ' + q.id + ': касание ' + f(q.at) + ', глубже ' + f(q.near) + ', урон ' + q.dmg); }
  console.log((bad ? '✖' : '✔') + ' партер: ' + G.length + ' ударов сверху, касание ' + f(Math.min(...G.map(q => q.at))) + '…' + f(Math.max(...G.map(q => q.at))) + ' (порог ±' + GAP + '), внутрь не глубже ' + f(Math.min(...G.map(q => q.near))) + ' (порог −2)');
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
