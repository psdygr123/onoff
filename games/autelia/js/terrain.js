/* 12-09 2막 이후 맵의 지형. 맵마다 구조가 다르게: 발판·밧줄 + 장치(빙판·돌풍·상승 기류·낙하물·용암 분출) + 높은 곳의 보물 상자(하루 한 번).
   발판 한 칸(tier) = 70px(점프 한 번). 장치 피해로는 쓰러지지 않음(HP 1은 남김). 자리는 맵 폭 2560 기준이고 폭이 다르면 비율로 옮김. */
window.AU = window.AU || {};
(function () {
  const G0 = 590, W0 = AU.World, C = AU.CONFIG;
  for (const k of ["grass", "marble", "ice", "root", "sand", "iron"]) AU.ASSETS["pf_" + k] = { path: "assets/object/pf_" + k + ".webp", optional: true };
  for (const k of ["chest", "chest_open"]) AU.ASSETS["ob_" + k] = { path: "assets/object/" + k + ".webp", optional: true };
  // 발판 [x, 칸, 폭, 몬스터?] · rope: [x, 칸] · up: 상승 기류 [x, 닿는 칸] · fall: 낙하물 종류 · chest: 발판 번호 · elite: 정예가 될 몬스터
  const STAIRS = [[480, 1, 260], [680, 2, 260], [880, 3, 320, 1], [1560, 1, 240], [1740, 2, 300, 1]], HALL = [[560, 3, 420, 1], [1000, 3, 420, 1], [1560, 1, 220], [1740, 2, 220], [1920, 3, 280]],
    STONES = [[380, 1, 170], [600, 2, 170], [820, 3, 170], [1040, 4, 260, 1], [1340, 3, 170], [1560, 2, 170], [1780, 1, 170]], TOWERS = [[500, 1, 220], [520, 2, 180], [500, 3, 220, 1], [1640, 1, 220], [1660, 2, 180], [1640, 3, 220, 1], [1060, 4, 260]],
    ISLES = [[420, 2, 240, 1], [780, 4, 220], [1120, 3, 300, 1], [1540, 4, 240], [1900, 3, 280, 1]];
  const mirror = (L) => L.map(([x, t, w, m]) => [2560 - x - w, t, w, m]);
  const T = {
    west_pass: { skin: "grass", p: STAIRS, chest: 2 }, west_vine: { skin: "grass", p: HALL, rope: [[580, 3]], chest: 4 }, west_lake: { skin: "grass", p: STONES, chest: 3 },
    west_quarry: { skin: "sand", p: TOWERS, rope: [[1080, 4]], chest: 6, fall: "rock" }, west_mine: { skin: "iron", p: HALL, rope: [[580, 3]], chest: 4, fall: "rock" },
    west_pilgrim: { skin: "marble", p: [[860, 1, 280], [1080, 2, 240], [1860, 1, 260]], chest: 1 }, west_cathedral: { skin: "marble", p: mirror(HALL), rope: [[1160, 3]], chest: 4 }, west_ruins: { skin: "marble", p: TOWERS, rope: [[1080, 4]], chest: 6 }, west_cliff: { skin: "grass", p: ISLES, up: [[720, 4.6], [1480, 4.6]], chest: 3, wind: 1 },
    north_forest: { skin: "root", p: mirror(STAIRS), chest: 2 }, north_flower: { skin: "grass", p: [[640, 1, 320], [1260, 1, 260], [1460, 2, 320, 1]], chest: 2 }, north_fall: { skin: "root", p: ISLES, up: [[720, 4.6], [1480, 4.6]], chest: 1 }, north_coast: { skin: "ice", p: STONES, chest: 3, ice: 1 }, north_snow: { skin: "ice", p: mirror(TOWERS), rope: [[1260, 4]], chest: 6, ice: 1, wind: 1 },
    north_ruin: { skin: "root", p: mirror(HALL), rope: [[1160, 3]], chest: 4 }, north_swamp: { skin: "root", p: mirror(STONES), chest: 3 }, north_root: { skin: "root", p: STAIRS, chest: 4 }, north_cave: { skin: "ice", p: TOWERS, rope: [[1080, 4]], chest: 6, fall: "crystal" }, north_grave: { skin: "marble", p: [[720, 1, 260], [940, 2, 260, 1], [1700, 1, 260]], chest: 1, fall: "bolt" },
    east_pass: { skin: "sand", p: STAIRS, chest: 2, fall: "rock" }, east_dune: { skin: "sand", p: [[760, 1, 320], [1500, 1, 260], [1700, 2, 260]], chest: 2, wind: 1 }, east_camp: { skin: "sand", p: HALL, rope: [[580, 3]], chest: 4 }, east_mirage: { skin: "sand", p: ISLES, up: [[360, 2.6], [720, 4.6], [1480, 4.6]], chest: 3 }, east_sky: { skin: "sand", p: ISLES.concat([[1980, 1, 220]]), up: [[720, 4.6], [1480, 4.6]], chest: 1, wind: 1 },
    east_library: { skin: "marble", p: mirror(TOWERS), rope: [[1260, 4]], chest: 6 }, east_ash: { skin: "iron", p: STONES, chest: 3, fall: "lava" }, east_forge: { skin: "iron", p: mirror(HALL), rope: [[1160, 3]], chest: 4, fall: "lava" }, east_glass: { skin: "ice", p: mirror(STAIRS), chest: 2, fall: "bolt" }, east_obs: { skin: "marble", p: STONES, chest: 3 },
    o_road: { skin: "grass", p: STAIRS, chest: 2 }, o_orchard: { skin: "root", p: HALL, rope: [[580, 3]], chest: 4 }, o_temple: { skin: "marble", p: mirror(HALL), rope: [[1160, 3]], chest: 4 }, o_crypt: { skin: "marble", p: TOWERS, rope: [[1080, 4]], chest: 6, fall: "rock" }, o_roots: { skin: "root", p: STONES, chest: 3 },
    o_meadow: { skin: "grass", p: ISLES, up: [[720, 4.6], [1480, 4.6]], chest: 3 }, o_sea: { skin: "ice", p: mirror(STONES), chest: 3, ice: 1, wind: 1 }, o_ruins: { skin: "marble", p: mirror(TOWERS), rope: [[1260, 4]], chest: 6, fall: "rock" }, o_stair: { skin: "marble", p: ISLES.concat([[1980, 1, 220]]), up: [[720, 4.6], [1480, 4.6]], chest: 1, fall: "crystal" }, o_gate: { skin: "iron", p: mirror(STAIRS), chest: 2, fall: "bolt" }
  };
  // 12-11 6막(포르투 노바 지하)
  Object.assign(T, { r_sewer: { skin: "iron", p: STONES, chest: 3, fall: "rock" }, r_vault: { skin: "iron", p: HALL, rope: [[580, 3]], chest: 4 }, r_lab: { skin: "iron", p: mirror(TOWERS), rope: [[1260, 4]], chest: 6, fall: "crystal" } });
  // 12-11 7막(남쪽 바다)
  Object.assign(T, { t_reef: { skin: "sand", p: STONES, chest: 3 }, t_wreck: { skin: "root", p: mirror(HALL), rope: [[1160, 3]], chest: 4 }, t_cave: { skin: "iron", p: TOWERS, rope: [[1080, 4]], chest: 6, fall: "rock" } });
  for (const [id, t] of Object.entries(T)) {
    const map = AU.MAPS[id]; if (!map) continue; const k = map.width / 2560, plats = []; let n = 0; const types = [...new Set((map.spawns || []).map((s) => s.type))], XT = [];
    t.p.forEach(([x, tier, w, m], i) => { const pl = { x: Math.round(x * k), y: G0 - 70 * tier, w, thin: true, skin: "pf_" + t.skin }; plats.push(pl); if (m && types.length) XT.push({ type: types[n++ % types.length], x: pl.x + w / 2, y: pl.y, min: pl.x + 50, max: pl.x + w - 50 }); });
    map.platforms = map.platforms.concat(plats); map.ropes = (map.ropes || []).concat((t.rope || []).map(([x, tier]) => ({ x: Math.round(x * k), top: G0 - 70 * tier - 15, bottom: G0, exitDir: 1 })));
    const sp = (map.spawns || []).slice(); if (sp.length > 3) { sp[sp.length - 2] = Object.assign({}, sp[sp.length - 2], { elite: true }); map.spawns = sp.concat(XT); }
    map.terrain = { ice: t.ice, wind: t.wind, fall: t.fall, up: (t.up || []).map(([x, tier]) => ({ x: Math.round(x * k), top: G0 - 70 * tier })), chest: t.chest != null && plats[t.chest] ? { x: plats[t.chest].x + plats[t.chest].w / 2, y: plats[t.chest].y } : null };
  }

  /* ---------- 움직임 ---------- */
  const st = { map: null, t: 0, next: 4, items: [], wind: 0, windT: 0, chestFx: 0 };
  const tr = () => W0.map && W0.map.terrain, chestKey = () => "chest_" + W0.mapId, opened = () => AU.G.S.flags[chestKey()] === AU.dateStr();
  const burn = (x) => { const p = W0.player, S = AU.G.S, max = AU.G.d().maxHp; if (p.invuln > 0 || p.dead) return; const v = Math.min(Math.max(0, S.hp - 1), Math.round(max * 0.06)); p.invuln = C.combat.invuln; if (v <= 0) return; S.hp -= v; p.flash = 0.25; p.rope = null; p.vy = -160; W0.floater(p.x, p.y - 130, "-" + v, "#FF6B6B"); AU.G.changed(); };
  const up0 = W0.updatePlayer;
  W0.updatePlayer = function (dt, blocked) {
    const t = tr(), p = this.player, M = C.move; if (st.map !== this.mapId) Object.assign(st, { map: this.mapId, t: 0, next: 4, items: [], wind: 0, windT: 0 });
    const slip = t && t.ice && p.onGround && p.y >= G0 - 1, a = M.accel, d = M.decel; if (slip) { M.accel = 620; M.decel = 320; }
    try { up0.call(this, dt, blocked); } finally { M.accel = a; M.decel = d; }
    if (!t || blocked || p.dead) return; st.t += dt;
    if (t.wind) { const c = st.t % 11; const was = st.wind; st.wind = c > 7.5 ? (Math.floor(st.t / 11) % 2 ? -1 : 1) : 0; if (c > 6 && c <= 7.5) st.windT = 1; else st.windT = 0; if (st.wind && !was) this.floater(p.x, p.y - 150, "돌풍!", "#DFF3FF"); if (st.wind && !p.rope) p.x = Math.max(24, Math.min(this.map.width - 24, p.x + st.wind * 75 * dt)); }
    for (const u of t.up) if (Math.abs(p.x - u.x) < 55 && p.y > u.top && !p.rope && AU.Input.isHeld("up")) { p.vy = -400; p.onGround = false; }
    if (t.fall) { if (st.t > st.next) { st.next = st.t + 2.6 + Math.random() * 1.8; st.items.push({ x: Math.max(120, Math.min(this.map.width - 120, p.x + (Math.random() - 0.5) * 420)), t: 0, hit: false }); }
      for (const q of st.items) { q.t += dt; if (!q.hit && q.t >= 1.1) { q.hit = true; if (Math.abs(p.x - q.x) < 52 && (t.fall !== "lava" || p.y > G0 - 130)) burn(q.x); } } st.items = st.items.filter((q) => q.t < 1.6); }
    const c = t.chest; if (c && !opened() && p.onGround && Math.abs(p.x - c.x) < 42 && Math.abs(p.y - c.y) < 12) { const S = AU.G.S, n = 40 + S.level * 5; S.flags[chestKey()] = AU.dateStr(); AU.G.gainSilver(n); AU.G.giveItem("potion", 2, true); AU.G.toast("보물 상자: 은화 " + n + ", 작은 회복약 ×2", "good"); this.floater(c.x, c.y - 70, "보물 상자!", "#FFE08A"); this.fx.push({ kind: "ring", x: c.x, y: c.y - 10, t: 0, dur: 0.6, r: 80, color: "#FFE08A" }); AU.G.save("chest"); AU.G.changed(); }
  };

  /* ---------- 그리기 ---------- */
  const ds0 = W0.drawStructures;
  W0.drawStructures = function (ctx) {
    const t = tr(); ds0.call(this, ctx); if (!t) return; const time = this.time;
    for (const u of t.up) { ctx.save(); const g = ctx.createLinearGradient(0, u.top, 0, G0); g.addColorStop(0, "rgba(225,245,255,0)"); g.addColorStop(1, "rgba(225,245,255,.5)"); ctx.fillStyle = g; ctx.fillRect(u.x - 45, u.top, 90, G0 - u.top); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (let i = 0; i < 7; i++) { const f = (time * 0.6 + i / 7) % 1, y = G0 - f * (G0 - u.top), x = u.x + Math.sin(i * 2.4 + time) * 34; ctx.globalAlpha = 1 - f; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke(); }
      ctx.restore(); if (Math.abs(this.player.x - u.x) < 160) this.nameTag(ctx, "↑ 누르면 떠오름", u.x, G0 - 150, "rgba(40,80,120,.75)"); }
    if (t.chest) { const c = t.chest, o = opened(), art = "ob_chest" + (o ? "_open" : ""); ctx.save(); ctx.translate(c.x, c.y); ctx.globalAlpha = o ? 0.75 : 1; if (AU.Img.has(art)) { const im = AU.Img.get(art), w = 70; ctx.drawImage(im, -w / 2, 4 - w * im.naturalHeight / im.naturalWidth, w, w * im.naturalHeight / im.naturalWidth); } else { ctx.lineWidth = 3; ctx.strokeStyle = "#4A2E16"; ctx.fillStyle = "#A8692F"; this.rr(ctx, -26, -30, 52, 30, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#C98743"; this.rr(ctx, -28, o ? -58 : -44, 56, 18, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#FFD86B"; ctx.fillRect(-5, -34, 10, 14); ctx.strokeRect(-5, -34, 10, 14); }
      if (!o) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 4); ctx.fillStyle = "#FFF6C8"; for (const [x, y] of [[-34, -52], [30, -60], [4, -72]]) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 3, y); ctx.fill(); } } ctx.restore(); }
    for (const q of st.items) { const k = Math.min(1, q.t / 1.1); ctx.save(); ctx.translate(q.x, G0);
      ctx.fillStyle = t.fall === "lava" ? "rgba(255,110,30," + 0.6 * k + ")" : "rgba(30,15,5," + 0.45 * k + ")"; ctx.beginPath(); ctx.ellipse(0, -2, 20 + 34 * k, 6 + 6 * k, 0, 0, 7); ctx.fill();
      if (t.fall === "lava") { if (q.hit) { const h = 130 * Math.sin(Math.min(1, (q.t - 1.1) / 0.5) * Math.PI), g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, "rgba(255,220,90,.9)"); g.addColorStop(1, "rgba(230,60,10,.9)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-14, -h * 0.5, 0, -h); ctx.quadraticCurveTo(14, -h * 0.5, 40, 0); ctx.fill(); } }
      else if (t.fall === "bolt") { if (q.hit) { ctx.globalAlpha = Math.max(0, 1 - (q.t - 1.1) * 2.2); for (const [w, col] of [[12, "rgba(150,200,255,.6)"], [4, "#FFFFFF"]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(30, -G0); for (let i = 1; i <= 8; i++) ctx.lineTo(i === 8 ? 0 : Math.sin(i * 37 + q.x) * 34, -G0 + i * G0 / 8); ctx.stroke(); } } }
      else { const f = Math.max(0, (q.t - 0.75) / 0.35); if (f > 0) { ctx.globalAlpha = q.hit ? Math.max(0, 1 - (q.t - 1.1) * 2.2) : 1; ctx.translate(0, -26 - G0 * Math.max(0, 1 - f * f)); ctx.fillStyle = t.fall === "crystal" ? "#8FE3F2" : "#8C6A4F"; ctx.strokeStyle = "#3B2A1E"; ctx.lineWidth = 3; ctx.beginPath(); const P = t.fall === "crystal" ? [[-16, -40], [16, -40], [0, 26]] : [[-26, -8], [-12, -28], [16, -24], [28, 0], [12, 24], [-16, 22]]; P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      ctx.restore(); }
    if (t.wind && (st.wind || st.windT)) { const dir = st.wind || (Math.floor(st.t / 11) % 2 ? -1 : 1); ctx.save(); ctx.globalAlpha = st.wind ? 0.6 : 0.25; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; for (let i = 0; i < 16; i++) { const sx = ((i * 197 + time * 900) % 1480) - 100, x = this.camX + (dir > 0 ? sx : 1280 - sx), y = 120 + (i * 83) % 440; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dir * 60, y - 8, x + dir * 130, y); ctx.stroke(); } ctx.restore(); }
  };
})();
