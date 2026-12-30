// 이동기 시험: Lv.5 전에는 잠긴 칸(옆 스킬 칸과 같은 모습), Lv.5부터 최대 3회 연속 사용(대기시간 없음), 10초마다 1회 충전
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = []; let pass = 0, fail = 0;
  p.on('pageerror', (e) => errs.push(e.message));
  const ok = (n, c, e) => { console.log((c ? 'PASS ' : 'FAIL ') + n + ' :: ' + (e || '')); c ? pass++ : fail++; };
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(500);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); }
  if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await p.evaluate(() => AU.Prologue.debugComplete('arche')); await sleep(1200);
  await p.evaluate(() => { AU.UI.close && AU.UI.close(); AU.World.enterMap('harbor_road', 600, true); AU.World.trans = null; AU.G.S.level = 4; }); await sleep(300);
  const st = () => p.evaluate(() => ({ x: AU.World.player.x, n: AU.World.player.dashN, rt: AU.World.player.dashRt }));
  const slot = () => p.evaluate(() => { const e = AU.UI.hud.dashEl, k = AU.UI.hud.slots[4]; return { name: e.querySelector('.sk').textContent, cost: e.querySelector('.scost').textContent, icon: e.style.backgroundImage, cls: e.className, next: k.querySelector('.sk').textContent }; });
  const L = await slot(); ok('L1 Lv.4 이동기 칸은 옆 칸처럼 잠김, 아이콘·충전 표시 없음', L.name === '잠김' && L.name === L.next && !L.icon && !L.cost && !/icon/.test(L.cls) && /empty/.test(L.cls), JSON.stringify(L));
  await p.keyboard.press('ShiftLeft'); await sleep(100);
  ok('H1 Lv.4에서는 이동기 불가', (await st()).n === 3, JSON.stringify(await st()));
  await p.evaluate(() => { AU.G.S.level = 5; }); await sleep(200);
  const U = await slot(); ok('L2 Lv.5가 되면 아이콘·이름·충전 점이 나타남', U.name === '이동기' && /dash\.webp/.test(U.icon) && U.cost === '●●●' && /dashicon/.test(U.cls) && !/empty/.test(U.cls), JSON.stringify(U));
  const x0 = (await st()).x;
  await p.keyboard.press('ShiftLeft'); await sleep(300); const a = await st();
  ok('H2 Lv.5 이동기 사용: 앞으로 이동·충전 2', a.x > x0 + 100 && a.n === 2, JSON.stringify(a));
  await p.keyboard.press('ShiftLeft'); await sleep(40); await p.keyboard.press('ShiftLeft'); await sleep(300); const c = await st();
  ok('H3 대기시간 없이 연속 사용 → 0회', c.n === 0, JSON.stringify(c));
  await p.keyboard.press('ShiftLeft'); await sleep(200);
  ok('H4 충전이 없으면 사용 불가', (await st()).n === 0, '');
  await p.evaluate(() => { AU.World.player.dashRt = 9.9; }); await sleep(400);
  ok('H5 10초 경과 시 1회 충전', (await st()).n === 1, JSON.stringify(await st()));
  // 저장을 다시 열었을 때도 레벨에 맞는 모습인지, 메뉴 아래에 저장 위치·버전 줄이 없는지
  for (const [lv, want] of [[4, '잠김'], [5, '이동기']]) {
    await p.evaluate((n) => { AU.G.S.level = n; AU.G.save('test'); }, lv); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(900);
    const r = await slot(); ok('L3 저장을 다시 열어도 Lv.' + lv + ' → ' + want, r.name === want && !!r.icon === (lv === 5), JSON.stringify(r));
  }
  const menu = await p.evaluate(() => { AU.UI.open('menu'); const t = AU.UI.winEl.textContent; AU.UI.close(); return t; });
  ok('M1 메뉴에 저장 위치·버전 줄이 없음', /게임 종료하기/.test(menu) && !/저장 위치|마지막 저장|버전/.test(menu), menu.slice(-60));
  ok('H6 오류 없음', errs.length === 0, JSON.stringify(errs));
  console.log(`합계 ${pass}/${pass + fail} 통과`); await b.close(); process.exit(fail ? 1 : 0);
})();
