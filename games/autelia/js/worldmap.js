/* 월드맵(W): 그림 지도. 대륙 → 권역(남부·서부·북부·동부·중부) 두 단계.
   - 그림: assets/map/wm_<권역>.webp (1536×1024). POS는 그 그림 위의 자리(%).
   - 가 보지 않은 곳은 안개와 '?'로만 보여 줌(이름·설명 숨김). 열리지 않은 권역은 탭이 잠김.
   - 지역을 누르면 오른쪽에 설명·퀘스트·가는 길·출현 몬스터가 나오고, 지도에 길이 이어짐. 이동 기능은 없음(실제 이동은 출구에서). */
window.AU = window.AU || {};
(function () {
  const UI = AU.UI;
  const h = (tag, at, ...kids) => { const e = document.createElement(tag);
    for (const [k, v] of Object.entries(at || {})) { if (v == null) continue; if (k === "text") e.textContent = v; else if (k === "onclick") e.addEventListener("click", v); else e.setAttribute(k, v); }
    e.append(...kids.flat().filter((x) => x != null)); return e; };
  const POS = {
    arche: [9, 58], forest: [27, 40], harbor_road: [39, 61], porto: [63, 55], docks: [57, 77], docks_inner: [89, 80], jandari: [47, 44], valley: [62, 28], yard: [39, 20], ridge: [81, 25], gorge: [64, 9], hide_outer: [88, 10], east_road: [88, 45],
    west_pass: [88, 79], west_vine: [73, 60], west_town: [50, 59], west_lake: [37, 85], west_quarry: [17, 68], west_mine: [13, 41], west_core: [20, 22], west_pilgrim: [64, 41], west_cathedral: [49, 28], west_altar: [50, 8], west_ruins: [84, 23], west_cliff: [92, 44],
    north_forest: [9, 85], north_flower: [33, 81], north_fall: [23, 57], north_coast: [17, 34], north_snow: [31, 14], north_town: [45, 61], north_ruin: [63, 82], north_swamp: [87, 70], north_cave: [92, 43], north_root: [69, 46], north_shrine: [61, 23], north_grave: [84, 19],
    east_pass: [9, 46], east_dune: [13, 16], east_town: [40, 46], east_camp: [17, 69], east_mirage: [50, 74], east_sky: [41, 14], east_library: [80, 82], east_ash: [74, 40], east_forge: [84, 56], east_anvil: [94, 66], east_glass: [86, 25], east_obs: [70, 13], east_altar: [93, 10],
    o_road: [15, 82], o_arche: [13, 36], o_orchard: [17, 57], o_temple: [31, 17], o_sanctum: [38, 7], o_crypt: [45, 78], o_roots: [33, 62], o_spring: [48, 52], o_meadow: [76, 64], o_sea: [84, 88], o_ruins: [74, 32], o_stair: [82, 20], o_gate: [91, 7], o_core: [97, 21],
    d_road: [30, 80], d_city: [59, 58],   // 12-30 2막 사막
    // 12-11 6막 지하·7막 바다(각각 한 자리로 묶음)
    r_market: [70, 45], t_deck: [76, 88]
  };
  const WORLD = { south: [57, 68], west: [21, 28], north: [51, 15], east: [82, 46], origin: [62, 49] };
  const EXIT = { south: { west: [7, 36], origin: [27, 24], east: [94, 59] }, west: { south: [92, 94], north: [70, 12] }, north: { west: [7, 71], east: [94, 57] }, east: { north: [8, 33], south: [9, 90] }, origin: { south: [6, 94] } };   // 다른 권역으로 나가는 길 표지
  const HIDE = "hide_outer", GROUP = { hide_outer: [/^hide_/, "검은 아지트"], r_market: [/^r_/, "포르투 노바 지하"], t_deck: [/^t_/, "남쪽 바다"] };   // 여러 구역을 한 자리로(아지트 안쪽, 12-11 6막 지하·7막 바다)
  const groupOf = (id) => Object.keys(GROUP).find((g) => GROUP[g][0].test(id)), subsOf = (id) => GROUP[id] ? Object.keys(AU.MAPS).filter((k) => GROUP[id][0].test(k)) : [id];
  const nodeOf = (id) => { const m = AU.MAPS[id]; if (!m) return id; if (!POS[id]) { if (id === "harbor_clearing" || id === "d_camp") return "east_road"; if (/^d_/.test(id)) return "d_city"; }   /* 12-30 장면용 맵: 지도에는 바깥 지역으로 표시 */ const g = groupOf(id); if (g) return g; return m.parent ? nodeOf(m.parent) : id; };
  const regions = () => AU.WORLD_REGIONS, regionOf = (id) => (regions().find((r) => (r.maps || []).includes(id)) || { id: "south" }).id;
  const seenMap = (id) => subsOf(id).some((k) => AU.G.S.visited[k]);
  const seenRegion = (id) => Object.keys(POS).some((m) => AU.MAPS[m] && regionOf(m) === id && seenMap(m));
  const nameOf = (id) => GROUP[id] ? GROUP[id][1] : AU.MAPS[id].name.replace(" (임시 명칭)", "");
  const shown = (id) => { const m = AU.MAPS[id]; return m && POS[id] && !m.prologue && !m.interior && (!m.hidden || seenMap(id)); };
  const bossArea = (m) => !!(m.boss && m.boss.type);
  const links = () => { const o = [], k = new Set(); for (const [a, b] of AU.AREA_LINKS) { const x = nodeOf(a), y = nodeOf(b), s = [x, y].sort().join("|"); if (x === y || !shown(x) || !shown(y) || k.has(s)) continue; k.add(s); o.push([x, y]); } return o; };
  const path = (from, to) => { const prev = { [from]: null }, q = [from], L = links();
    while (q.length) { const c = q.shift(); for (const [a, b] of L) { const n = a === c ? b : b === c ? a : null; if (n && !(n in prev)) { prev[n] = c; q.push(n); } } }
    if (!(to in prev)) return []; const r = []; for (let n = to; n; n = prev[n]) r.unshift(n); return r; };

  /* 진행 중인 퀘스트의 목적지: 자리 → { kind, titles }. 메인이 서브보다 우선 */
  function destinations() {
    const S = AU.G.S, D = {};
    for (const [id, rec] of Object.entries(S.quests)) {
      const q = AU.QUESTS[id]; if (rec.state === "done" || !q) continue; const kind = AU.questKind(id), spots = new Set();
      const npc = (nid) => Object.keys(AU.MAPS).find((m) => !AU.MAPS[m].prologue && (!AU.MAPS[m].hidden || S.visited[m]) && (AU.MAPS[m].npcs || []).some((n) => n.id === nid));
      if (rec.state === "ready") spots.add(npc(q.turnIn || q.giver));
      else q.objectives.forEach((o, i) => { if (AU.G.objectiveDone(q, rec, i)) return;
        if (o.kind === "kill") for (const [k, m] of Object.entries(AU.MAPS)) if ((m.spawns || []).some((s) => s.type === o.target) || (m.boss && m.boss.type === o.target)) spots.add(k);
        if (o.kind === "talk" || o.kind === "deliver" || o.kind === "choice") spots.add(npc(o.target));
        if (o.targets) for (const [k, m] of Object.entries(AU.MAPS)) if ((m.spots || []).some((s) => o.targets.includes(s.id))) spots.add(k); });
      const ns = new Set([...spots].filter(Boolean).map(nodeOf));
      for (const n of ns) { const d = D[n] = D[n] || { kind, qs: [] }; if (AU.QRANK[kind] < AU.QRANK[d.kind]) d.kind = kind; d.qs.push([kind, q.title.replace(" (임시)", "")]); }
    }
    { const o = AU.Way && AU.Way.next(); if (o && o.map && (o.kind === "take" || (o.kind === "train" && !o.sub))) { const n = nodeOf(o.map), k = AU.questKind(o.id), d = D[n] = D[n] || { kind: k, qs: [] }; if (AU.QRANK[k] < AU.QRANK[d.kind]) d.kind = k; d.qs.unshift([k, AU.QUESTS[o.id].title.replace(" (임시)", "") + (o.kind === "take" ? " (의뢰 받기)" : " (레벨을 올리기 좋은 곳)")]); } }   // 12-30 길라잡이의 '지금 갈 곳'(아직 받지 않은 다음 메인, 레벨 올릴 곳)도 ★로
    return D;
  }
  const badge = (kind) => kind ? h("u", { class: "dk-" + kind, text: AU.QKIND[kind].icon, title: AU.QKIND[kind].label + " 퀘스트 목적지" }) : null;
  const svgEl = (t, at) => { const e = document.createElementNS("http://www.w3.org/2000/svg", t); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const curve = (A, B) => { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1]; return "M" + A + " Q" + (mx - dy * 0.1) + "," + (my + dx * 0.1) + " " + B; };
  const faded = new Set();   // 같은 화면을 다시 그릴 때 펼침 효과를 반복하지 않음

  UI.renders.worldmap = function (b) {
    const cur = nodeOf(AU.World.mapId), D = destinations(), t = UI.tab, here = shown(cur) ? regionOf(cur) : "south";
    if (t.wmFrom !== cur) { t.wmFrom = cur; t.wmView = here; t.wmSel = cur; faded.clear(); }   // 지역을 옮기면 현재 위치부터 보여 줌
    let view = t.wmView || here; if (view !== "world" && !seenRegion(view) && view !== here) view = "world";
    const world = view === "world", regionKind = (id) => { let k = null; for (const n in D) if (shown(n) && regionOf(n) === id) { if (D[n].kind === "main") return "main"; k = "sub"; } return k; };
    const go = (v, sel) => { t.wmView = v; if (v === "world") t.wmRegion = sel || here; else t.wmSel = sel || (regionOf(cur) === v ? cur : Object.keys(POS).find((m) => shown(m) && regionOf(m) === v && seenMap(m))); faded.delete(v); UI.renderWin(); };
    let sel = t.wmSel; if (!world && !(shown(sel) && regionOf(sel) === view)) sel = regionOf(cur) === view && shown(cur) ? cur : Object.keys(POS).find((m) => shown(m) && regionOf(m) === view);

    /* 위쪽 탭 */
    const tab = (id, label, open) => h("button", { type: "button", class: "wm-tab" + (view === id ? " on" : ""), disabled: open ? null : "", title: open ? null : "아직 가 보지 않은 땅입니다.", onclick: () => go(id) }, open ? label : "🔒 미발견", open && id !== "world" ? badge(regionKind(id)) : null);
    const bar = h("div", { class: "wm-tabs" }, tab("world", "대륙 전체", true), regions().map((r) => tab(r.id, r.name, r.id === here || seenRegion(r.id))));

    const map = h("div", { class: "wm-map v-" + view + (faded.has(view) ? "" : " opening") }, h("img", { class: "wm-art", src: "assets/map/wm_" + view + ".webp", alt: "", draggable: "false" })); faded.add(view);
    const info = h("div", { class: "wm-info" });
    if (world) drawWorld(); else drawRegion();
    map.append(h("p", { class: "note wm-legend", text: world ? "지역을 누르면 설명이 나오고, 한 번 더 누르면 들어갑니다." : "◎ 마을 · ⚔ 전투 지역 · ☠ 강적 · ? 미발견 · ★ 메인 퀘스트 목적지 · ! 서브 퀘스트 목적지" }));
    b.append(h("div", { class: "wm" }, h("div", { class: "wm-left" }, bar, map), info));

    function drawWorld() {
      const pick = t.wmRegion || here;
      for (const r of regions()) {
        const P = WORLD[r.id], seen = r.id === here || seenRegion(r.id); if (!P) continue;
        map.append(h("button", { type: "button", class: "node wm-region" + (r.id === here ? " here" : "") + (seen ? "" : " unseen") + (r.id === pick ? " sel" : ""), style: "left:" + P[0] + "%;top:" + P[1] + "%", onclick: () => { if (seen && pick === r.id) return go(r.id); t.wmRegion = r.id; UI.renderWin(); } },
          h("span", { text: seen ? r.name : "미발견" }), r.id === here ? h("em", { class: "wm-me", text: "현재 위치" }) : null, seen ? badge(regionKind(r.id)) : null));
      }
      const r = regions().find((x) => x.id === pick), seen = r.id === here || seenRegion(r.id), all = Object.keys(POS).filter((m) => shown(m) && regionOf(m) === r.id), vis = all.filter(seenMap);
      info.append(h("h3", { text: seen ? r.name : "아직 가 보지 않은 땅" }), h("div", { class: "tags" }, h("span", { class: "tag", text: r.id === here ? "현재 지역" : seen ? "방문함" : "미발견" })), h("p", { text: seen ? r.desc : "안개에 가려 보이지 않습니다. 이야기가 진행되면 길이 열립니다." }));
      if (!seen) return;
      info.append(h("h4", { text: "탐험한 지역 " + vis.length + " / " + all.length }), h("div", { class: "wm-prog" }, h("i", { style: "width:" + Math.round(vis.length / Math.max(1, all.length) * 100) + "%" })), h("p", { class: "note", text: vis.map(nameOf).join(" · ") }), h("button", { type: "button", class: "btn primary", text: "이 지역 지도 보기", onclick: () => go(r.id) }));
    }

    function drawRegion() {
      const ids = Object.keys(POS).filter((m) => shown(m) && regionOf(m) === view), way = sel !== cur && seenMap(sel) || D[sel] ? path(cur, sel) : [], onWay = new Set(); way.forEach((n, i) => { if (i) onWay.add([way[i - 1], n].sort().join("|")); });
      for (const id of ids) if (!seenMap(id)) map.append(h("div", { class: "wm-fog", style: "left:" + POS[id][0] + "%;top:" + POS[id][1] + "%" }));
      const svg = svgEl("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", class: "wm-lines" }), exits = {};
      for (const [a, c] of links()) {
        const ra = regionOf(a), rc = regionOf(c); if (ra !== view && rc !== view) continue;
        const w = onWay.has([a, c].sort().join("|")), on = seenMap(a) && seenMap(c); let A = POS[a], B = POS[c];
        if (ra !== rc) { const inn = ra === view ? a : c, out = ra === view ? rc : ra, P = EXIT[view] && EXIT[view][out]; if (!P || !seenMap(inn)) continue; exits[out] = P; A = POS[inn]; B = P; }
        const d = curve(A, B); svg.append(svgEl("path", { d, class: "base" + (on ? " on" : "") })); if (w) svg.append(svgEl("path", { d, class: "way" }));
      }
      map.append(svg);
      for (const [rid, P] of Object.entries(exits)) { const ok = seenRegion(rid);
        map.append(h("button", { type: "button", class: "wm-exit" + (P[0] < 50 ? " l" : ""), style: "left:" + P[0] + "%;top:" + P[1] + "%", disabled: ok ? null : "", onclick: () => go(rid) }, (P[0] < 50 ? "◀ " : "") + (ok ? regions().find((r) => r.id === rid).name : "미지의 땅") + (P[0] < 50 ? "" : " ▶"), badge(regionKind(rid)))); }
      for (const id of ids) {
        const m = AU.MAPS[id], seen = seenMap(id), P = POS[id], safe = subsOf(id).every((k) => AU.MAPS[k].safe), kind = !seen ? "?" : safe ? "◎" : bossArea(m) ? "☠" : "⚔";   // 12-11 묶은 자리는 안쪽 구역이 모두 안전할 때만 마을 표시
        map.append(h("button", { type: "button", "data-map": id, class: "node wm-pin" + (id === cur ? " here" : "") + (seen ? safe ? " town" : bossArea(m) ? " boss" : "" : " unseen") + (id === sel ? " sel" : "") + (P[1] < 16 ? " low" : ""), style: "left:" + P[0] + "%;top:" + P[1] + "%", onclick: () => { t.wmSel = id; UI.renderWin(); } },
          h("i", { text: kind }), h("span", { text: seen ? nameOf(id) : "미발견" }), badge(D[id] && D[id].kind), id === cur ? h("em", { class: "wm-me" }, h("img", { src: (AU.ASSETS[AU.Profile.portraitKey()] || {}).path || "", alt: "현재 위치" })) : null));
      }
      drawInfo(way);
    }

    function drawInfo(way) {
      if (!sel) return; const m = AU.MAPS[sel], seen = seenMap(sel), subs = GROUP[sel] ? subsOf(sel).filter((k) => AU.G.S.visited[k]) : [sel], bg = m.bg && AU.ASSETS[m.bg];
      const mons = [...new Set(subs.flatMap((k) => [...(AU.MAPS[k].spawns || []).map((s) => s.type), ...(AU.MAPS[k].boss ? [AU.MAPS[k].boss.type] : [])]))].map((k) => AU.MONSTERS[k]).filter(Boolean);
      const lv = mons.map((x) => x.lv).filter(Boolean);
      info.append(h("div", { class: "wm-pic" + (seen ? "" : " unknown") }, seen && bg ? h("img", { src: bg.path, alt: "" }) : h("b", { text: "?" }), h("h3", { text: seen ? nameOf(sel) : "미발견 지역" })),
        h("div", { class: "tags" }, h("span", { class: "tag", text: sel === cur ? "현재 위치" : seen ? "방문함" : "미발견" }), seen ? h("span", { class: "tag", text: subs.every((k) => AU.MAPS[k].safe) ? "안전 지역" : "전투 지역" + (lv.length ? " · Lv." + Math.min(...lv) + (Math.max(...lv) > Math.min(...lv) ? "~" + Math.max(...lv) : "") : "") }) : null),
        h("p", { text: seen ? m.area.desc : "아직 가 보지 않은 지역입니다. 길을 따라 이동하면 발견됩니다." }));
      if (D[sel]) info.append(h("h4", { text: "이곳의 퀘스트" }), ...D[sel].qs.map(([k, title]) => h("p", { class: "wm-q" }, h("span", { class: "tag dk-" + k, text: AU.QKIND[k].icon + " " + AU.QKIND[k].label }), " " + title)));
      if (way.length > 1) info.append(h("h4", { text: "가는 길" }), h("p", { class: "note", text: way.map((n) => seenMap(n) ? nameOf(n) : "미발견").join(" → ") }));
      if (seen && mons.length) info.append(h("h4", { text: "출현하는 몬스터" }), ...mons.map((x) => { const im = x.sprite && AU.ASSETS[x.sprite];
        const drops = [...new Set([...(x.silver ? ["은화"] : []), ...(x.drops || []).map(([id]) => (AU.ITEMS[id] ? AU.ITEMS[id].name.replace(" (임시)", "") : id))])].join(" · ");   // 12-12 드롭 확률은 보여 주지 않음(사용자 요청)
        return h("div", { class: "wm-mon" }, h("div", { class: "wm-mimg" }, im ? h("img", { src: im.path, alt: "" }) : null), h("div", null, h("b", { text: x.name }), h("span", { text: " Lv." + x.lv }), h("small", { text: drops }))); }));
    }
  };
})();
