/* 12-10 일상 미션 결과 보고 흐름 + 쉼 활동 사고기록지.
   - 완료: 돌아보기(소감 → 평정 3문항 → 무엇을 했는지) → '완료' 칸으로 이동 → 다음 활동 추천에서 하나 골라 '진행 중'으로
   - 하다가 말았어요: 돌아보기(어디까지·어땠는지 → 평정) → 다시 할지 묻기 → 아니요면 '다음에 다시' 칸으로, 다른 활동 추천
   - 못 했어요: 이유·마음 한 줄 → 다시 할지 묻기 → 아니요면 '다음에 다시' 칸으로, 더 가벼운 활동부터 추천
   - 쉼 활동: 진행 중 1개 → 타이머로 쉬기 → 사고기록지(상황·감정·생각) → 완료 기록 → 다음 쉼 추천 */
window.AU = window.AU || {};
(function () {
  "use strict";
  const UI = AU.UI, h = UI.h, btn = UI.btn;
  const open = () => { const wrap = UI.modalEl; UI.modal = true; wrap.classList.remove("hidden"); wrap.innerHTML = ""; return wrap; };
  const shut = () => { const wrap = UI.modalEl; UI.modal = false; wrap.classList.add("hidden"); wrap.innerHTML = ""; UI.renderWin && UI.renderWin(); };
  const later = (fn) => setTimeout(fn, 0);
  const spanTxt = (m) => (m.span > 1 ? "기간 " + m.span + "일 · " : "오늘 안에 · ") + "약 " + (m.minutes || 5) + "분";

  /* ---------- 일상 미션: 결과 보고 ---------- */
  UI.missionReport = function (m, kind) {
    const G = AU.G;
    if (kind === "done") {
      return UI.missionReview(m, "done", (f, e) => {
        const ok = G.setMissionState(m.id, "done", f, e);
        if (ok !== false && G.S.flags.firstDoneGuideSeen) later(() => UI.missionNextPick(m, "done"));   // 첫 완료 때는 사용법 안내가 먼저 뜸
        return ok;
      }, { feeling: true, feelQ: "해 보니 어땠나요? 소감을 적어 주세요.", didAsk: true, didQ: "어떻게 했는지 간단히 적어 주세요.", didHint: "어디서, 무엇을, 어떻게 했는지 한두 줄이면 충분해요. 비워 두어도 돼요. " + AU.main.noteWhere() });
    }
    if (kind === "stop") {
      return UI.missionReview(m, "partial", (f, e) => {
        const ok = G.setMissionState(m.id, "partial", f, e);
        if (ok !== false) later(() => UI.missionRetryAsk(m, "stop"));
        return ok;
      }, { feeling: true, feelQ: "어디까지 해 봤나요? 하면서 어땠나요?" });
    }
    if (kind === "fail") {
      return UI.askText({ title: m.title + " · 못 했어도 괜찮아요", lead: "시작이 가장 어려운 법이에요. 지금 마음을 남겨 두면 다음에 도움이 돼요.",
        question: "하지 못한 이유나 지금 마음을 적어 주세요. 다시 하려면 무엇이 있으면 좋을까요?", placeholder: "예: 시간이 없었어요. 저녁 먹고 바로 하면 될 것 같아요.", ok: "기록하기", required: true,
        onSubmit: (v) => { G.missionFailNote(m.id, v); later(() => UI.missionRetryAsk(m, "fail")); } });
    }
    return false;
  };

  /* 다시 할지 묻기: 네 → 같은 활동을 새 기간으로 / 아니요 → '다음에 다시' 칸으로 옮기고 다른 활동 추천 */
  UI.missionRetryAsk = function (m, kind) {
    const wrap = open(), G = AU.G;
    const yes = () => { shut(); G.retryMission(m.id); G.toast("다시 시작해요. 오늘부터 새로 기간이 시작됩니다.", "info"); };
    const no = () => { shut(); G.giveUpMission(m.id, kind); later(() => UI.missionNextPick(m, kind)); };
    wrap.append(h("div", { class: "panel modal restnote review-step", "data-flow": "retry" }, h("h3", { text: m.title + " · 기록했어요" }),
      h("p", { class: "note", text: kind === "fail" ? "해 보려고 마음먹은 것만으로도 한 걸음이에요." : "여기까지 해 본 것만으로도 의미 있는 경험이에요." }),
      h("p", { class: "rv-q", text: "이 활동을 다시 해 볼까요?" }),
      h("div", { class: "choices" }, btn("네, 다시 해 볼게요", "primary", yes, { "data-act": "retry-yes" }), btn("아니요, 다른 활동을 볼게요", "", no, { "data-act": "retry-no" }))));
  };

  /* 다른 활동으로 다시 시작(다음에 다시 칸에서 '다시 도전') */
  UI.missionRestart = function (m) {
    const r = AU.G.ms(m.id);
    UI.askText({ title: m.title + " · 다시 만났네요", lead: r.need ? "지난번에 적어 주신 마음: " + r.need : "전에 미뤄 둔 활동이에요.",
      question: "이번에는 어떻게 하면 해 볼 수 있을까요?", placeholder: "예: 저녁 먹고 바로 시작하기", ok: "적고 다시 시작", required: false,
      onSubmit: (v) => { if (v) AU.G.setReofferNote && AU.G.setReofferNote(m.id, v); AU.G.retryMission(m.id); AU.G.toast("'진행 중'에 다시 넣었어요.", "info"); } });
  };

  /* 다음 활동 추천: 하나를 고르면 바로 '진행 중'으로 */
  UI.missionNextPick = function (prev, kind, off) {
    const G = AU.G, wrap = open(), easier = kind === "fail" || kind === "stop", list = G.nextCandidates(prev.id, 3, off || 0, easier);
    const pick = (m) => { shut(); if (G.startMission(m.id)) G.toast("'" + m.title + "'을(를) 진행 중에 넣었어요.", "good"); };
    const card = (r) => h("div", { class: "mission st-available", "data-pick": r.m.id },
      h("div", { class: "mh" }, h("span", { class: "tag perma", text: r.m.perma + " · " + AU.PERMA[r.m.perma] }), h("span", { class: "tag", text: (["", "쉬움", "보통", "확장"][r.m.difficulty] || "선택") + " · " + spanTxt(r.m) })),
      h("b", { text: r.m.title }), h("p", { text: r.m.desc }), r.reasons && r.reasons.length ? h("p", { class: "reco-why", text: "추천 이유 · " + r.reasons.slice(0, 2).join(" · ") }) : null,
      h("div", { class: "macts" }, btn("이걸로 시작", "primary", () => pick(r.m))));
    const title = kind === "done" ? "완료했어요! 다음엔 이건 어때요?" : "다른 활동을 골라 볼까요?";
    const lead = kind === "done" ? "'" + prev.title + "'은(는) 완료 칸으로 옮겼어요. 하나를 고르면 바로 진행 중이 됩니다." : "'" + prev.title + "'은(는) '다음에 다시' 칸에 두었어요. 마음이 생기면 언제든 다시 할 수 있어요.";
    wrap.append(h("div", { class: "panel modal restnote review-step nextpick", "data-flow": "nextpick" }, h("h3", { text: title }), h("p", { class: "note", text: lead }),
      list.length ? h("div", { class: "missions" }, list.map(card)) : h("p", { class: "empty", text: "지금 추천할 활동이 없어요." }),
      h("div", { class: "choices" }, list.length >= 3 ? btn("다른 추천 보기", "", () => UI.missionNextPick(prev, kind, (off || 0) + 1)) : null, btn("나중에 고를게요", "", shut))));
  };

  /* ---------- 쉼 활동 ---------- */
  const EMO = ["지침", "불안", "짜증", "답답", "우울", "긴장", "무덤덤", "평온", "가벼움", "기쁨", "개운함", "감사"];
  /* 사고기록지: 쉬기 전 상황 → 쉬기 전 감정·세기 → 쉬는 동안 떠오른 생각 → 쉬고 난 뒤 감정·세기 → 새로 든 생각·느낀 점 */
  UI.restThought = function (m, onSubmit) {
    const wrap = open(), t = { situation: "", before: [], beforeLv: null, during: "", after: [], afterLv: null, insight: "" };
    const STEPS = [
      { k: "situation", q: "쉬기 전에 어떤 상황이었나요?", hint: "무엇을 하고 있었는지, 어디에 있었는지 적어 주세요.", ph: "예: 일을 마치고 소파에 누워 휴대폰을 보고 있었어요." },
      { k: "before", lv: "beforeLv", q: "쉬기 전, 어떤 감정이었나요?", hint: "해당하는 감정을 모두 고르고(최대 4개), 그 감정이 얼마나 강했는지 골라 주세요." },
      { k: "during", q: "쉬는 동안 어떤 생각이 떠올랐나요?", hint: "스쳐 간 생각도 괜찮아요. 떠오른 그대로 적어 주세요.", ph: "예: 내일 할 일이 자꾸 떠올랐는데, 숨에 집중하니 조금 잦아들었어요." },
      { k: "after", lv: "afterLv", q: "쉬고 난 지금은 어떤 감정인가요?", hint: "지금 느끼는 감정과 그 세기를 골라 주세요." },
      { k: "insight", q: "쉬고 나서 새롭게 든 생각이나 느낀 점이 있나요?", hint: "다음에 나에게 해 주고 싶은 말도 좋아요.", ph: "예: 잠깐 멈추는 것만으로도 머리가 맑아진다는 걸 알았어요." }
    ];
    let step = 0;
    const ready = (s) => (s.lv ? t[s.k].length > 0 && !!t[s.lv] : true);
    const submit = () => { shut(); const first = t.before[0] || "", last = t.after[0] || ""; onSubmit({ thought: t, note: t.insight || t.during, did: t.situation, feeling: (t.afterLv && t.beforeLv && t.afterLv < t.beforeLv && /지침|불안|짜증|답답|우울|긴장/.test(first)) || /평온|가벼움|개운함/.test(last) ? "calm" : "other" }); };
    function draw() {
      wrap.innerHTML = "";
      const s = STEPS[step], body = [];
      const dots = h("div", { class: "rv-dots", "aria-hidden": "true" }, STEPS.map((_, i) => h("i", { class: i < step ? "done" : i === step ? "cur" : "" })));
      body.push(h("p", { class: "rv-q", text: s.q }), h("p", { class: "note rv-hint", text: s.hint }));
      if (s.lv) {
        body.push(h("div", { class: "emo-chips" }, EMO.map((e) => btn(e, t[s.k].includes(e) ? "on" : "", () => { const a = t[s.k], i = a.indexOf(e); if (i >= 0) a.splice(i, 1); else if (a.length < 4) a.push(e); draw(); }, { "data-emo": e }))));
        body.push(h("p", { class: "note", text: "감정의 세기" }), h("div", { class: "likert" }, ["아주 약함", "약함", "보통", "강함", "아주 강함"].map((l, i) => {
          const v = i + 1; return h("button", { type: "button", class: "likert-btn" + (t[s.lv] === v ? " selected" : ""), "data-lv": String(v), onclick: () => { t[s.lv] = v; draw(); } }, h("b", { text: String(v) }), h("span", { text: l }));
        })));
      } else {
        const ta = h("textarea", { class: "memo", maxlength: "200", rows: "3", placeholder: s.ph }); ta.value = t[s.k]; ta.addEventListener("input", () => { t[s.k] = ta.value; });
        body.push(ta);
      }
      const last = step === STEPS.length - 1, acts = [];
      if (step > 0) acts.push(btn("이전", "", () => { step--; draw(); }));
      acts.push(last ? btn("쉼 기록하고 마치기", "primary", submit, { "data-act": "thought-submit" }) : btn("다음", "primary", () => { step++; draw(); }, ready(s) ? { "data-act": "thought-next" } : { disabled: "", "data-act": "thought-next" }));
      wrap.append(h("div", { class: "panel modal restnote review-step thought", "data-flow": "thought" }, h("h3", { text: m.title + " · 쉼 사고기록" }),
        h("div", { class: "rv-prog" }, dots, h("span", { text: (step + 1) + " / " + STEPS.length })), ...body, h("div", { class: "choices" }, ...acts), h("div", { class: "rv-foot" }, btn("취소", "", shut))));
    }
    draw();
  };
  // 타이머로 쉬기 → 사고기록지 → 기록 → 다음 쉼 고르기
  UI.restSession = function (m) {
    const g = m.guide || { kind: "timer", secs: Math.max(1, m.minutes || 5) * 60, intro: [m.desc, "타이머가 끝날 때까지는 다음으로 넘어갈 수 없어요. 그동안 화면에서 잠시 눈을 떼고 쉬어 보세요.", "그만두면 기록되지 않아요. 언제든 다시 시작할 수 있어요."] };
    UI.guided(m.title, g, () => UI.restThought(m, (note) => { if (AU.G.doRestMission(m.id, note)) later(() => UI.restNextPick(m)); }), { doneLabel: "다 쉬었어요 · 돌아보기" });
  };
  UI.restNextPick = function (prev, off) {
    const G = AU.G, wrap = open(), list = G.restCandidates(3, off || 0);
    const pick = (m) => { shut(); G.setRestCurrent(m.id); G.toast("다음 쉼 활동: " + m.title, "info"); };
    wrap.append(h("div", { class: "panel modal restnote review-step nextpick", "data-flow": "restpick" }, h("h3", { text: prev ? "쉼 기록을 남겼어요. 다음엔 어떤 쉼을 해 볼까요?" : "다른 쉼 활동 고르기" }),
      h("p", { class: "note", text: prev ? "'" + prev.title + "'은(는) 완료한 쉼 기록으로 옮겼어요. 하나를 고르면 진행 중인 쉼이 됩니다." : "하나를 고르면 진행 중인 쉼이 바뀝니다." }),
      h("div", { class: "missions" }, list.map((m) => h("div", { class: "mission st-available", "data-pick": m.id }, h("div", { class: "mh" }, h("span", { class: "tag", text: "쉼 · 약 " + (m.guide ? Math.round(m.guide.secs / 60 * 10) / 10 : (m.minutes || 5)) + "분" }), G.restDoneToday(m.id) ? h("span", { class: "tag", text: "오늘 " + G.restDoneToday(m.id) + "번 함" }) : null),
        h("b", { text: m.title }), h("p", { text: m.desc }), h("div", { class: "macts" }, btn("이걸로 할게요", "primary", () => pick(m)))))),
      h("div", { class: "choices" }, btn("다른 추천 보기", "", () => UI.restNextPick(prev, (off || 0) + 1)), btn(prev ? "나중에 고를게요" : "닫기", "", shut))));
  };
  const thoughtLine = (e) => {
    const th = e.thought; if (!th) return h("span", { class: "note", text: e.note || e.did || "" });
    const em = (a, lv) => (a && a.length ? a.join("·") : "—") + (lv ? " (" + lv + ")" : "");
    return h("div", { class: "thought-sum" }, h("p", { class: "note", text: "감정 " + em(th.before, th.beforeLv) + " → " + em(th.after, th.afterLv) }),
      th.situation ? h("p", { class: "note", text: "상황 · " + th.situation }) : null, th.during ? h("p", { class: "note", text: "떠오른 생각 · " + th.during }) : null, th.insight ? h("p", { class: "note", text: "느낀 점 · " + th.insight }) : null);
  };
  /* 모험일지 ▸ 쉼 탭: 진행 중인 쉼 1개 + 완료한 쉼 기록 */
  UI.renderRestTab = function (b) {
    const G = AU.G, S = G.S, C = AU.CONFIG, m = G.restCurrent(), left = G.restRecoverLeftN(), max = (C && C.fatigue && C.fatigue.restRecoverCount) || 5;
    b.append(h("p", { class: "note", text: "쉼 활동은 피로도를 줄여 주는 선택 활동이에요. 하루 " + max + "번까지는 쉴 때마다 지금 피로도의 절반이 줄어요(오늘 남은 회복 " + left + "번). 쉬고 나면 그때의 감정과 생각을 짧게 기록해요." }));
    if (m) {
      const ok = G.restMissionAvailable(m.id), mins = m.guide ? Math.round(m.guide.secs / 60 * 10) / 10 : (m.minutes || 5);
      b.append(h("div", { class: "msummary", "data-rest": "current" }, h("b", { text: "진행 중인 쉼 활동" }),
        h("div", { class: "missions" }, h("div", { class: "mission st-accepted" }, h("div", { class: "mh" }, h("span", { class: "tag", text: left ? "쉼 · 피로도 절반 회복" : "쉼 · 오늘 회복 끝(기록만)" }), h("span", { class: "tag", text: "약 " + mins + "분" }), G.restDoneToday(m.id) ? h("span", { class: "tag", text: "오늘 " + G.restDoneToday(m.id) + "번 함" }) : null),
          h("b", { text: m.title }), h("p", { text: m.desc }),
          h("div", { class: "macts" }, ok ? btn("쉬러 가기 (" + mins + "분)", "primary", () => UI.restSession(m), { "data-act": "rest-go" }) : null, btn("다른 쉼으로 바꾸기", "", () => UI.restNextPick(null), { "data-act": "rest-change" }))))));
    }
    const all = ((S.rest && S.rest.log) || []).slice().reverse(), shown = all.slice(0, UI.tab.restMore ? 50 : 6);
    b.append(h("div", { class: "msummary", "data-rest": "done" }, h("b", { text: "완료한 쉼 기록 " + all.length + "개" }),
      all.length ? h("div", { class: "logs actlog" }, shown.map((e) => { const rm = G.restMission(e.id); return h("div", { class: "logrow" }, h("span", { text: e.t }), h("div", null, h("b", { text: rm ? rm.title : e.id }), thoughtLine(e))); })) : h("p", { class: "empty", text: "아직 쉼 기록이 없어요." }),
      all.length > shown.length ? h("div", { class: "macts" }, btn("더 보기", "mini", () => { UI.tab.restMore = true; UI.renderWin(); })) : null));
  };
})();
