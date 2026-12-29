/* 12-27 2막 1장 사이 '사막의 첫날 밤'(q_v2n): 길드 특별 파견(q_v1) 다음, 모래 대상로(q_v2) 앞
   흐름: 저녁 야영 준비(땔감·낙타·수레) → 모닥불 이야기(하나를 더 물음) → 첫 보초 → 모래 도적의 습격(셋을 쓰러뜨리면)
        → 작은 상자만 든 도적을 모래 언덕으로 뒤쫓음 → 초록 밀랍이 찍힌 상자(열지는 못함) → 새벽, 대상로로 출발
   단계는 퀘스트 기록(spots·prog)에서만 셈하므로, 맵을 나갔다 오거나 저장을 이어하거나 쓰러져도 하던 단계부터 이어짐
   장면 장치(AU.Scene)는 act1_bridge.js. 대사 원본: 2막 문서 '1막 끝에서 타마리스까지 대사 초안' 6번 장면 */
window.AU = window.AU || {};
/* 2막 사람들의 얼굴(12-29). 이름으로 찾아 대화창과 인물에 함께 씀. 모래 도적은 두건을 벗은 10화부터라 act2_bazaar.js·act2_dome.js에서만 */
AU.FACES = { "메르바 할머니": "pt_npc_merva", "우물장이": "pt_npc_mine_well", "셈이 빠른 아이": "pt_npc_mine_kid", "라시드": "pt_npc_rashid", "나딤": "pt_npc_nadim", "배달꾼": "pt_npc_courier", "꽃 파는 아이": "pt_npc_flower_kid", "도적 두목": "pt_npc_bandit_boss" };
for (const n of ["merva", "mine_well", "mine_kid", "rashid", "nadim", "courier", "flower_kid", "bandit", "bandit_boss"]) AU.ASSETS["pt_npc_" + n] = { path: "assets/portrait/npc_" + n + ".webp", optional: true };
(function () {
  const L = (npc, t) => ({ npc, t }), SC = AU.Scene, Q = "q_v2n", MAP = "d_camp", W0 = 3540, FIRE = { x: 728, y: 378 };
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const SP = { name: "파블로스", portrait: "pt_npc_spicer" }, OLD = { name: "늙은 마부", portrait: "pt_npc_driver_old" }, BOY = { name: "어린 마부", portrait: "pt_npc_driver_boy" }, BAN = { name: "모래 도적", portrait: "" };
  const S_ = () => AU.G && AU.G.S, rec = () => { const S = S_(); return S && S.quests[Q]; };
  const got = (k) => { const r = rec(); return !!(r && (r.state === "done" || (r.spots && r.spots[k]))); }, CHORES = ["n_wood", "n_camel", "n_wheel"], KILL = 3, ALL = 5, KI = 3;   // KI: 처치 목표의 순번
  const killed = () => { const r = rec(); return (r && r.prog && r.prog[KI]) || 0; };
  const phase = () => { const r = rec(); if (!r) return "none"; if (r.state === "done") return "after"; if (!CHORES.every(got)) return "eve"; if (!got("n_fire")) return "fire"; if (!got("n_watch")) return "watch"; if (killed() < KILL) return "raid"; if (!got("n_chase")) return "chase"; return "box"; };
  SC.nightPhase = phase;

  Object.assign(AU.ASSETS, {
    d_camp_eve: { path: "assets/bg/d_camp_eve.webp" }, d_camp_night: { path: "assets/bg/d_camp_night.webp" }, pf_sand_night: { path: "assets/object/pf_sand_night.webp" },
    npc_driver_old: { path: "assets/char/npc_driver_old.webp" }, npc_driver_boy: { path: "assets/char/npc_driver_boy.webp" },
    pt_npc_driver_old: { path: "assets/portrait/npc_driver_old.webp" }, pt_npc_driver_boy: { path: "assets/portrait/npc_driver_boy.webp" }
  });

  /* ---------- 사람들: 상단의 파블로스는 항구의 상점 주인과 따로 둠(길 안내가 섞이지 않게) ---------- */
  Object.assign(AU.NPCS, {
    camp_spicer: { name: "파블로스", title: "향신료 상인", sprite: "npc_spicer", portrait: "pt_npc_spicer", idle: ["물은 한 모금 머금고, 셋을 세고, 삼키시오.", "짐은 잃어도 다시 사면 되오. 사람은 못 사지."] },
    camp_old: { name: "늙은 마부", title: "마부", sprite: "npc_driver_old", portrait: "pt_npc_driver_old", idle: ["사막의 밤은 소리로 보는 거라네.", "나는 마부가 되기 전에 우물을 파던 사람이야."] },
    camp_boy: { name: "어린 마부", title: "마부", sprite: "npc_driver_boy", scale: 0.86, portrait: "pt_npc_driver_boy", idle: ["후추가 오늘은 기분이 좋아요. 귀를 보면 알아요.", "타마리스에 가면 물을 배부르게 마실 거예요."] }
  });
  const at = (a, b, c) => [{ id: "camp_spicer", x: a }, { id: "camp_old", x: b }, { id: "camp_boy", x: c }];
  const PEOPLE = { eve: at(960, 1380, 1210), fire: at(600, 850, 950), box: at(600, 850, 950), raid: at(120, 205, 290) }; PEOPLE.chase = PEOPLE.raid;

  /* ---------- 적 ---------- */
  const M = AU.MONSTERS;
  M.n_bandit = Object.assign({}, M.d_bandit, { hp: 380, atk: 46, chase: 1700, speed: 110, noRespawn: true });   // 셋씩 몰려오므로 대상로의 도적보다 조금 약함
  const RUN = Object.assign({}, M.n_bandit, { name: "상자를 든 도적", noDie: true, atk: 0, chase: 0, patrolSpeed: 235 }), CLIMB = Object.assign({}, RUN, { patrolSpeed: 118 }), STAY = Object.assign({}, M.n_bandit, { chase: 260 }), END_X = 3400;

  /* ---------- 불빛·상자 그림 ---------- */
  const lit = () => ["fire", "watch", "box", "after"].includes(phase());
  const deco = (ctx, W, layer) => {
    const t = W.time;
    if (layer === "back" && lit()) {
      const k = phase() === "watch" ? 0.7 : 1; ctx.save(); ctx.translate(FIRE.x, FIRE.y); ctx.scale(k, k);
      for (const [c, w, h, s] of [["rgba(226,86,28,.92)", 30, 74, 0], ["rgba(250,156,44,.95)", 21, 54, 1.7], ["rgba(255,232,150,.98)", 11, 32, 3.1]]) {
        const a = Math.sin(t * 7 + s) * 5, b = Math.sin(t * 9.3 + s) * 4, hh = h + Math.sin(t * 6 + s) * 6; ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(-w, 0); ctx.bezierCurveTo(-w * 1.1, -hh * 0.45, -w * 0.25 + a, -hh * 0.55, a, -hh); ctx.bezierCurveTo(w * 0.3 + b, -hh * 0.6, w * 1.15, -hh * 0.4, w, 0); ctx.quadraticCurveTo(0, 9, -w, 0); ctx.fill();
      }
      for (let i = 0; i < 6; i++) { const q = (t * 0.45 + i / 6) % 1; ctx.globalAlpha = (1 - q) * 0.9; ctx.fillStyle = "#FFC46B"; ctx.beginPath(); ctx.arc(Math.sin(i * 2.4 + t * 1.3) * (8 + q * 18), -56 - q * 90, 2.1 * (1 - q) + 0.6, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (layer === "front" && runner && runner.alive) {   // 옆구리에 낀 작은 상자(초록 밀랍)
      const x = runner.x + runner.dir * 16, y = runner.y - 62 + Math.sin(t * 16) * 2; ctx.save(); ctx.translate(x, y); ctx.rotate(runner.dir * 0.12);
      ctx.fillStyle = "#7A5230"; ctx.strokeStyle = "#2E1D10"; ctx.lineWidth = 2.5; W.rr(ctx, -20, -14, 40, 28, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#A87A48"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(18, -4); ctx.stroke(); ctx.fillStyle = "#3FA35B"; ctx.strokeStyle = "#1D5A30"; ctx.beginPath(); ctx.arc(0, -4, 6, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  };

  /* ---------- 맵: 왼쪽은 야영지, 오른쪽(x 1700부터)은 모래 언덕 ---------- */
  const rock = (x, y, w) => ({ x, y, w, thin: true, get skin() { return camp.bg === "d_camp_eve" ? "pf_sand" : "pf_sand_night"; } }), ROCKS = [rock(1830, 538, 200), rock(2130, 520, 190), rock(2430, 538, 200), rock(2730, 516, 190), rock(3030, 538, 200)];
  const say = (npc, lines, end, opt) => AU.UI.say(npc, lines, Object.assign({ end }, opt || {}));
  const pickOne = (id, prompt, options, then) => AU.UI.say(HERO, prompt, { noCancel: true, choices: options.map((o) => ({ label: o.label, key: null, fn: () => { S_().flags["choice_" + id] = o.flag; AU.G.log("선택 [사막의 첫날 밤]: " + o.label); AU.G.save("choice"); say(HERO, o.reply.concat(o.tail || []), then); } })) });
  const fade = (x) => { const W = AU.World; if (W.mapId === MAP) W.travel(MAP, x == null ? W.player.x : x); };
  const camp = AU.MAPS[MAP] = {
    name: "대상로 첫 야영지", width: W0, safe: false, hidden: true, start: 330, ropes: [], spawns: [], noMonster: [0, 380],
    platforms: [{ x: 0, y: 590, w: W0 }].concat(ROCKS),
    slowAt: (p) => (p.onGround && p.x > 1740 && p.x < 3300 && !(p.platform && p.platform.thin) ? 0.55 : 1),   // 모래에 발이 빠짐. 바위 위와 공중에서는 제 속도
    deco, glow: () => (lit() ? [{ x: FIRE.x, y: FIRE.y - 20, r: phase() === "watch" ? 190 : 270, a: 0.5, c: "255,150,60" }] : []),
    bgm: () => (["raid", "chase"].includes(phase()) ? "raid" : "valley"),
    spots: [
      { id: "n_wood", img: "ob_none", x: 1520, kind: "investigate", verb: "줍기", label: "땔감", lines: [
        "부서진 짐수레 곁에 마른 널빤지가 쌓여 있습니다. 한 아름 안아 듭니다.",
        L(OLD, "바람 부는 쪽에 불을 피우면 밤새 연기만 먹어. 이쪽일세.")], onDone: () => chore() },
      { id: "n_camel", img: "ob_none", x: 1075, kind: "investigate", verb: "뜨기", label: "낙타에게 줄 물", lines: [
        "항아리에서 물을 떠서 언덕 아래 묶어 둔 낙타에게 가져다줍니다. 낙타 한 마리가 부르기도 전에 고개를 듭니다.",
        L(BOY, "얘 이름은 후추예요. 물통 소리를 저보다 먼저 들어요.")], onDone: () => chore() },
      { id: "n_wheel", img: "ob_none", x: 840, kind: "investigate", verb: "돌 괴기", label: "수레바퀴", lines: [
        "수레가 밤새 밀리지 않도록 바퀴 앞뒤에 돌을 괴었습니다. 비단과 은화 궤짝 사이에 작은 상자 하나가 놓여 있습니다.",
        L(SP, "그 작은 상자는 조심히 다뤄 주시오. 내 짐이 아니라 맡은 짐이라.")], onDone: () => chore() },
      { id: "n_fire", img: "ob_none", x: 728, kind: "investigate", manual: true, verb: "앉기", label: "모닥불", portrait: "pt_npc_spicer", lines: [
        "불 위에서 콩과 향신료가 끓습니다. 파블로스가 물주머니를 건넵니다.",
        L(SP, "사막에선 물을 이렇게 마시오. 한 모금 머금고, 셋을 세고, 삼키고. 급히 마시면 몸이 물을 못 알아봐요."),
        L(HERO, "하나, 둘, 셋. ...정말 다르네요."),
        L(OLD, "십 년 전엔 그 한 모금으로 하루를 버텼지. 타마리스 우물이 한 해에 열한 개나 말랐어. 나는 형을 묻고 도시를 떠났고."),
        L(BOY, "지금은 물이 콸콸 나온대요. 상회가 물길을 찾아 줬대요."),
        L(OLD, "그래. 고마운 일이지. ...그런데 이상하지. 나는 우물을 파던 사람인데, 마른 우물에서 다시 물이 났다는 얘기는 들어 본 적이 없어."),
        L(HERO, "새 물길을 찾은 게 아닐까요?"),
        L(OLD, "그랬겠지. 늙은이가 뭘 알겠나. 콩이나 드시게."),
        "언덕 너머에 다른 불빛이 보입니다. 초록 깃발 하나가 불빛에 흔들립니다.",
        L(HERO, "저 사람들은 보초가 없네요."),
        L(OLD, "초록 깃발을 단 상단이네. 저치들은 보초도 안 세워. 한 번도 안 털렸으니까."),
        L(HERO, "왜 저 상단만요?"),
        L(SP, "글쎄, 도적도 겁나는 이름이 있는 거겠지. 깃발값이 짐값의 셋 중 하나라, 나는 못 달았소.")],
        onDone: () => pickOne("night_fire", [L(HERO, "(잠들기 전에 하나만 더 물어볼까?)")], [
          { label: "레안드로라는 모험가를 아세요?", flag: "leandro", reply: [L(HERO, "레안드로라는 모험가를 아세요?"), L(SP, "석 달 전에 초록 깃발 상단과 함께 가는 걸 봤소. 셋 다 웃고 있었지. 돌아오는 건 못 봤고.")] },
          { label: "이 길을 왜 계속 다니세요?", flag: "road", reply: [L(HERO, "이 길을 왜 계속 다니세요?"), L(SP, "딸이 타마리스에 있소. 물값을 벌려면 다녀야지. 장사꾼이 겁난다고 하면 짐을 누가 맡기겠소.")] },
          { label: "(그냥 불을 본다.)", flag: "quiet", reply: ["아무도 말하지 않습니다. 장작이 무너지고 불씨가 하늘로 올라갑니다. 어린 마부가 별을 세다가 잠듭니다."] }],
          () => { const S = S_(), max = AU.G.d().maxHp; if (S.hp < max) { S.hp = max; AU.G.toast("따뜻한 콩을 먹고 HP가 모두 회복되었습니다.", "good"); } AU.G.completeSpot("n_fire"); fade(); }) },
      { id: "n_watch", img: "ob_none", x: 728, kind: "investigate", verb: "서기", label: "첫 보초", portrait: "pt_npc_spicer", lines: [
        L(SP, "첫 보초를 부탁하오. 달이 저 언덕에 걸리면 깨우시오."),
        "불이 작아지고 모두 잠듭니다. 주인공 혼자 깨어 있습니다. 품에서 금속 조각을 꺼내 불빛에 비춰 봅니다.",
        L(HERO, "(아버지라면 뭐라고 하셨을까. '모르는 나무는 먼저 두드려 봐라.' ...두드려 보고 있어요. 천천히.)"),
        "낙타 후추가 고개를 듭니다. 귀가 언덕 쪽으로 돌아갑니다.",
        L(HERO, "(물통 소리를 사람보다 먼저 듣는다고 했지. ...지금은 무슨 소리를 듣는 거지?)"),
        "모래가 흘러내리는 소리. 하나가 아닙니다.",
        L(HERO, "다들 일어나요! 수레 안쪽으로!"),
        "모닥불이 꺼지고, 언덕에서 그림자가 쏟아져 내려옵니다."], onDone: () => AU.G.toast("모래 도적이 몰려옵니다! 천막 앞까지 물러나면 숨을 고를 수 있습니다.", "warn") },
      { id: "n_box", img: "ob_none", x: 728, kind: "investigate", manual: true, verb: "살피기", label: "되찾은 상자", portrait: "pt_npc_spicer", lines: [
        "되찾은 상자를 불빛에 비춰 봅니다. 뚜껑에 초록 밀랍이 찍혀 있습니다.",
        L(HERO, "파블로스 씨. 이 상자, 누가 맡겼어요?"),
        L(SP, "포르투 노바에서 전해 달라고 맡긴 짐이오. 얼굴은 못 봤소. 빈 상자를 돌려보내는 거라던데... 빈 상자치고는 삯이 후했지.")],
        onDone: () => pickOne("night_box", [L(HERO, "(빈 상자를 훔치려고 다섯이나 달려들었다고?)")], [
          { label: "열어 봐요. 사람이 다칠 뻔했어요.", flag: "open", reply: ["파블로스가 상자 위에 두 손을 얹습니다. 손이 떨리고 있습니다.", L(SP, "열지는 마시오. 밀랍을 깬 상인은 타마리스에서 다시는 물을 못 사요. 농담이 아니라, 정말로 못 사요. 내 딸도.")], tail: NEXT },
          { label: "(가만히 흔들어 본다.)", flag: "shake", reply: ["안에서 사각, 하고 종이 스치는 소리가 납니다.", L(HERO, "(비어 있지 않아.)"), L(SP, "...나는 못 들었소. 호위 양반도 못 들은 거요. 밀랍을 깬 상인은 타마리스에서 다시는 물을 못 사요.")], tail: NEXT }],
          () => { AU.G.completeSpot("n_box"); if (AU.World.mapId === MAP) AU.World.travel("d_road", 160); }) }
    ],
    area: { desc: "무너진 다리 아래 협곡을 돌아 나온 상단의 첫 야영지입니다. 수레 너머로 모래 언덕이 끝없이 이어집니다." }
  };
  const NEXT = [L(OLD, "저기 좀 보게."), "언덕 너머 초록 깃발의 모닥불이 아까와 똑같이 타고 있습니다. 비명이 들렸을 텐데 아무도 일어나지 않았습니다.", L(BOY, "못 들은 걸까요?"), L(OLD, "...들었겠지.")];
  const sp = (id) => camp.spots.find((s) => s.id === id);
  SC.gate(sp("n_fire"), () => CHORES.every(got)); SC.gate(sp("n_watch"), () => got("n_fire")); SC.gate(sp("n_box"), () => got("n_chase"));
  const chore = () => { if (CHORES.every(got)) { AU.G.toast("야영 준비가 끝났습니다. 해가 집니다.", "good"); fade(); } };   // 셋째 일을 마치면 화면이 어두워졌다 밝아지며 밤이 됨
  // 배경·사람·입구는 단계에 따라 바뀜. 배경만은 맵에 들어올 때 정해 두어, 화면이 바뀌는 사이에만 밤이 되게 함
  let bgTok = null, bgNow = "d_camp_night";
  const get = (k, fn) => Object.defineProperty(camp, k, { enumerable: true, configurable: true, get: fn });
  get("bg", () => { const W = AU.World, here = W && W.mapId === MAP; if (here && bgTok === W.monsters) return bgNow; const v = phase() === "eve" ? "d_camp_eve" : "d_camp_night"; if (here) { bgTok = W.monsters; bgNow = v; } return v; });
  get("npcs", () => PEOPLE[phase()] || []);
  get("hint", () => ({ eve: "야영 준비를 도와주세요", fire: "모닥불 곁으로 가세요", watch: "모닥불 곁에서 보초를 서세요", raid: "야영지를 지키세요", chase: "▶ 오른쪽 모래 언덕으로 쫓아가세요", box: "모닥불 곁으로 가세요" })[phase()]);
  const back = { x: 50, to: "east_road", toX: AU.MAPS.east_road.width - 160, label: "동쪽 해안 절벽길" }, on = { x: W0 - 50, to: "d_road", toX: 160, label: "모래 대상로" };
  get("portals", () => { const p = phase(); return p === "raid" || p === "chase" ? [] : p === "after" ? [back, on] : [back]; });
  AU.AREA_LINKS.push(["east_road", MAP], [MAP, "d_road"]);

  /* ---------- 습격과 추격 ---------- */
  let runner = null, last = null, calling = false;
  const bandits = (W) => W.monsters.filter((m) => m.alive && m.type === "n_bandit" && m !== runner);
  const spawnAt = (W, x) => { const m = W.spawn("n_bandit", x, undefined, 400, 3300, "night"); m.state = "chase"; m.dir = -1; return m; };
  const RUSH = [L(HERO, "(은화 궤짝을 그냥 지나친다? 비단도? ...저 작은 상자만 노리고 있다!)")];
  const startRun = (W, first) => {
    const p = W.player, b = bandits(W), m = b.sort((a, c) => Math.abs(a.x - 900) - Math.abs(c.x - 900))[0] || spawnAt(W, Math.max(900, p.x + 300));
    STAY.attacks = M.n_bandit.attacks; b.forEach((q) => { q.atk = q.nextAtk = null; q.lift = 0; if (q !== m) { q.d = STAY; q.state = "patrol"; } }); m.atk = m.nextAtk = null; m.lift = 0;   // 하던 공격을 비우고 새 역할로
    m.d = RUN; m.hp = m.maxHp; m.x = Math.min(END_X - 300, Math.max(first ? 900 : 1100, p.x + (first ? 240 : 420))); m.min = 400; m.max = END_X; m.dir = 1; m.state = "patrol"; m.pause = 0; m.kb = 0; runner = m;
  };
  const caught = (W) => {
    const m = runner, early = m.x < END_X - 60; calling = true; m.d = Object.assign({}, RUN, { patrolSpeed: 0 }); m.dir = Math.sign(W.player.x - m.x) || -1;
    say(BAN, [(early ? "모래 언덕 위에서" : "언덕 끝에서") + " 도적을 따라잡습니다.", L(BAN, "말이 다르잖아! 오늘 밤엔 호위가 없다고 했는데!"), L(HERO, "...누가 그랬는데?"), "도적의 얼굴이 굳습니다. 상자를 내던지고 어둠 속으로 미끄러져 내려갑니다.", L(HERO, "(누가 알려 줬다. 이 상단이 오늘, 여기서, 호위도 없이 잔다고.)")], () => {
      W.fx.push({ kind: "ring", x: m.x, y: m.y - 4, t: 0, dur: 0.5, r: 70, color: "#E3C07A" }); W.monsters.forEach((q) => { q.alive = false; q.respawnT = -1; }); runner = null; calling = false;
      if (early) { AU.G.giveItem("potion", 2); AU.G.toast("언덕을 넘기 전에 따라잡았습니다! 보너스: 물약 2", "good"); }
      AU.G.completeSpot("n_chase"); fade(560);
    });
  };
  SC.on(MAP, {
    enter(W) {
      runner = null; calling = false; const ph = last = phase(), S = S_();
      if (ph === "eve" && !S.flags.night_open) SC.when(() => say(SP, ["수레 셋을 둥글게 세우고 가운데에 불을 피울 자리를 잡습니다. 하늘 끝이 붉습니다.", L(SP, "해가 떨어지면 금방 추워집니다. 호위 양반, 손 좀 빌립시다. 땔감을 모으고, 낙타에게 물을 주고, 수레바퀴에 돌을 괴어 주시오.")], () => { S.flags.night_open = true; AU.G.save("story"); }), 700);
      if (ph === "raid") for (let i = 0; i < Math.min(KILL, ALL - killed()); i++) spawnAt(W, 1420 + i * 130);
      if (ph === "chase") { startRun(W, false); AU.G.toast("상자를 든 도적이 모래 언덕으로 달아납니다!", "warn"); }
    },
    tick(W) {
      const ph = phase(), p = W.player;
      if (ph !== last) {
        last = ph;
        if (ph === "raid") for (let i = 0; i < KILL; i++) spawnAt(W, 1420 + i * 130);
        if (ph === "chase") { calling = true; SC.when(() => { say(HERO, RUSH, () => { calling = false; startRun(W, true); AU.G.toast("모래에서는 발이 빠져 느려집니다. 바위를 밟고 뛰어가세요!", "info"); }); }, 350); }
      }
      if (ph === "raid" && !p.dead) { const n = bandits(W).length, k = killed(); if (n < KILL && n + k < ALL) spawnAt(W, Math.min(2300, Math.max(1420, p.x + 720))); }
      if (ph === "chase" && runner && !calling) { const d = runner.x < 1800 ? RUN : CLIMB; if (runner.d !== d) runner.d = d; }   // 언덕까지는 빠르게 달아나고, 모래를 오르며 느려짐
      if (ph === "chase" && runner && !calling && !p.dead && !W.isBlocked()) {
        if (Math.abs(p.x - runner.x) < 105 && Math.abs(p.y - runner.y) < 150 && runner.x > 1700) caught(W);
        else if (runner.x < p.x - 60) runner.dir = 1, runner.x = Math.min(END_X, p.x + 40);   // 앞질러 지나치면 바로 앞에 있는 것으로
      }
    }
  });
  // 야영지에서 쓰러지면 항구가 아니라 천막 앞에서 일어남
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === MAP && phase() !== "after" ? { map: MAP, x: 330, text: "천막 앞에서 다시 일어났습니다." } : old(id)); }

  /* ---------- 새벽: 대상로에 처음 들어설 때 한 번 ---------- */
  SC.on("d_road", { enter() {
    const S = S_(); if (!S.flags.choice_night_box || S.flags.night_dawn) return;
    SC.when(() => say(SP, ["새벽입니다. 모래 위에 도적들의 발자국이 남아 있습니다. 발자국은 언덕을 넘어, 타마리스 쪽으로 곧게 이어집니다.", L(HERO, "(사막으로 달아난 게 아니야. 도시로 돌아갔다.)"), L(SP, "자, 셋을 세고 삼키고. 갑시다. 나흘 남았소.")], () => { S.flags.night_dawn = true; AU.G.save("story"); }), 600);
  } });
  AU.MAPS.d_road.bgm = "east_field";

  /* ---------- 퀘스트 ---------- */
  const v2 = AU.QUESTS.q_v2;
  AU.QUESTS[Q] = {
    type: "main", giver: "npc_spicer", minLevel: 15, title: "사막의 첫날 밤", pre: ["q_v1"], area: MAP, autoDone: true, stepwise: true, next: "q_v2",
    desc: "파블로스의 상단과 함께 사막으로 떠납니다. 첫 밤은 무너진 다리 아래 협곡을 돌아 나온 야영지에서 보냅니다. 야영 준비를 돕고 첫 보초를 서세요.",
    objectives: [{ kind: "investigate", targets: CHORES, label: "야영 준비 돕기" }, { kind: "investigate", targets: ["n_fire"], label: "모닥불 곁에 앉기" }, { kind: "investigate", targets: ["n_watch"], label: "첫 보초 서기" },
      { kind: "kill", target: "n_bandit", count: KILL, label: "모래 도적 막아 내기" }, { kind: "investigate", targets: ["n_chase"], label: "상자를 든 도적 쫓기" }, { kind: "investigate", targets: ["n_box"], label: "되찾은 상자 살피기" }],
    offer: [v2.offer[0], v2.offer[1],
      "동쪽 절벽길의 다리가 무너진 뒤로 상단은 협곡 아랫길로 돌아가오. 첫 밤은 그 아래에서 야영이오. 무너진 다리 들머리로 오시오.", v2.offer[3]],
    reminder: ["무너진 다리 아래 야영지에서 봅시다."],
    reward: { exp: 6000, silver: 200, items: [["potion", 3]] }
  };
  v2.pre = [Q]; { const a = AU.NPCS.npc_spicer.quests; a.splice(a.indexOf("q_v2"), 0, Q); }
  { const c = AU.CHAPTERS.find((x) => x.act === 2 && x.ids.includes("q_v2")); c.ids.splice(c.ids.indexOf("q_v2"), 0, Q); }
})();
