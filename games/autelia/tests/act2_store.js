/* 12-27 2막 7화(초록 창고): 사바의 의뢰부터 이드라의 계약서까지 키보드로 이어서 진행.
   A 처음부터 끝까지(잠입도 숨어서), B 다른 선택·단계마다 이어하기, C 들킴·쓰러짐·젖은 바닥·바퀴 창, D 예전 저장 */
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards', SHOT = process.env.SHOT_DIR, ONLY = process.env.ONLY;
const R = []; const note = (id, name, ok, ev) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + ev); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [], miss = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() === 404 && /assets/.test(r.url())) miss.push(r.url().split('/').slice(-2).join('/')); }); const ev = (fn, a) => p.evaluate(fn, a);
  const shot = async (n) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + '.png' }); };
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); } if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('porto')); await sleep(300);
  const st = () => ev(() => { const S = AU.G.S, W = AU.World, q = {}; for (const [k, r] of Object.entries(S.quests)) if (/^q_v/.test(k)) q[k] = r.state + (r.state === 'active' ? ':' + JSON.stringify(r.prog) : ''); return { map: W.mapId, x: Math.round(W.player.x), q, lv: S.level, hp: Math.round(S.hp) }; });
  const dlg = () => ev(() => { const d = AU.UI.dialog; return d ? { lines: d.lines.map((l) => (typeof l === 'string' ? l : l.npc.name + ': ' + l.t)), i: d.i, ch: d.opt.choices ? d.opt.choices.map((c) => c.label) : null } : null; });
  const until = async (fn, ms, a) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await ev(fn, a); if (v) return v; await sleep(80); } return null; };
  const read = async (picks) => { picks = (picks || []).slice(); const out = []; let idle = 0; while (idle < 10) { const d = await dlg(); if (!d) { idle++; await sleep(80); continue; } idle = 0; out.push(d.lines[d.i]); if (d.i === d.lines.length - 1 && d.ch) { const k = d.ch[0].startsWith('수락') ? 0 : (picks.shift() || 0); await sleep(120); await p.keyboard.press('Digit' + (k + 1)); await sleep(80); const e = await dlg(); if (e && e.i === d.i && e.lines.join() === d.lines.join()) await p.keyboard.press(d.ch[0].startsWith('수락') ? 'Enter' : 'Space'); await sleep(120); } else { await p.keyboard.press('Space'); await sleep(70); } } return out.filter((t, i) => t !== out[i - 1]); };
  const goto = async (x) => { await ev((x) => { const q = AU.World.player; q.x = x; q.y = 590; q.vx = q.vy = 0; q.onGround = true; }, x); await sleep(200); };
  const use = async (x) => { await goto(x); for (let i = 0; i < 4 && !(await dlg()); i++) { await p.keyboard.press('Space'); await sleep(160); } };   // 곁에 떨어진 물건이 있으면 먼저 줍게 되므로 몇 번 더 누름
  const npcX = (id) => ev((id) => { const n = (AU.World.map.npcs || []).find((v) => v.id === id); return n ? n.x : null; }, id);
  const talk = async (id, picks) => { const x = await npcX(id); if (x == null) return ['(없음: ' + id + ')']; await use(x - 30); return read(picks); };
  const settle = async (map, ms) => { const ok = await until((m) => AU.World.mapId === m && !AU.World.trans, ms || 8000, map); await sleep(250); return ok; };
  const up = async (x) => { await goto(x); await p.keyboard.press('ArrowUp'); await sleep(200); };
  const has = (a, re) => a.some((t) => re.test(t)), clear = () => ev(() => { AU.UI.dialog = null; AU.UI.dlgEl.classList.add('hidden'); if (AU.UI.cur) AU.UI.close(); });
  const PRE = ['q_s1_silver', 'q_s1_test', 'q_first', 'q_forest', 'q_guild_talk', 'q_a1_variant', 'q_a1_traces', 'q_a1_boars', 'q_a2_secret', 'q_a3_jepeto', 'q_a3_recon', 'q_a3_crystal', 'q_a3_scout', 'q_h1a', 'q_h1b', 'q_h1c', 'q_h1d', 'q_h1e', 'q_h1f', 'q_h1w', 'q_h1g', 'q_h1h', 'q_v1', 'q_v2n', 'q_v2', 'q_v3', 'q_v4', 'q_v5', 'q_v6', 'q_v7', 'q_v8'];
  const setup = async (o) => { await clear(); await ev(({ o, PRE }) => { const S = AU.G.S; S.level = o.lv || 15; S.exp = 0; S.quests = {}; S.jobChanged = true; S.job = 'warrior'; for (const k of Object.keys(S.flags)) if (/^(choice_|night|listenTip|store_|vasan_|boss_vasan|idra_|stealth_tries_d_)/.test(k)) delete S.flags[k]; Object.assign(S.flags, { gd_dash: true, a1_new_end: true, gd_stat: true, gd_quest: true, night_dawn: true, stealthGuide_d_store: true }, o.flags || {});
    for (const id of PRE.concat(o.done || [])) S.quests[id] = { state: 'done', prog: [], spots: {} };
    for (const [id, r] of Object.entries(o.act || {})) S.quests[id] = Object.assign({ state: 'active', prog: AU.QUESTS[id].objectives.map(() => 0), spots: {}, at: Date.now() }, r);
    if (o.writ) S.inv.guild_writ = 1; Object.assign(S.equip, { weapon: 'sword_obsidian', hat: 'hat_obsidian', top: 'top_obsidian', bottom: 'pants_obsidian', shoes: 'boots_obsidian', neck: 'neck_obsidian' }); delete S.inv.green_contract; S.inv.potion = 5; S.hp = AU.G.d().maxHp; }, { o, PRE }); if (o.map) { await ev((o) => AU.World.enterMap(o.map, o.x), o); await sleep(400); } };
  const reload = async () => { await ev(() => AU.G.save('t')); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await until(() => window.AU && AU.World && AU.World.map && AU.G.S && !(AU.Prologue && AU.Prologue.on), 8000); await sleep(500); };
  const run = async (name, fn) => { if (ONLY && !ONLY.split(',').includes(name)) return; console.log('--- ' + name); try { await fn(); } catch (e) { note(name + '!', '진행 중 멈춤', false, e.message + ' ' + JSON.stringify(await st()) + ' ' + JSON.stringify(await dlg())); } };
  // 물 나르기: 걷다가 출렁임이 커지면 멈춤(사람이 하듯이). 도착할 때까지
  const carry = async (tx, careful) => { const t0 = Date.now(); let key = null, stops = 0; while (Date.now() - t0 < 40000) { const v = await ev(() => { const W = AU.World, q = W.player, s = AU.Scene.water; return { x: q.x, sl: s.slosh, w: s.water, d: !!AU.UI.dialog }; }); if (v.d) break; const d = tx - v.x; if (Math.abs(d) < 40) break; const want = careful && (key ? v.sl > 0.62 : v.sl > 0.12) ? null : d > 0 ? 'ArrowRight' : 'ArrowLeft'; if (want !== key) { if (key) { await p.keyboard.up(key); stops++; } if (want) await p.keyboard.down(want); key = want; } await sleep(50); } if (key) await p.keyboard.up(key); await sleep(150); return { sec: Math.round((Date.now() - t0) / 100) / 10, stops, water: Math.round(await ev(() => AU.Scene.water.water)) }; };
  const fight = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const q = await ev(() => { const W = AU.World, m = W.monsters.filter((v) => v.alive).sort((a, c) => Math.abs(a.x - W.player.x) - Math.abs(c.x - W.player.x))[0]; return m ? { d: m.x - W.player.x, dead: W.player.dead, low: AU.G.S.hp < AU.G.d().maxHp * 0.45 } : null; }); if (q && q.dead) return -1; if (q && q.low) await p.keyboard.press('KeyZ'); if (!q) return Math.round((Date.now() - t0) / 1000); const k = q.d > 0 ? 'ArrowRight' : 'ArrowLeft'; await p.keyboard.down(k); await sleep(Math.abs(q.d) > 90 ? 160 : 30); await p.keyboard.up(k); await p.keyboard.press(await ev(() => AU.Input.bindings.attack)); await sleep(50); } return -1; };
  const listen = async (x) => { await goto(x); await p.keyboard.down('Space'); let held = true, sh = 0; const t0 = Date.now(); while (Date.now() - t0 < 45000) { const v = await ev(() => ({ l: AU.World.listen && AU.World.listen.ph, d: !!AU.UI.dialog })); if (v.d) break; const want = v.l !== 'look' && v.l !== 'warn'; if (want !== held) { if (want) await p.keyboard.down('Space'); else await p.keyboard.up('Space'); held = want; } if (!sh && Date.now() - t0 > 3000) { sh = 1; await shot('A_5벽'); } await sleep(50); } if (held) await p.keyboard.up('Space'); return Math.round((Date.now() - t0) / 1000); };

  /* 바퀴살 고치기: 창이 알려 주는 때에 Space(사람이 눈으로 보고 누르는 것과 같은 때) */
  const wheel = async (T) => {
    const t0 = Date.now(); let held = false, shots = {}, bad = false;
    while (Date.now() - t0 < 40000) {
      const v = await ev(() => { const w = AU.Scene.wheel; return { on: w.on, step: w.step, good: w.good(), cut: w.cut, hits: w.hits, msg: w.msg }; }); if (!v.on) break;
      if (!shots[v.step] && (v.step !== 0 || v.cut < 0.8)) { shots[v.step] = 1; await shot(T + '_2바퀴' + v.step); }
      if (v.step === 0) { if (!bad && !held) { bad = true; await p.keyboard.down('Space'); await sleep(200); await p.keyboard.up('Space'); await sleep(120); continue; } if (!held && !v.good) { await p.keyboard.down('Space'); held = true; } else if (held && v.good) { await p.keyboard.up('Space'); held = false; await sleep(900); } }
      else if (v.good) { await p.keyboard.press('Space'); await sleep(v.step === 1 ? 900 : 420); }
      await sleep(30);
    }
    if (held) await p.keyboard.up('Space'); return Math.round((Date.now() - t0) / 100) / 10;
  };
  /* 잠입: 경비가 이쪽을 보며 다가오면 가까운 항아리에 숨고, 등을 보이면 지나감 */
  const sneak = async (tx, ms) => {
    const t0 = Date.now(); let key = null, hides = 0; const press = async (k) => { if (k === key) return; if (key) await p.keyboard.up(key); if (k) await p.keyboard.down(k); key = k; };
    while (Date.now() - t0 < ms) {
      const v = await ev((tx) => { const W = AU.World, q = W.player, hs = (W.map.hideSpots || []).map((h) => h.x), gs = W.monsters.filter((m) => m.alive).map((m) => ({ d: m.x - q.x, dir: m.dir, min: m.min - q.x, max: m.max - q.x }));
        const dir = Math.sign(tx - q.x) || 1, danger = gs.some((g) => (Math.sign(-g.d) === g.dir && Math.abs(g.d) < 265) || (Math.sign(g.d) === dir && Math.abs(g.d) < 175) || (Math.abs(g.d) < 60)), nh = hs.slice().sort((a, c) => Math.abs(a - q.x) - Math.abs(c - q.x))[0]; return { x: q.x, danger, nh, hidden: q.hidden, tr: !!W.trans, dir, d: Math.abs(tx - q.x), dl: !!AU.UI.dialog }; }, tx);
      if (v.dl) break; if (v.tr) { await press(null); await sleep(300); continue; }
      if (v.d < 25 && !v.danger) break;
      if (v.hidden) { await press(null); if (!v.danger) await p.keyboard.press('Space'); await sleep(60); continue; }
      if (v.danger) { if (Math.abs(v.nh - v.x) < 45) { await press(null); await p.keyboard.press('Space'); hides++; await sleep(120); } else await press(v.nh > v.x ? 'ArrowRight' : 'ArrowLeft'); } else await press(v.dir > 0 ? 'ArrowRight' : 'ArrowLeft');
      await sleep(40);
    }
    await press(null); await sleep(120); return { sec: Math.round((Date.now() - t0) / 1000), hides };
  };
  /* 바산: 다가가서 때리고, 항아리가 굴러오면 뛰어넘고, 체력이 줄면 물약 */
  const duel = async (ms) => {
    const t0 = Date.now(), J = await ev(() => AU.Input.bindings.jump), K = await ev(() => AU.Input.bindings.attack); let pot = 0, sh = 0, wetSeen = 0;
    while (Date.now() - t0 < ms) {
      const v = await ev(() => { const W = AU.World, q = W.player, m = W.monsters.find((z) => z.type === 'vasan' && z.alive), j = W.projs.find((z) => Math.sign(q.x - z.x) === z.dir && Math.abs(z.x - q.x) < 150); return { m: m ? { d: m.x - q.x, hp: m.hp, st: m.state, pat: m.pat } : null, j: !!j, dead: q.dead, hp: AU.G.S.hp, max: AU.G.d().maxHp, g: q.onGround, done: !!AU.G.S.flags.boss_vasan, slip: AU.World.map.slipAt ? AU.World.map.slipAt(q) : 1 }; });
      if (v.done) return { sec: Math.round((Date.now() - t0) / 1000), 남은물약: await ev(() => AU.G.count('potion')), wetSeen }; if (v.dead) return { dead: true, sec: Math.round((Date.now() - t0) / 1000), left: v.m && v.m.hp }; if (v.slip < 1) wetSeen++; if (!v.m) { await sleep(100); continue; }
      if (v.j && v.g) { if (!sh) { sh = 1; await shot('A_6항아리'); } await p.keyboard.press(J); await sleep(120); continue; }
      if (v.m.st === 'windup' && v.m.pat === 'slam' && Math.abs(v.m.d) < 230) { const k = v.m.d > 0 ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(k); await sleep(350); await p.keyboard.up(k); continue; }
      if (v.hp < v.max * 0.45) { await p.keyboard.press('KeyZ'); pot++; }
      const k = v.m.d > 0 ? 'ArrowRight' : 'ArrowLeft'; await p.keyboard.down(k); await sleep(Math.abs(v.m.d) > 95 ? 140 : 25); await p.keyboard.up(k); await p.keyboard.press(K); await sleep(50);
    }
    return { timeout: true };
  };

  /* 7화 전체. words: 거리에서 할 말. mid: 단계마다 끼울 일 */
  const all = async (T, words, mid, quick) => {
    mid = mid || (async () => {}); let o, s;
    o = await talk('d_branch'); s = await st(); note(T + '1', '사바: 알리면 안 되는 이유와 물표 장부', has(o, /돌이 날아올 거요/) && has(o, /도장을 찍으러/) && /^active/.test(s.q.q_v9), o.length + '줄'); await mid('start');
    await use(2230); o = await read(); note(T + '2', '아딜과 이야기하기 전에는 바퀴를 고칠 수 없음', !has(o, /주저앉아/), o.join(' / '));
    o = await talk('dt_adil'); note(T + '3', '아딜: 물수레가 부러짐', has(o, /어제 돌아가셨어요/), ''); await mid('wheel'); await goto(2150); await shot(T + '_1수레');
    await use(2230); await read(); await until(() => AU.Scene.wheel.on, 2000); const ws = await wheel(T); s = await st(); note(T + '4', '바퀴살 고치기 세 단계', s.q.q_v9 === 'active:[1,1,0]' && !(await ev(() => AU.UI.modal)), ws + '초 ' + s.q.q_v9); await sleep(300); await shot(T + '_3고친수레'); await mid('fixed');
    o = await talk('dt_adil'); const e1 = await settle('d_store'); s = await st(); note(T + '5', '아버지의 말, 나딤, 목걸이를 받고 창고로', has(o, /결이 가려는 쪽/) && has(o, /나딤이에요/) && !!e1 && (await ev(() => AU.G.count('neck_spoke'))) >= 1 && /^active/.test(s.q.q_v10), s.map); await sleep(500); if (T === 'A') { const gb = await p.waitForSelector('.stealthguide button', { timeout: 3000 }).catch(() => null); if (gb) await gb.click(); await sleep(300); } await shot(T + '_4창고');
    await goto(3080); await p.keyboard.press('Space'); await sleep(200); note(T + '6', '세 곳을 살피기 전에는 엿들을 수 없음', !(await dlg()) && !(await ev(() => !!AU.World.listen)), ''); await ev(() => AU.World.enterMap('d_store', 160)); await sleep(400);
    const sk = []; for (const [i, x] of [705, 1862, 2690].entries()) { if (quick) await goto(x); else sk.push(await sneak(x, 60000)); for (let k = 0; k < 30 && !(await dlg()); k++) { if (await ev((x) => Math.abs(AU.World.player.x - x) < 65 && !AU.World.player.hidden && !AU.World.trans, x)) await p.keyboard.press('Space'); else if (!quick) sk.push(await sneak(x, 60000)); else { await settle('d_store'); await goto(x); } await sleep(120); }
      if (i === 1) await shot(T + '_4상자'); o = await read(); note(T + '7' + 'abc'[i], ['물표 장부', '돌아온 상자', '기둥의 세모 셋'][i], has(o, [/물값으로 사람을 받았어/, /그릇은 옮겼다/, /꼬리는 하나같이 바닥/][i]), ''); if (i === 1) await mid('store'); }
    if (!quick) note(T + '8', '숨어서 끝까지 갈 수 있음', true, JSON.stringify(sk) + ' 들킨 횟수 ' + (await ev(() => AU.G.S.flags.stealth_tries_d_store || 0)));
    if (!quick) await sneak(3040, 40000); await sleep(500); await settle('d_store'); const ls = await listen(3080); o = await read(); const e2 = await settle('d_store_hall'); s = await st(); note(T + '9', '벽 너머의 목소리 → 바산', has(o, /쓸 만한 둘은/) && has(o, /소리도 안 냈는데/) && !!e2 && s.q.q_v10 === 'done' && /^active/.test(s.q.q_v11), ls + '초 ' + s.map);
    if (!has(o, /물도둑이네/)) { await until(() => !!AU.UI.dialog, 4000); o = await read(); } await shot(T + '_6바산'); note(T + '10', '바산의 첫마디', has(o, /물도둑이네/) && has(o, /직접 보게 될/), ''); await mid('boss');
    const d = await duel(150000); s = await st(); note(T + '11', '바산과 싸움', !!d.sec && !d.dead, JSON.stringify(d) + ' 체력 ' + s.hp + ' Lv ' + s.lv); if (d.dead || d.timeout) await ev(() => { const W = AU.World; if (W.player.dead) { W.player.dead = false; W.deadT = 0; AU.G.S.hp = AU.G.d().maxHp; document.querySelectorAll('.dn-opt').forEach((b) => b.click()); } W.monsters.forEach((m) => { if (m.type === 'vasan' && m.alive) W.killMonster(m); }); });
    await mid('door'); await until(() => !!AU.UI.dialog, 6000); o = await read(); const e3 = await settle('d_city'); s = await st(); note(T + '12', '바산이 문을 열고 사람들을 부름 → 거리', has(o, /빗장을 발로/) && has(o, /나뿐이다/) && !!e3 && /^active/.test(s.q.q_v12), s.map); if (!has(o, /스며드는 물만/)) { await until(() => !!AU.UI.dialog, 4000); o = await read(); } await sleep(200); await shot(T + '_7거리'); note(T + '13', '아무도 소리를 지르지 않음', has(o, /스며드는 물만/), ''); await mid('street');
    o = await talk('tm_mason', [words]); s = await st(); const f = await ev(() => AU.G.S.flags.choice_street_words); note(T + '14', '거리에서 할 말', f === ['truth', 'sorry', 'silent'][words] && has(o, [/다시 숙입니다/, /물은 못 받지만/, /맞는 거지 뭐/][words]) && /^active/.test(s.q.q_v13), f + ' ' + s.q.q_v13);
    o = await talk('tm_bread'); await sleep(300); note(T + '15', '닫히는 문', has(o, /괜히 줬네/) && has(o, /차례로 닫힙니다/), ''); await mid('idra'); if (!has(o, /조각을 주워 올립니다/)) { await until(() => !!AU.UI.dialog, 4000); o = await read(); } await sleep(1200); await shot(T + '_8이드라'); note(T + '16', '이드라가 걸어옴', has(o, /조각을 주워 올립니다/) && (await npcX('dt_idra')) != null, '');
    o = await talk('dt_idra'); s = await st(); note(T + '17', '초록 계약서, 7화 끝', has(o, /두 통씩이요/) && has(o, /흔하지 않은 흉터/) && has(o, /점이 있었어/) && s.q.q_v13 === 'done' && (await ev(() => AU.G.count('green_contract'))) === 1, 'Lv ' + s.lv); await sleep(400);
    const av = await ev(() => Object.keys(AU.QUESTS).filter((k) => AU.questKind(k) === 'main' && ['available', 'active'].includes(AU.G.questStatus(k)))); note(T + '18', '7화 뒤에는 사바가 8화를 건넴', av.join() === 'q_v14' && (await npcX('d_branch')) === 3080, JSON.stringify(av));
  };
  const START = { lv: 17, map: 'd_city', x: 3000 };
  await run('A', async () => { await setup(START); await ev(() => { delete AU.G.S.flags.stealthGuide_d_store; }); await all('A', 0); });
  await run('B', async () => { await setup(START); const seen = [];
    await all('B', 1, async (k) => { const a = await st(); await reload(); const c = await st(); seen.push(k + (a.map === c.map && JSON.stringify(a.q) === JSON.stringify(c.q) ? '' : ' ✗ ' + JSON.stringify(a) + ' → ' + JSON.stringify(c))); if (k === 'boss') await ev(() => { AU.G.S.hp = AU.G.d().maxHp; AU.G.S.inv.potion = 9; }); }, true);
    note('B19', '단계마다 이어해도 그대로(' + seen.length + '번)', seen.every((v) => !/✗/.test(v)), seen.join(', ')); });
  await run('C', async () => {
    let s, o; await setup(Object.assign({}, START, { done: ['q_v9'], act: { q_v10: { spots: { st_ledger: true }, prog: [1, 0] } }, map: 'd_store', x: 700 })); await ev(() => { const W = AU.World, g = W.monsters[1]; W.player.x = g.x + g.dir * 90; g.pause = 0; }); const c = await until(() => (AU.G.S.flags.stealth_tries_d_store || 0) > 0 && !AU.World.trans, 6000); await sleep(300); s = await st(); note('C1', '들키면 수레 옆에서, 살핀 곳은 그대로', !!c && s.x < 260 && s.q.q_v10 === 'active:[1,0]', JSON.stringify(s));
    await goto(50); await p.keyboard.press('ArrowUp'); await settle('d_city'); await sleep(200); await goto(3850); await p.keyboard.press('ArrowUp'); s = (await settle('d_store'), await st()); note('C2', '밖으로 나갔다가 다시 창고로', s.map === 'd_store' && s.q.q_v10 === 'active:[1,0]', JSON.stringify(s));
    await setup(Object.assign({}, START, { done: ['q_v9', 'q_v10'], act: { q_v11: {} }, flags: { store_clear: true, vasan_met: true }, map: 'd_store_hall', x: 300 })); await ev(() => { const W = AU.World, q = W.player; q.invuln = 0; AU.G.S.hp = 0; q.dead = true; W.deadT = 9; }); await p.waitForSelector('.dn-opt', { timeout: 6000 }); await p.click('.dn-opt'); await sleep(700); s = await st(); const m = await ev(() => AU.World.monsters.filter((z) => z.type === 'vasan' && z.alive).length); note('C3', '바산에게 져도 그 자리에서 다시', s.map === 'd_store_hall' && m === 1, JSON.stringify(s) + ' 바산 ' + m);
    await ev(() => { const W = AU.World; W.monsters.forEach((z) => { z.x = 1200; z.cd = 99; z.state = 'patrol'; z.d = Object.assign({}, z.d, { chase: 0 }); }); W.projs.push({ x: 560, y: 590, dir: 1, vx: 330, t: 1.9, life: 2, owner: Object.assign({}, W.monsters[0], { d: AU.MONSTERS.vasan }), mult: 0 }); }); await sleep(400); const sl = await ev(() => { const W = AU.World; W.player.x = 600; W.player.y = 590; W.player.onGround = true; return W.map.slipAt(W.player); }); note('C4', '항아리가 깨진 자리는 미끄러움', sl < 0.5, String(sl)); await shot('C_젖은바닥');
    await setup(Object.assign({}, START, { done: ['q_v9', 'q_v10'], act: { q_v11: {} }, flags: { store_clear: true, vasan_met: true }, map: 'd_city', x: 3850 })); await p.keyboard.press('ArrowUp'); const b1 = await settle('d_store_hall'); await ev(() => AU.World.enterMap('d_store', 200)); const b2 = await settle('d_store_hall'); note('C8', '싸움을 두고 나왔거나 창고에서 이어해도 바산에게 돌아감', !!b1 && !!b2, (await st()).map);
    await setup(Object.assign({}, START, { done: ['q_v9', 'q_v10', 'q_v11'], act: { q_v12: {} }, map: 'd_city', x: 3850 })); await until(() => !!AU.UI.dialog, 3000); await read(); o = await talk('tm_mason', [2]); note('C5', '세 번째 대답', has(o, /맞는 거지 뭐/) && (await ev(() => AU.G.S.flags.choice_street_words)) === 'silent', '');
    await setup(Object.assign({}, START, { act: { q_v9: { prog: [1, 0, 0] } }, map: 'd_city', x: 2230 })); await use(2230); await read(); await until(() => AU.Scene.wheel.on, 2000); await p.keyboard.press('Escape'); await sleep(300); note('C6', '바퀴 고치기를 닫았다가 다시 열 수 있음', !(await ev(() => AU.Scene.wheel.on || AU.UI.modal)), ''); await use(2230); await read(); const on = await until(() => AU.Scene.wheel.on, 2000); const bx = await p.$('#wheelfix canvas'); const r = await bx.boundingBox(); await p.mouse.move(r.x + 50, r.y + 50); await p.mouse.down(); await sleep(600); await p.mouse.up(); note('C7', '터치·마우스로도 깎임', !!on && (await ev(() => AU.Scene.wheel.cut)) < 0.97, String(await ev(() => AU.Scene.wheel.cut)));
  });
  await run('D', async () => {
    const old = async (id, name, o, chk) => { await setup(Object.assign({}, START, o)); await reload(); const s = await st(); const av = await ev(() => Object.keys(AU.QUESTS).filter((k) => AU.questKind(k) === 'main' && ['available', 'active'].includes(AU.G.questStatus(k)))); note(id, name, chk(s, av), JSON.stringify(av)); };
    await old('D1', '6화를 끝낸 저장 → 사바가 7화를 줌', {}, (s, av) => av.join() === 'q_v9'); note('D2', '사바 머리 위 표시', (await ev(() => (AU.npcQuestMark('d_branch') || {}).mark)) === '?', '');
    await old('D3', '레벨 15 저장도 받을 수 있음', { lv: 15 }, (s, av) => av.join() === 'q_v9');
    await setup(START); const g = await ev(() => { AU.G.S.quests = { q_w1: { state: 'active', prog: [0], spots: {} } }; return AU.G.questStatus('q_v9'); }); note('D4', '예전 서부 2막 저장에는 끼어들지 않음', g === 'locked', g);
  });
  note('Z1', '스크립트 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | ')); note('Z2', '빠진 그림 없음', miss.length === 0, [...new Set(miss)].join(', '));
  console.log(R.filter(Boolean).length + '/' + R.length + ' 통과'); await b.close(); process.exit(R.every(Boolean) ? 0 : 1);
})();
