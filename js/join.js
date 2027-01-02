/* 새 가입: 기본정보(이름·생년월일·성별·이메일) → 이메일 인증 → 아이디·비밀번호.
   ▶ 스위치는 아래 START 하나입니다. 비어 있거나 그 날이 되기 전이면 가입·마이페이지·저장이 모두 예전 그대로입니다.
   ▶ START를 적기 전에 꼭 할 일: (1) 새 공지와 처리방침을 알린 지 7일이 지날 것 (2) firestore.rules 를 Firebase 콘솔에 먼저 게시할 것(게시 전에는 가입이 저장되지 않음)
      (3) Firebase 콘솔의 재설정 메일 양식에 아이디가 들어가게 바꿀 것(docs/온앤오프_아이디가입_콘솔설정.md). 안 하면 찾기 메일에 아이디가 나오지 않음
   - 생년월일은 만 19세 이상인지 이 기기에서 계산하는 데만 쓰고, 저장하거나 보내지 않습니다.
   - 이름은 본인만 읽는 문서(users/{uid}/private/basic)에 두고, 화면·게임·관리 화면·연구 자료에는 나오지 않습니다. 화면에는 별명(비우면 아이디)이 보입니다.
   - 가입하는 동안 적은 이름·성별은 이 창의 임시 저장소(sessionStorage)에만 있고, 창을 닫으면 사라집니다.
   서버 쪽 동작은 js/cloud.js 의 '새 가입' 부분에 있습니다. */
window.OnOff = window.OnOff || {};
OnOff.Join = (function () {
  "use strict";
  const START = "";   // 예: "2027-01-17"(한국 시각 0시부터)
  const { esc, field, V, setError, toast, val, vals, checks } = OnOff.UI, S = OnOff.State, U = OnOff.Usage, ADULT = 19;
  const on = () => !!(START && Date.now() >= Date.parse(START + "T00:00:00+09:00") && U.active() && OnOff.Cloud && OnOff.Cloud.enabled);
  const isMember = (u) => !!(u && !u.demo && u.consents && "basic" in u.consents);   // 새 가입으로 들어온 회원(철회했으면 빈 값)
  const koDay = () => new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });

  /* ---------- 동의 문구: 가입 화면과 마이페이지가 함께 씀 ----------
     '보기'를 누르면 바로 아래에 전문이 열립니다. 보유 기간은 굵게 표시합니다(개인정보 보호법 제22조 제2항, 시행령 제17조 제3항: 중요한 내용은 알아보기 쉽게). */
  const table = (rows) => `<table><thead><tr><th scope="col">항목</th><th scope="col">목적</th><th scope="col">보유 기간</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td><b>${r[2]}</b></td></tr>`).join("")}</tbody></table>`;
  const LEAVE = "탈퇴하거나 동의를 철회할 때까지";
  const basicText = () => `${table([["이름", "메일을 쓸 수 없게 되셨을 때 계정 문의 확인에 참고", LEAVE], ["생년월일", "만 " + ADULT + "세 이상인지 확인", "확인한 뒤 저장하지 않음"], ["성별", "가입한 분의 성별 통계", LEAVE]])}
    <p>동의하지 않으실 수 있습니다. 다만 동의하지 않으시면 가입하실 수 없습니다.</p>
    <p>이름은 게임과 다른 이용자에게 보이지 않습니다.</p>
    <p>이메일, 아이디, 비밀번호, 게임 기록은 가입과 게임 제공에 꼭 필요해 동의 없이 처리하며(개인정보 보호법 제15조 제1항 제4호), <b>탈퇴할 때까지</b> 보관합니다. ${U.held() ? "" : `게임을 고치는 데 쓰는 이용 기록은 이름 없이 최대 ${U.MAX_DAYS}일 보관하고, 마이페이지에서 끌 수 있습니다. `}자세한 내용은 <a href="#privacy" target="_blank" rel="noopener">개인정보 처리방침</a>에 있습니다.</p>`;
  const suggestText = () => `${table([["이용 목표(고른 것과 직접 적은 글), 성별", "나에게 맞는 게임과 일상 활동을 골라 권해 드리는 맞춤 추천(준비 중)", LEAVE]])}
    <p>성별은 기본정보에 적으신 것을 씁니다. 연구 활용에도 동의하신 경우에는 성별과 고른 목표를 연구에도 씁니다(직접 적은 글은 쓰지 않습니다).</p>
    <p>동의하지 않아도 가입과 이용에 제한이 없습니다. 맞춤 추천만 받지 않습니다.</p>`;
  const GOAL_SIGN = "맞춤 추천 이용 동의";
  const goalFields = (id, u) => `<div class="field"><span class="legend">이용 목표</span>${checks("goals", OnOff.GOALS, u.goals || [], "checkbox", true)}</div>
      ${field({ id, name: "goalsFree", label: "직접 적기", area: true, max: 200, value: u.goalsFree || "", hint: "건강 상태나 병력은 적지 말아 주세요." })}`;
  const goalInput = (form) => ({ goals: vals(form, "goals"), goalsFree: val(form, "goalsFree").trim() });

  /* 동의 한 줄: 확인란 + 이름 + '보기'. 전문은 눌렀을 때 바로 아래에 열림 */
  const row = (id, need, label, body) => `<div class="field agree" data-field="${id}"><div class="agree-row"><label><input type="checkbox" id="${id}"><span>[${need ? "필수" : "선택"}] ${label}</span></label><button type="button" class="agree-more" aria-expanded="false" aria-controls="${id}-body" aria-label="${label} 내용 보기">보기</button></div><div class="agree-body" id="${id}-body" tabindex="0" role="region" aria-label="${label} 내용" hidden>${body}</div><div class="err-msg" id="${id}-err" role="alert"></div></div>`;
  const rowsMount = (root) => root.querySelectorAll(".agree-more").forEach((b) => b.addEventListener("click", () => {
    const box = root.querySelector("#" + b.getAttribute("aria-controls")); box.hidden = !box.hidden; b.setAttribute("aria-expanded", String(!box.hidden)); b.textContent = box.hidden ? "보기" : "닫기";
  }));
  const termsText = () => { const d = document.createElement("div"); d.innerHTML = OnOff.Views.terms.render({}); return Array.from(d.querySelectorAll("section")).map((s) => s.outerHTML).join(""); };

  /* ---------- 생년월일 ---------- */
  function birthError(v) {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(v); if (!v) return "생년월일을 입력해 주세요.";
    const now = new Date(Date.now() + 9 * 36e5), d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));   // 한국 날짜
    if (!m || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3] || +m[1] < 1900 || d > now) return "생년월일 8자리를 입력해 주세요. 예: 20000131";
    const age = now.getUTCFullYear() - +m[1] - (now.getUTCMonth() * 100 + now.getUTCDate() < d.getUTCMonth() * 100 + d.getUTCDate() ? 1 : 0);
    return age < ADULT ? "만 " + ADULT + "세 이상만 가입할 수 있습니다." : "";
  }
  const nameError = (v) => (!v ? "이름을 입력해 주세요." : v.length > 40 ? "이름은 40자까지 입력할 수 있습니다." : "");
  const genderField = (now) => `<div class="field" data-field="jn-gender"><span class="legend" id="jn-gender-l">성별</span><div class="two" role="radiogroup" aria-labelledby="jn-gender-l" aria-describedby="jn-gender-err">${OnOff.GENDERS.map((g) => `<label class="choice"><input type="radio" name="gender" value="${g.id}" ${now === g.id ? "checked" : ""}><span>${g.label}</span></label>`).join("")}</div><div class="err-msg" id="jn-gender-err" role="alert"></div></div>`;

  /* ---------- 가입 화면 ---------- */
  const KEY = "onoff-join-info", STEPS = ["기본정보", "이메일 인증", "아이디 만들기"];
  const info = { get() { try { return JSON.parse(sessionStorage.getItem(KEY) || "null") || mem; } catch (e) { return mem; } }, set(v) { mem = v; try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) { /* 이 화면에서만 */ } } };
  let mem = null, timer = null, onFocus = null;
  const stop = () => { clearInterval(timer); timer = null; if (onFocus) window.removeEventListener("focus", onFocus); onFocus = null; };
  const failText = (e) => ({ network: "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.", "too-many": "요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." }[e] || "처리하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.");

  function signup(part) {   // part: 선택 동의 전문과 다시 보내기 대기(js/views.js)
    let email = "";
    const frame = (n, body) => `<h1>회원가입</h1><ol class="steps" aria-label="가입 단계">${STEPS.map((s, i) => `<li class="${i < n ? "done" : ""}" ${i === n ? 'aria-current="step"' : ""}>${i + 1}. ${s}</li>`).join("")}</ol><div class="note err summary-err" id="jn-sum" role="alert" tabindex="-1"></div>${body}`;
    function show(box, n, first) {
      stop();
      [step1, step2, step3][n](box);
      if (!first) { window.scrollTo(0, 0); const f = box.querySelector("input:not([type=hidden]),button"); if (f) f.focus({ preventScroll: true }); }
    }
    // 고쳐 적기 시작하면 바로 오류를 지움(단추를 누르는 순간 지우면 그 줄만큼 화면이 움직여 단추가 눌리지 않음)
    const live = (form) => form.addEventListener("input", (e) => { const f = e.target.closest("[data-field].invalid"); if (f) setError(form, f.dataset.field, ""); });
    const sum = (box, msg) => { const s = box.querySelector("#jn-sum"); s.textContent = msg; s.classList.toggle("show", !!msg); if (msg) s.focus(); };
    const check = (form, list) => { let first = null; list.forEach(([id, msg, el]) => { setError(form, id, msg); if (msg && !first) first = form.querySelector(el || "#" + id); }); if (first) first.focus(); return !first; };

    function step1(box) {
      const had = info.get() || {};
      box.innerHTML = frame(0, `<form id="jn-form" novalidate class="jn">
        ${field({ id: "jn-name", name: "name", label: "이름", auto: "name", required: true, max: 40, value: had.name })}
        ${field({ id: "jn-birth", name: "birth", label: "생년월일", auto: "bday", required: true, max: 10, mode: "numeric", ph: "8자리 입력 (예: 20000131)" })}
        ${genderField(had.gender)}
        ${field({ id: "jn-email", name: "email", label: "이메일", type: "email", auto: "email", required: true, value: email, ph: "name@example.com" })}
        <div class="agree-box">${row("jn-terms", true, "이용약관 동의", termsText())}${row("jn-basic", true, "개인정보 수집·이용 동의", basicText())}</div>
        <button class="btn block" type="submit">인증 메일 받기</button>
        <div class="link-row"><span>이미 계정이 있나요?</span><button type="button" data-action="go" data-to="login">로그인</button></div></form>`);
      const form = box.querySelector("#jn-form"), b = form.querySelector('[type="submit"]'); rowsMount(form); live(form);
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); if (b.disabled) return;
        const name = val(form, "name").trim(), birth = val(form, "birth").replace(/\D/g, ""), gender = vals(form, "gender")[0] || "", em = val(form, "email").trim();
        if (!check(form, [["jn-name", nameError(name)], ["jn-birth", birthError(birth)], ["jn-gender", gender ? "" : "성별을 선택해 주세요.", '[name="gender"]'], ["jn-email", V.email(em)],
          ["jn-terms", form.querySelector("#jn-terms").checked ? "" : "이용약관에 동의해 주세요."], ["jn-basic", form.querySelector("#jn-basic").checked ? "" : "개인정보 수집·이용에 동의해 주세요."]])) return;
        b.disabled = true; sum(box, ""); const r = await S.joinStart(em); if (!form.isConnected) return; b.disabled = false;
        if (!r.ok) { sum(box, failText(r.error)); return; }
        info.set({ name, gender, at: koDay() }); email = r.email; show(box, r.verified ? 2 : 1);
      });
    }

    function step2(box) {
      box.innerHTML = frame(1, `<div class="jn"><p class="jn-lead"><b>${esc(email)}</b> 주소로 인증 메일을 보냈습니다.<br>메일의 링크를 누르면 다음 단계로 넘어갑니다.</p>
        <button class="btn block" type="button" id="jn-check">인증 확인</button>
        <button class="btn ghost block" type="button" id="jn-again">메일 다시 받기</button>
        <div id="jn-msg" role="status"></div>
        <p class="hint">메일이 오지 않으면 스팸함을 확인해 주세요.</p>
        <div class="link-row"><button type="button" id="jn-change">이메일 바꾸기</button><button type="button" id="jn-cancel">가입 취소</button></div></div>`);
      const q = (s) => box.querySelector(s), msg = q("#jn-msg"), note = (t, err) => { msg.innerHTML = t ? `<div class="note${err ? " err" : ""}">${t}</div>` : ""; };
      let busy = false;
      const look = async () => { if (busy) return false; busy = true; const v = await S.joinVerified(); busy = false; if (v && q("#jn-check")) { show(box, 2); toast("이메일을 인증했습니다."); } return v; };
      q("#jn-check").addEventListener("click", async (e) => { e.target.disabled = true; const v = await look(); e.target.disabled = false; if (!v) note("아직 인증되지 않았습니다. 메일의 링크를 눌러 주세요.", true); });
      q("#jn-again").addEventListener("click", async (e) => { const b = e.target; b.disabled = true; const r = await S.joinResend(); if (!b.isConnected) return; note(r.ok ? "인증 메일을 다시 보냈습니다." : failText(r.error), !r.ok); part.cooldown(b, "메일 다시 받기", r.ok ? 60 : 10); });
      q("#jn-change").addEventListener("click", () => show(box, 0));   // 새 주소로 다시 받으면 앞의 것은 지움(joinStart)
      q("#jn-cancel").addEventListener("click", () => cancel(box));
      part.cooldown(q("#jn-again"), "메일 다시 받기", 60);
      timer = setInterval(() => { if (!document.hidden) look(); }, 6000); onFocus = () => look(); window.addEventListener("focus", onFocus);   // 휴대폰에서 링크를 눌러도 이 화면이 넘어감
    }
    async function cancel(box) { stop(); info.set(null); email = ""; await S.joinCancel(); toast("가입을 취소했습니다."); if (box.isConnected) location.hash = "home"; }

    function step3(box) {
      box.innerHTML = frame(2, `<form id="jn-form" novalidate class="jn">
        <input type="hidden" name="mail" value="${esc(email)}">
        ${field({ id: "jn-id", name: "loginId", label: "아이디", auto: "username", required: true, max: 20, ph: "영문 소문자·숫자 4~20자" })}
        ${field({ id: "jn-pw", name: "password", label: "비밀번호", type: "password", auto: "new-password", required: true, ph: "영문 소문자·숫자 포함 8자 이상" })}
        ${field({ id: "jn-pw2", name: "password2", label: "비밀번호 확인", type: "password", auto: "new-password", required: true })}
        ${field({ id: "jn-nick", name: "nick", label: "별명", max: 20, ph: "비워 두면 아이디로 보입니다" })}
        <div class="agree-box">${row("jn-goal", false, GOAL_SIGN, suggestText())}<div class="agree-in" id="jn-goals" hidden>${goalFields("jn-free", {})}</div>${row("jn-sens", false, "민감정보 처리 동의", part.sensitive())}${row("jn-res", false, "심리학 연구 활용 동의", part.research())}</div>
        <button class="btn block" type="submit">가입하기</button>
        <div class="link-row"><button type="button" id="jn-cancel">가입 취소</button></div></form>`);
      const form = box.querySelector("#jn-form"), b = form.querySelector('[type="submit"]'), idIn = form.querySelector("#jn-id"), is = (id) => form.querySelector("#" + id).checked; rowsMount(form); live(form);
      form.querySelector("#jn-goal").addEventListener("change", () => { form.querySelector("#jn-goals").hidden = !is("jn-goal"); });
      form.querySelector("#jn-cancel").addEventListener("click", () => cancel(box));
      idIn.addEventListener("change", async () => { const id = idIn.value = idIn.value.trim().toLowerCase(), e0 = V.loginId(id); if (e0) { setError(form, "jn-id", e0); return; } if (await S.idTaken(id) && idIn.value === id) setError(form, "jn-id", "이미 사용 중인 아이디입니다."); });
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); if (b.disabled) return;
        const id = idIn.value = idIn.value.trim().toLowerCase(), pw = val(form, "password"), p2 = val(form, "password2"), me = info.get();
        if (!check(form, [["jn-id", V.loginId(id)], ["jn-pw", V.password(pw)], ["jn-pw2", p2 === pw ? "" : "비밀번호가 서로 다릅니다."]])) return;
        if (!me) { show(box, 0); return; }
        b.disabled = true; b.textContent = "가입하는 중…"; sum(box, "");
        const g = is("jn-goal") ? goalInput(form) : { goals: [], goalsFree: "" }, d = koDay();
        const r = await S.joinFinish({ loginId: id, nick: val(form, "nick").trim(), name: me.name, gender: me.gender, ...g,
          consents: { terms: me.at, privacy: me.at, basic: me.at, research: is("jn-res") ? d : "", sensitive: is("jn-sens") ? d : "", profile: g.goals.length || g.goalsFree ? d : "" } }, pw);
        if (r.ok) { info.set(null); toast("가입했습니다."); const p = S.pending; S.pending = null; location.hash = p || "games"; return; }
        if (r.error === "join-login") { info.set(null); toast("가입했습니다. 로그인해 주세요."); location.hash = "login"; return; }   // 가입은 끝났고 로그인만 안 됨
        if (!form.isConnected) return; b.disabled = false; b.textContent = "가입하기";
        if (r.error === "id-taken") { setError(form, "jn-id", "이미 사용 중인 아이디입니다."); idIn.focus(); }
        else if (r.error === "weak") { setError(form, "jn-pw", "비밀번호가 너무 단순합니다."); form.querySelector("#jn-pw").focus(); }
        else if (r.error === "join-lost" || r.error === "join-unverified") { toast("이메일 인증을 다시 해 주세요."); show(box, 0); }
        else sum(box, failText(r.error));
      });
    }

    return {
      render: () => `<div class="wrap page"><div class="page-narrow"><div class="panel" id="jn-box"><h1>회원가입</h1><p role="status">불러오는 중…</p></div></div></div>`,
      async mount(root) {
        const box = root.querySelector("#jn-box"), j = await S.joinState(); if (!box.isConnected) return;
        email = j ? j.email : "";
        show(box, j && info.get() ? (j.verified ? 2 : 1) : 0, true);   // 창을 닫았다 열어 이름·성별이 없으면 1단계부터(이미 인증한 메일이면 메일은 다시 받지 않음)
      },
      unmount: stop
    };
  }

  /* ---------- 마이페이지(새로 가입한 회원만) ---------- */
  const genderName = (u) => (OnOff.GENDERS.find((g) => g.id === u.gender) || {}).label || "";
  const mypageBox = (u) => { const at = u.consents.basic; return `<h3 style="margin-top:6px">기본정보</h3>${at ? `<form id="basic-form" novalidate class="jn">
      ${field({ id: "mp-real", name: "real", label: "이름", auto: "name", required: true, max: 40 })}${genderField(u.gender)}
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" type="submit">저장</button></div></form>
      <details class="consent-more"><summary>개인정보 수집·이용 동의 내용</summary><div class="agree-body">${basicText()}</div><p>${esc(at)}에 동의하셨습니다.</p>
        <div class="consent-act"><button class="btn ghost sm" type="button" id="basic-off">동의 철회</button><p class="hint" style="margin-top:6px">이름과 성별을 바로 지웁니다. 계정은 그대로 쓸 수 있습니다.</p></div></details>` : `<p style="font-size:var(--fs-sm);color:var(--ink-2)">동의를 철회하셔서 이름과 성별을 보관하지 않습니다.</p>`}`; };
  function mypageMount(root) {
    const f = root.querySelector("#basic-form"); if (!f) return;
    const inp = f.querySelector("#mp-real"), b = f.querySelector('[type="submit"]'), off = root.querySelector("#basic-off"), no = "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    inp.disabled = b.disabled = true;
    S.basicName().then((n) => { if (!f.isConnected || n === null) return; inp.value = n; inp.disabled = b.disabled = false; });
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); if (b.disabled) return; const name = inp.value.trim(), er = nameError(name); setError(f, "mp-real", er); if (er) { inp.focus(); return; }
      b.disabled = true; const r = await S.setBasic({ name, gender: vals(f, "gender")[0] || S.user.gender }); b.disabled = false; toast(r.ok ? "저장했습니다." : no);
    });
    off.addEventListener("click", async () => { off.disabled = true; const r = await S.dropBasic(); if (r.ok) { toast("이름과 성별을 지웠습니다."); OnOff.App.render(); } else { off.disabled = false; toast(no); } });
  }

  /* ---------- 관리 화면: 가입한 분의 성별 통계(합계만, 3명 미만은 가림) ---------- */
  async function statsBox(box) {
    if (!on()) return; let g; try { g = await OnOff.Cloud.genderStats(); } catch (e) { console.warn("성별 통계를 읽지 못했습니다(규칙 게시 전일 수 있음)", e); return; }
    const few = (n) => (!n ? "0명" : n < 3 ? "적음" : n + "명");
    box.insertAdjacentHTML("afterbegin", `<section class="panel us-join"><h3>가입한 분의 성별</h3><p>${OnOff.GENDERS.map((x) => `${x.label} <b>${few(g[x.id] || 0)}</b>`).join(" · ")}</p><small>${START.replace(/-/g, ". ")}.부터 가입한 분의 합계이며, 3명 미만은 '적음'으로 가립니다.</small></section>`);
  }

  return { on, isMember, signup, mypageBox, mypageMount, statsBox, goalFields, goalInput, GOAL_SIGN, suggestText, genderName, get start() { return START; } };
})();
