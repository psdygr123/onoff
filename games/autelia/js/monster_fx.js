/* 12-10 몬스터 공격 이펙트: 몬스터마다 색과 모양을 정해 공격 동작에 이펙트를 붙입니다.
   기존 코드는 바꾸지 않고 World의 함수를 감싸서 더합니다(sfx_wire.js와 같은 방식). 이 파일이 없어도 게임은 그대로 동작합니다.
   - 준비 동작(windup)에는 아무 표시도 그리지 않음(12-29 동그란 고리를 없앰. 자세만 보고 알아봄)
   - 돌진(lunge): 지나간 자리에 흙먼지·그림자·잎·불씨 등
   - 돌진에 맞음: 할퀸 자국·칼자국·독니 등
   - 내려치기(slam): 몬스터 색의 충격 고리 + 돌·얼음·잎·불씨 파편이나 빛기둥
   - 쏘는 공격(wave): 물방울·포자·불덩이·빛의 창·어둠 구슬·책장·흙덩이·별 */
window.AU = window.AU || {};
(function () {
  const W = AU.World; if (!W) return;
  // c: 대표 색, lt: 돌진 자국, hit: 돌진에 맞았을 때, sl: 내려치기 파편, pj: 쏘는 공격 모양
  const D = (c, lt, hit, sl, pj) => ({ c, lt, hit, sl, pj });
  AU.MON_FX = {
    // 1막
    fox: D("#E8A15A", "dust", "claw"), wild_boar: D("#B08A5A", "dust", "bash"), snake: D("#8BCF5A", "dust", "fang"), rat: D("#A79C8E", "dust", "claw"), crab: D("#7CC7F2", "water", "bash"),
    trial_boss: D("#8C6CD6", "shadow", "bash", "shadow", "shadow"), umbra_boss: D("#8C6CD6", "shadow", "bash", "shadow", "shadow"),
    lab_thrower: D("#A66BE8", "dust", "bash"), lab_injector: D("#A66BE8", "dust", "bash"), lab_summoner: D("#A66BE8", "dust", "bash"), hide_viren_mut: D("#A66BE8", "dust", "bash", "crystal"),
    hide_researcher: D("#A66BE8", "dust", "bash", null, "flask"), hide_viren2: D("#A66BE8", "dust", "bash", null, "flask"),   // 바닥에 약병을 굴림
    green_guard: D("#7FC4A4", "dust", "bash", "rock", "surge"), vasan_gate: D("#7CC7E6", "dust", "bash", "rock", "surge"),   // 바닥을 훑는 물살
    // 2막 서부
    west_wolf: D("#C9C2B5", "dust", "claw"), west_smuggler: D("#9ED8F0", "dust", "blade"), quarry_beast: D("#9ED8F0", "dust", "bash", "crystal"), iron_soldier: D("#B8BEC6", "dust", "blade"), iron_keeper: D("#B8BEC6", "dust", "blade"),
    black_captain: D("#9AA1AC", "shadow", "blade", "rock", "iron"),
    // 3막 북부
    vine_scarecrow: D("#8BC34A", "leaf", "bash"), lake_spirit: D("#7CC7F2", "water", "bash", null, "water"), lantern_moth: D("#FFD36B", "wisp", "bash"), marble_sentinel: D("#E8E2D6", "dust", "bash", "rock"),
    purge_knight: D("#FFE9A8", "wisp", "blade"), cliff_griffin: D("#D9C6A0", "feather", "claw"), archbishop: D("#FFF2B0", "wisp", "bash", "holy", "holy"),
    moss_mushroom: D("#9BD66B", "leaf", "bash", null, "spore"), moon_rabbit: D("#E6ECFF", "wisp", "bash"), mist_stag: D("#CFE6EE", "mist", "bash"), frost_crab: D("#BDE6FF", "water", "bash", "ice"),
    root_spider: D("#C9B48A", "dust", "fang"), moss_golem: D("#9BD66B", "leaf", "bash", "leaf", "spore"), night_cultist: D("#6C86E8", "shadow", "bash", null, "shadow"), snow_leopard: D("#E6F2FF", "mist", "claw"),
    nyktea: D("#6C86E8", "shadow", "blade", "shadow", "shadow"),
    // 4막 동부
    scorpion: D("#E3C07A", "sand", "fang"), scarab: D("#E3C07A", "sand", "bash"), raider: D("#E3C07A", "sand", "blade"), grimoire: D("#8FD0FF", "wisp", "bash", null, "page"), star_owl: D("#FFE08A", "feather", "claw"),
    salamander: D("#FF9A4D", "ember", "fang", null, "flame"), forge_golem: D("#FF9A4D", "ember", "bash", "ember", "flame"), glass_lynx: D("#BFE9FF", "wisp", "claw"), star_guard: D("#FFE08A", "wisp", "blade", "holy", "star"),
    colossus: D("#FF8A3D", "ember", "bash", "ember", "flame"), oneiros: D("#8FA0FF", "shadow", "blade", "shadow", "star"),
    // 5막 중부
    shade_wolf: D("#6E5A9E", "shadow", "claw"), zealot: D("#FFF2B0", "wisp", "bash", null, "holy"), halo_guard: D("#FFE9A8", "wisp", "bash", "holy"), root_worm: D("#C9A15A", "dust", "fang", null, "dirt"),
    dawn_wisp: D("#FFD9A0", "wisp", "bash"), ink_shade: D("#5B5470", "shadow", "claw"), hero_ghost: D("#BFD9FF", "mist", "blade", "ghost"), abyss_eye: D("#7A5CC0", "shadow", "bash", null, "shadow"),
    end_hound: D("#5A3F99", "shadow", "claw"), eos: D("#FFD27A", "wisp", "blade", "holy", "holy"), shadow_end: D("#5A3F99", "shadow", "claw", "shadow", "shadow"),
    // 6막 포르투 노바 지하
    canal_leech: D("#8E6BC9", "dust", "fang", null, "dirt"), shadow_thief: D("#4E4A66", "shadow", "blade"), clock_guard: D("#C9A15A", "dust", "bash", "rock"), crystal_chimera: D("#B48CFF", "wisp", "claw", null, "shadow"), shadow_eater: D("#3A3550", "shadow", "claw", "shadow", "shadow"),
    // 7막 남쪽 바다
    coral_crab: D("#E07A5F", "dust", "claw", null, "dirt"), fog_jelly: D("#9FE3F0", "wisp", "fang"), drowned_sailor: D("#3F6E7A", "wisp", "blade"), barnacle_golem: D("#8A8F7A", "dust", "bash", "rock"), phorkys: D("#24485A", "wisp", "bash", "wisp", "surge")
  };
  const DEF = D("#D9C79A", "dust", "bash", "rock", null);
  const fxOf = (m) => {
    const f = (m && AU.MON_FX[m.type]) || DEF;
    return { c: f.c, lt: f.lt || "dust", hit: f.hit || "bash", sl: f.sl || "rock", pj: f.pj || (m && m.d && m.d.proj ? "orb" : "crescent") };
  };
  const R = (a, b) => a + Math.random() * (b - a), MAX = 360;
  // GPT로 받은 이펙트 그림(assets/fx/mfx_*.webp). 아직 못 불러왔으면 캔버스 도형으로 대신 그림
  const IMG = {}; AU.Img.after(() => { for (const n of ["flame", "spore", "holy", "shadow", "water", "star", "page", "dirt", "claw", "blade", "burst", "slam", "p_slash", "p_strike", "p_spin", "p_heal", "p_guard", "p_hit", "levelup", "summon", "boss_in", "dash", "potion", "death"]) { const im = new Image(); im.onload = () => { IMG[n] = im; }; im.src = "assets/fx/mfx_" + n + ".webp?v=1"; } });   // 12-29 첫 장소의 그림이 다 온 뒤에 받음
  const TINT = {};   // 몬스터 색으로 물들인 그림(그림·색·세기별로 한 번만 만듦)
  const tinted = (n, c, a) => { const im = IMG[n]; if (!im) return null; if (!c || !a) return im; const key = n + c + a; if (TINT[key]) return TINT[key]; const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const x = cv.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.globalAlpha = a; x.fillStyle = c; x.fillRect(0, 0, cv.width, cv.height); return (TINT[key] = cv); };
  const img = (w, n, x, y, o) => { if (!IMG[n]) return false; push(w, Object.assign({ kind: "mimg", n, x, y, t: 0, dur: 0.35, w: 120, dir: 1, tint: null, ta: 0, grow: 0.3, base: false }, o)); return true; };
  const push = (w, f) => { if (w.fx.length < MAX) w.fx.push(f); };
  // 날아가는 조각 하나: 위치 = 시작 + 속도×t + 중력
  const bit = (w, x, y, o) => push(w, Object.assign({ kind: "mbit", x, y, t: 0, dur: 0.5, vx: 0, vy: 0, g: 0, size: 5, shape: "dot", rot: R(0, 6.28), spin: R(-8, 8) }, o));

  AU.MFX = { bit, img, push, tinted, R };   // attacks.js가 같은 조각·그림을 씀

  const wrap = (name, before, after) => {
    const orig = W[name]; if (typeof orig !== "function") return;
    W[name] = function () {
      let ctx; try { ctx = before ? before.apply(this, arguments) : null; } catch (e) { /* 무시 */ }
      const r = orig.apply(this, arguments);
      try { if (after) after.call(this, ctx, r, arguments); } catch (e) { /* 이펙트 실패는 무시 */ }
      return r;
    };
  };

  /* ---------- 내려치기·쏘기: 기본 보라색을 몬스터 색으로 바꾸고 파편을 더함 ---------- */
  wrap("bossStrike", function (m) { return this.fx.length; }, function (n0, r, a) {
    const m = a[0], f = fxOf(m);
    if (m.pat === "slam") {
      for (let i = n0; i < this.fx.length; i++) { const e = this.fx[i]; if (e.kind === "ring" || e.kind === "wave") e.color = f.c; }
      const Rr = this.slamRadius(m), n = m.d.boss ? 22 : 14, y = m.y - 6;
      if (f.sl === "holy") {
        push(this, { kind: "mpillar", x: m.x, y: m.y, t: 0, dur: 0.6, w: Rr * 0.5, color: f.c });
        for (let i = 0; i < n; i++) bit(this, m.x + R(-Rr, Rr), y, { vy: R(-160, -60), dur: R(0.5, 0.8), size: R(3, 5), shape: "glow", color: f.c });
      } else if (f.sl === "shadow" || f.sl === "ghost") {
        for (let i = 0; i < n; i++) bit(this, m.x + R(-Rr, Rr) * 0.9, y - R(0, 20), { vx: R(-40, 40), vy: R(-90, -30), dur: R(0.6, 0.9), size: R(16, 28), shape: "smoke", color: f.c });
      } else {
        img(this, "slam", m.x, m.y + 4, { w: Rr * 1.5, dur: 0.55, base: true, grow: 0.15, tint: f.sl === "ember" ? null : f.c, ta: f.sl === "ember" ? 0 : 0.25 });
        const shape = { rock: "rock", crystal: "shard", ice: "shard", leaf: "leaf", ember: "ember" }[f.sl] || "rock";
        for (let i = 0; i < n; i++) { const s = Math.random() < 0.5 ? -1 : 1; bit(this, m.x + s * R(10, Rr * 0.7), y, { vx: s * R(60, 220), vy: R(-480, -220), g: 1100, dur: R(0.55, 0.85), size: R(7, 13), shape, color: f.c }); }
        push(this, { kind: "mcrack", x: m.x, y: m.y - 2, t: 0, dur: 0.9, r: Rr * 0.8, color: shape === "ember" ? "#FF7A2E" : "rgba(40,30,20,.75)", seed: Math.random() * 100 });
      }
    } else if (m.pat === "wave") {
      const q = this.projs[this.projs.length - 1]; if (q && q.owner === m) { q.fx = f; q.seed = Math.random() * 10; if (f.pj === "flask") q.flask = true; }
      if (!m.d.lift && !m.atk) for (let i = 0; i < 6; i++) bit(this, m.x + m.dir * ((m.d.w || 80) * 0.5 + i * 7), m.y - 30, f.pj === "surge" ? { vx: m.dir * R(40, 180), vy: R(-260, -80), g: 760, dur: 0.5, size: R(3, 6), shape: "drop", color: "#E6F6FC" } : { vx: m.dir * R(40, 160), vy: R(-120, 20), dur: 0.35, size: R(3, 5), shape: "glow", color: f.c });   // 손으로 던지는 물건에는 빛 알갱이를 붙이지 않음
    }
  });

  /* ---------- 돌진 자국·날아가는 공격 꼬리 (매 프레임) ---------- */
  wrap("updateMonsters", null, function (_, r, a) {
    const dt = a[0] || 0.016;
    for (const m of this.monsters) {
      if (!m.alive || m.state !== "lunge") { m._fxT = 0; continue; }
      if ((m._fxT = (m._fxT || 0) - dt) > 0) continue;
      const f = fxOf(m), h = m.d.h || 90, bx = m.x - m.dir * (m.d.w || 80) * 0.4; m._fxT = 0.05;
      if (f.lt === "dust" || f.lt === "sand") bit(this, bx, m.y - 4, { vx: -m.dir * R(20, 80), vy: R(-50, -15), dur: 0.5, size: R(10, 18), shape: "puff", color: f.lt === "sand" ? "#E3C07A" : "#C8B79A" });
      else if (f.lt === "water") bit(this, bx, m.y - 8, { vx: -m.dir * R(30, 90), vy: R(-200, -80), g: 900, dur: 0.45, size: R(3, 5), shape: "drop", color: f.c });
      else if (f.lt === "shadow" || f.lt === "mist") bit(this, bx, m.y - h * R(0.2, 0.7), { vx: -m.dir * R(10, 40), vy: R(-20, 0), dur: 0.55, size: R(14, 24), shape: "smoke", color: f.c });
      else if (f.lt === "ember") bit(this, bx, m.y - h * R(0.1, 0.6), { vx: -m.dir * R(20, 60), vy: R(-120, -40), dur: 0.6, size: R(2.5, 4), shape: "ember", color: f.c });
      else bit(this, bx, m.y - h * R(0.2, 0.8), { vx: -m.dir * R(30, 90), vy: R(-40, 30), g: f.lt === "leaf" || f.lt === "feather" ? 120 : 0, dur: 0.6, size: R(4, 7), shape: f.lt === "leaf" ? "leaf" : f.lt === "feather" ? "feather" : "glow", color: f.c });
      if (m.d.boss || m.d.w > 110) push(this, { kind: "mstreak", x: m.x, y: m.y - h * 0.5, t: 0, dur: 0.18, dir: m.dir, len: (m.d.w || 80) * 1.1, h: h * 0.6, color: f.c });
    }
  });
  wrap("updateProjs", null, function (_, r, a) {
    const dt = a[0] || 0.016;
    for (const q of this.projs) {
      const f = q.fx; if (!f || (q._fxT = (q._fxT || 0) - dt) > 0) continue; q._fxT = 0.05;
      const y = q.y - 30;
      if (f.pj === "flame") bit(this, q.x - q.dir * 20, y, { vx: -q.dir * R(20, 60), vy: R(-80, -20), dur: 0.45, size: R(2.5, 4), shape: "ember", color: f.c });
      else if (f.pj === "spore") bit(this, q.x - q.dir * 16, y + R(-10, 10), { vy: R(-30, 10), dur: 0.5, size: R(3, 5), shape: "glow", color: f.c });
      else if (f.pj === "shadow") bit(this, q.x - q.dir * 18, y, { vx: -q.dir * 20, vy: R(-20, 10), dur: 0.45, size: R(10, 16), shape: "smoke", color: f.c });
      else if (f.pj === "page") bit(this, q.x - q.dir * 18, y, { vx: -q.dir * R(20, 50), vy: R(-30, 30), g: 60, dur: 0.6, size: R(5, 7), shape: "paper", color: "#F4EBD6" });
      else if (f.pj === "dirt") bit(this, q.x - q.dir * 14, q.y - 6, { vx: -q.dir * R(20, 60), vy: R(-140, -60), g: 800, dur: 0.4, size: R(3, 5), shape: "rock", color: f.c });
      else if (f.pj === "surge") { bit(this, q.x + q.dir * R(0, 40), q.y - R(20, 66), { vx: q.dir * R(20, 120), vy: R(-190, -60), g: 760, dur: 0.5, size: R(2.5, 5), shape: "drop", color: "#E6F6FC" }); bit(this, q.x - q.dir * R(30, 70), q.y - 6, { vx: -q.dir * R(10, 40), vy: R(-50, -10), g: 200, dur: 0.45, size: R(8, 14), shape: "smoke", color: f.c }); }
      else if (f.pj === "iron") bit(this, q.x - q.dir * 24, y + R(-34, 34), { vx: -q.dir * R(30, 90), vy: R(-30, 40), g: 200, dur: 0.4, size: R(2, 3.5), shape: "ember", color: "#C9D6E6" });
      else if (f.pj !== "crescent" && f.pj !== "flask") bit(this, q.x - q.dir * 22, y, { vx: -q.dir * R(10, 40), vy: R(-20, 20), dur: 0.35, size: R(2.5, 4), shape: "glow", color: f.c });
    }
  });

  /* ---------- 맞았을 때: 돌진은 할퀸 자국·칼자국 등, 쏘는 공격은 터지는 모양 ---------- */
  wrap("hurtPlayer", function (m) { return AU.G && AU.G.S ? AU.G.S.hp : 0; }, function (hp0, r, a) {
    const m = a[0], S = AU.G.S, p = this.player; if (!m || !(S.hp < hp0)) return;
    const f = fxOf(m), x = p.x, y = p.y - 64, dir = Math.sign(x - m.x) || 1;
    if (m.atk && m.atk.fx) f.hit = m.atk.fx;
    if (m.state === "lunge" || (m.atk && m.atk.fx && (m.state === "strike" || m.state === "recover"))) {
      if (f.hit === "claw") img(this, "claw", x, y, { w: 120, dir: -dir, tint: f.c, ta: 0.35, dur: 0.3, grow: 0.15 }) || push(this, { kind: "mclaw", x, y, t: 0, dur: 0.32, dir, color: "#FFFFFF", glow: f.c, n: 3 });
      else if (f.hit === "blade") img(this, "blade", x - dir * 10, y, { w: 140, dir, tint: f.c, ta: 0.3, dur: 0.28, grow: 0.2 }) || push(this, { kind: "mclaw", x, y, t: 0, dur: 0.28, dir, color: "#FFFFFF", glow: f.c, n: 1, wide: true });
      else if (f.hit === "fang") { push(this, { kind: "mbite", x, y, t: 0, dur: 0.35, color: f.c }); for (let i = 0; i < 5; i++) bit(this, x + R(-10, 10), y + 10, { vx: R(-40, 40), vy: R(-60, 0), g: 700, dur: 0.5, size: 3.5, shape: "drop", color: f.c }); }
      else img(this, "burst", x, y, { w: 110, tint: f.c, ta: 0.35, dur: 0.3, grow: 0.5 });
      if (f.hit !== "claw" && f.hit !== "blade") for (let i = 0; i < 8; i++) { const ang = R(-1.2, 1.2); bit(this, x, y, { vx: dir * Math.cos(ang) * R(120, 260), vy: Math.sin(ang) * R(120, 260), dur: 0.3, size: R(3, 5), shape: "glow", color: f.c }); }
    } else if (m.state !== "strike") {   // 쏘는 공격에 맞음
      img(this, "burst", x, y, { w: 120, tint: f.c, ta: 0.5, dur: 0.32, grow: 0.5 });
      for (let i = 0; i < 10; i++) { const ang = R(0, 6.28); bit(this, x, y, { vx: Math.cos(ang) * R(60, 200), vy: Math.sin(ang) * R(60, 200), g: f.pj === "dirt" || f.pj === "water" ? 600 : 0, dur: 0.4, size: R(3, 6), shape: f.pj === "flame" ? "ember" : f.pj === "page" ? "paper" : f.pj === "water" ? "drop" : f.pj === "shadow" ? "smoke" : "glow", color: f.pj === "page" ? "#F4EBD6" : f.c }); }
    }
  });

  /* ---------- 그리기 ---------- */
  const star = (ctx, r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); };
  const drawBit = (ctx, e, k) => {
    const x = e.x + e.vx * e.t, y = e.y + e.vy * e.t + 0.5 * e.g * e.t * e.t, s = e.size;
    ctx.translate(x, y); ctx.rotate(e.rot + e.spin * e.t); ctx.fillStyle = e.color;
    switch (e.shape) {
      case "puff": ctx.globalAlpha = 0.45 * (1 - k); ctx.beginPath(); ctx.arc(0, 0, s * (0.6 + k * 0.8), 0, 7); ctx.fill(); break;
      case "smoke": ctx.globalAlpha = 0.4 * (1 - k); ctx.beginPath(); ctx.arc(0, 0, s * (0.7 + k * 0.6), 0, 7); ctx.fill(); break;
      case "glow": ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(0, 0, s * (1 - k * 0.5), 0, 7); ctx.fill(); ctx.globalAlpha = 0.3 * (1 - k); ctx.beginPath(); ctx.arc(0, 0, s * 2.2, 0, 7); ctx.fill(); break;
      case "ember": ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - k; ctx.fillStyle = "#FFE3A0"; ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, 7); ctx.fill(); ctx.fillStyle = e.color; ctx.globalAlpha = 0.5 * (1 - k); ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, 7); ctx.fill(); break;
      case "drop": ctx.globalAlpha = 0.85 * (1 - k); ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill(); break;
      case "leaf": ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.4, s * 0.6, 0, 0, 7); ctx.fill(); break;
      case "feather": ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.8, s * 0.45, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s * 1.6, 0); ctx.lineTo(s * 1.6, 0); ctx.stroke(); break;
      case "paper": ctx.globalAlpha = 1 - k; ctx.fillRect(-s, -s * 0.7, s * 2, s * 1.4); ctx.fillStyle = "rgba(90,70,40,.5)"; ctx.fillRect(-s * 0.7, -s * 0.3, s * 1.4, 1.2); ctx.fillRect(-s * 0.7, s * 0.15, s * 1.1, 1.2); break;
      case "shard": ctx.globalAlpha = 1 - k * 0.8; ctx.beginPath(); ctx.moveTo(0, -s * 1.4); ctx.lineTo(s * 0.6, 0); ctx.lineTo(0, s * 1.4); ctx.lineTo(-s * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.2; ctx.stroke(); break;
      default: ctx.globalAlpha = 1 - k * 0.8; ctx.beginPath(); ctx.moveTo(-s, -s * 0.5); ctx.lineTo(-s * 0.2, -s); ctx.lineTo(s, -s * 0.3); ctx.lineTo(s * 0.6, s * 0.8); ctx.lineTo(-s * 0.7, s * 0.7); ctx.closePath(); ctx.fill();   // rock
    }
  };
  const origFx = W.drawFx;
  W.drawFx = function (ctx, f) {
    if (!f.kind || f.kind[0] !== "m") return origFx.call(this, ctx, f);
    if (f.t < 0) return;
    const k = Math.min(1, f.t / f.dur); ctx.save();
    try {
      if (f.kind === "mimg") {   // 그림 이펙트: 살짝 커지며 사라짐(base=true면 바닥 기준)
        const im = tinted(f.n, f.tint, f.ta); if (im) { const s = 1 + f.grow * Math.min(1, k * 2), w = f.w * s, h = w * im.height / im.width; ctx.globalAlpha = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65; ctx.translate(f.x, f.y); ctx.scale(f.dir, 1); ctx.drawImage(im, -w / 2, f.base ? -h : -h / 2, w, h); }
      } else       if (f.kind === "mbit") drawBit(ctx, f, k);
      else if (f.kind === "mclaw") {   // 할퀸 자국(3줄) 또는 칼자국(1줄)
        ctx.translate(f.x, f.y); ctx.scale(f.dir, 1); ctx.lineCap = "round"; const grow = Math.min(1, k * 3), L = f.wide ? 90 : 60;
        for (let i = 0; i < f.n; i++) {
          const o = (i - (f.n - 1) / 2) * 16; ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = f.glow; ctx.lineWidth = f.wide ? 14 : 9; ctx.beginPath(); ctx.moveTo(-L / 2 + o, -L / 2); ctx.lineTo(-L / 2 + o + L * grow, -L / 2 + L * grow); ctx.stroke();
          ctx.strokeStyle = f.color; ctx.lineWidth = f.wide ? 5 : 3; ctx.beginPath(); ctx.moveTo(-L / 2 + o, -L / 2); ctx.lineTo(-L / 2 + o + L * grow, -L / 2 + L * grow); ctx.stroke();
        }
      } else if (f.kind === "mbite") {   // 독니: 위아래에서 맞물리는 이빨
        ctx.translate(f.x, f.y); ctx.globalAlpha = 1 - k; ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = f.color; ctx.lineWidth = 2; const g = 26 * (1 - Math.min(1, k * 3));
        for (const s of [-1, 1]) for (let i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(i * 12 - 5, s * (g + 12)); ctx.lineTo(i * 12 + 5, s * (g + 12)); ctx.lineTo(i * 12, s * g); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      } else if (f.kind === "mstreak") {   // 큰 몸집의 돌진: 뒤로 흐르는 속도선
        ctx.globalAlpha = 0.55 * (1 - k); ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.lineCap = "round";
        for (let i = 0; i < 4; i++) { const yy = f.y + (i - 1.5) * f.h / 4, x0 = f.x - f.dir * (f.len * 0.4 + i * 9); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 - f.dir * f.len * 0.6, yy); ctx.stroke(); }
      } else if (f.kind === "mpillar") {   // 신성한 내려치기: 빛기둥
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = f.color; const w = f.w * (0.6 + k * 0.6);
        ctx.fillRect(f.x - w / 2, f.y - 260, w, 260); ctx.globalAlpha = 0.9 * (1 - k); ctx.fillRect(f.x - w / 8, f.y - 260, w / 4, 260);
      } else if (f.kind === "mcrack") {   // 바닥 갈라짐
        ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.lineCap = "round"; const grow = Math.min(1, k * 4);
        for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, len = f.r * (0.4 + ((f.seed * (i + 3)) % 1) * 0.6) * grow; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + s * len * 0.5, f.y + Math.sin(f.seed + i) * 4); ctx.lineTo(f.x + s * len, f.y + Math.cos(f.seed + i * 2) * 6); ctx.stroke(); }
      }
    } catch (e) { /* 무시 */ }
    ctx.restore();
  };

  for (const k in AU.MON_FX) { const a = { surge: "atk_surge", iron: "atk_ironwave" }[AU.MON_FX[k].pj], d = AU.MONSTERS[k]; if (a && d) d.pjArt = a; }   // 장소별 그림 목록이 미리 받게 함
  /* ---------- 쏘는 공격의 모양 ---------- */
  // 물살: 바닥을 훑고 오는 물결 하나. 결마다 겹쳐 칠하고 앞 끝이 말려 부서짐(그림 atk_surge가 오면 그것을 씀)
  const surge = (ctx, q, c) => {
    const T = q.t, born = Math.min(1, T / 0.2), end = Math.max(0, Math.min(1, (q.life - T) / 0.25)), k = born * (0.6 + 0.4 * end), wob = Math.sin(T * 13) * 3; ctx.save(); ctx.globalAlpha = end; ctx.translate(q.x, q.y + 3); ctx.scale(q.dir, 1);
    if (AU.Img.has("atk_surge")) { const im = AU.Img.get("atk_surge"), h = 100 * k, w = h * 0.74 * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, 62 - w, 4 - h + Math.sin(q.t * 16) * 2, w, h); ctx.restore(); return; }
    ctx.scale(1, k); const body = (o, a) => { ctx.beginPath(); ctx.moveTo(-104 + o, 2); ctx.bezierCurveTo(-70 + o, -8, -36 + o, -26 + a, -8 + o, -58 + a + wob); ctx.bezierCurveTo(8 + o, -80 + a, 44 + o, -82 + a, 54, -50 + a * 0.5); ctx.bezierCurveTo(42, -60 + a, 30, -50 + a, 30, -32); ctx.bezierCurveTo(30, -14, 44, -4, 66, 2); ctx.closePath(); };
    let g = ctx.createLinearGradient(0, -84, 0, 2); g.addColorStop(0, "#EAF7FC"); g.addColorStop(0.28, c); g.addColorStop(1, "#2C5F7E"); body(0, 0); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(38,66,84,.75)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); body(0, 0); ctx.clip(); ctx.lineCap = "round"; for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? "rgba(255,255,255,.4)" : "rgba(30,72,98,.28)"; ctx.lineWidth = 5 - i * 0.6; ctx.beginPath(); ctx.moveTo(-92 + i * 12, 2 - i * 3); ctx.bezierCurveTo(-50 + i * 9, -14 - i * 5, -22 + i * 9, -34 - i * 5 + wob, 6 + i * 8, -66 + i * 9); ctx.stroke(); } ctx.restore();
    const foam = [[56, -47, 5], [54, -55, 7], [47, -63, 8], [38, -70, 8.5], [27, -75, 8], [15, -75, 6.5], [4, -70, 4.5], [60, -38, 3.6], [64, -52, 2.6], [70, 0, 4], [63, -4, 6.5], [53, -5, 6.5], [44, -2, 5], [36, 0, 3.5]];   // 부서지는 앞 끝: 그늘을 깔고 흰 거품을 겹침
    for (const [c2, dx, dy, m] of [["#7FB6CF", -2.5, 3, 1.08], ["#D6EEF7", -0.5, 0.8, 1], ["#FFFFFF", 1.2, -1.6, 0.62]]) { ctx.fillStyle = c2; ctx.beginPath(); for (const [x, y, r] of foam) { const px = x + dx + Math.sin(T * 17 + x) * 1.6, py = Math.min(1, y + dy + (y < -20 ? wob * 0.5 : 0) + Math.cos(T * 15 + x) * 1.4); ctx.moveTo(px + r * m, py); ctx.arc(px, py, r * m, 0, 7); } ctx.fill(); }
    ctx.restore();
  };
  const origProjs = W.drawProjs;
  W.drawProjs = function (ctx) {
    const rest = [];
    for (const q of this.projs) {
      const f = q.fx; if (!f || q.own || q.flask || (f.pj !== "surge" && q.owner.d.projDraw)) { rest.push(q); continue; }
      if (f.pj === "surge") { surge(ctx, q, f.c); continue; }
      if (f.pj === "crescent" && !IMG.blade) { rest.push(q); continue; }
      const T = q.t, x = q.x, y = q.y - 30, c = f.c; ctx.save();
      try {
        const PJ = { flame: ["flame", 120], spore: ["spore", 100], holy: ["holy", 140], star: ["star", 110], shadow: ["shadow", 138], page: ["page", 110], dirt: ["dirt", 100], water: ["water", 100], orb: ["water", 100], iron: ["blade", 104], crescent: ["blade", 90] }[f.pj], im = f.pj === "iron" && AU.Img.has("atk_ironwave") ? AU.Img.get("atk_ironwave") : PJ && tinted(PJ[0], f.pj === "iron" ? "#AEBED2" : /shadow|orb|crescent/.test(f.pj) ? c : null, { shadow: 0.12, orb: 0.55, iron: 0.72, crescent: 0.45 }[f.pj] || 0);
        if (im) {   // 손끝에서 커지며 나가고, 살아 움직이다가, 끝에서 흩어짐
          const born = Math.min(1, T / 0.16), end = Math.min(1, (q.life - T) / 0.22), w = PJ[1] * (0.45 + 0.55 * born * (2 - born)) * (1 + 0.035 * Math.sin(T * 23 + (q.seed || 0))), h = w * im.height / im.width, bob = f.pj === "spore" ? Math.sin(T * 9) * 6 : f.pj === "page" ? Math.sin(T * 7) * 5 : f.pj === "dirt" ? 0 : Math.sin(T * 6 + (q.seed || 0)) * 2.5;
          ctx.globalAlpha = Math.max(0, end); ctx.translate(x, (f.pj === "dirt" ? q.y - h / 2 + 4 - Math.abs(Math.sin(T * 11)) * 7 : y - (f.pj === "iron" ? 18 : 0)) + bob); ctx.scale(q.dir, 1); ctx.rotate(f.pj === "dirt" ? 0.06 * Math.sin(T * 22) : 0.03 * Math.sin(T * 8)); if (f.pj === "shadow") { const g = ctx.createRadialGradient(w * 0.12, 0, 6, w * 0.12, 0, h * 0.95); g.addColorStop(0, "rgba(170,112,255,.85)"); g.addColorStop(0.55, "rgba(140,84,236,.42)"); g.addColorStop(1, "rgba(120,70,220,0)"); ctx.fillStyle = g; ctx.fillRect(-w * 0.7, -h, w * 1.4, h * 2); }   // 어두운 바닥에서도 보이게 뒤에서 비추는 보랏빛
          ctx.drawImage(im, -w * 0.62, -h / 2, w, h); ctx.restore(); continue;
        }
        if (f.pj === "spore") {   // 통통 튀는 포자 세 알
          for (let i = 0; i < 3; i++) { const bx = x - q.dir * i * 18, by = y + 8 - Math.abs(Math.sin(T * 9 + i)) * 26; ctx.fillStyle = c; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(bx, by, 11 - i * 2, 0, 7); ctx.fill(); ctx.fillStyle = "#F4FFE0"; ctx.beginPath(); ctx.arc(bx - 3, by - 3, 3, 0, 7); ctx.fill(); }
        } else if (f.pj === "flame") {   // 불덩이
          ctx.translate(x, y); ctx.scale(q.dir, 1); ctx.fillStyle = "#D8401A"; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(18, 0); ctx.quadraticCurveTo(0, -24, -50, -4 + Math.sin(T * 40) * 4); ctx.quadraticCurveTo(-10, 6, -46, 12); ctx.quadraticCurveTo(0, 24, 18, 0); ctx.fill();
          ctx.globalAlpha = 1; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(2, 0, 17 + Math.sin(T * 30) * 2, 0, 7); ctx.fill(); ctx.fillStyle = "#FFE08A"; ctx.beginPath(); ctx.arc(6, -2, 10, 0, 7); ctx.fill(); ctx.fillStyle = "#FFFBE8"; ctx.beginPath(); ctx.arc(8, -3, 4.5, 0, 7); ctx.fill();
        } else if (f.pj === "holy" || f.pj === "star") {   // 빛의 창 / 별
          ctx.globalCompositeOperation = "lighter"; ctx.translate(x, y); ctx.scale(q.dir, 1);
          ctx.globalAlpha = 0.35; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-20, 0, 52, 12, 0, 0, 7); ctx.fill();
          if (f.pj === "star") { ctx.rotate(T * 8); ctx.globalAlpha = 1; ctx.fillStyle = c; star(ctx, 16); ctx.fill(); ctx.fillStyle = "#FFFFFF"; star(ctx, 7); ctx.fill(); }
          else { ctx.globalAlpha = 1; ctx.fillStyle = "#FFFDF0"; ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(-30, -5); ctx.lineTo(-30, 5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke(); }
        } else if (f.pj === "shadow") {   // 어둠 구슬
          ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(x, y, 24 + Math.sin(T * 12) * 3, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.95; ctx.fillStyle = "#1A1426"; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke();
        } else if (f.pj === "page") {   // 날아드는 책장 세 장
          for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(x - q.dir * i * 16, y + Math.sin(T * 10 + i * 2) * 10); ctx.rotate(T * 6 + i); ctx.fillStyle = "#F4EBD6"; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(-11, -8, 22, 16); ctx.strokeRect(-11, -8, 22, 16); ctx.restore(); }
        } else if (f.pj === "dirt") {   // 땅을 굴러오는 흙덩이
          ctx.translate(x, q.y - 16); ctx.rotate(T * 10 * q.dir); ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 0.9, rr = 16 + (i % 3) * 3; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.fillStyle = "rgba(60,40,20,.4)"; ctx.beginPath(); ctx.arc(4, 3, 5, 0, 7); ctx.fill();
        } else {   // water·orb: 빛나는 물방울 구슬
          ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(x - 4, y - 4, 4, 0, 7); ctx.fill();
        }
      } catch (e) { /* 무시 */ }
      ctx.restore();
    }
    if (rest.length) { const all = this.projs; this.projs = rest; try { origProjs.call(this, ctx); } finally { this.projs = all; } }
  };

  /* ---------- 12-10 주인공·연출 이펙트(이펙트 시트 2): 기본 공격·스킬·타격·대시·레벨업·물약·쓰러짐·소환·보스 등장 ---------- */
  wrap("basicAttack", function () { return this.player.atkT; }, function (t0) {
    const p = this.player; if (p.atkT > 0.2 && t0 < 0.2) img(this, "p_slash", p.x + p.dir * 62, p.y - 64, { w: 130, dir: p.dir, dur: 0.2, grow: 0.15 });
  });
  wrap("useSkillSlot", function (i) { return this.player.cd ? Object.assign({}, this.player.cd) : {}; }, function (cd0, r, a) {
    const p = this.player, id = AU.G.S.skills.slots[a[0]]; if (!id || (cd0[id] || 0) > 0 || !(p.cd[id] > 0)) return;
    if (id === "strike") img(this, "p_strike", p.x + p.dir * 110, p.y + 4, { w: 220, dir: p.dir, base: true, dur: 0.4, grow: 0.15 });
    else if (id === "spin") img(this, "p_spin", p.x, p.y - 50, { w: AU.SKILLS.spin.radius * 2.3, dur: 0.45, grow: 0.2 });
    else if (id === "focus") img(this, "p_heal", p.x, p.y + 6, { w: 150, base: true, dur: 0.8, grow: 0.1 });
  });
  const origGuard = W.drawGuard;   // 방패 세우기: 그림이 있으면 빛의 방패 그림으로
  if (origGuard) W.drawGuard = function (ctx, p) {
    const im = IMG.p_guard; if (!im) return origGuard.call(this, ctx, p);
    const T = p.guardT, a = T < 1 ? (Math.sin(T * 30) > 0 ? 0.85 : 0.35) : 0.85, h = 150, w = h * im.width / im.height;
    ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, p.x + p.dir * 44 - w / 2, p.y - 70 - h / 2 + Math.sin(this.time * 4) * 2, w, h); ctx.restore();
  };
  wrap("hurtMonster", function (m) { return m && m.alive; }, function (was, r, a) {
    const m = a[0]; if (!was) return; const h = m.d.h || 90;
    img(this, "p_hit", m.x + R(-12, 12), m.y - h * R(0.45, 0.65), { w: m.d.boss ? 120 : 90, dur: 0.2, grow: 0.3, dir: Math.random() < 0.5 ? -1 : 1 });
    if (!m.alive) img(this, "death", m.x, m.y + 4, { tint: "#F6EEDC", ta: 0.55, w: Math.max(140, (m.d.w || 80) * 1.6), base: true, dur: 0.7, grow: 0.2 });
  });
  wrap("syncBoss", function () { return this.monsters.filter((q) => q.alive && q.d.boss).length; }, function (n0) {
    for (const q of this.monsters) if (q.alive && q.d.boss && n0 === 0) img(this, "boss_in", q.x, q.y + 6, { w: Math.max(260, (q.d.w || 120) * 2.2), base: true, dur: 0.9, grow: 0.25 });
  });
  wrap("update", function () { return this.player ? this.player.dashT : 0; }, function (d0) {
    const p = this.player; if (p && p.dashT > d0 + 0.01) img(this, "dash", p.x - p.dashDir * 60, p.y + 4, { tint: "#E2D4B8", ta: 0.5, w: 170, dir: p.dashDir, base: true, dur: 0.35, grow: 0.2 });
  });
  wrap("bossStrike", function () { return this.fx.length; }, function (n0, r, a) {   // 소환: 바닥에 마법진
    if (a[0].pat !== "summon") return; for (let i = n0; i < this.fx.length; i++) { const e = this.fx[i]; if (e.kind === "ring") img(this, "summon", e.x, e.y + 8, { w: 190, base: false, dur: 0.8, grow: 0.1 }); }
  });
  if (AU.Ev) {
    AU.Ev.on("levelup", () => { const p = W.player; if (p && W.fx) img(W, "levelup", p.x, p.y + 6, { w: 200, base: true, dur: 1.1, grow: 0.1 }); });
  }
  if (AU.G && AU.G.quickUse) { const oq = AU.G.quickUse; AU.G.quickUse = function (kind) { const hp0 = this.S.hp, r = oq.apply(this, arguments); try { const p = W.player; if (p && this.S.hp > hp0) img(W, "potion", p.x, p.y - 90, { w: 110, dur: 0.7, grow: 0.15 }); } catch (e) { /* 무시 */ } return r; }; }
})();
