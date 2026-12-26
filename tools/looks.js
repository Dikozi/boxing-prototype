// Внешность соперников и залы. Обещано: все пятеро узнаются с первого взгляда,
// у каждого свой зал, трибуна вскакивает на нокдаун и шумит в равном бою.
// До правки: одна сетка на всех, отличие силуэта 0 %, один зал, трибуна нарисована намертво.
const { chromium } = require('./pw');
const FILE = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const SHAPE = 8;          // % силуэта, на которые расходятся любые двое в одной позе
const HEADC = 9;          // среднее отличие цвета головы любых двоих, из 255
const SKINF = .75;        // насколько поверхность тела может разойтись с дистанцией касания
const BUILD = 260;        // мс на модель и на зал: CI считает без видеокарты
const HALLC = 12;         // среднее отличие цвета двух залов
const JUMP = 2.2;         // на сколько единиц трибуна подпрыгивает на нокдаун
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const say = (ok, t) => { if(!ok) bad++; console.log((ok ? '  ✔ ' : '  ✖ ') + t); };
  const open = async dsf => { const p = await b.newPage({viewport:{width:420, height:800}, deviceScaleFactor:dsf}); p.on('pageerror', e => errs.push('' + e)); await p.goto(FILE); await p.waitForTimeout(600); return p; };
  const looks = async track => {   // крупно: на мелком силуэте край в пиксель стоит процент
    const p = await open(2);
    const r = await p.evaluate(track => {
      setTrack(track); window.requestAnimationFrame = () => 0; const N = CAREER.length, out = {n:CAREER.map(c => c.n), build:0, mesh:[], girth:[], shape:[1e9, ''], head:[1e9, '']};
      const list = [LOOK0].concat(CAREER.map(c => c.sk.look)), prof = [];
      for(const L of list) for(const mma of [false, true]){
        const t = performance.now(), m = g3Model(mma, L); out.build = Math.max(out.build, performance.now() - t);
        let nan = 0; for(const k in m) if(m[k] && m[k].BYTES_PER_ELEMENT) for(const v of m[k]) if(!isFinite(v)) nan++;
        out.mesh.push([nan, m.n / 3 | 0]);
      }
      /* Поверхность корпуса на высоте касания и лоб: на сколько модель шире обычной. */
      const front = L => { G3L = L; let h = 0, c = 0; for(let el = 5; el <= 25; el += 5){ h += headR(0, el); c++; } return h / c; };
      const h0 = front(LOOK0);
      for(const c of CAREER){ const L = c.sk.look; SKIN[1].look = L;
        out.girth.push([c.n, +(front(L) - h0 - girth(1, true)).toFixed(2), +(4.35 * (L.waist - 1) + .8 * L.belly * .75 - girth(1, false)).toFixed(2)]); }
      G3L = LOOK0; SKIN[1].look = null;
      /* Одна поза у всех: разница только во внешности. Случай, часы, дыхание и разворот ринга выключены — иначе замер гуляет на процент. */
      Math.random = () => .5; const T0 = 5000; performance.now = () => T0;
      game = 'box'; mode = 'pvp'; phase = 'reveal'; revealDone = false; render(); ring.style.transition = 'none'; ring.classList.add('full'); void ring.offsetHeight; fitCanvas();
      const shots = []; const c2 = document.createElement('canvas'), q = c2.getContext('2d', {willReadFrequently:true});
      for(let k = 0; k < N; k++){
        careerSkin(k); newFight(); resetRing(); careerOn = false; for(let i = 0; i < 60; i++){ driveIdle(1000); B[1].step && B[1].step(1 / 60); }
        B[0].reset(); B[1].reset(); B[0].breath = B[1].breath = 0; B[0].mirror = 0; zoomS.x = zoomS.t = 1.2; cam.x = cam.t = 0; camY.x = camY.t = 0; shakeX = shakeY = 0;
        g3Draw(); c2.width = G3.c.width; c2.height = G3.c.height; q.clearRect(0, 0, c2.width, c2.height); q.drawImage(G3.c, 0, 0);
        const J = poseOf(B[1]), s = viewSc() * G3.c.width / VW, X = x => c2.width / 2 + (x - viewCx()) * s, Y = y => c2.height / 2 + (y - viewCy()) * s;
        const x0 = Math.max(0, X(J.hip.x - 24) | 0), w = Math.min(c2.width - x0, 48 * s | 0), y0 = Math.max(0, Y(20) | 0), hh = Math.min(c2.height - y0, 80 * s | 0);
        const hx = X(J.head.x - 9) | 0, hy = Math.max(0, Y(J.head.y - 10) | 0), hs = 18 * s | 0;
        shots.push([q.getImageData(x0, y0, w, hh).data, q.getImageData(hx, hy, hs, hs).data]);
      }
      for(let a = 0; a < N; a++) for(let c = a + 1; c < N; c++){
        const A = shots[a][0], C = shots[c][0]; let x = 0, u = 0; for(let i = 3; i < A.length; i += 4){ const m = A[i] > 100, n = C[i] > 100; if(m || n) u++; if(m !== n) x++; }
        const H = shots[a][1], K = shots[c][1]; let d = 0; for(let i = 0; i < H.length; i++) if(i % 4 < 3) d += Math.abs(H[i] - K[i]);
        const nm = CAREER[a].n + ' — ' + CAREER[c].n, sh = 100 * x / Math.max(1, u), hd = d / (H.length * .75);
        (out.all = out.all || []).push(nm + ' ' + sh.toFixed(1) + '/' + hd.toFixed(0)); if(sh < out.shape[0]) out.shape = [sh, nm]; if(hd < out.head[0]) out.head = [hd, nm]; out.area = u;
      }
      careerSkin(-1); out.back = SKIN[1].look === null;
      return out;
    }, track);
    console.log('  — ' + (track === 'mma' ? 'лестница ММА' : 'лестница бокса'));
    say(r.mesh.every(m => m[0] === 0 && m[1] > 3000), 'моделей собрано ' + r.mesh.length + ', битых чисел нет, треугольников ' + Math.min(...r.mesh.map(m => m[1])) + '…' + Math.max(...r.mesh.map(m => m[1])));
    say(r.build <= BUILD, 'сборка модели ' + Math.round(r.build) + ' мс (порог ' + BUILD + ')');
    say(r.area > 2000 && r.shape[0] >= SHAPE, 'силуэт ' + r.area + ' точек, самые похожие расходятся на ' + r.shape[0].toFixed(1) + ' % (порог ' + SHAPE + '): ' + r.shape[1]);
    if(process.argv.includes('-v')) console.log('    ' + r.all.join('\n    '));
    say(r.head[0] >= HEADC, 'самые похожие головы: отличие цвета ' + r.head[0].toFixed(1) + ' (порог ' + HEADC + '): ' + r.head[1]);
    const w = Math.max(...r.girth.map(g => Math.max(Math.abs(g[1]), Math.abs(g[2]))));
    say(w <= SKINF, 'дистанция касания следует за телом, расхождение до ' + w.toFixed(2) + ' (порог ' + SKINF + ')');
    say(r.back, 'после карьеры красный угол снова обычный');
    await p.close();
  };
  const halls = async () => {
    const p = await open(1);
    const r = await p.evaluate(() => {
      window.requestAnimationFrame = () => 0; const ids = Object.keys(HALLS), px = {}, out = {ids, make:0, min:[1e9, '']}, c = document.createElement('canvas'), q = c.getContext('2d', {willReadFrequently:true}); c.width = 60; c.height = 30;
      for(const id of ids){ const t = performance.now(), L = hallMake(id); out.make = Math.max(out.make, performance.now() - t); q.clearRect(0, 0, 60, 30); L.slice(0, 3).forEach(l => q.drawImage(l, 280 * HALL.k, 60 * HALL.k, 190 * HALL.k, 140 * HALL.k, 0, 0, 60, 30)); px[id] = q.getImageData(0, 0, 60, 30).data; }
      for(let a = 0; a < ids.length; a++) for(let b2 = a + 1; b2 < ids.length; b2++){ let d = 0; const A = px[ids[a]], C = px[ids[b2]]; for(let i = 0; i < A.length; i++) if(i % 4 < 3) d += Math.abs(A[i] - C[i]); d /= A.length * .75; if(d < out.min[0]) out.min = [d, ids[a] + ' — ' + ids[b2]]; }
      out.map = CAREER.map((_, k) => { careerOn = true; careerFoe = k; return hallId(); }); careerOn = false; out.plain = hallId();
      drawArena(); out.kept = Object.keys(hallC).length;
      const ups = [], di = cx.drawImage; const sample = () => { ups.length = 0; cx.drawImage = function(im, a, b2, c2, d, e, f){ if(arguments.length === 9 && hallC.arena && hallC.arena.indexOf(im) > 0){ ups.push(f); if(hallC.arena.indexOf(im) === 3) ups.push(f); } }; drawArena(); delete cx.drawImage; return ups.slice(); };
      game = 'box'; mode = 'pvp'; newFight(); resetRing(); phase = 'reveal'; const base = sample();
      const wave = ms => { let hi = 0; for(let i = 0; i < ms / 16; i++){ crowdStep(16); const s = sample(); hi = Math.max(hi, base[0] - s[0], base[1] - s[1]); } return hi; };
      crowdE = 0; out.calm = wave(1500); B[1].koWait = {id:'cross', lvl:'head', f:1}; seq = null; koFall(1); out.ko = wave(700); B[1].reset(); B[1].down = false; if(B[1].rd) B[1].rd = null;
      F[0].hp = F[1].hp = 100; const h1 = fightHeat(); F[0].hp = 30; F[1].hp = 34; const h2 = fightHeat(); F[0].hp = 90; const h3 = fightHeat(); out.heat = [h1, h2, h3];
      return out;
    });
    say(r.ids.length === 6 && new Set(r.map).size === 5 && r.plain === 'arena', 'у пятерых соперников пять разных залов, обычный бой на арене: ' + r.map.join(', '));
    say(r.make <= BUILD, 'зал рисуется за ' + Math.round(r.make) + ' мс (порог ' + BUILD + '), в памяти держится один: ' + r.kept);
    say(r.min[0] >= HALLC, 'самые похожие залы отличаются на ' + r.min[0].toFixed(1) + ' (порог ' + HALLC + '): ' + r.min[1]);
    say(r.calm < 1 && r.ko >= JUMP, 'трибуна: спокойная качается на ' + r.calm.toFixed(1) + ', на нокдаун прыгает на ' + r.ko.toFixed(1) + ' (порог ' + JUMP + ')');
    say(r.heat[0] === 0 && r.heat[1] > .6 && r.heat[2] < .1, 'накал: начало ' + r.heat[0].toFixed(2) + ', равный бой на исходе ' + r.heat[1].toFixed(2) + ', избиение ' + r.heat[2].toFixed(2));
    await p.close();
  };
  await looks('klinch'); await looks('mma'); await halls();
  say(!errs.length, 'ошибок на странице нет' + (errs[0] ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad ? '✖ внешность и залы: провалов ' + bad : '✔ внешность и залы: соперники узнаются, залы разные, трибуна живая'); process.exit(bad ? 1 : 0);
})();
