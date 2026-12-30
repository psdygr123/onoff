/* 길라잡이(12-30): "지금 갈 곳"을 한 곳에서 계산해(AU.Way.next) 네 군데에 똑같이 보여 줌
   ① 목표창 맨 위 칸 ② 화면 끝 이정표 ③ 빛나는 문(world.js drawStructures) ④ 길라잡이 창(G)
   - 순서: 진행 중인 메인 > 받을 수 있는 메인 > 레벨이 모자란 메인(레벨 올릴 곳) > 곁의 이야기. 메인이 하나도 없으면 "다음 이야기는 준비 중"
   - 가 보지 않은 곳은 이름을 보여 주지 않음(메인 퀘스트가 이미 알려 준 곳은 목표창과 같이 보여 줌). 레벨 올릴 곳도 가 본 곳에서만 고름
   - 이정표는 갈 문이나 사람이 화면 밖에 있을 때만. 대화·창·장면·잠입·싸움 중에는 숨음 */
window.AU = window.AU || {};
(function () {
  "use strict";
  const UI = AU.UI, h = UI.h, C = AU.CONFIG;
  const nm = (s) => String(s || "").replace(" (임시 명칭)", "").replace(" (임시)", "");
  const S_ = () => AU.G.S, pro = () => !!(AU.Prologue && AU.Prologue.on), kindOf = (id) => AU.questKind(id), icon = (id) => AU.QKIND[kindOf(id)].icon;
  const ro = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); };   // 로/으로(ㄹ 받침은 로)
  const npcName = (id) => nm((AU.NPCS[id] || {}).name), title = (id) => nm(AU.QUESTS[id].title).replace(/^\[\d막\] /, "");
  const lvJo = (n, yes, no) => "Lv." + n + ([1, 3, 6, 7, 8, 0].includes(n % 10) ? yes : no);   // 숫자를 읽었을 때의 받침
  const list = (v) => { try { return v() || []; } catch (e) { return []; } };   // 장면에 따라 달라지는 맵 정보(getter)를 읽다가 나는 오류는 무시
  const portalTo = (m, to) => list(() => m.portals).find((x) => x.to === to);
  const steps = (from, to) => { const r = []; let c = from; for (let i = 0; i < 40 && c && c !== to; i++) { c = UI.route(c, to); if (c) r.push(c); } return c === to ? r : null; };

  /* 레벨대별 길. until: 그 퀘스트를 마치면 지나온 길. 이름·그림·몬스터는 맵에서 읽음. 새 막을 넣을 때 여기에 줄을 더함 */
  AU.WAY_ROAD = [
    { lv: [1, 3], map: "harbor_road", until: "q_guild_talk" }, { lv: [4, 5], map: "docks", until: "q_a1_traces" }, { lv: [6, 6], map: "forest", until: "q_a2_secret" },
    { lv: [7, 9], map: "valley", until: "q_a3_scout" }, { lv: [10, 10], map: "gorge", until: "q_a3_jepeto" }, { lv: [11, 14], map: "hide_outer", until: "q_h1f" },
    { lv: [15, 15], map: "east_road", until: "q_v2n" }, { lv: [16, 19], map: "d_road", until: "q_v13" }, { lv: [20, 22], map: "d_mine", until: "q_v23" }, { lv: [23, 26], map: "d_city", until: "q_v35" }
  ];
  // 예전 이야기(서부 2막부터)를 하던 저장: 막 단위로만 보여 줌
  const OLD_ROAD = [
    { act: 2, map: "west_town", until: "q_x6" }, { act: 3, map: "north_town", until: "q_n6" }, { act: 4, map: "east_town", until: "q_d9" },
    { act: 5, map: "o_arche", until: "q_o10" }, { act: 6, map: "r_market", until: "q_r8" }, { act: 7, map: "t_deck", until: "q_t8" }
  ];

  const Way = AU.Way = {
    /* ---------- 지금 갈 곳 ---------- */
    next() {   // 0.3초 동안은 같은 답을 씀(퀘스트·레벨·맵·경험치가 바뀌면 바로 다시)
      const G = AU.G, S = G && G.S, W = AU.World; if (!S || pro() || !W || !W.map || !W.player) return null;
      const t = performance.now(), k = W.mapId + "|" + S.level + "|" + S.exp + "|" + Object.keys(S.quests).length;
      if (this._c && this._c.k === k && t - this._c.t < 300 && t >= this._c.t) return this._c.v;
      const v = this.find(); this._c = { k, t, v }; return v;
    },
    find() {
      const S = S_(), G = AU.G, ids = Object.keys(AU.QUESTS), run = Object.entries(S.quests).filter(([id, r]) => AU.QUESTS[id] && (r.state === "active" || r.state === "ready"));
      const last = (main) => run.map((e, i) => [e[0], e[1].at || i]).filter(([id]) => (kindOf(id) === "main") === main).sort((a, b) => a[1] - b[1]).map((e) => e[0]).pop();   // 목표창과 같은 순서(가장 최근에 받은 것)
      const m = last(true); if (m) return this.quest(m, "go");
      const mains = ids.filter((id) => kindOf(id) === "main" && !S.quests[id]), av = mains.find((id) => G.questStatus(id) === "available"); if (av) return this.quest(av, "take");
      const q0 = (id) => AU.QUESTS[id], low = mains.filter((id) => S.level < q0(id).minLevel && q0(id).pre.every((p) => G.questStatus(p) === "done") && (!q0(id).when || q0(id).when())).sort((a, b) => q0(a).minLevel - q0(b).minLevel)[0];
      const sub = last(false); if (low) return this.train(low, sub);
      return this.rest(sub);
    },
    /* 퀘스트가 가리키는 곳: mode go = 진행 중·보고, take = 받으러 가기 */
    quest(id, mode) {
      const q = AU.QUESTS[id], rec = S_().quests[id], o = { kind: mode, id, area: q.area, map: null, npc: null, what: "", more: "" };
      if (mode === "take" || (rec && rec.state === "ready")) { o.npc = mode === "take" ? q.giver : q.turnIn || q.giver; o.map = UI.npcMap(o.npc); o.report = mode !== "take"; }
      else {
        const ob = q.objectives.find((x, i) => !AU.G.objectiveDone(q, rec, i));
        if (ob && /^(talk|deliver|choice)$/.test(ob.kind)) { o.map = UI.npcMap(ob.target); if (o.map) o.npc = ob.target; }
        o.map = o.map || UI.spotMapOf(ob, rec) || q.area || null;
      }
      if (mode === "take") { o.what = npcName(o.npc) + "에게 의뢰 받기"; o.more = this.label(id); }
      return this.place(o);
    },
    label(id) { const c = AU.chapterOf(id); return icon(id) + " " + (c ? c.act + "막 " + c.ch + "장 · " : "") + title(id); },
    /* 레벨이 모자랄 때: 진행 중인 곁의 이야기가 있으면 그것을 하면서, 없으면 알맞은 사냥터에서 */
    train(id, sub) {
      const S = S_(), q = AU.QUESTS[id]; let need = -S.exp; for (let l = S.level; l < q.minLevel; l++) need += AU.expToNext(l);
      const o = { kind: "train", id, map: null, npc: null, need, lv: q.minLevel, bar: q.minLevel === S.level + 1 ? S.exp / AU.expToNext(S.level) : 0, more: lvJo(q.minLevel, "이", "가") + " 되면 " + icon(id) + " " + title(id) + " (" + npcName(q.giver) + ")" };
      if (sub && !AU.isOldSub(sub)) { const g = this.quest(sub, "go"); return this.place(Object.assign(o, { map: g.map, npc: g.npc, sub, what: icon(sub) + " " + title(sub) + " 하며 레벨 올리기" })); }
      const g = this.ground();
      if (g) { o.map = g.map; o.mon = g.mon; o.count = Math.max(1, Math.ceil(need / g.exp)); o.what = nm(AU.MONSTERS[g.mon].name) + " " + o.count + "마리쯤 잡으면 " + lvJo(q.minLevel, "이에요", "예요"); }
      else o.what = "Lv." + q.minLevel + "까지 경험치 " + need + " 남았어요";
      return this.place(o);
    },
    /* 사냥터: 가 본 싸움터 가운데 내 레벨에서 경험치를 가장 많이 주는 곳(나보다 두 레벨 넘게 높은 몬스터가 나오는 곳과 잠입 구역은 뺌). 같으면 가까운 곳 */
    ground() {
      const S = S_(), here = AU.World.mapId; let best = null;
      for (const [k, m] of Object.entries(AU.MAPS)) {
        if (!S.visited[k] || m.hidden || m.safe || m.prologue || m.stealthMission || m.sneak || m.boss) continue;
        const ms = [...new Set(list(() => m.spawns).map((s) => s.type))].filter((t) => AU.MONSTERS[t] && !AU.MONSTERS[t].boss); if (!ms.length || ms.some((t) => AU.MONSTERS[t].lv > S.level + 2)) continue;
        const way = k === here ? [] : steps(here, k); if (!way) continue;
        for (const mon of ms) { if (AU.MONSTERS[mon].lv > S.level + 1) continue; const exp = AU.killExp(AU.MONSTERS[mon], S.level); if (!best || exp > best.exp || (exp === best.exp && way.length < best.far)) best = { map: k, mon, exp, far: way.length }; }
      }
      return best;
    },
    /* 받을 메인이 없을 때(지금 공개된 이야기를 다 마침) */
    rest(sub) {
      const S = S_(), end = { kind: "end", id: null, map: null, npc: null, what: "", more: "", big: "다음 이야기는 준비 중이에요" };
      if (sub) return Object.assign(this.quest(sub, "go"), { kind: "side" });
      const subs = Object.keys(AU.QUESTS).filter((id) => kindOf(id) === "sub" && AU.G.questStatus(id) === "available"), near = subs.filter((id) => !AU.isOldSub(id)), id = near[0] || subs[0];
      if (!id) { end.what = "지금 공개된 이야기를 모두 보았어요"; return this.place(end); }
      const s = this.quest(id, "take"); end.what = near.length ? "그동안 " + icon(id) + " " + title(id) : "못 본 곁의 이야기: " + title(id); end.more = s.npc ? npcName(s.npc) + (s.map ? " · " + UI.areaName(s.map) : "") : "";
      if (near.length) Object.assign(end, { map: s.map, npc: s.npc, id }); return this.place(end);
    },
    /* 이름과 방향 붙이기 */
    place(o) {
      const W = AU.World, here = o.map === W.mapId;
      o.here = here; o.place = o.map ? UI.areaName(o.map) : ""; o.name = here && o.npc ? npcName(o.npc) : o.place;
      if (o.kind === "take" && here && o.npc) o.what = "의뢰 받기";
      if (o.report && !(here && o.npc)) o.what = npcName(o.npc) + "에게 알리기";
      o.hop = o.map && !here ? UI.route(W.mapId, o.map) : null; o.portal = o.hop ? portalTo(W.map, o.hop) || null : null;
      if (o.map && !here && !o.portal && o.area && o.area !== W.mapId) { o.hop = UI.route(W.mapId, o.area); o.portal = (o.hop && portalTo(W.map, o.hop)) || null; }   // 문 없이 장면으로만 들어가는 곳: 그 퀘스트의 지역 쪽으로
      return o;
    },
    /* 방향 한 줄: 문 이름은 화면의 문 위에 적힌 이름 그대로 */
    dir(o) {
      const W = AU.World, m = W.map, p = W.player; if (!o || !o.map || !m || !p) return "";
      if (o.here) return o.kind === "train" && !o.sub ? "이곳에서 잡으면 돼요" : UI.dirText(o.map, o.npc);
      if (!o.portal) return m.hint || "";
      const pt = o.portal, r = pt.x > p.x; if (Math.abs(pt.x - p.x) < 90) return "'" + pt.label + "' 앞이에요. [" + AU.keyLabel(AU.Input.bindings.up) + "] 키로 들어가세요";
      return (r ? "▶ 오른쪽" : "◀ 왼쪽") + (UI.isEdge(m, pt) ? " 끝의 '" : "의 '") + pt.label + "' 쪽으로";
    },
    /* 길라잡이 창의 '가는 길': 문 이름을 차례로 */
    route(o) {
      if (!o || !o.map) return ""; if (o.here) return "지금 있는 곳이에요"; const ks = steps(AU.World.mapId, o.map); if (!ks) return this.dir(o).replace(/^[▶◀] /, "");
      const out = []; let c = AU.World.mapId; for (const k of ks) { const pt = c === AU.World.mapId ? o.portal : portalTo(AU.MAPS[c], k), t = pt ? pt.label : UI.areaName(k); if (out[out.length - 1] !== t) out.push(t); c = k; }
      const first = o.portal ? (o.portal.x > AU.World.player.x ? "오른쪽의 '" : "왼쪽의 '") + out[0] + "'" : out[0], rest = out.slice(1); if (rest.length > 4) rest.splice(2, rest.length - 3, "…");
      const end = [first].concat(rest); if (out[out.length - 1] !== o.place) end.push(o.place); return end.join(" → ");
    },

    /* ---------- ① 목표창 맨 위 칸 ---------- */
    card() {
      const box = UI.hud.way; if (!box) return false; const o = UI.anyOpen() ? null : this.next();
      if (!o) { box.style.display = "none"; return false; }
      const sig = [o.kind, o.id, o.name, o.what, o.more, o.here, Math.round((o.bar || 0) * 100), AU.Input.bindings.way].join("|");
      if (this._sig !== sig || !box.firstChild) {
        this._sig = sig; box.innerHTML = ""; const key = AU.Input.bindings.way ? "[" + AU.keyLabel(AU.Input.bindings.way) + "] " : "";
        this._dir = h("div", { class: "wy-d" });
        box.append(...[h("div", { class: "wy-h" }, h("span", { text: o.kind === "end" ? "지금은 여기까지" : o.here && !o.npc ? "지금 여기" : "지금 갈 곳" }), h("button", { type: "button", class: "wy-open", text: key + "길라잡이", title: "레벨대별 길 보기", onclick: (e) => { e.stopPropagation(); UI.open("way"); } })),
          h("div", { class: "wy-p", text: o.big || o.name || title(o.id) }), o.what ? h("div", { class: "wy-w", text: o.what }) : null, o.bar ? h("div", { class: "wy-b" }, h("i", { style: "width:" + Math.round(o.bar * 100) + "%" })) : null, o.more ? h("div", { class: "wy-n", text: o.more }) : null, this._dir].filter(Boolean));
      }
      const d = this.dir(o); if (this._dir._t !== d) { this._dir._t = d; this._dir.textContent = d; this._dir.style.display = d ? "" : "none"; }
      box.style.display = ""; return true;
    },

    /* ---------- ② 화면 끝 이정표 ---------- */
    signOff() { try { return localStorage.getItem("au_sign_off") === "1"; } catch (e) { return !!this._off; } },
    setSignOff(on) { this._off = !!on; try { localStorage.setItem("au_sign_off", on ? "1" : "0"); } catch (e) { /* 무시 */ } },
    quiet() {   // 숨겨야 하는 때
      const W = AU.World, p = W.player; if (UI.anyOpen() || W.isBlocked() || W.stealthOn()) return true;
      return W.monsters.some((m) => m.alive && (m.d.boss || (m.state && m.state !== "patrol" && Math.abs(m.x - p.x) < 560)));
    },
    signSide(o) {   // -1 왼쪽, 1 오른쪽, 0 보이지 않음(갈 곳이 화면 안)
      if (!o || !o.map) return 0; const W = AU.World; let x = null;
      if (o.here) { const n = o.npc && list(() => W.map.npcs).find((v) => v.id === o.npc); if (n) x = n.x; } else if (o.portal && !o.portal.lock) x = o.portal.x;
      if (x == null) return 0; const sx = x - W.camX; return sx > C.W - 40 ? 1 : sx < 40 ? -1 : 0;
    },
    // 자리: 문 이름(높이 390부터)·미니맵·목표창·알림과 겹치지 않는 첫 자리
    signSpot(side, w, hh, boxes) {
      const left = side < 0, edge = left ? 0 : C.W - w, ys = [262, 384 - hh, 200].concat(boxes.filter((b) => b.y + b.h > 150).map((b) => b.y + b.h + 10)).filter((y) => y >= 150 && y + hh <= 386);
      const xs = [edge].concat(boxes.map((b) => (left ? b.x + b.w + 8 : b.x - w - 8)));
      for (const x of xs) for (const y of ys) if (x >= 0 && x + w <= C.W && !boxes.some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + hh > b.y)) return { x, y };
      return null;
    },
    sign() {
      const el = UI.hud.sign; if (!el) return; const o = pro() || this.signOff() ? null : this.next(), side = o && !this.quiet() ? this.signSide(o) : 0;
      if (!side) { el.classList.remove("show"); return; }
      const door = o.portal && o.portal.label !== o.name ? "'" + o.portal.label + "'" + ro(o.portal.label).slice(o.portal.label.length) : "", sig = side + o.name + door;
      if (this._ss !== sig) { this._ss = sig; el.className = "signedge " + (side < 0 ? "l" : "r"); el.innerHTML = ""; el.append(...[h("s", { text: "지금 갈 곳" }), h("b", { text: o.name }), door ? h("em", { text: door }) : null, h("u", { text: side < 0 ? "◀" : "▶" })].filter(Boolean)); }
      const R = (e, p) => (e && e.offsetHeight && e.style.display !== "none" ? { x: e.offsetLeft + (p ? p.offsetLeft : 0), y: e.offsetTop + (p ? p.offsetTop : 0), w: e.offsetWidth, h: e.offsetHeight } : null), H = UI.hud, T = H.tracker;
      const at = this.signSpot(side, el.offsetWidth || 178, el.offsetHeight || 66, [R(H.miniBox, H.miniBox.parentNode), T.classList.contains("moved") ? R(T) : R(T, T.parentNode), H.toasts.children.length ? R(H.toasts) : null].filter(Boolean));
      if (!at) { el.classList.remove("show"); return; }
      el.style.left = at.x + "px"; el.style.top = at.y + "px"; el.classList.toggle("in", at.x > 0 && at.x + (el.offsetWidth || 178) < C.W); el.classList.add("show");
    },

    /* ---------- ④ 길라잡이 창 ---------- */
    road() {
      const S = S_(), done = (id) => !!(S.quests[id] && S.quests[id].state === "done"), old = !!S.quests.q_w1;
      const rows = (old ? AU.WAY_ROAD.slice(0, 6).concat(OLD_ROAD.map((r) => Object.assign({ lv: r.act === 2 ? [15, 24] : AU.ACT_LV[r.act] }, r))) : AU.WAY_ROAD).map((r) => Object.assign({}, r));
      let now = rows.findIndex((r) => !done(r.until)); if (old && now >= 0 && now < 6) now = 6;
      rows.forEach((r, i) => { r.state = now < 0 || i < now ? "past" : i === now ? "now" : "next"; r.seen = !!S.visited[r.map]; r.name = r.state === "past" || (r.state === "now" && r.seen) ? UI.areaName(r.map) : ""; });   // 앞으로 갈 곳은 이름을 숨김
      return { rows, now };
    }
  };

  /* ③ 빛나는 문: 같은 답을 씀 */
  UI.guideMap = () => { const o = Way.next(); return o ? o.map : null; };
  UI.guidePortal = function () { const o = Way.next(); return o && o.portal && !o.portal.lock ? o.portal : null; };

  /* ---------- 창 그리기 ---------- */
  const mons = (id) => [...new Set(list(() => AU.MAPS[id].spawns).map((s) => s.type))].map((t) => AU.MONSTERS[t]).filter(Boolean);
  const pic = (id) => { const m = AU.MAPS[id] || {}, a = AU.ASSETS[m.bg || (m.bgs || [])[0]]; return a ? a.path : ""; };
  const row = (mark, cls, big, small, img) => h("div", { class: "wy-step " + cls }, h("i", { text: mark }), h("div", null, h("b", { text: big }), small ? h("span", { text: small }) : null), img ? h("img", { src: img, alt: "" }) : null);
  UI.renders.way = function (b) {
    const S = S_(), t = UI.tab, { rows, now } = Way.road(), o = Way.next();
    let sel = t.waySel == null || t.wayAt !== now || !rows[t.waySel] || rows[t.waySel].state === "next" ? -1 : t.waySel; t.wayAt = now; if (sel === now) sel = -1;   // -1 = 지금 할 일
    const pick = (i) => { t.waySel = i; UI.renderWin(); }, future = rows.filter((r) => r.state === "next");
    const left = h("div", { class: "wy-road" }, rows.filter((r) => r.state !== "next").map((r, i) => h("button", { type: "button", class: "wy-st " + r.state + (i === sel || (sel < 0 && i === now) ? " sel" : ""), onclick: () => pick(i) },
      h("i", { text: r.state === "past" ? "✓" : String(S.level) }), h("div", null, h("small", { text: "Lv." + (r.lv[0] === r.lv[1] ? r.lv[0] : r.lv[0] + "~" + r.lv[1]) }), h("b", { text: r.name || "아직 가 보지 않은 곳" }), h("em", { text: r.state === "past" ? "지나온 길" : r.seen ? "지금 여기" : "곧 가게 될 곳" })))),
      now < 0 ? h("button", { type: "button", class: "wy-st now" + (sel < 0 ? " sel" : ""), onclick: () => pick(-1) }, h("i", { text: String(S.level) }), h("div", null, h("small", { text: "다음 이야기" }), h("b", { text: "준비 중이에요" }), h("em", { text: "지금 여기" }))) : null,
      future.slice(0, 4).map((r) => h("div", { class: "wy-st next" }, h("i", { text: "?" }), h("div", null, h("small", { text: "Lv." + (r.lv[0] === r.lv[1] ? r.lv[0] : r.lv[0] + "~" + r.lv[1]) }), h("b", { text: "아직 가 보지 않은 곳" })))));
    const right = h("div", { class: "wy-info" }); b.append(h("div", { class: "wy" }, left, right)); setTimeout(() => { const e = left.querySelector(".sel"); if (e && e.offsetTop > left.clientHeight - 80) left.scrollTop = e.offsetTop - 120; }, 0);
    const head = (name, sub, src) => right.append(h("div", { class: "wy-pic" }, src ? h("img", { src, alt: "" }) : null, h("h3", null, name, sub ? h("small", { text: sub }) : null))), lvOf = (id) => mons(id).map((m) => nm(m.name) + " Lv." + m.lv).slice(0, 3).join(" · ");
    const body = h("div", { class: "wy-body" });
    if (sel >= 0) {
      const r = rows[sel]; head(r.name || "지나온 길", "지나온 길", S.visited[r.map] ? pic(r.map) : ""); right.append(body);
      const ms = mons(r.map); if (ms.length) body.append(h("h4", { text: "이곳의 몬스터" }), ...ms.map((m) => row("⚔", "", nm(m.name), "Lv." + m.lv + " · 한 마리에 경험치 " + AU.killExp(m, S.level), m.sprite && AU.ASSETS[m.sprite] ? AU.ASSETS[m.sprite].path : "")));
      else body.append(h("p", { class: "note", text: AU.MAPS[r.map].area ? AU.MAPS[r.map].area.desc : "" }));
      return;
    }
    if (!o) return;
    head(o.big || o.place || title(o.id), o.map && o.kind !== "end" ? lvOf(o.map) : "", o.map && (S.visited[o.map] || o.here) ? pic(o.map) : ""); right.append(body);
    const q = o.id && AU.QUESTS[o.id], rec = o.id && S.quests[o.id]; let n = 1; const sp = o.mon && AU.MONSTERS[o.mon].sprite;
    if (o.kind === "train") {
      body.append(row(String(n++), "", o.what, "Lv." + S.level + " · 경험치 " + S.exp + " / " + AU.expToNext(S.level), sp && AU.ASSETS[sp] ? AU.ASSETS[sp].path : ""),
        row(String(n++), "", "★ " + title(o.id) + " 받기", npcName(q.giver) + (UI.npcMap(q.giver) ? " · " + UI.areaName(UI.npcMap(q.giver)) : "") + " · Lv." + q.minLevel + "부터"));
    } else if (o.kind === "take") body.append(row(String(n++), "", icon(o.id) + " " + title(o.id) + " 받기", npcName(o.npc) + (o.place ? " · " + o.place : "")));
    else if (rec) {
      const todo = rec.state === "ready" ? [npcName(o.npc) + "에게 알리기"] : UI.shownObj(q, rec).map((x, i) => (AU.G.objectiveDone(q, rec, i) ? null : UI.objText(x, rec, i))).filter(Boolean).slice(0, 3);
      todo.forEach((x, i) => body.append(row(String(n++), "", x, i ? "" : Way.label(o.id))));
    } else if (o.kind === "end") body.append(h("p", { class: "note", text: o.what + (o.more ? " (" + o.more + ")" : "") }));
    const subs = Object.keys(AU.QUESTS).filter((id) => id !== o.id && id !== o.sub && kindOf(id) === "sub" && !AU.isOldSub(id) && ["available", "active", "ready"].includes(AU.G.questStatus(id))).sort((x, y) => (S.quests[y] ? 1 : 0) - (S.quests[x] ? 1 : 0)).slice(0, 2);
    for (const id of subs) { const s = S.quests[id], g = AU.QUESTS[id], who = s && s.state === "ready" ? g.turnIn || g.giver : g.giver, mp = UI.npcMap(who);
      body.append(row("✦", "sub", title(id), (s ? (s.state === "ready" ? "보고하러 가기: " : "하는 중 · 의뢰인 ") : "곁들이면 좋아요 · ") + npcName(who) + (mp ? " · " + UI.areaName(mp) : ""))); }
    const way = Way.route(o), off = Way.signOff();
    right.append(h("div", { class: "wy-foot" }, h("div", null, way ? h("b", { text: "가는 길" }) : null, way ? h("span", { text: way }) : null), h("button", { type: "button", class: "btn", text: off ? "화면 이정표 켜기" : "화면 이정표 끄기", onclick: () => { Way.setSignOff(!off); UI.renderWin(); } })));
  };
})();
