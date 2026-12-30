// 게임 종료 창: 진행 중인 일상 미션 카드(없음·1개·여러 날·기한 지남·4개 이상·긴 이름), 저장하고 종료·취소·Esc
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
  // list: [미션 id, 시작한 지 며칠, 남은 날]
  const show = (list) => p.evaluate((l) => {
    const G = AU.G, S = G.S, t = AU.dateStr(); window.__exit = 0; AU.main.exitGame = () => { window.__exit++; };
    if (l.length) G.discoverMissions(); for (const k in S.missions.states) S.missions.states[k].state = 'available';
    for (const [id, ago, left] of l) Object.assign(G.ms(id), { state: 'accepted', startDate: AU.addDays(t, -ago), dueDate: AU.addDays(t, left) });
    AU.UI.open('menu'); [...AU.UI.winEl.querySelectorAll('button')].find((e) => e.textContent === '게임 종료하기').click();
    const m = AU.UI.modalEl; return { text: m.textContent, cards: [...m.querySelectorAll('.xcard')].map((e) => [e.querySelector('b').textContent, e.querySelector('.xtags').textContent]), more: (m.querySelector('.xmore') || {}).textContent || '', btns: [...m.querySelectorAll('button')].map((e) => e.textContent).join('|') };
  }, list);
  const shut = (name) => p.evaluate((n) => { [...AU.UI.modalEl.querySelectorAll('button')].find((e) => e.textContent === n).click(); const r = { exit: window.__exit, modal: !!AU.UI.modal }; AU.UI.close(); return r; }, name);
  const ids = await p.evaluate(() => { const by = (n) => AU.MISSIONS.filter((m) => (m.span || 1) === n).map((m) => m.id); return { d1: by(1), d7: by(7) }; });
  let r = await show([]); ok('E1 미션이 없으면 짧은 확인만', /정말로 종료하겠습니까/.test(r.text) && !r.cards.length && r.btns === '저장하고 종료|취소', r.text); r = await shut('취소'); ok('E2 취소하면 창만 닫힘', !r.exit && !r.modal, JSON.stringify(r));
  r = await show([[ids.d1[0], 0, 0]]); ok('E3 1개: 카드 한 장, 오늘까지', /미션이 1개 있어요/.test(r.text) && r.cards.length === 1 && r.cards[0][1] === '오늘까지' && !r.more, JSON.stringify(r.cards));
  ok('E4 권하는 문구와 버튼은 그대로', /쉬어 가도 괜찮아요/.test(r.text) && /현재까지 게임을 저장하고 종료할까요\?/.test(r.text) && r.btns === '저장하고 종료|취소', r.btns);
  r = await shut('저장하고 종료'); ok('E5 한 번 눌러 바로 종료', r.exit === 1 && !r.modal, JSON.stringify(r));
  r = await show([[ids.d7[0], 2, 4], [ids.d1[0], 2, -2], [ids.d1[1], 0, 0], [ids.d7[1], 0, 6], [ids.d1[2], 0, 0]]);
  ok('E6 5개: 급한 순서로 세 장, 나머지는 그 밖에 2개', /미션이 5개/.test(r.text) && r.cards.length === 3 && r.more === '그 밖에 2개' && r.cards[0][1] === '기간이 지났어요', JSON.stringify(r.cards)); await shut('취소');
  r = await show([[ids.d7[0], 2, 4]]); ok('E7 여러 날 미션은 며칠째인지', r.cards[0][1] === '3일째 / 7일', JSON.stringify(r.cards));
  await p.keyboard.press('Escape'); await sleep(100); r = await p.evaluate(() => ({ modal: !!AU.UI.modal, exit: window.__exit })); ok('E8 Esc는 종료하지 않고 창만 닫음', !r.modal && !r.exit, JSON.stringify(r));
  ok('E9 오류 없음', errs.length === 0, JSON.stringify(errs));
  console.log(`합계 ${pass}/${pass + fail} 통과`); await b.close(); process.exit(fail ? 1 : 0);
})();
