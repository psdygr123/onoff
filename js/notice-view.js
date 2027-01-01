/* 공지사항 화면: 목록(#notice), 글(#notice-<id>), 첫 화면 배너 아래의 한 줄. 글은 js/notices.js 파일과 서버(관리자가 js/notice-edit.js 화면에서 쓴 것)에 있습니다. */
window.OnOff = window.OnOff || {};
OnOff.Notice = (function () {
  const { esc } = OnOff.UI;
  const KIND = { update: { name: "업데이트", tab: "업데이트" }, privacy: { name: "개인정보", tab: "개인정보·약관" } };
  const ID = /^[a-z0-9-]+$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
  const LINKS = { "intro-autelia": "아우텔리아 보기", privacy: "처리방침 보기", terms: "이용약관 보기", contact: "문의하기" };
  // 모양이 틀린 글은 보여 주지 않음(한 편의 실수로 화면 전체가 멈추지 않게)
  const good = (n) => !!n && ID.test(n.id) && !!KIND[n.kind] && DATE.test(n.date) && !!n.title;
  const FILE = (OnOff.NOTICES || []).filter(good);

  /* ---------- 서버에 있는 글 ----------
     js/notices.js 파일의 글이 바탕이고, 서버(notices)에 같은 주소의 글이 있으면 서버 것이 대신합니다. gone 표시가 있으면 파일의 글도 숨깁니다.
     서버에 닿지 않거나 규칙이 아직 게시되지 않았으면 파일의 글만 보입니다. */
  const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : ""), arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  const pairs = (v, n) => arr(v, n).filter(Array.isArray).map((x) => [text(x[0], 80), text(x[1], 1000)]).filter((x) => x[0] || x[1]);
  function unpack(id, d) {   // 서버 문서 → 글. 담긴 모양을 믿지 않고 하나씩 꺼냄
    let b = {}; try { b = JSON.parse(d.body) || {}; } catch (e) { b = {}; }
    const n = { id, kind: d.kind, date: text(d.date, 10), edited: DATE.test(d.edited) ? d.edited : "", title: text(d.title, 80), summary: text(d.summary, 120), lead: text(b.lead, 2000), tail: text(b.tail, 2000), at: d.updatedAt || 0,
      facts: pairs(b.facts, 10), words: arr(b.words, 40).map((x) => text(x, 2000)).filter(Boolean), sections: arr(b.sections, 20).filter(Array.isArray).map((x) => [text(x[0], 80), pairs(x[1], 60)]) };
    if (b.link && LINKS[b.link.to]) n.link = { to: b.link.to, text: text(b.link.text, 40) || LINKS[b.link.to] };
    return n;
  }
  function pack(n) {   // 글 → 서버 문서
    const body = { facts: n.facts || [], words: n.words || [], sections: n.sections || [] };
    ["lead", "tail", "link"].forEach((k) => { if (n[k]) body[k] = n[k]; });
    return { kind: n.kind, date: n.date, edited: n.edited || "", title: n.title, summary: n.summary || "", body: JSON.stringify(body) };
  }
  let server = {}, drafts = null, list = [], asked = null, askedAt = 0, waiting = false, checked = null, shown = null;
  function rebuild() {
    const now = FILE.filter((n) => !server[n.id]).concat(Object.keys(server).filter((id) => !server[id].gone).map((id) => unpack(id, server[id])).filter(good));
    list = now.map((n, i) => ({ n, i })).sort((a, b) => (a.n.date < b.n.date ? 1 : a.n.date > b.n.date ? -1 : a.i - b.i)).map((x) => x.n);
  }
  rebuild();
  const cloud = () => (OnOff.Cloud && OnOff.Cloud.enabled && OnOff.Cloud.notices ? OnOff.Cloud : null);
  const user = () => (OnOff.State && OnOff.State.user) || null;
  function load(force) {   // 한 번 읽은 뒤 5분 동안은 다시 묻지 않음
    const c = cloud(); if (!c) return Promise.resolve();
    if (asked && !force && Date.now() - askedAt < 3e5) return asked;
    askedAt = Date.now(); waiting = true;
    const got = c.notices().then((o) => { const old = JSON.stringify(server); server = o || {}; rebuild(); return JSON.stringify(server) !== old; }, () => false);
    asked = Promise.race([got, new Promise((r) => setTimeout(() => r(false), 8000))]).then((changed) => { waiting = false; if (changed || (shown && shown.root.querySelector("[data-nt-wait]"))) refresh(); });
    got.then((changed) => { if (changed && !waiting) refresh(); });   // 8초보다 늦게 온 답도 보여 줌
    return asked;
  }
  /* 이 계정이 글을 고칠 수 있는지: 관리자이면서, 서버 규칙이 작성 중인 글을 읽게 해 줄 때만. 규칙을 게시하기 전에는 단추가 보이지 않음 */
  function check(force) {
    const c = cloud(), u = user(); if (!c || !u || !u.admin) { drafts = null; checked = null; return Promise.resolve(false); }
    if (checked && checked.id === u.id && !force) return checked.job;
    const job = c.noticeDrafts().then((o) => { if (user() !== u) return false; drafts = {}; Object.keys(o || {}).filter((id) => ID.test(id)).forEach((id) => { drafts[id] = unpack(id, o[id]); }); refresh(); return true; }, () => { drafts = null; checked = null; return false; });
    checked = { id: u.id, job }; return job;
  }
  const canEdit = () => { const u = user(); return !!(drafts && u && u.admin && checked && checked.id === u.id); };
  // 서버의 답이 늦게 왔을 때 지금 보이는 부분만 다시 그림(스크롤과 다른 화면은 건드리지 않음)
  function refresh() {
    if (shown && shown.root.isConnected && shown.root.querySelector(".nt-list, .nt-post") && !shown.root.querySelector(".nt-ask")) { shown.root.innerHTML = view.render(shown.ctx); wire(shown.root); }
    const s = document.querySelector("#main .nt-strip"), h = document.querySelector("#main .banner"); if (!s && !h) return;
    const t = document.createElement("template"); t.innerHTML = strip(true); const next = t.content.firstElementChild;
    if (s && next) s.replaceWith(next); else if (s) s.remove(); else if (next) h.after(next);
  }
  const kind = (n) => `<span class="nt-kind nt-${n.kind}">${KIND[n.kind].name}</span>`;
  const dot = (d) => `<time datetime="${d}">${d.replace(/-/g, ".")}</time>`;
  let tab = "all";   // 글을 읽고 돌아와도 고른 갈래가 그대로이게

  const row = (n) => `<li data-kind="${n.kind}"${tab === "all" || tab === n.kind ? "" : " hidden"}><a class="nt-row" href="#notice-${n.id}">${kind(n)}<span class="nt-text"><b>${esc(n.title)}</b>${n.summary ? `<small>${esc(n.summary)}</small>` : ""}</span>${dot(n.date)}</a></li>`;
  const day = (t) => new Date(t).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });
  const draftBox = () => { const d = Object.values(drafts || {}).sort((a, b) => b.at - a.at); return canEdit() && d.length ? `<div class="note nt-drafts"><strong>작성 중인 글 ${d.length}개</strong> 관리자만 볼 수 있습니다.<ul>${d.map((n) => `<li><a href="#write-${n.id}">${esc(n.title || "제목 없는 글")}</a> <small>${n.at ? day(n.at) + "에 저장" : ""}</small></li>`).join("")}</ul></div>` : ""; };
  const listPage = () => `<div class="wrap page"><div class="nt-list">
      <div class="nt-head"><h1>공지사항</h1>${canEdit() ? '<a class="btn sm" href="#write">글쓰기</a>' : ""}</div>${draftBox()}
      <div class="nt-tabs" role="group" aria-label="공지 갈래">${[["all", "전체"]].concat(Object.keys(KIND).map((k) => [k, KIND[k].tab])).map(([k, t]) => `<button type="button" data-nt="${k}" aria-pressed="${tab === k}">${t}</button>`).join("")}</div>
      <ul class="nt-rows">${list.map(row).join("")}</ul>
      <p class="nt-none" role="status"${list.some((n) => tab === "all" || n.kind === tab) ? " hidden" : ""}>아직 올린 글이 없습니다.</p>
    </div></div>`;

  const item = ([a, b]) => `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`;
  const edited = (n) => { const [, m, d] = (n.edited || "").split("-"); return d ? `<span>${+m}월 ${+d}일 수정</span>` : ""; };
  const article = (n, tools) => `
      <header><p class="nt-meta">${kind(n)}${DATE.test(n.date) ? dot(n.date) : ""}${edited(n)}</p><h1>${esc(n.title)}</h1>${tools || ""}
        ${(n.facts || []).length ? `<dl>${n.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}</header>
      ${n.lead ? `<p class="nt-lead">${esc(n.lead)}</p>` : ""}
      ${(n.words || []).length ? `<section class="nt-words"><h2>개발자의 말</h2><div>${n.words.map((t) => `<p>${esc(t)}</p>`).join("")}</div></section>` : ""}
      ${(n.sections || []).map(([t, items]) => `<section><h2>${esc(t)}</h2><ul>${items.map(item).join("")}</ul></section>`).join("")}
      ${n.tail ? `<p class="nt-tail">${esc(n.tail)}</p>` : ""}`;
  const postPage = (n) => `<div class="wrap page"><article class="nt-post" data-id="${n.id}">
      <a class="nt-back" href="#notice">← 공지사항</a>${article(n, canEdit() ? `<div class="nt-tools"><a class="btn ghost sm" href="#write-${n.id}">수정</a><button class="btn danger sm" type="button" data-nt-del>삭제</button></div>${drafts[n.id] ? '<p class="nt-hint">아직 공개하지 않은 수정 내용이 있습니다. 수정을 누르면 이어서 씁니다.</p>' : ""}` : "")}
      <div class="nt-act">${n.link ? `<button class="btn" type="button" data-action="go" data-to="${esc(n.link.to)}">${esc(n.link.text)}</button>` : ""}<button class="btn ghost" type="button" data-action="go" data-to="notice">목록 보기</button></div>
    </article></div>`;

  /* 첫 화면의 한 줄: 가장 새로운 글. 위쪽에 처리방침 안내 띠가 떠 있는 동안에는 같은 말이 겹치지 않게 업데이트 글을 보임(js/usage.js의 bar) */
  function strip(quiet) {
    if (!quiet) load();
    const barOn = !!(OnOff.Usage && OnOff.Usage.bar()), n = list.find((x) => !(barOn && x.kind === "privacy"));
    if (!n) return "";
    const [, m, d] = n.date.split("-");
    return `<div class="nt-strip"><div class="wrap">${kind(n)}<a class="nt-title" href="#notice-${n.id}">${esc(n.title)}</a><time datetime="${n.date}">${+m}월 ${+d}일</time><a class="link-line" href="#notice">공지사항 모두 보기</a></div></div>`;
  }

  /* 지우기 전 확인. 잠시 내려 두는 길도 함께 보여 줌 */
  function askDelete(root, id) {
    const n = list.find((x) => x.id === id), head = root.querySelector(".nt-post header"); if (!n || !head || root.querySelector(".nt-ask")) return;
    head.insertAdjacentHTML("afterend", `<div class="nt-ask" role="group" aria-labelledby="nt-ask-t" tabindex="-1"><h2 id="nt-ask-t">이 글을 지울까요?</h2><p>지우면 되살릴 수 없습니다. 잠시 내려 두려면 비공개로 바꿔 주세요. 작성 중인 글로 옮겨지고, 다시 공개할 수 있습니다.</p>
      <div><button class="btn danger" type="button" data-nt-do="delete">지우기</button><button class="btn ghost" type="button" data-nt-do="hide">비공개로 바꾸기</button><button class="btn ghost" type="button" data-nt-do="keep">그대로 두기</button></div><p class="err-msg" role="alert"></p></div>`);
    const box = root.querySelector(".nt-ask"); box.focus();
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-nt-do]"); if (!b) return; const what = b.dataset.ntDo;
      if (what === "keep") { box.remove(); const d = root.querySelector("[data-nt-del]"); if (d) d.focus(); return; }
      box.querySelectorAll("button").forEach((x) => { x.disabled = true; });
      try {
        // 내린 글은 고치던 내용이 있으면 그것을, 없으면 공개했던 글을 작성 중인 글로 남김
        await OnOff.Cloud.noticeClose(id, FILE.some((x) => x.id === id), what === "hide" ? pack(drafts[id] || n) : null);
        await Promise.all([load(true), check(true)]); box.remove();
        OnOff.UI.toast(what === "hide" ? "비공개로 바꿨습니다. 작성 중인 글에 있습니다." : "글을 지웠습니다."); location.hash = "notice";
      } catch (err) {
        console.warn("공지사항 내리기 실패", err); box.querySelectorAll("button").forEach((x) => { x.disabled = false; });
        const m = box.querySelector(".err-msg"); m.textContent = "처리하지 못했습니다. 글은 그대로 있습니다. 잠시 뒤 다시 눌러 주세요."; m.classList.add("show");
      }
    });
  }
  function wire(root) {
    const del = root.querySelector("[data-nt-del]"); if (del) del.addEventListener("click", () => askDelete(root, root.querySelector(".nt-post").dataset.id));
    const box = root.querySelector(".nt-tabs"); if (!box) return;
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-nt]"); if (!b) return;
      tab = b.dataset.nt; let shownRows = 0;
      box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      root.querySelectorAll(".nt-rows li").forEach((li) => { li.hidden = !(tab === "all" || li.dataset.kind === tab); if (!li.hidden) shownRows++; });
      root.querySelector(".nt-none").hidden = shownRows > 0;
    });
  }
  const view = OnOff.Views.notice = {
    render(ctx) {
      if (ctx.param == null) return listPage();
      const n = list.find((x) => x.id === ctx.param); if (n) return postPage(n);
      const wait = waiting || (cloud() && !asked);   // 서버에만 있는 글일 수 있어, 답이 오기 전에는 없다고 하지 않음
      return `<div class="wrap page"><div class="nt-post"${wait ? " data-nt-wait" : ""}><h1>${wait ? "글을 불러오고 있습니다" : "찾으시는 공지가 없습니다"}</h1>${wait ? "" : '<p class="nt-lead">주소가 바뀌었거나 내려간 글입니다.</p>'}<div class="nt-act"><button class="btn" type="button" data-action="go" data-to="notice">목록 보기</button></div></div></div>`;
    },
    mount(root, ctx) { shown = { root, ctx }; wire(root); load(); check(); },
    unmount() { shown = null; }
  };
  return { get list() { return list; }, get drafts() { return drafts || {}; }, strip, load, check, canEdit, pack, unpack, article, LINKS, KIND, taken: (id) => !!server[id] || FILE.some((n) => n.id === id) };
})();
