// Судья. На гонг стоит между бойцами и разводит их руками, к первому удару его
// в кадре нет; у лежащего рубит рукой на каждую цифру счёта; в конце держит
// победителя за руку над головой. Кадры шагаются вручную. До правки судьи не было.
const { chromium } = require('./pw');
const FILE = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const GRIP = 3.2;        // от ладони судьи до руки победителя
const OVER = 7;          // насколько поднятая перчатка выше головы
const SLIP = 1.3;        // опорная стопа за кадр, единиц
const SKIP = 36;         // кадров от пропуска до первой цифры: полсекунды паузы и всё
const BODY = 3.2;        // голова за кадр: не телепортируется
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const run = async (name, vw, vh) => {
    const p = await b.newPage({viewport:{width:vw, height:vh}}); p.on('pageerror', e => errs.push(name + ' ' + e)); await p.goto(FILE); await p.waitForTimeout(500);
    await p.evaluate(() => { game = 'box'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; revealDone = false; render(); ring.classList.add('full'); fitCanvas(); film = false; r3d = true; g3Init(); });
    await p.waitForTimeout(600);                            // кольцо разворачивается стилем: размер кадра готов не сразу
    const r = await p.evaluate(() => {
      fitCanvas(); const half = VW / SC / 2;
      window.requestAnimationFrame = () => 0; drawStage = () => {}; let now = 1e7, prev = null; const M = {slip:0, body:0, seen:0}, mats = o => g3Bones(poseOf(o), o);
      const inside = (x, m) => Math.abs(x - viewCx()) < refHalf() - m;
      const adv = n => { while(n-- > 0){ now += 16.667; frame(now); const s = REF.st;
        if(s.on && prev && prev.on && prev.m !== 'cut' && !(s.m === 'raise' && prev.m !== 'raise')){ const J = REF.J; M.body = Math.max(M.body, Math.hypot(J.head.x - prev.h.x, J.head.y - prev.h.y));
          for(let k = 0; k < 2; k++){ const f = J.legs[k].foot, q = prev.f[k]; if(f.y > FLOOR - .35 && q.y > FLOOR - .35) M.slip = Math.max(M.slip, Math.abs(f.x - q.x)); } }
        prev = {on:s.on, m:s.m, h:{x:REF.J.head.x, y:REF.J.head.y}, f:REF.J.legs.map(l => ({x:l.foot.x, y:l.foot.y}))}; } };
      const rec = (id, dmg, o) => Object.assign({round:1, choices:[{id, lvl:'head'}, {id:'step'}], out:[{type:'atk', dmg, mult:1, why:'', ok:true}, {type:'def', dmg:0}], hp:[100, 100 - dmg], st:[80, 60], ko:[false, false], before:{hp:[100, 100], st:[100, 90], pending:[null, null]}}, o);
      const out = {}; adv(30);
      /* гонг */
      const g1 = rec('jab', 20, {eyes:'gong'}); let imp = 0; introStart(g1, () => { playRound(g1, () => {}); imp = impactMs(g1); });
      let g = 0; while(intro && !(intro.s === 2 && intro.t > 2 * INTRO_A + 330) && g++ < 400) adv(1);
      const q = mats(REF); out.gong = {m:REF.st.m, x:REF.base, seen:refSeen(), reach:[q.pelvis.o[0] - Math.min(q.hand0.o[0], q.hand1.o[0]), Math.max(q.hand0.o[0], q.hand1.o[0]) - q.pelvis.o[0]]};
      g = 0; while(!seq && g++ < 400) adv(1); let worst = 0; g = 0; while(seq && seq.t < imp && g++ < 400) adv(1);
      out.clear = Math.min(Math.abs(REF.base - B[0].J.hip.x), Math.abs(REF.base - B[1].J.hip.x)); out.gone = !refSeen() || !REF.st.on; out.imp = REF.st.on ? REF.base : null; g = 0; while(seq && g++ < 900) adv(1); adv(60);
      /* счёт, встал на шестой */
      playRound(rec('crossLand', 50, {hp:[100, 0], ko:[false, true], fell:[false, true], kdN:[0, 1], rise:[0, 6]}), () => {}); g = 0; while(!(seq.cnt && seq.cnt.t >= 0) && g++ < 900) adv(1);
      const d = B[1], J = d.drawJ || d.J; out.count = {dx:Math.abs(REF.base - J.hip.x), seen:refSeen() && inside(REF.base, 4), beats:0, n:0};
      let lo = 0, was = -1; g = 0; while(seq.cnt && seq.cnt.done == null && g++ < 1500){ const n0 = seq.cnt.n; adv(1); if(!seq.cnt) break; const y = REF.J.arms[0].hand.y - REF.J.neck.y;
        if(y > 6 && was !== seq.cnt.n){ was = seq.cnt.n; out.count.beats++; } if(y < -10) lo++; out.count.n = seq.cnt.n; } out.count.up = lo;
      g = 0; while(seq && g++ < 900) adv(1); adv(150); out.after = refSeen() ? REF.base : 0;
      /* пропустил сцену — судья уже у лежащего, и счёт его не ждёт */
      resetRing(); adv(5); playRound(rec('crossLand', 50, {hp:[100, 0], ko:[false, true], fell:[false, true], kdN:[0, 1], winded:[false, false]}), () => {}); adv(10); skipSeq(); g = 0; while(seq.cnt && !seq.cnt.n && g++ < 300) adv(1);
      out.skip = {n:g, dx:Math.abs(REF.base - (B[1].drawJ || B[1].J).hip.x)}; g = 0; while(seq && g++ < 900) adv(1); adv(30);
      /* нокаут и поднятая рука */
      const w = rec('crossLand', 50, {hp:[100, 0], ko:[false, true], win:{i:0, pose:4}}); let ended = false; playRound(w, () => { ended = true; }); g = 0; let stop = 0; while(!B[0].win && g++ < 900){ adv(1); if(REF.st.on && REF.st.m === 'stop') stop++; } out.stop = stop;
      g = 0; while(B[0].win && B[0].win.t < WIN_MS + 1500 && g++ < 900) adv(1);
      const W = mats(B[0]), R = mats(REF), h = W.hand0.o, e2 = W.armL0.o, rh = R.hand1.o.slice(); rh[2] += REF_Z; let grip = 1e9; for(let u = 0; u <= 1; u += .05) grip = Math.min(grip, Math.hypot(...[0, 1, 2].map(a => rh[a] - (h[a] + (e2[a] - h[a]) * u))));
      out.raise = {grip, over:h[1] - W.head.o[1], seen:inside(W.head.o[0], 6) && inside(R.head.o[0], 6), apart:Math.abs(W.head.o[0] - R.head.o[0]), top:(FLOOR - h[1] - 7 - viewCy()) * viewSc() + VH / 2};
      g = 0; while(seq && g++ < 900) adv(1); phase = 'over'; adv(120); out.over = {seen:inside(B[0].J.head.x, 5) && inside(REF.J.head.x, 4), m:REF.st.m, ended};
      resetRing(); out.reset = REF.st.on; adv(5); out.idle = refSeen();
      /* плоские бойцы: судьи нет, сцена победы прежняя */
      r3d = false; playRound(w, () => {}); g = 0; let any = 0; while(seq && g++ < 1200){ adv(1); if(REF.st.on) any++; } out.flat = {any, raised:!!(B[0].win && B[0].win.raised)};
      out.half = half; return Object.assign(out, M);
    });
    console.log(name + ', полукадр ' + r.half.toFixed(0));
    say(r.gong.m === 'part' && r.gong.seen && Math.abs(r.gong.x - 84) < 4 && Math.min(...r.gong.reach) >= 10, 'гонг: стоит между бойцами (x ' + r.gong.x.toFixed(0) + '), руки в стороны на ' + r.gong.reach.map(v => v.toFixed(0)).join(' и '));
    say(r.gone || r.clear > 45, 'к первому удару ' + (r.gone ? 'его в кадре нет' : 'отошёл на ' + r.clear.toFixed(0)));
    say(r.count.seen && r.count.dx < 30 && r.count.dx > 6, 'счёт: стоит у лежащего, от таза ' + r.count.dx.toFixed(0));
    say(r.skip.n <= SKIP && r.skip.dx < 30, 'пропуск сцены: первая цифра через ' + r.skip.n + ' кадров (порог ' + SKIP + '), судья от таза ' + r.skip.dx.toFixed(0));
    say(r.count.beats === r.count.n && r.count.n === 6 && r.count.up >= 4 * r.count.n, 'счёт: цифр ' + r.count.n + ', взмахов ' + r.count.beats);
    say(!r.after || Math.abs(r.after - 84) > 80, 'после счёта ' + (r.after ? 'стоит у канатов (x ' + r.after.toFixed(0) + ')' : 'ушёл из кадра'));
    say(r.stop > 20, 'нокаут без счёта: останавливает бой, кадров ' + r.stop);
    say(r.raise.grip <= GRIP && r.raise.over >= OVER, 'победа: держит за руку (' + r.raise.grip.toFixed(1) + '), перчатка выше головы на ' + r.raise.over.toFixed(1));
    say(r.raise.seen && r.raise.apart > 9 && r.raise.top > 0, 'победа: оба в кадре целиком, между головами ' + r.raise.apart.toFixed(0) + ', до верха кадра ' + r.raise.top.toFixed(0) + ' px');
    say(r.over.seen && r.over.m === 'raise' && r.over.ended, 'экран итога: оба остаются на виду');
    say(!r.reset && !r.idle, 'новый бой начинается без судьи');
    say(r.slip <= SLIP && r.body <= BODY, 'походка: стопа скользит на ' + r.slip.toFixed(2) + ', голова за кадр ' + r.body.toFixed(2));
    say(!r.flat.any && !r.flat.raised, 'плоские бойцы: судьи нет, сцена победы прежняя');
    await p.close();
  };
  await Promise.all([run('телефон 390×844', 390, 844), run('лёжа 844×390', 844, 390)]);
  say(!errs.length, 'ошибок нет ' + (errs[0] || ''));
  await b.close(); console.log(bad ? '✖ судья: провалов ' + bad : '✔ судья: разводит, считает, поднимает руку и не мешает удару'); process.exit(bad ? 1 : 0);
})();
