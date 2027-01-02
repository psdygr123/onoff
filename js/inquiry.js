/* 1대1 문의(비밀 게시글): 회원이 쓰고 운영자가 답합니다. 글 하나에 답 하나. 2027-01-02 렬이 고른 가안.
   주소: #ask(회원: 내 문의, 관리자: 받은 문의), #ask-new(쓰기), #ask-<글 이름>(글 보기, 관리자는 답 쓰기)
   - 누가 읽고 쓰는지는 서버 규칙(firestore.rules의 inquiries)이 정합니다. 이 화면은 허락된 글만 받아 옵니다.
   - ▶ 여는 날: 아래 START. 비어 있으면 메뉴와 화면이 모두 없습니다. 고친 처리방침의 시행일을 적고, 그 전에 firestore.rules를 콘솔에 게시해야 합니다.
   - 쓰던 글은 이 탭의 메모리에만 둡니다(다른 화면에 다녀와도 남고, 탭을 닫거나 로그아웃하면 사라짐). */
window.OnOff = window.OnOff || {};
OnOff.Inquiry = (function () {
  const START = "";   // 예: "2027-01-20" (한국 시각 0시부터)
  const { esc, toast } = OnOff.UI, S = OnOff.State;
  const KINDS = { account: "계정과 로그인", game: "게임", save: "기록과 저장", privacy: "개인정보", etc: "그 밖에" };
  const MAX = { title: 60, body: 2000, answer: 3000, keep: 10 }, DAY = 864e5, KEEP = 365 * DAY, SOON = 30 * DAY;   // 규칙의 숫자와 같아야 함(tests/inquiry.js가 대조)
  const cloud = () => (OnOff.Cloud && OnOff.Cloud.enabled && OnOff.Cloud.askMine ? OnOff.Cloud : null);
  const on = () => !!(/^\d{4}-\d{2}-\d{2}$/.test(api.START) && cloud() && Date.now() >= Date.parse(api.START + "T00:00:00+09:00"));
  const user = () => S.user, boss = () => !!(S.user && S.user.admin), nick = (u) => u.nickname || u.name || "";   // 화면에 보이는 이름. 본명은 쓰지 않음

  let owner = "", rows = null, failed = "", asked = null, tab = "wait", draft = null, answers = {}, shown = null, askDel = false, askedAt = 0;
  const fresh = () => ({ kind: "", title: "", body: "" });
  function reset() { owner = user() ? user().id : ""; rows = null; failed = ""; asked = null; tab = "wait"; draft = fresh(); answers = {}; askDel = false; }
  const same = () => owner === (user() ? user().id : "");
  const end = (r) => (r.answeredAt || r.at) + KEEP, waiting = () => (rows || []).filter((r) => !r.answer);
  const text = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  const clean = (o) => Object.keys(o).map((id) => { const d = o[id]; return { id, uid: text(d.uid, 128), slot: d.slot, name: text(d.name, 40), kind: KINDS[d.kind] ? d.kind : "etc", title: text(d.title, MAX.title), body: text(d.body, MAX.body), at: +d.at || Date.now(), answer: text(d.answer, MAX.answer), answeredAt: +d.answeredAt || 0, seen: !!d.seen }; });

  /* 서버에서 받아 오기. 기간이 지난 글은 여기서 지움(무료 요금제에는 저절로 도는 서버가 없음): 회원은 자기 글, 관리자는 모두 */
  function load(force) {
    if (!same()) reset();
    const c = cloud(), u = user(); if (!on() || !u || u.demo || u.needVerify) return Promise.resolve();
    if (asked && !force && Date.now() - askedAt < 3e5) return asked;
    const mine = owner; askedAt = Date.now();
    asked = (boss() ? c.askAll(Date.now() - KEEP) : c.askMine(u.id)).then(async (o) => {
      if (mine !== owner || !same()) return;
      const all = clean(o || {}), old = all.filter((r) => end(r) <= Date.now());
      rows = all.filter((r) => end(r) > Date.now()).sort((a, b) => b.at - a.at); failed = "";
      for (const r of old) await c.askDrop(r.id).catch((e) => console.warn("기간이 지난 문의를 지우지 못했습니다", e));
    }, (e) => { if (mine !== owner) return; console.warn("문의를 불러오지 못했습니다", e); failed = e && e.code === "permission-denied" ? "rules" : "net"; asked = null; }).then(paint);
    return asked;
  }

  /* 위쪽 메뉴의 수와 '새 답변' 한 줄. 답이 온 뒤에 그 자리만 채움 */
  const badge = (n) => (n ? ` <i class="ask-n" aria-label="답변을 기다리는 문의 ${n}개">${n}</i>` : "");
  const count = () => `<span data-ask-n>${on() && boss() && same() ? badge(waiting().length) : ""}</span>`;
  const bar = () => { const n = on() && user() && !boss() && same() ? (rows || []).find((r) => r.answer && !r.seen) : null; return n ? `<div class="ask-bar"><div class="wrap"><span>1대1 문의에 <b>새 답변</b>이 있습니다.</span><a href="#ask-${esc(n.id)}">답변 보기</a></div></div>` : ""; };
  const top = () => { if (!same()) reset(); if (on() && user()) load(); return `<div data-ask-bar>${bar()}</div>`; };
  const adminBox = () => (on() ? `<p class="note ask-inbox"><span>답변을 기다리는 문의 <b data-ask-c>${rows && same() ? waiting().length : "…"}</b>개</span><a class="btn ghost sm" href="#ask">받은 문의 보기</a></p>` : "");
  function paint() {
    document.querySelectorAll("[data-ask-n]").forEach((x) => { x.outerHTML = count(); });
    document.querySelectorAll("[data-ask-bar]").forEach((x) => { x.innerHTML = bar(); });
    document.querySelectorAll("[data-ask-c]").forEach((x) => { x.textContent = rows ? waiting().length : "…"; });
    if (shown && shown.root.isConnected && shown.root.querySelector("[data-ask-wait]")) draw();
  }

  /* ---------- 화면 ---------- */
  const fmt = (t, o) => new Date(t).toLocaleDateString("ko-KR", Object.assign({ timeZone: "Asia/Seoul" }, o));
  const date = (t) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date(t)).replace(/-/g, "."), hour = (t) => new Date(t).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
  const chip = (r) => (!r.answer ? '<em class="ask-s wait">답변 대기</em>' : !boss() && !r.seen ? '<em class="ask-s new">새 답변</em>' : '<em class="ask-s">답변 완료</em>') + (boss() && !r.answer && end(r) - Date.now() < SOON ? ` <em class="ask-s wait">${fmt(end(r), { month: "long", day: "numeric" })}에 지워짐</em>` : "");
  const row = (r) => `<li><a class="ask-row" href="#ask-${esc(r.id)}"><span class="ask-top"><small>${KINDS[r.kind]}${boss() ? " · " + esc(r.name) : ""}</small>${chip(r)}</span><b>${esc(r.title)}</b><time>${date(r.at)}</time></a></li>`;
  const frame = (html, cls) => `<div class="wrap page"><div class="nt-list ask${cls ? " " + cls : ""}">${html}</div></div>`;
  const back = '<a class="nt-back" href="#ask">← 문의 목록</a>';
  const mailTo = '<a href="#contact">문의 화면의 이메일</a>';
  const hold = () => (failed ? `<div data-ask-wait><p class="nt-none">문의를 불러오지 못했습니다. ${failed === "net" ? "인터넷 연결을 확인하고 다시 눌러 주세요." : "잠시 뒤 다시 눌러 주세요. 급하시면 " + mailTo + "로 보내 주세요."}</p><button class="btn ghost" type="button" data-ask="again">다시 불러오기</button></div>` : '<p class="nt-none" data-ask-wait role="status">불러오는 중입니다.</p>');

  function listPage() {
    const head = boss() ? '<div class="nt-head"><h1>받은 문의</h1></div>' : '<div class="nt-head"><h1>1대1 문의</h1><a class="btn" href="#ask-new">문의 쓰기</a></div><p class="ask-sub">내가 쓴 글만 보입니다. 나와 운영자만 읽을 수 있습니다.</p>';
    if (!rows) return frame(head + hold());
    if (!boss()) return frame(head + (rows.length ? `<ul class="ask-rows line">${rows.map(row).join("")}</ul>` : '<p class="nt-none">아직 쓴 문의가 없습니다.</p>') + `<p class="ask-note">문의와 답변은 답한 날부터 1년(답하지 않은 문의는 쓴 날부터 1년) 동안 보관하고 지웁니다. 먼저 지우시거나 탈퇴하시면 그때 지워집니다.</p>`);
    const w = waiting().reverse(), pick = { wait: w, done: rows.filter((r) => r.answer), all: rows }[tab];   // 기다리는 글은 오래된 것부터
    return frame(head + `<div class="nt-tabs" role="group" aria-label="문의 갈래">${[["wait", "답변 대기" + (w.length ? " " + w.length : "")], ["done", "답변 완료"], ["all", "전체"]].map(([k, t]) => `<button type="button" data-ask-tab="${k}" aria-pressed="${tab === k}">${t}</button>`).join("")}</div>
      ${pick.length ? `<ul class="ask-rows">${pick.map(row).join("")}</ul>` : `<p class="nt-none">${tab === "wait" ? "답변을 기다리는 문의가 없습니다." : "문의가 없습니다."}</p>`}`);
  }
  const left = (k, v) => `<span class="ask-count" data-count="${k}">${v.length} / ${MAX[k]}자</span>`;
  const err = (k) => `<p class="err-msg" id="ask-e-${k}" role="alert"></p>`;
  function writePage() {
    if (!rows) return frame(back + "<h1>문의 쓰기</h1>" + hold());
    if (rows.length >= MAX.keep) return frame(back + `<h1>문의 쓰기</h1><p class="nt-none">문의는 한 번에 ${MAX.keep}개까지 보관됩니다. 지난 문의를 지우시면 새로 쓸 수 있습니다.</p>`);
    return frame(back + `<h1>문의 쓰기</h1><form class="ask-form" novalidate>
      <fieldset class="field" data-k="kind"><legend class="legend">종류</legend><div class="ask-kinds">${Object.keys(KINDS).map((k) => `<label><input type="radio" name="ask-kind" value="${k}"${draft.kind === k ? " checked" : ""} aria-describedby="ask-e-kind"><span>${KINDS[k]}</span></label>`).join("")}</div>${err("kind")}</fieldset>
      <div class="field" data-k="title"><label for="ask-title">제목</label><input id="ask-title" type="text" maxlength="${MAX.title}" value="${esc(draft.title)}" autocomplete="off" aria-describedby="ask-e-title">${err("title")}</div>
      <div class="field" data-k="body"><div class="ask-lab"><label for="ask-body">내용</label>${left("body", draft.body)}</div><textarea id="ask-body" maxlength="${MAX.body}" rows="7" aria-describedby="ask-tip ask-e-body">${esc(draft.body)}</textarea>${err("body")}</div>
      <div class="ask-tip" id="ask-tip"><p>비밀번호, 주민등록번호, 건강이나 진료에 관한 내용은 적지 말아 주세요.</p><p>글은 나와 운영자만 볼 수 있습니다. 답변은 바로 드리지 못할 수 있고, 답변이 오면 로그인했을 때 알려 드립니다. 메일은 가지 않습니다.</p><p>위기 상황이라면 자살예방상담전화 109에 연락해 주세요.</p></div>
      <p class="err-msg" data-ask-msg role="alert"></p><div class="nt-act"><button class="btn" type="submit">보내기</button><button class="btn ghost" type="button" data-action="go" data-to="ask">취소</button></div></form>`);
  }
  const reply = (r) => `<div class="ask-answer"><p><b>운영자 답변</b> <time>${date(r.answeredAt)}</time></p><div>${esc(r.answer)}</div></div>`;
  function postPage(r) {
    const a = answers[r.id] != null ? answers[r.id] : r.answer;
    return frame(back + `<h1>${esc(r.title)}</h1><p class="ask-meta">${KINDS[r.kind]}${boss() ? " · " + esc(r.name) : ""} · ${date(r.at)}${boss() ? " " + hour(r.at) : ""} · ${r.answer ? "답변 완료" : "답변 대기"}</p><div class="ask-body">${esc(r.body)}</div>
      ${boss() ? `<form class="ask-form" data-id="${esc(r.id)}" novalidate><div class="field" data-k="answer"><div class="ask-lab"><label for="ask-answer">답변</label>${left("answer", a)}</div><textarea id="ask-answer" maxlength="${MAX.answer}" rows="7" aria-describedby="ask-e-answer">${esc(a)}</textarea>${err("answer")}</div>
        <p class="ask-note">보내면 글쓴이에게 바로 보입니다. 보낸 뒤에도 고칠 수 있고, 고치면 글쓴이에게 다시 새 답변으로 보입니다.</p><p class="err-msg" data-ask-msg role="alert"></p><div class="nt-act"><button class="btn" type="submit">${r.answer ? "고쳐서 보내기" : "답변 보내기"}</button></div></form>`
      : (r.answer ? reply(r) : '<p class="ask-note">운영자가 답변하면 로그인했을 때 알려 드립니다.</p>') + (askDel
        ? '<div class="nt-ask" role="group" aria-labelledby="ask-del-t" tabindex="-1"><h2 id="ask-del-t">이 문의를 지울까요?</h2><p>답변도 함께 지워지고 되살릴 수 없습니다.</p><div><button class="btn danger" type="button" data-ask="drop">지우기</button><button class="btn ghost" type="button" data-ask="keep">그대로 두기</button></div><p class="err-msg" data-ask-msg role="alert"></p></div>'
        : `<p class="ask-tail">${r.answer ? "더 물어볼 것이 있으면 새로 써 주세요. " : ""}<button class="ask-link" type="button" data-ask="ask-drop">이 문의 지우기</button></p>`)}`, "ask-one");
  }
  function html(param) {
    const u = user();
    if (!on()) return frame('<h1>1대1 문의</h1><p class="nt-none">아직 준비 중인 화면입니다.</p><button class="btn" type="button" data-action="go" data-to="contact">문의 화면 보기</button>');
    if (u.demo) return frame(`<h1>1대1 문의</h1><p class="nt-none">체험 계정으로는 쓸 수 없습니다. 가입하신 뒤 쓰시거나 ${mailTo}로 보내 주세요.</p>`);
    if (!param || (param === "new" && boss())) return listPage();
    if (param === "new") return writePage();
    const r = rows && rows.find((x) => x.id === param); if (r) return postPage(r);
    return frame(back + (rows ? '<h1>찾으시는 문의가 없습니다</h1><p class="nt-none">지워졌거나 주소가 바뀐 글입니다.</p>' : hold()));
  }

  /* ---------- 누르고 쓰기 ---------- */
  const $ = (q) => shown.root.querySelector(q);
  function draw() { shown.root.innerHTML = html(shown.param); see(); }
  function see() {   // 답을 열어 보면 '새 답변' 표시를 끔
    const r = !boss() && rows && rows.find((x) => x.id === shown.param); if (!r || !r.answer || r.seen) return;
    r.seen = true; paint(); cloud().askSeen(r.id).catch((e) => console.warn("읽음 표시를 남기지 못했습니다", e));
  }
  function wrong(k, t) { const f = $(`[data-k="${k}"]`), m = $("#ask-e-" + k); f.classList.toggle("invalid", !!t); m.textContent = t || ""; const i = f.querySelector("input, textarea"); i.setAttribute("aria-invalid", String(!!t)); return t ? i : null; }
  function say(t) { const m = $("[data-ask-msg]"); if (m) { m.innerHTML = t; m.classList.toggle("show", !!t); } }
  const busy = (x) => shown.root.querySelectorAll('button[type="submit"], .nt-ask button').forEach((b) => { b.disabled = x; });
  const here = (root) => shown && shown.root === root && root.isConnected;

  async function send(root, param) {
    const d = { kind: draft.kind, title: draft.title.trim(), body: draft.body.trim() };
    const bad = [wrong("kind", d.kind ? "" : "종류를 골라 주세요."), wrong("title", d.title ? "" : "제목을 적어 주세요."), wrong("body", d.body ? "" : "내용을 적어 주세요.")].find(Boolean);
    if (bad) return bad.focus();
    const u = user(), slot = Array.from({ length: MAX.keep }, (_, i) => i).find((i) => !rows.some((r) => r.slot === i)); say(""); busy(true);
    try {
      const id = await cloud().askSend(u.id, slot, { name: nick(u), ...d });
      if (!user() || user().id !== u.id) return; draft = fresh(); await load(true); toast("문의를 보냈습니다."); if (here(root) && shown.param === param) location.hash = "ask-" + id;
    } catch (e) {
      console.warn("문의를 보내지 못했습니다", e); let t = "보내지 못했습니다. 쓰신 글은 이 화면에 그대로 있습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.";
      if (e && e.code === "permission-denied") {
        const last = await cloud().askLast(u.id).catch(() => 0), m = Math.ceil((last + 6e5 - Date.now()) / 6e4); await load(true);
        t = m > 0 ? `문의는 10분에 한 번 보낼 수 있습니다. ${Math.min(m, 10)}분 뒤에 다시 눌러 주세요. 쓰신 글은 그대로 있습니다.` : `보내지 못했습니다. 쓰신 글은 그대로 있습니다. 다시 눌러도 되지 않으면 ${mailTo}로 보내 주세요.`;
      }
      if (here(root) && shown.param === param) { say(t); busy(false); }
    }
  }
  async function answer(root, id) {
    const r = rows.find((x) => x.id === id), t = (answers[id] != null ? answers[id] : r.answer).trim(), bad = wrong("answer", t ? "" : "답변을 적어 주세요."); if (bad) return bad.focus();
    say(""); busy(true);
    try { await cloud().askAnswer(id, t, !r.answer); delete answers[id]; await load(true); toast("답변을 보냈습니다."); if (here(root) && shown.param === id) location.hash = "ask"; }
    catch (e) { console.warn("답변을 보내지 못했습니다", e); await load(true); const gone = rows && !rows.some((x) => x.id === id); if (here(root) && shown.param === id) { say(gone ? "글쓴이가 지운 문의입니다." : "보내지 못했습니다. 쓰신 답변은 그대로 있습니다. 잠시 뒤 다시 눌러 주세요."); busy(false); } }
  }
  async function drop(root, id) {
    busy(true);
    try { await cloud().askDrop(id); rows = rows.filter((r) => r.id !== id); askDel = false; paint(); toast("문의를 지웠습니다."); if (here(root)) location.hash = "ask"; }
    catch (e) { console.warn(e); if (here(root)) { say("지우지 못했습니다. 잠시 뒤 다시 눌러 주세요."); busy(false); } }
  }
  function wire(root) {
    root.onclick = (e) => {
      const t = e.target.closest("[data-ask-tab]"); if (t) { tab = t.dataset.askTab; draw(); $(`[data-ask-tab="${tab}"]`).focus(); return; }
      const b = e.target.closest("[data-ask]"); if (!b) return; const a = b.dataset.ask;
      if (a === "again") { failed = ""; draw(); load(true); }
      else if (a === "ask-drop") { askDel = true; draw(); $(".nt-ask").focus(); }
      else if (a === "keep") { askDel = false; draw(); $('[data-ask="ask-drop"]').focus(); }
      else if (a === "drop") drop(root, shown.param);
    };
    root.oninput = (e) => {
      const t = e.target, k = { "ask-title": "title", "ask-body": "body", "ask-answer": "answer" }[t.id] || (t.name === "ask-kind" ? "kind" : ""); if (!k) return;
      if (k === "answer") answers[shown.param] = t.value; else draft[k] = t.value;
      const c = $(`[data-count="${k}"]`); if (c) c.textContent = `${t.value.length} / ${MAX[k]}자`; if ($(`[data-k="${k}"]`).classList.contains("invalid")) wrong(k, "");
    };
    root.onsubmit = (e) => { if (!e.target.classList.contains("ask-form")) return; e.preventDefault(); if (boss()) answer(root, shown.param); else send(root, shown.param); };
  }
  const dirty = () => !!(shown && ((shown.param === "new" && (draft.title.trim() || draft.body.trim())) || answers[shown.param] != null));
  const warn = (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } };
  OnOff.Views.ask = {
    render({ param }) { if (!same()) reset(); askDel = false; return html(param); },
    mount(root, { param }) { shown = { root, param }; if (!on() || user().demo) return; wire(root); see(); window.addEventListener("beforeunload", warn); load(param !== "new" && !rows); },
    unmount() { if (shown) shown.root.onclick = shown.root.oninput = shown.root.onsubmit = null; shown = null; window.removeEventListener("beforeunload", warn); }
  };
  const api = { START, KINDS, MAX, KEEP, on, top, count, adminBox, load };
  return api;
})();
