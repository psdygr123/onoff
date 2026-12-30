/* 12-27 타마리스 배경: 그림이 오른쪽 끝(x 4240)까지 실제로 차 있는지(12-12부터 x 2160 뒤가 투명했던 문제), 사바가 길드 지부 앞에 서 있는지 */
const { chromium } = require('playwright'); const fs = require('fs');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards', SHOT = process.env.SHOT_DIR;
const R = []; const note = (id, name, ok, ev) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + ev); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const ev = (fn, a) => p.evaluate(fn, a);
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); } if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('porto')); await sleep(300);
  await ev(() => { const S = AU.G.S; S.level = 16; S.flags.gd_dash = S.flags.gd_stat = true; for (const id of ['q_h1f', 'q_h1g', 'q_v1', 'q_v2']) S.quests[id] = { state: 'done', prog: [], spots: {} }; S.quests.q_v3 = { state: 'active', prog: [1, 1, 1, 0], spots: {} }; AU.UI.dialog = null; AU.UI.dlgEl.classList.add('hidden'); if (AU.UI.cur) AU.UI.close(); AU.World.enterMap('d_city', 160); });
  for (let i = 0; i < 40 && !(await ev(() => AU.Img.has('tamaris'))); i++) await sleep(250);
  const a = await ev(() => { const im = AU.Img.get('tamaris'), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let clear = 0, flat = 0; for (let x = 0; x < c.width; x += 1) { const s = new Set(); for (let y = 0; y < c.height; y += 8) { const i = (y * c.width + x) * 4; if (d[i + 3] < 255) clear++; s.add(d[i] + ',' + d[i + 1]); } if (s.size < 12) flat++; } return { w: c.width, h: c.height, clear, flat, map: AU.MAPS.d_city.width }; });
  note('T1', '그림 너비가 맵과 같고 끝까지 빈 곳이 없음', a.w === a.map && a.h === 720 && a.clear === 0 && a.flat === 0, JSON.stringify(a));
  const sx = await ev(() => AU.MAPS.d_city.npcs.find((n) => n.id === 'd_branch').x); note('T2', '사바가 그림 속 길드 지부 앞(x 2950~3260)', sx >= 2950 && sx <= 3260, 'x=' + sx);
  for (const [n, x] of [['이음매', 2160], ['길드_지부', sx - 130], ['거리_끝', 4180]]) { await ev((x) => AU.World.enterMap('d_city', x), x); await sleep(5200); if (SHOT) await p.screenshot({ path: SHOT + '/타마리스_' + n + '.png' }); }
  note('T3', '오류 없음', errs.length === 0, errs.join(' | ') || '없음');
  await b.close(); console.log(R.filter(Boolean).length + '/' + R.length); process.exit(R.every(Boolean) ? 0 : 1);
})();
