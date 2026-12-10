/* 핵심 장치: 이미지 로더(누락 대비), 저장소 어댑터, 게임 상태, 능력치 계산, 키 입력.
   이전 아스텔리아 시제품의 구조(이름 기반 이미지 로더, 물리 키 기준 입력, 설정 저장)를 이어받아 다듬었습니다. */
window.AU = window.AU || {};
(function () {
  const C = AU.CONFIG;

  /* ---------- 이미지 로더: 파일이 없어도 게임은 멈추지 않음 ---------- */
  AU.Img = {
    map: {}, missing: new Set(),
    load() {
      for (const [key, spec] of Object.entries(AU.ASSETS)) {
        const im = new Image(); const rec = { image: im, ok: false, frames: spec.frames || 1 };
        im.onload = () => { rec.ok = true; rec.done = true; if (!rec.orig) rec.orig = im; if (AU.Tint) AU.Tint.onLoaded(key); const w = rec.waiters; rec.waiters = null; if (w) w.forEach((f) => { try { f(); } catch (e) { /* 무시 */ } }); };
        im.onerror = () => { rec.done = true; if (spec.optional) { console.info("[아우텔리아] 선택 그림 없음(임시 도형으로 표시):", spec.path); return; } this.missing.add(key); console.warn("[아우텔리아] 이미지 누락, 대체 그래픽으로 표시:", spec.path); };
        im.src = spec.path; this.map[key] = rec;
      }
    },
    // 그림이 모두 불러와질 때까지(성공이든 실패든) 기다림. 느린 접속에서 장면이 대체 그림(옛 주민 그림)으로 만들어지는 것을 막음
    whenSettled(match, maxMs) {
      const keys = Object.keys(this.map).filter((k) => match(k));
      const open = () => keys.filter((k) => !(this.map[k].done));
      return new Promise((res) => { const t0 = Date.now(); const tick = () => { if (!open().length || Date.now() - t0 > (maxMs || 10000)) res(open().length); else setTimeout(tick, 80); }; tick(); });
    },
    has(key) { return !!(this.map[key] && this.map[key].ok); },
    /* 아직 불러오는 중인 그림이 도착하면 fn 실행(대화창이 대체 그림으로 굳는 것을 막음). 이미 끝났으면 false */
    onReady(key, fn) { const r = this.map[key]; if (!r || r.done) return false; (r.waiters = r.waiters || []).push(fn); return true; },
    get(key) { return this.map[key] && this.map[key].image; }
  };

  /* ---------- 저장소 어댑터: localStorage가 막혀 있으면 메모리로 대체하고 사용자에게 알림 ---------- */
  AU.Store = {
    ns: "local", memory: {}, persistent: true,
    k(key) { return key + ":" + this.ns; },
    get(key) {
      try { const v = localStorage.getItem(this.k(key)); return v == null ? null : JSON.parse(v); }
      catch (e) { this.persistent = false; const v = this.memory[this.k(key)]; return v == null ? null : JSON.parse(v); }
    },
    set(key, val) {
      const s = JSON.stringify(val);
      try { localStorage.setItem(this.k(key), s); this.persistent = true; }
      catch (e) { this.persistent = false; this.memory[this.k(key)] = s; }
      if (this.onSet && key !== "autelia.syncAt") { try { this.onSet(key); } catch (e) { /* 계정 동기화 실패는 게임에 영향 없음 */ } }   // 11-30 계정(서버) 저장용 알림
    },
    remove(key) { try { localStorage.removeItem(this.k(key)); } catch (e) { /* 무시 */ } delete this.memory[this.k(key)]; }
  };

  /* ---------- 날짜 도구: 주 단위 갱신용(월요일 시작) ---------- */
  AU.weekId = function (d = new Date()) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = (t.getDay() + 6) % 7; // 월=0
    t.setDate(t.getDate() - day);
    return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  };
  AU.dateStr = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  /* ---------- 새 게임 상태 ---------- */
  AU.newState = function () {
    const st = {
      v: C.save.version, level: 1, exp: 0, job: "apprentice", jobChanged: false,
      stats: Object.assign({}, C.stats.base), alloc: { STR: 0, VIT: 0, AGI: 0, DEX: 0, WIL: 0 },
      freePoints: 0, trainingPoints: 0, gateBand: 0,
      outfit: { head: null, top: "basic", bottom: "basic", shoes: "basic", cloak: null }, // 옷 변경 준비(착용 중인 외형 아이템 id, 지금은 기본만)
      hp: 1, fatigue: 0, fatigueMax: C.fatigue.max, fatigueWeek: AU.weekId(), rest: { done: {}, log: [], silverToday: { d: "", n: 0 } },
      silver: 0, inv: {}, equip: { weapon: null, hat: null, top: null, bottom: null, shoes: null, neck: null },   // 11-30 장비 칸 6개(무기·모자·상의·하의·신발·목걸이)
      map: "pro_temple", x: AU.MAPS.pro_temple.start, visited: { pro_temple: true },
      profile: { name: "", gender: "" }, // 캐릭터 설정(닉네임·모습). 신규 시작 때 정함. 비어 있으면 기본값(주인공·남성형)
      prologue: { state: "NOT_STARTED", flags: {}, seen: {} }, // 신규 시작은 프롤로그부터. 기본 소지품(회복약)은 프롤로그 완료 시 지급
      quests: {}, skills: { unlocked: [], slots: [null, null, null, null, null] },
      flags: { missionsUnlocked: false, guideMet: false },
      missions: { states: {}, weekId: AU.weekId(), weekPoints: 0, log: [] },
      journal: [{ t: AU.dateStr(), text: "모험을 시작했습니다." }],
      mind: { checkins: [], last: null, snap: null }, mindStats: { P: 0, E: 0, R: 0, M: 0, A: 0 }, gallery: { tokens: 0, unlocked: [], selected: [], attendance: [] }, playSec: 0, savedAt: null
    };
    st.hp = AU.derive(st).maxHp;
    return st;
  };

  /* ---------- 능력치 계산: 스탯 → 전투 능력치 ---------- */
  AU.statTotal = (st, k) => st.stats[k] + st.alloc[k];
  /* 12-11 장비 강화: 강화 단계마다 그 장비 기본 능력치의 10%씩(0이 아닌 능력치는 최소 1) 더해짐. +5·+10에서 치명/회피 +1 보너스 */
  AU.enhBonus = function (id, lv) {
    const it = AU.ITEMS[id], o = {}; if (!it || !it.stats || !(lv > 0)) return o;
    for (const [k, v] of Object.entries(it.stats)) { if (!v) continue; o[k] = (k === "crit" || k === "dodge") ? 0 : Math.max(1, Math.round(v * 0.1)) * lv; }
    const ms = (lv >= 5 ? 1 : 0) + (lv >= 10 ? 1 : 0); if (ms) { if (it.slot === "weapon" || it.slot === "neck") o.crit = (o.crit || 0) + ms; else o.dodge = (o.dodge || 0) + ms; }
    for (const k of Object.keys(o)) if (!o[k]) delete o[k];
    return o;
  };
  AU.enhLv = (st, id) => (st && st.enh && st.enh[id]) | 0;
  AU.equipBonus = function (st, override) {
    const eq = Object.assign({}, st.equip, override || {});
    const b = { atk: 0, hp: 0, dodge: 0, crit: 0, def: 0 };
    for (const slot of Object.keys(eq)) {
      const it = eq[slot] && AU.ITEMS[eq[slot]];
      if (it && it.stats) for (const [k, v] of Object.entries(it.stats)) b[k] = (b[k] || 0) + v;
      if (it) for (const [k, v] of Object.entries(AU.enhBonus(eq[slot], AU.enhLv(st, eq[slot])))) b[k] = (b[k] || 0) + v;
    }
    return b;
  };
  /* 12-11 물약 효과(버프): st.buffs = { atk:{v, until}, def:{...}, ... } (until = Date.now() 기준 ms). 지난 것은 무시 */
  AU.buffOf = (st, k) => { const b = st && st.buffs && st.buffs[k]; return b && b.until > Date.now() ? b.v : 0; };
  // 레벨에 따른 최대 HP 보너스(스탯과 별개): 레벨마다 (base + 레벨÷every)씩 쌓임 — 레벨이 오를수록 상승폭이 조금씩 커짐
  AU.levelHpBonus = (level) => { const g = C.levels.hpGain; let t = 0; for (let l = 2; l <= (level || 1); l++) t += g.base + Math.floor(l / g.every); return t; };
  AU.derive = function (st, opts = {}) {
    const P = C.stats.perPoint, eq = AU.equipBonus(st, opts.equip);
    const tot = (k) => (opts.stats ? opts.stats[k] : AU.statTotal(st, k));
    const eff = Math.min(C.stats.maxEfficiency, tot("WIL") * P.WIL.eff);
    const gd = st.job === "guardian";   // 12-10 수호기사(2차 전직): 최대 HP +10%, 방어력 +20
    return {
      atk: Math.round((C.combat.basePower + tot("STR") * P.STR.atk + eq.atk) * (1 + AU.buffOf(st, "atk") / 100)),   // 12-11 힘의 물약: 공격력 +%
      maxHp: Math.round((C.combat.baseHp + tot("VIT") * P.VIT.hp + eq.hp + AU.levelHpBonus(st.level)) * (gd ? 1.1 : 1)),
      dodge: +(tot("AGI") * P.AGI.dodge + eq.dodge + AU.buffOf(st, "dodge")).toFixed(2),
      crit: +(C.combat.baseCrit + tot("DEX") * P.DEX.crit + eq.crit + AU.buffOf(st, "crit")).toFixed(2),
      def: Math.round(tot("VIT") * (P.VIT.def || 0) + eq.def + (gd ? 20 : 0) + AU.buffOf(st, "def")),   // 11-30 방어력: 받는 피해 × 100/(100+방어력)
      eff: +eff.toFixed(2), costMult: 1 - eff / 100
    };
  };
  AU.expToNext = (level) => Math.round(C.exp.base * Math.pow(level, C.exp.exponent));
  AU.levelCap = (st) => (st.jobChanged ? C.exp.maxLevel : C.levels.capWithoutJob);
  AU.jobName = (st) => AU.JOBS[st.job].name;

  /* ---------- 키 입력: 물리 키(code) 기준, 설정에서 변경 가능 ---------- */
  AU.Input = {
    held: new Set(), bindings: {}, reverse: {}, handlers: [], blocked: () => false, rawHandlers: [],
    reset() { this.bindings = Object.fromEntries(AU.ACTIONS.map((a) => [a.id, a.code])); this.rebuild(); },
    load(saved) {
      this.reset();
      if (saved && typeof saved === "object") {
        // 11-24 칸 확장: 예전 기본키(물약 4·귀환 5)를 저장해 둔 경우는 새 기본키(Z·C)로 옮김(스킬 4·5와 겹치지 않게)
        if (saved.skill4 == null && saved.potion === "Digit4") delete saved.potion; if (saved.skill5 == null && saved.scroll === "Digit5") delete saved.scroll;
        for (const a of AU.ACTIONS) { const v = saved[a.id]; if (typeof v === "string" && (v === "" || /^[A-Za-z0-9]{2,20}$/.test(v))) this.bindings[a.id] = v; }   // 12-10 "" = 키를 비워 둔 기능(키보드 판에서 빼낸 것)
        // 중복이 섞여 있으면 기본값으로 되돌림
        const codes = Object.values(this.bindings).filter(Boolean); if (new Set(codes).size !== codes.length) this.reset();
      }
      this.rebuild();
    },
    rebuild() {
      this.reverse = {};
      for (const a of AU.ACTIONS) {
        const code = this.bindings[a.id]; if (!code) continue;
        for (const c of [code].concat(AU.ALIASES[code] || [])) this.reverse[c] = a.id;
      }
    },
    codesOf(id) { const c = this.bindings[id]; if (!c) return []; return [c].concat(AU.ALIASES[c] || []); },
    isHeld(id) { return this.codesOf(id).some((c) => this.held.has(c)); },
    conflict(id, code) { if (!code) return null; return AU.ACTIONS.find((a) => a.id !== id && this.bindings[a.id] === code) || null; },
    attach() {
      const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      window.addEventListener("keydown", (e) => {
        if (e.isComposing) return;
        if (typing(e) && e.code !== "Escape") return;
        for (const h of this.rawHandlers) if (h(e) === true) { e.preventDefault(); return; }
        const act = this.reverse[e.code], isMenu = e.code === AU.FIXED_KEYS.menu;
        const stop = act || isMenu || ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "AltLeft", "AltRight", "Tab"].includes(e.code);
        if (stop) e.preventDefault();
        if (!e.repeat) this.held.add(e.code); else if (!this.held.has(e.code)) this.held.add(e.code);
        if (e.repeat) return;
        const id = isMenu ? "menu" : act;
        if (id) for (const h of this.handlers) h(id, e);
      }, { capture: true });
      window.addEventListener("keyup", (e) => {
        this.held.delete(e.code);
        if (e.code === "AltLeft" || e.code === "AltRight") e.preventDefault(); // Alt 단독 입력이 브라우저 메뉴를 여는 것을 막음
      }, { capture: true });
      window.addEventListener("blur", () => this.held.clear());
    }
  };
})();
