/* 장소별 그림 목록(js/place_art.js) 시험: 어느 장소에서든 "아무 목록에도 없던 그림"을 화면이 갑자기 찾으면 실패.
   1) 모든 맵에 한 번씩 들어가 끝에서 끝까지 그려 봄  2) 장면 이동 목록의 모든 장면을 열어 그려 봄(PART=1/4 처럼 나누어 돌릴 수 있음, MAPS=0이면 1번을 건너뜀)
   실패하면 나온 그림 이름을 js/place_art.js의 PLACE_ART나 그 맵의 art: [...]에 적으면 됨. 저장소 맨 위에서 http.server 8800 필요 */
const L = require('./test_mode_lib.js');
(async () => {
  const [pi, pn] = (process.env.PART || '1/1').split('/').map(Number), bad = {}, broken = [], note = (rows, at) => { for (const [k, map] of rows) (bad[map + ' · ' + k] = bad[map + ' · ' + k] || []).push(at); };
  const s = await L.open('admin'); await s.title();
  await s.ctx.addInitScript(() => { window.__ask = []; const t = setInterval(() => { if (window.AU && AU.Img && AU.Img.rec) { clearInterval(t); AU.Img.onAsk = (k) => window.__ask.push([k, AU.World.mapId]); } }, 0); });
  const sweep = () => s.G(async () => {   // 지금 장소를 끝에서 끝까지 그려 봄(걷기·공격·맞음 동작까지)
    const W = AU.World, ctx = document.createElement('canvas').getContext('2d'); ctx.canvas.width = 1280; ctx.canvas.height = 720; const cam = W.camX;
    for (const st of ['patrol', 'chase', 'windup', 'lunge', 'strike']) { const keep = W.monsters.map((m) => [m.state, m.flash, m._mvt]); W.monsters.forEach((m) => { m.state = st; m._mvt = W.time; m.flash = st === 'strike' ? 0.1 : 0; }); for (let x = 0; x <= Math.max(0, W.map.width - 1280); x += 640) { W.camX = x; try { W.draw(ctx); } catch (e) { return 'draw ' + e.message; } } W.monsters.forEach((m, i) => { [m.state, m.flash, m._mvt] = keep[i]; }); }
    W.camX = cam; const holes = AU.Place.must(W.mapId).filter((k) => !AU.Img.map[k].ok); return holes.length ? 'missing ' + holes.join(',') : '';
  });
  const took = () => s.G(() => window.__ask.splice(0));
  if (process.env.MAPS !== '0' && pi === 1) {
    await s.jump('q_h1f:active'); await s.G(() => { window.__ask = window.__ask || []; AU.Img.onAsk = (k) => window.__ask.push([k, AU.World.mapId]); }); const maps = await s.G(() => Object.keys(AU.MAPS).filter((k) => !AU.MAPS[k].prologue)); await took();
    for (const id of maps) { await s.G(async (m) => { AU.World.enterMap(m, AU.MAPS[m].start || 200, true); await new Promise((r) => AU.Place.whenReady(r)); }, id); const r = await sweep(); if (r) broken.push(id + ' ' + r); note(await took(), '맵 돌기'); }
    console.log('맵 ' + maps.length + '곳 돌아봄');
  }
  const all = await s.G(() => AU.Test.list().map((x) => x.id)), ids = process.env.IDS ? process.env.IDS.split(',') : all.filter((_, i) => i % pn === pi - 1);
  for (const id of ids) {
    if (!(await s.jump(id))) { broken.push(id + ' 열리지 않음'); continue; }
    if (await s.G(() => AU.Prologue.on)) {   // 프롤로그: 장면이 시작된 뒤 새로 찾는 그림(다음 장면 것은 이미 뒤에서 받는 중이라 잡히지 않음)
      await s.until(() => AU.Prologue.fadeS.a < 0.9, null, 20000); await L.sleep(2500); note((await took()).filter(([k]) => !/^pb_/.test(k)), id); continue;
    }
    const r = await sweep(); if (r) broken.push(id + ' ' + r); await L.sleep(500); await sweep(); note(await took(), id);
  }
  for (const [k, v] of Object.entries(bad)) console.log('FAIL 목록에 없던 그림 ' + k + ' (' + v.slice(0, 4).join(', ') + ')'); broken.forEach((b) => console.log('FAIL ' + b));
  const n = Object.keys(bad).length + broken.length, err = s.errors.filter((e) => !/focus-without-user-activation|gstatic\.com/.test(e)); if (err.length) console.log('FAIL 콘솔 오류', err.slice(0, 5));
  console.log((n || err.length ? 'FAIL' : 'PASS') + ' 장소별 그림: 장면 ' + ids.length + '개(전체 ' + all.length + '개), 목록에 없던 그림 ' + Object.keys(bad).length + '개'); await s.browser.close(); process.exit(n || err.length ? 1 : 0);
})();
