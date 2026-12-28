/* 12-09 2막 이후 몬스터 난이도 한곳 조율. 1막(Lv.1~15)은 건드리지 않음.
   기준 캐릭터(그 레벨의 기본 성장 + 남는 점수 STR 6:VIT 4 + 한 단계 전까지 살 수 있는 장비)를 계산해 몬스터 HP·공격력을 정함.
   hits = 기본 공격 몇 대에 쓰러지는가, hurt = 한 대에 기준 캐릭터 HP의 몇 %가 닳는가. 여기 표만 고치면 전체가 바뀜. */
window.AU = window.AU || {};
(function () {
  const C = AU.CONFIG, M = AU.MONSTERS;
  const ROLE = { fast: { hits: 5, hurt: 0.045 }, normal: { hits: 7, hurt: 0.055 }, tank: { hits: 10, hurt: 0.062 }, ranged: { hits: 5, hurt: 0.06 }, boss: { hits: 95, hurt: 0.085 } };   // ranged의 탄은 ×0.75로 들어감
  const TIERS = [[15, "obsidian"], [18, "dawn"], [25, "wind"], [30, "star"], [35, "origin"]], SLOTS = ["sword", "hat", "top", "pants", "boots", "neck"];
  AU.refHero = function (lv) {
    const pts = Math.max(0, lv - 10) + 3, g = { atk: 0, hp: 0, def: 0, crit: 0 }; let set = "obsidian"; for (const [l, n] of TIERS) if (lv >= l + 1) set = n;
    for (const s of SLOTS) { const it = AU.ITEMS[s + "_" + set] || (s === "pants" && AU.ITEMS.pants_sylva); const id = s === "pants" && set === "wind" ? AU.ITEMS.pants_sylva : it; if (id) for (const k in id.stats) g[k] = (g[k] || 0) + id.stats[k]; }
    const P = C.stats.perPoint, STR = 14 + pts * 0.6, VIT = 14 + pts * 0.4, crit = C.combat.baseCrit + 2 + g.crit;
    return { set, atk: C.combat.basePower + STR * P.STR.atk + g.atk, hp: C.combat.baseHp + VIT * P.VIT.hp + g.hp + AU.levelHpBonus(lv), def: VIT * P.VIT.def + g.def, crit };
  };
  /* 12-27 무기점 목록: 지금 막에서 쓸 장비만 보임. 막마다 주인공이 지나는 레벨 [시작, 끝](아래 퀘스트 경험치 기준과 같음)
     보이는 장비 = 막을 시작할 때 이미 입을 수 있는 가장 좋은 한 벌 + 그 막이 끝날 때까지 새로 입게 되는 장비 */
  AU.ACT_LV = { 1: [1, 15], 2: [15, 24], 3: [24, 29], 4: [29, 35], 5: [35, 41], 6: [41, 45], 7: [45, 50] };
  const actOfQuest = (id) => { const c = AU.chapterOf(id), m = !c && AU.QUESTS[id] && /^\[([1-7])막\]/.exec(AU.QUESTS[id].title); return c ? c.act : m ? +m[1] : 1; };
  AU.actNow = function (st) {   // 받은 메인 퀘스트 가운데 가장 뒤의 막. 1막 마지막 퀘스트(q_h1g)를 마치면 2막. 레벨이 그 막을 넘어섰으면 레벨 쪽을 따름
    const q = st.quests || {}; let a = q.q_h1g && q.q_h1g.state === "done" ? 2 : 1;
    for (const id of Object.keys(q)) a = Math.max(a, actOfQuest(id));
    while (AU.ACT_LV[a + 1] && st.level > AU.ACT_LV[a][1]) a++;
    return a;
  };
  AU.shopGear = function (st) {   // 무기점에 보일 물건 id 목록(가방·착용 중인 장비와 강화는 그대로)
    const [lo, hi] = AU.ACT_LV[AU.actNow(st)], ids = AU.SHOP.weapon.buy, lv = (id) => AU.ITEMS[id].reqLv || 1;
    const base = Math.max(...ids.filter((id) => AU.ITEMS[id].type === "equip" && lv(id) <= lo).map(lv));
    return ids.filter((id) => AU.ITEMS[id].type !== "equip" || (lv(id) >= base && lv(id) <= hi));
  };
  // 공격 방식: patterns = lunge 돌진 · chain 두 번 돌진 · slam 내려치기(점프로 피함) · wave 바닥 충격파(점프로 피함) / kite = 거리를 두고 쏨 / recoverT = 돌진 뒤 빈틈
  const T = {
    west_wolf: ["fast"], west_smuggler: ["normal"], quarry_beast: ["tank", { recoverT: 0.9, chargeT: 0.45 }], iron_soldier: ["normal"], iron_keeper: ["normal", { patterns: ["lunge", "chain"] }], black_captain: ["boss"],
    vine_scarecrow: ["normal", { patterns: ["lunge", "chain"] }], lake_spirit: ["ranged", { kite: 150, chase: 420, patterns: ["wave"], proj: "#7CC7F2" }], lantern_moth: ["fast"], marble_sentinel: ["tank", { patterns: ["lunge", "slam"], slamR: 130 }], purge_knight: ["normal", { patterns: ["lunge", "chain"] }], cliff_griffin: ["fast", { patterns: ["chain"], chargeT: 0.36 }], archbishop: ["boss"],
    moss_mushroom: ["ranged", { kite: 110, chase: 380, patterns: ["wave"], proj: "#9BD66B" }], moon_rabbit: ["fast", { chargeT: 0.4 }], mist_stag: ["normal", { chargeT: 0.6, chargeSpd: 3.2, recoverT: 0.8, windT: 0.7 }], frost_crab: ["tank", { patterns: ["lunge", "slam"], slamR: 120 }], root_spider: ["fast", { patterns: ["lunge", "chain"] }], moss_golem: ["tank", { patterns: ["slam", "wave"], slamR: 150, proj: "#9BD66B" }], night_cultist: ["ranged", { kite: 170, chase: 440, patterns: ["wave"], proj: "#6C86E8" }], snow_leopard: ["fast", { patterns: ["chain"], chargeT: 0.36 }], nyktea: ["boss"],
    scorpion: ["normal", { patterns: ["lunge", "chain"] }], scarab: ["tank", { chargeT: 0.7, chargeSpd: 3.6, windT: 0.8, recoverT: 1.1 }], raider: ["normal", { patterns: ["lunge", "chain"] }], grimoire: ["ranged", { kite: 190, chase: 460, patterns: ["wave"], proj: "#8FD0FF" }], star_owl: ["fast", { patterns: ["chain"], chargeT: 0.36 }], salamander: ["normal", { patterns: ["lunge", "wave"], proj: "#FF9A4D" }], forge_golem: ["tank", { patterns: ["slam", "wave"], slamR: 160, proj: "#FF9A4D" }], glass_lynx: ["fast", { patterns: ["lunge", "chain"] }], star_guard: ["normal", { patterns: ["slam", "lunge", "wave"], slamR: 150, proj: "#FFE08A" }], colossus: ["boss"], oneiros: ["boss", { hits: 110 }],
    shade_wolf: ["fast", { patterns: ["lunge", "chain"] }], zealot: ["ranged", { kite: 180, chase: 450, patterns: ["wave"], proj: "#FFF2B0" }], halo_guard: ["tank", { patterns: ["slam", "lunge"], slamR: 150 }], root_worm: ["normal", { patterns: ["lunge", "wave"], proj: "#C9A15A" }], dawn_wisp: ["fast", { patterns: ["chain"], chargeT: 0.36 }],
    ink_shade: ["normal", { patterns: ["lunge", "chain"] }], hero_ghost: ["tank", { patterns: ["slam", "lunge"], slamR: 140 }], abyss_eye: ["ranged", { kite: 200, chase: 480, patterns: ["wave"], proj: "#7A5CC0" }], end_hound: ["fast", { patterns: ["lunge", "chain"], chargeT: 0.34 }], eos: ["boss", { hits: 110 }], shadow_end: ["boss", { hits: 125 }]
  };
  // 12-11 6막
  Object.assign(T, { canal_leech: ["normal", { patterns: ["lunge", "wave"] }], shadow_thief: ["fast", { patterns: ["lunge", "chain"] }], clock_guard: ["tank", { patterns: ["slam", "lunge"], slamR: 150 }], crystal_chimera: ["ranged", { kite: 170, chase: 460, patterns: ["wave"], proj: "#B48CFF" }], shadow_eater: ["boss", { hits: 115 }] });
  // 12-11 7막
  Object.assign(T, { coral_crab: ["normal", { patterns: ["lunge", "slam"], slamR: 120 }], fog_jelly: ["ranged", { kite: 160, chase: 420, patterns: ["wave"], proj: "#9FE3F0" }], drowned_sailor: ["fast", { patterns: ["lunge", "chain"] }], barnacle_golem: ["tank", { patterns: ["slam", "lunge"], slamR: 160 }], phorkys: ["boss", { hits: 125 }] });
  for (const [k, [role, o]] of Object.entries(T)) {
    const m = M[k]; if (!m) continue; const R = Object.assign({}, ROLE[role], o && o.hits ? { hits: o.hits } : {}), h = AU.refHero(m.lv);
    if (o) { const p = Object.assign({}, o); delete p.hits; Object.assign(m, p); }
    m.role = role; m.def = 20; if (role === "tank") m.exp = Math.round(m.exp * 1.35);
    const hit = h.atk * (1 + h.crit / 100 * (C.combat.critMult - 1)) * 100 / 120;
    m.hp = Math.round(hit * R.hits / 10) * 10; m.atk = Math.round(h.hp * R.hurt * (1 + h.def / 100));
  }
  /* 정예: 맵마다 한 마리. 크고 단단하며 보상이 큼. 퀘스트에는 원래 몬스터로 셈 */
  const memo = {};
  AU.eliteOf = function (type) {
    if (memo[type]) return memo[type]; const d = M[type];
    return memo[type] = Object.assign({}, d, { name: "정예 " + d.name, elite: true, atkScale: (d.atkScale || 1) * 1.3, hp: Math.round(d.hp * 3.5), atk: Math.round(d.atk * 1.45), exp: Math.round(d.exp * 4), silver: d.silver.map((v) => v * 4), silverRate: 1, drops: [["potion", 1, 1, 3], ["fatigue_tonic", 0.3]], sw: Math.round(d.sw * 1.3), w: Math.round(d.w * 1.2), h: Math.round(d.h * 1.3), chase: d.chase + 80, respawn: 75 });
  };
  /* 퀘스트 경험치: 필요한 만큼만(3막은 24→29, 4막은 29→35, 5막은 35→41, 6막은 41→45, 7막은 45→50쯤 되도록). 처치 경험치와 합쳐 계산함 */
  for (const [id, q] of Object.entries(AU.QUESTS)) { const k = /^q_ns?[0-9]/.test(id) ? 0.55 : /^q_ds?[0-9]/.test(id) ? 0.25 : /^q_os?[0-9]/.test(id) ? 0.15 : /^q_rs?[0-9]/.test(id) ? 0.12 : /^q_ts?[0-9]/.test(id) ? 0.2 : 0; if (k && q.reward && q.reward.exp) q.reward.exp = Math.round(q.reward.exp * k / 100) * 100; }
})();
