/* 1막 4장의 마지막 조작 장면: 무너지는 아지트(12-29)
   닫힌 문을 살핀 뒤(boss_door) 바로 이어짐. 오른쪽(실험 구역)에서 왼쪽(갱도 입구)으로 레오·카야·늙은 짐꾼과 함께 달림.
   카야가 나팔로 소리를 듣고 "멈춰요 / 지금!"을 알려 줌. 돌에 맞으면 그 구간의 앞으로만 밀려남(체력은 줄지 않고 처음으로 돌아가지 않음).
   같은 파일: 감방에 숨어 기다리는 세 사람, 길드에 들른 카야, 1막의 이야기가 바뀌었다는 안내(예전 저장, 한 번) */
window.AU = window.AU || {};
(function () {
  const H = AU.Hideout, SC = AU.Scene, L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true }), FLOOR = 590, MAP = "hide_fall";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const LEO = { name: "레오", portrait: "pt_leo" }, KA = { name: "카야", portrait: "pt_kaya" };
  const S_ = () => AU.G && AU.G.S, F_ = () => S_().flags, play = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 무시 */ } }, here = (m) => AU.World.mapId === m;

  /* ---------- 사람들 ---------- */
  Object.assign(AU.NPCS, {
    esc_leo: { name: "레오", title: "부두 짐꾼", sprite: "leo", portrait: "pt_leo", quests: [], get idle() { return here("hide_lab") ? ["카야 씨가 조용히 하래요. 벽 너머를 듣고 있대요.", "할아버지가 다리를 다치셨어요. 제가 부축할게요."] : here(MAP) ? ["할아버지는 제가 부축할게요!"] : ["하늘이 이렇게 넓었나요."]; } },
    kaya: { name: "카야", title: "우물 집 손녀", sprite: "npc_kaya", portrait: "pt_kaya", scale: 0.94, quests: [], get idle() { return here("hide_lab") ? ["아직 여기 있을게요. 다녀오세요.", "끝 방의 숨소리가 조금 전부터 빨라졌어요."] : here(MAP) ? ["제가 멈추라고 하면 멈추세요."] : here("guild_hall") ? ["손끝은 아직 까매요. 그래도 어제보다 옅어졌어요.", "길드 우물은 소리가 맑아요. 여기 물은 걱정 안 해도 돼요.", "조심히 다녀오세요. 발소리 기억하고 있을게요."] : ["아직 듣고 있어요."]; } },
    esc_porter: { name: "늙은 짐꾼", title: "부두", sprite: "npc_oldporter", portrait: "", quests: [], get idle() { return here("hide_lab") ? ["젊은이들이 고생이지. 나는 이 다리만 말을 들으면 되는데."] : ["고맙네. 정말 고맙네."]; } }
  });
  const leo = { id: "esc_leo", x: 0 }, kaya = { id: "kaya", x: 0 }, porter = { id: "esc_porter", x: 0 }, CREW = [kaya, leo, porter], GAP = [100, 205, 310];
  // 감방 앞에서 숨어 기다림: 카야를 만난 뒤부터 문을 살필 때까지
  const WAIT = [{ id: "kaya", x: 2160 }, { id: "esc_leo", x: 1950 }, { id: "esc_porter", x: 2262 }];
  Object.defineProperty(AU.MAPS.hide_lab, "npcs", { enumerable: true, configurable: true, get: () => (S_() && F_().kaya_met && H.escapeStep() < 1 ? WAIT : []) });

  /* 쇠창살 감방과 그 안의 세 사람(12-29). 처음에는 창살 너머로 보이고, 자물쇠를 풀면 창살이 걷히고, '밖으로 나옵니다'에서 레오와 짐꾼이, 이름을 나눌 때 카야가 걸어 나옴 */
  { const CX = 2050, CW = 330, K = CW / 500, X0 = CX - CW / 2, TOP = 442, BOT = 538, m = AU.MAPS.hide_lab, old = m.deco;
    const HOLE = [[74, 164], [214, 308], [368, 460]].map((h) => h.map((v) => X0 + v * K)), IN = [["leo", 0, 1950, 141], ["npc_oldporter", 1, 2262, 141], ["npc_kaya", 2, 2160, 133]]; let out = {};
    const at = (re) => { const d = AU.UI.dialog; if (!d || !d.lines) return false; const k = d.lines.findIndex((l) => re.test(typeof l === "string" ? l : (l && l.t) || "")); return k >= 0 && d.i >= k; };
    m.deco = (ctx, W, layer) => {
      if (old) old(ctx, W, layer); if ((layer !== "back" && layer !== "front") || !S_()) return; const q = S_().quests.q_h1c, inside = !F_().kaya_met && !!q && q.state === "active", now = performance.now();
      if (layer === "back") { const im = AU.Img.has("ob_lab_cell") && AU.Img.get("ob_lab_cell"); if (im) { const h = CW * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, X0, FLOOR + 6 - h, CW, h); } }
      if (!inside) { out = {}; return; } if (!AU.UI.dialog) out = {}; else { if (!out.key && at(/자물쇠를 풉니다/)) out.key = now; if (!out.a && at(/^레오와 늙은 짐꾼이 밖으로 나옵니다/)) out.a = now; if (!out.b && at(/^이름이 뭐예요\?/)) out.b = now; }
      for (const [key, i, x1, h] of IN) { const t0 = key === "npc_kaya" ? out.b : out.a, [a, b] = HOLE[i], x0 = (a + b) / 2, len = Math.abs(x1 - x0), k = t0 ? Math.min(1, (now - t0) / 1000 * 95 / Math.max(40, len)) : 0, walk = k > 0 && k < 1 && len > 20; if ((layer === "front") !== (k > 0)) continue;
        const face = W.player.x < x0 ? -1 : 1; ctx.save();
        if (!k) { ctx.beginPath(); ctx.rect(a, TOP, b - a, BOT - TOP); ctx.clip(); W.sprite(ctx, key, x0 + (key === "npc_kaya" ? 6 : 0), TOP + 14 + h, h, key === "npc_kaya" ? 1 : face, 0); ctx.fillStyle = "rgba(24,14,34,.34)"; ctx.fillRect(a, TOP, b - a, BOT - TOP); }
        else { const wk = walk && AU.Img.has(key + "_walk"), x = x0 + (x1 - x0) * k; W.sprite(ctx, wk ? key + "_walk" : key, x, FLOOR + 2 - (walk && !wk ? Math.abs(Math.sin(now / 130)) * 3 : 0), h, walk ? Math.sign(x1 - x0) : W.player.x < x ? -1 : 1, wk ? Math.floor(now / 170) % 4 : 0); }
        ctx.restore(); }
      if (layer === "back" && AU.Img.has("ob_lab_cell_bars")) { const k = out.key ? Math.min(1, (now - out.key) / 600) : 0, im = AU.Img.get("ob_lab_cell_bars"), h = CW * im.naturalHeight / im.naturalWidth; if (k < 1) { ctx.save(); ctx.globalAlpha = 1 - k; ctx.drawImage(im, X0, FLOOR + 6 - h, CW, h); ctx.restore(); } }
    }; }

  /* ---------- 무너지는 길 ---------- */
  const W_ = 3835, START = (H.FALL_X = 3620), RUN = 330;
  const ZONES = [3180, 2660, 2120, 1000, 620].map((x, i) => ({ x, i }));   // x: 멈춰 설 자리(오른쪽 끝). 여기서 왼쪽으로 RUN만큼이 돌이 떨어지는 곳
  const CALM = 2.9, WARN = 0.85, FALL = 1.15, CYC = CALM + WARN + FALL;
  const T = (H.fall = { t0: 0, busy: false, wolves: null, dust: 0, sub: null, tok: null, slab: null, hits: 0 });
  Object.assign(AU.MAPS, { hide_fall: {
    name: "무너지는 실험 구역", bg: "bg_hideout_lab_1", bgs: ["bg_hideout_tunnel", "bg_hideout_lab_1", "bg_hideout_lab_2"], width: W_, safe: true, hidden: true, start: START, bgm: "boss",
    platforms: [{ x: 0, y: FLOOR, w: W_ }], ropes: [], spawns: [], portals: [],
    spots: [{ id: "esc_out", img: "ob_none", x: 110, kind: "investigate", manual: true, verb: "나가기", label: "갱도 입구", lines: [ST("앞쪽에서 바깥 공기가 들어옵니다. 네 사람이 한꺼번에 뛰어나갑니다.")], onDone: (W) => out(W) }],
    get hint() { return "◀ 왼쪽으로 달리세요. 카야가 멈추라고 하면 멈추세요"; },
    area: { x: 88, y: 50, desc: "무너지는 아지트입니다. 카야의 귀를 믿고 왼쪽 끝의 갱도 입구까지 함께 달리세요." }
  } });
  Object.defineProperty(AU.MAPS.hide_fall, "npcs", { enumerable: true, configurable: true, get: () => (AU.G && AU.G.S ? CREW : []) });
  AU.AREA_LINKS.push(["hide_boss", MAP], [MAP, "hide_exit"], ["gorge", "hide_exit"]);
  const out = (W) => { if (H.escapeStep() !== 1) return; AU.G.completeSpot("esc_out"); play("mon_trial_boss"); W.travel("hide_exit", 2380); };
  const phase = (W, z) => { const t = ((W.time - T.t0 + z.i * 1.7) % CYC + CYC) % CYC; return t < CALM ? "calm" : t < CALM + WARN ? "warn" : "fall"; };
  const zoneNow = (p) => ZONES.find((z) => p.x < z.x + 210 && p.x > z.x - RUN - 20);   // 지금 마주한 구간
  H.fallPhase = () => { const z = zoneNow(AU.World.player); return z ? { x: z.x, ph: phase(AU.World, z), left: CALM - (((AU.World.time - T.t0 + z.i * 1.7) % CYC + CYC) % CYC) } : null; };   // 시험용

  const FORK = 1480;   // 늑대들이 지나가는 곳
  const fork = (W) => H.scene(W, async (X) => {
    W.player.dir = -1; T.busy = true; F_().fall_fork = true;
    await X.say(KA, [
      ST("먼지 때문에 앞이 보이지 않습니다. 레오가 걸음을 멈추고 뒤를 돌아봅니다."),
      L(LEO, "이 앞은 갱도예요. 늑대가 있는 데잖아요! 돌아가서 다른 길을 찾아요."),
      L(KA, "돌아가면 안 돼요. 뒤쪽이 곧 떨어져요."),
      L(KA, "늑대는 벌써 뛰고 있어요. 전부 밖으로요.")]);
    T.slab = W.time; play("mon_trial_boss"); T.dust = W.time; await X.wait(1.1);
    await X.say(HERO, [ST("등 뒤의 천장이 무너져 내립니다. 돌아갈 길이 막혔습니다."), L(HERO, "갱도로!")]);
    T.wolves = W.time; play("mapchange"); await X.wait(3.4); T.wolves = null;
    await X.say(LEO, [
      ST("실험체 늑대들이 네 사람 곁을 지나쳐 달려갑니다. 한 마리도 물지 않습니다."),
      L(LEO, "우리를... 그냥 지나갔어요."),
      L(KA, "우리보다 저 안이 더 무서운 거예요.")]);
    T.t0 = W.time; T.busy = false;
  });
  const intro = (W) => H.scene(W, async (X) => {
    const met = F_().kaya_met; T.busy = true; W.player.dir = -1; await X.wait(0.4);
    await X.say(LEO, [
      ST("실험 구역의 선반이 쓰러집니다. 카야와 레오가 늙은 짐꾼을 부축하고 있습니다."),
      L(LEO, "여기예요! 할아버지가 다리를 다치셨어요!")].concat(met ? [] : [
      L(KA, "저는 카야예요. 레오하고 같이 갇혀 있었어요. 땅에 대면 소리가 들려요."),
      L(HERO, "인사는 나가서 해요. 지금은 뛰어야 해요!")], [
      L(HERO, "레오는 할아버지를 부축해 줘요. 앞은 제가 볼게요."),
      ST("카야가 나팔을 벽에 댑니다."),
      L(KA, "어디가 먼저 떨어질지 들려요. 제가 멈추라고 하면 멈추고, 지금이라고 하면 뛰세요.")]));
    F_().fall_seen = F_().kaya_met = true; T.t0 = W.time; T.busy = false; AU.G.save("escape"); AU.G.toast("카야가 '지금!'이라고 하면 왼쪽으로 달리세요. 돌에 맞아도 몇 걸음만 밀려납니다.", "info");
  });
  SC.on(MAP, {
    enter(W) {
      if (H.escapeStep() !== 1) return setTimeout(() => { if (here(MAP) && !W.trans) W.travel(H.escapeStep() === 2 ? "hide_exit" : H.escapeStep() === 0 ? "hide_boss" : "gorge", H.escapeStep() === 2 ? 2380 : H.escapeStep() === 0 ? 200 : 640); }, 400);
      T.t0 = W.time; T.busy = false; T.wolves = T.slab = null; T.hits = 0; T.tok = W.monsters; const p = W.player; CREW.forEach((n, i) => SC.place(n, Math.min(W_ - 40, p.x + GAP[i] - (F_().fall_seen ? 0 : 60))));
      if (!F_().fall_seen) intro(W); else { const z = zoneNow(p); if (z && p.x < z.x) { p.x = z.x + 60; } }   // 돌이 떨어지는 자리에 저장된 채로 들어오면 그 앞에서
    },
    tick(W) {
      if (T.tok !== W.monsters || H.escapeStep() !== 1) return; const p = W.player; CREW.forEach((n, i) => { SC.follow(n, GAP[i]); n.walkSpeed = 215; });
      if (W.isBlocked()) return;
      if (!F_().fall_fork && p.x < FORK) return fork(W);
      if (p.x < 170) { const sp = AU.MAPS.hide_fall.spots[0]; if (!T.busy) { T.busy = true; AU.UI.say(HERO, sp.lines, { end: () => out(W) }); } return; }
    }
  });
  // 돌에 맞았는지는 자주 살핌(장치의 0.1초 간격과 별개)
  setInterval(() => {
    const W = AU.World; if (!W || W.mapId !== MAP || T.tok !== W.monsters || T.busy || !W.player || W.isBlocked() || H.escapeStep() !== 1) return; const p = W.player, z = zoneNow(p); if (!z) return;
    if (p.x > z.x || p.x < z.x - RUN || phase(W, z) !== "fall" || W.time < (T.safe || 0)) return;
    const t = (((W.time - T.t0 + z.i * 1.7) % CYC + CYC) % CYC) - CALM - WARN; if (t < 0.3) return;   // 바닥에 닿을 때부터
    T.hits++; T.safe = W.time + 0.8; p.x = z.x + 55; p.vx = 0; p.flash = 0.35; p.dashT = 0; play("hit"); W.floater(p.x, p.y - 130, "앗!", "#FFD27A"); for (let i = 0; i < 3; i++) W.fx.push({ kind: "ring", x: p.x - 20 + i * 20, y: 584, t: 0, dur: 0.45, r: 60 + i * 12, color: "#B9AFA2" });
  }, 40);

  /* ---------- 그림: 떨어지는 돌, 먼지, 달려가는 늑대, 카야의 외침 ---------- */
  const seed = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
  AU.MAPS.hide_fall.deco = (ctx, W, layer) => {
    const t = W.time; if (H.escapeStep() !== 1 && H.escapeStep() !== 2) return;
    if (layer === "back") {
      for (const z of ZONES) { if (Math.abs(z.x - W.camX - 640) > 1100) continue; ctx.save(); ctx.fillStyle = "rgba(20,14,26,.42)"; ctx.beginPath(); ctx.ellipse(z.x - RUN / 2, FLOOR + 8, RUN / 2, 15, 0, 0, 7); ctx.fill(); ctx.restore(); for (let i = 0; i < 9; i++) H.stone(ctx, z.x - 14 - seed(i + z.i * 20) * (RUN - 30), FLOOR + 4 + (i % 3) * 9, 6 + seed(i * 3 + z.i) * 11, i); }
      if (T.slab) { const k = Math.min(1, (t - T.slab) / 0.7); if (!H.pile(ctx, "ob_stone_pile", FORK + 395, -160 + 772 * k * k, 380)) for (let i = 0; i < 22; i++) { const r = Math.floor(i / 8); H.stone(ctx, FORK + 250 + (i % 8) * 38 + (r % 2) * 18, -160 + (532 - r * 40 + (i % 3) * 8 + 160) * k * k, 28 + ((i * 5) % 4) * 6, i * 1.7); } }
    }
    if (layer === "front") {
      for (const z of ZONES) { const c = ((t - T.t0 + z.i * 1.7) % CYC + CYC) % CYC, ph = phase(W, z); if (T.busy || Math.abs(z.x - W.camX - 640) > 1100) continue;
        if (ph === "warn") { const k = (c - CALM) / WARN; ctx.save(); ctx.fillStyle = "rgba(200,188,170," + 0.5 * k + ")"; for (let i = 0; i < 26; i++) { const x = z.x - seed(i + z.i) * RUN, y = ((k * 1.4 + seed(i * 7)) % 1) * FLOOR; ctx.fillRect(x, y, 3, 9); } ctx.restore(); }
        if (ph === "fall") { const u = c - CALM - WARN; for (let i = 0; i < 15; i++) { const d = seed(i * 5 + z.i) * 0.5, q = (u - d + 0.12) / 0.42; if (q < 0) continue; const y = Math.min(FLOOR - 6 + (i % 3) * 8, -40 + 640 * q * q); H.stone(ctx, z.x - 16 - seed(i * 11 + z.i * 3) * (RUN - 30), y, 15 + seed(i * 2) * 17, q >= 1 ? i : i + t * 5); } } }
      if (T.wolves) { const q = t - T.wolves, im = ["mon_hide_beast_w1", "mon_hide_beast_w2", "mon_hide_beast_w3", "mon_hide_beast_w4"]; for (let i = 0; i < 6; i++) { const x = W.player.x + 860 + i * 125 + (i % 2) * 40 - q * 640, k = im[Math.floor(t * 11 + i) % 4]; if (!AU.Img.has(k)) continue; const m = AU.Img.get(k), w = 150 + (i % 3) * 14, h = w * m.naturalHeight / m.naturalWidth, y = FLOOR + 4 + (i % 3) * 13; ctx.save(); ctx.fillStyle = "rgba(20,10,30,.35)"; ctx.beginPath(); ctx.ellipse(x, y, w * 0.4, 7, 0, 0, 7); ctx.fill(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(m, -w / 2, -h - Math.abs(Math.sin(t * 9 + i)) * 7, w, h); ctx.restore(); } }
    }
    if (layer === "over") {   // 화면 전체의 먼지와 흔들림, 카야의 외침
      ctx.save(); for (let i = 0; i < 26; i++) { const x = (seed(i) * 1400 + t * (14 + i % 5 * 6)) % 1360 - 40 + W.camX, y = (seed(i * 3) * 720 + t * (60 + (i % 4) * 34)) % 720; ctx.fillStyle = "rgba(196,184,170," + (0.12 + 0.16 * seed(i * 9)) + ")"; ctx.beginPath(); ctx.arc(x, y, 2 + seed(i * 4) * 3, 0, 7); ctx.fill(); } ctx.restore();
      const z = !T.busy && !AU.UI.anyOpen() && zoneNow(W.player); if (!z) return; const ph = phase(W, z), inZone = W.player.x < z.x, go = ph === "calm", left = CALM - (((t - T.t0 + z.i * 1.7) % CYC + CYC) % CYC), late = go && left < 1 && !inZone;
      const tx = go ? (late ? "카야: 아직... 다음에요." : "카야: 지금!") : inZone ? "카야: 빨리요!" : "카야: 멈춰요!", col = go && !late ? "#2F7A4A" : late ? "#8A6A1E" : "#9A2F2F", cx = kaya.x, cy = FLOOR - 236;
      ctx.save(); ctx.font = "700 24px 'Gowun Dodum', 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const w = ctx.measureText(tx).width + 40, x = Math.max(W.camX + w / 2 + 12, Math.min(W.camX + 1268 - w / 2, cx)); ctx.fillStyle = "rgba(255,252,240,.96)"; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x - w / 2, cy - 24, w, 48, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.fillText(tx, x, cy + 1); ctx.restore();
    }
  };

  // 이어하기로 이 방에서 바로 시작하면 '맵 이동' 신호가 없으므로 여기서 장면을 차림
  SC.on("hide_study", { enter() { if (!H.staged()) H.studyRoom(true); } }); SC.on("hide_boss", { enter() { if (!H.staged()) H.bossRoom(); } });

  /* ---------- 길드에 들른 카야: 부두의 재회(q_h1g) 뒤부터. 막마다 필요할 때만 나오고 그 밖에는 인사만 ---------- */
  { const g = AU.MAPS.guild_hall, d = Object.getOwnPropertyDescriptor(g, "npcs"), base = () => (d.get ? d.get.call(g) : d.value), at = [{ id: "kaya", x: 800 }], ok = (q) => !!(q && q.q_h1g && q.q_h1g.state === "done");
    Object.defineProperty(g, "npcs", { enumerable: true, configurable: true, get: () => (S_() && ok(S_().quests) ? base().concat(at) : base()) }); }

  /* ---------- 예전 저장: 1막의 이야기가 바뀌었다는 안내(systems.js가 불러올 때 a1_notice를 켬) ---------- */
  const NOTE = { name: "1막의 이야기가 바뀌었습니다", portrait: "" };
  setInterval(() => {
    const W = AU.World, S = S_(); if (!W || !S || !S.flags.a1_notice || !W.player || W.trans || W.player.dead || AU.UI.anyOpen() || (AU.Prologue && AU.Prologue.on)) return;
    delete S.flags.a1_notice; S.flags.a1_new_end = true;
    AU.UI.say(NOTE, [ST("1막의 이야기가 바뀌었습니다. 레벨과 물건, 보상은 그대로입니다."),
      ST("연구원 비렌은 끝까지 악당이었고, 검은 병을 마신 채 결정 속에 굳었습니다."),
      ST("움브라는 쓰러지지 않았습니다. 파우스토스가 닫힌 문 너머로 데리고 북쪽으로 떠났습니다."),
      ST("갇혀 있던 카야라는 사람이 새 친구가 되었습니다. 돌이 늘 젖어서 왔다고 알려 준 사람도 카야입니다.")], { end: () => AU.G.save("story") });
  }, 700);
})();
