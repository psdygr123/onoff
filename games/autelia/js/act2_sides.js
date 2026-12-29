/* 12-28 2막 곁의 이야기 다섯 편. 건너뛰어도 메인은 그대로 이어지고, 하면 10화에 그 사람이 우물가에 나타남(act2_bazaar.js helpers)
   sq_mail  다리 아래 편지 주머니(5화): 날아간 편지 다섯 통 → 편지에서 자란 검은 결정 → 숨은 집 세 곳
   sq_jar   물값(6화): 메르바 할머니의 금 간 항아리에 나무테 두르기
   sq_flower 넘어졌던 아이(6화): 프롤로그의 아이. 도왔는지에 따라 첫마디가 다름. 말린 꽃 다섯 다발을 도시 사람들에게
   sq_chair 사바의 빈 의자(8화): 의자 셋의 다리를 깎아 바로 세우기. 10화 고백에서 사바가 그 의자에 앉음
   sq_viren 우물장이의 약(9화, 12-29 비렌의 편지에서 바뀜. id와 깃발은 그대로): 재료 셋을 모아 새 우물물로 약을 끓여 기침하는 일꾼 다섯에게
   장면 장치(AU.Scene)는 act1_bridge.js, 작은 창(SC.panel)은 act2_bazaar.js. 대사 원본: 2막 문서 장마다 맨 아래 '곁에 놓는 서브스토리' */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true }), SC = AU.Scene, CITY = "d_city", ROOM = "d_room", ROAD = "east_road", DUNE = "d_road";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } }, who = (name, pt) => ({ name, portrait: pt || AU.FACES[name] || "" });
  const SB = who("사바", "pt_saba"), DM = who("다몬", "pt_damon"), MERVA = who("메르바 할머니"), KID = who("꽃 파는 아이"), CO = who("배달꾼"), OLD = who("늙은 일꾼"), WELLMAN = who("우물장이");
  const S_ = () => AU.G && AU.G.S, F_ = () => S_().flags, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const step = (id) => { const r = rec(id); if (!r || r.state !== "active") return -1; const q = AU.QUESTS[id]; return q.objectives.findIndex((o, i) => !AU.G.objectiveDone(q, r, i)); };
  const has = (id, spot) => { const r = rec(id); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); }, on = (id) => ["active", "ready"].includes(qs(id)), can = (id) => AU.G.questStatus(id) === "available";
  const get = (o, k, fn) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get: fn }), getter = (o, k) => { const d = Object.getOwnPropertyDescriptor(o, k); return d && d.get ? d.get : () => (d ? d.value : undefined); };
  const sfx = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } }, px = () => (AU.World.player ? AU.World.player.x : 0), dir = (x) => (x > px() + 120 ? "▶ " : x < px() - 120 ? "◀ " : "");
  for (const n of ["courier", "flower_kid", "mine_c", "mine_d"]) AU.ASSETS["npc_" + n] = { path: "assets/char/npc_" + n + ".webp", optional: true };
  const N = (id, name, title, sprite, idle, more) => { AU.NPCS[id] = Object.assign({ name, title, sprite, portrait: AU.FACES[name] || "", idle }, more || {}); };
  const onEnter = (map, fn, tick) => { const o = SC.list[map] || {}; SC.on(map, { enter(W) { if (o.enter) o.enter(W); if (fn) fn(W); }, tick(W) { if (o.tick) o.tick(W); if (tick) tick(W); } }); };
  const addDeco = (m, fn) => { const old = m.deco; m.deco = (ctx, W, layer) => { if (old) old(ctx, W, layer); fn(ctx, W, layer); }; };
  const sub = (giver, id, q) => { AU.QUESTS[id] = Object.assign({ type: "sub", giver, stepwise: true, noWhere: true, reminder: ["..."] }, q); const n = AU.NPCS[giver]; n.quests = (n.quests || []).concat([id]); };
  const spots = (label, ...targets) => ({ kind: "investigate", targets, label });

  /* ==================== 다리 아래 편지 주머니(5화) ==================== */
  const road = AU.MAPS[ROAD], MAIL = [["ml1", 352, 432, 0], ["ml2", 650, 446, 0], ["ml3", 1130, 446, 1], ["ml4", 1640, 428, 0], ["ml5", 2092, 520, 2]], HOUSES = [["mh1", 172], ["mh2", 1060], ["mh3", 1530]], COURIER = 2210;
  N("sd_courier", "배달꾼", "편지 배달꾼", "npc_courier", ["편지는 발로 쓰는 겁니다. 내 발로.", "다리는 곧 나을 거요. 저 다리 말고, 내 다리."]);
  const mailHere = () => can("sq_mail") || !!rec("sq_mail");
  { const n0 = getter(road, "npcs"); get(road, "npcs", () => (n0.call(road) || []).concat(mailHere() ? [{ id: "sd_courier", x: COURIER }] : [])); }
  { const h0 = getter(road, "hint"); get(road, "hint", () => { const s = step("sq_mail"); if (s === 0) { const l = MAIL.filter(([id]) => !has("sq_mail", id)).sort((a, b) => Math.abs(a[1] - px()) - Math.abs(b[1] - px()))[0]; return l ? dir(l[1]) + "흩어진 편지에 닿으면 주울 수 있습니다. 높이 걸린 것은 뛰어서 잡으세요" : ""; } if (s === 1 || qs("sq_mail") === "ready") return dir(COURIER) + "배달꾼에게 돌아가세요"; if (s === 2) { const h = HOUSES.filter(([id]) => !has("sq_mail", id)).sort((a, b) => Math.abs(a[1] - px()) - Math.abs(b[1] - px()))[0]; return h ? dir(h[1]) + "바위틈의 숨은 집을 찾아 편지를 전하세요" : ""; } return h0.call(road); }); }
  const mailAt = ([, x, y, mode], t) => (mode === 1 ? [x + Math.sin(t * 0.7) * 95, y + Math.sin(t * 1.7) * 34] : [x + (mode === 0 ? Math.sin(t * 2.1 + x) * 3 : 0), y]);
  const drawMail = (ctx, x, y, rot, wet) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = wet ? "#D9CBA6" : "#FBF1D8"; ctx.strokeStyle = "#5A3A1C"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.rect(-19, -13, 38, 26); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-19, -13); ctx.lineTo(0, 3); ctx.lineTo(19, -13); ctx.stroke(); ctx.fillStyle = "#B8402A"; ctx.beginPath(); ctx.arc(0, 3, 4, 0, 7); ctx.fill(); if (wet) { ctx.fillStyle = "rgba(90,110,130,.4)"; ctx.fillRect(-19, 5, 38, 8); ctx.fillStyle = "#2B1838"; for (const [a, h] of [[-14, 9], [-6, 14], [3, 10], [12, 13]]) { ctx.beginPath(); ctx.moveTo(a - 4, 14); ctx.lineTo(a, 14 - h); ctx.lineTo(a + 4, 14); ctx.closePath(); ctx.fill(); } } ctx.restore(); };
  const drawDoor = (ctx, x, y, lit) => { ctx.save(); ctx.translate(x, y); ctx.lineWidth = 4; ctx.strokeStyle = "#3A2412"; ctx.fillStyle = "#7E5128"; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-34, -66); ctx.quadraticCurveTo(0, -104, 34, -66); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; for (const a of [-17, 0, 17]) { ctx.beginPath(); ctx.moveTo(a, -2); ctx.lineTo(a, -80); ctx.stroke(); } ctx.fillStyle = lit ? "#FFD46B" : "#4A3018"; ctx.beginPath(); ctx.arc(0, -56, 10, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#D9B45A"; ctx.beginPath(); ctx.arc(22, -34, 4, 0, 7); ctx.fill(); ctx.restore(); };
  addDeco(road, (ctx, W, layer) => {
    if (layer !== "back") return; const t = W.time || 0;
    if (rec("sq_mail")) for (const [id, x] of HOUSES.slice(1)) drawDoor(ctx, x, 562, step("sq_mail") >= 2 || has("sq_mail", id));
    if (step("sq_mail") === 0) for (const m of MAIL) if (!has("sq_mail", m[0])) { const [x, y] = mailAt(m, t), wet = m[0] === "ml5"; ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t * 3 + x) * 0.15; ctx.fillStyle = "#FFF3C4"; ctx.beginPath(); ctx.arc(x, y, 32, 0, 7); ctx.fill(); ctx.restore(); drawMail(ctx, x, y, m[3] === 1 ? Math.sin(t * 2.3) * 0.5 : -0.18, wet); }
  });
  const pickMail = (W) => {
    if (step("sq_mail") !== 0 || W.isBlocked()) return; const p = W.player, t = W.time || 0;
    for (const m of MAIL) { if (has("sq_mail", m[0])) continue; const [x, y] = mailAt(m, t); if (Math.abs(p.x - x) > 46 || y < p.y - 118 || y > p.y + 14) continue;
      sfx("pickup"); AU.G.completeSpot(m[0]); const n = MAIL.filter((v) => has("sq_mail", v[0])).length; AU.G.toast("편지를 찾았습니다. (" + n + "/5)", "good");
      if (m[0] === "ml5") SC.when(() => AU.UI.say(who("젖은 편지"), ["편지 가장자리가 젖어 있습니다. 거기에 검은 알갱이가 돋아 있습니다.", L(HERO, "(검은 결정이다. 편지에서 자랐다고?)")]), 200); return; }
  };
  onEnter(ROAD, null, pickMail);
  const house = (id, x, label, lines) => { const sp = { id, img: "ob_none", x, kind: "investigate", verb: "편지 전하기", label, lines }; SC.gate(sp, () => step("sq_mail") === 2); (road.spots = road.spots || []).push(sp); };
  house("mh1", HOUSES[0][1], "옛 망루의 문", ["무너진 망루의 문을 두드리자, 흰 수염의 노인이 문틈으로 손을 내밉니다.", L(who("망루의 노인"), "아들 편지군. 사막으로 일하러 간 지 반년인데, 달마다 꼬박꼬박 와."), "노인이 편지를 펴서 멀리 들었다가, 가까이 당깁니다.", L(who("망루의 노인"), "...글씨가 영 딴사람 같아. 손을 다쳤나."), L(HERO, "(글씨가 달라졌다고?)")]);
  house("mh2", HOUSES[1][1], "바위틈의 작은 문", ["문이 열리고 여자아이가 편지를 두 손으로 받습니다.", L(who("바위틈 집 아이"), "저 글자 아직 못 읽어요. 읽어 주면 안 돼요?"), L(HERO, "\"곧 간다. 문 앞의 내 신발은 치우지 마라.\""), L(who("바위틈 집 아이"), "안 치웠어요! 매일 닦아 놨어요!"), "문 앞에 커다란 신발 한 켤레가 가지런히 놓여 있습니다."]);
  house("mh3", HOUSES[2][1], "뿌리 아래의 집", ["두드려도 대답이 없습니다. 문 앞에 마른 약초 다발이 걸려 있습니다.", L(HERO, "(비어 있나?)"), L(who("문 안의 목소리"), "문틈에 넣어 두시우. 요즘은 밤마다 수레가 지나가서, 낮에도 문을 못 열겠어."), L(HERO, "어떤 수레인데요?"), L(who("문 안의 목소리"), "불을 안 켜고 다니는 수레. 지나가고 나면 길이 젖어 있어.")]);
  sub("sd_courier", "sq_mail", { minLevel: 14, title: "다리 아래 편지 주머니", pre: ["q_v1"], area: ROAD, desc: "무너진 다리 아래에서 다친 배달꾼을 만났습니다. 절벽길에 흩어진 편지를 모아 숨은 집들에 전합니다.",
    objectives: [spots("흩어진 편지 다섯 통 줍기(높이 걸린 것은 뛰어서)", ...MAIL.map((m) => m[0])),
      { kind: "talk", target: "sd_courier", after: true, label: "배달꾼에게 젖은 편지 보여 주기", lines: [
        L(HERO, "편지에 이게 돋아 있었어요."), L(CO, "아, 그거. 이 길바닥이 요즘 그렇소. 밤에 지나가는 수레가 있는데, 뒤따라가 보면 길이 젖어 있거든. 상자에서 물이 새는 거요."),
        L(CO, "떨어진 자리마다 며칠 뒤에 저게 돋았소. 그걸 먹은 멧돼지가 난폭해졌고."), L(HERO, "(누가 일부러 뿌린 게 아니었어. 새고 있었던 거야. 그런데도 아무도 멈추지 않았고.)"),
        L(CO, "두 통은 항구로 가는 거라 내가 들고 가겠소. 세 통은 이 고개의 숨은 집들 거요. 미안하지만, 대신 좀 전해 주시겠소?")] },
      spots("숨은 집 세 곳에 편지 전하기", ...HOUSES.map((h) => h[0]))],
    offer: ["무너진 다리 아래에서 누군가 나뭇가지를 흔들고 있습니다.", L(CO, "여기요, 여기! 부러진 건 내 다리가 아니라 저 다리요. ...아니, 내 다리도 좀 이상하군."), L(HERO, "언제부터 여기 계셨어요?"), L(CO, "어제 저녁. 그런데 나보다 편지가 급해요. 주머니가 터져서 절벽에 다 흩어졌소. 다섯 통이오.")],
    done: ["다 전했소? ...고맙소.", "편지는 늦으면 다른 말이 되거든. '곧 가겠습니다'가 '왔었는데'가 되고."], reward: { exp: 4000, silver: 160, items: [["potion", 4]] } });

  /* ==================== 도시: 메르바 할머니와 꽃 파는 아이의 자리 ==================== */
  const city = AU.MAPS[CITY], JARX = 2700, KIDX = 730, SALT = 1290, ASH = 2440, WELL = 2040, BARREL = 2150, ROPE = 380;
  const before10 = () => !rec("q_v27");
  N("fl_kid", "꽃 파는 아이", "바자르의 아이", "npc_flower_kid", ["말린 꽃 사세요. 향기는 아직 나요!"], { scale: 0.72 });
  { const n0 = getter(city, "npcs"); get(city, "npcs", () => {
    let n = n0.call(city); const put = (id, x) => { if (!n.some((v) => v.id === id)) n = n.concat([{ id, x }]); };
    if (can("sq_jar") || on("sq_jar") || (qs("sq_jar") === "done" && !rec("q_v25"))) put("tm_merva", JARX);
    if (can("sq_flower") || rec("sq_flower")) put("fl_kid", KIDX);
    if (on("sq_viren") || can("sq_viren")) put("es_damon", 2990);
    return n; }); }
  { const p0 = getter(city, "portals"), P = { x: 3080, to: ROOM, toX: 200, label: "길드 지부(안으로)" }; get(city, "portals", () => { const l = p0.call(city); return (on("sq_chair") || step("sq_viren") === 4) && !l.some((v) => v.to === ROOM) ? l.concat([P]) : l; }); }
  AU.idlePhase("fl_kid", [["sq_flower", ["그때는 산 꽃을 놓을 거예요. 약속했어요!", "꽃값으로 엄마 줄 빵을 샀어요."]]]);
  AU.idlePhase("tm_merva", [["sq_jar", ["금이 갔다고 다 버리는 게 아니네요.", "손이 필요할 때 말해요. 이 팔, 아직 쓸 만해요."]]]);

  /* ==================== 물값(6화): 나무테 두르기 ==================== */
  const HP = SC.hoop = { on: false, n: 0, y: 0, spd: 0, good: null };
  HP.open = function (done) {
    if (HP.on) return; const P = SC.panel("hoopfix", "항아리에 테 두르기", 680, 330, "나무테가 항아리를 따라 내려갑니다. 점선 자리에 닿을 때 Space를 누르거나 화면을 누르세요. 세 개를 두르면 금이 벌어지지 않습니다."), c = P.c, SLOT = [232, 172, 112], half = (y) => 62 + 74 * Math.sin(Math.max(0, Math.min(1, (y - 40) / 250)) * Math.PI);
    Object.assign(HP, { on: true, n: 0, y: 34, spd: 86 }); let last = performance.now(), raf = 0, lock = 0, t = 0; HP.good = () => Math.abs(HP.y - SLOT[HP.n]) < 11;
    const end = (ok) => { if (!HP.on) return; HP.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const hoop = (y, col) => { const w = half(y); c.strokeStyle = "#4A2B10"; c.lineWidth = 15; c.beginPath(); c.ellipse(340, y, w + 3, 13, 0, 0, Math.PI); c.stroke(); c.strokeStyle = col; c.lineWidth = 9; c.stroke(); };
    const press = () => { if (!HP.on || lock > t) return; sfx("hit"); if (HP.good()) { HP.y = SLOT[HP.n]; HP.n++; P.say(["", "첫 테가 물립니다. 금이 더 벌어지지 않습니다.", "둘째 테가 물립니다.", "셋째 테까지 단단히 물렸습니다!"][HP.n], true); if (HP.n >= 3) { lock = 1e9; setTimeout(() => end(true), 1000); } else { lock = t + 0.5; HP.y = 34; HP.spd += 24; } } else { P.say(HP.y < SLOT[HP.n] ? "아직 헐겁습니다. 조금 더 내려온 다음에 누르세요." : "지나쳤습니다. 다시 위에서 끼웁니다."); lock = t + 0.4; HP.y = 34; } };
    const kd = (e) => { if (e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    const loop = (now) => { if (!HP.on) return; if (!AU.UI.modal) return end(false); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (lock <= t && HP.n < 3) { HP.y += HP.spd * dt; if (HP.y > 288) HP.y = 34; }
      c.clearRect(0, 0, 680, 330); c.fillStyle = "#C4763F"; c.strokeStyle = "#4A2816"; c.lineWidth = 4; c.beginPath(); c.moveTo(340 - half(40), 40); for (let y = 40; y <= 290; y += 10) c.lineTo(340 - half(y), y); for (let y = 290; y >= 40; y -= 10) c.lineTo(340 + half(y), y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#5A2E16"; c.beginPath(); c.ellipse(340, 40, 62, 13, 0, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = HP.n >= 3 ? "rgba(60,30,14,.45)" : "#3A1C0C"; c.lineWidth = Math.max(1.5, 6 - HP.n * 1.6); c.beginPath(); c.moveTo(372, 52); for (const [x, y] of [[360, 92], [384, 128], [366, 168], [390, 206], [372, 250]]) c.lineTo(x, y); c.stroke();
      SLOT.forEach((y, i) => { if (i < HP.n) hoop(y, "#B07A3E"); else if (i === HP.n) { c.setLineDash([9, 7]); c.strokeStyle = HP.good() ? "#1E8A3E" : "#F3E3BC"; c.lineWidth = HP.good() ? 5 : 3; c.beginPath(); c.ellipse(340, y, half(y) + 3, 13, 0, 0, Math.PI); c.stroke(); c.setLineDash([]); } }); if (HP.n < 3) hoop(HP.y, "#D9A45C");
      raf = requestAnimationFrame(loop); };
    window.addEventListener("keydown", kd, true); P.box.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); }); raf = requestAnimationFrame(loop);
  };
  const citySpot = (o, cond) => { const sp = Object.assign({ img: "ob_none", kind: "investigate" }, o); SC.gate(sp, cond); city.spots.push(sp); };
  citySpot({ id: "jr_hoop", x: BARREL, verb: "빼내기", label: "부서진 나무통", lines: ["골목 어귀에 부서진 나무통이 버려져 있습니다. 판은 삭았지만 테 세 개는 멀쩡합니다.", L(HERO, "(테는 나무보다 오래간다. 아버지가 그러셨지.)"), "나무테 세 개를 빼냈습니다."] }, () => step("sq_jar") === 0);
  citySpot({ id: "jr_rope", x: ROPE, verb: "줍기", label: "버려진 고삐 끈", lines: ["성문 옆 낙타 매는 기둥 아래에 닳은 고삐 끈이 떨어져 있습니다.", "가운데는 닳았지만 양 끝은 아직 질깁니다. 끈을 챙겼습니다."] }, () => step("sq_jar") === 0);
  citySpot({ id: "jr_jar", x: JARX - 95, manual: true, verb: "고치기", label: "금 간 항아리", lines: ["항아리 옆구리에 길게 금이 가 있습니다. 물이 한 방울씩 새고 있습니다."], onDone: () => HP.open(() => AU.G.completeSpot("jr_jar")) }, () => step("sq_jar") === 1);
  addDeco(city, (ctx, W, layer) => {
    if (layer !== "back") return; const jar = (x, y, hoops) => { ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#C4763F"; ctx.strokeStyle = "#4A2816"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, -78); ctx.lineTo(16, -78); ctx.bezierCurveTo(46, -56, 38, -12, 18, 0); ctx.lineTo(-18, 0); ctx.bezierCurveTo(-38, -12, -46, -56, -16, -78); ctx.fill(); ctx.stroke(); if (!hoops) { ctx.beginPath(); ctx.moveTo(8, -72); ctx.lineTo(2, -52); ctx.lineTo(12, -36); ctx.lineTo(4, -16); ctx.stroke(); } else for (const [h, w] of [[-60, 31], [-38, 36], [-16, 28]]) { ctx.strokeStyle = "#4A2B10"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-w, h); ctx.quadraticCurveTo(0, h + 8, w, h); ctx.stroke(); ctx.strokeStyle = "#D9A45C"; ctx.lineWidth = 4; ctx.stroke(); } ctx.restore(); };
    if (on("sq_jar") || can("sq_jar")) jar(JARX - 95, 592, has("sq_jar", "jr_jar")); else if (qs("sq_jar") === "done" && !rec("q_v25")) jar(JARX - 95, 592, true);
    if (step("sq_jar") === 0) { if (!has("sq_jar", "jr_hoop")) { ctx.save(); ctx.translate(BARREL, 592); ctx.rotate(-0.08); ctx.fillStyle = "#7A5230"; ctx.strokeStyle = "#3A2412"; ctx.lineWidth = 3; for (const [x, h] of [[-34, 46], [-20, 62], [-6, 40], [8, 58], [22, 34]]) { ctx.fillRect(x, -h, 13, h); ctx.strokeRect(x, -h, 13, h); } ctx.strokeStyle = "#D9A45C"; ctx.lineWidth = 6; for (const y of [-14, -30]) { ctx.beginPath(); ctx.moveTo(-38, y); ctx.quadraticCurveTo(0, y + 9, 38, y); ctx.stroke(); } ctx.restore(); }
      if (!has("sq_jar", "jr_rope")) { ctx.save(); ctx.translate(ROPE, 590); ctx.strokeStyle = "#4A3018"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.ellipse(0, -8, 24, 8, 0, 0, 5.6); ctx.stroke(); ctx.strokeStyle = "#C9A468"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); } }
    if (step("sq_viren") >= 0 && !has("sq_viren", "vr_pot")) { ctx.save(); ctx.translate(WELL + 150, 592); ctx.fillStyle = "#3A3D44"; ctx.strokeStyle = "#1C1E22"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -52); ctx.lineTo(34, -52); ctx.quadraticCurveTo(36, -14, 0, -12); ctx.quadraticCurveTo(-36, -14, -34, -52); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#5A3515"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-28, -2); ctx.lineTo(28, -8); ctx.moveTo(28, -2); ctx.lineTo(-28, -8); ctx.stroke(); ctx.restore(); }
  });
  sub("tm_merva", "sq_jar", { minLevel: 15, title: "물값", pre: ["q_v5"], when: before10, area: CITY, desc: "물을 길어 파는 메르바 할머니의 항아리에 금이 갔습니다. 나무테와 끈을 구해 고칩니다.",
    objectives: [spots("항아리에 두를 나무테와 끈 구하기", "jr_hoop", "jr_rope"), spots("금 간 항아리에 테 두르기", "jr_jar")],
    offer: ["저리 비켜요, 항아리 떨어져요! ...아이고, 기어이 금이 갔네.", L(HERO, "이 무거운 걸 혼자 나르세요?"), "손자 약값으로 물을 외상으로 썼더니, 갚을 게 자꾸 불어요. 그래서 물값을 갚으려고 물을 길어 팔지. 우습지요?", L(HERO, "(금이 깊지는 않다. 테를 두르면 살릴 수 있다. 나무테 몇 개와 끈이면.)")],
    done: ["새지 않아요! 세상에, 테를 두르니 새것보다 튼튼하네.", "금이 갔다고 다 버리는 게 아니네요. 손이 필요할 때 말해요. 이 팔, 아직 쓸 만해요."], reward: { exp: 4000, silver: 60, items: [["potion", 3]] } });

  /* ==================== 넘어졌던 아이(6화): 말린 꽃 다섯 다발 ==================== */
  AU.ITEMS.dried_flower = { name: "말린 꽃다발", type: "quest", img: "assets/item/dried_flower.webp", desc: "축제 날 신전 앞에 놓으려던 꽃입니다. 다 말랐지만 향기는 아직 납니다." };
  const FL = ["fl1", "fl2", "fl3", "fl4", "fl5"], cold = () => qs("q_v12") === "done" && !rec("q_v24");   // 등을 돌린 거리(7화 끝~9화)
  const GIVE = {
    tm_gate: () => (cold() ? ["...자네한테 받는 게 아니야. 저 애한테 받는 거지. 고맙다고 전하게."] : ["꽃? 성문에 꽂아 두지. 들어오는 사람마다 냄새를 맡고 가겠군."]),
    tm_bread: () => (cold() ? [ST("아주머니가 눈을 맞추지 않고 꽃만 받아 듭니다."), "...애가 무슨 죄야."] : ["아이고, 고와라. 오븐 위에 걸면 빵에서 꽃 냄새가 나겠네."]),
    tm_mason: () => ["우리 집사람이 이런 걸 좋아했지. 마당 우물가에 늘 한 다발 꽂아 두었어."],
    tm_man: () => ["나한테? ...꽃을 받아 본 게 언제인지 모르겠군."], tm_woman: () => ["물통에 꽂아도 되겠네. 어차피 오늘은 비었으니까."], tm_clerk: () => ["상회에는... 아니요, 제가 받을게요. 책상이 좀 삭막해서요."],
    tm_mother: () => ["막내가 만지고 싶어 하네요. ...부서지지 않게, 살살."], tm_youth: () => ["저요? 줄 사람이... 있긴 해요. 고맙습니다."], kalim: () => (qs("q_v24") === "done" ? ["형 줄래요. 아직 햇빛이 눈부시다고 종일 눈을 감고 있거든요."] : ["형이 돌아오면 줄래요. 그때까지 안 부서지겠죠?"]),
    dt_adil: () => ["물장수한테 꽃이라니. ...이거 물 안 줘도 되는 꽃이죠? 다행이다."], d_branch: () => ["빈 의자가 많은 방이오. 하나쯤 꽃이 앉아 있어도 되겠지."],
    es_damon: () => ["석 달 동안 돌 냄새만 맡았는데. ...이거 하나로 다 지워지네."], bk_rashid: () => ["우리 막내한테 갖다줘야겠소. 걷는 상으로."], bk_nadim: () => ["에취! ...미안합니다. 꽃은 좋아하는데 코가 싫어해서."], bk_well: () => ["우물가에 꽃이 피던 시절이 있었네. 향기가 그때 같구먼."], tm_merva: () => ["세상에, 이 나이에 꽃을. 항아리 옆에 두어야겠네."], gd_thief: () => ["저한테 주는 겁니까? ...어머니께 드려도 되지요?"], bk_kid: () => ["꽃잎이 서른둘, 서른셋... 아, 떨어졌다."] };
  const speak = (id, lines) => lines.map((t) => (typeof t === "string" ? L(AU.NPCS[id], t) : t));   // 건네받은 사람의 말. 하는 일은 ST(지문)로 따로 적음
  const given = () => (S_().flags.flower_given || "").split(",").filter(Boolean);
  const giveFlower = (npcId) => {
    if (step("sq_flower") !== 0 || AU.World.mapId !== CITY || !GIVE[npcId]) return null; const l = given(); if (l.includes(npcId)) return null;
    const slot = FL.find((k) => !has("sq_flower", k)); if (!slot) return null; S_().flags.flower_given = l.concat([npcId]).join(","); AU.G.takeItem("dried_flower", 1); AU.G.completeSpot(slot); AU.G.toast("말린 꽃을 전했습니다. (" + (l.length + 1) + "/5)", "good");
    return [ST("말린 꽃다발을 건넵니다.")].concat(speak(npcId, GIVE[npcId]()));
  };
  const helped = () => { const P = S_().prologue || {}; return !!((P.flags || {}).fallen_kid_helped || P.legacy); };
  const FIRST = () => ["바자르 구석에서 어린아이가 말린 꽃다발을 팔고 있습니다. 주인공을 보고 꽃을 떨어뜨립니다."].concat(helped()
    ? [L(KID, "...기억나요. 그날 제 손 잡아 준 사람이죠? 일어날 수 있겠냐고 물어봐 준 사람."), L(HERO, "살아 있었구나. 다리는 괜찮아?"), L(KID, "네! 그때 일어나서 계속 뛰었어요. 엄마랑 같이요. 여기까지요.")]
    : [L(KID, "...그날 지나가는 거 봤어요. 괜찮아요. 다들 뛰고 있었으니까요."), L(HERO, "미안해. 그때 나는..."), L(KID, "아니에요. 다른 아저씨가 일으켜 줬어요. 그러니까 지금 여기 있죠.")],
    [L(KID, "축제 날 신전 앞에 놓으려던 꽃이에요. 다 말랐는데 향기는 아직 나요. 하나도 못 팔았지만."), L(HERO, "다섯 다발만 줘. 내가 이 도시 사람들한테 나눠 줄게.")]);
  sub("fl_kid", "sq_flower", { minLevel: 15, title: "넘어졌던 아이", pre: ["q_v7"], when: before10, area: CITY, desc: "고향의 축제 날 길에 쓰러져 있던 아이를 타마리스에서 다시 만났습니다. 아이의 말린 꽃을 도시 사람 다섯에게 전합니다.",
    objectives: [spots("도시 사람 다섯에게 말을 걸어 말린 꽃 전하기", ...FL)], startItems: [["dried_flower", 5]], done: ["다 나눠 줬어요? 다섯 다발 다요?", "나중에 마을이 다시 생기면요, 그때는 산 꽃을 놓을 거예요. 같이 가요, 약속!", L(HERO, "(그날 신전 앞에 꽃은 놓이지 못했다. ...그래. 언젠가는.)")], setFlags: { flower_promise: true }, reward: { exp: 4000, silver: 50, items: [["potion", 3]] } });
  get(AU.QUESTS.sq_flower, "offer", FIRST);

  /* ==================== 사바의 빈 의자(8화): 다리 길이를 맞춰 바로 세우기 ==================== */
  const CH = SC.chair = { on: false, len: [0, 0, 0, 0], cur: 0, held: false };
  CH.open = function (name, start, done) {
    if (CH.on) return; const P = SC.panel("chairfix", "기우뚱한 의자", 680, 330, "←→로 긴 다리를 고르고 Space를 누르고 있으면 깎입니다(다리를 눌러도 됩니다). 네 다리의 길이가 같아지면 의자가 바로 섭니다. 너무 깎으면 나머지를 그만큼 더 깎아야 합니다."), c = P.c;
    Object.assign(CH, { on: true, len: start.slice(), cur: start.indexOf(Math.max(...start)), held: false }); let last = performance.now(), raf = 0, lock = false, snd = 0; const LX = [210, 300, 390, 480], low = () => Math.min(...CH.len), level = () => Math.max(...CH.len) - low() <= 2.2;
    const end = (ok) => { if (!CH.on) return; CH.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); window.removeEventListener("keyup", ku, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const up = () => { if (!CH.held) return; CH.held = false; if (lock) return; if (level()) { lock = true; P.say("의자가 네 다리로 반듯하게 섭니다. " + name, true); sfx("hit"); setTimeout(() => end(true), 1100); } else { const m = CH.len.indexOf(Math.max(...CH.len)); P.say("아직 기우뚱합니다. " + (m + 1) + "번째 다리가 가장 깁니다."); } };
    const isKey = (e) => e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact);
    const kd = (e) => { const d = e.code === "ArrowRight" ? 1 : e.code === "ArrowLeft" ? -1 : 0; if (d) { if (!CH.held) CH.cur = (CH.cur + d + 4) % 4; } else if (isKey(e)) { if (!lock) CH.held = true; } else return; e.preventDefault(); e.stopPropagation(); }, ku = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); up(); } };
    const loop = (now) => { if (!CH.on) return; if (!AU.UI.modal) return end(false); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (CH.held && !lock) { CH.len[CH.cur] -= 13 * dt; snd += dt; if (snd > 0.22) { snd = 0; sfx("hit"); } }
      const base = low(), tilt = lock ? 0 : ((CH.len[2] + CH.len[3] - CH.len[0] - CH.len[1]) / 2) * 0.004; c.clearRect(0, 0, 680, 330); c.fillStyle = "#B99663"; c.fillRect(0, 296, 680, 34); c.strokeStyle = "#5A3515"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 296); c.lineTo(680, 296); c.stroke();
      c.save(); c.translate(345, 170); c.rotate(-tilt); c.fillStyle = "#A8703A"; for (const x of [-140, 122]) { c.fillRect(x, -140, 18, 132); c.strokeRect(x, -140, 18, 132); } for (const y of [-128, -84]) { c.fillRect(-122, y, 244, 24); c.strokeRect(-122, y, 244, 24); } c.fillStyle = "#C08A4C"; c.fillRect(-170, -12, 340, 26); c.strokeRect(-170, -12, 340, 26); c.restore();
      LX.forEach((x, i) => { const extra = CH.len[i] - base, h = 92 + extra; c.fillStyle = i === CH.cur && !lock ? "#E0A65C" : "#A8703A"; c.strokeStyle = i === CH.cur && !lock ? "#C9541E" : "#5A3515"; c.lineWidth = i === CH.cur && !lock ? 5 : 3; const top = 188 - extra * 0.5; c.fillRect(x - 13, top, 26, h); c.strokeRect(x - 13, top, 26, h); c.fillStyle = "#3A2816"; c.font = "700 16px 'Noto Sans KR', sans-serif"; c.textAlign = "center"; c.fillText(String(i + 1), x, top + 34); c.fillStyle = extra > 2.2 ? "#B8402A" : "#2F7A3E"; c.fillRect(x - 13, 318 - Math.min(20, extra), 26, Math.min(20, extra) + 4); if (CH.held && i === CH.cur) for (let k = 0; k < 4; k++) { const q = (now / 500 + k / 4) % 1; c.strokeStyle = "rgba(208,158,96," + (1 - q) + ")"; c.lineWidth = 3; c.beginPath(); c.arc(x + 22 + q * 26, 270 + k * 6 - q * 16, 6, 0, 4.4); c.stroke(); } });
      raf = requestAnimationFrame(loop); };
    window.addEventListener("keydown", kd, true); window.addEventListener("keyup", ku, true); P.cv.addEventListener("pointerdown", (e) => { e.preventDefault(); const [x] = P.at(e), i = LX.findIndex((v) => Math.abs(v - x) < 45); if (i >= 0 && !lock) { CH.cur = i; CH.held = true; } }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) P.box.addEventListener(ev, up); raf = requestAnimationFrame(loop);
  };
  const room = AU.MAPS[ROOM], CHX = [430, 590, 750], confess = () => qs("q_v26") === "active", inRoom = () => qs("q_v14") === "active", busy = () => confess() || inRoom();
  const CHAIRS = [["ch1", [3, 14, 5, 2], "'미르나. 창가 자리.'", [ST("등받이 뒤에 글씨가 새겨져 있습니다. '미르나. 창가 자리.'"), L(SB, "늘 창밖을 보며 보고서를 썼지. 그래서 보고서에 새 이야기가 많았소.")]], ["ch2", [12, 2, 9, 4], "'옛 지부장 할릴. 졸면 깨울 것.'", [ST("등받이 뒤에 글씨가 새겨져 있습니다. '옛 지부장 할릴. 졸면 깨울 것.'"), L(SB, "내 앞의 지부장이오. 깨우면 늘 안 잤다고 했소.")]],
    ["ch3", [6, 15, 3, 11], "이름 대신 세모가 새겨져 있습니다.", ["셋째 의자에는 이름 대신 귀가 떨어진 세모가 새겨져 있습니다.", L(HERO, "레안드로 씨도 앉았네요."), L(SB, "사흘 묵고 간 사람이 의자에 표시를 남기더군. 다시 와서 앉겠다고. 나는... 그 일을..."), "사바가 말을 멈춥니다."]]];
  CHAIRS.forEach(([id, start, name, lines], i) => { const sp = { id, img: "ob_none", x: CHX[i], kind: "investigate", manual: true, verb: "고치기", label: ["첫째", "둘째", "셋째"][i] + " 의자", lines: [ST("다리 길이가 제각각인 의자입니다. 앉으면 한쪽으로 기웁니다.")], onDone: () => CH.open(name, start, () => AU.UI.say(SB, lines, { end: () => AU.G.completeSpot(id) })) }; SC.gate(sp, () => step("sq_chair") === 0 && !busy()); room.spots.push(sp); });
  const chair = (ctx, x, y, rot, broken) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = "#8A5A2C"; ctx.strokeStyle = "#3E2410"; ctx.lineWidth = 3; ctx.fillRect(-26, -50, 52, 9); ctx.strokeRect(-26, -50, 52, 9); for (const [d, h] of [[-23, 41], [16, broken ? 24 : 41]]) { ctx.fillRect(d, -41, 7, h); ctx.strokeRect(d, -41, 7, h); } for (const d of [-26, 19]) { ctx.fillRect(d, -108, 7, 58); ctx.strokeRect(d, -108, 7, 58); } for (const h of [-102, -80]) { ctx.fillRect(-26, h, 52, 11); ctx.strokeRect(-26, h, 52, 11); } ctx.restore(); };
  addDeco(room, (ctx, W, layer) => {
    if (layer !== "back" || busy()) return; const act = on("sq_chair"), done = qs("sq_chair") === "done"; if (!act && !done) return;
    if (act || done) { chair(ctx, 1130, 588, 0.14, true); chair(ctx, 1175, 590, -0.1, true); chair(ctx, 1150, 536, 1.45, true); }   // 아직 고치지 않은 의자들
    CHAIRS.forEach(([id], i) => chair(ctx, CHX[i], 590, has("sq_chair", id) ? 0 : 0.09, !has("sq_chair", id)));
  });
  { const n0 = getter(room, "npcs"), h0 = getter(room, "hint"); get(room, "npcs", () => (busy() ? n0.call(room) : step("sq_viren") === 4 || (AU.World.mapId === ROOM && SICK.some(([id]) => has("sq_viren", id)) && qs("sq_viren") !== "done") ? SICK.map(([, id, x]) => ({ id, x })) : on("sq_chair") ? [{ id: "room_saba", x: 900 }] : n0.call(room))); get(room, "hint", () => (busy() ? h0.call(room) : step("sq_chair") === 0 ? "부러진 의자 셋을 골라 고쳐 보세요" : qs("sq_chair") === "ready" ? dir(900) + "사바에게 말을 걸어 보세요" : step("sq_viren") === 4 ? "기침하는 사람들에게 약을 나눠 주세요" : h0.call(room))); }
  sub("d_branch", "sq_chair", { minLevel: 16, turnIn: "room_saba", title: "사바의 빈 의자", pre: ["q_v14"], when: () => !rec("q_v26"), area: ROOM, desc: "길드 지부 구석에 다리가 부러진 의자 여덟 개가 쌓여 있습니다. 그 가운데 셋을 골라 고칩니다.",
    objectives: [spots("지부 안의 의자 셋 고치기", "ch1", "ch2", "ch3")],
    offer: ["열린 문 안쪽 구석에, 다리가 부러진 의자 여덟 개가 쌓여 있습니다.", L(HERO, "이 의자들은 왜 이렇게 두셨어요?"), "앉을 사람이 없는 의자는 고치지 않아도 된다고 생각했소.", L(HERO, "원래는 누구 자리였어요?"), "등받이 뒤를 보시오. 이 지부는 자기 의자에 이름을 새기는 것이 규칙이었소."],
    done: ["주전자가 끓는군. 고맙소. 의자가 서 있으니 방이 덜 비어 보이는구려.", L(HERO, "(주전자는 끓고 있지 않았다.)")], reward: { exp: 6000, silver: 80, items: [["potion", 4]] } });
  AU.NPCS.room_saba.quests = (AU.NPCS.room_saba.quests || []).concat(["sq_chair"]);
  { const sp = room.spots.find((s) => s.id === "sb_paper"); if (sp) { const l = sp.lines; get(sp, "lines", () => (qs("sq_chair") === "done" ? ["사바가 고친 의자들 사이에 혼자 서 있습니다. 앞에 놓인 의자의 등받이에는 귀가 떨어진 세모가 새겨져 있습니다. 사바는 손에 접힌 종이를 쥐고 있습니다."].concat(l.slice(1)) : l)); } }

  /* ==================== 우물장이의 약(9화): 결정을 가라앉히는 물 ==================== */
  const SICK = [["sk1", "sk_a", 400], ["sk2", "sk_b", 550], ["sk3", "sk_old", 700], ["sk4", "sk_c", 850], ["sk5", "sk_d", 1000]];
  N("sk_a", "기침하는 일꾼", "일꾼", "npc_mine_a", ["콜록. ...물이 달다는 걸 잊고 있었어."]); N("sk_b", "목이 쉰 일꾼", "일꾼", "npc_mine_b", ["콜록콜록."]); N("sk_old", "늙은 일꾼", "일꾼", "npc_mine_old", ["콜록. 늙으면 기침도 길어져."]); N("sk_c", "말 없는 일꾼", "일꾼", "npc_mine_c", ["..."]); N("sk_d", "손이 떨리는 일꾼", "일꾼", "npc_mine_d", ["콜록. 밤이면 더해요."]);
  const DRINK = { sk_a: ["으, 써. ...어? 가슴이 뚫리네."], sk_b: [ST("일꾼이 그릇을 두 손으로 받아 천천히 마십니다."), "...목소리가, 나와요."], sk_c: [ST("일꾼이 말없이 그릇을 비우고, 고개를 깊이 숙입니다.")], sk_d: ["손이 덜 떨려요. 봐요, 그릇에서 소리가 안 나요."], sk_old: [L(OLD, "쓰구먼. ...아, 숨이 내려가네."), L(OLD, "우물장이한테 전하시오. 쓰다고. 그리고 다 마셨다고.")] };
  const serve = (npcId) => { if (step("sq_viren") !== 4 || AU.World.mapId !== ROOM) return null; const s = SICK.find(([, id]) => id === npcId); if (!s) return null; if (has("sq_viren", s[0])) return null; AU.G.completeSpot(s[0]); return [ST("약을 한 그릇 떠서 건넵니다.")].concat(speak(npcId, DRINK[npcId])); };
  const PT = SC.pot = { on: false, heat: 0, held: false, t: 0 };
  PT.good = () => PT.heat > 0.52 && PT.heat < 0.76;
  PT.open = function (done) {
    if (PT.on) return; const P = SC.panel("potfix", "약 끓이기", 680, 330, "Space를 누르고 있으면 불이 세집니다. 바늘을 초록 칸에 오래 머물게 하세요. 넘치기 전에 손을 떼면 불이 약해집니다."), c = P.c, SAY = ["맑은 우물물이 데워집니다.", "소금 한 줌을 넣습니다. 물이 잠깐 잠잠해집니다.", "가시풀 뿌리를 넣습니다. 쓴 냄새가 올라옵니다.", "식힌 재를 넣고 천천히 젓습니다."];
    Object.assign(PT, { on: true, heat: 0.1, held: false, t: 0 }); let last = performance.now(), raf = 0, lock = false, st = -1, T = 0;
    const end = (ok) => { if (!PT.on) return; PT.on = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", kd, true); window.removeEventListener("keyup", ku, true); P.box.remove(); AU.UI.modal = false; if (ok) done(); };
    const isKey = (e) => e.code === "Space" || e.code === "Enter" || (AU.Input.bindings && e.code === AU.Input.bindings.interact), kd = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); PT.held = true; } }, ku = (e) => { if (isKey(e)) { e.preventDefault(); e.stopPropagation(); PT.held = false; } };
    const loop = (now) => { if (!PT.on) return; if (!AU.UI.modal) return end(false); const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; if (!lock) { PT.heat = Math.max(0.05, Math.min(1, PT.heat + (PT.held ? 0.34 : -0.2) * dt)); if (PT.good()) PT.t += dt; if (PT.heat >= 0.99) { PT.heat = 0.35; PT.t = Math.max(0, PT.t - 1.5); PT.held = false; P.say("확 끓어 넘칩니다! 불을 줄이고 다시 데웁니다."); } const k = Math.min(3, Math.floor(PT.t / 1.6)); if (k !== st) { st = k; P.say(SAY[k], true); } if (PT.t >= 6.4) { lock = true; P.say("검은 기운이 가라앉고, 물이 옅은 초록으로 맑아집니다.", true); setTimeout(() => end(true), 1200); } }
      c.clearRect(0, 0, 680, 330); const f = 0.4 + PT.heat; for (let i = 0; i < 7; i++) { const x = 190 + i * 24, h = (26 + 22 * Math.sin(T * 7 + i * 1.7)) * f + 14; c.fillStyle = i % 2 ? "#F2A03C" : "#E0662A"; c.beginPath(); c.moveTo(x - 13, 304); c.quadraticCurveTo(x - 6, 304 - h * 0.6, x, 304 - h); c.quadraticCurveTo(x + 6, 304 - h * 0.6, x + 13, 304); c.fill(); }
      c.fillStyle = "#3A3D44"; c.strokeStyle = "#1C1E22"; c.lineWidth = 5; c.beginPath(); c.moveTo(150, 120); c.lineTo(370, 120); c.quadraticCurveTo(378, 250, 260, 256); c.quadraticCurveTo(142, 250, 150, 120); c.fill(); c.stroke(); const q = Math.min(1, PT.t / 6.4); c.fillStyle = "rgb(" + Math.round(70 + 60 * q) + "," + Math.round(120 + 78 * q) + "," + Math.round(150 - 20 * q) + ")"; c.beginPath(); c.ellipse(260, 120, 106, 20, 0, 0, 7); c.fill(); c.stroke(); for (let i = 0; i < 6; i++) { const b = (T * (0.6 + PT.heat) + i / 6) % 1; c.fillStyle = "rgba(255,255,255," + 0.5 * (1 - b) * PT.heat + ")"; c.beginPath(); c.arc(190 + i * 28, 118 - b * 60, 6 + b * 12, 0, 7); c.fill(); }
      c.fillStyle = "#CDB487"; c.fillRect(480, 40, 34, 250); c.fillStyle = "#6FB87A"; c.fillRect(480, 40 + 250 * (1 - 0.76), 34, 250 * 0.24); c.fillStyle = "#D8775A"; c.fillRect(480, 40, 34, 250 * 0.08); c.strokeStyle = "#5A3515"; c.lineWidth = 3; c.strokeRect(480, 40, 34, 250); c.fillStyle = "#3A2816"; c.fillRect(470, 40 + 250 * (1 - PT.heat) - 4, 54, 8); c.strokeStyle = "#CDB487"; c.lineWidth = 14; c.beginPath(); c.arc(600, 165, 44, 0, 7); c.stroke(); c.strokeStyle = "#2F7A3E"; c.beginPath(); c.arc(600, 165, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); c.stroke();
      raf = requestAnimationFrame(loop); };
    window.addEventListener("keydown", kd, true); window.addEventListener("keyup", ku, true); P.box.addEventListener("pointerdown", (e) => { e.preventDefault(); PT.held = true; }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) P.box.addEventListener(ev, () => { PT.held = false; }); raf = requestAnimationFrame(loop);
  };
  citySpot({ id: "vr_salt", x: SALT, verb: "얻기", label: "바자르의 소금 자루", lines: ["소금 장수가 은화를 내미는 손을 밀어냅니다.", L(who("소금 장수"), "우물에서 올라온 사람들 줄 거면 그냥 가져가요. 우리 사촌도 거기 있었수.")] }, () => step("sq_viren") === 0);
  citySpot({ id: "vr_ash", x: ASH, verb: "퍼 담기", label: "식은 화덕의 재", lines: ["빵집 화덕 앞에 식은 재가 한 통 쌓여 있습니다.", "문 안에서 아주머니가 이쪽을 보더니, 아무 말 없이 고운 체 하나를 문턱에 내려놓습니다."] }, () => step("sq_viren") === 2);
  citySpot({ id: "vr_pot", x: WELL + 150, manual: true, verb: "끓이기", label: "우물가의 냄비", lines: ["새로 솟은 우물물을 냄비에 가득 담습니다. 바닥의 긁힌 자국까지 보일 만큼 맑습니다."], onDone: () => PT.open(() => AU.G.completeSpot("vr_pot")) }, () => step("sq_viren") === 3);
  const dune = AU.MAPS[DUNE], THORN = 4700; { const sp = { id: "vr_root", img: "ob_none", x: THORN, kind: "investigate", verb: "캐기", label: "가시풀 덤불", lines: ["모래바람을 등진 바위 밑에 가시풀이 자라 있습니다.", "손을 찔리지 않게 흙부터 파냅니다. 희고 굵은 뿌리가 나옵니다."] }; SC.gate(sp, () => step("sq_viren") === 1); (dune.spots = dune.spots || []).push(sp); }
  addDeco(dune, (ctx, W, layer) => { if (layer !== "back" || step("sq_viren") !== 1) return; ctx.save(); ctx.translate(THORN, 592); ctx.lineCap = "round"; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.2, l = 46 + (i % 3) * 14; ctx.strokeStyle = "#3E4A22"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.7, Math.cos(a) * l, Math.sin(a) * l); ctx.stroke(); ctx.strokeStyle = "#8FA052"; ctx.lineWidth = 3.5; ctx.stroke(); } ctx.restore(); });
  { const h0 = getter(dune, "hint"); get(dune, "hint", () => (step("sq_viren") === 1 ? dir(THORN) + "바위 밑의 가시풀 덤불을 찾으세요" : h0.call(dune))); }
  sub("es_damon", "sq_viren", { minLevel: 19, title: "우물장이의 약", pre: ["q_v24"], area: CITY, desc: "우물장이가 우물 파는 집마다 있던 기침약을 일러 줍니다. 재료를 모아 새로 솟은 우물물로 약을 끓입니다.",
    objectives: [spots("바자르에서 소금 한 줌 얻기", "vr_salt"), spots("성문 밖 대상로에서 가시풀 뿌리 캐기", "vr_root"), spots("빵집 화덕에서 식힌 재 얻기", "vr_ash"), spots("바자르 우물가에서 약 끓이기", "vr_pot"), spots("길드 지부 안의 기침하는 일꾼 다섯에게 약 나눠 주기", ...SICK.map((s) => s[0]))],
    offer: ["함께 올라온 사람들이 밤새 기침을 해. 아래에서 검은 가루를 너무 마셨어.", L(WELLMAN, "우물 파는 사람은 흙먼지를 많이 마시지. 그래서 집집마다 기침약이 있었네."), L(WELLMAN, "소금 한 줌, 가시풀 뿌리, 식힌 재. 꼭 맑은 물로 끓이게. 쉰 해 전에 배운 거라 손이 기억해."), L(HERO, "왜 아래에서는 못 만드셨어요?"), L(WELLMAN, "거기는 맑은 물이 없었거든. 이제는 있지.")],
    done: ["다들 숨소리가 달라졌어.", L(WELLMAN, "맛은 없어도 듣는 약이야. 북쪽 숲의 이끼를 넣으면 더 잘 듣는데, 나는 이제 그렇게 멀리 못 가네."), L(HERO, "북쪽에 가게 되면 구해 올게요."), L(WELLMAN, "그러게. 서두르지는 말고.")], setFlags: { viren_letter: true }, reward: { exp: 8000, silver: 100, items: [["potion", 5]] } });
  { const h0 = getter(city, "hint"); get(city, "hint", () => { const h = h0.call(city); if (h) return h; const v = step("sq_viren"); if (step("sq_jar") === 0) return dir(has("sq_jar", "jr_hoop") ? ROPE : BARREL) + (has("sq_jar", "jr_hoop") ? "성문 옆에서 끈을 찾아보세요" : "골목 어귀의 부서진 나무통을 살펴보세요"); if (step("sq_jar") === 1 || qs("sq_jar") === "ready") return dir(JARX) + "메르바 할머니에게 돌아가세요"; if (step("sq_flower") === 0) return "도시 사람들에게 말을 걸어 꽃을 전하세요"; if (on("sq_chair")) return dir(3080) + "길드 지부 안으로 들어가세요"; if (v >= 0) return [dir(SALT) + "바자르의 소금 자루로 가세요", "◀ 성문 밖 대상로로 나가세요", dir(ASH) + "빵집 화덕으로 가세요", dir(WELL + 150) + "바자르 우물가의 냄비로 가세요", dir(3080) + "길드 지부 안으로 들어가세요"][v]; return h; }); }

  /* 말을 걸었을 때 꽃·약을 먼저 건넴(메인의 말 걸기 목표가 있으면 그쪽이 먼저) */
  const hook = () => { if (!AU.G || !AU.G.onTalk) return setTimeout(hook, 100); const t0 = AU.G.onTalk; AU.G.onTalk = function (id) { const said = t0.call(this, id); return said && said.length ? said : giveFlower(id) || serve(id) || said; }; }; hook();
  { let told = false; onEnter(CITY, () => { if (!told && can("sq_chair") && qs("q_v15") === "active") { told = true; setTimeout(() => AU.G.toast("길드 지부의 사바가 부릅니다. (곁의 이야기)", "info"), 1500); } }); }
})();
