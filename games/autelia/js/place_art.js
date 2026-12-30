/* 장소별 그림(12-29): 지금 있는 장소의 그림을 먼저, 문으로 이어진 옆 장소와 곧 갈 장소의 그림은 뒤에서 미리 받음.
   목록은 손으로 적지 않고 맵·인물·몬스터·조사 지점 데이터에서 저절로 만듦(must = 없으면 화면이 비어 보이는 것, soft = 초상화처럼 조금 늦어도 되는 것).
   맵 데이터에 적히지 않는 그림(deco 함수 안에서 직접 그리는 물건, 장면 도중 나타나는 인물·괴물)만 아래 PLACE_ART나 맵의 art: ["그림 이름"]에 적음.
   빠뜨려도 그림이 틀리지는 않음: 화면이 처음 찾는 순간 받기 시작해 도착하면 보임(core.js AU.Img). 대신 잠깐 비므로 tests/place_art.js가 빠진 것을 찾아 실패로 알림.
   새 장소를 넣는 방법: docs/그림_불러오기.md */
window.AU = window.AU || {};
(function () {
  "use strict";
  const WAIT_MAX = 15000;   // 접속이 끊겼을 때 로딩 화면에 갇히지 않게: 이만큼 기다린 뒤에는 그냥 들어감(그림은 오는 대로 보임)
  /* 맵 데이터만 보고는 알 수 없는 그림(장면 함수가 직접 그리는 물건·인물) */
  AU.PLACE_ART = {
    porto: ["leo"], hide_lab: ["ob_lab_cell", "ob_lab_cell_bars", "leo", "leo_walk", "npc_kaya", "npc_kaya_listen", "npc_kaya_walk", "npc_oldporter", "npc_oldporter_walk"], west_town: ["npc_leandro", "npc_leandro_walk"], hide_study: ["cut_brand_lamp", "cut_brand_lamp_f", "faustos", "fa_inject", "fa_candle", "viren_scene", "mon_viren_mut", "atk_flask"], hide_boss: ["faustos", "fa_inject", "viren_scene", "viren_crystal", "ob_door_iron", "ob_hide_stones", "cut_inject", "mon_viren_mut", "atk_rock", "leo", "npc_kaya", "npc_oldporter"], hide_fall: ["ob_hide_stones", "ob_stone_pile", "npc_kaya_walk"], hide_duel: ["ob_mouth_blocked"], hide_exit: ["ob_mouth_blocked", "ob_hide_stones", "npc_kaya_listen", "leo", "npc_kaya", "npc_oldporter", "porto_foreman", "jepeto", "barsha"],
    d_city: ["ob_board_tm", "ob_jar_a", "ob_well_lid", "ob_well_open", "ob_dry_fountain", "ob_dry_channel", "ob_dry_channel_b", "ob_dry_channel_c", "ob_yard_ledger", "npc_tm_woman", "npc_tm_mother", "npc_tm_man", "npc_tm_clerk"],
    d_city_night: ["ob_well_lid", "ob_well_wax"], d_well: ["ob_well_lid", "ob_well_wax"], d_wellnight: ["ob_well_open", "ob_bandit_sword"],
    d_store: ["ob_yard_ledger"], d_dust: ["npc_mine_kid"], d_domegate: ["npc_vasan"], d_understone: ["ob_stele_wave"]
  };
  /* 장면 도중에 나타나는 몬스터(맵의 spawns에 없는 것). 이름만 적으면 그 몬스터의 모든 동작·던지는 물건 그림이 목록에 들어감 */
  AU.PLACE_FOES = { d_camp: ["n_bandit"], d_oldcamp: ["c_bandit"], d_wellnight: ["g_bandit"], d_mine: ["mine_scorp"], hide_study: ["hide_viren2"], hide_boss: ["hide_viren_mut"] };
  /* 프롤로그는 장면 함수가 거의 모든 것을 직접 그려서 손으로 적음(장면마다 실제로 쓰인 그림을 기록해 만듦). 주인공 그림은 m·f를 다 적고 고른 쪽만 받음 */
  const V = (letters, kinds) => [...letters].flatMap((c) => kinds.split(" ").map((k) => "pc_villager_" + c + "_" + k)), HERO = (kinds) => kinds.split(" ").flatMap((k) => ["pc_player_m_" + k, "pc_player_f_" + k]),
    ME = HERO("actions locomotion work").concat("pt_pro_hero_m", "pt_pro_hero_f"), OW = ["pt_pro_hero_m_surprised", "pt_pro_hero_f_surprised"], RAID = ["", "_walk"].flatMap((w) => ["pc_raider_actions" + w, "pc_raider_axe" + w, "pc_raider_spear" + w, "pc_raider_mace" + w]);
  AU.PRO_SCENE_ART = {
    SCENE_00_MORNING: ["pb_road", "pc_festival_child", "po_monument", "pt_pro_baker", "pt_pro_child", "pt_pro_farmer", "pt_pro_priest"].concat(ME, V("bcdj", "idle walk")),
    SCENE_01_TEMPLE: ["pb_temple", "pc_father_actions", "pc_father_work", "po_joint_frame", "po_plank_a", "po_plank_b", "po_hammer", "po_temple_done", "po_temple_frame", "pt_pro_father", "pt_pro_father_smile"].concat(ME),
    SCENE_01B_BANNERS: ["pb_road", "po_flag_0", "po_flag_1", "po_flag_2", "po_flagpole", "pt_pro_elder"].concat(ME, V("bcfk", "idle walk")),
    SCENE_02_FESTIVAL: ["pb_plaza", "po_temple_done", "pt_pro_baker", "pt_pro_florist", "pt_pro_traveler", "pc_villager_g_idle", "pc_villager_l_idle"].concat(ME, V("abcdefghijklm", "actions walk")),
    SCENE_03_ATTACK: ["pb_plaza", "pb_plaza_atk", "pb_road_atk", "pc_kid_down", "pc_kid_run1", "pc_kid_run2", "po_obst_burnt_beams", "po_temple_burn", "po_temple_done", "pt_pro_officer", "pt_pro_raider", "pt_baker", "pt_villager_a", "pt_villager_b", "fx_fire", "fx_smoke"].concat(ME, OW, HERO("run"), RAID, V("abcdefghijklm", "actions")),
    SCENE_04_FATHER: ["pb_house_atk", "fx_fire", "fx_smoke", "pc_father_down", "pc_father_hit", "pc_raider_officer", "pc_raider_officer_walk", "po_bag_back", "po_bag_floor", "po_metal_fragment_big", "po_obst_burnt_beams", "pt_pro_father", "pt_pro_officer"].concat(ME, OW, HERO("run bag"), RAID),
    SCENE_05_ESCAPE: ["pb_escape", "po_bag_back", "po_obst_log", "po_obst_rock"].concat(ME, HERO("bag")),
    SCENE_06_PORT_VIEW: ["pb_port", "po_bag_back"].concat(ME, HERO("bag"))
  };

  const uniq = (l) => [...new Set(l)], isKey = (s) => typeof s === "string" && Object.prototype.hasOwnProperty.call(AU.ASSETS, s);
  /* 데이터 덩어리 안에 적힌 그림 이름을 모두 모음(함수 안은 보지 못함) */
  function names(o, out, seen, depth) {
    if (isKey(o)) { out.add(o); return out; } if (!o || typeof o !== "object" || seen.has(o) || depth > 7) return out; seen.add(o);
    for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch (e) { continue; } names(v, out, seen, depth + 1); }
    return out;
  }
  const inside = (o) => [...names(o, new Set(), new Set(), 0)];
  const monster = (type, seen) => {   // 몬스터의 모든 동작 그림 + 불러내는 몬스터
    const d = AU.MONSTERS[type]; seen = seen || new Set(); if (!d || seen.has(type)) return []; seen.add(type);
    return inside(d).concat(d.summon ? monster(d.summon, seen) : []);
  };
  const npcBody = (id) => { const d = AU.NPCS[id]; return d && d.sprite ? [d.sprite, d.sprite + "_walk"].filter(isKey) : []; };
  const npcFace = (id) => { const d = AU.NPCS[id]; return d ? inside({ p: d.portrait }) : []; };
  const hero = () => { const g = AU.Profile.gender(); return ["locomotion", "actions", "combat", "climb"].map((s) => "pc_player_" + g + "_" + s).concat(AU.Profile.portraitKey()).filter(isKey); };

  const status = (q) => { try { return AU.G.questStatus(q); } catch (e) { return ""; } };
  const live = () => Object.keys(AU.QUESTS).filter((q) => ["active", "ready", "available"].includes(status(q)));
  let spotMap = null;
  const mapOfSpot = (id) => { if (!spotMap) { spotMap = {}; for (const [m, d] of Object.entries(AU.MAPS)) for (const s of d.spots || []) spotMap[s.id] = spotMap[s.id] || m; } return spotMap[id]; };
  const mapOfNpc = (id) => { try { return AU.UI.npcMap(id); } catch (e) { return null; } };
  const questMaps = (id) => {
    const q = AU.QUESTS[id]; if (!q) return []; const out = [q.area, mapOfNpc(q.giver), mapOfNpc(q.turnIn || q.giver)];
    for (const o of q.objectives || []) { for (const t of o.targets || []) out.push(mapOfSpot(t)); if (/^(talk|deliver|choice)$/.test(o.kind)) out.push(mapOfNpc(o.target)); }
    return out.filter((m) => m && AU.MAPS[m]);
  };

  const P = AU.Place = {
    id: null, busy: false, pend: [], total: 0, t0: 0, healAt: 0,

    /* ---------- 목록 ---------- */
    must(id) {
      const m = AU.MAPS[id]; if (!m) return []; const out = [].concat(m.bgs || m.bg || []);
      if (!m.prologue) out.push(...hero());
      out.push(...inside(m.platforms)); if ((m.platforms || []).some((p) => p.thin && !p.skin)) out.push("ob_plank"); if ((m.ropes || []).length) out.push("ob_rope");
      for (const n of m.npcs || []) out.push(...npcBody(n.id));
      for (const s of m.spawns || []) out.push(...monster(s.type));
      if (m.boss) out.push(...monster(m.boss.type)); for (const t of AU.PLACE_FOES[id] || []) out.push(...monster(t));
      for (const s of m.spots || []) out.push(...(s.img === "fence" ? ["ob_fence_fixed", "ob_fence_broken"] : [s.img, s.imgFb]));
      if (m.hideSpots) out.push(m.hideCrate || "ob_hide_crate", "ob_hide_crate"); if (m.blockers) out.push("ob_hide_pillar");
      if (m.terrain && m.terrain.chest) out.push("ob_chest", "ob_chest_open");
      return uniq(out.concat(m.art || [], AU.PLACE_ART[id] || [])).filter(isKey);
    },
    soft(id) {
      const m = AU.MAPS[id]; if (!m) return []; const out = [], here = new Set((m.npcs || []).map((n) => n.id));
      for (const n of here) out.push(...npcFace(n));
      for (const s of m.spots || []) out.push(...inside({ a: s.portrait, b: s.lines, c: s.choices }));
      for (const q of live()) { const Q = AU.QUESTS[q]; if (Q.area === id || here.has(Q.giver) || here.has(Q.turnIn) || questMaps(q).includes(id)) out.push(...inside(Q)); }
      return uniq(out);
    },
    list(id) { return uniq(this.must(id).concat(this.soft(id))); },
    /* 곧 갈 만한 곳: 문으로 이어진 곳 → 진행 중인 메인 의뢰의 장소와 그다음 의뢰의 장소 */
    next(id) {
      const m = AU.MAPS[id] || {}, out = (m.portals || []).filter((p) => !p.lock).map((p) => p.to);
      const main = live().filter((q) => AU.QUESTS[q].type === "main").sort((a, b) => (status(b) === "active") - (status(a) === "active")).slice(0, 3);
      for (const q of main) out.push(...questMaps(q)); for (const q of main) if (AU.QUESTS[q].next) out.push(...questMaps(AU.QUESTS[q].next));
      return uniq(out).filter((x) => x && x !== id && AU.MAPS[x] && !AU.MAPS[x].prologue);
    },

    /* ---------- 받기 ---------- */
    fetch(id) {   // 이 장소의 그림을 지금 받기 시작
      const I = AU.Img; I.dropQueue(); const must = this.must(id);
      must.forEach((k) => I.need(k)); this.heal(must); return must;
    },
    /* 접속이 끊겨 못 받은 그림을 다시 부탁(머무는 동안 5초마다). 파일이 정말 없는 그림을 끝없이 찾지 않게 다섯 번까지만 */
    heal(must) { const I = AU.Img; this.healAt = Date.now(); for (const k of must) { const r = I.map[k]; if (r && r.st === 3 && !r.ok && r.fails < 6 && Date.now() - r.failAt > 4000) { r.st = 0; r.done = false; I.need(k); } } },
    ahead(id) { const I = AU.Img; for (const k of this.soft(id)) I.later(k); for (const n of this.next(id)) for (const k of this.must(n)) I.later(k); },
    ready(id) { return this.must(id).every((k) => AU.Img.settled(k)); },
    /* 맵에 들어온 순간(world.js enterMap). 못 받은 그림이 있으면 다 올 때까지 게임을 멈추고 로딩 화면을 보임 */
    enter(id) {
      this.id = id; const m = AU.MAPS[id]; if (!m || (AU.main && AU.main.galleryOnly) || (AU.Test && AU.Test.on && !AU.main.running)) return;
      if (m.prologue || (AU.Prologue && AU.Prologue.on)) { this.pend = []; this.sync(); return; }   // 프롤로그는 장면마다 따로 기다림(scene)
      const must = this.fetch(id); this.pend = this.gaveUp === id ? [] : must.filter((k) => !AU.Img.settled(k)); this.gaveUp = null; this.total = this.pend.length; this.t0 = Date.now(); this.sync(); this.ahead(id);
    },
    /* 다른 곳으로 떠나는 순간(world.js travel): 화면이 하얘지는 동안 미리 받기 시작 */
    leave(to) { if (AU.MAPS[to]) this.fetch(to); },
    /* 옮겨 가는 도중(화면이 하얀 동안): 그곳 그림이 다 왔으면 true */
    arrived(to, waited) {
      const left = this.must(to).filter((k) => !AU.Img.settled(k)); if (!left.length || waited * 1000 > WAIT_MAX) { this.gaveUp = left.length ? to : null; this.cover(null); return true; }
      if (waited > 0.2) { this.going = this.going && this.going.to === to ? this.going : { to, n: left.length }; this.cover(to, 1 - left.length / Math.max(this.going.n, left.length)); } return false;
    },
    spawned(type) { for (const k of monster(type)) AU.Img.need(k); },
    /* 대화를 열 때 그 대화에 나오는 초상화를 한꺼번에 부탁 */
    talk(npc, lines) { for (const k of inside({ n: npc && { a: npc.portrait }, l: (lines || []).map((x) => x && x.npc && { a: x.npc.portrait }) })) AU.Img.need(k); },
    whenReady(fn) { if (!this.pend.length) { fn(); return; } this.hold = true; this.sync(); const go = () => { this.tick(); if (this.pend.length) return setTimeout(go, 40); this.hold = false; this.sync(); fn(); }; go(); },

    /* 화면마다 한 번(main.js loop) */
    tick() {
      if (this.id && AU.main.running && AU.Img.missingAny && Date.now() - this.healAt > 5000) this.heal(this.must(this.id));
      if (!this.pend.length) return; this.pend = Date.now() - this.t0 > WAIT_MAX ? [] : this.pend.filter((k) => !AU.Img.settled(k)); this.sync();
    },
    sync() {
      const on = this.pend.length > 0 && (this.hold || (AU.main && AU.main.running)); this.busy = !!on;
      if (on) this.cover(this.id, 1 - this.pend.length / Math.max(1, this.total)); else if (this.shown) this.cover(null);
    },

    /* ---------- 로딩 화면 ---------- */
    cover(id, frac, title) {
      if (id == null && !title) { this.going = null; if (this.shown && this.el) this.el.classList.add("off"); this.shown = false; return; }
      if (!this.el) {
        const st = document.getElementById("stage"); if (!st) return; const e = this.el = document.createElement("div"); e.id = "placeload"; e.className = "placeload off"; e.setAttribute("role", "status");
        e.innerHTML = '<div class="plbox"><b></b><span>그림을 불러오고 있어요</span><i><u></u></i></div>'; for (const ev of ["click", "mousedown", "pointerdown"]) e.addEventListener(ev, (x) => x.stopPropagation()); st.append(e);
      }
      const name = title || String((AU.MAPS[id] || {}).name || "").replace(/\s*\((임시|임시 명칭)\)/g, ""), b = this.el.querySelector("b"); if (b.textContent !== name) b.textContent = name;
      this.el.querySelector("u").style.width = Math.round(Math.max(0.04, Math.min(1, frac || 0)) * 100) + "%"; this.el.classList.remove("off"); this.shown = true;
    },

    /* ---------- 프롤로그: 장면마다 쓰는 그림만 기다렸다가 시작하고, 다음 장면의 그림은 뒤에서 받음 ---------- */
    sceneArt(i) { const g = AU.PRO_GENDER === "f" ? "m" : "f", other = new RegExp("^(pc_player_|pt_pro_hero_)" + g + "(_|$)"); return (AU.PRO_SCENE_ART[AU.Prologue.ORDER[i]] || Object.keys(AU.ASSETS).filter((k) => /^(pc_|pt_pro|pb_|po_|fx_)/.test(k))).filter((k) => isKey(k) && !other.test(k)); },
    sceneSoon(i) { for (const k of this.sceneArt(i)) AU.Img.later(k); },
    async scene(i, maxMs, stale) {
      const I = AU.Img, keys = this.sceneArt(i), t0 = Date.now(), left = () => keys.filter((k) => !I.settled(k)); const me = this.waiting = {}; I.dropQueue(); keys.forEach((k) => I.need(k)); const n = left().length;
      while (left().length && Date.now() - t0 < maxMs && !stale()) { if (Date.now() - t0 > 250) this.cover(null, 1 - left().length / Math.max(1, n), "프롤로그"); await new Promise((r) => setTimeout(r, 50)); }
      if (this.waiting === me) { this.waiting = null; this.cover(null); } if (stale()) return; for (let j = i + 1; j < AU.Prologue.ORDER.length; j++) for (const k of this.sceneArt(j)) I.later(k);
      if (i >= AU.Prologue.ORDER.length - 2) for (const k of this.must("porto")) I.later(k);   // 끝 무렵: 본편의 첫 장소
    }
  };

  /* 로딩 화면이 떠 있는 동안: 창이 열린 것과 똑같이 게임이 멈추고, 키는 받지 않음 */
  const any = AU.UI.anyOpen; AU.UI.anyOpen = function () { return P.busy || any.call(this); };
  AU.Input.rawHandlers.unshift(() => P.busy);
  const say = AU.UI.say; AU.UI.say = function (npc, lines) { P.talk(npc, lines); return say.apply(this, arguments); };
  const spawn = AU.World.spawn; AU.World.spawn = function (type) { P.spawned(type); return spawn.apply(this, arguments); };
})();
