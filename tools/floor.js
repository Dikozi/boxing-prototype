/* Никто не проваливается сквозь настил, сцена не виснет, победитель в конце не лежит.
   1. Целые бои обоих видов на разной частоте кадров (120, 60, 30, рваная): ни один
      нарисованный сустав не ниже настила, кости ног не растягиваются.
   2. Отброс от удара в голову, когда сам бил ногой: таз не проседает до пола,
      а поднятая стопа не прыгает на настил за кадр.
   3. ММА: каждая пара ходов из каждой позиции доигрывается без ошибок.
   4. Победитель, который падал в решающем размене, в повторе «лучший момент» не лежит. */
const { chromium } = require('./pw');
const FILE = process.env.F || 'file://' + require('path').resolve(__dirname, '../index.html');
const LIM = {deep:.5, bone:.06, sag:9, foot:700, err:0, hung:0, down:0, jump:7};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const say = (ok, t) => { console.log((ok ? '  ✔ ' : '  ✖ ') + t); if(!ok) bad++; };
  const page = async () => {
    const p = await (await b.newContext({viewport:{width:393, height:660}})).newPage();
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(FILE); await p.waitForTimeout(250);
    await p.evaluate(() => {
      window.now = 1e6; drawStage = () => {}; introStart = (r, th) => th();
      window.seed = s => { let ms = s; Math.random = () => { ms = (ms + 0x6D2B79F5) | 0; let q = Math.imul(ms ^ (ms >>> 15), 1 | ms); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
      window.st = dt => { now += dt; frame(now); };
      window.act = s => { const [id, l] = s.split('/'); return l ? {id, lvl:l} : {id}; };
      window.fresh = g => { game = g; mode = 'pvp'; pick = ['allrnd', 'allrnd']; newFight(); resetRing(); phase = 'reveal'; revealDone = false; };
      window.tapUp = () => { const c = seq && seq.cnt; if(c) c.who.forEach((w, i) => { if(w && w.me && w.out == null && c.n >= 2 && !(w.lock > 0)){ w.x = .5; cntTap(i); } }); };
      window.D = i => B[i].drawJ || poseOf(B[i]);
      const len = (a, q) => Math.hypot(a.x - q.x, a.y - q.y, (a.z || 0) - (q.z || 0));
      window.look = o => { for(let i = 0; i < 2; i++){
        const J = D(i), P = [['таз', J.hip, 3], ['шея', J.neck, 2], ['голова', J.head, 3]];
        for(let k = 0; k < 2; k++){ P.push(['колено', J.legs[k].knee, 0], ['стопа', J.legs[k].foot, 0], ['локоть', J.arms[k].el, 0], ['кисть', J.arms[k].hand, 0]);
          const L = J.legs[k], e = Math.max(Math.abs(len(L.hip, L.knee) / THIGH - 1), Math.abs(len(L.knee, L.foot) / SHIN - 1)); if(e > o.bone) { o.bone = e; o.bw = o.tag + (B[i].rd ? ' ' + B[i].rd.phase : '') + (B[i].down ? ' лежит' : ''); } }
        for(const [n, q, r] of P){ const y = q.y + r - FLOOR; if(y > o.deep){ o.deep = y; o.who = n + ' ' + o.tag + (seq ? ' t' + Math.round(seq.t - seq.imp) : '') + (B[i].win ? ' победная поза' : ''); } if(y > .5) o.n++; } } o.fr++; };
    });
    return p;
  };
  const T0 = Date.now();
  /* 1 */
  const fights = Promise.all([['klinch', 8.333, 11], ['klinch', 0, 12], ['mma', 16.667, 13], ['mma', 0, 14]].map(async ([g, dt, s]) => {
    const p = await page();
    return [g + (dt ? ' ' + Math.round(1000 / dt) + ' к/с' : ' рваные кадры'), await p.evaluate(([g, dt, s]) => {
      seed(s); const o = {deep:-99, who:'', n:0, fr:0, bone:0, bw:'', ex:0, err:{}, tag:''}, t0 = performance.now();
      while(performance.now() - t0 < 24000){ fresh(g); pick = [0, 1].map(() => ARCH[Math.random() * 5 | 0].id); newFight(); resetRing(); phase = 'reveal';
        for(round = 1; round <= MAX_ROUNDS && !isOver() && performance.now() - t0 < 24000; round++){
          choices = [0, 1].map(i => { if(F[i].pending) return F[i].pending; const L = legal(i), id = L[Math.random() * L.length | 0]; return ACT[id].level ? {id, lvl:Math.random() < .75 ? 'head' : 'body'} : {id}; });
          resolveRound(); o.ex++; o.tag = lastRec.choices.map(c => c.id).join('×') + (lastRec.mma ? ' ' + lastRec.before.pos + '>' + lastRec.after.pos : ''); let d = 0, q = 0; revealDone = false; playRound(lastRec, () => { d = 1; });
          while(!d && q++ < 4000){ try { st(dt || 8 + Math.random() * 42); } catch(e){ o.err[e.message] = (o.err[e.message] || 0) + 1; break; } if(Math.random() < .5) tapUp(); look(o); } } }
      return o; }, [g, dt, s])];
  }));
  for(const [n, o] of await fights){
    say(o.deep <= LIM.deep, n + ': разменов ' + o.ex + ', глубже всех ' + o.deep.toFixed(1) + ' (предел ' + LIM.deep + ')' + (o.deep > LIM.deep ? ' — ' + o.who + ', точек под настилом ' + o.n : ''));
    say(o.bone <= LIM.bone, '   кости ног: растяжение ' + (o.bone * 100).toFixed(1) + '%' + (o.bone > LIM.bone ? ' — ' + o.bw : ''));
    say(!Object.keys(o.err).length, '   ошибок сцены ' + JSON.stringify(o.err));
  }
  /* 2, 3, 4 */
  const [sag, mma, fin] = await Promise.all([
    page().then(p => p.evaluate(() => { const R = {sag:-99, sw:'', foot:0, fw:''}; const DT = {'120':() => 8.333, '60':() => 16.667, '30':() => 33.3, '20':() => 50, 'рваные':() => 8 + Math.random() * 42};
      for(const a of ['kick/head', 'kick/body', 'jab/head', 'spinLand/head', 'bblock', 'cross']) for(const h of ['jab/head', 'hook/head', 'uppercut/head', 'kick/head', 'crossLand/head', 'spinLand/head']) for(const v in DT) for(let s = 0; s < 2; s++){
        seed(5); fresh('klinch'); for(let i = 0; i < 20; i++) st(16.667); const c = [act(a), act(h)]; if(s) c.reverse(); c.forEach((x, i) => { if(/Land$/.test(x.id)) F[i].pending = x; }); choices = c; round = 1; resolveRound();
        let d = 0, q = 0, pr = null; playRound(lastRec, () => { d = 1; }); while(!d && q++ < 900 && seq && seq.t < seq.imp + 1500){ const t0 = seq.t; st(DT[v]()); if(!seq) break; const J = D(s), t = seq.t - seq.imp, dt = seq.t - t0;
          if(B[s].rd && B[s].rd.mode === 'stagger'){ const y = J.hip.y - HIP_Y; if(y > R.sag){ R.sag = y; R.sw = a + ' против ' + h + ', ' + v + ' к/с, +' + Math.round(t) + ' мс'; } }
          const f = J.legs[1].foot; if(pr && dt > 0 && t > -1 && t < 700 && B[s].rd){ const w = Math.max(0, f.y - pr.y) / Math.max(dt, 16.667) * 1000; if(w > R.foot){ R.foot = w; R.fw = a + ' против ' + h + ', ' + v + ' к/с'; } } pr = {y:f.y, rd:!!B[s].rd}; } }
      return R; })),
    page().then(p => p.evaluate(() => { const o = {n:0, hung:0, err:{}, bad:{}}; const t0 = performance.now();
      for(const pos of ['stand', 'clinch', 'guard', 'side', 'mount', 'back']) for(let top = 0; top < (pos === 'stand' ? 1 : 2); top++){ fresh('mma'); GR.pos = pos; GR.top = pos === 'stand' || pos === 'clinch' ? -1 : top; const L = [legal(0).slice(), legal(1).slice()];
        for(const x of L[0]) for(const y of L[1]) for(let k = 0; k < 2; k++){ if(performance.now() - t0 > 50000) continue; seed(k * 77 + 3); fresh('mma'); GR.pos = pos; GR.top = pos === 'stand' || pos === 'clinch' ? -1 : top; setRP(pos, GR.top); fightSeed = k * 977 + 5;
          choices = [x, y].map(id => ACT[id].level ? {id, lvl:'head'} : {id}); round = 1; try { resolveRound(); } catch(e){ o.err['правила ' + e.message] = 1; continue; } o.n++; let d = 0, q = 0, e1 = 0; playRound(lastRec, () => { d = 1; });
          while(!d && q++ < 500){ try { st(33.3); } catch(e){ e1 = 1; o.err[e.message] = (o.err[e.message] || 0) + 1; } } if(!d || e1){ o.hung++; o.bad[pos + '>' + lastRec.after.pos + ' ' + x + '×' + y] = 1; } } }
      return o; })),
    page().then(p => p.evaluate(() => { const out = [];
      const C = {'упал в последнем раунде, встал, победа по очкам':[[['jab/head', 'step']], [['jab/head', 'hook/head'], [100, 5], 14]], 'упали оба, встал один':[[['jab/head', 'step']], [['hook/head', 'hook/head'], [5, 5]]], 'упал раньше, выиграл нокаутом':[[['jab/head', 'hook/head'], [100, 5]], [['jab/head', 'step']], [['cross', 'step']], [['crossLand/head', 'jab/body'], [0, 5]]]};
      for(const nm in C) for(let w = 0; w < 2; w++){ seed(5); fresh('klinch'); mode = 'pvp'; for(let i = 0; i < 20; i++) st(16.667);
        const L = C[nm], r = {nm:nm + (w ? ' (красный)' : ' (синий)'), down:0, best:0, jump:0, hit:false, win:-1};
        for(let n = 0; n < L.length; n++){ const [m, hp, rd] = L[n], z = i => w ? 1 - i : i; if(hp) for(let i = 0; i < 2; i++) if(hp[z(i)]) F[i].hp = hp[z(i)] === 100 ? 100 : hp[z(i)]; if(hp && hp[0] === 100) F[w].hp = 5; if(n === L.length - 1 && !rd) F[1 - w].kd = 2; if(rd){ while(bouts.length < rd - 1) bouts.push(bouts[0]); F[1 - w].hp = 40; }
          round = rd || n + 1; choices = [act(m[z(0)]), act(m[z(1)])]; choices.forEach((x, i) => { if(/Land$/.test(x.id)) F[i].pending = x; }); resolveRound(); let d = 0, q = 0; playRound(lastRec, () => { d = 1; }); while(!d && q++ < 3000){ st(16.667); const c = seq && seq.cnt; if(c && c.who[1 - w]) c.who[1 - w].me && (c.who[1 - w].s = 0); const u = c && c.who[w]; if(u && u.me && u.out == null && c.n >= 2 && !(u.lock > 0)){ u.x = .5; cntTap(w); } } }
        const lw = bouts[bouts.length - 1].win; r.win = lw ? lw.i : -1; phase = 'over'; r.on = !!bestStart(); r.n = best ? bouts[best.n].round : 0; let h0 = null, was = null; for(let i = 0; i < 1200; i++){ const on = !!best; if(on){ r.best++; if(seq && seq.hit) r.hit = true; if(B[w].down) r.down++; } const J = D(w), h = J.hip.y - J.head.y; if(was && !on){ st(16.667); const J2 = D(w); r.jump = Math.abs((J2.hip.y - J2.head.y) - h0); break; } h0 = h; was = on; st(16.667); if(!r.on) break; }
        r.ok = r.win === w; out.push(r); } return out; }))
  ]);
  say(sag.sag <= LIM.sag, 'отброс от удара в голову: таз проседает на ' + sag.sag.toFixed(1) + ' (предел ' + LIM.sag + ')' + (sag.sag > LIM.sag ? ' — ' + sag.sw : ''));
  say(sag.foot <= LIM.foot, 'поднятая стопа ставится со скоростью ' + Math.round(sag.foot) + ' ед/с (предел ' + LIM.foot + ')' + (sag.foot > LIM.foot ? ' — ' + sag.fw : ''));
  say(mma.n > 400 && !mma.hung && !Object.keys(mma.err).length, 'ММА: пар ходов ' + mma.n + ', зависло ' + mma.hung + ' ' + (mma.hung ? Object.keys(mma.bad).slice(0, 6).join(', ') : '') + ' ' + JSON.stringify(mma.err));
  for(const r of fin) say(r.ok && r.down <= LIM.down && r.jump <= LIM.jump && (!r.on || r.hit), r.nm + ': повтор ' + (r.on ? 'раунда ' + r.n + ', ' + r.best + ' кадров, удар ' + (r.hit ? 'показан' : 'НЕ показан') : 'не нужен') + ', победитель лежит ' + r.down + ', рывок роста в конце ' + r.jump.toFixed(1) + (r.ok ? '' : ' — победил не тот: ' + r.win));
  console.log((bad ? '✖' : '✔') + ' настил: ' + (bad ? 'провалов ' + bad : 'никто не проваливается, сцена не виснет, победитель стоит') + '  (' + Math.round((Date.now() - T0) / 1000) + ' с)');
  await b.close(); process.exit(bad ? 1 : 0);
})();
