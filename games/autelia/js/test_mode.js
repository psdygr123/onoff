/* 관리자용 장면 이동(시험 모드). 장면 목록은 test_scenes.js.
   - 보이는 조건: 온앤오프가 알려 준 계정 종류가 "admin"일 때만(플랫폼 밖에서는 내 컴퓨터 localhost에서만).
     주소·키·저장소에 무엇을 적어도 일반·체험·로그아웃 상태에서는 열리지 않음(이동표가 있어도 관리자 확인에 실패하면 버림).
   - 이동 방법: '이동표'를 한 장 남기고 게임을 새로 엶 → 이전 장면의 타이머·적·창·음악이 하나도 남지 않음.
     이동표는 한 번 쓰면 사라져서, 그냥 새로고침하면 언제나 원래 캐릭터로 돌아옴.
   - 시험 저장: 시험 모드에서는 저장이 메모리에만 남음. 원래 저장(기기·서버)·설문·사진·행동 기록·토큰에는 아무것도 쓰지 않음.
   - 장면의 상태는 장(章) 순서대로 퀘스트를 실제 규칙(systems.js)으로 마쳐서 만듦 → 앞으로든 뒤로든 같은 장면은 늘 같은 상태. */
window.AU = window.AU || {};
(function () {
  "use strict";
  const TICKET = "autelia.testjump", TICKET_MS = 120000;
  const READ_REAL = ["autelia.settings", "autelia.introSeen", "autelia.winPos"];   // 시험 중에도 읽기만 하는 내 설정(소리·키·창 위치)
  const M = () => AU.main;
  const el = (t, a, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a || {})) { if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k === "onclick") e.onclick = v; else e.setAttribute(k, v); } for (const x of c.flat(Infinity)) if (x != null) e.append(x); return e; };

  const T = AU.Test = {
    on: false, scene: null, panel: null, leaving: false,

    /* ---------- 누가 쓸 수 있나 ---------- */
    allowed() {
      const m = M(); if (!m || m.galleryOnly) return false;
      if (m.embedded) return m.role() === "admin" && !!location.origin && location.origin !== "null";
      return m.isLocalHost();
    },

    /* ---------- 이동 ---------- */
    pending() { try { return !!sessionStorage.getItem(TICKET); } catch (e) { return false; } },
    go(id) {
      if (!this.allowed() || !this.find(id)) return false;
      try { sessionStorage.setItem(TICKET, JSON.stringify({ v: 1, scene: id, at: Date.now(), who: AU.Store.ns })); } catch (e) { return false; }
      return this.reload();
    },
    restart() { return this.on && this.scene ? this.go(this.scene.id) : false; },
    leave() { if (!this.on) return false; try { sessionStorage.removeItem(TICKET); } catch (e) { /* 무시 */ } return this.reload(); },
    reload() {
      const m = M(); if (this.leaving) return true;   // 연달아 눌러도 다시 여는 것은 한 번(마지막에 고른 장면으로)
      if (!this.on && m.running && !m.resetting) { AU.G.save("autosave"); m.cloudPush(); }   // 원래 캐릭터로 놀던 중이면 창을 닫을 때처럼 그 자리까지 저장
      this.leaving = true; m.resetting = true; location.reload(); return true;
    },
    /* 게임을 열 때 한 번: 이동표를 꺼내 버리고, 관리자이고 같은 계정의 새 이동표일 때만 시험 모드로 들어감 */
    arm() {
      if (this.on) return true;
      let t = null; try { t = JSON.parse(sessionStorage.getItem(TICKET) || "null"); sessionStorage.removeItem(TICKET); } catch (e) { t = null; }
      if (!t || t.v !== 1 || !this.allowed() || t.who !== AU.Store.ns || !(Math.abs(Date.now() - t.at) < TICKET_MS)) return false;
      const sc = this.find(t.scene); if (!sc) return false;
      this.scene = sc; this.on = true; this.sandbox(); return true;
    },

    /* ---------- 시험 저장: 읽고 쓰는 길을 모두 메모리로 돌림 ---------- */
    sandbox() {
      const St = AU.Store, box = new Map(), real = St.get.bind(St), m = M();
      const slot = real("autelia.active"), raw = real(m.slotKey(m.SLOTS.includes(slot) ? slot : 1));
      this.profile = raw && raw.profile ? JSON.parse(JSON.stringify(raw.profile)) : null;   // 이름·모습만 빌려 옴
      St.get = (k) => (box.has(k) ? JSON.parse(box.get(k)) : READ_REAL.includes(k) ? real(k) : null);
      St.set = (k, v) => { box.set(k, JSON.stringify(v === undefined ? null : v)); };
      St.remove = (k) => { box.delete(k); };
      St.onSet = null;
      // 이중 잠금: AU.Store를 거치지 않는 코드가 생겨도 이 창에서는 기기 저장소와 사진 보관함에 쓰지 못함
      const P = Storage.prototype, L = window.localStorage;
      for (const f of ["setItem", "removeItem", "clear"]) { const o = P[f]; P[f] = function () { if (this === L) return undefined; return o.apply(this, arguments); }; }
      if (window.IDBObjectStore) for (const f of ["add", "put", "delete", "clear"]) IDBObjectStore.prototype[f] = function () { throw new DOMException("시험 모드에서는 사진을 저장하지 않아요.", "ReadOnlyError"); };
      // 플랫폼으로 보내는 것: 준비 신호와 나가기만(진행률·행동 기록·계정 저장·토큰은 보내지 않음)
      const post = m.post; m.post = (type, payload) => { if (type === "ready" || type === "exit") post(type, payload); };
      m.cloudLoad = m.cloudPush = m.reportProgress = () => {};
    },

    /* ---------- 장면 목록: 장마다 퀘스트에서 저절로 만든 것 + test_scenes.js에 적은 것 ---------- */
    list() {
      if (this._list) return this._list;
      const out = [], extra = AU.TEST_SCENES || [];
      for (const s of extra) if (s.group === "pro") out.push(Object.assign({}, s));
      AU.CHAPTERS.forEach((c) => {
        const group = c.act + "-" + c.ch, mine = extra.filter((s) => c.ids.includes(s.quest || s.after));
        c.ids.forEach((q) => {
          const Q = AU.QUESTS[q]; if (!Q) return;
          const auto = AU.CHAPTERS.some((x) => x.ids.some((i) => AU.QUESTS[i] && AU.QUESTS[i].next === q));   // 앞 퀘스트에서 바로 이어지면 '의뢰 받기' 장면이 없음
          const add = (at, name) => out.push({ id: q + ":" + at, group, quest: q, at, name, auto: true });
          if (!auto) add("offer", "의뢰 받기 앞"); add("active", "진행 중"); if (!Q.autoDone && !mine.some((s) => s.quest === q && s.at === "ready")) add("ready", "보고 앞");
          for (const s of mine) if ((s.quest || s.after) === q) out.push(Object.assign({}, s, { group, own: q }));
        });
      });
      for (const s of extra) if (s.group && s.group !== "pro") out.push(Object.assign({}, s));
      return this._list = out;
    },
    find(id) { return typeof id === "string" ? this.list().find((s) => s.id === id) || null : null; },
    titleOf(s) {
      const q = s.own || s.quest, c = q && AU.chapterOf(q), t = q && AU.QUESTS[q] ? AU.QUESTS[q].title : "";
      return (c ? c.act + "막 " + c.ch + "장 · " : s.group === "pro" ? "프롤로그 · " : "옛 이야기 · ") + (s.auto ? t + " (" + s.name + ")" : s.name);
    },

    /* ---------- 상태 만들기 ---------- */
    chain() { return AU.CHAPTERS.flatMap((c) => c.ids).filter((id) => AU.QUESTS[id]); },
    levelTo(n) { const G = AU.G, to = Math.min(n || 1, AU.levelCap(G.S)); for (let i = 0; G.S.level < to && i < 60; i++) G.gainExp(Math.max(1, AU.expToNext(G.S.level) - G.S.exp), "test"); },
    begin(id) {   // 의뢰를 받은 상태로
      const G = AU.G, S = G.S, q = AU.QUESTS[id]; if (S.quests[id]) return;
      if (q.before && !S.flags["choice_" + q.before.id]) S.flags["choice_" + q.before.id] = q.before.options[0].flag;   // 의뢰를 받기 전에 고르는 갈림길
      this.levelTo(q.minLevel); if (G.startQuest(id)) return;
      S.quests[id] = { state: "active", prog: q.objectives.map(() => 0), spots: {}, at: Date.now() };
      for (const [it] of q.takeItems || []) delete S.inv[it];
      for (const [it, n] of q.startItems || []) S.inv[it] = (S.inv[it] || 0) + n;
    },
    /* 목표를 채움. upto: 앞에서부터 몇 번째 목표까지(없으면 전부). 잡은 적의 경험치·은화도 평범하게 플레이한 만큼 넣음 */
    fulfil(id, upto) {
      const G = AU.G, S = G.S, q = AU.QUESTS[id], r = S.quests[id];
      q.objectives.forEach((o, i) => {
        if (upto != null && i >= upto) return;
        if (o.kind === "kill" || o.kind === "collect") {
          const type = o.kind === "kill" ? o.target : (Object.keys(AU.MONSTERS).find((k) => (AU.MONSTERS[k].drops || []).some((d) => d[0] === o.item)) || ""), d = AU.MONSTERS[type], n = o.kind === "kill" ? o.count : q.objectives.some((x) => x.kind === "kill") ? 0 : o.count * 2;
          if (d) { G.gainExp((d.exp || 0) * n, "test"); G.gainSilver(Math.round((d.silver ? (d.silver[0] + d.silver[1]) / 2 : 0) * (d.silverRate == null ? 1 : d.silverRate) * n)); if (d.boss) S.flags["boss_" + type] = true; }
        }
        if (o.kind === "collect") S.inv[o.item] = Math.max(S.inv[o.item] || 0, o.count);
        if (o.kind === "deliver") delete S.inv[o.item];
        if (o.kind === "choice" && !S.flags["choice_" + o.id]) S.flags["choice_" + o.id] = q.choice.options[0].flag;
        if (o.targets) o.targets.forEach((t) => { r.spots[t] = true; });
        r.prog[i] = o.targets ? o.targets.length : o.count || 1;
      });
      if (upto == null) { const x = (AU.TEST_DONE || {})[id] || {}; Object.assign(S.flags, x.flags || {}); for (const it of x.items || []) S.inv[it] = S.inv[it] || 1; if (q.area) S.visited[q.area] = true; }
    },
    finish(id, flags) {
      const S = AU.G.S; this.begin(id); Object.assign(S.flags, flags || {}); if (S.quests[id].state === "done") return;
      this.fulfil(id); S.quests[id].state = "ready"; AU.G.turnIn(id); this.gear();
    },
    /* 그때까지 번 은화로 살 수 있는 장비를 사서 끼고, 남은 스탯 포인트는 힘·체력에 반씩 */
    gear() {
      const G = AU.G, S = G.S, val = (id) => (id ? Object.entries(AU.ITEMS[id].stats || {}).reduce((a, [k, v]) => a + v * (k === "hp" ? 0.1 : 1), 0) : -1);
      const wear = (id) => { const it = AU.ITEMS[id]; if (it && it.type === "equip" && (!it.reqLv || S.level >= it.reqLv) && val(id) > val(S.equip[it.slot])) G.equip(id); };
      Object.keys(S.inv).forEach(wear);
      const shop = AU.shopGear ? AU.shopGear(S) : AU.SHOP.weapon.buy;
      for (const slot of Object.keys(S.equip)) {
        const best = shop.filter((id) => { const it = AU.ITEMS[id]; return it.type === "equip" && it.slot === slot && (!it.reqLv || S.level >= it.reqLv) && it.buy + 60 <= S.silver && val(id) > val(S.equip[slot]); }).sort((a, b) => val(b) - val(a))[0];
        if (best) { S.silver -= AU.ITEMS[best].buy; G.giveItem(best, 1, true); G.equip(best); }
      }
      const n = G.pool(); if (n > 0) G.applyAllocation({ STR: Math.ceil(n / 2), VIT: Math.floor(n / 2) });
    },
    /* 알림·저장·안내창 없이 fn 실행 */
    quiet(fn) {
      const G = AU.G, Ev = AU.Ev, old = { emit: Ev.emit, toast: G.toast, save: G.save, changed: G.changed, Guide: AU.Guide, EquipTour: AU.EquipTour, RealBridge: AU.RealBridge };
      Ev.emit = () => {}; G.toast = G.save = G.changed = () => {}; AU.Guide = AU.EquipTour = AU.RealBridge = null;
      try { return fn(); } finally { Ev.emit = old.emit; G.toast = old.toast; G.save = old.save; G.changed = old.changed; AU.Guide = old.Guide; AU.EquipTour = old.EquipTour; AU.RealBridge = old.RealBridge; }
    },
    build(sc) {
      const G = AU.G, S = G.S, P = AU.Prologue, F = S.flags;
      S.profile = AU.Profile.clean(this.profile || { name: "시험이", gender: "m" }); if (!S.profile.name) S.profile.name = "시험이"; if (!S.profile.gender) S.profile.gender = "m";
      // 처음 한 번씩 뜨는 사용법 안내는 이미 본 것으로(장면을 가리지 않게)
      for (const k of ["gd_item", "gd_equip", "gd_levelup", "gd_skill", "gd_quest", "gd_map", "gd_dash", "gd_stat", "gdw_inventory", "gdw_equipment", "gdw_stats", "gdw_skills", "gdw_quests", "gdw_worldmap", "gdw_journal", "gdw_shop", "equipTourSeen", "journalTourSeen", "firstDoneGuideSeen", "fatigueGuideSeen", "fatigueTip", "tipAct", "tipDlg", "realBridgeIntroSeen", "yard_hint"]) F[k] = true;
      for (const id of Object.keys(AU.MAPS)) if (AU.MAPS[id].stealth) F["stealthGuide_" + id] = F[AU.UI.stealthGuideKey(id)] = true;
      if (sc.pro != null) { S.prologue.state = P.ORDER[sc.pro]; P.devPrepare(sc.pro); return; }
      for (const o of P.OWN) for (const f of o.flags) S.prologue.flags[f] = true;
      Object.assign(S.prologue, { state: "COMPLETED" }); Object.assign(S.inv, { potion: 2, metal_fragment: 1, carpenter_bag: 1 });
      S.visited.porto = true; S.map = "porto"; S.x = AU.MAPS.porto.start; G.unlockRealMissions(false);
      const to = sc.after || sc.quest, ids = to ? this.chain() : this.chain().filter((id) => AU.chapterOf(id).act === 1), n = to ? ids.indexOf(to) : ids.length;   // 옛 이야기는 1막까지만 마친 상태에서 갈라짐
      for (let i = 0; i < n; i++) this.finish(ids[i]);
      if (sc.after) this.finish(sc.after, sc.flags);
      else if (sc.quest) {
        this.levelTo(AU.QUESTS[sc.quest].minLevel);
        if (sc.at !== "offer") { this.begin(sc.quest); if (sc.at === "ready") { Object.assign(F, sc.flags || {}); this.fulfil(sc.quest); S.quests[sc.quest].state = "ready"; } else if (sc.upto) this.fulfil(sc.quest, sc.upto); }
        for (const s of sc.spots || []) S.quests[sc.quest].spots[s] = true;
      }
      Object.assign(F, sc.flags || {}); for (const it of sc.items || []) S.inv[it] = S.inv[it] || 1;
      if (sc.legacy) sc.legacy();
      this.gear(); S.fatigue = 0; S.hp = G.d().maxHp;
    },
    /* 어디에 서서 시작할지: 장면에 적힌 곳 → 말 걸 사람 옆 → 조사할 곳 앞 → 그 지역 입구 */
    place(sc) {
      const S = AU.G.S, q = AU.QUESTS[sc.quest], rec = S.quests[sc.quest];
      if (sc.map) return { map: sc.map, x: sc.x != null ? sc.x : this.entry(sc.map) };
      const npc = (id) => { const map = AU.UI.npcMap(id), n = map && AU.MAPS[map].npcs.find((v) => v.id === id); return n ? { map, x: Math.max(60, n.x - 100) } : null; };
      if (q) {
        if (!rec) return npc(q.giver) || { map: q.area, x: this.entry(q.area) };
        if (rec.state === "ready") return npc(q.turnIn || q.giver) || { map: q.area, x: this.entry(q.area) };
        const i = q.objectives.findIndex((o, k) => !AU.G.objectiveDone(q, rec, k)), o = q.objectives[i];
        if (o && /^(talk|deliver|choice)$/.test(o.kind)) { const p = npc(o.target); if (p) return p; }
        if (o && o.targets) for (const [map, m] of Object.entries(AU.MAPS)) { const s = (m.spots || []).find((v) => o.targets.includes(v.id) && !rec.spots[v.id]); if (s) return { map, x: m.stealth || (m.hidden && m.start != null) ? this.entry(map) : Math.max(60, s.x - 160) }; }
        if (q.area && AU.MAPS[q.area]) return { map: q.area, x: this.entry(q.area) };
      }
      return { map: S.map, x: S.x };
    },
    entry(map) {
      const m = AU.MAPS[map]; if (m.stealthMission) return m.stealthMission.start; if (m.start != null) return m.start;
      const far = this.farFromTown(); let best = null;   // 마을 쪽에서 걸어 들어오는 문 앞
      for (const [id, o] of Object.entries(AU.MAPS)) for (const p of o.portals || []) if (p.to === map && o !== m && p.toX != null) { const d = far[id] == null ? 99 : far[id]; if (!best || d < best.d) best = { d, x: p.toX }; }
      return best ? best.x : 120;
    },

    farFromTown() {
      const d = { porto: 0 }, q = ["porto"];
      while (q.length) { const a = q.shift(); for (const [x, y] of AU.AREA_LINKS) for (const [f, t] of [[x, y], [y, x]]) if (f === a && d[t] == null) { d[t] = d[a] + 1; q.push(t); } }
      return d;
    },

    /* ---------- 시작(제목 화면 대신) ---------- */
    async start() {
      if (!this.on) return; const sc = this.scene, G = AU.G, W = AU.World, P = AU.Prologue, m = M(), cover = el("div", { class: "testcover", text: "시험 장면을 준비하고 있어요…" });
      this.stage().append(cover); this.bar(); document.getElementById("title").classList.add("hidden");
      await new Promise((r) => setTimeout(r, 260));   // 막마다 있는 "맵에 들어오면 대사" 장치가 켜질 때까지(파일을 읽은 뒤 0.2초). 그림이 이미 받아져 있으면 이보다 빨리 시작해 첫 대사가 빠졌음
      try { this.quiet(() => this.build(sc)); } catch (e) { console.error("[시험 모드] 장면을 만들지 못했습니다:", sc.id, e); }
      AU.Profile.apply(); G.syncUnlockedState();
      window.focus(); m.running = true;
      if (sc.pro != null) P.onGameStart();
      else { if (!sc.legacy) { const at = this.place(sc); W.enterMap(at.map, at.x); W.player.dir = at.x > W.map.width - 400 ? -1 : 1; } else { AU.Place.enter(W.mapId); AU.UI.mapBanner(AU.MAPS[W.mapId].name); } G.changed(); if (sc.run) sc.run(G, W); }
      if (sc.pro == null) await new Promise((r) => AU.Place.whenReady(r));   // 그 장소의 그림이 다 올 때까지 가림막을 둠(그동안 게임은 멈춰 있음)
      cover.remove(); this.ready = true;
    },

    /* ---------- 화면: 위쪽 띠와 목록 ---------- */
    stage() { return document.getElementById("stage"); },
    bar() {
      if (this.barEl) return;
      this.barEl = el("div", { class: "testbar", id: "testbar", role: "status" }, el("b", { text: "시험 모드" }), el("span", { text: this.titleOf(this.scene), title: "저장되지 않습니다. 원래 캐릭터는 그대로 있어요." }),
        el("button", { type: "button", id: "test-list", text: "장면 목록", onclick: () => this.toggle() }), el("button", { type: "button", id: "test-again", text: "이 장면 다시", onclick: () => this.restart() }), el("button", { type: "button", id: "test-exit", class: "out", text: "나가기", onclick: () => this.leave() }));
      this.stage().append(this.barEl);
    },
    toggle() { this.panel ? this.close() : this.open(); },
    close() { if (this.panel) { this.panel.remove(); this.panel = null; window.focus(); } },
    open() {
      if (this.panel || !this.allowed()) return; AU.Input.held.clear();
      const list = this.list(), groups = [["pro", "프롤로그"]].concat(AU.CHAPTERS.map((c) => [c.act + "-" + c.ch, c.act + "막 " + c.ch + "장 · " + c.title]), [["old", "옛 이야기 (지금 길에서는 갈 수 없음)"]]);
      const now = this.scene && this.scene.id, go = (s, label) => { const b = el("button", { type: "button", class: "ts" + (s.id === now ? " now" : "") + (s.boss ? " boss" : ""), "data-scene": s.id, text: label }); b.onclick = () => this.go(s.id); return b; };
      const body = el("div", { class: "testbody" });
      for (const [g, title] of groups) {
        const mine = list.filter((s) => s.group === g); if (!mine.length) continue;
        const sec = el("section", null, el("h3", { text: title })), qs = [...new Set(mine.map((s) => s.own || s.quest || ""))];
        for (const q of qs) {
          const row = mine.filter((s) => (s.own || s.quest || "") === q);
          sec.append(el("div", { class: "testrow" }, q ? el("span", { class: "tq", text: AU.QUESTS[q].title }) : null, el("div", { class: "tb" }, row.map((s) => go(s, s.name)))));
        }
        body.append(sec);
      }
      this.panel = el("div", { class: "testwrap", role: "dialog", "aria-modal": "true", "aria-label": "장면 목록" }, el("div", { class: "testpanel" },
        el("header", null, el("h2", { text: "장면 이동" }), el("p", { text: this.on ? "고르면 그 장면을 처음 상태로 새로 엽니다." : "고르면 시험 모드로 들어갑니다. 지금 캐릭터와 기록은 바뀌지 않아요." }), el("button", { type: "button", class: "tx", "aria-label": "닫기", text: "✕", onclick: () => this.close() })), body));
      for (const ev of ["click", "mousedown", "pointerdown"]) this.panel.addEventListener(ev, (e) => e.stopPropagation());
      this.stage().append(this.panel); const f = this.panel.querySelector(".now") || this.panel.querySelector(".ts"); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center" }); }
    },
    /* 관리자에게만 붙이는 여는 단추(제목 화면·개발 창) */
    opener(cls) { return this.allowed() ? el("button", { type: "button", class: cls || "btn", id: "btn-testscenes", text: "장면 이동 (관리자)", onclick: () => { if (AU.UI.curName === "dev") AU.UI.close(); this.open(); } }) : null; }
  };

  /* 목록이 열려 있는 동안: 게임은 멈추고, 키는 목록에만(Esc = 닫기) */
  for (const type of ["keydown", "keyup"]) window.addEventListener(type, (e) => { if (!T.panel) return; e.stopImmediatePropagation(); if (type === "keydown" && e.code === "Escape") { e.preventDefault(); T.close(); } }, true);
  const any = AU.UI.anyOpen; AU.UI.anyOpen = function () { return !!T.panel || any.call(this); };
})();
