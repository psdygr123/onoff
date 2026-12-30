/* 12-27 2막 7화 '초록 창고'(2막 2장 뒤, q_v9~q_v13)
   증거가 모자라다·부러진 바퀴(q_v9: 바퀴살 깎기 → 결 맞추기 → 테 끼우기) → 창고 안으로(q_v10: 항아리 뒤에 숨어 세 곳 조사, 벽 너머 엿듣기)
   → 창고 감독 바산(q_v11: 굴러오는 항아리와 젖은 바닥) → 등을 돌린 거리(q_v12: 사람들에게 할 말 고르기) → 초록 계약서(q_v13: 이드라)
   장면 장치(AU.Scene)는 act1_bridge.js, 도시의 사람들은 act2_city.js. 대사 원본: 2막 문서 '2장 대사 초안' 7화
   8화부터는 아직 없음(q_v13 뒤에 갈 곳을 열지 않음) */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), SC = AU.Scene, CITY = "d_city", STORE = "d_store", HALL = "d_store_hall";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const SB = { name: "사바", portrait: "pt_saba" }, AD = { name: "아딜", portrait: "pt_adil" }, ID = { name: "이드라", portrait: "pt_idra" }, VA = { name: "바산", portrait: "pt_vasan" }, who = (name, pt) => ({ name, portrait: pt || "" });
  const KIND = who("다정한 목소리"), LOW = who("낮은 목소리"), GATE = who("문지기", "pt_tm_gate"), BREAD = who("빵을 든 아주머니", "pt_tm_bread"), MASON = who("물통을 멘 노인", "pt_tm_mason"), MAN = who("줄 선 남자", "pt_tm_man"), WOMAN = who("줄 선 여자", "pt_tm_woman");
  const S_ = () => AU.G && AU.G.S, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn });
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50);
  const pic = (ctx, k, x, y, h, rot) => { if (!AU.Img.has(k)) return; const im = AU.Img.get(k), w = h * im.naturalWidth / im.naturalHeight; ctx.save(); ctx.translate(x, y - h / 2); if (rot) ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };

  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  IMG("npc_idra", "char/npc_idra.webp"); IMG("pt_idra", "portrait/npc_idra.webp"); IMG("npc_vasan", "char/npc_vasan.webp"); IMG("pt_vasan", "portrait/npc_vasan.webp");
  IMG("d_store", "bg/d_store.webp"); IMG("ob_jar_a", "object/jar_a.webp"); IMG("ob_jar_b", "object/jar_b.webp");
  for (const n of ["", "_w1", "_w2", "_w3", "_w4", "_a1", "_a2"]) IMG("mon_store_guard" + n, "monster/store_guard" + n + ".webp");
  AU.NPCS.dt_idra = { name: "이드라", title: "녹스 상회 주인", sprite: "npc_idra", portrait: "pt_idra", idle: ["사흘 뒤예요. 늦지 않게 오세요.", "항아리야 다시 구우면 되니까요."] };

  /* ==================== 7-2. 바퀴살 고치기: 깎기 → 결 맞추기 → 테 끼우기. 실패는 없고, 어긋나면 그 자리에서 다시 ==================== */
  const WF = SC.wheel = { on: false, step: 0, cut: 1, ang: 0, hits: 0, pos: 0, msg: "", held: false, t: 0 };
  const TIP = ["① 깎기: Space를 누르고 있으면 살대가 깎입니다. 두 점선 사이까지 얇아지면 손을 떼세요.", "② 맞추기: 살대가 빙글 돌아갑니다. 나뭇결이 홈과 나란해질 때 Space를 누르세요.", "③ 테 끼우기: 망치가 쐐기 자리(초록 칸)를 지날 때 Space를 누르세요. 세 번 두드립니다."];
  const MARK = [0.5, 0.36], SLOT = -Math.PI / 2;
  const off = () => { const d = Math.atan2(Math.sin(WF.ang - SLOT), Math.cos(WF.ang - SLOT)); return Math.min(Math.abs(d), Math.PI - Math.abs(d)); };   // 살대는 위아래가 같으므로 반 바퀴마다 한 번씩 맞음
  const inWedge = () => WF.pos > 0.4 && WF.pos < 0.6;
  WF.good = () => (WF.step === 0 ? WF.cut <= MARK[0] : WF.step === 1 ? off() < 0.2 : inWedge());   // 지금 누르거나 떼면 되는 때인지
  WF.open = function (done, tx) {   // tx: 같은 창을 다른 일에 쓸 때의 문구(10화 도르래)
    tx = Object.assign({ title: "부러진 바퀴살", aria: "바퀴살 고치기", tip: TIP, part: "새 살대", thin: "너무 얇아졌습니다. 새 살대를 집어 듭니다.", hit: ["", "탕. 테가 조금 물립니다.", "탕. 살대가 단단히 섭니다.", "탕! 바퀴가 곧게 섰습니다."], miss: "망치가 빗나갔습니다. 초록 칸을 지날 때 두드리세요." }, tx || {});
    if (WF.on) return; Object.assign(WF, { on: true, step: 0, cut: 1, ang: 0.3, hits: 0, pos: 0, held: false, msg: "", t: 0 }); AU.UI.modal = true;
    const st = document.getElementById("stage") || document.body, box = document.createElement("div"); box.id = "wheelfix"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", tx.aria);
    box.style.cssText = "position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.55);touch-action:none";
    box.innerHTML = '<div style="background:#F7ECD2;border:3px solid #A9763C;border-radius:14px;padding:16px 20px;width:min(720px,92%);box-shadow:0 14px 40px rgba(0,0,0,.45);font-family:\'Noto Sans KR\',sans-serif;color:#3A2816"><div style="font-weight:800;font-size:20px;margin-bottom:6px">' + tx.title + '</div><canvas width="680" height="330" style="width:100%;display:block;border-radius:8px;background:#E7D3AC"></canvas><p class="wf-tip" style="margin:10px 0 2px;font-size:15px;line-height:1.5"></p><p class="wf-msg" style="margin:0;min-height:22px;font-size:15px;font-weight:700;color:#A2491F" aria-live="polite"></p></div>';
    st.appendChild(box); const cv = box.querySelector("canvas"), c = cv.getContext("2d"), tip = box.querySelector(".wf-tip"), msg = box.querySelector(".wf-msg"), sfx = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } };
    const say = (t, ok) => { WF.msg = t; msg.textContent = t; msg.style.color = ok ? "#2F7A3E" : "#A2491F"; }, set = (n) => { WF.step = n; tip.textContent = tx.tip[n]; say(""); }; set(0);
    let lastT = performance.now(), raf = 0, lock = 0;
    const end = (ok) => { if (!WF.on) return; WF.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); window.removeEventListener("keyup", ku, true); box.remove(); AU.UI.modal = false; if (ok) done(); };
    const down = () => {
      if (lock > WF.t || WF.held) return; WF.held = true;
      if (WF.step === 1) { if (WF.good()) { WF.ang = SLOT; sfx("hit"); say("결이 가려는 쪽으로 쏙 들어갑니다.", true); lock = WF.t + 0.9; setTimeout(() => { if (WF.on) set(2); }, 850); } else { sfx("hit"); say("결이 비스듬합니다. 억지로 넣지 말고 조금 기다리세요."); lock = WF.t + 0.5; } }
      else if (WF.step === 2) { sfx("hit"); if (WF.good()) { WF.hits++; say(tx.hit[WF.hits], true); lock = WF.t + 0.35; if (WF.hits >= 3) { lock = 1e9; setTimeout(() => end(true), 900); } } else { say(tx.miss); lock = WF.t + 0.35; } }
    };
    const upF = () => {
      if (!WF.held) return; WF.held = false; if (WF.step !== 0 || lock > WF.t) return;
      if (WF.cut < MARK[1]) { say(tx.thin); WF.cut = 1; } else if (WF.cut <= MARK[0]) { say("딱 맞습니다. 손끝에 걸리는 곳이 없습니다.", true); lock = WF.t + 0.9; setTimeout(() => { if (WF.on) set(1); }, 850); } else say("아직 두껍습니다. 조금 더 깎으세요.");
    };
    const isKey = (e) => e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact);
    const kd = (e) => { if (e.code === "Escape") return; if (isKey(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) down(); } }, ku = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); upF(); } };
    window.addEventListener("keydown", kd, true); window.addEventListener("keyup", ku, true); box.addEventListener("pointerdown", (e) => { e.preventDefault(); down(); }); box.addEventListener("pointerup", upF); box.addEventListener("pointercancel", upF); box.addEventListener("pointerleave", upF);
    const wood = (x, y, w, h) => { c.fillStyle = "#C08A4C"; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(96,58,24,.55)"; c.lineWidth = 1.5; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x, y + h * i / 5); c.quadraticCurveTo(x + w / 2, y + h * i / 5 + 3, x + w, y + h * i / 5); c.stroke(); } c.strokeStyle = "#5A3515"; c.lineWidth = 3; c.strokeRect(x, y, w, h); };
    const wheel = (X, Y, R, slot) => { c.lineWidth = 26; c.strokeStyle = "#5A3515"; c.beginPath(); c.arc(X, Y, R, 0, 7); c.stroke(); c.lineWidth = 19; c.strokeStyle = "#A8703A"; c.stroke(); for (let i = 0; i < 8; i++) { const a = SLOT + i * Math.PI / 4; if (i === 0 && slot) continue; c.save(); c.translate(X, Y); c.rotate(a); wood(18, -7, R - 30, 14); c.restore(); } c.fillStyle = "#8A5A2C"; c.strokeStyle = "#4A2B10"; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, 24, 0, 7); c.fill(); c.stroke(); };
    const loop = (now) => {
      if (!WF.on) return; if (!AU.UI.modal) { end(false); return; }   // 메뉴 키로 창이 닫히면 다음에 다시
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; WF.t += dt; c.clearRect(0, 0, 680, 330);
      if (WF.step === 0) {
        if (WF.held && lock <= WF.t) { WF.cut = Math.max(0.2, WF.cut - 0.2 * dt); if (Math.floor(WF.t * 4) !== Math.floor((WF.t - dt) * 4)) sfx("hit"); }
        const h = 150 * WF.cut; wood(70, 165 - h / 2, 540, h); c.setLineDash([10, 7]); c.lineWidth = 3; for (const [m, col] of [[MARK[0], "#2F7A3E"], [MARK[1], "#B8402A"]]) { c.strokeStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(50, 165 + s * 75 * m); c.lineTo(630, 165 + s * 75 * m); c.stroke(); } } c.setLineDash([]);
        if (WF.held) for (let i = 0; i < 9; i++) { const q = (WF.t * 1.8 + i / 9) % 1; c.strokeStyle = "rgba(208,158,96," + (1 - q) + ")"; c.lineWidth = 4; c.beginPath(); c.arc(120 + i * 55 + q * 14, 165 - h / 2 - q * 46, 8, 0, 4.4); c.stroke(); }
      } else if (WF.step === 1) {
        if (lock <= WF.t || WF.msg.indexOf("비스듬") >= 0) WF.ang += dt * 1.25; wheel(340, 165, 128, true); c.save(); c.translate(340, 165); c.rotate(SLOT); c.strokeStyle = "#2F7A3E"; c.lineWidth = 3; c.setLineDash([8, 6]); c.strokeRect(22, -9, 98, 18); c.setLineDash([]); c.restore();
        c.save(); c.translate(560, 165); c.rotate(WF.ang); wood(-62, -10, 124, 20); c.restore(); c.fillStyle = "#3A2816"; c.font = "700 15px 'Noto Sans KR', sans-serif"; c.textAlign = "center"; c.fillText(tx.part, 560, 262); if (WF.good()) { c.strokeStyle = "#2F7A3E"; c.lineWidth = 4; c.beginPath(); c.arc(560, 165, 76, 0, 7); c.stroke(); }
      } else {
        if (lock <= WF.t) WF.pos = (Math.sin(WF.t * 2.4) + 1) / 2; wheel(340, 135, 110, false); const x0 = 120, w = 440; c.fillStyle = "#CDB487"; c.fillRect(x0, 284, w, 22); c.fillStyle = "#6FB87A"; c.fillRect(x0 + w * 0.4, 284, w * 0.2, 22); c.strokeStyle = "#5A3515"; c.lineWidth = 3; c.strokeRect(x0, 284, w, 22); c.fillStyle = "#3A2816"; c.fillRect(x0 + w * WF.pos - 4, 276, 8, 38);
        for (let i = 0; i < 3; i++) { c.fillStyle = i < WF.hits ? "#2F7A3E" : "#CDB487"; c.strokeStyle = "#5A3515"; c.beginPath(); c.arc(590 + i * 28, 60, 9, 0, 7); c.fill(); c.stroke(); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); if (document.hidden) loop(performance.now());
  };

  /* ==================== 도시: 7화 동안의 자리 ==================== */
  const city = AU.MAPS[CITY], npcs0 = Object.getOwnPropertyDescriptor(city, "npcs").get, portals0 = Object.getOwnPropertyDescriptor(city, "portals").get, hint0 = Object.getOwnPropertyDescriptor(city, "hint").get, deco0 = city.deco;
  const CART = 2230, DOOR = 3850, BREADDOOR = 2343, nIdra = { id: "dt_idra", x: BREADDOOR + 420 };
  const crowd = () => qs("q_v12") === "active";
  get(city, "npcs", () => {
    let n = npcs0.call(city);
    if (crowd()) n = n.filter((v) => !["tm_mason", "tm_gate", "tm_bread", "tm_man", "tm_woman", "tm_mother", "d_branch"].includes(v.id)).concat([{ id: "tm_mason", x: DOOR - 150 }, { id: "tm_woman", x: DOOR - 310 }, { id: "tm_gate", x: DOOR - 460 }, { id: "tm_mother", x: DOOR - 620 }, { id: "tm_man", x: DOOR + 150 }]);
    if (step("q_v13") === 0) n = n.filter((v) => v.id !== "tm_bread").concat([{ id: "tm_bread", x: BREADDOOR }]);
    if (step("q_v13") === 1) n = n.filter((v) => v.id !== "tm_bread").concat([nIdra]);
    return n;
  });
  const P_STORE = { x: DOOR, to: STORE, toX: 160, label: "초록 창고(물수레를 타고)" };
  const P_HALL = { x: DOOR, to: HALL, toX: 300, label: "초록 창고 안쪽" };   // 귀환 주문서 등으로 싸움을 두고 나온 경우 돌아가는 길
  get(city, "portals", () => portals0.call(city).concat(qs("q_v10") === "active" ? [P_STORE] : qs("q_v11") === "active" ? [P_HALL] : []));
  get(city, "hint", () => { const s = step("q_v9"); return s === 0 || s === 2 ? "▶ 골목 어귀의 아딜에게 가세요" : s === 1 ? "▶ 아딜의 물수레를 살펴보세요" : qs("q_v11") === "active" ? "▶ 거리 끝 초록 창고로 돌아가세요" : crowd() ? "물통을 멘 노인에게 말을 걸어 보세요" : step("q_v13") === 0 ? "◀ 빵을 든 아주머니의 집으로 가세요" : hint0.call(city); });
  city.spots.push({ id: "wh_wheel", img: "ob_none", x: CART, kind: "investigate", manual: true, verb: "고치기", label: "부러진 바퀴", lines: ["살 하나가 부러져 바퀴가 주저앉아 있습니다. 옆에 새 살대로 쓸 나무가 놓여 있습니다."],
    onDone: () => WF.open(() => { AU.G.completeSpot("wh_wheel"); AU.G.toast("바퀴가 곧게 섰습니다.", "good"); }) });
  SC.gate(city.spots.find((s) => s.id === "wh_wheel"), () => step("q_v9") === 1);
  const drawCart = (ctx) => {   // 아딜의 물수레
    const fixed = got("q_v9", "wh_wheel"), y = 590, x = CART, tilt = fixed ? 0 : 0.09;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); pic(ctx, "ob_jar_a", -52, -58, 78); pic(ctx, "ob_jar_b", 12, -58, 82); pic(ctx, "ob_jar_a", 72, -58, 74);
    ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-104, -66); ctx.lineTo(112, -66); ctx.lineTo(112, -46); ctx.lineTo(-104, -46); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(112, -60); ctx.lineTo(188, -48); ctx.lineWidth = 9; ctx.strokeStyle = "#3E2410"; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = "#A8703A"; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(x + 4, y - 34); if (!fixed) ctx.scale(1, 0.94); ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke(); ctx.strokeStyle = "#A8703A"; ctx.lineWidth = 7; ctx.stroke();
    for (let i = 0; i < 8; i++) { if (!fixed && i === 6) continue; const a = i * Math.PI / 4; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.stroke(); ctx.strokeStyle = "#B57C42"; ctx.lineWidth = 3.5; ctx.stroke(); }
    ctx.fillStyle = "#6B4320"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  };
  city.deco = (ctx, W, layer) => {
    if (deco0) deco0(ctx, W, layer); if (layer !== "back") return;
    if (rec("q_v9") && !["active"].includes(qs("q_v10")) && !rec("q_v11")) drawCart(ctx);
    if (crowd()) {   // 창고 문 앞: 깨진 항아리와 스며드는 물
      ctx.save(); ctx.fillStyle = "rgba(96,70,46,.55)"; ctx.beginPath(); ctx.ellipse(DOOR, 596, 170, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(120,170,196,.45)"; ctx.beginPath(); ctx.ellipse(DOOR - 8, 595, 96, 7, 0, 0, 7); ctx.fill();
      for (const [dx, r, col] of [[-70, 0.3, "#B8683A"], [-22, -0.5, "#D9A860"], [34, 0.2, "#B8683A"], [80, -0.2, "#D9A860"], [118, 0.6, "#B8683A"]]) { ctx.save(); ctx.translate(DOOR + dx, 592); ctx.rotate(r); ctx.fillStyle = col; ctx.strokeStyle = "#4A2816"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-10, -20); ctx.lineTo(3, -12); ctx.lineTo(12, -24); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.restore();
    }
  };
  const cityScene = SC.list[CITY];
  SC.on(CITY, {
    enter(W) {
      if (cityScene.enter) cityScene.enter(W); if (step("q_v13") === 1) SC.place(nIdra, BREADDOOR + 420);
      const F = S_().flags; if (crowd() && !F.store_street) SC.when(() => { if (crowd()) AU.UI.say({ name: "창고 앞", portrait: "" }, ["아무도 소리를 지르지 않습니다. 사람들이 땅에 스며드는 물만 바라봅니다."], { end: () => { F.store_street = true; AU.G.save("story"); } }); }, 600);
    },
    tick(W) {
      if (cityScene.tick) cityScene.tick(W); if (step("q_v13") !== 1) return; SC.follow(nIdra, 120);
      const F = S_().flags; if (!F.idra_walk && !W.isBlocked()) { F.idra_walk = true; AU.UI.say({ name: "거리", portrait: "" }, ["사람들이 양옆으로 물러서고, 수수한 옷을 입은 사람이 걸어옵니다. 먼저 깨진 항아리 조각을 주워 올립니다."]); }
    }
  });

  /* ==================== 7-3·7-4. 창고 안으로(잠입) ==================== */
  const M = AU.MONSTERS;
  M.store_guard = Object.assign({}, M.hide_guard, { name: "상회 경비", lv: 16, hp: 480, atk: 52, patrolSpeed: 52, exp: 500, sprite: "mon_store_guard", walk: [1, 2, 3, 4].map((i) => "mon_store_guard_w" + i), walkIdle: "mon_store_guard", pWind: "mon_store_guard_a1", pLunge: "mon_store_guard_a2" });
  const SW = 3177, TRIO = ["st_ledger", "st_box", "st_pillar"];
  const store = AU.MAPS[STORE] = {
    name: "초록 창고", bg: "d_store", width: SW, safe: false, stealth: true, hidden: true, start: 160, platforms: [{ x: 0, y: 590, w: SW }], ropes: [], npcs: [], bgm: "hide_tunnel",
    stealthMission: { quest: "q_v10", flag: "store_clear", start: 160, notice: 0.35, sight: 170 }, hideCrate: "ob_jar_b", hideSpots: [{ x: 360 }, { x: 570 }, { x: 1000 }, { x: 1300 }, { x: 1660 }, { x: 1995 }, { x: 2200 }, { x: 2470 }, { x: 2880 }], blockers: [],
    portals: [{ x: 50, to: CITY, toX: DOOR - 120, label: "수레를 타고 밖으로" }],
    spawns: [{ type: "store_guard", x: 760, min: 470, max: 900 }, { type: "store_guard", x: 1450, min: 1130, max: 1580 }, { type: "store_guard", x: 1960, min: 1740, max: 2060 }, { type: "store_guard", x: 2560, min: 2280, max: 2640 }],
    deco: (ctx, W, layer) => { if (layer !== "back") return; if (AU.Img.has("ob_yard_ledger")) pic(ctx, "ob_yard_ledger", 705, 596, 92);
      ctx.save(); ctx.translate(1862, 474); ctx.fillStyle = "#7A4E26"; ctx.strokeStyle = "#331C0A"; ctx.lineWidth = 2.5; ctx.fillRect(-22, -24, 44, 24); ctx.strokeRect(-22, -24, 44, 24); ctx.fillStyle = "#946234"; ctx.beginPath(); ctx.moveTo(-24, -24); ctx.lineTo(-18, -44); ctx.lineTo(26, -44); ctx.lineTo(24, -24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#3FA35B"; ctx.beginPath(); ctx.arc(0, -13, 4.5, 0, 7); ctx.fill(); ctx.restore(); },
    spots: [
      { id: "st_ledger", img: "ob_none", x: 705, kind: "investigate", label: "물표 장부", lines: [
        "'세 아이네, 외상 백두 통.' 그 옆에 다른 글씨로 적혀 있습니다. '남편 내려보냄. 외상 지움.' 장마다 같은 줄이 있습니다.",
        L(HERO, "(내려보냄. 일하러 간 게 아니라... 물값으로 사람을 받았어.)")] },
      { id: "st_box", img: "ob_none", x: 1862, kind: "investigate", label: "돌아온 상자", get lines() { const op = S_() && S_().flags.choice_night_box === "open"; return [
        "첫날 밤의 그 작은 상자입니다. 밀랍은 이미 떼어졌고, 안에는 접힌 쪽지 하나뿐입니다." + (op ? " 그날 밤, 열려다가 파블로스의 떨리는 손 때문에 그만둔 상자입니다." : " 흔들었을 때 사각, 하고 스치던 것이 이 종이였습니다."),
        "'그릇은 옮겼다. 다음 물건은 항구를 거치지 말고 북쪽으로.' 아래에 물결무늬가 찍혀 있습니다.",
        L(HERO, "(그릇... 아지트의 기록에 적힌 '검은 그릇 계획'이다. 옮겼다면 아직 끝나지 않았다는 뜻이야. 내가 지킨 상자가 이걸 나른 거야.)")]; } },
      { id: "st_pillar", img: "ob_none", x: 2690, kind: "investigate", label: "기둥 아래의 표시", lines: [
        "기둥 밑동에 손톱만 한 세모가 셋 새겨져 있습니다. 셋 모두 안에 점이 있고, 꼬리는 하나같이 바닥을 가리킵니다.",
        L(HERO, "(셋 다 살아서 여기를 지났다. 그리고... 아래로.)"),
        L(HERO, "(누군가 따라올 거라고 믿고 남긴 표시다. 석 달 동안 아무도 오지 않았는데도.)")] },
      { id: "st_wall", img: "ob_none", x: 3080, kind: "investigate", label: "창고 끝의 벽",
        listen: { dur: 8, fragments: ["(벽 너머에서 두런거리는 소리가 난다.)", "...이번 달...", "...더는 어려워요.", "...위에서..."], tx: { start: "(벽에 몸을 붙이고 숨을 죽였다.)", tip: "Space를 누르고 있으면 벽 너머에 귀를 기울여요. 경비의 등불이 이쪽을 비추면(눈 표시가 빨개지면) 손을 떼고 숨으세요.", look: "경비의 등불이 다가온다! 손을 떼고 숨으세요", miss: "(등불이 스쳐 갔다! 얼른 숙였다. 다시 귀를 대 보자.)", who: "벽 너머" } },
        lines: [
          L(KIND, "이번 달 수는 맞추었어요. 더는 어려워요. 물은 재촉한다고 빨리 차지 않으니까요."),
          L(LOW, "늘려라. 위에서 서두르고 계신다."),
          L(HERO, "(이 말투. 골짜기 천막에서 들었다. 흰 로브의 남자다!)"),
          L(LOW, "쓸 만한 둘은 오늘 밤 상자들과 함께 실어 간다. 나머지 하나는 여기 둬라."),
          L(HERO, "(쓸 만한 둘? 무엇을 둘이라고 한 거지?)"),
          L(KIND, "사람들이 묻기 시작했어요. 포르투 노바에서 온 손님도 있고요."),
          L(LOW, "손님?"),
          "말소리가 뚝 끊깁니다. 같은 순간 손목의 고리가 불에 덴 듯 뜨거워집니다.",
          L(LOW, "...이 벽 뒤에 누가 있나."),
          L(HERO, "(소리도 안 냈는데 어떻게?!)")],
        onDone: () => { S_().flags.store_clear = true; AU.G.save("story"); } }],
    area: { desc: "녹스 상회의 물 창고입니다. 아딜의 물수레 항아리 뒤에 숨어 들어왔습니다. 경비에게 들키면 수레 옆에서 다시 시작합니다." }
  };
  const trio = () => TRIO.every((id) => got("q_v10", id));
  SC.gate(store.spots[3], trio);
  get(store, "hint", () => (qs("q_v10") !== "active" ? undefined : trio() ? "▶ 창고 끝의 벽으로 가세요" : "경비의 등 뒤로 지나가고, 빛나는 항아리 뒤에 숨으세요"));
  AU.AREA_LINKS.push([CITY, STORE]);
  SC.on(STORE, { enter() { const F = S_().flags; if (qs("q_v11") === "active") return go(HALL, 300); if (qs("q_v10") !== "active" || F.store_tip) return; F.store_tip = true; SC.when(() => AU.G.toast("빛나는 항아리 앞에서 Space를 누르면 숨을 수 있습니다. 세 곳을 모두 살펴보세요.", "info"), 900); } });

  /* ==================== 7-5. 창고 감독 바산 ==================== */
  const HW = 1279, wet = [];
  // 항아리가 깨짐: 물이 튀고, 항아리 그림에서 떼어 낸 조각이 흩어졌다가 번지는 물 위에 남음. 조각은 [항아리 그림 속 모양, 놓이는 자리 x·y, 기울기, 크기, 그늘(1이면 무늬 없는 안쪽 면)]
  const SHARDS = [[[[98, 152], [128, 138], [172, 146], [197, 168], [184, 207], [150, 199], [121, 214], [106, 186]], -30, 1, -0.24, 0.36, 0], [[[78, 92], [104, 84], [148, 90], [152, 122], [128, 128], [112, 146], [80, 130]], 27, -2, 0.5, 0.35, 0.22], [[[62, 222], [96, 230], [118, 214], [158, 232], [146, 268], [104, 279], [74, 262]], 2, 5, 0.12, 0.33, 1], [[[46, 164], [82, 150], [101, 170], [88, 206], [60, 204]], 55, 2, -0.7, 0.3, 0.1], [[[162, 98], [186, 112], [196, 150], [174, 146]], -60, 3, 1.2, 0.34, 0.35], [[[118, 222], [152, 216], [146, 252], [128, 246]], 40, 8, 2.1, 0.26, 1], [[[84, 100], [108, 96], [101, 124]], -8, -5, 0.8, 0.3, 0.15]];
  const splash = (W, x) => {
    W.floater(x, 520, "와장창!", "#BFE6F7"); wet.push({ x, t: 9, at: W.time, k: Math.random() < 0.5 ? -1 : 1 }); if (wet.length > 4) wet.shift(); const F = AU.MFX, r = (a, b) => a + Math.random() * (b - a); if (!F) return;
    for (let i = 0; i < 18; i++) F.bit(W, x + r(-14, 14), 572, { vx: r(-210, 210), vy: r(-400, -130), g: 1000, dur: r(0.45, 0.75), size: r(2.5, 6), shape: "drop", color: i % 3 ? "#8CC9E4" : "#E4F5FC" });
    for (let i = 0; i < 11; i++) F.bit(W, x + r(-16, 16), 566, { vx: r(-230, 230), vy: r(-360, -140), g: 1100, dur: r(0.45, 0.75), size: r(4, 10), shape: "rock", spin: r(-12, 12), color: ["#B8683A", "#8E4B28", "#D08A55"][i % 3] });
  };
  const poly = (ctx, P, dx, dy) => { ctx.beginPath(); for (const [x, y] of P) ctx.lineTo(x + dx, y + dy); ctx.closePath(); };
  const puddle = (ctx, v, now) => {
    const e0 = Math.min(1, Math.max(0, (now - (v.at || 0)) / 0.7)), e = 1 - Math.pow(1 - e0, 3), a = Math.min(1, v.t / 1.5), w = 84 * (0.3 + 0.7 * e); ctx.save(); ctx.translate(v.x, 597); ctx.globalAlpha = a;
    const blob = (k, oy) => { ctx.beginPath(); for (let i = 0; i <= 56; i++) { const t = i / 56 * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), q = 1 + 0.2 * Math.sin(c * 5 + v.x) + 0.1 * Math.sin(c * 11 + v.x * 1.7 + (n > 0 ? 2 : 0)); ctx.lineTo(Math.sign(c) * Math.pow(Math.abs(c), 0.8) * w * k * (1 + 0.05 * Math.sin(n * 3 + v.x)), Math.sign(n) * Math.pow(Math.abs(n), 0.8) * 10 * k * q * (0.5 + 0.5 * e) + oy); } ctx.closePath(); };
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 1.05); g.addColorStop(0, "rgba(72,132,164,.62)"); g.addColorStop(0.7, "rgba(104,170,200,.5)"); g.addColorStop(1, "rgba(150,206,228,.42)"); blob(1.03, 2); ctx.fillStyle = "rgba(38,26,18,.3)"; ctx.fill(); blob(1, 0); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(206,236,247,.55)"; ctx.lineWidth = 1.4; ctx.stroke();
    for (const [x, y, rx, ry] of [[1.2, 3, 7, 2.2], [1.36, -1, 3.5, 1.3], [-1.18, 4, 5.5, 1.9], [-1.32, 0, 3, 1.1]]) { ctx.beginPath(); ctx.ellipse(x * w * v.k, y, rx * e, ry * e, 0, 0, 7); ctx.fillStyle = "rgba(112,176,204,.6)"; ctx.fill(); ctx.stroke(); }   // 옆으로 튄 물방울
    ctx.save(); blob(0.97, 0); ctx.clip(); ctx.strokeStyle = "rgba(238,250,255,.6)"; ctx.lineCap = "round"; for (const [x, y, l, lw] of [[-0.5, -4.5, 0.34, 2.2], [0.2, -6, 0.22, 1.5], [0.38, 3.5, 0.3, 1.8], [-0.2, 5, 0.2, 1.3]]) { const sh = Math.sin(now * 1.6 + x * 9) * 2; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x * w + sh, y); ctx.quadraticCurveTo(x * w + l * w * 0.5, y - 1.8, x * w + l * w + sh, y + 0.4); ctx.stroke(); } ctx.restore();
    const im = AU.Img.has("ob_jar_a") ? AU.Img.get("ob_jar_a") : null, fly = Math.min(1, e0 * 2.4);
    for (const [P, dx, dy, rot, sc, sh] of SHARDS) {   // 두께가 보이는 조각: 아래에 어두운 단면을 깔고 위에 항아리 무늬를 붙임
      const cx = P.reduce((n, p) => n + p[0], 0) / P.length, cy = P.reduce((n, p) => n + p[1], 0) / P.length, Q = P.map(([x, y]) => [x - cx, y - cy]);
      ctx.save(); ctx.translate(dx * v.k * (0.25 + 0.75 * fly), dy - 4 - Math.sin(fly * Math.PI) * (16 + Math.abs(dy) * 3)); ctx.scale(1, 0.66); ctx.rotate(rot * v.k + (1 - fly) * 3); ctx.scale(sc * v.k, sc); ctx.lineJoin = "round";
      const c = Math.cos(rot * v.k), s = Math.sin(rot * v.k), th = 15, ox = s * th * v.k, oy = c * th; ctx.fillStyle = "rgba(20,12,8,.32)"; poly(ctx, Q, ox * 1.7, oy * 1.7); ctx.fill();
      for (let n = 4; n > 0; n--) { poly(ctx, Q, ox * n / 4, oy * n / 4); ctx.fillStyle = n === 4 ? "#6E351B" : "#9A5630"; ctx.fill(); if (n === 4) { ctx.strokeStyle = "#3F2012"; ctx.lineWidth = 5; ctx.stroke(); } }
      poly(ctx, Q, 0, 0); if (sh === 1) { ctx.fillStyle = "#8A4A2A"; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = "rgba(48,22,10,.35)"; poly(ctx, Q, -10, -14); ctx.fill(); ctx.restore(); poly(ctx, Q, 0, 0); } else if (im) { ctx.save(); ctx.clip(); ctx.drawImage(im, -cx, -cy, 212, 300); ctx.fillStyle = `rgba(70,28,10,${sh})`; ctx.fill(); ctx.restore(); } else { ctx.fillStyle = "#B8683A"; ctx.fill(); } ctx.strokeStyle = "#4A2816"; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  };
  for (const n of ["t1", "t2", "a1", "a2"]) IMG("npc_vasan_" + n, "monster/vasan_" + n + ".webp"); const STAFF = ["npc_vasan_a1", "npc_vasan_a2"];   // 항아리를 치켜듦·던진 순간·지팡이를 치켜듦·내려친 순간
  M.vasan = { name: "창고 감독 바산", lv: 17, hp: 3400, atk: 64, cd: 2.2, cdRage: 1.5, patterns: ["lunge", "wave", "slam", "wave"], ragePatterns: ["chain", "wave"], slamR: 190, speed: 95, chase: 1300, chargeT: 0.42, w: 70, h: 172, exp: 5000, silver: [120, 160], silverRate: 1, drops: [["potion", 1, 2, 3]], color: "#7A4A2A", boss: true, motion: "swing", sprite: "npc_vasan", sw: 72, walkRefW: 137, lift: "ob_jar_a", tall: true, pPat: { wave: ["npc_vasan_t1", "npc_vasan_t2"], slam: STAFF, lunge: STAFF, chain: STAFF }, ring: "#E9C38A",
    projDraw: (ctx, q) => { ctx.save(); ctx.translate(q.x + q.dir * 34 * Math.max(0, 1 - q.t / 0.38), q.y - 32 - 172 * Math.max(0, 1 - Math.pow(q.t / 0.38, 2)) - Math.abs(Math.sin(Math.max(0, q.t - 0.38) * 8)) * 12 * Math.max(0.2, 1.1 - q.t)); ctx.rotate(q.dir * q.t * 7.5);   // 머리 위에서 던져 바닥에 튕기며 굴러옴
      const k = "ob_jar_a"; if (AU.Img.has(k)) { const im = AU.Img.get(k), h = 74, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h / 2, w, h); } else { ctx.fillStyle = "#B8683A"; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fill(); } ctx.restore(); },
    projEnd: (W, q) => splash(W, Math.max(60, Math.min(HW - 60, q.x))) };
  const hall = AU.MAPS[HALL] = {
    name: "초록 창고 안쪽", bg: "d_store", width: HW, safe: false, hidden: true, start: 300, platforms: [{ x: 0, y: 590, w: HW }], ropes: [], npcs: [], spawns: [], portals: [], bgm: "boss",
    boss: { type: "vasan", x: 940, quest: "q_v11" },
    slipAt: (p) => (p.onGround && wet.some((v) => Math.abs(v.x - p.x) < 78) ? 0.16 : 1),   // 젖은 바닥: 천천히 서고 천천히 멈춤
    deco: (ctx, W, layer) => { if (layer === "back") for (const v of wet) puddle(ctx, v, W.time); },
    spots: [{ id: "hl_door", img: "ob_none", x: 640, kind: "investigate", label: "창고 문", lines: [], needFlag: "never" }],
    area: { desc: "물항아리가 가득 쌓인 창고 안쪽입니다. 문밖에는 물을 받으려는 사람들이 줄을 서 있습니다." }
  };
  get(hall, "hint", () => (step("q_v11") === 0 ? "굴러오는 항아리는 뛰어넘고, 젖은 바닥에서는 천천히 멈추세요" : undefined));
  AU.AREA_LINKS.push([STORE, HALL]);
  let talking = false;
  SC.on(HALL, {
    enter() {
      wet.length = 0; talking = false; const F = S_().flags; if (step("q_v11") !== 0 || F.vasan_met) return;
      SC.when(() => AU.UI.say(VA, [L(VA, "벽 뒤에 쥐가 있다더니."), L(VA, "물도둑이네."), L(HERO, "사람을 어디로 내려보냈어요?"), L(VA, "궁금하면 이기고 물어봐. 지면 직접 보게 될 거고.")], { end: () => { F.vasan_met = true; AU.G.save("story"); } }), 300);
    },
    tick(W) {
      if (!W.isBlocked()) { for (const v of wet) v.t -= 0.1; while (wet.length && wet[0].t <= 0) wet.shift(); }
      if (step("q_v11") !== 1 || talking || W.isBlocked()) return; talking = true;
      SC.when(() => AU.UI.say(VA, [
        L(VA, "...강하네. 그럼 더 좋지."),
        "바산이 웃으며 창고 문의 빗장을 발로 차서 엽니다. 밖에는 물을 받으려는 사람들이 길게 서 있습니다.",
        L(VA, "여러분! 길드 사람이 우리 물항아리를 깨부수고 있어!"),
        L(HERO, "(깨진 항아리. 흘러내리는 물. 그 한가운데 칼을 들고 선 사람은... 나뿐이다.)")], { end: () => AU.G.completeSpot("hl_door") }), 900);
    }
  });
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === HALL ? { map: HALL, x: 200, text: "창고 계단 밑에서 다시 일어났습니다." } : id === STORE ? { map: STORE, x: 160, text: "수레 옆에서 다시 일어났습니다." } : old(id)); }

  /* ---------- 아이템 ---------- */
  Object.assign(AU.ITEMS, {
    neck_spoke: { name: "바퀴살 목걸이", type: "equip", slot: "neck", reqLv: 16, rarity: "rare", sell: 0, stats: { atk: 10, crit: 4, hp: 70 }, look: { wear: "neck_drop" }, desc: "아딜이 부러진 바퀴살을 깎아 만든 목걸이입니다. 나뭇결이 한 방향으로 곧게 흐릅니다." },
    green_contract: { name: "초록 계약서", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "초록 밀랍이 찍힌 녹스 상회의 호위 계약서입니다. 사흘 뒤 해 뜰 때, 상회 뒤뜰이라고 적혀 있습니다. 일을 마치는 날은 어디에도 적혀 있지 않습니다." }
  });

  /* ==================== 퀘스트 ==================== */
  const main = (o) => Object.assign({ type: "main", minLevel: 15, autoDone: true, stepwise: true }, o);
  Object.assign(AU.QUESTS, {
    q_v9: main({
      title: "증거가 모자라다", giver: "d_branch", pre: ["q_v8"], area: CITY, next: "q_v10",
      desc: "상회 창고에 있다는 물표 장부를 찾아야 합니다. 창고에 드나드는 것은 물수레뿐입니다. 아딜을 찾아가세요.",
      objectives: [
        { kind: "talk", target: "dt_adil", label: "물수레를 가진 아딜과 이야기하기", lines: [L(AD, "창고에 들어가는 건 물수레뿐이에요. 그리고 제 물수레는... 보시다시피 어제 돌아가셨어요."), L(HERO, "바퀴살 하나가 부러졌네요. 제가 볼게요.")] },
        { kind: "investigate", targets: ["wh_wheel"], label: "부러진 바퀴 고치기" },
        { kind: "talk", target: "dt_adil", after: true, label: "아딜에게 바퀴 보여 주기", lines: [
          L(AD, "억지로 두드려 넣을 줄 알았는데요."),
          L(HERO, "억지로 맞춘 나무는 비 한 번이면 돌아온대요. 결이 가려는 쪽을 먼저 봐야 한다고."),
          L(AD, "누가요?"),
          L(HERO, "...아버지가요. 목수셨어요."),
          "아딜이 처음으로 농담을 하지 않습니다.",
          L(AD, "제 형 이름은 나딤이에요. 이 년 전에 그 공고를 떼어 갔죠. 그래서 밤마다 우물에 귀를 대요. 곡괭이 소리가 나면, 아직 누군가는 살아 있는 거니까."),
          L(HERO, "같이 찾아요."),
          "아딜이 부러진 바퀴살 조각을 주워 끈에 꿰어 건넵니다.",
          L(AD, "항아리 뒤에 한 사람 들어갈 자리가 있어요. 숨은 참아도 재채기는 참지 마세요. 참으면 더 크게 나와요.")] }],
      offer: [
        L(HERO, "도적은 상회가 부리는 사람들이에요. 우물도 마른 게 아니라 잠긴 거고요. 이걸 도시 사람들에게 알리면..."),
        L(SB, "반나절이면 지부에 돌이 날아올 거요."),
        L(HERO, "사실인데도요?"),
        L(SB, "사실이니까. 우리가 물을 대 줄 수 있소? 이 사람들은 내일도 마셔야 하오."),
        L(SB, "...물표 장부라는 것이 있소. 누구에게 물을 끊고 누구에게 주었는지 매일 적는 장부요. 상회 창고에 두지."),
        L(HERO, "본 적이 있으세요?"),
        L(SB, "...한 번. 도장을 찍으러 갔을 때."),
        L(HERO, "(무슨 도장이었는지는 말해 주지 않았다.)")],
      reminder: ["창고에 드나드는 것은 물수레뿐이오. 물장수에게 물어보시오."],
      reward: { exp: 7000, silver: 100, items: [["neck_spoke", 1]] }
    }),
    q_v10: main({
      title: "창고 안으로", giver: "dt_adil", pre: ["q_v9"], area: STORE, noWhere: true, next: "q_v11",
      desc: "항아리 뒤에 숨어 창고 안 세 곳을 살핍니다. 경비에게 들키면 수레 옆에서 다시 시작합니다.",
      objectives: [{ kind: "investigate", targets: TRIO, label: "창고 안 세 곳 살피기" }, { kind: "investigate", targets: ["st_wall"], label: "벽 너머 엿듣기" }],
      offer: [L(AD, "수레가 창고에 닿으면 제가 항아리를 두 번 두드릴게요.")], reminder: ["재채기는 참지 마세요."],
      reward: { exp: 12000, silver: 150, items: [["potion", 3]] }
    }),
    q_v11: main({
      title: "창고 감독 바산", giver: "dt_adil", pre: ["q_v10"], area: HALL, noWhere: true, next: "q_v12",
      desc: "창고 감독 바산이 길을 막았습니다. 굴러오는 항아리를 뛰어넘고, 젖은 바닥을 조심하세요.",
      objectives: [{ kind: "kill", target: "vasan", count: 1, label: "바산과 싸우기" }, { kind: "investigate", targets: ["hl_door"], label: "바산의 말 듣기" }],
      offer: [L(VA, "물도둑이네.")], reminder: ["..."],
      reward: { exp: 14000, silver: 300, items: [["potion", 5]] }
    }),
    q_v12: main({
      title: "등을 돌린 거리", giver: "d_branch", pre: ["q_v11"], area: CITY, next: "q_v13",
      desc: "창고 앞에 모인 사람들이 쏟아진 물을 바라보고 있습니다.",
      objectives: [{ kind: "choice", id: "street_words", target: "tm_mason", label: "사람들에게 말하기" }],
      offer: ["사람들이 바라봅니다."], reminder: ["..."],
      choice: { prompt: [L(MASON, "...오늘 우리 골목 몫이었네."), L(HERO, "(사람들에게 무슨 말을 할까?)")], options: [
        { label: "본 것을 말한다.", flag: "truth", reply: [L(HERO, "우물은 마른 게 아니에요. 이 아래에 사람들이 갇혀 있어요!"), L(GATE, "갇혀 있다고? 매달 편지가 오는데 무슨 소리야."), "사람들 끝에서 세 아이의 어머니가 고개를 들었다가, 다시 숙입니다."] },
        { label: "물을 사과한다.", flag: "sorry", reply: [L(HERO, "쏟은 물은... 제 잘못이에요. 죄송합니다."), L(MASON, "사과는 받겠네. ...물은 못 받지만.")] },
        { label: "아무 말도 하지 않는다.", flag: "silent", reply: [L(HERO, "(지금은 무슨 말을 해도 변명이 된다.)"), L(WOMAN, "말이 없네. 말이 없으면 맞는 거지 뭐.")] }] },
      reward: { exp: 2000, silver: 0, items: [] }
    }),
    q_v13: main({
      title: "초록 계약서", giver: "d_branch", pre: ["q_v12"], area: CITY,
      desc: "빵을 든 아주머니가 자기 집 문 앞에 서 있습니다.",
      objectives: [
        { kind: "talk", target: "tm_bread", label: "빵을 든 아주머니에게 가기", lines: [L(HERO, "아주머니, 저는..."), L(BREAD, "...빵은 괜히 줬네."), "문이 닫힙니다. 거리의 문이 차례로 닫힙니다."] },
        { kind: "talk", target: "dt_idra", after: true, label: "다가온 사람과 이야기하기", lines: [
          L(ID, "다치신 분은 없지요? 다행이에요. 항아리야 다시 구우면 되니까요."),
          L(HERO, "(이 목소리. 벽 너머의 다정한 목소리다.)"),
          L(ID, "오늘 못 받으신 물은 상회가 다시 드릴게요. 두 통씩이요. 그러니 이 분을 너무 미워하지 마세요."),
          L(MAN, "역시 이드라 님이야..."),
          L(ID, "(목소리를 낮춰) 쏟은 물이 마흔 통. 은화로는 갚기 어려우실 거예요. 마침 호위가 부족해요."),
          "초록 밀랍이 찍힌 계약서를 내밉니다. 건네는 손이 잠깐, 주인공의 손목 앞에서 멈춥니다.",
          L(ID, "...흔하지 않은 흉터네요. 늦지 않게 오세요. 사흘 뒤, 해 뜰 때, 상회 뒤뜰이에요."),
          L(HERO, "(아래에 무엇이 있는지 내가 안다는 것도 알고 있다. 그런데도 내려오라고 한다.)"),
          L(HERO, "(내려간 사람은 있어도 올라온 사람은 없는 곳. ...그래도 그 세모 셋에는 점이 있었어.)"),
          "계약서를 받아 듭니다."] }],
      offer: ["거리가 조용합니다."], reminder: ["..."],
      reward: { exp: 8000, silver: 0, items: [["green_contract", 1]] },
      after: ["7화 '초록 창고'가 끝났습니다. 사흘 뒤의 이야기는 준비 중입니다."]
    })
  });
  AU.QUESTS.q_v8.after = ["6화 '물장수의 귀'가 끝났습니다. 타마리스의 사바에게 돌아가면 이야기가 이어집니다."];
  AU.NPCS.d_branch.quests.push("q_v9");
  AU.CHAPTERS.find((c) => c.ids && c.ids.includes("q_v8")).ids.push("q_v9", "q_v10", "q_v11", "q_v12", "q_v13");
  AU.idlePhase("tm_bread", [["q_v12", ["..."]]]);
  AU.idlePhase("tm_mason", [["q_v12", ["...자네를 믿고 싶네. 하지만 내일도 물은 마셔야 하네."]]]);
  AU.idlePhase("tm_gate", [["q_v12", ["성문은 열어 두겠소. 나가는 쪽으로."]]]);
  AU.idlePhase("tm_youth", [["q_v12", ["...길드 사람하고 말하면 물표를 못 받는대요."]], [(S) => S.flags.choice_job_notice === "tear", ["공고가 없어졌네요. 상회가 내일 또 붙이겠죠, 뭐."]], ["q_v7", ["호위 일이요? 저도 다음엔 가 볼까 해요. 두 배잖아요."]]]);   // 뒤의 두 줄은 act2_city.js와 같음(다시 정하면 앞의 것이 사라지므로 함께 적음)
  AU.idlePhase("dt_adil", [["q_v13", ["거리에선 저 모르는 척하세요. 그래야 귀가 멀쩡하죠.", "...사흘 뒤라고요? 그 안에 신발 끈이나 단단히 매 두세요."]], ["q_v8", ["조용히, 조용히. 여긴 귀가 많아요. 제 귀 말고도요.", "그 표시, 진짜 찾았어요? ...그럼 살아 있을 수도 있겠네요."]]]);
  AU.idlePhase("d_branch", [["q_v13", ["돌은 아직 안 날아왔소. 대신 아무도 이 문 앞을 지나지 않소.", "계약서라... 나도 한 장 본 적이 있소."]], ["q_v8", ["창고에 드나드는 것은 물수레뿐이오. 물장수에게 물어보시오."]]]);
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("questStart", ({ id }) => {
    if (id === "q_v10") go(STORE, 160);
    if (id === "q_v11") go(HALL, 300);
    if (id === "q_v12") go(CITY, DOOR + 20);
  }));
})();
