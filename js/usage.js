/* 게임 개선용 이용 기록: 언제·얼마나 하고, 이야기 어디에서 멈추고, 어디에서 쓰러지는지를 연구 자료와 따로 모읍니다.
   ▶ 스위치(PLAN): notice = 처리방침 변경을 알리기 시작하는 날, start = 새 처리방침이 시행되고 기록·아이디 가입을 시작하는 날(한국 시각 0시, 알린 날부터 7일 뒤 이후). 날짜가 되면 저절로 바뀝니다. fixed = 알린 내용을 고쳐 다시 알린 날(없으면 빈칸).
     시행일은 마지막으로 알린 날에서 꽉 찬 7일이 지난 뒤여야 합니다(12월 31일에 알리면 1월 8일, 1월 1일에 알리면 1월 9일). 둘 다 비우면 모두 꺼집니다.
   ▶ 이용 기록만 멈추기: hold 를 true 로 바꾸고 이 파일의 ?v= 를 올려 반영하면 됩니다. 처리방침·아이디 가입은 그대로 시행되고, 이용 기록은 남기지 않으며, 안내 문구도 '시작을 미루었습니다'로 바뀝니다(예: 118에서 동의가 필요하다는 답을 들었을 때).
   ▶ firestore.rules 를 시행일까지 게시하지 못하면: 이용 기록은 서버가 거절해 남지 않고, 가입은 아이디 대신 이메일로 됩니다(js/views.js signupNew). 게시하면 그때부터 저절로 됩니다.
   - 누구인지: 계정 번호·이름·이메일·IP·기기 번호를 넣지 않고, 이 기기에서 만든 무작위 코드만 넣습니다. 코드는 계정에서 계산한 값이 아니고, 30일마다 새로 만들며, 계정과 잇는 표를 서버에 두지 않습니다.
   - 무엇을: 날짜, 3시간 단위 시간대, 화면을 본 시간(5분 단위), 진행한 막·장, 마지막 장소, 쓰러진 장소와 횟수, 기기 종류, 게임 버전. 설문 답·미션 메모·기분·글·대화 선택은 넣지 않습니다.
   - 누구를 빼는지: 체험·관리자·로그인하지 않은 사람, 기록을 끈 사람, 그리고 연구 활용에 동의한 사람. 연구 동의자는 이미 users/{uid}/events 에 정확한 시각이 남으므로,
     두 곳에 함께 남기면 시각을 맞춰 누구인지 알 수 있습니다. 그래서 한 사람의 기록은 둘 중 한 곳에만 남깁니다. 시행일부터 연구 동의자는 게임 통계에서 빠집니다.
   - 저장 위치: usage/{무작위 문서 이름}, 게임을 한 번 연 것마다 문서 하나. 지우기는 그 문서 이름을 아는 기기(본인)와, 보관 기간이 지난 것에 한해 관리자만 할 수 있습니다. */
window.OnOff = window.OnOff || {};
OnOff.Usage = (function () {
  const PLAN = { notice: "2026-12-31", start: "2027-01-08", hold: false, fixed: "2026-12-31" };
  /* 연구 활용에 동의한 분의 행동 기록을 게임 통계에도 셀지. 새 연구 동의에는 연구 목적만 적으므로 시행일부터는 세지 않습니다(목적이 다르면 동의도 따로).
     처리방침에 알리는 것으로 충분하다는 답을 118에서 들으면 true 로 바꾸고 아래 문구와 처리방침(js/views.js 2항)을 함께 고칩니다. 시행 전에는 예전 동의에 '서비스 개선 분석'이 들어 있어 그대로 셉니다. */
  const COUNT_RESEARCH = false;
  const CODE_DAYS = 30, KEEP_DAYS = 60, MAX_DAYS = 90, DAY = 864e5, KST = 9 * 36e5;
  const GAMES = ["autelia", "maze", "maul", "farm"], MAX_WRITES = 60, GAP_MS = 60000, BEAT_MS = 300000;
  const S = OnOff.State;
  const at = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + "T00:00:00+09:00") : NaN);
  const past = (d) => { const t = at(d); return !isNaN(t) && Date.now() >= t; };
  const active = () => past(PLAN.start);
  const noticed = () => past(PLAN.notice) || active();
  const held = () => PLAN.hold === true;
  const activeAtLoad = active(), stale = () => active() !== activeAtLoad;   // 화면을 열어 둔 채 시행일이 되면 문구와 가입 화면이 섞이지 않게 새로 불러옴(js/app.js)
  const cloud = () => (OnOff.Cloud && OnOff.Cloud.enabled ? OnOff.Cloud : null);
  const today = () => Math.floor((Date.now() + KST) / DAY) * DAY - KST;   // 오늘 0시(한국 시각)
  const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => x.toString(16).padStart(2, "0")).join("");
  // 끔: 계정에 적힌 날짜, 또는 서버가 아직 받지 못해(규칙 게시 전) 이 기기에만 적어 둔 표시
  const OFF = (id) => "onoff-usage-off:" + id;
  const localOff = (id) => { try { return localStorage.getItem(OFF(id)) === "1"; } catch (e) { return false; } };
  const markOff = (id, on) => { try { if (on) localStorage.setItem(OFF(id), "1"); else localStorage.removeItem(OFF(id)); return true; } catch (e) { return false; } };
  const isOff = (u) => !!(u && ((u.consents && u.consents.usage) || localOff(u.id)));

  /* ---------- 이 기기에만 두는 것: 코드, 내가 남긴 문서 이름(나중에 지우기 위해), 아직 못 보낸 마지막 상태 ---------- */
  const KEY = (id) => "onoff-usage:" + id;
  const read = (id) => { try { const v = JSON.parse(localStorage.getItem(KEY(id)) || "null"); return v && typeof v === "object" ? Object.assign({ docs: [] }, v) : { docs: [] }; } catch (e) { return { docs: [] }; } };
  const write = (id, v) => { try { localStorage.setItem(KEY(id), JSON.stringify(v)); return true; } catch (e) { return false; } };
  const forget = (id) => { try { localStorage.removeItem(KEY(id)); } catch (e) { /* 무시 */ } };

  function code(id, playedBefore) {
    const v = read(id), d = today();
    if (!v.code || !(d - v.made < CODE_DAYS * DAY)) { v.again = !!v.code || playedBefore; v.code = hex(12); v.made = d; }
    return v;
  }

  /* ---------- 기록해도 되는 계정인지 ---------- */
  function allowed() {
    const u = S.user;
    return !!(active() && !held() && cloud() && u && !u.demo && !u.admin && !u.incomplete && !isOff(u) && !(u.consents && u.consents.research));
  }

  const none = { event() {}, save() {}, end() {} };
  /* 게임을 한 번 연 것(회기). o = { game, mode, test, win(게임 창), visible(): 화면을 본 ms } */
  function session(o) {
    if (!allowed() || o.mode !== "play" || o.test || !GAMES.includes(o.game)) return none;
    const uid = S.user.id, now = Date.now(), st = code(uid, !!S.getSave(o.game)), id = hex(16);
    st.docs = st.docs.concat({ id, d: today() });
    if (!write(uid, st)) return none;   // 문서 이름을 남겨 두지 못하면 나중에 지울 수 없으므로 기록하지 않음
    const doc = { v: 1, c: st.code, a: !!st.again, d: today(), h: Math.floor(((now + KST) % DAY) / 108e5), g: o.game, t: matchMedia("(pointer:coarse)").matches ? "touch" : "pc", m: 0, p: "", l: "", f: "", z: false, r: version(o.win) };
    const falls = {}; let best = -1, writes = 0, last = 0, timer = null, done = false, sent = "";
    const reach = (a, b) => { const n = a * 1000 + b; if (n > best) { best = n; doc.p = a + "-" + b; } };
    const fall = (k) => { k = String(k || "").toLowerCase(); if (!/^[a-z0-9_]{1,24}$/.test(k) || (!falls[k] && Object.keys(falls).length >= 12)) return; falls[k] = Math.min(99, (falls[k] || 0) + 1); doc.f = Object.entries(falls).map(([a, n]) => a + ":" + n).join(","); };
    const place = (k) => { k = String(k || "").toLowerCase(); if (/^[a-z0-9_]{1,24}$/.test(k)) doc.l = k; };

    // 아우텔리아: 지금까지 받은 메인 이야기로 막·장을 봄(같은 사이트 안의 게임 창이라 읽을 수 있음). 퀘스트 말고 다른 값은 읽지 않음
    function look() {
      if (o.game !== "autelia") return;
      try {
        const AU = o.win.AU, G = AU && AU.G, q = G && G.S && G.S.quests;
        if (!q || !AU.main || !AU.main.running || (AU.Prologue && (AU.Prologue.on || AU.Prologue.replay))) return;
        (AU.CHAPTERS || []).forEach((c) => { if (c.ids.some((i) => q[i])) reach(c.act, c.ch); });
        const lastCh = AU.CHAPTERS && AU.CHAPTERS[AU.CHAPTERS.length - 1];
        doc.z = !!(lastCh && lastCh.ids.every((i) => q[i] && q[i].state === "done"));   // 지금 나와 있는 이야기를 끝까지 함
        place(G.S.map);
      } catch (e) { /* 읽지 못하면 이번에는 건너뜀 */ }
    }
    function push(force) {
      clearTimeout(timer); timer = null;
      if (done === "stop" || writes >= MAX_WRITES) return;
      const wait = last + GAP_MS - Date.now();
      if (!force && wait > 0) { timer = setTimeout(() => push(true), wait); return; }
      look(); doc.m = Math.min(720, Math.round(o.visible() / 300000) * 5);
      const json = JSON.stringify(doc); if (json === sent) return;
      sent = json; writes++; last = Date.now(); setPend(uid, id, doc);
      cloud().usageSave(id, doc).then(() => clearPend(uid, id, json)).catch((e) => { if (e && e.code === "permission-denied") { done = "stop"; clearPend(uid, id); } });
    }
    const beat = setInterval(() => push(true), BEAT_MS);
    push(true);
    return {
      event(type, data) {
        if (done) return; data = data || {};
        if (o.game === "autelia") {
          if (type === "prologue_scene") { reach(0, data.scene | 0); place("prologue"); }
          else if (type === "died") fall(data.map);
          else if (!["quest_start", "quest_done", "map_enter", "prologue_done"].includes(type)) return;
          if (type === "map_enter") place(data.to);
        } else if (o.game === "maze" && type === "stage_end") {
          reach(1, data.stage | 0); place("stage_" + (data.stage | 0)); if (data.result && data.result !== "clear") fall("stage_" + (data.stage | 0));
        } else return;
        push(false);
      },
      save() { if (!done) push(true); },
      end() { if (done) return; push(true); clearInterval(beat); clearTimeout(timer); done = done || "end"; }
    };
  }
  function version(win) {
    try { const s = win.document.querySelector('script[src*="?v="]'), m = s && /\?v=([A-Za-z0-9.]{1,12})/.exec(s.getAttribute("src")); return m ? m[1] : ""; } catch (e) { return ""; }
  }
  // 창을 갑자기 닫아 못 보낸 마지막 상태는 다음에 로그인할 때 한 번 더 보냄(이틀이 지나면 서버가 받지 않음)
  function setPend(uid, id, doc) { const v = read(uid); v.pend = { id, doc }; write(uid, v); }
  function clearPend(uid, id, json) { const v = read(uid); if (v.pend && v.pend.id === id && (!json || JSON.stringify(v.pend.doc) === json)) { delete v.pend; write(uid, v); } }

  /* ---------- 지우기: 기록 끄기·탈퇴 때 이 기기에서 남긴 것 전부, 평소에는 보관 기간이 지난 것 ---------- */
  async function erase(uid, all) {
    const c = cloud(); if (!c) return true;
    const v = read(uid), old = v.docs.filter((x) => all || today() - x.d > KEEP_DAYS * DAY); let ok = true; const gone = new Set();
    for (const x of old) { try { await c.usageDelete(x.id); gone.add(x.id); } catch (e) { ok = false; } }
    const n = read(uid); n.docs = n.docs.filter((x) => !gone.has(x.id));
    if (all) { delete n.pend; delete n.code; delete n.made; }
    if (all && ok && !n.docs.length) forget(uid); else if (n.docs.length || n.code) write(uid, n);
    return ok;
  }
  // 로그인할 때 한 번: 다른 기기에서 기록을 껐다면 이 기기 것도 지우고, 못 보낸 기록이 있으면 보냄
  let synced = null;
  function sync() {
    const u = S.user, id = u && !u.demo ? u.id : null; if (id === synced) return; synced = id;
    if (!id || !cloud()) return;
    if (localOff(id)) {   // 이 기기에만 적어 둔 '끔'을 계정에도 적음(다른 기기에서도 멈추게)
      if (u.consents && u.consents.usage) markOff(id, false); else S.setUsageOff(true).then((r) => { if (r.ok) markOff(id, false); });
    }
    const v = read(id); if (!v.docs.length && !v.pend) return;
    if (isOff(u)) { erase(id, true); return; }
    if (v.pend && allowed()) { const p = v.pend; cloud().usageSave(p.id, p.doc).then(() => clearPend(id, p.id)).catch((e) => { if (e && e.code === "permission-denied") clearPend(id, p.id); }); }
    erase(id, false);
  }
  S.onChange(() => setTimeout(sync, 0));

  /* 기록 끄기·다시 켜기(마이페이지). 계정에 저장하므로 다른 기기에서도 멈춤 */
  async function setOff(off) {
    const u = S.user; if (!u || u.demo) return { ok: false };
    if (!off && localOff(u.id) && !(u.consents && u.consents.usage)) { markOff(u.id, false); return { ok: true }; }
    const r = await S.setUsageOff(off);
    if (!r.ok) { if (!(off && r.denied && markOff(u.id, true))) return r; return { ok: true, local: true, erased: await erase(u.id, true) }; }
    markOff(u.id, false);
    return off ? { ok: true, erased: await erase(u.id, true) } : { ok: true };
  }

  /* ---------- 안내 문구 ---------- */
  const ko = (d) => { const m = /^(\d+)-(\d+)-(\d+)$/.exec(d); return m ? m[1] + "년 " + +m[2] + "월 " + +m[3] + "일" : "시행일 미정"; };
  const ITEMS = "무작위 코드, 날짜와 시간대(3시간 단위), 화면을 본 시간(5분 단위), 진행한 막·장과 마지막 장소, 쓰러진 장소와 횟수, 기기 종류(PC·터치), 게임 버전";
  const barKey = () => "onoff-usage-notice:" + PLAN.start + (PLAN.fixed ? ":2" : "");   // 안내를 고쳐 다시 알리면 닫았던 분께도 한 번 더 보임
  const barClosed = () => { try { return localStorage.getItem(barKey()) === "1"; } catch (e) { return false; } };
  function bar() {   // 사이트 위쪽 안내 띠: 알리기 시작한 날부터 시행 30일 뒤까지, 닫으면 이 기기에서는 다시 안 나옴
    if (!noticed() || barClosed() || Date.now() > at(PLAN.start) + 30 * DAY) return "";
    return `<div class="usage-bar" id="usage-bar"><div class="wrap"><span><b>개인정보 처리방침 ${active() ? "변경" : "변경 예정"} (${ko(PLAN.start)} 시행)</b> ${held() ? "게임을 고치는 데 쓰는 이용 기록은 시작을 미루었고, 지금은 남기지 않습니다." : "게임을 고치는 데 쓰려고, 이름과 아이디 없이 이용 시간대와 멈춘 곳을 기록합니다. 연구에는 쓰지 않으며 마이페이지에서 끌 수 있습니다."} 가입할 때 받는 정보와 선택 동의 내용도 ${active() ? "바뀌었습니다" : "바뀝니다"}.</span><span class="usage-bar-act"><a href="#privacy">바뀐 내용 보기</a><button type="button" data-usage="close">닫기</button></span></div></div>`;
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest('[data-usage="close"]')) return;
    try { localStorage.setItem(barKey(), "1"); } catch (_) { /* 무시 */ }
    const b = document.getElementById("usage-bar"); if (b) b.remove();
  });
  const signupNote = () => (noticed() && !held() ? `<div class="note"><strong>동의와 별도로 기록하는 정보</strong> ${active() ? "" : ko(PLAN.start) + "부터 "}게임을 고치는 데 쓰려고 이용 기록(${ITEMS})을 남깁니다. 이름·이메일·계정 번호는 넣지 않고 최대 ${MAX_DAYS}일 뒤 지웁니다. 연구에는 쓰지 않으며, 마이페이지에서 언제든 끌 수 있습니다. 근거: 개인정보 보호법 제15조 제1항 제6호. <a href="#privacy" target="_blank" rel="noopener">처리방침 보기</a></div>` : "");
  function mypageBox() {
    const u = S.user; if (!noticed() || !u || u.demo) return "";
    const off = isOff(u), res = !!(u.consents && u.consents.research);
    return `<h3 style="margin-top:6px">게임 개선용 이용 기록</h3>
      <p style="font-size:var(--fs-sm);color:var(--ink-2)">게임을 고치는 데 쓰려고 ${ITEMS}을 기록합니다. 이름·이메일·계정 번호는 넣지 않고, 최대 ${MAX_DAYS}일 뒤 지우며, 연구에는 쓰지 않습니다.${active() || held() ? "" : " " + ko(PLAN.start) + "부터 시작합니다."}</p>
      <p style="font-size:var(--fs-sm)"><b>지금: ${off ? "기록하지 않음" : held() ? "시작을 미루어 기록하지 않음(시작하기 전에 다시 알립니다)" : res ? "이 기록은 남기지 않음(연구 활용에 동의하신 분은 게임 통계에 넣지 않습니다)" : active() ? "기록하는 중" : "시행일부터 기록함"}</b></p>
      <div class="consent-act"><button class="btn ghost sm" type="button" id="${off ? "usage-on" : "usage-off"}">${off ? "이용 기록 다시 켜기" : "이용 기록 끄기"}</button><p class="hint" style="font-size:var(--fs-xs);color:var(--ink-2);margin-top:6px">${off ? "꺼 둔 동안에는 어느 기기에서도 기록하지 않습니다." : "끄면 바로 멈추고 이 기기에서 남긴 기록을 지웁니다. 다른 기기에서 남긴 기록은 그 기기에서 다시 로그인할 때, 늦어도 " + MAX_DAYS + "일 안에 지워집니다. 게임 이용에는 제한이 없습니다."}</p></div>`;
  }
  function mypageMount(root) {
    [["#usage-off", true], ["#usage-on", false]].forEach(([sel, off]) => {
      const b = root.querySelector(sel); if (!b) return;
      b.addEventListener("click", async () => {
        b.disabled = true; const r = await setOff(off);
        if (!r.ok) { b.disabled = false; OnOff.UI.toast("저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); return; }
        OnOff.UI.toast(!off ? "이용 기록을 다시 켰습니다." : r.local ? "이 기기에서 껐습니다. 다른 기기에는 다음에 접속할 때 함께 적용합니다." : r.erased ? "이용 기록을 끄고, 이 기기에서 남긴 기록을 지웠습니다." : "이용 기록을 껐습니다. 일부 기록은 다음에 로그인할 때 지웁니다."); OnOff.App.render();
      });
    });
  }

  /* 처리방침 문구 바꾸기: 시행 전에는 지금 문구(a), 시행 뒤에는 새 문구(b)를 돌려주고, 바뀐 곳을 모아 전후 비교표를 만듦
     (표준 개인정보 보호지침 제21조: 변경·시행 시기와 내용을 계속 공개하고 변경 전후를 비교해 공개) */
  const changes = [];
  let past1 = false;   // 이전 처리방침을 만드는 동안(asOld): 늘 예전 문구를 돌려주고 비교표에는 더하지 않음
  const text = (where, a, b) => { if (past1) return a; changes.push([where, a, b]); return active() ? b : a; };
  const asOld = (make) => { past1 = true; try { return make(); } finally { past1 = false; } };
  const untilKo = () => { const t = at(PLAN.start); return isNaN(t) ? "" : ko(new Date(t + KST - DAY).toISOString().slice(0, 10)); };   // 시행일 전날
  const add = (where, b) => { const t = text(where, "", b); return t ? [t] : []; };
  const HELD = ["게임 개선용 이용 기록: 시작을 미루었습니다", ["아래에 적은 게임 개선용 이용 기록은 아직 남기지 않습니다. 시작하기 전에 이 화면과 사이트 위쪽에 다시 알립니다."]];
  const compare = (ask) => (noticed() ? (held() ? [HELD] : []).concat([["처리방침·약관 변경 안내 (" + ko(PLAN.start) + " 시행)", ["변경을 알린 날: " + ko(PLAN.notice) + (PLAN.fixed ? (PLAN.fixed === PLAN.notice ? "(같은 날" : "(" + ko(PLAN.fixed)) + " 성별·이용 목표 부분을 고쳐 다시 알림)" : "") + " · 시행일: " + ko(PLAN.start) + ". 바뀐 곳은 아래와 같습니다." + (PLAN.fixed ? " 처음 알릴 때 성별과 이용 목표를 새로 받지 않는다고 적었으나, 따로 동의하신 분께만 받는 것으로 고쳤습니다." : "") + (ask ? " 바뀌는 내용에 대한 문의와 처리정지 요청: " + ask : ""),
    `<div class="adm-table"><table class="usage-diff"><thead><tr><th>항목</th><th>변경 전</th><th>변경 뒤</th></tr></thead><tbody>${changes.filter((x) => x[0].indexOf("이용약관") !== 0).concat(changes.filter((x) => x[0].indexOf("이용약관") === 0)).map(([w, a, b]) => `<tr><td>${w}</td><td>${a || "(없음)"}</td><td>${b || "(삭제)"}</td></tr>`).join("")}</tbody></table></div>`]]]) : []);

  return { countResearch: () => !active() || COUNT_RESEARCH, active, noticed, held, stale, allowed, session, erase, bar, signupNote, mypageBox, mypageMount, text, add, asOld, untilKo, compare, ITEMS, MAX_DAYS, KEEP_DAYS, CODE_DAYS, get start() { return PLAN.start; }, policyVersion: (base) => (active() ? PLAN.start : base), startKo: () => ko(PLAN.start), today, DAY };
})();
