/* 12-28 2막 10화 '갈라진 바자르'(2막 4장, q_v25~q_v29)
   물이 끊긴 아침(q_v25: 둘로 갈라진 사람들) → 사바의 고백(q_v26) → 우물 세 곳(q_v27: 도르래 / 두레박 / 돌 테)
   → 우물을 지키는 밤(q_v28: 세 번 몰려오는 도적) → 장부를 펴는 아침(q_v29: 장부 앞에 나온 사람들, 내려가는 초록 깃발)
   장면 장치(AU.Scene)는 act1_bridge.js. 대사 원본: 2막 문서 '4장 대사 초안' 10화 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), SC = AU.Scene, CITY = "d_city", ROOM = "d_room", GUARD = "d_wellnight";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const who = (name, pt) => ({ name, portrait: pt || AU.FACES[name] || "" }), SB = who("사바", "pt_saba"), AD = who("아딜", "pt_adil"), DM = who("다몬", "pt_damon"), VA = who("바산", "pt_vasan"), WL = who("우물장이"), RS = who("라시드"), ND = who("나딤"), KID = who("셈이 빠른 아이"), KAL = who("칼림", "pt_tm_youth"), MERVA = who("메르바 할머니"), FLOWER = who("꽃 파는 아이"), CLERK = who("상회 사람", "pt_tm_clerk"), MOTHER = who("세 아이의 어머니", "pt_tm_mother"), WOMAN = who("줄 선 여자", "pt_tm_woman"), MAN = who("줄 선 남자", "pt_tm_man"), MASON = who("물통을 멘 노인", "pt_tm_mason"), BREAD = who("빵을 든 아주머니", "pt_tm_bread"), BAN = { name: "모래 도적", get portrait() { return AU.NPCS.gd_thief.sprite === "npc_bandit" ? "pt_npc_bandit" : ""; } }, BOSS = who("도적 두목");
  const S_ = () => AU.G && AU.G.S, F_ = () => S_().flags, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn }), getter = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? d.get : () => (d ? d.value : undefined); };
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50), sfx = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } };
  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  for (const n of ["merva", "bandit", "bandit_boss"]) IMG("npc_" + n, "char/npc_" + n + ".webp"); for (const n of ["well_open", "dry_fountain", "dry_channel", "dry_channel_b", "dry_channel_c"]) IMG("ob_" + n, "object/" + n + ".webp"); IMG("ob_bandit_sword", "object/bandit_sword.webp"); IMG("npc_bandit_sword", "monster/w2_raider.webp");
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: AU.FACES[name] || "", idle }, more || {}); };
  N("tm_merva", "메르바 할머니", "항아리 할머니", "npc_merva", ["비켜요, 항아리 떨어져요!"]);
  N("gd_thief", "모래 도적", "도적이던 사람", "npc_bandit", ["어머니한테 물 한 통만 갖다 드리고 올게."], { portrait: "pt_npc_bandit" }); N("gd_boss", "도적 두목", "도적 두목", "npc_bandit_boss", ["돌은 내일 쌓지. 오늘은 물맛이 좋아서."], { scale: 1.1 });
  get(AU.NPCS.gd_thief, "sprite", () => qs("q_v28") === "active" && step("q_v28") === 0 && !SC.guard.dropped ? "npc_bandit_sword" : "npc_bandit");   // 칼을 떨어뜨리기 전까지만 칼을 듦

  /* ==================== 도시: 10화 동안의 자리 ==================== */
  const W1 = 1040, W2 = 2760, W3 = 3560, BURST = 2040, FOUNT = 1844, BREADDOOR = 2343;
  const TEN = ["q_v25", "q_v26", "q_v27", "q_v28", "q_v29"], on10 = () => TEN.find((id) => qs(id) === "active"), begun = () => !!rec("q_v25"), done10 = () => qs("q_v29") === "done";
  const at = (o) => Object.keys(o).map((id) => ({ id, x: o[id] })), kalimHere = () => F_().choice_kalim === "read";
  const CROWD = { tm_gate: 560, tm_bread: 900, tm_man: 1420, tm_woman: 1540, tm_mason: 1660, tm_clerk: 1960, tm_mother: 2180, bk_rashid: 2300, bk_nadim: 2420, dt_adil: 2540, bk_well: 2680, es_damon: 2990 };
  const people = () => {
    const q = on10(); if (q === "q_v25") return at(CROWD);
    if (q === "q_v26") return at({ tm_gate: 560, tm_bread: 900, tm_man: 1420, tm_woman: 1540, tm_mason: 1660, tm_mother: 2180, bk_rashid: 2300, bk_nadim: 2420, dt_adil: 2540, bk_well: 2680, es_damon: 2880 });
    if (q === "q_v27") { const s = step(q), l = { tm_gate: 560, tm_bread: 2343, bk_rashid: 2190, tm_mother: s === 1 ? W2 + 230 : 2060 };
      if (s === 0) Object.assign(l, { d_branch: W1 - 150, dt_adil: W1 + 150, bk_well: W1 + 270, bk_nadim: W1 + 390, tm_man: 1560, tm_woman: 1680, tm_mason: 1800, es_damon: 2990 });
      else if (s === 1) Object.assign(l, { d_branch: W2 - 260, dt_adil: W2 - 140, bk_well: W2 + 340, bk_nadim: W1 + 120, tm_man: 1560, tm_woman: 1680, tm_mason: 1800, es_damon: 3260 }, qs("sq_jar") === "done" ? { tm_merva: W2 + 130 } : {}, kalimHere() ? { kalim: W2 + 450 } : {});
      else Object.assign(l, { bk_nadim: W2 - 120, d_branch: W3 - 470, dt_adil: W3 - 350, tm_mason: W3 - 130, tm_woman: W3 + 130, tm_man: W3 + 240, es_damon: W3 + 370, bk_well: W3 - 240 }, kalimHere() ? { kalim: W3 + 490 } : {});
      return at(l); }
    if (q === "q_v28") return at({ tm_gate: 560, tm_bread: 2343, dt_adil: 2060, d_branch: 3080, bk_well: W3 - 140, es_damon: W3 + 140 });
    if (q === "q_v29") { const s = step(q); return at(Object.assign({ tm_gate: 1300, tm_man: 1420, tm_woman: 1540, tm_mason: 1660, bk_kid: 1780, bk_nadim: 1890, bk_rashid: 2190, tm_mother: 2300, tm_merva: 2420, dt_adil: 2540, bk_well: 2660, d_branch: 2780, es_damon: 2900 }, s >= 2 ? { wl_vasan: s === 2 ? 1970 : 2080 } : {}, { tm_bread: s === 3 ? BREADDOOR + 70 : 1180 }, s === 3 ? { tm_mother: 2230, bk_rashid: 2110, wl_vasan: 2000 } : {})); }
    return null;
  };
  const city = AU.MAPS[CITY], npcs0 = getter(city, "npcs"), portals0 = getter(city, "portals"), hint0 = getter(city, "hint"), deco0 = city.deco, scene0 = SC.list[CITY];
  get(city, "npcs", () => { const l = people(); if (l) return l; const n = npcs0.call(city); return done10() ? n.filter((v) => v.id !== "bk_kid").concat([{ id: "bk_kid", x: 1880 }, { id: "tm_merva", x: 1300 }, { id: "gd_thief", x: W3 + 130 }]) : n; });
  const P_ROOM = { x: 3080, to: ROOM, toX: 200, label: "길드 지부(문이 열려 있음)" }, P_NIGHT = { x: W3, to: GUARD, toX: W3 - 80, label: "밤의 우물가로 돌아가기" };
  get(city, "portals", () => portals0.call(city).concat(qs("q_v26") === "active" ? [P_ROOM] : qs("q_v28") === "active" ? [P_NIGHT] : []));
  get(city, "hint", () => {
    const s = (id) => step(id), p = AU.World.player ? AU.World.player.x : 0, dir = (x) => (x > p + 120 ? "▶ " : x < p - 120 ? "◀ " : "");
    if (s("q_v25") === 0) return dir(FOUNT) + "멎은 분수 앞으로 가세요"; if (s("q_v25") > 0) return "양쪽의 말을 들어 보세요"; if (qs("q_v26") === "active") return dir(3080) + "문이 열린 길드 지부로 들어가세요";
    if (qs("q_v27") === "active") return [dir(W1) + "바자르 어귀의 첫째 우물로 가세요", dir(W2) + "주택가의 둘째 우물로 가세요", dir(W3) + "거리 끝의 셋째 우물로 가세요", "다몬에게 말을 걸어 보세요"][s("q_v27")];
    if (qs("q_v28") === "active") return dir(W3) + "거리 끝의 우물로 돌아가세요"; if (qs("q_v29") === "active") return s("q_v29") === 3 ? dir(BREADDOOR) + "빵을 든 아주머니의 집 앞으로 가세요" : dir(BURST) + "바자르의 우물가로 가세요";
    return hint0.call(city);
  });

  /* 초록 깃발: 물이 끊긴 아침에 집집마다 걸리고, 장부를 펴는 아침에 하나둘 내려감. 뒤에는 셋만 남음 */
  const FLAGS = [[640, 392], [1180, 402], [1490, 408], [BREADDOOR + 4, 372], [2590, 384], [2890, 396], [3300, 388], [3760, 396]], KEEP = [1, 5, 7], drop = { t: -1 };
  const flagK = (i) => { if (i === 3 && got("q_v29", "nm_bread") && drop.t < 0) return 1; if (KEEP.includes(i)) return 0; if (drop.t >= 0) return Math.max(0, Math.min(1, (drop.t - (i === 3 ? 0 : 1.2 + i * 0.35)) / 0.9)); return got("q_v29", "nm_bread") ? 1 : 0; };
  const drawFlag = (ctx, x, y, k, t) => {
    ctx.save(); ctx.translate(x, y); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(28, 0); ctx.moveTo(28, -14); ctx.lineTo(28, 590 - y - 92); ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = "#A8703A"; ctx.lineWidth = 3.5; ctx.stroke();   // 바닥 뒤쪽(그림의 벽 앞)에 세운 장대
    const h = 74 * (1 - k), w = Math.sin(t * 1.7 + x) * 4; if (h > 3) { ctx.fillStyle = "#2F8A4C"; ctx.strokeStyle = "#17492A"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(20, 2); ctx.quadraticCurveTo(22 + w * 0.5, h * 0.6, 20 + w, h); ctx.lineTo(w, h - 13 * (1 - k)); ctx.lineTo(-20 + w, h); ctx.quadraticCurveTo(-22 + w * 0.5, h * 0.6, -20, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "rgba(236,214,150,.9)"; ctx.beginPath(); ctx.arc(w * 0.4, h * 0.42, 6 * (1 - k), 0, 7); ctx.fill(); } ctx.restore();
  };
  const wellAt = (ctx, x, open, bright, water) => { const k = open ? "ob_well_open" : "ob_well_lid"; if (!AU.Img.has(k)) return; const im = AU.Img.get(k), w = 170, h = w * im.naturalHeight / im.naturalWidth; ctx.save(); if (bright) ctx.filter = bright; ctx.drawImage(im, x - w / 2, 598 - h, w, h); ctx.restore(); if (water) { ctx.save(); const t = performance.now() / 1000; ctx.strokeStyle = "rgba(196,232,246,.85)"; ctx.lineWidth = 4; ctx.lineCap = "round"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 8, 506); ctx.quadraticCurveTo(x + s * 22, 470 + Math.sin(t * 6 + s) * 5, x + s * 34, 510); ctx.stroke(); } ctx.restore(); } };
  SC.wellFixed = (i) => got("q_v27", ["bw_pulley", "bw_bucket", "bw_stone"][i]);
  city.deco = (ctx, W, layer) => {
    if (deco0) deco0(ctx, W, layer); if (layer !== "back" || qs("q_v24") !== "done") return; const t = W.time || 0;
    if (begun() && !F_().water_back) {   // 물이 끊긴 도시. 상회 앞의 물길만 그대로 흐름
      if (AU.Img.has("ob_dry_fountain")) ctx.drawImage(AU.Img.get("ob_dry_fountain"), 1770, 300); for (const [k, x, y] of [["ob_dry_channel", 2250, 410], ["ob_dry_channel_b", 836, 408], ["ob_dry_channel_c", 3330, 404]]) if (AU.Img.has(k)) ctx.drawImage(AU.Img.get(k), x, y); }
    if (begun()) FLAGS.forEach(([x, y], i) => { if (!(F_().water_back)) drawFlag(ctx, x, y, flagK(i), t); });
    [W1, W2, W3].forEach((x, i) => wellAt(ctx, x, SC.wellFixed(i))); wellAt(ctx, BURST, true, "", true);
    if (step("q_v27") === 2) { ctx.save(); for (const [dx, dy, r] of [[-104, 0, 17], [-76, 0, 14], [96, 0, 18], [122, 0, 13], [-88, -20, 13]]) { ctx.fillStyle = "#C9A878"; ctx.strokeStyle = "#5A4028"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(W3 + dx - r, 594 + dy); ctx.lineTo(W3 + dx - r * 0.8, 594 + dy - r * 1.1); ctx.lineTo(W3 + dx + r * 0.6, 594 + dy - r * 1.3); ctx.lineTo(W3 + dx + r, 594 + dy); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); }
    if (qs("q_v29") === "active" && got("q_v29", "nm_book") && AU.Img.has("ob_yard_ledger")) { const im = AU.Img.get("ob_yard_ledger"), w = 74, h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, BURST - 78, 514 - h, w, h); }
    if ((done10() || got("q_v29", "nm_bread")) && !F_().dome_smoke_off) { ctx.save(); for (let i = 0; i < 9; i++) { const q = (t * 0.09 + i / 9) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.5; ctx.fillStyle = i % 2 ? "#5B5650" : "#7A746C"; ctx.beginPath(); ctx.arc(4050 + Math.sin(i * 1.9 + t * 0.4) * 16 + q * 70, 226 - q * 190, 16 + q * 46, 0, 7); ctx.fill(); } ctx.restore(); }
  };
  SC.on(CITY, {
    enter(W) {
      if (scene0 && scene0.enter) scene0.enter(W); drop.t = -1; const F = F_(); if (qs("q_v24") === "done" && !rec("q_v25")) SC.when(() => AU.G.startQuest("q_v25"), 1200);
      if (qs("q_v28") === "active") SC.when((w) => w.travel(GUARD, W3 - 80), 1500);
    },
    tick(W) { if (scene0 && scene0.tick) scene0.tick(W); if (drop.t >= 0) drop.t += 0.1; }
  });

  /* ==================== 10-1. 물이 끊긴 아침 ==================== */
  const inv = (label, ...targets) => ({ kind: "investigate", targets, label }), talk = (target, label, lines) => ({ kind: "talk", target, after: true, label, lines });
  city.spots.push({ id: "bz_fount", img: "ob_none", x: FOUNT, kind: "investigate", verb: "다가가기", label: "멎은 분수", portrait: "pt_tm_clerk", lines: [
    "분수가 멎어 있습니다. 빈 물통을 든 사람들이 분수 앞에 서 있습니다.",
    L(CLERK, "이드라 님의 말씀을 전합니다. 어젯밤 누군가 수문을 망가뜨려 물을 더 대기 어렵습니다."),
    L(CLERK, "초록 깃발을 거신 집에는 어떻게든 드리겠습니다. 깃발은 거저 드립니다."),
    "사람들이 둘로 갈라집니다. 우물에서 가족을 되찾은 사람들, 그리고 오늘 마실 물이 없는 사람들입니다."] });

  /* ==================== 10-2. 사바의 고백 ==================== */
  const room = AU.MAPS[ROOM], roomNpcs = getter(room, "npcs"), roomHint = getter(room, "hint"), confess = () => qs("q_v26") === "active";
  get(room, "npcs", () => (confess() ? [{ id: "room_saba", x: 640 }] : roomNpcs.call(room))); get(room, "hint", () => (confess() ? "빈 의자들 사이의 사바에게 다가가세요" : roomHint.call(room)));
  const WORDS = [
    { label: "\"왜 지금 말하세요?\"", flag: "why", reply: [L(HERO, "왜 지금 말하세요?"), L(SB, "어젯밤 다몬이 우물에서 올라와 나를 봤소. 웃더군. ...화를 냈으면 버텼을 거요.")] },
    { label: "\"이 종이, 제가 맡을게요.\"", flag: "keep", reply: [L(HERO, "이 종이, 제가 맡을게요."), L(SB, "아니오. 이건 내가 들고 다니겠소. 잊을 것 같으면 꺼내 보게.")] },
    { label: "\"아직은 괜찮다고 말 못 하겠어요.\"", flag: "notyet", reply: [L(HERO, "아직은 괜찮다고 말 못 하겠어요."), L(SB, "그렇게 말해 주어서 고맙소. 괜찮다고 했으면 또 숨었을 거요.")] }];
  const NEXT = ["사바가 벽에 걸린 길드 깃발을 내립니다. 먼지를 털고 어깨에 멥니다.", L(SB, "이 지부는 상회의 땅에 지어졌소. 상회가 하는 일을 묻지 않는다는 약속으로."), L(SB, "오늘부터 그 약속을 깨겠소. 우물은 길드의 이름으로 고칩시다. 망치는 어디 있소?")];
  room.spots.push({ id: "sb_paper", img: "ob_none", x: 560, kind: "investigate", manual: true, verb: "다가가기", label: "혼자 있는 사바", portrait: "pt_saba", lines: [
    "사바가 빈 의자들 사이에 혼자 서 있습니다. 손에 접힌 종이를 쥐고 있습니다.",
    L(SB, "앉으시오. 아니, 서 있어도 좋소. 듣고 나면 앉기 싫어질 테니."), "사바가 종이를 펼칩니다.",
    "'이 세 사람은 믿을 만하며, 오래 일할 수 있습니다. 타마리스 지부장 사바.' 아래에 길드의 도장이 찍혀 있습니다.",
    L(HERO, "...레안드로 씨 일행의 소개서네요."),
    L(SB, "그 '좋은 일'을 소개한 것이 나요. 상회가 일꾼이 모자라다길래, 좋은 일인 줄 알고 권했소."),
    L(SB, "한 달이 지나도 소식이 없어서 가 보았지. 셋 다 잘 지낸다는 종이에 도장을 찍어 달라더군. 그 밑에 장부가 펼쳐져 있었소. '내려보냄.'"),
    L(SB, "...나는 도장을 찍었소. 그리고 돌아와서 그 방을 치웠소."),
    L(HERO, "(석 달을 비워 둔 방인데 먼지가 없었던 이유.)"),
    L(SB, "앞의 것은 실수지만, 뒤의 것은 내 죄요. 매일 아침 말하려고 했고, 매일 저녁 구실이 생겼소.")],
    onDone: () => AU.UI.say(HERO, [L(HERO, "(무슨 말을 할까?)")], { noCancel: true, choices: WORDS.map((o) => ({ label: o.label, key: null, fn: () => { F_().choice_saba_words = o.flag; AU.G.log("선택 [사바의 고백]: " + o.label); AU.G.save("choice"); AU.UI.say(SB, o.reply.concat(NEXT), { end: () => AU.G.completeSpot("sb_paper") }); } })) }) });
  SC.gate(room.spots.find((s) => s.id === "sb_paper"), confess);
  { const old = room.deco; room.deco = (ctx, W, layer) => { if (old) old(ctx, W, layer); if (layer !== "back" || !confess()) return; ctx.save(); for (const x of [480, 560, 725, 805]) { ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.fillRect(x - 24, 544, 48, 8); ctx.strokeRect(x - 24, 544, 48, 8); for (const d of [-21, 15]) { ctx.fillRect(x + d, 552, 6, 40); ctx.strokeRect(x + d, 552, 6, 40); } ctx.fillRect(x - 24, 492, 6, 54); ctx.strokeRect(x - 24, 492, 6, 54); ctx.fillRect(x + 18, 492, 6, 54); ctx.strokeRect(x + 18, 492, 6, 54); ctx.fillRect(x - 24, 498, 48, 9); ctx.strokeRect(x - 24, 498, 48, 9); } ctx.restore(); }; }

  /* ==================== 10-3. 우물 세 곳: 도르래(깎고 맞추고 감기) / 두레박(판 짜 맞추기) / 돌 테(결 돌려 맞추기) ==================== */
  const PULLEY = { title: "주저앉은 도르래", aria: "도르래 고치기", tip: ["① 깎기: Space를 누르고 있으면 굴대가 깎입니다. 두 점선 사이까지 얇아지면 손을 떼세요.", "② 맞추기: 굴대가 빙글 돌아갑니다. 나뭇결이 홈과 나란해질 때 Space를 누르세요.", "③ 줄 감기: 손잡이가 초록 칸을 지날 때 Space를 눌러 줄을 감으세요. 세 번 감습니다."],
    part: "새 굴대", thin: "너무 얇아졌습니다. 새 나무를 집어 듭니다.", hit: ["", "드르륵. 줄이 한 바퀴 감깁니다.", "드르륵. 줄이 고르게 앉습니다.", "드르륵! 도르래가 곧게 돕니다."], miss: "줄이 겹쳐 감깁니다. 초록 칸을 지날 때 감으세요." };
  // 창 하나를 열고 닫는 공통 틀. key(code)가 true를 돌려주면 그 키를 여기서 씀
  const panel = (id, title, w, h, tip) => {
    AU.UI.modal = true; const st = document.getElementById("stage") || document.body, box = document.createElement("div"); box.id = id; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", title);
    box.style.cssText = "position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.55);touch-action:manipulation";
    box.innerHTML = '<div style="background:#F7ECD2;border:3px solid #A9763C;border-radius:14px;padding:16px 20px;width:min(720px,92%);box-shadow:0 14px 40px rgba(0,0,0,.45);font-family:\'Noto Sans KR\',sans-serif;color:#3A2816"><div style="font-weight:800;font-size:20px;margin-bottom:6px"></div><canvas width="' + w + '" height="' + h + '" style="width:100%;display:block;border-radius:8px;background:#E7D3AC;cursor:pointer"></canvas><p class="tp" style="margin:10px 0 2px;font-size:15px;line-height:1.5"></p><p class="ms" style="margin:0;min-height:22px;font-size:15px;font-weight:700" aria-live="polite"></p></div>';
    st.appendChild(box); box.firstElementChild.firstElementChild.textContent = title; box.querySelector(".tp").textContent = tip; const cv = box.querySelector("canvas"), ms = box.querySelector(".ms");
    return { box, cv, c: cv.getContext("2d"), say: (t, ok) => { ms.textContent = t; ms.style.color = ok ? "#2F7A3E" : "#A2491F"; }, at: (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } };
  };
  SC.panel = panel;
  const grain = (c, x, y, w, h) => { c.strokeStyle = "rgba(96,58,24,.45)"; c.lineWidth = 1.4; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + w * i / 4, y + 4); c.quadraticCurveTo(x + w * i / 4 + 3, y + h / 2, x + w * i / 4, y + h - 4); c.stroke(); } };
  /* 두레박: 앞 판의 오른쪽 모양에 맞물리는 판을 셋 가운데서 고름(1·2·3 또는 누르기). 여섯 장이면 한 바퀴 */
  const BK = SC.bucket = { on: false, n: 0, opts: [], good: 0 }, SHAPES = ["flat", "round", "notch", "step"];
  const edge = (c, x, y, h, kind, dir) => { const m = y + h / 2; if (kind === "round") { c.lineTo(x, m - 24 * dir); c.quadraticCurveTo(x + 30, m, x, m + 24 * dir); } else if (kind === "notch") { c.lineTo(x, m - 22 * dir); c.lineTo(x + 20, m); c.lineTo(x, m + 22 * dir); } else if (kind === "step") { c.lineTo(x, m - 26 * dir); c.lineTo(x + 16, m - 26 * dir); c.lineTo(x + 16, m + 26 * dir); c.lineTo(x, m + 26 * dir); } };
  const board = (c, x, y, w, h, l, r, col) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); edge(c, x + w, y, h, r, 1); c.lineTo(x + w, y + h); c.lineTo(x, y + h); edge(c, x, y, h, l, -1); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = "#5A3515"; c.lineWidth = 3; c.stroke(); grain(c, x, y, w, h); };
  BK.open = function (done) {
    if (BK.on) return; const P = panel("bucketfix", "두레박 짜기", 680, 330, "맞물리는 나무판을 고르세요. 숫자 1, 2, 3을 누르거나 판을 누르면 됩니다. 여섯 장을 두르면 두레박이 됩니다."), c = P.c, SEQ = [];
    let last = "round"; for (let i = 0; i < 6; i++) { const r = SHAPES.filter((s) => s !== last)[Math.floor(Math.random() * 3)]; SEQ.push([last, r]); last = r; }
    Object.assign(BK, { on: true, n: 0 }); let lock = false;
    const end = (ok) => { if (!BK.on) return; BK.on = false; clearInterval(iv); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const deal = () => { const [l] = SEQ[BK.n], wrong = SHAPES.filter((s) => s !== l).sort(() => Math.random() - 0.5).slice(0, 2); BK.opts = [l].concat(wrong).sort(() => Math.random() - 0.5); BK.good = BK.opts.indexOf(l); draw(); };
    const draw = () => {
      c.clearRect(0, 0, 680, 330); c.fillStyle = "#3A2816"; c.font = "700 15px 'Noto Sans KR', sans-serif"; c.textAlign = "left"; c.fillText("지금까지 두른 판 " + BK.n + " / 6", 20, 24);
      board(c, 36, 40, 74, 112, "flat", SEQ[0][0], "#B57C42"); for (let i = 0; i < BK.n; i++) board(c, 110 + i * 84, 40, 84, 112, SEQ[i][0], SEQ[i][1], i % 2 ? "#C08A4C" : "#CB9858"); for (const y of [58, 126]) { c.fillStyle = "rgba(92,94,100,.9)"; c.fillRect(30, y, 84 + BK.n * 84, 8); }
      if (BK.n < 6) { const x = 110 + BK.n * 84; c.setLineDash([7, 6]); c.strokeStyle = "#2F7A3E"; c.lineWidth = 3; c.strokeRect(x + 34, 44, 50, 104); c.setLineDash([]); BK.opts.forEach((s, i) => { const X = 110 + i * 190; c.fillStyle = "rgba(255,248,230,.6)"; c.fillRect(X - 26, 176, 150, 142); board(c, X + 10, 186, 78, 100, s, "flat", "#C99653"); c.fillStyle = "#3A2816"; c.textAlign = "center"; c.fillText(String(i + 1), X + 50, 310); }); }
    };
    const pick = (i) => { if (lock || !BK.on || !(i >= 0 && i < 3)) return; sfx("hit"); if (i !== BK.good) return P.say("틈이 벌어집니다. 앞 판의 모양을 다시 보세요."); BK.n++; if (BK.n >= 6) { lock = true; draw(); P.say("여섯 장이 한 바퀴를 돌아 맞물립니다. 새지 않습니다.", true); setTimeout(() => end(true), 1000); } else { P.say("딱 맞물립니다.", true); deal(); } };
    const kd = (e) => { const m = /^(?:Digit|Numpad)([123])$/.exec(e.code); if (m) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) pick(+m[1] - 1); } else if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); e.stopPropagation(); } };
    window.addEventListener("keydown", kd, true); P.cv.addEventListener("pointerdown", (e) => { const [x, y] = P.at(e); if (y > 170) pick([0, 1, 2].find((i) => x > 84 + i * 190 && x < 234 + i * 190)); }); const iv = setInterval(() => { if (!AU.UI.modal) end(false); }, 200); deal();
  };
  /* 돌 테: 여섯 돌의 결이 우물 둘레를 따라 이어지도록 돌림(←→로 고르고 Space로 돌리기, 또는 누르기) */
  const ST = SC.stones = { on: false, rot: [], cur: 0 };
  ST.open = function (done) {
    if (ST.on) return; const P = panel("stonefix", "돌 테 맞추기", 680, 330, "←→로 돌을 고르고 Space로 돌리세요(돌을 눌러도 됩니다). 돌에 난 결이 우물 둘레를 따라 한 바퀴 이어지면 됩니다."), c = P.c, N6 = 6, CX = 340, CY = 165, R = 108; let lock = false;
    Object.assign(ST, { on: true, cur: 0, rot: Array.from({ length: N6 }, () => 1 + Math.floor(Math.random() * 3)) });   // 0이면 맞음, 한 번에 45도(네 번이면 제자리)
    const end = (ok) => { if (!ST.on) return; ST.on = false; clearInterval(iv); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); }, pos = (i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / N6; return [CX + Math.cos(a) * R * 1.45, CY + Math.sin(a) * R, a]; };
    const draw = () => {
      c.clearRect(0, 0, 680, 330); c.fillStyle = "#23303C"; c.beginPath(); c.ellipse(CX, CY, 92, 58, 0, 0, 7); c.fill(); c.fillStyle = "rgba(96,160,190,.7)"; c.beginPath(); c.ellipse(CX, CY + 8, 70, 38, 0, 0, 7); c.fill();
      for (let i = 0; i < N6; i++) { const [x, y, a] = pos(i), ok = ST.rot[i] === 0, tan = Math.atan2(Math.cos(a) * R, -Math.sin(a) * R * 1.45); c.save(); c.translate(x, y); c.fillStyle = ok ? "#D9BE8E" : "#C2A67C"; c.strokeStyle = i === ST.cur && !lock ? "#C9541E" : ok ? "#2F7A3E" : "#5A4028"; c.lineWidth = i === ST.cur && !lock ? 5 : 3; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill(); c.stroke(); c.rotate(tan + ST.rot[i] * Math.PI / 4); c.strokeStyle = ok ? "#6E4A22" : "#8A6A46"; c.lineWidth = 3.5; c.lineCap = "round"; for (const d of [-18, -6, 6, 18]) { const w = Math.sqrt(38 * 38 - d * d); c.beginPath(); c.moveTo(-w, d); c.quadraticCurveTo(0, d + 4, w, d); c.stroke(); } c.restore(); }
    };
    const turn = (i) => { if (lock || !ST.on) return; ST.cur = i; ST.rot[i] = (ST.rot[i] + 1) % 4; sfx("hit"); if (ST.rot[i] === 0) P.say("돌이 제자리를 찾습니다.", true); else P.say(""); if (ST.rot.every((v) => v === 0)) { lock = true; P.say("여섯 돌의 결이 한 바퀴로 이어졌습니다!", true); setTimeout(() => end(true), 1000); } draw(); };
    const kd = (e) => { const d = e.code === "ArrowRight" || e.code === "ArrowDown" ? 1 : e.code === "ArrowLeft" || e.code === "ArrowUp" ? -1 : 0; if (d) { ST.cur = (ST.cur + d + N6) % N6; draw(); } else if (e.code === "Space" || e.code === "Enter") { if (!e.repeat) turn(ST.cur); } else return; e.preventDefault(); e.stopPropagation(); };
    window.addEventListener("keydown", kd, true); P.cv.addEventListener("pointerdown", (e) => { const [x, y] = P.at(e); for (let i = 0; i < N6; i++) { const [a, b] = pos(i); if (Math.hypot(x - a, y - b) < 48) return turn(i); } }); const iv = setInterval(() => { if (!AU.UI.modal) end(false); }, 200); draw();
  };
  const helpers = () => { const F = F_(), l = []; if (qs("sq_jar") === "done") l.push(L(MERVA, "비켜요, 두레박 떨어져요! ...손이 필요할 때 말하라고 했잖아요. 왜 말을 안 해.")); if (qs("sq_flower") === "done") l.push(L(FLOWER, "저는 힘은 없는데요, 줄은 잘 묶어요! 꽃다발을 몇 개나 묶었는데요.")); if (F.choice_kalim === "read") l.push(L(KAL, "그날 읽어 주셔서 안 찍었어요. 남는 힘은 여기다 쓸게요.")); return l.length ? l : ["세 아이의 어머니가 집에 남은 하나뿐인 물통을 내려놓습니다.", L(MOTHER, "밑을 잘라서 쓰세요. 이제 외상 물은 안 받을 거니까요.")]; };
  const street = () => { const c = F_().choice_street_words; return c === "truth" ? [L(MASON, "이 아래에 사람이 갇혀 있다고 했지. 그때 들을 걸 그랬네.")] : c === "sorry" ? [L(MASON, "사과는 일찍 받았으니, 오늘은 물을 받으러 왔네.")] : [L(WOMAN, "말이 없길래 맞는 줄 알았는데, 말 대신 이럴 사람이었네.")]; };
  const fixSpot = (o) => { for (const [k, v] of Object.entries({ img: "ob_none", kind: "investigate", manual: true, verb: "고치기" })) o[k] = v; city.spots.push(o); };   // lines가 그때그때 달라지는 getter라 그대로 넣음
  fixSpot({ id: "bw_pulley", x: W1, label: "첫째 우물", lines: ["못을 뽑고 뚜껑을 엽니다. 한쪽으로 주저앉은 도르래가 보입니다."], onDone: () => SC.wheel.open(() => AU.UI.say(AD, [L(AD, "우리 셋이서 이걸 언제 다 해요?"), L(SB, "망치질을 하면서 말하시오. 입만 움직이는구려."), L(AD, "지부장님, 그거 못이 아니라 손가락이에요."), "처음으로 맑은 물이 두레박에 담겨 올라옵니다. 창문 몇 개가 조용히 열립니다."], { end: () => AU.G.completeSpot("bw_pulley") }), PULLEY) });
  fixSpot({ id: "bw_bucket", x: W2, label: "둘째 우물", get lines() { return ["두레박이 바스러져 있습니다. 갈아 끼울 것이 없습니다."].concat(helpers()); }, onDone: () => BK.open(() => AU.UI.say(who("둘째 우물"), ["새 두레박이 우물 속으로 내려갑니다. 풍덩, 하는 소리가 골목을 따라 퍼집니다.", "닫혀 있던 문들이 하나씩 열립니다."], { end: () => AU.G.completeSpot("bw_bucket") })) });
  fixSpot({ id: "bw_stone", x: W3, label: "셋째 우물", get lines() { return ["무너진 돌이 우물을 막고 있습니다. 손을 대려는데 뒤에서 누군가 돌을 들어 옮깁니다.", L(MASON, "그 돌은 그쪽이 아니야. 이 우물, 내가 쌓았다고 했지 않나.")].concat(street(), ["모르는 사람들까지 줄을 섭니다. 이번 줄은 물을 사려는 줄이 아니라, 돌을 나르는 줄입니다."]); }, onDone: () => ST.open(() => AU.UI.say(WL, [L(WL, "...셋이다. 셋이 살아났어.")], { end: () => AU.G.completeSpot("bw_stone") })) });

  /* ==================== 10-4. 우물을 지키는 밤 ==================== */
  const M = AU.MONSTERS, LEFT = 2980, RIGHT = 4140, DAMON = W3 - 150, WAVES = [[1, 1, -1], [1, -1, 1, -1], [-1, 1, 1, -1, 1]], ORD = ["첫", "두", "세"];
  M.g_bandit = Object.assign({}, M.d_bandit, { lv: 20, hp: 380, atk: 56, exp: 700, speed: 118, chase: 300, patrolSpeed: 96, noRespawn: true });
  const G = SC.guard = { hp: 100, live: false, wait: 0, shove: 0, left: [], rest: 0, dropped: false }, wave = () => F_().guard_wave || 0, holding = () => step("q_v28") === 0;
  const foes = (W) => W.monsters.filter((m) => m.alive && m.type === "g_bandit");
  const startWave = (W) => { G.live = true; G.hp = Math.max(G.hp, 60); G.left = WAVES[wave()].slice(); G.wait = 0; AU.G.toast(ORD[wave()] + " 번째 무리가 몰려옵니다! 우물을 부수지 못하게 막으세요.", "warn"); };
  const meet = () => {   // 세 번째 무리 뒤: 우물 앞에서 멈춘 도적
    AU.UI.say(BAN, ["세 번째 무리 가운데 하나가 우물 앞에서 멈춥니다. 첫날 밤 언덕에서 상자를 던지고 달아난 도적입니다.", L(BAN, "...이 우물에서 물이 나오고 있잖아."), L(HERO, "아는 우물이에요?"), L(BAN, "어머니 집 앞이야. 어릴 때 여기 기대서 낮잠을 잤어."), ], { end: () => { G.dropped = true; sfx("hit"); AU.UI.say(BAN, ["칼이 바닥에 떨어집니다.", L(BAN, "그날 상자를 못 찾아오니까 빚이 두 배가 됐어. 우리도 외상 물을 먹고 이러고 있는 거야. 다들.")], { end: () => AU.G.completeSpot("gd_hold") }); } });
  };
  const guard = AU.MAPS[GUARD] = {
    name: "밤의 우물가", bg: "tamaris_night", width: 4240, safe: false, hidden: true, start: W3 - 80, platforms: [{ x: 0, y: 590, w: 4240 }], ropes: [], spawns: [], portals: [], get bgm() { return holding() ? "raid" : "valley"; },
    get npcs() { const l = [{ id: "es_damon", x: DAMON }]; if (holding() && wave() >= 3) l.push({ id: "gd_thief", x: W3 + 120 }); if (!holding()) l.push({ id: "gd_thief", x: W3 + 230 }, { id: "gd_boss", x: W3 + 110 }); return l; },
    get hint() { return holding() ? "우물을 부수려는 도적을 막으세요. 우물 곁에서는 체력이 돌아옵니다" : "우물 앞에 멈춰 선 도적 두목에게 다가가세요"; },
    glow: () => [{ x: W3, y: 480, r: 230, a: 0.34, c: "150,200,255" }, { x: DAMON - 60, y: 420, r: 170, a: 0.3, c: "255,180,90" }],
    deco: (ctx, W, layer) => {
      const t = performance.now() / 1000; if (layer === "back") { wellAt(ctx, W3, true, "brightness(.78) saturate(.9)", true); return; }
      if (layer === "front") { if (G.dropped || !holding()) { const im = AU.Img.has("ob_bandit_sword") && AU.Img.get("ob_bandit_sword"); if (im) ctx.drawImage(im, W3 + 40, 570, 74, 74 * im.naturalHeight / im.naturalWidth); } const s = G.shove > 0 ? -16 * G.shove : 0; ctx.save(); ctx.translate(DAMON - 34 + s, 592); ctx.fillStyle = "#7A4E26"; ctx.strokeStyle = "#2E1A0A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-20, -112); ctx.quadraticCurveTo(4, -138, 28, -112); ctx.lineTo(28, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; for (const x of [-6, 10]) { ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x, -118); ctx.stroke(); } ctx.fillStyle = "#55585E"; for (const y of [-92, -30]) ctx.fillRect(-20, y, 48, 8); ctx.fillStyle = "#D7B25A"; ctx.beginPath(); ctx.arc(20, -58, 4, 0, 7); ctx.fill(); ctx.restore(); return; }
      if (layer !== "over" || !holding()) return; const w = 150, k = Math.max(0, G.hp / 100); ctx.save(); ctx.fillStyle = "rgba(20,14,10,.72)"; ctx.fillRect(W3 - w / 2 - 4, 366, w + 8, 34); ctx.fillStyle = "#4A3A2A"; ctx.fillRect(W3 - w / 2, 384, w, 11); ctx.fillStyle = k > 0.5 ? "#6FB3D4" : k > 0.25 ? "#E0A53C" : "#D2573A"; ctx.fillRect(W3 - w / 2, 384, w * k, 11); ctx.fillStyle = "#F7ECD2"; ctx.font = "700 13px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.fillText(wave() < 3 ? "우물 · " + ORD[wave()] + " 번째 무리" : "우물", W3, 380);
      if (Math.abs(W.player.x - W3) < 150 && S_().hp < AU.G.d().maxHp) { ctx.globalAlpha = 0.5 + Math.sin(t * 5) * 0.2; ctx.strokeStyle = "#9FE0F0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W.player.x, 594, 46, 9, 0, 0, 7); ctx.stroke(); } ctx.restore();
    },
    spots: [{ id: "gd_hold", img: "ob_none", x: W3, kind: "investigate", label: "우물", lines: [], needFlag: "never" },
      { id: "gd_boss", img: "ob_none", x: W3 + 40, kind: "investigate", verb: "다가가기", label: "우물 앞의 두목", lines: [
        "불빛 너머에서 두목이 걸어 나옵니다. 주인공이 검을 고쳐 쥡니다. 그런데 두목은 빈손입니다. 우물 앞에 멈춰 서서 두 손으로 물을 떠 마십니다.", L(BOSS, "공짜 물이 이런 맛이었나. 잊어버렸군."), L(DM, "공짜 아니야. 돌이라도 하나 쌓고 가."), L(BOSS, "돌 대신 이걸 주지. 초록 돔에는 뒷문이 있어. 우리가 돈을 받으러 드나들던 문이야.")] }],
    area: { desc: "사람들이 되살린 셋째 우물입니다. 골목의 등불이 모두 꺼졌습니다." }
  };
  SC.gate(guard.spots[1], () => step("q_v28") === 1);
  SC.on(GUARD, {
    enter(W) {
      if (qs("q_v28") !== "active") return go(CITY, W3 - 80); Object.assign(G, { hp: 100, live: false, left: [], wait: 0, shove: 0, rest: 1, dropped: false }); if (!holding()) return;
      if (!F_().guard_in) SC.when(() => AU.UI.say(DM, ["다몬이 나무 문짝 하나를 들고 우물 앞에 섭니다. 빵집의 문입니다.", L(HERO, "그건 어디서..."), L(DM, "빌려주던데. 빵을 든 사람이. 아무 말도 안 하고."), L(DM, "왼쪽은 내가 막아 볼게. 다 막지는 못해. 새는 놈은 네가 맡아.")], { end: () => { F_().guard_in = true; AU.G.save("story"); } }), 700);
    },
    tick(W) {
      const p = W.player, S = S_(); p.x = Math.max(LEFT, Math.min(RIGHT, p.x)); if (G.shove > 0) G.shove = Math.max(0, G.shove - 0.25);
      if (qs("q_v28") !== "active") { if (!W.isBlocked() && !W.trans) W.travel(CITY, 1900); return; }
      if (!holding() || !F_().guard_in || W.isBlocked() || p.dead) return;
      if (Math.abs(p.x - W3) < 150 && S.hp < AU.G.d().maxHp && (G.rest += 0.1) >= 0.5) { G.rest = 0; S.hp = Math.min(AU.G.d().maxHp, S.hp + AU.G.d().maxHp * 0.014); }
      if (wave() >= 3) { if (!G.met) { G.met = true; SC.when(() => { G.met = false; if (holding()) meet(); }, 900); } return; }
      if (!G.live) { G.wait += 0.1; if (G.wait > 1.6) startWave(W); return; }
      if (G.left.length && (G.wait -= 0.1) <= 0) { const d = G.left.shift(), m = W.spawn("g_bandit", d < 0 ? LEFT - 10 : RIGHT + 10, undefined, LEFT - 20, RIGHT + 20, "guard"); m.dir = -d; G.wait = 1.1; }
      let hit = 0; for (const m of foes(W)) {
        const near = Math.abs(p.x - m.x) < m.d.chase, at = Math.abs(m.x - W3) < 78; if (!near && !at) { m.pause = 0; m.dir = Math.sign(W3 - m.x) || 1; m.min = LEFT - 20; m.max = RIGHT + 20; } if (at && !near) { m.pause = 0.3; m.dir = Math.sign(W3 - m.x) || 1; }
        if (at) hit++; if (m.x > DAMON - 96 && m.x < DAMON - 20 && G.shove <= 0 && !(m._door > W.time)) { m._door = W.time + 2.6; G.shove = 1; W.hurtMonster(m, 0.45, -1, 620); sfx("hit"); }
      }
      if (hit) { G.hp -= hit * 0.3; if (Math.random() < 0.25) AU.Hideout.dust(W, W3 + (Math.random() * 90 - 45), 540, 14, 4); }
      if (G.hp <= 0) { W.monsters.forEach((m) => { m.alive = false; m.respawnT = -1; }); Object.assign(G, { hp: 100, live: false, wait: -1, left: [] }); AU.G.toast("우물 테가 흔들립니다! 다몬이 문짝으로 버티는 사이 돌을 다시 괴었습니다. 이번 무리를 한 번 더 막으세요.", "warn"); return; }
      if (!G.left.length && !foes(W).length) { G.live = false; G.wait = 0; G.hp = Math.min(100, G.hp + 35); F_().guard_wave = wave() + 1; AU.G.save("story"); if (wave() < 3) AU.G.toast(ORD[wave() - 1] + " 번째 무리를 막았습니다. 숨을 고르세요.", "good"); }
    }
  });
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === GUARD ? { map: GUARD, x: W3 - 80, text: "우물 곁에서 다시 일어났습니다. 막아 낸 무리는 그대로입니다." } : old(id)); }

  /* ==================== 10-5. 장부를 펴는 아침 ==================== */
  const NAME = (id, x, label, lines, more) => city.spots.push(Object.assign({ id, img: "ob_none", x, kind: "investigate", verb: "듣기", label, lines }, more || {}));
  NAME("nm_book", BURST, "우물 위의 장부", [
    "날이 밝습니다. 사람들이 바자르에 모여 있습니다. 아딜이 물수레를 끌고 와서, 항아리 뒤에서 두꺼운 장부를 꺼냅니다.", L(AD, "한 사람 들어갈 자리가 있다고 했잖아요. 장부도 들어가더라고요. 창고 사람들은 밤새 우물만 쳐다보고 있던데요."), "물표 장부를 우물 위에 올려놓습니다.", L(MAN, "뭐라고 적혀 있는데? 읽어 봐."), L(HERO, "...제가 읽을 게 아니에요."), "주인공이 한 걸음 물러납니다. 라시드가 앞으로 나옵니다.",
    L(RS, "'세 아이네. 외상 백두 통. 남편 내려보냄. 외상 지움.' ...내가 그 남편이오. 막내가 기지도 못할 때 내려가서, 걷는 건 며칠 전에야 봤소.")], { verb: "올려놓기" });
  NAME("nm_nadim", 1960, "나딤의 차례", [L(ND, "'외상 일흔 통. 형 내려보냄.' 제가 그 형이에요. 이건 읽을 수 있어요. 아래에서 저 아이한테 배웠거든요. 벽에 분필로 써 가면서.")]);
  NAME("nm_kid", 2120, "셈이 빠른 아이의 차례", [L(KID, "'외상 스물네 통. 아이 내려보냄.' 스물네 통이면 우리 집 한 달 치예요. 저는 거기 두 해 있었고요."), "한 사람씩 앞으로 나와 자기 줄을 짚고, 아래에서 보낸 날을 말합니다. 줄마다 물을 끊은 날과 사람이 사라진 날이 나란히 적혀 있습니다."]);
  NAME("nm_vasan", BURST, "장부의 첫 장", ["맨 뒤에서 바산이 걸어 나옵니다. 장부를 맨 첫 장까지 넘깁니다.", L(VA, "'물 끊음. 갱으로 보냄.' ...여기 첫 줄이 나야."), L(VA, "여기 있는 사람 절반은 내가 줄을 내려 준 사람들이야. 그것도 같이 적어 둬."), "아무도 용서한다고 말하지 않습니다. 그러나 아무도 돌을 던지지 않습니다."], { portrait: "pt_vasan" });
  NAME("nm_bread", BREADDOOR, "빵을 든 아주머니의 집", ["빵을 든 아주머니가 자기 집 문 앞으로 갑니다. 초록 깃발을 잡고, 한참 서 있다가, 내립니다.", L(BREAD, "그 물로 우리 애가 산 건 맞아요. 그건 지금도 고마워."), L(BREAD, "근데 남의 애를 내려보낸 물이었으면... 나는 그것도 알았어야 했어요."), "빵 한 덩이를 주인공의 손에 쥐여 줍니다.", L(BREAD, "괜히 줬다는 말, 취소해요.")],
    { manual: true, verb: "다가가기", portrait: "pt_tm_bread", onDone: () => { drop.t = 0; setTimeout(() => AU.UI.say(MERVA, ["하나둘 깃발이 내려갑니다. 그때 메르바 할머니가 거리 끝을 가리킵니다.", L(MERVA, "저기 좀 봐요. 돔에서 연기가 나네."), L(HERO, "(장부를 태우고 있어. 레안드로 씨가 간 곳이 적힌 것도!)")], { end: () => AU.G.completeSpot("nm_bread") }), 2600); } });
  const sp = (id) => city.spots.find((s) => s.id === id);
  for (const [id, n] of [["nm_book", 0], ["nm_nadim", 1], ["nm_kid", 1], ["nm_vasan", 2], ["nm_bread", 3]]) SC.gate(sp(id), () => step("q_v29") === n);
  for (const [id, n] of [["bw_pulley", 0], ["bw_bucket", 1], ["bw_stone", 2]]) SC.gate(sp(id), () => step("q_v27") === n);

  /* ==================== 퀘스트 ==================== */
  Object.assign(AU.ITEMS, {
    boots_well: { name: "우물 고친 장화", type: "equip", slot: "shoes", reqLv: 18, rarity: "rare", sell: 0, stats: { hp: 85, dodge: 3, def: 13 }, look: { h: 205, s: 0.3, v: 0.5 }, desc: "우물 세 곳을 고치는 동안 신은 장화입니다. 늙은 석공이 밑창에 돌가루를 먹여 미끄러지지 않습니다." },
    pants_watch: { name: "밤을 새운 각반", type: "equip", slot: "bottom", reqLv: 19, rarity: "rare", sell: 0, stats: { hp: 140, def: 17 }, look: { h: 28, s: 0.4, v: 0.5 }, desc: "우물을 지킨 밤에 도적 두목이 풀어 준 각반입니다. 안쪽에 접어 넣은 외상 쪽지를 떼어 낸 자국이 있습니다." }
  });
  const main = (o) => Object.assign({ type: "main", minLevel: 18, autoDone: true, stepwise: true, giver: "d_branch", offer: ["..."], reminder: ["..."] }, o);
  Object.assign(AU.QUESTS, {
    q_v25: main({ title: "물이 끊긴 아침", pre: ["q_v24"], area: CITY, next: "q_v26", desc: "분수가 멎었습니다. 상회는 초록 깃발을 건 집에만 물을 주겠다고 합니다. 사람들의 말을 들어 보세요.",
      objectives: [inv("분수 앞의 말 듣기", "bz_fount"),
        talk("tm_mother", "세 아이의 어머니와 이야기하기", [L(MOTHER, "저 깃발을 어떻게 달아요? 우리 남편을 가둔 손인데요.")]),
        talk("tm_woman", "줄 선 여자와 이야기하기", [L(WOMAN, "그쪽은 남편이라도 돌아왔지. 우리 집은 물이 없어요, 물이.")]),
        talk("tm_mason", "물통을 멘 노인과 이야기하기", [L(MASON, "자네 말이 맞는 건 알겠네. 그런데 우리 손주는 오늘 마실 물이 없어."), "노인이 깃발 하나를 받아 듭니다. 주인공과 눈이 마주치자 등 뒤로 감춥니다.", L(HERO, "감추지 않으셔도 돼요. 손주가 먼저예요."), L(MASON, "...그렇게 말해 주니 더 부끄럽구먼."), L(HERO, "(어젯밤에는 이긴 줄 알았다. 하지만 사람들은 오늘도 목이 마르다.)")]),
        talk("bk_well", "우물장이와 이야기하기", [L(WL, "어젯밤 터진 우물 하나로는 모자라. 하지만 옛 우물이 열한 곳이야. 그 가운데 셋만 살리면 버틸 수 있네."), L(HERO, "얼마나 걸릴까요?"), L(WL, "손이 있으면 하루. 손이 없으면... 십 년이 걸렸지.")])],
      reward: { exp: 6000, silver: 0, items: [["potion", 3]] } }),
    q_v26: main({ title: "사바의 고백", pre: ["q_v25"], area: ROOM, next: "q_v27", desc: "길드 지부의 문이 잠겨 있지 않습니다. 사바가 혼자 기다리고 있습니다.", objectives: [inv("사바의 이야기 듣기", "sb_paper")], reward: { exp: 7000, silver: 0, items: [] } }),
    q_v27: main({ title: "우물 세 곳", pre: ["q_v26"], area: CITY, next: "q_v28", desc: "옛 우물 세 곳을 하루 안에 살려야 합니다. 도르래, 두레박, 돌 테. 하나씩 고치세요.",
      objectives: [inv("첫째 우물: 도르래 고치기", "bw_pulley"), inv("둘째 우물: 두레박 짜기", "bw_bucket"), inv("셋째 우물: 돌 테 맞추기", "bw_stone"), talk("es_damon", "다몬과 이야기하기", [L(DM, "좋아하긴 일러. 내가 상회라면 오늘 밤에 이걸 부수러 사람을 보낼 거야.")])],
      reward: { exp: 13000, silver: 200, items: [["boots_well", 1]] } }),
    q_v28: main({ title: "우물을 지키는 밤", pre: ["q_v27"], area: GUARD, next: "q_v29", desc: "상회가 우물을 부수러 도적을 보냅니다. 다몬과 함께 밤새 우물을 지키세요. 우물 곁에서는 체력이 조금씩 돌아옵니다.", objectives: [inv("세 번 몰려오는 도적에게서 우물 지키기", "gd_hold"), inv("우물 앞에 멈춰 선 두목", "gd_boss")], reward: { exp: 16000, silver: 200, items: [["pants_watch", 1]] } }),
    q_v29: main({ title: "장부를 펴는 아침", pre: ["q_v28"], area: CITY, desc: "사람들이 바자르에 모였습니다. 창고에서 가져온 물표 장부를 우물 위에 올려놓으세요.",
      objectives: [inv("물표 장부를 우물 위에 올려놓기", "nm_book"), inv("앞으로 나온 사람들의 말 듣기", "nm_nadim", "nm_kid"), inv("장부의 첫 장을 넘기는 사람", "nm_vasan"), inv("빵을 든 아주머니의 집 앞으로 가기", "nm_bread")],
      reward: { exp: 15000, silver: 300, items: [["potion", 5]] }, after: ["10화 '갈라진 바자르'가 끝났습니다. 다음 이야기는 준비 중입니다."] })
  });
  AU.QUESTS.q_v24.next = "q_v25"; delete AU.QUESTS.q_v24.after;
  AU.CHAPTERS.push({ act: 2, ch: 4, title: "갈라진 바자르", ids: TEN.slice() });
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("questStart", ({ id }) => { if (id === "q_v27") go(CITY, 2900); if (id === "q_v28") go(GUARD, W3 - 80); }));
  AU.AREA_LINKS.push([CITY, GUARD]);
  const after10 = (S) => S.quests.q_v29 && S.quests.q_v29.state === "done";
  AU.idlePhase("tm_merva", [[after10, ["손자 약값도 그 장부에 있었어요. 이제는 팔 물 말고, 손자 먹일 물만 길어요. 항아리가 반은 가벼워졌지."]]]);
  AU.idlePhase("bk_kid", [[after10, ["이제 물통을 세요. 어제보다 두 통 늘었어요."]]]);
})();
