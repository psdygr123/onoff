/* 공지사항 화면: 목록(#notice), 글(#notice-<id>), 첫 화면 배너 아래의 한 줄. 글은 js/notices.js에만 둡니다. */
window.OnOff = window.OnOff || {};
OnOff.Notice = (function () {
  const { esc } = OnOff.UI;
  const KIND = { update: { name: "업데이트", tab: "업데이트" }, privacy: { name: "개인정보", tab: "개인정보·약관" } };
  const ID = /^[a-z0-9-]+$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
  // 모양이 틀린 글은 보여 주지 않음(한 편의 실수로 화면 전체가 멈추지 않게)
  const list = (OnOff.NOTICES || []).filter((n) => n && ID.test(n.id) && KIND[n.kind] && DATE.test(n.date) && n.title)
    .map((n, i) => ({ n, i })).sort((a, b) => (a.n.date < b.n.date ? 1 : a.n.date > b.n.date ? -1 : a.i - b.i)).map((x) => x.n);
  const kind = (n) => `<span class="nt-kind nt-${n.kind}">${KIND[n.kind].name}</span>`;
  const dot = (d) => `<time datetime="${d}">${d.replace(/-/g, ".")}</time>`;
  let tab = "all";   // 글을 읽고 돌아와도 고른 갈래가 그대로이게

  const row = (n) => `<li data-kind="${n.kind}"${tab === "all" || tab === n.kind ? "" : " hidden"}><a class="nt-row" href="#notice-${n.id}">${kind(n)}<span class="nt-text"><b>${esc(n.title)}</b>${n.summary ? `<small>${esc(n.summary)}</small>` : ""}</span>${dot(n.date)}</a></li>`;
  const listPage = () => `<div class="wrap page"><div class="nt-list">
      <h1>공지사항</h1>
      <div class="nt-tabs" role="group" aria-label="공지 갈래">${[["all", "전체"]].concat(Object.keys(KIND).map((k) => [k, KIND[k].tab])).map(([k, t]) => `<button type="button" data-nt="${k}" aria-pressed="${tab === k}">${t}</button>`).join("")}</div>
      <ul class="nt-rows">${list.map(row).join("")}</ul>
      <p class="nt-none" role="status"${list.some((n) => tab === "all" || n.kind === tab) ? " hidden" : ""}>아직 올린 글이 없습니다.</p>
    </div></div>`;

  const item = ([a, b]) => `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`;
  const postPage = (n) => `<div class="wrap page"><article class="nt-post">
      <a class="nt-back" href="#notice">← 공지사항</a>
      <header><p class="nt-meta">${kind(n)}${dot(n.date)}</p><h1>${esc(n.title)}</h1>
        ${(n.facts || []).length ? `<dl>${n.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}</header>
      ${n.lead ? `<p class="nt-lead">${esc(n.lead)}</p>` : ""}
      ${(n.words || []).length ? `<section class="nt-words"><h2>개발자의 말</h2><div>${n.words.map((t) => `<p>${esc(t)}</p>`).join("")}</div></section>` : ""}
      ${(n.sections || []).map(([t, items]) => `<section><h2>${esc(t)}</h2><ul>${items.map(item).join("")}</ul></section>`).join("")}
      ${n.tail ? `<p class="nt-tail">${esc(n.tail)}</p>` : ""}
      <div class="nt-act">${n.link ? `<button class="btn" type="button" data-action="go" data-to="${esc(n.link.to)}">${esc(n.link.text)}</button>` : ""}<button class="btn ghost" type="button" data-action="go" data-to="notice">목록 보기</button></div>
    </article></div>`;

  /* 첫 화면의 한 줄: 가장 새로운 글. 위쪽에 처리방침 안내 띠가 떠 있는 동안에는 같은 말이 겹치지 않게 업데이트 글을 보임(js/usage.js의 bar) */
  function strip() {
    const barOn = !!(OnOff.Usage && OnOff.Usage.bar()), n = list.find((x) => !(barOn && x.kind === "privacy"));
    if (!n) return "";
    const [, m, d] = n.date.split("-");
    return `<div class="nt-strip"><div class="wrap">${kind(n)}<a class="nt-title" href="#notice-${n.id}">${esc(n.title)}</a><time datetime="${n.date}">${+m}월 ${+d}일</time><a class="link-line" href="#notice">공지사항 모두 보기</a></div></div>`;
  }

  OnOff.Views.notice = {
    render(ctx) {
      if (ctx.param == null) return listPage();
      const n = list.find((x) => x.id === ctx.param);
      return n ? postPage(n) : `<div class="wrap page"><div class="nt-post"><h1>찾으시는 공지가 없습니다</h1><p class="nt-lead">주소가 바뀌었거나 내려간 글입니다.</p><div class="nt-act"><button class="btn" type="button" data-action="go" data-to="notice">목록 보기</button></div></div></div>`;
    },
    mount(root) {
      const box = root.querySelector(".nt-tabs"); if (!box) return;
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-nt]"); if (!b) return;
        tab = b.dataset.nt; let shown = 0;
        box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        root.querySelectorAll(".nt-rows li").forEach((li) => { li.hidden = !(tab === "all" || li.dataset.kind === tab); if (!li.hidden) shown++; });
        root.querySelector(".nt-none").hidden = shown > 0;
      });
    }
  };
  return { list, strip };
})();
