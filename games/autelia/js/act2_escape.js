/* 12-28 2막 9화 '마른 우물 아래'(2막 3장 뒤, q_v19~q_v24)
   숨 고르는 법(q_v19: 다몬을 따라 숨쉬기 → '버스트') → 네 사람의 조각(q_v20) → 교대 시간(q_v21: 마흔 번의 숨 동안 열쇠 가져오기)
   → 숨이 막히는 갱(q_v22: 검은 가루, 떨어지는 돌) → 수문 앞의 바산(q_v23) → 솟아오른 우물(q_v24)
   장면 장치(AU.Scene)는 act1_bridge.js. 대사 원본: 2막 문서 '3장 대사 초안' 9화 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true }), SC = AU.Scene, CITY = "d_city", MINE = "d_mine", CELL = "d_cell", BUNK = "d_bunk", POST = "d_post", DUST = "d_dust", SLU = "d_sluice", WELL = "d_well";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const who = (name, pt) => ({ name, portrait: pt || AU.FACES[name] || "" }), AD = who("아딜", "pt_adil"), VA = who("바산", "pt_vasan"), DM = who("다몬", "pt_damon"), OLD = who("늙은 일꾼"), WL = who("우물장이"), KID = who("셈이 빠른 아이"), RS = who("라시드"), ND = who("나딤"), GD = who("경비병"), BREAD = who("빵을 든 아주머니", "pt_tm_bread"), GATE = who("문지기", "pt_tm_gate");
  const S_ = () => AU.G && AU.G.S, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn }), getter = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? d.get : () => (d ? d.value : undefined); };
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50), NEVER = () => false, sfx = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } };
  const kalDown = () => S_().flags.choice_kalim !== "read" && qs("sq_kalim") !== "active";

  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  for (const n of ["d_bunk", "d_post", "d_dust", "d_sluice"]) IMG(n, "bg/" + n + ".webp"); for (const n of ["mine_well", "mine_kid", "rashid", "nadim"]) IMG("npc_" + n, "char/npc_" + n + ".webp");
  IMG("ob_rock_mine", "object/rock_mine_low.webp");
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: AU.FACES[name] || "", idle }, more || {}); };
  N("cell_damon", "다몬", "방패잡이", "npc_damon", ["벽에 등 붙이고 앉아."], { portrait: "pt_damon" });
  N("bk_well", "우물장이", "늙은 우물장이", "npc_mine_well", ["물은 거짓말을 안 해. 사람이 하지."]);
  N("bk_kid", "셈이 빠른 아이", "일꾼", "npc_mine_kid", ["하나, 둘, 셋... 말 걸면 또 까먹어요."], { scale: 0.82 });
  N("bk_rashid", "라시드", "전 경비병", "npc_rashid", ["띠를 푼 자리는 햇볕을 안 봐서 하얗소."]);
  N("bk_nadim", "나딤", "아딜의 형", "npc_nadim", ["깡, 깡, 깡. 이제는 안 쳐도 되겠네요."]);
  N("es_damon", "다몬", "방패잡이", "npc_damon", ["뒤는 내가 본다니까."], { portrait: "pt_damon" });
  N("es_old", "늙은 일꾼", "일꾼", "npc_mine_old", ["말할 숨이 있으면 걸으시오."]); N("es_a", "돌 나르는 사람", "일꾼", "npc_mine_a", ["넷 세고, 길게..."]); N("es_b", "체 치는 사람", "일꾼", "npc_mine_b", ["앞사람 어깨만 보고 가요."]);
  N("wl_vasan", "바산", "창고 감독이던 사람", "npc_vasan", ["..."], { portrait: "pt_vasan" });

  /* ==================== 9-1. 숨 고르는 법: 누르고(들이마시기) → 멈추고 → 놓기(길게 내쉬기) ==================== */
  const BR = SC.breath = { on: false, n: 0, st: "wait", t: 0, held: false }, T_IN = 3.2, T_HOLD = 1.6, T_OUT = 4.6;
  BR.open = function (done) {
    if (BR.on) return; Object.assign(BR, { on: true, n: 0, st: "wait", t: 0, held: false }); AU.UI.modal = true;
    const st = document.getElementById("stage") || document.body, box = document.createElement("div"); box.id = "breathe"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "숨 고르기");
    box.style.cssText = "position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(14,10,8,.72);touch-action:none;font-family:'Noto Sans KR',sans-serif;color:#F7ECD2";
    box.innerHTML = '<canvas width="420" height="420" style="width:min(420px,58%);aspect-ratio:1;display:block"></canvas><p class="br-say" style="margin:4px 0 0;font-size:22px;font-weight:700;min-height:32px" aria-live="polite"></p><p class="br-tip" style="margin:6px 0 0;font-size:15px;opacity:.85">Space(또는 화면)를 누르고 있으면 들이마시고, 손을 떼면 내쉽니다. 세 번 숨을 고르세요.</p>';
    st.appendChild(box); const cv = box.querySelector("canvas"), c = cv.getContext("2d"), txt = box.querySelector(".br-say"); let say = "", raf = 0, last = performance.now();
    const tell = (t) => { if (t !== say) { say = t; txt.textContent = t; } }; tell("다몬: 넷을 세면서 들이마셔.");
    const end = (ok) => { if (!BR.on) return; BR.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); window.removeEventListener("keyup", ku, true); box.remove(); AU.UI.modal = false; if (ok) done(); };
    const set = (s) => { BR.st = s; BR.t = 0; };
    const down = () => { if (BR.held) return; BR.held = true; if (BR.st === "wait") set("in"); else if (BR.st === "out" && BR.t < T_OUT * 0.8) { set("wait"); BR.held = false; tell("다몬: 더 길게 내쉬어. 들이마신 것보다 길게."); } };
    const up = () => { if (!BR.held) return; BR.held = false; if (BR.st === "in" || BR.st === "hold") { set("wait"); tell("다몬: 급해. 끝까지 채우고 멈춰. 다시."); } else if (BR.st === "let") set("out"); };
    const isKey = (e) => e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact);
    const kd = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) down(); } }, ku = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); up(); } };
    window.addEventListener("keydown", kd, true); window.addEventListener("keyup", ku, true); box.addEventListener("pointerdown", (e) => { e.preventDefault(); down(); }); for (const k of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(k, up);
    const loop = (now) => {
      if (!BR.on) return; if (!AU.UI.modal) return end(false); const dt = Math.min(0.05, (now - last) / 1000); last = now; BR.t += dt; let k = 0;   // k: 원의 크기 0~1
      if (BR.st === "in") { k = Math.min(1, BR.t / T_IN); tell(["하나", "둘", "셋", "넷"].slice(0, Math.min(4, 1 + Math.floor(BR.t / (T_IN / 4)))).join(", ") + "."); if (BR.t >= T_IN) set("hold"); }
      else if (BR.st === "hold") { k = 1; tell("멈추고."); if (BR.t >= T_HOLD) set("let"); }
      else if (BR.st === "let") { k = 1; tell("이제 손을 떼고, 천천히 내쉬고."); }
      else if (BR.st === "out") { k = Math.max(0, 1 - BR.t / T_OUT); if (BR.t < T_OUT) tell("길게. 들이마신 것보다 길게."); else { BR.n++; sfx("hit"); if (BR.n >= 3) { set("end"); tell("숨이 가슴 바닥까지 닿습니다."); setTimeout(() => end(true), 900); } else { set("wait"); tell(["", "다몬: 그래. 한 번 더.", "다몬: 좋아. 마지막으로."][BR.n]); } } }
      c.clearRect(0, 0, 420, 420); const r = 58 + 112 * (k * k * (3 - 2 * k)), g = c.createRadialGradient(210, 210, r * 0.2, 210, 210, r); g.addColorStop(0, "rgba(190,226,238,.75)"); g.addColorStop(1, "rgba(120,176,204,.25)"); c.fillStyle = g; c.beginPath(); c.arc(210, 210, r, 0, 7); c.fill(); c.strokeStyle = "#D7EEF6"; c.lineWidth = 3; c.stroke(); c.strokeStyle = "rgba(247,236,210,.5)"; c.setLineDash([8, 8]); c.beginPath(); c.arc(210, 210, 170, 0, 7); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 3; i++) { c.fillStyle = i < BR.n ? "#9FE0B0" : "rgba(247,236,210,.25)"; c.beginPath(); c.arc(180 + i * 30, 402, 8, 0, 7); c.fill(); }
      raf = requestAnimationFrame(loop);
    }; raf = requestAnimationFrame(loop);
  };
  { const old = AU.skillsForLevel, cd0 = AU.SKILLS.focus.cd; AU.skillsForLevel = (lv, job) => { const l = old(lv, job), F = S_() && S_().flags; return F && F.breath_learned && !l.includes("focus") ? AU.WARRIOR_SKILLS.filter((id) => id === "focus" || l.includes(id)) : l; }; get(AU.SKILLS.focus, "cd", () => (S_() && S_().flags.breath_learned ? 8 : cd0)); }   // 레벨 20보다 먼저 '버스트'를 배우고, 이미 배운 사람도 기다리는 시간이 줄어듦
  const brick = (ctx, x0, x1, y1, lit) => { ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, y1); ctx.clip(); ctx.fillStyle = "#191210"; ctx.fillRect(x0, 0, x1 - x0, y1); for (let r = 0; r < 11; r++) for (let c = -1; c < 11; c++) { const x = x0 + c * 112 + (r % 2 ? 56 : 0), y = r * 56 - 10, h = Math.abs(Math.sin(r * 12.9 + c * 78.2 + x0)), v = lit * (0.7 + h * 0.3); ctx.fillStyle = "rgb(" + [92 * v, 76 * v, 64 * v].map(Math.round).join(",") + ")"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 3, y + 3, 105, 49, 8) : ctx.rect(x + 3, y + 3, 105, 49); ctx.fill(); } ctx.restore(); };
  const mark = (ctx, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = ctx.fillStyle = "rgba(226,206,170,.75)"; ctx.lineWidth = 2.2; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(-12, 12); ctx.lineTo(0, -12); ctx.lineTo(9, 5); ctx.moveTo(5, 12); ctx.lineTo(-12, 12); ctx.moveTo(0, -12); ctx.lineTo(0, -26); ctx.stroke(); ctx.beginPath(); ctx.arc(-1, 5, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(22, -5); ctx.lineTo(43, -3); ctx.lineTo(31, 19); ctx.closePath(); ctx.stroke(); ctx.restore(); };
  AU.ASSETS.d_shaft_none = AU.ASSETS.d_shaft_none || { path: "assets/object/none.webp", optional: true };
  const cell = AU.MAPS[CELL] = {
    name: "잠긴 방", bg: "d_shaft_none", width: 1280, safe: true, hidden: true, start: 360, platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [], spawns: [], portals: [], bgm: "hide_tunnel", npcs: [{ id: "cell_damon", x: 930 }],
    deco: (ctx, W, layer) => {
      if (layer === "over") { ctx.save(); ctx.fillStyle = "rgba(10,8,20,.3)"; ctx.fillRect(0, 0, 1280, 720); ctx.restore(); return; } if (layer !== "back") return;
      ctx.save(); brick(ctx, 0, 710, 592, 0.82); brick(ctx, 770, 1280, 592, 0.62); ctx.fillStyle = "#2A1F18"; ctx.fillRect(0, 590, 1280, 130); ctx.fillStyle = "#3A2C22"; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(60 + i * 135, 640 + (i % 3) * 24, 66, 9, 0, 0, 7); ctx.fill(); }
      const w = ctx.createLinearGradient(710, 0, 770, 0); w.addColorStop(0, "#4A3626"); w.addColorStop(0.5, "#6A5038"); w.addColorStop(1, "#382818"); ctx.fillStyle = w; ctx.fillRect(710, 0, 60, 592); ctx.strokeStyle = "#1A100A"; ctx.lineWidth = 3; ctx.strokeRect(710, -4, 60, 596);
      ctx.fillStyle = "#0A0706"; ctx.fillRect(90, 330, 118, 260); ctx.fillStyle = "#4E3420"; ctx.fillRect(96, 336, 106, 254); ctx.strokeStyle = "#24150A"; ctx.lineWidth = 2; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(96 + i * 21, 336); ctx.lineTo(96 + i * 21, 590); ctx.stroke(); } ctx.fillStyle = "#33353A"; ctx.fillRect(94, 440, 110, 14); ctx.fillRect(94, 548, 110, 14); ctx.fillStyle = "#E9A24A"; ctx.fillRect(122, 362, 54, 42); ctx.fillStyle = "#24150A"; for (let i = 0; i < 4; i++) ctx.fillRect(126 + i * 14, 360, 5, 46);
      const g = ctx.createRadialGradient(150, 384, 10, 150, 384, 330); g.addColorStop(0, "rgba(240,176,92,.4)"); g.addColorStop(1, "rgba(240,176,92,0)"); ctx.fillStyle = g; ctx.fillRect(0, 100, 560, 520);
      mark(ctx, 540, 400, 1.35); ctx.fillStyle = "#8A713E"; for (const [x, y, s] of [[600, 588, 1], [1150, 588, 1.1]]) for (let i = 0; i < 26; i++) { ctx.save(); ctx.translate(x + (i % 13 - 6) * 13 * s, y - (i % 3) * 5); ctx.rotate(Math.sin(i * 9) * 0.5); ctx.fillRect(-22, -2, 44, 4); ctx.restore(); }
      ctx.strokeStyle = "#5A5C62"; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(1040, 396 + i * 20, 6, 11, i % 2 ? 0.3 : -0.3, 0, 7); ctx.stroke(); } ctx.restore();
    },
    spots: [{ id: "cell_breath", img: "ob_none", x: 470, kind: "investigate", manual: true, verb: "기대기", label: "벽에 등 붙이기", portrait: "pt_damon", lines: [
      L(DM, "벽에 등 붙여. 어깨 내리고."), L(HERO, "숨이... 안 들어가요."), L(DM, "급하니까 안 들어가지. 다 내보내. 끝까지. 그다음에 넷을 세면서 들이마셔.")],
      onDone: () => BR.open(() => AU.UI.say(DM, [
        L(HERO, "(아버지도 톱질 전에 늘 이렇게 하셨다. '숨이 거칠면 톱도 거칠다'고.)"),
        "기침이 잦아듭니다. 처음으로 숨이 가슴 바닥까지 닿습니다.",
        L(DM, "레안드로가 그랬어. 싸움은 칼로 이기는데, 사는 건 숨으로 산다고."),
        "벽 너머 여기저기서, 똑같은 박자의 숨소리가 들립니다.",
        L(HERO, "다들... 같은 숨을 쉬고 있어요."),
        L(DM, "레안드로가 나한테, 내가 저 노인네한테, 노인네가 애들한테. 석 달 동안 그렇게 했어."),
        L(HERO, "여기서 나갈 방법이 있을까요?"),
        L(DM, "난 방패만 들던 놈이라 몰라. 저 사람들한테 물어. 다들 하나씩은 알 거야. 서로 말을 안 할 뿐이지.")], { end: () => {
        const F = S_().flags, had = S_().skills && S_().skills.unlocked.includes("focus"); F.breath_learned = true; if (had) AU.G.toast("숨 고르는 법을 배웠습니다. '버스트'를 다시 쓰기까지 기다리는 시간이 2초 줄었습니다.", "good"); else AU.G.syncSkills(true); AU.G.completeSpot("cell_breath"); } })) }],
    area: { desc: "빗장이 걸린 방입니다. 벽 하나 너머에 다몬이 갇혀 있습니다." }
  };
  get(cell, "hint", () => "벽에 등을 붙이고 다몬의 말을 들으세요");
  SC.on(CELL, {
    enter(W) { const F = S_().flags; if (qs("q_v19") !== "active") return back(); if (F.cell_in) return; SC.when(() => AU.UI.say(who("잠긴 방"), ["등불이 꺼진 방입니다. 주인공이 기침을 멈추지 못합니다. 손바닥에 검은 가루가 묻어납니다."], { end: () => { F.cell_in = true; AU.G.save("story"); } }), 500); },
    tick(W) { W.player.x = Math.max(60, Math.min(670, W.player.x)); }
  });

  /* ==================== 9-2. 네 사람의 조각(순서는 자유) ==================== */
  const bunk = AU.MAPS[BUNK] = {
    name: "일꾼들의 잠자리", bg: "d_bunk", width: 1279, safe: true, hidden: true, start: 640, platforms: [{ x: 0, y: 590, w: 1279 }], ropes: [], spawns: [], portals: [], bgm: "hide_tunnel", npcs: [{ id: "bk_well", x: 250 }, { id: "bk_kid", x: 460 }, { id: "bk_rashid", x: 830 }, { id: "bk_nadim", x: 1050 }],
    deco: (ctx, W, layer) => { if (layer !== "back") return; ctx.save(); for (const [x, c] of [[140, "#7A5A44"], [360, "#5E5A66"], [720, "#6E5A40"], [940, "#5A5248"], [1170, "#74503C"]]) { ctx.fillStyle = "#1E140E"; ctx.beginPath(); ctx.ellipse(x, 594, 74, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.strokeStyle = "#2A1A10"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 68, 592); ctx.quadraticCurveTo(x - 66, 574, x - 40, 574); ctx.lineTo(x + 54, 577); ctx.quadraticCurveTo(x + 70, 580, x + 68, 592); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#C9B088"; ctx.beginPath(); ctx.ellipse(x - 46, 574, 20, 9, -0.1, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); },
    spots: [], hint: "네 사람에게 말을 걸어 보세요. 순서는 자유입니다", area: { desc: "일꾼들이 교대로 잠을 자는 곳입니다. 밤이면 모두가 같은 박자로 숨을 쉽니다." }
  };
  SC.on(BUNK, { enter(W) { const F = S_().flags; if (qs("q_v20") !== "active") return back(); if (F.bunk_in) return; SC.when(() => AU.UI.say(who("일꾼들의 잠자리"), ["다음 날 저녁, 일꾼들의 잠자리입니다. 주인공의 팔에는 이제 띠가 없습니다."], { end: () => { F.bunk_in = true; AU.G.save("story"); } }), 500); } });
  const four = (lines) => (r) => (r && [0, 1, 2, 3].filter((i) => r.prog[i]).length === 3 ? lines.concat([
    "네 사람이 처음으로 한자리에 앉습니다. 서로의 얼굴을 살핍니다.",
    L(HERO, "물길, 시간, 열쇠, 나가는 자리. 한 사람씩만 알고 있었네요."),
    L(WL, "서로 이를까 봐 무서웠던 게지. 십 년을."),
    L(DM, "(벽 너머에서) 그럼 이제 다 같이 아네. 이를 사람이 없겠어.")]) : lines);

  /* ==================== 9-3. 교대 시간: 마흔 번의 숨 ==================== */
  const M = AU.MONSTERS, KEY = 2790, DOORS = [2216, 1723, 1370, 875], CNT = { n: 0, on: false, max: 40, next: 0 };
  M.post_guard = Object.assign({}, M.store_guard, { name: "졸린 경비", lv: 18, patrolSpeed: 48 });
  let tag = null;
  const banner = (t) => { if (!t) { if (tag) { tag.remove(); tag = null; } return; } if (!tag) { tag = document.createElement("div"); tag.id = "breathcount"; tag.style.cssText = "position:absolute;left:50%;top:13%;transform:translateX(-50%);z-index:20;padding:7px 20px;border-radius:999px;background:rgba(24,16,10,.78);color:#F7ECD2;font:700 20px 'Noto Sans KR',sans-serif;pointer-events:none"; (document.getElementById("stage") || document.body).appendChild(tag); } if (tag.textContent !== t) tag.textContent = t; };
  setInterval(() => { if (tag && AU.World && AU.World.mapId !== POST) banner(null); }, 300);
  const post = AU.MAPS[POST] = {
    name: "경비 초소", bg: "d_post", width: 3008, safe: false, stealth: true, hidden: true, start: 190, platforms: [{ x: 0, y: 590, w: 3008 }], ropes: [], portals: [], bgm: "hide_tunnel",
    stealthMission: { quest: "q_v21", flag: "post_key", start: 190, notice: 0.5, sight: 160 }, hideCrate: "ob_yard_crates", hideSpots: [{ x: 640 }, { x: 1040 }, { x: 1500 }, { x: 1950 }, { x: 2420 }], blockers: [],
    get npcs() { return step("q_v21") === 1 ? [{ id: "es_old", x: 2560 }, { id: "bk_kid", x: 520 }] : [{ id: "bk_kid", x: 90 }]; },
    get spawns() { return step("q_v21") === 0 ? [{ type: "post_guard", x: 1000, min: 760, max: 1230 }, { type: "post_guard", x: 1700, min: 1420, max: 1860 }, { type: "post_guard", x: 2300, min: 2050, max: 2520 }] : []; },
    deco: (ctx, W, layer) => {
      if (layer !== "back") return; ctx.save(); const opened = DOORS.filter((x, i) => got("q_v21", "dr_" + (i + 1)));
      for (const x of opened) { ctx.fillStyle = "#0C0806"; ctx.fillRect(x - 51, 346, 103, 180); if (AU.Img.has("d_post")) { ctx.drawImage(AU.Img.get("d_post"), x - 51, 346, 103, 180, x + 30, 346, 24, 188); ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(x + 30, 346, 24, 188); } }
      ctx.fillStyle = "#6E4522"; ctx.strokeStyle = "#2E1A0A"; ctx.lineWidth = 3; ctx.fillRect(KEY - 46, 400, 92, 16); ctx.strokeRect(KEY - 46, 400, 92, 16); ctx.fillRect(KEY - 34, 520, 68, 12); ctx.strokeRect(KEY - 34, 520, 68, 12); for (const d of [-30, 22]) { ctx.fillRect(KEY + d, 532, 9, 58); ctx.strokeRect(KEY + d, 532, 9, 58); } ctx.fillRect(KEY + 24, 446, 10, 86); ctx.strokeRect(KEY + 24, 446, 10, 86);
      if (!got("q_v21", "post_key")) { ctx.strokeStyle = "#D8B04A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(KEY - 6, 428, 9, 0, 7); ctx.stroke(); for (const d of [-10, -4, 2]) { ctx.beginPath(); ctx.moveTo(KEY + d, 437); ctx.lineTo(KEY + d * 1.6, 462); ctx.lineTo(KEY + d * 1.6 + 6, 462); ctx.stroke(); } } ctx.restore();
    },
    spots: [{ id: "post_key", img: "ob_none", x: KEY, kind: "investigate", verb: "집기", label: "못에 걸린 열쇠", lines: [
      "열쇠에 손이 닿는 순간, 경비 하나가 되돌아옵니다.",
      L(GD, "거기 누구..."),
      "와르르. 돌수레가 엎어집니다. 그 곁에 늙은 일꾼이 서 있습니다.",
      L(OLD, "아이고, 허리야. 늙으면 손에 힘이 없어서."),
      L(GD, "이 노인네가 또!"),
      "주인공이 그림자 속으로 물러납니다. 늙은 일꾼이 지나가며 낮게 말합니다.",
      L(OLD, "고맙다는 말은 안 한다고 했지. 이건 고맙다는 말이 아니오.")], onDone: (W) => { S_().flags.post_key = true; for (const m of (W || AU.World).monsters) m.alive = false; banner(null); AU.G.save("story"); } }]
      .concat(DOORS.map((x, i) => ({ id: "dr_" + (i + 1), img: "ob_none", x, kind: "investigate", verb: "열기", label: "잠긴 방", portrait: "pt_damon", get lines() {
        const left = [1, 2, 3, 4].filter((k) => k !== i + 1 && !got("q_v21", "dr_" + k)).length;
        return left ? [["자물쇠가 풀립니다. 안에 있던 사람들이 눈을 가늘게 뜹니다.", "자물쇠가 풀립니다. 손이 하나 나와 문을 함께 밉니다.", "자물쇠가 풀립니다. 먼저 나온 사람들이 안쪽 사람을 부축합니다."][3 - left]] : [
          "마지막 문이 열리고 다몬이 걸어 나옵니다. 문틀이 좁아 어깨를 비스듬히 합니다.", L(DM, "앞은 네가 봐. 뒤는 내가 볼게. 원래 그게 내 일이야.")]; } }))),
    area: { desc: "두레박 앞의 경비 초소입니다. 저녁 종이 울리고 마흔 번 숨을 쉬는 동안, 문 앞이 빕니다." }
  };
  SC.gate(post.spots[0], () => step("q_v21") === 0); for (let i = 1; i < 5; i++) SC.gate(post.spots[i], () => step("q_v21") === 1);
  get(post, "hint", () => (step("q_v21") === 0 ? "▶ 마흔을 세기 전에 초소의 열쇠를 집으세요. 상자 뒤에 숨을 수 있습니다" : "◀ 잠긴 방 네 개의 문을 여세요"));
  let helpAt = 0;
  SC.on(POST, {
    enter(W) {
      Object.assign(CNT, { n: 0, on: false, next: 0 }); helpAt = 0; banner(null); if (qs("q_v21") !== "active") return back(); if (step("q_v21") !== 0) return;
      const F = S_().flags, start = () => { CNT.on = true; }; if (F.post_in) return SC.when(start, 300);
      SC.when(() => AU.UI.say(who("저녁 종"), ["저녁 종이 울립니다.", L(KID, "지금부터예요. 하나, 둘...")], { end: () => { F.post_in = true; AU.G.save("story"); start(); } }), 500);
    },
    tick(W) {
      if (step("q_v21") !== 0) return; if (W.isBlocked()) return;
      if (CNT.on) { CNT.next -= 0.1; if (CNT.next <= 0) { CNT.n++; CNT.next = W.stealthTries() >= 2 ? 2.6 : 2; banner("숨 " + Math.min(CNT.n, 40) + " / 40"); } if (CNT.n > CNT.max) { CNT.on = false; const m = W.monsters.find((v) => v.alive) || { x: W.player.x + 80, y: 590, d: { h: 120 } }; AU.G.toast("마흔을 넘겼습니다. 교대가 끝났어요.", "warn"); W.caught(m); return; } }
      helpAt -= 0.1; if (helpAt > 0) return;
      for (const m of W.monsters) if (m.alive && m.notice > 0.12) {   // 경비가 이쪽을 알아채려 하면 일꾼들이 소리를 내어 눈을 돌려 줌
        helpAt = 5; const away = -(Math.sign(W.player.x - m.x) || 1); W.floater(m.x + away * 250, 470, ["콜록! 콜록!", "쨍그랑!", "어이쿠!"][Math.floor(m.x / 700) % 3], "#F2D38A"); m.notice = 0; m.dir = away; m.pause = 2.2; const F = S_().flags; if (!F.post_help) { F.post_help = true; AU.G.toast("일꾼들이 일부러 소리를 내어 경비의 눈을 돌려 줍니다.", "good"); } return;
      }
    }
  });

  /* ==================== 9-4. 숨이 막히는 갱 ==================== */
  const KX = 1500, ENDX = 2450, crew = [["es_damon", 95], ["bk_kid", 165], ["es_old", 235], ["es_a", 305], ["es_b", 375]].map(([id, gap]) => ({ id, gap, x: 200 })), RK = { list: [], next: 2, beat: 0, on: false };
  const rubble = (x, w, h) => ({ x, y: 590 - h, w, h, img: "ob_rock_mine" });
  const dust = AU.MAPS[DUST] = {
    name: "숨이 막히는 갱", bg: "d_dust", width: 2558, safe: true, hidden: true, noNames: true, start: 200, platforms: [{ x: 0, y: 590, w: 2558 }, rubble(760, 130, 46), rubble(1150, 120, 52), rubble(1960, 130, 50)], ropes: [], spawns: [], portals: [], bgm: "hide_tunnel", get npcs() { return step("q_v22") >= 1 || qs("q_v22") === "done" ? crew.filter((n) => n.id !== "bk_kid") : crew; }, slowAt: () => 0.72,
    deco: (ctx, W, layer) => {
      const t = performance.now() / 1000; if (layer === "front" && step("q_v22") >= 1 && AU.Img.has("npc_mine_kid")) { const im = AU.Img.get("npc_mine_kid"), h = 104, w = h * im.naturalWidth / im.naturalHeight, d = crew[0]; ctx.save(); ctx.translate(d.x, 536); ctx.scale(W.player.x < d.x ? -1 : 1, 1); ctx.rotate(0.12); ctx.drawImage(im, -w / 2 - 20, -h / 2 - 12, w, h); ctx.restore(); }   // 다몬이 업은 아이
      if (layer === "back" || layer === "front") return; ctx.save();
      for (const r of RK.list) { const k = Math.min(1, r.t / r.warn); if (r.t < r.warn) { ctx.fillStyle = "rgba(20,12,10," + 0.5 * k + ")"; ctx.beginPath(); ctx.ellipse(r.x, 592, 20 + 34 * k, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(170,150,130," + k + ")"; for (let i = 0; i < 5; i++) ctx.fillRect(r.x - 24 + i * 12, (r.t * 420 + i * 60) % 300, 3, 8); } else { const w = r.big ? 46 : 33; ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.t * 1.6); ctx.fillStyle = "#6A625E"; ctx.strokeStyle = "#1E1816"; ctx.lineWidth = 3.5; ctx.lineJoin = "round"; const P = [[-1, -0.2], [-0.62, -0.86], [0.12, -1], [0.82, -0.6], [1, 0.16], [0.56, 0.84], [-0.24, 0.98], [-0.88, 0.5]]; ctx.beginPath(); P.forEach(([a, b], k) => (k ? ctx.lineTo(a * w, b * w) : ctx.moveTo(a * w, b * w))); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#8C827C"; ctx.beginPath(); ctx.moveTo(-0.62 * w, -0.86 * w); ctx.lineTo(0.12 * w, -w); ctx.lineTo(0.3 * w, -0.3 * w); ctx.lineTo(-0.44 * w, -0.1 * w); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#4A4340"; ctx.beginPath(); ctx.moveTo(0.3 * w, -0.3 * w); ctx.lineTo(w, 0.16 * w); ctx.lineTo(0.56 * w, 0.84 * w); ctx.lineTo(0.06 * w, 0.4 * w); ctx.closePath(); ctx.fill(); ctx.restore(); if (r.big && r.y > 270 && r.y < 500) { ctx.strokeStyle = "rgba(255,226,150,.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, 66, 0, 7); ctx.stroke(); } } }
      const cam = W.camX != null ? W.camX : W.player.x - 640; for (let i = 0; i < 7; i++) { const x = ((i * 430 + t * (14 + i * 3)) % 3000) - 200, y = 250 + (i * 97) % 330, g = ctx.createRadialGradient(x, y, 20, x, y, 300); g.addColorStop(0, "rgba(16,12,16,.42)"); g.addColorStop(1, "rgba(16,12,16,0)"); ctx.fillStyle = g; ctx.fillRect(x - 300, y - 300, 600, 600); }
      ctx.fillStyle = "rgba(28,22,26,.2)"; ctx.fillRect(cam - 200, 0, 1700, 720); ctx.fillStyle = "rgba(8,6,8,.75)"; for (let i = 0; i < 60; i++) { const x = (i * 173 + Math.sin(t * 0.5 + i) * 40) % 2558, y = (i * 91 + t * (8 + i % 7 * 3)) % 640; ctx.fillRect(x, y, 3 + i % 3, 3 + i % 3); } ctx.restore();
    },
    spots: [
      { id: "ds_kid", img: "ob_none", x: KX, kind: "investigate", verb: "살피기", label: "멈춰 선 아이", lines: [
        "가운데쯤에서 아이가 비틀거리다 멈춰 섭니다.", L(KID, "몇까지 셌는지... 까먹었어요."), L(DM, "괜찮아. 다시 하나부터 하면 돼."), "다몬이 아이를 업습니다. 머리 위에서 돌이 갈라집니다."] },
      { id: "ds_rock", img: "ob_none", x: KX, kind: "investigate", label: "떨어지는 돌", lines: [] },
      { id: "ds_end", img: "ob_none", x: ENDX, kind: "investigate", verb: "나아가기", label: "물소리가 나는 쪽", lines: ["가루가 옅어집니다. 물소리가 가까워집니다.", "모두가 벽에 등을 붙이고 숨을 고릅니다. 넷을 세고, 길게."], onDone: () => { S_().hp = AU.G.d().maxHp; AU.G.toast("숨을 고르고 체력을 모두 되찾았습니다.", "good"); AU.G.completeSpot("ds_end"); }, manual: true }],
    area: { desc: "검은 가루가 안개처럼 뜬 갱입니다. 숨을 고르며 천천히 지나가야 합니다." }
  };
  SC.gate(dust.spots[0], () => step("q_v22") === 0); SC.gate(dust.spots[1], NEVER); SC.gate(dust.spots[2], () => step("q_v22") === 2);
  get(dust, "hint", () => (step("q_v22") === 1 ? "아이 위로 떨어지는 돌에 빛이 돌 때 공격해서 쳐 내세요" : "▶ 흔들리는 그림자를 피하고, 숨이 차면 '버스트'로 고르세요"));
  const hurt = (W, k, t) => { const S = S_(), max = AU.G.d().maxHp; S.hp = Math.max(1, S.hp - Math.round(max * k)); W.player.flash = 0.25; W.floater(W.player.x, W.player.y - 130, "-" + Math.round(max * k), "#FF6B6B"); if (t) W.floater(W.player.x, W.player.y - 165, t, "#E7D3AC"); };
  let lastT = 0, breathT = 0, airT = 0;
  SC.on(DUST, {
    enter(W) {
      RK.list = []; RK.next = 2.5; RK.hits = 0; RK.on = false; lastT = performance.now(); breathT = 0; crew.forEach((n) => SC.place(n, Math.max(50, W.player.x - n.gap))); if (qs("q_v22") !== "active") return back();
      const F = S_().flags; if (F.dust_in) return; SC.when(() => AU.UI.say(who("검은 가루"), ["검은 가루가 안개처럼 떠 있습니다.", L(DM, "뛰지 마! 뛰면 더 들이마셔. 넷 세고, 길게!"), "일꾼들이 서로의 어깨를 잡고 한 줄로 걷습니다. 숨을 세는 소리가 갱을 채웁니다."], { end: () => { F.dust_in = true; AU.G.save("story"); } }), 500);
    },
    tick(W) {
      const now = performance.now(), dt = Math.min(0.25, (now - lastT) / 1000), p = W.player, s = step("q_v22"), S = S_(); lastT = now; if (s < 0) return;
      crew.forEach((n) => { if (n.id === "bk_kid" && s === 0 && p.x > KX - 420) { if (Math.abs(n.x - KX) > 30 && n.walkIn == null) SC.place(n, KX); return; } if (s === 0 && p.x > KX - 420) { if (n._home == null || n._home > KX - 60 - n.gap) { SC.follow(n, n.gap); n._home = Math.min(n._home == null ? n.x : n._home, KX - 60 - n.gap); } return; } SC.follow(n, n.gap); }); if (W.isBlocked()) return;
      if (s === 0 && p.x > KX + 60) p.x = KX + 60; airT = p.onGround ? 0 : airT + dt; breathT += dt * (p.onGround ? 1 : 1.8);   // 뛰면 더 들이마심
      if (breathT >= 1) { breathT -= 1; const max = AU.G.d().maxHp; if (S.hp > max * 0.12) { S.hp = Math.max(Math.round(max * 0.12), S.hp - Math.round(max * 0.013)); } }
      if (s === 1) {
        p.x = Math.max(KX - 330, Math.min(KX + 330, p.x)); if (!RK.list.length && (RK.next -= dt) <= 0) { RK.list.push({ x: KX + [-90, 80, -10][RK.hits % 3], y: 40, t: 0, warn: 1, big: true }); RK.next = 1.1; }
      } else if ((RK.next -= dt) <= 0) { RK.next = 1.5 + Math.random() * 0.8; RK.list.push({ x: Math.max(80, Math.min(2480, p.x + p.vx * 0.9 + (Math.random() - 0.5) * 120)), y: 40, t: 0, warn: 0.95 }); }
      for (const r of RK.list) {
        r.t += dt; if (r.t < r.warn) continue; r.y += (r.big ? 230 : 620) * dt;
        if (r.big && p.atkT > 0 && r.y > 270 && r.y < 520 && Math.abs(p.x - r.x) < 170) { r.gone = true; RK.hits = (RK.hits || 0) + 1; sfx("hit"); W.floater(r.x, r.y, ["", "쳐 냈다! 1/3", "쳐 냈다! 2/3", "쳐 냈다! 3/3"][RK.hits], "#FFE296"); AU.Hideout.chips(W, r.x, r.y, 12, "rock", "#8C827C"); }
        else if (!r.big && r.y > 480 && Math.abs(p.x - r.x) < 52) { r.gone = true; if (!(p.invuln > 0)) { p.invuln = 0.8; hurt(W, 0.06); } }
        else if (r.y > (r.big ? 520 : 575)) { r.gone = true; AU.Hideout.chips(W, r.x, 586, 6, "rock", "#6A625E"); AU.Hideout.dust(W, r.x, 586, 24, 5); if (r.big) hurt(W, 0.05, "몸으로 막았다!"); }
      }
      RK.list = RK.list.filter((r) => !r.gone);
      if (s === 1 && RK.hits >= 3 && !RK.on) { RK.on = true; RK.list = []; SC.when(() => AU.UI.say(DM, [
        L(HERO, "(누군가의 앞에 서고 싶다고 했다. 그게 이런 거였어. 멋있지도 않고, 팔은 떨리고, 뒤에서 숨소리가 들리는 것.)"), L(DM, "방패 없이도 잘하네."), L(HERO, "뒤에 사람이 있으니까요.")], { end: () => { AU.G.completeSpot("ds_rock"); RK.next = 2; } }), 400); }
    }
  });

  /* ==================== 9-5. 수문 앞의 바산 ==================== */
  const SW = 1484, FL = { y: 640, st: "low", t: 0 }, TOP = 508, TK = { on: false };
  M.vasan_gate = Object.assign({}, M.vasan, { name: "수문 앞의 바산", lift: null, pPat: Object.assign({}, M.vasan.pPat, { wave: M.vasan.pPat.slam }), lv: 19, hp: 3700, atk: 66, patterns: ["lunge", "slam", "wave", "lunge"], ragePatterns: ["chain", "wave", "slam"], exp: 6500, projEnd: null,
    projDraw: (ctx, q) => { ctx.save(); ctx.translate(q.x, q.y); ctx.scale(q.dir, 1); const g = ctx.createLinearGradient(0, -76, 0, 6); g.addColorStop(0, "rgba(226,246,253,.95)"); g.addColorStop(0.4, "rgba(116,186,220,.85)"); g.addColorStop(1, "rgba(58,122,166,.7)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-76, 4); ctx.quadraticCurveTo(-30, -18, 4, -66); ctx.quadraticCurveTo(40, -86, 46, -44); ctx.quadraticCurveTo(30, -58, 24, -34); ctx.quadraticCurveTo(26, -8, 52, 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); } });
  const ledge = (x) => ({ x, y: 506, w: 190, thin: true, skin: "pf_iron" });
  const slu = AU.MAPS[SLU] = {
    name: "큰 수문", bg: "d_sluice", width: SW, safe: false, hidden: true, start: 170, platforms: [{ x: 0, y: 590, w: SW }, ledge(170), ledge(647), ledge(1124)], ropes: [], spawns: [], portals: [], bgm: "boss", boss: { type: "vasan_gate", x: 1130, quest: "q_v23" },
    get npcs() { return step("q_v23") === 1 ? [{ id: "wl_vasan", x: 742 }, { id: "es_damon", x: 330 }, { id: "bk_well", x: 200 }] : []; },
    slowAt: (p) => (wet(p) ? 0.55 : 1),
    deco: (ctx, W, layer) => { if (layer !== "over" || FL.y > 612) return; const t = performance.now() / 1000, y = FL.y; ctx.save(); const g = ctx.createLinearGradient(0, y, 0, 720); g.addColorStop(0, "rgba(120,196,226,.5)"); g.addColorStop(1, "rgba(30,86,126,.72)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, 730); for (let x = -10; x <= SW + 20; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 3) * 5); ctx.lineTo(SW + 20, 730); ctx.fill(); ctx.strokeStyle = "rgba(232,248,253,.85)"; ctx.lineWidth = 3; ctx.beginPath(); for (let x = -10; x <= SW + 20; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 3) * 5); ctx.stroke(); ctx.restore(); },
    spots: [{ id: "sl_key", img: "ob_none", x: 742, kind: "investigate", label: "수문 바퀴", lines: [], needFlag: "never" }],
    area: { desc: "열한 갈래의 물을 모으는 큰 수문입니다. 바산이 이 바퀴를 십 년 동안 지켰습니다." }
  };
  const wet = (p) => p.onGround && p.y > 560 && FL.y < 566;
  AU.AREA_LINKS.push([MINE, CELL], [CELL, BUNK], [BUNK, POST], [POST, DUST], [DUST, SLU], [SLU, WELL], [WELL, CITY]);
  get(slu, "hint", () => (step("q_v23") === 0 ? (FL.st !== "low" ? "▲ 발판 위로 올라가세요!" : "물이 차오르면 발판으로 올라가세요") : undefined));
  const FIRST = [{ label: "물길부터 연다.", flag: "water", reply: ["수문이 한 뼘 열립니다. 물이 먼저 차올라, 사람들이 두레박과 함께 떠오를 채비를 합니다."] }, { label: "사람부터 내보낸다.", flag: "people", reply: ["나딤이 사다리 자리로 사람들을 이끕니다. 먼저 오른 사람들이 뒷사람의 손을 잡아 줍니다."] }];
  const TURN = ["바퀴가 너무 무거워 돌아가지 않습니다. 바산이 옆에 와서 손잡이를 잡습니다.", L(VA, "천천히 열어야 해. 한 번에 열면 다 휩쓸려. ...내가 잡고 있을게. 이 바퀴는 내가 제일 잘 알아."), L(HERO, "다 올라가면 따라오세요. 셀게요."), L(VA, "...세면 길어진다니까.")];
  SC.on(SLU, {
    enter(W) {
      Object.assign(FL, { y: 640, st: "low", t: 0 }); TK.on = false; if (qs("q_v23") !== "active") return back(); const F = S_().flags; if (step("q_v23") !== 0 || F.gate_met) return;
      SC.when(() => AU.UI.say(VA, ["커다란 수문 바퀴 앞에 바산이 혼자 서 있습니다. 경비병은 없습니다.", L(HERO, "다른 사람들은요?"), L(VA, "보냈어. 이건 내 셈이라서."), L(VA, "돌아가. 지금 돌아가면 문 잠그는 걸 잊었다고 할게."), L(HERO, "같이 나가요. 바산 씨도요."), L(VA, "...나갈 데가 있는 사람들이나 나가는 거야.")], { end: () => { F.gate_met = true; AU.G.save("story"); } }), 300);
    },
    tick(W) {
      const s = step("q_v23"); if (s === 0 && !W.isBlocked()) {
        FL.t += 0.1; if (FL.st === "low") { FL.y = 640; if (FL.t > 13) { FL.st = "warn"; FL.t = 0; W.floater(742, 300, "수문이 열린다! 발판으로!", "#BFE6F7"); sfx("hit"); } }
        else if (FL.st === "warn") { FL.y = 640 - FL.t * 24; if (FL.t > 2.4) { FL.st = "up"; FL.t = 0; } } else if (FL.st === "up") { FL.y += (TOP + 14 - FL.y) * 0.18; if (FL.t > 5) { FL.st = "down"; FL.t = 0; } } else { FL.y += 8; if (FL.y >= 640) { FL.st = "low"; FL.t = 0; } }
        if (FL.st === "up" && wet(W.player)) { TK.w = (TK.w || 0) + 0.1; if (TK.w >= 1) { TK.w = 0; const S = S_(); if (S.hp > AU.G.d().maxHp * 0.08) hurt(W, 0.05); } } else TK.w = 0.6;
      } else if (s !== 0) FL.y = Math.min(640, FL.y + 6);
      if (s !== 1 || TK.on || W.isBlocked()) return; TK.on = true;
      SC.when(() => AU.UI.say(VA, [
        "바산의 무기가 물에 떨어집니다. 바산이 허리의 열쇠를 뜯어 물 위로 치켜듭니다.", L(VA, "이걸 던지면 다 끝나. 너도, 나도."),
        ST("손이 멈춥니다. 젖은 소매가 흘러내리고, 팔 안쪽에 오래된 곡괭이 흉터가 보입니다."), L(HERO, "...갱에서 일했어요?"),
        L(VA, "나도 셈을 해 봤어. 십일 년 걸리더군. 띠를 차면 일 년이라길래... 찼지."), L(VA, "일 년이 지나니까 물값이 올랐어. 그다음 해에도. 나중엔 안 셌어."),
        L(DM, "벽에 있던 가장 오래된 자국. 그거 너였냐."), "바산이 대답 대신 열쇠를 주인공 쪽으로 던집니다."], { end: () => AU.UI.say(HERO, [L(HERO, "(무엇부터 할까?)")], { noCancel: true, choices: FIRST.map((o) => ({ label: o.label, key: null, fn: () => { S_().flags.choice_gate_first = o.flag; AU.G.log("선택 [수문 앞]: " + o.label); AU.G.save("choice"); AU.UI.say(VA, o.reply.concat(TURN), { end: () => AU.G.completeSpot("sl_key") }); } })) }) }), 900);
    }
  });

  /* ==================== 9-6. 솟아오른 우물: 사람들을 하나씩 끌어 올리기 ==================== */
  const WX = 2040, PU = SC.pull = { on: false, k: 0, x: 0 }, gush = { t: 0 };
  const PULLS = () => [
    ["솟는 물과 함께, 두레박 줄을 쥔 손이 우물 밖으로 나옵니다.", [L(BREAD, "저 사람... 재작년에 돈 벌러 간다던... 여보, 저기 좀 봐요.")]],
    ["다음 두레박이 무겁게 흔들립니다.", [L(GATE, "먼 데서 잘 지낸다고 편지가 왔는데... 왜 우물에서 나와?")].concat(kalDown() ? ["칼림이 두레박에서 내려, 한참 동안 하늘만 올려다봅니다."] : [])],
    ["줄을 쥔 팔에 하얀 띠 자국이 보입니다.", ["라시드가 물을 뚝뚝 흘리며 서 있습니다. 세 아이의 어머니가 사람들을 헤치고 옵니다. 막내가 어머니의 손을 놓고, 세 걸음을 걷습니다.", L(RS, "...걷네. 정말로 걷네.")]],
    ["마지막 두레박입니다.", ["마지막 두레박에서 나딤이 올라옵니다.", L(AD, "늦었잖아. 물값이 얼마나 올랐는지 알아?"), L(ND, "...에취."), L(AD, "진짜네. 진짜 형이네."), "아딜이 나딤의 젖은 어깨에 얼굴을 묻습니다. 아무도 소리를 내지 않습니다. 그러다 누군가 울고, 누군가 박수를 칩니다."]]];
  PU.start = function (text, done) {
    if (PU.on) return; PU.on = true; PU.k = 0; AU.UI.modal = true; const st = document.getElementById("stage") || document.body, box = document.createElement("div"); box.id = "pullup"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "두레박 줄 당기기");
    box.style.cssText = "position:absolute;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;padding-bottom:5%;touch-action:manipulation;font-family:'Noto Sans KR',sans-serif";
    box.innerHTML = '<div style="background:#F7ECD2;border:3px solid #A9763C;border-radius:14px;padding:14px 22px;width:min(560px,90%);color:#3A2816;box-shadow:0 14px 40px rgba(0,0,0,.45)"><div style="font-size:16px;margin-bottom:8px" class="pu-t"></div><div style="height:20px;border-radius:10px;background:#D8BF8E;overflow:hidden;border:2px solid #7A4E1E"><div class="pu-b" style="height:100%;width:0;background:#5FA7C9"></div></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span style="font-size:14px">Space를 여러 번 눌러 줄을 당기세요</span><button type="button" class="pu-go" style="font:inherit;font-weight:700;padding:8px 18px;border-radius:8px;border:2px solid #7A4E1E;background:#A9763C;color:#FFF8E6;cursor:pointer">당기기</button></div></div>';
    st.appendChild(box); box.querySelector(".pu-t").textContent = text; const bar = box.querySelector(".pu-b");
    const end = (ok) => { if (!PU.on) return; PU.on = false; clearInterval(iv); window.removeEventListener("keydown", kd, true); box.remove(); AU.UI.modal = false; if (ok) done(); };
    let et = 0, full = 0;   // 다 당긴 뒤에도 이어 누른 Space가 다음 대사의 첫 줄을 넘기지 않게, 손을 잠깐 멈출 때까지 기다림
    const tug = () => { if (full) { clearTimeout(et); et = setTimeout(() => end(true), 400); return; } PU.k = Math.min(1, PU.k + 0.12); sfx("hit"); bar.style.width = PU.k * 100 + "%"; if (PU.k >= 1) { full = 1; box.querySelector(".pu-t").textContent = "두레박이 우물 밖으로 올라왔습니다."; et = setTimeout(() => end(true), 400); } };
    const kd = (e) => { if (e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tug(); } };
    window.addEventListener("keydown", kd, true); box.querySelector(".pu-go").onclick = tug; const iv = setInterval(() => { if (!AU.UI.modal) return end(false); if (PU.k < 1) { PU.k = Math.max(0, PU.k - 0.012); bar.style.width = PU.k * 100 + "%"; } }, 100);
  };
  const up = () => (qs("q_v24") === "done" ? 4 : [1, 2, 3, 4].filter((i) => got("q_v24", "wl_p" + i)).length);
  const well = AU.MAPS[WELL] = {
    name: "밤의 바자르", bg: "tamaris_night", width: 4240, safe: true, hidden: true, noNames: true, start: 1880, platforms: [{ x: 0, y: 590, w: 4240 }], ropes: [], spawns: [], portals: [], bgm: "valley",
    get npcs() { const n = up(), l = [{ id: "dt_adil", x: 1930 }, { id: "tm_bread", x: 2330 }, { id: "tm_gate", x: 1710 }, { id: "tm_mother", x: 2430 }, { id: "tm_man", x: 1600 }]; if (n >= 1) l.push({ id: "es_a", x: 2250 }); if (n >= 2) l.push({ id: "bk_kid", x: 1790 }, { id: "bk_well", x: 1850 }); if (n >= 3) l.push({ id: "bk_rashid", x: 2520 }); if (n >= 4) l.push({ id: "bk_nadim", x: 1985 }, { id: "wl_vasan", x: 2160 }, { id: "es_damon", x: 2095 }); return l; },
    deco: (ctx, W, layer) => {
      const t = performance.now() / 1000; if (layer === "back") { if (AU.Img.has("ob_well_lid") || AU.Img.has("ob_well_wax")) { const im = AU.Img.get(AU.Img.has("ob_well_wax") ? "ob_well_wax" : "ob_well_lid"), w = 170, h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, WX - w / 2, 598 - h, w, h); } return; }
      if (layer !== "front" || !S_().flags.well_open) return; ctx.save(); const top = 300 + Math.sin(t * 5) * 14, g = ctx.createLinearGradient(0, top, 0, 540); g.addColorStop(0, "rgba(232,248,255,.9)"); g.addColorStop(1, "rgba(120,190,226,.75)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(WX - 34, 530); ctx.quadraticCurveTo(WX - 22, top + 60, WX - 40, top + 10); ctx.quadraticCurveTo(WX, top - 34, WX + 40, top + 10); ctx.quadraticCurveTo(WX + 22, top + 60, WX + 34, 530); ctx.fill(); ctx.fillStyle = "rgba(220,242,252,.85)"; for (let i = 0; i < 22; i++) { const a = (t * 1.1 + i * 0.137) % 1, s = i % 2 ? 1 : -1; ctx.beginPath(); ctx.arc(WX + s * (20 + a * (70 + i * 4)), top + 10 - Math.sin(a * 3.1) * 60 + a * a * 270, 3 + i % 4, 0, 7); ctx.fill(); }
      ctx.fillStyle = "rgba(120,176,214,.5)"; ctx.beginPath(); ctx.ellipse(WX, 598, 260, 13, 0, 0, 7); ctx.fill(); ctx.restore();
    },
    spots: [1, 2, 3, 4].map((i) => ({ id: "wl_p" + i, img: "ob_none", x: WX - 20, kind: "investigate", manual: true, verb: "당기기", label: "두레박 줄", get lines() { return [PULLS()[i - 1][0]]; }, onDone: () => PU.start("힘을 모아 줄을 당깁니다. (" + i + "/4)", () => AU.UI.say(who("우물가"), PULLS()[i - 1][1], { end: () => AU.G.completeSpot("wl_p" + i) })) })).concat([
      { id: "wl_damon", img: "ob_none", x: 2130, kind: "investigate", verb: "바라보기", label: "우물가", portrait: "pt_damon", lines: [
        "마지막으로 바산이 우물 밖으로 나옵니다. 사람들이 물러납니다. 우물장이가 말없이 마른 천을 건넵니다.", "환호 속에서 다몬이 주인공의 어깨를 짚습니다.",
        L(DM, "레안드로와 코리나가 실려 간 곳. 상회는 뭐든 적어. 그것도 적었을 거야. 저 안 어딘가에."), "거리 끝, 초록 돔의 꼭대기 창에 불이 켜져 있습니다. 누군가 이쪽을 내려다보고 있습니다."] }]),
    area: { desc: "십 년 동안 말라 있던 바자르 한가운데의 우물입니다." }
  };
  for (let i = 0; i < 4; i++) SC.gate(well.spots[i], () => step("q_v24") === 0 && !!S_().flags.well_open && up() === i); SC.gate(well.spots[4], () => step("q_v24") === 1);
  get(well, "hint", () => (step("q_v24") === 0 ? "우물의 두레박 줄을 당겨 사람들을 끌어 올리세요" : "우물가의 다몬에게 가 보세요"));
  SC.on(WELL, {
    enter(W) {
      if (qs("q_v24") !== "active") return back(); const F = S_().flags; if (F.well_open) return;
      SC.when(() => AU.UI.say(who("밤의 바자르"), ["밤의 바자르입니다. 말라붙은 한가운데 우물에 아딜이 귀를 대고 있습니다.", L(AD, "...어? 곡괭이 소리가 안 나."), "땅이 울립니다. 뚜껑의 못이 하나씩 튀어 오릅니다."], { end: () => { F.well_open = true; AU.G.save("story"); setTimeout(() => AU.UI.say(AD, [L(AD, "물이다. 물이다! 다들 나와 봐요! 마른 우물에서 물이 나와요!"), "집집마다 불이 켜집니다."]), 900); } }), 500);
    },
    tick(W) { const p = W.player; p.x = Math.max(1560, Math.min(2560, p.x)); if (qs("q_v24") === "done" && !W.isBlocked() && !W.trans) W.travel(CITY, 1950); }   // 이야기가 끝나면 도시의 아침으로
  });

  /* ==================== 어디에 있어야 하는지: 나갔다 오거나 다시 이어도 하던 곳으로 ==================== */
  const WHERE = [["q_v19", CELL, 360], ["q_v20", BUNK, 640], ["q_v21", POST, 190], ["q_v22", DUST, 200], ["q_v23", SLU, 170], ["q_v24", WELL, 1880]], here = () => WHERE.find(([id]) => qs(id) === "active");
  const back = () => { const h = here(); if (h) go(h[1], h[2]); else go(CITY, 2100); };
  const city = AU.MAPS[CITY], portals0 = getter(city, "portals"), npcs0 = getter(city, "npcs"), hint0 = getter(city, "hint"), YARD = 4160, P_BACK = { x: YARD, get to() { const h = here(); return h ? h[1] : CITY; }, get toX() { const h = here(); return h ? h[2] : 2100; }, label: "우물 아래로 돌아가기" };
  get(city, "portals", () => { const l = portals0.call(city); return rec("q_v19") ? l.filter((v) => v.to !== MINE).concat(here() ? [P_BACK] : []) : l; });
  get(city, "hint", () => (here() ? "▶ 상회 뒤뜰의 우물로 돌아가세요" : hint0.call(city)));
  const freed = () => qs("q_v24") === "done";
  get(city, "npcs", () => { let n = npcs0.call(city); if (freed()) n = n.concat([{ id: "es_damon", x: 2990 }, { id: "bk_nadim", x: 1440 }, { id: "bk_rashid", x: 2520 }, { id: "bk_well", x: 2230 }], kalDown() ? [{ id: "kalim", x: 1180 }] : []); return n; });
  AU.idlePhase("es_damon", [[(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["햇빛이 이렇게 시끄러운 건 줄 몰랐네.", "방패부터 하나 구해야겠어. 손이 허전해서."]]]);
  AU.idlePhase("bk_nadim", [[(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["아딜을 앉혀 놓고 글자를 가르쳐요. 제 이름 다음은 자기 이름을 쓰겠대요."]]]);
  AU.idlePhase("bk_rashid", [[(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["막내가 이제 문밖까지 걷소. 세 걸음, 네 걸음. 내가 매일 세고 있소."]]]);
  AU.idlePhase("bk_well", [[(S) => S.quests.q_v35 && S.quests.q_v35.state === "done", ["파블로스네 늙은 마부가 어제 와서 물을 마시더군. 한 모금 머금고, 셋을 세고. 나랑 같이 우물 파던 친구일세.", "이제 일곱 곳이 남았네. 급할 것 없어."]], [(S) => S.quests.q_v27 && S.quests.q_v27.state === "done", ["넷이 살아났으니 이제 일곱 곳이 남았네."]], [(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["쉰 해 만에 처음 보는 물빛일세. 아직 열 곳이 더 남았네."]]]);
  AU.idlePhase("kalim", [[(S) => S.flags.choice_kalim === "read" && S.quests.q_v24 && S.quests.q_v24.state === "done", ["형이 올라왔어요. 말수는 줄었는데, 제가 글자를 배운다니까 웃더라고요.", "작은 글씨부터 읽는 버릇이 생겼어요."]], [(S) => S.flags.choice_kalim === "read", ["형한테 편지를 써 보려고요. 글자는... 배우면 되겠죠.", "작은 글씨부터 읽는 버릇이 생겼어요."]], [(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["일당은 한 닢도 못 받았어요. 그래도 하늘이 있네요.", "형도 같이 올라왔어요. 제 바로 앞줄에 있었대요. 깜깜해서 서로 몰랐고요.", "다음엔 아래에 적힌 것부터 읽을래요."]], [(S) => S.flags.choice_kalim && S.quests.q_v12 && S.quests.q_v12.state === "done", ["...길드 사람하고 말하면 물표를 못 받는대요."]]]);
  AU.idlePhase("dt_adil", [[(S) => S.quests.q_v24 && S.quests.q_v24.state === "done", ["형이 코를 골아요. 이 년 만에 들으니까 음악 같네요.", "물 사세요! ...아, 오늘은 그냥 드릴까."]]]);
  { const old = SC.list[MINE], e0 = old.enter; old.enter = (W) => { if (rec("q_v19")) return back(); e0(W); }; }
  { const c = SC.list[CITY], t0 = c.tick; let wait = 0; c.tick = (W) => { if (t0) t0(W); if (qs("q_v18") === "done" && !rec("q_v19") && !W.isBlocked() && (wait += 0.1) > 1) { wait = 0; AU.G.startQuest("q_v19"); } }; }   // 8화까지 끝낸 저장: 도시로 들어오면 잠긴 방에서 이어짐
  { const m = SC.list[MINE], t0 = m.tick; m.tick = (W) => { if (t0) t0(W); if (qs("q_v18") === "done" && !rec("q_v19") && !W.isBlocked()) AU.G.startQuest("q_v19"); }; }
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => { const h = WHERE.find((w) => w[1] === id); return h ? { map: id, x: h[2], text: id === SLU ? "수문 앞에서 다시 일어났습니다." : "숨을 고르고 다시 일어났습니다." } : old(id); }; }

  Object.assign(AU.ITEMS, {
    hat_well: { name: "우물장이의 두건", type: "equip", slot: "hat", reqLv: 18, rarity: "rare", sell: 0, stats: { hp: 95, def: 14 }, look: { h: 200, s: 0.3, v: 0.7 }, desc: "쉰 해 동안 우물을 지킨 사람의 두건입니다. 안쪽에 우물 열한 곳의 자리가 그려져 있습니다." },
    top_rescued: { name: "여러 손이 기운 겉옷", type: "equip", slot: "top", reqLv: 18, rarity: "rare", sell: 0, stats: { hp: 150, def: 18 }, look: { h: 30, s: 0.35, v: 0.75 }, desc: "우물에서 나온 사람들이 저마다 자기 옷에서 한 조각씩 떼어 기워 준 겉옷입니다. 솜씨는 제각각인데 아주 따뜻합니다." }
  });

  /* ==================== 퀘스트 ==================== */
  const main = (o) => Object.assign({ type: "main", minLevel: 15, autoDone: true, stepwise: true, noWhere: true, giver: "d_branch" }, o), inv = (label, ...t) => ({ kind: "investigate", targets: t, label });
  Object.assign(AU.QUESTS, {
    q_v19: main({ title: "숨 고르는 법", pre: ["q_v18"], area: CELL, next: "q_v20", desc: "잠긴 방의 밤입니다. 벽 너머 다몬의 말에 맞추어 숨을 고릅니다.",
      objectives: [inv("다몬을 따라 숨 고르기", "cell_breath")], offer: ["등불이 꺼집니다."], reminder: ["..."], reward: { exp: 9000, silver: 0, items: [["potion", 3]] } }),
    q_v20: main({ title: "네 사람의 조각", pre: ["q_v19"], area: BUNK, next: "q_v21", stepwise: false, desc: "일꾼들은 저마다 나가는 길의 한 조각을 알고 있습니다. 네 사람의 이야기를 모으세요.",
      objectives: [
        { kind: "talk", target: "bk_well", label: "우물장이와 이야기하기", lines: four([L(WL, "띠가 없군."), L(HERO, "풀었어요."), L(WL, "...나는 이 도시 우물을 쉰 해 동안 지켰네. 저 수문을 다 열면 물이 옛길로 올라가. 바자르 한가운데 우물로 말이야. 저들이 십 년 동안 막아 둔 길이지."), L(HERO, "왜 아무에게도 말하지 않으셨어요?"), L(WL, "말한 사람이 사라지는 걸 봤거든. 누가 일렀는지는 끝내 몰랐고.")]) },
        { kind: "talk", target: "bk_kid", label: "셈이 빠른 아이와 이야기하기", lines: four([L(KID, "팔백열둘, 팔백열셋... 아, 까먹었다. 말 거니까 그렇죠."), L(HERO, "미안. 뭘 세고 있었어?"), L(KID, "종이랑 종 사이요. 숨으로 재면 구백 번. 근데 저녁 종 다음에는 마흔 번 동안 문 앞에 아무도 없어요. 밥이 먼저 오거든요."), L(HERO, "(교대하는 사이, 마흔 번의 숨.)")]) },
        { kind: "talk", target: "bk_rashid", label: "전 경비병 라시드와 이야기하기", lines: four(["소매를 걷은 팔에 띠를 오래 찼던 하얀 자국이 있습니다.", L(RS, "열쇠는 초소 안, 대장 의자 뒤 못에 걸려 있소. 내가 매일 걸던 자리요."), L(HERO, "경비병이었어요?"), L(RS, "저 아이만 한 애가 내려오던 날 띠를 풀었소. 우리 큰애랑 키가 같더군."), L(HERO, "혹시 주택가에, 아이 셋이 있는 집인가요?"), "라시드가 말을 잇지 못합니다.", L(RS, "...막내가, 이제 걷소?"), L(HERO, "문틈으로 고개를 내밀던데요. 서서요.")]) },
        { kind: "talk", target: "bk_nadim", label: "곡괭이를 든 청년과 이야기하기", lines: four(["왼쪽 눈썹에 흉터가 있는 청년이 곡괭이 자루에 천을 감고 있습니다.", L(HERO, "나딤 씨죠? 재채기는 참으면 더 크게 나온대요."), "곡괭이가 바닥에 떨어집니다.", L(ND, "...그 녀석, 잘 있어요?"), L(HERO, "밤마다 우물 뚜껑에 귀를 대고 있어요. 곡괭이 소리가 나면 살아 있는 거라고요."), L(ND, "...저는 밤마다 돌을 세 번씩 쳤어요. 깡, 깡, 깡. 누가 들을까 싶어서."), L(HERO, "들었어요. 저도 들었어요."), L(ND, "마지막 우물 밑에 사다리 자리가 남아 있어요. 물이 차오르면 두레박을 타고 떠오를 수 있을 거예요. 거긴 제가 알아요. 매일 밤 거기 있었으니까.")]) }],
      offer: ["다음 날 저녁입니다."], reminder: ["..."], reward: { exp: 10000, silver: 0, items: [["hat_well", 1]] } }),
    q_v21: main({ title: "교대 시간", pre: ["q_v20"], area: POST, next: "q_v22", desc: "저녁 종이 울리고 마흔 번 숨을 쉬는 동안, 초소의 열쇠를 가져와 잠긴 방 네 개를 엽니다.",
      objectives: [inv("마흔을 세기 전에 초소의 열쇠 집기", "post_key"), inv("잠긴 방 네 개의 문 열기", "dr_1", "dr_2", "dr_3", "dr_4")], offer: ["저녁 종이 울립니다."], reminder: ["..."], reward: { exp: 13000, silver: 0, items: [["potion", 5]] } }),
    q_v22: main({ title: "숨이 막히는 갱", pre: ["q_v21"], area: DUST, next: "q_v23", desc: "검은 가루가 뜬 갱을 지나 수문으로 갑니다. 떨어지는 돌을 피하고, 숨이 차면 '버스트'로 고르세요.",
      objectives: [inv("일꾼들과 함께 갱 지나가기", "ds_kid"), inv("아이 위로 떨어지는 돌 세 번 쳐 내기", "ds_rock"), inv("물소리가 나는 쪽으로 나아가기", "ds_end")], offer: ["검은 가루가 떠 있습니다."], reminder: ["..."], reward: { exp: 13000, silver: 0, items: [["potion", 5]] } }),
    q_v23: main({ title: "수문 앞의 바산", pre: ["q_v22"], area: SLU, next: "q_v24", desc: "바산이 혼자 수문 바퀴를 지키고 있습니다. 물이 차오르면 발판으로 올라가세요.",
      objectives: [{ kind: "kill", target: "vasan_gate", count: 1, label: "바산과 맞서기" }, inv("바산의 이야기 듣기", "sl_key")], offer: ["수문 앞입니다."], reminder: ["..."], reward: { exp: 15000, silver: 0, items: [["potion", 3]] } }),
    q_v24: main({ title: "솟아오른 우물", pre: ["q_v23"], area: WELL, desc: "십 년 동안 말라 있던 바자르의 우물에서 물이 솟습니다. 두레박 줄을 당겨 사람들을 끌어 올리세요.",
      objectives: [inv("사람들을 우물 밖으로 끌어 올리기", "wl_p1", "wl_p2", "wl_p3", "wl_p4"), inv("우물가의 다몬에게 가기", "wl_damon")], offer: ["땅이 울립니다."], reminder: ["..."], reward: { exp: 16000, silver: 300, items: [["top_rescued", 1]] },
      after: ["9화 '마른 우물 아래'가 끝났습니다. 다음 이야기는 준비 중입니다."] })
  });
  AU.QUESTS.q_v18.next = "q_v19"; delete AU.QUESTS.q_v18.after;
  AU.CHAPTERS.find((c) => c.act === 2 && c.ch === 3).ids.push("q_v19", "q_v20", "q_v21", "q_v22", "q_v23", "q_v24");
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => {
    AU.Ev.on("questStart", ({ id }) => { const h = WHERE.find((w) => w[0] === id); if (h) go(h[1], h[2]); });
  });
})();
