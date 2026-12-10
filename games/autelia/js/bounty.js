/* 12-01 반복 콘텐츠: (1) 선창 길드 '오늘의 의뢰'(매일 3개)·'이번 주 의뢰'(매주 1개), (2) 현실 활동 '연속 기록'.
   - 의뢰는 기존 퀘스트 장치(수락·처치 집계·모으기·보고·추적창)를 그대로 씀. 접수원 다프네(porto_guild)에게서 받고 보고함.
   - 그날 처음 만들 때의 레벨로 의뢰를 정하고 저장(S.bounty)에 남겨, 같은 날에는 내용이 바뀌지 않음(수락한 의뢰가 흔들리지 않게).
   - 날짜·주가 바뀌면 지난 의뢰 기록은 정리함(끝내지 못한 의뢰도 사라짐: "의뢰는 자정에 바뀝니다").
   - 연속 기록: 모험일지의 일상 활동(완료·조금 해 봄) 또는 쉼을 한 날이 이어진 날수. 3·7·14·28일에 처음 닿으면 갤러리 토큰 보상. 압박하지 않는 말투로만 안내. */
window.AU = window.AU || {};
(function () {
  const GIVER = "porto_guild", GATE = "q_guild_rats", MIN_LV = 4;
  // 사냥터 정보: 몬스터 → 맵, 모으는 재료
  const GROUNDS = [
    { mon: "snake", map: "harbor_road", item: "snake_skin", where: "뱀길 마을 쪽 풀숲" },
    { mon: "fox", map: "harbor_road", item: "fur", where: "뱀길 안쪽" },
    { mon: "rat", map: "docks", item: "rat_tooth", where: "선창 외곽" },
    { mon: "crab", map: "docks_inner", item: "crab_claw", where: "선창 안쪽 창고" },
    { mon: "wild_boar", map: "forest", item: "boar_tusk", where: "멧돼지 숲" },
    { mon: "west_wolf", map: "west_pass", item: "wolf_pelt", where: "서부 고갯길", req: "q_w2" },
    { mon: "west_smuggler", map: "west_pass", item: "iron_scrap", where: "서부 고갯길 안쪽", req: "q_w2" },
    { mon: "quarry_beast", map: "west_quarry", item: "iron_scrap", where: "잿빛 채석장", req: "q_w4" },
    { mon: "lantern_moth", map: "west_pilgrim", item: null, where: "순례자의 길", req: "q_x1" },
    { mon: "marble_sentinel", map: "west_cathedral", item: null, where: "정화의 대성당", req: "q_x2" },
    { mon: "moss_mushroom", map: "north_forest", item: null, where: "속삭이는 숲", req: "q_n1" },
    { mon: "mist_stag", map: "north_swamp", item: null, where: "안개 늪", req: "q_n2" },
    { mon: "root_spider", map: "north_root", item: null, where: "세계수의 뿌리", req: "q_n4" },
    { mon: "vine_scarecrow", map: "west_vine", item: null, where: "황금 포도밭", req: "q_w3" },
    { mon: "lake_spirit", map: "west_lake", item: null, where: "거울 호수", req: "q_w3" },
    { mon: "cliff_griffin", map: "west_cliff", item: null, where: "독수리 벼랑", req: "q_x1" },
    { mon: "moon_rabbit", map: "north_flower", item: null, where: "달꽃 들판", req: "q_n1" },
    { mon: "frost_crab", map: "north_coast", item: null, where: "서리 해안", req: "q_n1" },
    { mon: "moss_golem", map: "north_ruin", item: null, where: "요정 옛터", req: "q_n2" },
    { mon: "snow_leopard", map: "north_snow", item: null, where: "눈꽃 산마루", req: "q_n2" },
    { mon: "scorpion", map: "east_pass", item: null, where: "붉은 협곡", req: "q_d1" },
    { mon: "raider", map: "east_camp", item: null, where: "버려진 대상 야영지", req: "q_d2" },
    { mon: "star_owl", map: "east_sky", item: null, where: "하늘 다리", req: "q_d2" },
    { mon: "salamander", map: "east_ash", item: null, where: "재의 벌판", req: "q_d5" },
    { mon: "shade_wolf", map: "o_road", item: null, where: "아르케아 계곡 길", req: "q_o1" },
    { mon: "zealot", map: "o_temple", item: null, where: "천 년 기념 신전", req: "q_o2" },
    { mon: "dawn_wisp", map: "o_meadow", item: null, where: "새벽 들판", req: "q_o7" },
    { mon: "ink_shade", map: "o_sea", item: null, where: "그림자 바다", req: "q_o7" },
    { mon: "canal_leech", map: "r_sewer", item: null, where: "옛 수로", req: "q_r3" },
    { mon: "shadow_thief", map: "r_vault", item: null, where: "잠긴 금고 길", req: "q_r4" },
    { mon: "crystal_chimera", map: "r_lab", item: null, where: "파우스토스의 새 실험실", req: "q_r5" },
    { mon: "coral_crab", map: "t_reef", item: null, where: "안개 산호초", req: "q_t2" },
    { mon: "drowned_sailor", map: "t_wreck", item: null, where: "난파선 무덤", req: "q_t3" },
    { mon: "barnacle_golem", map: "t_cave", item: null, where: "등대 아래 동굴", req: "q_t5" }
  ];
  const STREAK_GOALS = [{ n: 3, tokens: 2 }, { n: 7, tokens: 4 }, { n: 14, tokens: 6 }, { n: 28, tokens: 10 }];

  // 날짜 문자열로 정해지는 난수(같은 날·같은 레벨 구간이면 늘 같은 의뢰)
  function rng(seedStr) { let h = 2166136261; for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
  const has = (id) => !!(AU.MONSTERS[id] && AU.MAPS[GROUNDS.find((g) => g.mon === id).map]);
  const openFor = (g, S) => !g.req || (S && S.quests[g.req] && S.quests[g.req].state === "done");
  function poolFor(lv, S) {
    const ok = GROUNDS.filter((g) => openFor(g, S) && has(g.mon) && AU.MONSTERS[g.mon].lv <= lv + 1);
    const near = ok.filter((g) => AU.MONSTERS[g.mon].lv >= lv - 6);
    return near.length >= 2 ? near : ok.length ? ok : GROUNDS.filter((g) => has(g.mon)).slice(0, 2);
  }
  const silverAvg = (m) => Math.round(((m.silver || [2, 6])[0] + (m.silver || [2, 6])[1]) / 2);
  // 받침에 맞는 조사(을/를): 마지막 글자가 한글이면 받침 유무로, 아니면 '을(를)'
  const eul = (w) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? "을" : "를") : "을(를)"); };

  function killDef(id, g, count, mult, tag) {
    const m = AU.MONSTERS[g.mon];
    return { title: tag + " " + m.name + " " + count + "마리", type: "sub", giver: GIVER, minLevel: MIN_LV, pre: [GATE], bounty: tag, noWhere: true,
      area: g.map, desc: g.where + "의 " + eul(m.name) + " " + count + "마리 처치합니다.", objectives: [{ kind: "kill", target: g.mon, count }],
      offer: [tag === "[이번 주]" ? "이번 주 길드 게시판의 큰 의뢰예요. 한 주 동안 천천히 해 주셔도 돼요." : "오늘 게시판에 올라온 의뢰예요.", g.where + "의 " + eul(m.name) + " " + count + "마리 줄여 주세요. 오늘 안에 못 해도 괜찮아요. 의뢰는 " + (tag === "[이번 주]" ? "월요일" : "자정") + "에 새로 바뀌어요."],
      reminder: [g.where + "의 " + m.name + " " + count + "마리예요."],
      done: ["확인했어요. 오늘도 수고 많으셨어요.", "보수 받으세요. 쉬엄쉬엄 하세요."],
      reward: { exp: Math.round(m.exp * count * mult), silver: silverAvg(m) * count + 20, items: tag === "[이번 주]" ? [["potion", 5]] : [] }, tokens: tag === "[이번 주]" ? 5 : 1 };
  }
  function collectDef(id, g, count) {
    const m = AU.MONSTERS[g.mon], it = AU.ITEMS[g.item]; if (!it) return killDef(id, g, 8, 1.2, "[오늘]");
    return { title: "[오늘] " + it.name + " " + count + "개 모으기", type: "sub", giver: GIVER, minLevel: MIN_LV, pre: [GATE], bounty: "[오늘]", noWhere: true,
      area: g.map, desc: g.where + "의 " + m.name + "에게서 " + eul(it.name) + " " + count + "개 모아 다프네에게 가져갑니다.", objectives: [{ kind: "collect", item: g.item, count }],
      offer: ["상인 조합에서 재료 주문이 들어왔어요.", it.name + " " + count + "개가 필요해요. " + g.where + "의 " + m.name + "에게서 얻을 수 있어요."],
      reminder: [it.name + " " + count + "개예요. " + g.where + "의 " + m.name + "에게서 나와요."],
      done: ["딱 필요한 만큼이네요. 고마워요.", "조합에서 주는 보수예요."],
      reward: { exp: Math.round(m.exp * count * 1.0), silver: silverAvg(m) * count * 2 + 30, items: [] }, tokens: 1 };
  }
  function build(S) {
    const today = AU.dateStr(), week = AU.weekId(), lv = Math.max(MIN_LV, S.level || 1), defs = {};
    const pool = poolFor(lv, S), r = rng(today + "|" + Math.floor(lv / 3));
    const pick = (avoid) => { const c = pool.filter((g) => !avoid.includes(g.mon)); const a = c.length ? c : pool; return a[Math.floor(r() * a.length)]; };
    const g1 = pick([]), g2 = pick([g1.mon]), g3 = pick([g1.mon, g2.mon]);
    // 보상 경험치: 하루 세 의뢰를 합쳐 그 레벨에서 다음 레벨까지의 40% 안팎(사냥 자체 경험치는 별도)
    defs["dq_" + today + "_1"] = killDef("1", g1, AU.MONSTERS[g1.mon].lv <= 3 ? 10 : 8, 0.5, "[오늘]");
    defs["dq_" + today + "_2"] = collectDef("2", g2, 3 + Math.floor(r() * 3));
    defs["dq_" + today + "_3"] = killDef("3", g3, AU.MONSTERS[g3.mon].lv <= 3 ? 12 : 10, 0.5, "[오늘]");
    const big = pool.slice().sort((a, b) => AU.MONSTERS[b.mon].lv - AU.MONSTERS[a.mon].lv)[0];
    defs["wq_" + week] = killDef("w", big, 30, 0.8, "[이번 주]");
    return { v: 3, date: today, week, lv, defs };
  }

  const B = AU.Bounty = {
    isId: (id) => /^(dq|wq)_/.test(id),
    // 저장을 불러온 직후·날짜가 바뀔 때: 오늘·이번 주 의뢰를 준비하고, 지난 의뢰 기록을 정리
    ensure(S) {
      if (!S || !S.quests) return;
      const today = AU.dateStr(), week = AU.weekId();
      let bt = S.bounty && typeof S.bounty === "object" ? S.bounty : null;
      if (!bt || !bt.defs || bt.date !== today || bt.v !== 3) {
        const fresh = build(S), keepWeek = bt && bt.v === 3 && bt.week === week && bt.defs && bt.defs["wq_" + week];
        if (keepWeek) fresh.defs["wq_" + week] = bt.defs["wq_" + week];   // 주간 의뢰는 그 주 안에서는 그대로
        bt = S.bounty = fresh;
      }
      // 지난 의뢰 정리(퀘스트 정의가 없으면 다른 코드가 멈추므로 반드시 먼저)
      for (const id of Object.keys(S.quests)) if (this.isId(id) && !bt.defs[id]) delete S.quests[id];
      for (const id of Object.keys(AU.QUESTS)) if (this.isId(id) && !bt.defs[id]) delete AU.QUESTS[id];
      for (const id of Object.keys(bt.defs)) AU.QUESTS[id] = Object.assign({}, bt.defs[id]);   // 저장본(S.bounty)과 따로 둔 사본(아래에서 대사 계산을 붙여도 저장 내용은 그대로)
      // 다프네가 오늘의 의뢰를 건넬 때: 게시판 현황(오늘 몇 개, 어디까지 했는지)을 먼저 한 줄로 알려 줌
      for (const id of Object.keys(bt.defs)) {
        const q = AU.QUESTS[id]; if (!q || q._sumHooked || !id.startsWith("dq_")) continue;
        const base = Array.isArray(q.offer) ? q.offer.slice() : []; q._sumHooked = true;
        Object.defineProperty(q, "offer", { enumerable: false, configurable: true, get() { const s = B.summary(); return s ? [s].concat(base) : base; } });
      }
      const npc = AU.NPCS[GIVER]; if (npc) npc.quests = npc.quests.filter((id) => !this.isId(id) || bt.defs[id]).concat(Object.keys(bt.defs).filter((id) => !npc.quests.includes(id)));
      this.day = today;
    },
    // 게시판 현황 한 줄: "오늘 게시판 의뢰 3개 — ① 부두 쥐 8마리(끝냄) · ② … (진행 중) · ③ …"
    summary() {
      const S = AU.G && AU.G.S, bt = S && S.bounty; if (!bt || !bt.defs) return "";
      const ids = Object.keys(bt.defs).filter((id) => id.startsWith("dq_")); if (!ids.length) return "";
      const st = (id) => { const s = AU.G.questStatus(id); return s === "done" ? "끝냄" : s === "ready" ? "보고만 남음" : s === "active" ? "진행 중" : ""; };
      return "오늘 게시판 의뢰는 " + ids.length + "개예요 — " + ids.map((id, i) => "①②③④⑤".charAt(i) + " " + bt.defs[id].title.replace("[오늘] ", "") + (st(id) ? "(" + st(id) + ")" : "")).join(" · ");
    },
    // 하루 동안 끝낸 오늘의 의뢰 수(다프네 인사말 등에 씀)
    todayDone(S) { return Object.keys((S.bounty && S.bounty.defs) || {}).filter((id) => id.startsWith("dq_") && S.quests[id] && S.quests[id].state === "done").length; },

    /* ---------- 연속 기록 ---------- */
    days(S) {
      const set = new Set();
      for (const e of (S.missions && S.missions.log) || []) if (e && (e.state === "done" || e.state === "partial") && e.t) set.add(String(e.t).slice(0, 10));
      for (const e of (S.rest && S.rest.log) || []) if (e && e.t) set.add(String(e.t).slice(0, 10));
      return set;
    },
    streak(S) {
      const set = this.days(S), d = new Date(); let n = 0;
      if (!set.has(AU.dateStr(d))) d.setDate(d.getDate() - 1);   // 오늘 아직 안 했어도 어제까지 이어졌으면 끊긴 것이 아님
      while (set.has(AU.dateStr(d))) { n++; d.setDate(d.getDate() - 1); }
      const st = S.streak = S.streak && typeof S.streak === "object" ? S.streak : { best: 0, got: {} };
      if (n > st.best) st.best = n;
      return { now: n, today: set.has(AU.dateStr()), best: st.best, next: (STREAK_GOALS.find((g) => g.n > n) || null) };
    },
    // 연속 날수가 3·7·14·28일에 처음 닿으면 갤러리 토큰 지급(한 사람당 한 번씩)
    checkStreak() {
      const G = AU.G, S = G && G.S; if (!S || !S.missions) return;
      const s = this.streak(S), st = S.streak;
      for (const g of STREAK_GOALS) {
        if (s.now >= g.n && !st.got[g.n]) {
          st.got[g.n] = AU.dateStr(); if (!S.gallery) S.gallery = { tokens: 0, unlocked: [], selected: [], attendance: [] };
          S.gallery.tokens += g.tokens; G.log("일상 활동 " + g.n + "일 연속 기록! 갤러리 토큰 +" + g.tokens);
          G.toast("🌱 일상 활동을 " + g.n + "일 이어서 기록했어요. 갤러리 토큰 +" + g.tokens, "good"); G.save("streak");
        }
      }
    }
  };

  /* ---------- 기존 장치에 연결 ---------- */
  function hook() {
    const G = AU.G; if (!G || G._bountyHooked) return; G._bountyHooked = true;
    const init = G.init; G.init = function (state) { try { B.ensure(state); } catch (e) { console.warn("[의뢰] 준비 실패", e); } return init.apply(this, arguments); };
    const turnIn = G.turnIn; G.turnIn = function (id) {
      const q = AU.QUESTS[id], ok = turnIn.apply(this, arguments);
      if (ok && q && q.bounty && q.tokens) { const S = this.S; if (!S.gallery) S.gallery = { tokens: 0, unlocked: [], selected: [], attendance: [] }; S.gallery.tokens += q.tokens; this.toast("갤러리 토큰 +" + q.tokens, "good"); this.save("bounty"); }
      return ok;
    };
    // 밤을 넘겨 켜 둔 경우: 날짜가 바뀌면 의뢰를 새로 준비
    setInterval(() => { try { if (G.S && B.day && B.day !== AU.dateStr()) { B.ensure(G.S); G.toast("새로운 오늘의 의뢰가 선창 길드 게시판에 올라왔어요.", "info"); G.changed(); } } catch (e) { /* 무시 */ } }, 60000);
    if (AU.Ev) AU.Ev.on("saved", (d) => { if (d && (d.reason === "mission" || d.reason === "rest" || /mission|rest/.test(String(d.reason)))) B.checkStreak(); });
  }
  if (AU.G) hook(); else document.addEventListener("DOMContentLoaded", hook);

  /* ---------- 모험일지 ▸ 일상 활동: 연속 기록 표시 ---------- */
  function hookUi() {
    const R = AU.UI && AU.UI.renders; if (!R || !R.journal || R._streakHooked) return; R._streakHooked = true;
    const orig = R.journal;
    R.journal = function (b) {
      const out = orig.apply(this, arguments);
      try {
        if ((AU.UI.tab.jg || "game") === "real" && AU.G.S.flags.missionsUnlocked) {
          const s = B.streak(AU.G.S), band = b.querySelector(".realband");
          const el = document.createElement("div"); el.className = "streakband";
          el.innerHTML = "<b>🌱 연속 기록 " + s.now + "일</b><span>" + (s.today ? "오늘도 기록했어요." : s.now ? "오늘 하나만 해도 이어져요." : "오늘 하나 해 보면 1일째가 돼요.") + "</span><span class=\"sb-r\">" + (s.next ? s.next.n + "일 이어지면 갤러리 토큰 +" + s.next.tokens : "28일을 모두 이어 왔어요!") + " · 최고 " + s.best + "일</span>";
          if (band && band.parentNode) band.parentNode.insertBefore(el, band.nextSibling); else b.prepend(el);
        }
      } catch (e) { /* 표시 실패는 무시 */ }
      return out;
    };
  }
  if (AU.UI) hookUi(); else document.addEventListener("DOMContentLoaded", hookUi);
})();
