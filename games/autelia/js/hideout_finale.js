/* 1막 4장 끝: 파우스토스의 연구실(hide_study) → 아지트 심부(hide_boss)
   연구실: 파우스토스와 비렌이 서서 주인공을 맞음(대사) → 비렌과 싸움 → 체력 절반이면 싸움이 멈추고 파우스토스가 걸어가 주사를 놓음 → 변형된 비렌과 다시 싸움
           → 비렌이 쓰러지면 파우스토스가 당황해 심부로 도망감
   심부:   마지막 실험 → 움브라 탄생 → 움브라가 파우스토스를 삼킴 → 싸움. 쓰러뜨린 자리에는 깨진 안경만 남음(6막에서 다시 나타날 떡밥. 해설은 죽었다고 말하지 않음)
   장면이 이어지는 동안(W.cut)에는 주인공과 적이 모두 멈추고, 걷기·주사·그림자는 W.time으로 움직여 다른 창을 열면 함께 멈춤.
   깃발: study_met(첫 대사를 봄) · viren_mutated(변형됨) · umbra_summoned(움브라가 깨어남). 장면 도중에 끄면 그 장면의 처음부터 다시 */
window.AU = window.AU || {};
(function () {
  const H = AU.Hideout, FLOOR = 590, HOME = 1140, L = (npc, t) => ({ npc, t });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const FA = { name: "파우스토스", portrait: "pt_faustos" }, FA_MAD = { name: "파우스토스", portrait: "pt_faustos_mad" }, FA_SHOCK = { name: "파우스토스", portrait: "pt_faustos_shock" };
  const RES = { name: "연구원 비렌", portrait: "pt_researcher" };
  const play = (n) => { try { if (AU.Sfx) AU.Sfx.play(n); } catch (e) { /* 소리 실패는 무시 */ } };
  const F = () => AU.G.S.flags, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);

  /* ---------- 장면 진행 ---------- */
  // 맵을 나가거나 다시 들어오면(적 목록이 새로 만들어짐) 앞 장면은 그 자리에서 버려짐
  const scene = (W, fn) => {
    const tok = W.monsters; W.cut = tok; W.projs = [];
    const until = (ok) => new Promise((res) => { const iv = setInterval(() => { if (W.monsters !== tok) { clearInterval(iv); return; } if (ok()) { clearInterval(iv); res(); } }, 30); });
    const X = {
      until, wait: (sec) => { const t = W.time + sec; return until(() => W.time >= t); },
      async say(who, lines) { await until(() => !W.trans && !AU.UI.anyOpen()); AU.UI.say(who, lines); const d = AU.UI.dialog; await until(() => AU.UI.dialog !== d && !AU.UI.anyOpen()); },
      async walk(a, x, speed, run) { if (Math.abs(x - a.x) < 4) return; move(W, a, x, speed, run); await until(() => W.time >= a.t1); a.x = x; a.t1 = null; a.run = false; },
      async hero(x) { const p = W.player; if (p.x < x - 6) { W.virt = { dir: 1 }; const t = W.time + 3; await until(() => p.x >= x || W.time > t); } W.virt = null; p.vx = 0; p.dir = 1; }
    };
    const done = () => { if (W.cut === tok) W.cut = null; W.virt = null; };
    return until(() => !W.trans).then(() => { W.prompt = ""; return fn(X); }).then(done, (e) => { done(); console.error(e); });
  };

  /* ---------- 배우: 맵 위에 서 있는 인물(적·주민이 아님) ---------- */
  let cast = {}, castTok = null, look = null;   // look: 어둠·주사 같은 화면 효과 { t0, draw(ctx, k초) }
  const stage = (W) => { if (castTok !== W.monsters) { castTok = W.monsters; cast = {}; look = null; } return cast; };
  H.cast = () => (castTok === AU.World.monsters ? cast : {});   // 시험용
  const posX = (W, a) => (a.t1 == null ? a.x : a.x0 + (a.x1 - a.x0) * clamp((W.time - a.t0) / Math.max(0.01, a.t1 - a.t0), 0, 1));
  const move = (W, a, x, speed, run) => { a.x0 = a.x; a.x1 = x; a.t0 = W.time; a.t1 = W.time + Math.abs(x - a.x) / speed; a.dir = x < a.x ? -1 : 1; a.run = !!run; };
  const faustos = (W, x, dir) => (stage(W).fa = { x, dir: dir || -1 });
  const image = (ctx, key, x, w, dir, o) => {   // 발끝이 바닥에 닿게 그림. cut: 아래쪽을 바닥 밑으로 감춤(무릎 꿇은 모습), dark: 0(원래 색)~1(검은 그림자)
    if (!AU.Img.has(key)) return; o = o || {}; const im = AU.Img.get(key), k = (o.k || 1), dw = w * k, dh = dw * im.naturalHeight / im.naturalWidth, c = 1 - (o.cut || 0);
    ctx.save(); ctx.translate(x, FLOOR + (o.dy || 0)); ctx.scale(dir < 0 ? -1 : 1, 1); if (o.rot) ctx.rotate(o.rot); ctx.globalAlpha *= o.a == null ? 1 : o.a;
    if (o.dark && "filter" in ctx) ctx.filter = "brightness(" + (1 - o.dark).toFixed(2) + ")";
    ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * c, -dw / 2, -dh * c * (o.sy || 1), dw, dh * c * (o.sy || 1)); ctx.restore();
  };
  const shade = (ctx, x, r) => { ctx.save(); ctx.fillStyle = "rgba(20,10,30,.35)"; ctx.beginPath(); ctx.ellipse(x, FLOOR - 1, r, 6, 0, 0, 7); ctx.fill(); ctx.restore(); };

  const drawFaustos = (ctx, W, a) => {
    const x = posX(W, a), go = a.t1 != null && W.time < a.t1, fr = go ? Math.floor((W.time - a.t0) * (a.run ? 10 : 7)) % 4 : 0, breathe = go ? 0 : Math.sin(W.time * 2.4) * 1.2;
    const out = a.run ? clamp((1262 - x) / 60, 0, 1) : 1; if (out <= 0 || a.gone) return;
    ctx.save(); ctx.globalAlpha = out; shade(ctx, x, 40);
    W.sprite(ctx, a.run ? "faustos_run" : "faustos", x + (a.shake ? Math.sin(W.time * 46) * 1.6 : 0), FLOOR, 190 + breathe, a.dir, fr);
    if (a.syringe) {   // 뻗은 손에 든 검은 주사기
      const hx = x + a.dir * (go ? 40 : 36), hy = FLOOR - 95 - breathe * 0.5, d = a.dir, push = a.push || 0;
      ctx.translate(hx, hy); ctx.scale(d, 1); if (a.down) ctx.rotate(1.05); ctx.lineCap = "round"; ctx.strokeStyle = "#E9E2F2"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(40, 0); ctx.stroke();
      ctx.fillStyle = "rgba(226,216,240,.9)"; W.rr(ctx, 0, -6, 25, 12, 3); ctx.fill(); ctx.fillStyle = "#2A1038"; W.rr(ctx, 2 + 20 * push, -4, 21 - 20 * push, 8, 2); ctx.fill();
      ctx.strokeStyle = "#B9A9CC"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-13 + 11 * push, 0); ctx.moveTo(-13 + 11 * push, -7); ctx.lineTo(-13 + 11 * push, 7); ctx.stroke();
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(W.time * 8); ctx.fillStyle = "#A45CE8"; ctx.beginPath(); ctx.arc(13, 0, 20, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (a.syringe && a.down && a.push > 0) {   // 바늘 끝에서 늑대에게로 떨어지는 검은 액체
      ctx.save(); ctx.strokeStyle = "#2A1038"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -W.time * 90; const nx = x + a.dir * 56, ny = FLOOR - 58; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + a.dir * 4, ny + 30 * Math.min(1, a.push * 3)); ctx.stroke(); ctx.restore();
    }
  };
  const drawViren = (ctx, W, a) => {
    if (a.pose === "lie") { const k = ease(clamp((W.time - a.t) / 0.5, 0, 1)); shade(ctx, a.x, 78); image(ctx, "mon_researcher", a.x - a.dir * 84 * k, 78, a.dir, { rot: 1.5 * k, dy: -6 - 14 * k }); return; }
    shade(ctx, a.x, 34); image(ctx, "mon_researcher", a.x + (a.shake ? Math.sin(W.time * 52) * a.shake : 0), 78, a.dir, { cut: 0.24, rot: 0.1, dy: 3 });   // 무릎 꿇음
  };
  const glasses = (ctx, x) => {   // 깨진 안경: 둥근 알 두 개 중 하나는 금이 가고 하나는 비어 있음
    ctx.save(); ctx.translate(x, FLOOR + 6); ctx.rotate(-0.06); ctx.fillStyle = "rgba(20,10,30,.4)"; ctx.beginPath(); ctx.ellipse(0, 9, 36, 5, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#B08A4E"; ctx.lineCap = "round"; ctx.fillStyle = "rgba(210,225,240,.45)";
    ctx.beginPath(); ctx.ellipse(-15, 0, 12, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(15, 1, 12, 9, 0, 0.5, 5.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(0, -6, 4, -1); ctx.moveTo(-27, -1); ctx.lineTo(-40, -7); ctx.moveTo(27, 1); ctx.lineTo(38, 9); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = "#F4F8FF"; ctx.beginPath(); ctx.moveTo(-23, -4); ctx.lineTo(-15, 1); ctx.lineTo(-18, 7); ctx.moveTo(-15, 1); ctx.lineTo(-6, -3); ctx.stroke();
    ctx.fillStyle = "rgba(230,240,255,.8)"; for (const [a, b] of [[22, 11], [9, 13], [33, 14]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + 5, b - 3); ctx.lineTo(a + 6, b + 2); ctx.fill(); }
    ctx.restore();
  };

  /* ---------- 어둠 효과 ---------- */
  const glow = (ctx, x, y, r, a, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + c + "," + a + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  const shards = (ctx, x, k, n) => {   // 몸에서 솟는 검은 결정 조각
    ctx.save(); for (let i = 0; i < n; i++) { const an = -Math.PI * (0.08 + 0.84 * ((i * 0.37) % 1)), d = 30 + k * (110 + (i % 4) * 34), px = x + Math.cos(an) * d, py = FLOOR - 95 + Math.sin(an) * d * 0.9 + k * k * 90; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(px, py); ctx.rotate(an + k * 5 + i); ctx.fillStyle = i % 3 ? "#2B1238" : "#A45CE8"; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(5, 0); ctx.lineTo(0, 9); ctx.lineTo(-5, 0); ctx.fill(); ctx.restore(); } ctx.restore();
  };
  // 연구실: 비렌이 변형됨. 무릎 꿇은 비렌이 떨다가 검은 그림자로 부풀고, 색이 돌아오며 변형된 모습이 드러남
  const MUT_T = 2.6, mutate = (x, dir) => ({ draw(ctx, W, t) {
    const d = AU.MONSTERS.hide_viren_mut, k = clamp(t / MUT_T, 0, 1), pulse = 0.5 + 0.5 * Math.sin(t * 22);
    glow(ctx, x, FLOOR - 100, 130 + 150 * k, 0.35 + 0.25 * pulse * (1 - k), "150,80,230");
    if (t < 0.9) image(ctx, "mon_researcher", x + Math.sin(t * 60) * (2 + 5 * t), 78, dir, { cut: 0.24, rot: 0.1, dy: 3, dark: clamp(t / 0.9, 0, 1) * 0.85 });
    else { const g = ease(clamp((t - 0.9) / 1.1, 0, 1)), c = ease(clamp((t - 1.8) / 0.8, 0, 1)); image(ctx, "mon_viren_mut", x + Math.sin(t * 50) * 3 * (1 - c), d.sw, dir, { k: 0.5 + 0.5 * g, dark: 0.95 * (1 - c) }); }
    if (t > 0.8 && t < 1.9) shards(ctx, x, (t - 0.8) / 1.1, 16);
  } });
  // 심부: 사방의 검은 원석에서 실험대 위 늑대에게로 어둠이 흘러듦
  const SRC = [[436, 330], [1062, 330], [90, 540], [1196, 540], [640, 250]], BX = 700;
  const flow = (ctx, W, amt) => {
    ctx.save(); for (let s = 0; s < SRC.length; s++) { const [sx, sy] = SRC[s], mx = (sx + BX) / 2, my = Math.min(sy, 470) - 60 + Math.sin(W.time * 2 + s) * 14;
      for (let i = 0; i < 26; i++) { const u = (W.time * (0.22 + 0.28 * amt) + i / 26 + s * 0.13) % 1, v = 1 - u, sway = Math.sin(u * 13 + s * 2 + W.time * 3 + (i % 3) * 1.4) * (10 + 16 * v), x = v * v * sx + 2 * v * u * mx + u * u * BX + sway * 0.4, y = v * v * sy + 2 * v * u * my + u * u * (FLOOR - 40) + sway;
        glow(ctx, x, y, (i % 4 ? 20 + (i % 5) * 5 : 12) * (0.7 + 0.6 * amt), ((i % 4 ? 0.34 : 0.4) + 0.4 * amt) * Math.min(1, u * 6) * Math.min(1, v * 6), i % 4 ? "18,5,30" : "150,80,220"); } } ctx.restore();
  };
  const beast = (ctx, W, a) => { shade(ctx, a.x, 70); glow(ctx, a.x, FLOOR - 30, 110, 0.35, "130,70,210"); image(ctx, "mon_hide_beast", a.x, 150, -1, { sy: 0.72 + 0.025 * Math.sin(W.time * 3.2), dark: 0.45, dy: 2 }); };
  const umbra = (ctx, x, dir, o) => image(ctx, "mon_umbra_base", x, 313, dir, o);
  const BIRTH_T = 4.2, birth = { draw(ctx, W, t) {   // 어둠이 몰려듦 → 늑대가 검은 덩어리가 됨 → 움브라의 그림자가 일어섬 → 색이 돌아옴
    const amt = clamp(t / 1.2, 0, 1) * (1 - clamp((t - 2.6) / 0.8, 0, 1)); flow(ctx, W, 0.4 + 0.6 * amt);
    ctx.save(); ctx.fillStyle = "rgba(10,4,18," + (0.45 * clamp(t / 1.4, 0, 1) * (1 - clamp((t - 3.2) / 1, 0, 1))).toFixed(3) + ")"; ctx.fillRect(0, 0, 1280, 720); ctx.restore();
    glow(ctx, BX, FLOOR - 80, 180 + 120 * amt, 0.6 * amt + 0.15, "140,70,220");
    if (t < 1.8) image(ctx, "mon_hide_beast", BX + Math.sin(t * 50) * 3, 150, -1, { sy: 0.72 + 0.1 * t, k: 1 + 0.12 * t, dark: 0.45 + 0.5 * clamp(t / 1.5, 0, 1), dy: 2 });
    else { const g = ease(clamp((t - 1.8) / 1.2, 0, 1)), c = ease(clamp((t - 3) / 1, 0, 1)); umbra(ctx, BX, -1, { k: 0.62 + 0.38 * g, dark: 0.96 * (1 - c) }); }
    if (t > 1.7 && t < 2.8) shards(ctx, BX, (t - 1.7) / 1.1, 18);
  } };
  // 심부: 움브라의 그림자가 바닥을 타고 뻗어 파우스토스를 덮고, 함께 움브라에게 돌아감
  const SWALLOW_T = 3, swallow = (fx) => ({ draw(ctx, W, t) {
    const reach = ease(clamp(t / 0.8, 0, 1)) * (1 - ease(clamp((t - 2.1) / 0.8, 0, 1))), up = ease(clamp((t - 0.7) / 0.6, 0, 1)) * (1 - ease(clamp((t - 1.7) / 0.6, 0, 1))), x1 = BX + 60 + (fx - BX) * reach;
    ctx.save(); ctx.fillStyle = "rgba(14,5,24,.96)";
    ctx.beginPath(); ctx.moveTo(BX - 120, FLOOR + 2); for (let i = 0; i <= 24; i++) { const x = BX - 120 + (x1 + 70 - (BX - 120)) * i / 24; ctx.lineTo(x, FLOOR - 7 - 4 * Math.sin(x * 0.05 + W.time * 9)); } ctx.quadraticCurveTo(x1 + 96, FLOOR + 6, x1 + 40, FLOOR + 14); ctx.lineTo(BX - 90, FLOOR + 14); ctx.fill();
    if (up > 0) {   // 바닥에서 솟은 어둠이 양쪽에서 감싸 안듯 덮음: 가운데 덩어리 + 안으로 휘는 갈래들
      const hh = 188 * up; ctx.beginPath(); ctx.moveTo(fx - 92, FLOOR + 8); for (let i = 0; i <= 24; i++) { const u = i / 24, q = Math.sin(u * Math.PI); ctx.lineTo(fx - 78 + 156 * u, FLOOR + 6 - hh * Math.pow(q, 0.38) - 8 * q * Math.sin(u * 15 + W.time * 9)); } ctx.lineTo(fx + 92, FLOOR + 8); ctx.fill();
      for (let i = 0; i < 8; i++) { const o = (i - 3.5) / 3.5, sg = o < 0 ? -1 : 1, bx = fx + o * 84, h = up * (214 + 34 * Math.sin(W.time * 5 + i * 2.3) - 26 * Math.abs(o)), tx = bx - sg * (26 + 26 * Math.abs(o)) * up, w = 19; ctx.beginPath(); ctx.moveTo(bx - w, FLOOR + 8);
        ctx.bezierCurveTo(bx - w + sg * 16, FLOOR - h * 0.45, bx - w * 0.5 + sg * 12, FLOOR - h * 0.85, tx, FLOOR - h); ctx.bezierCurveTo(bx + w * 0.3 + sg * 6, FLOOR - h * 0.72, bx + w + sg * 10, FLOOR - h * 0.4, bx + w, FLOOR + 8); ctx.fill(); }
    }
    ctx.restore();
  } });
  const effect = async (W, X, e, sec, at) => { look = Object.assign({ t0: W.time }, e); for (const [t, fn] of at || []) { await X.until(() => W.time >= look.t0 + t); fn(); } await X.until(() => W.time >= look.t0 + sec); look = null; };

  const deco = (ctx, W, layer) => {
    if (castTok !== W.monsters) return; const c = cast;
    if (layer === "front") {
      if (W.mapId === "hide_boss" && c.beast) { flow(ctx, W, 0); beast(ctx, W, c.beast); }
      if (c.umbra) { shade(ctx, BX, 130); umbra(ctx, BX, c.umbra.dir, { sy: 1 + 0.015 * Math.sin(W.time * 3) }); }
      if (c.viren) drawViren(ctx, W, c.viren); if (c.glasses) glasses(ctx, c.glasses.x); if (c.fa) drawFaustos(ctx, W, c.fa);
    }
    if (layer === "over" && look) look.draw(ctx, W, W.time - look.t0);
  };
  AU.MAPS.hide_study.deco = deco; AU.MAPS.hide_boss.deco = deco;

  /* ---------- 연구실 ---------- */
  const killSum = (W) => W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; W.fx.push({ kind: "ring", x: q.x, y: q.y - 4, t: 0, dur: 0.5, r: 60, color: "#B07AE8" }); } });
  const virenIn = (W) => W.monsters.find((m) => m.alive && (m.type === "hide_viren2" || m.type === "hide_viren_mut"));
  H.studyRoom = function (intro) {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S) return; const st = G.questStatus("q_h1d"), c = stage(W);
    if (st === "done") { if (G.questStatus("q_h1f") === "active" && !c.viren) c.viren = { x: 760, dir: -1, pose: "lie", t: -9 }; return; }   // 동료들이 데려가기 전까지는 그 자리에 쓰러져 있음
    if (st !== "active") return;
    const mut = !!F().viren_mutated, met = !!F().study_met;
    if (!c.fa) faustos(W, intro && !mut && !met ? 960 : HOME); if (!virenIn(W)) { const v = W.spawn(mut ? "hide_viren_mut" : "hide_viren2", 820, undefined, 200, 1000, "boss"); v.dir = -1; }
    if (!intro || W.cut === W.monsters) return;
    if (mut) return scene(W, (X) => X.wait(0.5));   // 변형된 뒤에 다시 들어오면 숨 돌릴 틈만 두고 바로 싸움
    scene(W, async (X) => {
      const p = W.player; p.dir = 1;
      if (met) { await X.wait(0.4); await X.say(FA, [L(FA, "다시 왔군. 비렌, 아직 끝나지 않았네. 계속하게."), L(RES, "......네.")]); return; }
      await X.hero(Math.max(p.x, 330)); await X.wait(0.2);
      await X.say(FA, [
        L(HERO, "(검은 결정이 박힌 팔을 한 백발 사내... 기록장마다 서명돼 있던 그 이름, 파우스토스다. 곁에는 얼굴에 멍이 든 비렌이 서 있다.)"),
        L(FA, "호오, 낙인을 단 손님이로군. 내 재료들을 우리에서 꺼내 준 게 자네였나."),
        L(HERO, "재료가 아니에요. 레오도, 다른 분들도 전부 사람이에요."),
        L(FA, "그래, 사람이지. 그래서 귀한 걸세. 짐승으로는 끝내 알 수 없는 게 있거든."),
        L(RES, "...파우스토스 님. 그 사람들은 이제 그만 놓아주셔도..."),
        L(FA_MAD, "비렌. 밤마다 재료에게 빵을 넣어 준 게 누구였더라?"),
        L(RES, "......"),
        L(FA, "그 다정함, 이번 한 번은 눈감아 주지. 저 용사를 쓰러뜨린다면."),
        L(RES, "......알겠습니다, 파우스토스 님."),
        L(HERO, "비렌, 싸우고 싶지 않잖아요!"),
        L(RES, "...그러니까 돌아가라고 했잖아. 왜 여기까지 온 거야."),
        L(HERO, "(비렌의 손이 떨리고 있다. 원해서 싸우는 게 아니야.)")]);
      F().study_met = true; await X.walk(c.fa, HOME, 260); c.fa.dir = -1; G.save("viren");
    });
  };
  /* 비렌 체력 절반 → 싸움이 멈추고 파우스토스가 걸어와 검은 주사를 놓음 → 변형 */
  setInterval(() => {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S || !W.player || F().viren_mutated || W.isBlocked()) return;
    const v = W.monsters.find((m) => m.alive && m.type === "hide_viren2"); if (!v || v.hp > v.maxHp * 0.5) return;
    H.inject(W, v);
  }, 200);
  H.inject = (W, v) => scene(W, async (X) => {
    const c = stage(W), fa = c.fa || faustos(W, HOME), p = W.player, x = clamp(v.x, 200, 1000), dir = p.x < x ? -1 : 1; killSum(W); v.alive = false; v.respawnT = -1; p.vx = 0;
    c.viren = { x, dir, pose: "kneel" }; await X.wait(0.6);
    await X.say(RES, [
      L(RES, "크윽... 파우스토스 님, 조금만... 조금만 더 시간을..."),
      L(FA, "시간은 충분히 줬네. 재료에게 정을 주는 연구원은 필요 없어."),
      L(FA, "뭐, 상관없네. 연구원으로는 끝났어도, 재료로는 아직 쓸모가 있으니까.")]);
    fa.syringe = true; await X.walk(fa, x + 82, 340); fa.dir = -1; await X.wait(0.25);
    await X.say(RES, [
      L(HERO, "(저 주사기... 안에 검은 액체가 들어 있어!)"),
      L(RES, "그, 그건... 안 됩니다. 사람 몸은 버티지 못한다고, 기록에도..."),
      L(HERO, "비렌, 피해요!"),
      L(FA_MAD, "가만히 있게. 금방 끝나니까.")]);
    fa.x = x + 66; play("fragment"); c.viren.shake = 1.5; const t0 = W.time; await X.until(() => { fa.push = clamp((W.time - t0) / 0.9, 0, 1); c.viren.shake = 1.5 + 3 * fa.push; return fa.push >= 1; });
    fa.syringe = false; c.viren = null; move(W, fa, x + 170, 260); fa.dir = -1;   // 주사를 놓고 한 걸음 물러섬
    await effect(W, X, mutate(x, dir), MUT_T, [[0.9, () => play("mon_trial_boss")], [1.9, () => { W.fx.push({ kind: "ring", x, y: 586, t: 0, dur: 0.6, r: 150, color: "#8E5BD0" }, { kind: "wave", x, y: 584, t: 0, dur: 0.5, r: 150, color: "#D9B8FF" }); }]]);
    fa.x = x + 170; fa.t1 = null; F().viren_mutated = true; const m = W.spawn("hide_viren_mut", x, undefined, 200, 1000, "boss"); m.dir = dir; m.cd = 1.2;
    await X.say(FA, [
      L({ name: "변형된 비렌", portrait: "pt_researcher" }, "으아아아...! 그만... 어둠이... 넘쳐흐른다...!"),
      L(FA_MAD, "보게! 어둠을 받아들인 몸은 이렇게 강해지지. 자, 용사. 이 아이를 상대해 보게!")]);
    if (fa.x < HOME) await X.walk(fa, HOME, 420); fa.x = HOME; fa.dir = -1; m.state = "chase"; AU.G.save("viren");
  });
  /* 변형 비렌 처치(q_h1d 완료 → q_h1f 자동 시작) → 파우스토스가 당황해 심부로 도망감 */
  H.virenDown = function (W, m) {
    killSum(W); const x = clamp(m ? m.x : 700, 200, 1000);
    scene(W, async (X) => {
      const c = stage(W), fa = c.fa || faustos(W, HOME), p = W.player; p.vx = 0; fa.dir = -1;
      await X.wait(0.45); c.viren = { x, dir: p.x < x ? -1 : 1, pose: "kneel" }; look = { t0: W.time, draw: (ctx, w, t) => { if (t < 1.1) shards(ctx, x, t / 1.1, 16); } }; await X.wait(0.8); look = null;
      p.dir = p.x < x ? 1 : -1; fa.shake = true;
      await X.say(FA, [
        L(HERO, "(변형된 비렌이 무릎을 꿇었다. 몸에서 검은 결정이 부서져 내린다.)"),
        L(FA_SHOCK, "...멈췄다? 어째서. 그만한 양을 넣었는데, 어째서 쓰러지지?"),
        L(RES, "...그 사람들... 무사히... 나갔나..."),
        L(HERO, "네. 레오가 당신 덕분에 버텼다고 했어요."),
        L(RES, "......다행이다.")]);
      c.viren.pose = "lie"; c.viren.t = W.time; await X.wait(0.9);
      await X.say(FA, [
        "비렌은 그대로 정신을 잃습니다. 가늘지만 숨은 붙어 있습니다.",
        L(FA_SHOCK, "그럴 리가 없어. 계산은 맞았네. 분명히 맞았는데..."),
        L(HERO, "이제 당신 차례예요, 파우스토스."),
        L(FA_SHOCK, "오, 오지 말게! 아직 하나 남았어. 마지막 실험, 그것만 끝나면...!")]);
      fa.shake = false; play("mapchange"); await X.walk(fa, 1275, 430, true); fa.gone = true;
      await X.say(HERO, [L(HERO, "(안쪽 방으로 도망쳤다. 마지막 실험이라니... 서둘러 막아야 해.)")]);
    });
  };

  /* ---------- 심부 ---------- */
  H.bossRoom = function () {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_boss" || !G || !G.S) return; const st = G.questStatus("q_h1f"), c = stage(W);
    if (F().boss_umbra_boss && (st === "active" || st === "ready")) c.glasses = { x: 700 };
    if (st !== "active" || F().umbra_summoned || W.cut === W.monsters) return;
    c.beast = { x: BX }; const fa = faustos(W, 850); fa.syringe = true; fa.shake = true;
    scene(W, async (X) => {
      const p = W.player; p.dir = 1; await X.hero(Math.max(p.x, 340)); await X.wait(0.2);
      await X.say(FA, [
        L(HERO, "(방 한가운데 늑대 한 마리가 누워 있다. 사방의 검은 원석에서 어둠이 그리로 흘러들고 있어...!)"),
        L(FA_SHOCK, "벌써 따라왔나...! 아직 한 병이 남았는데. 조금만, 조금만 더 있으면 되는데!"),
        L(HERO, "그만둬요! 비렌이 어떻게 됐는지 봤잖아요."),
        L(FA_SHOCK, "비렌은 그릇이 작았던 거야. 이 녀석은 다르네. 짐승 사백 마리의 어둠을 담고도 아직 숨을 쉰다고."),
        L(FA_MAD, "그래, 지금이다. 마지막 실험을 여기서 끝내겠네!")]);
      fa.shake = false; await X.walk(fa, BX + 72, 300); fa.dir = -1; fa.down = true; await X.wait(0.25); play("fragment"); const t0 = W.time; await X.until(() => (fa.push = clamp((W.time - t0) / 0.9, 0, 1)) >= 1);
      fa.syringe = fa.down = false; c.beast = null; fa.push = 0; move(W, fa, 1000, 230); fa.dir = -1;   // 주사를 놓고 물러섬
      await effect(W, X, birth, BIRTH_T, [[1.8, () => play("mon_trial_boss")], [3, () => { fa.x = 1000; fa.t1 = null; W.fx.push({ kind: "ring", x: BX, y: 586, t: 0, dur: 0.7, r: 200, color: "#9B7FD1" }); }]]);
      fa.x = 1000; fa.t1 = null; c.umbra = { dir: -1 };
      await X.say(FA, [
        L(FA_MAD, "됐어... 됐다! 짐승 사백 마리의 어둠을 한 몸에 담은 그릇! 일어나라, 움브라!"),
        L(FA_MAD, "자, 저 용사에게 보여 줘라. 어둠이 얼마나 강한지!")]);
      await X.wait(0.4); c.umbra.dir = 1; play("mon_trial_boss"); fa.shake = true; await X.wait(0.6);
      await X.say(FA, [
        "움브라가 천천히 고개를 돌립니다. 붉은 눈이 파우스토스를 향합니다.",
        L(FA_SHOCK, "...왜 나를 보지? 저쪽이다. 저쪽이라고!"),
        L(FA_SHOCK, "머, 멈춰! 너를 만든 건 나야...!")]);
      await effect(W, X, swallow(1000), SWALLOW_T, [[0.7, () => play("mon_trial_boss")], [1.35, () => { fa.gone = true; }]]);
      await X.wait(0.4); c.umbra.dir = -1; await X.wait(0.3);
      await X.say(HERO, [
        L(HERO, "(파우스토스가... 어둠 속으로 사라졌다. 자기가 만든 것에게 삼켜진 거야.)"),
        L(HERO, "(움브라가 이쪽을 본다. 온다!)")]);
      c.umbra = null; c.fa = null; F().umbra_summoned = true; W.syncBoss(); const u = W.monsters.find((m) => m.alive && m.type === "umbra_boss"); if (u) { u.dir = -1; u.cd = 1.5; }
      W.fx.push({ kind: "ring", x: BX, y: 586, t: 0, dur: 0.7, r: 200, color: "#9B7FD1" }); G.save("umbra");
    });
  };
  H.glasses = (W, x) => { stage(W).glasses = { x: clamp(x + 64, 120, 900) }; };
})();
