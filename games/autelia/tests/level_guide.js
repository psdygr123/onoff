// 레벨대별 길라잡이(js/signpost.js): 목표창 맨 위 '지금 갈 곳', 화면 끝 이정표, 빛나는 문, 길라잡이 창(G)이 모두 같은 답을 내는지
// 사람이 화면으로 따로 볼 것: 이정표와 창의 모양, 이정표가 문 이름을 가리지 않는지
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = []; let pass = 0, fail = 0;
  p.on('pageerror', (e) => errs.push(e.message));
  const ok = (n, c, e) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' :: ' + JSON.stringify(e))); c ? pass++ : fail++; };
  const boot = async () => {
    await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start');
  };
  await boot();
  const key = await p.evaluate(() => ({ g: AU.Input.bindings.way, dup: AU.ACTIONS.filter((a) => a.code === 'KeyG').map((a) => a.id) })); ok('K1 G는 길라잡이만 씀', key.g === 'KeyG' && key.dup.join() === 'way', key);
  await p.click('#btn-start'); await sleep(500);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); }
  if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  let r = await p.evaluate(() => { const o = AU.Way.next(); AU.Way.sign(); return { pro: !!(AU.Prologue && AU.Prologue.on), o, card: AU.UI.hud.tracker.style.display, sign: AU.UI.hud.sign.className }; }); ok('P1 프롤로그에서는 아무것도 나오지 않음', r.pro && r.o === null && r.card === 'none' && !/show/.test(r.sign), r);
  await p.evaluate(() => AU.Prologue.debugComplete('arche')); await sleep(1200);
  await p.evaluate(() => {
    const G = AU.G, W = AU.World, UI = AU.UI, Way = AU.Way; AU.main.running = false;   // 시간이 저절로 흐르지 않게
    window.__put = (id, x) => { UI.close(); if (UI.dialog && UI.closeDialog) UI.closeDialog(); W.cine = null; W.enterMap(id, x || 600, true); W.player.x = x || 600; W.camX = Math.max(0, Math.min(W.map.width - AU.CONFIG.W, W.player.x - 640)); W.monsters.forEach((m) => { m.state = 'patrol'; }); G.S.visited[id] = true; Way._c = null; };
    window.__see = () => { Way._c = null; UI.hud.cache = {}; UI.updateTracker(); Way.sign(); const c = UI.hud.trackBody.querySelector('.tq'), nows = [...UI.hud.trackBody.querySelectorAll('.td.now')].filter((e) => e.textContent), s = UI.hud.sign, o = Way.next(), gp = UI.guidePortal();
      return { kind: o && o.kind, id: o && o.id, map: o && o.map, card: c ? [...c.children].map((e) => e.textContent).join(' / ') : '', now: nows.map((e) => e.textContent).join(' + '), boxes: UI.hud.trackBody.querySelectorAll('.tq').length, body: UI.hud.trackBody.textContent, dirs: UI.hud.tracker.textContent.split(' 쪽으로').length - 1, sign: s.classList.contains('show') ? s.textContent : '', side: s.className, door: gp ? gp.label : '', gate: o && o.portal ? o.portal.label : '' }; };
    window.__fresh = () => { const S = G.S; S.quests = {}; S.level = 1; S.exp = 0; for (const k of Object.keys(S.visited)) delete S.visited[k]; S.visited.porto = true; for (const k of ['a7_done']) delete S.flags[k]; Way._c = null; };
    window.__upto = (id) => { for (const q of AU.Test.chain()) { if (q === id) return; AU.Test.finish(q); } };
    window.__win = () => { UI.open('way'); const t = [...UI.winEl.querySelectorAll('.wy-st')].map((e) => e.className.replace(/wy-st|sel/g, '').trim() + ':' + e.querySelector('b').textContent), f = UI.winEl.querySelector('.wy-info').textContent; UI.close(); return { road: t, info: f }; };
  });

  /* 1. 모든 메인 퀘스트의 모든 단계를 모든 가 본 맵에서(q_v15 목표2는 내려가는 두레박 안에서만 있는 단계라 도시에서는 볼 일이 없음) */
  r = await p.evaluate(() => AU.Test.quiet(() => {
    const T = AU.Test, G = AU.G, W = AU.World, S = G.S, Way = AU.Way, bad = []; let n = 0; __fresh(); const seen = new Set(['porto']);
    const look = (id, tag) => { for (const m of seen) { const M = AU.MAPS[m]; W.mapId = m; W.map = M; W.player.x = M.width / 2; Way._c = null; n++; const o = Way.next(), at = id + ' ' + tag + ' @' + m; if (!o) { bad.push(at + ' 답 없음'); continue; }
      const d = Way.dir(o), g = AU.UI.guidePortal(); if (o.id !== id) bad.push(at + ' 다른 퀘스트 ' + o.id); if (!o.map || !AU.MAPS[o.map]) bad.push(at + ' 갈 곳 없음'); if (!(o.name || o.big)) bad.push(at + ' 이름 없음');
      if (!d && at !== 'q_v15 목표2 @d_city') bad.push(at + ' 방향 없음'); if (o.portal && !d.includes("'" + o.portal.label + "'") && !M.hint) bad.push(at + ' 문 이름 다름'); if (g && g !== o.portal) bad.push(at + ' 빛나는 문 다름'); if (/undefined|null|NaN/.test(d + o.what + o.more + o.name)) bad.push(at + ' ' + d + o.what + o.more); } };
    for (const id of T.chain()) { const q = AU.QUESTS[id]; T.levelTo(q.minLevel); if (!S.quests[id]) look(id, '받기 전'); T.begin(id);
      q.objectives.forEach((o, i) => { if (!G.objectiveDone(q, S.quests[id], i)) look(id, '목표' + i); T.fulfil(id, i); }); if (!q.autoDone) { S.quests[id].state = 'ready'; look(id, '보고'); }
      T.finish(id); if (q.area && AU.MAPS[q.area]) { S.visited[q.area] = true; if (!AU.MAPS[q.area].hidden && q.area !== 'hide_boss') seen.add(q.area); } }
    return { n, bad: [...new Set(bad)] };
  })); ok('A1 메인 1~2막 모든 단계(' + r.n + '가지)에서 갈 곳·방향·문이 비지 않고 서로 같음', r.n > 300 && !r.bad.length, r.bad.slice(0, 30).concat(r.bad.length));

  /* 2. 네 가지 고침 */
  r = await p.evaluate(() => AU.Test.quiet(() => { const S = AU.G.S; __fresh(); __upto('q_a1_variant'); S.visited.docks = S.visited.harbor_road = true; AU.Test.finish('q_a1_variant'); S.level = 4; S.exp = 1510; __put('porto', 6480); const a = __see(), w = __win(); AU.G.startQuest('q_guild_rats'); return { a, w, b: __see() }; }));
  ok('B1 Lv.4에서 레벨이 모자라면 올릴 곳과 다음 메인을 함께', r.a.kind === 'train' && r.a.map === 'docks' && /^★.*창고의 흔적 \/ Lv\.5부터 · 부두 쥐 2마리쯤 더 잡기/.test(r.a.card), r.a);
  ok('B2 문 이름은 화면의 문과 같음, 방향은 한 번만', r.a.door === '선창 창고 문' && r.a.now === "선창 외곽: ▶ 오른쪽의 '선창 창고 문' 쪽으로" && r.a.sign === '선창 창고 문▶' && / r /.test(' ' + r.a.side + ' '), r.a);
  ok('B3 창에도 같은 답', /선창 외곽/.test(r.w.info) && /부두 쥐/.test(r.w.info) && /창고의 흔적/.test(r.w.info), r.w);
  ok('B4 앞으로 갈 곳은 이름을 숨김', r.w.road.filter((x) => /^next/.test(x)).length >= 3 && r.w.road.filter((x) => /^next/.test(x)).every((x) => x === 'next:아직 가 보지 않은 곳'), r.w.road);
  ok('B5 곁의 이야기를 하는 중이면 그것으로 올리게', r.b.kind === 'train' && r.b.boxes === 2 && !/쪽으로/.test(r.b.card) && /선창 창고 문/.test(r.b.now), r.b);
  r = await p.evaluate(() => AU.Test.quiet(() => { __fresh(); __upto('q_a1_variant'); __put('porto', 6480); AU.G.S.level = 4; AU.G.startQuest('q_guild_rats'); return __see(); }));
  ok('B6 곁의 이야기만 받았어도 다음 메인이 맨 위', r.kind === 'take' && r.id === 'q_a1_variant' && /★/.test(r.card) && /부두 쥐 소탕/.test(r.body) && r.boxes === 2 && r.door === '선창 길드' && r.now === "▶ 오른쪽의 '선창 길드' 쪽으로", r);
  r = await p.evaluate(() => AU.Test.quiet(() => { __fresh(); __upto('q_v9'); const out = {}; for (const m of ['harbor_clearing', 'east_road', 'd_road', 'd_city', 'd_room', 'd_mine']) { if (!AU.MAPS[m]) continue; __put(m); AU.UI.tab.wmFrom = null; AU.UI.open('worldmap'); out[m] = AU.UI.winEl.querySelectorAll('.wm-me').length + (AU.UI.winEl.querySelector('.wm-tab.on') || {}).textContent; AU.UI.close(); } return out; }));
  ok('B7 2막 맵과 장면 맵 모두 월드맵에 지금 자리가 보임', Object.keys(r).length >= 5 && Object.values(r).every((x) => x[0] === '1'), r);
  r = await p.evaluate(() => AU.Test.quiet(() => { __fresh(); __upto(null); __put('d_city', 1500); const a = __see(), w = __win(); return { a, w, lv: AU.G.S.level }; }));
  ok('B8 2막을 마치면 "다음 이야기는 준비 중"', r.a.kind === 'end' && /다음 이야기는 준비 중/.test(r.a.card) && !/부두 쥐|상자 게/.test(r.a.card + r.a.body) && r.w.road.some((x) => x === 'now:준비 중이에요'), r);

  /* 3. 예전 저장 */
  r = await p.evaluate(() => AU.Test.quiet(() => { const S = AU.G.S; __fresh(); __upto('q_v1'); S.quests.q_w1 = { state: 'done', prog: [1], spots: {} }; AU.Test.finish('q_w2'); AU.Test.begin('q_w3'); S.level = 17; S.visited.west_town = true; __put('west_pass'); return { a: __see(), w: __win() }; }));
  ok('C1 예전 서부 2막 저장: 하던 메인을 그대로 가리키고 사막 길은 보이지 않음', r.a.kind === 'go' && r.a.id === 'q_w3' && r.a.door === '아글라이아' && r.w.road.some((x) => /^now:.*아글라이아/.test(x)) && !r.w.road.some((x) => /모래|타마리스/.test(x)), r);
  r = await p.evaluate(() => AU.Test.quiet(() => { const S = AU.G.S, out = []; for (const lv of [15, 28, 35, 42, 50]) { __fresh(); for (const id of Object.keys(AU.QUESTS)) if (AU.questKind(id) === 'main' && AU.QUESTS[id].minLevel <= lv && !/^q_v/.test(id)) S.quests[id] = { state: 'done', prog: [], spots: {} }; S.level = lv; if (lv === 50) S.flags.a7_done = true; __put('porto'); const a = __see(), w = __win(); out.push([lv, a.kind, a.card, w.road.length, w.info.length]); } return out; }));
  ok('C2 예전 저장(Lv.15~50)에서도 답이 있고 창이 열림', r.every((x) => x[1] && x[2] && x[3] > 5 && x[4] > 5 && !/undefined|NaN/.test(x[2])), r);
  r = await p.evaluate(() => AU.Test.quiet(() => { __fresh(); __upto('q_h1f'); AU.Test.begin('q_h1f'); __put('gorge', 640); return __see(); }));
  ok('C3 1막 끝 싸움에서 쓰러져 협곡에서 일어나도 아지트로 가는 문을 가리킴', r.door === '검은 아지트' && r.now.includes("'검은 아지트'"), r);

  /* 4. 이정표를 숨길 때와 놓을 자리 */
  r = await p.evaluate(() => AU.Test.quiet(() => { const S = AU.G.S, UI = AU.UI, W = AU.World, Way = AU.Way, on = () => { Way._c = null; Way.sign(); return UI.hud.sign.classList.contains('show'); }, out = {}; __fresh(); __upto('q_a1_variant'); AU.Test.begin('q_a1_variant'); S.visited.docks = true; __put('porto', 6480); out.base = on();
    UI.open('inventory'); out.win = on(); UI.close(); const d = UI.dialog; UI.dialog = { t: 1 }; out.dialog = on(); UI.dialog = d; const st = W.stealthOn; W.stealthOn = () => true; out.stealth = on(); W.stealthOn = st; const bl = W.isBlocked; W.isBlocked = () => true; out.scene = on(); W.isBlocked = bl;
    const ms = W.monsters; W.monsters = [{ alive: true, d: {}, state: 'chase', x: W.player.x + 200 }]; out.fight = on(); W.monsters = [{ alive: true, d: {}, state: 'patrol', x: W.player.x + 200 }]; out.calm = on(); W.monsters = [{ alive: true, d: { boss: true }, state: 'patrol', x: W.player.x + 900 }]; out.boss = on(); W.monsters = ms;
    const pt = Way.next().portal; W.camX = pt.x - 640; out.seen = on(); W.camX = W.player.x - 640; Way.setSignOff(true); out.off = on(); Way.setSignOff(false); out.back = on(); return out; }));
  ok('D1 창·대화·장면·잠입·싸움·보스 때와 문이 화면에 있을 때 숨음', r.base && !r.win && !r.dialog && !r.stealth && !r.scene && !r.fight && r.calm && !r.boss && !r.seen, r); ok('D2 끄고 켤 수 있음', !r.off && r.back, r);
  r = await p.evaluate(() => { const Way = AU.Way, W = AU.CONFIG.W, bad = []; let n = 0, none = 0; const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    for (const side of [-1, 1]) for (const w of [150, 200, 260]) for (const h of [58, 80]) for (let th = 0; th <= 420; th += 20) for (const tx of [0, 12, 480, 980]) { const box = [{ x: 12, y: 12, w: 250, h: 150 }, { x: tx, y: 170, w: 290, h: th }]; n++; const s = Way.signSpot(side, w, h, box); if (!s) { none++; continue; } if (box.some((b) => hit({ x: s.x, y: s.y, w, h }, b)) || s.y + h > 386 || s.x < 0 || s.x + w > W) bad.push([side, w, h, th, tx, s]); } return { n, none, bad: bad.slice(0, 5) }; });
  ok('D3 놓을 자리(' + r.n + '가지)가 미니맵·목표창·문 이름·아래 칸과 겹치지 않음', !r.bad.length && r.none < r.n / 10, r);

  /* 5. 키 */
  await p.evaluate(() => { __put('porto'); AU.main.running = true; }); await sleep(200);
  await p.keyboard.press('KeyG'); await sleep(150); r = await p.evaluate(() => ({ w: AU.UI.curName, t: AU.UI.winEl.textContent.slice(0, 40) })); ok('E1 G로 열림', r.w === 'way' && /길라잡이/.test(r.t), r);
  await p.keyboard.press('Escape'); await sleep(150); r = await p.evaluate(() => ({ w: AU.UI.curName, any: AU.UI.anyOpen() })); ok('E2 Esc는 이 창만 닫음(메뉴가 열리지 않음)', !r.w && !r.any, r);
  await p.keyboard.press('KeyG'); await sleep(100); await p.keyboard.press('KeyG'); await sleep(100); r = await p.evaluate(() => AU.UI.anyOpen()); ok('E3 G를 한 번 더 누르면 닫힘', !r, r);
  const load = (over) => p.evaluate((o) => { const old = Object.assign({}, AU.Input.bindings); delete old.way; for (const a in old) if (Object.values(o).includes(old[a])) old[a] = ''; Object.assign(old, o); AU.Input.load(old); const b = AU.Input.bindings; return { inventory: b.inventory, jump: b.jump, way: b.way }; }, over);
  r = await load({ inventory: 'KeyG', jump: 'KeyX' }); ok('E4 G를 다른 데 쓰던 저장: 그 설정이 그대로이고 길라잡이만 키가 빔', r.inventory === 'KeyG' && r.jump === 'KeyX' && r.way === '', r);
  r = await p.evaluate(() => AU.Test.quiet(() => { __put('porto'); let c2 = ''; __see(); const b = AU.UI.hud.trackWay; c2 = b.textContent; b.click(); const w = AU.UI.curName; AU.UI.close(); return { c: c2, w }; })); ok('E5 키가 없어도 목표창의 단추로 열림', r.c === '길라잡이' && r.w === 'way', r);
  r = await load({ inventory: 'KeyI', jump: 'KeyX' }); ok('E6 G를 쓰지 않던 예전 키 저장에는 G가 붙음', r.way === 'KeyG' && r.jump === 'KeyX' && r.inventory === 'KeyI', r);
  r = await p.evaluate(() => AU.Test.quiet(() => { const bad = []; __fresh(); __put('porto', 6480); for (const id of AU.Test.chain()) { AU.Test.levelTo(AU.QUESTS[id].minLevel); const a = __see(), w = __win(); if (/null|undefined|NaN/.test(a.card + a.sign + w.info + w.road)) bad.push([id, a.card, a.sign, w.info]); AU.Test.finish(id); } return bad; })); ok('Z0 화면 글에 null 같은 말이 섞이지 않음', !r.length, r.slice(0, 2));
  r = await p.evaluate(() => AU.Test.quiet(() => { const bad = []; __fresh(); __put('porto', 6480); for (const id of AU.Test.chain()) { AU.Test.levelTo(AU.QUESTS[id].minLevel); const a = __see(); if (a.now.includes(' + ') || !a.now || a.boxes > 2) bad.push([id, a.now, a.boxes]); AU.Test.begin(id); const c = __see(); if (c.now.includes(' + ') || c.boxes > 1) bad.push([id, c.now, c.boxes]); AU.Test.finish(id); } return bad; })); ok('S1 목표창은 하던 퀘스트 칸 그대로이고 노란 방향 줄은 하나뿐', !r.length, r.slice(0, 4));
  ok('Z1 오류 없음', errs.length === 0, errs.slice(0, 5));
  console.log(`합계 ${pass}/${pass + fail} 통과`); await b.close(); process.exit(fail ? 1 : 0);
})();
