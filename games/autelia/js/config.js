/* 아우텔리아 설정값 모음.
   밸런스 수치(경험치, 스탯 효과, 자원, 미션 한도)는 모두 여기서만 바꿉니다.
   표시 [임시] = 요청서가 "임시값·밸런스 검증 전"이라고 밝힌 값, [미정] = 아직 정하지 않은 규칙(기능만 열어 둠). */
window.AU = window.AU || {};
AU.VERSION = "0.2.0-prologue";

AU.CONFIG = {
  W: 1280, H: 720, GROUND: 590,
  rigHero: false,   // 12-11 조각(뼈대) 주인공 1단계(서기·걷기·이동기·점프). 시험할 때는 주소에 ?rig=1

  // 이동 수치: 이전 아스텔리아 시제품(speed 180, jump 520, gravity 1400)을 그대로 이어받음
  dash: { level: 5, max: 3, recharge: 10, speed: 1050, dur: 0.17 }, // 이동기: Lv.5부터, 최대 3번 충전·대기시간 없이 연속 사용·10초마다 1번 충전
  move: { speed: 180, jump: 520, gravity: 1400, ropeSpeed: 120, accel: 1900, decel: 2600, maxFall: 900 },
  player: { spriteHeight: 150, halfW: 22, height: 118 },

  combat: {
    attackCooldown: 0.45, attackRange: 105, attackHalfHeight: 80,
    invuln: 1.0,            // 피격 후 무적 시간(초): 연속 피격 방지
    knockback: 260, basePower: 8, baseHp: 60,
    baseCrit: 3, critMult: 1.5,
    monDef: { normal: 2, boss: 2 },   // 11-30 몬스터 방어력 = 레벨 × 이 값(data의 def로 따로 지정 가능)
    lvGap: { per: 0.12, minOut: 0.25, bonusPer: 0.04, maxBonus: 1.2 },   // 몬스터가 1레벨 높을 때마다 주는 피해 −12%(최저 25%)·받는 피해 +12%, 내가 높으면 주는 피해 +4%씩(최대 +20%)
    respawnDelay: 1.8, deathExpLoss: 0.05, /* 쓰러지면 현재 레벨 경험치의 10%를 잃음(레벨은 내려가지 않음) */
    skillGlobalCooldown: 0.35
  },

  // [임시] 다음 레벨 필요 EXP = round(base × level^exponent). 요청서 6장 제안식
  exp: { base: 150, exponent: 1.8, maxLevel: 50, killMultiplier: 1 },

  levels: {
    jobLevels: [10, 30, 50],      // 1·2·3차 전직 레벨
    autoGrowthUntil: 10,          // 이 레벨까지는 기본 능력치가 자동 성장
    hpGain: { base: 2, every: 5 },  // 레벨업마다 최대 HP가 자동으로 조금씩 늘어남: (base + 레벨÷every 의 몫)씩. 레벨이 오를수록 상승폭이 커짐(2레벨~4레벨 +2, 5~9 +3, 10~14 +4, 15~ +5)
    freePointsPerLevel: 1,        // 11레벨 이후 레벨업마다(11-30: 3 → 1)
    freePointsOnJobChange: 3,     // 10레벨 전직 시
    capWithoutJob: 15             // 전직 전(1막)에는 15레벨에서 멈춤. 10레벨에서는 전직이 아니라 제페토의 "힘의 각성"이 일어남
  },

  // [임시] 스탯 1점당 효과. 요청서 8장 가안
  stats: {
    base: { STR: 5, VIT: 5, AGI: 5, DEX: 5, WIL: 5 },
    perPoint: { STR: { atk: 2 }, VIT: { hp: 40, def: 0.5 }, AGI: { dodge: 0.2 }, DEX: { crit: 0.25 }, WIL: { eff: 0.2 } },
    autoGrowth: { STR: 1, VIT: 1 }, autoGrowthRotating: ["AGI", "DEX", "WIL"], // 1~9레벨 자동 성장(임시)
    maxEfficiency: 50
  },

  // 피로도: 스킬을 쓸수록 쌓이고(0에서 시작), 가득 차면 스킬을 쓸 수 없음. 기본 공격은 쌓이지 않음.
  // 줄이는 방법: 선택형 '쉼' 일상 미션(AU.REST_MISSIONS) 또는 은화(휴식). 주간 초기화는 막다른 길을 막는 안전장치(끄려면 false). 수치는 모두 임시.
  fatigue: { name: "피로도", max: 100, weeklyReset: true, weekStartsOn: 1, restNoteMin: 0, restNoteMax: 200, restRecoverCount: 5, restRecoverRatio: 0.5 },

  // [미정] 지급 기준·주간 한도는 설정으로만 관리. 값은 임시
  missions: { weeklyPointCap: 10, partialPoints: 0 },

  save: { key: "autelia.save", settingsKey: "autelia.settings", version: 2, autosaveSec: 30 }
};

// 키 동작 목록. 물리 키(KeyboardEvent.code) 기준이라 한글 입력 상태에서도 동작함
AU.ACTIONS = [
  { id: "left", label: "왼쪽 이동", code: "ArrowLeft" },
  { id: "right", label: "오른쪽 이동", code: "ArrowRight" },
  { id: "up", label: "위(사다리·밧줄·포털)", code: "ArrowUp" },
  { id: "down", label: "아래(밧줄·아래 발판)", code: "ArrowDown" },
  { id: "interact", label: "대화·상호작용", code: "Space" },
  { id: "jump", label: "점프", code: "AltLeft" },
  { id: "attack", label: "기본 공격", code: "ControlLeft" },
  { id: "skill1", label: "스킬 1", code: "Digit1" },
  { id: "skill2", label: "스킬 2", code: "Digit2" },
  { id: "skill3", label: "스킬 3", code: "Digit3" },
  { id: "skill4", label: "스킬 4", code: "Digit4" },
  { id: "skill5", label: "스킬 5", code: "Digit5" },
  { id: "potion", label: "물약 빠른 사용", code: "KeyZ" },
  { id: "tonic", label: "피로회복제 빠른 사용", code: "KeyX" },
  { id: "scroll", label: "귀환 주문서 사용", code: "KeyC" },
  { id: "quick4", label: "아이템 칸 4(예비)", code: "KeyV" },
  { id: "dash", label: "이동기(Lv.5)", code: "ShiftLeft" },
  { id: "inventory", label: "인벤토리", code: "KeyI" },
  { id: "equipment", label: "장비창", code: "KeyE" },
  { id: "stats", label: "스탯창", code: "KeyS" },
  { id: "worldmap", label: "월드맵", code: "KeyW" },
  { id: "quests", label: "퀘스트창", code: "KeyQ" },
  { id: "skills", label: "스킬창", code: "KeyK" },
  { id: "journal", label: "모험일지·일상 미션", code: "KeyJ" },
  { id: "help", label: "기능 안내", code: "KeyH" },
  { id: "keysettings", label: "키보드 설정", code: "Backslash" }
];
// 오른쪽 Alt/Ctrl, 숫자패드도 같은 동작으로 인정
AU.ALIASES = { ShiftLeft: ["ShiftRight"], AltLeft: ["AltRight"], ControlLeft: ["ControlRight"], Digit1: ["Numpad1"], Digit2: ["Numpad2"], Digit3: ["Numpad3"], Digit4: ["Numpad4"], Digit5: ["Numpad5"], Backslash: ["IntlYen", "IntlBackslash"] };
AU.FIXED_KEYS = { menu: "Escape" };
