/* 프롤로그 장면 6개의 구성(맵 연출·개체·상호작용·컷신 순서). 대사·자막 문장은 data.js의 AU.PRO_TEXT(요청서 원문)만 사용합니다.
   장면 규칙: 시작할 때 체크포인트 저장 → 조작·컷신 진행 → 종료 조건을 만족하면 P.advance()로 다음 장면. 건너뛰기를 해도 set/give/이동은 모두 실행됩니다. */
window.AU = window.AU || {};
(function () {
  const W = 1280, H = 720, G = 590, LAY = AU.PRO_LAY, A = AU.PArt, T = AU.PRO_TEXT, OBJ = AU.PRO_OBJ, SP = AU.PRO_SPEAKERS;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const D = AU.PRO_DRAW = {};
  const SC = AU.PRO_SCENES = {};

  /* ---------- 공통 도우미 ---------- */
  function npc(P, id, speaker, sprite, x, h, extra) { const e = Object.assign({ id, x, sprite, h, name: SP[speaker].name, faceP: true }, extra || {}); if (e.idle && e.wander == null && !e.working) e.wander = 1; return P.addEnt(e); }   // 서 있는 주민(idle 시트)은 제자리 근처를 천천히 배회
  const RAIDER_WP = ["raider_actions", "raider_axe", "raider_spear", "raider_mace"]; let raiderN = 1;   // 습격자마다 다른 무기(검·도끼·창·철퇴). 간부("off")는 늘 검
  function raider(P, id, x, y, s, dir, min, max) { // 습격자: 걸음 주기(발이 닿는 박자)에 맞춘 상하 흔들림, 개체마다 속도·쉬는 간격이 달라 군중처럼 어긋남
    const sp = 22 + Math.random() * 12, ph = Math.random() * 6;
    return P.addEnt({ id, x, y, s, face: dir, min, max, range: 0, layer: "mid", wk: id === "off" ? RAIDER_WP[0] : RAIDER_WP[(raiderN++) % RAIDER_WP.length], sp, ph, rest: 2 + Math.random() * 4, pause: 0, step: 0,
      update(e, dt) {
        if (e.min == null) return;
        if (e.pause > 0) { e.pause -= dt; if (e.pause <= 0) e.rest = 3 + Math.random() * 5; return; }
        e.rest -= dt; if (e.rest <= 0) { e.pause = 0.9 + Math.random() * 1.4; return; }                    // 가끔 멈춰 서서 주변을 살핌
        const v = e.sp * (0.85 + 0.15 * Math.sin(P.time * 0.7 + e.ph)); e.x += e.face * v * dt; e.step += v * dt;
        if (e.x > e.max) { e.face = -1; e.pause = 0.6; } if (e.x < e.min) { e.face = 1; e.pause = 0.6; } },
      draw(ctx, e, P) {
        const moving = e.pause <= 0, cyc = (e.step / 46) % 1, fr = !moving ? "stand" : cyc < 0.25 ? "walk1" : cyc < 0.5 ? "stand" : cyc < 0.75 ? "walk2" : "stand";
        const bob = moving ? Math.abs(Math.sin(cyc * Math.PI * 2)) * 3.2 : Math.sin(P.time * 1.6 + e.ph) * 1.1, sway = moving ? Math.sin(cyc * Math.PI * 2) * 0.018 : 0;
        ctx.save(); ctx.globalAlpha = e.alpha == null ? (A.has("pc_raider_actions") ? 1 : 0.78) : e.alpha; ctx.translate(e.x, e.y - bob); ctx.rotate(sway * e.face + (e.tilt || 0) * e.face); ctx.translate(-e.x, -e.y);
        const wsh = moving && (e.id === "off" ? (!e.pose || e.pose === "ready") && "pc_raider_officer_walk" : "pc_" + e.wk + "_walk"), WF = ["walk1", "pass1", "walk2", "pass2"];   // 4프레임 걷기 시트가 있으면 사용(간부는 검 동작 자세가 아닐 때만)
        if (wsh && A.has(wsh)) A.spr(ctx, wsh, WF[Math.floor(e.step / 18) % 4], e.x, e.y, e.face, e.s / 0.5);
        else if (e.pose && A.has("pc_raider_officer")) A.spr(ctx, "pc_raider_officer", e.pose, e.x, e.y, -e.face, e.s / 0.5);   // 간부의 검 동작(준비·치켜듦·내리침)
        else if (!A.spr(ctx, "pc_" + (A.has("pc_" + e.wk) ? e.wk : "raider_actions"), fr, e.x, e.y, e.face, e.s / 0.5)) A.raider(ctx, e.x, e.y, e.s, P.time, e.face); ctx.restore();
        } });
  }
  /* 간부 망토: 초상화(찢어진 짙은 망토, 붉은 안감)와 같은 모습을 몸 뒤에 그려 일반 병사와 구분. 걷거나 움직이면 펄럭임 */
  const SHEETS = "abcdefghijklm".split("").filter(() => true); // 주민 동작 시트(a~c 1차, d~m NPC 다양화). 없는 시트는 runner/crowd 에서 건너뜀
  const pickSheet = () => { const ok = SHEETS.filter((c) => A.has("pc_villager_" + c + "_actions")); return ok.length ? ok[(Math.random() * ok.length) | 0] : "a"; };
  // 도망치는 주민 실루엣(배경 연출용, 충돌 없음)
  function runner(P, x, dir, speed) {
    const C = ["#8C6A52", "#6E7F8C", "#A5775A", "#7C8A66", "#9A6F7A", "#C0A06C"], col = C[(Math.random() * C.length) | 0], s = rnd(0.8, 1.05), sheet = "pc_villager_" + pickSheet() + "_actions";
    return P.addEnt({ id: "run" + Math.random(), x, dir, speed, s, col, sheet, ph: Math.random() * 6, range: 0, layer: "mid", runner: true,
      update(e, dt, P) { e.x += e.dir * e.speed * dt; if (e.x < -200 || e.x > AU.World.map.width + 200) P.ents = P.ents.filter((q) => q !== e); },
      draw(ctx, e, P) { const t = P.time * 11 + e.ph;
        if (A.spr(ctx, e.sheet, Math.floor(t / 2) % 2 ? "run1" : "run2", e.x, G - Math.abs(Math.sin(t)) * 3, e.dir, e.s * 0.95)) return;
        const sw = Math.sin(t) * 12; ctx.save(); ctx.translate(e.x, G - Math.abs(Math.sin(t)) * 4); ctx.scale(e.dir * e.s, e.s); ctx.fillStyle = e.col; ctx.strokeStyle = e.col; ctx.lineCap = "round"; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(-4, -50); ctx.lineTo(-4 - sw, -4); ctx.moveTo(4, -50); ctx.lineTo(4 + sw, -4); ctx.stroke(); A.rrect(ctx, -15, -108, 30, 62, 11); ctx.fill();
        ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-12, -96); ctx.lineTo(-24, -122 + sw); ctx.moveTo(12, -96); ctx.lineTo(24, -118 - sw); ctx.stroke(); ctx.fillStyle = "#E8C4A0"; ctx.beginPath(); ctx.arc(2, -122, 14, 0, 7); ctx.fill(); ctx.fillStyle = "#4b392c"; ctx.beginPath(); ctx.arc(0, -126, 14, Math.PI, 0); ctx.fill(); ctx.restore(); } });
  }
  // 주기적으로 도망치는 주민을 만들어 내는 보이지 않는 개체
  function runnerSpawner(P, every) {
    let acc = 0; P.addEnt({ id: "spawner", x: 0, range: 0, hidden: false, draw() {}, update(e, dt, P) { acc += dt; if (acc < every) return; acc = 0; if (P.ents.filter((q) => q.runner).length >= 5) return; const cx = AU.World.camX, dir = Math.random() < 0.5 ? 1 : -1; runner(P, dir > 0 ? cx - 90 : cx + W + 90, dir, rnd(150, 210)); } });
  }
  function flames(P, list) { P.v.flames = list; }
  function drawFlames(ctx, P) { if (A.has("pb_road_atk")) return; /* 정식 배경에 불길이 그려져 있음 */ for (const f of P.v.flames || []) A.flame(ctx, f.x, f.y, f.s, P.time + f.x * 0.01, f.dark !== false); }
  function fireEmitters(P, w, y0, y1, dens) {
    P.emitter({ kind: "ember", x0: 0, x1: w, y0: y0, y1: y1, rate: 16 * (dens || 1) }); P.emitter({ kind: "smoke", x0: 0, x1: w, y0: y0 + 80, y1: y1, rate: 3.2 * (dens || 1) });
  }
  async function go(P, mapId, x, setup, color) { // 장면 안에서 맵 이동(페이드)
    P.frozen = true; await P.fade(1, 0.5, color); P.room(mapId, x, setup); P.fadeS.a = 1; P.frozen = false; await P.cutscene(async () => { await P.fade(0, 0.7); }); 
  }
  const live = (P, g) => P.gen === g;

  /* ============================================================
     맵별 그리기 (back: 배경 바로 위 / mid: 인물 뒤·개체 / front: 인물 앞)
     ============================================================ */
  const artSpr = (art, fb) => (A.has(art) ? art : fb);
  /* 서 있는 NPC: 대기 자세 시트(villager_?_idle, 2프레임을 천천히 교대)가 있으면 그것, 없으면 환호2 자세(이전 방식). 반환값은 npc()의 sprite·h·extra 조각 */
  const standing = (k, fb) => {
    const key = "pc_villager_" + k + "_idle", m = AU.PRO_ART && AU.PRO_ART.ch && AU.PRO_ART.ch["villager_" + k + "_idle"];
    if (A.has(key) && m) return { sprite: key, h: Math.round(m.ch * 0.5), extra: { idle: true } };
    const act = "pc_villager_" + k + "_actions"; return { sprite: artSpr(act, fb), h: 150, extra: { frame: A.sprFrame(act, "cheer2") } };
  };  // 정식 그림이 있으면 그것, 없으면 이전 시제품 그림
  function drawCrowd(ctx, P) { // 축제 군중(정식 주민 시트): 가까운 곳에 NPC가 있어 피해서 배치, 깊이감을 위해 살짝 작고 위에 선다
    const L = LAY.plaza, c = P.v.cheer == null ? 0.12 : P.v.cheer, xs = [90, 200, 500, 760, 870, 960, 1200, 1300, 1400, 1500, 1580, 1830, 1940, 2050], sh = ["f", "d", "h", "a", "j", "a", "b", "i", "e", "m", "c", "g", "k", "l"].map((k, i) => (A.has("pc_villager_" + k + "_actions") ? k : "abc"[i % 3]));
    xs.forEach((x, i) => { const bob = Math.abs(Math.sin(P.time * (3 + c * 5) + i * 1.7)) * (2 + c * 9), bx = x + (i % 2 ? 6 : -6), face = i % 3 === 0 ? -1 : 1, wk = "pc_villager_" + sh[i] + "_walk";
      // 환호가 한창일 때(c>0.45)가 아니면 가끔 이웃 사이 빈 곳으로 천천히 몇 걸음 걸었다 돌아옴(걷기 시트가 있는 주민만)
      if (c <= 0.45 && A.has(wk)) { const gap = Math.min(xs[i] - (xs[i - 1] == null ? xs[i] - 200 : xs[i - 1]), (xs[i + 1] == null ? xs[i] + 200 : xs[i + 1]) - xs[i]), dist = Math.max(24, Math.min(80, gap / 2 - 14)), T = 12 + (i * 1.3) % 7, Wk = 2.4, t = P.time + i * 2.3, k = Math.floor(t / T), u = (t % T) / Wk, e = u >= 1 ? 1 : u * u * (3 - 2 * u), sgn = i % 2 ? -1 : 1, out = k % 2 === 0;
        const off = sgn * dist * (out ? e : 1 - e);   // 짝수 번째 주기엔 나갔다가, 홀수 번째엔 제자리로 돌아옴(위치가 끊기지 않음)
        if (u < 1) { const m = AU.PRO_ART.ch["villager_" + sh[i] + "_actions"], fr = ["walk1", "pass1", "walk2", "pass2"][Math.floor(u * Wk * 3.6) % 4]; A.spr(ctx, wk, fr, bx + off, 566, out ? sgn : -sgn, 0.86); return; }
        A.spr(ctx, "pc_villager_" + sh[i] + "_actions", "cheer2", bx + off, 566 - bob, out ? sgn : -sgn, 0.86); return; }
      A.spr(ctx, "pc_villager_" + sh[i] + "_actions", c > 0.45 ? "cheer1" : "cheer2", bx, 566 - bob, face, 0.86); });
  }
  D.pro_temple = { // BG-01 신전 건축 현장 / 완공 상태
    back(ctx, P) { const v = P.v, L = LAY.temple, fa = v.scaff == null ? 1 : v.scaff;
      if (A.has("po_temple_frame")) { if (v.done) A.temple(ctx, L.tx, L.tBase, L.tW, 0, { state: "done", glow: v.glow || 0 }); A.temple(ctx, L.tx, L.tBase, L.tW, 0, { state: "frame", alpha: v.done ? fa : 1 }); }
      else { A.temple(ctx, 1560, 556, 640, 400, { state: v.done ? "done" : "frame", t: P.time, glow: v.glow || 0, joint: v.jointIn ? 1 : 0, gapX: 1560 + 640 * 0.12 }); A.scaffold(ctx, 1240, 556, 640, 330, fa); } },
    mid(ctx, P) { if (P.v.fly && P.v.fly.t < 1) { const f = P.v.fly, J = LAY.temple.joint, x = f.x0 + (J - f.x0) * f.t, y = f.y0 + ((A.has("po_joint_frame") ? 494 : 478) - f.y0) * f.t - Math.sin(f.t * Math.PI) * 90; A.plank(ctx, x, y, 90, -0.3 + f.t * 0.3); } },
    front(ctx, P) { /* 입자는 엔진이 그림 */ }
  };
  D.pro_road = {
    back(ctx, P) { if (A.has("pb_road")) return; const atk = P.variant === "attack", t = P.time; for (const [a, b, y, s] of [[420, 1020, 130, 70], [1020, 1650, 150, 80], [1650, 2300, 135, 70]]) A.pennants(ctx, a, b, y, s, t, { burn: atk, seed: a }); },
    mid(ctx, P) { const atk = P.variant === "attack"; if (atk) { for (const o of LAY.road.obst) A.obstacle(ctx, o, "beam", P.time); drawFlames(ctx, P); } }
  };
  D.pro_plaza = {
    back(ctx, P) {
      const atk = P.variant === "attack", t = P.time, v = P.v, L = LAY.plaza;
      if (A.has("po_temple_done")) { A.temple(ctx, L.tx, L.tBase, L.tW, 0, { state: atk ? "burn" : "done", glow: atk ? 0 : 0.5 + 0.12 * Math.sin(t * 1.2) }); if (!atk) drawCrowd(ctx, P); return; }
      A.temple(ctx, 1245, 455, 430, 300, { state: atk ? "burn" : "done", t, glow: atk ? 0 : 0.55 + 0.15 * Math.sin(t * 1.2), alpha: 0.97 });
      if (atk) { for (const [x, y, s] of [[1130, 250, 1.4], [1250, 215, 1.7], [1350, 270, 1.2], [1180, 380, 1.0], [1330, 400, 1.0]]) A.flame(ctx, x, y, s, t + x * 0.01, true); }
      else A.crowd(ctx, 100, 2400, 548, t, 5, 30, { cheer: v.cheer == null ? 0.12 : v.cheer });
      for (const [a, b, y, s] of [[40, 700, 120, 60], [700, 1500, 100, 50], [1500, 2440, 120, 60]]) A.pennants(ctx, a, b, y, s, t, { burn: atk, seed: a + 3 });
    },
    mid(ctx, P) { if (P.variant === "attack") { for (const o of LAY.plaza.obst) A.obstacle(ctx, o, "beam", P.time); drawFlames(ctx, P); } }
  };
  // 집 안(습격 상태): 배경 그림은 아늑한 실내라서, 불꽃·연기·그을린 잔해·열기를 코드로 겹쳐 '불타는 집'으로 보이게 함(2차 효과 그림)
  const HOUSE_FIRE = [[150, 238, 120, 0], [196, 222, 86, 8], [352, 270, 70, 1], [520, 168, 62, 9], [760, 156, 64, 10], [968, 246, 110, 2], [1030, 226, 78, 11], [1148, 300, 150, 3], [1010, 396, 80, 4], [1200, 400, 90, 12]];   // 서까래·창가·기둥 위쪽
  const HOUSE_FLOOR = [[1136, 590, 185, 6], [1214, 590, 130, 14], [1010, 590, 92, 7]];                                       // 바닥 불: 오른쪽 끝에만 남김(아버지 860 근처와, 집을 나가는 왼쪽 길목 x≈100~330은 불이 지나가는 길을 막지 않도록 비움)
  D.pro_house = {
    back(ctx, P) {
      if (!A.has("fx_fire")) return;
      const g = ctx.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, "rgba(18,10,8,.78)"); g.addColorStop(0.6, "rgba(18,10,8,.38)"); g.addColorStop(1, "rgba(18,10,8,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 360);   // 천장 쪽 검은 연기
      for (const [x, y, h, s] of HOUSE_FIRE) A.fire(ctx, x, y, h, P.time, s);
    },
    mid(ctx, P) {
      if (!A.has("fx_fire")) { drawFlames(ctx, P); return; }
      if (A.has("po_obst_burnt_beams")) { A.obstacle(ctx, { x: 520, y: 561, w: 108, h: 29 }, "beam", P.time); A.obstacle(ctx, { x: 1060, y: 563, w: 96, h: 27 }, "beam", P.time); }   // 떨어진 그을린 들보
      for (const [x, y, h, s] of HOUSE_FLOOR) A.fire(ctx, x, y, h, P.time, s);
    },
    front(ctx, P) {
      if (!A.has("fx_fire")) return;
      for (let i = 0; i < 9; i++) { const age = ((P.time * 0.1 + i / 9) % 1); A.smoke(ctx, 90 + i * 135 + Math.sin(i * 2.3) * 40, 400 + (i % 2) * 50, 230, age, 0.85, i); }   // 천장 아래로 퍼지는 연기
      const k = 0.5 + 0.5 * Math.sin(P.time * 7.3) * Math.sin(P.time * 3.1 + 1); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.05 + 0.05 * k; ctx.fillStyle = "#ff6a2a"; ctx.fillRect(0, 0, W, H); ctx.restore();   // 열기로 일렁이는 붉은 빛
    }
  };
  D.pro_escape = {
    mid(ctx, P) { const m = AU.World.map, kinds = [null, "rock", "log", "log", "rock"]; m.platforms.forEach((pl, i) => { if (i > 0 && pl.h) A.obstacle(ctx, pl, kinds[i] || "rock", P.time); }); }
  };
  D.pro_hill = {
    back(ctx, P) {
      const v = P.v, r = v.reveal == null ? 1 : v.reveal; A.city(ctx, 380, 900, 430, P.time, r * 0.6);
      for (let i = 0; i < 4; i++) A.gull(ctx, 500 + ((P.time * 40 + i * 330) % 1100), 120 + i * 38 + Math.sin(P.time + i) * 12, 1 - i * 0.12, P.time + i);
    }
  };

  /* ============================================================
     SCENE 00 — 아침의 아르케아 (시작 글 카드 → 마을길 → 기념비)  /  SCENE 01B — 해 질 녘의 마을길(축제 깃발)
     그림: 배경은 기존 마을길(평화), 주민은 기존 주민 시트. 기념비·깃대는 코드 도형(정식 그림이 오면 교체)
     ============================================================ */
  function arrowMark(ctx, P, x, by) { if (P.locked()) return; const y = by + Math.sin(P.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 11, y - 12); ctx.lineTo(x + 11, y - 12); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  function drawStele(ctx, x, y) { // 빛의 승리 기념비: 돌비석 + 태양 문양 + 새긴 글줄
    if (A.has("po_monument")) { A.pic(ctx, "po_monument", x, y + 8, 210, 1); return; }   // 정식 그림(없으면 아래 코드 도형)
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = "round"; ctx.strokeStyle = "#5b4126"; ctx.lineWidth = 3;
    ctx.fillStyle = "rgba(60,40,20,.26)"; ctx.beginPath(); ctx.ellipse(0, 3, 70, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#b4a68e"; A.rrect(ctx, -58, -28, 116, 28, 6); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(-44, -196, 44, -28); g.addColorStop(0, "#e6dcc6"); g.addColorStop(1, "#b0a189");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-44, -28); ctx.lineTo(-44, -150); ctx.quadraticCurveTo(-44, -196, 0, -198); ctx.quadraticCurveTo(44, -196, 44, -150); ctx.lineTo(44, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(91,65,38,.28)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -58); ctx.lineTo(-26, -120); ctx.moveTo(24, -70); ctx.lineTo(30, -40); ctx.stroke();   // 돌결
    ctx.fillStyle = "#E3B24A"; ctx.strokeStyle = "#8a5f1f"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -150, 14, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.moveTo(Math.cos(a) * 19, -150 + Math.sin(a) * 19); ctx.lineTo(Math.cos(a) * 27, -150 + Math.sin(a) * 27); } ctx.stroke();
    ctx.strokeStyle = "rgba(91,65,38,.5)"; ctx.lineWidth = 3; ctx.lineCap = "round"; for (const [yy, w] of [[-112, 54], [-96, 62], [-80, 48], [-64, 58]]) { ctx.beginPath(); ctx.moveTo(-w / 2, yy); ctx.lineTo(w / 2, yy); ctx.stroke(); }
    ctx.restore();
  }
  function setupMorning(P) {
    const R = LAY.road, M = R.m; P.variant = "peace"; P.tint = { color: "#EAF1FF", a: 0.07 }; P.vig = 0.15;
    P.limits = { max: M.limit, msg: "길 끝의 기념비를 먼저 읽어 보세요." };
    const chat = (id, spk, sprite, x, h, label, key, extra) => npc(P, id, spk, sprite, x, h, Object.assign({ range: 100, interact: { label, fn: () => P.cutscene(async () => { await P.say(T[key]); if (key === "s0_baker") P.setFlag("met_baker_morning"); }) } }, extra || {}));
    chat("child", "child", artSpr("pc_festival_child", "villager_b"), M.child, 118, "대화: 야니스", "s0_child");
    { const s = standing("b", "baker"); chat("baker", "vendor", s.sprite, M.baker, s.h, "대화: 소피아", "s0_baker", s.extra); }
    { const s = standing("c", "smith"); chat("elder", "elder", s.sprite, M.elder, s.h, "대화: 마노스", "s0_elder", s.extra); }
    { const s = standing("d", "smith"); chat("farmer", "farmer", s.sprite, M.farmer, s.h, "대화: 스타브로스", "s0_farmer", s.extra); }
    { const s = standing("j", "villager_a"); chat("priest", "priest", s.sprite, M.priest, s.h, "대화: 신관", "s0_priest", s.extra); }
    const stele = P.addEnt({ id: "stele", x: M.stele, range: 110, layer: "mid", mark: true, interact: { label: "기념비 읽기", fn: async () => {
      await P.cutscene(async () => { await P.say(T.s0_stele); }); if (P.flag("stele_read")) return;
      P.setFlag("stele_read"); stele.mark = false; P.limits = null; P.obj(OBJ.s0_exit);
      P.trigger({ id: "s0end", goal: R.end, test: (p) => p.x >= R.end, fn: () => { P.frozen = true; P.advance(); } }); } },
      draw(ctx, e, P) { drawStele(ctx, e.x, G); if (e.mark) arrowMark(ctx, P, e.x, G - 232); } });
  }
  SC.SCENE_00_MORNING = { name: "아침의 아르케아", async enter(P) {
    const g = P.gen; P.room("pro_road", LAY.road.m.start, (P) => setupMorning(P)); P.amb("birds", true);
    await P.cutscene(async () => { await P.wait(0.9); P.amb("birds", false); await P.introVideo(T.cards); P.amb("birds", true); await P.fade(0, 1.8); await P.caption(T.cap1, 3.4); }, { id: "cs00a", skip: true });
    if (!live(P, g)) return; if (AU.RealBridge) await AU.RealBridge.intro();
    if (!live(P, g)) return; P.obj(OBJ.s0_walk); const k = P.keys(); P.hint("좌우 방향키(" + k.move + ")로 걸어 보세요.", 9, true);
  } };

  function drawPole(ctx, e, P) { // 깃대와 축제 깃발(e.f: 0 말려 있음 → 1 꼭대기까지 올라감). 정식 그림(깃대·깃발 3종)이 있으면 그것을 쓰고 없으면 코드 도형
    const x = e.x, top = G - 262, fy = G - 80 - e.f * 150, fk = "po_flag_" + e.ci;
    ctx.save();
    if (A.has("po_flagpole")) A.pic(ctx, "po_flagpole", x, G + 4, 262, 1);
    else { ctx.strokeStyle = "#5b4126"; ctx.lineWidth = 3; ctx.fillStyle = "#9a6b3a"; ctx.fillRect(x - 4, top, 8, G - top); ctx.strokeRect(x - 4, top, 8, G - top); ctx.fillStyle = "#E3B24A"; ctx.beginPath(); ctx.arc(x, top - 4, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    if (A.has(fk)) {
      const im = AU.Img.get(fk), w = 92, h = w * im.naturalHeight / im.naturalWidth;
      if (e.f < 0.05) { // 깃대에 기대어 놓은, 둘둘 말아 끈으로 묶은 깃발(천 무늬가 좁게 보이고 끝자락이 늘어짐)
        ctx.save(); ctx.translate(x + 15, G - 4); ctx.rotate(-0.1);
        ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(2, 2, 16, 4, 0, 0, 7); ctx.fill();                                   // 바닥 그림자
        ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -112); ctx.stroke();    // 깃발에 달린 가는 막대
        ctx.save(); ctx.beginPath(); A.rrect(ctx, -11, -92, 22, 88, 10); ctx.clip(); ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, -11, -92, 22, 88);   // 말린 천(무늬가 좁아짐)
        const sh = ctx.createLinearGradient(-11, 0, 11, 0); sh.addColorStop(0, "rgba(0,0,0,.45)"); sh.addColorStop(0.35, "rgba(255,255,255,.18)"); sh.addColorStop(1, "rgba(0,0,0,.5)"); ctx.fillStyle = sh; ctx.fillRect(-11, -92, 22, 88); ctx.restore();
        ctx.strokeStyle = "rgba(60,40,22,.9)"; ctx.lineWidth = 2; A.rrect(ctx, -11, -92, 22, 88, 10); ctx.stroke();
        ctx.strokeStyle = "#d8b25a"; ctx.lineWidth = 3.2; for (const yy of [-78, -50, -22]) { ctx.beginPath(); ctx.moveTo(-12, yy); ctx.lineTo(12, yy + 2); ctx.stroke(); }   // 묶음 끈
        ctx.fillStyle = e.col; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-2, 14, 12, 6); ctx.lineTo(10, -4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(60,40,22,.9)"; ctx.lineWidth = 1.6; ctx.stroke();   // 늘어진 천 끝
        ctx.restore();
      } else { // 천이 바람에 흔들리도록 세로 띠로 잘라 물결을 줌(깃대 쪽은 고정, 끝으로 갈수록 크게 흔들림)
        const N = 18, sw = im.naturalWidth / N, dw = w / N, t = P.time * 4 + x * 0.013, amp = 5 * Math.min(1, e.f * 1.4);
        for (let k = 0; k < N; k++) { const r = k / (N - 1), dy = Math.sin(t - k * 0.55) * amp * r; ctx.drawImage(im, k * sw, 0, sw + 1, im.naturalHeight, x + 4 + k * dw, fy - h * 0.2 + dy, dw + 0.8, h); }
      }
    } else {
      const wv = Math.sin(P.time * 3 + x) * 5 * e.f; ctx.strokeStyle = "#5b4126"; ctx.lineWidth = 3; ctx.fillStyle = e.col; ctx.beginPath();
      if (e.f < 0.05) { ctx.rect(x + 4, fy, 22, 12); } else { ctx.moveTo(x + 4, fy); ctx.quadraticCurveTo(x + 36, fy - 6 + wv, x + 72 + wv, fy + 20); ctx.quadraticCurveTo(x + 36, fy + 34 + wv * 0.5, x + 4, fy + 40); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
    }
    ctx.restore(); if (e.mark) arrowMark(ctx, P, x, top - 36);
  }
  function duskSky(ctx) { const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, "rgba(120,70,140,.62)"); g.addColorStop(0.55, "rgba(255,120,70,.42)"); g.addColorStop(1, "rgba(255,170,90,0)"); ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 420); ctx.restore(); }
  function setupBanners(P) {
    const R = LAY.road, B = R.b; P.variant = "peace"; P.tint = { color: "#F0904F", a: 0.38 }; P.vig = 0.28; P.overlayFn = duskSky;   // 축제 광장과 같은 해 질 녘 색조(임시: 정식 석양 배경 그림이 오면 교체)
    const st = { talk: false, done: 0 }; P.limits = { max: B.elder + 150, msg: "먼저 마을 사람에게 말을 걸어 보세요." };
    const sE = standing("c", "smith"), sB = standing("b", "baker"), sM = standing("f", "smith"), sS = standing("k", "smith");
    const elder = npc(P, "elder", "elder", sE.sprite, B.elder, sE.h, Object.assign({}, sE.extra, { range: 110, mark: true }));
    npc(P, "baker", "vendor", sB.sprite, B.baker, sB.h, Object.assign({}, sB.extra, { range: 110, interact: { label: "대화: 소피아", fn: () => P.cutscene(async () => { await P.say(T.s1b_baker); P.setFlag("met_baker_evening"); }) } }));
    npc(P, "musician", "musician", sM.sprite, B.musician, sM.h, Object.assign({}, sM.extra, { range: 100, interact: { label: "대화: 악사", fn: () => P.cutscene(() => P.say(T.s1b_musician)) } }));
    npc(P, "scribe", "scribe", sS.sprite, B.scribe, sS.h, Object.assign({}, sS.extra, { range: 100, interact: { label: "대화: 서기", fn: () => P.cutscene(() => P.say(T.s1b_scribe)) } }));
    const cols = ["#C0573E", "#E3B24A", "#4F8A6B"];
    const poles = B.poles.map((x, i) => P.addEnt({ id: "pole" + i, x, f: 0, ci: i % 3, col: cols[i % 3], range: 90, layer: "mid", draw: drawPole, interact: { label: "깃발 달기", off: true, fn: () => hang(poles[i]) } }));
    elder.interact = { label: "대화: 마노스", fn: async () => {
      if (!st.talk) { st.talk = true; await P.cutscene(async () => { await P.say(T.s1b_elder); }); elder.mark = false; P.limits = { max: B.poles[2] + 130, msg: "먼저 깃발을 달아 주세요." };
        poles.forEach((q) => { q.interact.off = false; q.mark = true; }); P.obj(OBJ.s1b_flags.replace("{n}", 0));
        if (AU.RealBridge) await AU.RealBridge.offer("prologue-banners", "m_a4");
        return; }
      await P.cutscene(async () => { await P.say(T.s1b_elder2); }); } };
    async function hang(q) {
      if (q.hung) return; q.hung = true; q.mark = false; q.interact.off = true;
      await P.cutscene(async () => { await P.walkTo(q.x - 48, 1); P.face(1); await P.wait(0.2); P.sfx("pick"); await P.tween(q, { f: 1 }, 1.0, (k) => k); P.sfx("flag_flap"); await P.wait(0.85); });
      st.done++; P.obj(OBJ.s1b_flags.replace("{n}", st.done));
      if (st.done < 3) return;
      await P.cutscene(async () => { await P.say(T.s1b_done); }); P.setFlag("banners_done"); P.limits = null; P.obj(OBJ.s1b_exit);
      P.trigger({ id: "s1bend", goal: B.limit, test: (p) => p.x >= B.limit, fn: () => { P.frozen = true; P.advance(); } });
    }
  }
  SC.SCENE_01B_BANNERS = { name: "해 질 녘의 마을길", async enter(P) {
    const g = P.gen; P.room("pro_road", LAY.road.start, (P) => setupBanners(P));
    await P.cutscene(async () => { await P.fade(0, 1.4); await P.caption(T.cap1c, 2.8); }, { id: "cs01c", skip: true });
    if (!live(P, g)) return; P.obj(OBJ.s1b_talk);
  } };

  /* ============================================================
     SCENE 01 — 마지막 망치질 (신전 건축 현장 → 마을길)
     ============================================================ */
  function setupTemple(P, step) { // step: 0 시작 / 이후 상태 복원은 하지 않음(장면은 항상 처음부터)
    const k = P.keys(), v = P.v; v.scaff = 1; v.done = false; v.glow = 0; v.jointIn = false; v.nails = 0; v.swing = 0; v.pile = 5; P.variant = "peace";
    P.tint = { color: "#FFF1DA", a: 0.1 }; P.vig = 0.15; const L = LAY.temple;
    P.limits = { max: L.limit, msg: "아직 끝내지 못한 작업이 있습니다." };
    const st = { talk: false, carry: false, installed: false, hammered: false, finished: false };
    const father = npc(P, "father", "father", artSpr("pc_father_actions", "smith"), L.father, 150, { range: 120, working: true, mark: true, faceP: false, face: 1,
      draw(ctx, e, P) { const w = AU.World, art = A.has("pc_father_actions"); w.nameTag(ctx, e.name, e.x, G - (art && e.working ? 172 : 160));
        if (A.has("pc_father_work") && (v.give || v.fhold || v.place)) { // 새 그림: 목재를 받으려 팔을 내밂 → 두 손으로 받아 듦 → 들고 걸음(그림은 왼쪽을 봄)
          const fr = v.give || v.place ? "reach" : v.fwalk ? (Math.floor(P.time * 5) % 2 ? "walk1" : "walk2") : "hold"; A.spr(ctx, "pc_father_work", fr, e.x, G - (v.fwalk ? Math.abs(Math.sin(P.time * 10)) * 2 : 0), -e.face); }
        else if (art) A.spr(ctx, "pc_father_actions", e.working ? (Math.sin(P.time * 5) > 0.15 ? "hammer2" : "hammer1") : "stand", e.x, G, e.face);
        else { w.sprite(ctx, "smith", e.x, G, 150, e.face, 0); if (e.working) { const sw = Math.max(0, Math.sin(P.time * 5)); A.hammer(ctx, e.x + e.face * 30, G - 76, e.face * (-0.5 + sw * 1.9), 0.9); } }
        if (v.hand && v.hand.t < 1) { const h = v.hand, hx = e.x + e.face * 14, hy = G - 88; A.plank(ctx, h.x0 + (hx - h.x0) * h.t, h.y0 + (hy - h.y0) * h.t - Math.sin(h.t * Math.PI) * 8, 120, -0.05); }   // 주인공 손에서 아버지 손으로 천천히 건넴
        if (v.fhold && !A.has("pc_father_work")) A.plank(ctx, e.x + e.face * 14, G - 88 + Math.sin(P.time * 6) * (v.fwalk ? 1.5 : 0), 120, -0.03 * e.face);   // 건네받은 목재를 두 손으로 듦
        if (e.mark && !P.locked()) { const by = G - 204 + Math.sin(P.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - 11, by - 12); ctx.lineTo(e.x + 11, by - 12); ctx.lineTo(e.x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } } });
    const pile = P.addEnt({ id: "pile", x: L.pile, range: 90, layer: "mid", interact: { label: "목재 들기", off: true, fn: () => { if (st.carry) return; st.carry = true; v.carry = true; P.sfx("wood_lift"); pile.mark = false; father.mark = true; father.interact.label = "목재 건네기"; P.hint("목재를 들었습니다. 아버지에게 가져가세요.", 3.5); } },
      draw(ctx, e, P) { for (let i = 0; i < v.pile; i++) A.plank(ctx, e.x + (i % 2) * 6, G - 10 - i * 15, 150, (i % 2 ? 0.01 : -0.01)); ctx.fillStyle = "#6e4a25"; ctx.fillRect(e.x - 66, G - 6, 8, 6); ctx.fillRect(e.x + 58, G - 6, 8, 6);
        if (e.mark && !P.locked()) { const by = G - 130 + Math.sin(P.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - 11, by - 12); ctx.lineTo(e.x + 11, by - 12); ctx.lineTo(e.x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } } });
    const frame = P.addEnt({ id: "frame", x: L.joint, range: 100, layer: "mid", interact: { label: "이음새 망치질", off: true, fn: () => hammerJoint() },
      draw(ctx, e, P) { const x = e.x; ctx.save();
        const jf = A.has("po_joint_frame"), jy = jf ? 494 : 478; // 정식 이음 골조 그림이 있으면 그것을 쓰고, 널빤지·못 높이를 빈 가운데 칸에 맞춤
        if (jf) A.pic(ctx, "po_joint_frame", x, G, 130, 1);
        else if (A.has("po_plank_a")) { // (임시) 정식 널빤지 그림으로 짠 작은 이음 골조(기둥 2 + 가로대 2)
          const post = (px) => { ctx.save(); ctx.translate(px, 530); ctx.rotate(Math.PI / 2); ctx.drawImage(AU.Img.get("po_plank_b"), -60, -9, 120, 18); ctx.restore(); }; post(x - 69); post(x + 69);
          ctx.drawImage(AU.Img.get("po_plank_a"), x - 80, 466, 54, 14); ctx.drawImage(AU.Img.get("po_plank_a"), x + 26, 466, 54, 14);
        } else { ctx.fillStyle = "#B98B4E"; ctx.strokeStyle = "#5b4126"; ctx.lineWidth = 3; ctx.fillRect(x - 76, 470, 14, G - 470); ctx.strokeRect(x - 76, 470, 14, G - 470); ctx.fillRect(x + 62, 470, 14, G - 470); ctx.strokeRect(x + 62, 470, 14, G - 470);
          ctx.fillRect(x - 76, 470, 46, 16); ctx.strokeRect(x - 76, 470, 46, 16); ctx.fillRect(x + 30, 470, 46, 16); ctx.strokeRect(x + 30, 470, 46, 16); }
        if (v.planked) A.plank(ctx, x, jy - (1 - (v.drop == null ? 1 : v.drop)) * 5, jf ? 124 : 66, 0);
        if (v.place && !v.planked) { const q = v.place, k = q.t * q.t * (3 - 2 * q.t), px = q.x0 + (x - q.x0) * k, py = q.y0 + (jy - q.y0) * k - Math.sin(k * Math.PI) * 14; A.plank(ctx, px, py, 60 + ((jf ? 124 : 66) - 60) * k, -0.04 * (1 - k)); }   // 아버지 두 손에서 틀 위로 천천히 옮겨 놓음(길이는 들고 있을 때의 크기에서 틀에 맞는 크기로)
        for (let i = 0; i < 3; i++) { const sunk = v.nails > i; ctx.fillStyle = sunk ? "#555a62" : "#9aa0a8"; ctx.fillRect(x - (jf ? 36 : 18) + i * (jf ? 36 : 18), jy + (sunk ? -3 : -12), 6, sunk ? 3 : 12); }
        if (e.mark && !P.locked()) { const by = 440 + Math.sin(P.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 11, by - 12); ctx.lineTo(x + 11, by - 12); ctx.lineTo(x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); } });

    father.interact = { label: "대화: 아버지", fn: async () => {
      if (!st.talk) { st.talk = true; await P.cutscene(async () => { await P.say(T.father1); }); pile.interact.off = false; pile.mark = true; father.mark = false; P.obj(OBJ.s1_lumber); return; }
      if (st.carry && !st.installed) { st.installed = true; await P.cutscene(async () => {
        father.working = false; father.faceP = false; father.face = AU.World.player.x < father.x ? -1 : 1; await P.wait(0.3); if (AU.Img.has(P.heroKey("work"))) { P.face(father.x >= AU.World.player.x ? 1 : -1); v.give = true; await P.wait(0.8); v.give = false; v.carry = false; P.sfx("pick"); }   // 새 그림: 주인공이 두 팔로 내밀고, 아버지가 받는 자세로 바뀜
        else { v.hand = { t: 0, x0: AU.World.player.x + 4, y0: G - 96 }; v.carry = false; P.sfx("wood_lift"); await P.tween(v.hand, { t: 1 }, 0.55, (k) => k * (2 - k)); }
        v.fhold = true; await P.wait(0.25);   // 주인공이 목재를 건네면 아버지가 망치를 멈추고 받음
        const home = father.x, tx = L.joint - 150; father.face = tx >= father.x ? 1 : -1; v.fwalk = true; await P.tween(father, { x: tx }, Math.max(0.6, Math.abs(tx - father.x) / 110), (k) => k); v.fwalk = false; father.face = 1; await P.wait(0.25);   // 틀 앞까지 들고 걸어감
        if (A.has("pc_father_work")) { // 틀 앞에서 잠깐 숨을 고르고 → 두 팔을 내밀어 목재를 틀 위로 밀어 올려놓고 → 손을 거두며 자세를 바로 함
          await P.wait(0.3); v.fhold = false; v.place = { t: 0, x0: father.x + father.face * 8, y0: G - 94 }; await P.tween(v.place, { t: 1 }, 0.7, (k) => k);
          v.planked = true; v.drop = 0; P.sfx("plank"); await P.tween(v, { drop: 1 }, 0.14, (k) => k); P.burst("dust", L.joint, 478, 4); P.shake(1.5, 0.1); await P.wait(0.45); v.place = null; await P.wait(0.2);
        } else { v.fhold = false; v.planked = true; v.drop = 0; P.sfx("plank"); await P.tween(v, { drop: 1 }, 0.55, (k) => k * k); P.burst("dust", L.joint, 478, 4); P.shake(2, 0.12); await P.wait(0.3); }   // 가만히 내려놓음
        v.fwalk = true; father.face = -1; await P.tween(father, { x: home }, Math.max(0.5, Math.abs(tx - home) / 110), (k) => k); v.fwalk = false; father.face = 1; father.working = true; await P.wait(0.2);
        await P.say(T.father2); });
        frame.interact.off = false; frame.mark = true; father.mark = false; P.obj(OBJ.s1_joint); return; }
      if (st.finished) { if (!P.flag("father_final_conversation_complete")) await finalTalk(); return; }
      await P.cutscene(async () => { await P.say(st.installed ? T.father2 : T.father1); }); // 이미 한 대화를 다시 걸면 같은 대사를 반복
    } };

    async function hammerJoint() {
      if (st.hammered) return; st.hammered = true; frame.mark = false;
      await P.cutscene(async () => {
        await P.walkTo(L.joint - 80, 1); P.face(1); P.pose("hammer");
        for (let i = 0; i < 3; i++) { await P.tween(v, { swing: 1 }, 0.26); P.sfx("hammer"); v.nails = i + 1; P.burst("spark", L.joint - 10 + i * 18, 470, 7, { override: { col: "#FFE9A0" } }); P.burst("chip", L.joint, 470, 3); P.shake(3, 0.14); await P.tween(v, { swing: 0 }, 0.3); await P.wait(0.14); }
        P.pose(null); P.setFlag("temple_work_complete"); await P.wait(0.5);
      });
      await P.cutscene(async () => { // CS-01 신전 완공
        await P.camPan(L.tx - 20, 1.8); await P.wait(0.4); P.sfx("stone"); v.jointIn = true; P.shake(5, 0.4); P.burst("dust", L.tx + 40, 330, 10);
        await P.wait(0.6); P.tween(v, { scaff: 0 }, 2.6); P.sfx("temple_glow"); P.tween(v, { glow: 1 }, 2.2); P.emitter({ kind: "glow", x0: L.tx - 300, x1: L.tx + 300, y0: 330, y1: 540, rate: 12 }); v.done = true; frame.hidden = true;
        await P.wait(3.2); P.camFollow(); await P.wait(0.8);
      }, { id: "cs01a", skip: true, bars: true });
      st.finished = true; father.mark = true; father.working = false; father.faceP = true; father.interact.label = "대화: 아버지"; P.obj(OBJ.s1_back);
    }
    async function finalTalk() {
      await P.cutscene(async () => {
        await P.say(T.father3); father.faceP = false; father.face = 1; await P.camPan(L.tx - 100, 1.6); await P.wait(2.2); await P.say(T.father4); await P.camFollow(); father.faceP = true;
        P.setFlag("father_final_conversation_complete");
      }, { id: "cs01b", skip: true, bars: true });
      father.mark = false; P.limits = null; P.obj(OBJ.s1_exit); father.working = false;
      // 마지막 대사 이후, 스토리를 멈추지 않고 모험일지에만 활동 제안 남김.
      // 독백 → 작은 일상 미션 제안(수락/게임만 진행) → 모험일지 안내 순서(사용자 지시 11-25)
      await P.cutscene(async () => { await P.say(T.templeDoneMono); }, { id: "cs01c", skip: true, bars: true });
      if (AU.RealBridge) await AU.RealBridge.offer("prologue-temple-complete", "m_a3");
      if (AU.JournalTour) await AU.JournalTour.offer();   // "모험일지를 열어 볼까요?" → 단계별 안내(거절해도 이야기는 그대로 진행)
      P.trigger({ id: "s1exit", goal: L.exit, test: (p) => p.x >= L.exit, fn: () => { P.frozen = true; P.advance(); } });
    }
  }
  function setupRoad(P, variant, scene) {
    P.variant = variant;
    if (variant === "peace") return;
    { // BG-V01 마을길 습격 상태
      P.tint = { color: "#c9a79f", a: 0.5 }; P.vig = 0.4; P.setPlatforms(scene === 3 ? [] : LAY.road.obst);
      flames(P, [{ x: 560, y: G, s: 1.1 }, { x: 760, y: G, s: 0.8 }, { x: 1240, y: G, s: 1.2 }, { x: 1900, y: G, s: 1.0 }, { x: 2130, y: G, s: 0.9 }, { x: 180, y: 300, s: 1.5 }, { x: 300, y: 285, s: 1.8 }, { x: 400, y: 310, s: 1.3 }]);
      fireEmitters(P, LAY.road.w, 150, 560, 1); for (const [i, r] of LAY.road.raiders.entries()) raider(P, "r" + (i + 1), r[0], r[1], 0.5 - i * 0.05, -1, r[2], r[3]); runnerSpawner(P, 2.2);
      P.trigger({ id: "jumphint", test: (p) => p.x <= 1700, fn: () => P.hint("장애물은 점프(" + P.keys().jump + ")로 넘을 수 있습니다.", 4, true) });
      P.trigger({ id: "s3end", goal: LAY.road.doorX, test: (p) => p.x <= LAY.road.doorX + 60 && !P.v.roadAuto, fn: () => houseDoor() });
    }
  }
  async function houseDoor() { const P = AU.Prologue, g = P.gen; if (P.v.doorBusy) return; P.v.doorBusy = true; await P.cutscene(async () => { await P.walkTo(LAY.road.doorX, 1); P.sfx("door"); await P.wait(0.5); }); if (live(P, g)) { P.frozen = true; P.advance(); } }

  SC.SCENE_01_TEMPLE = { name: "마지막 망치질", async enter(P) {
    const g = P.gen; P.room("pro_temple", LAY.temple.start, (P) => setupTemple(P));
    await P.cutscene(async () => { // 검은 화면에서 망치 소리 → 서서히 밝아짐 → 자막
      P.sfx("hammer"); await P.wait(0.9); P.sfx("hammer"); await P.wait(0.8); P.sfx("hammer"); await P.wait(0.7); P.sfx("hammer"); await P.wait(0.6);
      P.fade(0, 2.4); await P.wait(1.4); await P.caption(T.cap1b, 3.2);
    }, { id: "cs00", skip: true });
    if (!live(P, g)) return; P.obj(OBJ.s1_talk);
  } };

  /* ============================================================
     SCENE 02 — 빛의 승리 천 년 기념제 (축제 광장)
     ============================================================ */
  /* 11-24 개편(B안): 아이를 일으켜 세우거나 지나치면, 이후 집 앞까지 자동으로 달려감 */
  const KID = { hold: [["heroS", "비켜요! 놔요...! 아버지!"]], help: [["child", "으윽... 다리가... {이름}, 도, 도와줘요..."], ["heroS", "괜찮아? 일어날 수 있겠어?"], ["child", "다, 다리가 풀려서... 고, 고맙습니다!"], ["heroS", "어서 안전한 곳으로 가! 나는 아버지께 가야 해."]] };
  async function helpKid(kid) {
    const P = AU.Prologue, g = P.gen; if (kid.done || P.v.kidBusy) return; P.v.kidBusy = true; kid.done = true; kid.mark = false; kid.interact = null;
    await P.cutscene(async () => {
      await P.walkTo(kid.x + 75, 1.4); P.face(-1); P.pose("kneel"); await P.wait(0.4); await P.say(KID.help.slice(0, 2));
      P.sfx("bag"); await P.tween(kid, { fall: 0 }, 0.8); P.pose(null); await P.say(KID.help.slice(2, 4)); kid.run = true; await P.wait(1.0);
    }, { bars: false });
    if (!live(P, g)) return; P.setFlag("fallen_kid_helped"); P.v.kidBusy = false; autoRun();
  }
  async function autoRun() {
    const P = AU.Prologue, g = P.gen; if (P.v.autoRun) return; P.v.autoRun = true;
    await P.cutscene(async () => { P.obj(""); await P.walkTo(70, 2.0); }, { bars: false });
    if (!live(P, g)) return; await go(P, "pro_road", LAY.road.w - 100, (P) => setupRoad(P, "attack", 3));
    if (!live(P, g)) return; P.v.roadAuto = true; P.v.autoRun = false;
    await P.cutscene(async () => { await P.walkTo(LAY.road.doorX + 70, 2.0); }, { bars: false });
    if (live(P, g)) houseDoor();
  }
  function setupPlaza(P, variant) {
    const v = P.v, L = LAY.plaza; P.variant = variant;
    if (variant === "peace") {
      P.tint = { color: "#F0904F", a: 0.42 }; P.vig = 0.3; v.cheer = 0.12;   // 환호는 소피아와 대화한 뒤 기념제 문구가 나올 때만(centerEvent)
      P.overlayFn = duskSky;   // 해 질 녘 하늘(임시: 정식 석양 배경 그림이 오면 교체)
      P.limits = { min: 40, max: L.limit, msg: "먼저 주민과 이야기를 나눠 보세요. (마을길로는 돌아갈 수 없습니다)" };
      // 광장 전용 인물: 마을길에서 만난 주민(나이 든 주민·축제 어린이)과 겹치지 않도록 새 인물을 둠(빵을 나누는 주민은 마을길에서 "광장에서 보자"고 한 인물이라 그대로)
      const sT = standing("g", "villager_a"), sF = standing("l", "villager_b");
      // 대화하는 동안 군중은 평소 모습 그대로, 환호는 소피아와 대화 후 기념제 문구에서 시작
      const joy = () => { };   // 대화 중에는 군중이 들뜨지 않음(환호 소리·움직임은 기념제 문구에서만)
      const elder = npc(P, "traveler", "traveler", sT.sprite, L.elder, sT.h, Object.assign({}, sT.extra, { range: 100, interact: { label: "대화: 먼 마을에서 온 할머니", fn: () => { joy(); return P.cutscene(() => P.say(T.plaza_traveler)); } } }));
      const child = npc(P, "florist", "florist", sF.sprite, L.child, sF.h, Object.assign({}, sF.extra, { range: 100, interact: { label: "대화: 꽃 심부름 온 사내아이", fn: () => { joy(); return P.cutscene(() => P.say(T.plaza_florist)); } } }));
      const vendor = npc(P, "vendor", "vendor", artSpr("pc_villager_b_actions", "baker"), L.vendor, 150, { frame: A.sprFrame("pc_villager_b_actions", "cheer2"), range: 110, mark: true, interact: { label: "대화: 소피아", fn: async () => {
        joy();
        await P.cutscene(async () => { await P.say(P.flag("met_baker_morning") && P.flag("met_baker_evening") ? T.vendor2 : (P.flag("met_baker_morning") || P.flag("met_baker_evening")) ? T.vendor1 : T.vendor); });   // 이미 만난 횟수에 따라 첫인사를 달리함 if (P.flag("festival_interaction_complete")) return;
        P.setFlag("festival_interaction_complete"); vendor.mark = false; P.limits = { min: 40, max: null, msg: "마을길로는 돌아갈 수 없습니다. 광장 중앙으로 가 보세요." }; P.obj(OBJ.s2_center);
        // 습격 직전 팝업은 피하고, 평화로운 축제 경험만 일지에 기록.
        if (AU.RealBridge) AU.RealBridge.queue("prologue-festival", "m_r3");
        P.trigger({ id: "center", goal: L.center, test: (p) => p.x >= L.center, fn: () => centerEvent() }); } } });
      void elder; void child;
    } else { // BG-V02 광장 습격 상태
      P.tint = { color: "#c9a79f", a: 0.45 }; P.vig = 0.4; P.setPlatforms(L.obst);
      flames(P, [{ x: 330, y: G, s: 1.0 }, { x: 640, y: G - 4, s: 0.9 }, { x: 930, y: G, s: 1.1 }, { x: 1250, y: G, s: 1.0 }, { x: 1520, y: G, s: 1.2 }, { x: 1830, y: G, s: 1.1 }, { x: 2050, y: G, s: 1.2 }]);
      fireEmitters(P, L.w, 120, 560, 1.2); raider(P, "r1", 560, 520, 0.55, -1, 420, 780); raider(P, "r2", 1100, 524, 0.5, -1, 900, 1180); raider(P, "r3", 1480, 520, 0.58, -1, 1380, 1560); raider(P, "r4", 1900, 522, 0.54, -1, 1760, 2040);
      runnerSpawner(P, 1.6);
      P.setPlatforms([]);   // 11-24 개편: 광장·마을길은 직접 달려 넘지 않고, 쓰러진 아이를 만난 뒤 자동으로 집 앞까지 이동(점프는 탈출 장면에서 안내)
      const kid = P.addEnt({ id: "fallen_kid", x: L.w - 900, range: 120, mark: true, layer: "mid", fall: 1, run: false,
        interact: { label: "대화: 쓰러진 아이", fn: () => helpKid(kid) },
        update(e, dt, Q) { if (e.run) { e.x += 280 * dt; if (e.x > L.w + 200) Q.ents = Q.ents.filter((q) => q !== e); } },
        draw(ctx, e, Q) {   // 11-24: 쓰러진 아이는 어른 시트를 눕히지 않고 아이 그림을 씀(정식 그림 pc_kid_down / pc_kid_run1·2 이 오면 자동 교체, 그 전에는 축제 아이 그림으로 임시 표시)
          const lying = (e.fall || 0) > 0.05; ctx.save();
          if (lying && !e.run && A.has("pc_kid_down")) { ctx.translate(e.x, G + 2); A.pic(ctx, "pc_kid_down", 0, 0, 34, -1); }
          else {
            ctx.translate(e.x, G - 4 - (e.run ? Math.abs(Math.sin(Q.time * 11)) * 3 : 0)); ctx.rotate(-Math.PI / 2 * (e.fall || 0));
            const rk = "pc_kid_run" + (Math.floor(Q.time * 5.5) % 2 ? 1 : 2);
            if (e.run && A.has(rk)) A.pic(ctx, rk, 0, 4, 112, 1);
            else if (!A.spr(ctx, "pc_festival_child", "stand", 0, 0, e.run ? 1 : -1, 1)) { ctx.fillStyle = "#9A6F7A"; ctx.fillRect(-14, -70, 28, 60); ctx.fillStyle = "#E8C4A0"; ctx.beginPath(); ctx.arc(0, -82, 13, 0, 7); ctx.fill(); }
          }
          ctx.restore();
          if (e.mark && !Q.locked()) { const by = G - 118 + Math.sin(Q.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - 11, by - 12); ctx.lineTo(e.x + 11, by - 12); ctx.lineTo(e.x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } } });
      P.trigger({ id: "kidhint", test: (p) => p.x <= kid.x + 460, fn: () => P.hint("길에 쓰러진 아이가 있어요. 주황색 표시가 있는 아이에게 다가가 " + P.keys().act + " 키로 말을 걸어 보세요.", 6, true) });
      P.trigger({ id: "kidpass", test: (p) => p.x <= kid.x - 240 && !P.v.kidBusy, fn: () => autoRun() });
    }
  }
  async function centerEvent() {
    const P = AU.Prologue, g = P.gen, v = P.v;
    await P.cutscene(async () => {
      // 소피아와 대화한 뒤 기념제 문구가 나올 때 주민들이 환호(함성 소리)
      P.obj(""); P.sfx("cheer"); await P.tween(v, { cheer: 1 }, 1.0); P.zoomTo(1.12, 2.6, 640, 330); await P.caption(T.cap2, 4.4);
      await P.tween(v, { cheer: 0 }, 0.8); P.zoomTo(1, 0.8); await P.wait(1.6); // 음악이 멈춘 듯한 짧은 정적
      P.sfx("boom"); P.shake(18, 1.6); await P.fade(1, 0.2, "#fff"); await P.wait(0.5);
    }, { id: "cs02a", skip: true, bars: true });
    if (live(P, g)) { P.frozen = true; P.advance("#fff"); }
  }
  SC.SCENE_02_FESTIVAL = { name: "빛의 승리 천 년 기념제", async enter(P) {
    const g = P.gen; P.room("pro_plaza", LAY.plaza.start, (P) => setupPlaza(P, "peace"));   // 11-24: 파도 같은 군중 소리를 없애고 축제 배경음(festival.mp3)으로 대체
    await P.cutscene(async () => { await P.fade(0, 1.4); });   // 시작부터 박수·함성은 없음(11-17): 주민과 대화할 때 환호가 일어남
    if (!live(P, g)) return; P.obj(OBJ.s2_talk); P.hint("축제가 시작되어 마을길로는 돌아갈 수 없습니다. 광장에서 이야기를 나눠 보세요.", 6);
  } };

  /* ============================================================
     SCENE 03 — 검은 화염 (광장 → 마을길 → 집 앞)
     ============================================================ */
  SC.SCENE_03_ATTACK = { name: "검은 화염", async enter(P) {
    const g = P.gen; P.room("pro_plaza", LAY.plaza.w - 180, (P) => setupPlaza(P, "attack")); P.fadeS.color = "#fff"; P.fadeS.a = 1; P.setFlag("attack_triggered"); P.face(1);
    const orderOk = await new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = "assets/prologue/cut/order.webp"; });
    await P.cutscene(async () => { // CS-02 축제 습격 — 먼저 간부가 신전 습격을 명령하는 컷(그림이 있을 때)
      if (orderOk) {
        P.cut = { src: "assets/prologue/cut/order.webp", a: 1, zoom: 0.012, t0: P.time }; P.fadeS.color = "#000"; P.fadeS.a = 1; P.amb("raid_far", true);
        await P.fade(0, 1.2); await P.say(T.order); P.sfx("boom"); await P.flash("#fff", 0.5); P.cut = null; P.fadeS.color = "#fff"; P.fadeS.a = 1;
      }
      await P.wait(0.5); P.amb("raid", true); P.sfx("boom"); P.shake(12, 1.4); P.fade(0, 1.6);
      await P.zoomTo(1.22, 2.0, 640, 300); { const x0 = LAY.plaza.w - 180; runner(P, x0, -1, 230); runner(P, x0 + 140, -1, 200); runner(P, x0 - 120, 1, 210); }
      await P.wait(1.0); P.sfx("collapse"); P.shake(8, 0.8); P.burst("dust", LAY.plaza.w - 230, 300, 12); await P.say(T.attack);
      await P.zoomTo(1, 1.4); P.face(-1); await P.wait(0.6); await P.say(T.hero_dad);
    }, { id: "cs02", skip: true, bars: true });
    if (!live(P, g)) return; P.obj(OBJ.s3_dad);
  } };

  /* ============================================================
     SCENE 04 — 아버지의 마지막 유언 (집 안)
     ============================================================ */
  function setupHouse(P) {
    const v = P.v; P.variant = "attack"; P.tint = { color: A.has("fx_fire") ? "#a8603c" : "#ffd9b8", a: A.has("fx_fire") ? 0.44 : 0.18 }; P.vig = A.has("fx_fire") ? 0.68 : 0.45; v.bag = false;
    P.limits = { min: 120, max: null, msg: "아버지를 먼저 찾아야 합니다." };
    flames(P, [{ x: 260, y: 330, s: 1.1 }, { x: 620, y: 300, s: 1.4 }, { x: 980, y: 335, s: 1.2 }, { x: 1150, y: 590, s: 1.0 }, { x: 90, y: 590, s: 0.7 }, { x: 430, y: 560, s: 0.5 }]);
    fireEmitters(P, 1280, 180, 520, 1.1);
    const father = P.addEnt({ id: "father", x: LAY.house.father, range: 0, hand: 0, drop: 0, frag: false, layer: "mid",
      draw(ctx, e, P) { const w = AU.World;
        if (e.fpose && A.has("pc_father_hit")) { // 희생 장면: 누웠던 아버지가 일어나 막아서고(guard) → 칼에 맞고(hit) → 무너짐(fall). rise 0..1 로 누운 그림과 서로 겹쳐 바뀜
          const rs = Math.max(0, Math.min(1, e.rise == null ? 1 : e.rise));
          if (A.has("pc_father_down") && rs < 1) { ctx.save(); ctx.globalAlpha = 1 - rs; A.pic(ctx, "pc_father_down", LAY.house.father, G + 4, 42, -1); ctx.restore(); }
          ctx.save(); ctx.globalAlpha = rs; const rot = e.fpose === "guard" ? (1 - rs) * -1.25 : 0; ctx.translate(e.x, G); ctx.rotate(rot * (e.face || -1) * -1); ctx.translate(-e.x, -G);
          A.spr(ctx, "pc_father_hit", e.fpose, e.x + (e.shk || 0), G, e.face === 1 ? -1 : 1); ctx.restore(); return; }
        if (A.has("pc_father_down")) { // 쓰러진 아버지(머리가 왼쪽): 팔이 뻗은 한 장 그림만 사용(팔 조각을 따로 겹치면 손만 잘려 보여서 제거). 손이 앞으로 내민 쪽에 조각을 쥔 표시만 겹침
          A.pic(ctx, "pc_father_down", e.x, G + 4, 42, -1);
          const tipX = e.x - 96, tipY = G - 6;
          if (e.frag) A.fragment(ctx, tipX - 22 * e.hand, tipY - 14 - 8 * e.hand, 0.34, -0.5, P.time);
          return; }
        ctx.save(); ctx.translate(e.x, G - 6); ctx.rotate(-Math.PI / 2); ctx.scale(-1, 1); w.sprite(ctx, "smith", 0, 0, 150, 1, 0); ctx.restore();
        const sx = e.x - 112, sy = G - 40, hx = sx - 70 * e.hand, hy = sy - 34 * e.hand + 52 * e.drop;
        if (e.hand > 0.02 || e.drop > 0) { ctx.strokeStyle = "#D9B08C"; ctx.lineWidth = 15; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke(); ctx.fillStyle = "#E8C4A0"; ctx.beginPath(); ctx.arc(hx - 4, hy, 11, 0, 7); ctx.fill(); if (e.frag) A.fragment(ctx, hx - 6, hy - 12, 0.34, -0.5, P.time); } } });
    const bag = P.addEnt({ id: "bag", x: 420, range: 90, hidden: true, layer: "mid", mark: true, interact: { label: "도구 가방 챙기기", fn: () => takeBag() },
      lift: 0,
      draw(ctx, e, P) { if (e.lift > 0) { liftBag(ctx, e, P); return; } A.bag(ctx, e.x, G - 4, 1.05, 0); const k = 0.5 + 0.5 * Math.sin(P.time * 4); ctx.strokeStyle = "rgba(255,230,150," + (0.35 + 0.4 * k) + ")"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, G - 4, 46, 9, 0, 0, 7); ctx.stroke();
        if (e.mark && !P.locked()) { const by = G - 90 + Math.sin(P.time * 4) * 4; ctx.fillStyle = "#E8B94E"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - 11, by - 12); ctx.lineTo(e.x + 11, by - 12); ctx.lineTo(e.x, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); } } });
    P.trigger({ id: "find", goal: LAY.house.find, test: (p) => p.x >= LAY.house.find && !P.v.brawl, fn: () => willScene(father, bag) });
    /* 바닥의 가방이 포물선을 그리며 등으로 올라가는 모습(바닥 그림 → 등에 멘 그림으로 서서히 바뀜) */
    function liftBag(ctx, e, P) {
      const p = AU.World.player, d = p.dir, k = e.lift, ease = k * k * (3 - 2 * k), b = P.bagDyn(p), fx = e.x, fy = G - 4 - 39, tx = p.x - d * 20, ty = p.y - 74 + 29 + b.y;
      const x = fx + (tx - fx) * ease, y = fy + (ty - fy) * ease - Math.sin(k * Math.PI) * 46, h = 78 + (58 - 78) * ease, mix = Math.min(1, Math.max(0, (k - 0.55) / 0.4)), rot = d * 0.35 * Math.sin(k * Math.PI);
      ctx.save(); ctx.globalAlpha = 1 - mix; A.picC(ctx, "po_bag_floor", x, y, h * 1.12, rot, false); ctx.globalAlpha = mix; A.bagBack(ctx, x, y - h / 2, h, d, rot); ctx.restore();
    }
    async function takeBag() {
      if (P.flag("carpenter_bag_acquired") || bag.taking) return; bag.taking = true; bag.mark = false;
      await P.cutscene(async () => {
        const p = AU.World.player, side = p.x < bag.x ? -1 : 1;
        await P.walkTo(bag.x + side * 52, 1.2); P.face(-side); await P.wait(0.15);
        P.pose("kneel"); await P.wait(0.45); P.sfx("bag");
        await P.tween(bag, { lift: 0.42 }, 0.5); P.pose(null);                       // 무릎을 꿇은 채 집어 들고 일어서면서
        await P.tween(bag, { lift: 1 }, 0.55);                                      // 어깨 위로 올려 등에 멤
        P.setFlag("carpenter_bag_acquired"); P.give("carpenter_bag"); bag.hidden = true; bag.lift = 0; P.bagKick(120); P.sfx("keyitem"); P.hint("목수 도구 가방을 챙겼습니다.", 2.8);
        await P.wait(0.5);
      }, { bars: false });
      P.limits = null; P.obj(OBJ.s4_exit); P.trigger({ id: "s4exit", goal: 100, test: (p) => p.x <= 100, fn: () => { P.frozen = true; P.advance(); } });
    }
  }
  async function willScene(father, bag) {
    const P = AU.Prologue, g = P.gen, v = P.v;
    await P.cutscene(async () => { // CS-03 아버지의 유언
      P.obj(""); P.amb("raid_far", true); P.face(1);
      await P.say([T.will[0]]); await P.walkTo(Math.max(612, AU.World.player.x), 1.2); await P.say([T.will[1]]); P.pose("kneel"); P.zoomTo(1.25, 1.6, 700, 450); await P.wait(1.0);
      await P.say(T.will.slice(2, 5)); // 아버지 "...괜찮니, 내 아들·딸아." / 주인공 / 아버지 "아니... 시간이 없다."
      await P.tween(father, { hand: 1 }, 1.3); father.frag = true; await P.wait(0.5);
      P.closeup = { a: 0 }; P.sfx("fragment"); await P.tween(P.closeup, { a: 1 }, 0.9); P.setFlag("metal_fragment_acquired"); P.give("metal_fragment"); father.frag = false; await P.wait(3.0); await P.tween(P.closeup, { a: 0 }, 0.8); P.closeup = null;
      await P.say(T.will_brand.slice(0, 2));
      P.cut = { src: "assets/prologue/cut/brand_father.webp", a: 0, zoom: 0.01, t0: P.time }; await P.tween(P.cut, { a: 1 }, 0.9);   // 아버지 손목의 검은 고리 낙인(클로즈업)
      await P.say(T.will_brand.slice(2)); await P.tween(P.cut, { a: 0 }, 0.7); P.cut = null; await P.tween(father, { hand: 0.5 }, 0.6); await P.say(T.will2);
      P.sfx("slump"); await P.tween(father, { hand: 0, drop: 1 }, 0.8); P.amb("raid_far", false); await P.wait(1.8); await P.say(T.will3);
      P.setFlag("father_final_words_seen"); P.pose(null); P.zoomTo(1, 1.2); await P.wait(0.9); P.amb("raid_far", true);
    }, { id: "cs03", skip: true, bars: true });
    if (!live(P, g)) return; bag.hidden = false; P.obj(OBJ.s4_bag); P.limits = { min: 120, max: null, msg: "도구 가방을 챙겨야 합니다." };
  }
  SC.SCENE_04_FATHER = { name: "아버지의 마지막 유언", async enter(P) {
    const g = P.gen; P.room("pro_house", LAY.house.start, (P) => setupHouse(P)); P.amb("raid_far", true); P.v.brawl = true;   // brawl: 연출이 끝나기 전에는 유언 장면(find 트리거)이 시작되지 않게 막는 표시
    // 집에 들어서는 순간 아버지는 이미 간부 앞에서 쓰러져 있다(컷) → 간부가 검을 뽑아 주인공을 내려치려 한다 → 아버지가 일어나 대신 맞는다 → 간부 일행 퇴각 → 유언
    P.cut = { src: "assets/prologue/cut/strike.webp", a: 1, zoom: 0.012, t0: P.time };
    const fx = LAY.house.father, wait = (ms) => P.wait(ms);
    for (const [id, dx, sc, wk] of [["off", 170, 0.66, null], ["rg1", -250, 0.54, "raider_axe"], ["rg2", -160, 0.52, "raider_spear"]]) {   // 11-24 개편: 부하 둘은 아버지 쪽이 아니라 주인공이 달려오는 길목(왼쪽)에서 막아섬
      const e = raider(P, id, fx + dx, G, sc, -1, null, null); if (wk) e.wk = wk; if (id === "off") e.pose = "ready"; e.pause = 1;
      e.update = (q, dt) => { if (q.go) { q.x += q.face * q.sp * dt; q.step += q.sp * dt; q.pause = 0; } else q.pause = 1; }; }
    const ent = (id) => P.ents.find((q) => q.id === id);
    const walkTo = async (e, x, sp) => { e.sp = sp; e.face = x < e.x ? -1 : 1; e.go = true; let guard = 0; while (Math.abs(e.x - x) > 6 && guard++ < 400) await P.wait(0.05); e.go = false; };
    await P.cutscene(async () => {
      P.obj(""); P.sfx("boom"); await P.fade(0, 1.2); await P.wait(0.8);
      await P.say([T.officer[0]]);
      P.sfx("collapse"); P.shake(12, 0.9); await P.flash("#ffd9a0", 0.35); await P.tween(P.cut, { a: 0 }, 0.7); P.cut = null; await P.wait(0.4);
      AU.World.player.dir = 1; P.pose("stagger"); await P.wait(0.55); P.pose(null);   // 아버지가 쓰러진 모습에 충격으로 굳음
      await P.say(T.officer.slice(1, 2));   // 주인공의 외침
      const p = AU.World.player, off = ent("off"), r1 = ent("rg1"), r2 = ent("rg2"), fa = ent("father");
      // 11-24 개편: 달려가는 주인공을 부하 둘이 막아서 붙잡음(맞서 싸우지 못함) → 간부가 다가옴 → 아버지가 일어나 막아섬
      await P.walkTo(520, 2.2);   // 아버지를 향해 달려가다가
      P.sfx("thud"); P.pose("stagger"); P.shake(6, 0.4);
      await Promise.all([walkTo(r1, 575, 150), walkTo(r2, 640, 150)]);   // 길목의 부하들이 앞을 막고 붙잡음
      await P.say(KID.hold);   // 주인공: 비켜요! 놔요! 아버지!
      await P.say(T.officer.slice(2));      // 간부의 선언
      await walkTo(off, fx + 64, 80); off.pose = "raise";   // 11-24: 검이 닿는 거리까지 다가선 뒤 치켜듦(멀리서 베는 어색함 제거) P.sfx("blade_swish"); await P.wait(0.5); await P.say(T.officer2);   // 간부가 검을 치켜듦
      // 아버지가 마지막 힘으로 일어나 주인공 앞을 막아섬
      fa.fpose = "guard"; fa.face = 1; fa.rise = 0; P.sfx("slump"); await P.tween(fa, { rise: 1, x: fx - 6 }, 0.7, (k) => k * (2 - k)); await P.say(T.officer2b);
      // 내리치는 순간 — 아버지가 대신 맞음
      off.pose = "slash"; P.sfx("blade_swish"); const t0 = P.time; P.addEnt({ id: "slasharc", x: off.x, range: 0, layer: "front", draw(ctx, e, Q) { const k = (Q.time - t0) / 0.3; if (k > 1) { Q.ents = Q.ents.filter((q) => q !== e); return; }
        const sx = off.x - 20, sy = G - 215, ex = fa.x + 10, ey = G - 95; ctx.save(); ctx.globalAlpha = (1 - k) * 0.9; ctx.lineCap = "round"; ctx.strokeStyle = "#fff4d0"; ctx.shadowColor = "#ffb454"; ctx.shadowBlur = 16; ctx.lineWidth = 7 * (1 - k) + 2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx - 70, sy + 20 + 40 * k, sx + (ex - sx) * Math.min(1, k * 2.2 + 0.25), sy + (ey - sy) * Math.min(1, k * 2.2 + 0.25)); ctx.stroke(); ctx.restore(); } });
      await P.tween(off, { x: off.x - 22 }, 0.1, (k) => k); fa.fpose = "hit";   // 내리치며 한 걸음 더 파고듦 P.shake(14, 0.5); await P.flash("#ffd9a0", 0.28); P.burst("dust", fa.x, G - 70, 8); await P.wait(0.45);
      fa.fpose = "fall"; P.sfx("slump"); await P.wait(0.5);
      await P.tween(fa, { rise: 0, x: fx }, 0.5, (k) => k); fa.fpose = null; fa.rise = null; await P.wait(0.5);   // 쓰러져 누운 자리(유언 장면 위치)로
      off.pose = "ready"; await P.say(T.officer3);
      // 간부 일행이 물러남(암전 사이에 사라지고, 주인공을 붙잡던 손도 풀림)
      off.face = 1; off.sp = 75; off.go = true; await P.wait(1.6); await P.fade(1, 0.6);
      P.ents = P.ents.filter((q) => q.id !== "off" && q.id !== "rg1" && q.id !== "rg2"); P.pose(null); await P.wait(0.4); await P.fade(0, 0.7);
    }, { id: "cs03a", skip: true, bars: true }); P.cut = null; if (!live(P, g)) return;
    P.v.brawl = false; P.limits = { min: 120, max: null, msg: "아버지를 먼저 찾아야 합니다." }; P.obj(OBJ.s3_dad);   // 이후 조작이 풀리면 곧바로 유언 장면(find 트리거)으로 이어짐
  } };

  /* ============================================================
     SCENE 05 — 무너진 신전을 뒤로하고 (탈출로 → 사흘 후 암전 전환)
     ============================================================ */
  function montage(ctx, P, t) { // 시간 경과: 새벽 안개 숲길 → 비 내리는 산길 → 해 뜨는 서쪽 언덕 (임시: 기존 배경 그림을 잘라 씀)
    const dur = 3.6, n = 3, idx = Math.min(n - 1, Math.floor(t / dur)), local = t - idx * dur, a = Math.min(1, local / 0.7) * Math.min(1, (dur - local) / 0.7 + 0.0001);
    const art = A.has("pb_escape") && A.has("pb_port"), shots = art ? [{ key: "pb_escape", sx: 900, veil: "rgba(206,216,230,.42)", kind: "fog" }, { key: "pb_escape", sx: 1750, veil: "rgba(150,166,186,.34)", kind: "rain" }, { key: "pb_port", sx: 560, veil: null, kind: "sun" }]
      : [{ key: "forest_road", sx: 300, tint: "#a9b6c8", kind: "fog" }, { key: "forest_road", sx: 1500, tint: "#9aa6b6", kind: "rain" }, { key: "harbor_road", sx: 650, tint: "#ffffff", kind: "sun" }];
    const s = shots[idx]; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (AU.Img.has(s.key)) { const im = AU.Img.get(s.key), k = H / im.naturalHeight, cw = W / k, drift = local * 24; ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(im, s.sx + drift, 0, cw, im.naturalHeight, 0, 0, W, H);
      if (s.veil) { ctx.fillStyle = s.veil; ctx.fillRect(0, 0, W, H); } else if (s.tint) { ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = s.tint; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; }
      if (s.kind === "fog") { for (let i = 0; i < 3; i++) { const fx = ((t * 30 + i * 500) % 1800) - 400, g = ctx.createLinearGradient(fx, 0, fx + 700, 0); g.addColorStop(0, "rgba(235,240,245,0)"); g.addColorStop(0.5, "rgba(235,240,245,.55)"); g.addColorStop(1, "rgba(235,240,245,0)"); ctx.fillStyle = g; ctx.fillRect(fx, 200 + i * 90, 700, 220); } }
      else if (s.kind === "rain") { ctx.strokeStyle = "rgba(210,225,240,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 140; i++) { const rx = (i * 97 + t * 420) % (W + 100) - 50, ry = (i * 53 + t * 900) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 10, ry + 26); } ctx.stroke(); }
      else { const g = ctx.createRadialGradient(W * 0.5, 330, 10, W * 0.5, 330, 520); g.addColorStop(0, "rgba(255,230,160,.6)"); g.addColorStop(1, "rgba(255,200,120,0)"); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; }
      const px = 260 + local * 120, bob = Math.abs(Math.sin(local * 7)) * 3; { const gk = "pc_player_" + (AU.PRO_GENDER || "m"), fr = "walk" + (1 + Math.floor(local * 8) % 4), y = G + 6 - bob;   // 가방을 멘 정식 걷기 그림(없으면 일반 걷기 + 등 뒤 가방)
        if (!A.spr(ctx, gk + "_bag", fr, px, y, 1)) { const by = y - 74 + Math.sin(local * 14) * 1.5, br = Math.sin(local * 7) * 0.03; if (!A.spr(ctx, gk + "_locomotion", fr, px, y, 1)) AU.World.sprite(ctx, "player_male", px, y, 150, 1, Math.floor(local * 8) % 4); if (!A.bagBack(ctx, px - 20, by, 58, 1, br)) A.bag(ctx, px - 22, by + 4, 0.62, 0.1 + br); } }
      ctx.restore(); }
  }
  SC.SCENE_05_ESCAPE = { name: "무너진 신전을 뒤로하고", async enter(P) {
    const g = P.gen, k = P.keys();
    P.room("pro_escape", LAY.escape.start, (P) => {
      P.variant = "night"; P.tint = { color: "#8c9cc8", a: 0.22 }; P.vig = 0.38;
      P.emitter({ kind: "ash", x0: 0, x1: LAY.escape.w, y0: 0, y1: 120, rate: 20 }); P.emitter({ kind: "ember", x0: 0, x1: 1400, y0: 300, y1: 560, rate: 5 });
      P.overlayFn = (ctx, P) => { const cx = AU.World.camX, k = Math.max(0, 1 - cx / 1900) * (0.42 + 0.06 * Math.sin(P.time * 3)); if (k > 0.01) { const g = ctx.createRadialGradient(0, 430, 20, 0, 430, 760); g.addColorStop(0, "rgba(255,110,50," + k + ")"); g.addColorStop(1, "rgba(255,90,40,0)"); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
        const v = P.v.vista; if (v && v.a > 0.01) { ctx.save(); ctx.globalAlpha = v.a; A.vista(ctx, P.time, W, H); ctx.restore(); } };
      P.v.vista = { a: 0 };
      P.trigger({ id: "recall", test: (p) => p.x >= LAY.escape.recall, fn: () => P.recall(T.recall, 5.5) });
      P.trigger({ id: "look", test: (p) => p.x >= LAY.escape.look, fn: () => lookBack() });
      P.trigger({ id: "end", goal: LAY.escape.end, test: (p) => p.x >= LAY.escape.end, fn: () => escapeEnd() });
    });
    P.amb("wind_soft", true); P.amb("raid_far", true);
    await P.cutscene(async () => { await P.fade(0, 1.6); }); if (!live(P, g)) return;
    P.obj(OBJ.s5_escape); P.hint("점프 " + k.jump + " · 이동 " + k.move, 6, true);
  } };
  async function lookBack() {
    const P = AU.Prologue, v = P.v;
    await P.cutscene(async () => { // 마지막 조망
      P.obj(""); await P.walkTo(LAY.escape.look + 40, 0.5); if (P.heroArt()) P.pose("lookback"); else P.face(-1); await P.wait(0.7); await P.tween(v.vista, { a: 1 }, 1.4); P.recall(T.lookNarr, 4.4); await P.wait(4.6); await P.tween(v.vista, { a: 0 }, 1.2); P.pose(null); P.face(1); await P.wait(0.6);
    }, { id: "cs04a", skip: true, bars: true });
    P.obj(OBJ.s5_escape);
  }
  async function escapeEnd() {
    const P = AU.Prologue, g = P.gen, v = P.v;
    await P.cutscene(async () => { // CS-04 아르케아와 작별 + 사흘 동안의 이동(짧은 화면 전환)
      P.obj(""); P.setFlag("arkea_escape_complete"); await P.fade(1, 0.9); P.amb("wind_soft", false); P.amb("raid_far", false);
      const t0 = { t: 0 }; P.shotFn = (ctx) => montage(ctx, P, t0.t); P.fadeS.a = 0; await P.tween(t0, { t: 10.8 }, 10.8, (k) => k); P.shotFn = null; P.fadeS.a = 1;
    }, { id: "cs04", skip: true });
    if (live(P, g)) { P.frozen = true; P.advance(); }
  }

  /* ============================================================
     SCENE 06 — 중립도시 포르투 노바 (외곽 언덕 → 종료 화면)
     ============================================================ */
  SC.SCENE_06_PORT_VIEW = { name: "중립도시 포르투 노바", async enter(P) {
    const g = P.gen;
    P.room("pro_hill", LAY.hill.start, (P) => { P.variant = "dawn"; P.v.reveal = 0; P.tint = { color: "#FFE6C8", a: 0.12 }; P.vig = 0.2; P.emitter({ kind: "glow", x0: 300, x1: 1300, y0: 300, y1: 500, rate: 3 }); });
    P.amb("waves", true); P.face(1);
    await P.cutscene(async () => { // CS-05 포르투 노바 도착
      await P.wait(1.4); P.sfx("gull"); await P.wait(1.2); P.sfx("gull"); P.tween(P.v, { reveal: 1 }, 4.0); P.camPan(LAY.hill.w - 640, 4.5); await P.fade(0, 3.4);
      await P.wait(0.6); await P.caption(T.cap6, 4.2); await P.camPan(560, 1.8);
      P.v.bag = true; P.pose("shrug"); await P.wait(1.4); P.pose(null); await P.wait(0.5);
      P.cut = { src: "assets/prologue/cut/brand_hero_" + (AU.PRO_GENDER === "f" ? "f" : "m") + ".webp", a: 0, zoom: 0.01, t0: P.time }; await P.tween(P.cut, { a: 1 }, 1.0);   // 주인공 손목의 희미한 검은 고리(남·여)
      await P.say(T.brand_hero); await P.tween(P.cut, { a: 0 }, 0.8); P.cut = null; await P.wait(0.4);   // 주인공도 낙인을 가졌다는 복선(손목 안쪽의 희미한 결)
      await P.say(T.last); await P.wait(1.4);
    }, { id: "cs05", skip: true, bars: true });
    if (live(P, g)) { P.frozen = true; await P.fade(1, 1.6); if (live(P, g)) P.finish(); }
  } };
})();
