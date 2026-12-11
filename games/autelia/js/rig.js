/* 12-11 조각(뼈대) 주인공. 1단계: 서기·걷기·달리기(이동기)·점프 / 2단계: 기본 공격·스킬 4종·맞음·쓰러짐 + 장착한 검.
   몸 조각 시트(assets/rig/m_body.webp, f_body.webp)를 관절로 이어 코드로 움직임. 장비가 필드 주인공에 보이도록 하기 위한 바탕.
   켜기: AU.CONFIG.rigHero = true 또는 주소에 ?rig=1 (기본 꺼짐 → 꺼 두면 지금 그림 그대로).
   시트 좌표는 원본 픽셀 기준. pv=붙는 관절, tp=다음 관절. 굽힌 한 덩어리 조각(leg45 등)은 hip·knee·end(또는 sh·el·end).
   시험판: .tmp_ref/rig/rig2.html, 계획: docs/아우텔리아_조각주인공_적용계획_1211.md */
window.AU = window.AU || {};
(function () {
  Object.assign(AU.ASSETS, {
    rig_m_body: { path: "assets/rig/m_body.webp", optional: true },
    rig_f_body: { path: "assets/rig/f_body.webp", optional: true },
    rig_swords: { path: "assets/rig/swords.webp", optional: true }
  });

  /* 남자 시트 좌표 */
  const SM = {
    head:  { r: [585, 57, 195, 205], pv: [668, 240] },
    torso: { r: [904, 17, 157, 287], neck: [990, 40], shN: [975, 85], shF: [1000, 82], hipN: [978, 272], hipF: [1000, 272] },
    thighN: { r: [116, 330, 110, 262], pv: [171, 378], tp: [160, 548] },
    thighF: { r: [302, 334, 104, 258], pv: [354, 380], tp: [345, 548] },
    shinN:  { r: [503, 331, 128, 271], pv: [562, 372], tp: [560, 590] },
    shinF:  { r: [703, 332, 129, 264], pv: [762, 372], tp: [760, 585] },
    uarmN:  { r: [903, 346, 100, 223], pv: [953, 388], tp: [950, 528] },
    uarmF:  { r: [1091, 346, 95, 223], pv: [1140, 388], tp: [1137, 528] },
    farmN:  { r: [1275, 346, 95, 257], pv: [1315, 382], tp: [1330, 570] },
    farmF:  { r: [1455, 346, 89, 253], pv: [1495, 382], tp: [1508, 565] },
    leg90:  { r: [178, 654, 208, 265], hip: [222, 700], knee: [322, 725], end: [310, 805] },
    leg45:  { r: [524, 651, 210, 270], hip: [628, 690], knee: [668, 762], end: [612, 845] },
    arm90:  { r: [900, 673, 191, 178], sh: [938, 704], el: [938, 800], end: [1067, 779] },
    arm45:  { r: [1201, 664, 245, 212], sh: [1238, 695], el: [1310, 790], end: [1420, 840] }
  };
  /* 여자 시트: 같은 배치로 그려져 조각 상자만 다름 → 남자 관절점을 상자 위치만큼 옮김(머리는 얼굴 쪽 오른끝·아래끝 기준) */
  const FBOX = { torso: [920, 15, 150, 280], head: [551, 55, 231, 210], thighN: [124, 331, 97, 260], thighF: [302, 334, 103, 257], shinN: [504, 332, 120, 271], shinF: [706, 334, 118, 267],
    uarmN: [907, 346, 91, 220], uarmF: [1091, 346, 90, 220], farmN: [1274, 344, 93, 261], farmF: [1452, 344, 93, 256], leg45: [525, 650, 211, 272], leg90: [177, 654, 209, 267], arm45: [1202, 666, 244, 209], arm90: [894, 674, 197, 169] };
  const SF = {};
  for (const k in SM) {
    const m = SM[k], f = FBOX[k], o = {}, head = k === "head";
    const dx = head ? (f[0] + f[2]) - (m.r[0] + m.r[2]) : (f[0] + f[2] / 2) - (m.r[0] + m.r[2] / 2), dy = head ? (f[1] + f[3]) - (m.r[1] + m.r[3]) : f[1] - m.r[1];
    for (const j in m) o[j] = j === "r" ? f.slice() : [m[j][0] + dx, m[j][1] + dy];
    SF[k] = o;
  }
  const HEAD_SC = 0.78;           // GPT 머리 조각이 몸에 비해 커서 줄임
  let ARM_LEN = 0.65, ARM_W = 0.65, LEG_W = 0.85, TORSO_W = 0.85;   // 다리 굵기·몸통 폭: 옆모습 몸통·통바지가 프롤로그 그림보다 커 보여 둘 다 줄임(사용자 피드백). 근본 해결은 몸 시트를 같은 각도로 다시 그리기   // 12-11 팔 크기: GPT 몸 시트의 팔이 주먹·굵기·길이 모두 프롤로그 그림보다 1.5배쯤 커서 통째로 줄임(남녀 같음). ARM_W=굵기, ARM_LEN=길이
  const STAND_H = 150;           // 화면 키(px): 기존 주인공 그림(300px 원본 × 0.5)과 같게
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  const ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);   // 세로 아래 기준 각도
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* 화면 각도 약속: 0=아래, 양수=뒤쪽(시계 방향). 무릎 굽힘은 양수, 팔꿈치 굽힘은 음수 */
  let S = SM, IMG = null;
  const FAR_DIM = 1;   // 12-11 뒤쪽 팔·다리 어둡게(깊이감) → 그림자처럼 보여 끔(사용자 피드백). 다시 켜려면 0.8
  /* 12-11 옷 디자인 시트: 원본 몸 시트와 같은 배치로 옷만 갈아입힌 시트(GPT로 그림). 조각마다 그 부위 장비의 세트 시트에서 가져옴
     몸통 = 상의 세트, 다리(허벅지·종아리·굽힌 다리, 장화 포함) = 하의 세트. 머리·팔은 늘 원본. 시트가 없는 장비는 원본 + 색 입히기(3단계) */
  const RIG_SETS = { m: ["obsidian", "dawn", "wind", "star", "origin"], f: ["obsidian", "dawn", "wind", "star", "origin"] };
  for (const gd of ["m", "f"]) for (const s of RIG_SETS[gd]) AU.ASSETS["rig_" + gd + "_" + s] = { path: "assets/rig/" + gd + "_" + s + ".webp", optional: true };
  const SET_ID = { top_obsidian: "obsidian", pants_obsidian: "obsidian", top_dawn: "dawn", pants_dawn: "dawn", top_wind: "wind", pants_sylva: "wind", top_star: "star", pants_star: "star", top_origin: "origin", pants_origin: "origin" };
  const SET_OF = (id) => SET_ID[id] || null;   // pants_wind(바람결 바지)는 다른 물건이라 세트 아님
  const LEG_KEYS = { thighN: 1, thighF: 1, shinN: 1, shinF: 1, leg45: 1, leg90: 1 };
  let SRC = {};
  const imgOf = (k) => (k === "torso" ? SRC.torso : LEG_KEYS[k] ? SRC.legs : null) || IMG;
  const padR = (k, r) => (imgOf(k) === IMG ? r : [r[0] - 10, r[1] - 10, r[2] + 20, r[3] + 20]);   // 옷 시트 조각은 원본보다 몇 픽셀 클 수 있어 여유
  function setSheets(gd, eq) {
    const sh = (id) => { const s = SET_OF(id); return s && RIG_SETS[gd].includes(s) && AU.Img.has("rig_" + gd + "_" + s) ? AU.Img.get("rig_" + gd + "_" + s) : null; };
    SRC = { torso: sh(eq.top), legs: sh(eq.bottom) };
  }

  function piece(g, k, x, y, a, sc, sy, sx) {   // sy·sx: 뼈 방향(길이)·굵기 배율(팔·다리)
    const p = S[k], r = padR(k, p.r), base = ang(p.pv, p.tp || [p.pv[0], p.pv[1] + 10]);
    g.save(); g.translate(x, y); g.rotate(rad(a) + base); if (sc) g.scale(sc, sc); if (sy && p.tp) axial(g, [p.tp[0] - p.pv[0], p.tp[1] - p.pv[1]], sy, sx);
    g.drawImage(imgOf(k), r[0], r[1], r[2], r[3], r[0] - p.pv[0], r[1] - p.pv[1], r[2], r[3]); g.restore();
    if (!p.tp) return null; const L = len(p.pv, p.tp) * (sy || sc || 1), A = rad(a);
    return [x - Math.sin(A) * L, y + Math.cos(A) * L];
  }
  // 굽힌 한 덩어리 조각: 원하는 각도로 계산한 '시작 관절→끝' 선에 조각의 같은 선을 맞춰 돌림(발·주먹 위치가 맞게)
  function bent(g, k, j0, j1, j2, x, y, a, flex, sy, sx) {
    const p = S[k], r = padR(k, p.r), L1 = len(p[j0], p[j1]), L2 = len(p[j1], p[j2]);
    const A = rad(a), B = rad(a + flex), v = [-Math.sin(A) * L1 - Math.sin(B) * L2, Math.cos(A) * L1 + Math.cos(B) * L2];
    g.save(); g.translate(x, y); g.rotate(ang(p[j0], p[j2]) - Math.atan2(v[0], v[1])); if (sy) axial(g, [p[j2][0] - p[j0][0], p[j2][1] - p[j0][1]], sy, sx);
    g.drawImage(imgOf(k), r[0], r[1], r[2], r[3], r[0] - p[j0][0], r[1] - p[j0][1], r[2], r[3]); g.restore();
  }
  // 시트 좌표의 방향 u(관절→관절) 쪽으로 sy배, 그와 직각(굵기)으로 sx배
  function axial(g, u, sy, sx) { const ph = Math.atan2(u[1], u[0]); g.rotate(ph); g.scale(sy, sx || 1); g.rotate(-ph); }
  const flexOf = (p, j0, j1, j2) => -deg(ang(p[j1], p[j2]) - ang(p[j0], p[j1]));
  // 굽힌 정도와 가장 가까운 그림: 곧은 조각 2개(straightMax 이하) 또는 굽힌 그림 2종
  function pick(flex, straightMax, opts) { let best = null, d = Math.abs(flex) <= straightMax ? 0 : 1e9; for (const o of opts) { const e = Math.abs(flex - o.f); if (e < d) { d = e; best = o; } } return best; }
  function leg(g, sd, x, y, th, flex) {
    if (sd === "F" && FAR_DIM < 1) { g.save(); g.filter = "brightness(" + FAR_DIM + ")"; }
    const o = pick(flex, 44, [{ k: "leg45", f: flexOf(S.leg45, "hip", "knee", "end") }, { k: "leg90", f: flexOf(S.leg90, "hip", "knee", "end") }]);
    if (o) bent(g, o.k, "hip", "knee", "end", x, y, th, flex, 1, LEG_W);
    else { const k = piece(g, "thigh" + sd, x, y, th, 0, 1, LEG_W); piece(g, "shin" + sd, k[0], k[1], th + flex, 0, 1, LEG_W); piece(g, "thigh" + sd, x, y, th, 0, 1, LEG_W); }   // 허벅지를 위에 한 번 더: 둥근 무릎이 종아리 접힌 단 위로
    if (sd === "F" && FAR_DIM < 1) g.restore();
  }
  function arm(g, sd, x, y, ua, flex) {
    if (sd === "F" && FAR_DIM < 1) { g.save(); g.filter = "brightness(" + FAR_DIM + ")"; }
    const o = pick(flex, 22, [{ k: "arm45", f: flexOf(S.arm45, "sh", "el", "end") }, { k: "arm90", f: flexOf(S.arm90, "sh", "el", "end") }]);
    if (o) bent(g, o.k, "sh", "el", "end", x, y, ua, flex, ARM_LEN, ARM_W);
    else { const e = piece(g, "uarm" + sd, x, y, ua, 0, ARM_LEN, ARM_W); piece(g, "farm" + sd, e[0], e[1], ua + flex, 0, ARM_LEN, ARM_W); piece(g, "uarm" + sd, x, y, ua, 0, ARM_LEN, ARM_W); }
    if (sd === "F" && FAR_DIM < 1) g.restore();
  }

  /* 자세: th·k=허벅지 각도·무릎 굽힘, ua·e=윗팔 각도·팔꿈치 굽힘, bob=몸 위아래(시트 px, 양수=아래), lean=몸 기울기
     12-11 사용자 피드백 반영: 기존 그림 걸음(보폭 작고 상체 곧음, 팔꿈치 굽힌 채 허리 높이에서 작게 흔듦)에 맞춤. 뒤 팔은 몸 뒤에 머물도록 앞으로 덜 나옴 */
  function pose(st, ph, t) {
    if (st === "walk") { const s = Math.sin(ph), c = Math.cos(ph), knee = (q) => { const v = Math.sin(q); return v > 0 ? 6 + v * 26 : 6; };
      return { bob: -Math.abs(c) * 3, head: s * 0.5, lean: 1, thN: -s * 17, kN: knee(ph + 1.9), thF: s * 17, kF: knee(ph + 1.9 + Math.PI),
        uaN: 4 + s * 12, eN: -38 - Math.max(0, -s) * 18, uaF: 6 - s * 9, eF: -48 - Math.max(0, s) * 14 }; }
    if (st === "run") { const s = Math.sin(ph * 1.6), c = Math.cos(ph * 1.6), knee = (q) => { const v = Math.sin(q); return v > 0 ? 10 + v * 60 : 10; };
      return { bob: 8 - Math.abs(c) * 6, head: 2, lean: 7, thN: -s * 30, kN: knee(ph * 1.6 + 1.6), thF: s * 30, kF: knee(ph * 1.6 + 1.6 + Math.PI),
        uaN: 8 + s * 22, eN: -70, uaF: 10 - s * 16, eF: -75 }; }
    if (st === "jump_up") return { bob: 0, head: -2, lean: 2, thN: -38, kN: 62, thF: 6, kF: 38, uaN: -18, eN: -55, uaF: 18, eF: -50 };   // 무릎 당겨 오름, 팔은 가볍게 굽힘
    if (st === "jump_down") return { bob: 0, head: 2, lean: -1, thN: -16, kN: 18, thF: 10, kF: 26, uaN: -32, eN: -35, uaF: 28, eF: -40 };   // 내릴 땐 다리를 펴고 팔을 살짝 벌려 균형(머리 위로 들지 않음)
    const b = Math.sin(t * 2.2);
    return { bob: b * 1.2, head: b * 0.6, lean: 0, thN: -2, kN: 3, thF: 3, kF: 2, uaN: 3 + b * 1, eN: -16, uaF: 4 - b * 1, eF: -18 };
  }
  /* 2단계 전투 자세. k=동작 진행(0~1). sw=검 각도 보정(0이면 팔뚝과 직각으로 쥠) */
  const ez = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * ez(k);
  // 구간 보간: keys=[[시점, 값], ...]
  const seq = (keys, k) => { for (let i = 1; i < keys.length; i++) if (k <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (k - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
  const STANCE = { thN: -24, kN: 26, thF: 20, kF: 10 };
  function combatPose(st, k, alt) {
    if (st === "attack") {   // 기본 공격: 뒤로 넘겼다 머리 위를 지나 앞으로 벰. 연속 공격은 아래에서 위로 올려 벰
      if (alt) return Object.assign({ bob: 8, head: 0, lean: seq([[0, 6], [0.45, -6], [1, 0]], k), uaN: seq([[0, 340], [0.2, 345], [0.55, 200], [1, 170]], k), eN: seq([[0, -20], [0.55, -10], [1, -40]], k), uaF: -25, eF: -60, sw: 0 }, STANCE);
      return Object.assign({ bob: 10, head: 0, lean: seq([[0, 0], [0.3, -4], [0.55, 8], [1, 2]], k), uaN: seq([[0, -10], [0.3, 150], [0.55, 320], [1, 345]], k), eN: seq([[0, -20], [0.3, -70], [0.55, -5], [1, -20]], k), uaF: -25, eF: -60, sw: 0 }, STANCE);
    }
    if (st === "strike") {   // 스매시 크러셔: 높이 들었다가 몸을 숙이며 내려찍기
      return { bob: seq([[0, 0], [0.35, -4], [0.6, 30], [1, 24]], k), head: seq([[0, -4], [0.6, 6], [1, 4]], k), lean: seq([[0, -6], [0.35, -10], [0.6, 14], [1, 10]], k),
        thN: seq([[0, -24], [0.6, -48], [1, -44]], k), kN: seq([[0, 26], [0.6, 52], [1, 48]], k), thF: seq([[0, 20], [0.6, 34], [1, 32]], k), kF: seq([[0, 10], [0.6, 18], [1, 16]], k),
        uaN: seq([[0, 60], [0.35, 175], [0.6, 300], [1, 300]], k), eN: seq([[0, -40], [0.35, -30], [0.6, 0], [1, -5]], k), uaF: seq([[0, 40], [0.35, 150], [0.6, 300], [1, 300]], k), eF: -20, sw: 0 };
    }
    if (st === "spin") {   // 크로스 슬래시: 옆모습이라 돌리는 대신 팔을 크게 펴 휘두르고, 중간에 좌우를 뒤집음(draw에서)
      const kk = k < 0.5 ? k * 2 : (k - 0.5) * 2;
      return Object.assign({ bob: 18, head: 0, lean: 8, uaN: seq([[0, 20], [0.5, -90], [1, -150]], kk), eN: -6, uaF: 40, eF: -50, sw: 90 }, { thN: -35, kN: 45, thF: 30, kF: 20 });
    }
    if (st === "focus") {   // 버스트: 검을 세워 들고 숨 고르기
      const b = Math.sin(k * Math.PI);
      return { bob: 6 + b * 8, head: 6 * b, lean: 4 * b, thN: -6, kN: 12 + b * 10, thF: 6, kF: 10 + b * 8, uaN: -30, eN: -100, uaF: -10, eF: -90, sw: 40 };
    }
    if (st === "rush") {   // 12-11 돌진 베기: 낮게 몸을 던지며 뒤로 끈 검을 앞으로 그어 냄
      return { bob: seq([[0, 6], [0.4, 22], [1, 16]], k), head: 4, lean: seq([[0, 6], [0.4, 18], [1, 10]], k), thN: -55, kN: 40, thF: 45, kF: 25,
        uaN: seq([[0, 70], [0.35, 85], [0.7, 280], [1, 290]], k), eN: seq([[0, -10], [0.7, -5], [1, -15]], k), uaF: seq([[0, -30], [0.7, 40], [1, 30]], k), eF: -50, sw: 0 };
    }
    if (st === "hurt") return { bob: 6, head: -10, lean: -14, thN: -10, kN: 20, thF: 20, kF: 25, uaN: 40, eN: -30, uaF: 50, eF: -40, sw: 40 };
    if (st === "down") return { bob: mix(0, 140, k * 2), head: mix(0, 14, k), lean: mix(0, 20, k), thN: mix(0, -80, k * 2), kN: mix(0, 120, k * 2), thF: mix(0, -60, k * 2), kF: mix(0, 100, k * 2), uaN: 20, eN: -20, uaF: 25, eF: -20, sw: 60 };
    return null;
  }
  // 방패 세우기(guard): 이동 자세 위에 팔만 덮어씀 → 검을 앞에 세워 막는 자세
  const GUARD_ARMS = { uaN: -55, eN: -95, uaF: -40, eF: -100, sw: 60 };

  /* 검: 시트 assets/rig/swords.webp. [x, y, w, h, 손잡이 y] (손잡이 x=상자 가운데) */
  const SW = [[117, 95, 133, 563, 545], [394, 58, 178, 616, 545], [703, 49, 183, 629, 560], [1008, 49, 168, 629, 548], [1298, 49, 158, 629, 555], [1592, 7, 198, 675, 565], [1910, 48, 174, 629, 552]];
  const SWORD_OF = { sword_a: 0, sword_obsidian: 1, sword_dawn: 2, sword_wind: 3, sword_star: 4, sword_origin: 5 };
  const SW_SC = 0.56, SW_LEN = 1.28;   // 12-11 검이 짧다는 피드백: 크기 0.5→0.56, 길이 방향만 1.28배 더 늘림(칼날이 길어 보이게)
  const dirv = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))];
  // 주먹 위치: 곧은 조각·굽힌 조각 모두 어깨→주먹 선을 맞추므로 같은 식
  function fistOf(x, y, ua, flex) {
    const o = pick(flex, 22, [{ k: "arm45", f: flexOf(S.arm45, "sh", "el", "end") }, { k: "arm90", f: flexOf(S.arm90, "sh", "el", "end") }]);
    const L1 = o ? len(S[o.k].sh, S[o.k].el) : len(S.uarmN.pv, S.uarmN.tp), L2 = o ? len(S[o.k].el, S[o.k].end) : len(S.farmN.pv, S.farmN.tp);
    const d1 = dirv(ua), d2 = dirv(ua + flex), q = ARM_LEN; return [x + d1[0] * L1 * q + d2[0] * L2 * q, y + d1[1] * L1 * q + d2[1] * L2 * q];
  }
  function sword(g, si, x, y, ua, flex, sw) {
    const SIMG = AU.Img.get("rig_swords"); if (si == null || !SIMG) return;
    const s = SW[si], f = fistOf(x, y, ua, flex), v = dirv(ua + flex - 90 + (sw || 0)), cx = s[0] + s[2] / 2;
    g.save(); g.translate(f[0], f[1]); g.rotate(Math.PI - Math.atan2(v[0], v[1])); g.scale(SW_SC, SW_SC * SW_LEN); g.drawImage(SIMG, s[0], s[1], s[2], s[3], s[0] - cx, s[1] - s[4], s[2], s[3]); g.restore();
  }
  // 발바닥~머리끝 높이(시트 px): 화면 키를 맞추는 배율에 씀
  function bodyH() {
    const T = S.torso, H = S.head;
    return len(S.thighN.pv, S.thighN.tp) + (S.shinN.r[1] + S.shinN.r[3] - S.shinN.pv[1]) + (T.hipN[1] - T.neck[1]) + (H.pv[1] - H.r[1]) * HEAD_SC;
  }
  function drawBody(g, q, si) {
    const T = S.torso, thighL = len(S.thighN.pv, S.thighN.tp), shinL = S.shinN.r[1] + S.shinN.r[3] - S.shinN.pv[1];
    const hip = [0, -(thighL + shinL) + q.bob];
    const tx = (p) => [hip[0] + (p[0] - T.hipN[0]), hip[1] + (p[1] - T.hipN[1])];
    const lean = (f) => { g.save(); g.translate(hip[0], hip[1]); g.rotate(rad(q.lean)); g.translate(-hip[0], -hip[1]); f(); g.restore(); };
    lean(() => { const s = tx(T.shF); arm(g, "F", s[0], s[1], q.uaF, q.eF); });
    const hF = tx(T.hipF); leg(g, "F", hF[0], hF[1], q.thF, q.kF);
    leg(g, "N", hip[0], hip[1], q.thN, q.kN);
    lean(() => {
      const ti = imgOf("torso"), r = ti === IMG ? T.r : [T.r[0] - 18, T.r[1] - 8, T.r[2] + 42, T.r[3] + 12], o = tx([r[0], r[1]]); g.save(); g.translate(hip[0], 0); g.scale(TORSO_W, 1); g.translate(-hip[0], 0); g.drawImage(ti, r[0], r[1], r[2], r[3], o[0], o[1], r[2], r[3]); g.restore();   // 옷 시트는 흉갑이 앞으로 조금 더 나와서 여유를 둠
      const n = tx(T.neck); piece(g, "head", n[0], n[1], q.head, HEAD_SC);
      const s = tx(T.shN); sword(g, si, s[0], s[1], q.uaN, q.eN, q.sw == null ? 50 : q.sw);   // 평소엔 칼끝이 앞아래를 향하게 느슨히 쥠
      arm(g, "N", s[0], s[1], q.uaN, q.eN);
    });
  }

  /* 3단계(12-11): 입은 상의·하의·신발 색을 조각 시트에 입힘. 색은 기존 주인공과 같은 장비 look {h,s,v}(AU.Tint.eqLook).
     조각 시트엔 부위 마스크가 없어서 '조각 상자 + 색'으로 가름: 몸통의 청록(조끼), 허벅지 전체·종아리 윗부분의 갈색(바지), 종아리 아랫부분의 갈색(장화).
     흰 셔츠·붕대·피부·머리는 색이 달라 그대로 둠. 시트당 장비 조합마다 한 번만 칠해 둠 */
  const CUT = { shinN: 0.30, shinF: 0.30, leg90: 0.37, leg45: 0.43 };   // 이 높이(조각 위에서부터 비율)까지가 바지, 아래는 장화
  const tcache = {};
  function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 0) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
  function rgb(h, s, v) { h = ((h % 360) + 360) % 360 / 60; const i = Math.floor(h) % 6, f = h - Math.floor(h), p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i]; }
  function tinted(gd, img, Sx) {
    const T = AU.Tint, L = T && T.eqLook, sig = T && T.eqSig;
    if (!sig || !L || !(L.vest || L.pants || L.shoes)) return img;
    const key = gd + "|" + sig; if (tcache[key] !== undefined) return tcache[key] || img;
    try {
      const c = document.createElement("canvas"); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0); const W = c.width, id = x.getImageData(0, 0, W, c.height), d = id.data;
      const sel = { vest: [], pants: [], shoes: [] };
      for (const k in Sx) {
        const r = Sx[k].r, torso = k === "torso", cut = CUT[k] != null ? r[1] + r[3] * CUT[k] : (/^thigh/.test(k) ? 1e9 : -1);
        if (!torso && cut < 0) continue;   // 팔·머리는 그대로
        for (let y = r[1]; y < r[1] + r[3]; y++) for (let xx = r[0]; xx < r[0] + r[2]; xx++) {
          const i = (y * W + xx) * 4; if (d[i + 3] < 8) continue;
          const [h, s, v] = hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
          if (torso) { if (h >= 150 && h <= 245 && s > 0.08 && v > 0.12) sel.vest.push(i); continue; }
          if (h > 50 || s < 0.25) continue;   // 갈색만(붕대·피부는 채도가 낮거나 색이 달라 빠짐)
          (y < cut ? sel.pants : sel.shoes).push(i);
        }
      }
      for (const p of ["vest", "pants", "shoes"]) {
        const pal = L[p], list = sel[p]; if (!pal || !list.length) continue;
        const ss = list.map((i) => hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255)[1]).sort((a, b) => a - b), med = Math.max(ss[ss.length >> 1], 0.05);
        for (const i of list) {
          const [, s, v] = hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
          const q = rgb(pal.h, Math.min(1, pal.s * (0.55 + 0.45 * Math.min(s / med, 1.6))), Math.min(1, v * pal.v));
          d[i] = Math.round(q[0] * 255); d[i + 1] = Math.round(q[1] * 255); d[i + 2] = Math.round(q[2] * 255);
        }
      }
      x.putImageData(id, 0, 0); tcache[key] = c; return c;
    } catch (e) { tcache[key] = null; return img; }
  }

  AU.Rig = {
    armLen(v, w) { if (v) ARM_LEN = v; if (w) ARM_W = w; return [ARM_LEN, ARM_W]; },
    bodyW(leg, torso) { if (leg) LEG_W = leg; if (torso) TORSO_W = torso; return [LEG_W, TORSO_W]; },   /* 개발용 */   /* 개발용: 팔 길이 맞춰 보기 */
    on() { if (this._on == null) { let u = false; try { u = new URLSearchParams(location.search).get("rig") === "1"; } catch (e) { /* 무시 */ } this._on = u || !!(AU.CONFIG && AU.CONFIG.rigHero); } return this._on; },
    ready(gender) { return AU.Img.has(gender === "f" ? "rig_f_body" : "rig_m_body"); },
    /* 필드 주인공 그리기(서기·걷기·이동기·점프). 그릴 수 없으면 false → 기존 그림 */
    draw(ctx, p, moving, time) {
      const gd = AU.Profile.gender() === "f" ? "f" : "m"; if (!this.ready(gd)) return false;
      S = gd === "f" ? SF : SM; IMG = AU.Img.get(gd === "f" ? "rig_f_body" : "rig_m_body");
      if (!(AU.CONFIG && AU.CONFIG.rigTint === false)) IMG = tinted(gd, IMG, S);   // 3단계: 장비 색
      setSheets(gd, (AU.G && AU.G.S && AU.G.S.equip) || {});   // 12-11 옷 디자인 시트
      let st = "idle";
      if (p.dashT > 0) st = "run"; else if (!p.onGround) st = p.vy < 0 ? "jump_up" : "jump_down"; else if (moving) st = "walk";
      const ph = (st === "run" ? time * 14 : (p.anim || 0) * 1.06);   // 걷기: 22px 이동마다 anim +1 → 약 130px에 한 걸음 주기(발 미끄러짐 적게)
      let q = pose(st, ph, time), dir = p.dir < 0 ? -1 : 1;
      // 2단계 전투: 쓰러짐 > 맞음 > 스킬 > 기본 공격 순
      if (p.dead) { if (p._rigDeadAt == null) p._rigDeadAt = time; } else p._rigDeadAt = null;
      if (p.atkT > 0 && !p._rigAtk) { p._rigAtk = true; p._rigAlt = !p._rigAlt && time - (p._rigAtkAt || -9) < 0.9; p._rigAtkAt = time; } else if (!(p.atkT > 0)) p._rigAtk = false;   // 0.9초 안에 다시 누르면 올려 베기
      const sk = p.sk && p.sk.id; let cq = null;
      if (p.dead) cq = combatPose("down", Math.min(1, (time - p._rigDeadAt) / 0.8));
      else if (p.flash > 0) cq = combatPose("hurt", 0);
      else if (sk === "strike" || sk === "spin" || sk === "focus" || sk === "rush") { cq = combatPose(sk, p.sk.t / p.sk.dur); if (sk === "spin" && p.sk.t / p.sk.dur >= 0.5) dir = -dir; }
      else if (p.atkT > 0) cq = combatPose("attack", 1 - p.atkT / 0.22, p._rigAlt);
      if (cq) q = cq; else if (p.guardT > 0 || sk === "guard") q = Object.assign({}, q, GUARD_ARMS);
      const w = AU.G && AU.G.S && AU.G.S.equip && AU.G.S.equip.weapon, si = w != null && SWORD_OF[w] != null ? SWORD_OF[w] : (w ? 0 : null);   // 그림 없는 새 검은 견습용 검 모양
      const sc = STAND_H / bodyH();
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(dir * sc, sc);
      drawBody(ctx, q, si); ctx.restore();
      return true;
    }
  };
})();
