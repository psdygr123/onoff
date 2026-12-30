/* 1막 4장 끝: 파우스토스의 연구실(hide_study) → 아지트 심부의 안쪽 방(hide_boss)
   연구실: 파우스토스와 비렌이 서서 주인공을 맞음(대사) → 비렌과 끝까지 싸움 → 파우스토스가 먼저 안쪽 방으로 걸어 나가고 비렌이 절뚝이며 뒤따름(study_left)
   안쪽 방: 파우스토스가 비렌에게 주사를 놓음(꺼내 듦 → 꽂음 → 밀어 넣음 → 핏줄이 번짐 → 등불이 꺼짐 → 변함) → 그 사이 쇠문으로 걸어 나감 → 변형된 비렌과 싸움
           → 비렌이 검은 병을 마시고 결정 속에 굳음 → 잠긴 쇠문(파우스토스는 이미 나감) → 아지트가 무너짐 → 탈출(hideout_escape.js)
   파우스토스는 한 무리의 우두머리: 어느 장면에서도 뛰거나 당황하지 않음(12-29 사용자 지시)
   장면이 이어지는 동안(W.cut)에는 주인공과 적이 모두 멈추고, 걷기·주사·그림자는 W.time으로 움직여 다른 창을 열면 함께 멈춤.
   깃발: study_met(첫 대사를 봄) · study_left(둘이 안쪽 방으로 감) · viren_mutated(변형됨) · viren_crystal(굳음). 장면 도중에 끄면 그 장면의 처음부터 다시 */
window.AU = window.AU || {};
(function () {
  const H = AU.Hideout, FLOOR = 590, HOME = 1140, L = (npc, t) => ({ npc, t }), ST = (t) => ({ npc: { name: "", portrait: "" }, t, stage: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const FA = { name: "파우스토스", portrait: "pt_faustos" };
  const RES = { name: "연구원 비렌", portrait: "pt_researcher" }, MUT = { name: "변형된 비렌", portrait: "pt_researcher" };
  Object.assign(AU.ASSETS, {   // 쇠문은 아직 임시 그림(12-29). 그림을 바꿀 때는 같은 이름의 파일만 바꾸면 됨. cut_inject는 주사 장면에 화면 가득(1280×720) 나오는 그림
    fa_inject: { path: "assets/char/faustos_inject.webp", frames: 9, optional: true },   // 0 뒤로 감춘 주사기 · 1 꺼내 듦 · 2 꽂음 · 3 밀어 넣음 · 4 빈손으로 섬 · 5~8 걸음
    fa_candle: { path: "assets/char/faustos_candle.webp", frames: 5, optional: true },   // 촛대를 든 파우스토스: 0 몸을 숙여 비춤 · 1~4 걸음(2는 서 있을 때도 씀). 칸 크기와 발 자리는 fa_inject와 같음
    viren_crystal: { path: "assets/char/viren_crystal.webp", optional: true },   // 검은 결정이 되어 굳은 비렌
    viren_scene: { path: "assets/char/viren_scene.webp", frames: 3, optional: true },   // 무릎 꿇은 비렌: 0 앞치마를 붙듦 · 1 핏줄이 번짐 · 2 부풀어 오름
    cut_brand_lamp: { path: "assets/cut/brand_lamp.webp", optional: true }, cut_brand_lamp_f: { path: "assets/cut/brand_lamp_f.webp", optional: true },
    cut_inject: { path: "assets/cut/inject.webp", optional: true },
    ob_syringe: { path: "assets/object/syringe.webp", frames: 5, optional: true }, ob_door_iron: { path: "assets/object/door_iron.webp", optional: true }, ob_hide_stones: { path: "assets/object/hide_stones.webp", optional: true },
    ob_stone_pile: { path: "assets/object/stone_pile.webp", optional: true }, ob_mouth_blocked: { path: "assets/object/mouth_blocked.webp", optional: true } });
  const play = (n) => { try { if (AU.Sfx) AU.Sfx.play(n); } catch (e) { /* 소리 실패는 무시 */ } };
  const F = () => AU.G.S.flags, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

  /* ---------- 장면 진행 ---------- */
  // 맵을 나가거나 다시 들어오면(적 목록이 새로 만들어짐) 앞 장면은 그 자리에서 버려짐
  const scene = H.scene = (W, fn) => {
    const tok = W.monsters; W.cut = tok; W.projs = [];
    const until = (ok) => new Promise((res) => { const iv = setInterval(() => { if (W.monsters !== tok) { clearInterval(iv); return; } if (ok()) { clearInterval(iv); res(); } }, 30); });
    const X = {
      until, wait: (sec) => { const t = W.time + sec; return until(() => W.time >= t); },
      async say(who, lines, opt) { await until(() => !W.trans && !AU.UI.anyOpen()); AU.UI.say(who, lines, opt); const d = AU.UI.dialog; await until(() => AU.UI.dialog !== d && !AU.UI.anyOpen()); },
      async walk(a, x, speed, z) { if (Math.abs(x - a.x) < 4 && z == null) return; move(W, a, x, speed, z); await until(() => W.time >= a.t1); a.x = x; if (z != null) a.z = z; a.t1 = null; },
      async tween(sec, fn) { const t0 = W.time; await until(() => { const k = clamp((W.time - t0) / sec, 0, 1); fn(k); return k >= 1; }); },
      async hero(x) { const p = W.player; if (p.x < x - 6) { W.virt = { dir: 1 }; const t = W.time + 3; await until(() => p.x >= x || W.time > t); } W.virt = null; p.vx = 0; p.dir = 1; }
    };
    const done = () => { if (W.cut === tok) W.cut = null; W.virt = null; };
    return until(() => !W.trans && !AU.G.S.flags.a1_notice).then(() => { W.prompt = ""; return fn(X); }).then(done, (e) => { done(); console.error(e); });
  };

  /* ---------- 배우: 맵 위에 서 있는 인물(적·주민이 아님) ---------- */
  let cast = {}, castTok = null, look = null, room = null;   // look: 주사·변형 같은 화면 효과 { t0, draw(ctx, k초) } · room: 안쪽 방의 문과 등불
  const stage = (W) => { if (castTok !== W.monsters) { castTok = W.monsters; cast = {}; look = null; room = { door: 1, shake: 0, off: [], dim: 0 }; } return cast; };
  H.cast = () => (castTok === AU.World.monsters ? cast : {}); H.room = () => room;   // 시험용
  H.staged = () => castTok === AU.World.monsters;
  const kOf = (W, a) => clamp((W.time - a.t0) / Math.max(0.01, a.t1 - a.t0), 0, 1), posX = (W, a) => (a.t1 == null ? a.x : a.x0 + (a.x1 - a.x0) * kOf(W, a)), posZ = (W, a) => (a.t1 == null || a.z1 == null ? a.z || 0 : a.z0 + (a.z1 - a.z0) * kOf(W, a));
  // z: 방 안쪽으로 들어간 정도(0 앞 ~ 1 쇠문 앞). 안쪽일수록 작고 높게 그려짐
  const move = (W, a, x, speed, z) => { a.x0 = a.x; a.x1 = x; a.z0 = a.z || 0; a.z1 = z == null ? null : z; a.t0 = W.time; a.t1 = W.time + Math.max(Math.abs(x - a.x), z == null ? 0 : Math.abs(z - (a.z || 0)) * 260) / speed; if (Math.abs(x - a.x) > 4) a.dir = x < a.x ? -1 : 1; };
  const faustos = (W, x, dir) => (stage(W).fa = { x, dir: dir || -1 });
  const image = (ctx, key, x, w, dir, o) => {   // 발끝이 바닥에 닿게 그림. cut: 아래쪽을 바닥 밑으로 감춤(무릎 꿇은 모습), dark: 0(원래 색)~1(검은 그림자)
    if (!AU.Img.has(key)) return; o = o || {}; const im = AU.Img.get(key), k = (o.k || 1), dw = w * k, dh = dw * im.naturalHeight / im.naturalWidth, c = 1 - (o.cut || 0);
    ctx.save(); ctx.translate(x, FLOOR + (o.dy || 0)); ctx.scale(dir < 0 ? -1 : 1, 1); if (o.rot) ctx.rotate(o.rot); ctx.globalAlpha *= o.a == null ? 1 : o.a;
    if (o.dark && "filter" in ctx) ctx.filter = "brightness(" + (1 - o.dark).toFixed(2) + ")";
    ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * c, -dw / 2, -dh * c * (o.sy || 1), dw, dh * c * (o.sy || 1)); ctx.restore();
  };
  const shade = (ctx, x, r) => { ctx.save(); ctx.fillStyle = "rgba(20,10,30,.35)"; ctx.beginPath(); ctx.ellipse(x, FLOOR - 1, r, 6, 0, 0, 7); ctx.fill(); ctx.restore(); };
  const glow = (ctx, x, y, r, a, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + c + "," + a + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  // 주사기: (x, y)가 쥔 손. 바늘은 오른쪽. push 0(가득) ~ 1(빔)
  const syringe = (ctx, x, y, w, rot, push) => {
    if (!AU.Img.has("ob_syringe")) return; const im = AU.Img.get("ob_syringe"), fw = im.naturalWidth / 5, h = w * im.naturalHeight / fw, f = Math.round(clamp(push || 0, 0, 1) * 4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.drawImage(im, f * fw, 0, fw, im.naturalHeight, -w * 0.28, -h / 2, w, h); ctx.restore();
  };

  const FLAME = [[426, 99], [368, 103], [368, 96], [368, 103], [368, 97]];   // fa_candle 칸마다 불꽃의 한가운데(칸 576×528 안의 자리)
  const drawFaustos = (ctx, W, a) => {
    if (a.gone) return; const x = posX(W, a), z = posZ(W, a), go = a.t1 != null && W.time < a.t1, fr = go ? Math.floor((W.time - a.t0) * 4.2) % 4 : 0, breathe = go ? 0 : Math.sin(W.time * 2.4) * 1.2;
    const y = FLOOR - 152 * z, s = 1 - 0.46 * z, out = (a.exit ? clamp((1262 - x) / 60, 0, 1) : 1) * (1 - clamp((z - 0.86) / 0.14, 0, 1)); if (out <= 0) return;
    ctx.save(); ctx.globalAlpha = out; ctx.save(); ctx.fillStyle = "rgba(20,10,30,.35)"; ctx.beginPath(); ctx.ellipse(x, y - 1, 40 * s, 6 * s, 0, 0, 7); ctx.fill(); ctx.restore();
    if (a.candle && AU.Img.has("fa_candle")) {   // 책상에서 집어 든 촛대: 든 모습은 그림, 빛만 그 불꽃 자리에 얹음
      const f = go ? 1 + Math.floor((W.time - a.t0) * 2.8) % 4 : a.light && a.light() ? 0 : 2, h = (190 + breathe) * s, k = h / 528, hx = x + a.dir * (FLAME[f][0] - 288) * k, hy = y - (528 - FLAME[f][1]) * k, fl = 1 + 0.12 * Math.sin(W.time * 13) + 0.08 * Math.sin(W.time * 29);
      glow(ctx, hx, hy + 16 * s, 62 * s, 0.72, "34,14,22"); ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(ctx, hx, hy, 130 * s, 0.24 * fl, "255,140,54"); ctx.restore(); W.sprite(ctx, "fa_candle", x, y, h, a.dir, f); ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(ctx, hx, hy, 15 * s, 0.6 * fl, "255,170,70"); ctx.restore();   // 앞쪽 빛은 불꽃에만(촛대가 뿌옇게 묻히지 않게)
    } else if (AU.Img.has("fa_inject")) {
      const f = go ? 5 + Math.floor((W.time - a.t0) * 2.8) % 4 : a.push ? 3 : a.stab > 0.6 ? 2 : a.raise > 0.45 ? 1 : a.syringe && !a.used ? 0 : 4;
      W.sprite(ctx, "fa_inject", x, y, (190 + breathe) * s, a.dir, f); if (f === 1 || f === 2) glow(ctx, x + a.dir * (f === 1 ? 32 : 76) * s, y - (f === 1 ? 152 : 113) * s, 50 * s, 0.26 + 0.12 * Math.sin(W.time * 5), "150,80,230");
    } else {
      const held = a.syringe && (() => { const up = a.raise || 0, st = a.stab || 0, hx = x + a.dir * (34 + 10 * st) * s, hy = y - (88 + 34 * up - 6 * st) * s; ctx.save(); ctx.translate(hx, hy); ctx.scale(a.dir, 1); glow(ctx, 14, -6, 46 * s, 0.3 + 0.12 * Math.sin(W.time * 5), "150,80,230"); syringe(ctx, 0, 0, 104 * s, 0.75 * (1 - up) * (1 - st) - 1.15 * up * (1 - st) + 0.1 * st, a.push); ctx.restore(); });
      if (held && !a.raise && !a.stab) held();   // 들고 걸을 때는 옷자락 뒤에
      W.sprite(ctx, "faustos", x, y, (190 + breathe) * s, a.dir, fr); if (held && (a.raise || a.stab)) held(); }
    ctx.restore();
  };
  // 검은 결정: 굳은 비렌의 몸을 감싸고 돋음
  const SHARD = [[-44, 0, -1.95, 74, 13], [-26, 4, -1.72, 118, 15], [40, 2, -1.2, 86, 14], [22, 5, -1.42, 104, 13], [-60, 5, -2.3, 48, 11], [58, 6, -0.85, 52, 11], [0, 8, -1.55, 58, 16], [-14, 8, -1.95, 46, 12], [30, 9, -1.05, 42, 12]];
  const crystal = (ctx, x, k) => { SHARD.forEach(([dx, dy, an, l, w], i) => { const g = clamp(k * 1.5 - i * 0.055, 0, 1); if (g <= 0) return; const ln = l * ease(g), c = Math.cos(an), s = Math.sin(an), bx = x + dx, by = FLOOR + dy, tx = bx + c * ln, ty = by + s * ln, mx = bx + c * ln * 0.55, my = by + s * ln * 0.55, px = -s * w, py = c * w;
    const face = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([a, b], j) => (j ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.lineJoin = "round"; const O = [[bx + px, by + py], [mx + px * 0.85, my + py * 0.85], [tx, ty], [mx - px * 0.85, my - py * 0.85], [bx - px, by - py]]; face(O, "#1C1026"); face([[bx, by], [mx, my], [tx, ty], [mx - px * 0.85, my - py * 0.85], [bx - px, by - py]], "#4B2A6B"); face([[mx, my], [tx, ty], [mx - px * 0.85, my - py * 0.85]], "#7C4DA8");
    ctx.strokeStyle = "#120818"; ctx.lineWidth = 2.5; ctx.beginPath(); O.forEach(([a, b], j) => (j ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.stroke(); ctx.strokeStyle = "rgba(214,176,255,.7)"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore(); }); };
  // 무릎 꿇은 비렌. 그림이 아직 안 왔으면 서 있는 그림의 아래를 감춰 씀
  const kneel = (ctx, x, dir, f, o) => {
    o = o || {}; if (!AU.Img.has("viren_scene")) return image(ctx, "mon_researcher", x, 78, dir, { cut: 0.24, rot: 0.1, dy: 3, k: o.k, dark: o.dark });
    const im = AU.Img.get("viren_scene"), fw = im.naturalWidth / 3, w = 164 * (o.k || 1), h = w * im.naturalHeight / fw; ctx.save(); ctx.translate(x, FLOOR + 2); ctx.scale(dir < 0 ? -1 : 1, 1); if (o.dark && "filter" in ctx) ctx.filter = "brightness(" + (1 - o.dark).toFixed(2) + ")"; ctx.drawImage(im, f * fw, 0, fw, im.naturalHeight, -w / 2, -h, w, h); ctx.restore();
  };
  const drawViren = (ctx, W, a) => {
    const x = posX(W, a), go = a.t1 != null && W.time < a.t1;
    if (a.pose === "walk") { const out = clamp((1262 - x) / 60, 0, 1), st = go ? Math.sin((W.time - a.t0) * 9) : 0; if (out <= 0) return; ctx.save(); ctx.globalAlpha = out; shade(ctx, x, 34); image(ctx, "mon_researcher", x, 78, a.dir, { rot: a.dir * 0 + 0.09 + 0.05 * st, dy: 2 + 3 * Math.abs(st) }); ctx.restore(); return; }   // 절뚝이며 걸음
    shade(ctx, x, 34); const jx = a.shake ? Math.sin(W.time * 52) * a.shake : 0, hard = a.pose === "crystal" ? (a.t == null ? 1 : clamp((W.time - a.t) / 1.8, 0, 1)) : 0;
    if (hard) glow(ctx, x, FLOOR - 60, 120, 0.18 + 0.05 * Math.sin(W.time * 1.6), "120,70,190");
    if (hard && AU.Img.has("viren_crystal")) {   // 무릎 꿇은 모습 위로, 발끝에서 얼굴까지 결정이 차오름
      const im = AU.Img.get("viren_crystal"), h = 141, w = h * im.naturalWidth / im.naturalHeight, up = h * ease(hard) + 1; if (hard < 1) kneel(ctx, x + jx, a.dir, a.f == null ? 1 : a.f, { dark: 0.45 * hard });
      ctx.save(); ctx.translate(x, FLOOR + 3); ctx.scale(a.dir < 0 ? -1 : 1, 1); ctx.beginPath(); ctx.rect(-w, -up, w * 2, up + 4); ctx.clip(); ctx.drawImage(im, -w / 2, -h, w, h); if (hard < 1) { ctx.fillStyle = "rgba(214,176,255,.55)"; ctx.fillRect(-w * 0.34, -up, w * 0.68, 2); } ctx.restore(); return;
    }
    kneel(ctx, x + jx, a.dir, a.f == null ? 1 : a.f, { dark: 0.62 * hard });
    if (hard) crystal(ctx, x, hard);
  };
  const drawBottle = (ctx, x) => { ctx.save(); ctx.translate(x, FLOOR + 1); glow(ctx, 0, -8, 26, 0.35, "150,80,230"); ctx.fillStyle = "#241033"; ctx.strokeStyle = "#120818"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6, -11); ctx.lineTo(-3, -15); ctx.lineTo(-3, -19); ctx.lineTo(3, -19); ctx.lineTo(3, -15); ctx.lineTo(6, -11); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#8A5A2C"; ctx.fillRect(-3, -23, 6, 4); ctx.fillStyle = "rgba(220,190,255,.6)"; ctx.fillRect(-4, -10, 2, 7); ctx.restore(); };

  /* ---------- 안쪽 방의 쇠문과 등불(배경 그림의 가운데 아치와 세 횃불 자리에 맞춤) ---------- */
  const DX = 711, DW = 57, DTOP = 304, DSP = 346, DBOT = 433, LAMP = [[316, 338], [465, 342], [915, 342]];
  const drawRoom = (ctx, W) => {
    const arch = () => { ctx.beginPath(); ctx.moveTo(DX - DW, DBOT); ctx.lineTo(DX - DW, DSP); ctx.ellipse(DX, DSP, DW, DSP - DTOP, 0, Math.PI, 0); ctx.lineTo(DX + DW, DBOT); ctx.closePath(); };
    ctx.save(); arch(); ctx.clip(); const g = ctx.createLinearGradient(0, DTOP, 0, DBOT); g.addColorStop(0, "#07050B"); g.addColorStop(1, "#1B0F1E"); ctx.fillStyle = g; ctx.fillRect(DX - DW, DTOP, DW * 2, DBOT - DTOP);
    const k = room.door, jx = room.shake ? Math.sin(W.time * 60) * room.shake : 0, lw = DW * (0.24 + 0.76 * k);
    if (AU.Img.has("ob_door_iron")) { const im = AU.Img.get("ob_door_iron"); for (const s of [-1, 1]) { ctx.save(); ctx.translate(DX + s * DW + jx, 0); ctx.scale(-s, 1); ctx.drawImage(im, 0, DTOP - 6, lw, DBOT - DTOP + 8); ctx.fillStyle = "rgba(6,4,10," + (0.55 * (1 - k) + 0.12) + ")"; ctx.fillRect(0, DTOP - 6, lw, DBOT - DTOP + 8); ctx.restore(); } }
    if (k > 0.98) { ctx.strokeStyle = "#0A070E"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(DX + jx, DTOP); ctx.lineTo(DX + jx, DBOT); ctx.stroke(); }
    ctx.restore(); ctx.save(); arch(); ctx.strokeStyle = "rgba(10,7,14,.8)"; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
    let n = 0; LAMP.forEach(([x, y], i) => { const o = room.off[i]; if (o == null) return; const a = clamp((W.time - o) / 0.35, 0, 1) * (room.back == null ? 1 : 1 - 0.75 * clamp((W.time - room.back) / 1.2, 0, 1)); n += a; const r = ctx.createRadialGradient(x, y, 4, x, y, 62); r.addColorStop(0, "rgba(26,18,36," + 0.95 * a + ")"); r.addColorStop(0.42, "rgba(24,16,34," + 0.78 * a + ")"); r.addColorStop(1, "rgba(20,14,30,0)"); ctx.fillStyle = r; ctx.fillRect(x - 62, y - 62, 124, 124); if (a > 0.95 && W.time - o < 2.4) { ctx.save(); ctx.globalAlpha = 0.35 * (1 - (W.time - o) / 2.4); ctx.strokeStyle = "#B9B2C6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.quadraticCurveTo(x + 10 * Math.sin(W.time * 3), y - 34, x - 4, y - 64); ctx.stroke(); ctx.restore(); } });
    if (n > 0) { ctx.save(); ctx.fillStyle = "rgba(8,5,18," + (0.19 * n).toFixed(3) + ")"; ctx.fillRect(0, 0, 1280, 720); ctx.restore(); }
  };
  const lampOff = (i) => { const W = AU.World; if (room && room.off[i] == null) { room.off[i] = W.time; play("mapchange"); } };

  /* ---------- 어둠 효과 ---------- */
  const shards = (ctx, x, k, n) => {   // 몸에서 솟는 검은 결정 조각
    ctx.save(); for (let i = 0; i < n; i++) { const an = -Math.PI * (0.08 + 0.84 * ((i * 0.37) % 1)), d = 30 + k * (110 + (i % 4) * 34), px = x + Math.cos(an) * d, py = FLOOR - 95 + Math.sin(an) * d * 0.9 + k * k * 90; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(px, py); ctx.rotate(an + k * 5 + i); ctx.fillStyle = i % 3 ? "#2B1238" : "#A45CE8"; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(5, 0); ctx.lineTo(0, 9); ctx.lineTo(-5, 0); ctx.fill(); ctx.restore(); } ctx.restore();
  };
  // 검은 핏줄: (x, y)에서 여러 갈래로 뻗음. 한 번 만들어 두고 k(0~1)만큼만 그림
  const veins = (seed, dirs, step, n) => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; const grow = (x, y, a, len, w, at) => { const pts = [[x, y]]; let t = at; for (let i = 0; i < len; i++) { a += (rnd() - 0.5) * 0.75; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); t += 1; if (w > 1.2 && rnd() < 0.34) grow(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), Math.floor(len * 0.55), w * 0.6, t); } out.push({ pts, w, at }); }; dirs.forEach((a) => grow(0, 0, a, n, 5, 0)); out.max = Math.max(...out.map((v) => v.at + v.pts.length)); return out; };
  const drawVeins = (ctx, x, y, V, k, s) => { const lim = V.max * k; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = "round"; for (const pass of [["rgba(160,86,240,.55)", 5], ["#0B0512", 0]]) for (const v of V) { const m = Math.min(v.pts.length, Math.floor(lim - v.at)); if (m < 2) continue; ctx.strokeStyle = pass[0]; ctx.lineWidth = v.w + pass[1]; ctx.beginPath(); for (let i = 0; i < m; i++) (i ? ctx.lineTo(v.pts[i][0], v.pts[i][1]) : ctx.moveTo(v.pts[i][0], v.pts[i][1])); ctx.stroke(); } ctx.restore(); };
  const V_BIG = veins(77, [-1.9, -1.35, -0.8, -0.2, 0.5], 13, 17), V_SMALL = veins(31, [-2.2, -1.5, -0.9, 0.4, 2.4], 9, 10);

  /* 주사가 꽂히는 순간: 화면이 두 사람에게 다가감. cut_inject 그림이 있으면 그 그림, 없으면 두 초상화의 그림자와 주사기로 꾸밈 */
  const CLOSE_T = 5.4, TOUCH = 1.25, PUSH0 = 1.7, PUSH1 = 3.6;
  let tint = null; const dark = (key, b) => { tint = tint || {}; const id = key + b; if (tint[id] || !AU.Img.has(key)) return tint[id]; const im = AU.Img.get(key), c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    // 초상화의 네모난 밝은 바탕을 지움: 가장자리에서 이어진 비슷한 색만
    try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, h = c.height, seen = new Uint8Array(w * h), q = []; const push = (i) => { if (!seen[i]) { seen[i] = 1; q.push(i); } }; for (let i = 0; i < w; i++) push(i); for (let i = 0; i < h * 0.7; i++) { push(i * w); push(i * w + w - 1); } const bg = [p[0], p[1], p[2]]; while (q.length) { const i = q.pop(), o = i * 4; if (p[o + 3] > 20 && Math.abs(p[o] - bg[0]) + Math.abs(p[o + 1] - bg[1]) + Math.abs(p[o + 2] - bg[2]) > 90) continue; p[o + 3] = 0; const X = i % w; if (X) push(i - 1); if (X < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w); } x.putImageData(d, 0, 0); } catch (e) { /* 바탕을 지우지 못하면 그대로 */ }
    x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(9,6,20," + b + ")"; x.fillRect(0, 0, c.width, c.height); const g = x.createLinearGradient(0, c.height, 0, c.height * 0.25); g.addColorStop(0, "rgba(150,84,235,.5)"); g.addColorStop(1, "rgba(150,84,235,0)"); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); return (tint[id] = c); };
  const closeUp = { cine: true, draw(ctx, W, t) {
    const a = seg(t, 0, 0.45) * (1 - seg(t, CLOSE_T - 0.6, CLOSE_T)), push = seg(t, PUSH0, PUSH1), jolt = t > TOUCH && t < TOUCH + 0.3 ? (1 - (t - TOUCH) / 0.3) * 7 : 0, vein = seg(t, PUSH0 + 0.35, CLOSE_T - 0.7), beat = 0.5 + 0.5 * Math.sin(t * 9);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "#07060F"; ctx.fillRect(0, 0, 1280, 720); ctx.translate(Math.sin(t * 90) * jolt, Math.cos(t * 70) * jolt);
    if (AU.Img.has("cut_inject")) { const im = AU.Img.get("cut_inject"), z = 1.04 + 0.05 * (t / CLOSE_T); ctx.drawImage(im, 640 - 640 * z, 360 - 360 * z, 1280 * z, 720 * z); if (vein > 0) glow(ctx, 520, 420, 320, 0.2 * vein * (0.7 + 0.3 * beat), "150,80,230"); }
    else {
      const g = ctx.createRadialGradient(690, 430, 40, 690, 430, 720); g.addColorStop(0, "#33204F"); g.addColorStop(0.5, "#17122B"); g.addColorStop(1, "#07060F"); ctx.fillStyle = g; ctx.fillRect(-20, -20, 1320, 760);
      const fa = dark("pt_faustos", 0.45), vi = dark("pt_researcher", 0.95), drift = 22 * (t / CLOSE_T);
      if (fa) ctx.drawImage(fa, -36 + drift * 0.6, 66, 560, 656); if (vi) ctx.drawImage(vi, 690 + drift * 0.3, -30, 800, 938);
      const tip = 838, x = tip - 430 - 210 * (1 - seg(t, 0.35, TOUCH)), y = 512; glow(ctx, x + 130, y - 14, 300, (0.34 + 0.12 * beat) * (1 - 0.75 * push), "160,90,240"); if (vein > 0) { drawVeins(ctx, tip - 4, y + 40, V_BIG, vein, 1); glow(ctx, tip, y + 30, 150 + 60 * beat, 0.3 * vein, "150,80,230"); }
      syringe(ctx, x, y, 600, 0.09, push);
    }
    ctx.globalAlpha = a; ctx.fillStyle = "#050409"; ctx.fillRect(-20, -20, 1320, 84); ctx.fillRect(-20, 656, 1320, 90); ctx.restore();
  } };
  // 안쪽 방: 비렌이 변형됨. 핏줄이 번지며 떨다가 검은 그림자로 부풀고, 색이 돌아오며 변형된 모습이 드러남
  const MUT_T = 5, mutate = (x, dir) => ({ draw(ctx, W, t) {
    const d = AU.MONSTERS.hide_viren_mut, k = clamp(t / MUT_T, 0, 1), pulse = 0.5 + 0.5 * Math.sin(t * (10 + 14 * k)), G0 = 2.4;
    glow(ctx, x, FLOOR - 100, 110 + 170 * k, 0.3 + 0.25 * pulse * (1 - k), "150,80,230");
    if (t < G0) { const big = t > 1.35, jump = big ? 0.12 * Math.max(0, 1 - (t - 1.35) / 0.25) : 0; kneel(ctx, x + Math.sin(t * 60) * (1 + 2.2 * t), dir, big ? 2 : 1, { k: 1 + jump + (big ? 0.1 + 0.16 * (t - 1.35) : 0) + 0.03 * pulse * Math.min(1, t), dark: clamp((t - 1.7) / (G0 - 1.7), 0, 1) * 0.88 }); if (!big) drawVeins(ctx, x - dir * 5, FLOOR - 98, V_SMALL, seg(t, 0, 1.3), 0.17); }
    else { const g = seg(t, G0, G0 + 1.3), c = seg(t, G0 + 1.2, MUT_T - 0.2); image(ctx, "mon_viren_mut", x + Math.sin(t * 50) * 3 * (1 - c), d.sw, dir, { k: 0.48 + 0.52 * g + 0.03 * pulse * (1 - c), dark: 0.95 * (1 - c) }); }
    if (t > G0 - 0.1 && t < G0 + 1) shards(ctx, x, (t - G0 + 0.1) / 1.1, 18);
  } });
  const effect = async (W, X, e, sec, at) => { look = Object.assign({ t0: W.time }, e); for (const [t, fn] of at || []) { await X.until(() => W.time >= look.t0 + t); fn(); } await X.until(() => W.time >= look.t0 + sec); look = null; };

  const deco = (ctx, W, layer) => {
    if (castTok !== W.monsters) return; const c = cast, far = c.fa && !c.fa.gone && posZ(W, c.fa) > 0.02;
    if (layer === "back" && W.mapId === "hide_boss") { drawRoom(ctx, W); if (far) drawFaustos(ctx, W, c.fa); }
    if (layer === "front") { if (c.bottle) drawBottle(ctx, c.bottle.x); if (c.viren) drawViren(ctx, W, c.viren); if (c.fa && !far) drawFaustos(ctx, W, c.fa); }
    if (layer === "over" && look) look.draw(ctx, W, W.time - look.t0);
  };
  AU.MAPS.hide_study.deco = deco; AU.MAPS.hide_boss.deco = deco;

  /* ---------- 둥근 고리 대신 쓰는 조각들(먼지·돌·결정). monster_fx.js의 조각을 빌려 씀 ---------- */
  const bits = (W, x, y, n, f) => { const M = AU.MFX; if (M) for (let i = 0; i < n; i++) M.bit(W, x, y, f(M.R, i)); };
  H.dust = (W, x, y, w, n) => bits(W, x, y, n || 8, (R, i) => ({ x: x + R(-w, w), vx: R(-70, 70), vy: R(-46, -12), dur: R(0.45, 0.75), size: R(7, 13), shape: "puff", color: "#A99CAD" }));
  H.chips = (W, x, y, n, shape, color) => bits(W, x, y, n, (R, i) => { const s = i % 2 ? 1 : -1; return { x: x + s * R(4, 24), vx: s * R(40, 190), vy: R(-330, -120), g: shape === "ember" ? 420 : 1000, dur: R(0.4, 0.65), size: shape === "ember" ? R(2.5, 4.5) : R(5, 9), shape, color }; });
  H.vanish = (W, x, y) => { bits(W, x, y, 7, (R) => ({ x: x + R(-26, 26), y: y - R(4, 46), vx: R(-18, 18), vy: R(-60, -24), dur: R(0.5, 0.8), size: R(9, 15), shape: "smoke", color: "#5A3F78" })); bits(W, x, y, 6, (R) => ({ y: y - R(10, 40), vx: R(-130, 130), vy: R(-240, -90), g: 900, dur: R(0.45, 0.65), size: R(4, 7), shape: "shard", color: "#8E5BD0" })); };
  H.burstOut = (W, x, y) => {   // 비렌이 변하는 순간: 바닥이 갈라지고 결정 조각과 돌이 튐
    if (AU.MFX) AU.MFX.push(W, { kind: "mcrack", x, y: y + 2, t: 0, dur: 1.3, r: 150, color: "rgba(38,24,48,.8)", seed: 37.3 });
    bits(W, x, y, 26, (R, i) => { const s = i % 2 ? 1 : -1; return { x: x + s * R(8, 70), y: y - R(0, 90), vx: s * R(70, 330), vy: R(-560, -180), g: 1150, dur: R(0.6, 1), size: R(6, 14), shape: "shard", color: ["#8E5BD0", "#5B3490", "#B98AF0"][i % 3] }; });
    bits(W, x, y, 12, (R, i) => { const s = i % 2 ? 1 : -1; return { x: x + s * R(10, 90), vx: s * R(50, 210), vy: R(-380, -160), g: 1150, dur: R(0.55, 0.85), size: R(5, 10), shape: "rock", color: "#4F4759" }; });
    H.dust(W, x, y, 90, 12); };

  /* ---------- 연구실 ---------- */
  const killSum = (W) => W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; H.vanish(W, q.x, q.y - 4); } });
  const virenIn = (W) => W.monsters.find((m) => m.alive && (m.type === "hide_viren2" || m.type === "hide_viren_mut"));
  H.studyRoom = function (intro) {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S) return; const c = stage(W);
    if (G.questStatus("q_h1d") !== "active" || F().study_left || F().viren_mutated) return;   // 둘 다 이미 안쪽 방으로 감
    const met = !!F().study_met; if (!c.fa) faustos(W, intro && !met ? 960 : HOME); if (!virenIn(W)) { const v = W.spawn("hide_viren2", 820, undefined, 200, 1000, "boss"); v.dir = -1; }
    if (!intro || W.cut === W.monsters) return;
    scene(W, async (X) => {
      const p = W.player; p.dir = 1;
      if (met) { await X.wait(0.4); await X.say(FA, [L(FA, "다시 왔군. 비렌, 아직 끝나지 않았네. 계속하게."), L(RES, "물론입니다. 금방 끝내겠습니다.")]); return; }
      await X.hero(Math.max(p.x, 330)); await X.wait(0.2);
      await X.say(FA, [
        L(HERO, "(검은 결정이 박힌 팔을 한 백발 사내... 기록에 서명돼 있던 파우스토스다. 곁에는 갱도 입구에서 달아난 비렌이 서 있다.)"),
        L(FA, "밖이 조용해졌길래 누가 오나 했네."),
        L(HERO, "사람한테 약을 놓았죠? 하룻밤을 못 넘겼다고, 당신이 적었잖아요."),
        L(FA, "글씨가 엉망이지. 어두운 데서 적는 버릇이 있어서."),
        L(HERO, "사람은 실험 재료가 아니에요!"),
        L(FA, "재료라네. 사람만큼 귀한 재료가 또 있겠나."),
        "파우스토스가 눈이 부신 듯 책상 위의 촛불에서 고개를 돌립니다.",
        L(RES, "파우스토스 님, 저놈은 제게 맡겨 주십시오! 재료는 몸만 튼튼하면 되지 않습니까. 손목에 흉터가 하나 있는 것 말고는 흠도 없습니다."),
        L(FA, "...흉터?")]);
      await X.wait(0.4); await X.walk(c.fa, Math.min(c.fa.x, 520), 82); c.fa.dir = -1; await X.wait(0.35); c.fa.candle = true; play("pick"); await X.wait(0.35); await X.walk(c.fa, p.x + 104, 62); c.fa.dir = -1; await X.wait(0.25); c.fa.light = () => !AU.UI.dialog || AU.UI.dialog.i < 5; await X.wait(0.55);   // 눈부신 촛불을 스스로 들고 천천히 다가옴
      await X.say(FA, [
        "파우스토스가 촛대를 들고 다가옵니다. 눈을 찡그리면서도 불빛을 주인공의 손목에 바짝 가져다 댑니다.",
        ST("손목을 한 바퀴 두른 검은 고리가 불빛에 드러납니다."),
        L(FA, "낙인?"),
        ST("파우스토스가 한참 말이 없습니다. 찡그렸던 눈이 천천히 커집니다."),
        L(FA, "...그렇군. 자네, 용사였군."),
        "주인공이 손목을 잡아 뺍니다. 파우스토스가 촛대를 내리고, 처음으로 주인공의 얼굴을 똑바로 봅니다.",
        L(HERO, "(낙인을 알아봤다. 그날 밤 우리 마을에 왔던 자들처럼.)"),
        L(RES, "용사요? 파우스토스 님, 그게 뭡니까?"),
        L(FA, "자네는 몰라도 되네."),
        L(HERO, "당신이 용사를 어떻게 알아요?"),
        L(FA, "계곡 마을 하나를 태웠다는 보고는 받았네. 살아서 나간 아이가 있다는 말은 빠져 있더군."),
        L(HERO, "(...우리 마을이다. 그날 밤 일이 이 사람에게 보고됐어.)")], { cuts: [{ at: 1, src: "assets/cut/brand_lamp.webp", hero: true }, { at: 5, src: null }] });
      c.fa.light = null; await X.wait(0.3); await X.walk(c.fa, 470, 78); await X.wait(0.25); c.fa.candle = false; play("pick"); await X.wait(0.25); await X.walk(c.fa, HOME, 78); c.fa.dir = -1; await X.wait(0.3);
      await X.say(FA, [
        L(FA, "비렌, 상대해 드리게. 용사가 어느 정도인지 봐 두고 싶군."),
        L(RES, "예! 산 채로 눕혀 놓겠습니다. 이번에 이기면 다음 실험은 제게 맡겨 주십시오."),
        L(FA, "그러지. 지켜보고 있겠네."),
        L(RES, "들었지? 얌전히 누우면 덜 아플 거야.")]);
      F().study_met = true; await X.walk(c.fa, HOME, 150); c.fa.dir = -1; G.save("viren");
    });
  };
  /* 연구원 비렌을 끝까지 쓰러뜨림(noDie라 체력 1에서 멈춤) → 파우스토스가 먼저 걸어 나가고 비렌이 뒤따름 */
  let cine = false;   // 화면 가득한 장면 동안에는 상태창·목표창을 잠깐 감춤
  setInterval(() => {
    const on = !!(look && look.cine && castTok === AU.World.monsters && !AU.UI.anyOpen()); if (on !== cine && AU.UI.root) { cine = on; AU.UI.root.style.transition = "opacity .3s"; AU.UI.root.style.opacity = on ? "0" : ""; }
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S || !W.player || F().viren_mutated || F().study_left || W.isBlocked()) return;
    const v = W.monsters.find((m) => m.alive && m.type === "hide_viren2"); if (v && v.hp <= 1) H.studyDown(W, v);
  }, 120);
  H.studyDown = (W, v) => scene(W, async (X) => {
    const c = stage(W), fa = c.fa || faustos(W, HOME), p = W.player, x = clamp(v.x, 200, 1000); killSum(W); v.alive = false; v.respawnT = -1; p.vx = 0; p.dir = p.x < x ? 1 : -1;
    c.viren = { x, dir: 1, pose: "kneel", f: 0 }; await X.wait(0.7);
    await X.say(RES, [
      "비렌이 무릎을 꿇습니다.",
      L(RES, "크윽... 파우스토스 님, 한 번만 더 기회를 주십시오!"),
      L(FA, "됐네. 보통 사람 몸으로는 용사를 못 당하는군. 그것만 알면 됐어.")]);
    fa.dir = -1; await X.wait(0.3); fa.syringe = true; fa.exit = true; p.dir = 1; await X.wait(0.4); await X.walk(fa, 1272, 82); fa.gone = true; play("mapchange");
    await X.say(RES, [L(RES, "파우스토스 님? 저를 두고 가시면 안 됩니다!")]);
    H.dust(W, x, 586, 34, 9);
    c.viren.pose = "walk"; await X.walk(c.viren, 1272, 215); c.viren = null; play("mapchange"); await X.wait(0.3);
    await X.say(HERO, [L(HERO, "(둘 다 안쪽으로 갔다. 쫓아가자.)")]);
    F().study_left = true; AU.G.save("viren"); AU.G.changed();
  });

  /* ---------- 안쪽 방: 주사 ---------- */
  const VX = 690, FX0 = 764;
  H.bossRoom = function () {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_boss" || !G || !G.S) return; const d = G.questStatus("q_h1d"), f = G.questStatus("q_h1f"), c = stage(W);
    if (d === "done" && f === "active" && !F().viren_crystal) { F().viren_crystal = true; F().viren_x = 440; }   // 예전 저장(변형된 비렌을 쓰러뜨렸지만 새 끝을 못 본 경우)
    if (F().viren_crystal) c.viren = { x: F().viren_x || VX, dir: 1, pose: "crystal" };
    if (W.cut === W.monsters) return;
    if (d === "active" && !F().viren_mutated) return H.inject(W);
    if (d === "active") { if (!virenIn(W)) { const m = W.spawn("hide_viren_mut", 820, undefined, 200, 1000, "boss"); m.dir = -1; m.cd = 1.2; } return scene(W, (X) => X.wait(0.5)); }   // 다시 들어오면 숨 돌릴 틈만 두고 바로 싸움
    const st = H.escapeStep(), leave = st === 1 ? "hide_fall" : st === 2 || G.questStatus("q_h1w") === "active" ? "hide_exit" : null, tok = W.monsters;
    if (leave) setTimeout(() => { if (W.mapId === "hide_boss" && W.monsters === tok && !W.trans) W.travel(leave, st === 1 ? H.FALL_X : 2380); }, 500);   // 문을 살핀 뒤에 끈 저장, 예전에 이 방에서 이어지던 저장: 탈출이나 협곡부터
  };
  H.inject = (W) => {
    const c = stage(W), fa = faustos(W, FX0, -1), v = (c.viren = { x: VX, dir: 1, pose: "kneel", f: 0, shake: 0.6 }); room.door = 0; fa.syringe = true;
    return scene(W, async (X) => {
      const p = W.player; p.dir = 1; await X.hero(Math.max(p.x, 380)); await X.wait(0.2);
      await X.say(FA, [
        "방 안쪽의 쇠문이 열려 있습니다. 그 앞에서 비렌이 파우스토스의 앞치마 자락을 붙들고 있습니다.",
        L(RES, "저도 데려가 주십시오! 시키시는 일은 뭐든지 하겠습니다!"),
        L(FA, "마침 잘 왔네. 용사를 상대로 시험해 볼 기회는 흔치 않거든."),
        L(RES, "가, 감방에 셋이나 있지 않습니까! 저 말고 그것들을 쓰십시오!"),
        L(HERO, "감방은 비었어요. 제가 문을 열었어요."),
        L(RES, "...뭐?"),
        L(FA, "그렇다는군. 그럼 남은 재료는 하나뿐일세.")]);
      await X.tween(1.5, (k) => { fa.raise = ease(k); }); await X.wait(0.7);   // 1. 천천히 꺼내 들어 바라봄
      await X.say(FA, [
        L(HERO, "(저 주사기... 안에 검은 액체가 들어 있어!)"),
        L(RES, "저는 연구원입니다! 재료가 아니라 연구원이라고요!"),
        L(FA, "자네가 그랬지. 재료는 몸만 튼튼하면 된다고."),
        L(RES, "아, 안 됩니다. 사람 몸은 못 버팁니다. 다들 하룻밤도 못 넘겼습니다! 제가 치웠습니다!"),
        L(HERO, "그만둬요!"),
        L(FA, "가만히 있게. 금방 끝나니까.")]);
      v.dir = -1; v.shake = 1.6; await X.wait(0.35); await X.tween(0.5, (k) => { fa.stab = ease(k); fa.x = FX0 + (VX + 103 - FX0) * ease(k); }); await X.wait(0.25);
      await effect(W, X, closeUp, CLOSE_T, [[TOUCH, () => play("fragment")], [PUSH0, () => { fa.push = 1; }], [PUSH0 + 0.9, () => play("mon_trial_boss")]]);   // 2·3. 꽂고 끝까지 밀어 넣음
      fa.raise = fa.stab = fa.push = 0; fa.used = true; c.viren = null; const walkOut = (async () => { await X.wait(1.5); move(W, fa, DX, 74, 1); })();
      // 4·5. 핏줄이 번지고 등불이 하나씩 꺼지며 몸이 부풂. 그 사이 파우스토스는 결과를 끝까지 보지도 않고 쇠문으로 걸어감
      look = Object.assign({ t0: W.time }, mutate(VX, -1)); const at = (t) => X.until(() => W.time >= look.t0 + t);
      await at(0.5); lampOff(0); await at(1.2); lampOff(1);
      await X.say(FA, [L(FA, "겨우 한 병으로 이렇게 달라진다네. 용사, 비렌을 이기거든 다음에 또 보세.")]);
      await at(2); lampOff(2); await at(2.4); play("mon_trial_boss"); H.burstOut(W, VX, 588);
      await walkOut; await at(MUT_T); look = null; F().viren_mutated = true; const m = W.spawn("hide_viren_mut", VX, undefined, 200, 1000, "boss"); m.dir = p.x < VX ? -1 : 1; m.cd = 1.4;
      await X.until(() => fa.t1 != null && W.time >= fa.t1); fa.gone = true; play("fragment"); await X.tween(0.8, (k) => { room.door = ease(k); }); room.shake = 2; await X.wait(0.2); room.shake = 0;
      await X.say(MUT, ["쇠문이 닫히고 빗장이 걸립니다.", L(MUT, "으아아아...! ...하. 하하하! 이렇게 좋은 걸 짐승한테나 주고 있었다니!")]);
      room.back = W.time; m.state = "chase"; AU.G.save("viren");
    });
  };

  /* ---------- 비렌의 퇴장 ---------- */
  H.virenDown = function (W, m) {
    killSum(W); const x = clamp(m ? m.x : VX, 240, 1000); stage(W).viren = null;
    F().viren_crystal = true; F().viren_x = Math.round(x);   // 여기서 꺼도 다시 들어오면 굳은 모습부터
    return scene(W, async (X) => {
      const c = stage(W), p = W.player, side = p.x < x ? -1 : 1; p.vx = 0; room.door = 1;
      await X.wait(0.45); c.viren = { x, dir: side, pose: "kneel" }; look = { t0: W.time, draw: (ctx, w, t) => { if (t < 1.1) shards(ctx, x, t / 1.1, 16); } }; await X.wait(1.1); look = null; p.dir = -side;
      await X.say(RES, [
        L(HERO, "(변형된 비렌이 무릎을 꿇었다. 몸에서 검은 결정이 부서져 내린다.)"),
        L(RES, "더... 한 병만 더... 조금만 더 있었으면 이겼어..."),
        L(HERO, "비렌, 그만해요. 내 손을 잡아요. 지금 나가면 살 수 있어요.")]);
      c.bottle = { x: x + side * 46 }; c.viren.shake = 0.8; await X.wait(0.5);
      await X.say(RES, [
        "주사기를 채우고 남은 검은 병 하나가 바닥에 놓여 있습니다. 비렌이 주인공의 손과 병을 번갈아 봅니다.",
        L(RES, "...재료가 연구원한테 손을 내밀어?")]);
      c.bottle = null; play("fragment"); c.viren.shake = 2.4; await X.wait(0.5);
      await X.say(RES, [
        "비렌이 병을 움켜쥐고 단숨에 마십니다.",
        L(RES, "봐라. 나는 버텨. 나는 다르다고. 나는...")]);
      c.viren.shake = 0; c.viren.pose = "crystal"; c.viren.t = W.time; play("mon_trial_boss"); await X.wait(2);
      await X.say(HERO, [
        "말이 끊깁니다. 검은 결정이 무릎에서 얼굴까지 차오릅니다. 비렌은 병을 쥔 모습 그대로 굳었습니다.",
        L(HERO, "(...끝까지 병을 놓지 않았어.)"),
        L(HERO, "(파우스토스는 저 쇠문으로 나갔다. 아직 따라잡을 수 있을지도 몰라.)")]);
      AU.G.save("viren");
    });
  };

  /* ---------- 쇠문: 잠겨 있고, 파우스토스는 이미 빠져나감. 나가면서 무너뜨린 길 때문에 아지트가 흔들리기 시작 ---------- */
  H.doorScene = (W) => scene(W, async (X) => {
    const p = W.player; stage(W); p.vx = 0; p.dir = p.x < DX ? 1 : -1; room.shake = 0.5; play("hit"); await X.wait(0.45); room.shake = 0;
    await X.say(HERO, [
      "주인공이 온몸으로 쇠문을 밀어 봅니다. 꿈쩍도 하지 않습니다. 문틈으로 찬 바람이 들어옵니다.",
      L(HERO, "(카야가 말한 바람이다. 이 문은 밖으로 나 있어. 파우스토스는 벌써 빠져나갔다.)")]);
    play("mon_trial_boss"); room.back = null; room.off = []; room.shake = 1.2; await X.wait(0.7); lampOff(0); await X.wait(0.35); lampOff(1); await X.wait(0.35); room.shake = 0.6;
    look = { t0: W.time, draw: (ctx, w, t) => H.rubble(ctx, t) }; play("mon_trial_boss"); room.shake = 1.5; await X.wait(1.2);
    await X.say(HERO, [
      "문 뒤에서 무언가가 무너지는 소리가 납니다. 바닥이 크게 흔들리고 천장에서 돌이 떨어집니다.",
      L(HERO, "(나가면서 길을 무너뜨렸어. 이대로면 여기도 무너진다. 사람들이 아직 안에 있어!)"),
      "선반이 쓰러지며 초록 밀랍으로 봉한 장부 하나가 발끝까지 미끄러져 옵니다.",
      L(HERO, "(읽을 시간이 없어. 일단 가져가자.)")]);
    AU.G.completeSpot("boss_door"); AU.G.save("escape"); W.travel("hide_fall", H.FALL_X);
  });
  // 천장에서 떨어지는 돌과 먼지(화면 효과)
  H.stone = (ctx, x, y, w, rot, tone) => {   // 바위 조각. 그림(hide_stones.webp, 정사각 여섯 칸: 앞 넷은 아지트, 뒤 둘은 협곡의 밝은 바위)이 있으면 그림으로. 새 그림이 오면 이 파일만 바꾸면 됨
    if (AU.Img.has("ob_hide_stones")) { const im = AU.Img.get("ob_hide_stones"), f = im.naturalHeight, n = Math.floor(im.naturalWidth / f), h = Math.abs(Math.round(w * 13)), k = Math.abs(Math.round(x * 3 + y)), i = tone === "warm" ? [n - 2, n - 1, n - 2, 1, n - 1][k % 5] : h % Math.max(1, n - 2), s = w * (tone === "warm" ? 2.0 + (k % 4) * 0.2 : 2.25); ctx.save(); ctx.translate(x, y); ctx.rotate(tone === "warm" ? ((k * 7) % 21 - 10) * 0.075 : rot); ctx.drawImage(im, i * f, 0, f, f, -s / 2, -s / 2, s, s); ctx.restore(); return; }
    const k = Math.abs(Math.round(x * 7 + w * 3)) % 3, P = [[[-1, 0.1], [-0.7, -0.62], [-0.05, -0.8], [0.6, -0.56], [1, 0.12], [0.62, 0.62], [-0.3, 0.7], [-0.82, 0.48]], [[-0.94, -0.12], [-0.4, -0.74], [0.42, -0.7], [0.96, -0.2], [0.8, 0.5], [0.1, 0.72], [-0.66, 0.58]], [[-1, 0.3], [-0.78, -0.4], [-0.2, -0.62], [0.34, -0.82], [0.86, -0.34], [0.98, 0.34], [0.4, 0.66], [-0.5, 0.62]]][k], C = tone === "warm" ? ["#5A4C48", "#766459", "#3C3233"] : ["#4F4759", "#6E6579", "#332B3E"];
    const path = (pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a * w, b * w) : ctx.moveTo(a * w, b * w))); ctx.closePath(); }, n = P.length;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineJoin = "round"; path(P); ctx.fillStyle = C[0]; ctx.fill(); ctx.save(); ctx.clip();
    path([P[0], P[1], P[2], P[3], [0.2, -0.22], [-0.3, -0.05]]); ctx.fillStyle = C[1]; ctx.fill(); path([P[n - 1], [-0.3, -0.05], [0.2, -0.22], P[4], [1.1, 1.1], [-1.1, 1.1]]); ctx.fillStyle = C[2]; ctx.globalAlpha *= 0.75; ctx.fill(); ctx.restore();
    ctx.strokeStyle = "#1B1422"; ctx.lineWidth = Math.max(1.5, w * 0.07); path(P); ctx.stroke(); ctx.restore(); };
  // 쌓인 돌 그림(ob_stone_pile, ob_mouth_blocked)이 있으면 낱돌 대신 그 그림을 씀. x: 가운데, y: 바닥, w: 너비
  H.pile = (ctx, key, x, y, w) => { if (!AU.ASSETS[key] || !AU.Img.has(key)) return false; const im = AU.Img.get(key), h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, x - w / 2, y - h, w, h); return true; };
  H.rubble = (ctx, t) => { for (let i = 0; i < 13; i++) { const x = 60 + (i * 397) % 1180, d = (i * 0.31) % 1.6, u = (t - d) / 0.9; if (u < 0) continue; const y = Math.min(FLOOR + (i % 3) * 14, -40 + 680 * u * u); H.stone(ctx, x, y, 12 + (i % 4) * 6, y >= FLOOR ? i : i + t * 4); } ctx.save(); for (let i = 0; i < 6; i++) glow(ctx, 120 + i * 210, 560, 190, 0.22 * Math.min(1, t), "120,108,128"); ctx.restore(); };
})();
