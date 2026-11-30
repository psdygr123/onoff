/* 캐릭터 설정(닉네임·모습): 저장 정보, 대사 호칭 치환, 설정 화면 */
(function () {
  "use strict";
  const AU = window.AU, NAME_RE = /^[가-힣A-Za-z0-9]{2,8}$/, DEFAULT_NAME = "주인공";

  /* 한국어 조사 선택: 마지막 글자의 받침 유무. 한글이 아닌 끝글자는 숫자·l m n r 만 받침 있는 것으로 봄(영문 이름은 읽는 소리와 다를 수 있음) */
  const PARTICLES = { "이": ["이", "가"], "은": ["은", "는"], "을": ["을", "를"], "아": ["아", "야"], "과": ["과", "와"] };
  function hasBatchim(s) {
    const c = s.charAt(s.length - 1), code = c.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28 !== 0;
    if (/[0136780]/.test(c)) return true;
    return /[lmnrLMNR]/.test(c);
  }

  const Profile = AU.Profile = {
    NAME_RE, DEFAULT_NAME,
    /* 저장값 정리: 이름은 규칙에 맞을 때만, 모습은 m/f 만 인정 */
    clean(p) {
      const o = p && typeof p === "object" ? p : {};
      return { name: typeof o.name === "string" && NAME_RE.test(o.name) ? o.name : "", gender: o.gender === "m" || o.gender === "f" ? o.gender : "", look: AU.Tint ? AU.Tint.clean(o.look) : { hair: 0, vest: 0, pants: 0 }, line: this.cleanLine(o.line) };
    },
    // 직업 계열: 열려 있는 계열만 인정. 계열 선택이 생기기 전의 저장은 전사 계열로 봄
    cleanLine(v) { const L = (AU.JOB_LINES || []).find((x) => x.id === v && x.open); return L ? L.id : "warrior"; },
    line() { return this.cleanLine(this.get().line); },
    lineInfo() { return (AU.JOB_LINES || []).find((x) => x.id === this.line()) || null;
    },
    get() { return (AU.G && AU.G.S && AU.G.S.profile) || { name: "", gender: "", look: { hair: 0, vest: 0, pants: 0 } }; },
    isSet() { const p = this.get(); return !!p.name && !!p.gender; },
    name() { return this.get().name || DEFAULT_NAME; },
    gender() { return this.get().gender === "f" ? "f" : "m"; },
    portraitKey() { return this.gender() === "f" ? "pt_player_female" : "pt_player_male"; },
    /* 검사: 통과하면 null, 아니면 안내 문구 */
    check(raw) {
      const s = String(raw == null ? "" : raw).trim();
      if (!s) return "닉네임을 입력해 주세요.";
      if (Array.from(s).length < 2) return "2자 이상 입력해 주세요.";
      if (Array.from(s).length > 8) return "8자 이하로 입력해 주세요.";
      if (!NAME_RE.test(s)) return "한글, 영문, 숫자만 쓸 수 있습니다(띄어쓰기·특수문자 불가).";
      return null;
    },
    /* 현재 설정을 화면·대사에 반영(프롤로그 주인공 그림과 대화창 화자) */
    apply() {
      AU.PRO_GENDER = this.gender();
      if (AU.Tint) AU.Tint.setLook(this.get().look); // 머리·조끼·바지 색(그림이 아직 읽히는 중이면 읽히는 대로 적용)
      const SP = AU.PRO_SPEAKERS, g = this.gender();
      if (SP && SP.hero) { Object.assign(SP.hero, { name: this.name(), portrait: g === "f" ? "pt_pro_hero_f" : "pt_pro_hero_m", alt: this.portraitKey() }); }
      if (SP && SP.heroS) { Object.assign(SP.heroS, { name: this.name(), portrait: g === "f" ? "pt_pro_hero_f_surprised" : "pt_pro_hero_m_surprised", alt: this.portraitKey() }); }
    },
    set(name, gender, look, line) {
      const S = AU.G.S; S.profile = this.clean({ name: String(name).trim(), gender, look, line: line || (S.profile && S.profile.line) }); this.apply(); return S.profile;
    },
    /* 대사 속 호칭: {성별:남|여} {자녀}(아들/딸) {이름} {이름이} {이름은} {이름을} {이름아} {이름과} → 닉네임(+조사) */
    fmt(text) {
      if (typeof text !== "string" || text.indexOf("{") < 0) return text;
      const n = this.name(), f = this.gender() === "f";
      // {성별:남자일 때|여자일 때} → 선택한 모습에 맞는 말. 예: "목수 {성별:아들|딸}이구나" / {자녀}는 아들·딸
      return text.replace(/\{성별:([^|}]*)\|([^}]*)\}/g, (m, a, b) => (f ? b : a)).replace(/\{자녀\}/g, f ? "딸" : "아들")
        .replace(/\{이름([이은을아과])?\}/g, (m, p) => p ? n + PARTICLES[p][hasBatchim(n) ? 0 : 1] : n);
    },

    /* ---------- 설정 화면 ---------- */
    sheetStyle(g) { // 대기 자세 1장(프롤로그 정식 그림)을 CSS 배경으로 잘라 보여 줌
      const key = "pc_player_" + g + "_actions", m = AU.PRO_ART && AU.PRO_ART.ch && AU.PRO_ART.ch["player_" + g + "_actions"];
      if (m && AU.Img.has(key)) return { cls: "sp", css: "width:" + m.cw + "px;height:" + m.ch + "px;background-image:url(" + AU.ASSETS[key].path + ");" };
      const pk = g === "f" ? "pt_player_female" : "pt_player_male";
      return { cls: "sp fb", css: "background-image:url(" + AU.ASSETS[pk].path + ");" };
    },
    /* root: 화면을 그릴 요소(#title), opts: { mode:"new"|"edit", initial:{name,gender}, onDone(name,gender), onBack() } */
    /* 새 캐릭터: 1단계 직업 계열 → 2단계 모습·이름. 수정(edit)은 2단계만 */
    openSetup(root, opts) {
      if (opts.mode === "new" && !opts._line) return this.openJobStep(root, opts);
      return this.openLookStep(root, opts);
    },
    stepBar(h, n) { const s = h("div", "ssteps"); s.append(h(n === 1 ? "b" : "span", null, "1 직업 선택"), document.createTextNode("›"), h(n === 2 ? "b" : "span", null, "2 모습·이름")); return s; },
    openJobStep(root, opts, phase) {
      const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      phase = phase || (opts._lineSel ? "line" : "group");   // 1단계는 직업군(용사) → 용사를 고르면 전사·마법사… 선택 창
      root.innerHTML = ""; let sel = phase === "line" ? this.cleanLine(opts._lineSel || (opts.initial && opts.initial.line)) : "hero";
      const box = h("div", "panel setupbox jobbox"); box.id = "jobsetup"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "직업 선택하기");
      box.append(this.stepBar(h, 1), h("p", "stitle", "직업 선택하기"), h("p", "ssub", "어떤 길을 걸을지 정해 주세요."));
      const list = phase === "line" ? AU.JOB_LINES : AU.JOB_GROUPS;
      const row = h("div", "jcards"); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", "직업"); const els = {};
      const note = h("p", "jnote", ""); note.setAttribute("aria-live", "polite");
      const mark = () => { for (const L of list) if (L.open) { els[L.id].classList.toggle("sel", L.id === sel); els[L.id].setAttribute("aria-checked", L.id === sel ? "true" : "false"); } };
      for (const L of list) {
        const c = h("button", "jcard" + (L.open ? "" : " lock")); c.type = "button"; c.id = (phase === "line" ? "jl-" : "jg-") + L.id; c.dataset.line = L.id; c.setAttribute("role", "radio");
        if (!L.open) c.setAttribute("aria-disabled", "true");
        const art = h("div", "jart" + (L.full ? " full" : "")), key = L.art || "job_" + L.id, spec = AU.ASSETS[key];
        if (spec && L.open) { const im = new Image(); im.alt = ""; im.src = spec.path; im.draggable = false; art.classList.add("has-img"); im.onerror = () => { art.classList.remove("has-img"); art.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + L.icon + "</svg>"; }; art.append(im); }
        else if (spec && phase === "line") { const im = new Image(); im.alt = ""; im.src = spec.path; im.draggable = false; art.classList.add("has-img"); art.append(im); }
        else art.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + L.icon + "</svg>";
        c.append(h("i", L.open ? "chk" : "lk", L.open ? "✓" : "🔒"), art, h("b", null, L.name));
        if (L.open && L.desc) c.append(h("p", L.desc.indexOf("\n") >= 0 ? "jd-lines" : null, L.desc));
        if (!L.open) c.append(h("em", null, phase === "line" ? "준비 중" : "추후 공개 예정"));
        c.onclick = () => { if (!L.open) { note.textContent = phase === "line" ? L.name + " 계열은 아직 준비 중입니다." : "추후 공개 예정입니다."; return; } sel = L.id; note.textContent = ""; mark(); };
        row.append(c); els[L.id] = c;
      }
      const foot = h("div", "sfoot"), back = h("button", "btn", "뒤로"), next = h("button", "btn primary big", "다음"); back.type = next.type = "button"; back.id = "job-back"; next.id = "job-next";
      back.onclick = () => { if (phase === "line") this.openJobStep(root, Object.assign({}, opts, { _lineSel: null }), "group"); else opts.onBack(); };
      next.onclick = () => { if (phase === "group") this.openJobStep(root, Object.assign({}, opts, { _lineSel: opts._lineSel || (opts.initial && opts.initial.line) || "warrior" }), "line"); else this.openLookStep(root, Object.assign({}, opts, { _line: sel })); };
      box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); back.onclick(); } });
      foot.append(back, next); box.append(row, note, foot); root.append(box); root.classList.remove("hidden"); mark(); next.focus({ preventScroll: true }); root.scrollTop = 0;   // 12-01: 창이 길어도 제목부터 보이게
    },
    openLookStep(root, opts) {
      const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
      const init = this.clean(opts.initial), st = { name: init.name, gender: init.gender || "m", look: Object.assign({}, init.look) }, edit = opts.mode === "edit";
      root.innerHTML = "";
      const box = h("div", "panel setupbox"); box.id = "charsetup"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "캐릭터 설정");
      if (!edit) box.append(this.stepBar(h, 2));
      box.append(h("p", "stitle", edit ? "캐릭터 설정" : "캐릭터 만들기"), h("p", "ssub", edit ? "닉네임과 모습을 바꿀 수 있습니다. 진행 기록은 그대로 유지됩니다." : "모험을 시작하기 전에 이름과 모습을 정해 주세요."));
      const body = h("div", "sbody"), left = h("div"), right = h("div", "sright");
      left.append(h("div", "slabel", "모습"));
      const cards = h("div", "scards"); cards.setAttribute("role", "radiogroup"); cards.setAttribute("aria-label", "모습");
      const cardEls = {}, spEls = {};
      for (const [g, label] of [["m", "남성형"], ["f", "여성형"]]) {
        const c = h("button", "scard"); c.type = "button"; c.setAttribute("role", "radio"); c.dataset.gender = g; c.id = "sg-" + g;
        const sp = this.sheetStyle(g), s = h("div", sp.cls); s.style.cssText = sp.css; spEls[g] = s; c.append(h("i", "chk", "✓"), s, h("b", null, label));
        c.onclick = () => select(g); c.onkeydown = (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); select(g === "m" ? "f" : "m", true); } };
        cards.append(c); cardEls[g] = c;
      }
      left.append(cards);
      right.append(h("label", "slabel", "닉네임"));
      right.lastChild.htmlFor = "sname";
      const inp = h("input"); inp.id = "sname"; inp.type = "text"; inp.maxLength = 12; inp.autocomplete = "off"; inp.spellcheck = false; inp.placeholder = "2~8자"; inp.value = st.name; inp.setAttribute("aria-describedby", "shint");
      const hint = h("p", "shint", "2~8자 · 한글, 영문, 숫자 · 대화에서 \"주인공\" 대신 이 이름으로 표시됩니다"); hint.id = "shint";
      const prev = h("div", "sprev"), pl = h("div", "sprevl", "대화 미리보기"), pn = h("b"), pt = h("span", null, "“...여기서부터 시작이야.”");
      prev.append(pl, h("div", null, ""));
      prev.lastChild.append(pn, document.createTextNode(" "), pt);
      right.append(inp, hint, prev);
      /* 머리·조끼·바지 색: 누르면 두 모습 미리보기에 바로 반영 */
      const colors = h("div", "scolors"), NAMES = { hair: "머리색", vest: "조끼색", pants: "바지색" }, swEls = {};
      const PREV_KEYS = ["pc_player_m_actions", "pc_player_f_actions", "pt_player_male", "pt_player_female"];
      const refreshCards = () => { for (const g of ["m", "f"]) { const sp = this.sheetStyle(g); spEls[g].className = sp.cls; spEls[g].style.cssText = sp.css; } };
      const markSw = () => { for (const p of AU.Tint.PARTS) swEls[p].forEach((b, i) => { b.classList.toggle("on", st.look[p] === i); b.setAttribute("aria-checked", st.look[p] === i ? "true" : "false"); }); };
      /* 그림이 아직 내려받는 중이면 색을 입힐 수 없으므로, 미리보기 그림이 모두 도착한 뒤 한 번 더 색을 입히고 카드를 다시 그림
         (느린 접속에서 색을 눌러도 카드가 원래 색·대체 그림으로 남던 문제) */
      const syncLook = () => AU.Tint.setLook(st.look, PREV_KEYS).then(() => { if (box.isConnected) refreshCards(); });
      if (AU.Tint) {
        colors.append(h("div", "slabel", "색 바꾸기"));
        for (const p of AU.Tint.PARTS) {
          const row = h("div", "scrow"); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", NAMES[p]); row.append(h("span", "scname", NAMES[p])); swEls[p] = [];
          AU.Tint.PALETTE[p].forEach((pal, i) => {
            const b = h("button", "swatch" + (pal ? "" : " orig")); b.type = "button"; b.dataset.part = p; b.dataset.idx = String(i); b.setAttribute("role", "radio"); b.title = pal ? pal.n : "기본색"; b.setAttribute("aria-label", NAMES[p] + " " + (pal ? pal.n : "기본색"));
            if (pal) b.style.background = pal.sw; else b.textContent = "기본";
            b.onclick = () => { st.look[p] = i; markSw(); syncLook(); };
            swEls[p].push(b); row.append(b);
          });
          colors.append(row);
        }
        right.append(colors); markSw();
        syncLook();
        AU.Img.whenSettled((k) => PREV_KEYS.indexOf(k) >= 0, 30000).then(() => { if (box.isConnected) syncLook(); });
      } else {
        AU.Img.whenSettled((k) => PREV_KEYS.indexOf(k) >= 0, 30000).then(() => { if (box.isConnected) refreshCards(); });
      }
      body.append(left, right);
      const foot = h("div", "sfoot"), back = h("button", "btn", edit ? "취소" : "뒤로"); back.type = "button"; back.id = "setup-back";
      const ok = h("button", "btn primary big", edit ? "저장" : "이 모습으로 시작"); ok.type = "button"; ok.id = "setup-ok";
      foot.append(back, ok); box.append(body, foot); root.append(box); root.classList.remove("hidden");

      const select = (g, focus) => { st.gender = g; for (const k of ["m", "f"]) { cardEls[k].classList.toggle("sel", k === g); cardEls[k].setAttribute("aria-checked", k === g ? "true" : "false"); cardEls[k].tabIndex = k === g ? 0 : -1; } if (focus) cardEls[g].focus(); };
      const refresh = (showErr) => {
        const err = this.check(inp.value);
        pn.textContent = (inp.value.trim() || DEFAULT_NAME); ok.disabled = !!err;
        hint.classList.toggle("err", !!err && (showErr || inp.value.length > 0));
        hint.textContent = err && (showErr || inp.value.length > 0) ? err : "2~8자 · 한글, 영문, 숫자 · 대화에서 \"주인공\" 대신 이 이름으로 표시됩니다";
        return !err;
      };
      const done = () => { if (!refresh(true)) { inp.focus(); return; } opts.onDone(inp.value.trim(), st.gender, AU.Tint ? AU.Tint.clean(st.look) : undefined, opts._line); };
      inp.addEventListener("input", () => refresh(false));
      inp.addEventListener("keydown", (e) => { if (e.isComposing) return; if (e.key === "Enter") { e.preventDefault(); done(); } });
      box.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.isComposing) { e.preventDefault(); goBack(); } });
      const goBack = () => { if (AU.Tint) AU.Tint.setLook(init.look); if (!edit && opts._line) { const o = Object.assign({}, opts, { _lineSel: opts._line }); delete o._line; this.openJobStep(root, o); } else opts.onBack(); };   // 새 캐릭터: 2단계의 뒤로는 1단계(직업 계열)로 // 취소하면 원래 색으로 되돌림
      ok.onclick = done; back.onclick = goBack;
      select(st.gender); refresh(false); root.scrollTop = 0;
      if (!AU.TOUCH) { inp.focus({ preventScroll: true }); inp.select(); }   // 휴대폰: 들어오자마자 키보드가 화면을 덮지 않게(이름 칸을 누르면 그때 열림)
    }
  };
})();
