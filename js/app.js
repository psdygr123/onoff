/* 라우터와 공통 틀(헤더·푸터). 화면 이름은 주소의 #뒤 글자로 정합니다. */
window.OnOff = window.OnOff || {};
OnOff.App = (function () {
  const { esc, logo, toast } = OnOff.UI;
  const S = OnOff.State, Vw = OnOff.Views, GAMES = OnOff.GAMES;
  let current = null, firstRender = true;
  const go = (to) => { location.hash = to; };
  const firstGame = () => GAMES.find((g) => g.status !== "soon" && OnOff.Device.canPlay(g)) || GAMES.find((g) => g.status !== "soon");

  function parse() {
    const raw = (location.hash || "#home").slice(1) || "home";
    const m = raw.match(/^(intro|play|space|notice|write|guide|help|ask)-(.+)$/);
    return m ? { name: m[1], param: m[2], raw } : { name: raw, param: null, raw };
  }

  function header(route) {
    const u = S.user;
    const cur = (n) => (route.name === n ? ' aria-current="page"' : "");
    const actions = u
      ? `<span class="who">${esc(u.name)}님</span><button class="btn ghost sm" type="button" data-action="go" data-to="mypage">마이페이지</button><button class="btn ghost sm" type="button" data-action="logout">로그아웃</button>`
      : `<button class="btn ghost sm" type="button" data-action="go" data-to="login">로그인</button><button class="btn sm" type="button" data-action="go" data-to="signup">회원가입</button>`;
    return `${OnOff.Cloud && OnOff.Cloud.enabled ? "" : '<div class="proto-bar"><div class="wrap"><b>시제품</b><span>실제 계정 인증과 서버 저장은 아직 없습니다. 입력한 내용은 서버로 전송되지 않으며, 새로고침하면 사라집니다.</span></div></div>'}
    <header class="site-header" id="site-header"><div class="wrap header-row">
      <a class="brand" href="#home" aria-label="온앤오프 홈">${logo(36)}<span>On &amp; Off</span><small>온앤오프</small></a>
      <nav class="nav" aria-label="주 메뉴"><a href="#home"${cur("home")}>홈</a><a href="#games"${cur("games")}>게임 둘러보기</a><a href="#notice"${cur("notice") || cur("write")}>공지사항</a>${u && !u.demo ? '<a href="#space-autelia"' + cur("space") + '>나만의 공간</a>' : ""}<a href="#about"${cur("about")}>서비스 소개</a>${u && u.admin ? '<a href="#admin"' + cur("admin") + ' class="nav-admin">관리자 대시보드' + OnOff.Inquiry.count() + "</a>" : ""}</nav>
      <div class="header-actions">${actions}</div>
      <button class="menu-toggle" type="button" data-action="toggle-menu" aria-expanded="false" aria-controls="site-header">메뉴</button>
    </div></header>${OnOff.Usage ? OnOff.Usage.bar() : ""}${OnOff.Inquiry.top()}`;
  }

  // 하단 메뉴: 실제로 만든 화면만 넣음. 1대1 문의는 여는 날(js/inquiry.js START)부터 나옴
  function footer() {
    const col = (title, links) => `<div><h2>${title}</h2><ul>${links.map(([to, t]) => `<li><a href="#${to}">${t}</a></li>`).join("")}</ul></div>`;
    return `<div class="wrap foot-top">
      <div><a class="brand" href="#home" style="font-size:1.125rem">${logo(30)}<span>On &amp; Off</span></a>
      <p class="footer-copy" style="margin-top:10px">심리학 전공자들이 만든 성장형 게임 플랫폼</p></div>
      <nav class="foot-cols" aria-label="하단 메뉴">${col("도움이 필요할 때", [["notice", "공지사항"], ["guide", "이용 가이드"], ["help", "고객센터"], ...(OnOff.Inquiry.on() ? [["ask", "1대1 문의"]] : []), ["contact", "문의"]])}${col("약관과 정책", [["terms", "이용약관"], ["privacy", "<b>개인정보 처리방침</b>"]])}</nav></div>
      <p class="wrap foot-end footer-copy">© 2026 On &amp; Off</p>`;
  }

  function render() {
    const route = parse();
    const u = S.user;
    if (current && current.leave && !current.leave(route)) return;   // 저장하지 않은 글이 있으면 그 화면에 머무름(js/notice-edit.js)
    if (current && current.unmount) current.unmount();
    if (OnOff.Usage && OnOff.Usage.stale() && route.name !== "play") { location.reload(); return; }   // 화면을 열어 둔 사이 새 처리방침 시행일이 됨

    if ((route.name === "mypage" || route.name === "intro" || route.name === "play" || route.name === "space" || route.name === "admin" || (route.name === "ask" && OnOff.Inquiry.on())) && !u) { S.pending = route.raw; return go("login"); }
    if ((route.name === "login" || route.name === "signup") && u) return go("games");
    if (route.name === "space" && u && u.demo) { OnOff.UI.toast("나만의 공간은 가입한 계정에서 이용할 수 있어요."); return go("mypage"); }   // 체험 계정 제한

    // 이메일 확인을 마치지 않은 새 회원: 게임·마이페이지 대신 확인 화면으로
    if (u && u.needVerify && ["intro", "play", "space", "mypage", "admin", "ask"].includes(route.name)) { if (route.name !== "mypage") S.pending = route.raw; return go("verify"); }

    const view = Vw[route.name] && route.name !== "GATED" ? Vw[route.name] : Vw.notfound;
    current = view;
    document.getElementById("chrome-top").innerHTML = header(route);
    const main = document.getElementById("main");
    main.innerHTML = view.render({ param: route.param, route });
    document.getElementById("chrome-bottom").className = "site-footer";
    document.getElementById("chrome-bottom").innerHTML = footer();
    if (view.mount) view.mount(main, { param: route.param, route });
    if (!firstRender) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    firstRender = false;
    OnOff.Reconsent.maybe(route);
  }

  function openGame(id) {
    const gm = GAMES.find((x) => x.id === id);
    if (gm && !OnOff.Device.canPlay(gm)) { toast(OnOff.PC_ONLY_NOTE); return; }
    const u = S.user, save = u ? S.getSave(id) : null;
    if (!u) { S.pending = "intro-" + id; return go("login"); }
    go((save ? "play-" : "intro-") + id);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-action]");
    if (!t) return;
    const a = t.dataset.action;
    if (a === "go") go(t.dataset.to);
    else if (a === "start") { const g = firstGame(); if (S.user) openGame(g.id); else { S.pending = "intro-" + g.id; go("signup"); } }
    else if (a === "open-game") openGame(t.dataset.id);
    else if (a === "logout") OnOff.Bridge.flush().then(() => { S.logout(); toast("로그아웃했습니다."); go("home"); });
    else if (a === "export-records") { const csv = S.recordsCsv(t.dataset.id); if (!csv) return; const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const el = document.createElement("a"); el.href = url; el.download = "onoff-" + t.dataset.id + "-records.csv"; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    else if (a === "demo") { S.demoLogin(); const p = S.pending; S.pending = null; go(p || "mypage"); }
    else if (a === "toggle-menu") { const h = document.getElementById("site-header"); const open = h.classList.toggle("open"); t.setAttribute("aria-expanded", String(open)); }
    else if (a === "scroll") { e.preventDefault(); const el = document.getElementById(t.dataset.target); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else if (a === "skip") { e.preventDefault(); document.getElementById("main").focus(); }
  });

  // 메일 링크(비밀번호 재설정·이메일 확인)로 들어왔으면 일회용 값을 꺼내고 주소창에서 지움
  const q = new URLSearchParams(location.search);
  if (q.get("mode") && q.get("oobCode")) { OnOff.mailAction = { mode: q.get("mode"), code: q.get("oobCode") }; history.replaceState(null, "", location.pathname + "#account"); }

  window.addEventListener("hashchange", render);
  S.onChange(() => { /* 로그인 상태가 바뀌면 현재 화면을 다시 그립니다. */ });
  return { render, start: render, refreshHeader: () => { document.getElementById("chrome-top").innerHTML = header(parse()); } };
})();
