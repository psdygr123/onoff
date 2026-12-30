/* 12-10 키보드 설정 A안: 키보드 판 그림에 기능 아이콘을 끌어다 놓아 키를 정함.
   - 이미 쓰는 키에 놓으면 두 기능이 자리를 바꿈(옮긴 기능의 원래 키가 없었으면 상대는 '안 놓인 기능'으로)
   - 판 밖이나 '안 놓인 기능' 칸에 놓으면 그 키를 비움
   - 끌기가 불편하면: 아이콘을 한 번 눌러 고른 뒤 키를 누름(터치패드·터치 화면용)
   - Esc(메뉴), Tab 등 쓸 수 없는 키와 오른쪽 Shift·Alt·Ctrl(왼쪽과 같은 키로 인정)은 놓을 수 없음 */
window.AU = window.AU || {};
(function () {
  "use strict";
  const UI = AU.UI, h = UI.h;
  const SHORT = { left: "왼쪽", right: "오른쪽", up: "위", down: "아래", interact: "대화", jump: "점프", attack: "공격", skill1: "스킬1", skill2: "스킬2", skill3: "스킬3", skill4: "스킬4", skill5: "스킬5",
    potion: "물약", tonic: "회복제", scroll: "귀환", quick4: "고급약", dash: "대시", inventory: "가방", equipment: "장비", stats: "스탯", worldmap: "지도", way: "길잡이", quests: "퀘스트", skills: "스킬창", journal: "일지", help: "안내", keysettings: "설정" };
  const CAT = { left: "mv", right: "mv", up: "mv", down: "mv", jump: "mv", dash: "mv", interact: "mv", attack: "ft", skill1: "ft", skill2: "ft", skill3: "ft", skill4: "ft", skill5: "ft", potion: "it", tonic: "it", scroll: "it", quick4: "it" };
  const cat = (id) => CAT[id] || "wn";
  // [code, 너비(1=기본 키), 표시] — 표시가 없으면 AU.keyLabel
  const L = (s) => s.split(" ").map((c) => (/^[A-Z]$/.test(c) ? "Key" + c : /^\d$/.test(c) ? "Digit" + c : c));
  // 줄마다 너비 합을 18.4(본 자판 15 + 방향키 자리 3.4)로 맞춰 키가 세로로 가지런히 놓이게 함
  const ARW = ["_gap", 3.4];
  const ROWS = [
    [...L("Backquote 1 2 3 4 5 6 7 8 9 0 Minus Equal").map((c) => [c, 1]), ["Backspace", 2, "←Back"], ARW],
    [["Tab", 1.5, "Tab"], ...L("Q W E R T Y U I O P BracketLeft BracketRight").map((c) => [c, 1]), ["Backslash", 1.5, "₩"], ARW],
    [["CapsLock", 1.8, "Caps"], ...L("A S D F G H J K L Semicolon Quote").map((c) => [c, 1]), ["Enter", 2.2, "Enter"], ARW],
    [["ShiftLeft", 2.3, "Shift"], ...L("Z X C V B N M Comma Period Slash").map((c) => [c, 1]), ["ShiftRight", 2.7, "Shift"], ["_gap", 1.4], ["ArrowUp", 1, "↑"], ["_gap", 1]],
    [["ControlLeft", 1.5, "Ctrl"], ["AltLeft", 1.5, "Alt"], ["Space", 8, "Space"], ["AltRight", 2, "Alt"], ["ControlRight", 2, "Ctrl"], ["_gap", 0.4], ["ArrowLeft", 1, "←"], ["ArrowDown", 1, "↓"], ["ArrowRight", 1, "→"]]
  ];
  const NO_DROP = { Escape: "메뉴(고정)", Tab: "쓸 수 없음", CapsLock: "쓸 수 없음", ShiftRight: "=왼쪽", AltRight: "=왼쪽", ControlRight: "=왼쪽" };
  const ALIAS_OF = { ShiftRight: "ShiftLeft", AltRight: "AltLeft", ControlRight: "ControlLeft" };
  const KB = (UI.kb = UI.kb || { pick: null });

  const actionOn = (code) => { const I = AU.Input; return AU.ACTIONS.find((a) => I.bindings[a.id] === code) || null; };
  const say = (t) => { UI.keyMsg = t; };
  KB.assign = function (id, code) {
    const I = AU.Input, a = AU.ACTIONS.find((x) => x.id === id); if (!a) return false;
    const old = I.bindings[id];
    if (!code) { if (!old) return false; I.bindings[id] = ""; I.rebuild(); AU.main.saveSettings(); say("'" + a.label + "' 키를 비웠습니다. 아래 '안 놓인 기능'에서 다시 놓을 수 있어요."); return true; }
    if (NO_DROP[code]) return false;
    if (old === code) return false;
    const other = I.conflict(id, code);
    I.bindings[id] = code; if (other) I.bindings[other.id] = old || "";
    I.rebuild(); AU.main.saveSettings();
    say("'" + a.label + "' → " + AU.keyLabel(code) + (other ? (old ? " · '" + other.label + "'은(는) " + AU.keyLabel(old) + "(으)로 바뀌었어요." : " · '" + other.label + "'은(는) 키가 비었어요.") : " 로 저장했습니다."));
    return true;
  };
  const chip = (a, from) => h("span", { class: "kbchip c-" + cat(a.id) + (KB.pick === a.id ? " picked" : ""), "data-act": a.id, "data-from": from, title: a.label, text: SHORT[a.id] || a.label });

  function keyEl([code, w, lab]) {
    if (code === "_gap") return h("div", { class: "kbgap", style: "flex:" + w + " 0 0" });
    const real = ALIAS_OF[code] || code, a = actionOn(real), nd = NO_DROP[code], alias = !!ALIAS_OF[code];
    return h("div", { class: "kbkey" + (nd ? " nodrop" : "") + (a ? " has" : "") + (KB.pick && !nd ? " target" : ""), "data-code": nd ? "" : code, style: "flex:" + w + " 0 0", title: nd || "" },
      h("span", { class: "kbcap", text: lab || AU.keyLabel(code) }),
      a ? (alias ? h("span", { class: "kbchip ghost c-" + cat(a.id), text: SHORT[a.id] || a.label }) : chip(a, "key")) : (nd ? h("span", { class: "kbnote", text: nd }) : null));
  }

  UI.keyBoard = function () {
    const I = AU.Input, loose = AU.ACTIONS.filter((a) => !I.bindings[a.id]);
    const board = h("div", { class: "kboard", "data-kb": "board" },
      ...ROWS.map((r) => h("div", { class: "kbrow" }, ...r.map(keyEl))));
    const tray = h("div", { class: "kbtray", "data-kb": "tray" }, h("b", { text: "안 놓인 기능" }),
      loose.length ? h("div", { class: "kbtray-list" }, loose.map((a) => chip(a, "tray"))) : h("span", { class: "note", text: "모든 기능이 키에 놓여 있어요. 키에서 아이콘을 여기로 끌어 오면 그 키를 비울 수 있어요." }));
    const legend = h("div", { class: "kblegend" }, [["mv", "이동"], ["ft", "공격·스킬"], ["it", "아이템"], ["wn", "창 열기"]].map(([k, t]) => h("span", { class: "kbchip c-" + k, text: t })),
      KB.pick ? h("span", { class: "note", text: "· '" + (AU.ACTIONS.find((a) => a.id === KB.pick) || {}).label + "'을(를) 놓을 키를 누르세요 (Esc나 빈 곳을 누르면 취소)" }) : h("span", { class: "note", text: "· 아이콘을 끌어다 놓거나, 눌러서 고른 뒤 키를 누르세요." }));
    const root = h("div", { class: "kbwrap" }, legend, board, tray);
    bind(root);
    return root;
  };

  /* 끌어다 놓기(마우스·터치 공통: pointer 이벤트) + 눌러서 고르기 */
  function bind(root) {
    root.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".kbchip[data-act]"); if (!c || e.button > 0) return;
      e.preventDefault();
      const id = c.dataset.act, from = c.dataset.from, sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!moved) { moved = true; ghost = c.cloneNode(true); ghost.classList.add("kbdrag"); document.body.append(ghost); c.classList.add("lifted"); }
        ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px";
        document.querySelectorAll(".kbkey.over").forEach((k) => k.classList.remove("over"));
        const k = document.elementFromPoint(ev.clientX, ev.clientY); const key = k && k.closest(".kbkey[data-code]"); if (key && key.dataset.code) key.classList.add("over");
      };
      const up = (ev) => {
        window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
        if (ghost) ghost.remove();
        if (!moved) { KB.pick = KB.pick === id ? null : id; UI.renderWin(); return; }   // 그냥 누름 = 고르기
        const el = document.elementFromPoint(ev.clientX, ev.clientY), key = el && el.closest(".kbkey"), tray = el && el.closest(".kbtray");
        KB.pick = null;
        if (key) { if (key.dataset.code) KB.assign(id, key.dataset.code); else say("그 키에는 놓을 수 없어요."); }
        else if (tray || from === "key") KB.assign(id, "");   // 판 밖이나 '안 놓인 기능' 칸 = 비우기
        UI.renderWin();
      };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    });
    root.addEventListener("click", (e) => {
      if (!KB.pick || e.target.closest(".kbchip[data-act]")) return;
      const key = e.target.closest(".kbkey"), tray = e.target.closest(".kbtray");
      if (key && key.dataset.code) KB.assign(KB.pick, key.dataset.code);
      else if (tray) KB.assign(KB.pick, "");
      KB.pick = null; UI.renderWin();
    });
  }
  // 창을 닫으면 고르던 것 취소
  const close0 = UI.close && UI.close.bind(UI);
  if (close0) UI.close = function () { KB.pick = null; return close0.apply(this, arguments); };
  window.addEventListener("keydown", (e) => { if (e.code === "Escape" && KB.pick) { KB.pick = null; e.stopPropagation(); e.preventDefault(); if (UI.curName === "keysettings") UI.renderWin(); } }, true);
})();
