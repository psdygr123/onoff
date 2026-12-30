/* 마음과 관련된 기록(민감정보)을 서버 저장에서 나누는 규칙. 플랫폼(js/store.js, js/views.js)과 게임(main.js)이 함께 씁니다.
   - 민감정보 처리에 동의하지 않은 계정은 아래 항목을 서버로 보내지 않고, 이용자의 기기에만 둡니다(strip).
   - 다른 기기에서 저장한 더 최근 기록을 서버에서 받아도, 이 기기에만 있는 항목은 잃지 않게 다시 합칩니다(merge).
   대상: 마음 점검 점수·메모(mind.checkins), 쓰러졌을 때 고른 말(mind.deathNotes), 모험일지 기분 메모(memos),
        일상 활동 소감·기분·글(missions.log, missions.states), 쉼 활동 기록(rest.log).
   - 연구 자료로 보내는 사건(telemetry.js)에서도 이야기 속 선택과 활동 평점은 민감정보 처리와 연구 활용에 모두 동의한 계정 것만 보냅니다(event).
   새로 글이나 기분을 적는 칸을 만들면 여기에도 꼭 더해 주세요. 게임 진행(활동 상태·날짜·보상)은 그대로 서버에 남습니다. */
window.OnOffPrivate = (function () {
  "use strict";
  const SLOTS = ["autelia.save", "autelia.save.2", "autelia.save.3"], MARK = "(적은 기기에만 있는 글)";
  const LOG = ["reflection", "note"], REST = ["feeling", "review", "note", "did", "thought"], TEXT = ["goal", "need", "reofferNote"];
  const obj = (x) => !!x && typeof x === "object" && !Array.isArray(x), arr = (x) => (Array.isArray(x) ? x : []), empty = (v) => v == null || v === "" || v === MARK;
  const copy = (x) => JSON.parse(JSON.stringify(x));

  function clean(s) {   // 저장 한 칸에서 마음 기록을 뺌(받은 것을 바로 고침)
    if (!obj(s)) return s;
    if (obj(s.mind)) { s.mind.checkins = []; delete s.mind.deathNotes; }
    delete s.memos;
    const M = obj(s.missions) ? s.missions : {};
    arr(M.log).forEach((e) => { if (!obj(e)) return; LOG.forEach((k) => { if (k in e) e[k] = null; }); if (obj(e.supplementary) && "text" in e.supplementary) e.supplementary.text = MARK; });
    Object.values(obj(M.states) ? M.states : {}).forEach((r) => { if (!obj(r)) return; TEXT.forEach((k) => { delete r[k]; }); if (obj(r.mid)) r.mid.text = MARK; if (obj(r.daily)) Object.keys(r.daily).forEach((d) => { r.daily[d] = MARK; }); });
    arr(obj(s.rest) && s.rest.log).forEach((e) => { if (obj(e)) REST.forEach((k) => { if (k in e) e[k] = null; }); });
    return s;
  }
  // 서버로 보내는 묶음({ keys, updatedAt })에서 뺌. 원본은 그대로 두고 새 묶음을 돌려줌
  function strip(bundle) {
    if (!obj(bundle)) return bundle; const b = copy(bundle);
    if (obj(b.keys)) SLOTS.forEach((k) => clean(b.keys[k]));
    return b;
  }

  // 새 동의 문구에 아직 답하지 않은 계정(플랫폼 js/reconsent.js): 활동 평점만 빼고 나머지는 예전에 동의한 대로 저장
  const RATE = ["challenge", "meaning", "satisfaction", "efficacy"];
  function stripRatings(bundle) {
    if (!obj(bundle)) return bundle; const b = copy(bundle);
    if (obj(b.keys)) SLOTS.forEach((k) => { const s = b.keys[k]; if (obj(s) && obj(s.missions)) arr(s.missions.log).forEach((e) => { if (obj(e) && obj(e.reflection)) RATE.forEach((r) => { if (r in e.reflection) e.reflection[r] = null; }); }); });
    return b;
  }

  // 같은 날 같은 활동이 여러 번 있을 수 있어 몇 번째인지까지 맞춤
  const index = (list, key) => { const n = {}, m = new Map(); arr(list).forEach((e) => { if (!obj(e)) return; const k = key(e); n[k] = (n[k] || 0) + 1; m.set(k + "#" + n[k], e); }); return m; };
  const fill = (to, from, keys) => keys.forEach((k) => { if (empty(to[k]) && !empty(from[k])) to[k] = from[k]; });
  // 칸을 지우고 새로 만든 다른 캐릭터인지: 첫 일지 날짜가 다르면 다른 캐릭터(일지는 300줄이 넘으면 앞이 잘려 비교하지 않음)
  const other = (a, b) => { const x = arr(a.journal), y = arr(b.journal); return !!(x.length && y.length && x.length < 300 && y.length < 300 && x[0] && y[0] && x[0].t !== y[0].t); };
  // to(쓰려는 저장)의 빈 자리를 from(다른 쪽 저장)의 마음 기록으로 채움. to에 이미 있는 글은 바꾸지 않음
  function merge(to, from) {
    if (!obj(to) || !obj(from)) return to; from = copy(from);
    if (obj(from.mind)) {
      if (!obj(to.mind)) to.mind = { checkins: [] };
      const id = (c) => (c && (c.sub || c.t + "|" + c.scale)), have = new Set(arr(to.mind.checkins).map(id)), more = arr(from.mind.checkins).filter((c) => obj(c) && !have.has(id(c)));
      if (more.length) to.mind.checkins = arr(to.mind.checkins).concat(more).sort((a, b) => String(a.t).localeCompare(String(b.t)));
      if (other(to, from)) return to;
      const said = new Set(arr(to.mind.deathNotes).map((x) => x && x.t)), notes = arr(from.mind.deathNotes).filter((x) => obj(x) && !said.has(x.t));
      if (notes.length) to.mind.deathNotes = arr(to.mind.deathNotes).concat(notes).sort((a, b) => String(a.t).localeCompare(String(b.t))).slice(-50);
    } else if (other(to, from)) return to;
    // 메모 칸이 이미 있으면(지운 것도 "") 그쪽 뜻을 따름
    if (obj(from.memos)) to.memos = Object.assign({}, from.memos, obj(to.memos) ? to.memos : {});
    const A = obj(to.missions) ? to.missions : {}, B = obj(from.missions) ? from.missions : {}, mk = (e) => [e.t, e.id, e.state, e.repeat ? 1 : 0].join("|");
    const bl = index(B.log, mk); index(A.log, mk).forEach((e, k) => { const f = bl.get(k); if (!f) return; fill(e, f, LOG); if (obj(e.reflection) && obj(f.reflection)) fill(e.reflection, f.reflection, RATE); if (obj(f.supplementary) && !empty(f.supplementary.text) && obj(e.supplementary) && empty(e.supplementary.text)) e.supplementary = f.supplementary; });
    if (obj(A.states) && obj(B.states)) Object.keys(A.states).forEach((id) => { const r = A.states[id], f = B.states[id]; if (!obj(r) || !obj(f)) return;
      fill(r, f, TEXT); if (r.startDate !== f.startDate) return;   // 기간을 새로 시작했으면 지난번의 하루 기록은 옮기지 않음
      if (obj(r.mid) && obj(f.mid)) fill(r.mid, f.mid, ["text"]); if (obj(r.daily) && obj(f.daily)) fill(r.daily, f.daily, Object.keys(r.daily)); });
    if (obj(to.rest) && obj(from.rest)) { const rk = (e) => [e.t, e.id].join("|"), fl = index(from.rest.log, rk); index(to.rest.log, rk).forEach((e, k) => { const f = fl.get(k); if (f) fill(e, f, REST); }); }
    return to;
  }
  // 연구 자료로 보내는 사건 한 건에서 마음과 관련된 것을 뺌. 통째로 빼야 하면 null
  //  · dialogue_choice(이야기 속 선택): 사건 전체   · mission(일상 활동): 아래 항목만 남기고 평점(만족·효능·난이도)과 모르는 항목은 뺌
  const MIND_EVENTS = ["dialogue_choice"], MISSION_KEEP = ["level", "map", "session_min", "mission", "state", "evidence"];
  function event(e) {
    if (!obj(e) || e.game !== "autelia") return e;
    if (MIND_EVENTS.includes(e.type)) return null;
    if (e.type !== "mission") return e;
    const data = {}; MISSION_KEEP.forEach((k) => { if (obj(e.data) && k in e.data) data[k] = e.data[k]; });
    return Object.assign({}, e, { data });
  }
  return { SLOTS, MARK, clean, strip, stripRatings, merge, event };
})();
