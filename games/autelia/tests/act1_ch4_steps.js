/* 12-27 1막 4장 레벨 계단(11 → 12 → 13 → 15)·쓰러지면 제페토의 천막에서 일어남·예전 저장 보정·무기점은 지금 막의 장비만 */
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards';
const R = []; const note = (id, name, ok, ev) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + ev); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); const ev = (fn, a) => p.evaluate(fn, a);
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); } if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('porto')); await sleep(300);
  // A. 레벨 계단: 처치 경험치 없이 퀘스트만 마쳐도 단계마다 최소 레벨이 됨. 끝은 전과 같은 Lv.15
  const lv = await ev(() => { const G = AU.G, S = G.S, out = {}; S.level = 10; S.exp = 0; S.flags.awakened = true; S.freePoints = 0;
    for (const id of ['q_s1_silver', 'q_s1_test', 'q_first', 'q_forest', 'q_guild_talk', 'q_a1_variant', 'q_a1_traces', 'q_a1_boars', 'q_a2_secret', 'q_a3_recon', 'q_a3_crystal', 'q_a3_scout', 'q_a3_jepeto']) S.quests[id] = { state: 'done', prog: [], spots: {} };
    for (const id of ['q_h1a', 'q_h1b', 'q_h1c', 'q_h1d', 'q_h1f']) { S.quests[id] = { state: 'ready', prog: [], spots: {} }; G.turnIn(id); out[id] = S.level; } out.pts = S.freePoints; return out; });
  note('A1', '4장 단계별 레벨 11·12·13, 움브라 뒤 15', lv.q_h1a === 11 && lv.q_h1b === 12 && lv.q_h1c === 13 && lv.q_h1d >= 13 && lv.q_h1d < 15 && lv.q_h1f === 15, JSON.stringify(lv));
  note('A2', '스탯 포인트 합은 전과 같음(11~15레벨 5점)', lv.pts === 5, String(lv.pts));
  // B. 다시 일어나는 곳
  const die = async (map, q) => { await ev(([map, q]) => { const S = AU.G.S; S.quests.q_h1a && !q && delete S.quests.q_h1a; if (q) S.quests.q_h1a = { state: 'active', prog: [0, 0], spots: {} }; AU.World.enterMap(map, 700, true); AU.UI.dialog = null; S.hp = 0; AU.World.player.dead = true; AU.World.deadT = 0; }, [map, q]);
    await sleep(2300); await ev(() => { AU.UI.dialog = null; const o = document.querySelector('.dn-opt'); if (o) o.click(); }); await sleep(200); return ev(() => ({ map: AU.World.mapId, x: Math.round(AU.World.player.x), hp: AU.G.S.hp > 0, safe: !AU.World.monsters.some((m) => m.alive && Math.abs(m.x - AU.World.player.x) < 500) })); };
  for (const m of ['hide_outer', 'hide_duel', 'hide_tunnel', 'hide_lab', 'hide_study', 'hide_boss', 'gorge']) { const r = await die(m, true); note('B-' + m, '제페토의 천막에서 일어남(둘레에 적 없음)', r.map === 'gorge' && Math.abs(r.x - 640) < 40 && r.hp && r.safe, JSON.stringify(r)); }
  { const r = await die('gorge', false); note('B-3장', '4장을 시작하기 전 협곡에서는 전처럼 항구', r.map === 'porto', JSON.stringify(r)); }
  { const r = await die('forest', true); note('B-숲', '다른 사냥터는 전처럼 항구', r.map === 'porto', JSON.stringify(r)); }
  // C. 예전 저장: 레벨이 모자란 채 멈춘 저장을 이어하면 그 단계 최소 레벨까지
  const old = async (level, done, act) => { await ev(([level, done, act]) => { const S = AU.G.S; S.level = level; S.exp = 5; S.jobChanged = false; S.quests = {}; for (const id of done) S.quests[id] = { state: 'done', prog: [], spots: {} }; if (act) S.quests[act] = { state: 'active', prog: AU.QUESTS[act].objectives.map(() => 0), spots: {} }; S.map = 'porto'; AU.G.save('t'); }, [level, done, act]);
    await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(400); return ev(() => AU.G.S.level); };
  const upto = (n) => ['q_s1_silver', 'q_s1_test', 'q_first', 'q_forest', 'q_guild_talk', 'q_a1_variant', 'q_a1_traces', 'q_a1_boars', 'q_a2_secret', 'q_a3_recon', 'q_a3_crystal', 'q_a3_scout', 'q_a3_jepeto', 'q_h1a', 'q_h1b', 'q_h1c'].slice(0, n);
  const c1 = await old(5, upto(7)), c2 = await old(10, upto(15), 'q_h1c'), c3 = await old(14, upto(16), 'q_h1d'), c4 = await old(2, upto(3));
  note('C1', '2장 끝에서 멈춘 Lv.5 저장 → 6, 실험 구역 중인 Lv.10 저장 → 12', c1 === 6 && c2 === 12, c1 + ' ' + c2);
  note('C2', '이미 더 높은 저장·초반 저장은 그대로', c3 === 14 && c4 === 2, c3 + ' ' + c4);
  // D. 무기점
  const shop = (level, q, inv) => ev(([level, q, inv]) => { const S = AU.G.S; S.level = level; S.quests = {}; for (const id of q) S.quests[id] = { state: 'done', prog: [], spots: {} }; if (inv) { S.inv[inv] = 1; } AU.UI.close && AU.UI.close(); AU.G.openShop('weapon'); AU.UI.tab.shopw = 'buy'; AU.UI.open('shop');
    const rows = document.querySelectorAll('.shopleft .shoplist > *').length, bag = (document.querySelector('.shopsplit') || { textContent: '' }).textContent, t = [...new Set(AU.shopGear(S).filter((id) => AU.ITEMS[id].type === 'equip').map((id) => AU.ITEMS[id].reqLv || 1))].sort((a, b) => a - b).join(); AU.UI.close(); return { rows, t, has: inv ? bag.includes(AU.ITEMS[inv].name) : null }; }, [level, q, inv]);
  const s1 = await shop(1, []), s2 = await shop(15, ['q_h1g']), s3 = await shop(25, ['q_h1g', 'q_n1']), s4 = await shop(1, [], 'sword_star');
  note('D1', '1막은 Lv.15까지의 장비만', s1.t === '1,5,10,15' && s1.rows === 27, JSON.stringify(s1));
  note('D2', '2막은 Lv.15·18 장비, 3막은 Lv.18·25 장비', s2.t === '15,18' && s3.t === '18,25', JSON.stringify([s2, s3]));
  note('D3', '가방에 있는 장비는 목록과 상관없이 그대로 보임', s4.has === true, JSON.stringify(s4));
  note('Z', '오류 없음', errs.length === 0, errs.join(' | ') || '0건');
  await b.close(); const f = R.filter((x) => !x).length; console.log('\n' + (R.length - f) + '/' + R.length + ' 통과'); process.exit(f ? 1 : 0);
})();
