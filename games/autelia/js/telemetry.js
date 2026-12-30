/* 연구용 행동 기록(아우텔리아 → 온앤오프 플랫폼).
   게임 안에서 일어난 주요 사건을 플랫폼에 알리면, 플랫폼이 연구 활용에 동의한 가입 계정에 한해서만 서버에 남깁니다(체험·미동의 계정은 버림).
   이름·대화 글·메모 같은 글 내용은 보내지 않고, 사건 종류와 숫자·짧은 이름(퀘스트 id 등)만 보냅니다.
   대화 선택과 일상 미션 평점은 민감정보 처리에도 동의한 계정 것만 플랫폼이 보냅니다(private_save.js의 event).
   기록하는 사건: 레벨업, 직업 변경, 퀘스트 수락·완료, 대화 선택, 쓰러짐, 지역 이동, 피로도 변화, 일상 미션 상태, 프롤로그 장면 진행·완료 */
window.AU = window.AU || {};
(function () {
  "use strict";
  const AU = window.AU;
  const T0 = Date.now();
  const playMin = () => Math.round((Date.now() - T0) / 6000) / 10;   // 이번 접속에서 지난 시간(분)
  function send(type, data) {
    if (!AU.main || !AU.main.embedded) return;
    const S = AU.G && AU.G.S, base = S ? { level: S.level | 0, map: String(S.map || "").slice(0, 30), session_min: playMin() } : {};
    AU.main.post("event", { type, data: Object.assign(base, data || {}) });
  }
  AU.Telemetry = { send };

  function hook() {
    const Ev = AU.Ev, G = AU.G; if (!Ev || !G) return;
    Ev.on("levelup", (d) => send("level_up", { to: d && d.level }));
    Ev.on("jobchange", (d) => send("job_change", { job: d && String(d.job || "") }));
    Ev.on("questStart", (d) => send("quest_start", { quest: d && d.id, kind: d && AU.questKind ? AU.questKind(d.id) : "" }));
    Ev.on("dead", () => send("died", {}));
    Ev.on("mapchange", (d) => send("map_enter", { to: d && d.id }));
    Ev.on("fatigue", (d) => { if (d && d.source !== "dev") send("fatigue", { delta: d.delta, to: d.to, source: String(d.source || "") }); });
    Ev.on("awaken", () => send("awaken", {}));

    const wrap = (obj, name, after) => { const f = obj && obj[name]; if (typeof f !== "function") return; obj[name] = function () { const r = f.apply(this, arguments); try { after.call(this, r, arguments); } catch (e) { /* 기록 실패는 게임에 영향 없음 */ } return r; }; };
    wrap(G, "turnIn", (ok, a) => { if (ok) send("quest_done", { quest: a[0], kind: AU.questKind ? AU.questKind(a[0]) : "" }); });
    wrap(G, "doRestMission", (ok) => { if (ok) send("rest", {}); });   // 11-30 쉼 기록(농장 토큰 연동용, 글 내용은 보내지 않음)
    wrap(G, "applyChoice", (ok, a) => { if (ok) send("dialogue_choice", { quest: a[0], choice: a[2] && String(a[2].flag || "") }); });
    // 일상(현실) 미션: 상태만(수락·시도·일부·완료·건너뜀·재도전)과 평점 숫자. 메모·기분 글은 보내지 않음
    wrap(G, "setMissionState", (ok, a) => {
      if (!ok) return; const fb = a[2] || {}, ev = a[3];
      send("mission", { mission: a[0], state: a[1], efficacy: Number.isInteger(fb.efficacy) ? fb.efficacy : "", satisfaction: typeof fb.satisfaction === "number" ? fb.satisfaction : "", challenge: typeof fb.challenge === "number" ? fb.challenge : "", evidence: !!ev });
    });
    const P = AU.Prologue;
    if (P) {
      wrap(P, "beginScene", (r, a) => { if (!P.replay) send("prologue_scene", { scene: (a[0] | 0) + 1, of: (P.ORDER || []).length }); });
      wrap(P, "finish", () => { if (!P.replay) send("prologue_done", {}); });
    }
  }
  // 다른 스크립트가 모두 읽힌 뒤 연결
  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", hook); else setTimeout(hook, 0);
})();
