/* 몬스터 공격 방식 모음: 실제 짐승·사람의 몸에 맞는 공격을 만들어 두고, 몬스터마다 두세 가지씩 나눠 줍니다.
   몬스터 정의에 attacks: [[공격 이름, 뽑힐 비중, { 바꿀 값 }], ...] 이 있으면 이 파일이 싸움을 맡고, 없으면 world.js의 예전 방식(돌진·내려치기·충격파)을 그대로 씁니다.
   흐름: 다가감(chase) → 준비(windup, 0.5초 이상. 자세와 "!"로 알림) → 공격(strike, 몸이 달려 나가는 공격은 lunge) → 빈틈(recover) → 쉬는 시간(cd)

   값의 뜻(거리는 몬스터 가운데에서 잰 px, atkScale로 몸집에 맞춰 커짐)
     use 공격을 시작하는 거리 / minD·maxD 이 거리 안에서만 고름 / wt 준비 시간 / lock 준비 시간 중 방향을 정하는 때(0~1, 그 뒤로는 돌아보지 않아 뒤로 돌아가면 안 맞음)
     act 공격 시간 / rec 빈틈 / cyc 공격 한 번의 전체 길이(남는 시간은 cd) / mult 공격력 배수
     hits [[시작, 끝, 배수]] 실제로 맞는 순간 / reach 닿는 끝 / dead 이보다 붙으면 안 맞음 / back 등 뒤로 닿는 거리 / jump 발이 바닥에서 이만큼 뜨면 안 맞음(0이면 점프로 못 피함)
     step 공격하며 앞으로 나아가는 거리(음수면 물러남) */
window.AU = window.AU || {};
(function () {
  const C = AU.CONFIG, GROUND = C.GROUND, A = AU.Attacks = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sign = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0), ease = (k) => k * k * (3 - 2 * k), HALF = C.player.halfW;
  const play = (n) => { try { if (AU.Sfx) AU.Sfx.play(n); } catch (e) { /* 소리 실패는 무시 */ } };

  /* ---------- 공격 종류 ----------
     answer = 피하는 법(시험과 설명용): back 물러서기 · jump 뛰어넘기 · past 뒤로 지나가기 · close 붙기 */
  A.KINDS = {
    // 물기: 고개를 들었다가 목만 뻗어 짧고 빠르게. 낮으므로 뛰어도 피함
    bite: { answer: "back", wt: 0.55, act: 0.2, hits: [[0.03, 0.16]], reach: 98, jump: 55, use: 84, step: 14, rec: 0.4, fx: "fang", pose: "bite" },
    // 길게 물기: 몸을 더 오래 웅크렸다가 앞으로 쭉 뻗음
    longbite: { answer: "jump", wt: 0.85, act: 0.28, hits: [[0.04, 0.24]], reach: 104, jump: 50, use: 135, step: 62, rec: 0.7, fx: "fang", pose: "bite" },
    // 잇달아 물기: 한 발씩 다가서며 세 번
    nibble: { answer: "back", wt: 0.6, act: 0.75, hits: [[0.03, 0.14], [0.29, 0.4, 0.8], [0.55, 0.68, 0.8]], reach: 78, jump: 50, use: 80, step: 66, rec: 0.65, fx: "fang", pose: "nibble" },
    // 집게 내려찍기: 큰 집게를 번쩍 들었다가 바로 앞을 찍음. 등 뒤에는 닿지 않음
    claw: { answer: "past", wt: 0.8, lock: 0.22, back: 0, act: 0.26, hits: [[0.05, 0.2, 1.1]], reach: 104, use: 128, step: 44, rec: 0.75, fx: "claw", pose: "claw" },
    // 집게로 두 번 집기: 앞으로 나오며 두 번
    snap: { answer: "back", wt: 0.6, act: 0.62, hits: [[0.05, 0.18, 0.8], [0.42, 0.56, 0.8]], reach: 98, use: 112, step: 54, rec: 0.6, fx: "claw", pose: "snap" },
    // 돌진: 정한 쪽으로 곧장 달림. 뛰어넘을 수 있음. speed는 걷는 속도의 배수
    charge: { answer: "jump", move: "run", wt: 0.6, lock: 0.8, speed: 3.1, dur: 0.5, jump: 45, use: 118, rec: 0.35, fx: "bash" },
    // 물러났다가 돌진: 뒤로 훌쩍 뛴 다음 달려듦
    backcharge: { answer: "jump", move: "run", wt: 0.8, lock: 0.9, hop: 70, speed: 3.5, dur: 0.62, jump: 45, use: 95, rec: 0.55, fx: "bash" },
    // 지나쳤다가 되돌아 돌진
    turncharge: { answer: "jump", move: "run", wt: 0.6, lock: 0.8, speed: 3.1, dur: 0.74, again: 1, againWt: 0.5, jump: 45, use: 118, rec: 0.6, fx: "bash" },
    // 엄니 쳐올리기: 고개를 숙였다가 위로 걷어 올림. 짧지만 뛰면 오히려 맞음
    toss: { answer: "back", wt: 0.6, act: 0.28, hits: [[0.05, 0.2]], reach: 112, use: 88, step: 18, rec: 0.6, fx: "bash", pose: "toss", up: 330 },
    // 덮치기: 높이 뛰어올라 주인공이 서 있던 자리에 내려앉음. 떠 있는 동안 밑으로 지나갈 수 있음
    pounce: { answer: "past", move: "leap", wt: 0.75, lock: 0.9, hop: 55, dur: 0.6, high: 105, land: 62, use: 210, far: 230, rec: 0.6, fx: "claw" },
    // 휘두르기: 무기를 머리 위로 들었다가 앞을 크게 훑음. 뛰어서는 못 피함
    swing: { answer: "back", wt: 0.65, lock: 0.45, act: 0.3, hits: [[0.06, 0.22]], reach: 122, use: 100, step: 16, rec: 0.55, fx: "blade", pose: "swing", arc: 1 },
    // 두 번 휘두르기: 내려친 무기를 되돌려 한 번 더. 두 번째가 조금 늦게 옴
    swing2: { answer: "back", wt: 0.7, lock: 0.45, act: 0.95, hits: [[0.06, 0.2], [0.68, 0.84, 0.9]], reach: 118, use: 98, step: 58, rec: 0.8, fx: "blade", pose: "swing2", arc: 1 },
    // 찌르기: 긴 창을 곧게 뻗음. 멀리 닿지만 창날보다 안쪽으로 붙으면 안 맞음
    thrust: { answer: "close", wt: 0.65, lock: 0.5, act: 0.32, hits: [[0.05, 0.24]], reach: 158, dead: 66, jump: 78, use: 138, minD: 70, step: 10, rec: 0.65, fx: "bash", pose: "thrust", streak: 1 },
    // 자루로 밀치기: 붙은 상대를 짧게 밀어냄. 약하지만 멀리 밀림
    shove: { answer: "back", wt: 0.5, act: 0.22, hits: [[0.03, 0.16, 0.6]], reach: 88, use: 74, maxD: 92, step: 10, rec: 0.6, fx: "bash", pose: "shove", push: 420 },
    // 달려들어 찌르기: 한 걸음 크게 내디디며 찌름
    dashstab: { answer: "back", wt: 0.7, lock: 0.7, act: 0.34, hits: [[0.05, 0.28]], reach: 108, jump: 80, use: 165, minD: 80, step: 96, rec: 0.75, fx: "bash", pose: "thrust", streak: 1 },
    // 짧게 두 번 찌르기
    jab2: { answer: "back", wt: 0.55, act: 0.6, hits: [[0.04, 0.16, 0.7], [0.38, 0.52, 0.7]], reach: 112, use: 92, step: 26, rec: 0.55, fx: "bash", pose: "jab2", streak: 1 },
    // 꼬리 찌르기(전갈): 머리 위로 넘긴 꼬리를 앞에 내리꽂음. 바로 앞은 비어 있음
    sting: { answer: "close", wt: 0.75, lock: 0.5, act: 0.32, hits: [[0.07, 0.22, 1.1]], reach: 168, dead: 70, use: 145, minD: 60, step: 6, rec: 0.75, fx: "fang", pose: "sting", arc: 1 },
    // 바닥 치기: 앞쪽 땅에서 결정이 차례로 솟음. 뛰어넘음. n 개수, gap 간격, every 솟는 간격(초), both면 양쪽
    quake: { answer: "jump", wt: 0.8, lock: 0.4, act: 0.35, at: 0.08, rec: 0.75, use: 210, shoot: "spikes", n: 4, gap: 58, every: 0.13, from: 70, pose: "swing", mult: 0.9, spikeH: 44, spikeJump: 30 },
    // 던지기: 짧은 칼(쿠나이)을 가슴 높이로 곧게. n개를 every초마다
    kunai: { answer: "jump", wt: 0.6, lock: 0.85, act: 0.3, at: 0.05, rec: 0.5, use: 340, minD: 130, shoot: "blades", n: 1, every: 0.16, speed: 400, range: 560, hgt: 46, mult: 0.75, pose: "throw" },
    // 포물선 던지기: 주인공이 가던 쪽으로 조금 앞서 던져, 떨어진 자리에 잠시 독 웅덩이가 남음
    lob: { answer: "back", wt: 0.75, lock: 0.9, act: 0.3, at: 0.05, rec: 0.6, use: 420, minD: 0, shoot: "flask", fly: 0.8, burst: 52, pool: 1.6, poolW: 48, mult: 0.8, poolMult: 0.4, pose: "throw" },
    // 굴려 던지기: 바닥을 따라 곧장 굴러옴(예전 약병 던지기)
    roll: { answer: "jump", wt: 0.7, lock: 0.3, act: 0.4, at: 0, rec: 0.3, use: 460, minD: 60, shoot: "roll", pose: "rollout" },
    // 불러내기(예전 소환)
    summon: { answer: "", wt: 0.9, lock: 1, act: 0.4, at: 0, rec: 0.2, use: 460, shoot: "summon", pose: "cast" },

    /* ---- 보스용(다른 보스에도 나눠 쓸 수 있음) ---- */
    // 약 뿌리며 물러나기: 붙은 상대에게 약을 확 뿌리고 뒤로 빠짐
    spray: { answer: "back", wt: 0.55, lock: 0.8, act: 0.45, hits: [[0.05, 0.3, 0.7]], reach: 135, maxD: 135, use: 130, step: -150, rec: 0.5, fx: "bash", pose: "cast", cloud: 1 },
    // 약병 세 개 한꺼번에: 주인공이 있던 자리와 그 양옆에 떨어짐. 병과 병 사이가 비어 있음
    volley: { answer: "back", wt: 0.95, lock: 0.9, act: 0.4, at: 0.05, rec: 0.7, use: 460, shoot: "volley", n: 3, gap: 150, fly: 0.95, burst: 48, pool: 2.4, poolW: 46, mult: 0.8, poolMult: 0.4, pose: "throw" },
    // 큰 팔 후려치기: 아주 멀리까지 닿지만 등 뒤는 비어 있음
    sweep: { answer: "past", wt: 1, lock: 0.22, act: 0.34, hits: [[0.06, 0.26]], back: 0, reach: 200, use: 165, step: 10, rec: 0.85, fx: "blade", pose: "heavy", arc: 1, push: 420 },
    // 뛰어올라 내려찍기: 내려앉은 자리 양옆으로 결정이 솟음
    leapslam: { answer: "past", move: "leap", wt: 0.85, lock: 0.9, dur: 0.8, high: 190, land: 92, use: 420, far: 420, rec: 0.9, fx: "bash", shoot: "spikes", both: 1, n: 3, gap: 62, every: 0.12, from: 118, spikeH: 50, spikeJump: 30, spikeMult: 0.8 },
    // 벽까지 돌진: 멈추지 않고 달리다 벽에 부딪혀 crash초 동안 비틀거림(때릴 기회)
    rush: { answer: "jump", move: "run", wt: 1, lock: 0.85, hop: 130, speed: 4.3, dur: 6, jump: 58, use: 460, room: 240, crash: 1.9, rec: 0.9, fx: "bash", heavy: 1 },
    // 양 주먹 번갈아 내려치기: 앞으로 나오며 세 번. 끝나면 크게 지침
    rampage: { answer: "past", wt: 0.95, lock: 0.22, act: 1.75, hits: [[0.08, 0.24], [0.78, 0.94, 0.9], [1.48, 1.64, 0.9]], back: 0, reach: 170, use: 170, step: 210, rec: 1.3, fx: "bash", pose: "rampage", arc: 1, tired: 1 },
    // 돌덩이 던지기: 바닥을 뜯어 머리 위로 던짐. 웅덩이는 남지 않음
    boulder: { answer: "back", wt: 0.95, lock: 0.95, act: 0.4, at: 0.05, rec: 0.7, use: 460, minD: 190, shoot: "flask", rock: 1, fly: 0.85, high: 170, burst: 78, mult: 1, pose: "heavy" },
    // 바닥 내려치기: 양옆으로 결정이 멀리까지 차례로 솟음
    stomp: { answer: "jump", wt: 0.9, lock: 0.4, act: 0.4, at: 0.08, rec: 0.9, use: 300, shoot: "spikes", both: 1, n: 6, gap: 62, every: 0.11, from: 92, pose: "heavy", mult: 0.9, spikeH: 54, spikeJump: 30 },
    // 울부짖기: 성났을 때 한 번. 다치지는 않고 밀려나기만 함
    roar: { answer: "", wt: 0.6, lock: 0.5, act: 1, at: 0.05, rec: 0.3, use: 9999, shoot: "roar", pose: "roar" }
  };

  const SCALE = { crystal_boar: 1.3, ash_fox: 1.08 };
  // 그 몬스터가 던지거나 솟게 하는 물건의 그림 이름. 장소별 그림 목록이 몬스터 칸의 글자를 보고 미리 받아 둠(docs/그림_불러오기.md)
  const ITEMS = { lob: ["atk_flask", "atk_splash", "atk_pool"], volley: ["atk_flask", "atk_splash", "atk_pool"], roll: ["atk_flask", "atk_splash"], quake: ["atk_spike"], stomp: ["atk_spike"], leapslam: ["atk_spike"], boulder: ["atk_rock"], kunai: ["atk_kunai"] };
  A.items = function (d) { d.atkArt = [...new Set((d.attacks || []).concat(d.rageAttacks || []).flatMap((r) => ITEMS[r[0]] || []))]; };
  A.apply = function (table) { for (const k in table) { const d = AU.MONSTERS[k]; if (!d) continue; d.attacks = table[k]; if (SCALE[k]) d.atkScale = SCALE[k]; A.items(d); } };

  /* ---------- 1막 몬스터에게 나눠 주기 ----------
     처음 만나는 뱀·여우는 천천히 알리고, 뒤로 갈수록 두 가지를 섞음. 레벨·체력·공격력은 그대로 둠 */
  const TABLE = A.TABLE = {
    snake: [["bite", 7, { wt: 0.65, use: 128, step: 48 }], ["longbite", 3, { wt: 0.95 }]],
    fox: [["charge", 7, { wt: 0.6 }], ["backcharge", 3]],
    rat: [["bite", 6, { reach: 86, use: 74, wt: 0.5, step: 20 }], ["nibble", 4]],
    crab: [["claw", 6], ["snap", 4]],
    wild_boar: [["charge", 7, { wt: 0.8, speed: 3.5, dur: 0.95, jump: 48, use: 185, rec: 1.2, minD: 70, heavy: 1, tired: 1, cyc: 3.9 }], ["toss", 3, { cyc: 2.6 }]],
    merc: [["swing", 6], ["swing2", 4]],
    merc_sentry: [["swing", 6], ["swing2", 4]],
    mutfox: [["charge", 5, { wt: 0.5, use: 125 }], ["turncharge", 3], ["pounce", 3, { high: 90, use: 190 }]],
    wolf: [["bite", 5, { reach: 112, use: 96, step: 22, wt: 0.5, jump: 60 }], ["pounce", 5]],
    hide_guard: [["thrust", 7, { cyc: 2.5, mult: 0.85 }], ["shove", 4]],
    hide_beast: [["bite", 4, { reach: 112, use: 96, step: 22, wt: 0.5, jump: 60 }], ["nibble", 3, { reach: 104, use: 96, jump: 60, step: 90 }], ["pounce", 5]],
    hide_keeper: [["swing", 6, { reach: 136, use: 112 }], ["quake", 4]],
    lab_thrower: [["lob", 6, { cyc: 1.9 }], ["roll", 4, { cyc: 1.9 }]],
    lab_injector: [["dashstab", 6, { mult: 1.15 }], ["jab2", 4, { reach: 124, mult: 1.2 }]],
    lab_summoner: [["summon", 7], ["quake", 5, { n: 4, use: 230, from: 62, pose: "plant", mult: 1 }]],
    hide_mutfox: [["charge", 6, { wt: 0.55 }], ["pounce", 3, { high: 90, use: 190 }]],
    ash_fox: [["charge", 4, { wt: 0.5 }], ["backcharge", 3, { wt: 0.7 }], ["turncharge", 3]],
    dark_boar: [["charge", 6, { wt: 0.75, speed: 3.6, dur: 0.95, jump: 48, use: 185, rec: 1.1, minD: 70, heavy: 1, tired: 1, cyc: 4.4 }], ["toss", 3, { cyc: 3.8 }]],
    crystal_boar: [["charge", 5, { wt: 0.75, speed: 4, dur: 0.95, jump: 50, use: 200, rec: 1.1, minD: 80, heavy: 1, tired: 1, cyc: 3.6 }], ["toss", 3, { wt: 0.75, reach: 98, cyc: 3 }], ["quake", 4, { n: 5, cyc: 3 }]]
  };
  /* 1막 마지막 보스 비렌: 연구원일 때는 멀리서 약병으로 자리를 빼앗고(다가가면 이김), 변한 뒤에는 머리 쓰는 공격이 사라지고 몸으로 덤빔(피하다가 빈틈을 노리면 이김).
     rageAttacks = 체력이 절반 아래일 때. opener = 성나는 순간 한 번 */
  A.VIREN = {
    hide_researcher: { attacks: [["lob", 5, { pool: 2.6, poolW: 54 }], ["roll", 3], ["summon", 2], ["spray", 9]], rageAttacks: [["lob", 3, { pool: 2.6, poolW: 54 }], ["volley", 4], ["roll", 3], ["summon", 2], ["spray", 9]], cyc: 2.7, cycRage: 2.3 },
    hide_viren2: { attacks: [["lob", 5, { pool: 2.8, poolW: 56 }], ["roll", 3], ["volley", 3], ["summon", 2], ["spray", 9]], rageAttacks: [["lob", 3, { pool: 3, poolW: 56 }], ["volley", 5], ["roll", 3], ["summon", 2], ["spray", 9]], cyc: 2.6, cycRage: 2.2, hp: 1800 },
    hide_viren_mut: { attacks: [["sweep", 5], ["leapslam", 4], ["rush", 4]], rageAttacks: [["sweep", 3, { wt: 0.9 }], ["leapslam", 3, { wt: 0.75 }], ["rush", 4, { wt: 0.9 }], ["rampage", 4], ["boulder", 3], ["stomp", 3]], opener: "roar", cyc: 2.8, cycRage: 2.5, arena: [185, 1095], hp: 3800 }
  };
  for (const k in A.VIREN) if (AU.MONSTERS[k]) { Object.assign(AU.MONSTERS[k], A.VIREN[k]); A.items(AU.MONSTERS[k]); }
  // 2막 일반 몬스터: 도적은 멀면 쿠나이를 던지고 붙으면 칼로 벰, 전갈은 꼬리로 찌르고 집게로 집음, 상회 경비는 창
  const BANDIT = (far, near, two) => [["kunai", far], ["swing", near, { reach: 132, use: 112, wt: 0.7 }], ["swing2", two, { reach: 128, use: 108 }]];
  A.ACT2 = {
    d_bandit: BANDIT(4, 5, 2), c_bandit: BANDIT(4, 5, 2), n_bandit: BANDIT(2, 6, 1), g_bandit: BANDIT(3, 4, 4),
    d_scorpion: [["sting", 6], ["snap", 4, { reach: 104, use: 116 }]],
    mine_scorp: [["sting", 5], ["snap", 3, { reach: 104, use: 116 }], ["quake", 3, { n: 3 }]],
    store_guard: [["thrust", 7, { cyc: 2.4, mult: 0.9 }], ["shove", 4]], post_guard: [["thrust", 7, { cyc: 2.4, mult: 0.9 }], ["shove", 4]]
  };
  A.apply(A.ACT2);
  A.apply(TABLE);

  /* ---------- 공격 전용 그림 ----------
     pT1 던지기 직전(물건을 손에 쥠) · pT2 던진 순간(빈손) · pRoll 굴려 보낸 순간 · pUp 엄니를 쳐올린 순간 · pDown 지팡이로 바닥을 찍은 순간. 파일은 assets/monster/이름.webp이고, 없으면 있던 그림을 기울여 씀 */
  A.art0 = function (table) { for (const k in table) { const d = AU.MONSTERS[k]; if (!d) continue; for (const p in table[k]) { const n = table[k][p]; AU.ASSETS["mon_" + n] = { path: "assets/monster/" + n + ".webp", optional: true }; d[p] = "mon_" + n; if (p === "pT1" || p === "pT2") d.tall = true; } } };
  const BOAR = { pUp: "boar_a3" };
  A.art0({ lab_thrower: { pT1: "lab_thrower_t1", pT2: "lab_thrower_t2" }, lab_summoner: { pDown: "lab_summoner_a2" }, wild_boar: BOAR, dark_boar: BOAR, crystal_boar: BOAR });
  // 비렌: 연구원일 때와 변한 뒤. pSwing 큰 팔을 뻗음 · pSmash 두 주먹을 바닥에 · pRun 어깨부터 달려듦 · pStun 머리를 감싸고 비틀거림
  const VR = { pT2: "hide_researcher_t2", pRoll: "hide_researcher_roll" };
  A.art0({ hide_researcher: VR, hide_viren2: VR, hide_viren_mut: { pT1: "viren_mut_t1", pT2: "viren_mut_t2", pSwing: "viren_mut_swing", pSmash: "viren_mut_smash", pRun: "viren_mut_run", pStun: "viren_mut_stun" } });
  const KUNAI = { pT1: "w2_raider_t1", pT2: "w2_raider_t2" }; A.art0({ d_bandit: KUNAI, c_bandit: KUNAI, n_bandit: KUNAI, g_bandit: KUNAI });   // 쿠나이를 손가락 사이에 끼워 겨눔·던진 순간

  /* ---------- 고르기·시작 ---------- */
  const CYC = 2.1;   // 공격 한 번의 기본 길이(초): 예전 돌진과 같은 간격이라 난이도가 크게 흔들리지 않음
  const spec = (m, row) => {
    const [kind, , over] = row, s = Object.assign({ kind, mult: 1, act: 0.3, rec: 0.4, lock: 0.45 }, A.KINDS[kind], over), k = m.d.atkScale || 1;
    if (k !== 1) for (const n of ["reach", "use", "dead", "minD", "maxD", "land"]) if (s[n]) s[n] *= k;
    s.wt = Math.max(0.5, s.wt); return s;
  };
  const summons = (W) => W.monsters.filter((q) => q.alive && q.tag === "sum").length;
  const sumMax = (m) => (m.rage && m.d.summonMaxRage) || m.d.summonMax || 3;
  const roomFor = (W, m) => { const [lo, hi] = bound(W, m); return W.player.x < m.x ? m.x - lo : hi - m.x; };   // 달릴 자리가 남았는가
  const pick = (W, m, dist) => {
    const rage = m.rage = !!(m.d.boss && m.hp <= m.maxHp * 0.5); if (rage && m.d.opener && !m.opened) { m.opened = true; return spec(m, [m.d.opener, 1]); }
    const all = (rage && m.d.rageAttacks) || m.d.attacks;
    let pool = all.map((r) => spec(m, r)).map((s, i) => [s, all[i][1]]).filter(([s]) => (s.kind !== "summon" || summons(W) < sumMax(m)));
    const fit = pool.filter(([s]) => !(s.minD && dist < s.minD) && !(s.maxD && dist > s.maxD) && !(s.room && roomFor(W, m) < s.room)); if (fit.length) pool = fit;
    if (pool.length > 1 && m.lastPat && m.same >= 2) { const o = pool.filter(([s]) => s.kind !== m.lastPat); if (o.length) pool = o; }   // 같은 공격은 두 번까지만 잇달아
    if (!pool.length) return null;
    let r = Math.random() * pool.reduce((a, [, w]) => a + w, 0); for (const [s, w] of pool) if ((r -= w) <= 0) return s;
    return pool[pool.length - 1][0];
  };
  const bad = (s, dist) => (s.minD && dist < s.minD * 0.9) || (s.maxD && dist > s.maxD * 1.1);
  // 다가가는 동안(쉬는 시간이 끝나면 공격을 하나 골라, 그 공격이 닿는 거리까지 감)
  A.chase = function (W, m, dt, dx, dist) {
    const d = m.d;
    if (m.atk) { m.atk = null; m.lift = 0; } if (m.nextOf !== d.attacks) { m.nextOf = d.attacks; m.nextAtk = null; }   // 장면이 싸움을 끊거나 능력치(d)를 바꿔 끼우면 앞의 공격을 버림
    if (m.cd <= 0) { if (!m.nextAtk || bad(m.nextAtk, dist)) { m.nextAtk = pick(W, m, dist); m.nextT = 0; } else if ((m.nextT += dt) > 0.7) { m.nextT = 0; const n = pick(W, m, dist); if (n && n.use > m.nextAtk.use) m.nextAtk = n; } } else m.nextAtk = null;   // 계속 밀려나 못 다가가면 더 멀리 닿는 공격으로 바꿈
    const s = m.nextAtk;
    if (s && dist <= s.use) { W.startAttack(m); return; }
    if (d.kite) { if (dist < d.kite) m.x -= sign(dx) * d.speed * dt; if (d.arena) m.x = clamp(m.x, d.arena[0], d.arena[1]); return; }
    if (dist > (s ? Math.min(s.use, d.w / 2 + 40) : d.w / 2 + 40)) m.x += m.dir * d.speed * dt;
  };
  A.start = function (W, m) {
    const p = W.player, s = m.nextAtk || pick(W, m, Math.abs(p.x - m.x)); m.nextAtk = null; if (!s) { m.cd = 0.5; return; }
    m.same = m.lastPat === s.kind ? (m.same || 0) + 1 : 1; m.lastPat = m.pat = s.kind; m.atk = s; m.wt = Math.max(0.5, s.wt * (m.rage && m.d.rageWt ? m.d.rageWt : 1));
    m.state = "windup"; m.st = 0; m.hitN = 0; m.again = 0; m.lift = 0; m.shot = false; m.dir = sign(p.x - m.x) || m.dir;
  };

  /* ---------- 진행 ---------- */
  const bound = (W, m) => { const a = m.d.arena; return a ? a : m.ledge ? [m.min, m.max] : [m.d.w / 2, W.map.width - m.d.w / 2]; };
  const enter = (m, st) => { m.state = st; m.st = 0; };
  const over = (m) => { const s = m.atk, used = m.wt + (s.move ? s.dur : s.act) + s.rec; m.cd = Math.max(0.45, (s.cyc || (m.d.boss ? (m.rage ? m.d.cycRage || 2.4 : m.d.cyc || 3) : CYC)) - used); enter(m, "chase"); m.atk = null; m.lift = 0; };
  const body = (W, m, s) => { const p = W.player; return Math.abs(p.x - m.x) < m.d.w / 2 + HALF * 0.8 && m.y - p.y < (s.jump || 60) && p.y - m.y < 40; };
  // 앞쪽 공격이 닿았는가. 그림 속 무기 끝(reach)까지만 맞고, 발이 jump보다 높이 떠 있으면 안 맞음
  A.inReach = function (W, m, s) {
    const p = W.player, f = (p.x - m.x) * m.dir, up = m.y - p.y; if (up < -40 || up > (s.jump || 118)) return false;
    return f + HALF * 0.6 > (s.dead ? s.dead : -(s.back == null ? 12 : s.back)) && f - HALF * 0.6 < s.reach;
  };
  const strike = (W, m, s, k) => {
    const p = W.player, hp0 = AU.G.S.hp; W.hurtPlayer(m, s.mult * k); if (AU.G.S.hp >= hp0 || p.dead) return;
    if (s.push) p.vx = m.dir * s.push; if (s.up) p.vy = -s.up;   // 밀치기·쳐올리기
  };
  A.tick = function (W, m, dt) {
    const s = m.atk, p = W.player, d = m.d; m.st += dt;
    if (m.state === "windup") {
      const k = m.st / m.wt; if (k < s.lock) m.dir = sign(p.x - m.x) || m.dir;
      if (s.hop && k > 0.12 && k < 0.5) { const [lo, hi] = bound(W, m); m.x = clamp(m.x - m.dir * s.hop / (0.38 * m.wt) * dt, lo, hi); m.lift = Math.sin((k - 0.12) / 0.38 * Math.PI) * 26; } else if (s.hop) m.lift = 0;
      if (m.st < m.wt) return;
      if (s.move === "leap") { const [lo, hi] = bound(W, m), far = s.far || 230; m.x0 = m.x; m.x1 = clamp(clamp(p.x, m.x - far, m.x + far), lo, hi); m.dir = sign(m.x1 - m.x) || m.dir; }
      enter(m, s.move ? "lunge" : "strike"); m.hitN = 0; m.shot = false; if (s.arc || s.streak || s.cloud) A.trail(W, m, s, 0); if (!s.move || s.move === "leap") play("swing");
    } else if (m.state === "strike") {
      const u = Math.min(1, m.st / s.act); if (s.step) { const [lo, hi] = bound(W, m); m.x = clamp(m.x + m.dir * s.step * dt / s.act * (u < 1 ? 1 : 0), Math.min(lo, m.x), Math.max(hi, m.x)); }
      if (s.shoot && !m.shot && m.st >= s.at) { m.shot = true; SHOOT[s.shoot](W, m, s); }
      const hs = s.hits || []; for (let i = m.hitN; i < hs.length; i++) {   // 순간마다 한 번씩만 맞음
        const h = hs[i]; if (m.st < h[0]) break; if (i > 0 && !(m.trailN >= i)) { m.trailN = i; if (s.arc || s.streak) A.trail(W, m, s, i); play("swing"); }
        if (m.st > h[1] + dt) { m.hitN = i + 1; continue; }
        if (A.inReach(W, m, s)) { m.hitN = i + 1; strike(W, m, s, h[2] || 1); } break;
      }
      if (m.st >= s.act) { m.trailN = 0; enter(m, "recover"); if (s.tired) W.floater(m.x, m.y - d.h - 30, "헉헉…", "#FFE9A8"); }
    } else if (m.state === "lunge") {
      const [lo, hi] = bound(W, m);
      if (s.move === "leap") {
        const u = Math.min(1, m.st / s.dur); m.x = m.x0 + (m.x1 - m.x0) * u; m.lift = Math.sin(u * Math.PI) * s.high;
        if (u >= 1) { m.lift = 0; land(W, m, s); if (s.shoot) SHOOT[s.shoot](W, m, s); enter(m, "recover"); }
        return;
      }
      const nx = m.x + m.dir * d.speed * s.speed * dt, wall = nx < lo || nx > hi; m.x = clamp(nx, lo, hi);
      if (!m.hitN && body(W, m, s)) { m.hitN = 1; strike(W, m, s, m.again ? 0.8 : 1); }
      if (wall && s.crash) { A.crash(W, m, s); return; }
      if (m.st >= s.dur || wall) {
        if (m.again < (s.again || 0)) { m.again++; m.hitN = 0; m.wt = Math.max(0.5, s.againWt || 0.5); m.state = "windup"; m.st = 0; m.dir = sign(p.x - m.x) || m.dir; return; }
        enter(m, "recover"); if (s.tired) W.floater(m.x, m.y - d.h - 30, "헉헉…", "#FFE9A8");
      }
    } else if (m.state === "recover") { m.lift = 0; if (m.st >= (m.stun || s.rec)) { m.stun = 0; over(m); } }
  };
  const land = (W, m, s) => {
    const p = W.player, r = s.land; W.fx.push({ kind: "wave", x: m.x, y: m.y - 4, t: 0, dur: 0.35, r, color: "#E8D9B8" }); play("land");
    if (Math.abs(p.x - m.x) < r + HALF * 0.6 && m.y - p.y < 60 && p.y - m.y < 40) strike(W, m, s, 1);
  };
  A.crash = function (W, m, s) {
    const p = W.player, gap = (p.x - m.x) * m.dir; if (!m.hitN && gap > 0 && gap < 190 && m.y - p.y < (s.jump || 60) && p.y - m.y < 40) { m.hitN = 1; strike(W, m, s, 1); }   // 벽과 보스 사이에 숨어 있으면 부딪히는 충격에 맞음(구석이 늘 안전한 자리가 되지 않게)
    m.stun = s.crash; enter(m, "recover"); W.fx.push({ kind: "sparks", x: m.x + m.dir * m.d.w * 0.5, y: m.y - m.d.h * 0.5, dir: -m.dir, t: 0, dur: 0.5, n: 12, color: "#FFE9A8", spread: 90 }); play("hit_impact"); };

  /* ---------- 던지는 손: 팔을 휘두르다 물건을 놓는 자리(가운데에서 앞으로 x, 바닥에서 위로 y). 물건이 이 자리에서 나감 ---------- */
  const HAND = A.HAND = { lab_thrower: [12, 172], hide_researcher: [52, 180], hide_viren2: [52, 180], hide_viren_mut: [30, 256] };
  const hand = (m) => { const h = HAND[m.type], k = m.d.elite ? 1.3 : 1; return h ? { x: m.x + m.dir * h[0] * k, y: m.y - h[1] * k } : { x: m.x + m.dir * 30, y: m.y - m.d.h * 0.95 }; };
  const FX = () => AU.MFX, rnd = (a, b) => a + Math.random() * (b - a);
  const bits = (W, n, x, y, f) => { const F = FX(); if (F) for (let i = 0; i < n; i++) F.bit(W, x, y, f(i)); };
  // 약병이 깨짐: 유리 조각과 액체가 튀고 옅은 김이 오름
  A.shatter = function (W, x, y, r) {
    const F = FX(), g = AU.Img && AU.Img.has("atk_splash"); play("fragment"); if (!F) return;
    if (g) W.fx.push({ kind: "splash", x, y, t: 0, dur: 0.4, r }); else F.img(W, "death", x, y + 4, { w: r * 2.5, dur: 0.5, base: true, grow: 0.25, tint: "#8E45D6", ta: 0.72 });
    bits(W, 11, x, y - 8, () => ({ vx: rnd(-190, 190), vy: rnd(-330, -120), g: 1050, dur: rnd(0.4, 0.62), size: rnd(2.5, 5.5), shape: "drop", color: Math.random() < 0.6 ? "#8E3FD8" : "#C48BFF" }));
    bits(W, 8, x, y - 8, () => ({ vx: rnd(-230, 230), vy: rnd(-300, -140), g: 1100, dur: rnd(0.45, 0.7), size: rnd(3.5, 6.5), shape: "shard", spin: rnd(-14, 14), color: "rgba(226,240,250,.85)" }));
  };
  // 돌덩이가 부서짐: 흙먼지와 돌 조각, 바닥의 금
  A.smash = function (W, x, y, r) {
    const F = FX(); play("hit_impact"); if (!F) return; F.img(W, "slam", x, y + 5, { w: r * 2.6, dur: 0.5, base: true, grow: 0.15, tint: "#6E6072", ta: 0.72 });
    bits(W, 13, x, y - 12, () => ({ vx: rnd(-240, 240), vy: rnd(-430, -170), g: 1150, dur: rnd(0.5, 0.8), size: rnd(6, 13), shape: "rock", color: Math.random() < 0.75 ? "#665A60" : "#5B3A78" })); bits(W, 7, x, y - 6, (i) => ({ vx: (i - 3) * 45, vy: rnd(-50, -15), dur: 0.6, size: rnd(14, 22), shape: "puff", color: "#A8988E" }));
    F.push(W, { kind: "mcrack", x, y: y - 2, t: 0, dur: 0.8, r: r * 1.1, color: "rgba(34,24,30,.75)", seed: Math.random() * 100 });
  };

  /* ---------- 날리는 공격·바닥에 남는 것: W.projs에 담겨 맵을 나가거나 장면이 시작되면 함께 사라짐 ---------- */
  const near = (p, x, w) => Math.abs(p.x - x) < w + HALF * 0.6;
  const SHOOT = A.SHOOT = {
    blades(W, m, s) { const h = s.hgt * (m.d.atkScale || 1); for (let i = 0; i < s.n; i++) W.projs.push({ own: "blade", x: m.x + m.dir * 34, y: m.y, h, dir: m.dir, vx: m.dir * s.speed, t: -i * s.every, life: s.range / s.speed, owner: m, mult: s.mult }); },
    flask(W, m, s) { const p = W.player, lead = clamp(p.x + p.vx * s.fly * 0.6 - m.x, -430, 430), H = hand(m), x0 = H.x, y0 = H.y; W.projs.push({ own: "flask", x: x0, y: y0, x0, y0, x1: m.x + lead, y1: m.y, dir: m.dir, vx: 0, t: 0, life: s.fly, high: s.high, owner: m, s, mult: s.mult }); },
    volley(W, m, s) { const p = W.player, base = m.x + clamp(p.x - m.x, -430, 430), H = hand(m), x0 = H.x, y0 = H.y; for (let i = 0; i < s.n; i++) W.projs.push({ own: "flask", x: x0, y: y0, x0, y0, x1: clamp(base + (i - (s.n - 1) / 2) * s.gap, 30, W.map.width - 30), y1: m.y, dir: m.dir, vx: 0, t: -i * 0.07, life: s.fly, high: 130 + i * 18, owner: m, s, mult: s.mult }); },
    roar(W, m) { const p = W.player, dx = p.x - m.x; for (let i = 0; i < 3; i++) W.fx.push({ kind: "ring", x: m.x, y: m.y - m.d.h * 0.6, t: -i * 0.16, dur: 0.6, r: 260, color: i % 2 ? "#D9B8FF" : "#8E5BD0" }); W.floater(m.x, m.y - m.d.h - 30, "크아아아!", "#FFB3B3"); play("mon_trial_boss"); if (Math.abs(dx) < 280 && !p.dead) { p.vx = (sign(dx) || -m.dir) * 520; p.vy = -160; p.onGround = false; } },
    roll(W, m) { const pat = m.pat, n = W.projs.length; m.pat = "wave"; W.bossStrike(m); m.pat = pat; if (W.projs[n]) W.projs[n].flask = true; },
    summon(W, m) { const pat = m.pat; m.pat = "summon"; W.bossStrike(m); m.pat = pat; },
    spikes(W, m, s) { for (const dir of s.both ? [1, -1] : [m.dir]) for (let i = 0; i < s.n; i++) W.projs.push({ own: "spike", x: m.x + dir * (s.from + i * s.gap), y: m.y, dir, vx: 0, t: -i * s.every, life: 0.5, owner: m, mult: s.spikeMult || s.mult, h: s.spikeH, jump: s.spikeJump, w: s.gap * 0.42, seed: i }); bits(W, 8, m.x + (s.both ? 0 : m.dir * 50), m.y - 4, (i) => ({ vx: (s.both ? (i - 3.5) * 45 : m.dir * rnd(20, 150)), vy: rnd(-60, -15), dur: 0.5, size: rnd(11, 19), shape: "puff", color: "#A493A8" })); play("hit_impact"); }
  };
  const trailOf = (q) => { const T = q.trail = q.trail || []; T.push([q.x, q.y]); if (T.length > 13) T.shift(); };
  const ribbon = (ctx, T, w, rgb, a) => { if (!T || T.length < 3) return; ctx.save(); const n = T.length; for (let i = 1; i < n; i++) { const k = i / n; ctx.strokeStyle = "rgba(" + rgb + "," + (a * k * k).toFixed(3) + ")"; ctx.lineWidth = Math.max(0.6, w * k); ctx.lineCap = "butt"; ctx.beginPath(); ctx.moveTo(T[i - 1][0], T[i - 1][1]); ctx.lineTo(T[i][0], T[i][1]); ctx.stroke(); } ctx.restore(); };
  A.proj = function (W, q, dt) {
    q.t += dt; if (q.t < 0) return; const p = W.player, ok = !p.dead && !q.done;
    if (q.own === "blade") { let hit = false; q.x += q.vx * dt; if (ok && q.life - q.t > 0.1 && near(p, q.x, 14) && q.y - p.y < q.h && p.y - q.y < 40) { hit = true; W.hurtPlayer(q.owner, q.mult); q.t = q.life; } if (q.x < 0 || q.x > W.map.width) q.t = q.life;
      const left = q.life - q.t; if (!q.done && left < 0.14) { q.h0 = q.h0 || q.h; q.h = Math.max(4, q.h0 * left / 0.14); q.dip = 0.62 * (1 - left / 0.14); } if (hit) q.done = true;
      if (q.t >= q.life && !q.done && q.x > 0 && q.x < W.map.width) { W.projs.push({ own: "stuck", x: q.x, y: q.y, dir: q.dir, vx: 0, t: 0, life: 0.9, owner: q.owner, mult: 0 }); bits(W, 5, q.x, q.y - 3, () => ({ vx: -q.dir * rnd(0, 70), vy: rnd(-110, -40), g: 700, dur: 0.35, size: rnd(2, 4), shape: "rock", color: "#B7A17E" })); play("fragment"); } }
    else if (q.own === "flask") {
      const u = Math.min(1, q.t / q.life); q.x = q.x0 + (q.x1 - q.x0) * u; q.y = q.y0 + (q.y1 - q.y0) * u - Math.sin(u * Math.PI) * (q.high || 120); trailOf(q);
      if ((q.ft = (q.ft || 0) - dt) <= 0 && u < 1) { q.ft = q.s.rock ? 0.05 : 0.06; bits(W, 1, q.x, q.y, () => (q.s.rock ? { vx: rnd(-20, 20), vy: rnd(0, 40), g: 700, dur: 0.45, size: rnd(3, 6), shape: "rock", color: "#6E6066" } : { vx: rnd(-15, 15), vy: rnd(-10, 30), g: 640, dur: 0.4, size: rnd(2, 3.6), shape: "drop", color: "#A45BEB" })); }
      if (u >= 1) { const s = q.s; if (ok && near(p, q.x1, s.burst) && q.y1 - p.y < 70 && p.y - q.y1 < 40) W.hurtPlayer(q.owner, q.mult); q.done = true; A[s.rock ? "smash" : "shatter"](W, q.x1, q.y1, s.burst);
        if (s.pool) W.projs.push({ own: "pool", x: q.x1, y: q.y1, dir: 1, vx: 0, t: 0, life: s.pool, owner: q.owner, mult: s.poolMult, w: s.poolW }); }
    } else if (q.own === "pool") { if (ok && q.t > 0.35 && near(p, q.x, q.w * 0.8) && q.y - p.y < 12 && p.y - q.y < 20) W.hurtPlayer(q.owner, q.mult); }
    else if (q.own === "spike") {
      if (!q.up) { q.up = 1; bits(W, 4, q.x, q.y - 4, () => ({ vx: rnd(-90, 90), vy: rnd(-260, -110), g: 1000, dur: 0.45, size: rnd(3, 6.5), shape: "rock", color: "#5C5058" })); bits(W, 2, q.x, q.y - 4, () => ({ vx: rnd(-40, 40), vy: -25, dur: 0.45, size: rnd(9, 15), shape: "puff", color: "#A493A8" })); }
      if (!q.gone && q.t > 0.32) { q.gone = 1; bits(W, 5, q.x, q.y - q.h * 0.5, () => ({ vx: rnd(-110, 110), vy: rnd(-160, -20), g: 900, dur: 0.45, size: rnd(3, 6), shape: "shard", spin: rnd(-10, 10), color: Math.random() < 0.6 ? "#7A3FB8" : "#2C1B3A" })); }
      if (ok && q.t > 0.1 && q.t < 0.32 && near(p, q.x, q.w) && q.y - p.y < q.jump && p.y - q.y < 40) { q.done = true; W.hurtPlayer(q.owner, q.mult); } }
  };

  /* ---------- 그리기: 날아가는 것 ----------
     그림 파일이 있으면 그림을 쓰고, 없거나 아직 안 불러왔으면 아래의 도형으로 그림. 새로 그린 그림은 같은 이름으로 바꿔 넣으면 됨.
     spike 바닥에서 솟는 결정(아래 가운데가 땅) · flask 약병 · rock 돌덩이 · kunai 쿠나이(끝이 오른쪽) */
  Object.assign(AU.ASSETS, { atk_spike: { path: "assets/fx/atk_spike.webp", optional: true }, atk_flask: { path: "assets/fx/atk_flask.webp", optional: true }, atk_rock: { path: "assets/fx/atk_rock.webp", optional: true }, atk_splash: { path: "assets/fx/atk_splash.webp", optional: true }, atk_pool: { path: "assets/fx/atk_pool.webp", optional: true }, atk_surge: { path: "assets/fx/atk_surge.webp", optional: true }, atk_ironwave: { path: "assets/fx/atk_ironwave.webp", optional: true }, atk_kunai: { path: "assets/fx/atk_kunai.webp", optional: true } });   // surge 물살(앞 끝이 오른쪽, 아래가 땅) · ironwave 검기. 던지는 사람 그림은 위의 art0에 적음
  const pic = (key, h) => { if (!AU.Img || !AU.Img.has(key)) return null; const im = AU.Img.get(key), k = h / im.naturalHeight; return { im, w: im.naturalWidth * k, h }; };
  const flask = (ctx) => { const g = pic("atk_flask", 40); if (g) { ctx.drawImage(g.im, -g.w / 2, -g.h * 0.58, g.w, g.h); return; } ctx.lineWidth = 2.5; ctx.strokeStyle = "#3A2A48"; ctx.fillStyle = "rgba(226,216,240,.9)"; ctx.fillRect(-4, -18, 8, 9); ctx.strokeRect(-4, -18, 8, 9); ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.fillStyle = "#9A4FE0"; ctx.beginPath(); ctx.arc(0, 1, 8.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); ctx.fillStyle = "#F2E6FF"; ctx.beginPath(); ctx.arc(-3, -3, 2.4, 0, 7); ctx.fill(); };
  const rock = (ctx) => { const g = pic("atk_rock", 86); if (g) { ctx.drawImage(g.im, -g.w / 2, -g.h / 2, g.w, g.h); return; } ctx.lineJoin = "round"; ctx.lineWidth = 3; ctx.strokeStyle = "#2E2622"; ctx.fillStyle = "#6E6257"; ctx.beginPath(); [[-34, -8], [-18, -30], [12, -32], [33, -12], [30, 16], [8, 30], [-24, 24]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#8C7F71"; ctx.beginPath(); [[-18, -28], [11, -30], [20, -12], [-8, -8]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#8E5BD0"; ctx.beginPath(); [[2, 4], [14, -4], [18, 12], [6, 18]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); };
  const kunai = (ctx) => {
    const im = pic("atk_kunai", 15); if (im) { ctx.drawImage(im.im, -im.w / 2, -im.h / 2, im.w, im.h); return; }
    ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.strokeStyle = "#33262A"; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.arc(-25, 0, 4.6, 0, 7); ctx.stroke(); ctx.strokeStyle = "#8C93A0"; ctx.lineWidth = 2; ctx.stroke();   // 고리
    ctx.fillStyle = "#6B4636"; ctx.strokeStyle = "#33262A"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(-20, -3, 17, 6); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#B08A68"; ctx.lineWidth = 1.3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-18.5 + i * 4.2, 2.6); ctx.lineTo(-16 + i * 4.2, -2.6); ctx.stroke(); }   // 감은 가죽끈
    const up = ctx.createLinearGradient(0, -8, 0, 0), dn = ctx.createLinearGradient(0, 0, 0, 8); up.addColorStop(0, "#EEF2F8"); up.addColorStop(1, "#A4ADBC"); dn.addColorStop(0, "#5D6675"); dn.addColorStop(1, "#8791A2");
    ctx.fillStyle = up; ctx.beginPath(); ctx.moveTo(33, 0); ctx.lineTo(6, -7.6); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = dn; ctx.beginPath(); ctx.moveTo(33, 0); ctx.lineTo(6, 7.6); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#33262A"; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(33, 0); ctx.lineTo(6, -7.6); ctx.lineTo(-3, 0); ctx.lineTo(6, 7.6); ctx.closePath(); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(27, -0.6); ctx.lineTo(2, -0.6); ctx.stroke();
  };
  // 준비하는 동안 치켜든 돌덩이: 바닥에서 뜯어 머리 위로 들어 올림(돌을 든 그림 t1이 오면 그리지 않음)
  A.held = function (ctx, W, m) {
    const s = m.atk; if (!s || !s.rock || m.state !== "windup" || (m.d.pT1 && AU.Img.has(m.d.pT1))) return; const k = clamp(m.st / m.wt, 0, 1), u = ease(clamp((k - 0.12) / 0.5, 0, 1)), H = hand(m), gx = m.x + m.dir * 88;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 9); ctx.translate(gx + (H.x - gx) * u, m.y - 26 + (H.y - m.y + 6) * u + Math.sin(m.st * 40) * 1.4 * (1 - u)); ctx.rotate(-0.7 * u * m.dir); rock(ctx); ctx.restore();
  };
  // 바산이 항아리를 들어 올림: 앞에 놓인 항아리를 집어 머리 위로 치켜듦(든 뒤에는 항아리를 쥔 그림으로 바뀜)
  A.lifted = function (ctx, m, h) {
    const d = m.d, key = d.lift; if (!key || m.pat !== "wave" || m.state !== "windup" || !AU.Img.has(key)) return; const k = clamp(m.st / m.wt, 0, 1), own = !!(d.pPat && d.pPat.wave && AU.Img.has(d.pPat.wave[0])); if (own && k >= 0.3) return;   // 항아리를 든 그림으로 넘어감
    const u = own ? 0.7 * ease(k / 0.3) : ease(clamp((k - 0.16) / 0.42, 0, 1)), go = ease(clamp((k - 0.86) / 0.14, 0, 1)), b = A.bigMove(m, false), im = AU.Img.get(key), jh = 74, jw = jh * im.naturalWidth / im.naturalHeight;
    const r = h + 24, tx = Math.sin(b.rot) * r + b.ox, ty = Math.cos(b.rot) * r, x = 62 + (tx - 62) * u, y = 36 + (ty - 36) * u + Math.sin(u * Math.PI) * 18;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 10); ctx.translate(m.x + m.dir * x, m.y - y); ctx.rotate(m.dir * (b.rot * 0.8 * u + 0.5 * go)); ctx.drawImage(im, -jw / 2, -jh / 2, jw, jh); ctx.restore();
  };
  // 구르는 약병: 물방울을 흘리고, 멈추거나 맞으면 깨짐
  A.rolling = function (W, q, dt) {
    if (q.t >= q.life) { if (q.x > 0 && q.x < W.map.width) A.shatter(W, q.x, q.y, 38); return; }
    if ((q.ft = (q.ft || 0) - dt) <= 0) { q.ft = 0.07; bits(W, 1, q.x - q.dir * 8, q.y - 16, () => ({ vx: -q.dir * rnd(10, 60), vy: rnd(-110, -30), g: 700, dur: 0.4, size: rnd(2, 3.4), shape: "drop", color: "#A45BEB" })); }
  };
  A.drawProj = function (ctx, W, q) {
    if (q.t < 0) return; ctx.save();
    if (q.flask) {   // 바닥을 통통 튀며 구르는 약병
      const hop = Math.abs(Math.sin(q.t * 8.5)) * 11 * Math.max(0.35, 1 - q.t * 0.5), born = Math.min(1, 0.6 + q.t * 4); ctx.translate(q.x + (q.owner && (q.owner.d.pRoll || q.owner.d.pT2) ? q.dir * 52 * Math.max(0, 1 - q.t * 4) : 0), q.y - 15 - hop); ctx.scale(born, born); ctx.rotate(q.t * 13 * q.dir); flask(ctx);
    } else if (q.own === "blade") {   // 쿠나이: 뒤로 흐르는 가는 바람 자국
      const out = q.owner && q.owner.d.pT2 ? Math.max(0, 1 - q.t / 0.2) : 0; ctx.translate(q.x + q.dir * 46 * out, q.y - q.h - 4 - 34 * out * (2 - out)); ctx.scale(q.dir, 1); ctx.rotate(0.22 * out + (q.dip || 0) + 0.035 * Math.sin(q.t * 38));
      const L = Math.min(92, q.t * 420), g = ctx.createLinearGradient(-20 - L, 0, -14, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(240,246,255,.75)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, -3.4); ctx.quadraticCurveTo(-30 - L * 0.4, -2.4, -20 - L, 0); ctx.quadraticCurveTo(-30 - L * 0.4, 2.4, -14, 3.4); ctx.closePath(); ctx.fill(); kunai(ctx);
    } else if (q.own === "stuck") {   // 바닥에 비스듬히 박혀 떨다가 사라짐
      ctx.globalAlpha = Math.min(1, (q.life - q.t) * 4); ctx.beginPath(); ctx.rect(q.x - 60, q.y - 80, 120, 82); ctx.clip(); ctx.translate(q.x, q.y + 1); ctx.scale(q.dir, 1); ctx.rotate(0.62 + 0.13 * Math.sin(q.t * 60) * Math.exp(-q.t * 9)); ctx.translate(-20, 0); kunai(ctx);
    } else if (q.own === "flask") {   // 포물선: 지나온 길에 색이 옅게 번짐
      ribbon(ctx, q.trail, q.s.rock ? 50 : 21, q.s.rock ? "168,152,160" : "186,116,250", q.s.rock ? 0.3 : 0.75); ctx.translate(q.x, q.y); ctx.rotate(q.t * (q.s.rock ? 3.4 : 8) * q.dir); if (q.s.rock) rock(ctx); else flask(ctx);
    } else if (q.own === "pool") {   // 독 웅덩이: 울퉁불퉁한 가장자리, 가운데가 짙고 거품이 오름
      const a = Math.min(1, q.t * 6) * Math.min(1, (q.life - q.t) * 3), grow = Math.min(1, 0.45 + q.t * 4), w = q.w * grow; ctx.translate(q.x, q.y + 3); ctx.globalAlpha = a;
      const g = pic("atk_pool", 24); if (g) ctx.drawImage(g.im, -w * 1.12, -w * 0.2 - 2, w * 2.24, w * 0.4); else {
        const blob = (k, o) => { ctx.beginPath(); for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI * 2, r = 1 + 0.09 * Math.sin(t * 3 + q.x + o) + 0.05 * Math.sin(t * 7 + q.x * 2 + q.t * 3); ctx.lineTo(Math.cos(t) * w * 1.04 * k * r, Math.sin(t) * 10.5 * k * r + o); } ctx.closePath(); };
        const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, w); gr.addColorStop(0, "#5B1F97"); gr.addColorStop(0.65, "#7D36C4"); gr.addColorStop(1, "#A565E6"); blob(1, 0); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = "rgba(58,24,88,.8)"; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = "rgba(226,194,255,.55)"; ctx.beginPath(); ctx.ellipse(-w * 0.32, -4, w * 0.34, 1.9, -0.03, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(w * 0.36, 2.5, w * 0.2, 1.4, 0, 0, 7); ctx.fill(); }
      for (let i = 0; i < 6; i++) { const u = (q.t * 1.1 + i * 0.23) % 1, bx = Math.sin(i * 2.6 + q.x) * w * 0.72, r = 1.6 + (i % 3) * 1.3; ctx.globalAlpha = a * Math.sin(u * Math.PI) * 0.95; ctx.fillStyle = "rgba(178,112,240,.8)"; ctx.beginPath(); ctx.arc(bx, -2 - u * 17, r, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(bx - r * 0.35, -2 - u * 17 - r * 0.35, r * 0.3, 0, 7); ctx.fill(); }
    } else if (q.own === "spike") {   // 바닥에서 솟는 결정
      const u = q.t < 0.1 ? q.t / 0.1 : q.t < 0.3 ? 1 : 1 - (q.t - 0.3) / 0.2, h = q.h * u; ctx.translate(q.x, q.y + 3);
      const g = pic("atk_spike", q.h * (1.22 + 0.13 * ((q.seed * 7) % 4))); if (g) { ctx.transform(1, 0, -0.13 * q.dir, 1, 0, 0); if (q.seed % 2) ctx.scale(-1, 1); ctx.beginPath(); ctx.rect(-g.w, -g.h * 1.2, g.w * 2, g.h * 1.2); ctx.clip(); ctx.drawImage(g.im, -g.w / 2, -g.h * u, g.w, g.h); ctx.restore(); return; }   // 땅속에서 밀려 올라옴
      ctx.lineJoin = "round"; ctx.lineWidth = 2; ctx.strokeStyle = "#2B1238";
      for (const [ox, k, w, c] of [[-13, 0.62, 9, "#4A2468"], [13, 0.7, 9, "#5A2E7C"], [0, 1, 12, "#8E5BD0"]]) { const lean = ox * 0.5; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(ox - w, 0); ctx.lineTo(ox + lean, -h * k * 1.15); ctx.lineTo(ox + w, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  };

  /* ---------- 무기가 지나간 자국 ---------- */
  A.trail = function (W, m, s, i) {
    const k = m.d.atkScale || 1;
    W.fx.push(s.cloud ? { kind: "cloud", x: m.x, y: m.y - m.d.h * 0.6, t: 0, dur: 0.6, r: s.reach, dir: m.dir } : s.arc ? { kind: "arc", x: m.x, y: m.y - m.d.h * 0.62, m, t: -0.02, dur: 0.24, r: s.reach * 0.86, dir: m.dir, up: i % 2 === 1, h: m.d.h, color: s.pose === "heavy" || s.pose === "rampage" ? "#D9B8FF" : "#FFF1D0" } : { kind: "stab", x: m.x, y: m.y - m.d.h * 0.66, m, t: -0.02, dur: 0.24, r: s.reach, dir: m.dir, color: "#FFFFFF", k });
  };
  A.drawFx = function (ctx, f) {
    const k = clamp(f.t / f.dur, 0, 1), x = f.m ? f.m.x : f.x; ctx.save(); ctx.translate(x, f.y); ctx.scale(f.dir, 1); ctx.lineCap = "round";
    if (f.kind === "cloud") {   // 확 뿌린 약: 앞으로 퍼지는 보랏빛 안개
      for (let i = 0; i < 15; i++) { const a = -0.55 + ((i * 0.37) % 1) * 1.2, d = f.r * (0.22 + 0.72 * ((i * 0.61) % 1)) * (0.4 + 0.6 * ease(Math.min(1, k * 2.6))), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8 + 26 * k * k, r = (11 + (i % 4) * 6 + 26 * k) * Math.min(1, 0.4 + k * 5), g = ctx.createRadialGradient(x, y, 0, x, y, r), c = i % 3 ? "150,84,224" : "214,178,255"; g.addColorStop(0, "rgba(" + c + "," + (0.42 * (1 - k)).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#A45BEB"; for (let i = 0; i < 12; i++) { const a = -0.5 + ((i * 0.29) % 1) * 0.95, d = f.r * (0.3 + 0.8 * ((i * 0.43) % 1)) * Math.min(1, k * 2.4); ctx.globalAlpha = 0.9 * (1 - k); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d + 90 * k * k, 1.8 + (i % 3) * 1.2, 0, 7); ctx.fill(); }
    } else if (f.kind === "splash") { const g = pic("atk_splash", f.r * 1.6); if (g) { const e = 0.7 + 0.3 * ease(Math.min(1, k * 3)); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2); ctx.drawImage(g.im, -g.w * e / 2, -g.h * e + 4, g.w * e, g.h * e); }
    } else if (f.kind === "arc") {   // 머리 위에서 앞 아래로 훑는 초승달 자국(up이면 아래에서 위로)
      const bl = AU.MFX && AU.MFX.tinted("blade", f.color, f.color === "#D9B8FF" ? 0.55 : 0);
      if (bl) { const e = ease(Math.min(1, k * 2.4)), w = f.r * 0.92, h = f.r * 1.55; ctx.scale(1, f.up ? -1 : 1); ctx.rotate(-0.75 + 0.95 * e); ctx.globalAlpha = Math.min(1, k * 8) * (k < 0.45 ? 0.95 : 0.95 * (1 - (k - 0.45) / 0.55)); ctx.drawImage(bl, f.r * 1.06 - w, -h / 2, w, h); ctx.restore(); return; }   // 그림이 있으면 붓으로 그린 자국을 휘두름
      const a0 = -1.35, a1 = 0.62, e = ease(Math.min(1, k * 1.7)), tail = ease(Math.max(0, k * 1.5 - 0.45)), s = f.up ? a1 - (a1 - a0) * tail : a0 + (a1 - a0) * tail, t = f.up ? a1 - (a1 - a0) * e : a0 + (a1 - a0) * e;
      const n = 14; ctx.globalAlpha = 0.75 * (1 - k); ctx.fillStyle = f.color; ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = s + (t - s) * i / n; ctx.lineTo(Math.cos(a) * f.r, Math.sin(a) * f.r * 0.9); } for (let i = n; i >= 0; i--) { const u = i / n, a = s + (t - s) * u, r = f.r * (1 - 0.3 * Math.sin(u * Math.PI * 0.85)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.9); } ctx.closePath(); ctx.fill();
    } else {   // 곧게 뻗은 찌르기 자국
      const e = Math.min(1, k * 3); ctx.globalAlpha = 0.8 * (1 - k); ctx.fillStyle = f.color; ctx.beginPath(); ctx.moveTo(f.r * 0.35, -3); ctx.lineTo(f.r * (0.4 + 0.6 * e), 0); ctx.lineTo(f.r * 0.35, 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = f.color; ctx.lineWidth = 1.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(f.r * 0.5, s * 9); ctx.lineTo(f.r * (0.5 + 0.35 * e), s * 5); ctx.stroke(); }
    }
    ctx.restore();
  };

  /* ---------- 자세: 어떤 그림을 어떻게 기울이고 뻗을지 ----------
     key: idle(평소) wind(준비) hit(공격). 몬스터 정의의 pWind·pLunge 그림을 씀. 준비 그림은 처음 자세에서 살짝 더 움츠려 힘을 모으는 느낌을 줌 */
  const has = (k) => !!(k && AU.Img && AU.Img.has(k));
  const P = (key, o) => Object.assign({ key, sx: 1, sy: 1, rot: 0, ox: 0, up: 0 }, o);
  const spring = (u) => (u < 0.35 ? ease(u / 0.35) : 1 - ease((u - 0.35) / 0.65));   // 뻗었다가 돌아옴
  const pulse = (st, hs, len) => { for (const h of hs) { const u = (st - h[0] + 0.05) / len; if (u >= 0 && u <= 1) return u; } return -1; };
  const POSE = {
    bite: (m, s, u) => { const e = spring(u); return P(u < 0.85 ? "hit" : "idle", { sx: 1 + 0.16 * e, sy: 1 - 0.05 * e, ox: 16 * e, rot: 0.05 * e }); },
    nibble: (m, s) => { const u = pulse(m.st, s.hits, 0.2); if (u < 0) return P("wind", { ox: -2 }); const e = spring(u); return P("hit", { sx: 1 + 0.1 * e, ox: 12 * e, rot: 0.04 * e }); },
    claw: (m, s, u) => P("hit", { sy: 1 - 0.07 * spring(u), sx: 1 + 0.06 * spring(u), ox: 4 }),
    snap: (m, s) => { const u = pulse(m.st, s.hits, 0.24); return u < 0 ? P("wind") : P("hit", { ox: 8 * spring(u), sx: 1 + 0.05 * spring(u) }); },
    toss: (m, s, u) => { const e = ease(Math.min(1, u * 2)); if (has(m.d.pUp)) return u < 0.12 ? P("wind", { ox: 6 }) : P("up", { rot: 0.1 - 0.14 * e, ox: 10 * e, up: 6 * Math.sin(Math.min(1, u * 1.3) * Math.PI), sy: 1 + 0.04 * e }); return P("idle", { rot: 0.16 - 0.42 * e, ox: 12, up: 5 * e, sy: 1 + 0.05 * e }); },
    swing: (m, s, u) => P("hit", { ox: 6 * spring(u), rot: 0.05 * spring(u) }),
    swing2: (m, s) => { const b = s.hits[1][0]; return m.st < 0.4 || m.st >= b - 0.05 ? P("hit", { rot: 0.05 }) : P("wind", { rot: -0.05 * Math.min(1, (m.st - 0.4) / 0.2) }); },
    thrust: (m, s, u) => P("hit", { ox: 10 * spring(u) }),
    jab2: (m, s) => { const u = pulse(m.st, s.hits, 0.24); return u < 0 ? P(m.d.pWind === m.d.pLunge ? "hit" : "wind", { ox: -12 }) : P("hit", { ox: 12 * spring(u) }); },
    shove: (m, s, u) => P("wind", { ox: 20 * spring(u), rot: 0.09 * spring(u) }),
    sting: (m, s, u) => P("hit", { rot: 0.1 * spring(u), ox: 12 * spring(u) }),
    // 던지기: 젖혔던 몸이 앞으로 확 넘어가며 놓고, 그대로 따라 나감. t2 = 던진 순간의 그림(있으면)
    throw: (m, s, u) => { if (has(m.d.pT2)) return m.st < s.at ? P(has(m.d.pT1) ? "t1" : "wind", { rot: 0.08, ox: 5 }) : P("t2", { ox: 8 * spring(Math.min(1, u * 1.2)), rot: 0.04 * spring(u) }); const e = ease(Math.min(1, u * 3.2)); return m.d.pLunge ? P("hit", { rot: 0.05 * e, ox: 10 * e }) : u < 0.13 ? P(has(m.d.pT1) ? "t1" : "wind", { rot: 1.1 * u, ox: 60 * u }) : P("idle", { rot: 0.24 - 0.16 * u, ox: 18 - 6 * u, sy: 0.95 }); },
    rollout: (m, s, u) => (has(m.d.pRoll) ? P("roll", { ox: 6 }) : has(m.d.pT2) ? P("t2", { rot: 0.27 - 0.07 * ease(Math.max(0, u * 2 - 1)), ox: 6, up: 14, sy: 0.88, sx: 1.04 }) : P("idle", { rot: 0.27 - 0.12 * u, ox: 18, sy: 0.88, sx: 1.05 })),
    cast: () => P("wind", { up: 2 }),
    plant: (m, s, u) => (has(m.d.pDown) ? P("down", { ox: 4, sy: 1 - 0.04 * spring(u) }) : P("wind", { up: 2 })),   // 치켜든 지팡이를 바닥에 내리찍음
    // 거대한 몸: 후려치기는 팔을 끝까지 뻗고, 내려치기는 두 주먹이 바닥에, 돌덩이는 놓는 순간까지 들고 있음(전용 그림이 없으면 치켜든 그림을 기울여 씀)
    heavy: (m, s, u) => {
      const e = ease(Math.min(1, u * 3)), sp = spring(Math.min(1, u * 1.1));
      if (s.kind === "boulder" && has(m.d.pT2)) return m.st < s.at ? P("t1", { rot: 0.09, ox: 8 }) : P("t2", { ox: 14 * sp, rot: 0.04 * sp });
      if (s.kind === "stomp" && has(m.d.pSmash)) return m.st < 0.05 ? P("wind", { rot: 0.12, ox: 10 }) : P("smash", { ox: 6, sy: 1 - 0.07 * sp, sx: 1 + 0.04 * sp });
      if (has(m.d.pSwing)) return m.st < 0.05 ? P("wind", { rot: 0.14, ox: 10 }) : P("swing", { ox: 10 * sp, rot: 0.03 * sp }); return P(u < 0.2 ? "wind" : "idle", { rot: 0.26 * e, ox: 24 * e, sy: 1 - 0.05 * e }); },
    rampage: (m, s) => { const u = pulse(m.st, s.hits, 0.3); if (u >= 0.1 && has(m.d.pSmash)) { const second = s.hits.some((h, i) => i === 1 && Math.abs(m.st - h[0]) < 0.3), e = spring(u); return second ? P("swing", { ox: 8 * e }) : P("smash", { ox: 8, sy: 1 - 0.07 * e, sx: 1 + 0.04 * e }); } if (u < 0) return P("wind", { rot: -0.1, ox: -6 }); const e = spring(u); return P(u < 0.12 ? "wind" : "idle", { rot: 0.26 * e, ox: 22 * e, sy: 1 - 0.05 * e }); },
    roar: (m) => P("wind", { sx: 1.05, sy: 1.05, ox: Math.sin(m.st * 70) * 2.5, rot: -0.06 })
  };
  const WIND = {   // 준비 자세: k 0→1
    bite: (k) => P("wind", { ox: -10 * k, rot: -0.05 * k, sy: 1 + 0.05 * k }), nibble: (k, m) => P("wind", { ox: -5 * k + Math.sin(m.st * 60) * 1.2 * k }), claw: (k) => P("wind", { up: 3 * k, rot: -0.07 * k, sy: 1 + 0.05 * k }), snap: (k, m) => P(Math.sin(m.st * 18) > 0 ? "wind" : "idle"),
    toss: (k) => P("wind", { rot: 0.1 * k, ox: -8 * k }), swing: (k) => P("wind", { rot: -0.08 * k, ox: -6 * k }), swing2: (k) => P("wind", { rot: -0.08 * k, ox: -9 * k }), thrust: (k, m) => (m.d.pWind === m.d.pLunge ? P("idle", { rot: -0.17 * ease(k), ox: -20 * k, sy: 1 - 0.07 * k }) : P("wind", { ox: -14 * k })),
    jab2: (k, m) => (m.d.pWind === m.d.pLunge ? P("idle", { rot: -0.13 * ease(k), ox: -15 * k, sy: 1 - 0.09 * k }) : P("wind", { ox: -8 * k })), shove: (k) => P("wind", { rot: -0.1 * k, ox: -8 * k }), sting: (k) => P("wind", { rot: -0.06 * k, up: 2 * k }), throw: (k, m) => (has(m.d.pT1) ? P("t1", { rot: -0.06 * ease(k), ox: -8 * k, sy: 1 + 0.02 * k }) : P("wind", { rot: -0.13 * ease(k), ox: -10 * k, sy: 1 + 0.02 * k })), rollout: (k, m) => has(m.d.pT2) && !has(m.d.pRoll) ? P("idle", { sy: 1 - 0.2 * ease(k), sx: 1 + 0.08 * k, rot: 0.2 * ease(k), ox: -16 * k }) : P("idle", { sy: 1 - 0.13 * ease(k), sx: 1 + 0.06 * k, rot: 0.13 * k, ox: -14 * k }), cast: (k, m) => P("wind", { up: 2 + 2 * Math.sin(m.st * 9) }), plant: (k) => P("wind", { up: 5 * ease(k), rot: -0.05 * k, sy: 1 + 0.02 * k }),
    heavy: (k, m) => (m.atk.kind === "boulder" && has(m.d.pT1) ? (k < 0.3 && has(m.d.pSmash) ? P("smash", { ox: 8 + Math.sin(m.st * 60) * 1.6, sy: 1 - 0.03 * k }) : P("t1", { rot: -0.08 * ease(clamp((k - 0.3) / 0.6, 0, 1)), ox: -6 * k, sy: 1 - 0.1 * (1 - ease(clamp((k - 0.3) / 0.16, 0, 1))) })) : P("wind", { rot: -0.12 * k, ox: -10 * k })), rampage: (k) => P("wind", { rot: -0.12 * k, ox: -10 * k }), roar: (k, m) => (has(m.d.pStun) ? P("stun", { ox: Math.sin(m.st * 55) * 2 * k, sy: 1 - 0.03 * k }) : P("idle", { sy: 1 - 0.08 * k, sx: 1 + 0.04 * k }))
  };
  A.pose = function (m) {
    const s = m.atk; if (!s) return null;
    if (m.state === "windup") {
      const k = Math.min(1, m.st / m.wt);
      if (s.move === "leap") return P("wind", { sy: 1 - 0.1 * k, ox: -8 * k });
      if (s.move && s.crash && has(m.d.pRun)) return k < 0.4 ? P("idle", { rot: -0.05, ox: -6 * k }) : P("run", { ox: -14 * k + Math.sin(m.st * 40) * 1.6, rot: -0.05, sy: 1 - 0.03 * k });
      if (s.move) return s.hop && k < 0.5 ? P("idle", { rot: -0.06 }) : P("wind", { sy: 1 - 0.07 * k, ox: s.heavy ? -10 * k + Math.sin(m.st * 34) * 2 * k : -8 * k });
      return (WIND[s.pose] || WIND.swing)(k, m);
    }
    if (m.state === "strike") return (POSE[s.pose] || POSE.swing)(m, s, Math.min(1, m.st / s.act));
    if (m.state === "lunge") { const u = Math.min(1, m.st / s.dur); if (s.move === "leap" && has(m.d.pSmash)) return u < 0.72 ? P("wind", { rot: -0.12 + 0.2 * u }) : P("smash", { rot: 0.12 * (1 - u) / 0.28 }); if (s.crash && has(m.d.pRun)) return P("run", { up: Math.abs(Math.sin(m.st * 13)) * 9, rot: 0.03 * Math.sin(m.st * 26) }); return s.move === "leap" ? P("hit", { rot: -0.32 + 0.64 * u }) : P(m.d.pWind === m.d.pLunge ? "idle" : "hit", { rot: m.d.pWind === m.d.pLunge ? 0.2 : 0, up: Math.abs(Math.sin(m.st * (s.heavy ? 15 : 19))) * (s.heavy ? 5 : 7) }); }
    if (m.state === "recover") {   // 휘두른 자세로 잠깐 멈췄다가 숨을 고름
      if (m.stun && has(m.d.pStun)) return P("stun", { ox: Math.sin(m.st * 5) * 4, rot: 0.025 * Math.sin(m.st * 5), sy: 1 + 0.015 * Math.sin(m.st * 9) }); if (s.kind === "rampage" && has(m.d.pStun) && m.st > 0.25) return P("stun", { sy: 1 + 0.02 * Math.sin(m.st * 10) });
      if ((s.kind === "stomp" || s.kind === "leapslam" || s.kind === "rampage") && has(m.d.pSmash) && m.st < 0.45) return P("smash", { ox: 6 }); if (s.kind === "sweep" && has(m.d.pSwing) && m.st < 0.35) return P("swing", { ox: 4 }); if (s.kind === "boulder" && has(m.d.pT2) && m.st < 0.35) return P("t2");
      if ((s.pose === "heavy" || s.pose === "rampage") && m.st < 0.35) return P("idle", { rot: 0.22, ox: 18, sy: 0.96 });
      if (s.pose === "toss" && has(m.d.pUp) && m.st < 0.22) return P("up", { rot: -0.03 }); if (s.pose === "plant" && has(m.d.pDown) && m.st < 0.4) return P("down");
      if (m.st < Math.min(0.28, s.rec * 0.5) && s.pose && s.pose !== "bite" && s.pose !== "toss") return s.pose === "shove" || s.pose === "cast" || s.pose === "plant" ? P("wind") : s.pose === "rollout" && has(m.d.pRoll) ? P("roll") : s.pose === "rollout" && has(m.d.pT2) && !has(m.d.pRoll) ? P("t2", { rot: 0.2 * (1 - m.st / 0.15 * 0.5), ox: 6, up: 10, sy: 0.9, sx: 1.03 }) : s.pose === "rollout" || (s.pose === "throw" && !m.d.pLunge && !has(m.d.pT2)) ? P("idle", { rot: 0.08, ox: 8, sy: 0.96 }) : s.pose === "throw" && has(m.d.pT2) ? P("t2") : P("hit");
      return P("idle", { sy: 0.96 + 0.025 * Math.sin(m.st * 13), sx: 1.02, rot: m.stun ? 0.12 : 0.03 });
    }
    return null;
  };
  // 예전 방식의 보스가 던지거나 내려칠 때: 몸을 낮췄다가 뒤로 크게 젖히고, 놓는 순간 앞으로 넘어가 한 걸음 따라 나감. 자세 그림(posed)이 있으면 조금만 움직임
  A.bigMove = function (m, posed) {
    const q = posed ? 0.3 : 1, W0 = { sx: 1, sy: 1, rot: 0, ox: 0, up: 0 }, slam = m.pat === "slam";
    if (m.state === "windup") {
      const k = Math.min(1, m.st / (m.wt || 0.5)), dip = Math.sin(clamp(k / 0.3, 0, 1) * Math.PI), back = ease(clamp((k - 0.16) / 0.5, 0, 1)), go = ease(clamp((k - 0.86) / 0.14, 0, 1)), shake = back * (1 - go) * Math.sin(m.st * 46) * 0.012;
      return Object.assign(W0, { rot: q * (0.12 * dip - (slam ? 0.3 : 0.36) * back + 0.42 * go) + shake, ox: q * (-20 * back + 22 * go), sy: 1 - q * 0.12 * dip + q * 0.08 * back, sx: 1 + q * 0.06 * dip - q * 0.04 * back, up: slam ? q * 12 * back * (1 - go) : 0 });
    }
    if (m.state === "strike") {
      const t = m.pat === "wave" && m.rage && m.st >= 0.3 ? Math.max(0, m.st - 0.31) : m.st, f = ease(clamp(t / 0.08, 0, 1)), e = f * (1 - ease(clamp((t - 0.2) / 0.2, 0, 1)));   // 성난 때는 한 번 더 던짐
      return Object.assign(W0, { rot: q * (0.06 * (1 - f) + 0.4 * e), ox: q * (2 + 40 * e), sy: 1 - q * 0.09 * e, sx: 1 + q * 0.05 * e });
    }
    return null;
  };
  // 그림 이름과 그릴 너비
  A.art = function (m, a) {
    const d = m.d, key = a.key === "wind" ? d.pWind : a.key === "hit" ? d.pLunge || d.pWind : a.key === "t1" ? d.pT1 : a.key === "t2" ? d.pT2 : a.key === "roll" ? d.pRoll : a.key === "up" ? d.pUp : a.key === "down" ? d.pDown : a.key === "swing" ? d.pSwing : a.key === "smash" ? d.pSmash : a.key === "run" ? d.pRun : a.key === "stun" ? d.pStun : d.walkIdle || d.sprite, k = key && AU.Img.has(key) ? key : d.sprite, im = AU.Img.get(k);
    return { im, dw: k === d.sprite && !d.walkIdle ? d.sw : d.sw * im.naturalWidth / (d.walkRefW || im.naturalWidth) };
  };
})();
