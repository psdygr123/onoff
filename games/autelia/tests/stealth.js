/* 1막 잠입 두 곳(12-29 다시 만듦)을 실제 키 입력으로 시험: 하차장(장부 하나, 숨는 상자) · 아지트 외곽(상자를 밀며 숨기).
   PART=yard|push|guide|play 로 나눠 돌릴 수 있음. play는 두 곳을 처음부터 끝까지 키보드로만 지나가 봄(약 2~3분) */
const { chromium } = require("playwright");
const URL = (process.env.GAME_URL || "http://localhost:8801") + "/index.html?dev=1&intro=cards", sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PART = process.env.PART || "";
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = []; let ok = 0, n = 0;
  p.on("pageerror", (e) => errs.push(e.message));
  const T = (id, name, c, d) => { n++; if (c) ok++; console.log((c ? "PASS " : "FAIL ") + id + " " + name + " :: " + JSON.stringify(d === undefined ? null : d)); };
  const ev = (f, a) => p.evaluate(f, a), hold = async (k, ms) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); };
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector("#btn-start"); await p.click("#btn-start"); await sleep(300);
  for (let i = 0; i < 2 && await p.$("#job-next"); i++) { await p.click("#job-next"); await sleep(200); }
  if (await p.$("#charsetup")) { await p.fill("#sname", "시험용"); await p.click("#setup-ok"); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete("arche")); await sleep(300);
  const LOG = !!process.env.LOG, ready = () => p.waitForFunction(() => !(AU.Place && AU.Place.busy), null, { timeout: 20000 });   // 그 장소의 그림이 다 올 때까지
  const start = async (map, q) => { await ev(([map, q]) => { const S = AU.G.S, F = S.flags; S.level = 10; for (const k of ["yard_hint", "pushTip", "stealthGuide_yard", "stealthGuide_hide_outer", "stealthGuide_hide_outer_push"]) F[k] = true; F["stealth_tries_" + map] = 0; F.hide_outer_clear = F.yard_clear = false; for (const k of ["q_a3_recon", "q_h1a"]) delete S.quests[k]; S.quests[q] = { state: "active", prog: [0, 0], spots: {} }; AU.UI.dialog = null; AU.World.trans = null; AU.World.enterMap(map, 120, true); }, [map, q]); await ready(); };
  const only = (i, o) => ev(([i, o]) => { const W = AU.World; W.monsters.forEach((m, k) => { if (k !== i) { m.alive = false; m.respawnT = -1; } }); const m = W.monsters[i]; Object.assign(m, { watch: null, post: null, ps: null, inside: false, fade: 1, sus: null, heat: 0, notice: 0, turn: false, state: "patrol", pause: 999 }, o); m.min = m.max = m.home = m.x; }, [i, o]);
  const see = () => ev(() => { const W = AU.World, q = W.player, m = W.monsters.find((v) => v.alive), h = (W.map.hideSpots || []).map((c) => Math.round(c.x)); return { map: W.mapId, x: Math.round(q.x), hid: !!q.hidden, grab: !!q.grab, h, caught: !!(W.trans && W.trans.caught), tries: W.stealthTries(), sus: m && m.sus && m.sus.ph, mx: m && Math.round(m.x) }; });
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await see(); if (f(s)) return s; await sleep(40); } return null; };

  if (!PART || PART === "yard") {
    await start("yard", "q_a3_recon"); await sleep(200);
    const y = await ev(() => { const M = AU.MAPS.yard, q = AU.QUESTS.q_a3_recon; return { w: M.width, spots: M.spots.map((s) => s.id), tg: q.objectives[0].targets, g: AU.World.monsters.length, near: M.hideSpots.filter((h) => Math.abs(h.x - M.spots[0].x) < 131).length, txt: JSON.stringify([q.desc, q.offer, q.reminder]) }; });
    T("Y1", "하차장: 조사할 곳은 장부 하나, 경비 3명, 폭 2480", y.w === 2480 && y.spots.join() === "yard_ledger" && y.tg.join() === "yard_ledger" && y.g === 3, y);
    T("Y2", "숨는 상자가 조사 지점과 겹치지 않고, 안내 글에 없어진 궤짝·기둥이 남지 않음", y.near === 0 && !/궤짝|기둥/.test(y.txt));
    await only(0, { x: 700, dir: -1 }); await ev(() => { AU.World.player.x = 550; }); await p.keyboard.press("Space"); await sleep(700); let s = await see(); T("Y3", "상자 앞에서 Space로 숨으면 시야 안에서도 안 들킴", s.hid && !s.caught && s.tries === 0, s);
    await hold("ArrowRight", 120); s = await until((v) => v.tries === 1, 2500); T("Y4", "나와서 시야에 머물면 들켜 입구에서 다시 시작", s && s.x < 200 && s.map === "yard", s);
    // 옛 저장: 궤짝까지 살핀 상태, 장부까지 살핀 상태
    const old = await ev(() => { const S = AU.G.S, o = {}; S.quests.q_a3_recon = { state: "active", prog: [1], spots: { yard_crates: true } }; AU.G.refreshQuest("q_a3_recon"); o.a = S.quests.q_a3_recon.state; o.need = !!AU.G.spotObjective("yard_ledger"); S.quests.q_a3_recon = { state: "active", prog: [1], spots: { yard_ledger: true } }; S.map = "yard"; S.x = 3500; AU.World.init(); o.x = AU.World.player.x; AU.G.refreshQuest("q_a3_recon"); o.b = S.quests.q_a3_recon.state; return o; });
    T("Y5", "예전 저장 이어 하기: 궤짝만 본 저장은 장부가 남고, 장부를 본 저장은 보고로 넘어가며 자리는 입구로", old.a === "active" && old.need && old.b === "ready" && old.x === 120, old);
    // 예전 저장이 새 폭(2480) 밖에 있을 때: 임무 중 / 보고만 남음 / 이미 끝냄. 끝냄은 화면 안으로 들어와 걸어 나갈 수 있어야 함
    const far = {}; for (const [k, st, clear] of [["임무 중", "active", false], ["장부까지 살핌", "ready", false], ["끝냄", "done", true]]) {
      await ev(([st, clear]) => { const S = AU.G.S; AU.UI.dialog = null; AU.World.trans = null; S.flags.yard_clear = clear; S.quests.q_a3_recon = { state: st, prog: [st === "active" ? 0 : 2], spots: st === "active" ? {} : { yard_crates: true, yard_ledger: true } }; S.map = "yard"; S.x = 3500; S.hp = AU.G.d().maxHp; AU.World.init(); }, [st, clear]);
      if (clear) await ev(() => AU.World.monsters.forEach((m) => { m.alive = false; m.respawnT = -1; }));
      await sleep(1200); const at = await ev(() => ({ x: Math.round(AU.World.player.x), sx: Math.round(AU.World.player.x - AU.World.camX), cam: Math.round(AU.World.camX) })); await hold("ArrowLeft", 500); far[k] = Object.assign(at, { moved: at.x - (await see()).x }); }
    const okf = (v) => v.x >= 0 && v.x <= 2480 && v.sx >= 0 && v.sx <= 1280 && v.cam <= 1200 && v.moved > 40;
    T("Y6", "x 3500에 저장된 예전 기록도 화면 안에서 시작하고 걸을 수 있음(임무 중·보고 앞은 입구)", Object.values(far).every(okf) && far["임무 중"].x === 120 && far["장부까지 살핌"].x === 120, far);
    // 궤짝만 살핀 예전 저장: 장부를 실제로 살피고 나가면 끝남
    await ev(() => { const S = AU.G.S; S.flags.yard_clear = false; S.quests.q_a3_recon = { state: "active", prog: [1], spots: { yard_crates: true } }; S.x = 2100; AU.World.init(); AU.World.monsters.forEach((m) => { m.alive = false; m.respawnT = -1; }); AU.World.player.x = 2340; }); await sleep(150);
    await p.keyboard.press("Space"); await sleep(250); for (let i = 0; i < 12 && await ev(() => !!AU.UI.dialog); i++) { await p.keyboard.press("Space"); await sleep(130); }
    const mid = await ev(() => { AU.World.player.x = 50; return AU.G.questStatus("q_a3_recon"); }); await sleep(150); await p.keyboard.press("ArrowUp"); s = await until((v) => v.map === "valley", 3000);
    T("Y7", "궤짝만 살핀 예전 저장: 장부를 살피면 보고로 넘어가고 나가면 잠입 성공", mid === "ready" && !!s && await ev(() => AU.G.S.flags.yard_clear), { mid, s });
  }

  if (!PART || PART === "push") {
    const M = "hide_outer", Q = "q_h1a"; let s;
    await start(M, Q); await sleep(150); await only(0, { x: 1500, dir: 1 }); await ev(() => { AU.World.player.x = 250; }); await sleep(80);
    await p.keyboard.press("Space"); await sleep(250); s = await see(); T("P1", "상자 곁에서 Space로 상자 뒤에 숨음", s.grab && s.h[0] === 340, s);
    await hold("ArrowRight", 1000); s = await see(); T("P2", "→를 누르고 있으면 상자가 함께 움직임(걷기보다 느림)", s.h[0] > 380 && s.h[0] < 440 && s.grab, s);
    const x1 = s.h[0]; await sleep(300); s = await see(); T("P3", "손을 떼면 멈추고 붙은 채로 있음", s.h[0] === x1 && s.grab, s);
    await hold("ArrowLeft", 700); s = await see(); T("P4", "←로 당길 수도 있음", s.h[0] < x1 - 10 && s.grab, s);
    await p.keyboard.press("Space"); await sleep(120); s = await see(); T("P5", "Space로 떨어짐", !s.grab, s);
    // 멈춰 있으면 안전, 움직이는 것을 보이면 다가와 살핌
    await start(M, Q); await sleep(100); await only(0, { x: 560, dir: -1 }); await ev(() => { AU.World.player.x = 250; }); await sleep(80); await p.keyboard.press("Space"); await sleep(1500); s = await see(); T("P6", "경비가 상자를 보고 있어도 멈춰 있으면 안전", s.grab && !s.sus && s.tries === 0, s);
    await p.keyboard.down("ArrowRight"); s = await until((v) => v.sus === "go", 2500); await p.keyboard.up("ArrowRight"); T("P7", "움직이는 상자를 보면 '?' 하고 다가옴(바로 들키지는 않음)", !!s && s.tries === 0, s);
    s = await until((v) => v.sus === "look", 4000); const s2 = await until((v) => !v.sus, 7000); T("P8", "가만히 있으면 살펴보고 제자리로 돌아감", !!s && !!s2 && s2.tries === 0 && Math.abs(s2.mx - 560) < 8, s2);
    await ev(() => { const m = AU.World.monsters.find((v) => v.alive); m.x = 560; m.dir = -1; m.pause = 999; }); await p.keyboard.down("ArrowRight"); s = await until((v) => v.tries === 1 || v.caught, 6000); await p.keyboard.up("ArrowRight"); T("P9", "살피러 오는데도 계속 움직이면 들킴", !!s && s.h[0] < 520, s);
    s = await until((v) => v.tries === 1 && !v.caught, 2500); T("P10", "앞부분에서 들키면 입구에서, 상자도 처음 자리에서 다시", s && s.x === 120 && s.h[0] === 340, s);
    // 상자가 시선을 가림
    await start(M, Q); await sleep(100); await only(0, { x: 520, dir: -1 }); await ev(() => { AU.World.player.x = 235; }); await sleep(900); const c1 = await see(); await ev(() => { AU.World.map.hideSpots[0].x = 800; const m = AU.World.monsters.find((v) => v.alive); m.x = 380; m.notice = 0; }); const c2 = await until((v) => v.caught || v.tries === 1, 1500); T("P11", "상자 뒤에 서 있으면 안 보이고, 상자가 없으면 들킴", c1.tries === 0 && !c1.caught && !!c2, { c1, c2 });
    // 경비와 같은 쪽이면 상자에 붙어 웅크려 있어도 들킴 / 등을 돌리고 있어도 몸이 닿을 만큼 가까우면 들킴 / 떨어져 있으면 등 뒤는 안전
    const side = async (i, o, x, h, g) => { await start(M, Q); await sleep(80); await only(i, o); await ev(([x, h, g]) => { const W = AU.World; W.map.hideSpots[0].x = h; W.player.x = x; if (g) AU.PushCrate.grab(W.map.hideSpots[0]); }, [x, h, g]); return until((v) => v.caught, 1300); };
    const q1 = await side(0, { x: 600, dir: -1 }, 430, 360, true), q2 = await side(0, { x: 600, dir: -1 }, 430, 510, true), q3 = await side(0, { x: 600, dir: 1 }, 530, 360, false), q4 = await side(0, { x: 600, dir: 1 }, 470, 360, false);
    T("R1", "경비와 같은 쪽에 웅크리면 들키고, 상자가 사이를 가리면 안전", !!q1 && !q2, [q1, q2]); T("R2", "등 뒤라도 닿을 만큼 가까우면 들키고, 떨어져 있으면 안전", !!q3 && !q4, [q3, q4]);
    // 들킨 순간: 누구에게 들켰는지 보이도록 0.6초 멈춘 뒤 다시 시작. 의심할 때는 화면이 붉어지지 않음
    await side(0, { x: 600, dir: -1 }, 430, 360, true); const hold1 = await ev(() => ({ by: AU.World.monsters.indexOf(AU.World.trans.by), hold: AU.World.trans.hold, px: AU.World.player.x })); await sleep(250); T("R3", "들킨 순간 멈춰서 들킨 상대를 보여 줌", hold1.by === 0 && hold1.hold >= 0.5 && Math.abs((await see()).x - hold1.px) < 3, hold1);
    // 경비 다섯을 90초 돌려 보며 화면 점검: 경비는 상자를 넘지 않고(간격 110 이상), 안 들킨 채로 주인공과 겹치지 않음. 상자를 여러 자리에 두고 봄
    const pat = await ev(() => { const W = AU.World, out = { n: 0, cross: 0, touch: 0, came: [0, 0, 0, 0], caught: 0 }; for (const [hx, i] of [[340, 0], [520, 0], [650, 0], [700, 0], [830, 0], [1500, 1], [1640, 1], [1770, 1], [1900, 1], [2010, 1], [2110, 1], [2210, 1]]) { AU.G.S.flags.stealth_tries_hide_outer = 0; W.trans = null; W.enterMap("hide_outer", 120, true); const h = W.map.hideSpots[i]; h.x = hx; W.player.x = hx - 90; AU.PushCrate.grab(h); W.player.x = hx - 34; const sd = {}; for (let k = 0; k < 1800 && !W.trans; k++) { W.updateMonsters(1 / 60); W.monsters.forEach((m, j) => { if (m.post && (m.inside || m.fade < 0.6)) { delete sd[j]; return; } if (j < 4) out.came[j]++; const a = Math.sign(m.x - h.x); if (Math.abs(m.x - h.x) < 110 && Math.abs(m.x - h.x) > 0 && a > 0 && !W.trans) out.cross++; if (sd[j] && sd[j] !== a) out.cross++; sd[j] = a; if (Math.abs(m.x - W.player.x) < 90 && !W.trans) out.touch++; }); } if (W.trans) out.caught++; W.trans = null; AU.PushCrate.release(); out.n++; } return out; });
    T("R4", "경비는 상자를 넘거나 안 들킨 주인공과 겹치지 않음(상자 자리 12곳, 각 30초)", pat.cross === 0 && pat.touch === 0 && pat.came.every((v) => v > 100), pat);
    // 초소: 안에 있을 때는 못 보고, 나오기 전에 신호가 있음
    const po = await ev(() => { const W = AU.World; W.trans = null; W.enterMap("hide_outer", 120, true); const m = W.monsters[0], r = {}; r.in = m.inside && W.sightOf(m) === 0; let near = 0; for (let k = 0; k < 600 && m.inside; k++) { W.updateMonsters(1 / 60); if (m.inside && m.ps.near > 0) near++; } r.sign = near; for (let k = 0; k < 40; k++) W.updateMonsters(1 / 60); r.out = !m.inside && W.sightOf(m) === 210; return r; });
    T("R5", "초소 안에서는 못 보고, 나오기 1초쯤 전에 불빛과 발소리로 알림", po.in && po.sign >= 55 && po.out, po);
    // 갈라진 바닥
    await start(M, Q); await sleep(100); await only(0, { x: 1500, dir: 1 }); await ev(() => { AU.World.map.hideSpots[0].x = 820; AU.World.player.x = 740; }); await sleep(80); await p.keyboard.press("Space"); await sleep(100); await hold("ArrowRight", 1200); s = await see(); T("P12", "바닥이 갈라진 곳에서 상자가 멈춤", s.h[0] === 840 && s.grab, s);
    // 중간에 다시 시작
    await start(M, Q); await ev(() => { AU.G.completeSpot("hide_cargo"); AU.World.player.x = 1900; AU.World.caught(AU.World.monsters[3]); }); s = await until((v) => v.tries === 1 && !v.caught, 2500); T("P13", "수송 우리를 살핀 뒤에는 그 옆(1290)에서 다시", s && s.x === 1290, s);
    await sleep(9000); s = await see(); T("P14", "다시 시작하는 자리는 안전함(가만히 있어도 안 들킴)", s.tries === 1 && !s.caught, s);
    const re = await ev(() => { const S = AU.G.S; S.x = 2000; AU.World.init(); const a = AU.World.player.x; S.quests.q_h1a.spots = {}; S.x = 2000; AU.World.init(); return [a, AU.World.player.x]; }); T("P15", "잠입 도중 저장을 이어 하면 다시 시작하는 자리에서", re[0] === 1290 && re[1] === 120, re);
    // 끝까지: 보너스와 다음 구역
    await start(M, Q); await ev(() => { const S = AU.G.S; S.flags.hide_sneak_bonus = false; S.silver = 0; AU.World.monsters.forEach((m) => { m.alive = false; m.respawnT = -1; }); AU.G.completeSpot("hide_cargo"); AU.World.player.x = 2310; }); s = await until((v) => v.map === "hide_duel", 4000); const sv = await ev(() => ({ s: AU.G.S.silver, c: AU.G.S.flags.hide_outer_clear })); T("P16", "한 번도 안 들키고 끝에 닿으면 보너스 +100, 결투 필드로", !!s && sv.s === 100 && sv.c, sv);
    // 끝나는 순간: 상자를 길 끝까지 밀면 주인공이 상자 뒤에 가려진 채로 끝나고, 보초가 상자를 보는 동안이나 맨몸으로 보초 뒤에 섰을 때는 끝나지 않음
    const endAt = async (dir, bare) => { await start(M, Q); await ev(([dir, bare]) => { const W = AU.World; AU.G.completeSpot("hide_cargo"); AU.UI.dialog = null; const h = W.map.hideSpots[1], e = W.monsters[4]; e.watch = [999, 999]; e.wt2 = 0; e.dir = dir; h.x = 2150; W.player.x = bare ? 2310 : 2060; if (!bare) AU.PushCrate.grab(h); }, [dir, bare]); if (!bare) { await ev(() => { AU.World.map.hideSpots[1].x = 2214; }); await p.keyboard.down("ArrowRight"); await until(() => false, 250); await p.keyboard.up("ArrowRight"); } for (let i = 0; i < 25 && !(await ev(() => AU.World.trans)); i++) await sleep(30); return ev(() => { const W = AU.World, t = W.trans, p = W.player; return { map: W.mapId, out: !!(t && t.sneakOut), caught: !!(t && t.caught), grab: !!p.grab, dx: p.grab ? Math.round(p.grab.h.x - p.x) : null, e: W.monsters[4] ? Math.round(W.monsters[4].x - p.x) : null, tries: W.stealthTries() }; }); };
    const z2 = await endAt(-1, false), z3 = await endAt(1, true), z1 = await endAt(1, false), z4 = await until((v) => v.map === "hide_duel", 5000);
    let veil = null; for (let i = 0; i < 40 && !veil; i++) { veil = await ev(() => (AU.UI.dialog ? { left: AU.World.trans ? +(AU.World.trans.dur - AU.World.trans.t).toFixed(2) : 0 } : null)); await sleep(100); }
    T("R9", "비렌의 첫 대사가 뜰 때는 화면이 다 밝아져 있음", !!veil && veil.left === 0, veil); await ev(() => { AU.UI.dialog = null; });
    T("R6", "상자를 끝까지 밀면 상자 뒤에 가려진 채로 끝나고 결투 필드로 이어짐", z1.map === "hide_outer" && z1.out && z1.grab && z1.dx > 0 && z1.dx < 40 && z1.e > 220 && z1.tries === 0 && !!z4, [z1, z4]);
    T("R7", "보초가 보고 있거나 맨몸으로 보초 뒤에 섰을 때는 끝난 것으로 치지 않음", !z2.out && !z2.caught && z2.map === "hide_outer" && z3.map === "hide_outer" && !z3.out, [z2, z3]);
    const rs = await ev(() => { const W = AU.World; W.trans = null; AU.UI.dialog = null; AU.G.S.flags.hide_outer_clear = false; AU.G.S.quests.q_h1a = { state: "active", prog: [1, 0], spots: { hide_cargo: true } }; W.enterMap("hide_outer", 1290, true); let g = 0, a = 0; for (let k = 0; k < 1500; k++) { W.updateMonsters(1 / 60); if (!W.monsters[1].inside) g++; if (!W.monsters[0].inside) a++; } return { gate: g, shed: a }; }); T("R8", "수송 우리를 살피는 동안에는 바로 옆 큰 문에서 경비가 나오지 않음", rs.gate === 0 && rs.shed > 300, rs);
    await ev(() => { AU.UI.dialog = null; AU.World.trans = null; AU.G.S.flags.hide_outer_clear = true; AU.World.enterMap("hide_outer", 300, true); }); await sleep(200); await p.keyboard.press("Space"); await sleep(150); s = await see(); T("P17", "지난 뒤에는 잠입이 꺼지고 상자에 붙지 않음", !(await ev(() => AU.World.stealthOn())) && !s.grab, s);
    // 잠입 중에는 다섯 경비 모두 싸움으로 넘어가지 않고, 지난 뒤에는 보초도 쫓아와 때리고 쓰러뜨릴 수 있음
    const no = await ev(async () => { const W = AU.World, S = AU.G.S, out = []; for (let i = 0; i < 5; i++) { S.flags.hide_outer_clear = false; S.quests.q_h1a = { state: "active", prog: [0, 0], spots: {} }; W.trans = null; W.enterMap("hide_outer", 120, true); const m = W.monsters[i], q = W.player; W.map.hideSpots.forEach((h) => { h.x = -900; }); q.invuln = 0; const hp = (S.hp = AU.G.d().maxHp), seen = new Set(); for (let k = 0; k < 900 && !W.trans; k++) { q.x = m.inside ? 5 : m.x + m.dir * 110; W.updateMonsters(1 / 60); seen.add(m.state + (m.atk ? "공격" : "")); } out.push([[...seen].join(), !!(W.trans && W.trans.caught), S.hp === hp]); W.trans = null; } return out; });
    T("P18", "잠입 중에는 어느 경비도 공격하지 않고 들킨 것으로만 끝남", no.every((v) => v[0] === "patrol" && v[1] && v[2]), no);
    const fi = await ev(() => { const W = AU.World, S = AU.G.S, out = []; for (let i = 0; i < 5; i++) { S.flags.hide_outer_clear = true; S.quests.q_h1a = { state: "active", prog: [1, 0], spots: { hide_cargo: true } }; W.trans = null; W.enterMap("hide_outer", 120, true); W.monsters.forEach((v, k) => { if (k !== i) { v.alive = false; v.respawnT = -1; } }); const m = W.monsters[i], q = W.player, seen = new Set(), x0 = m.x; let hit = 0; for (let k = 0; k < 300; k++) W.updateMonsters(1 / 60); const walked = Math.abs(m.x - x0) > 1 || m.dir; q.x = m.x + m.dir * 110; q.vx = 0; for (let k = 0; k < 900; k++) { q.invuln = 0; S.hp = AU.G.d().maxHp; const h = S.hp; W.updateMonsters(1 / 60); if (S.hp < h) hit++; q.dead = false; seen.add(m.state); } S.hp = AU.G.d().maxHp; m.hp = 1; W.hurtMonster(m, 5, 1, 0); out.push([[...seen].join(), hit, m.alive, !!walked]); } S.flags.hide_outer_clear = false; return out; });
    T("P19", "잠입을 지난 뒤에는 보초도 쫓아와 때리고, 쓰러뜨릴 수 있음", fi.every((v) => /chase/.test(v[0]) && v[1] > 0 && v[2] === false), fi);
  }

  if (!PART || PART === "guide") {   // 두 번째 잠입의 설명 창: 새 저장과, 예전 외곽 안내를 이미 본 저장 모두 처음 들어갈 때 한 번
    const look = (q) => q.evaluate(() => { const g = document.querySelector(".stealthguide"); if (!g) return null; const b = g.getBoundingClientRect(), at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2), px = Math.min(...[...g.querySelectorAll("span, b")].map((e) => parseFloat(getComputedStyle(e).fontSize))) * AU.main.scale; return { push: g.classList.contains("pushguide"), t: g.querySelector("h3").textContent, pics: g.querySelectorAll("canvas").length, inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, top: !!(at && at.closest(".stealthguide")), px: +px.toFixed(1), busy: !!(AU.Place && AU.Place.busy), dlg: !!AU.UI.dialog, tr: !!AU.World.trans }; });
    const wait = async (q, ms) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await look(q); if (r) return r; await sleep(60); } return null; };
    const prep = (q, o) => q.evaluate((o) => { const S = AU.G.S, F = S.flags; S.level = 10; for (const k of Object.keys(F)) if (/^stealthGuide_|stealth_tries_/.test(k)) delete F[k]; F.hide_outer_clear = F.yard_clear = false; F.yard_hint = F.pushTip = true; Object.assign(F, o.flags || {}); for (const k of ["q_a3_recon", "q_h1a"]) delete S.quests[k]; S.quests[o.q || "q_h1a"] = { state: "active", prog: [0, 0], spots: {} }; AU.UI.dialog = null; AU.World.trans = null; if (o.init) { S.map = o.to; S.x = 90; AU.World.init(); } else { AU.World.enterMap("gorge", 2700, true); if (o.say) AU.UI.say({ name: "시험", id: "hero" }, ["시험 대사"]); AU.World.travel(o.to || "hide_outer", 90); } }, o);
    const fine = (r) => !!r && r.push && r.pics === 3 && r.inside && r.top && !r.busy && !r.dlg && !r.tr, OLD = { stealthGuide_hide_outer: true, stealthGuide_yard: true };
    await prep(p, {}); let a = await wait(p, 8000); T("G1", "새 저장: 외곽에 처음 들어가면 상자 밀기 설명 창(그림 셋)", fine(a), a);
    const x0 = await ev(() => [AU.World.monsters.map((m) => m.ps ? m.ps.t : m.wt2), AU.World.player.x]); await sleep(700); const x1 = await ev(() => [AU.World.monsters.map((m) => m.ps ? m.ps.t : m.wt2), AU.World.player.x]); T("G2", "설명을 읽는 동안에는 경비도 멈춤", JSON.stringify(x0) === JSON.stringify(x1), [x0, x1]);
    await p.click(".stealthguide .primary"); await sleep(150); const c = await ev(() => ({ shut: !document.querySelector(".stealthguide") && !AU.UI.anyOpen(), F: !!AU.G.S.flags.stealthGuide_hide_outer_push })); await ev(() => AU.World.caught(AU.World.monsters[0])); const again = await wait(p, 4500); T("G3", "'알겠어요'로 닫히고, 들켜서 다시 시작해도 또 뜨지 않음", c.shut && c.F && !again, { c, again });
    await prep(p, { flags: OLD }); a = await wait(p, 8000); T("G4", "예전 안내를 이미 본 저장에도 새 설명이 한 번 나옴", fine(a), a); if (a) await p.click(".stealthguide .primary");
    await prep(p, { flags: OLD, init: true, to: "hide_outer" }); a = await wait(p, 8000); T("G5", "외곽에서 저장한 기록을 이어 하면 그 자리에서 나옴", fine(a), a); if (a) await p.click(".stealthguide .primary");
    await prep(p, { flags: OLD, to: "hide_outer" }); await until((v) => v.map === "hide_outer", 4000); await ev(() => AU.UI.say({ name: "시험", id: "hero" }, ["시험 대사"])); const hid = await wait(p, 2200); await ev(() => { AU.UI.dialog = null; }); a = await wait(p, 3000); T("G6", "대사가 떠 있으면 기다렸다가 대사가 끝난 뒤에 나옴", !hid && fine(a), { hid, a }); if (a) await p.click(".stealthguide .primary");
    await prep(p, { q: "q_a3_recon", to: "yard" }); a = await wait(p, 8000); T("G7", "첫 번째 잠입의 설명은 전과 같이 나옴", !!a && !a.push && a.t === "잠입 임무 안내" && a.inside, a); if (a) await p.click(".stealthguide .primary");
    const ph = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, storageState: await p.context().storageState() })).newPage(); ph.on("pageerror", (e) => errs.push("휴대폰 " + e.message)); await ph.goto(URL); await ph.waitForSelector("#btn-start"); await ph.evaluate(() => { AU.main.running = true; document.querySelectorAll("#title, #boot").forEach((e) => e.classList.add("hidden")); });
    await ph.evaluate(() => { try { AU.Prologue.debugComplete("arche"); } catch (e) { /* 이미 마친 기록 */ } }); await prep(ph, { flags: OLD }); a = await wait(ph, 8000); T("G8", "휴대폰 가로 화면(844×390): 화면 안에 다 들어오고 가장 작은 글씨도 11px 이상", fine(a) && a.px >= 11, a); await ph.context().close();
  }

  if (!PART || PART === "play") {   // 키보드만으로 끝까지. 화면에 보이는 것(경비가 보는 쪽, 돌아서기 표시)만 보고 판단
    const run = async (map, q, done, limit) => {
      await start(map, q); const t0 = Date.now(); let held = null, run = null; const keep = async (k) => { if (held === k) return; if (held) await p.keyboard.up(held); if (k) await p.keyboard.down(k); held = k; };
      while (Date.now() - t0 < limit) {
        const v = await ev(() => { const W = AU.World, p = W.player, S = AU.G.S, sp = W.map.spots.find((s) => AU.G.spotObjective(s.id)); return { map: W.mapId, tr: !!W.trans, dlg: !!AU.UI.dialog, x: p.x, hid: !!p.hidden, warn: !!(p.grab && p.grab.warn), g: p.grab ? W.map.hideSpots.indexOf(p.grab.h) : -1, goal: sp ? sp.x : null, near: !!W.nearSpot, h: (W.map.hideSpots || []).map((c) => ({ x: c.x, push: c.push })), m: W.monsters.filter((m) => m.alive).map((m) => ({ x: m.x, dir: m.dir, turn: !!m.turn, sus: !!m.sus, L: W.sightOf(m) * W.sightMul() })), tries: W.stealthTries() }; });
        if (done(v)) { await keep(null); return { ok: true, sec: Math.round((Date.now() - t0) / 1000), tries: await ev((m) => AU.G.S.flags["stealth_tries_" + m] || 0, map) }; }
        if (v.dlg) { await keep(null); await p.keyboard.press("Space"); await sleep(120); continue; } if (v.tr || v.map !== map) { await keep(null); run = null; await sleep(60); continue; }
        const goal = v.goal != null ? v.goal : map === "yard" ? 50 : 2330, dir = Math.sign(goal - v.x);
        if (v.goal != null && Math.abs(goal - v.x) < 45 && v.near && v.g < 0) { await keep(null); await p.keyboard.press("Space"); await sleep(150); run = null; continue; }
        if (map === "yard" && v.goal == null && v.x < 75) { await keep(null); await p.keyboard.press("ArrowUp"); await sleep(200); continue; }
        const clear = (a, z) => v.m.every((m) => { if (m.sus || m.turn) return Math.abs(m.x - v.x) > 420; const L = m.L + 40, lo = m.dir > 0 ? m.x : m.x - L, hi = m.dir > 0 ? m.x + L : m.x; return Math.max(a, z) < lo || Math.min(a, z) > hi; });
        const next = () => { const c = v.h.filter((c, i) => i !== v.g && dir * (c.x - v.x) > 50 && dir * (goal - c.x) > (c.push ? 0 : 60)).sort((a, b) => dir * (a.x - b.x))[0]; return c ? (c.push ? c.x - 85 : c.x) : goal; };
        if (v.g >= 0) { const c = v.h[v.g]; run = null; if (c.x >= c.push[1] - 1) { await keep(null); const to = next(); if (clear(v.x, to)) { await p.keyboard.press("Space"); run = to; } } else { const soon = v.m.some((m) => m.turn && Math.sign(c.x - m.x) === -m.dir && Math.abs(c.x - m.x) - 75 < m.L); await keep(v.warn || soon ? null : "ArrowRight"); } await sleep(30); continue; }
        if (run != null && Math.abs(run - v.x) < 12) { run = null; await keep(null); continue; }
        if (run != null) { await keep(run > v.x ? "ArrowRight" : "ArrowLeft"); await sleep(20); continue; }
        await keep(null); const cv = v.h.find((c) => c.push ? Math.abs(c.x - v.x) < 105 && c.x < c.push[1] - 1 && goal > c.x + 40 : Math.abs(c.x - v.x) < 50);
        if (cv && !v.hid && (cv.push || !clear(v.x, next()))) { await p.keyboard.press("Space"); await sleep(60); continue; }
        const to = next(); if (clear(v.x, to)) run = to; await sleep(40);
      }
      await keep(null); return { ok: false, at: await see() };
    };
    /* 외곽: 화면에 보이는 것(경비가 보는 쪽, 돌아서기 표시, 초소 불빛)만 보고 상자를 밀며 감 */
    const runOuter = async (limit) => {
      await start("hide_outer", "q_h1a"); const t0 = Date.now(), inAt = {}; let held = null, plan = null; const keep = async (k) => { if (held === k) return; if (held) await p.keyboard.up(held); if (k) await p.keyboard.down(k); held = k; };
      while (Date.now() - t0 < limit) {
        const v = await ev(() => { const W = AU.World, p = W.player; return { t: W.time, map: W.mapId, tr: !!W.trans, dlg: !!AU.UI.dialog, x: p.x, g: p.grab ? W.map.hideSpots.indexOf(p.grab.h) : -1, cargo: !AU.G.spotObjective("hide_cargo"), near: !!W.nearSpot, h: (W.map.hideSpots || []).map((c) => ({ x: c.x, end: c.push && c.push[1] })), m: W.monsters.map((m) => ({ x: m.x, d: m.dir, in: !!m.inside, glow: !!(m.ps && m.ps.near > 0), turn: !!m.turn, sus: !!m.sus, L: W.sightOf(m) * W.sightMul(), door: m.post ? m.post.door : null, wt: m.wt2 || 0 })) }; });
        if (v.map === "hide_duel") { await keep(null); return { ok: true, sec: Math.round((Date.now() - t0) / 1000), tries: await ev(() => AU.G.S.flags.stealth_tries_hide_outer || 0) }; }
        if (v.dlg) { await keep(null); await p.keyboard.press("Space"); await sleep(120); continue; } if (v.tr || v.map !== "hide_outer") { await keep(null); plan = null; await sleep(60); continue; }
        v.m.forEach((m, i) => { if (m.in && inAt[i] == null) inAt[i] = v.t; if (!m.in) inAt[i] = null; }); const vis = v.m.filter((m) => !m.in), fresh = (i) => v.m[i].in && !v.m[i].glow && v.t - inAt[i] < 0.9;
        const looks = (m, x, pad) => Math.abs(x - m.x) < m.L + pad && (Math.sign(x - m.x) === m.d || m.turn);
        if (v.g >= 0) {
          const h = v.h[v.g], di = v.m.findIndex((m, i) => i !== 1 && m.door && m.door > h.x - 126 && m.door < h.end), nd = v.m[di], back = vis.find((m) => m.x < v.x && looks(m, v.x, 40));
          let go = !vis.some((m) => looks(m, h.x, 82) || Math.abs(m.x - h.x) < 182 || m.sus); if (go && nd) { if (h.x > nd.door + 34) go = nd.in; else if (h.x > nd.door - 170) go = nd.in && !nd.glow && (h.x < nd.door - 24 || fresh(di) && !vis.some((m) => looks(m, nd.door + 125, 80))); } if (back) go = true;
          const end = h.x >= h.end - 2; if (end) go = false; await keep(go ? "ArrowRight" : null);
          if (v.g === 0 && end && (fresh(1) || back && v.m[1].in)) { await p.keyboard.press("Space"); plan = 1290; }
          await sleep(25); continue;
        }
        if (plan == null) { if (v.x < 900) plan = v.h[0].x - 90; else plan = v.cargo ? v.h[1].x - 90 : 1290; }
        if (!v.cargo && v.x > 1000 && Math.abs(v.x - 1290) < 45 && v.near) { await keep(null); plan = null; await p.keyboard.press("Space"); await sleep(150); continue; }
        if (Math.abs(plan - v.x) < 12) { await keep(null); plan = null; const c = v.h.find((c) => Math.abs(c.x - v.x) < 108); if (c && (v.x < 900 || v.cargo)) { await p.keyboard.press("Space"); await sleep(60); } continue; }
        await keep(plan > v.x ? "ArrowRight" : "ArrowLeft"); await sleep(20);
      }
      await keep(null); return { ok: false, at: await see() };
    };
    if (LOG) await ev(() => { const c = AU.World.caught; AU.World.log = []; AU.World.caught = function (m) { if (!this.trans) this.log.push([Math.round(this.player.x), this.player.grab ? "밀기 " + Math.round(this.player.grab.h.x) : "달리기", this.monsters.indexOf(m), Math.round(m.x), m.dir, m.sus ? m.sus.ph : ""].join(" ")); return c.call(this, m); }; });
    const only1 = process.env.MAP; const a = only1 === "outer" ? { ok: true, skip: true } : await run("yard", "q_a3_recon", (v) => v.map === "valley", 170000); if (!a.skip) T("K1", "하차장: 키보드로 장부를 살피고 입구로 나옴", a.ok && await ev(() => !!AU.G.S.flags.yard_clear && AU.G.questStatus("q_a3_recon") === "ready"), a);
    if (only1 !== "yard") { const c = await runOuter(+process.env.LIMIT || 170000); T("K2", "아지트 외곽: 키보드로 상자를 밀며 갱도 입구까지 감", c.ok && await ev(() => !!AU.G.S.flags.hide_outer_clear && AU.G.spotDone("hide_cargo")), c); }
  }
  if (LOG && PART === "play") console.log(await ev(() => AU.World.log));
  T("E", "페이지 오류 없음", errs.length === 0, errs);
  console.log(`\n${ok}/${n} PASS`); await b.close(); process.exit(ok === n ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
