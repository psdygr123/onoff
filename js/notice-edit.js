/* 공지사항 글쓰기·수정 화면(#write, #write-<글 주소>): 왼쪽 칸을 채우면 오른쪽에 완성된 모습이 나옵니다(12-31 렬이 고른 나안).
   관리자이면서 서버 규칙이 허락할 때만 열립니다(js/notice-view.js의 check). 저장은 js/cloud.js의 notice… 함수가 합니다.
   - 임시 저장: 작성 중인 글(noticeDrafts)에만 남고, 이미 공개한 글은 그대로입니다.
   - 공개하기: 글(notices)을 바꾸고 작성 중인 글은 지웁니다. 이미 공개한 글이면 '수정' 날짜가 붙습니다. */
window.OnOff = window.OnOff || {};
OnOff.NoticeEdit = (function () {
  const { esc, toast } = OnOff.UI, N = OnOff.Notice;
  const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());   // 2026-12-31 모양
  const FACTS = [["적용 기간", "예: 1월 4일 ~ 10일"], ["게임", "예: 아우텔리아"]];
  const blank = () => ({ t: "", d: "" }), lines = (v) => v.replace(/\r/g, "").trim();
  let p = null, id = "", dirty = false, root = null, undo = null, busy = false, saved = "", nextRoute = null;

  /* 글 ↔ 칸의 내용 */
  function toForm(n) {
    const f = n.facts || [];
    return { kind: n.kind, date: n.date, title: n.title, summary: n.summary || "", facts: FACTS.map(([k]) => (f.find((x) => x[0] === k) || [])[1] || ""), rest: f.filter((x) => !FACTS.some(([k]) => k === x[0])),
      words: (n.words || []).join("\n\n"), lead: n.lead || "", tail: n.tail || "", link: n.link || null,
      sections: (n.sections || []).map(([t, items]) => ({ t, open: true, items: items.map(([a, b]) => ({ t: a, d: b })) })) };
  }
  function toPost() {
    const n = { id: id || "preview", kind: p.kind, date: p.date, edited: "", title: lines(p.title), summary: lines(p.summary),
      facts: FACTS.map(([k], i) => [k, lines(p.facts[i])]).filter((x) => x[1]).concat(p.rest),
      words: lines(p.words).split(/\n[ \t]*\n+/).map((x) => x.trim()).filter(Boolean), lead: p.lead, tail: p.tail,
      sections: p.sections.map((s) => [lines(s.t), s.items.map((x) => [lines(x.t), lines(x.d)]).filter((x) => x[0] || x[1])]).filter((s) => s[1].length) };
    if (p.link) n.link = p.link;
    return n;
  }
  const fresh = () => ({ kind: "update", date: today(), title: "", summary: "", facts: ["", ""], rest: [], words: "", lead: "", tail: "", link: { to: "intro-autelia", text: N.LINKS["intro-autelia"] },
    sections: ["편의성 개선", "변경점"].map((t) => ({ t, open: true, items: [blank()] })) });
  // 새 글의 주소: 종류와 날짜로 정하고, 이미 있으면 뒤에 번호를 붙임. 한 번 저장하면 바뀌지 않음
  function newId() { const base = p.kind + "-" + (p.date || today()), used = (x) => N.drafts[x] || N.taken(x); let x = base, i = 2; while (used(x)) x = base + "-" + i++; return x; }

  /* 화면 */
  const F = (name, label, value, o = {}) => `<div class="field"><label for="ne-${name}">${label}${o.hint ? ` <span class="hint">${o.hint}</span>` : ""}</label>${o.area ? `<textarea id="ne-${name}" data-f="${name}" maxlength="${o.max || 2000}" rows="2">${esc(value)}</textarea>` : `<input id="ne-${name}" data-f="${name}" type="${o.type || "text"}" maxlength="${o.max || 80}" value="${esc(value)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ""} autocomplete="off">`}</div>`;
  const move = (at, first, last, what) => `<span class="ne-move"><button type="button" data-do="up" data-at="${at}"${first ? " disabled" : ""} aria-label="${what} 위로">↑</button><button type="button" data-do="down" data-at="${at}"${last ? " disabled" : ""} aria-label="${what} 아래로">↓</button><button type="button" data-do="del" data-at="${at}" aria-label="${what} 지우기">지우기</button></span>`;
  const item = (x, i, j, len) => `<li class="ne-item"><div class="ne-row"><input type="text" data-i="${i}.${j}.t" maxlength="80" value="${esc(x.t)}" placeholder="항목 이름" aria-label="항목 ${j + 1} 이름" autocomplete="off">${move(i + "." + j, j === 0, j === len - 1, "항목 " + (j + 1))}</div>
      <textarea data-i="${i}.${j}.d" maxlength="1000" rows="1" placeholder="무엇이 어떻게 달라졌는지 짧은 설명" aria-label="항목 ${j + 1} 설명">${esc(x.d)}</textarea></li>`;
  const count = (s) => { const n = s.items.filter((x) => x.t.trim() || x.d.trim()).length; return n ? "항목 " + n + "개" : "비어 있음"; };
  const section = (s, i) => `<details class="ne-sec" data-s="${i}"${s.open ? " open" : ""}><summary><b>${esc(s.t || "제목 없는 묶음")}</b> <small>${count(s)}</small></summary>
      <div class="ne-row"><input type="text" data-i="${i}.t" maxlength="80" value="${esc(s.t)}" placeholder="묶음 제목" aria-label="묶음 ${i + 1} 제목" autocomplete="off">${move(String(i), i === 0, i === p.sections.length - 1, "묶음 " + (i + 1))}</div>
      <ul>${s.items.map((x, j) => item(x, i, j, s.items.length)).join("")}</ul><button class="ne-add" type="button" data-do="add" data-at="${i}">+ 항목 더하기</button></details>`;
  const sections = () => `<div class="ne-secs-head"><span class="legend">내용</span>${p.sections.length > 1 ? '<span><button type="button" data-do="fold">모두 접기</button><button type="button" data-do="unfold">모두 펼치기</button></span>' : ""}</div>${p.sections.map(section).join("")}<button class="ne-add" type="button" data-do="add-sec">+ 묶음 더하기</button>`;
  const links = () => { const to = p.link ? p.link.to : ""; return `<div class="field"><label for="ne-link">글 아래 단추</label><select id="ne-link" data-f="link"><option value="">없음</option>${Object.keys(N.LINKS).map((k) => `<option value="${k}"${k === to ? " selected" : ""}>${esc(k === to ? p.link.text : N.LINKS[k])}</option>`).join("")}</select></div>`; };
  const page = () => `<div class="wrap page ne" data-pane="write">
      <a class="nt-back" href="#notice">← 공지사항</a>
      <div class="ne-bar"><h1>${N.list.some((x) => x.id === id) ? "글 수정" : "글쓰기"}</h1><span class="ne-state" role="status"></span><button class="btn ghost sm" type="button" data-do="save">임시 저장</button><button class="btn sm" type="button" data-do="open">공개하기</button></div>
      <div class="ne-msg" role="alert" hidden></div>
      <div class="ne-panes" role="group" aria-label="쓰기와 미리 보기"><button type="button" data-pane="write" aria-pressed="true">쓰기</button><button type="button" data-pane="see" aria-pressed="false">미리 보기</button></div>
      <div class="ne-cols"><div class="ne-form">
        <fieldset class="ne-kind"><legend>종류</legend>${Object.keys(N.KIND).map((k) => `<label><input type="radio" name="ne-kind" data-f="kind" value="${k}"${p.kind === k ? " checked" : ""}><span>${N.KIND[k].name}</span></label>`).join("")}</fieldset>
        ${F("date", "날짜", p.date, { type: "date" })}${F("title", "제목", p.title, { hint: "예: 1월 첫 주 업데이트" })}${F("summary", "목록에 보일 한 줄", p.summary, { max: 120, hint: "비워 두어도 됩니다" })}
        <div class="ne-two">${FACTS.map(([k, ph], i) => F("fact" + i, k, p.facts[i], { ph })).join("")}</div>
        ${F("words", "개발자의 말", p.words, { area: true, max: 6000, hint: "왜 바꾸었는지. 빈 줄로 문단을 나눕니다" })}
        <div class="ne-secs">${sections()}</div>${links()}
        ${N.drafts[id] ? '<button class="ne-drop" type="button" data-do="drop">작성 중인 내용 버리기</button>' : ""}</div>
        <div class="ne-see"><p class="legend">미리 보기</p><div class="ne-paper nt-post"></div></div></div></div>`;

  const $ = (q) => root.querySelector(q);
  const grow = (t) => { t.style.height = "auto"; if (t.scrollHeight) t.style.height = t.scrollHeight + 4 + "px"; };
  const growAll = () => root.querySelectorAll(".ne-form textarea").forEach(grow);
  const state = (text) => { const s = $(".ne-state"); if (s) s.textContent = text; };
  function msg(html) { const m = $(".ne-msg"); m.innerHTML = html || ""; m.hidden = !html; if (html && m.scrollIntoView) m.scrollIntoView({ block: "center" }); }
  function see() { const n = toPost(); if (!n.title) n.title = "제목이 여기에 나옵니다"; $(".ne-paper").innerHTML = N.article(n) + (n.link ? `<div class="nt-act"><span class="btn">${esc(n.link.text)}</span></div>` : ""); }
  function touch() { dirty = true; state("저장하지 않은 내용이 있습니다"); see(); }
  function drawSecs(focus) { $(".ne-secs").innerHTML = sections(); growAll(); const f = focus && root.querySelector(focus); if (f) f.focus(); }

  function onInput(e) {
    const t = e.target, f = t.dataset.f, at = t.dataset.i; if (!f && !at) return;
    if (f) {
      if (f === "link") p.link = t.value ? { to: t.value, text: p.link && p.link.to === t.value ? p.link.text : N.LINKS[t.value] } : null;
      else if (/^fact/.test(f)) p.facts[+f.slice(4)] = t.value;
      else p[f] = t.value;
      if (f === "kind" && p.link && p.link.text === N.LINKS[p.link.to]) { const to = t.value === "privacy" ? "privacy" : "intro-autelia"; p.link = { to, text: N.LINKS[to] }; $("#ne-link").value = to; }   // 단추를 따로 고르지 않았으면 종류에 맞춤
    } else {
      const [i, j, k] = at.split("."), s = p.sections[+i];
      if (j === "t") s.t = t.value; else s.items[+j][k] = t.value;
      const h = t.closest("details").querySelector("summary"); h.querySelector("b").textContent = s.t || "제목 없는 묶음"; h.querySelector("small").textContent = count(s);
    }
    if (t.tagName === "TEXTAREA") grow(t);
    touch();
  }
  function edit(what, at) {   // 항목·묶음의 자리 바꾸기, 더하기, 지우기
    const [i, j] = (at || "").split(".").map(Number), inner = (at || "").includes("."), arr = inner ? p.sections[i].items : p.sections, k = inner ? j : i;
    if (what === "add") { p.sections[i].items.push(blank()); touch(); return drawSecs(`[data-i="${i}.${p.sections[i].items.length - 1}.t"]`); }
    if (what === "add-sec") { p.sections.push({ t: "", open: true, items: [blank()] }); touch(); return drawSecs(`[data-i="${p.sections.length - 1}.t"]`); }
    if (what === "del") {
      const [x] = arr.splice(k, 1), empty = inner ? !x.t.trim() && !x.d.trim() : !x.items.some((y) => y.t.trim() || y.d.trim()); undo = empty ? null : { arr, k, x };
      touch(); drawSecs();
      if (undo) msg(`${inner ? "항목" : "묶음"}을 지웠습니다. <button class="ne-link" type="button" data-do="undo">되돌리기</button>`); else msg("");
      const n = root.querySelector(".ne-add"); if (n) n.focus({ preventScroll: true }); return;
    }
    const to = k + (what === "up" ? -1 : 1); if (to < 0 || to >= arr.length) return;
    const [x] = arr.splice(k, 1); arr.splice(to, 0, x); touch(); drawSecs(); const next = (inner ? i + "." : "") + to, b = root.querySelector(`[data-at="${next}"][data-do="${what}"]`); (b && !b.disabled ? b : root.querySelector(`[data-at="${next}"][data-do="${what === "up" ? "down" : "up"}"]`)).focus();
  }

  async function send(open) {
    if (busy) return false; const n = toPost(), wrong = (t, q) => { msg(esc(t)); const f = q && $(q); if (f) f.focus(); return false; };
    if (open && !n.title) return wrong("공개하려면 제목이 있어야 합니다.", "#ne-title");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date)) return wrong("날짜를 골라 주세요.", "#ne-date");
    if (open && !n.sections.length && !n.words.length && !n.lead) return wrong("내용이 비어 있습니다. 개발자의 말이나 항목을 하나 이상 적어 주세요.");
    if (open && n.sections.some((s) => !s[0])) return wrong("제목이 없는 묶음이 있습니다. 묶음 제목을 적어 주세요.");
    if (!id) id = newId();
    const d = N.pack(n), was = N.list.find((x) => x.id === id); if (was) d.edited = open ? today() : was.edited || "";
    if (d.body.length > 20000) return wrong("글이 너무 깁니다. 두 편으로 나누어 주세요.");
    busy = true; const btns = [...root.querySelectorAll('[data-do="save"],[data-do="open"]')]; btns.forEach((b) => { b.disabled = true; }); state(open ? "공개하는 중입니다" : "저장하는 중입니다"); const before = JSON.stringify(p); let done = false;
    try {
      if (open) await OnOff.Cloud.noticeOpen(id, d); else await OnOff.Cloud.noticeDraft(id, d);
      done = true; if (!open && saved === "#write") { saved = "#write-" + id; history.replaceState(null, "", saved); }   // 새로 고쳐도 이어서 쓰게
      if (JSON.stringify(p) === before) dirty = false; msg("");   // 저장하는 동안 더 쓴 글은 아직 저장되지 않은 것으로 둠
      await Promise.all([N.check(true), open ? N.load(true) : null]);
      if (!open && !dirty) state(new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }) + "에 임시 저장됨"); else if (dirty) state("저장하지 않은 내용이 있습니다");
    } catch (e) {
      console.warn("공지사항 저장 실패", e);
      if (!done) { state("저장하지 못했습니다"); msg("저장하지 못했습니다. 쓰신 글은 이 화면에 그대로 있습니다. 인터넷 연결과 로그인 상태를 확인하고 다시 눌러 주세요."); }
    } finally { busy = false; btns.forEach((b) => { b.disabled = false; }); }
    return done;
  }
  const ask = (text, buttons) => msg(`<p>${text}</p><div>${buttons.map(([k, t, c]) => `<button class="btn sm ${c || "ghost"}" type="button" data-do="${k}">${t}</button>`).join("")}</div>`);
  async function onClick(e) {
    const pane = e.target.closest(".ne-panes [data-pane]");
    if (pane) { $(".ne").dataset.pane = pane.dataset.pane; root.querySelectorAll(".ne-panes button").forEach((b) => b.setAttribute("aria-pressed", String(b === pane))); if (pane.dataset.pane === "write") growAll(); return; }
    const b = e.target.closest("[data-do]"); if (!b) return; const what = b.dataset.do;
    if (["up", "down", "del", "add", "add-sec"].includes(what)) return edit(what, b.dataset.at);
    if (what === "fold" || what === "unfold") { p.sections.forEach((s) => { s.open = what === "unfold"; }); return drawSecs(); }
    if (what === "undo") { if (undo) { undo.arr.splice(undo.k, 0, undo.x); undo = null; touch(); drawSecs(); } return msg(""); }
    if (what === "save") return send(false);
    if (what === "open") { if (await send(true)) { toast("공개했습니다."); if (!dirty) location.hash = "notice-" + id; } return; }
    if (what === "stay") { nextRoute = null; return msg(""); }
    if (what === "leave" || what === "save-leave") { if (what === "save-leave" && !(await send(false))) return; dirty = false; location.hash = nextRoute || "notice"; return; }
    if (what === "drop") return ask(N.list.some((x) => x.id === id) ? "작성 중인 내용을 버릴까요? 이미 공개한 글은 그대로 있습니다." : "작성 중인 글을 지울까요? 되살릴 수 없습니다.", [["drop-yes", "버리기", "danger"], ["stay", "계속 쓰기"]]);
    if (what === "drop-yes") {
      try { await OnOff.Cloud.noticeDraftDrop(id); await N.check(true); dirty = false; toast("작성 중인 내용을 버렸습니다."); location.hash = "notice"; }
      catch (err) { console.warn(err); msg("버리지 못했습니다. 잠시 뒤 다시 눌러 주세요."); }
    }
  }
  const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };   // 창을 닫거나 새로 고칠 때는 브라우저가 물어봄

  OnOff.Views.write = {
    render() { return '<div class="wrap page"><div class="nt-post"><h1>글쓰기 화면을 여는 중입니다</h1></div></div>'; },
    async mount(r, ctx) {
      root = r; const me = {}; root._ne = me; dirty = false; undo = null; nextRoute = null; p = null; id = ctx.param || ""; saved = "#" + (id ? "write-" + id : "write");
      const [okay] = await Promise.all([N.check(true), N.load()]);
      if (root !== r || r._ne !== me || location.hash !== saved) return;   // 기다리는 사이 다른 화면으로 감
      const from = id && (N.drafts[id] || N.list.find((x) => x.id === id));
      if (!okay || (id && !from)) {
        r.innerHTML = `<div class="wrap page"><div class="nt-post"><h1>${okay ? "찾으시는 글이 없습니다" : "글을 쓸 수 없는 상태입니다"}</h1><p class="nt-lead">${okay ? "지워졌거나 주소가 바뀐 글입니다." : "관리자 계정으로 로그인했는지 확인해 주세요. 맞는데도 열리지 않으면 서버의 보안 규칙이 아직 게시되지 않은 것입니다."}</p><div class="nt-act"><button class="btn" type="button" data-action="go" data-to="notice">목록 보기</button></div></div></div>`; return;
      }
      p = from ? toForm(from) : fresh();
      r.innerHTML = page(); see(); growAll(); if (N.drafts[id]) state("작성 중이던 글입니다");
      const box = $(".ne"); box.addEventListener("input", onInput); box.addEventListener("click", onClick);
      box.addEventListener("toggle", (e) => { const s = e.target.dataset && p.sections[+e.target.dataset.s]; if (s) { s.open = e.target.open; if (s.open) e.target.querySelectorAll("textarea").forEach(grow); } }, true);
      window.addEventListener("beforeunload", warn);
    },
    /* 다른 화면으로 갈 때(app.js): 저장하지 않은 글이 있으면 false를 돌려주고 이 화면에 머물러 물어봄 */
    leave(route) {
      if (!dirty || !p || route.raw === saved.slice(1)) return !(dirty && p);
      nextRoute = route.raw; history.pushState(null, "", saved);
      ask("저장하지 않은 글이 있습니다.", [["save-leave", "임시 저장하고 나가기", " "], ["leave", "저장하지 않고 나가기"], ["stay", "계속 쓰기"]]); return false;
    },
    unmount() { window.removeEventListener("beforeunload", warn); dirty = false; p = null; }
  };
  return { toForm, get dirty() { return dirty; } };
})();
