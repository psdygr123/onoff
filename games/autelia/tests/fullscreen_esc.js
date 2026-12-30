/* 전체화면 Esc(플랫폼 js/views.js): 짧은 Esc는 게임이 받게 잠그고, 나가면 풀고, 못 하는 브라우저·Esc를 안 쓰는 게임은 예전 그대로.
   브라우저의 전체화면·키 잠금은 흉내 냄. "길게 누르면 나감"은 브라우저가 하는 일이라 사람이 직접 확인해야 함. 저장소 맨 위에서 8803 서버 필요 */
const { chromium } = require('playwright');
const SITE = process.env.SITE_URL || 'http://localhost:8803'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); let pass = 0, fail = 0;
  const ok = (n, c, e) => { console.log((c ? 'PASS ' : 'FAIL ') + n + ' :: ' + JSON.stringify(e)); c ? pass++ : fail++; };
  // mode: lock(크롬·엣지) · reject(잠금 거절) · opt(사파리 26.4·파이어폭스 151) · optbad(선택 항목 값을 거절) · none(둘 다 없음)
  const run = async (game, mode) => {
    const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(SITE + '/index.html'); await sleep(300);
    await p.evaluate(([game, mode]) => {
      const L = window.__log = []; let fs = null; const fire = () => document.dispatchEvent(new Event('fullscreenchange'));
      Object.defineProperty(document, 'fullscreenElement', { get: () => fs, configurable: true });
      document.exitFullscreen = () => { L.push('exit'); return new Promise((r) => setTimeout(() => { fs = null; fire(); r(); }, 20)); };
      window.__leave = () => { fs = null; fire(); };   // Esc 길게·F11처럼 브라우저가 끝낸 경우
      Element.prototype.requestFullscreen = function (o) { let v = null; if (mode.startsWith('opt')) v = o.keyboardLock; L.push('enter' + (v ? ':' + v : ''));
        if (mode === 'optbad' && v) return Promise.reject(new TypeError('bad enum')); const me = this; return new Promise((r) => setTimeout(() => { fs = me; fire(); r(); }, 20)); };
      Object.defineProperty(navigator, 'keyboard', { value: mode === 'lock' || mode === 'reject' ? { lock: (k) => { L.push('lock:' + k + (fs ? '' : ':밖')); return mode === 'reject' ? Promise.reject(new Error('no')) : Promise.resolve(); }, unlock: () => { L.push('unlock'); } } : undefined, configurable: true });
      const root = document.createElement('div'); root.id = 'tp'; document.body.append(root); const ctx = { param: game };
      root.innerHTML = OnOff.Views.play.render(ctx); OnOff.Views.play.mount(root, ctx);
    }, [game, mode]);
    const click = (s) => p.evaluate((q) => document.querySelector('#tp ' + q).click(), s);
    const st = () => p.evaluate(() => ({ log: window.__log.splice(0).join(' '), x: document.querySelector('#fs-exit').textContent, on: document.body.classList.contains('fs-on'), fake: document.body.classList.contains('fs-fake') }));
    return { p, click, st, errs, leave: () => p.evaluate(() => window.__leave()), unmount: () => p.evaluate(() => OnOff.Views.play.unmount()) };
  };
  { const t = await run('autelia', 'lock'); await t.click('#fs-btn'); await sleep(100); let s = await t.st();
    ok('F1 전체화면이 된 뒤 Esc만 한 번 잠그고, 나가는 법을 단추에 보임', s.log === 'enter lock:Escape' && s.on && /Esc 길게/.test(s.x), s);
    await t.click('#fs-exit'); await sleep(100); s = await t.st(); ok('F2 단추로 나가면 잠금도 풀림', s.log === 'exit unlock' && !s.on && !/Esc/.test(s.x), s);
    await t.click('#fs-btn'); await sleep(100); await t.st(); await t.leave(); await sleep(50); s = await t.st(); ok('F3 브라우저가 끝내도(Esc 길게) 잠금이 풀리고 단추가 돌아옴', s.log === 'unlock' && !s.on, s);
    await t.click('#fs-btn'); await sleep(100); await t.st(); await t.unmount(); s = await t.st(); ok('F4 전체화면인 채 다른 화면으로 가도 끝내고 풂', /exit/.test(s.log) && /unlock/.test(s.log), s); ok('F5 오류 없음', !t.errs.length, t.errs); }
  { const t = await run('autelia', 'reject'); await t.click('#fs-btn'); await sleep(100); const s = await t.st(); ok('F6 잠금이 거절되면 전체화면은 되고 안내는 없음', s.on && !s.fake && !/Esc/.test(s.x), s); }
  { const t = await run('autelia', 'opt'); await t.click('#fs-btn'); await sleep(100); const s = await t.st(); ok('F7 사파리·파이어폭스 방식', s.log === 'enter:browser' && s.on && /Esc 길게/.test(s.x), s); }
  { const t = await run('autelia', 'optbad'); await t.click('#fs-btn'); await sleep(100); const s = await t.st(); ok('F8 값을 거절하는 브라우저는 예전 방식으로 다시', s.log === 'enter:browser enter', s); ok('F9 그때도 진짜 전체화면이고 안내는 없음', s.on && !s.fake && !/Esc/.test(s.x), s); }
  { const t = await run('autelia', 'none'); await t.click('#fs-btn'); await sleep(100); const s = await t.st(); ok('F10 둘 다 없는 브라우저는 예전 그대로', s.log === 'enter' && s.on && !/Esc/.test(s.x), s); }
  for (const g of ['maul', 'maze', 'farm']) { const t = await run(g, 'lock'); await t.click('#fs-btn'); await sleep(100); const s = await t.st(); ok('F11 ' + g + ': Esc를 잠그지 않음(짧은 Esc로 바로 나감)', s.log === 'enter' && s.on && !/Esc/.test(s.x), s); }
  console.log(`합계 ${pass}/${pass + fail} 통과`); await b.close(); process.exit(fail ? 1 : 0);
})();
