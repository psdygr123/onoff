/* 12-28 2막 11화 '초록 돔의 주인'(2막 4장 뒤, q_v30~q_v35). 2막의 마지막 화
   연기 속의 장부(q_v30: 불타는 서가를 올라 장부 다섯 권) → 이드라의 방(q_v31) → 초록 수문장(q_v32: 보스, 뒤 절반은 물 위 발판)
   → 돔 아래의 돌(q_v33) → 북쪽 장부(q_v34: 탄 조각 맞추기) → 물의 주인(q_v35: 갈림길, 귀환 칸)
   곁의 이야기: 상자 세는 아이(sq_count, 10화 밤이 지난 뒤부터), 우물 뚜껑(sq_names, 11화 뒤. 12-29 이름패에서 뚜껑으로 바뀜. id와 깃발은 그대로)
   장면 장치(AU.Scene)는 act1_bridge.js, 작은 창(SC.panel)은 act2_bazaar.js. 대사 원본: 2막 문서 '4장 대사 초안' 11화 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true }), SC = AU.Scene, CITY = "d_city", ROOM = "d_room", FIRE = "d_domefire", TOP = "d_dome", GATE = "d_domegate", STONE = "d_understone", EMPTY = "d_store_empty", NIGHT = "d_bonfire";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } }, who = (name, pt) => ({ name, portrait: pt || AU.FACES[name] || "" });
  const SB = who("사바", "pt_saba"), AD = who("아딜", "pt_adil"), DM = who("다몬", "pt_damon"), VA = who("바산", "pt_vasan"), ID = who("이드라", "pt_idra"), WL = who("우물장이"), RS = who("라시드"), ND = who("나딤"), KID = who("셈이 빠른 아이"), OLD = who("늙은 일꾼"), MASON = who("물통을 멘 노인", "pt_tm_mason"), BREAD = who("빵을 든 아주머니", "pt_tm_bread"), MOTHER = who("세 아이의 어머니", "pt_tm_mother"), MERVA = who("메르바 할머니"), FLOWER = who("꽃 파는 아이"), BAN = who("모래 도적", "pt_npc_bandit"), LEO = who("레오", "pt_leo");
  const S_ = () => AU.G && AU.G.S, F_ = () => S_().flags, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); }, on = (id) => ["active", "ready"].includes(qs(id)), can = (id) => AU.G.questStatus(id) === "available";
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn }), getter = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? d.get : () => (d ? d.value : undefined); };
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50), sfx = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } }, NEVER = () => false;
  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  IMG("d_domefire", "bg/d_domefire.webp"); IMG("d_dome", "bg/d_dome.webp"); IMG("d_understone", "bg/d_understone.webp"); IMG("ob_stele_wave", "object/stele_wave.webp");
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: AU.FACES[name] || "", idle }, more || {}); };
  N("dm_idra", "이드라", "녹스 상회 주인", "npc_idra", ["..."], { portrait: "pt_idra" }); N("dm_damon", "다몬", "방패잡이", "npc_damon", ["문은 내가 버틸게. 올라가."], { portrait: "pt_damon" });
  N("sd_leo", "레오", "부두 짐꾼", "leo", ["서른여섯. 서른여섯이요. 안 까먹으려고요."], { portrait: "pt_leo" });
  const onEnter = (map, fn, tick) => { const o = SC.list[map] || {}; SC.on(map, { enter(W) { if (o.enter) o.enter(W); if (fn) fn(W); }, tick(W) { if (o.tick) o.tick(W); if (tick) tick(W); } }); };
  const addDeco = (m, fn) => { const old = m.deco; m.deco = (ctx, W, layer) => { if (old) old(ctx, W, layer); fn(ctx, W, layer); }; };
  const hurt = (W, k, t) => { const S = S_(), max = AU.G.d().maxHp; S.hp = Math.max(1, S.hp - Math.round(max * k)); W.player.flash = 0.25; W.floater(W.player.x, W.player.y - 130, "-" + Math.round(max * k), "#FF6B6B"); if (t) W.floater(W.player.x, W.player.y - 165, t, "#E7D3AC"); };
  const pic = (ctx, k, x, y, h, dir) => { if (!AU.Img.has(k)) return; const im = AU.Img.get(k), w = h * im.naturalWidth / im.naturalHeight; ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); };
  const city = AU.MAPS[CITY], room = AU.MAPS[ROOM], BURST = 2040, BACKX = 4130, W1 = 1040, W2 = 2760, W3 = 3560, DOOR = 4100;
  const done11 = () => qs("q_v35") === "done";

  /* 하던 곳: 도시로 나와도 '돔 안으로 돌아가기'로 이어짐 */
  const WHERE = [["q_v31", TOP, 200], ["q_v32", GATE, 170], ["q_v33", STONE, 200], ["q_v34", ROOM, 200]], here = () => (step("q_v30") >= 1 ? ["q_v30", FIRE, 120] : WHERE.find(([id]) => qs(id) === "active" && id !== "q_v34"));
  const back = () => { const h = here(); if (h) go(h[1], h[2]); else go(CITY, BACKX - 120); };
  { const p0 = getter(city, "portals"); const P = { x: BACKX, get to() { const h = here(); return h ? h[1] : CITY; }, get toX() { const h = here(); return h ? h[2] : BACKX; }, label: "돔 안으로 돌아가기" }, R = { x: 3080, to: ROOM, toX: 200, label: "길드 지부(안으로)" };
    get(city, "portals", () => { const l = p0.call(city); return l.concat(here() ? [P] : [], qs("q_v34") === "active" && !l.some((v) => v.to === ROOM) ? [R] : []); }); }

  /* ==================== 11-1. 연기 속의 장부 ==================== */
  const shelf = (x, y, w) => ({ x, y, w, thin: true, shelf: true });
  const BOOKS = [
    { id: "mul", x: 385, y: 506, burn: 30, name: "다섯 도시 장부", say: ["다섯 도시의 물값이 한 권에 묶여 있습니다. 타마리스는 그 가운데 하나입니다."] },
    { id: "deal", x: 1062, y: 306, burn: 50, name: "계약 장부", say: ["계약서 이백마흔 장이 한데 묶여 있습니다. 장마다 남은 외상이 적혀 있습니다."] },
    { id: "mail", x: 1555, y: 468, burn: 70, name: "편지 장부", say: ["빈 편지지와 같은 글씨로 쓴 인사말이 끼워져 있습니다. '먼 데서 잘 지내고 있습니다.'"] },
    { id: "ore", x: 1985, y: 306, burn: 90, name: "원석 장부", say: ["달마다 늘어나는 숫자가 적혀 있습니다. 마지막 줄에는 '모자람'이라고 적혀 있습니다."] },
    { id: "north", x: 2450, y: 306, burn: 1e9, name: "북쪽 운송 장부" }];
  const have = (id) => !!((S_() && F_().dome_books) || "").split(",").includes(id), count = () => BOOKS.filter((b) => have(b.id)).length;
  const FLAME = [[660, 960], [1290, 1640], [2130, 2560]], EM = SC.dome = { t: 0, list: [], next: 2, hot: 0, lost: {} };
  const fire = AU.MAPS[FIRE] = {
    name: "불타는 서가", bg: "d_domefire", width: 2560, safe: true, hidden: true, start: 120, bgm: "raid", spawns: [], portals: [],
    platforms: [{ x: 0, y: 590, w: 2560 }, shelf(300, 506, 170), shelf(510, 424, 200), shelf(770, 506, 170), shelf(970, 306, 190), shelf(1220, 388, 180), shelf(1465, 468, 180), shelf(1685, 388, 185), shelf(1888, 306, 192), shelf(2130, 388, 170), shelf(2338, 306, 202)],
    ropes: [{ x: 990, top: 306, bottom: 590, exitDir: 1 }, { x: 1920, top: 306, bottom: 590, exitDir: 1 }], npcs: [{ id: "dm_damon", x: 60 }],
    get hint() { return "떨어지는 불씨를 피해 발판과 밧줄로 오르세요. 건진 장부 " + count() + "/5 · 북쪽 운송 장부는 맨 끝 꼭대기에 있습니다"; },
    deco: (ctx, W, layer) => {
      const t = performance.now() / 1000;
      const flame = (x, y, w, h, s) => { ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w * 0.55, y - h * 0.5, x + Math.sin(t * 7 + s) * w * 0.22, y - h * (0.82 + Math.sin(t * 9 + s * 2) * 0.18)); ctx.quadraticCurveTo(x + w * 0.55, y - h * 0.5, x + w / 2, y); ctx.closePath(); ctx.fill(); };
      // 불길 한 갈래: 밑은 밝고 끝으로 갈수록 붉게 사라지며, 끝이 바람에 휘어짐
      const tongue = (x, y, w, h, s, col) => { const sw = Math.sin(t * 5 + s) * w * 0.4, k = h * (0.84 + Math.sin(t * 8 + s * 2.3) * 0.16), g = ctx.createLinearGradient(0, y, 0, y - k); col.forEach((c, i) => g.addColorStop(i / (col.length - 1), c)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.bezierCurveTo(x - w * 0.62, y - k * 0.38, x - w * 0.02 + sw * 0.2, y - k * 0.5, x + sw, y - k); ctx.bezierCurveTo(x + w * 0.2 + sw * 0.5, y - k * 0.55, x + w * 0.66, y - k * 0.36, x + w / 2, y); ctx.closePath(); ctx.fill(); };
      if (layer === "back") {
        ctx.save(); ctx.fillStyle = "rgba(30,12,8,.24)"; ctx.fillRect((W.camX || 0) - 60, 0, 1440, 590);   // 배경의 책과 불을 한 단계 어둡게: 사람·발판·장부가 먼저 보이게
        for (const p of fire.platforms) if (p.shelf) { ctx.fillStyle = "#8A5A30"; ctx.strokeStyle = "#1E0E06"; ctx.lineWidth = 3; ctx.fillRect(p.x, p.y + 2, p.w, 13); ctx.strokeRect(p.x, p.y + 2, p.w, 13); ctx.fillStyle = "#6A3E1C"; ctx.strokeStyle = "#2C1608"; ctx.lineWidth = 3; ctx.fillRect(p.x + 12, p.y + 10, 9, 26); ctx.fillRect(p.x + p.w - 21, p.y + 10, 9, 26); }
        for (const b of BOOKS) { if (have(b.id) || EM.lost[b.id]) continue; const k = b.id === "north" ? 0.55 : Math.min(1, EM.t / b.burn); ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t * 3 + b.x) * 0.15; ctx.fillStyle = "#FFF0B8"; ctx.beginPath(); ctx.arc(b.x, b.y - 24, 34, 0, 7); ctx.fill(); ctx.restore();
          ctx.save(); ctx.translate(b.x, b.y - 2); ctx.fillStyle = { mul: "#3F7F56", deal: "#2F6B4A", mail: "#8A5A34", ore: "#4A3C60", north: "#35586E" }[b.id]; ctx.strokeStyle = "#1E120A"; ctx.lineWidth = 3; ctx.fillRect(-22, -36, 44, 36); ctx.strokeRect(-22, -36, 44, 36); ctx.fillStyle = "#F2E3BE"; ctx.fillRect(-15, -28, 30, 11); ctx.fillStyle = "#D9B45A"; ctx.fillRect(-22, -8, 44, 3); ctx.restore();
          if (k > 0.35) { ctx.fillStyle = "rgba(255,150,40,.9)"; for (let i = 0; i < 3; i++) flame(b.x - 16 + i * 16, b.y, 16, 22 + 34 * (k - 0.35), i + b.x); ctx.fillStyle = "rgba(255,232,130,.95)"; flame(b.x, b.y, 10, 12 + 18 * (k - 0.35), b.x); } }
        ctx.restore(); return; }
      if (layer === "front") { ctx.save(); for (const [a, b] of FLAME) { const m = (a + b) / 2, R = (b - a) / 2 + 60, g = ctx.createRadialGradient(m, 600, 8, m, 600, R); g.addColorStop(0, "rgba(255,150,50,.42)"); g.addColorStop(1, "rgba(255,120,30,0)"); ctx.fillStyle = g; ctx.fillRect(m - R, 600 - R, R * 2, R);
        for (let x = a, i = 0; x < b; x += 21, i++) tongue(x, 604, 44, 74 + (i * 37 % 38), i * 1.7, ["rgba(255,150,40,.95)", "rgba(240,96,24,.9)", "rgba(206,48,18,.6)", "rgba(150,26,14,0)"]);
        for (let x = a + 8, i = 0; x < b - 6; x += 25, i++) tongue(x, 604, 30, 50 + (i * 23 % 26), i * 2.1 + 3, ["rgba(255,236,150,.98)", "rgba(255,190,70,.95)", "rgba(255,128,30,.7)", "rgba(240,90,20,0)"]);
        for (let x = a + 14, i = 0; x < b - 12; x += 34, i++) tongue(x, 604, 18, 26 + (i * 11 % 12), i * 1.3 + 6, ["rgba(255,252,220,1)", "rgba(255,236,150,.9)", "rgba(255,200,90,0)"]); } ctx.restore(); return; }
      ctx.save(); for (const e of EM.list) { if (e.t < e.warn) { const k = e.t / e.warn; ctx.fillStyle = "rgba(255,190,70," + 0.75 * k + ")"; for (let i = 0; i < 4; i++) ctx.fillRect(e.x - 14 + i * 9, (e.t * 460 + i * 50) % 240, 3, 8); } else { ctx.save(); ctx.translate(e.x, e.y); ctx.fillStyle = "rgba(255,120,30,.45)"; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(0, -64); ctx.lineTo(15, 0); ctx.fill(); ctx.rotate(e.t * 5); ctx.fillStyle = "#3A1C0C"; ctx.fillRect(-15, -11, 30, 22); ctx.fillStyle = "#FFB040"; ctx.fillRect(-9, -6, 18, 12); ctx.restore(); } }
      for (let i = 0; i < 46; i++) { const x = (i * 211 + t * (18 + i % 5 * 9)) % 2560, y = 700 - ((i * 97 + t * (46 + i % 7 * 14)) % 700); ctx.fillStyle = i % 3 ? "rgba(255,196,90,.85)" : "rgba(60,40,34,.7)"; ctx.fillRect(x, y, 3 + i % 3, 3 + i % 3); }
      const cam = W.camX != null ? W.camX : 0, g = ctx.createLinearGradient(0, 0, 0, 250); g.addColorStop(0, "rgba(38,26,22,.62)"); g.addColorStop(1, "rgba(38,26,22,0)"); ctx.fillStyle = g; ctx.fillRect(cam - 40, 0, 1400, 250); ctx.restore();
    },
    spots: [{ id: "dm_north", img: "ob_none", x: 2450, kind: "investigate", label: "북쪽 운송 장부", lines: [], needFlag: "never" }],
    area: { desc: "초록 돔 안의 둥근 서가입니다. 상회의 장부가 타고 있습니다." }
  };
  city.spots.push({ id: "dm_back", img: "ob_none", x: BACKX, kind: "investigate", verb: "들어가기", label: "돔의 뒷문", portrait: "pt_damon", manual: true, lines: [
    "도적 두목이 알려 준 뒷문으로 들어갑니다. 둥근 서가가 천장까지 이어져 있고, 아래쪽부터 불길이 오릅니다.", L(DM, "난 문을 버티고 있을게. 올라가. 가벼운 놈이 올라가야지.")], onDone: () => { AU.G.completeSpot("dm_back"); go(FIRE, 120); } });
  SC.gate(city.spots.find((s) => s.id === "dm_back"), () => step("q_v30") === 0); SC.gate(fire.spots[0], NEVER);
  let fT = 0;
  SC.on(FIRE, {
    enter(W) { Object.assign(EM, { t: 0, list: [], next: 2.2, hot: 0, lost: {}, busy: false }); fT = performance.now(); if (step("q_v30") !== 1) return back(); },
    tick(W) {
      const now = performance.now(), dt = Math.min(0.25, (now - fT) / 1000), p = W.player; fT = now; if (step("q_v30") !== 1 || W.isBlocked() || p.dead || EM.busy) return; EM.t += dt;
      for (const b of BOOKS) if (!have(b.id) && !EM.lost[b.id] && EM.t > b.burn) { EM.lost[b.id] = true; AU.G.toast(b.name + "가 재가 되어 무너집니다. 나머지를 건지세요.", "warn"); }
      if ((EM.next -= dt) <= 0) { EM.next = 1.5 + Math.random() * 0.7; EM.list.push({ x: Math.max(60, Math.min(2500, p.x + p.vx * 0.8 + (Math.random() - 0.5) * 130)), y: 30, t: 0, warn: 0.9 }); }
      for (const e of EM.list) { e.t += dt; if (e.t < e.warn) continue; e.y += 600 * dt; if (!e.hit && Math.abs(p.x - e.x) < 48 && e.y > p.y - 120 && e.y < p.y + 10) { e.gone = true; if (!(p.invuln > 0)) { p.invuln = 0.8; hurt(W, 0.06); } } else if (e.y > 585) { e.gone = true; AU.Hideout.chips(W, e.x, 586, 5, "ember", "#FFB040"); } }
      EM.list = EM.list.filter((e) => !e.gone);
      if (p.y > 570 && FLAME.some(([a, b]) => p.x > a - 10 && p.x < b - 20)) { EM.hot += dt; if (EM.hot >= 0.5) { EM.hot = 0; hurt(W, 0.05, "뜨거워!"); p.vy = -330; p.onGround = false; } } else EM.hot = 0.4;
      for (const b of BOOKS) {
        if (have(b.id) || EM.lost[b.id] || Math.abs(p.x - b.x) > 52 || Math.abs(p.y - b.y) > 70) continue; sfx("pickup"); EM.list = [];
        if (b.id !== "north") { F_().dome_books = (F_().dome_books ? F_().dome_books + "," : "") + b.id; AU.G.save("story"); AU.G.toast(b.name + "를 건졌습니다. (" + count() + "/5)", "good"); SC.when(() => AU.UI.say(who(b.name), b.say), 150); return; }
        EM.busy = true; SC.when(() => AU.UI.say(who("북쪽 운송 장부"), ["북쪽 운송 장부입니다. 이미 불이 붙었습니다.", "주인공이 맨손으로 불을 두드려 끕니다. 장부의 절반이 까맣게 부서집니다.", L(HERO, "(절반이라도 남았어. 절반이면 돼.)"), "꼭대기 방의 문이 열려 있습니다. 차가 끓는 소리가 납니다."],
          { end: () => { F_().dome_books = (F_().dome_books ? F_().dome_books + "," : "") + "north"; AU.G.completeSpot("dm_north"); } }), 150); return; }
    }
  });

  /* ==================== 11-2. 이드라의 방 ==================== */
  const ASK = [
    { k: "w", label: "물에 대해 묻는다.", reply: [L(ID, "십 년 전에 이 도시에서 하루에 열 사람씩 죽었어요. 저는 가마니를 꿰매는 일을 했지요. 곡식 가마니를요. 나중에는 곡식이 아닌 것을 담았어요."), L(ID, "그때 흰 로브를 입은 분이 왔어요. 물길이 있는 곳을 안다고. 돌을 조금 키워 주면 알려 주겠다고.")] },
    { k: "p", label: "내려간 사람들에 대해 묻는다.", reply: [L(ID, "처음엔 열 사람이었어요. 열 사람이 내려가면 백 사람이 마셨지요. 저는 그 셈이 옳다고 생각했어요."), L(HERO, "지금은 이백 명이 넘어요."), L(ID, "...셈은 한 번 시작하면 멈추기가 어렵더군요.")] },
    { k: "v", label: "물결무늬에 대해 묻는다.", reply: [L(ID, "그분은 이름을 말한 적이 없어요. 편지 끝에 그 무늬만 찍었지요."), L(ID, "얼마 전 밤에는 그 무늬를 단 수레가 천을 덮고 지나갔어요. 북쪽으로 가는 수레는 여기서 물을 싣거든요."), L(ID, "곁에 선 어른이 등불을 낮추라고 했대요. 물값 적은 종이를 코앞에 대고 읽으면서요."), L(HERO, "(등불을 낮추라는 사람. 파우스토스다. 카야가 말한 그대로야.)"),
      L(ID, "그 수레 곁에서는 낙타가 모두 엎드렸어요. 아침에 보니 빗장이 풀려 있었대요. 밖에서가 아니라, 안에서."), L(ID, "그런데 당신의 손목을 봤을 때 알았어요. 그분이 오래 찾던 것이라고. ...그래서 멀리 보내지 않고 아래로 불렀어요. 제 눈이 닿는 곳에 두려고.")] }];
  const ask = () => {
    const F = F_(), left = ASK.filter((a) => !(F.idra_asked || "").includes(a.k));
    if (left.length) return AU.UI.say(HERO, [L(HERO, left.length === 3 ? "(무엇부터 물을까?)" : "(또 무엇을 물을까?)")], { noCancel: true, choices: left.map((a) => ({ label: a.label, key: null, fn: () => { F.idra_asked = (F.idra_asked || "") + a.k; AU.G.save("choice"); AU.UI.say(ID, a.reply, { end: () => setTimeout(ask, 30) }); } })) });
    AU.UI.say(ID, [L(ID, "당신이 우물 세 곳을 살리는 데 하루가 걸렸지요. 그 하루가 십 년 전에 있었다면 저도 여기 없었을 거예요."), L(HERO, "그럼 십 년 동안은요? 그동안 한 번도 물어보지 않았잖아요. 다른 방법이 있는지."), "이드라가 처음으로 대답하지 못합니다. 찻잔을 내려놓고 벽의 손잡이로 손을 뻗습니다.", L(ID, "물어봤다가 있다고 하면, 제가 내려보낸 사람들은 어떻게 되나요."), "손잡이가 내려갑니다. 돔 전체가 흔들립니다.",
      L(ID, "수문을 모두 닫으면 아래는 잠기고 돌은 숨겨져요. 그럼 적어도 그분은 이 도시를 내버려 둘 거예요. 비키세요. ...부탁이에요.")], { end: () => AU.G.completeSpot("id_talk") });
  };
  const top = AU.MAPS[TOP] = {
    name: "이드라의 방", bg: "d_dome", width: 1280, safe: true, hidden: true, start: 200, bgm: "valley", platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [], spawns: [], portals: [], npcs: [{ id: "dm_idra", x: 1010 }],
    get hint() { return "이드라에게 다가가세요"; },
    deco: (ctx, W, layer) => { if (layer !== "front") return; ctx.save(); for (const x of [905, 948]) { ctx.fillStyle = "#F4EEDD"; ctx.strokeStyle = "#4A5A4E"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, 462); ctx.lineTo(x + 11, 462); ctx.lineTo(x + 7, 477); ctx.lineTo(x - 7, 477); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.7)"; const t = performance.now() / 700 + x; ctx.beginPath(); ctx.moveTo(x, 456); ctx.quadraticCurveTo(x + Math.sin(t) * 7, 446, x, 434); ctx.stroke(); } ctx.restore(); },
    spots: [{ id: "id_talk", img: "ob_none", x: 900, kind: "investigate", manual: true, verb: "다가가기", label: "찻잔 앞의 이드라", portrait: "pt_idra", get lines() { return F_().idra_asked ? [ST("이드라가 찻잔 너머로 기다리고 있습니다.")] : ["창밖으로 도시가 내려다보입니다. 초록 깃발은 이제 몇 개 남지 않았습니다. 이드라가 찻잔 둘을 놓습니다.", L(ID, "앉으세요. 손을 데셨네요. 물이 있어야 식힐 텐데."), L(HERO, "...그 물 얘기를 하러 왔어요."), L(ID, "물어보세요. 이제 숨길 것도 없으니까요.")]; }, onDone: ask }],
    area: { desc: "초록 돔의 꼭대기 방입니다. 창밖으로 도시가 모두 내려다보입니다." }
  };
  SC.gate(top.spots[0], () => step("q_v31") === 0); SC.on(TOP, { enter() { if (qs("q_v31") !== "active") back(); } });

  /* ==================== 11-3. 초록 수문장 ==================== */
  const M = AU.MONSTERS, GW = 1484;
  M.green_guard = Object.assign({ name: "초록 수문장", lv: 22, hp: 4600, atk: 64, cd: 2.2, cdRage: 2, patterns: ["slam", "wave", "lunge", "slam"], ragePatterns: ["lunge", "chain"], slamR: 215, speed: 78, chase: 1500, chargeT: 0.5, w: 120, h: 214, exp: 9000, silver: [200, 260], silverRate: 1, drops: [["potion", 1, 2, 3]], color: "#3F7F56", boss: true, motion: "swing", ring: "#9FE0B0" }, SPR("greenguard", 390, 300));
  function SPR(n, cw, sw) { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2"]) AU.ASSETS[k + s] = { path: "assets/monster/w2_" + n + s + ".webp", optional: true }; return { sprite: k, walk: [k + "_w1", k, k + "_w2", k], walkIdle: k, pWind: k + "_a1", pLunge: k + "_a2", walkRefW: cw, frameLen: 30, sw }; }
  const ledge = (x) => ({ x, y: 506, w: 190, thin: true, skin: "pf_iron" }), HIGH = 526, LOW = 640;
  const GG = SC.gateboss = { y: LOW, ph: 0, air: 1, jets: [], next: 3, t: 0, talk: false, wheel: 0, low: 0 };
  const wet = (p) => p.y > 540 && GG.y < 575, boss = (W) => W.monsters.find((m) => m.type === "green_guard" && m.alive);
  const gate = AU.MAPS[GATE] = {
    name: "돔 아래의 수문실", bg: "d_sluice", width: GW, safe: false, hidden: true, start: 170, platforms: [{ x: 0, y: 590, w: GW }, ledge(120), ledge(470), ledge(820), ledge(1170)], ropes: [], spawns: [], portals: [], bgm: "boss", boss: { type: "green_guard", x: 1080, quest: "q_v32" },
    npcs: [], slowAt: (p) => (p.onGround && wet(p) ? 0.6 : 1),
    get hint() { return step("q_v32") !== 0 ? "" : GG.ph === 0 ? "망치를 쳐들면 뛰어오르거나 물러나고, 바닥을 훑는 충격파는 뛰어넘으세요" : GG.ph === 1 ? "발판 위에서 싸우세요. 물에 잠기면 숨이 줄어듭니다. 발판에 오르거나 '버스트'를 쓰면 되찾습니다" : "물이 빠집니다. 마지막 공격입니다!"; },
    deco: (ctx, W, layer) => {
      const t = performance.now() / 1000;
      if (layer === "back") {   // 위쪽 난간: 다몬, 물이 찬 뒤에는 도시 사람들
        ctx.save(); ctx.fillStyle = "rgba(26,70,50,.2)"; ctx.fillRect(0, 0, GW, 720); ctx.fillStyle = "#3B4A44"; ctx.strokeStyle = "#17201C"; ctx.lineWidth = 3; ctx.fillRect(410, 292, 660, 13); ctx.strokeRect(410, 292, 660, 13); ctx.fillStyle = "#2C3833"; for (let x = 430; x < 1070; x += 104) { ctx.fillRect(x, 304, 8, 22); }
        const ppl = GG.ph >= 2 || F_().dome_people; pic(ctx, "npc_damon", 470, 293, 116, 1);
        if (ppl) { pic(ctx, "npc_vasan", 640, 293, 118, 1); pic(ctx, "npc_tm_bread", 850, 293, 106, -1); pic(ctx, "npc_adil", 930, 293, 110, -1); }
        ctx.save(); ctx.translate(746, 232); ctx.rotate(GG.wheel); ctx.strokeStyle = "#8A6A34"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.stroke(); ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 1.047) * 52, Math.sin(i * 1.047) * 52); ctx.stroke(); } ctx.restore(); ctx.fillStyle = "#3B4A44"; ctx.fillRect(740, 270, 12, 24);
        ctx.strokeStyle = "#51625A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(410, 246); ctx.lineTo(1070, 246); ctx.stroke(); for (let x = 412; x <= 1070; x += 94) { ctx.beginPath(); ctx.moveTo(x, 246); ctx.lineTo(x, 292); ctx.stroke(); } ctx.restore(); return; }
      if (layer !== "over") return; ctx.save();
      for (const j of GG.jets) { if (j.t < j.warn) { const k = j.t / j.warn; ctx.fillStyle = "rgba(214,242,252," + (0.35 + 0.5 * k) + ")"; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(j.x - 36 + i * 9, Math.min(586, GG.y + 6) - ((j.t * 90 + i * 17) % 34), 3 + (i % 3) * 2, 0, 7); ctx.fill(); } } else { const k = Math.min(1, (j.t - j.warn) / 0.14), h = 330 * k; const g = ctx.createLinearGradient(j.x - 44, 0, j.x + 44, 0); g.addColorStop(0, "rgba(160,216,236,.25)"); g.addColorStop(0.5, "rgba(236,250,255,.92)"); g.addColorStop(1, "rgba(160,216,236,.25)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(j.x - 44, 600); ctx.quadraticCurveTo(j.x - 26, 600 - h * 0.6, j.x - 40, 600 - h); ctx.lineTo(j.x + 40, 600 - h); ctx.quadraticCurveTo(j.x + 26, 600 - h * 0.6, j.x + 44, 600); ctx.fill(); } }
      if (GG.y < 612) { const y = GG.y, g = ctx.createLinearGradient(0, y, 0, 720); g.addColorStop(0, "rgba(120,206,196,.46)"); g.addColorStop(1, "rgba(24,84,92,.72)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, 730); for (let x = -10; x <= GW + 20; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 3) * 5); ctx.lineTo(GW + 20, 730); ctx.fill(); ctx.strokeStyle = "rgba(232,250,246,.85)"; ctx.lineWidth = 3; ctx.beginPath(); for (let x = -10; x <= GW + 20; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 3) * 5); ctx.stroke(); }
      if (GG.ph === 1 && GG.air < 0.995 && step("q_v32") === 0) { const p = W.player, x = p.x - 46, y = p.y - 178; ctx.fillStyle = "rgba(16,24,28,.75)"; ctx.fillRect(x - 3, y - 3, 98, 14); ctx.fillStyle = GG.air > 0.4 ? "#9FE0F0" : "#FF9A6B"; ctx.fillRect(x, y, 92 * Math.max(0, GG.air), 8); ctx.fillStyle = "#EAF7FB"; ctx.font = "700 13px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.fillText("숨", p.x, y - 8); }
      ctx.restore();
    },
    spots: [{ id: "gg_floor", img: "ob_none", x: 742, kind: "investigate", label: "갈라진 바닥", lines: [], needFlag: "never" }],
    area: { desc: "돔 아래에서 열한 갈래의 물을 여닫는 방입니다. 초록 녹이 슨 태엽 병사가 지키고 있습니다." }
  };
  SC.gate(gate.spots[0], NEVER);
  const PEOPLE = ["위쪽 난간에서 쇠가 긁히는 소리가 납니다. 사람들이 손으로 수문 바퀴를 돌리고 있습니다.", L(VA, "왼쪽으로! 왼쪽으로 반 바퀴, 그리고 멈춰! 내가 말하면 또 돌려!"), L(BREAD, "반죽보다 쉬워요, 이것쯤!"), L(AD, "손님! 오늘 물값은 제가 낼게요! 이기기나 해요!"), "물이 빠지기 시작합니다. 수문장이 비틀거립니다."];
  let gT = 0, cd0 = 0;
  SC.on(GATE, {
    enter(W) {
      Object.assign(GG, { y: LOW, ph: 0, air: 1, jets: [], next: 3, t: 0, talk: false, wheel: 0, low: 0, end: false }); gT = performance.now(); if (qs("q_v32") !== "active") return back();
      if (step("q_v32") === 0 && !F_().dome_gate_in) SC.when(() => AU.UI.say(DM, ["돔 아래의 수문실입니다. 등에 커다란 태엽을 단 병사가 초록 녹을 떨구며 일어섭니다. 태엽이 한 칸 돌 때마다 수문이 한 뼘씩 내려옵니다.", "다몬이 위쪽 난간에 매달려 소리칩니다.", L(DM, "저게 닫고 있는 거야. 쓰러뜨리면 바퀴가 멈춰!")], { end: () => { F_().dome_gate_in = true; AU.G.save("story"); } }), 300);
    },
    tick(W) {
      const now = performance.now(), dt = Math.min(0.25, (now - gT) / 1000), p = W.player, s = step("q_v32"), S = S_(); gT = now; if (W.isBlocked()) return;
      if (s === 1) { GG.y = Math.min(LOW, GG.y + 90 * dt); GG.jets = []; if (GG.end) return; GG.end = true; const pre = F_().dome_people ? [] : PEOPLE.slice(0, 4); F_().dome_people = true;
        return void SC.when(() => AU.UI.say(DM, pre.concat(["태엽 병사가 무릎을 꿇고 멈춥니다. 무게를 이기지 못한 바닥이 갈라집니다.", L(DM, "뒤로!"), "갈라진 바닥 아래, 오래된 돌 하나가 드러나 있습니다."]), { end: () => { F_().dome_smoke_off = true; AU.G.completeSpot("gg_floor"); } }), 900); }
      if (s !== 0 || p.dead) return; const m = boss(W); if (!m) return; const k = m.hp / m.maxHp;
      if (GG.ph === 0 && k <= 0.55 && !GG.talk) { GG.talk = true; return void AU.UI.say(HERO, ["수문장이 망치로 벽의 물길을 부숩니다. 물이 무릎까지 차오릅니다.", L(HERO, "(물이 가슴까지 오겠어. ...넷을 세자. 그리고 길게.)")], { end: () => { GG.ph = 1; GG.talk = false; GG.next = 3.5; } }); }
      if (GG.ph === 1 && k <= 0.24 && !GG.talk) { GG.talk = true; GG.jets = []; return void AU.UI.say(VA, PEOPLE, { end: () => { GG.ph = 2; GG.talk = false; F_().dome_people = true; m.state = "recover"; m.st = -3.2; } }); }
      if (GG.ph === 1) GG.y = Math.max(HIGH, GG.y - 26 * dt); if (GG.ph === 2) { GG.y = Math.min(LOW, GG.y + 34 * dt); GG.wheel -= dt * 1.6; }
      const fc = (p.cd && p.cd.focus) || 0; if (fc > cd0 + 0.5) { GG.air = 1; W.floater(p.x, p.y - 190, "숨을 길게", "#BFE6F7"); } cd0 = fc;
      if (wet(p)) { GG.air = Math.max(0, GG.air - dt / 6.5); if (GG.air <= 0 && (GG.low += dt) >= 0.8) { GG.low = 0; if (S.hp > AU.G.d().maxHp * 0.06) hurt(W, 0.06, "숨이 막힌다!"); } } else GG.air = Math.min(1, GG.air + dt / 3);
      if (GG.ph === 1 && GG.y < 560 && (GG.next -= dt) <= 0) { GG.next = 4.2; GG.jets.push({ x: Math.max(60, Math.min(GW - 60, p.x + p.vx * 0.5)), t: 0, warn: 1.05 }); }
      for (const j of GG.jets) { j.t += dt; if (j.t > j.warn && !j.hit && Math.abs(p.x - j.x) < 56) { j.hit = true; if (!(p.invuln > 0)) { p.invuln = 0.9; hurt(W, 0.06); p.vy = -380; p.onGround = false; } } }
      GG.jets = GG.jets.filter((j) => j.t < j.warn + 0.55);
    }
  });

  /* ==================== 11-4. 돔 아래의 돌 ==================== */
  const stone = AU.MAPS[STONE] = {
    name: "돔 아래의 돌", bg: "d_understone", width: 1280, safe: true, hidden: true, start: 200, bgm: "hide_tunnel", platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [], spawns: [], portals: [], npcs: [{ id: "dm_damon", x: 430 }],
    get hint() { return "비석을 조사하세요"; },
    deco: (ctx, W, layer) => { if (layer !== "back") return; const t = performance.now() / 1000, near = Math.max(0, 1 - Math.abs(W.player.x - 700) / 420), beat = Math.pow(Math.max(0, Math.sin(t * 3.1)), 3); ctx.save(); const g = ctx.createRadialGradient(700, 470, 20, 700, 470, 230); g.addColorStop(0, "rgba(150,214,236," + (0.18 + 0.42 * near * beat) + ")"); g.addColorStop(1, "rgba(150,214,236,0)"); ctx.fillStyle = g; ctx.fillRect(440, 230, 520, 400); ctx.restore(); pic(ctx, "ob_stele_wave", 700, 604, 236, 1);
      if (AU.Img.has("ob_stele_wave")) { ctx.save(); ctx.lineCap = "round"; for (const [y, c] of [[506, "rgba(52,38,30,.72)"], [507.6, "rgba(232,212,180,.4)"]]) { ctx.strokeStyle = c; ctx.lineWidth = 2.2; for (const [a, b] of [[648, 660], [665, 671], [676, 690], [698, 708], [713, 718], [724, 738], [743, 750]]) { ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.moveTo(a + 2, y - 7); ctx.lineTo(a + 2 + (b - a) * 0.55, y - 7); ctx.stroke(); } } ctx.restore(); } },   // 한 줄만 남은 글자
    spots: [{ id: "st_stele", img: "ob_none", x: 700, kind: "investigate", verb: "조사하기", label: "부서진 비석", portrait: "pt_damon", lines: [
      "오래된 비석이 윗부분이 부서진 채 서 있습니다. 앞면에 물결 세 줄이 새겨져 있습니다.", L(DM, "이거 그 놈들 도장이잖아."), L(HERO, "...아니에요. 이쪽이 훨씬 오래됐어요."),
      "손목의 검은 고리가 따뜻해집니다. 품속의 금속 조각이 같은 박자로 떨립니다.", ST("남은 글자는 한 줄뿐입니다. ‘...다섯은 나누어 가두었다...’"), L(HERO, "(다섯이라면 다섯 용사? 무찌른 게 아니라, 가뒀다고?)"), L(DM, "뭘 가뒀는데?"), L(HERO, "그 뒤는 깨져 있어요."),
      "조각을 비석의 물결 옆에 대어 봅니다. 똑같습니다. 맞는 자리는 없습니다.", L(HERO, "(저들이 훔쳐 쓰는 무늬였다. 그럼 아버지의 조각은... 원래 어디에 있던 걸까?)"), L(DM, "나중에 얘기해. 하고 싶을 때. 들을 사람은 있으니까.")] }],
    area: { desc: "수문실 바닥 아래에 묻혀 있던 작은 방입니다. 돔보다 훨씬 오래된 돌이 서 있습니다." }
  };
  SC.gate(stone.spots[0], () => step("q_v33") === 0); SC.on(STONE, { enter() { if (qs("q_v33") !== "active") back(); } });

  /* ==================== 11-5. 북쪽 장부: 탄 조각 다섯 맞추기 ==================== */
  const TX = ["상자 서른여섯.", "사람 둘.", "북쪽 숲", "어귀에서", "인도."], CUT = ["flat", "wave", "tooth", "round", "deep", "flat"];
  const PZ = SC.ledger = { on: false, order: [], sel: 0, hold: -1 };
  PZ.open = function (done) {
    if (PZ.on) return; const P = SC.panel("ledgerfix", "반쯤 탄 장부", 720, 300, "←→로 조각을 고르고 Space로 집은 뒤, 다른 조각에서 Space를 누르면 자리가 바뀝니다(두 조각을 차례로 눌러도 됩니다). 찢긴 자리의 모양이 맞물리면 됩니다."), c = P.c;
    Object.assign(PZ, { on: true, order: [3, 0, 4, 2, 1], sel: 0, hold: -1 }); let lock = false;
    const end = (ok) => { if (!PZ.on) return; PZ.on = false; clearInterval(iv); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const edge = (x, y0, y1, kind, up) => { const h = y1 - y0, pts = { flat: [], wave: [[0.2, 9], [0.4, -9], [0.6, 9], [0.8, -9]], tooth: [[0.25, 14], [0.5, 0], [0.75, 14]], round: [[0.3, 6], [0.5, 15], [0.7, 6]], deep: [[0.35, -12], [0.5, -16], [0.65, -12]] }[kind].map(([k, d]) => [x + d, y0 + h * k]); (up ? pts.slice().reverse() : pts).forEach(([a, b]) => c.lineTo(a, b)); };
    const draw = () => {
      c.clearRect(0, 0, 720, 300); PZ.order.forEach((n, i) => {
        const x0 = 42 + i * 129, x1 = x0 + 122, y0 = PZ.hold === i ? 46 : 62, y1 = y0 + 176, good = i > 0 && PZ.order[i - 1] === n - 1; c.save(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); edge(x1, y0, y1, CUT[n + 1], false); c.lineTo(x1, y1); c.lineTo(x0, y1); edge(x0, y0, y1, CUT[n], true); c.closePath(); c.fillStyle = "#EFDDB2"; c.fill(); c.strokeStyle = PZ.sel === i ? "#C4541C" : "#4A2C12"; c.lineWidth = PZ.sel === i ? 5 : 3; c.stroke(); c.clip();
        const g = c.createLinearGradient(0, y1 - 64, 0, y1); g.addColorStop(0, "rgba(40,20,8,0)"); g.addColorStop(1, "rgba(24,12,6,.92)"); c.fillStyle = g; c.fillRect(x0 - 20, y1 - 64, 170, 64); c.strokeStyle = "rgba(110,80,44,.4)"; c.lineWidth = 1; for (let y = y0 + 30; y < y1 - 40; y += 26) { c.beginPath(); c.moveTo(x0 - 20, y); c.lineTo(x1 + 20, y); c.stroke(); } c.restore();
        c.fillStyle = "#3A2008"; c.font = "700 19px 'Noto Sans KR', sans-serif"; c.textAlign = "center"; const w = TX[n].split(" "); w.forEach((s, k) => c.fillText(s, (x0 + x1) / 2, y0 + 68 + k * 28)); if (good) { c.fillStyle = "#2F7A3E"; c.beginPath(); c.arc(x0 - 3, y1 + 20, 6, 0, 7); c.fill(); } });
      c.fillStyle = "#3A2816"; c.font = "700 14px 'Noto Sans KR', sans-serif"; c.textAlign = "left"; c.fillText("맞물린 자리 " + PZ.order.filter((n, i) => i > 0 && PZ.order[i - 1] === n - 1).length + " / 4", 20, 26);
    };
    const press = () => { if (lock) return; if (PZ.hold < 0) { PZ.hold = PZ.sel; sfx("hit"); P.say("집은 조각을 놓을 자리를 고르세요.", true); } else { if (PZ.hold !== PZ.sel) { const o = PZ.order; [o[PZ.hold], o[PZ.sel]] = [o[PZ.sel], o[PZ.hold]]; sfx("pickup"); P.say(""); } PZ.hold = -1; if (PZ.order.every((n, i) => n === i)) { lock = true; P.say("찢긴 자리가 모두 맞물립니다.", true); setTimeout(() => end(true), 1100); } } draw(); };
    const kd = (e) => { const c0 = e.code, b = AU.Input.bindings || {}; if (c0 === "ArrowLeft" || c0 === "ArrowRight") { e.preventDefault(); e.stopPropagation(); PZ.sel = (PZ.sel + (c0 === "ArrowLeft" ? 4 : 1)) % 5; draw(); } else if (c0 === "Space" || c0 === "Enter" || c0 === b.interact) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    window.addEventListener("keydown", kd, true); P.cv.addEventListener("pointerdown", (e) => { const [x] = P.at(e), i = Math.floor((x - 38) / 129); if (i >= 0 && i < 5) { PZ.sel = i; press(); } }); const iv = setInterval(() => { if (!AU.UI.modal) end(false); }, 100); draw();
  };
  const reading = () => qs("q_v34") === "active", READ = () => ["'상자 서른여섯. 사람 둘. 북쪽 숲 어귀에서 인도.' 사람의 칸에는 짧은 줄 둘이 그어져 있습니다."].concat(
    qs("sq_count") === "done" ? [L(HERO, "(서른여섯. 레오가 센 수와 똑같다.)")] : [], [L(DM, "둘. 레안드로랑 코리나야.")], have("deal") ? [L(SB, "계약 장부와도 맞소. 이백마흔 줄 가운데, 그날로 숫자가 멈춘 줄이 꼭 둘이오.")] : [],
    ["장부 뒷장 구석에 아주 작은 세모가 있습니다. 위아래가 뒤집혀 있고, 안에 점이 찍혀 있습니다.", L(DM, "...코리나, 이 녀석. 남의 장부에다 그릴 틈은 있었네."), L(HERO, "(점이 있다. 실려 갈 때는 살아 있었어.)"), L(SB, "흰 로브를 입은 자는 어젯밤 북문으로 나갔다 하오. 문지기가 얼굴은 못 봤다더군.")],
    have("ore") ? [L(DM, "원석 장부 마지막 줄은 '모자람'이래. 여기서 못 채운 걸 북쪽에서 채우겠다는 거네.")] : [], have("mail") ? [L(RS, "'먼 데서 잘 지내고 있습니다.' 같은 글씨로 쓴 편지가 백 통이 넘소. 받은 집마다 찾아가서 말해야겠소. 누가 썼는지.")].concat(qs("sq_mail") === "done" ? [L(RS, "절벽길 옛 망루에도 한 통 갔더군. 거기부터 가겠소."), L(HERO, "(글씨가 영 딴사람 같다던 노인이다.)")] : []) : [],
    ["이드라가 처음으로 고개를 듭니다.", L(ID, "저는 여기 하나를 맡았을 뿐이에요. 원석이 모자라면 편지가 왔어요. '다른 도시는 채웠습니다.' 하고."), L(HERO, "다른 도시요?"), L(ID, "...네 곳 더 있어요. 저도 가 본 적은 없어요.")], have("mul") ? [L(HERO, "(건져 온 장부에도 다섯 도시가 한 권에 묶여 있었어. 거기서도 누군가 우물 아래로 내려가고 있다는 거잖아.)")] : []);
  { const n0 = getter(room, "npcs"), h0 = getter(room, "hint"); get(room, "npcs", () => (reading() ? [{ id: "bk_rashid", x: 230 }, { id: "dm_idra", x: 420 }, { id: "es_damon", x: 760 }, { id: "room_saba", x: 900 }] : n0.call(room))); get(room, "hint", () => (reading() ? "탁자 위의 탄 장부를 맞춰 보세요" : h0.call(room))); }
  room.spots.push({ id: "nl_book", img: "ob_none", x: 620, kind: "investigate", manual: true, verb: "맞춰 보기", label: "반쯤 탄 장부", portrait: "pt_saba", lines: [ST("길드 지부입니다. 이드라가 의자 앞에 서 있고, 문 앞에는 라시드가 서 있습니다. 팔에 띠는 없습니다."), L(RS, "꼭대기 방에 올라가 보니, 달아나지 않고 찻잔을 씻고 있더군. 두 개 다."), "탁자 위에 까맣게 탄 북쪽 운송 장부가 놓여 있습니다. 다섯 조각으로 갈라져 있습니다."], onDone: () => PZ.open(() => AU.UI.say(SB, READ(), { end: () => AU.G.completeSpot("nl_book") })) });
  SC.gate(room.spots.find((s) => s.id === "nl_book"), reading);
  addDeco(room, (ctx, W, layer) => { if (layer !== "back" || !reading()) return; ctx.save(); ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.fillRect(560, 516, 120, 12); ctx.strokeRect(560, 516, 120, 12); for (const x of [568, 662]) { ctx.fillRect(x, 528, 10, 64); ctx.strokeRect(x, 528, 10, 64); } ctx.fillStyle = "#EADBB0"; for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#5A4128" : "#D8C08A"; ctx.fillRect(578 + i * 17, 505 + (i % 2) * 3, 15, 10); }
    ctx.fillStyle = "#8A5A2C"; const x = 480; ctx.fillRect(x - 24, 544, 48, 8); ctx.strokeRect(x - 24, 544, 48, 8); for (const d of [-21, 15]) { ctx.fillRect(x + d, 552, 6, 40); ctx.strokeRect(x + d, 552, 6, 40); } ctx.fillRect(x - 24, 492, 6, 54); ctx.strokeRect(x - 24, 492, 6, 54); ctx.fillRect(x + 18, 492, 6, 54); ctx.strokeRect(x + 18, 492, 6, 54); ctx.fillRect(x - 24, 498, 48, 9); ctx.strokeRect(x - 24, 498, 48, 9); ctx.restore(); });

  /* ==================== 11-6. 물의 주인 ==================== */
  const KEEP = [
    { label: "길드 지부가 맡는다.", flag: "guild", reply: [L(HERO, "길드 지부가 맡으면 어떨까요."), L(SB, "맡겠소. 대신 장부는 우물 옆에 펼쳐 두겠소. 누구나 읽게.")] },
    { label: "우물마다 이웃이 돌아가며 맡는다.", flag: "neighbors", reply: [L(HERO, "우물마다 이웃이 돌아가며 맡으면 어떨까요."), L(BREAD, "그럼 오늘은 우리 골목이 먼저. ...아니, 세 아이네가 먼저. 그렇게 정해요.")] },
    { label: "돌아온 일꾼들이 맡는다.", flag: "workers", reply: [L(HERO, "돌아온 분들이 맡으면 어떨까요."), L(OLD, "우리가? ...물소리라면 지긋지긋한데. 밝은 데서 들으면 다르려나.")] }];
  const LAST = [L(AD, "물 한 통에 얼마냐고? 그냥 가져가요! ...아, 이 말 꼭 한번 해 보고 싶었어요."), L(ND, "그럼 우리는 뭘 먹고살아?"), L(AD, "...어?"), "웃음소리가 퍼집니다. 그 가장자리에서 다몬이 사바에게 펜을 받아 듭니다. 타마리스 지부의 파견 장부입니다.", "'귀환' 칸에 이름 하나가 적힙니다. 다몬. 그 옆의 두 칸은 비어 있습니다.",
    L(DM, "다프네한테 전해. 한 칸은 채웠다고. 나머지도 비워 두라고."), L(HERO, "같이 가세요?"), L(DM, "방패부터 구하고. 이 손목도 좀 아물어야 하고. ...먼저 가. 금방 따라갈 테니까."), "주인공이 카시안에게 보낼 편지를 펼칩니다.", ST("'다몬 씨를 찾았습니다. 레안드로 씨와 코리나 씨는 살아서 북쪽으로 실려 갔습니다.'"), "펜이 잠시 멈춥니다.", L(HERO, "(뒤집힌 세모도, 등불을 낮추라던 어른도 북쪽이다.)"), "한 줄을 더 적습니다.", ST("'북쪽으로 가겠습니다.'")];
  city.spots.push({ id: "wo_meet", img: "ob_none", x: BURST, kind: "investigate", manual: true, verb: "함께하기", label: "우물가에 모인 사람들", portrait: "pt_tm_mason", lines: ["바자르의 우물가입니다. 깃발은 모두 내려갔습니다. 사람들이 우물을 둘러싸고 서 있습니다.", L(WL, "물은 돌아왔어. 이제 누가 지킬지를 정해야 하네. 지난번에는 그걸 안 정해서 이렇게 됐으니."), L(MASON, "손님 생각도 들어 보세.")],
    onDone: () => AU.UI.say(HERO, [L(HERO, "(우물을 누가 맡으면 좋을까?)")], { noCancel: true, choices: KEEP.map((o) => ({ label: o.label, key: null, fn: () => { F_().choice_water_keeper = o.flag; AU.G.log("선택 [물의 주인]: " + o.label); AU.G.save("choice"); AU.UI.say(SB, o.reply.concat(LAST), { end: () => AU.G.completeSpot("wo_meet") }); } })) }) });
  SC.gate(city.spots.find((s) => s.id === "wo_meet"), () => step("q_v35") === 0);
  const COUNTX = 730, countHere = () => can("sq_count") || (rec("sq_count") && qs("sq_count") !== "done") || (qs("sq_count") === "done" && !done11());
  { const n0 = getter(city, "npcs"), h0 = getter(city, "hint"), at = (o) => Object.keys(o).map((id) => ({ id, x: o[id] }));
    get(city, "npcs", () => { let l = qs("q_v35") === "active" ? at({ tm_gate: 1300, tm_man: 1420, bk_kid: 1530, tm_mason: 1640, bk_well: 1750, bk_nadim: 1860, dt_adil: 1955, d_branch: 2150, es_damon: 2250, tm_bread: 2360, tm_mother: 2470, bk_rashid: 2580, es_old: 2690, tm_merva: 2790 }) : n0.call(city);
      if (S_() && countHere() && !l.some((v) => v.id === "sd_leo")) l = l.concat([{ id: "sd_leo", x: COUNTX }]); if ((qs("sq_names") || can("sq_names")) && !l.some((v) => v.id === "bk_well")) l = l.concat([{ id: "bk_well", x: 1700 }]); return l; });
    get(city, "hint", () => { const px = AU.World.player ? AU.World.player.x : 0, d = (x) => (x > px + 120 ? "▶ " : x < px - 120 ? "◀ " : ""); if (step("q_v30") === 0) return d(BACKX) + "거리 끝 초록 돔의 뒷문으로 가세요"; if (here()) return d(BACKX) + "돔의 뒷문으로 다시 들어가세요"; if (qs("q_v34") === "active") return d(3080) + "길드 지부로 가세요"; if (qs("q_v35") === "active") return d(BURST) + "바자르의 우물가로 가세요"; return h0.call(city); }); }
  /* 고른 사람들에 따라 달라지는 우물가 */
  addDeco(city, (ctx, W, layer) => {
    if (layer !== "back") return; ctx.save(); const k = done11() && F_().choice_water_keeper, x = BURST + 128;
    if (k) { ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.fillRect(x - 5, 500, 10, 94); ctx.strokeRect(x - 5, 500, 10, 94);
      if (k === "guild") { ctx.beginPath(); ctx.moveTo(x - 38, 500); ctx.lineTo(x + 38, 490); ctx.lineTo(x + 38, 500); ctx.lineTo(x - 38, 510); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#F4E8C8"; ctx.beginPath(); ctx.moveTo(x - 32, 499); ctx.quadraticCurveTo(x - 14, 484, x, 494); ctx.quadraticCurveTo(x + 14, 480, x + 32, 489); ctx.lineTo(x + 32, 480); ctx.quadraticCurveTo(x + 14, 470, x, 484); ctx.quadraticCurveTo(x - 14, 474, x - 32, 490); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (k === "neighbors") ["세 아이네", "빵집", "석공네", "메르바네"].forEach((t, i) => { ctx.fillStyle = ["#F2D9A0", "#E7B98A", "#CFE0C8", "#D9CBE6"][i]; ctx.fillRect(x - 38, 446 + i * 25, 76, 21); ctx.strokeRect(x - 38, 446 + i * 25, 76, 21); ctx.fillStyle = "#3A2008"; ctx.font = "700 13px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, x, 461 + i * 25); });
      if (k === "workers") { ctx.fillStyle = "#FFD46B"; ctx.beginPath(); ctx.arc(x, 486, 15, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#7A4E26"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 40, 592); ctx.lineTo(x + 16, 520); ctx.stroke(); ctx.strokeStyle = "#7E858C"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 8, 532); ctx.quadraticCurveTo(x + 14, 508, x + 42, 516); ctx.stroke(); } }
    for (const [id, x, kind] of [["wn_nap", W3, "nap"], ["wn_three", W2, "three"], ["wn_new", W1, F_().choice_well_name || "back"]]) if (got("sq_names", id)) { ctx.save(); ctx.translate(x + 104, 566); ctx.scale(0.86, 1); lid(ctx, 31, kind, 3); ctx.restore(); } ctx.restore();
  });
  AU.idlePhase("d_branch", [[done11, ["장부는 이제 펼쳐 두고 다니오. 감출 것이 없으니 가볍구려.", "북쪽 숲은 밤이 길다 하오. 등불을 챙기시오."]]]);
  AU.idlePhase("es_damon", [[done11, ["방패 만드는 집에 줄을 섰어. 앞에 여섯 명이나 있더라.", "먼저 가 있어. 숨 쉬는 법은 배웠잖아."]]]);
  AU.idlePhase("dt_adil", [[done11, ["물은 거저고, 배달은 돈을 받아요! 형이 그러래요."]]]);

  /* ==================== 곁의 이야기: 상자 세는 아이 ==================== */
  const CT = SC.count = { on: false, n: 30, ans: 36 };
  CT.open = function (done) {
    if (CT.on) return; const P = SC.panel("boxcount", "먼지 위의 네모난 자국", 720, 330, "이번에 나간 상자의 자국이 몇 개인지 세어 보세요. 먼지가 덮인 흐린 자국은 예전 것입니다. ←→로 수를 맞추고(↑↓는 열씩) Space로 말합니다."), c = P.c; Object.assign(CT, { on: true, n: 30 });
    const rnd = (i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); }; let lock = false;
    const end = (ok) => { if (!CT.on) return; CT.on = false; clearInterval(iv); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const draw = () => { c.clearRect(0, 0, 720, 330); c.fillStyle = "#B99E74"; c.fillRect(0, 0, 720, 262); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? "rgba(90,66,40,.16)" : "rgba(255,240,210,.18)"; c.fillRect(rnd(i) * 720, rnd(i + 500) * 262, 3, 2); }
      for (let i = 0; i < 9; i++) { c.save(); c.translate(70 + rnd(i + 40) * 580, 42 + rnd(i + 80) * 180); c.rotate((rnd(i + 7) - 0.5) * 0.9); c.strokeStyle = "rgba(86,62,36,.3)"; c.lineWidth = 3; c.strokeRect(-20, -20, 40, 40); c.restore(); }
      for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) { const i = r * 12 + k; c.save(); c.translate(52 + k * 56 + (rnd(i + 9) - 0.5) * 7, 52 + r * 78 + (rnd(i + 19) - 0.5) * 7); c.rotate((rnd(i + 29) - 0.5) * 0.14); c.fillStyle = "#8C7048"; c.fillRect(-20, -20, 40, 40); c.strokeStyle = "#4A3218"; c.lineWidth = 3; c.strokeRect(-20, -20, 40, 40); c.restore(); }
      c.fillStyle = "#3A2816"; c.font = "800 30px 'Noto Sans KR', sans-serif"; c.textAlign = "center"; c.fillText(CT.n + "개", 360, 308); c.font = "700 26px sans-serif"; for (const [t, x] of [["−", 270], ["+", 450]]) { c.fillStyle = "#A9763C"; c.beginPath(); c.arc(x, 298, 20, 0, 7); c.fill(); c.fillStyle = "#FFF8E6"; c.fillText(t, x, 307); } c.fillStyle = "#2F7A3E"; c.fillRect(560, 278, 110, 40); c.fillStyle = "#FFF8E6"; c.font = "700 17px 'Noto Sans KR', sans-serif"; c.fillText("이만큼!", 615, 304); };
    const add = (d) => { if (lock) return; CT.n = Math.max(1, Math.min(60, CT.n + d)); sfx("hit"); draw(); };
    const tell = () => { if (lock) return; if (CT.n === CT.ans) { lock = true; P.say("레오가 손가락을 하나씩 접었다 폅니다. 맞습니다.", true); return void setTimeout(() => end(true), 1000); } P.say(CT.n > CT.ans ? "레오: 그건 너무 많아요. 흐린 건 빼고요. 먼지가 다시 앉은 거잖아요." : "레오: 더 있어요. 줄마다 몇 개인지 세고, 줄을 세면 안 까먹어요."); };
    const kd = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 10, ArrowDown: -10 }[e.code], b = AU.Input.bindings || {}; if (d) { e.preventDefault(); e.stopPropagation(); add(d); } else if (e.code === "Space" || e.code === "Enter" || e.code === b.interact) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tell(); } };
    window.addEventListener("keydown", kd, true); P.cv.addEventListener("pointerdown", (e) => { const [x, y] = P.at(e); if (y < 262) return; if (Math.abs(x - 270) < 34) add(-1); else if (Math.abs(x - 450) < 34) add(1); else if (x > 550) tell(); }); const iv = setInterval(() => { if (!AU.UI.modal) end(false); }, 100); draw();
  };
  const ew = 1600, counting = () => on("sq_count"), empty = AU.MAPS[EMPTY] = {
    name: "비어 있는 창고", bg: "d_store", width: ew, safe: true, hidden: true, start: 200, platforms: [{ x: 0, y: 590, w: ew }], ropes: [], spawns: [], bgm: "hide_tunnel", portals: [{ x: 50, to: CITY, toX: DOOR - 160, label: "밖으로" }], get npcs() { return [{ id: "sd_leo", x: 640 }]; },
    get hint() { return "바닥의 먼지에 남은 자국을 살펴보세요"; },
    deco: (ctx, W, layer) => { if (layer !== "back") return; ctx.save(); ctx.strokeStyle = "rgba(60,42,22,.75)"; ctx.fillStyle = "rgba(110,86,54,.55)"; ctx.lineWidth = 2.5; for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) { const x = 760 + k * 44 - r * 14, y = 606 + r * 24; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y); ctx.lineTo(x + 28, y + 16); ctx.lineTo(x - 6, y + 16); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); },
    spots: [{ id: "bc_mark", img: "ob_none", x: 960, kind: "investigate", manual: true, verb: "세어 보기", label: "네모난 자국", portrait: "pt_leo", lines: ["비어 있는 상회 창고입니다. 바닥의 먼지 위에 네모난 자국들이 남아 있습니다.", L(LEO, "상자 자국이에요. 이건 제가 세는 게 아니라 손이 먼저 세요.")], onDone: () => CT.open(() => AU.UI.say(LEO, [L(LEO, "열두 개씩 세 줄. 서른여섯이에요. ...항구로는 늘 열두 개만 왔는데."), L(HERO, "세 번 치를 한꺼번에 실어 갔네요."), L(LEO, "그리고 여기요. 상자 옆에 사람 앉았던 자리가 둘 있어요. 저도 그렇게 앉아 봐서 알아요."), L(LEO, "무서웠을 거예요. 그래도 앉은 자리가 나란해요. 혼자는 아니었네요.")], { end: () => AU.G.completeSpot("bc_mark") })) }],
    area: { desc: "상자가 모두 나간 상회 창고입니다. 먼지 위에 자국만 남았습니다." }
  };
  SC.gate(empty.spots[0], () => step("sq_count") === 0);
  { const p0 = getter(city, "portals"), P = { x: DOOR - 90, to: EMPTY, toX: 200, label: "비어 있는 상회 창고" }; get(city, "portals", () => { const l = p0.call(city); return step("sq_count") === 0 ? l.concat([P]) : l; }); }
  const sub = (giver, id, q) => { AU.QUESTS[id] = Object.assign({ type: "sub", giver, stepwise: true, noWhere: true, reminder: ["..."] }, q); const n = AU.NPCS[giver]; n.quests = (n.quests || []).concat([id]); }, spots = (label, ...targets) => ({ kind: "investigate", targets, label });
  sub("sd_leo", "sq_count", { minLevel: 18, title: "상자 세는 아이", pre: ["q_v28"], area: EMPTY, desc: "항구의 레오가 파블로스의 수레를 타고 왔습니다. 비어 있는 상회 창고에서 상자가 몇 개나 나갔는지 함께 셉니다.",
    objectives: [spots("비어 있는 상회 창고에서 상자 자국 세기", "bc_mark")],
    done: [L(LEO, "서른여섯이요. 앉은 자리 둘. 꼭 적어 두세요."), "레오가 주인공의 손바닥에 손가락으로 숫자를 써 줍니다. 두 번 씁니다."], reward: { exp: 9000, silver: 120, items: [["potion", 5]] } });
  get(AU.QUESTS.sq_count, "offer", () => { const w = S_() && F_().choice_leo_words; return ["파블로스의 수레 뒤에서 낯익은 얼굴이 뛰어내립니다.", L(LEO, "저 왔어요! 형한테 허락받고요. ...세 번 물어봤는데 세 번째에 받았어요."), L(LEO, w === "together" ? "셀 게 있으면 부르라고 했잖아요. 안 부르셔서 그냥 왔어요." : w === "silent" ? "그날 상자 같이 세워 주셨죠. 오늘도 같이 세요. 이번엔 수를요." : "몰랐다고 해 주신 말, 오래 생각했어요. 그래서 이번엔 알고 돕고 싶어요."), L(LEO, "거리 끝에 빈 창고가 있대요. 상자 나간 자리는 바닥에 다 남거든요.")]; });
  AU.idlePhase("sd_leo", [["sq_count", ["수레가 떠나기 전까지 시장의 빵을 세어 보려고요. 벌써 쉰두 개요."]]]);

  /* ==================== 곁의 이야기: 우물 뚜껑 ==================== */
  /* 둥근 나무 뚜껑: 테두리 홈 → 손잡이 → 그림(우물마다 다름). n은 다 판 개수, 아직 안 판 것은 흐리게(guide) */
  const MOTIF = {
    nap: (c, r) => { const y = r * 0.14, R = r * 0.31; c.beginPath(); c.arc(0, y, R, 0.55, Math.PI * 2 - 0.95); c.arc(r * 0.13, y - r * 0.03, r * 0.235, Math.PI * 2 - 1.1, 0.75, true); c.closePath(); c.fill(); for (const [x, dy, q] of [[0.36, -0.12, 0.045], [0.46, 0.12, 0.032]]) { c.beginPath(); c.arc(r * x, y + r * dy, r * q, 0, 7); c.fill(); } },
    three: (c, r) => { for (const x of [-0.36, 0, 0.36]) { c.beginPath(); c.ellipse(r * x, r * 0.26, r * 0.17, r * 0.045, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(r * (x - 0.1), r * 0.25); c.quadraticCurveTo(r * (x - 0.09), r * 0.04, r * x, r * 0.03); c.quadraticCurveTo(r * (x + 0.09), r * 0.04, r * (x + 0.1), r * 0.25); c.closePath(); c.fill(); } },
    back: (c, r) => { c.beginPath(); c.arc(0, r * 0.14, r * 0.17, 0, 7); c.fill(); c.lineWidth = r * 0.06; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.25, r * 0.14 + Math.sin(a) * r * 0.25); c.lineTo(Math.cos(a) * r * 0.38, r * 0.14 + Math.sin(a) * r * 0.38); c.stroke(); } },
    four: (c, r) => { c.lineWidth = r * 0.075; for (let i = 0; i < 4; i++) { const x = r * (-0.3 + i * 0.2); c.beginPath(); c.moveTo(x - r * 0.05, r * 0.36); c.lineTo(x + r * 0.05, r * (0.12 - i * 0.05)); c.stroke(); } },
    achoo: (c, r) => { c.beginPath(); c.moveTo(-r * 0.4, r * 0.2); c.quadraticCurveTo(-r * 0.3, r * 0.02, -r * 0.2, r * 0.03); c.quadraticCurveTo(-r * 0.12, -r * 0.16, -r * 0.03, r * 0.03); c.quadraticCurveTo(r * 0.08, r * 0.05, r * 0.12, r * 0.12); c.quadraticCurveTo(r * 0.2, r * 0.12, r * 0.2, -r * 0.08); c.quadraticCurveTo(r * 0.3, -r * 0.16, r * 0.44, -r * 0.06); c.quadraticCurveTo(r * 0.42, r * 0.02, r * 0.29, r * 0.01); c.quadraticCurveTo(r * 0.3, r * 0.24, r * 0.1, r * 0.26); c.lineTo(-r * 0.34, r * 0.28); c.closePath(); c.fill(); c.lineWidth = r * 0.05; for (const x of [-0.32, -0.22, 0, 0.1]) { c.beginPath(); c.moveTo(r * x, r * 0.24); c.lineTo(r * x, r * 0.46); c.stroke(); } for (const [x, y] of [[0.55, -0.1], [0.62, 0.0], [0.53, 0.06]]) { c.beginPath(); c.arc(r * x, r * y, r * 0.028, 0, 7); c.fill(); } }
  };
  function lid(c, r, kind, n, guide) {
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.fillStyle = "#C99653"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.save(); c.clip(); for (let i = -2; i <= 2; i++) { c.fillStyle = i % 2 ? "#C08A4C" : "#CE9C5C"; c.fillRect((i - 0.5) * r * 0.42, -r, r * 0.42, r * 2); c.strokeStyle = "rgba(74,44,18,.55)"; c.lineWidth = Math.max(1, r * 0.025); c.beginPath(); c.moveTo((i - 0.5) * r * 0.42, -r); c.lineTo((i - 0.5) * r * 0.42, r); c.stroke(); } c.restore(); c.strokeStyle = "#4A2C12"; c.lineWidth = Math.max(2.5, r * 0.065); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
    const cut = (i, draw) => { if (i >= n && !guide) return; c.strokeStyle = c.fillStyle = i < n ? "#4A2A0E" : "rgba(58,32,8,.16)"; draw(); };
    cut(0, () => { c.lineWidth = r * 0.05; c.beginPath(); c.arc(0, 0, r * 0.83, 0, 7); c.stroke(); });
    cut(1, () => { for (const x of kind === "three" ? [-0.42, 0, 0.42] : [0]) { c.beginPath(); c.roundRect(r * (x - (kind === "three" ? 0.15 : 0.24)), -r * 0.52, r * (kind === "three" ? 0.3 : 0.48), r * 0.15, r * 0.075); c.fill(); } });
    cut(2, () => MOTIF[kind](c, r)); c.restore();
  }
  const CV = SC.carve = { on: false, n: 0, pos: 0, good: () => false };
  CV.open = function (kind, last, done) {
    if (CV.on) return; const cuts = ["테두리를 따라 빗물 홈이 한 바퀴 파입니다.", kind === "three" ? "손잡이 셋이 나란히 파입니다." : "손이 들어갈 만한 손잡이가 파입니다.", last], P = SC.panel("lidfix", "우물 뚜껑 짜기", 680, 280, "끌이 나뭇결 위를 오갑니다. 끌이 밝은 칸에 들어올 때 Space를 누르거나 화면을 누르면 한 군데씩 파입니다. 세 번이면 뚜껑이 됩니다."), c = P.c, x0 = 60, x1 = 620; let raf = 0, prev = performance.now(), d = 1, lock = false, zone = 0; const setZone = () => { zone = x0 + 70 + ((CV.n * 197) % (x1 - x0 - 140)); };
    Object.assign(CV, { on: true, n: 0, pos: x0 }); setZone(); CV.good = () => CV.on && !lock && Math.abs(CV.pos - zone) < 34;
    const end = (ok) => { if (!CV.on) return; CV.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const hit = () => { if (lock) return; if (Math.abs(CV.pos - zone) < 40) { CV.n++; sfx("hit"); P.say("서걱. " + cuts[CV.n - 1], true); if (CV.n >= cuts.length) { lock = true; setTimeout(() => end(true), 1300); } else setZone(); } else P.say("끌이 결을 벗어났습니다. 밝은 칸을 지날 때 누르세요."); };
    const loop = (now) => { if (!CV.on) return; if (!AU.UI.modal) return end(false); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (!lock) { CV.pos += d * 260 * dt; if (CV.pos > x1) { CV.pos = x1; d = -1; } if (CV.pos < x0) { CV.pos = x0; d = 1; } }
      c.clearRect(0, 0, 680, 280); c.save(); c.translate(340, 96); lid(c, 86, kind, CV.n, true); c.restore();
      c.fillStyle = "#A9834C"; c.fillRect(x0, 236, x1 - x0, 20); c.fillStyle = "#FFE9A0"; c.fillRect(zone - 34, 232, 68, 28); c.fillStyle = "#5C646B"; c.strokeStyle = "#22282C"; c.lineWidth = 3; c.beginPath(); c.moveTo(CV.pos, 250); c.lineTo(CV.pos - 10, 222); c.lineTo(CV.pos + 10, 222); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#7A4E26"; c.fillRect(CV.pos - 8, 196, 16, 26); c.strokeRect(CV.pos - 8, 196, 16, 26); raf = requestAnimationFrame(loop); };
    const kd = (e) => { const b = AU.Input.bindings || {}; if (e.code === "Space" || e.code === "Enter" || e.code === b.interact) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) hit(); } }; window.addEventListener("keydown", kd, true); P.cv.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(); }); raf = requestAnimationFrame(loop);
  };
  const lidSpot = (id, x, label, intro, kind, last, after) => { const sp = { id, img: "ob_none", x, kind: "investigate", manual: true, verb: "뚜껑 짜기", label, lines: intro, onDone: () => CV.open(kind, last, () => AU.UI.say(WL, after, { end: () => AU.G.completeSpot(id) })) }; SC.gate(sp, () => step("sq_names") === 0 && !got("sq_names", id)); city.spots.push(sp); return sp; };
  lidSpot("wn_nap", W3, "거리 끝의 우물", [L(WL, "여기는 그늘이 좋아서 다들 기대어 졸았지. 낮잠 자다 두레박을 놓친 사람이 한둘이 아니야.")], "nap", "뚜껑 한가운데에 초승달이 새겨집니다.", ["새 뚜껑을 덮자, 물을 긷던 사람이 손을 멈춥니다. 도적이던 사람입니다.", L(BAN, "가볍네. 한 손으로도 열리겠어. ...이제 여기서 물 길을 때 칼은 안 차고 올게.")]);
  lidSpot("wn_three", W2, "주택가의 우물", [L(WL, "옛날에 아이 셋이 이 우물에 모자를 빠뜨렸다더군. 서로 자기가 내려가겠다고 줄을 놓고 싸웠대."), L(MOTHER, "우리 애들 이야기예요?"), L(WL, "백 년 전 이야기라오. 그때도 아이 셋이 있었나 보지."), L(MOTHER, "...뚜껑은 무거운 걸로 해 주세요. 셋이 같이 들어야 열리게.")], "three", "손잡이 아래에 작은 모자 셋이 새겨집니다.", ["아이 셋이 달려와 뚜껑에 매달립니다. 하나로는 꿈쩍도 않더니, 셋이 함께 드니 조금 들립니다.", L(MOTHER, "딱 좋네요.")]);
  const CARVE = [["아침 해", "back", "뚜껑 한가운데에 아침 해가 새겨집니다.", "해로구먼. 아침에 제일 먼저 열고 싶겠어."], ["나란한 금 넷", "four", "뚜껑 한가운데에 나란한 금 넷이 새겨집니다.", "넷이라. 아래에서 숨 고르던 그거지? 뚜껑을 열기 전에 다들 한숨 돌리겠구먼."], ["재채기하는 낙타", "achoo", "뚜껑 한가운데에 재채기하는 낙타가 새겨집니다.", "낙타가... 재채기를 하는 건가? 허허. 나딤이 보면 뭐라 하겠어."]];
  { const sp = lidSpot("wn_new", W1, "바자르 어귀의 우물", [L(WL, "여기는 장사꾼들이 목만 축이고 지나가는 데라, 들려줄 이야기가 없네. 손님이 아무거나 하나 새겨 주오.")], "back", "", []); sp.onDone = () => AU.UI.say(HERO, [L(HERO, "(뚜껑에 무엇을 새길까?)")], { noCancel: true, choices: CARVE.map(([t, f, cut, say]) => ({ label: t, key: null, fn: () => { F_().choice_well_name = f; AU.G.log("선택 [우물 뚜껑]: " + t); AU.G.save("choice"); AU.UI.dialog = null; setTimeout(() => SC.when(() => CV.open(f, cut, () => AU.UI.say(WL, [L(WL, say), "새긴 그림은 우물 뚜껑에 그대로 남습니다."], { end: () => AU.G.completeSpot("wn_new") })), 50), 50); } })) }); }
  const night = AU.MAPS[NIGHT] = {
    name: "저녁의 우물가", bg: "tamaris_night", width: 2400, safe: true, hidden: true, start: 700, platforms: [{ x: 0, y: 590, w: 2400 }], ropes: [], spawns: [], portals: [{ x: 60, to: CITY, toX: 1700, label: "거리로" }], bgm: "valley",
    npcs: [{ id: "bk_kid", x: 850 }, { id: "bk_well", x: 960 }, { id: "tm_merva", x: 1080 }, { id: "bk_rashid", x: 1330 }, { id: "tm_mother", x: 1430 }, { id: "fl_kid", x: 1530 }, { id: "dt_adil", x: 1640 }, { id: "bk_nadim", x: 1740 }], get hint() { return "모닥불에 다가가세요"; }, glow: () => [{ x: 1205, y: 520, r: 320, a: 0.5, c: "255,170,80" }],
    deco: (ctx, W, layer) => { if (layer !== "back") return; const t = performance.now() / 1000; ctx.save(); ctx.translate(1205, 592); ctx.strokeStyle = "#4A2C12"; ctx.lineWidth = 12; ctx.lineCap = "round"; for (const [a, b] of [[-46, 40], [46, -40], [-20, 56]]) { ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(b, -24); ctx.stroke(); } const f = (w, h, s, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w, -8); ctx.quadraticCurveTo(-w * 1.1, -h * 0.5, Math.sin(t * 5 + s) * 12, -h * (0.9 + Math.sin(t * 8 + s) * 0.1)); ctx.quadraticCurveTo(w * 1.1, -h * 0.5, w, -8); ctx.closePath(); ctx.fill(); }; f(46, 128, 0, "rgba(232,96,28,.9)"); f(31, 92, 2, "rgba(255,170,50,.95)"); f(16, 54, 4, "rgba(255,240,170,.95)"); for (let i = 0; i < 12; i++) { const q = (t * 0.32 + i / 12) % 1; ctx.save(); ctx.globalAlpha = 1 - q; ctx.translate(Math.sin(i * 2.4 + t) * 60 * q, -60 - q * 250); ctx.rotate(i + t * 2); ctx.fillStyle = i % 2 ? "#3FA35B" : "#FFB24A"; ctx.fillRect(-7, -5, 14, 10); ctx.restore(); } ctx.restore(); },
    spots: [{ id: "wn_fire", img: "ob_none", x: 1205, kind: "investigate", verb: "바라보기", label: "모닥불", lines: ["저녁이 되자 사람들이 초록 계약서를 한 장씩 가져옵니다. 이백마흔 장이 모닥불 위에서 탑니다.", L(MERVA, "아이고, 따뜻하네. 처음으로 쓸모가 있구먼."), L(FLOWER, "아저씨, 재 위에 나중에 꽃이 피면요, 그건 산 꽃이죠?"), L(HERO, "...응. 제일 산 꽃이지.")] }],
    area: { desc: "우물 셋에 새 뚜껑을 덮은 날의 저녁입니다." }
  };
  SC.gate(night.spots[0], () => step("sq_names") === 1);
  onEnter(CITY, null, (W) => { if (step("sq_names") === 1 && !W.isBlocked() && !W.trans) W.travel(NIGHT, 700); }); SC.on(NIGHT, { enter() {}, tick(W) { if (step("sq_names") !== 1 && !W.isBlocked() && !W.trans) W.travel(CITY, 1640); } });
  sub("bk_well", "sq_names", { minLevel: 18, title: "우물 뚜껑", pre: ["q_v35"], area: CITY, desc: "상회가 못 박아 둔 뚜껑은 뽑다가 모두 갈라졌습니다. 우물 세 곳에 새 뚜껑을 짜 주세요.",
    objectives: [spots("우물 세 곳에 새 뚜껑 짜기", "wn_nap", "wn_three", "wn_new"), spots("저녁의 모닥불 곁으로 가기", "wn_fire")],
    offer: [L(WL, "우물은 살렸는데 덮을 게 없네. 상회가 박아 둔 뚜껑은 못을 뽑다가 다 갈라졌고. 밤마다 모래가 한 줌씩 들어가."), L(HERO, "뚜껑이면 제가 짤게요. 손잡이도 파 드릴까요?"), L(WL, "그래 주면 좋지. ...못은 박지 말고.")],
    done: [L(WL, "뚜껑이 있으니 모래가 안 들어. 내일부터는 애들도 긷겠구먼.")], reward: { exp: 14000, silver: 200, items: [["potion_big", 3]] } });
  { const h0 = getter(city, "hint"); get(city, "hint", () => { if (step("sq_names") === 0 && !here()) { const px = AU.World.player ? AU.World.player.x : 0, w = [["wn_nap", W3], ["wn_three", W2], ["wn_new", W1]].filter(([id]) => !got("sq_names", id)).sort((a, b) => Math.abs(a[1] - px) - Math.abs(b[1] - px))[0]; if (w) return (w[1] > px + 120 ? "▶ " : w[1] < px - 120 ? "◀ " : "") + "뚜껑을 짤 우물로 가세요"; } if (step("sq_count") === 0 && qs("q_v29") === "done" && step("q_v30") <= 0 && qs("q_v35") !== "active") { const px = AU.World.player ? AU.World.player.x : 0; return (px < DOOR - 200 ? "▶ " : "") + "거리 끝의 비어 있는 상회 창고로 가세요"; } return h0.call(city); }); }

  /* ==================== 퀘스트 ==================== */
  Object.assign(AU.ITEMS, {
    hat_ember: { name: "그을린 두건", type: "equip", slot: "hat", reqLv: 20, rarity: "rare", sell: 0, stats: { hp: 130, def: 18 }, look: { h: 20, s: 0.35, v: 0.45 }, desc: "불타는 서가를 지나온 두건입니다. 끝자락이 그을렸지만 불이 더는 옮겨붙지 않습니다." },
    neck_gear: { name: "수문장의 태엽", type: "equip", slot: "neck", reqLv: 21, rarity: "rare", sell: 0, stats: { atk: 15, crit: 5, hp: 110 }, look: { wear: "neck_drop" }, desc: "초록 수문장의 등에서 떨어진 작은 태엽입니다. 귀에 대면 물 흐르는 소리가 납니다." },
    top_return: { name: "북쪽으로 가는 겉옷", type: "equip", slot: "top", reqLv: 22, rarity: "rare", sell: 0, stats: { hp: 210, def: 25 }, look: { h: 205, s: 0.35, v: 0.5 }, desc: "우물가의 사람들이 돌아가며 한 땀씩 누빈 두꺼운 겉옷입니다. 북쪽 숲은 춥다고 합니다." }
  });
  const main = (o) => Object.assign({ type: "main", minLevel: 18, autoDone: true, stepwise: true, noWhere: true, giver: "d_branch", offer: ["..."], reminder: ["..."] }, o);
  Object.assign(AU.QUESTS, {
    q_v30: main({ title: "연기 속의 장부", pre: ["q_v29"], area: FIRE, next: "q_v31", desc: "이드라가 돔에서 장부를 태우고 있습니다. 레안드로가 실려 간 곳이 적힌 장부를 건져야 합니다. 서두르되, 도시에서 할 일이 있으면 먼저 하고 가도 됩니다.",
      objectives: [spots("거리 끝 초록 돔의 뒷문으로 가기", "dm_back"), spots("꼭대기의 북쪽 운송 장부 건지기", "dm_north")], reward: { exp: 12000, silver: 0, items: [["hat_ember", 1]] } }),
    q_v31: main({ title: "이드라의 방", pre: ["q_v30"], area: TOP, next: "q_v32", desc: "꼭대기 방에서 이드라가 차를 끓이고 있습니다. 묻고 싶은 것을 모두 물으세요.", objectives: [spots("이드라와 이야기하기", "id_talk")], reward: { exp: 8000, silver: 0, items: [["potion", 5]] } }),
    q_v32: main({ title: "초록 수문장", pre: ["q_v31"], area: GATE, next: "q_v33", desc: "태엽 병사가 도시의 수문을 모두 닫고 있습니다. 물이 차오르면 발판 위에서 싸우고, 숨이 모자라면 '버스트'를 쓰세요.",
      objectives: [{ kind: "kill", target: "green_guard", count: 1, label: "초록 수문장 쓰러뜨리기" }, spots("갈라진 바닥 살피기", "gg_floor")], reward: { exp: 20000, silver: 300, items: [["neck_gear", 1]] } }),
    q_v33: main({ title: "돔 아래의 돌", pre: ["q_v32"], area: STONE, next: "q_v34", desc: "갈라진 바닥 아래에 돔보다 훨씬 오래된 돌이 있습니다.", objectives: [spots("부서진 비석 조사하기", "st_stele")], reward: { exp: 8000, silver: 0, items: [] } }),
    q_v34: main({ title: "북쪽 장부", pre: ["q_v33"], area: ROOM, next: "q_v35", desc: "길드 지부에 이드라가 붙잡혀 있습니다. 반쯤 탄 운송 장부를 맞춰 읽으세요.", objectives: [spots("탄 조각 다섯을 맞춰 장부 읽기", "nl_book")], reward: { exp: 10000, silver: 0, items: [["potion", 5]] } }),
    q_v35: main({ title: "물의 주인", pre: ["q_v34"], area: CITY, desc: "도시 사람들이 우물가에 모였습니다. 이제 우물을 누가 맡을지 정합니다.", objectives: [spots("우물가에 모인 사람들과 이야기하기", "wo_meet")], reward: { exp: 20000, silver: 500, items: [["top_return", 1]] },
      after: ["11화 '초록 돔의 주인'과 함께 2막이 끝났습니다. 3막 북쪽 숲은 준비 중입니다."] })
  });
  AU.QUESTS.q_v29.next = undefined; delete AU.QUESTS.q_v29.after;
  AU.CHAPTERS.find((c) => c.act === 2 && c.ch === 4).ids.push("q_v30", "q_v31", "q_v32", "q_v33", "q_v34", "q_v35");
  AU.AREA_LINKS.push([CITY, FIRE], [FIRE, TOP], [TOP, GATE], [GATE, STONE], [STONE, ROOM], [CITY, EMPTY], [CITY, NIGHT]);
  onEnter(CITY, null, (() => { let wait = 0; return (W) => { if (qs("q_v29") === "done" && !rec("q_v30") && !W.isBlocked() && (wait += 0.1) > 1.2) { wait = 0; AU.G.startQuest("q_v30"); } }; })());
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("questStart", ({ id }) => { const h = WHERE.find((w) => w[0] === id); if (h) go(h[1], h[2]); if (id === "q_v35") { F_().water_back = true; go(CITY, BURST - 180); } }));
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === GATE ? { map: id, x: 170, text: "수문실에서 다시 일어났습니다." } : id === FIRE ? { map: id, x: 120, text: "뒷문 앞에서 다시 일어났습니다." } : old(id)); }
})();
