/* 동의 문구가 바뀐 뒤, 시행일 전에 동의한 분께 한 번 다시 여쭙는 창(2안)과 새 동의 문구.
   ▶ 스위치는 js/usage.js의 PLAN.start 하나입니다. 비어 있거나 시행일 전이면 아무것도 묻지 않고, 저장·연구·화면도 예전 그대로입니다.
   ▶ 연구 문구는 아래 RESEARCH 한 곳에서만 고칩니다(이 창, 가입 화면, 마이페이지, 처리방침이 함께 바뀜). 목적은 12월 30일에 확인받았습니다. 연구 한 가지만 적습니다. 게임을 고치는 통계는 다른 목적이라 이 동의에 넣지 않습니다(js/usage.js의 COUNT_RESEARCH).
   - 누구에게: 동의한 날짜가 시행일보다 앞선 민감정보·연구 동의만. 새 필드나 서버 규칙을 더하지 않고 날짜로 구분합니다.
   - 답하기 전까지: 연구 자료는 새로 보내지 않고(js/store.js), 활동 평점은 적은 기기에만 둡니다(private_save.js의 stripRatings).
   - 동의하지 않으면 철회와 같습니다. 민감정보는 서버의 마음 기록을, 연구는 모아 둔 게임 행동 기록을 지웁니다. */
window.OnOff = window.OnOff || {};
OnOff.Reconsent = (function () {
  "use strict";
  const PURPOSE = "게임 이용과 스트레스·웰빙의 관계를 알아보는 심리학 연구";   // 연구 목적(2026-12-30 확인). 바뀌면 이 줄만 고침
  const COLLECT = "게임 진행과 단계 결과, 게임을 연 시각과 머문 시간, 활동 상태";
  const RESEARCH = {
    name: "심리학 연구에 활용", tag: "[선택] 연구 활용", change: "“모든 정보”, “연구 범위 미정”이라는 말을 빼고 목적과 항목을 구체적으로 적었습니다.",
    rows: [["목적", PURPOSE + " 준비"], ["모으는 것", COLLECT + ". 민감정보 처리에도 동의하시면 마음 기록과 이야기 속 선택도 씁니다"], ["기간", "탈퇴하거나 동의를 철회할 때까지. 실제 연구에 쓰기 전에 다시 여쭙니다"]],
    yes: "이름과 이메일을 지운 자료로만 씁니다.", no: "모아 둔 게임 행동 기록을 지우고, 새로 모으지 않습니다.",
    // 가입 화면과 마이페이지
    sign: PURPOSE + "를 준비하는 데 " + COLLECT + "를 쓰는 것에 동의합니다. 실제 연구에 쓰기 전에는 다시 동의를 받습니다. 동의하지 않아도 이용에 제한이 없습니다.",
    detail: [["목적", PURPOSE + "를 준비합니다. 실제 연구에 쓰기 전에는 연구 내용을 알리고 다시 동의를 받으며, 필요한 연구윤리 절차를 거칩니다."],
      ["쓰는 것", COLLECT + ". 민감정보 처리에도 동의하신 경우에는 마음 점검 결과, 활동 평점·기분·소감·메모, 이야기 속에서 고른 선택도 씁니다."],
      ["기간", "탈퇴하거나 동의를 철회할 때까지 보관합니다."],
      ["사용 방식", "이름·이메일 등 개인을 직접 알아볼 수 있는 정보를 지운 가명정보만 쓰고, 결과는 개인을 알아볼 수 없는 통계 형태로만 발표·제공합니다."],
      ["철회", "언제든 철회할 수 있으며, 철회하면 모아 둔 게임 행동 기록을 지웁니다. 이미 분석을 마친 통계 결과에서는 제외하기 어려울 수 있습니다."],
      ["동의하지 않아도", "가입과 서비스 이용에 제한이 없습니다."]],
    // 처리방침 1항·3항
    policyItem: "[동의를 받아 처리·선택] 연구 활용: 심리학 연구 준비 — 게임 진행과 게임 행동 기록(게임을 연 시각·요일·기기 종류·화면 크기·머문 시간, 단계 결과·속도, 퀘스트·활동 상태·점수) — 탈퇴 또는 동의 철회 시까지. 근거: 개인정보 보호법 제15조 제1항 제1호(동의)",
    policyUse: "[선택] 연구 활용에 동의하신 경우, " + COLLECT + "를 " + PURPOSE + "를 준비하는 데 씁니다. 민감정보 처리에도 동의하시면 마음 기록과 이야기 속에서 고른 선택도 함께 씁니다. 동의하지 않아도 가입과 서비스 이용에 제한이 없습니다.",
    policyScope: "실제 연구에 쓰기 전에는 연구 내용을 알리고 다시 동의를 받으며, 필요한 연구윤리 절차를 거칩니다.",
    policyOff: "동의는 마이페이지에서 언제든 철회할 수 있으며, 철회하면 그 동의로 모은 게임 행동 기록을 지체 없이 지웁니다. 이미 분석을 마친 통계 결과에서는 제외하기 어려울 수 있습니다."
  };
  const SENSITIVE = {
    name: "마음 기록을 내 계정에 저장", tag: "[선택] 민감정보 처리", change: "일상 활동 뒤에 고르는 평점이 저장 항목에 새로 적혔습니다.",
    rows: [["저장하는 것", "마음 점검 점수와 메모, 활동 평점·기분·소감·메모"], ["까닭", "내 마음의 변화를 보여 드리고 다른 기기에서도 볼 수 있게 합니다. 연구 활용에도 동의하시면 이야기 속 선택과 함께 연구에 씁니다"], ["기간", "탈퇴하거나 동의를 철회할 때까지"]],
    yes: "내 계정(서버)에 저장합니다.", no: "서버에 있던 마음 기록을 지웁니다. 적은 기기에는 그대로 남습니다."
  };
  const TITLE = "동의 내용이 바뀌어 다시 여쭙니다", LATER = "나중에 답하기";
  const Q = { sensitive: SENSITIVE, research: RESEARCH };

  const S = OnOff.State, U = OnOff.Usage;
  /* 동의한 날짜("2026. 12. 30.")가 시행일보다 앞서면 예전 문구에 동의한 것. 날짜를 읽을 수 없어도 예전 것으로 봄 */
  const day = (v) => { const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(v || "")); return m ? +m[1] * 10000 + +m[2] * 100 + +m[3] : 0; };
  function stale(item, u) { u = u || S.user; const v = u && u.consents && u.consents[item]; return !!(v && !u.demo && U.active() && day(v) < day(U.start)); }
  const needs = (u) => ["sensitive", "research"].filter((k) => stale(k, u));

  const KEY = (id) => "onoff-reask:" + id;   // 이 기기에서 '나중에 답하기'를 누른 시행일. 다시 뜨지 않고 마이페이지에서 답할 수 있음
  const later = (id) => { try { return localStorage.getItem(KEY(id)) === U.start; } catch (e) { return false; } };
  const HIDE = ["play", "login", "signup", "reset", "terms", "privacy", "contact", "admin"];   // 게임 중이거나 문구를 읽는 화면에서는 띄우지 않음
  let dlg = null;

  const card = (k, i, n) => { const q = Q[k]; return `<section class="rq" data-q="${k}" aria-labelledby="rq-${k}"><div class="rq-h">${n > 1 ? `<span class="no" aria-hidden="true">${i + 1}</span>` : ""}<div><h3 id="rq-${k}" tabindex="-1">${q.name}</h3><p>${q.tag}</p></div></div>
      <p class="rq-chg"><b>달라진 점</b> ${q.change}</p><dl>${q.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
      <div class="choices" role="radiogroup" aria-labelledby="rq-${k}" aria-describedby="rq-err-${k}">${[["yes", "동의합니다", q.yes], ["no", "동의하지 않습니다", q.no]].map(([v, t, d]) => `<label class="choice"><input type="radio" name="rq-${k}" value="${v}"><span><b>${t}</b><small>${d}</small></span></label>`).join("")}</div>
      <div class="err-msg" id="rq-err-${k}" role="alert"></div></section>`; };

  function open() {
    const u = S.user, ks = needs(u); if (!u || !ks.length || dlg) return;
    const two = ks.length > 1, back = document.activeElement; let step = 0, busy = false;
    dlg = document.createElement("dialog"); dlg.className = "reask" + (two ? " two" : ""); dlg.setAttribute("aria-labelledby", "reask-t");
    dlg.innerHTML = `<div class="reask-in"><div class="reask-bar" aria-hidden="true"><i class="on"></i><i></i><span></span></div><h2 id="reask-t">${TITLE}</h2>
      <p class="reask-sub">${two ? "두 가지 모두 선택입니다." : "선택입니다."} 어느 쪽을 골라도 게임은 그대로 할 수 있습니다. <a href="#privacy" target="_blank" rel="noopener">처리방침 보기</a></p>
      <div class="reask-qs">${ks.map((k, i) => card(k, i, ks.length)).join("")}</div>
      <p class="reask-wait">답하기 전까지는 ${[stale("research", u) ? "연구 자료를 새로 모으지 않습니다." : "", stale("sensitive", u) ? "활동 평점은 적은 기기에만 둡니다." : ""].filter(Boolean).join(" ")} 답은 마이페이지에서 언제든 바꿀 수 있습니다.</p>
      <div class="reask-act"><button class="btn ghost" type="button" data-r="later">${LATER}</button><button class="btn ghost" type="button" data-r="prev">이전</button><button class="btn" type="button" data-r="next">다음</button><button class="btn" type="button" data-r="save">답 저장하기</button></div></div>`;
    document.body.append(dlg);
    const el = (s) => dlg.querySelector(s), val = (k) => { const c = el(`input[name="rq-${k}"]:checked`); return c ? c.value : ""; };
    const err = (k, t) => { const e = el("#rq-err-" + k); e.textContent = t; e.classList.toggle("show", !!t); };
    const narrow = () => two && matchMedia("(max-width: 760px)").matches;   // 휴대폰에서는 창 안에 한 가지씩
    const show = (n) => { step = n; dlg.dataset.step = String(n); el(".reask-bar span").textContent = (n + 1) + " / " + ks.length; dlg.querySelectorAll(".reask-bar i").forEach((x, i) => x.classList.toggle("on", i <= n)); dlg.querySelectorAll(".rq").forEach((x, i) => x.classList.toggle("now", i === n)); };
    const goto = (n) => { show(n); dlg.scrollTop = 0; el(`#rq-${ks[n]}`).focus({ preventScroll: true }); };
    const missing = (list) => { const m = list.find((k) => !val(k)); if (!m) return false; err(m, "둘 중 하나를 골라 주세요."); if (narrow() && ks.indexOf(m) !== step) show(ks.indexOf(m)); el(`input[name="rq-${m}"]`).focus(); return true; };
    const close = () => { const d = dlg; dlg = null; if (d.open && d.close) d.close(); d.remove(); if (back && back.isConnected && back.focus) back.focus(); };
    const postpone = () => { if (busy) return; try { localStorage.setItem(KEY(u.id), U.start); } catch (e) { /* 저장소를 못 쓰면 다음에 다시 물음 */ } close(); OnOff.UI.toast("나중에 마이페이지에서 답할 수 있습니다."); if (/^#mypage/.test(location.hash)) OnOff.App.render(); };
    async function save() {
      if (busy || missing(ks)) return;
      busy = true; dlg.querySelectorAll("button, input").forEach((b) => { b.disabled = true; });
      const bad = []; let left = false;
      for (const k of ks) { if (!stale(k)) continue; const r = await S.setConsent(k, val(k) === "yes"); if (!r.ok) bad.push(k); else if (r.eraseFailed) left = true; }   // 하나가 실패해도 다른 답은 저장
      busy = false; if (!dlg) return;
      if (bad.length) {
        dlg.querySelectorAll("button, input").forEach((b) => { b.disabled = false; });
        ks.forEach((k) => { const ok = !bad.includes(k); if (ok) dlg.querySelectorAll(`input[name="rq-${k}"]`).forEach((x) => { x.disabled = true; }); err(k, ok ? "" : "저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); });
        if (narrow()) show(ks.indexOf(bad[0])); return;
      }
      close(); OnOff.UI.toast(left ? "답을 저장했습니다. 서버에 남은 기록은 다음에 접속할 때 마저 지웁니다." : "답을 저장했습니다. 고맙습니다."); OnOff.App.render();
    }
    dlg.addEventListener("click", (e) => { const b = e.target.closest("[data-r]"); if (!b) return; const a = b.dataset.r;
      if (a === "later") postpone(); else if (a === "prev") goto(step - 1); else if (a === "next") { if (!missing([ks[step]])) goto(step + 1); } else save(); });
    dlg.addEventListener("change", (e) => { const m = /^rq-(\w+)$/.exec(e.target.name || ""); if (m) err(m[1], ""); });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); postpone(); });   // Esc = 나중에 답하기
    dlg._close = close; show(0);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    el(`#rq-${ks[0]}`).focus({ preventScroll: true });
  }

  // 화면을 그릴 때마다 불림(js/app.js). 띄울 때가 되면 한 번 띄움
  function maybe(route) {
    const u = S.user, hide = HIDE.includes(route.name);
    if (dlg && (hide || !u)) dlg._close();
    if (!dlg && u && !hide && needs(u).length && !later(u.id)) open();
  }
  const mypageBox = () => { const ks = needs(S.user); return ks.length ? `<div class="note reask-note"><span><strong>다시 여쭙는 동의</strong> 동의 내용이 바뀌어 ${ks.map((k) => (k === "research" ? "연구 활용" : "민감정보 처리")).join("과 ").replace("처리과", "처리와")}에 대한 답을 기다리고 있습니다.</span><button class="btn sm" type="button" id="reask-open">답하기</button></div>` : ""; };
  const mypageMount = (root) => { const b = root.querySelector("#reask-open"); if (b) b.addEventListener("click", open); };
  return { RESEARCH, SENSITIVE, stale, needs, maybe, open, mypageBox, mypageMount };
})();
