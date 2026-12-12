/* 12-11 7막 '바다의 몫'(남쪽 바다 · 꺼진 등대 섬). Lv.45~50.
   바르샤(6막 끝) → 길드장 카시안: 젊을 때 바다에 있었다, 남쪽 등대가 삼십 년째 꺼져 있다 → 갈매기호를 타고 안개 산호초(닻 표식 부표, 끊긴 줄의 물결무늬)
   → 난파선 무덤(카시안의 옛 배 바다제비호, 항해사 펠라의 일지 "돌아오면 불을 켜 둘게") → 카시안의 고백(선택: 해적 영웅의 후손, 등대를 두고 떠남)
   → 등대 아래 동굴(삼십 년치 기름 통, 꺼지지 않은 작은 등불, 살아 있던 펠라) → 재회 → 꺼진 등대, 보스 밤물결 제독 포르키스 → 해적의 봉인 조각(다섯째).
   설정 근거: 1막 부두 창고 상자의 물결무늬 불도장, 6막 바르샤 "카시안 영감, 젊을 때 뭘 했는지 물어본 적 있나?", 5막 아버지 "남은 봉인은 둘이다. 도적과 해적의 몫. 바다 쪽 이야기".
   주제: 떠난 사람도 돌아올 수 있다. 남은 사람은 불을 켜 두고 기다린다. 이름·대사·수치는 모두 임시. HP·공격력은 balance.js, 발판·장치는 terrain.js. */
window.AU = window.AU || {};
(function () {
  const A7 = AU.Act7 = {}, A2 = AU.Act2, M = AU.MONSTERS, W = 2560, OPEN = ["active", "ready", "done"];
  const L = (npc, t) => ({ npc, t }), P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const KA = { name: "길드장 카시안", portrait: "pt_porto_foreman" }, BA = { name: "정보상 바르샤", portrait: "pt_barsha" },
    PE = { name: "항해사 펠라", portrait: "pt_pela" }, PH = { name: "밤물결 제독 포르키스", portrait: "pt_phorkys" };
  AU.ASSETS.npc_pela = P("char/npc_pela"); AU.ASSETS.npc_pela_walk = { path: "assets/char/walk/npc_pela.webp", frames: 4, optional: true };
  AU.ASSETS.pt_pela = P("portrait/pela"); AU.ASSETS.pt_phorkys = P("portrait/phorkys");

  /* ---------- 적(HP·공격력은 balance.js가 다시 정함) ---------- */
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 900, atk: 100, def: 20, speed: 95, chase: 260, w: 70, h: 110, exp: 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1], ["enh_stone", 0.04]], color: "#3F6E7A", motion: "" }, spr, o); };
  M.coral_crab = mon("산호 집게", 46, A2.spr("coralcrab", 380, 200), { w: 110, h: 80, speed: 90 });
  M.fog_jelly = mon("안개 해파리", 47, A2.spr("fogjelly", 320, 190), { w: 80, h: 110, speed: 70 });
  M.drowned_sailor = mon("물에 잠긴 선원", 48, A2.spr("drowned", 340, 250), { motion: "swing", speed: 115 });
  M.barnacle_golem = mon("따개비 골렘", 49, A2.spr("barnacle", 420, 270), { w: 100, h: 150, speed: 60 });
  const boss = (n, cw, sw, o) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2", "_h"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s);
    return Object.assign({ chase: 1300, w: 90, h: 180, silverRate: 1, drops: [["potion", 1, 4, 6], ["enh_stone_hi", 1, 2, 3]], color: "#24485A", boss: true, motion: "swing", sprite: k, sw, refW: cw, hp: 9000, atk: 180, poses: { idle: k, walkA: k + "_w1", walkB: k + "_w2", windup: k + "_a1", attack: k + "_a2", hurt: k + "_h", down: k + "_h" } }, o); };
  M.phorkys = boss("phorkys", 560, 400, { name: "밤물결 제독 포르키스", lv: 50, speed: 100, w: 120, h: 230, exp: 60000, silver: [860, 980], patterns: ["slam", "wave", "lunge"], ragePatterns: ["wave", "chain", "slam", "wave"], slamR: 260, cd: 2, cdRage: 1.1, chargeSpd: 4, proj: "#4FB3C8" });

  /* ---------- 아이템 ---------- */
  Object.assign(AU.ITEMS, {
    seal_piece5: { name: "해적의 봉인 조각", type: "quest", img: "assets/item/seal_piece5.webp", desc: "해적의 가문이 등대 불빛 아래 지켜 온 봉인 조각입니다. 귀에 대면 먼 파도 소리가 납니다. 다섯 중 다섯 번째입니다." },
    pela_log: { name: "젖은 항해일지", type: "quest", img: "assets/item/pela_log.webp", desc: "기름종이로 싸 둔 바다제비호의 항해일지입니다. 마지막 장의 글씨만 유난히 또박또박합니다." }
  });

  /* ---------- 사람들 ---------- */
  AU.NPCS.barsha.quests.push("q_t1");
  AU.NPCS.porto_foreman.quests = AU.NPCS.porto_foreman.quests.concat(["q_t1", "q_t2", "q_t3", "q_t4", "q_t5", "q_t6", "q_t8", "q_ts1"]);
  AU.NPCS.pela = { name: "항해사 펠라", title: "꺼진 등대", tone: "ban", sprite: "npc_pela", portrait: "pt_pela", quests: ["q_t5", "q_t6", "q_t7", "q_ts2"],
    idle: ["등불은 크게 켤 필요 없어. 꺼지지만 않으면 돼.", "삼십 년 동안 바다는 하루도 같은 적이 없었지. 기다리는 건 지루하지 않았어.", "선장은 키를 잡을 때만 말이 없어. 그때가 제일 믿음직하지."] };
  const S0 = () => (AU.G && AU.G.S) || null, qs = (id) => { const S = S0(); return S && S.quests[id] ? S.quests[id].state : null; }, fl = (k) => { const S = S0(); return !!(S && S.flags[k]); };

  /* ---------- 맵 ---------- */
  const add = (id, o, w = W) => { AU.ASSETS[id] = AU.ASSETS[id] || P("bg/" + id); return AU.MAPS[id] = Object.assign({ bg: id, width: w, safe: false, platforms: [{ x: 0, y: 590, w }], ropes: [], npcs: [], spots: [], spawns: [], portals: [], start: 150, parent: "porto" }, o); };
  const XS = [420, 680, 940, 1200, 1460, 1720, 1980, 2240], all = (a, b) => XS.map((x, i) => ({ type: b && i >= 4 ? b : a, x })), rq = (q, t) => ({ reqQuest: q, reqIn: OPEN, reqText: t });
  const door = (from, x, id, req, back = 50) => { AU.MAPS[from].portals.push(Object.assign({ x, to: id, toX: back < 200 ? 150 : back - 100, label: AU.MAPS[id].name }, req || {})); AU.MAPS[id].portals.push({ x: back, to: from, toX: x > AU.MAPS[from].width - 200 ? x - 100 : x, label: AU.MAPS[from].name }); AU.AREA_LINKS.push([from, id]); };

  const deck = add("t_deck", { name: "갈매기호 갑판", safe: true, area: { desc: "카시안의 배 갈매기호입니다. 돛은 낡았지만 밧줄 매듭 하나하나가 단단합니다." } }, 1500);
  Object.defineProperty(deck, "npcs", { enumerable: true, get: () => (fl("a7_done") ? [{ id: "pela", x: 760, patrol: [660, 900] }] : qs("q_t5") === "done" || !qs("q_t2") ? [] : [{ id: "porto_foreman", x: 760, patrol: [660, 900] }]) });
  // 7막 동안(q_t2를 받은 뒤 ~ 7막 끝) 카시안은 길드에 없고 배에 있음. 동굴로 따라 들어간 뒤로는 동굴·등대에만 있음
  const GUILD_NPCS = AU.MAPS.guild_hall.npcs.slice(), atSea = () => !!(qs("q_t2") && !fl("a7_done"));
  Object.defineProperty(AU.MAPS.guild_hall, "npcs", { enumerable: true, configurable: true, get: () => (atSea() && !AU.lingerHere("guild_hall", (s) => !!s.q.q_t2 && !s.flags.a7_done) ? GUILD_NPCS.filter((n) => n.id !== "porto_foreman") : GUILD_NPCS) });   // 12-11 배를 띄우러 나간 건 플레이어가 길드를 나간 뒤(눈앞에서 사라지지 않게)
  // 12-11: 바다에 나가 있는 동안 카시안은 7막 일만 맡김(갑판에서 1막 심부름을 건네지 않도록)
  { const KQ = AU.NPCS.porto_foreman.quests; Object.defineProperty(AU.NPCS.porto_foreman, "quests", { enumerable: true, configurable: true, get: () => (atSea() ? KQ.filter((id) => /^q_t/.test(id)) : KQ), set: (v) => { KQ.length = 0; KQ.push(...v); } }); }
  // 12-11 평소 대사(idle)도 진행에 맞게: 7막 동안·7막 뒤 카시안, 6막 뒤 바르샤
  const idleBy = (id, pick) => { const I0 = (AU.NPCS[id].idle || []).slice(); Object.defineProperty(AU.NPCS[id], "idle", { enumerable: true, configurable: true, get: () => pick() || I0, set: (v) => { I0.length = 0; I0.push(...v); } }); };
  idleBy("porto_foreman", () => fl("a7_done") ? ["갈매기호는 이제 아침마다 나가네. 펠라가 뱃머리에서 바다를 보고, 키는 내가 잡지.", "장부에 한 줄 고쳐 적었네. '선원'이 아니라 '선장'이라고.", "바닷바람이 거세니 몸조심하게."] : atSea() ? ["키를 잡으니 손이 먼저 기억하는군. 삼십 년이 지났는데도.", "안개가 짙네. 발밑 조심하게."] : null);
  idleBy("barsha", () => fl("a6_done") ? ["장갑은 요즘 가끔 벗네. 시장 아이들이 고리를 보고도 무서워하지 않더군.", "니케가 시장 등불을 하나 더 늘렸다네. 이제 숨는 사람보다 쉬러 오는 사람이 많아.", "필요한 소식이 생기면 내가 먼저 부를 걸세."] : null);
  // 12-11 7막 뒤 항구 사람들도 다시 켜진 등대를 알아봄(등대 불빛은 항구 어디서나 보이므로)
  AU.idlePhase("npc_sailor", [[(S) => S.flags.a7_done, ["남쪽 항로가 다시 열렸소. 밤에도 등대 불빛만 따라가면 되니 말이오.", "육지는 좋은데 오래 있으면 다리가 근질거려서 말이오."]]]);
  AU.idlePhase("npc_cabinboy", [[(S) => S.flags.a7_done, ["길드장님이 옛날엔 선장이었대요! 저도 언젠가 그 배에 탈 거예요.", "밧줄 매듭을 백 번 묶어야 갑판에 오른대요!"]]]);
  AU.idlePhase("porto_dock", [[(S) => S.flags.a7_done, ["카시안 님은 요즘 아침마다 배를 몰고 나가세요. 길드 일은 다프네 씨가 거의 다 봐요.", "부두는 새벽부터 바빠요."]],
    [(S) => !!S.quests.q_h1g, ["레오 녀석, 이제는 해 떠 있을 때만 일해요. 제가 그렇게 시켰거든요.", "그 초록 밀랍 상자... 부두에 또 들어오면 바로 알려 드릴게요."]],
    [(S) => S.quests.q_guild_talk && S.quests.q_guild_talk.state === "done" && !S.quests.q_h1g, ["동생 레오가 밤 짐 일을 따라나섰는데, 며칠째 안 돌아와요. 일당을 세 배나 준다더니...", "혹시 밖에서 레오라는 짐꾼을 보시면 알려 주세요. 키는 저만 하고, 늘 웃는 녀석이에요."]]]);   // 12-12 아지트 개편: 레오 실종 복선(1막 2장~) → 구출 뒤
  add("t_reef", { name: "안개 산호초", spawns: all("coral_crab", "fog_jelly"), area: { desc: "삼십 년째 안개가 걷히지 않는 산호초입니다. 녹슨 부표가 띄엄띄엄 떠 있습니다." },
    spots: [{ id: "t_buoy1", x: 880, kind: "investigate", label: "닻 표식 부표", lines: ["녹슨 부표에 닻 그림이 새겨져 있습니다. 닻 아래에 작은 글씨가 있습니다. '바다제비호 — 돌아오는 길'.", "누군가 부표의 녹을 여러 번 긁어내고 다시 칠한 자국이 있습니다.", L(HERO, "(돌아오는 길... 누가 아직도 이 길을 손보고 있어.)")] },
      { id: "t_buoy2", x: 1672, kind: "investigate", label: "끊긴 부표 줄", lines: ["부표 줄이 칼로 끊겨 있습니다. 끊긴 줄 끝에 검은 물결무늬 불도장이 찍혀 있습니다.", L(HERO, "(부두 창고 상자에 찍혀 있던 그 물결무늬다. 밤물결... 누군가 등대로 가는 길을 지우고 있어.)")] }] });
  add("t_wreck", { name: "난파선 무덤", spawns: all("drowned_sailor", "fog_jelly"), area: { desc: "이 바다에서 가라앉은 배들이 해류에 밀려 모이는 곳입니다. 부서진 돛대가 숲처럼 솟아 있습니다." },
    spots: [{ id: "t_plate", x: 330, kind: "investigate", label: "부서진 뱃머리", lines: ["뱃머리에 '바다제비호' 이름판이 붙어 있습니다.", "이름판 아래 닻 문양이 둥글게 휘어 있습니다. 손목의 검은 고리와 꼭 같은 모양입니다.", L(HERO, "(해적의 고리. 이 배가 봉인을 지키던 집안의 배였어.)")] },
      { id: "t_log", x: 700, kind: "investigate", label: "선장실 상자", lines: ["선장실 상자 안에 기름종이로 싼 항해일지가 있습니다. 젖지 않았습니다.", "마지막 장: '선장은 배를 몰고 떠났다. 내가 가라고 했다. 선장이 살아야 배가 산다. 등대는 내가 지킨다. — 항해사 펠라'", "그 아래 다른 날의 글씨로, 아주 작게. '돌아오면 불을 켜 둘게.'"] }] });
  const cave = add("t_cave", { name: "등대 아래 동굴", spawns: [380, 560, 740, 920, 1100, 1280, 1460].map((x, i) => ({ type: i % 2 ? "drowned_sailor" : "barnacle_golem", x })), area: { desc: "등대 섬 밑으로 파도가 깎아 낸 동굴입니다. 안쪽에서 아주 작은 불빛이 흔들리지 않고 빛납니다." },
    spots: [{ id: "t_oil", x: 620, kind: "investigate", label: "기름 통 더미", lines: ["빈 기름 통이 벽을 따라 천장까지 쌓여 있습니다. 통마다 날짜가 적혀 있습니다.", "날짜는 하루도 빠지지 않았습니다. 맨 아래 통은 글씨가 바래 거의 읽히지 않습니다.", L(HERO, "(하루에 한 통... 몇 년이나 된 거지?)")] },
      { id: "t_lamp", x: 1787, kind: "investigate", label: "작은 등불", lines: ["바위틈에 손바닥만 한 등불이 켜져 있습니다. 불꽃은 작지만 흔들리지 않습니다.", "등불 옆에 접힌 담요와 낡은 망원경, 바다 쪽 구멍을 향해 놓인 의자 하나.", L(HERO, "(누가 여기서 바다를 보고 있었어. 매일.)")] }] });
  const t7Gone = () => !!qs("q_t7") && !AU.lingerHere("t_cave", (s) => !!s.q.q_t7);   // 12-11 등대로 같이 올라간 뒤엔 동굴에 없음(플레이어가 동굴을 나간 뒤)
  Object.defineProperty(cave, "npcs", { enumerable: true, get: () => (qs("q_t4") === "done" && !fl("a7_done") && !t7Gone() ? [{ id: "pela", x: 1900 }] : []).concat(qs("q_t5") === "done" && !fl("phorkys_met") && !t7Gone() ? [{ id: "porto_foreman", x: 1620 }] : []) });
  const light = add("t_light", { name: "꺼진 등대", boss: { type: "phorkys", x: 860, quest: "q_t7", afterFlag: "phorkys_met" }, area: { desc: "등대 꼭대기 등실입니다. 커다란 렌즈 한가운데 다섯 고리 중 하나가 새겨져 있습니다. 삼십 년째 불이 꺼져 있습니다." },
    spots: [{ id: "t_seal", x: 480, kind: "investigate", label: "꺼진 등불의 고리", lines: ["렌즈 한가운데 고리 하나가 소금에 덮여 흐려져 있습니다. 고리 아래 심지 받침이 말라 있습니다.", "펠라가 작은 등불의 불씨를 심지에 옮깁니다. 카시안이 손목의 소매를 걷습니다. 검은 고리가 드러납니다. 주인공도 옆에 손을 얹습니다.", "렌즈가 천천히 돌기 시작합니다. 삼십 년 만에 등대 불빛이 안개를 가르고 바다 끝까지 뻗어 나갑니다.", "손목이 묵직해집니다. 이번에는 오래 떠나 있던 사람이 돌아올 때의 무게, 그리고 그 사람을 기다린 무게입니다."] }] }, 1280);
  light.glow = () => fl("a7_done") ? [{ x: 460, y: 232, r: 250, a: 0.8 }, { x: 460, y: 232, r: 90, a: 0.6, c: "255,244,210" }] : null;   // 12-11 7막이 끝나면 렌즈에 불이 들어옴
  { const d0 = light.area.desc; Object.defineProperty(light.area, "desc", { enumerable: true, get: () => fl("a7_done") ? "등대 꼭대기 등실입니다. 삼십 년 만에 다시 켜진 렌즈가 천천히 돌며 바다 끝까지 빛을 보냅니다." : d0 }); }
  Object.defineProperty(light, "npcs", { enumerable: true, get: () => (!fl("a7_done") && (fl("boss_phorkys") || qs("q_t7") === "active") ? [{ id: "porto_foreman", x: 300 }, { id: "pela", x: 210 }] : []) });   // 12-11 보스전 동안에도 입구 쪽에 서 있음(보스가 두 사람에게 말을 거는데 안 보이던 문제)
  door("docks_inner", 1240, "t_deck", rq("q_t2", "선창 끝에 배 한 척이 묶여 있습니다. 길드장 카시안의 배입니다."));
  door("t_deck", 1440, "t_reef", rq("q_t2", "닻이 아직 내려져 있습니다."));
  door("t_reef", W - 60, "t_wreck", rq("q_t3", "안개 너머로 부서진 돛대들이 보입니다. 길드장과 먼저 이야기해야 합니다."));
  door("t_wreck", W - 60, "t_cave", rq("q_t5", "등대 섬 밑 물길이 어둡습니다. 길드장이 배를 대 주기로 했습니다."));
  door("t_cave", W - 60, "t_light", rq("q_t7", "등대로 오르는 계단입니다. 펠라와 먼저 이야기해야 합니다."));
  for (const id of ["t_deck", "t_reef", "t_wreck", "t_cave", "t_light"]) { const r = AU.WORLD_REGIONS.find((x) => x.id === "south"); if (r && !r.maps.includes(id)) r.maps.push(id); }

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 45 }, o), to = { turnInLabel: "대화하러 가기: " }, ch = (id) => AU.G.S.flags["choice_" + id], kill = (target, count) => ({ kind: "kill", target, count }), look = (...targets) => ({ kind: "investigate", targets });
  AU.QUESTS.q_r8.after = ["6막 '그림자의 몫'이 끝났습니다. 바르샤에게 다시 말을 걸면 7막이 시작됩니다."];
  Object.assign(AU.QUESTS, {
    q_t1: main(Object.assign({ title: "[7막] 길드장의 옛 이름", giver: "barsha", turnIn: "porto_foreman", pre: ["q_r8"], area: "guild_hall", desc: "선창 길드의 길드장 카시안을 찾아갑니다.", objectives: [{ kind: "talk", target: "porto_foreman" }],
      offer: [L(BA, "카시안 영감이 배를 띄운다더군. 삼십 년 만에."), L(BA, "가서 그 배 이름을 물어보게. 영감 얼굴이 어떻게 되는지 보는 것도 정보일세.")], reminder: ["선창 길드일세. 영감은 장부 앞에 있을 거야."],
      done: [L(KA, "왔나. 바르샤가 뭐라고 했는지 자네 얼굴에 다 쓰여 있군."), L(KA, "그래. 젊을 땐 바다에 있었네. 길드 장부엔 '선원'이라고만 적혀 있지."), L(KA, "남쪽 바다 끝에 등대 섬이 하나 있어. 삼십 년째 불이 꺼져 있네. 그때부터 그 바다엔 안개가 걷히지 않아."), L(KA, "배는 준비해 뒀어. 갈매기호. 선창 안쪽 끝에 묶어 뒀네."), L(HERO, "(삼십 년 동안 한 번도 가지 않은 바다. 왜일까.)")], reward: { exp: 60000, silver: 900, items: [["potion_big", 3]] } }, to)),
    q_t2: main({ title: "[7막] 안개 산호초", giver: "porto_foreman", pre: ["q_t1"], area: "t_reef", desc: "선창 안쪽 끝에서 갈매기호에 올라 안개 산호초로 갑니다. 산호 집게 8마리를 처치하고 닻 표식 부표 두 곳을 살핍니다.", objectives: [kill("coral_crab", 8), look("t_buoy1", "t_buoy2")],
      offer: [L(KA, "선창 안쪽 끝, 갈매기호에 오르게. 안개 산호초까지는 내가 몰지."), L(KA, "산호초에 옛날 부표가 떠 있을 걸세. 닻이 그려진 것. 그걸 따라가면 등대가 나와. ...아직 떠 있다면.")], reminder: ["선창 안쪽 끝, 갈매기호일세."],
      done: [L(HERO, "부표가 아직 떠 있었어요. 누가 녹을 긁어내고 다시 칠해 뒀더라고요. '바다제비호 — 돌아오는 길'이라고."), L(KA, "...바다제비호."), L(HERO, "그리고 하나는 줄이 끊겨 있었어요. 물결무늬 불도장이 찍혀서."), L(KA, "밤물결이군. 등대로 가는 길을 지우고 있어. 삼십 년 전에도 그랬지.")], reward: { exp: 66000, silver: 1000, items: [["potion_big", 3]] } }),
    q_t3: main({ title: "[7막] 난파선 무덤", giver: "porto_foreman", pre: ["q_t2"], area: "t_wreck", desc: "산호초 너머 난파선 무덤에서 물에 잠긴 선원 6명과 안개 해파리 6마리를 물리치고, 바다제비호를 찾아 살핍니다.", objectives: [kill("drowned_sailor", 6), kill("fog_jelly", 6), look("t_plate", "t_log")],
      offer: [L(KA, "산호초 너머는 난파선 무덤일세. 이 바다에서 가라앉은 배들이 다 거기 모여 있어."), L(KA, "물에 잠긴 선원들은... 편히 보내 주게. 다들 집에 가고 싶었던 사람들이야."), L(KA, "바다제비호도 거기 있을 걸세. 내가... 거기서 내렸으니까.")], reminder: ["산호초 너머, 부서진 돛대들이 있는 곳일세."],
      done: [L(HERO, "바다제비호를 찾았어요. 선장실에 항해일지가 있었어요. 펠라라는 항해사가 쓴."), L(KA, "...가지고 왔나. 줘 보게."), "카시안이 일지의 마지막 장을 오래 봅니다. 손가락이 '돌아오면 불을 켜 둘게'라는 글씨 위에서 멈춥니다.", L(KA, "...잠깐 바람 좀 쐬겠네. 이따 다시 말을 걸어 주게. 할 얘기가 있어.")], reward: { exp: 72000, silver: 1100, items: [["pela_log", 1], ["enh_stone_hi", 2]] } }),
    q_t4: main({ title: "[7막] 선장의 고백", giver: "porto_foreman", pre: ["q_t3"], area: "t_deck", desc: "갈매기호 갑판에서 카시안과 이야기합니다.", objectives: [{ kind: "choice", id: "kassian", target: "porto_foreman" }], offer: [L(KA, "바람이 좋군. ...앉게.")], reminder: ["갑판일세."],
      choice: { prompt: [L(KA, "바다제비호 선장. 그게 내 옛 이름일세. 우리 집안은 해적이었고... 해적 영웅의 후손이었지."), "카시안이 소매를 걷습니다. 손목에 검은 고리가 있습니다. 소금물에 오래 절은 듯 고리 둘레가 거칠게 갈라져 있습니다.", L(KA, "우리 집안은 그 등대에 봉인을 지켰네. 등대 불이 봉인을 비추는 동안은 어둠이 바다를 건너지 못했어."), L(KA, "삼십 년 전 밤물결이 등대를 덮쳤네. 펠라가 나한테 배를 몰고 가라고 했어. 선장이 살아야 배가 산다고."), L(KA, "나는 갔네. 뒤도 안 돌아보고. 그날 밤 등대 불이 꺼졌고, 나는 바다를 떠나 장부나 넘기는 길드장이 됐지."), L(KA, "봉인도, 동료도 두고 도망친 거야. 그래서 자네가 처음 항구에 왔을 때 그 손목을 보고도... 아무 말 못 했네.")], options: [
        { label: "도망친 게 아니라 살아남은 거라고 말한다", flag: "survived", reply: [L(HERO, "도망친 게 아니라 살아남은 거예요. 펠라 씨도 그러라고 했잖아요."), L(KA, "...그렇게 말해 주는 사람이 있을 줄은 몰랐군."), L(HERO, "아버지는 백 일을 혼자 버텼어요. 버틴 것도, 살아남은 것도 다 같은 일이에요. 그다음에 뭘 하느냐가 다를 뿐이에요."), L(KA, "허... 젊은 사람한테 위로를 다 받는군. 그래, 그다음을 하러 가세.")] },
        { label: "지금 돌아가면 된다고 말한다", flag: "return", reply: [L(HERO, "삼십 년 늦었어도, 지금 돌아가면 되잖아요. '돌아오면 불을 켜 둘게'라고 했어요."), L(KA, "...켜 둔다고 했지. 그 사람은 말한 건 늘 지켰네."), L(KA, "불이 꺼져 있으면 어쩌나, 그게 무서워서 삼십 년을 못 갔어. 이제는 꺼져 있어도 가야겠군.")] }] },
      done: [L(KA, "등대 섬 밑으로 들어가는 물길이 있어. 배는 거기까지 대지."), L(KA, "섬 아래 동굴엔 따개비 골렘들이 산다네. 등대가 꺼진 뒤로 바위가 소금을 먹고 일어난 놈들이야.")], reward: { exp: 64000, silver: 900, items: [["fatigue_tonic", 6]] } }),
    q_t5: main(Object.assign({ title: "[7막] 등대 아래 동굴", giver: "porto_foreman", turnIn: "pela", pre: ["q_t4"], area: "t_cave", desc: "난파선 무덤 끝 물길로 등대 아래 동굴에 들어가, 따개비 골렘 6기와 물에 잠긴 선원 6명을 물리치고 동굴 안을 살핍니다.", objectives: [kill("barnacle_golem", 6), kill("drowned_sailor", 6), look("t_oil", "t_lamp")],
      offer: [L(KA, "나는 배를 지키고 있겠네. ...아니, 그건 핑계지. 먼저 가 보게. 금방 따라가겠네.")], reminder: ["난파선 무덤 끝 물길일세."],
      done: [L(PE, "...누구냐. 밤물결 놈들은 노크를 안 하는데."), L(PE, "그 손목. 고리를 가진 아이로군. 전사 집안인가."), L(HERO, "펠라 씨죠? 바다제비호의 항해사. 카시안 씨가 배에 있어요."), L(PE, "...배가 왔어? 삼십 년 만에?"), "펠라가 작은 등불을 두 손으로 들어 올립니다. 손이 조금 떨리지만 불꽃은 흔들리지 않습니다.", L(PE, "선장이 길을 잃는 데 삼십 년이 걸릴 줄은 몰랐네.")], reward: { exp: 78000, silver: 1200, items: [["enh_stone_hi", 2]] } }, to)),
    q_t6: main({ title: "[7막] 삼십 년의 등불", giver: "pela", pre: ["q_t5"], area: "t_cave", desc: "동굴로 따라 들어온 카시안과 펠라를 만나게 합니다.", objectives: [{ kind: "talk", target: "porto_foreman", lines: [L(HERO, "카시안 씨. 펠라 씨가 안쪽에 있어요. 기다리고 있어요."), L(KA, "...알고 있네. 저 불빛, 입구에서부터 보였어. 삼십 년 전이랑 똑같군."), "카시안이 손목의 고리를 한참 내려다봅니다. 그러고는 동굴 안쪽으로 한 걸음을 내딛습니다.", L(KA, "가세. 이번엔 뒤돌아보지 않고.")] }], takeItems: [["pela_log", 1]], offer: [L(HERO, "이거, 바다제비호 선장실에 있던 일지예요. 젖지 않았어요."), L(PE, "...기름종이로 싸 둔 보람이 있군. 마지막 장은 이제 안 읽어도 돼. 내 입으로 하면 되니까."), L(PE, "선장을 불러 오게. ...아니, 저기 와 있군. 입구에서 서성거리는 저 늙은이.")], reminder: ["동굴 안쪽, 선장 말이야."],
      done: [], reward: { exp: 70000, silver: 1000, items: [["potion_big", 3]] } }),
    q_t7: main({ title: "[7막] 꺼진 등대", giver: "pela", pre: ["q_t6"], area: "t_light", autoDone: true, next: "q_t8", noWhere: true, desc: "동굴 끝 계단으로 꺼진 등대에 올라, 등실에 앉은 밤물결 제독과 마주합니다.", objectives: [kill("phorkys", 1)],
      offer: [L(KA, "이번엔 내가 앞에 서지."), L(PE, "아니. 셋이 같이 서. 선장 혼자 앞에 서는 거, 이제 그만해.")], reminder: ["동굴 끝 계단이야. 위에 그놈이 있어."], done: [], reward: { exp: 130000, silver: 1800, items: [["potion_big", 3]] } }),
    q_t8: main({ title: "[7막] 다섯 번째 조각", giver: "porto_foreman", pre: ["q_t7"], area: "t_light", desc: "카시안, 펠라와 함께 꺼진 등불의 고리를 살펴봅니다.", objectives: [look("t_seal")], offer: [L(KA, "불을 켜세. 셋이서.")], reminder: ["렌즈 한가운데 고리일세."], done: [],
      reward: { exp: 140000, silver: 3000, items: [["seal_piece5", 1], ["enh_stone_hi", 4]] }, setFlags: { a7_done: true }, after: ["7막 '바다의 몫'이 끝났습니다. 다섯 봉인 조각이 모두 모였습니다. 마지막 이야기는 준비 중입니다."] }),
    q_ts1: sub({ title: "갑판의 불청객", giver: "porto_foreman", pre: ["q_t2"], when: () => !(qs("q_t5") === "done" && !fl("a7_done")), area: "t_reef", desc: "안개 산호초에서 산호 집게 10마리를 처치합니다.", objectives: [kill("coral_crab", 10)],
      offer: ["산호 집게들이 밤마다 갑판에 기어올라 밧줄을 끊어 놓네.", "열 마리만 줄여 주게. 배는 밧줄 하나로도 가라앉을 수 있어."], reminder: ["산호초의 집게 열 마리일세."],
      done: ["이제 밤에 좀 자겠군. 삼십 년 만에 배에서 자려니 잠이 안 오던 참이었어.", "옛날 선원들 몫으로 남겨 둔 걸세. 받아 두게."], reward: { exp: 62000, silver: 1100, items: [["potion_wind", 3], ["elixir", 2]] } }),
    q_ts2: sub({ title: "등대지기의 부탁", giver: "pela", pre: ["q_t8"], area: "t_wreck", desc: "난파선 무덤에서 안개 해파리 10마리를 처치합니다.", objectives: [kill("fog_jelly", 10)],
      offer: ["해파리들이 불빛을 먹어. 등대가 다시 켜졌으니 몰려들겠지.", "열 마리만. 난파선 무덤 쪽에서 올라오는 놈들이야."], reminder: ["난파선 무덤의 해파리 열 마리."],
      done: ["불빛이 바다 끝까지 닿는군. 오늘 밤엔 배 세 척이 그 빛을 보고 항구로 돌아왔대.", "삼십 년 동안 모은 거야. 이제 기다릴 일이 없으니 너한테 줄게."], reward: { exp: 68000, silver: 1200, items: [["enh_stone_hi", 3], ["potion_keen", 3]] } })
  });
  Object.defineProperty(AU.QUESTS.q_t6, "done", { enumerable: true, configurable: true, get() {
    return [L(KA, "...펠라."), L(PE, "늦었어, 선장."), L(KA, "삼십 년일세."), L(PE, "삼십 년하고 열이틀. 기름 통에 다 적어 뒀어."), L(KA, "미안하네. 혼자 두고 가서."), L(PE, "내가 가라고 했잖아. 선장이 살아야 배가 산다고. ...그리고 배가 살아서 돌아왔지."),
      ch("kassian") === "survived" ? L(PE, "살아남아 줘서 고마워, 선장. 그게 내가 바란 전부였어.") : L(PE, "돌아와 줘서 고마워, 선장. 불 켜 둔다고 했잖아."),
      L(PE, "등대 위에 그놈이 있어. 밤물결 제독 포르키스. 삼십 년째 꺼진 등대에 앉아서 바다가 잠들기를 기다리고 있지."), L(PE, "나는 이 작은 불 하나로 그놈이 바다를 다 덮지 못하게 막았어. 이제 큰 불을 켤 차례야.")]; } });
  Object.defineProperty(AU.QUESTS.q_t8, "done", { enumerable: true, configurable: true, get() {
    return [L(PE, "...보여? 바다 끝까지 닿았어."), L(KA, "삼십 년 동안 이 불을 내가 꺼뜨렸다고 생각했네. 그런데 자네가 꺼지지 않게 지키고 있었군. 작게라도."),
      ch("kassian") === "survived" ? L(KA, "살아남은 것도 지킨 거라고, 이 아이가 그러더군. 그 말이 이제야 믿기네.") : L(KA, "돌아오면 된다고, 이 아이가 그러더군. 늦어도 돌아오면 된다고."),
      L(KA, "자, 해적 집안의 봉인 조각일세. 다섯째, 마지막이야."), "전사, 궁수, 마법사, 도적, 해적. 다섯 조각이 주머니 안에서 서로를 끌어당기듯 낮게 울립니다.",
      L(HERO, "(아버지, 아탈란테, 우라니아, 바르샤 씨, 그리고 카시안 씨. 다섯이 다 모였어.)"), L(PE, "다섯이 모이면 뭘 해야 하는지, 너는 알아?"), L(HERO, "...아직 몰라요. 그래도 혼자 정하진 않을 거예요.")]; } });

  /* ---------- 보스 장면 ---------- */
  const SCENES = [
    { map: "t_light", quest: "q_t7", flag: "phorkys_met", type: "phorkys", x: 860, color: "#24485A", who: PH, lines: [
      L(PH, "삼십 년 만에 손님이로군. 도망친 선장, 남겨진 항해사, 그리고 전사의 아이."), L(KA, "포르키스. 아직도 이 등실에 앉아 있었나."), L(PH, "바다는 쉬고 싶어 해, 선장. 파도는 천 년 동안 한 번도 멈추지 못했지. 나는 이 바다를 영원히 재워 주려는 걸세."),
      L(PE, "바다가 쉬는 건 썰물 때야. 그리고 밀물 때 다시 일어나지. 영원히 재우는 건 쉬게 하는 게 아니야."), L(HERO, "쉬고, 다시 일어나는 거예요. 그게 바다고, 사람이에요."), L(PH, "그렇다면 셋 다 바다 밑에서 쉬게 해 주지!")],
      down: [L(PH, "...불이, 켜지려 하는군. 저 작은 불씨 하나가 삼십 년을 버텼단 말인가."), L(PE, "작아도 꺼지지만 않으면 돼. 우리 등대지기들은 다 그렇게 배워."), "포르키스의 갑옷에서 바닷물이 쏟아져 나와 계단 아래로 흘러갑니다. 남은 것은 부서진 닻 하나뿐입니다.", L(KA, "...가세. 불을 켤 시간일세.")] }
  ];
  A7.checkScene = function () {
    const W0 = AU.World, G = AU.G; if (!W0 || !G || !G.S || AU.UI.dialog || AU.UI.modal || W0.trans) return;
    const s = SCENES.find((q) => q.map === W0.mapId); if (!s || G.S.flags[s.flag] || G.questStatus(s.quest) !== "active") return;
    AU.UI.say(s.who, s.lines, { noCancel: true, end: () => { G.S.flags[s.flag] = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: s.x, y: 586, t: 0, dur: 0.6, r: 160, color: s.color }); G.save("boss"); } });
  };
  const ready = (fn) => { if (AU.World && AU.World.killMonster && AU.UI) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => { const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments), s = SCENES.find((q) => q.type === m.type); if (s) setTimeout(() => AU.UI.say(s.who, s.down), 800); return r; }; setInterval(A7.checkScene, 1000); });

  /* ---------- 점검용: 7막 첫머리 ---------- */
  A7.devStart = function () {
    AU.Act6.devStart(); const G = AU.G, S = G.S;
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && /^q_r\d/.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { r_barsha_free: true, eater_met: true, boss_shadow_eater: true, a6_done: true }); let g = 0; while (S.level < 45 && g++ < 30) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    if (!G.count("seal_piece4")) G.giveItem("seal_piece4", 1, true); S.hp = G.d().maxHp; AU.World.enterMap("jandari_shop", 400); G.save("dev"); G.changed();
  };
})();
