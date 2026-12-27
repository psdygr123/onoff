/* 12-09 4막 '별을 읽는 사람'(동부 사막). Lv.29~35.
   수정 동굴 끝 → 붉은 협곡 → 별의 도시 아스트라(모두가 별점이 시키는 대로 삶) → 마법사의 후손 우라니아(선택) → 묻힌 도서관 → 재의 벌판·용암 대장간, 보스 흑철 거신
   → 흑철대장의 고백(선택): 그날 밤 아버지를 살려 보냈음 → 유리 사막 → 무너진 천문대, 보스 밤의 예언자 오네이로스 → 별의 봉인 조각. 아버지의 쪽지: 아르케아 신전 아래에서.
   이름·대사·수치는 모두 임시. 몬스터 HP·공격력은 balance.js, 발판·장치는 terrain.js에서 정함. */
window.AU = window.AU || {};
(function () {
  const A4 = AU.Act4 = {}, A2 = AU.Act2, M = AU.MONSTERS, W = 2560, OPEN = ["active", "ready", "done"];
  const L = (npc, t) => ({ npc, t }), P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const AT = { name: "궁수 아탈란테", portrait: "pt_atalante" }, TH = { name: "집사장 탈레스", portrait: "pt_thales" }, UR = { name: "천문관 우라니아", portrait: "pt_urania" }, CP = { name: "흑철대장", portrait: "pt_captain" }, ON = { name: "밤의 예언자 오네이로스", portrait: "pt_oneiros" };
  for (const k of ["urania", "thales", "captain"]) { AU.ASSETS["npc_" + k] = P("char/npc_" + k); AU.ASSETS["pt_" + k] = P("portrait/" + k); }
  AU.ASSETS.pt_oneiros = P("portrait/oneiros");

  /* ---------- 적(HP·공격력은 balance.js가 다시 정함) ---------- */
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 900, atk: 100, def: 20, speed: 95, chase: 260, w: 70, h: 110, exp: 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1]], color: "#776655", motion: "" }, spr, o); };
  M.scorpion = mon("협곡 전갈", 29, A2.spr("scorpion", 312, 172), { w: 100, h: 80 });
  M.scarab = mon("황금 갑충", 29, A2.spr("scarab", 354, 195), { w: 100, h: 80, speed: 75 });
  M.raider = mon("사막 도적", 30, A2.spr("raider", 426, 222), { motion: "swing" });
  M.grimoire = mon("굶주린 마도서", 31, A2.spr("book", 340, 190), { speed: 80, h: 100 });
  M.star_owl = mon("별 부엉이", 31, A2.spr("owl", 404, 165), { speed: 120 });
  M.salamander = mon("화염 도롱뇽", 32, A2.spr("salamander", 506, 253), { w: 110, h: 80 });
  M.forge_golem = mon("용광로 골렘", 33, A2.spr("forgegolem", 448, 269), { w: 100, h: 140, speed: 65 });
  M.glass_lynx = mon("유리 스라소니", 32, A2.spr("glasslynx", 324, 178), { w: 100, h: 80, speed: 130 });
  M.star_guard = mon("성좌 파수꾼", 33, A2.spr("starguard", 422, 232), { motion: "swing" });
  const boss = (n, cw, sw, o) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2", "_h"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s);
    return Object.assign({ chase: 1300, w: 90, h: 180, silverRate: 1, drops: [["potion", 1, 4, 6]], color: "#8A7A60", boss: true, motion: "swing", sprite: k, sw, refW: cw, hp: 9000, atk: 180, poses: { idle: k, walkA: k + "_w1", walkB: k + "_w2", windup: k + "_a1", attack: k + "_a2", hurt: k + "_h", down: k + "_h" } }, o); };
  M.colossus = boss("colossus", 542, 390, { name: "흑철 거신", lv: 33, speed: 70, w: 130, h: 240, exp: 26000, silver: [480, 560], patterns: ["slam", "wave", "lunge"], ragePatterns: ["slam", "wave"], slamR: 250, cd: 2.3, cdRage: 1.5, chargeSpd: 3.4, proj: "#FF9A4D" });
  M.oneiros = boss("oneiros", 394, 250, { name: "밤의 예언자 오네이로스", lv: 35, speed: 110, exp: 34000, silver: [560, 650], patterns: ["wave", "lunge", "slam"], ragePatterns: ["wave", "chain", "wave"], slamR: 220, cd: 1.9, cdRage: 1.15, chargeSpd: 4, proj: "#7C9BFF" });

  /* ---------- 아이템: Lv.30 '별빛' 세트 ---------- */
  const eq = (name, slot, buy, stats, look, desc) => ({ name, type: "equip", slot, reqLv: 30, buy, stats, look, desc });
  Object.assign(AU.ITEMS, {
    sword_star: eq("별빛 장검", "weapon", 3200, { atk: 27, crit: 5 }, undefined, "떨어진 별의 쇠로 벼린 남빛 장검입니다. 어두울수록 또렷이 빛납니다."),
    hat_star: eq("별빛 투구", "hat", 1850, { hp: 230, def: 28 }, { wear: "wear_helmet", tint: { h: 225, s: 0.6, v: 0.8 } }, "이마에 금빛 별을 단 투구입니다."),
    top_star: eq("별빛 흉갑", "top", 2200, { hp: 320, def: 34 }, { h: 225, s: 0.6, v: 0.75 }, "가슴에 별자리를 새긴 흉갑입니다."),
    pants_star: eq("별빛 각반", "bottom", 1850, { hp: 240, def: 28 }, { h: 225, s: 0.5, v: 0.7 }, "남빛 강철판을 이은 다리 갑옷입니다."),
    boots_star: eq("별빛 장화", "shoes", 1700, { hp: 150, dodge: 5, def: 20 }, { h: 225, s: 0.5, v: 0.75 }, "모래 위에서도 발이 빠지지 않는 장화입니다."),
    neck_star: eq("길잡이별 목걸이", "neck", 2100, { atk: 22, crit: 6, hp: 130 }, { wear: "neck_drop" }, "길 잃은 사람을 위해 늘 북쪽을 가리키는 목걸이입니다."),
    seal_piece2: { name: "별의 봉인 조각", type: "quest", img: "assets/item/neck_star.webp", desc: "마법사의 가문이 지켜 온 봉인 정보 조각입니다. 다섯 중 두 번째입니다." },
    father_note: { name: "아버지의 쪽지", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "익숙한 목수의 글씨입니다. '신전 아래에서 기다리마. 급히 오지 말고, 다치지 말고 오너라.'" }
  });
  for (const s of ["sword", "hat", "top", "pants", "boots", "neck"]) AU.SHOP.weapon.buy.push(s + "_star");

  /* ---------- 사람들 ---------- */
  AU.NPCS.atalante.quests.push("q_d1");
  AU.NPCS.thales = { name: "집사장 탈레스", title: "집사장", sprite: "npc_thales", portrait: "pt_thales", quests: ["q_d1", "q_d2", "q_ds1"], idle: ["오늘의 별점은 '문을 세 번 두드릴 것'이라는군요. 왜인지는 아무도 모릅니다만.", "열쇠는 많은데, 요즘은 어느 문을 열지 스스로 정해 본 적이 없군요."] };
  AU.NPCS.urania = { name: "천문관 우라니아", title: "마법사의 후손", sprite: "npc_urania", portrait: "pt_urania", quests: ["q_d2", "q_d3", "q_d4", "q_d5", "q_d7", "q_d8", "q_d9"], idle: ["하품이 나오네요. ...하품이 나온 게 얼마 만이죠?", "내일을 다 알 수는 없어요. 그래도 오늘 밤하늘은 예쁘네요."] };
  AU.NPCS.kapitan = { name: "흑철대장", title: "떠난 기사", sprite: "npc_captain", portrait: "pt_captain", quests: ["q_d6", "q_dj1"], idle: ["...용서를 바라고 남아 있는 건 아니다. 이 대장간의 불을 끄는 게 내 몫이지.", "그 검, 예전보다 흔들리지 않는군."] };
  for (const k of ["zoe", "kadmos"]) Object.assign(AU.ASSETS, { ["npc_" + k]: P("char/npc_" + k), ["pt_" + k]: P("portrait/" + k), ["npc_" + k + "_walk"]: { path: "assets/char/walk/npc_" + k + ".webp", frames: 4, optional: true } });
  AU.NPCS.zoe = { name: "제논", title: "오아시스 상인", sprite: "npc_zoe", portrait: "pt_zoe", shop: "general", quests: ["q_ds2"], idle: ["물은 공짜, 그늘은 은화 한 닢! 농담이에요, 그늘도 공짜예요."] };
  AU.NPCS.kadmos = { name: "카드모스", title: "별쇠 장인", sprite: "npc_kadmos", portrait: "pt_kadmos", shop: "weapon", quests: ["q_ds3"], idle: ["떨어진 별을 주워 벼립니다. 30레벨쯤 되면 별빛 장비가 손에 맞을 거예요."] };

  /* ---------- 맵 ---------- */
  const add = (id, o, w = W) => { AU.ASSETS[id] = AU.ASSETS[id] || P("bg/" + id); return AU.MAPS[id] = Object.defineProperty(Object.assign({ bg: id, width: w, safe: false, platforms: [{ x: 0, y: 590, w }], ropes: [], npcs: [], spots: [], spawns: [], portals: [], start: 150 }, o), "town", { enumerable: true, configurable: true, get() { const v = AU.G && AU.G.S ? AU.G.S.visited : {}; return v.east_town ? "east_town" : v.north_town ? "north_town" : "west_town"; } }); };
  const XS = [420, 680, 940, 1200, 1460, 1720, 1980, 2240], all = (a, b) => XS.map((x, i) => ({ type: b && i >= 4 ? b : a, x })), rq = (q, t) => ({ reqQuest: q, reqIn: OPEN, reqText: t });
  const door = (from, x, id, req, back = 50) => { AU.MAPS[from].portals.push(Object.assign({ x, to: id, toX: back < 200 ? 150 : back - 100, label: AU.MAPS[id].name }, req || {})); AU.MAPS[id].portals.push({ x: back, to: from, toX: x > AU.MAPS[from].width - 200 ? x - 100 : x, label: AU.MAPS[from].name }); AU.AREA_LINKS.push([from, id]); };
  add("east_pass", { name: "붉은 협곡", spawns: all("scorpion"), area: { desc: "동부 사막으로 들어가는 붉은 바위 협곡입니다. 머리 위로 돌이 굴러떨어집니다." } });
  add("east_dune", { name: "바람 사구", spawns: all("scarab"), area: { desc: "돌풍이 부는 모래 언덕입니다. 황금 갑충이 모래 속에서 튀어나옵니다." }, spots: [{ id: "d_statue", x: 2300, kind: "investigate", label: "모래에 묻힌 석상", lines: ["얼굴만 남은 석상입니다. 이마에 글이 있습니다. '모르는 길을 걸은 자만이 지도를 남긴다.'"] }] });
  const town = add("east_town", { name: "별의 도시 아스트라", safe: true, npcs: [{ id: "thales", x: 380 }, { id: "zoe", x: 780, patrol: [670, 890] }, { id: "kadmos", x: 1560, patrol: [1450, 1670] }, { id: "urania", x: 2100 }], area: { desc: "오아시스에 세운 천문의 도시입니다. 사람들은 매일 아침 별점이 적힌 쪽지를 받아 그대로 삽니다." },
    spots: [{ id: "d_board", x: 1260, kind: "investigate", label: "별점 게시판", lines: ["쪽지가 빼곡합니다. '왼발부터 나설 것.' '오늘은 친구와 말하지 말 것.' '사랑한다고 말하지 말 것.'", "한 쪽지는 여러 번 접힌 자국이 있습니다. '어머니의 병문안을 가지 말 것.' 뒷면에 작은 글씨. '가고 싶었다.'", L(HERO, "(틀릴까 봐 아무것도 고르지 못하게 된 거야.)")] }] });
  Object.defineProperty(town, "town", { value: "east_town", enumerable: true });
  add("east_camp", { name: "버려진 대상 야영지", spawns: all("raider"), area: { desc: "대상들이 버리고 떠난 천막촌입니다. 도적들이 차지했습니다." }, spots: [{ id: "d_order", x: 2080, kind: "investigate", label: "밤물결의 명령서", lines: ["도적 두목의 천막에서 남색 물결 무늬가 찍힌 편지를 찾았습니다.", "'별점을 바꿔 적어 도시를 멈춰 세워라. 겁먹은 자는 묻지 않는다. 예언자 오네이로스.'", L(HERO, "(별점은 별이 쓴 게 아니었어.)")] }] });
  add("east_mirage", { name: "신기루 호수", spawns: all("scarab", "star_owl"), area: { desc: "있는 듯 없는 듯한 호수입니다. 물기둥을 타고 높이 오를 수 있습니다." } });
  add("east_sky", { name: "하늘 다리", spawns: all("star_owl"), area: { desc: "떠 있는 바위를 밧줄로 이은 길입니다. 상승 기류와 돌풍이 함께 붑니다." } });
  add("east_library", { name: "묻힌 도서관", spawns: all("grimoire"), area: { desc: "모래에 묻힌 옛 도서관입니다. 마도서들이 종이를 씹으며 돌아다닙니다." }, spots: [
    { id: "d_book1", x: 700, kind: "investigate", label: "대전쟁의 기록", lines: ["'어둠을 이겼다'는 문장 위에 줄이 그어져 있고, 옆에 다른 손글씨가 있습니다.", "'이기지 못했다. 가두었다. 이 사실을 쓰면 사람들이 겁낼까 봐 이겼다고 적었다. 용서하라.'", L(HERO, "(기념비에서 깎아 낸 글자가 이거였구나.)")] },
    { id: "d_book2", x: 1900, kind: "investigate", label: "봉인쇠의 장부", lines: ["'다섯 봉인쇠는 동쪽 대장간에서 벼렸다. 전사의 몫은 망치를 쥔 동생에게 맡겨 서쪽 계곡에 숨긴다. 이름은 아르케아.'", L(HERO, "(아버지의 금속 조각... 우리 집안이 지켜 온 거였어.)")] }] });
  add("east_ash", { name: "재의 벌판", spawns: all("salamander"), area: { desc: "화산재가 쌓인 검은 벌판입니다. 바닥이 붉게 달아오르면 피해야 합니다." } });
  add("east_forge", { name: "용암 대장간", spawns: all("salamander", "forge_golem"), area: { desc: "봉인쇠를 벼렸던 거대한 대장간입니다. 꺼진 화로에 다시 불이 붙었습니다." } });
  const anvil = add("east_anvil", { name: "거신의 모루", bg: "east_anvil", boss: { type: "colossus", x: 860, quest: "q_d5", afterFlag: "colossus_met" }, area: { desc: "대장간 가장 깊은 곳입니다." } }, 1280);
  const KAP = [{ id: "kapitan", x: 900 }]; Object.defineProperty(anvil, "npcs", { enumerable: true, get: () => (AU.G && AU.G.S && AU.G.S.flags.boss_colossus ? KAP : []) });
  add("east_glass", { name: "유리 사막", spawns: all("glass_lynx"), area: { desc: "벼락에 녹은 모래가 유리 숲이 된 곳입니다. 벼락이 자주 칩니다." } });
  add("east_obs", { name: "무너진 천문대", spawns: all("star_guard"), area: { desc: "지붕이 무너져 하늘이 그대로 보이는 옛 천문대입니다." }, spots: [{ id: "d_dome", x: 2100, kind: "investigate", label: "멈춘 별시계", lines: ["거대한 별시계가 멈춰 있습니다. 누군가 바늘을 억지로 묶어 '끝나는 날'에 맞춰 두었습니다.", "매듭을 풀자 바늘이 천천히 돌기 시작합니다. 끝나는 날 다음에도 눈금은 계속 이어져 있습니다.", L(HERO, "(끝이 아니라, 그다음 날이 있었어.)")] }] });
  add("east_altar", { name: "별의 제단", boss: { type: "oneiros", x: 860, quest: "q_d8", afterFlag: "oneiros_met" }, area: { desc: "밤하늘에 떠 있는 제단입니다." }, spots: [{ id: "d_seal", x: 640, kind: "investigate", label: "흔들리는 별의 봉인", lines: ["지팡이와 별이 새겨진 봉인입니다. 손을 대자 검은 고리가 두 번 울립니다.", "손목에 새 무게가 얹힙니다. 이번에는 누군가의 오랜 걱정 같은 것입니다. 잠들지 못한 밤이 천 년 치.", L(HERO, "(무겁다. 그래도 바람의 봉인 때보다 덜 무섭다. 어떻게 드는지 배웠으니까.)")] }] }, 1280);
  door("north_cave", W - 60, "east_pass", rq("q_d1", "동쪽에서 뜨거운 바람이 붑니다. 아직은 갈 이유가 없습니다."));
  door("east_pass", W - 60, "east_town"); door("east_pass", 1280, "east_dune"); door("east_town", 600, "east_camp", rq("q_d2", "도적이 있어 문을 잠갔습니다. 집사장 탈레스와 이야기해야 합니다.")); door("east_town", 1000, "east_mirage"); door("east_town", 1800, "east_sky");
  door("east_mirage", W - 60, "east_library", rq("q_d4", "모래에 묻힌 입구입니다. 어디를 파야 할지 모르겠습니다.")); door("east_town", W - 60, "east_ash", rq("q_d5", "재가 날려 문을 닫아 두었습니다. 우라니아가 열쇠를 가지고 있습니다.")); door("east_ash", W - 60, "east_forge"); door("east_forge", W - 60, "east_anvil", rq("q_d5", "안쪽에서 쇠 두드리는 소리가 울립니다."));
  door("east_ash", 1280, "east_glass", rq("q_d7", "벼락이 끊이지 않습니다. 지나는 법을 알아야 합니다.")); door("east_glass", W - 60, "east_obs"); door("east_obs", W - 60, "east_altar", rq("q_d8", "문이 별빛으로 잠겨 있습니다. 천문대를 먼저 살펴야 합니다."));
  const east = AU.WORLD_REGIONS.find((r) => r.id === "east"); east.maps = Object.keys(AU.MAPS).filter((k) => /^east_/.test(k) && k !== "east_road"); east.desc = "별과 모래의 땅입니다. 마법사의 후손이 사는 도시 아스트라가 있습니다.";
  Object.defineProperty(east, "open", { configurable: true, enumerable: true, get() { return !!(AU.G && AU.G.S && AU.G.S.visited && AU.G.S.visited.east_pass); } });

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 27 }, o), to = { turnInLabel: "대화하러 가기: " }, ch = (id) => AU.G.S.flags["choice_" + id], kill = (target, count) => ({ kind: "kill", target, count }), look = (...targets) => ({ kind: "investigate", targets });
  AU.QUESTS.q_n6.after = ["3막 '바람의 후손'이 끝났습니다. 아탈란테에게 다시 말을 걸면 4막이 시작됩니다."];
  Object.assign(AU.QUESTS, {
    q_d1: main(Object.assign({ title: "[4막] 동쪽으로 부는 바람", giver: "atalante", turnIn: "thales", pre: ["q_n6"], area: "east_pass", desc: "안개 늪에서 이어지는 수정 동굴 끝으로 나가, 붉은 협곡의 전갈 6마리를 처치하고 아스트라의 집사장 탈레스를 만납니다.", objectives: [kill("scorpion", 6)],
      offer: [L(AT, "바람이 계속 동쪽으로 불어. 수정 동굴 끝이 사막으로 뚫려 있어."), L(AT, "별의 도시 아스트라. 마법사의 후손이 거기 산대. 그리고... 봉인쇠를 벼린 대장간도."), L(AT, "머리 위를 조심해. 협곡은 돌이 자주 떨어져. 바닥에 그림자가 보이면 피해.")], reminder: ["안개 늪 가운데 길로 수정 동굴에 들어가, 끝까지 가면 사막이야."],
      done: [L(TH, "문을 세 번 두드리셨습니까? 아, 괜찮습니다. 규칙이라 여쭌 것뿐입니다. 저는 집사장 탈레스입니다."), L(TH, "이 도시는 아침마다 별점을 받아 그대로 삽니다. 편하지요. 틀릴 일이 없으니까요."), L(HERO, "(편하다고 말하는데, 얼굴은 지쳐 보인다.)")], reward: { exp: 66000, silver: 700, items: [["potion", 10]] } }, to)),
    q_d2: main(Object.assign({ title: "[4막] 별이 시키는 대로", giver: "thales", turnIn: "urania", pre: ["q_d1"], area: "east_camp", next: "q_d3", desc: "도시의 별점 게시판을 보고, 버려진 대상 야영지에서 사막 도적 8명을 물리치며 수상한 편지를 찾은 뒤 천문관 우라니아를 만납니다.", objectives: [look("d_board"), kill("raider", 8), look("d_order")],
      offer: [L(TH, "천문관 우라니아 님을 뵈려면 별점의 허락이 필요합니다만... 요즘 별점이 이상합니다."), L(TH, "어제는 우물을 막으라더군요. 사막에서요. 저는 처음으로 따르지 않았습니다."), L(TH, "쪽지를 나르는 길목의 야영지가 도적 손에 넘어갔습니다. 살펴봐 주시겠습니까?")], reminder: ["게시판은 광장 가운데, 야영지는 그 왼쪽 문입니다."],
      done: [L(UR, "들어오세요. 아니, 잠깐, 들어오시면 안 되는... 아, 이미 들어오셨네요."), L(HERO, "별점 쪽지가 바꿔치기되고 있었어요. 밤물결의 예언자라는 자가요."), L(UR, "...내 계산이 틀린 게 아니었어. 사흘, 아니 아흐레를 다시 풀었는데.")], reward: { exp: 70000, silver: 700, items: [["potion", 10]] } }, to)),
    q_d3: main({ title: "[4막] 잠들지 못하는 천문관", giver: "urania", pre: ["q_d2"], area: "east_town", desc: "우라니아에게 다시 말을 걸어 이야기를 나눕니다.", objectives: [{ kind: "choice", id: "urania", target: "urania" }], offer: [L(UR, "하나만 물어봐도 될까요?")], reminder: ["하나만 물어볼게요."],
      choice: { prompt: [L(UR, "봉인이 끝나는 날을 계산했어요. 막는 길이 하나라도 있을까 봐 매일 밤 다시 풀어요. 잠든 사이에 놓칠까 봐서요."), L(UR, "당신은 내일을 모르는데 어떻게 잠을 자요?")], options: [
        { label: "걱정할 시간을 정해 둔다고 말한다", flag: "time", reply: [L(HERO, "걱정은 없어지지 않더라고요. 그래서 시간을 정했어요. 해 지기 전에 잠깐 실컷 하고, 나머지는 내일의 저에게 맡겨요."), L(UR, "걱정을... 내일의 나에게 맡긴다. 그 사람도 나니까, 믿어 봐도 되겠네요.")] },
        { label: "오늘 할 수 있는 일만 센다고 말한다", flag: "today", reply: [L(HERO, "자기 전에 오늘 할 수 있는 일과 없는 일을 나눠 봐요. 할 수 있는 건 대개 한두 개뿐이에요."), L(UR, "할 수 있는 일... 지금은, 자는 것 하나네요."), L(UR, "하나뿐이라니. 이렇게 가벼운 목록은 처음이에요.")] }] },
      done: [L(UR, "한 시간만 잘게요. 깨워 주지 않아도 돼요. 일어날 수 있을 것 같아요."), "우라니아가 책상에 엎드려 잠듭니다. 한 시간 뒤, 조금 맑아진 얼굴로 고개를 듭니다.", L(UR, "자고 나니 보여요. 별만 봐서는 안 됐어요. 기록을 봐야 해요.")], reward: { exp: 40000, silver: 400, items: [["fatigue_tonic", 5]] } }),
    q_d4: main({ title: "[4막] 이기지 못했다는 기록", giver: "urania", pre: ["q_d3"], area: "east_library", desc: "신기루 호수 끝의 묻힌 도서관에서 굶주린 마도서 8권을 물리치고, 기록 두 점을 읽습니다.", objectives: [kill("grimoire", 8), look("d_book1", "d_book2")],
      offer: [L(UR, "신기루 호수 너머에 우리 가문의 도서관이 묻혀 있어요. 입구 자리를 별자리로 알려 드릴게요."), L(UR, "마도서는 멀리서 마력을 쏘니, 점프로 넘고 빠르게 다가가세요.")], reminder: ["광장 가운데 길로 신기루 호수에 나가, 끝까지 가면 도서관이에요."],
      done: [L(HERO, "이긴 게 아니라 가둔 거였어요. 겁낼까 봐 이겼다고 적었대요."), L(UR, "천 년 전에도 누군가 저처럼 밤새 걱정했군요. 그리고 숨기는 쪽을 골랐고요."), L(UR, "저는 숨기지 않을래요. 무섭다고 말하고, 같이 방법을 찾을래요. ...대장간 쪽에서 연기가 올라요.")], reward: { exp: 78000, silver: 800, items: [["potion", 10]] } }),
    q_d5: main({ title: "[4막] 다시 타는 화로", giver: "urania", pre: ["q_d4"], area: "east_anvil", autoDone: true, next: "q_d6", desc: "도시 동쪽 문에서 재의 벌판을 지나 용암 대장간으로 들어가, 용광로 골렘 5기를 쓰러뜨리고 거신의 모루에서 흑철 거신과 싸웁니다.", objectives: [kill("forge_golem", 5), kill("colossus", 1)],
      offer: [L(UR, "봉인쇠를 벼린 대장간에 불이 붙었어요. 밤물결이 봉인을 깨는 무기를 만들려는 거예요."), L(UR, "재의 벌판은 바닥이 붉어지는 곳을 피하세요. 동쪽 문을 열어 둘게요.")], reminder: ["도시 동쪽 문, 재의 벌판, 대장간 순서예요."], done: [], after: ["쓰러진 거신 너머, 모루 그늘에서 흑철대장이 걸어 나옵니다."], reward: { exp: 82000, silver: 900, items: [["potion", 10]] } }),
    q_d6: main({ title: "[4막] 벤 사람의 고백", giver: "kapitan", pre: ["q_d5"], area: "east_anvil", desc: "거신의 모루에 나타난 흑철대장과 이야기합니다.", objectives: [{ kind: "choice", id: "kapitan", target: "kapitan" }], offer: [L(CP, "...검을 거둬라. 싸우러 온 게 아니다.")], reminder: ["...할 말이 있다."],
      choice: { prompt: [L(CP, "그날 밤 네 아버지를 벤 건 나다. 하지만 칼끝을 틀었다. 널 감싸는 걸 보고... 내 아들이 떠올랐다."), L(CP, "동이 트기 전에 돌아가 그 사람을 업고 나왔다. 이 대장간에 숨겨 상처를 꿰맸다. 살아서, 제 발로 떠났다."), L(HERO, "(살아 있다. 아버지가, 살아 있다. 손이 떨려서 검을 쥘 수가 없다.)"), L(CP, "베려거든 베라. 그래도 된다.")], options: [
        { label: "용서하지 못한다고 말한다", flag: "no", reply: [L(HERO, "살려 준 건 고마워요. 하지만 용서는 못 해요. 마을은 불탔고, 돌아오지 못한 사람들이 있어요."), L(CP, "...그래. 그 말이 맞다. 살려 달라고 빌지 않은 것처럼, 용서해 달라고도 하지 않겠다."), L(HERO, "베지는 않을 거예요. 살아서 갚으세요.")] },
        { label: "아직 모르겠다고 말한다", flag: "unsure", reply: [L(HERO, "미운데, 고맙고, 또 미워요. 지금은 무슨 마음인지 모르겠어요."), L(CP, "모르는 채로 두어도 된다. 나는 어디로도 달아나지 않을 테니."), L(HERO, "(마음을 빨리 정하지 않아도 된다는 게, 조금 숨이 트였다.)")] }] },
      done: [L(CP, "네 아버지가 남긴 쪽지다. 널 만나면 전해 달라고 했다. 내가 널 만날 거라고, 믿더군."), { npc: { name: "", portrait: "" }, t: "쪽지를 펼칩니다. 익숙한 목수의 글씨입니다. '신전 아래에서 기다리마. 급히 오지 말고, 다치지 말고 오너라.'", stage: true }, L(HERO, "(아르케아 신전. 아버지가 지은 그 신전 아래에... 무언가 있다.)"), L(CP, "가기 전에 천문대부터 막아라. 오네이로스가 별의 봉인을 노린다. 우라니아라는 자에게 알려라.")], reward: { exp: 50000, silver: 400, items: [["father_note", 1]] } }),
    q_d7: main({ title: "[4막] 유리 숲의 벼락", giver: "urania", pre: ["q_d6"], area: "east_obs", autoDone: true, next: "q_d8", desc: "재의 벌판 중간 갈림길에서 유리 사막으로 들어가 유리 스라소니 6마리를, 무너진 천문대에서 성좌 파수꾼 6기를 물리치고 별시계를 살펴봅니다.", objectives: [kill("glass_lynx", 6), kill("star_guard", 6), look("d_dome")],
      offer: [L(HERO, "아버지가 살아 계신대요."), L(UR, "...! 별에는 없던 이야기네요. 별이 모르는 일이, 이렇게 좋은 일일 수도 있군요."), L(UR, "오네이로스를 막아야 해요. 재의 벌판 갈림길에서 유리 사막을 지나면 옛 천문대예요. 벼락은 바닥 그림자를 보고 피하세요.")], reminder: ["재의 벌판 중간에서 유리 사막, 그 끝이 천문대예요."], done: [], reward: { exp: 88000, silver: 900, items: [["potion", 10]] } }),
    q_d8: main({ title: "[4막] 정해진 밤의 예언자", giver: "urania", pre: ["q_d7"], area: "east_altar", autoDone: true, next: "q_d9", noWhere: true, desc: "천문대 오른쪽 끝 별의 제단에서 밤의 예언자 오네이로스와 마주합니다.", objectives: [kill("oneiros", 1)], offer: [L(UR, "제단이 열렸어요.")], reminder: ["천문대 오른쪽 끝 제단이에요."], done: [], reward: { exp: 92000, silver: 1200, items: [["potion", 10]] } }),
    q_d9: main({ title: "[4막] 끝나는 날의 다음 날", giver: "urania", pre: ["q_d8"], area: "east_altar", desc: "별의 봉인에 손을 대어 보고, 아스트라의 우라니아에게 돌아갑니다.", objectives: [look("d_seal")], offer: [L(UR, "봉인을 살펴봐 주세요.")], reminder: ["봉인을 살펴보고 와 주세요."], reward: { exp: 100000, silver: 2000, items: [["seal_piece2", 1], ["neck_star", 1], ["town_scroll", 3]] }, setFlags: { a4_done: true }, after: ["4막 '별을 읽는 사람'이 끝났습니다. 5막 '아르케아의 뿌리'는 우라니아에게 다시 말을 걸면 시작됩니다."] }),
    q_ds1: sub({ title: "물어볼 곳 없는 석상", giver: "thales", pre: ["q_d1"], area: "east_dune", desc: "바람 사구에서 황금 갑충 8마리를 처치하고 모래에 묻힌 석상을 살펴봅니다.", objectives: [kill("scarab", 8), look("d_statue")], offer: ["사구 끝에 옛 길잡이의 석상이 있습니다. 어릴 적엔 자주 갔지요.", "갑충 때문에 못 간 지 오래입니다. 무어라 쓰여 있었는지 보고 와 주시겠습니까?"], reminder: ["협곡 가운데 길로 나가면 사구입니다. 돌풍이 불면 버티고 서세요."], done: ["'모르는 길을 걸은 자만이 지도를 남긴다'... 그래요, 그 말이었습니다.", "내일은 쪽지를 펴 보지 않고 집을 나서 보렵니다."], reward: { exp: 42000, silver: 700, items: [["potion", 8]] } }),
    q_ds2: sub({ title: "부엉이가 물어 간 것", giver: "zoe", pre: ["q_d2"], area: "east_sky", desc: "하늘 다리에서 별 부엉이 8마리를 처치합니다.", objectives: [kill("star_owl", 8)], offer: ["별 부엉이가 반짝이는 건 다 물어 가요. 제 은화 주머니까지요!", "하늘 다리에 둥지가 있어요. 바람기둥에서 위쪽 키를 누르면 둥실 떠오른답니다."], reminder: ["하늘 다리의 부엉이 여덟 마리예요."], done: ["주머니는 못 찾았지만 괜찮아요. 안에 빵 부스러기뿐이었거든요. 약속한 보답은 따로 챙겨 뒀죠!"], reward: { exp: 46000, silver: 900, items: [["fatigue_tonic", 6]] } }),
    q_ds3: sub({ title: "불씨를 나누는 법", giver: "kadmos", pre: ["q_d5"], minLevel: 30, area: "east_forge", desc: "재의 벌판과 대장간에서 화염 도롱뇽 10마리를 처치합니다.", objectives: [kill("salamander", 10)], offer: ["별쇠를 녹이려면 도롱뇽의 불씨가 필요해요. 열 마리만 부탁해요.", "그 불씨로 별빛 장화를 지어 드릴게요."], reminder: ["화염 도롱뇽 열 마리예요."], done: ["잘 타네요. 불은 나눠도 줄지 않아서 좋아요.", "자, 별빛 장화예요."], reward: { exp: 52000, silver: 300, items: [["boots_star", 1]] } }),
    // 12-10 2차 전직(Lv.30): 아버지를 베었다가 살린 떠난 기사가 '지키는 검'을 가르침 → 수호기사
    q_dj1: sub({ title: "[2차 전직] 지키는 검", giver: "kapitan", pre: ["q_d6"], minLevel: 30, area: "east_forge", jobAdvance: "guardian", desc: "흑철대장의 시험: 용암 대장간에서 용광로 골렘 10기를 쓰러뜨리고 거신의 모루로 돌아갑니다. 마치면 2차 전직 '수호기사'가 됩니다.", objectives: [kill("forge_golem", 10)],
      offer: [L(CP, "...벨 줄은 이미 안다. 네 검은 빠르고, 깊다."), L(CP, "그날 밤 나는 베는 검밖에 몰랐다. 그래서 네 아버지를 벴고, 그 뒤에야 지키는 법을 배웠다. 너무 늦게."), L(HERO, "지키는 법이요?"), L(CP, "방패를 세우는 법이다. 맞는 걸 겁내지 않고, 맞은 만큼 돌려주는 법. 대장간의 골렘 열 기를 상대로 한 걸음도 물러서지 말고 버텨 봐라.")],
      reminder: ["물러서지 마라. 막고, 돌려줘라."],
      done: [L(CP, "...버텼군. 발이 한 번도 뒤로 가지 않았다."), L(CP, "기사들은 이걸 '수호'라고 불렀다. 칼끝을 남에게서 거두고, 제 몸을 앞에 세우는 것."), L(HERO, "(아버지가 날 감싸던 그 밤이 떠오른다. 그 사람도 이렇게 서 있었을까.)"), L(CP, "이제 너는 수호기사다. 나처럼 늦지 마라.")],
      reward: { exp: 60000, silver: 600, items: [["potion", 10]] } }),
  });
  Object.defineProperty(AU.QUESTS.q_d9, "done", { enumerable: true, configurable: true, get() {
    return [L(UR, "별시계가 다시 돌아요! 끝나는 날의 다음 날로, 그다음 날로요."), L(HERO, "봉인은 버텼어요. 조금 더 무거워졌지만요."),
      ch("urania") === "time" ? L(UR, "저도 걱정 시간을 정했어요. 저녁 종이 울리고 모래시계 한 번. 오늘은 모래가 남더라고요.") : L(UR, "오늘 할 수 있는 일을 세어 봤어요. 게시판을 떼어 냈고, 탈레스 님과 차를 마셨고, 이제 잘 거예요."),
      L(UR, "도시 사람들은 아직 헤매요. 오늘 무얼 먹을지 고르는 데 반나절이 걸린대요. 그래도 다들 조금 웃어요."), L(UR, "우리 가문의 봉인 조각이에요. 이걸로 둘. 나머지는 전사와 도적과 해적의 몫이에요."),
      ch("kapitan") === "no" ? L(HERO, "(흑철대장을 용서하지 않았다. 그래도 아버지가 살아 있다는 사실은, 그 사람에게서 왔다.)") : L(HERO, "(흑철대장을 어떻게 생각해야 할지 아직 모른다. 모르는 채로, 우선 아버지에게 간다.)"),
      L(UR, "아르케아로 가시는 거죠? 별점을 봐 드릴까요?"), L(HERO, "아니요. 가서 직접 볼게요."), L(UR, "...네. 그게 제일 좋은 점괘네요.")]; } });

  /* ---------- 보스 장면 ---------- */
  const SCENES = [
    { map: "east_anvil", quest: "q_d5", flag: "colossus_met", type: "colossus", x: 860, color: "#FF9A4D", who: HERO, lines: ["모루 위의 쇳덩이가 천천히 일어섭니다. 부서진 왕관 아래에서 붉은 눈이 켜집니다.", L(HERO, "(망치를 높이 들면 뛰고, 바닥을 훑는 불길도 뛰어넘자. 침착하게.)")],
      down: ["거신이 무너지자 화로의 불이 하나씩 꺼집니다.", "어둠 속에서 누군가 걸어 나옵니다. 낡은 망토 아래로, 잊을 수 없는 검은 갑옷이 보입니다."] },
    { map: "east_altar", quest: "q_d8", flag: "oneiros_met", type: "oneiros", x: 860, color: "#7C9BFF", who: ON, lines: [
      L(ON, "올 줄 알았다. 이 시각, 그 발소리까지. 모두 정해져 있었지."), L(HERO, "사람들의 별점을 바꿔 적은 게 당신이죠?"), L(ON, "그들이 원했다. 고르는 건 괴롭고, 틀리는 건 더 괴롭지. 나는 대신 골라 주었을 뿐. 세상의 끝도, 대신 골라 주마."),
      L(HERO, "저도 틀릴까 봐 무서워요. 그래도 제가 고른 길에서 만난 사람들이 있어요. 그건 당신 별점에 없었을걸요."), L(ON, "...없었다. 너라는 별은, 처음부터 내 지도에 없었다. 그러니 지워야겠다.")],
      down: [L(ON, "보이지 않는다... 다음이, 보이지 않아."), L(HERO, "다들 그래요. 안 보여도 걷는 거예요."), L(ON, "...이것이 모른다는 것인가. 무섭구나. 그런데 어째서, 조금 설레는가."), "오네이로스가 눈가리개를 풀고 하늘을 올려다봅니다. 별빛이 되어 흩어지는 얼굴이 아이처럼 보입니다."] }
  ];
  A4.checkScene = function () {
    const W0 = AU.World, G = AU.G; if (!W0 || !G || !G.S || AU.UI.dialog || AU.UI.modal || W0.trans) return;
    const s = SCENES.find((q) => q.map === W0.mapId); if (!s || G.S.flags[s.flag] || G.questStatus(s.quest) !== "active") return;
    AU.UI.say(s.who, s.lines, { noCancel: true, end: () => { G.S.flags[s.flag] = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: s.x, y: 586, t: 0, dur: 0.6, r: 160, color: s.color }); G.save("boss"); } });
  };
  const ready = (fn) => { if (AU.World && AU.World.killMonster && AU.UI) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => { const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments), s = SCENES.find((q) => q.type === m.type); if (s) setTimeout(() => AU.UI.say(s.who, s.down), 800); return r; }; setInterval(A4.checkScene, 1000); });

  /* ---------- 점검용: 개발 창(F2) 4막 첫머리 ---------- */
  A4.devStart = function () {
    AU.Act3.devStart(3); const G = AU.G, S = G.S;
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && /^q_n\d/.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { nyktea_met: true, boss_nyktea: true, a3_done: true }); let g = 0; while (S.level < 29 && g++ < 30) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    for (const id of ["sword_wind", "hat_wind", "top_wind", "pants_sylva", "boots_wind", "neck_wind"]) { if (!G.count(id) && S.equip[AU.ITEMS[id].slot] !== id) G.giveItem(id, 1, true); G.equip(id); }
    for (const k of ["west_pilgrim", "north_forest", "north_town", "north_swamp"]) S.visited[k] = true; G.giveItem("potion", 20, true); if (!G.count("seal_piece")) G.giveItem("seal_piece", 1, true); /* 12-11 3막 보상(바람의 봉인 조각)도 받은 상태로 */ S.hp = G.d().maxHp; AU.World.enterMap("north_town", 2100); G.save("dev"); G.changed();
  };
  // 12-11 4막 평소 대사를 진행에 맞게: 우라니아는 잠을 찾기 전(q_d3)엔 불면, 탈레스는 4막 뒤
  AU.idlePhase("urania", [["q_d3", ["하품이 나오네요. ...하품이 나온 게 얼마 만이죠?", "내일을 다 알 수는 없어요. 그래도 오늘 밤하늘은 예쁘네요."]],
    [() => true, ["별시계가 멈춘 뒤로 눈을 감아도 별점이 보여요. 그래서 잘 수가 없어요.", "내일 일을 다 알아야 마음이 놓일 것 같은데... 다 알아도 놓이지가 않네요."]]]);
  AU.idlePhase("thales", [["q_d9", ["오늘은 별점을 안 봤습니다. 대신 차를 고르는 데 반나절이 걸렸지요.", "어느 문을 열지 정하는 건 어렵군요. 그래도 제가 고른 문은 오래 기억에 남습니다."]]]);
})();
