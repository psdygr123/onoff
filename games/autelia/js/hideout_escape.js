/* 1막 4장의 마지막 조작 장면: 무너지는 아지트(12-29)
   쇠문을 살핀 뒤(boss_door) 바로 이어짐. 오른쪽(실험 구역)에서 왼쪽(갱도 입구)으로 레오·카야·늙은 짐꾼과 함께 달림.
   카야가 돌이 갈라지는 소리를 듣고 "멈춰! / 지금! / 위로!"를 외치고, 플레이어가 직접 서고 달림. 돌에 맞으면 처음부터 다시(체력은 줄지 않음).
   같은 파일: 감방에 숨어 기다리는 세 사람, 길드에 들른 카야, 1막의 이야기가 바뀌었다는 안내(예전 저장, 한 번) */
window.AU = window.AU || {};
(function () {
  const H = AU.Hideout, SC = AU.Scene, L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true }), FLOOR = 590, MAP = "hide_fall";
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const LEO = { name: "레오", portrait: "pt_leo" }, KA = { name: "카야", portrait: "pt_kaya" };
  const S_ = () => AU.G && AU.G.S, F_ = () => S_().flags, play = (n) => { try { AU.Sfx.play(n); } catch (e) { /* 무시 */ } }, here = (m) => AU.World.mapId === m;

  /* ---------- 사람들 ---------- */
  Object.assign(AU.NPCS, {
    esc_leo: { name: "레오", title: "부두 짐꾼", sprite: "leo", stride: 28, portrait: "pt_leo", quests: [], get idle() { return here("hide_lab") ? ["카야 씨가 조용히 하래요. 벽 너머를 듣고 있어요.", "할아버지가 다리를 다치셨어요. 제가 부축할게요."] : here(MAP) ? ["할아버지는 제가 부축할게요!"] : ["하늘이 이렇게 넓었나요."]; } },
    kaya: { name: "카야", title: "귀가 밝은 사람", get sprite() { return here("hide_exit") && AU.Hideout.kayaListens && AU.Hideout.kayaListens() ? "npc_kaya_listen" : "npc_kaya"; }, get faceFix() { return this.sprite === "npc_kaya_listen" ? 1 : 0; }, stride: 26, portrait: "pt_kaya", scale: 0.94, quests: [], get idle() { return here("hide_lab") ? ["여긴 내가 듣고 있을게. 다녀와.", "이쪽으로 오는 사람은 없어. 아직은."] : here(MAP) ? ["내가 멈추라면 멈춰."] : here("guild_hall") ? ["손끝은 아직 까매. 어제보단 나아.", "여기 우물은 소리가 맑아. 마셔도 돼.", "다녀와. 발소리는 외워 뒀으니까."] : ["아직 듣고 있어."]; } },
    esc_porter: { name: "늙은 짐꾼", title: "부두", sprite: "npc_oldporter", stride: 29, portrait: "", quests: [], get idle() { return here("hide_lab") ? ["젊은이들이 고생이지. 나는 이 다리만 말을 들으면 되는데."] : ["고맙네. 정말 고맙네."]; } }
  });
  const leo = { id: "esc_leo", x: 0 }, kaya = { id: "kaya", x: 0 }, porter = { id: "esc_porter", x: 0 }, CREW = [kaya, leo, porter], GAP = [100, 205, 310];
  // 감방 앞에서 숨어 기다림: 카야를 만난 뒤부터 문을 살필 때까지
  const WAIT = [{ id: "kaya", x: 2160 }, { id: "esc_leo", x: 1950 }, { id: "esc_porter", x: 2262 }];
  Object.defineProperty(AU.MAPS.hide_lab, "npcs", { enumerable: true, configurable: true, get: () => (S_() && F_().kaya_met && H.escapeStep() < 1 ? WAIT : []) });

  /* 쇠창살 감방과 그 안의 세 사람(12-29). 처음에는 창살 너머로 보이고(카야는 앉아서 벽 너머를 듣고 있음), 자물쇠를 풀면 창살이 걷히고, '밖으로 나옵니다'에서 레오와 짐꾼이, '카야가 창살 밖으로'에서 카야가 걸어 나옴 */
  { const CX = 2050, CW = 330, K = CW / 500, X0 = CX - CW / 2, TOP = 442, BOT = 538, m = AU.MAPS.hide_lab, old = m.deco;
    const HOLE = [[74, 164], [214, 308], [368, 460]].map((h) => h.map((v) => X0 + v * K)), IN = [["leo", 0, 1950, 141], ["npc_oldporter", 1, 2262, 141], ["npc_kaya", 2, 2160, 133]], STEP = { leo: 26, npc_oldporter: 28, npc_kaya: 24 }; let out = {};   // STEP: 이만큼 걸을 때마다 걷기 그림의 다음 칸(보폭에 맞춘 값)
    const at = (re) => { const d = AU.UI.dialog; if (!d || !d.lines) return false; const k = d.lines.findIndex((l) => re.test(typeof l === "string" ? l : (l && l.t) || "")); return k >= 0 && d.i >= k; };
    m.deco = (ctx, W, layer) => {
      if (old) old(ctx, W, layer); if ((layer !== "back" && layer !== "front") || !S_()) return; const q = S_().quests.q_h1c, inside = !F_().kaya_met && !!q && q.state === "active", now = performance.now();
      if (layer === "back") { const im = AU.Img.has("ob_lab_cell") && AU.Img.get("ob_lab_cell"); if (im) { const h = CW * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, X0, FLOOR + 6 - h, CW, h); } }
      if (!inside) { out = {}; return; } if (!AU.UI.dialog) out = {}; else { if (!out.key && at(/자물쇠를 풉니다/)) out.key = now; if (!out.a && at(/^레오와 늙은 짐꾼이 밖으로 나옵니다/)) out.a = now; if (!out.b && at(/^카야가 창살 밖으로/)) out.b = now; }
      for (const [key, i, x1, h] of IN) { const t0 = key === "npc_kaya" ? out.b : out.a, [a, b] = HOLE[i], x0 = (a + b) / 2, len = Math.abs(x1 - x0), k = t0 ? Math.min(1, (now - t0) / 1000 * 95 / Math.max(40, len)) : 0, walk = k > 0 && k < 1 && len > 20; if ((layer === "front") !== (k > 0)) continue;
        const face = W.player.x < x0 ? -1 : 1; ctx.save();
        if (!k) { ctx.beginPath(); ctx.rect(a, TOP, b - a, BOT - TOP); ctx.clip(); if (key === "npc_kaya" && AU.Img.has("npc_kaya_listen")) W.sprite(ctx, "npc_kaya_listen", x0 + 2, BOT + 1, h, 1, 0); else W.sprite(ctx, key, x0 + (key === "npc_kaya" ? 6 : 0), TOP + 14 + h, h, key === "npc_kaya" ? 1 : face, 0); ctx.fillStyle = "rgba(24,14,34,.34)"; ctx.fillRect(a, TOP, b - a, BOT - TOP); }
        else { const wk = walk && AU.Img.has(key + "_walk"), x = x0 + (x1 - x0) * k; W.sprite(ctx, wk ? key + "_walk" : key, x, FLOOR + 2 - (walk && !wk ? Math.abs(Math.sin(now / 130)) * 3 : 0), h, walk ? Math.sign(x1 - x0) : W.player.x < x ? -1 : 1, wk ? Math.floor(len * k / STEP[key]) % 4 : 0); }
        ctx.restore(); }
      if (layer === "back" && AU.Img.has("ob_lab_cell_bars")) { const k = out.key ? Math.min(1, (now - out.key) / 600) : 0, im = AU.Img.get("ob_lab_cell_bars"), h = CW * im.naturalHeight / im.naturalWidth; if (k < 1) { ctx.save(); ctx.globalAlpha = 1 - k; ctx.drawImage(im, X0, FLOOR + 6 - h, CW, h); ctx.restore(); } }
    }; }

  /* ---------- 무너지는 길: 카야의 말을 듣고 직접 서고 달림 ----------
     지나가면 부르는 자리(CALLS)가 차례로 있음. "멈춰!" → 앞쪽(edge부터 왼쪽)에 돌이 쏟아짐 → "지금!" → 잠시 뒤 서 있던 자리에 돌이 떨어짐.
     w: 멈추라는 말을 듣고 멈출 때까지의 여유(초), hold: 돌이 쏟아지는 시간, go: "지금!" 뒤 서 있던 자리가 무너질 때까지(초). 뒤로 갈수록 짧아짐. up: 바닥이 꺼지므로 발판으로 뛰어오르는 곳
     돌에 맞거나 꺼진 바닥을 밟으면 처음(START)부터. 체력은 줄지 않고, 실패할 때마다 여유가 조금씩 늘어남 */
  const W_ = 3835, START = (H.FALL_X = 3620), V = 180, PIT = [1900, 2360], DECK = 520;
  const CALLS = [{ x: 3360, w: 1.05, hold: 1.2, go: 1.7 }, { x: 2990, w: 0.95, hold: 0.9, go: 1.55 }, { x: 2640, up: true, t: 2.3 }, { x: 1730, w: 0.85, hold: 1.5, go: 1.4 }, { x: 1390, w: 0.78, hold: 0.7, go: 1.3 }, { x: 1030, w: 0.67, hold: 1.2, go: 1.2 }, { after: 140, w: 0.58, hold: 0.8, go: 1.1 }];
  const T = (H.fall = { clk: 0, last: 0, i: 0, s: null, busy: false, tries: 0, rub: [], pit: null, fade: null, say: null, tok: null });
  H.CALLS = CALLS; const ease1 = () => Math.min(1.45, 1 + T.tries * 0.12);
  Object.assign(AU.MAPS, { hide_fall: {
    name: "무너지는 실험 구역", bg: "bg_hideout_lab_1", bgs: ["bg_hideout_tunnel", "bg_hideout_lab_1", "bg_hideout_lab_2"], width: W_, safe: true, hidden: true, shortNames: true, start: START, bgm: "boss",
    get noTalk() { return T.busy ? " " : "'멈춰!'에는 서고 '지금!'에는 달리세요"; },   // 달리는 동안 말 걸기 안내 대신 보이는 한 줄
    platforms: [{ x: 0, y: FLOOR, w: W_ }, { x: PIT[0] - 6, y: DECK, w: 240, thin: true }, { x: PIT[0] + 232, y: DECK, w: 240, thin: true }], ropes: [], spawns: [], portals: [],
    spots: [{ id: "esc_out", img: "ob_none", x: 110, kind: "investigate", manual: true, verb: "나가기", label: "갱도 입구", lines: [ST("앞쪽에서 바깥 공기가 들어옵니다. 네 사람이 한꺼번에 뛰어나갑니다.")], onDone: (W) => out(W) }],
    get hint() { return "◀ 카야가 '지금!'이라고 하면 달리고 '멈춰!'라고 하면 서세요. 돌에 맞으면 처음부터"; },
    area: { x: 88, y: 50, desc: "무너지는 아지트입니다. 카야의 말을 듣고 서고 달리며 왼쪽 끝의 갱도 입구까지 빠져나가세요." }
  } });
  Object.defineProperty(AU.MAPS.hide_fall, "npcs", { enumerable: true, configurable: true, get: () => (AU.G && AU.G.S ? CREW : []) });
  AU.AREA_LINKS.push(["hide_boss", MAP], [MAP, "hide_exit"], ["gorge", "hide_exit"]);
  const out = (W) => { if (H.escapeStep() !== 1) return; AU.G.completeSpot("esc_out"); play("mon_trial_boss"); W.travel("hide_exit", 2380); };
  // 이 장면만의 시계: 창을 열거나 대화 중이면 멈춤
  const clock = (W) => { const d = W.time - T.last; T.last = W.time; if (d > 0 && d < 1 && !T.busy && !W.isBlocked()) T.clk += d; return T.clk; };
  const LEAD = [-58, 72, 138];   // 카야는 바로 앞, 레오와 짐꾼은 뒤
  const goTo = (n, x, sp) => { if (n.walkIn == null) { n.walkIn = n.x; n._step = 0; n.patrol = [n.x, n.x]; } n._home = x; n.walkSpeed = sp; };
  const reset = (W) => { const p = W.player; p.x = START; p.y = FLOOR; p.vx = p.vy = 0; p.dir = -1; p.dashT = 0; W.virt = null; W.camX = Math.max(0, Math.min(W_ - 1280, START - 640)); T.i = 0; T.s = null; T.pit = null; T.rub = []; T.fade = null; T.idle = 0; CREW.forEach((n, i) => { SC.place(n, Math.min(W_ - 30, START + LEAD[i])); n.npcY = undefined; }); };
  const callOut = (t, c, dur) => { T.say = { t, c, a: T.clk, b: T.clk + (dur || 99) }; };
  H.fallState = () => ({ i: T.i, kind: T.s && T.s.kind, clk: T.clk, s: T.s, busy: T.busy, tries: T.tries, pit: T.pit });   // 시험용

  const fail = (W, how) => { T.busy = true; T.tries++; H.scene(W, async (X) => {
    const p = W.player; T.say = null; p.vx = 0; p.dashT = 0; p.flash = 0.4; play("hit"); if (how === "rock") { T.hit = { t: W.time, x: p.x, y: p.y }; H.dust(W, p.x, 586, 44, 12); }
    await X.wait(0.45); T.fade = { t: W.time, d: 1 }; play("collapse"); await X.wait(0.55); T.hit = null; reset(W); T.fade = { t: W.time, d: -1 }; await X.wait(0.4); T.fade = null; T.busy = false; T.last = W.time;
    callOut(["다시. 내 말만 들어.", "괜찮아. 처음부터.", "서두르지 마. 내가 말할 때만."][(T.tries - 1) % 3], "#8A6A1E", 1.5);
  }); };
  // 처음 한 번: 카야의 설명 → 안내 창(두 번째 잠입의 안내와 같은 틀: 그림 세 장). 실패한 뒤에는 둘 다 건너뜀
  H.escapeGuide = () => new Promise((res) => {
    const UI = AU.UI, F = F_(); if (F.escape_guide || UI.modal || !UI.modalEl) return res(); F.escape_guide = true;
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, key = (k) => (AU.keyLabel ? AU.keyLabel(AU.Input.bindings[k]) : k);
    const w = UI.modalEl, box = el("div", "panel modal restnote review-step stealthguide pushguide"), cards = el("div", "pg-cards"), ul = el("ul", "sg-list"), ch = el("div", "choices"), b = el("button", "btn primary", "알겠어요");
    const close = () => { UI.modal = false; w.classList.add("hidden"); w.innerHTML = ""; AU.G.save("escape"); res(); };
    // 그림 세 장: 카야의 외침마다 어떻게 움직이는지(상자 밀기 안내와 같은 틀)
    [["out", "stop", "'멈춰!'", "바로 서세요. 조금 앞에 돌이 쏟아져요."], ["safe", "go", "'지금!'", "바로 달리세요. 서 있던 자리에도 돌이 떨어져요."], ["move", "up", "'위로!'", "바닥이 꺼져요. 나무 발판으로 뛰어올라 건너세요."]].forEach(([c, k, t, d]) => { const e = el("div", "pg-card pg-" + c); e.append(guidePic(k), el("b", "", t), el("span", "", d)); cards.append(e); });
    [["움직이기", "[" + key("left") + (AU.TOUCH ? "]를" : "] 키를") + " 누르면 달리고, 손을 떼면 바로 서요. [" + key("jump") + (AU.TOUCH ? "]으로" : "] 키로") + " 발판에 올라요."],
      ["실패하면", "돌에 맞거나 꺼진 바닥에 빠지면 처음부터 다시 달려요. 체력과 물건은 그대로예요."]].forEach(([t, d]) => { const li = el("li"); li.append(el("b", "", t), el("span", "", d)); ul.append(li); });
    b.type = "button"; b.addEventListener("click", close); ch.append(b); box.append(el("h3", "", "탈출: 카야의 말 듣고 달리기"), cards, ul, ch); UI.modal = true; w.classList.remove("hidden"); w.innerHTML = ""; w.append(box); setTimeout(() => b.focus && b.focus(), 30);
  });
  const guidePic = (kind) => {
    const c = document.createElement("canvas"); c.width = 520; c.height = 300; const x = c.getContext("2d"), G = 262;
    const draw = () => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 520, 300); const g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, "#4A4866"); g.addColorStop(0.8, "#6B5C74"); g.addColorStop(0.81, "#51424F"); g.addColorStop(1, "#3B2F3C"); x.fillStyle = g; x.fillRect(0, 0, 520, 300);
      const W = AU.World, hero = (n, px, py) => { const s = "pc_player_" + AU.Profile.gender() + (n === "idle" ? "_actions" : "_locomotion"); if (AU.PArt && AU.PArt.spr && AU.Img.has(s)) AU.PArt.spr(x, s, n, px, py, -1, 1.02); };
      const ka = (walk, px, py) => { const k = walk && AU.Img.has("npc_kaya_walk") ? "npc_kaya_walk" : "npc_kaya"; if (AU.Img.has(k)) W.sprite(x, k, px, py, 146, -1, k === "npc_kaya" ? 0 : 1); };
      const pile = (a, n) => { for (let i = 0; i < n; i++) H.stone(x, a + (i * 0.618 % 1) * 130, G + 2 + (i % 2) * 14, 24 + seed(i * 2.3) * 16, i); }, fall = (a, n) => { for (let i = 0; i < n; i++) { const px = a + (i + 0.5) / n * 130, py = 44 + seed(i * 7.1) * 140, r = 26 + seed(i * 3) * 16; x.strokeStyle = "rgba(240,226,206,.45)"; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py - r - 34); x.lineTo(px, py - r); x.stroke(); H.stone(x, px, py, r, i * 1.7); } };
      if (kind === "stop") { pile(24, 7); fall(24, 5); ka(false, 232, G); hero("idle", 330, G); }
      if (kind === "go") { pile(368, 6); fall(368, 5); ka(true, 116, G); hero("walk1", 232, G); }
      if (kind === "up") {
        x.fillStyle = "#0B0610"; x.beginPath(); x.moveTo(60, G - 16); for (let i = 0; i <= 14; i++) x.lineTo(60 + i * 24, G - 18 + seed(i * 1.7) * 9); x.lineTo(382, 300); x.lineTo(78, 300); x.closePath(); x.fill(); for (let i = 0; i < 6; i++) H.stone(x, 100 + i * 48, G + 14 + seed(i * 5) * 18, 18 + seed(i) * 12, i * 1.3);
        for (const px of [84, 300]) { x.strokeStyle = "#A67C50"; x.lineWidth = 5; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 214); x.stroke(); } x.fillStyle = "#8A6238"; x.fillRect(66, 208, 252, 15); x.strokeStyle = "#3C2817"; x.lineWidth = 3; x.strokeRect(66, 208, 252, 15); ka(false, 160, 210); hero("jump_up", 398, 226);
      }
      const [t, bg, tx] = kind === "stop" ? ["멈춰!", "#B02A2A", 232] : kind === "go" ? ["지금!", "#2F7A4A", 116] : ["위로!", "#9A2F2F", 160], ty = kind === "up" ? 34 : 74;   // 게임에서 카야 머리 위에 뜨는 것과 같은 말풍선
      x.font = "700 32px 'Gowun Dodum', 'Noto Sans KR', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = bg; x.strokeStyle = "#FFF8E6"; x.lineWidth = 4; x.beginPath(); x.roundRect(tx - 56, ty - 25, 112, 50, 13); x.fill(); x.stroke(); x.fillStyle = "#fff"; x.fillText(t, tx, ty + 1); x.textBaseline = "alphabetic";
      if (kind === "go") { x.strokeStyle = "#FFE3A0"; x.lineWidth = 7; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(318, 74); x.lineTo(214, 74); x.moveTo(236, 54); x.lineTo(212, 74); x.lineTo(236, 94); x.stroke(); }
    };
    draw(); let n = 0; const iv = setInterval(() => { if (!c.isConnected || ++n > 20) return clearInterval(iv); draw(); }, 300);   // 늦게 온 그림도 채워지게
    return c;
  };
  const intro = (W) => H.scene(W, async (X) => {
    const met = F_().kaya_met; T.busy = true; W.player.dir = -1; await X.wait(0.4);
    await X.say(LEO, [
      ST("실험 구역의 선반이 쓰러집니다. 레오가 늙은 짐꾼을 부축하고 서 있습니다."),
      L(LEO, "여기예요! 입구까지 달려야 하는데, 돌이 자꾸 떨어져요!")].concat(met ? [] : [
      L(KA, "카야. 레오랑 같이 갇혀 있었어. 난 벽 너머 소리가 들려."),
      L(HERO, "인사는 나가서 해요. 지금은 뛰어야 해요!")], [
      L(HERO, "레오는 할아버지를 부탁해요. 카야 씨, 어디가 먼저 떨어질지 들려요?"),
      ST("카야가 벽에 손바닥을 대고 눈을 감습니다."),
      L(KA, "들려. 돌은 떨어지기 전에 갈라지는 소리부터 나."),
      L(KA, "내가 앞에 설게. '멈춰' 하면 서. '지금' 하면 뛰어."),
      L(KA, "'위로' 하면 발판으로 올라가. 거긴 바닥이 꺼져."),
      L(LEO, "늦으면요?"),
      L(KA, "깔려.")]));
    await X.until(() => !AU.UI.anyOpen()); await H.escapeGuide(); F_().fall_seen = F_().kaya_met = true; reset(W); T.busy = false; T.last = W.time; callOut("따라와.", "#2F7A4A", 1.2); AU.G.save("escape");
  });
  SC.on(MAP, {
    enter(W) {
      if (H.escapeStep() !== 1) return setTimeout(() => { if (here(MAP) && !W.trans) W.travel(H.escapeStep() === 2 ? "hide_exit" : H.escapeStep() === 0 ? "hide_boss" : "gorge", H.escapeStep() === 2 ? 2380 : H.escapeStep() === 0 ? 200 : 640); }, 400);
      T.tok = W.monsters; T.last = W.time; T.busy = false; T.hit = null; T.say = null; T.tries = 0; reset(W);   // 달리다 끈 저장도 처음 자리에서
      if (!F_().fall_seen) intro(W); else callOut("처음부터. 내 말 듣고 움직여.", "#8A6A1E", 1.8);
    },
    tick(W) {
      if (T.tok !== W.monsters || H.escapeStep() !== 1 || W.isBlocked() || T.busy) return;
      if (W.player.x < 170) { T.busy = true; T.say = null; AU.UI.say(HERO, AU.MAPS.hide_fall.spots[0].lines, { end: () => out(W) }); }
    }
  });
  // 부르고, 떨어뜨리고, 맞았는지 보는 일은 자주 살핌(장치의 0.1초 간격과 별개)
  const beat = (H.fallBeat = () => {
    const W = AU.World; if (!W || W.mapId !== MAP || T.tok !== W.monsters || !W.player || H.escapeStep() !== 1) return; const p = W.player, t = clock(W);
    if (!T.busy) crew(W); if (T.busy || W.isBlocked()) return;
    const c = CALLS[T.i], s = T.s, k = ease1(), low = p.y > FLOOR - 6;
    if (T.pit && t > T.pit.b && low && p.x > PIT[0] + 14 && p.x < PIT[1] - 14) return fail(W, "pit");   // 꺼진 바닥
    if (s && s.kind === "stop") {
      if (t >= s.land && !s.hit) { s.hit = true; play("collapse"); }
      if (t >= s.land && p.x < s.edge - 6) return fail(W, "rock");
      if (t >= s.land + s.c.hold) { T.rub.push([s.edge, s.edge - s.wide]); T.s = { kind: "go", t, x: p.x, c: s.c, land: t + s.c.go * k }; T.i++; callOut("지금!", "#2F7A4A", s.c.go * k); play("accept"); }
      return;
    }
    if (s && s.kind === "go") {
      if (t >= s.land) { if (p.x > s.x - 70) return fail(W, "rock"); T.rub.push([s.x + 200, s.x - 70]); play("collapse"); T.s = null; if (c && c.after) { T.late = s; startStop(W, c, t, k); } }
      else if (c && c.after && p.x < s.x - c.after) { T.late = s; startStop(W, c, t, k); return; }
      return;   // "지금!"이 끝나기 전에는 다음 말을 하지 않음(마지막의 바로 이어지는 "멈춰!"만 예외)
    }
    if (c && !c.after && p.x < c.x) { if (c.up) { T.i++; T.pit = { a: t, b: t + c.t * k }; callOut("위로! 바닥이 꺼져!", "#9A2F2F", 3); play("warn"); } else startStop(W, c, t, k); return; }
    T.idle = Math.abs(p.vx) < 5 ? (T.idle || 0) + 0.04 : 0; if (T.idle > 2.5) { T.idle = 0; callOut("뭐 해. 뛰어.", "#8A6A1E", 1.4); }
  });
  setInterval(beat, 40);
  const startStop = (W, c, t, k) => { const p = W.player, edge = p.x - V * c.w * k - 20; T.s = { kind: "stop", t, c, edge, wide: 270, land: t + c.w * k + 0.3 }; callOut("멈춰!", "#B02A2A"); play("warn"); };
  // 세 사람: 평소에는 주인공 곁, "멈춰!"에는 그 자리에, "지금!"에는 먼저 달려 나감(늦으면 앞에서 기다림). 발판 위에서는 발판 높이로
  // 나란히 달릴 때는 자리를 지나친 곳을 목표로 두고 빠르기만 맞춤. 자리에 닿을 때마다 서면 서 있는 그림과 걷는 그림이 번갈아 깜빡임
  const between = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const follow = (n, lead, p) => {
    const off = n.x - lead, go = p.vx < -5; if (!n._run) { if (off > 14) n._run = true; else return; }
    if (go && off > -170) goTo(n, Math.max(120, lead - 60), between(-p.vx + off * 3, 100, 240)); else if (off > 4) goTo(n, lead, between(off * 5, 90, 205)); else { n._run = false; goTo(n, n.x, 0); }
  };
  const crew = (W) => {
    const p = W.player, s = T.s; CREW.forEach((n, i) => {
      const side = p.x + LEAD[i], spot = s && s.kind === "go" ? s.x - 96 - (2 - i) * 34 : Infinity;
      if (s && s.kind === "stop") { n._run = false; goTo(n, i ? n.x : Math.min(n.x, s.edge + 24), 225); }   // 카야만 돌이 쏟아질 자리 바로 앞에 나가 섬
      else if (spot < side && n.x > spot && p.vx > -5) { n._run = true; goTo(n, spot, 235); }   // 주인공이 달리기 시작하면 앞에서 서지 않고 그대로 함께 달림
      else follow(n, Math.max(120, side), p);
      const a = PIT[0] - 30, b = PIT[1] + 30, up = T.i > 2 || T.pit; let y = FLOOR; if (up && n.x > a && n.x < b) { const e = Math.min(1, Math.min(n.x - a, b - n.x) / 46); y = FLOOR - (FLOOR - DECK) * e - Math.sin(e * Math.PI) * 26; } n.npcY = y;
    });
  };

  /* ---------- 그림: 갈라지는 천장, 떨어지는 돌, 꺼진 바닥, 먼지, 카야의 외침 ---------- */
  const seed = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
  const crackDust = (ctx, x0, x1, k, n) => { ctx.save(); ctx.fillStyle = "rgba(205,192,172," + 0.6 * Math.min(1, k * 2) + ")"; for (let i = 0; i < n; i++) { const x = x1 + seed(i * 3.7) * (x0 - x1), y = ((k * 1.8 + seed(i * 7)) % 1) * FLOOR; ctx.fillRect(x, y, 3, 10); } for (let i = 0; i < 7; i++) { const x = x1 + (i + 0.5) / 7 * (x0 - x1), y = FLOOR * Math.pow(k, 2.2) * (0.5 + seed(i * 13) * 0.5); H.stone(ctx, x, y - 10, 5 + seed(i) * 5, i + k * 6); } ctx.restore(); };
  const rocks = (ctx, x0, x1, u, dur, id) => { const n = Math.round((x0 - x1) / 17); for (let i = 0; i < n; i++) { const d = i < n * 0.55 ? seed(i * 5 + id) * 0.16 : seed(i * 5 + id) * dur, q = (u - d + 0.34) / 0.38; if (q < 0) continue; const y = Math.min(FLOOR - 8 + (i % 3) * 9, -40 + 640 * q * q); H.stone(ctx, x1 + 14 + ((i * 0.618) % 1) * (x0 - x1 - 28), y, 15 + seed(i * 2 + id) * 18, q >= 1 ? i : i + u * 5); } };
  AU.MAPS.hide_fall.deco = (ctx, W, layer) => {
    if (H.escapeStep() !== 1 && H.escapeStep() !== 2) return; const t = clock(W), s = T.s;
    if (layer === "back") {
      H.pile(ctx, "ob_stone_pile", W_ - 62, FLOOR + 14, 300);   // 등 뒤: 안쪽 방에서 나온 길은 이미 막힘
      for (const [a, b] of T.rub) { const n = Math.round((a - b) / 22); for (let i = 0; i < n; i++) H.stone(ctx, b + seed(i * 11 + a) * (a - b), FLOOR + 5 + (i % 3) * 9, 6 + seed(i * 3 + b) * 12, i); }
      const g = T.pit, f = g ? Math.max(0, Math.min(1, (t - g.b) / 0.45)) : 0;
      if (g && t > g.a) { const k = Math.min(1, (t - g.a) / (g.b - g.a)); ctx.save(); ctx.strokeStyle = "rgba(14,8,18," + (0.35 + 0.6 * k) + ")"; ctx.lineWidth = 2 + 2.5 * k; ctx.lineJoin = "round"; for (let j = 0; j < 3; j++) { ctx.beginPath(); const L0 = PIT[1] - 10, len = (PIT[1] - PIT[0] - 20) * Math.min(1, k * 1.7 - j * 0.12); for (let x = 0; x <= len; x += 24) ctx.lineTo(L0 - x, FLOOR + 6 + j * 16 + (seed(x + j * 50) - 0.5) * 15); ctx.stroke(); } ctx.restore(); }
      if (f > 0) { ctx.save(); ctx.globalAlpha = f; const pts = [], side = (x, d) => { for (let i = 0; i <= 5; i++) pts.push([x + d * (4 + seed(x + i * 3.1) * 20 + i * 2), FLOOR + 2 + (d > 0 ? 5 - i : i) * 25]); };
        const rim = []; for (let x = PIT[0] + 14; x <= PIT[1] - 14; x += 21) rim.push([x, FLOOR - 1 + seed(x * 1.3) * 10]); side(PIT[0], 1); pts.push(...rim); side(PIT[1], -1);
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); const q = ctx.createLinearGradient(0, FLOOR, 0, 725); q.addColorStop(0, "#3A2A3E"); q.addColorStop(0.16, "#1D1224"); q.addColorStop(0.55, "#0B0610"); q.addColorStop(1, "#050208"); ctx.fillStyle = q; ctx.fill(); ctx.lineJoin = "round"; ctx.strokeStyle = "#1A1020"; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = "rgba(168,146,160,.55)"; ctx.lineWidth = 2; ctx.beginPath(); rim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 3) : ctx.moveTo(x, y - 3))); ctx.stroke();
        for (let i = 0; i < 16; i++) { const l = i % 2, e = seed(i * 5.3); H.stone(ctx, l ? PIT[0] + 2 + e * 26 : PIT[1] - 2 - e * 26, FLOOR + 6 + (i >> 1) * 13, 13 + seed(i * 2.2) * 11, i * 1.3); }
        if (t - g.b < 1.2) for (let i = 0; i < 16; i++) { const u = t - g.b - seed(i) * 0.25; if (u > 0) H.stone(ctx, PIT[0] + 20 + seed(i * 9) * (PIT[1] - PIT[0] - 40), FLOOR + 14 + 420 * u * u, 13 + seed(i * 3) * 14, i + u * 4); } ctx.restore(); }
      for (const x of [PIT[0] + 16, PIT[0] + 233, PIT[1] - 14]) { ctx.save(); ctx.strokeStyle = "#2A1D18"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, DECK + 6); ctx.stroke(); ctx.strokeStyle = "#8A6440"; ctx.lineWidth = 2.4; ctx.setLineDash([9, 6]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, DECK + 6); ctx.stroke(); ctx.restore(); }   // 천장에 매단 발판
    }
    if (layer === "front") {
      if (s && s.kind === "stop") { if (t < s.land - 0.05) crackDust(ctx, s.edge, s.edge - s.wide, Math.min(1, (t - s.t) / (s.land - s.t)), 30); rocks(ctx, s.edge, s.edge - s.wide, t - s.land, s.c.hold - 0.3, T.i); }
      for (const g of [s && s.kind === "go" ? s : null, s && s.kind === "stop" ? T.late : null]) if (g && t < g.land + 0.7) { const a = g.x + 200, b = g.x - 70, h = g.land - g.t; if (t > g.t + h * 0.3 && t < g.land) crackDust(ctx, a, b, (t - g.t - h * 0.3) / (h * 0.7), 26); rocks(ctx, a, b, t - g.land, 0.3, 40 + T.i); }
      if (T.hit) { const u = Math.min(1, (W.time - T.hit.t) / 0.16); H.stone(ctx, T.hit.x - 20, T.hit.y - 150 - 160 * (1 - u), 40, 0.6); H.stone(ctx, T.hit.x + 34, T.hit.y - 20 - 260 * (1 - u), 30, 2.1); H.stone(ctx, T.hit.x - 52, T.hit.y - 14 - 220 * (1 - u), 26, 1.2); }
    }
    if (layer === "over") {
      const r = W.time; ctx.save(); for (let i = 0; i < 26; i++) { const x = (seed(i) * 1400 + r * (14 + i % 5 * 6)) % 1360 - 40 + W.camX, y = (seed(i * 3) * 720 + r * (60 + (i % 4) * 34)) % 720; ctx.fillStyle = "rgba(196,184,170," + (0.12 + 0.16 * seed(i * 9)) + ")"; ctx.beginPath(); ctx.arc(x, y, 2 + seed(i * 4) * 3, 0, 7); ctx.fill(); } ctx.restore();
      const m = T.say; if (m && !T.busy && !AU.UI.anyOpen() && t < m.b) {
        const big = m.t.length < 5, pop = 1 + 0.25 * Math.max(0, 1 - (t - m.a) / 0.16), size = big ? 46 : 28; ctx.save(); ctx.font = "700 " + size + "px 'Gowun Dodum', 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const w = ctx.measureText(m.t).width + 52, hh = size + 30, x = Math.max(W.camX + w / 2 + 12, Math.min(W.camX + 1268 - w / 2, kaya.x)), y = (kaya.npcY || FLOOR) - 214;
        ctx.translate(x, y); ctx.scale(pop, pop); ctx.fillStyle = big ? m.c : "rgba(255,252,240,.97)"; ctx.strokeStyle = big ? "#FFF8E6" : m.c; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-w / 2, -hh / 2, w, hh, 18); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-13, hh / 2 - 1); ctx.lineTo(0, hh / 2 + 17); ctx.lineTo(13, hh / 2 - 1); ctx.fill(); ctx.fillStyle = big ? "#FFFFFF" : m.c; ctx.fillText(m.t, 0, 2); ctx.restore();
      }
      if (T.fade) { const u = Math.min(1, (W.time - T.fade.t) / 0.4); ctx.save(); ctx.fillStyle = "rgba(10,6,14," + (T.fade.d > 0 ? u : 1 - u) + ")"; ctx.fillRect(W.camX - 40, -40, 1360, 800); ctx.restore(); }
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
      ST("파우스토스는 아지트를 무너뜨리고 빠져나갔습니다. 움브라는 1막에 나오지 않고, 나중에 처음 만나게 됩니다."),
      ST("갇혀 있던 카야가 함께 탈출해 새 친구가 되었습니다. 돌이 늘 젖어서 왔다고 알려 준 사람도 카야입니다.")], { end: () => AU.G.save("story") });
  }, 700);
})();
