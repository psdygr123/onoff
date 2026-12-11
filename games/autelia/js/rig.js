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

  /* 12-11 새 몸 시트: 프롤로그 그림처럼 몸이 살짝 앞을 향한 3/4 각도(GPT로 다시 그림). 좌표는 원본 픽셀, 관절은 격자에 대고 하나씩 잼 */
  const SM = {
    head:  { r: [548, 48, 196, 228], pv: [631, 252] },
    torso: { r: [900, 12, 176, 280], neck: [1012, 30], shN: [940, 82], shF: [1052, 98], hipN: [962, 266], hipF: [1032, 266] },
    thighN: { r: [96, 332, 144, 260], pv: [168, 380], tp: [154, 548] },
    thighF: { r: [292, 324, 124, 256], pv: [354, 370], tp: [343, 536] },
    shinN:  { r: [500, 324, 120, 272], pv: [555, 365], tp: [553, 584] },
    shinF:  { r: [716, 324, 120, 260], pv: [771, 363], tp: [769, 573] },
    uarmN:  { r: [896, 336, 116, 212], pv: [954, 376], tp: [951, 509] },
    uarmF:  { r: [1092, 336, 120, 212], pv: [1154, 376], tp: [1150, 509] },
    farmN:  { r: [1280, 340, 124, 252], pv: [1332, 375], tp: [1352, 560] },
    farmF:  { r: [1456, 336, 120, 256], pv: [1510, 372], tp: [1527, 558] },
    leg90:  { r: [544, 648, 216, 280], hip: [580, 687], knee: [700, 733], end: [690, 862] },
    leg45:  { r: [232, 632, 188, 300], hip: [340, 668], knee: [375, 760], end: [282, 868] },
    arm90:  { r: [892, 668, 204, 184], sh: [937, 693], el: [930, 813], end: [1063, 790] },
    arm45:  { r: [1216, 676, 208, 216], sh: [1287, 707], el: [1240, 795], end: [1390, 857] }
  };
  /* 여자 시트(같은 배치, 그림 크기만 다름) */
  const SF = {
    head:  { r: [404, 44, 260, 240], pv: [578, 262] },
    torso: { r: [816, 20, 176, 284], neck: [928, 38], shN: [856, 91], shF: [968, 107], hipN: [878, 278], hipF: [948, 278] },
    thighN: { r: [56, 348, 136, 296], pv: [124, 403], tp: [111, 594] },
    thighF: { r: [232, 348, 124, 288], pv: [294, 400], tp: [283, 587] },
    shinN:  { r: [416, 344, 128, 308], pv: [475, 390], tp: [473, 638] },
    shinF:  { r: [604, 344, 136, 300], pv: [666, 389], tp: [664, 631] },
    uarmN:  { r: [776, 364, 108, 220], pv: [830, 406], tp: [827, 544] },
    uarmF:  { r: [944, 364, 120, 220], pv: [1006, 406], tp: [1002, 544] },
    farmN:  { r: [1112, 364, 128, 288], pv: [1166, 404], tp: [1186, 615] },
    farmF:  { r: [1272, 364, 124, 284], pv: [1328, 404], tp: [1345, 610] },
    leg90:  { r: [416, 724, 232, 324], hip: [455, 769], knee: [584, 822], end: [573, 972] },
    leg45:  { r: [116, 704, 204, 352], hip: [233, 746], knee: [271, 854], end: [170, 981] },
    arm90:  { r: [744, 756, 216, 192], sh: [792, 782], el: [784, 907], end: [925, 883] },
    arm45:  { r: [1056, 756, 224, 244], sh: [1132, 791], el: [1082, 890], end: [1243, 960] }
  };
  const HEAD_SC = 0.78;           // GPT 머리 조각이 몸에 비해 커서 줄임
  let ARM_LEN = 1, ARM_W = 1, LEG_W = 1, TORSO_W = 1;   // 시트 전체 배율(개발용 조절값). 부위별 크기는 아래 PS_M·PS_F
  const STAND_H = 150;           // 화면 키(px): 기존 주인공 그림(300px 원본 × 0.5)과 같게
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  const ang = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);   // 세로 아래 기준 각도
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* 화면 각도 약속: 0=아래, 양수=뒤쪽(시계 방향). 무릎 굽힘은 양수, 팔꿈치 굽힘은 음수 */
  let S = SM, IMG = null;
  const fs = (sd) => "N";   // 12-11 뒤쪽 팔·다리도 앞쪽 조각을 씀: GPT가 뒤쪽 짝을 더 짙게 그려 손발이 어두워 보였음(사용자 피드백)
  const FAR_DIM = 1;   // 12-11 뒤쪽 팔·다리 어둡게(깊이감) → 그림자처럼 보여 끔(사용자 피드백). 다시 켜려면 0.8
  /* 12-11 옷 디자인 시트: 원본 몸 시트와 같은 배치로 옷만 갈아입힌 시트(GPT로 그림). 조각마다 그 부위 장비의 세트 시트에서 가져옴
     몸통 = 상의 세트, 다리(허벅지·종아리·굽힌 다리, 장화 포함) = 하의 세트. 머리·팔은 늘 원본. 시트가 없는 장비는 원본 + 색 입히기(3단계) */
  /* 12-11 세트 옷 시트 5종(obsidian·dawn·wind·star·origin)을 새 3/4 몸 시트 배치로 다시 그림(GPT). 조각마다 몸 시트 윤곽에 위치·배율을 맞춰 붙임(.tmp_ref/setfit.js) */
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
    const ly = (sy || 1) * psL(k), wx = (sx || 1) * psW(k);
    g.save(); g.translate(x, y); g.rotate(rad(a) + base); if (sc) g.scale(sc, sc); if (p.tp) { if (ly !== 1 || wx !== 1) axial(g, [p.tp[0] - p.pv[0], p.tp[1] - p.pv[1]], ly, wx); } else if (PS[k]) g.scale(wx, ly);
    g.drawImage(imgOf(k), r[0], r[1], r[2], r[3], r[0] - p.pv[0], r[1] - p.pv[1], r[2], r[3]); g.restore();
    if (!p.tp) return null; const L = len(p.pv, p.tp) * (sc || 1) * ly, A = rad(a);
    return [x - Math.sin(A) * L, y + Math.cos(A) * L];
  }
  // 굽힌 한 덩어리 조각: 원하는 각도로 계산한 '시작 관절→끝' 선에 조각의 같은 선을 맞춰 돌림(발·주먹 위치가 맞게)
  function bent(g, k, j0, j1, j2, x, y, a, flex, sy, sx) {
    const p = S[k], r = padR(k, p.r), L1 = len(p[j0], p[j1]), L2 = len(p[j1], p[j2]);
    const A = rad(a), B = rad(a + flex), v = [-Math.sin(A) * L1 - Math.sin(B) * L2, Math.cos(A) * L1 + Math.cos(B) * L2];
    g.save(); g.translate(x, y); g.rotate(ang(p[j0], p[j2]) - Math.atan2(v[0], v[1])); const ly = (sy || 1) * psL(k), wx = (sx || 1) * psW(k); if (ly !== 1 || wx !== 1) axial(g, [p[j2][0] - p[j0][0], p[j2][1] - p[j0][1]], ly, wx);
    g.drawImage(imgOf(k), r[0], r[1], r[2], r[3], r[0] - p[j0][0], r[1] - p[j0][1], r[2], r[3]); g.restore();
  }
  /* 부위별 [길이, 굵기] 배율: GPT 시트는 부위마다 크기가 제각각이라 프롤로그 그림에 맞춰 하나씩 맞춤(머리는 [세로, 가로]) */
  /* 12-11 부위별 [길이, 굵기] 배율: 프롤로그 그림(서기·걷기)에 겹쳐 보며 맞춤. 굽힌 팔(arm45·90)은 곧은 팔과 길이가 같아지도록 계산한 값 */
  const PS_M = { uarmN: [0.7, 0.55], farmN: [0.7, 0.65], arm45: [0.838, 0.6], arm90: [0.892, 0.6], torso: [1, 1.15], thighN: [1.1, 0.8], shinN: [1.05, 0.9] };
  const PS_F = { uarmN: [0.7, 0.55], farmN: [0.7, 0.65], arm45: [0.852, 0.6], arm90: [0.942, 0.6], torso: [1, 1.05], thighN: [1.1, 0.72], shinN: [1.05, 0.85] };
  let PS = PS_M;
  let devPS = false;
  const NECK_D = { m: [-30, 8], f: [6, 8] };   // 12-11 머리 붙는 자리(시트 px): 원래 프레임에 몸통을 맞춰 겹쳐 보고 정함(남자는 뒤로, 여자는 살짝 앞으로)
  let BEND_MAX = [999, 22];   // 다리는 늘 곧은 조각 2개로 굽힘(새 시트의 굽힌 다리 그림은 허벅지가 짧게 그려져 늘이면 부풀어 보임), 팔은 22도 넘으면 굽힌 그림(곧은 팔 2개는 팔꿈치 이음새가 보임)
  let QL = 1, QA = 1;   // 12-11 자세별 다리·팔 길이 배율(q.ll·q.al): 원래 그림은 자세마다 다리·팔이 길게/짧게 그려져 있어 그 길이에 맞춤. drawBody 안에서만 켬
  const LEGK = { thighN: 1, thighF: 1, shinN: 1, shinF: 1, leg45: 1, leg90: 1 }, ARMK = { uarmN: 1, uarmF: 1, farmN: 1, farmF: 1, arm45: 1, arm90: 1 };
  const psL = (k) => (PS[k] ? PS[k][0] : 1) * (LEGK[k] ? QL : ARMK[k] ? QA : 1), psW = (k) => (PS[k] ? PS[k][1] : 1);
  // 시트 좌표의 방향 u(관절→관절) 쪽으로 sy배, 그와 직각(굵기)으로 sx배
  function axial(g, u, sy, sx) { const ph = Math.atan2(u[1], u[0]); g.rotate(ph); g.scale(sy, sx || 1); g.rotate(-ph); }
  const flexOf = (p, j0, j1, j2) => -deg(ang(p[j1], p[j2]) - ang(p[j0], p[j1]));
  // 굽힌 정도와 가장 가까운 그림: 곧은 조각 2개(straightMax 이하) 또는 굽힌 그림 2종
  function pick(flex, straightMax, opts) { let best = null, d = Math.abs(flex) <= straightMax ? 0 : 1e9; for (const o of opts) { const e = Math.abs(flex - o.f); if (e < d) { d = e; best = o; } } return best; }
  function leg(g, sd, x, y, th, flex) {
    if (sd === "F" && FAR_DIM < 1) { g.save(); g.filter = "brightness(" + FAR_DIM + ")"; }
    const o = pick(flex, BEND_MAX[0], [{ k: "leg45", f: flexOf(S.leg45, "hip", "knee", "end") }, { k: "leg90", f: flexOf(S.leg90, "hip", "knee", "end") }]);
    if (o) bent(g, o.k, "hip", "knee", "end", x, y, th, flex, 1, LEG_W);
    else { const k = piece(g, "thigh" + fs(sd), x, y, th, 0, 1, LEG_W); piece(g, "shin" + fs(sd), k[0], k[1], th + flex, 0, 1, LEG_W); piece(g, "thigh" + fs(sd), x, y, th, 0, 1, LEG_W); }   // 허벅지를 위에 한 번 더: 둥근 무릎이 종아리 접힌 단 위로
    if (sd === "F" && FAR_DIM < 1) g.restore();
  }
  function arm(g, sd, x, y, ua, flex) {
    if (sd === "F" && FAR_DIM < 1) { g.save(); g.filter = "brightness(" + FAR_DIM + ")"; }
    const o = pick(flex, BEND_MAX[1], [{ k: "arm45", f: flexOf(S.arm45, "sh", "el", "end") }, { k: "arm90", f: flexOf(S.arm90, "sh", "el", "end") }]);
    if (o) bent(g, o.k, "sh", "el", "end", x, y, ua, flex, ARM_LEN, ARM_W);
    else { const e = piece(g, "uarm" + fs(sd), x, y, ua, 0, ARM_LEN, ARM_W); piece(g, "farm" + fs(sd), e[0], e[1], ua + flex, 0, ARM_LEN, ARM_W); piece(g, "uarm" + fs(sd), x, y, ua, 0, ARM_LEN, ARM_W); }
    if (sd === "F" && FAR_DIM < 1) g.restore();
  }

  /* 12-11 자세 = 원래 프레임(프롤로그 주인공 그림) 그대로: 프레임마다 원래 그림과 조각을 겹쳐 픽셀 차이가 가장 작아지는 관절 각도를 찾아 둔 값(사용자 피드백: 원래랑 맞는 게 없음)
     th·k=허벅지 각도·무릎 굽힘, ua·e=윗팔 각도·팔꿈치 굽힘, bob=몸 위아래(시트 px), lean=몸 기울기, dx=좌우 이동, zs=몸 크기, rot=몸 전체 기울기, swH=검 쥔 손(N 앞·F 뒤), sw=검 각도
     원래처럼 서기·걷기·점프 땐 검을 들지 않고, 공격·스킬·맞음·쓰러짐 때만 듦 */
  const KEY = {m:{idle:{zs:0.94,ll:1.16,al:1.14,dx:-27,bob:10.5,lean:-8.2,head:11.3,thN:9,kN:1,thF:-1,kF:0,uaN:16.5,eN:-9,uaF:72,eF:-28.5},walk:[{zs:1.01,ll:1.08,al:1.14,dx:-26.2,bob:40.5,lean:0.8,head:0,thN:-30,kN:6,thF:36,kF:0,uaN:19.5,eN:-2,uaF:91.5,eF:-33.5},{ll:1.02,al:1.06,dx:-30.7,bob:0,lean:3,head:-1.5,thN:-14,kN:23,thF:4,kF:31,uaN:4.5,eN:6.5,uaF:84,eF:-36},{ll:1.02,al:1.06,dx:-29.2,bob:21,lean:5.3,head:-2.9,thN:19,kN:19,thF:-19,kF:0,uaN:22.5,eN:-8,uaF:16.5,eF:-5},{al:1.1,dx:-3,bob:-16.5,lean:0,head:-0.7,thN:16,kN:2,thF:0,kF:17,uaN:24,eN:7,uaF:49.5,eF:-12.5}],jump_up:{al:1.17,dx:-39.7,bob:87,lean:0.8,head:3,thN:-61,kN:92,thF:-2,kF:65,uaN:75,eN:-76,uaF:-70,eF:-31},jump_down:{zs:0.88,ll:1.12,al:1.24,dx:-39.7,bob:6,lean:9,head:-3,thN:-23,kN:0,thF:-11,kF:54,uaN:22.5,eN:-1.5,uaF:36.5,eF:-11.5},attack1:{zs:1.11,ll:0.97,al:1.11,dx:11.3,bob:36,lean:18,head:10.6,thN:26,kN:16,thF:-41,kF:54,uaN:-60,eN:-11.5,uaF:100.5,eF:-36.5,sw:52,swH:"F"},attack2:{zs:1.01,ll:1.08,al:1.06,dx:-39.7,bob:33,lean:12,head:10.6,thN:22,kN:27,thF:-35,kF:5,uaN:-106.5,eN:8.5,uaF:-108,eF:4,sw:68,swH:"F"},strike:{zs:1.03,ll:1.05,al:1.3,dx:-28.5,bob:36,lean:3.8,head:7.5,thN:28,kN:15,thF:-43,kF:30,uaN:185,eN:9.5,uaF:189.5,eF:-11.5,sw:26,swH:"F"},spin:{zs:1.09,ll:0.99,al:0.84,dx:-39.7,bob:-3,lean:10.5,head:15.8,thN:-13,kN:2,thF:-14,kF:58,uaN:75,eN:-8.5,uaF:-78,eF:-6.5,sw:86,swH:"F"},hurt:{zs:1.04,ll:1.17,al:0.97,dx:4.5,bob:52.5,lean:-42.7,head:12.8,thN:-10,kN:54,thF:-30,kF:56,uaN:80,eN:-20,uaF:177,eF:6,sw:14,swH:"N"},down:{zs:0.97,ll:0.96,al:0.97,dx:-121.5,bob:199.5,lean:31.5,head:39.8,thN:13,kN:1,thF:9,kF:20,uaN:-44,eN:-111,uaF:51.5,eF:-15,sw:44,rot:60.5,swH:"F"}},f:{idle:{ll:0.99,al:1.29,dx:-15.7,bob:6,lean:-12,head:15.1,thN:12,kN:1,thF:0,kF:0,uaN:15,eN:-14,uaF:16.5,eF:1},walk:[{zs:0.94,ll:1.21,al:1.19,dx:-39.7,bob:46.5,lean:3.8,head:-4.4,thN:-26,kN:0,thF:28,kF:4,uaN:27,eN:-3.5,uaF:33,eF:-14},{al:0.99,dx:-26.9,bob:1.5,lean:-4.5,head:3.8,thN:0,kN:1,thF:15,kF:6,uaN:24,eN:-0.5,uaF:46.5,eF:-18.5},{ll:1.08,al:1.01,dx:-29.2,bob:60,lean:0,head:0,thN:-32,kN:2,thF:37,kF:0,uaN:22.5,eN:1,uaF:-1.5,eF:10},{ll:0.99,dx:-38.2,bob:0,lean:1.5,head:-3.7,thN:-12,kN:18,thF:2,kF:50,uaN:24,eN:2.5,uaF:-1.5,eF:10}],jump_up:{ll:0.99,al:0.97,dx:-39.5,bob:85,lean:-2.2,head:6.1,thN:-35,kN:92,thF:-40,kF:107,uaN:59.5,eN:-41,uaF:-69.5,eF:-39.5},jump_down:{ll:0.99,al:1.01,dx:-39.5,bob:45,lean:0,head:10.5,thN:-18,kN:60,thF:-4,kF:46,uaN:22,eN:-29,uaF:-38,eF:-23},attack1:{zs:1.03,ll:1.08,al:1.3,dx:16.6,bob:63,lean:15,head:16.5,thN:26,kN:15,thF:-44,kF:58,uaN:-64.5,eN:-5.5,uaF:112.5,eF:-60.5,sw:60,swH:"F"},attack2:{zs:1.04,ll:1.08,al:0.91,dx:-39.7,bob:76.5,lean:5.3,head:18.8,thN:27,kN:18,thF:-39,kF:12,uaN:60,eN:-21.5,uaF:-88.5,eF:-8.5,sw:68,swH:"F"},strike:{zs:1.03,ll:1.08,al:1.25,dx:-39.7,bob:67.5,lean:1.5,head:39.8,thN:27,kN:13,thF:-45,kF:32,uaN:195.5,eN:-1,uaF:137,eF:2,sw:16,swH:"N"},spin:{zs:1.01,al:0.88,dx:-39,bob:-1.5,lean:1.5,head:21,thN:-11,kN:5,thF:-14,kF:61,uaN:99,eN:-19,uaF:-78,eF:7,sw:80,swH:"F"},hurt:{zs:1.04,ll:1.16,al:1.02,dx:-17.2,bob:67.5,lean:-42.7,head:17.3,thN:-15,kN:59,thF:-39,kF:62,uaN:81.5,eN:-20,uaF:147,eF:-21,sw:10,swH:"N"},down:{zs:0.98,ll:0.93,al:0.96,dx:-132,bob:198,lean:30.8,head:39.8,thN:8,kN:1,thF:0,kF:26,uaN:50.5,eN:-45,uaF:32,eF:-3,sw:46,rot:65,swH:"F"}}};
  let K = KEY.m;
  const lerpQ = (a, b, k) => { const o = {}; for (const n of new Set(Object.keys(a).concat(Object.keys(b)))) { const x = a[n], y = b[n]; o[n] = typeof x === "number" && typeof y === "number" ? x + (y - x) * k : (k < 0.5 ? (x !== undefined ? x : y) : (y !== undefined ? y : x)); } return o; };
  // 걷기: 원래 4프레임 사이를 이어서 그림(원래는 4장이 뚝뚝 바뀜). u=프레임 위치(0~4)
  const walkAt = (u) => { const W = K.walk, i = Math.floor(((u % 4) + 4) % 4), f = (((u % 4) + 4) % 4) - i; return lerpQ(W[i], W[(i + 1) % 4], f); };
  function pose(st, ph, t, vy) {
    if (st === "walk") return walkAt(ph);
    if (st === "run") return Object.assign(walkAt(ph), { lean: K.walk[0].lean + 5 });
    if (st === "jump") return lerpQ(K.jump_up, K.jump_down, Math.max(0, Math.min(1, (vy + 150) / 300)));   // 오를 때→내릴 때 자세로 부드럽게
    const b = Math.sin(t * 2.2);
    return Object.assign({}, K.idle, { bob: K.idle.bob + b * 1.2, head: K.idle.head + b * 0.6 });
  }
  const ez = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * ez(k);
  // 구간 보간: keys=[[시점, 값], ...]
  const seq = (keys, k) => { for (let i = 1; i < keys.length; i++) if (k <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (k - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };
  function oldSkill(st, k) {   // 원래 그림이 없는 스킬(버스트·돌진 베기)은 예전 자세
    if (st === "focus") {   // 버스트: 검을 세워 들고 숨 고르기
      const b = Math.sin(k * Math.PI);
      return { bob: 6 + b * 8, head: 6 * b, lean: 4 * b, thN: -6, kN: 12 + b * 10, thF: 6, kF: 10 + b * 8, uaN: -30, eN: -100, uaF: -10, eF: -90, sw: 40 };
    }
    if (st === "rush") {   // 12-11 돌진 베기: 낮게 몸을 던지며 뒤로 끈 검을 앞으로 그어 냄
      return { bob: seq([[0, 6], [0.4, 22], [1, 16]], k), head: 4, lean: seq([[0, 6], [0.4, 18], [1, 10]], k), thN: -55, kN: 40, thF: 45, kF: 25,
        uaN: seq([[0, 70], [0.35, 85], [0.7, 280], [1, 290]], k), eN: seq([[0, -10], [0.7, -5], [1, -15]], k), uaF: seq([[0, -30], [0.7, 40], [1, 30]], k), eF: -50, sw: 0 };
    }
    return null;
  }
  function combatPose(st, k) {
    if (st === "attack") return lerpQ(K.attack1, K.attack2, ez((k - 0.42) / 0.16));   // 원래처럼 앞 절반은 1번, 뒤 절반은 2번 그림(사이만 이어 줌)
    if (st === "strike" || st === "spin" || st === "hurt") return K[st];
    if (st === "down") return lerpQ(K.hurt, K.down, ez(k));
    const o = oldSkill(st, k); return o ? Object.assign({ dx: K.idle.dx, swH: "N" }, o) : null;
  }
  // 방패 세우기(guard): 이동 자세 위에 팔만 덮어씀 → 검을 앞에 세워 막는 자세
  const GUARD_ARMS = { uaN: -55, eN: -95, uaF: -40, eF: -100, sw: 60, swH: "N" };

  /* 검: 시트 assets/rig/swords.webp. [x, y, w, h, 손잡이 y] (손잡이 x=상자 가운데) */
  const SW = [[117, 95, 133, 563, 545], [394, 58, 178, 616, 545], [703, 49, 183, 629, 560], [1008, 49, 168, 629, 548], [1298, 49, 158, 629, 555], [1592, 7, 198, 675, 565], [1910, 48, 174, 629, 552]];
  const SWORD_OF = { sword_a: 0, sword_obsidian: 1, sword_dawn: 2, sword_wind: 3, sword_star: 4, sword_origin: 5 };
  const SW_SC = 0.56, SW_LEN = 1.28;   // 12-11 검이 짧다는 피드백: 크기 0.5→0.56, 길이 방향만 1.28배 더 늘림(칼날이 길어 보이게)
  const dirv = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))];
  // 주먹 위치: 곧은 조각·굽힌 조각 모두 어깨→주먹 선을 맞추므로 같은 식
  function fistOf(x, y, ua, flex) {
    const o = pick(flex, BEND_MAX[1], [{ k: "arm45", f: flexOf(S.arm45, "sh", "el", "end") }, { k: "arm90", f: flexOf(S.arm90, "sh", "el", "end") }]);
    const L1 = o ? len(S[o.k].sh, S[o.k].el) * psL(o.k) : len(S.uarmN.pv, S.uarmN.tp) * psL("uarmN"), L2 = o ? len(S[o.k].el, S[o.k].end) * psL(o.k) : len(S.farmN.pv, S.farmN.tp) * psL("farmN");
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
    return len(S.thighN.pv, S.thighN.tp) * psL("thighN") + (S.shinN.r[1] + S.shinN.r[3] - S.shinN.pv[1]) * psL("shinN") + (T.hipN[1] - T.neck[1]) * psL("torso") + (H.pv[1] - H.r[1]) * HEAD_SC * psL("head");
  }
  function drawBody(g, q, si) { QL = q.ll || 1; QA = q.al || 1; try { drawBody0(g, q, si); } finally { QL = 1; QA = 1; } }
  function drawBody0(g, q, si) {
    const T = S.torso, thighL = len(S.thighN.pv, S.thighN.tp) * psL("thighN"), shinL = (S.shinN.r[1] + S.shinN.r[3] - S.shinN.pv[1]) * psL("shinN"), tw = psW("torso"), th = psL("torso");
    const hip = [q.dx || 0, -(thighL + shinL) + q.bob];   // dx: 몸 전체 좌우 이동(원래 프레임 맞추기)
    const tx = (p) => [hip[0] + (p[0] - T.hipN[0]) * tw, hip[1] + (p[1] - T.hipN[1]) * th];
    const lean = (f) => { g.save(); g.translate(hip[0], hip[1]); g.rotate(rad(q.lean)); g.translate(-hip[0], -hip[1]); f(); g.restore(); };
    lean(() => { const s = tx(T.shF); if (q.swH === "F") sword(g, si, s[0], s[1], q.uaF, q.eF, q.sw || 0); arm(g, "F", s[0], s[1], q.uaF, q.eF); });   // swH: 검 쥔 손(N 앞·F 뒤·없음=안 그림)
    const hF = tx(T.hipF); leg(g, "F", hF[0], hF[1], q.thF, q.kF);
    leg(g, "N", hip[0], hip[1], q.thN, q.kN);
    lean(() => {
      const n = tx(T.neck); const nd = NECK_D[S === SF ? "f" : "m"]; piece(g, "head", n[0] + nd[0], n[1] + nd[1], q.head, HEAD_SC);   // 12-11 머리를 몸통 뒤에: 머리 조각 밑단(옷깃)이 몸통 옷깃 위로 일자로 잘려 보였음(사용자 피드백) → 몸통 옷깃이 목 밑단을 덮게
      const ti = imgOf("torso"), r = ti === IMG ? T.r : [T.r[0] - 18, T.r[1] - 8, T.r[2] + 42, T.r[3] + 12]; g.save(); g.translate(hip[0], hip[1]); g.scale(TORSO_W * tw, th); g.drawImage(ti, r[0], r[1], r[2], r[3], r[0] - T.hipN[0], r[1] - T.hipN[1], r[2], r[3]); g.restore();   // 옷 시트는 흉갑이 앞으로 조금 더 나와서 여유를 둠
      const s = tx(T.shN); if (q.swH === "N") sword(g, si, s[0], s[1], q.uaN, q.eN, q.sw || 0);
      arm(g, "N", s[0], s[1], q.uaN, q.eN);
    });
  }

  /* 3단계(12-11): 입은 상의·하의·신발 색을 조각 시트에 입힘. 색은 기존 주인공과 같은 장비 look {h,s,v}(AU.Tint.eqLook).
     조각 시트엔 부위 마스크가 없어서 '조각 상자 + 색'으로 가름: 몸통의 청록(조끼), 허벅지 전체·종아리 윗부분의 갈색(바지), 종아리 아랫부분의 갈색(장화).
     흰 셔츠·붕대·피부·머리는 색이 달라 그대로 둠. 시트당 장비 조합마다 한 번만 칠해 둠 */
  const CUT = { shinN: 0.36, shinF: 0.36, leg90: 0.37, leg45: 0.43 };   // 이 높이(조각 위에서부터 비율)까지가 바지, 아래는 장화. 새 시트 종아리: 바지단 0~27%, 맨살 띠 29~40%, 장화 41%~ (남녀 같음)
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
          if (torso) { if (h >= 125 && h <= 250 && s > 0.06 && v > 0.1) sel.vest.push(i); else if (y > r[1] + r[3] * 0.85 && h <= 34 && s >= 0.3 && v < 0.5) sel.pants.push(i); continue; }   // 조끼 자락 아래로 보이는 바지(벨트보다 아래)
          if (h > 50 || s < 0.25) continue;   // 갈색만(붕대·피부는 채도가 낮거나 색이 달라 빠짐)
          if (v > 0.78 && s < 0.5) continue;   // 바지단과 장화 사이 맨살 띠(밝고 채도 낮음)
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
    sheetOf(gd) { return gd === "f" ? SF : SM; },
    partScale(o) { if (o) { PS = o; devPS = true; } return PS; },   /* 개발용 */
    neck(gd, dx, dy) { if (dx != null) NECK_D[gd] = [dx, dy]; return NECK_D; },   /* 개발용 */
    bendMax(l, a) { if (l != null) BEND_MAX = [l, a]; return BEND_MAX; },   /* 개발용: 새 조각 시트 시험 */
    bodyW(leg, torso) { if (leg) LEG_W = leg; if (torso) TORSO_W = torso; return [LEG_W, TORSO_W]; },   /* 개발용 */   /* 개발용: 팔 길이 맞춰 보기 */
    on() { if (this._on == null) { let u = false; try { u = new URLSearchParams(location.search).get("rig") === "1"; } catch (e) { /* 무시 */ } this._on = u || !!(AU.CONFIG && AU.CONFIG.rigHero); } return this._on; },
    drawPose(ctx, x, y, dir, q, si, gd) {   /* 개발용: 주어진 자세 그대로 그림(원래 프레임 맞추기) */
      S = gd === "f" ? SF : SM; IMG = AU.Img.get(gd === "f" ? "rig_f_body" : "rig_m_body"); if (!devPS) PS = gd === "f" ? PS_F : PS_M;
      const sc = STAND_H / bodyH() * (q.zs || 1); ctx.save(); ctx.translate(x, y); ctx.scale(dir * sc, sc); if (q.rot) ctx.rotate(rad(q.rot)); drawBody(ctx, q, si); ctx.restore();
    },
    poseOf(st, ph, t) { return pose(st, ph, t); }, combatOf(st, k, alt) { return combatPose(st, k, alt); },
    ready(gender) { return AU.Img.has(gender === "f" ? "rig_f_body" : "rig_m_body"); },
    /* 필드 주인공 그리기(서기·걷기·이동기·점프). 그릴 수 없으면 false → 기존 그림 */
    draw(ctx, p, moving, time) {
      const gd = AU.Profile.gender() === "f" ? "f" : "m"; if (!this.ready(gd)) return false;
      S = gd === "f" ? SF : SM; IMG = AU.Img.get(gd === "f" ? "rig_f_body" : "rig_m_body"); if (!devPS) PS = gd === "f" ? PS_F : PS_M;
      if (!(AU.CONFIG && AU.CONFIG.rigTint === false)) IMG = tinted(gd, IMG, S);   // 3단계: 장비 색
      setSheets(gd, (AU.G && AU.G.S && AU.G.S.equip) || {});   // 12-11 옷 디자인 시트
      let st = "idle";
      K = KEY[gd]; if (p.dashT > 0) st = "run"; else if (!p.onGround) st = "jump"; else if (moving) st = "walk";
      const ph = (st === "run" ? time * 14 : (p.anim || 0) * 1.1);   // 걷기 프레임 위치: 원래는 1초에 9장, 걷는 속도에선 anim이 1초에 약 8.2 늘어남 → ×1.1
      let q = pose(st, ph, time, p.vy || 0), dir = p.dir < 0 ? -1 : 1;
      // 2단계 전투: 쓰러짐 > 맞음 > 스킬 > 기본 공격 순
      if (p.dead) { if (p._rigDeadAt == null) p._rigDeadAt = time; } else p._rigDeadAt = null;

      const sk = p.sk && p.sk.id; let cq = null;
      if (p.dead) cq = combatPose("down", Math.min(1, (time - p._rigDeadAt) / 0.8));
      else if (p.flash > 0) cq = combatPose("hurt", 0);
      else if (sk === "strike" || sk === "spin" || sk === "focus" || sk === "rush") cq = combatPose(sk, p.sk.t / p.sk.dur);   // 원래처럼 크로스도 뒤집지 않음
      else if (p.atkT > 0) cq = combatPose("attack", 1 - p.atkT / 0.22);
      if (cq) q = cq; else if (p.guardT > 0 || sk === "guard") q = Object.assign({}, q, GUARD_ARMS);
      const w = AU.G && AU.G.S && AU.G.S.equip && AU.G.S.equip.weapon, si = w != null && SWORD_OF[w] != null ? SWORD_OF[w] : (w ? 0 : null);   // 그림 없는 새 검은 견습용 검 모양
      const sc = STAND_H / bodyH() * (q.zs || 1);   // zs: 원래 전투 그림은 몸이 조금 더 크게 그려져 있어 그 크기에 맞춤
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(dir * sc, sc); if (q.rot) ctx.rotate(rad(q.rot));   // rot: 몸 전체 기울기(쓰러짐)
      drawBody(ctx, q, si); ctx.restore();
      return true;
    }
  };
})();
