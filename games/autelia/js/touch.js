/* 휴대폰·태블릿(터치) 조작: 프롤로그만 휴대폰에서 할 수 있게 하는 터치 조작판.
   - 왼쪽 아래 넓은 칸 아무 데나 엄지를 대면 그 자리가 조이스틱 중심(좌우 이동, 위·아래는 사다리·포털)
   - 오른쪽 아래 '행동'(대화·조사·다음 대사 = Space)과 '점프'(Alt) 버튼, 왼쪽 위 '≡'(메뉴 = Esc)
   - 실제 키보드 입력과 똑같은 키 이벤트를 만들어 보내므로 게임 쪽 코드는 그대로 둡니다.
   - 세로 화면이면 가로로 돌려 달라는 안내를 덮어 씁니다. 키 이름 안내도 터치용 이름으로 바꿉니다. */
window.AU = window.AU || {};
(function () {
  const touch = (window.matchMedia && matchMedia("(pointer: coarse)").matches) || (navigator.maxTouchPoints > 0 && "ontouchstart" in window && !matchMedia("(pointer: fine)").matches);
  AU.TOUCH = !!touch;
  if (!touch) return;
  document.documentElement.classList.add("touch");

  /* ---------- 키 이름: 안내 문구에 나오는 키를 터치 버튼 이름으로 ---------- */
  const baseLabel = AU.keyLabel;
  AU.keyLabel = function (code) {
    const m = { ArrowLeft: "◀", ArrowRight: "▶", ArrowUp: "▲", ArrowDown: "▼", Space: "행동 버튼", AltLeft: "점프 버튼", AltRight: "점프 버튼", Escape: "≡ 버튼", Enter: "화면의 버튼" };
    return m[code] || (baseLabel ? baseLabel(code) : code);
  };
  const tidy = (t) => String(t || "").replace(/좌우 방향키/g, "왼쪽 조작판").replace(/버튼 키로/g, "버튼으로").replace(/버튼\)로/g, "버튼)으로");

  /* ---------- 키 이벤트 만들기 ---------- */
  const KEYNAME = { ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", Space: " ", AltLeft: "Alt", Escape: "Escape" };
  const down = new Set();
  function key(type, code) {
    if (type === "keydown") { if (down.has(code)) return; down.add(code); } else { if (!down.has(code)) return; down.delete(code); }
    try { document.dispatchEvent(new KeyboardEvent(type, { code, key: KEYNAME[code] || code, bubbles: true, cancelable: true })); } catch (e) { /* 무시 */ }
  }
  const releaseAll = () => { for (const c of Array.from(down)) key("keyup", c); };

  /* ---------- 화면 요소 ---------- */
  const css = document.createElement("style");
  css.textContent = [
    "#tc { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 60; pointer-events: none; touch-action: none; font-family: var(--f); }",
    "#tc.off { display: none; }",
    "#tc-pad { position: absolute; left: 0; bottom: 0; width: 42%; height: 64%; pointer-events: auto; touch-action: none; }",
    "#tc.dlg #tc-pad { display: none; }",
    "#tc-pad .hint { position: absolute; left: 14px; bottom: 14px; padding: 6px 10px; border-radius: 999px; background: rgba(20, 16, 12, .45); color: rgba(255, 247, 230, .85); font-size: 12px; transition: opacity .2s; }",
    "#tc-pad.on .hint { opacity: 0; }",
    "#tc-base, #tc-knob { position: absolute; left: 0; top: 0; border-radius: 50%; opacity: 0; pointer-events: none; transition: opacity .12s; }",
    "#tc-base { width: 112px; height: 112px; margin: -56px 0 0 -56px; background: rgba(255, 247, 230, .14); border: 2px solid rgba(255, 247, 230, .45); }",
    "#tc-knob { width: 50px; height: 50px; margin: -25px 0 0 -25px; background: radial-gradient(circle at 35% 30%, #fff 0 12%, #E9D6AE 40%, #B98B45); box-shadow: 0 3px 10px rgba(0, 0, 0, .45); }",
    "#tc-pad.on #tc-base, #tc-pad.on #tc-knob { opacity: 1; }",
    ".tc-btn { position: absolute; pointer-events: auto; touch-action: none; border-radius: 50%; border: 2px solid rgba(255, 247, 230, .6); background: rgba(40, 30, 20, .42); color: #FFF7E6; font: 700 14px var(--f); display: flex; align-items: center; justify-content: center; -webkit-tap-highlight-color: transparent; }",
    ".tc-btn.on { background: rgba(185, 139, 69, .75); transform: scale(.94); }",
    "#tc-act { right: 18px; bottom: 22px; width: 76px; height: 76px; font-size: 16px; }",
    "#tc-jump { right: 104px; bottom: 14px; width: 54px; height: 54px; font-size: 13px; }",
    "#tc-menu { left: 10px; top: 10px; width: 38px; height: 38px; font-size: 18px; border-radius: 10px; }",
    "#tc.dlg #tc-jump { display: none; }",
    "#tc-rot { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 80; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: #1F1A15; color: #FFF7E6; text-align: center; padding: 24px; font-family: var(--f); }",
    "#tc-rot b { font-size: 18px; } #tc-rot span { font-size: 14px; color: rgba(255, 247, 230, .75); line-height: 1.6; }",
    "#tc-rot .ph { width: 46px; height: 76px; border: 3px solid #E9D6AE; border-radius: 9px; animation: tcrot 2.4s ease-in-out infinite; }",
    "@keyframes tcrot { 0%, 30% { transform: rotate(0); } 60%, 100% { transform: rotate(-90deg); } }",
    "@media (orientation: portrait) { #tc-rot { display: flex; } }",
    "html.touch, html.touch body { touch-action: manipulation; overscroll-behavior: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }",
    /* 휴대폰에서는 게임 화면 전체가 절반 정도로 줄어드니, 읽어야 하는 글자와 눌러야 하는 버튼만 키움(게임 좌표 기준 크기) */
    "html.touch #stage .dlgbox { width: 1180px !important; }",
    "html.touch #stage .dline, html.touch #stage.pro .dlgbox .dline { font-size: 31px !important; line-height: 1.5 !important; }",
    "html.touch #stage .dlgbox .dname { font-size: 20px !important; }",
    "html.touch #stage .dlgbox .btn, html.touch #stage .choices .btn { font-size: 24px !important; padding: 12px 26px !important; min-height: 60px; }",
    "html.touch #stage .dtip { display: none !important; }",
    "html.touch #stage .prohint { font-size: 28px !important; padding: 12px 30px !important; white-space: normal; max-width: 1100px; text-align: center; }",
    "html.touch #stage .prohint.center { font-size: 32px !important; }",
    "html.touch #stage .objective { font-size: 24px !important; max-width: 620px; }",
    "html.touch #stage .prorecall { font-size: 30px !important; }",
    "html.touch #stage .introsub p { font-size: 34px !important; }"
  ].join("\n");
  document.head.append(css);

  const tc = document.createElement("div"); tc.id = "tc"; tc.className = "off";
  tc.innerHTML = '<div id="tc-pad" aria-label="이동 조작판"><span class="hint">이 근처 아무 데나 엄지를 대고 밀어 이동</span><div id="tc-base"></div><div id="tc-knob"></div></div>' +
    '<button type="button" class="tc-btn" id="tc-jump" aria-label="점프">점프</button>' +
    '<button type="button" class="tc-btn" id="tc-act" aria-label="행동: 대화·조사·다음">행동</button>' +
    '<button type="button" class="tc-btn" id="tc-menu" aria-label="메뉴">≡</button>';
  const rot = document.createElement("div"); rot.id = "tc-rot";
  rot.innerHTML = '<div class="ph"></div><b>휴대폰을 가로로 돌려 주세요</b><span>아우텔리아는 가로 화면에서 할 수 있어요.<br>휴대폰에서는 프롤로그까지 할 수 있고, 제1장부터는 PC에서 이어집니다.</span>';
  const mount = () => { document.body.append(tc, rot); };
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  /* ---------- 조이스틱: 누른 자리가 중심, 멀리 나가면 중심이 따라옴 ---------- */
  const pad = tc.querySelector("#tc-pad"), base = tc.querySelector("#tc-base"), knob = tc.querySelector("#tc-knob");
  const MAX = 46, DEAD = 0.35, VERT = 0.62;
  let pid = null, ox = 0, oy = 0;
  const place = (el, x, y) => { el.style.left = x + "px"; el.style.top = y + "px"; };
  function steer(jx, jy) {
    // 가로는 조금만 밀어도, 위·아래는 확실히 밀었을 때만(걷다가 실수로 포털·사다리를 타지 않게)
    const want = new Set();
    if (jx < -DEAD) want.add("ArrowLeft"); else if (jx > DEAD) want.add("ArrowRight");
    if (jy < -VERT && Math.abs(jy) > Math.abs(jx)) want.add("ArrowUp"); else if (jy > VERT && Math.abs(jy) > Math.abs(jx)) want.add("ArrowDown");
    for (const c of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) { if (want.has(c)) key("keydown", c); else key("keyup", c); }
  }
  function move(e) {
    const r = pad.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let dx = px - ox, dy = py - oy; const d = Math.hypot(dx, dy);
    if (d > MAX * 1.6) { const k = (d - MAX * 1.6) / d; ox += dx * k; oy += dy * k; dx = px - ox; dy = py - oy; place(base, ox, oy); }
    const dd = Math.hypot(dx, dy); if (dd > MAX) { dx = dx / dd * MAX; dy = dy / dd * MAX; }
    place(knob, ox + dx, oy + dy); steer(dx / MAX, dy / MAX);
  }
  function endPad(e) { if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return; pid = null; pad.classList.remove("on"); steer(0, 0); }
  pad.addEventListener("pointerdown", (e) => { if (pid !== null) return; e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (_) {} const r = pad.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top; place(base, ox, oy); place(knob, ox, oy); pad.classList.add("on"); });
  pad.addEventListener("pointermove", (e) => { if (e.pointerId === pid) { e.preventDefault(); move(e); } });
  pad.addEventListener("pointerup", endPad); pad.addEventListener("pointercancel", endPad); pad.addEventListener("lostpointercapture", endPad);

  /* ---------- 버튼: 누르는 동안 키를 누른 것과 같음 ---------- */
  function hold(id, code) {
    const b = tc.querySelector(id); let p = null;
    const up = (e) => { if (p === null || (e && e.pointerId !== undefined && e.pointerId !== p)) return; p = null; b.classList.remove("on"); key("keyup", code); };
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); if (p !== null) return; p = e.pointerId; try { b.setPointerCapture(p); } catch (_) {} b.classList.add("on"); key("keydown", code); });
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("lostpointercapture", up);
    b.addEventListener("click", (e) => e.preventDefault());
  }
  hold("#tc-act", "Space"); hold("#tc-jump", "AltLeft"); hold("#tc-menu", "Escape");

  /* ---------- 언제 보일지: 게임이 진행 중일 때만(제목·창·영상·끝 화면에서는 숨김), 대화 중에는 조이스틱만 숨김 ---------- */
  function shown(id) { const el = document.getElementById(id); return !!el && !el.classList.contains("hidden"); }
  function tick() {
    const M = AU.main, U = AU.UI, P = AU.Prologue;
    const play = !!(M && M.running) && !shown("title") && !(U && (U.cur || U.modal)) && !document.querySelector(".introv") && !(P && P.endEl && !P.endEl.classList.contains("hidden"));
    if (tc.classList.contains("off") === play) { tc.classList.toggle("off", !play); if (!play) { endPad(); releaseAll(); } }
    const still = !!(U && U.dialog) || !!(P && P.on && P.locked && P.locked());   // 대화 중이거나 연출 중: 이동판·점프는 숨기고 '행동'(다음 대사)만
    tc.classList.toggle("dlg", still);
    if (still && pid !== null) endPad();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener("blur", () => { endPad(); releaseAll(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { endPad(); releaseAll(); } });

  /* ---------- 프롤로그 안내 문구를 터치용 말로 ---------- */
  function patch() {
    const P = AU.Prologue; if (!P || P._touchPatched) return; P._touchPatched = true;
    const h = P.hint; P.hint = function (text, sec, center) { return h.call(this, tidy(text), sec, center); };
  }
  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", patch); else patch();
})();
