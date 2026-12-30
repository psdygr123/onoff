/* 12-27 2막 5화 끝 '고마운 도시'(q_v3) + 6화 '물장수의 귀'(2막 2장 앞, q_v4~q_v8)
   5화 끝: 도시 사람 셋(문지기·빵을 든 아주머니·물통을 멘 노인)을 만난 뒤에야 길드 지부의 문이 열림
   6화: 지부의 첫 아침·우물가의 줄(q_v4) → 물 세 통(q_v5: 출렁이지 않게 쉬어 가며 나르기) → 뚜껑 덮인 우물(q_v6: 밤, 우물에 귀 대기)
        → 두 배 일당(q_v7: 공고를 뗄지 고름) → 버려진 야영지(q_v8: 도적, 귀가 떨어진 세모, 초록 밀랍 돈주머니)
   장면 장치(AU.Scene)는 act1_bridge.js. 단계는 퀘스트 기록에서만 셈함. 대사 원본: 2막 문서 '1막 끝에서 타마리스까지' 7번 장면, '2장 대사 초안' 6화
   7화부터는 아직 없음(q_v8 뒤에 갈 곳을 열지 않음). 도시 사람들의 초상화는 준비 전이라 이름만 나옴 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), SC = AU.Scene, CITY = "d_city", ROOM = "d_room", NIGHT = "d_city_night", CAMP = "d_oldcamp";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const SB = { name: "사바", portrait: "pt_saba" }, AD = { name: "아딜", portrait: "pt_adil" }, who = (name, pt) => ({ name, portrait: pt || "" });
  const GATE = who("문지기", "pt_tm_gate"), BREAD = who("빵을 든 아주머니", "pt_tm_bread"), MASON = who("물통을 멘 노인", "pt_tm_mason"), MOM = who("세 아이의 어머니", "pt_tm_mother"), MAN = who("줄 선 남자", "pt_tm_man"), WOMAN = who("줄 선 여자", "pt_tm_woman"), CLERK = who("상회 사람", "pt_tm_clerk"), YOUTH = who("젊은이", "pt_tm_youth"), BAN = who("모래 도적");
  const S_ = () => AU.G && AU.G.S, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };   // 지금 하는 단계(진행 중이 아니면 -1)
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn });
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50);

  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  for (const n of ["mason", "bread", "mother", "clerk", "gate", "man", "woman", "youth"]) { IMG("npc_tm_" + n, "char/npc_tm_" + n + ".webp"); IMG("pt_tm_" + n, "portrait/npc_tm_" + n + ".webp"); }
  IMG("npc_adil", "char/npc_adil.webp"); IMG("pt_adil", "portrait/npc_adil.webp"); IMG("d_room", "bg/d_room.webp"); IMG("tamaris_night", "bg/tamaris_night.webp");
  IMG("ob_well_lid", "object/well_lid.webp"); IMG("ob_well_wax", "object/well_wax.webp"); IMG("ob_board_tm", "object/board_tamaris.webp");

  /* ---------- 사람들 ---------- */
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: "", idle }, more || {}); };
  N("tm_gate", "문지기", "성문지기", "npc_tm_gate", ["어서 오시오! 첫 잔은 상회가 냅니다.", "해가 지면 성문을 닫소. 도적 때문에 말이오."], { portrait: "pt_tm_gate" });
  N("tm_bread", "빵을 든 아주머니", "빵집 주인", "npc_tm_bread", ["배고프면 언제든 들러요.", "오늘 빵은 벌써 다 나갔네. 내일은 더 구워야지."], { portrait: "pt_tm_bread" });
  N("tm_mason", "물통을 멘 노인", "늙은 석공", "npc_tm_mason", ["무릎이 먼저 우물까지의 거리를 재지.", "고마운 분들이지. 고맙고말고."], { portrait: "pt_tm_mason" });
  N("tm_mother", "세 아이의 어머니", "주민", "npc_tm_mother", ["...애들이 자고 있어요."], { portrait: "pt_tm_mother" });
  N("tm_man", "줄 선 남자", "주민", "npc_tm_man", ["아직도 앞에 열둘이나 있네."], { portrait: "pt_tm_man" });
  N("tm_woman", "줄 선 여자", "주민", "npc_tm_woman", ["물통 바닥이 보이면 잠이 안 와요."], { portrait: "pt_tm_woman" });
  N("tm_clerk", "상회 사람", "녹스 상회", "npc_tm_clerk", ["밀지 마세요. 녹스 상회는 한 분도 빈손으로 보내지 않습니다."], { portrait: "pt_tm_clerk" });
  N("tm_youth", "젊은이", "주민", "npc_tm_youth", ["일자리는 늘 부족해요. 상회 말고는 뽑는 데가 없거든요."], { portrait: "pt_tm_youth" });
  N("dt_adil", "아딜", "물장수", "npc_adil", ["물 사세요, 물! 줄 안 서는 물!", "제 귀는 비싸지만, 수다는 공짜예요."], { portrait: "pt_adil" });
  N("room_saba", "사바", "길드 지부장", "saba", ["천천히 보시오. 급할 것 없소."], { portrait: "pt_saba" });
  AU.idlePhase("tm_youth", [[(S) => S.flags.choice_job_notice === "tear", ["공고가 없어졌네요. 상회가 내일 또 붙이겠죠, 뭐."]], ["q_v7", ["호위 일이요? 저도 다음엔 가 볼까 해요. 두 배잖아요."]]]);
  AU.idlePhase("dt_adil", [["q_v8", ["조용히, 조용히. 여긴 귀가 많아요. 제 귀 말고도요.", "그 표시, 진짜 찾았어요? ...그럼 살아 있을 수도 있겠네요."]]]);
  AU.idlePhase("d_branch", [["q_v8", ["야영지에서 무엇을 보았는지는 문을 닫고 이야기합시다.", "상회를 묻지 말고 물을 물으라 했소. 잘 듣고 온 모양이오."]]]);

  /* ==================== 5화 끝. 고마운 도시 타마리스(q_v3에 끼움) ==================== */
  const last3 = (lines) => (r) => (r && [0, 1, 2].filter((i) => r.prog[i]).length === 2 ? lines.concat([L(HERO, "(다들 웃고 있다. 이 도시는 정말로 고마워하고 있어. ...내가 잘못 짚은 걸까?)")]) : lines);
  const v3 = AU.QUESTS.q_v3;
  v3.desc = "파블로스가 말한 길드 지부로 갑니다. 가는 길에 도시 사람들의 이야기를 들어 보세요.";
  v3.objectives = [
    { kind: "talk", target: "tm_gate", label: "성문의 문지기와 이야기하기", lines: last3([L(GATE, "어서 오시오! 목부터 축이시오. 첫 잔은 상회가 냅니다."), L(GATE, "십 년 전 가뭄 때 이 도시는 끝난 줄 알았지. 상회가 물길을 대 줘서 산 거야.")]) },
    { kind: "talk", target: "tm_bread", label: "바자르의 아주머니와 이야기하기", lines: last3([L(BREAD, "처음 왔수? 저 초록 돔에 가 봐요. 배고픈 사람은 그냥 보내질 않아. 자, 이것도 하나 들고 가고."), L(HERO, "고맙습니다. 얼마예요?"), L(BREAD, "됐어요. 나도 그냥 받은 밀가루인걸.")]) },
    { kind: "talk", target: "tm_mason", label: "우물가의 노인과 이야기하기", lines: last3([L(MASON, "고마운 분들이지. 고맙고말고. ...값이 좀 올랐을 뿐이야."), "노인이 물통을 내려놓고 숨을 고릅니다. 물은 바닥에서 한 뼘밖에 차 있지 않습니다."]) },
    { kind: "deliver", item: "guild_writ", target: "d_branch", after: true }];
  v3.deliver.d_branch = [
    "포르투 노바의 파견증...? 카시안 그 친구, 결국 사람을 보냈군. 타마리스 지부장 사바요.",
    "레안드로 일행? 기억하오. 석 달 전 여기서 도착 신고를 하고, 사흘 뒤 새 호위 일을 맡았지.",
    L(null, "사바가 말을 멈추고 일어나 문을 닫습니다."),
    "다들 칭찬하지요? 나도 그랬소. 석 달 전까지는.",
    "의뢰인은... 녹스 상회. 저 거리 끝 초록 돔의 주인이오.",
    L(HERO, "(초록 돔... 녹스 상회.)"),
    "이 도시에서 녹스 상회를 모르는 사람은 없소. 물길을 대고, 굶는 이들에게 빵을 나눠 주고, 길드보다 돈을 잘 주는 곳이니까.",
    "그런데 그 상회의 호위 일을 맡고 돌아온 모험가는... 내가 아는 한 아무도 없소.",
    "조심하시오. 이 도시에선 녹스 상회를 나쁘게 말하는 쪽이 오히려 쫓겨나오.",
    L(HERO, "(초록 밀랍, 사라진 모험가들, 그리고 녹스 상회. 여기서부터는 직접 확인해야 한다.)"),
    "상회를 물으면 문이 닫힐 거요. 물을 물으시오. 이 도시 사람은 누구나 물 이야기는 하니까.",
    L(HERO, "(물. 카야도, 제페토도, 늙은 마부도 물을 말했다.)"),
    L(null, "창밖에서 물장수의 종소리가 들립니다.")].map((x) => (x.npc === null ? x.t : typeof x === "string" ? L(SB, x) : x));
  v3.after = ["2막 1장 '모래 대상로'가 끝났습니다. 사바에게 다시 말을 걸면 다음 이야기가 이어집니다."];

  /* ==================== 도시(낮): 때에 따라 서 있는 사람이 바뀜 ==================== */
  const city = AU.MAPS[CITY], base = Object.getOwnPropertyDescriptor(city, "npcs").get, basePortals = city.portals, HOUSE = [2343, 2590, 3445], ADIL = 2060, FOUNT = 1844, BOARD = 1040;
  const met3 = () => { const r = rec("q_v3"); return !r || r.state !== "active" || [0, 1, 2].every((i) => r.prog[i]); };
  const inRoom = () => { const s = step("q_v4"); return s === 0 || s === 1; };   // 손님방을 살피는 동안 사바는 지부 안에 있음
  get(city, "npcs", () => {
    const water = qs("q_v5") === "active", line = step("q_v4") === 2 || step("q_v4") === 3, notice = qs("q_v7") === "active";
    let n = base.call(city); if (!met3() || inRoom()) n = n.filter((v) => v.id !== "d_branch");
    n = n.concat([{ id: "tm_gate", x: 560 }, { id: "tm_bread", x: water ? HOUSE[0] : 900 }, { id: "tm_mason", x: water ? HOUSE[1] : line ? 1400 : 1680 }]);
    if (water) n.push({ id: "tm_mother", x: HOUSE[2] });
    if (line) n.push({ id: "tm_woman", x: 1535 }, { id: "tm_man", x: 1670 }, { id: "tm_clerk", x: 1805 });
    if (rec("q_v4") && !inRoom()) n.push({ id: "dt_adil", x: ADIL });
    if (rec("q_v7")) n.push({ id: "tm_youth", x: 1180 }); if (notice) n.push({ id: "tm_man", x: 1290 });
    return n;
  });
  const P_ROOM = { x: 3080, to: ROOM, toX: 200, label: "길드 지부 손님방" }, P_NIGHT = { x: ADIL + 110, to: NIGHT, toX: ADIL, label: "해가 진 골목" }, P_CAMP = { x: 330, to: CAMP, toX: 160, label: "남쪽 길(버려진 야영지)" };
  get(city, "portals", () => basePortals.concat(inRoom() ? [P_ROOM] : [], qs("q_v6") === "active" ? [P_NIGHT] : [], rec("q_v8") ? [P_CAMP] : []));
  get(city, "hint", () => (step("q_v4") === 2 ? "분수 앞의 긴 줄로 가세요" : step("q_v7") === 0 ? "바자르의 공고판으로 가세요" : undefined));
  city.spots.push(
    { id: "tm_closed", ambient: true, x: 3080, label: "길드 지부의 문", lines: ["문이 잠겨 있습니다. 문패 밑에 '곧 돌아옴'이라고 적혀 있습니다.", "(기다리는 동안 도시 사람들과 이야기해 보자.)"], get needFlag() { return met3() ? "never" : null; } },
    { id: "wl_line", img: "ob_none", x: 1290, kind: "investigate", verb: "줄 서기", label: "우물가의 줄", lines: [
      "분수를 끼고 긴 줄이 늘어서 있습니다. 줄 끝에 서서 앞뒤 사람들의 말을 듣습니다.",
      L(MAN, "오늘은 한 통에 은화 두 닢이라군."),
      L(WOMAN, "작년엔 한 닢이었는데. ...그래도 안 나오는 것보단 낫지."),
      L(CLERK, "밀지 마세요. 녹스 상회는 한 분도 빈손으로 보내지 않습니다. 돈이 모자라면 이름만 적고 가세요."),
      L(HERO, "(이름을 적는다... 물을 외상으로 사는 거구나.)"),
      L(AD, "어이, 거기 손님! 줄 서다 말라 죽겠어요. 제 물 사세요, 제 물. 조금 더 비싸고, 줄은 안 서도 되는 물!")] },
    { id: "nb_board", img: "ob_none", x: BOARD, kind: "investigate", verb: "읽기", label: "공고판", lines: [
      "공고판 앞에 젊은이들이 모여 있습니다.",
      "'호위 모집. 일당 두 배, 먹고 잘 곳 줍니다. 오래 일할 분 환영. 녹스 상회.' 아래쪽에 초록 밀랍이 찍혀 있습니다.",
      L(HERO, "(\"밤에 상자 몇 개만 나르면 일당을 세 배 준다길래.\" 레오도 그렇게 따라나섰다.)")] });
  SC.gate(city.spots.find((s) => s.id === "wl_line"), () => step("q_v4") === 2);

  /* ==================== 6-1. 지부의 첫 아침 ==================== */
  const room = AU.MAPS[ROOM] = {
    name: "길드 지부 손님방", bg: "d_room", width: 1279, safe: true, hidden: true, start: 200, platforms: [{ x: 0, y: 590, w: 1279 }], ropes: [], spawns: [], bgm: "guild", npcs: [{ id: "room_saba", x: 330 }],
    portals: [{ x: 90, to: CITY, toX: 3080, label: "밖으로" }],
    spots: [{ id: "rm_beds", img: "ob_none", x: 845, kind: "investigate", label: "나란한 침대 셋", lines: [
      "침대 셋이 나란히 놓여 있습니다. 이불은 반듯하게 개어져 있고, 바닥에는 모래 한 알 없습니다.",
      L(HERO, "(석 달을 비워 둔 방인데 먼지가 없다. 누가 치웠지?)")] }],
    area: { desc: "타마리스 길드 지부의 손님방입니다. 석 달 전 레안드로 일행 셋이 이 방에 묵었습니다." }
  };
  AU.AREA_LINKS.push([CITY, ROOM]);

  /* ==================== 6-3. 물 세 통: 계속 걸으면 출렁이고, 넘치면 물이 쏟아짐 ==================== */
  const W3 = { water: 100, slosh: 0, warned: false, view: 0, busy: false }, carrying = () => qs("q_v5") === "active" && step("q_v5") < 3;
  SC.water = W3;
  city.slowAt = () => (carrying() ? 0.8 : 1);
  const refill = () => { W3.water = 100; W3.slosh = 0; W3.warned = false; };
  const drawJar = (ctx, x, y, sw, lv) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(sw); ctx.strokeStyle = "#6B4A2C"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-9, 26); ctx.moveTo(0, 0); ctx.lineTo(9, 26); ctx.stroke();
    ctx.fillStyle = "#B8683A"; ctx.strokeStyle = "#4A2816"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-9, 26); ctx.lineTo(9, 26); ctx.bezierCurveTo(22, 34, 19, 58, 9, 64); ctx.lineTo(-9, 64); ctx.bezierCurveTo(-19, 58, -22, 34, -9, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#EBCF9A"; ctx.fillRect(-15, 42, 30, 4); ctx.fillStyle = "#58B4D8"; ctx.beginPath(); ctx.ellipse(0, 27, 8, 3, 0, 0, 7); if (lv > 2) ctx.fill(); ctx.restore();
  };
  const cityDeco = (ctx, W, layer) => {
    const t = W.time;
    if (layer === "back" && AU.Img.has("ob_board_tm")) { const im = AU.Img.get("ob_board_tm"), h = 190, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, BOARD - w / 2, 596 - h, w, h); }
    if (layer !== "front" || !carrying() || W.mapId !== CITY) return;
    const p = W.player, by = p.y - 88, k = Math.abs(p.vx) > 20 ? Math.sin(t * 9) * (0.08 + W3.slosh * 0.22) : Math.sin(t * 5) * W3.slosh * 0.16;
    ctx.save(); ctx.strokeStyle = "#5A3A20"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x - 50, by + 3); ctx.quadraticCurveTo(p.x, by - 7, p.x + 50, by + 3); ctx.stroke(); ctx.strokeStyle = "#A9744A"; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    drawJar(ctx, p.x - 48, by + 3, k, W3.water); drawJar(ctx, p.x + 48, by + 3, -k, W3.water);
    if (W3.slosh > 0.8) for (let i = 0; i < 6; i++) { const q = (t * 2.2 + i / 6) % 1, s = i % 2 ? 1 : -1; ctx.fillStyle = "rgba(104,190,226," + (1 - q) + ")"; ctx.beginPath(); ctx.arc(p.x + s * (52 + q * 22), by + 26 - Math.sin(q * 3.1) * 18 + q * 40, 3.4, 0, 7); ctx.fill(); }
    W3.view += (W3.water - W3.view) * 0.15;
    const bw = 130, x = p.x - bw / 2, y = p.y - 196, bar = (yy, v, c, lab) => { ctx.fillStyle = "rgba(255,255,255,.2)"; W.rr(ctx, x + 44, yy, bw - 44, 9, 4.5); ctx.fill(); ctx.fillStyle = c; W.rr(ctx, x + 44, yy, Math.max(6, (bw - 44) * v), 9, 4.5); ctx.fill(); ctx.fillStyle = "#FFF4DC"; ctx.fillText(lab, x + 38, yy + 5); };
    ctx.save(); ctx.fillStyle = "rgba(30,22,15,.78)"; W.rr(ctx, x - 10, y - 8, bw + 20, 42, 12); ctx.fill(); ctx.font = "700 12px 'Noto Sans KR', sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    bar(y, W3.view / 100, "#5CB9E0", "물"); bar(y + 18, W3.slosh, W3.slosh > 0.8 ? "#E8604A" : W3.slosh > 0.55 ? "#EDB94A" : "#8FCB8A", "출렁임"); ctx.restore();
  };
  city.deco = cityDeco;
  const spill = () => {
    W3.busy = true; AU.UI.say(AD, ["항아리가 텅 비어 버렸습니다. 분수까지 돌아가 물을 다시 채웁니다.", L(AD, "괜찮아요, 괜찮아. 저도 첫날엔 신발에다 다 부었어요. 두어 걸음 걷고, 한숨 쉬고. 그게 요령이에요.")], { end: () => { refill(); W3.busy = false; AU.World.travel(CITY, ADIL - 70); } });
  };
  SC.on(CITY, {
    enter() { refill(); W3.busy = false; if (carrying()) SC.when(() => { if (carrying()) AU.G.toast("잠깐씩 멈춰 서면 출렁임이 가라앉습니다. 빨간색이 되면 물이 쏟아집니다.", "info"); }, 900); },
    tick(W) {
      const p = W.player; if (!carrying() || W3.busy || W.isBlocked() || p.dead) return;
      const dt = 0.1, air = !p.onGround, mv = Math.abs(p.vx) > 30;
      W3.slosh = Math.max(0, Math.min(1, W3.slosh + (p.dashT > 0 ? 1 : air ? 0.22 : mv ? 0.4 * dt : -1.3 * dt)));
      if (W3.slosh > 0.8) { W3.water = Math.max(0, W3.water - 17 * dt); if (!W3.warned) { W3.warned = true; AU.G.toast("물이 쏟아집니다! 잠깐 멈춰 서세요.", "warn"); } }
      if (W3.water <= 0) spill();
    }
  });
  const house = (lines) => () => { W3.slosh = 0; return lines; };

  /* ==================== 6-4. 뚜껑 덮인 우물(밤) ==================== */
  const WELLS = [[1040, "ob_well_lid"], [2040, "ob_well_wax"], [3010, "ob_well_lid"]], nAdil = { id: "dt_adil", x: ADIL - 1100 };
  const night = AU.MAPS[NIGHT] = {
    name: "해가 진 타마리스", bg: "tamaris_night", width: 4240, safe: true, hidden: true, start: 700, platforms: [{ x: 0, y: 590, w: 4240 }], ropes: [], spawns: [], bgm: "valley", npcs: [nAdil],
    portals: [{ x: 60, to: CITY, toX: ADIL, label: "그만 돌아가기" }],
    deco: (ctx, W, layer) => { if (layer === "back") for (const [x, k] of WELLS) if (AU.Img.has(k)) { const im = AU.Img.get(k), w = 170, h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.filter = "brightness(.62) saturate(.8)"; ctx.drawImage(im, x - w / 2, 598 - h, w, h); ctx.restore(); } },
    glow: () => WELLS.map(([x]) => ({ x, y: 470, r: 150, a: 0.22, c: "150,180,255" })),
    spots: [
      { id: "ng_flag", ambient: true, x: 1720, label: "초록 깃발을 단 집", lines: ["문 앞에 초록 깃발이 걸려 있고, 가득 찬 물통 두 개가 놓여 있습니다.", "깃발이 없는 옆집 문 앞의 물통은 비어 있습니다."] },
      { id: "wl_a", img: "ob_none", x: WELLS[0][0], kind: "investigate", label: "못 박힌 우물", lines: [
        "두꺼운 나무 뚜껑이 단단히 못 박혀 있습니다. '위험, 마른 우물. 녹스 상회가 안전하게 막았습니다.'",
        L(HERO, "(못이 바깥에서만 박혔다. 사람이 빠질까 봐 막은 게 아니라, 열지 못하게 막은 손이다.)")] },
      { id: "wl_b", img: "ob_none", x: WELLS[1][0], kind: "investigate", label: "밀랍을 두른 우물", portrait: "pt_adil", lines: [
        "뚜껑 가장자리에 초록 밀랍이 둘러 있습니다. 밀랍은 해마다 새로 찍은 듯 여러 겹입니다.",
        L(HERO, "마른 우물에 왜 해마다 밀랍을 다시 찍을까요?"),
        L(AD, "젊은 분이 저보다 빠르시네. 전 그 질문을 하는 데 삼 년 걸렸는데.")] },
      { id: "wl_c", img: "ob_none", x: WELLS[2][0], kind: "investigate", label: "골목 끝의 우물", portrait: "pt_adil",
        listen: { dur: 8, fragments: ["...쏴아.", "...쏴아아.", "...깡.", "...깡. ...깡. ...깡."], tx: { start: "(뚜껑에 귀를 대고 숨을 죽였다.)", tip: "Space를 누르고 있으면 우물에 귀를 기울여요. 야경꾼의 등불이 이쪽을 비추면(눈 표시가 빨개지면) 손을 떼고 숨으세요.", look: "야경꾼의 등불이 다가온다! 손을 떼고 숨으세요", miss: "(등불이 스쳐 갔다! 얼른 숙였다. 다시 귀를 대 보자.)", who: "우물 아래" } },
        lines: [
          L(HERO, "(물이다. 물이 흐르고 있다. 그것도 아주 많이.)"),
          L(HERO, "(그리고 쇠로 돌을 치는 소리. 하나가 아니다. 여럿이다.)"),
          L(HERO, "아딜 씨. 이 우물은 마른 게 아니에요."),
          L(AD, "쉿. ...저도 알아요. 그래서 매일 밤 여기 앉아서, 무슨 소리가 나나 듣거든요."),
          L(HERO, "매일 밤이요?"),
          L(AD, "내일 아침에 공고판이나 보세요. 일당 좋은 일자리가 하나 나붙을 거예요. 아주 좋은 일자리가.")],
        onDone: (W) => setTimeout(() => { if (W.mapId === NIGHT) W.travel(CITY, 1330); }, 100) }],
    area: { desc: "해가 지면 바자르의 등불도 꺼집니다. 골목마다 뚜껑이 덮인 옛 우물이 남아 있습니다." }
  };
  get(night, "hint", () => ["▶ 가까운 옛 우물부터 살펴보세요", "▶ 오른쪽 다음 우물로 가세요", "▶ 골목 끝의 우물로 가세요"][step("q_v6")]);
  { const sp = (id) => night.spots.find((s) => s.id === id); SC.gate(sp("wl_b"), () => got("q_v6", "wl_a")); SC.gate(sp("wl_c"), () => got("q_v6", "wl_b")); }
  AU.AREA_LINKS.push([CITY, NIGHT]);
  SC.on(NIGHT, {
    enter(W) {
      SC.place(nAdil, Math.max(140, W.player.x + 120)); const S = S_(); if (qs("q_v6") !== "active" || S.flags.night6_open) return;
      SC.when(() => AU.UI.say(AD, [L(AD, "자, 듣고 오셨죠? 첫 집은 고맙다 하고, 둘째 집은 이상하다 하고, 셋째 집은 문을 잠그죠. 이 도시가 딱 그래요."), L(AD, "이쪽이에요. 옛 우물이 셋 남아 있거든요. 발소리는 작게.")], { end: () => { S.flags.night6_open = true; AU.G.save("story"); } }), 700);
    },
    tick() { SC.follow(nAdil, 110); }
  });

  /* ==================== 6-6. 버려진 야영지 ==================== */
  const M = AU.MONSTERS, FOES = [900, 1180, 1500, 1720, 1980, 2240];
  M.c_bandit = Object.assign({}, M.d_bandit, { name: "모래 도적", lv: 16, hp: 450, atk: 52, exp: 700, noRespawn: true });
  const killed = () => { const r = rec("q_v8"); return r ? (r.state === "done" ? FOES.length : r.prog[0] || 0) : 0; };
  const camp = AU.MAPS[CAMP] = {
    name: "버려진 야영지", bg: "east_camp", width: 2560, safe: false, start: 160, platforms: [{ x: 0, y: 590, w: 2560 }, { x: 980, y: 486, w: 180, thin: true, skin: "pf_sand" }, { x: 1840, y: 486, w: 200, thin: true, skin: "pf_sand" }], ropes: [], spawns: [], noMonster: [0, 420], bgm: "east_field", npcs: [],
    portals: [{ x: 50, to: CITY, toX: 420, label: "타마리스" }],
    deco: (ctx, W, layer) => { if (layer === "back" && step("q_v8") === 2) { ctx.save(); ctx.translate(1660, 588); ctx.fillStyle = "rgba(40,20,10,.3)"; ctx.beginPath(); ctx.ellipse(0, 4, 26, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#8A5A34"; ctx.strokeStyle = "#3A2212"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-6, -26); ctx.bezierCurveTo(-30, -16, -24, 4, 0, 4); ctx.bezierCurveTo(24, 4, 30, -16, 6, -26); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(10, -34); ctx.lineTo(5, -25); ctx.lineTo(-5, -25); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#3FA35B"; ctx.strokeStyle = "#1D5A30"; ctx.beginPath(); ctx.arc(0, -23, 6.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); } },
    spots: [
      { id: "oc_fire", img: "ob_none", x: 734, kind: "investigate", label: "꺼진 모닥불", lines: [
        "재 속에 타다 만 공고문이 남아 있습니다. '오래 일할 분'이라는 글자 밑에 누군가 줄을 그어 두었습니다.",
        L(HERO, "(여기서 이미 이상하다고 생각한 거다. 그런데도 갔다.)")] },
      { id: "oc_packs", img: "ob_none", x: 2230, kind: "investigate", label: "배낭 세 개", lines: ["하나에는 검 손질 기름, 하나에는 방패 끈, 하나에는 지도 여러 장이 들어 있습니다. 짐은 두고 사람만 떠났습니다."] },
      { id: "oc_mark", img: "ob_none", x: 1280, kind: "investigate", label: "돌에 새긴 표시", cuts: [{ at: 0, src: "assets/cut/leandro_mark.webp" }, { at: 3, src: null }], lines: [
        "바위 뒷면에 세모가 새겨져 있습니다. 한쪽 귀가 떨어져 있고, 안에는 점 하나. 꼬리가 길게 뻗어 있습니다.",
        L(HERO, "(귀가 떨어진 세모. 레안드로 씨다. 점이 있으니 이때는 살아 있었고, 꼬리는... 사막 쪽이 아니잖아?)"),
        L(HERO, "(도시 쪽이다. 호위 일을 나간 사람들이 도시 안으로 돌아갔어.)")] },
      { id: "oc_purse", img: "ob_none", x: 1660, kind: "investigate", label: "떨어진 돈주머니", lines: [
        "쓰러진 도적의 허리에서 돈주머니가 떨어집니다. 묶은 끈 위에 초록 밀랍이 찍혀 있습니다.",
        L(HERO, "이 밀랍... 당신들, 상회에서 돈을 받았어?"),
        L(BAN, "우린... 훔친 적 없어. 받아 오라는 걸 받으러 갔을 뿐이야. 성문을 지나는 짐은 문지기가 다 적으니까, 적히기 전에 가져오라고."),
        L(HERO, "(첫날 밤, 그 상자 하나만 노리던 이유. 빼앗으러 온 게 아니라 찾으러 온 거였다.)"),
        L(HERO, "(도적을 풀어 길을 무섭게 만들고, 초록 깃발을 파는 것도 같은 손. 길을 막은 쪽과 지켜 준 쪽이 같았어.)")] }],
    area: { desc: "대상들이 버리고 떠난 천막촌입니다. 상회의 수레가 새 호위들을 태우던 곳이라고 합니다." }
  };
  get(camp, "hint", () => ["야영지의 도적을 쫓아내세요", "야영지를 살펴보세요", "떨어진 돈주머니를 살펴보세요"][step("q_v8")]);
  for (const s of camp.spots) SC.gate(s, () => step("q_v8") === (s.id === "oc_purse" ? 2 : 1));
  AU.AREA_LINKS.push([CITY, CAMP]);
  SC.on(CAMP, { enter(W) { if (step("q_v8") === 0) FOES.slice(killed()).forEach((x) => W.spawn("c_bandit", x, undefined, Math.max(440, x - 160), Math.min(2500, x + 160), "camp6")); } });
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === CAMP ? { map: CAMP, x: 160, text: "야영지 들머리에서 다시 일어났습니다." } : old(id)); }

  /* ---------- 아이템: 물을 쏟지 않고 걷는 신발(이야기를 따라가면 강해지도록) ---------- */
  AU.ITEMS.boots_water = { name: "물장수의 신발", type: "equip", slot: "shoes", reqLv: 15, rarity: "rare", sell: 0, stats: { hp: 60, dodge: 3, def: 10 }, look: { h: 32, s: 0.5, v: 1.05 }, desc: "아딜이 신던 바닥 두꺼운 신발입니다. 모래에서도 돌바닥에서도 발이 흔들리지 않습니다." };

  /* ==================== 퀘스트 ==================== */
  const main = (o) => Object.assign({ type: "main", minLevel: 15, autoDone: true, stepwise: true }, o);
  Object.assign(AU.QUESTS, {
    q_v4: main({
      title: "지부의 첫 아침", giver: "d_branch", pre: ["q_v3"], area: ROOM, noWhere: true, next: "q_v5",
      desc: "레안드로 일행이 묵었던 방을 살피고, 바르샤가 알려 준 물장수 아딜을 찾아 우물가로 가세요.",
      objectives: [{ kind: "investigate", targets: ["rm_beds"], label: "손님방 살피기" },
        { kind: "talk", target: "room_saba", after: true, label: "사바에게 묻기", lines: [
          L(HERO, "방이 아주 깨끗하네요. 누가 정리했나요?"),
          L(SB, "손님 방이니 치우는 것이 당연하지. (눈을 돌리며) 남기고 간 것은 없었소."),
          L(HERO, "떠나던 날, 뭐라고 하던가요?"),
          L(SB, "...좋은 일을 소개받았다고. 돌아오면 한턱내겠다고 했소."),
          L(HERO, "누구에게서요?"),
          L(SB, "물을 물으라고 했지, 나를 물으라고 하지는 않았소. 우물가로 가 보시오. 이 시간이면 줄이 길 거요."),
          L(HERO, "(거짓말은 아니다. 하지만 다 말한 것도 아니다.)")] },
        { kind: "investigate", targets: ["wl_line"], label: "우물가의 줄에 서 보기" },
        { kind: "talk", target: "dt_adil", after: true, label: "물장수 아딜과 이야기하기", lines: [
          L(HERO, "아딜 씨 맞죠? 포르투 노바의 바르샤 씨가 찾아가 보라고 했어요."),
          "출렁이던 물항아리가 뚝 멈춥니다.",
          L(AD, "...그 사람, 아직도 왼손 장갑 안 벗어요?"),
          L(HERO, "네? ...네, 그런 것 같아요."),
          L(AD, "그럼 진짜네. 좋아요. 근데 제 귀는 비싸요. 은화는 안 받고, 다리를 받아요."),
          L(HERO, "다리요?"),
          L(AD, "물 세 통. 주택가 세 집. 쏟지 말고 갖다 주세요. 가면서 귀도 좀 열어 두시고요.")] }],
      offer: [L(SB, "먼 길이었소. 손님방이 하나 비어 있으니 오늘은 지부에서 쉬시오."),
        "다음 날 아침, 물지게 부딪치는 소리에 눈을 뜹니다.",
        L(SB, "잘 잤소? 이 도시는 닭보다 물지게 소리가 먼저 깨우지."),
        L(HERO, "레안드로 씨 일행이 묵었던 방을 볼 수 있을까요?"),
        L(SB, "...복도 끝이오. 열쇠는 여기.")],
      reminder: ["우물가로 가 보시오. 이 시간이면 줄이 길 거요."],
      reward: { exp: 5000, silver: 100, items: [] }
    }),
    q_v5: main({
      title: "물 세 통", giver: "dt_adil", pre: ["q_v4"], area: CITY, next: "q_v6",
      desc: "아딜의 물을 주택가 세 집에 나릅니다. 계속 걸으면 물이 출렁이니 중간중간 멈춰 서세요. 물이 다 쏟아지면 분수에서 다시 채웁니다.",
      objectives: [
        { kind: "talk", target: "tm_bread", label: "첫째 집에 물 나르기", lines: house([
          L(BREAD, "어제 그 나그네네! 물도 나르고, 기특해라. 이 빵 좀 가져가요."),
          L(BREAD, "상회에서 보낸 밀가루로 구운 거예요. 가뭄 때 우리 애가 그 물로 살았지. 난 그 사람들 욕하는 소리는 못 들어요.")]) },
        { kind: "talk", target: "tm_mason", after: true, label: "둘째 집에 물 나르기", lines: house([
          L(MASON, "거기 내려놓게. 옛날엔 이 집 마당에도 우물이 있었네. 내가 직접 돌을 쌓았지."),
          L(HERO, "지금은요?"),
          L(MASON, "말랐지. 초록 돔이 선 그해에 열한 곳이 한꺼번에. ...이상하지 않나? 가뭄 때도 우물은 하나씩 말랐거든.")]) },
        { kind: "talk", target: "tm_mother", after: true, label: "셋째 집에 물 나르기", lines: house([
          "문이 조금 열리고, 아이 셋이 어머니 뒤에서 고개를 내밉니다.",
          L(MOM, "상회에서 보낸 분인가요?"),
          L(HERO, "아니요. 아딜 씨 심부름이에요."),
          "어머니가 거리를 살피고 문을 걸어 잠급니다.",
          L(MOM, "남편이 상회 호위로 갔어요. 한 달만 다녀오면 물값을 다 갚는다고. 작년 겨울이에요."),
          L(MOM, "상회에 물어봤더니, 먼 데서 돈을 잘 벌고 있대요. 그런데 매달 오는 편지의 글씨가... 그이 글씨가 아니에요."),
          L(HERO, "다른 사람에게는 말해 보셨어요?"),
          L(MOM, "말하면 물이 끊겨요. 옆집이 그랬어요."),
          L(HERO, "(같은 골목인데, 문 안의 이야기가 이렇게 다르다.)")]) },
        { kind: "talk", target: "dt_adil", after: true, label: "아딜에게 돌아가기", lines: [
          L(AD, "세 통 다요? 이야, 다리가 쓸 만하시네. 이건 다릿값이에요. 제가 신던 건데, 물장수 신발은 안 미끄러지거든요."),
          L(AD, "귀로 들은 얘기는 해가 지면 해요. 낮에는 우물도 듣거든요.")] }],
      offer: [L(AD, "물 세 통. 주택가 세 집. 쏟지 말고 갖다 주세요.")], reminder: ["두어 걸음 걷고, 한숨 쉬고. 그게 요령이에요."],
      reward: { exp: 8000, silver: 150, items: [["boots_water", 1]] }
    }),
    q_v6: main({
      title: "뚜껑 덮인 우물", giver: "dt_adil", pre: ["q_v5"], area: NIGHT, next: "q_v7",
      desc: "해가 진 뒤 아딜과 함께 옛 우물 세 곳을 살핍니다.",
      objectives: [{ kind: "investigate", targets: ["wl_a"], label: "첫째 우물 살피기" }, { kind: "investigate", targets: ["wl_b"], label: "둘째 우물 살피기" }, { kind: "investigate", targets: ["wl_c"], label: "셋째 우물에 귀 대기" }],
      offer: [L(AD, "해가 지면 다시 와요.")], reminder: ["발소리는 작게요."],
      reward: { exp: 7000, silver: 100, items: [["potion", 3]] }
    }),
    q_v7: main({
      title: "두 배 일당", giver: "dt_adil", pre: ["q_v6"], area: CITY, next: "q_v8",
      desc: "아딜이 말한 공고판을 봅니다. 바자르에 있습니다.",
      objectives: [{ kind: "investigate", targets: ["nb_board"], label: "공고판 읽기" }, { kind: "choice", id: "job_notice", target: "tm_youth", label: "젊은이에게 묻기" }],
      offer: [L(AD, "공고판 보셨어요?")], reminder: ["공고판은 바자르에 있어요."],
      choice: { prompt: [
        L(HERO, "이 공고, 석 달 전에도 붙어 있었나요?"),
        L(YOUTH, "늘 붙어 있어요. 그때는 길드 모험가 셋이 떼어 갔죠. 검을 찬 사람이랑, 방패 든 사람이랑, 지도를 거꾸로 보던 사람이요."),
        L(YOUTH, "남쪽의 버려진 야영지에서 모인다고 했어요. 거기서 상회 수레가 태워 간대요."),
        L(HERO, "(이 공고를 어떻게 할까?)")], options: [
        { label: "떼어 낸다.", flag: "tear", reply: ["공고를 떼어 접어 넣습니다.", L(HERO, "(적어도 오늘은 아무도 이걸 따라가지 않는다.)")] },
        { label: "그대로 둔다.", flag: "keep", reply: [L(HERO, "(떼면 상회가 눈치챈다. 지금은 모르는 척하자.)")] }] },
      reward: { exp: 3000, silver: 50, items: [] }
    }),
    q_v8: main({
      title: "버려진 야영지", giver: "dt_adil", pre: ["q_v7"], area: CAMP,
      desc: "석 달 전 레안드로 일행이 상회의 수레를 기다린 곳입니다. 타마리스 성문 옆 남쪽 길로 나가세요.",
      objectives: [{ kind: "kill", target: "c_bandit", count: FOES.length, label: "야영지의 도적 쫓아내기" }, { kind: "investigate", targets: ["oc_fire", "oc_packs", "oc_mark"], label: "야영지 살피기" }, { kind: "investigate", targets: ["oc_purse"], label: "돈주머니 살피기" }],
      offer: [L(AD, "남쪽 야영지요? 해가 기울면 도적들 자리예요.")], reminder: ["조심해서 다녀와요."],
      reward: { exp: 12000, silver: 300, items: [["potion", 5]] },
      after: ["6화 '물장수의 귀'가 끝났습니다. 다음 이야기는 준비 중입니다."]
    })
  });
  AU.NPCS.d_branch.quests.push("q_v4");
  AU.CHAPTERS.push({ act: 2, ch: 2, title: "물장수의 귀", ids: ["q_v4", "q_v5", "q_v6", "q_v7", "q_v8"] });
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("questStart", ({ id }) => {   // 대화가 끝나면 장면을 옮김
    if (id === "q_v4") go(ROOM, 200);
    if (id === "q_v5") { refill(); W3.view = 100; SC.when(() => AU.G.toast("물 세 통을 멨습니다. 계속 걸으면 출렁이니 잠깐씩 멈춰 서세요.", "info"), 300); }
    if (id === "q_v6") go(NIGHT, 700);
  }));
})();
