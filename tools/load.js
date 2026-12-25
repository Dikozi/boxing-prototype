// Загрузка по сети: локальный http-сервер + троттлинг Chrome (CDP).
// Меряет ТРИ момента: стартовый экран (phase === 'start'), приход музыки из
// хвоста и событие load. Ждать музыку игре не нужно. Порог — старт на Fast 3G
// быстрее 15 с: это первое, что видит новый игрок на GitHub Pages.
const { chromium } = require('./pw');
const http = require('http'), fs = require('fs'), path = require('path');
const FILE = process.argv[2] || path.resolve(__dirname, '..', 'index.html');
const NETS = { 'Fast 3G': { download: 1.6e6 / 8, upload: 750e3 / 8, latency: 150 },
               '4G':      { download: 9e6 / 8,   upload: 4.5e6 / 8, latency: 60 } };
(async () => {
  const body = fs.readFileSync(FILE);
  const srv = http.createServer((q, r) => {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': body.length }); r.end(body);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch();
  console.log('=== ЗАГРУЗКА: ' + (body.length / 1048576).toFixed(2) + ' МБ ===');
  let worst = 0, worstMus = 0;
  for (const [name, net] of Object.entries(NETS)) {
    const st = [], tl = [], ld = [];
    for (let i = 0; i < 2; i++) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
      const p = await ctx.newPage();
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: net.download, uploadThroughput: net.upload, latency: net.latency });
      const t0 = Date.now();
      p.goto(url, { waitUntil: 'commit', timeout: 180000 }).catch(() => {});
      await p.waitForFunction(() => typeof phase !== 'undefined' && phase === 'start', null, { timeout: 180000 });
      st.push(Date.now() - t0);
      await p.waitForFunction(() => typeof MUS_SRC !== 'undefined' && !!MUS_SRC,
                              null, { timeout: 180000 }).catch(() => {});
      tl.push(Date.now() - t0);
      await p.waitForLoadState('load', { timeout: 180000 }).catch(() => {});
      ld.push(Date.now() - t0);
      await ctx.close();
    }
    if (name === 'Fast 3G'){ worst = Math.max(...st); worstMus = Math.max(...tl); }
    console.log(`  ${name}: старт ${st.join('/')} мс · музыка ${tl.join('/')} мс · load ${ld.join('/')} мс`);
  }
  /* Порог музыки: раньше впереди неё в хвосте лежали картинки врезок
     (1.7 МБ), и на Fast 3G она приходила на двадцатой секунде. */
  const okSt = worst < 15000, okMus = worstMus < 18000, okSize = body.length < 3.2e6;
  console.log(okSt ? '  ✔ Fast 3G: старт быстрее 15 с' : '  ✖ Fast 3G: старт медленнее 15 с (' + worst + ' мс)');
  console.log(okMus ? '  ✔ Fast 3G: музыка быстрее 18 с' : '  ✖ Fast 3G: музыка медленнее 18 с (' + worstMus + ' мс)');
  console.log(okSize ? '  ✔ файл легче 3.2 МБ' : '  ✖ файл потяжелел: ' + body.length);
  console.log(okSt && okMus && okSize ? '✔ загрузка: старт, музыка и вес в пределах' : '✖ загрузка: отклонение');
  await b.close(); srv.close();
})();
