/* 상자를 밀며 숨어 가기(1막 두 번째 잠입, 검은 아지트 외곽).
   규칙은 둘: "상자를 경비와 나 사이에 둔다" · "경비가 상자 쪽을 볼 때는 멈춘다".
   - 상자 곁에서 Space: 상자 뒤에 웅크림. 좌우로 누르고 있으면 상자를 밀며(뒤로는 당기며) 함께 움직임. Space로 떨어짐.
   - 들킴(빨강): 경비가 보는 쪽에 주인공이 있고 사이에 상자가 없으면 들킴. 웅크려 있어도 같은 쪽에 선 경비에게는 그대로 보임. 몸이 닿을 만큼 가까워도 들킴.
   - 의심(노랑): 움직이는 상자를 보거나 바로 곁에서 끄는 소리를 들으면 '?' 하고 다가와 상자 맞은편에서 살핌. 살피는 동안 또 움직이면 들킴, 가만히 있으면 돌아감.
   - 경비는 상자도 주인공도 뚫고 지나가지 않음. 초소(천막·문·사다리)에서 나와 상자 앞까지 왔다가 돌아가고, 안에 있는 동안 그 앞을 지나감.
   맵에 쓰는 칸: hideSpots의 { x, push: [왼끝, 오른끝], goal: true(오른끝까지 밀면 상자에 가려진 채로 잠입이 끝남) } · spawns의 { watch: [왼쪽 보는 초, 오른쪽 보는 초] }(제자리 보초),
                { post: { door, to, face, in, look, pace, glance, sight, kind, rest } }(초소를 드나드는 경비: 나오는 자리, 걸어가는 끝, 보는 쪽, 안에 있는 초, 끝에서 보는 초, 걸음, 돌아가다 한 번 뒤돌아봄, 시야, 나오는 모습, rest: 주인공이 이미 지나갔으면 다시 나오지 않음)
                stealthMission.check: { spot, x }(그 지점을 살핀 뒤에는 x에서 다시 시작), reload: true(이어 하기도 다시 시작하는 자리에서) */
window.AU = window.AU || {};
(function () {
  "use strict";
  const W = AU.World, G0 = AU.CONFIG.GROUND, HALF = 75;   // 상자 그림의 절반 너비(보이는 폭 약 180, 판정은 조금 너그럽게)
  const C = AU.PUSH = { speed: 86, pull: 62, ease: 0.13, reach: 112, notice: 0.35, again: 0.15, goSpeed: 92, look: 1.7, backSpeed: 74, side: { m: 126, f: 116 }, duck: 34, gap: 122, hear: 165, touch: 90, step: 0.35, soon: 1.1 };   // gap: 경비와 상자 사이의 가장 가까운 거리 · hear: 등을 돌려도 끄는 소리가 들리는 거리 · touch: 몸이 닿아 들키는 거리 · soon: 초소에서 나오기 전 알리는 초
  const sgn = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0), sfx = (n) => { try { if (AU.Sfx) AU.Sfx.play(n); } catch (e) { /* 소리 없음 */ } };
  const leaving = () => !!(W.trans && W.trans.sneakOut && !W.trans.swapped);   // 잠입을 마치고 다음 장소로 넘어가는 동안: 상자 뒤에 숨은 그 모습 그대로 화면이 넘어감
  const on0 = W.stealthOn; W.stealthOn = function () { return leaving() || on0.call(this); };
  const crates = () => ((W.map && W.map.hideSpots) || []).filter((h) => h.push);
  const active = () => W.stealthOn() && crates().length > 0;
  const sideX = () => C.side[AU.Profile.gender() === "f" ? "f" : "m"];

  /* ---------- 들어올 때: 상자는 처음 자리로, 보초는 정해진 박자로 ---------- */
  const enter0 = W.enterMap;
  W.enterMap = function (id, x, silent) {
    const m = AU.MAPS[id]; for (const h of (m && m.hideSpots) || []) if (h.push) { if (h.x0 == null) h.x0 = h.x; h.x = h.x0; h.v = 0; h.seen = 0; h.stuck = false; }
    if (this.player) this.player.grab = null;
    enter0.call(this, id, x, silent);
    if (this.trans && this.trans.sneakOut) Object.assign(this.trans, { t: 0.275, dur: 0.55, hold: 0 });   // 다음 장소는 보통 때처럼 빨리 밝아짐(천천히 밝아지면 비렌의 첫 대사가 뜰 때 화면이 뿌연 채로 멈춤)
    (m.spawns || []).forEach((sp, i) => {
      const q = this.monsters.find((v) => v.tag === "s" + i); if (!q) return;
      if (sp.watch) { q.watch = sp.watch; q.dir = sp.dir || -1; q.wt2 = 0; }
      if (sp.post) { q.post = sp.post; q.ps = { ph: "in", t: sp.post.at || 0 }; q.x = q.home = sp.post.door; q.inside = true; q.fade = 0; q.dir = sp.post.face || sgn(sp.post.to - sp.post.door); }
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
  const sight0 = W.sightOf;
  W.sightOf = function (m) { return m.post && this.stealthOn() && (m.inside || m.fade < 0.6) ? 0 : Math.min(sight0.call(this, m), (this.stealthOn() && m.post && m.post.sight) || 9999); };   // 초소 안에 있는 동안은 못 봄
  const out = (m) => m.alive && !!m.d.sight && m.state === "patrol" && !(m.post && (m.inside || m.fade < 0.6));
  /* 이 경비가 지금 이 상자를 보고 있는지 / 끄는 소리가 들리는지 */
  const sees = (m, h) => out(m) && (h.x - m.x) * m.dir > -1 && Math.abs(h.x - m.x) - HALF < W.sightOf(m) * W.sightMul() && !W.sightBlocked(m.x, h.x, h);
  const hears = (m, h) => out(m) && Math.abs(h.x - m.x) < C.hear;
  const bare = () => { const p = W.player; return p.grab ? W.monsters.find((m) => out(m) && sgn(p.x - m.x) !== -p.grab.side && Math.abs(p.x - m.x) < 420 && !W.sightBlocked(m.x, p.x)) : null; };   // 상자가 가려 주지 않는 쪽의 경비
  const watched = (h) => W.monsters.some((m) => sees(m, h) || hears(m, h));

  /* ---------- 붙기·떨어지기 ---------- */
  const near = () => { const p = W.player; let b = null; if (p.onGround && active()) for (const h of crates()) { const d = Math.abs(p.x - h.x); if (d < C.reach && (!b || d < Math.abs(p.x - b.x))) b = h; } return b; };
  function grab(h) {
    const p = W.player; p.grab = { h, side: p.x <= h.x ? -1 : 1, out: 0, held: 0 }; p.hidden = false; p.vx = 0; p.dir = -p.grab.side; sfx("cloth");
    const F = AU.G.S.flags; if (!F.pushTip) { F.pushTip = true; AU.G.toast("◀ ▶를 누르고 있으면 상자를 밀어요. 상자가 경비와 나 사이에 있어야 안 보이고, 경비가 볼 때는 손을 떼고 멈춰야 해요.", "info"); }
  }
  function release() { const p = W.player; if (!p.grab) return; p.grab.h.v = 0; p.grab = null; p.hidden = false; }
  const scan0 = W.scan;
  W.scan = function () {
    scan0.call(this); const p = this.player;
    if (p.grab) { const h = p.grab.h; this.nearSpot = this.nearNpc = this.nearPortal = this.nearDrop = null; this.nearHide = h; this.prompt = bare() ? "이쪽 경비에게는 그대로 보여요! Space로 떨어져 상자 반대편으로" : p.grab.warn ? "멈추세요. 경비가 상자를 보고 있어요" : "◀ ▶ 상자 밀기 · Space 떨어지기"; return; }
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
      else { act0.call(this, id); return; }   // 물약 등은 숨은 채로
    } else if (id === "interact") { this.scan(); const h = near(); if (h && !this.nearDrop && !this.nearSpot) { grab(h); return; } }
    act0.call(this, id);
  };

  /* ---------- 밀기 ---------- */
  const up0 = W.updatePlayer;
  W.updatePlayer = function (dt, blocked) {
    const p = this.player, g = p.grab; for (const h of crates()) { h.v = 0; h.nudge = false; }
    if (g && (p.dead || !active() || this.trans && !leaving())) release();
    if (!p.grab) return up0.call(this, dt, blocked);
    const I = AU.Input, h = g.h, mv = blocked || leaving() ? 0 : (I.isHeld("right") && !(h.goal && h.x >= h.push[1]) ? 1 : 0) - (I.isHeld("left") ? 1 : 0), push = mv === -g.side;
    g.out = Math.max(0, Math.min(1, g.out + (mv ? dt : -dt) / C.ease)); g.held = mv ? g.held + dt : 0;
    p.vx = 0; p.vy = 0; p.y = G0; p.onGround = true; p.hidden = false; p.dir = -g.side; h.stuck = false;
    if (mv && g.out >= 1) {
      const sp = push ? C.speed : C.pull; let nx = Math.max(h.push[0], Math.min(h.push[1], h.x + mv * sp * dt));
      for (const m of this.monsters) if (out(m) && sgn(m.x - h.x) === mv && Math.abs(m.x - nx) < C.gap) { nx = h.x; h.nudge = true; }   // 경비를 밀고 지나갈 수는 없음(밀어 대면 움직인 것으로 침)
      h.v = (nx - h.x) / dt; h.x = nx; h.stuck = Math.abs(h.v) < 1;
      if (h.stuck) { if (!g.bump && (h.x <= h.push[0] || h.x >= h.push[1])) { g.bump = true; sfx("stone"); this.floater(h.x, G0 - 170, mv === 1 || h.push[0] > 340 ? "바닥이 갈라져 더는 못 가요" : "더는 못 가요", "#FFE3A0"); } }
      else { g.bump = false; g.step = (g.step || 0) + Math.abs(h.v) * dt; g.snd = (g.snd || 0) - dt; if (g.snd <= 0) { g.snd = 0.3; sfx("crate_drag"); } }
    }
    p.x = Math.max(24, h.x + g.side * (C.duck + (sideX() - C.duck) * g.out));   // 멈추면 상자 뒤로 쏙, 밀 때는 옆으로 나와 섬
    if (this.work) this.work = null; this.scan(); p.atkBuf = 0;
  };

  /* ---------- 경비: 움직이는 상자를 보면 다가와 살핌 ---------- */
  const mon0 = W.updateMonsters;
  W.updateMonsters = function (dt) {
    if (leaving() || this.trans && this.trans.caught && !this.trans.swapped) return;   // 들킨 순간과 마친 순간은 그대로 멈춰서 보여 줌
    const on = active() && !this.cutting();
    if (on) for (const m of this.monsters) { if (!m.alive || m.state !== "patrol") continue; if (m.sus) { m.pause = 0.5; walkSus(m, dt); } else if (m.post) walkPost(m, dt); else if (m.watch) standWatch(m, dt); }
    mon0.call(this, dt); if (!on || this.trans) return;
    const p = this.player; if (p.grab) p.grab.warn = watched(p.grab.h);
    for (const m of this.monsters) if (out(m) && !p.dead && Math.abs(p.x - m.x) < (m.ps && m.ps.ph === "go" && (p.x - m.x) * m.dir < 0 ? 72 : C.touch) && !this.sightBlocked(m.x, p.x)) { m.dir = sgn(p.x - m.x) || m.dir; this.spotted = true; this.caught(m); return; }   // 몸이 닿을 만큼 가까우면 등 뒤라도 들킴(등을 돌리고 걸어가는 중이면 조금 너그럽게)
    for (const m of this.monsters) {
      if (!m.alive || !m.d.sight || m.state !== "patrol") continue;
      const h = crates().find((c) => (Math.abs(c.v || 0) > 1 || c.nudge) && (sees(m, c) || hears(m, c))); if (!h) { m.heat = Math.max(0, (m.heat || 0) - dt * 0.6); continue; }
      if (!m.heat && !m.sus) this.floater(m.x, m.y - m.d.h - 30, "?", "#FFC24D");
      m.heat = (m.heat || 0) + dt; m.notice = Math.max(m.notice || 0, Math.min(0.3, (m.notice || 0) + dt * 1.8));   // 부채꼴을 노랗게
      if (m.sus && m.sus.ph !== "back") { if (m.heat >= C.again) { this.spotted = true; this.caught(m); return; } }
      else if (m.heat >= C.notice) { m.sus = { ph: "go", h, t: 0, home: m.sus ? m.sus.home : m.x }; m.heat = -0.45; if (m.ps) m.ps.saw = true; this.floater(m.x, m.y - m.d.h - 52, "상자가 움직였나?", "#FFD98A"); sfx("warn"); }   // 다가오기 시작할 때 손을 뗄 틈
    }
  };
  function standWatch(m, dt) {   // 제자리 보초: 정해진 박자로 좌우를 번갈아 봄. 돌아서기 전에 머리 위에 표시
    m.pause = 0.5; m.wt2 += dt; const T = m.dir < 0 ? m.watch[0] : m.watch[1]; m.turn = T - m.wt2 < 0.55;
    if (m.wt2 >= T) { m.wt2 = 0; m.dir = -m.dir; m.turn = false; }
  }
  /* 초소를 드나드는 경비: 안 → 나옴 → 걸어감(상자 앞에서는 멈춤) → 둘러봄 → 돌아감(한 번 뒤돌아봄) → 안 */
  function step(m, to, pace, dt) {   // 상자를 넘어가지 않고 한 걸음. 다 왔거나 막히면 true
    const d = to - m.x, s = sgn(d); if (Math.abs(d) < 2) return true; let nx = m.x + s * Math.min(Math.abs(d), pace * dt), stop = false;
    for (const h of crates()) if (sgn(h.x - m.x) === s && Math.abs(h.x - nx) < C.gap) { nx = m.x; stop = true; }
    m.dir = s; m.x = nx; return stop;
  }
  function walkPost(m, dt) {
    const P = m.post, s = m.ps, face = P.face || sgn(P.to - P.door), pace = P.pace || 62, next = (ph) => { s.ph = ph; s.t = 0; m.turn = false; }; m.pause = 0.5; s.t += dt;
    if (s.ph === "in") {
      m.inside = true; m.fade = 0; m.x = P.door; m.dir = face; const g = W.player.grab, T = P.in * (W.stealthTries() >= 4 ? 1.5 : W.stealthTries() >= 2 ? 1.25 : 1); if (P.rest && (g ? g.h.x > P.door + 36 : W.player.x > P.door + 60)) { s.t = Math.min(s.t, T - C.soon); s.said = false; }
      s.near = Math.max(0, Math.min(1, (s.t - (T - C.soon)) / C.soon));   // 여러 번 들키면 안에 더 오래 있음
      if (s.near > 0 && !s.said) { s.said = true; W.floater(P.door, G0 - 176, "저벅저벅…", "#FFE3A0"); }
      if (s.t < T) return;
      // 상자가 앞을 막고 있으면 주인공 맞은편으로 비켜 나와 상자만 살피고 들어감. 상자가 이미 문을 지나 주인공이 문 앞에 있으면 그대로 나옴(닿으면 들킴)
      const sideOf = (c) => (c.x >= W.player.x ? 1 : -1), h = crates().find((c) => Math.abs(c.x - P.door) < C.gap && (P.door - c.x) * sideOf(c) >= -36); s.cramp = !!h;
      if (h) { const o = sideOf(h); m.x = h.x + o * (C.gap + 4); m.dir = -o; }
      m.inside = false; s.said = false; s.near = 0; next("out"); return;
    }
    if (s.ph === "out") { m.fade = Math.min(1, s.t / C.step); if (m.fade >= 1) next(s.cramp || P.to === P.door ? "look" : "go"); return; }
    if (s.ph === "go") { if (step(m, P.to, pace, dt)) next("look"); return; }
    if (s.ph === "look") { const home = P.to === P.door || s.cramp; m.turn = !home && P.look - s.t < 0.55; if (s.t >= P.look) { if (home) next("enter"); else { m.dir = -m.dir; s.from = m.x; s.look = !P.glance || Math.abs(m.x - P.door) < 150; next("ret"); } } return; }
    if (s.ph === "ret") {
      if (!s.look && Math.abs(m.x - P.door) < Math.abs(s.from - P.door) * 0.55) { s.look = true; next("glance"); return; }
      if (step(m, P.door, pace, dt)) next("enter"); return;
    }
    if (s.ph === "glance") {   // 걷다 말고 뒤돌아봄: 표시 → 돌아봄 → 다시 걸음
      if (s.t < 0.6) m.turn = true; else if (!s.back) { s.back = true; m.turn = false; m.dir = -m.dir; } else if (s.t > 1.6) { s.back = false; m.dir = -m.dir; next("ret"); }
      return;
    }
    m.fade = Math.max(0, 1 - s.t / C.step); if (m.fade <= 0) { m.inside = true; next("in"); }
  }
  function walkSus(m, dt) {
    const s = m.sus, h = s.h; s.t += dt; m.turn = false;
    if (s.ph === "go") {
      const d = h.x - m.x; m.dir = sgn(d) || m.dir; if (Math.abs(d) > C.gap + 3) m.x += m.dir * C.goSpeed * dt; else { s.ph = "look"; s.t = 0; m.heat = Math.min(m.heat || 0, 0); }
    } else if (s.ph === "look") {
      m.dir = sgn(h.x - m.x) || m.dir; if (s.t >= C.look) { s.ph = "back"; s.t = 0; m.heat = 0; W.floater(m.x, m.y - m.d.h - 34, "바람인가…", "#E6E0D2"); }
    } else if (m.post) { m.sus = null; m.ps = { ph: "ret", t: 0, look: true }; m.pause = 0.4;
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
  /* 초소: 안에 있을 때는 등불이 어둡다가, 나오기 직전에 밝아지며 발소리가 남. 큰 문은 열린 틈까지 그림 */
  function post(ctx, m) {
    const P = m.post, s = m.ps, x = P.door, lit = m.inside ? (s.near || 0) : 1, open = Math.max(m.fade || 0, lit > 0 && m.inside ? lit * 0.5 : 0);
    ctx.save();
    if (P.kind === "gate" && open > 0) { const w = 58 * open; ctx.fillStyle = "#0B0709"; ctx.fillRect(x - w / 2, G0 - 250, w, 246); ctx.fillStyle = "rgba(255,190,96," + 0.55 * open + ")"; ctx.fillRect(x - w / 2, G0 - 250, 4, 246); ctx.fillRect(x + w / 2 - 4, G0 - 250, 4, 246); }
    if (lit > 0) { const r = 120, g = ctx.createRadialGradient(x, G0 - 84, 8, x, G0 - 84, r); g.addColorStop(0, "rgba(255,206,110," + (m.inside ? 0.9 : 0.2) * lit + ")"); g.addColorStop(1, "rgba(255,206,110,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, G0 - 84 - r, r * 2, r * 2); }
    ctx.restore();
  }
  const badge = (ctx, x, y, t, k) => {   // 의심: 노란 동그라미와 물음표. k는 살피는 시간이 지난 만큼
    ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fillStyle = "#FFCB45"; ctx.fill(); ctx.strokeStyle = "#4A3210"; ctx.lineWidth = 4; ctx.stroke();
    if (k > 0) { ctx.strokeStyle = "#FFF7DC"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); }
    ctx.fillStyle = "#3A260A"; ctx.font = "900 28px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.fillText(t, 0, 10); ctx.restore();
  };
  /* 상자를 길 끝까지 밀어 주인공이 가려져 있고, 그 상자를 보거나 의심하는 경비가 없으면 잠입 끝 */
  const arrived = () => { const g = W.player.grab; return !!g && !!g.h.goal && active() && !W.trans && g.side < 0 && g.h.x >= g.h.push[1] - 12 && g.out < 0.1 && !bare() && !W.monsters.some((m) => m.sus || sees(m, g.h)); };
  AU.PushCrate = {
    arrived, finish(to, x) { W.travel(to, x); if (W.trans) Object.assign(W.trans, { sneakOut: true, dur: 1.6, hold: 0.45 }); },
    crates, watched, grab, release, sees,
    ground(ctx) {   // 상자가 갈 수 있는 길(끌린 자국)과 갈라진 바닥. 상자·사람보다 먼저 그림
      for (const h of crates()) {
        const a = h.push[0] - 70, b = h.push[1] + 70; ctx.save(); ctx.strokeStyle = "rgba(30,20,14,.34)"; ctx.lineWidth = 5; ctx.lineCap = "round";
        for (const y of [G0 + 4, G0 + 13]) { ctx.setLineDash([46, 9, 22, 12]); ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.stroke(); } ctx.setLineDash([]); ctx.restore();
      }
      for (const h of crates()) if (h.goal && W.stealthOn() && h.x < h.push[1] - 24) {   // 여기까지 밀면 되는 자리
        const x = h.push[1], q = 0.5 + 0.5 * Math.sin(performance.now() / 420); ctx.save(); ctx.strokeStyle = "rgba(255,226,140," + (0.45 + 0.35 * q) + ")"; ctx.lineWidth = 3; ctx.setLineDash([12, 9]); W.rr(ctx, x - 90, G0 - 144, 180, 148, 8); ctx.stroke(); ctx.setLineDash([]);
        if (h.x > x - 150) { ctx.restore(); continue; }   // 가까이 오면 상자 위 글과 겹치므로 테두리만
        ctx.font = "700 15px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30,20,12,.7)"; ctx.strokeText("여기까지 밀기", x, G0 - 156); ctx.fillStyle = "#FFECAA"; ctx.fillText("여기까지 밀기", x, G0 - 156); ctx.restore();
      }
      if (W.stealthOn()) for (const m of W.monsters) if (m.post && m.alive) post(ctx, m);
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
      const red = g && g.warn, pulse = 0.5 + 0.5 * Math.sin(performance.now() / (red ? 150 : 380)), col = red ? "255,186,40" : "255,214,120";   // 붉은색은 들켰을 때만
      ctx.save(); ctx.strokeStyle = "rgba(" + col + "," + (0.5 + 0.45 * pulse) + ")"; ctx.lineWidth = 3; W.rr(ctx, h.x - 92, y - H - 3, 184, H + 4, 8); ctx.stroke();
      const near2 = !g && p && Math.abs(p.x - h.x) < C.reach, t = g ? (red ? "멈추기" : "") : near2 ? "Space로 상자 뒤에 숨기" : "밀 수 있는 상자";
      if (t) { ctx.font = "700 " + (red ? 18 : 14) + "px 'Noto Sans KR', sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30,20,12,.7)"; ctx.strokeText(t, h.x, y - H - 13); ctx.fillStyle = red ? "#FFD34D" : near2 ? "#FFECAA" : "#FFF3CD"; ctx.fillText(t, h.x, y - H - 13); }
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
    const on = this.stealthOn(); if (on && m.post) { if (m.inside) return;
      const f = m.fade == null ? 1 : m.fade; if (f < 1) { ctx.save(); ctx.globalAlpha *= f; ctx.translate(0, -(1 - f) * (m.post.kind === "ladder" ? 90 : 14)); drawMon0.call(this, ctx, m); ctx.restore(); return; } }
    drawMon0.call(this, ctx, m); if (on && m.sus && !(this.trans && this.trans.caught)) { badge(ctx, m.x, m.y - m.d.h - 56, m.sus.ph === "back" ? "…" : "?", m.sus.ph === "look" ? Math.min(1, m.sus.t / C.look) : 0); return; }
    if (!m.turn || !on || leaving()) return;   // 곧 돌아섬: 보게 될 쪽으로 휘는 작은 화살표
    ctx.save(); ctx.translate(m.x, m.y - m.d.h - 62); ctx.scale(-m.dir, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [c, w] of [["rgba(40,24,14,.85)", 8], ["#FFD36B", 4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI * 0.95, Math.PI * 1.95); ctx.moveTo(17, -9); ctx.lineTo(11, 0); ctx.lineTo(2, -6); ctx.stroke(); } ctx.restore();
  };
})();
