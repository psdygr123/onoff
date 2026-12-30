/* 12-27 2막 8화 '작은 글씨'(2막 3장 앞, q_v14~q_v18) + 서브 '읽지 않고 찍은 이름'(sq_kalim)
   계약서 읽기(q_v14: 여섯 줄에서 이상한 줄 셋 찾기) → 내려가는 두레박(q_v15) → 첫 근무(q_v16: 결정 전갈에게서 일꾼 지키기)
   → 물을 먹는 돌(q_v17: 수문·물길·젖은 벽, 다몬에게 믿음 얻기) → 사흘(q_v18: 빈 방의 표시, 닫히는 빗장)
   장면 장치(AU.Scene)는 act1_bridge.js. 대사 원본: 2막 문서 '3장 대사 초안' 8화, 서브는 '2장 대사 초안' 끝
   9화부터는 아직 없음. 8화가 끝나면 이야기 속에서는 갇힌 채이지만, 다음 화가 나올 때까지 두레박으로 도시를 오갈 수 있게 열어 둠 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), SC = AU.Scene, CITY = "d_city", ROOM = "d_room", SHAFT = "d_shaft", MINE = "d_mine";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const SB = { name: "사바", portrait: "pt_saba" }, AD = { name: "아딜", portrait: "pt_adil" }, VA = { name: "바산", portrait: "pt_vasan" }, DM = { name: "다몬", portrait: "pt_damon" }, who = (name) => ({ name, portrait: "" }), OLD = who("늙은 일꾼"), KAL = { name: "칼림", portrait: "pt_tm_youth" }, NAR = who("");
  const S_ = () => AU.G && AU.G.S, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const got = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn }), getter = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? d.get : () => (d ? d.value : undefined); };
  const go = (map, x) => setTimeout(() => SC.when((W) => W.travel(map, x), 50), 50);

  const IMG = (k, p) => { AU.ASSETS[k] = { path: "assets/" + p, optional: true }; };
  IMG("d_mine", "bg/d_mine.webp"); IMG("npc_damon", "char/npc_damon.webp"); IMG("pt_damon", "portrait/npc_damon.webp");
  for (const n of ["old", "a", "b"]) IMG("npc_mine_" + n, "char/npc_mine_" + n + ".webp"); for (const n of ["", "_w1", "_w2", "_a1", "_a2"]) IMG("mon_mine_scorp" + n, "monster/mine_scorp" + n + ".webp");
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: "", idle }, more || {}); };
  N("room_adil", "아딜", "물장수", "npc_adil", ["저는 물값 말고는 글자를 잘 몰라서요."], { portrait: "pt_adil" });
  N("yard_vasan", "바산", "창고 감독", "npc_vasan", ["타."], { portrait: "pt_vasan" });
  N("mine_old", "늙은 일꾼", "일꾼", "npc_mine_old", ["...띠를 찬 사람하고는 할 말이 없소."]);
  N("mine_a", "돌 나르는 사람", "일꾼", "npc_mine_a", ["말 걸지 마시오. 세던 걸 잊소."]);
  N("mine_b", "체 치는 사람", "일꾼", "npc_mine_b", ["물소리는 이렇게 큰데, 마실 물은 하루 두 그릇이에요.", "검은 돌을 캐는 날은 등을 두 배로 걸어요. 그래도 어두워요."]);
  N("mine_guard", "상회 경비", "경비", "mon_store_guard", ["문 앞에서 물러나."], { scale: 1.16 });
  N("mine_kalim", "칼림", "젊은이", "npc_tm_youth", ["물값만 다 갚으면 올라가요. 그렇죠?"], { portrait: "pt_tm_youth" });
  N("kalim", "칼림", "젊은이", "npc_tm_youth", ["호위 일이요? 저도 다음엔 가 볼까 해요. 두 배잖아요."], { portrait: "pt_tm_youth", quests: ["sq_kalim"] });

  /* ==================== 8-1. 계약서 읽기: 여섯 줄 가운데 이상한 줄 셋 ==================== */
  const LINES = ["호위의 일당은 하루 은화 네 닢으로 한다.", "먹을 것과 물은 상회가 대고, 값은 일당에서 뺀다.", "일하는 곳은 상회가 정한다.", "일터에서 본 것을 밖에서 말하지 않는다.", "다치면 상회가 돌본다.", "물값과 식대를 모두 갚을 때까지 일을 마칠 수 없다."], ODD = [1, 3, 5];
  const CT = SC.contract = { on: false, pick: [] };
  CT.open = function (done) {
    if (CT.on) return; CT.on = true; CT.pick = []; AU.UI.modal = true;
    const st = document.getElementById("stage") || document.body, box = document.createElement("div"); box.id = "contractread"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "초록 계약서 읽기");
    box.style.cssText = "position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.55)";
    box.innerHTML = '<div style="background:#F7ECD2;border:3px solid #A9763C;border-radius:10px;padding:18px 24px 16px;width:min(680px,92%);max-height:94%;overflow:auto;box-shadow:0 14px 40px rgba(0,0,0,.45);font-family:\'Noto Sans KR\',sans-serif;color:#3A2816"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">녹스 상회 호위 계약서</b><span aria-hidden="true" style="width:34px;height:34px;border-radius:50%;background:#3FA35B;border:3px solid #2B7A41"></span></div><p style="margin:6px 0 10px;font-size:15px">이상한 줄 셋을 고르세요. 숫자 키나 클릭으로 고르고 뺄 수 있습니다.</p><div class="ct-l"></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span class="ct-n" style="font-size:15px" aria-live="polite"></span><button class="ct-ok btn" style="font:inherit;font-weight:700;padding:9px 18px;border-radius:8px;border:2px solid #7A4E1E;background:#A9763C;color:#FFF8E6;cursor:pointer">이 셋이 이상합니다 (Space)</button></div></div>';
    st.appendChild(box); const list = box.querySelector(".ct-l"), ok = box.querySelector(".ct-ok"), num = box.querySelector(".ct-n");
    const paint = () => { [...list.children].forEach((b, i) => { const on = CT.pick.includes(i); b.setAttribute("aria-pressed", on); b.style.background = on ? "#F3D9A0" : "transparent"; b.style.borderColor = on ? "#A2491F" : "#D8BF8E"; b.style.boxShadow = on ? "inset 5px 0 0 #A2491F" : "none"; }); num.textContent = CT.pick.length + " / 3 고름"; ok.disabled = CT.pick.length !== 3; ok.style.opacity = ok.disabled ? 0.45 : 1; };
    const tog = (i) => { const k = CT.pick.indexOf(i); if (k >= 0) CT.pick.splice(k, 1); else if (CT.pick.length < 3) CT.pick.push(i); paint(); };
    LINES.forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.style.cssText = "display:block;width:100%;text-align:left;margin:5px 0;padding:" + (i === 5 ? "6px 14px" : "9px 14px") + ";border:2px solid #D8BF8E;border-radius:7px;background:transparent;color:#3A2816;cursor:pointer;font:inherit;font-size:" + (i === 5 ? "12px" : "16px"); b.textContent = (i + 1) + ". " + t; b.onclick = () => tog(i); list.appendChild(b); });
    const end = (fin) => { if (!CT.on) return; CT.on = false; clearInterval(watch); window.removeEventListener("keydown", kd, true); box.remove(); AU.UI.modal = false; if (fin) done(CT.pick.slice().sort()); };
    const kd = (e) => { const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (m) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tog(+m[1] - 1); } else if ((e.code === "Space" || e.code === "Enter") && !(e.target && e.target.closest && e.target.closest(".ct-l"))) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && CT.pick.length === 3) end(true); } };
    ok.onclick = () => { if (CT.pick.length === 3) end(true); }; window.addEventListener("keydown", kd, true); paint(); const watch = setInterval(() => { if (!AU.UI.modal) end(false); }, 120);   // 메뉴 키로 닫으면 다음에 다시 읽음
  };
  const readDone = (pick) => {
    const hit = ODD.filter((i) => pick.includes(i)), F = S_().flags; F.contract_found = hit.length; let out = [];
    if (hit.includes(1)) out.push(L(SB, "물이 하루에 두 닢, 밥이 두 닢. 일당이 네 닢이오."), L(HERO, "...남는 게 없네요."));
    if (hit.includes(3)) out.push(L(AD, "그래서 편지에 그런 말이 하나도 없었구나. 아니, 편지를 쓴 사람이 형이 아니었겠죠."));
    if (hit.includes(5)) out.push(L(HERO, "두 배로 준다는 일당에, 끝나는 날이 없어요."));
    if (hit.length < 3) out.push("사바가 말없이 손가락으로 " + (hit.includes(5) ? "놓친 줄을" : "맨 아랫줄을") + " 짚습니다.", L(SB, "여기요. 나도 처음엔 못 봤소. ...못 본 척했거나."));
    out = out.concat([
      L(AD, "형은 이걸 못 읽었어요. 이름만 겨우 쓰거든요. 그 이름을, 여기다 쓴 거예요."),
      "주인공이 펜을 듭니다.",
      L(SB, "읽고도 찍겠다는 거요?"),
      L(HERO, "안 읽고 찍은 사람들을 데리러 가는 거니까요."),
      L(AD, "나딤이요. 나, 딤. 왼쪽 눈썹에 흉터가 있어요. 만나면... 재채기 얘기를 하세요. 그럼 제 동생이 보낸 줄 알 거예요. 아니, 제가 보낸 줄요. 아, 제가 동생이지."),
      "아딜이 웃다가 얼굴을 돌립니다."]);
    AU.UI.say(who("초록 계약서"), out, { end: () => AU.G.completeSpot("ct_table") });
  };
  const room = AU.MAPS[ROOM], roomNpcs = getter(room, "npcs"), reading = () => qs("q_v14") === "active";
  get(room, "npcs", () => (reading() ? [{ id: "room_saba", x: 520 }, { id: "room_adil", x: 900 }] : roomNpcs.call(room)));
  get(room, "hint", () => (reading() ? "탁자 위의 계약서를 읽어 보세요" : undefined));
  room.spots.push({ id: "ct_table", img: "ob_none", x: 700, kind: "investigate", manual: true, verb: "읽기", label: "초록 계약서", lines: ["지부의 탁자 위에 초록 계약서가 놓여 있습니다. 사바와 아딜이 양옆에 서 있습니다.", L(AD, "읽어 보고 결정해요. 저는 물값 말고는 글자를 잘 몰라서.")], onDone: () => CT.open(readDone) });
  { const old = room.deco; room.deco = (ctx, W, layer) => { if (old) old(ctx, W, layer); if (layer !== "back" || !reading()) return; ctx.save(); ctx.translate(700, 590); ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.fillRect(-86, -70, 172, 13); ctx.strokeRect(-86, -70, 172, 13); for (const x of [-72, 60]) { ctx.fillRect(x, -57, 13, 57); ctx.strokeRect(x, -57, 13, 57); } ctx.fillStyle = "#F7ECD2"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -72); ctx.lineTo(-20, -84); ctx.lineTo(34, -84); ctx.lineTo(26, -72); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#3FA35B"; ctx.beginPath(); ctx.ellipse(17, -76, 5, 3, 0, 0, 7); ctx.fill(); ctx.restore(); }; }

  /* ==================== 도시: 뒤뜰의 바산, 두레박을 오가는 길, 칼림 ==================== */
  const city = AU.MAPS[CITY], npcs0 = getter(city, "npcs"), portals0 = getter(city, "portals"), hint0 = getter(city, "hint"), YARD = 4100;
  const kalimHere = () => { const r = qs("sq_kalim"); return qs("q_v8") === "done" && (r !== "done" ? !rec("q_v16") || r === "active" : S_().flags.choice_kalim === "read"); };   // 끝까지 읽어 주면 도시에 남고, 아니면 우물 아래로 내려감
  get(city, "npcs", () => {
    let n = npcs0.call(city); if (reading()) n = n.filter((v) => v.id !== "d_branch" && v.id !== "dt_adil"); if (rec("q_v8")) n = n.filter((v) => v.id !== "tm_youth" || qs("q_v8") !== "done");
    if (kalimHere()) n = n.concat([{ id: "kalim", x: 1180 }]); if (step("q_v15") === 0) n = n.concat([{ id: "yard_vasan", x: YARD }]); return n;
  });
  const P_READ = { x: 3080, to: ROOM, toX: 300, label: "길드 지부 손님방" }, P_DOWN = { x: YARD + 60, to: MINE, toX: 420, label: "두레박 타고 내려가기" };
  get(city, "portals", () => portals0.call(city).concat(reading() ? [P_READ] : [], rec("q_v16") ? [P_DOWN] : []));
  get(city, "hint", () => (reading() ? "◀▶ 길드 지부로 들어가세요" : step("q_v15") === 0 ? "▶ 거리 끝, 상회 뒤뜰로 가세요" : rec("q_v16") && [qs("q_v16"), qs("q_v17"), qs("q_v18")].includes("active") ? "▶ 상회 뒤뜰의 두레박으로 돌아가세요" : hint0.call(city)));

  /* ==================== 8-2. 내려가는 두레박: 하늘이 접시에서 동전이 될 때까지 ==================== */
  const SH = { y: 0, stop: false }, MARKS = [900, 2300], END = 3300;
  const shaft = AU.MAPS[SHAFT] = {
    name: "내려가는 두레박", bg: "d_shaft_none", width: 1280, safe: true, hidden: true, start: 640, platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [], spawns: [], portals: [], bgm: "hide_tunnel", npcs: [{ id: "yard_vasan", x: 740 }],
    deco: (ctx, W, layer) => {
      if (layer === "front") return; if (layer === "over") {   // 두레박 앞 난간과 밧줄
        ctx.save(); ctx.fillStyle = "#6E4522"; ctx.strokeStyle = "#2E1A0A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(488, 552); ctx.lineTo(792, 552); ctx.lineTo(776, 690); ctx.lineTo(504, 690); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2.5; for (let x = 520; x < 780; x += 34) { ctx.beginPath(); ctx.moveTo(x, 554); ctx.lineTo(640 + (x - 640) * 0.9, 688); ctx.stroke(); }
        ctx.fillStyle = "#4A4A50"; for (const y of [566, 650]) { ctx.fillRect(490, y, 300, 12); ctx.strokeRect(490, y, 300, 12); } ctx.restore(); return;
      }
      const y = SH.y, k = Math.min(1, y / END); ctx.save(); const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, "rgb(" + [70, 62, 58].map((v) => Math.round(v * (1 - k * 0.55))).join(",") + ")"); g.addColorStop(1, "#15100E"); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
      for (let r = -1; r < 13; r++) { const yy = r * 64 - (y % 64), row = Math.floor(y / 64) + r; for (let c = -1; c < 11; c++) { const x = c * 128 + (row % 2 ? 64 : 0), h = Math.abs(Math.sin(row * 12.9 + c * 78.2)); ctx.fillStyle = "rgba(" + (118 - h * 26) + "," + (98 - h * 24) + "," + (80 - h * 20) + "," + (0.62 - k * 0.3) + ")"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 4, yy + 4, 120, 56, 9) : ctx.rect(x + 4, yy + 4, 120, 56); ctx.fill(); } }
      const sky = 118 * (1 - k) + 13; const s = ctx.createRadialGradient(640, 74, sky * 0.3, 640, 74, sky * 2.6); s.addColorStop(0, "rgba(190,226,248,.75)"); s.addColorStop(1, "rgba(190,226,248,0)"); ctx.fillStyle = s; ctx.fillRect(240, 0, 800, 420); ctx.fillStyle = "#CDEBFA"; ctx.beginPath(); ctx.ellipse(640, 74, sky, sky * 0.62, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(60,46,36,.8)"; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = "rgba(232,214,186,.85)"; ctx.lineWidth = 3; ctx.lineCap = "round"; for (const [m, old] of [[MARKS[0], false], [MARKS[1], true]]) for (let b = 0; b < (old ? 6 : 4); b++) { const x0 = 330 + (b % 3) * 74, y0 = 330 + Math.floor(b / 3) * 54 + (m - y); if (y0 < -60 || y0 > 760) continue; ctx.globalAlpha = old ? 0.6 : 0.95; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * 11, y0); ctx.lineTo(x0 + i * 11 - 2, y0 + 30); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x0 - 8, y0 + 24); ctx.lineTo(x0 + 42, y0 + 6); ctx.stroke(); } ctx.globalAlpha = 1;
      const v = ctx.createRadialGradient(640, 420, 180, 640, 420, 760); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0," + (0.35 + k * 0.4) + ")"); ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 720); ctx.strokeStyle = "#3A2A18"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(640, 74); ctx.lineTo(640, 300); ctx.moveTo(640, 300); ctx.lineTo(496, 556); ctx.moveTo(640, 300); ctx.lineTo(784, 556); ctx.stroke(); ctx.strokeStyle = "#B98F56"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
    },
    spots: [
      { id: "sh_a", img: "ob_none", x: 600, kind: "investigate", label: "벽의 줄", lines: ["하늘이 접시만 해집니다. 돌벽에 가는 줄이 다섯 개씩 묶여 새겨져 있습니다.", L(HERO, "(날짜를 센 자국이다. 손톱으로.)")] },
      { id: "sh_b", img: "ob_none", x: 600, kind: "investigate", label: "가장 낡은 자국", portrait: "pt_vasan", lines: [
        "더 내려가자 하늘이 동전만 해집니다. 가장 낡은 자국 옆에 해가 적혀 있습니다. 십 년 전입니다.",
        L(HERO, "(상회가 물을 대 주기 시작한 바로 그해다.)"),
        L(VA, "세지 마. 세기 시작하면 길어져."),
        L(HERO, "...세어 보셨어요?"),
        "바산은 대답하지 않습니다. 두레박이 바닥에 닿습니다.",
        L(VA, "팔 내밀어. 이 초록 띠를 차면 사람이고, 안 차면 짐이야. 헷갈리지 마.")] }],
    area: { desc: "녹스 상회 뒤뜰의 우물입니다. 물 대신 사람을 싣는 두레박이 내려갑니다." }
  };
  AU.ASSETS.d_shaft_none = { path: "assets/object/none.webp", optional: true };
  const near = (i) => SH.y >= MARKS[i] - 60;
  SC.gate(shaft.spots[0], () => step("q_v15") === 1 && near(0)); SC.gate(shaft.spots[1], () => step("q_v15") === 2 && near(1));
  get(shaft, "hint", () => { const s = step("q_v15"); return (s === 1 && near(0)) || (s === 2 && near(1)) ? "벽을 살펴보세요" : "두레박이 천천히 내려갑니다"; });
  AU.AREA_LINKS.push([CITY, SHAFT], [SHAFT, MINE]);
  SC.on(SHAFT, {
    enter(W) { SH.y = step("q_v15") >= 2 ? MARKS[0] : 0; SC.lastT = performance.now(); if (step("q_v15") === 0) return go(CITY, YARD - 200); if (step("q_v15") < 0) go(MINE, 420); },
    tick(W) {
      const p = W.player, now = performance.now(), dt = Math.min(0.2, (now - (SC.lastT || now)) / 1000); SC.lastT = now; p.x = Math.max(560, Math.min(690, p.x));
      if (W.isBlocked()) return; const s = step("q_v15"), lim = s === 1 ? MARKS[0] : s === 2 ? MARKS[1] : END; if (SH.y < lim) SH.y = Math.min(lim, SH.y + 230 * dt);
    }
  });

  /* ==================== 8-3~8-6. 우물 아래 ==================== */
  const M = AU.MONSTERS, SCORP = [1480, 1640, 1780, 1900, 2020], GATE_X = 420, OPEN = 790, CELL = 1285, WALL = 1500, SLUICE = 1745, FLOW = 1980;
  M.mine_scorp = Object.assign({}, M.d_scorpion, { name: "결정 전갈", lv: 18, hp: 520, atk: 56, exp: 900, sprite: "mon_mine_scorp", walk: ["mon_mine_scorp_w1", "mon_mine_scorp", "mon_mine_scorp_w2", "mon_mine_scorp"], walkIdle: "mon_mine_scorp", pWind: "mon_mine_scorp_a1", pLunge: "mon_mine_scorp_a2", noRespawn: true, chase: 900, sw: Math.round((M.d_scorpion.sw || 170) * 1.08) });
  const killed = () => { const r = rec("q_v16"); return r ? (r.state === "done" ? SCORP.length : r.prog[0] || 0) : 0; }, fighting = () => step("q_v16") === 0, kalDown = () => S_().flags.choice_kalim !== "read" && qs("sq_kalim") !== "active";
  const mine = AU.MAPS[MINE] = {
    name: "마른 우물 아래", bg: "d_mine", width: 2160, safe: true, hidden: true, start: GATE_X, platforms: [{ x: 0, y: 590, w: 2160 }], ropes: [], spawns: [], bgm: "hide_tunnel",
    portals: [{ x: 320, to: CITY, toX: YARD - 60, label: "두레박 타고 올라가기" }],
    spots: [
      { id: "ms_gate", img: "ob_none", x: SLUICE, kind: "investigate", label: "수문", lines: [
        "열한 갈래의 물길이 한곳으로 모여듭니다. 갈래마다 동네 이름이 새겨져 있습니다. 그 위로 쇠 빗장이 내려와 있습니다.",
        L(HERO, "(열한 곳. 한 해에 한꺼번에 말랐다던 우물의 수와 같다. 마른 게 아니라, 여기서 잠근 거야.)")] },
      { id: "ms_flow", img: "ob_none", x: FLOW, kind: "investigate", label: "물길", lines: [
        "모인 물은 도시로 올라가지 않습니다. 넓은 돌벽을 타고 천천히 흘러내립니다.",
        L(HERO, "(이 많은 물을 벽에 흘려보낸다고? 위에서는 한 통에 두 닢을 받으면서.)")] },
      { id: "ms_wall", img: "ob_none", x: WALL, kind: "investigate", label: "젖은 벽", lines: [
        "물이 닿는 벽에만 검은 결정이 돋아 있습니다. 어제 캐낸 자리에 손톱만 한 새 결정이 솟아 있습니다. 마른 벽에는 하나도 없습니다.",
        L(HERO, "(젖어서 왔다던 상자. 물길 가까이에서 난 것일수록 검다던 기록.)"),
        L(HERO, "(이 돌은 물을 먹고 자란다.)"),
        L(HERO, "(상회는 물을 팔려고 우물을 잠근 게 아니었어. 돌에게 먼저 먹이고, 남은 물을 사람에게 판 거야.)")] },
      { id: "ms_cell", img: "ob_none", x: CELL, kind: "investigate", manual: true, verb: "들여다보기", label: "잠긴 문", portrait: "pt_damon", lines: [
        "수문 옆, 자물쇠가 걸린 문 안에서 기침 소리가 납니다.",
        "문의 작은 창으로 보니, 어깨가 넓은 사람이 벽에 기대앉아 있습니다. 눈을 뜨지도 않고 말합니다.",
        L(DM, "밥이면 두고 가고, 매면 들어와."),
        L(HERO, "길드에서 왔어요. 포르투 노바에서요."),
        L(DM, "초록 띠가 하는 말은 안 믿어.")], onDone: () => trust() },
      { id: "ms_next", img: "ob_none", x: OPEN, kind: "investigate", manual: true, verb: "들어가기", label: "열린 옆방", portrait: "pt_damon", get lines() {
        const F = S_().flags; return [
          "옆방은 문이 열려 있습니다. 비어 있습니다.",
          "세모가 새겨져 있습니다. 한쪽 귀가 떨어졌고, 안에 점이 있고, 꼬리는 북쪽을 가리킵니다. 그 옆에 서툰 세모가 하나 더 있습니다. 위아래가 뒤집혀 있습니다.",
          L(DM, "(벽 너머에서) 뒤집힌 건 코리나 거야. 그 녀석은 뭐든 거꾸로야."),
          L(HERO, "언제 떠났어요?"),
          L(DM, "사흘 전 밤. 흰 로브를 입은 놈이 우리를 줄 세워 놓고 손목을 하나씩 보더라. 그러더니 '쓸 만하다'고 했어. 둘만."),
          L(HERO, "(사흘 전 밤. '쓸 만한 둘은 오늘 밤 실어 간다.' ...나는 그 말을 들었어. 벽 하나 너머에서.)"),
          L(HERO, "...제가 거기 있었어요. 듣고도 몰랐어요."),
          "잠시 아무 소리도 들리지 않습니다.",
          L(DM, "사흘만 빨랐어도... 아니, 됐어. 온 게 어디야."),
          "등 뒤에서 문이 닫히고, 빗장이 떨어집니다.",
          L(VA, "계약서 맨 아랫줄은 읽었겠지. 물값부터 갚아야 나갈 수 있어. 네가 쏟은 항아리가 몇 개더라?")
        ].concat(F.contract_found === 3 ? [L(HERO, "하루 네 닢 받아서 네 닢 내면, 몇 년이 걸려요?"), "바산의 손이 빗장 위에서 잠깐 멈춥니다.", L(VA, "...똑똑한 놈은 더 오래 걸려.")] : [], ["발소리가 멀어집니다."],
          F.choice_damon_trust === "band" ? ["주인공의 팔에는 이제 초록 띠가 없습니다. 창 너머에서 다몬이 그 띠를 바닥에 떨어뜨립니다."] : ["주인공이 팔의 초록 띠를 내려다봅니다. 매듭을 풀어 문밖으로 밀어냅니다."],
          [L(HERO, "(짐이면 어때. 저쪽 사람은 되고 싶지 않아.)")]); },
        onDone: () => { S_().flags.mine_band = false; AU.G.completeSpot("ms_next"); } }],
    area: { desc: "말랐다던 우물의 바닥입니다. 열한 갈래의 물길이 이곳으로 모이고, 물값을 갚지 못한 사람들이 검은 돌을 캡니다." }
  };
  mine.deco = (ctx, W, layer) => {   // 열린 옆방: 문짝을 젖히고 안쪽 어둠과 벽의 두 세모를 보임(8화가 끝나면 문이 닫힘)
    if (layer !== "back" || qs("q_v17") !== "active" && qs("q_v18") !== "active" || !AU.Img.has("d_mine")) return; const x = 738, y = 346, w = 103, h = 180;
    ctx.save(); const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#0C0806"); g.addColorStop(1, "#2A1D14"); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#3A2A1C"; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + 26, y + h - 22); ctx.lineTo(x + w, y + h - 22); ctx.lineTo(x + w, y + h); ctx.fill();
    ctx.strokeStyle = "rgba(226,206,170,.8)"; ctx.fillStyle = "rgba(226,206,170,.8)"; ctx.lineWidth = 2.2; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x + 40, y + 88); ctx.lineTo(x + 52, y + 64); ctx.lineTo(x + 61, y + 81); ctx.moveTo(x + 57, y + 88); ctx.lineTo(x + 40, y + 88); ctx.moveTo(x + 52, y + 64); ctx.lineTo(x + 52, y + 50); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 51, y + 81, 2, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(x + 71, y + 71); ctx.lineTo(x + 92, y + 73); ctx.lineTo(x + 80, y + 95); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1; ctx.drawImage(AU.Img.get("d_mine"), x, y, w, h, x - 1, y, 24, h + 8); ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(x - 1, y, 24, h + 8); ctx.restore();
  };
  get(mine, "npcs", () => {
    const f = fighting(), n = [{ id: "mine_guard", x: 215 }, { id: "mine_old", x: f ? 1110 : 1160 }, { id: "mine_a", x: f ? 960 : 1010 }, { id: "mine_b", x: f ? 810 : 1610 }];
    if (kalDown()) n.push({ id: "mine_kalim", x: 620 }); return n;
  });
  get(mine, "hint", () => (fighting() ? "▶ 안쪽 갱에서 나온 전갈을 막으세요" : step("q_v16") === 1 ? "넘어진 노인에게 가 보세요" : step("q_v17") === 0 ? "▶ 물소리를 따라 안쪽을 살펴보세요" : step("q_v17") === 1 ? "기침 소리가 나는 문으로 가세요" : qs("q_v18") === "active" ? "◀ 문이 열린 옆방을 살펴보세요" : undefined));
  { const sp = (id) => mine.spots.find((s) => s.id === id); for (const id of ["ms_gate", "ms_flow", "ms_wall"]) SC.gate(sp(id), () => step("q_v17") === 0); SC.gate(sp("ms_cell"), () => step("q_v17") === 1); }
  const TRUST = [
    { label: "띠를 풀어 창으로 건넨다.", flag: "band", reply: ["주인공이 팔의 초록 띠를 풀어 창으로 건넵니다.", L(DM, "...이걸 풀면 넌 여기서 짐이야. 알고 푼 거야?")] },
    { label: "레안드로의 표시를 바닥에 그린다.", flag: "mark", reply: ["주인공이 창 아래 바닥에 세모를 그립니다. 한쪽 귀를 떼어 내고, 안에 점을 찍습니다.", L(DM, "귀가 떨어졌네. ...흉내 낸 놈들은 꼭 귀를 예쁘게 그려. 그래도 더 말해 봐.")] },
    { label: "카시안의 말을 전한다.", flag: "word", reply: [L(HERO, "길드장님이, 레안드로 씨가 사 달라던 술을 아직 못 샀대요."), L(DM, "술을 아직 못 샀다고? ...그 영감, 그걸 석 달이나 걱정하고 있었어?")] }];
  const TALK = [
    L(HERO, "다프네 씨가 장부의 귀환 칸을 비워 뒀어요. 세 칸 다요. 매일 아침 먼지를 닦는대요."),
    "다몬이 처음으로 눈을 뜹니다.",
    L(DM, "...그 사람, 아직도 펜을 귀에 꽂고 다니나?"),
    L(HERO, "네. 가끔 꽂은 걸 잊고 찾으러 다녀요."),
    L(DM, "하. ...진짜네."),
    "다몬이 일어나 창 앞으로 옵니다. 손목에 쇠사슬 자국이 있습니다.",
    L(DM, "다몬이야. 방패잡이. 방패는 뺏겼고."),
    L(HERO, "왜 여기 갇혔어요?"),
    L(DM, "저 노인네가 맞을 매를 내가 좀 맞았거든. 몇 번 그랬더니 귀찮다고 넣더라."),
    L(HERO, "다른 두 분은요?"),
    L(DM, "옆방이었어. 레안드로는 밤마다 벽을 두드려서 안부를 묻고, 코리나는 자기가 그린 지도를 자랑했지. 거꾸로 그린 지도를.")];
  const trust = () => AU.UI.say(HERO, [L(HERO, "(어떻게 하면 믿어 줄까?)")], { noCancel: true, choices: TRUST.map((o) => ({ label: o.label, key: null, fn: () => { const F = S_().flags; F.choice_damon_trust = o.flag; if (o.flag === "band") F.mine_band = false; AU.G.log("선택 [방패 없는 방패잡이]: " + o.label); AU.G.save("choice"); AU.UI.say(DM, o.reply.concat(TALK), { end: () => AU.G.completeSpot("ms_cell") }); } })) });
  SC.on(MINE, {
    enter(W) {
      if (fighting()) SCORP.slice(killed()).forEach((x) => { const m = W.spawn("mine_scorp", x, undefined, 1150, 2100, "mine8"); m.dir = -1; });
      const F = S_().flags; if (!fighting() || F.mine_met) return;
      SC.when(() => AU.UI.say(who("우물 아래"), ["곡괭이 소리가 멎습니다. 일꾼 수십 명이 주인공의 팔을 보고 고개를 숙입니다."].concat(kalDown() ? [L(KAL, qs("sq_kalim") === "done" ? "어... 저 기억하세요? 저도 결국 찍었어요. 근데 저는 띠를 안 주더라고요." : "어... 저 기억하세요? 공고판 앞에서요. 저도 결국 찍었어요. 근데 저는 띠를 안 주더라고요.")] : [], ["갱 안쪽에서 비명이 들립니다."]), { end: () => { F.mine_met = true; AU.G.save("story"); } }), 500);
    }
  });
  { const H = AU.Hideout, old = H.respawnAt; H.respawnAt = (id) => (id === MINE ? { map: MINE, x: GATE_X, text: "두레박 앞에서 다시 일어났습니다." } : old(id)); }

  /* ---------- 아이템 ---------- */
  Object.assign(AU.ITEMS, {
    pants_miner: { name: "갱부의 가죽 바지", type: "equip", slot: "bottom", reqLv: 17, rarity: "rare", sell: 0, stats: { hp: 130, def: 15 }, look: { h: 270, s: 0.22, v: 0.45 }, desc: "체 치는 사람이 말없이 내민 바지입니다. 무릎에 다른 사람의 이름이 수놓여 있습니다." }
  });

  /* ==================== 퀘스트 ==================== */
  const main = (o) => Object.assign({ type: "main", minLevel: 15, autoDone: true, stepwise: true }, o);
  Object.assign(AU.QUESTS, {
    q_v14: main({
      title: "작은 글씨", giver: "d_branch", pre: ["q_v13"], area: ROOM, noWhere: true, next: "q_v15",
      desc: "이드라가 준 계약서를 지부에서 함께 읽어 봅니다.",
      objectives: [{ kind: "investigate", targets: ["ct_table"], label: "초록 계약서 읽기" }],
      offer: [L(SB, "계약서를 받았다고 들었소. 문부터 닫읍시다."), L(SB, "아딜도 와 있소. 셋이 같이 읽어 보지.")], reminder: ["탁자 위에 두었소."],
      reward: { exp: 6000, silver: 0, items: [] }
    }),
    q_v15: main({
      title: "내려가는 두레박", giver: "d_branch", pre: ["q_v14"], area: CITY, next: "q_v16",
      desc: "약속한 날 해 뜰 때, 거리 끝 상회 뒤뜰로 갑니다.",
      objectives: [
        { kind: "talk", target: "yard_vasan", label: "상회 뒤뜰의 바산에게 가기", lines: [
          "해가 막 뜬 상회 뒤뜰입니다. 우물 위에 사람 넷이 탈 만한 두레박이 매달려 있습니다.",
          L(VA, "왔네. 도망갈 줄 알았는데."), L(HERO, "도망간 사람도 있어요?"), L(VA, "도망갈 줄 아는 사람은 애초에 안 찍지. 타.")] },
        { kind: "investigate", targets: ["sh_a"], label: "내려가며 벽 살피기" }, { kind: "investigate", targets: ["sh_b"], label: "더 내려가며 벽 살피기" }],
      offer: ["사흘이 지났습니다."], reminder: ["..."],
      reward: { exp: 6000, silver: 0, items: [] }
    }),
    q_v16: main({
      title: "첫 근무", giver: "d_branch", pre: ["q_v15"], area: MINE, noWhere: true, next: "q_v17",
      desc: "갱에서 튀어나온 결정 전갈에게서 일꾼 셋을 지킵니다.",
      objectives: [{ kind: "kill", target: "mine_scorp", count: SCORP.length, label: "결정 전갈에게서 일꾼 지키기" },
        { kind: "talk", target: "mine_old", after: true, label: "넘어진 노인에게 가기", lines: [
          "마지막 전갈이 쓰러집니다. 주인공이 넘어진 노인에게 손을 내밉니다. 노인이 그 팔의 띠를 보고 뒤로 물러납니다.",
          L(HERO, "다치신 데는 없어요?"),
          L(OLD, "고맙다는 말은 안 하겠소. 다음에 우리를 막을 사람도 당신일 테니."),
          L(HERO, "저는 막으러 온 게 아니에요."),
          L(OLD, "띠를 찬 사람은 처음에 다 그렇게 말하지."),
          "주인공이 돌아봅니다. 경비병들은 전갈이 나온 갱이 아니라, 두레박이 있는 문 앞에 서 있습니다.",
          L(HERO, "(호위가 지키는 건 사람이 아니었어. 문이다.)")] }],
      offer: ["곡괭이 소리가 멎습니다."], reminder: ["..."],
      reward: { exp: 12000, silver: 0, items: [["pants_miner", 1], ["potion", 3]] }
    }),
    q_v17: main({
      title: "물을 먹는 돌", giver: "d_branch", pre: ["q_v16"], area: MINE, noWhere: true, next: "q_v18",
      desc: "물소리를 따라 갱 안쪽 세 곳을 살핍니다.",
      objectives: [{ kind: "investigate", targets: ["ms_gate", "ms_flow", "ms_wall"], label: "안쪽 갱 세 곳 살피기" }, { kind: "investigate", targets: ["ms_cell"], label: "기침 소리가 나는 문 들여다보기" }],
      offer: ["물소리가 들립니다."], reminder: ["..."],
      reward: { exp: 12000, silver: 0, items: [["potion", 3]] }
    }),
    q_v18: main({
      title: "사흘", giver: "d_branch", pre: ["q_v17"], area: MINE, noWhere: true,
      desc: "다몬이 말한 옆방을 살핍니다. 레안드로와 코리나가 있던 방입니다.",
      objectives: [{ kind: "investigate", targets: ["ms_next"], label: "비어 있는 옆방 살피기" }],
      offer: ["옆방의 문이 열려 있습니다."], reminder: ["..."],
      reward: { exp: 12000, silver: 0, items: [["potion", 5]] },
      after: ["8화 '작은 글씨'가 끝났습니다. 다음 이야기는 준비 중입니다. 그동안은 두레박으로 도시를 오갈 수 있습니다."]
    }),
    /* 곁의 이야기: 읽지 않고 찍은 이름 */
    sq_kalim: {
      type: "sub", giver: "kalim", minLevel: 15, title: "읽지 않고 찍은 이름", pre: ["q_v8"], when: () => !rec("q_v16"),   // 우물 아래로 내려간 뒤에는 받을 수 없음(칼림이 먼저 내려가 있음)
      area: CITY, autoDone: true, stepwise: true,
      desc: "공고판 앞의 젊은이 칼림이 계약서의 작은 글씨를 읽어 달라고 합니다.",
      objectives: [{ kind: "choice", id: "kalim", target: "kalim", label: "칼림에게 답하기" }],
      offer: ["젊은이 칼림이 공고와 계약서를 손에 쥐고 서 있습니다.", L(KAL, "저기, 이 글자 좀 읽어 주실래요? '일당 두 배'까지는 알겠는데, 아래가 너무 작아서요.")], reminder: ["아래가 너무 작아서요."],
      choice: { prompt: [L(HERO, "(어떻게 할까?)")], options: [
        { label: "끝까지 읽어 준다.", flag: "read", reply: [L(HERO, "\"물값과 식대를 모두 갚을 때까지 일을 마칠 수 없음.\" ...끝나는 날이 적혀 있지 않아요."), L(KAL, "...형이 작년에 찍었는데. 형도 이걸 못 읽었겠네요."), "칼림이 계약서를 접어 품에 넣습니다. 도장은 찍지 않았습니다."] },
        { label: "가지 말라고 말린다.", flag: "stop", reply: [L(HERO, "가지 마세요. 가면 못 돌아와요."), L(KAL, "그럼 물값은 누가 내요? 말리는 분이 내주시는 건 아니잖아요."), L(HERO, "(...맞는 말이다.)")] },
        { label: "스스로 정하라고 한다.", flag: "self", reply: [L(HERO, "정하는 건 본인이에요."), L(KAL, "다들 그렇게 말하더라고요. 그래서 결국 다들 찍었어요.")] }] },
      reward: { exp: 4000, silver: 80, items: [] }
    }
  });
  AU.QUESTS.q_v13.after = ["7화 '초록 창고'가 끝났습니다. 길드 지부의 사바에게 가면 이야기가 이어집니다."];
  AU.NPCS.d_branch.quests.push("q_v14");
  AU.CHAPTERS.push({ act: 2, ch: 3, title: "마른 우물 아래", ids: ["q_v14", "q_v15", "q_v16", "q_v17", "q_v18"] });
  AU.idlePhase("kalim", [[(S) => S.flags.choice_kalim !== "read" && S.quests.q_v12 && S.quests.q_v12.state === "done", ["...길드 사람하고 말하면 물표를 못 받는대요."]], [(S) => S.flags.choice_kalim === "read", ["형한테 편지를 써 보려고요. 글자는... 배우면 되겠죠.", "작은 글씨부터 읽는 버릇이 생겼어요."]]]);
  AU.idlePhase("mine_old", [[(S) => S.quests.q_v18 && S.quests.q_v18.state === "done", ["띠가 없군. ...앉으시오. 바닥은 차지만 물은 안 튀는 자리요."]]]);
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => {
    AU.Ev.on("questStart", ({ id }) => { if (id === "q_v14") go(ROOM, 300); if (id === "q_v15") go(CITY, YARD - 260); if (id === "q_v16") { S_().flags.mine_band = true; go(MINE, GATE_X); } });
  });
  SC.on(ROOM, Object.assign({}, SC.list[ROOM] || {}));
  { const c = SC.list[CITY], t0 = c.tick; c.tick = (W) => { if (t0) t0(W); if (step("q_v15") === 1 || step("q_v15") === 2) if (!W.isBlocked()) W.travel(SHAFT, 620); }; }   // 바산의 "타." 뒤에 두레박으로. 내려가다 이어한 저장도 두레박으로 돌아감
})();
