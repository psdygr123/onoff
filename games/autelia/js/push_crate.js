/* 상자를 밀며 숨어 가기(1막 두 번째 잠입, 검은 아지트 외곽).
   규칙은 하나: "경비가 상자 쪽을 볼 때는 멈춘다."
   - 상자 곁에서 Space: 상자 뒤에 웅크려 숨음. 좌우로 누르고 있으면 상자를 밀며(뒤로는 당기며) 함께 움직임. Space로 떨어짐.
   - 멈춰 있으면 어느 쪽에서 봐도 들키지 않음. 움직이는 상자를 경비가 보면 '?' 하고 다가와 살핌. 살피는 동안 또 움직이면 들킴, 가만히 있으면 돌아감.
   - 상자 뒤에 있으면(붙지 않아도) 상자가 시선을 가림. 바닥이 갈라진 곳은 상자가 못 넘어가므로 다른 상자로 갈아탐.
   맵에 쓰는 칸: hideSpots의 { x, push: [왼끝, 오른끝] } · spawns의 { watch: [왼쪽 보는 초, 오른쪽 보는 초] }(제자리 보초), { pace: 걷는 속도 }
                stealthMission.check: { spot, x }(그 지점을 살핀 뒤에는 x에서 다시 시작), reload: true(이어 하기도 다시 시작하는 자리에서) */
window.AU = window.AU || {};
(function () {
  "use strict";
  const W = AU.World, G0 = AU.CONFIG.GROUND, HALF = 75;   // 상자 그림의 절반 너비(보이는 폭 약 180, 판정은 조금 너그럽게)
  const C = AU.PUSH = { speed: 86, pull: 62, ease: 0.13, reach: 112, notice: 0.35, again: 0.15, goSpeed: 92, look: 1.7, backSpeed: 74, side: { m: 126, f: 116 }, duck: 34, blind: 58 };   // blind: 바로 곁을 스쳐 지나는 상자는 못 봄(보초를 지나는 순간 갑자기 '보는 쪽'이 되지 않게 하는 여유)
  const sgn = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0), sfx = (n) => { try { if (AU.Sfx) AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } };
  const crates = () => ((W.map && W.map.hideSpots) || []).filter((h) => h.push);
  const active = () => W.stealthOn() && crates().length > 0;
  const sideX = () => C.side[AU.Profile.gender() === "f" ? "f" : "m"];

  /* ---------- 들어올 때: 상자는 처음 자리로, 보초는 정해진 박자로 ---------- */
  const enter0 = W.enterMap;
  W.enterMap = function (id, x, silent) {
    const m = AU.MAPS[id]; for (const h of (m && m.hideSpots) || []) if (h.push) { if (h.x0 == null) h.x0 = h.x; h.x = h.x0; h.v = 0; h.seen = 0; h.stuck = false; }
    if (this.player) this.player.grab = null;
    enter0.call(this, id, x, silent);
    (m.spawns || []).forEach((sp, i) => {
      const q = this.monsters.find((v) => v.tag === "s" + i); if (!q) return;
      if (sp.watch) { q.watch = sp.watch; q.dir = sp.dir || -1; q.wt2 = 0; }
      if (sp.pace) q.d = Object.assign({}, q.d, { patrolSpeed: sp.pace });
    });
  };
  const init0 = W.init;   // 잠입 도중에 저장한 자리는 경비 앞일 수 있어, 이어 할 때는 다시 시작하는 자리에서
  W.init = function () {
    const S = AU.G.S, m = AU.MAPS[S.map], sm = m && m.stealthMission;
    if (sm && sm.reload && ["active", "ready"].includes(AU.G.questStatus(sm.quest)) && !S.flags[sm.flag]) S.x = this.stealthStart(m);
    return init0.apply(this, arguments);
  };

  /* ---------- 상자는 시선을 가림 ---------- */
  const block0 = W.sightBlocked;
  W.sightBlocked = function (gx, px, skip) {
    if (block0.call(this, gx, px)) return true; if (!this.stealthOn()) return false;
    const lo = Math.min(gx, px), hi = Math.max(gx, px); return crates().some((h) => h !== skip && h.x > lo + 20 && h.x < hi - 20);
  };
  const reach0 = W.sightReach;
  W.sightReach = function (m) {   // 붉은 부채꼴도 상자에서 끊겨 보이게
    let L = reach0.call(this, m); if (!this.stealthOn()) return L;
    for (const h of crates()) { const d = (h.x - m.x) * m.dir; if (d > HALF && d - HALF + 26 < L) L = d - HALF + 26; }
    return L;
  };
  /* 이 경비가 지금 이 상자를 보고 있는지 */
  const sees = (m, h) => {
    if (!m.alive || !m.d.sight || m.state !== "patrol") return false; const dx = h.x - m.x;
    return dx * m.dir > (m.sus && m.sus.ph !== "back" ? -1 : C.blind) && Math.abs(dx) - HALF < W.sightOf(m) * W.sightMul() && !W.sightBlocked(m.x, h.x, h);
  };
  const watched = (h) => W.monsters.some((m) => sees(m, h));

  /* ---------- 붙기·떨어지기 ---------- */
  const near = () => { const p = W.player; let b = null; if (p.onGround && active()) for (const h of crates()) { const d = Math.abs(p.x - h.x); if (d < C.reach && (!b || d < Math.abs(p.x - b.x))) b = h; } return b; };
  function grab(h) {
    const p = W.player; p.grab = { h, side: p.x <= h.x ? -1 : 1, out: 0, held: 0 }; p.hidden = true; p.vx = 0; p.dir = -p.grab.side; sfx("cloth");
    const F = AU.G.S.flags; if (!F.pushTip) { F.pushTip = true; AU.G.toast("◀ ▶를 누르고 있으면 상자를 밀어요. 경비가 상자 쪽을 볼 때는 손을 떼고 멈추세요.", "info"); }
  }
  function release() { const p = W.player; if (!p.grab) return; p.grab.h.v = 0; p.grab = null; p.hidden = false; }
  const scan0 = W.scan;
  W.scan = function () {
    scan0.call(this); const p = this.player;
    if (p.grab) { const h = p.grab.h; this.nearSpot = this.nearNpc = this.nearPortal = this.nearDrop = null; this.nearHide = h; this.prompt = p.grab.warn ? "멈추세요! 경비가 상자를 보고 있어요" : "◀ ▶ 상자 밀기 · Space 떨어지기"; return; }
    const h = near(); if (h) { this.nearHide = h; if (!this.nearSpot && !this.nearDrop && !p.dead) this.prompt = "Space 상자 뒤에 숨기"; }
  };
  const act0 = W.onAction;
  W.onAction = function (id) {
    const p = this.player; if (this.isBlocked()) return;
    if (p.grab) {
      if (id === "interact") { release(); return; }
      if (id === "jump") release();
      else if (/^skill/.test(id)) { this.stealthNoAttack(); return; }
      else if (id === "dash" || id === "up") return;
      else { const g = p.grab; act0.call(this, id); if (p.grab === g) p.hidden = true; return; }   // 물약 등은 숨은 채로
    } else if (id === "interact") { this.scan(); const h = near(); if (h && !this.nearDrop && !this.nearSpot) { grab(h); return; } }
    act0.call(this, id);
  };

  /* ---------- 밀기 ---------- */
  const up0 = W.updatePlayer;
  W.updatePlayer = function (dt, blocked) {
    const p = this.player, g = p.grab; for (const h of crates()) h.v = 0;
    if (g && (p.dead || !active() || this.trans)) release();
    if (!p.grab) return up0.call(this, dt, blocked);
    const I = AU.Input, h = g.h, mv = blocked ? 0 : (I.isHeld("right") ? 1 : 0) - (I.isHeld("left") ? 1 : 0), push = mv === -g.side;
    g.out = Math.max(0, Math.min(1, g.out + (mv ? dt : -dt) / C.ease)); g.held = mv ? g.held + dt : 0;
    p.vx = 0; p.vy = 0; p.y = G0; p.onGround = true; p.hidden = true; p.dir = -g.side; h.stuck = false;
    if (mv && g.out >= 1) {
      const sp = push ? C.speed : C.pull, nx = Math.max(h.push[0], Math.min(h.push[1], h.x + mv * sp * dt)); h.v = (nx - h.x) / dt; h.x = nx; h.stuck = Math.abs(h.v) < 1;
      if (h.stuck) { if (!g.bump) { g.bump = true; sfx("stone"); this.floater(h.x, G0 - 170, mv === 1 || h.push[0] > 340 ? "바닥이 갈라져 더는 못 가요" : "더는 못 가요", "#FFE3A0"); } }
      else { g.bump = false; g.step = (g.step || 0) + Math.abs(h.v) * dt; g.snd = (g.snd || 0) - dt; if (g.snd <= 0) { g.snd = 0.3; sfx("crate_drag"); } }
    }
    p.x = Math.max(24, h.x + g.side * (C.duck + (sideX() - C.duck) * g.out));   // 멈추면 상자 뒤로 쏙, 밀 때는 옆으로 나와 섬
    if (this.work) this.work = null; this.scan(); p.atkBuf = 0;
  };

  /* ---------- 경비: 움직이는 상자를 보면 다가와 살핌 ---------- */
  const mon0 = W.updateMonsters;
  W.updateMonsters = function (dt) {
    const on = active() && !this.trans && !this.cutting();
    if (on) for (const m of this.monsters) { if (!m.alive || m.state !== "patrol") continue; if (m.sus) { m.pause = 0.5; walkSus(m, dt); } else if (m.watch) standWatch(m, dt); }
    mon0.call(this, dt); if (!on || this.trans) return;
    const p = this.player; if (p.grab) p.grab.warn = watched(p.grab.h);
    for (const m of this.monsters) {
      if (!m.alive || !m.d.sight || m.state !== "patrol") continue;
      const h = crates().find((c) => Math.abs(c.v || 0) > 1 && sees(m, c)); if (!h) { m.heat = Math.max(0, (m.heat || 0) - dt * 0.6); continue; }
      if (!m.heat && !m.sus) this.floater(m.x, m.y - m.d.h - 30, "?", "#FFC24D");
      m.heat = (m.heat || 0) + dt; m.notice = Math.min(0.3, (m.notice || 0) + dt * 1.8);   // 부채꼴을 노랗게
      if (m.sus && m.sus.ph !== "back") { if (m.heat >= C.again) { this.spotted = true; this.caught(m); return; } }
      else if (m.heat >= C.notice) { m.sus = { ph: "go", h, t: 0, home: m.sus ? m.sus.home : m.x }; m.heat = -0.45; this.floater(m.x, m.y - m.d.h - 52, "저 상자, 움직였나?", "#FFD98A"); sfx("warn"); }   // 다가오기 시작할 때 손을 뗄 틈
    }
  };
  function standWatch(m, dt) {   // 제자리 보초: 정해진 박자로 좌우를 번갈아 봄. 돌아서기 전에 머리 위에 표시
    m.pause = 0.5; m.wt2 += dt; const T = m.dir < 0 ? m.watch[0] : m.watch[1]; m.turn = T - m.wt2 < 0.55;
    if (m.wt2 >= T) { m.wt2 = 0; m.dir = -m.dir; m.turn = false; }
  }
  function walkSus(m, dt) {
    const s = m.sus, h = s.h; s.t += dt; m.turn = false;
    if (s.ph === "go") {
      const d = h.x - m.x; m.dir = sgn(d) || m.dir; if (Math.abs(d) > HALF + 34) m.x += m.dir * C.goSpeed * dt; else { s.ph = "look"; s.t = 0; m.heat = Math.min(m.heat || 0, 0); }
    } else if (s.ph === "look") {
      m.dir = sgn(h.x - m.x) || m.dir; if (s.t >= C.look) { s.ph = "back"; s.t = 0; m.heat = 0; W.floater(m.x, m.y - m.d.h - 34, "바람인가…", "#E6E0D2"); }
    } else {
      const lo = m.watch ? s.home : m.min, hi = m.watch ? s.home : m.max, to = Math.max(lo, Math.min(hi, m.x)), d = to - m.x;
      if (Math.abs(d) > 3) { m.dir = sgn(d); m.x += m.dir * Math.min(Math.abs(d), C.backSpeed * dt); } else { m.sus = null; m.pause = 0.4; m.wt2 = 0; if (m.watch) m.x = s.home; }
    }
  }

  /* ---------- 그리기 ---------- */
  const heroBehind = (ctx, p, h) => {   // 웅크린 모습: 상자 뒤에 그려 두고 상자를 살짝 비치게 덮음
    const k = "pc_player_" + AU.Profile.gender() + "_actions"; if (AU.PArt && AU.PArt.spr && AU.Img.has(k)) AU.PArt.spr(ctx, k, "kneel", p.x, p.y, p.dir);
    else { ctx.fillStyle = "#FFB3C7"; W.rr(ctx, p.x - 22, p.y - 90, 44, 90, 14); ctx.fill(); }
  };
  AU.PushCrate = {
    crates, watched, grab, release, sees,
    ground(ctx) {   // 상자가 갈 수 있는 길(끌린 자국)과 갈라진 바닥. 상자·사람보다 먼저 그림
      for (const h of crates()) {
        const a = h.push[0] - 70, b = h.push[1] + 70; ctx.save(); ctx.strokeStyle = "rgba(30,20,14,.34)"; ctx.lineWidth = 5; ctx.lineCap = "round";
        for (const y of [G0 + 4, G0 + 13]) { ctx.setLineDash([46, 9, 22, 12]); ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.stroke(); } ctx.setLineDash([]); ctx.restore();
      }
      for (const c of W.map.cracks || []) {
        ctx.save(); ctx.translate(c, G0 - 2); ctx.scale(1.05, 0.62); const L = [[-30, -6], [-12, -9], [5, -4], [24, -8], [40, 1], [27, 8], [38, 19], [16, 27], [22, 40], [-2, 46], [-10, 33], [-30, 28], [-19, 15], [-41, 7]];
        const path = (k, dy) => { ctx.beginPath(); L.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * k, y * k + dy)); ctx.closePath(); };
        ctx.lineJoin = "round"; path(1.12, 0); ctx.fillStyle = "rgba(92,66,52,.9)"; ctx.fill(); path(1, 0); const g = ctx.createLinearGradient(0, -9, 0, 46); g.addColorStop(0, "#4A3630"); g.addColorStop(0.3, "#1A1114"); g.addColorStop(1, "#08060A"); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = "rgba(206,164,124,.65)"; ctx.lineWidth = 2; ctx.beginPath(); L.slice(8).concat([L[0]]).forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.stroke();
        ctx.strokeStyle = "#2A1D1C"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, 1); ctx.lineTo(62, -4); ctx.lineTo(78, 0); ctx.moveTo(-41, 7); ctx.lineTo(-60, 12); ctx.lineTo(-74, 9); ctx.stroke(); ctx.restore();
      }
    },
    draw(ctx, h, on) {
      const p = W.player, g = p && p.grab && p.grab.h === h ? p.grab : null, key = AU.Img.has("ob_hide_crate") ? "ob_hide_crate" : null, H = 150;
      const jig = g && Math.abs(h.v || 0) > 1 ? Math.abs(Math.sin((g.step || 0) / 9)) * 1.6 : 0, y = G0 + 6 - jig;
      if (g && g.out < 0.5) heroBehind(ctx, p, h);
      if (g && Math.abs(h.v || 0) > 1) {   // 바닥에 이는 먼지
        ctx.save(); ctx.fillStyle = "rgba(196,170,138,.5)"; const back = -sgn(h.v); for (let i = 0; i < 4; i++) { const q = (W.time * 2.1 + i / 4) % 1; ctx.globalAlpha = (1 - q) * 0.55; ctx.beginPath(); ctx.ellipse(h.x + back * (62 + q * 44 + i * 5), G0 + 3 - q * 13, 6 + q * 11, 3 + q * 6, 0, 0, 7); ctx.fill(); } ctx.restore();
      }
      ctx.save(); if (g && g.out < 0.5) ctx.globalAlpha = 0.74;
      if (key) { const im = AU.Img.get(key), w = H * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, h.x - w / 2, y - H, w, H); }
      else { ctx.fillStyle = "#6A5038"; ctx.fillRect(h.x - 88, y - 140, 176, 140); ctx.strokeStyle = "#2E2216"; ctx.lineWidth = 3; ctx.strokeRect(h.x - 88, y - 140, 176, 140); }
      ctx.restore(); if (!on) return;
      const red = g && g.warn, pulse = 0.5 + 0.5 * Math.sin(performance.now() / (red ? 110 : 380)), col = red ? "255,92,70" : "255,214,120";
      ctx.save(); ctx.strokeStyle = "rgba(" + col + "," + (0.5 + 0.45 * pulse) + ")"; ctx.lineWidth = 3; W.rr(ctx, h.x - 92, y - H - 3, 184, H + 4, 8); ctx.stroke();
      const near2 = !g && p && Math.abs(p.x - h.x) < C.reach, t = g ? (red ? "멈춰!" : "") : near2 ? "Space로 상자 뒤에 숨기" : "밀 수 있는 상자";
      if (t) { ctx.font = "700 " + (red ? 18 : 14) + "px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30,20,12,.7)"; ctx.strokeText(t, h.x, y - H - 13); ctx.fillStyle = red ? "#FF9C86" : near2 ? "#FFECAA" : "#FFF3CD"; ctx.fillText(t, h.x, y - H - 13); }
      ctx.restore();
    }
  };
  const props0 = W.drawStealthProps;
  W.drawStealthProps = function (ctx) { if (crates().length) AU.PushCrate.ground(ctx); props0.call(this, ctx); };
  const hero0 = W.drawPlayer;
  W.drawPlayer = function (ctx, p) {
    const g = p.grab; if (!g) return hero0.call(this, ctx, p);
    if (g.out < 0.5) { if (AU.Profile.name()) this.nameTag(ctx, AU.Profile.name(), p.x, p.y + 17, "rgba(70,52,20,.7)"); return; }   // 웅크린 모습은 상자와 함께 그렸음
    if (AU.Tint && AU.Tint.syncEquip) AU.Tint.syncEquip(AU.G.S.equip);
    const k = "pc_player_" + AU.Profile.gender() + "_push", mv = Math.abs(g.h.v || 0) > 1, n = Math.floor((g.step || 0) / 21), fr = mv ? "push" + (1 + (((g.h.v > 0) === (p.dir > 0) ? n : 4000 - n) % 4)) : "push1";
    if (!(AU.PArt && AU.PArt.spr && AU.Img.has(k) && AU.PArt.spr(ctx, k, fr, p.x, p.y + (mv ? 0 : 1), p.dir))) { const h = p.hidden; p.hidden = false; hero0.call(this, ctx, p); p.hidden = h; return; }
    if (AU.Profile.name()) this.nameTag(ctx, AU.Profile.name(), p.x, p.y + 17, "rgba(70,52,20,.7)");
  };
  const drawMon0 = W.drawMonster;
  W.drawMonster = function (ctx, m) {
    drawMon0.call(this, ctx, m); if (!m.turn || !this.stealthOn()) return;   // 곧 돌아섬: 보게 될 쪽으로 휘는 작은 화살표
    ctx.save(); ctx.translate(m.x, m.y - m.d.h - 62); ctx.scale(-m.dir, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [c, w] of [["rgba(40,24,14,.85)", 8], ["#FFD36B", 4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI * 0.95, Math.PI * 1.95); ctx.moveTo(17, -9); ctx.lineTo(11, 0); ctx.lineTo(2, -6); ctx.stroke(); } ctx.restore();
  };
})();
