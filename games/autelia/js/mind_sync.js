/* 12-01 마음 점검 결과를 게임 저장(계정)에도 남김.
   설문(survey.js) 원응답은 연구용으로 'autelia.survey'(이 기기)에 그대로 두고, 여기서는 본인이 돌아볼 요약만
   게임 저장의 S.mind.checkins 에 복사함 → 플랫폼의 '마음기록 책'에서도 보임.
   계정(서버)에는 민감정보 처리에 동의한 사람 것만 올라감(private_save.js). 동의하지 않으면 이 기기에만 있음.
   요약: 날짜, 척도(PSS 스트레스 / PERMA 웰빙), 점수, PERMA 5영역 평균, 한 줄 메모. 판정·등급은 넣지 않음. */
window.AU = window.AU || {};
(function () {
  function summary(sub) {
    const Sv = AU.Survey; if (!Sv || !sub || sub.completionStatus !== "complete") return null;
    const key = Sv.keyOfInstrument(sub.instrumentId); if (!key) return null;
    const sc = sub.scores || {};
    if (key === "pss") { if (!Number.isFinite(sc.total)) return null; return { t: sub.submittedAt, scale: "PSS", score: sc.total, max: 40, phase: sub.phase, sub: sub.submissionId, memo: sub.memo || null, source: "survey" }; }
    if (!Number.isFinite(sc.permaMean15)) return null;
    const areas = {}; for (const k of ["P", "E", "R", "M", "A"]) if (Number.isFinite(sc[k])) areas[k] = Math.round(sc[k] * 10) / 10;
    return { t: sub.submittedAt, scale: "PERMA", score: Math.round(sc.permaMean15 * 10) / 10, max: 10, areas, phase: sub.phase, sub: sub.submissionId, memo: sub.memo || null, source: "survey" };
  }
  // 아직 옮기지 않은 제출만 추가(제출 id로 중복 확인). 반환: 추가한 수
  function mirrorAll(S) {
    const Sv = AU.Survey; if (!Sv || !S || !S.mind) return 0;
    const have = new Set((S.mind.checkins || []).map((c) => c && c.sub).filter(Boolean)); let n = 0;
    let subs = []; try { subs = Sv.load().submissions || []; } catch (e) { subs = []; }
    for (const sub of subs) { if (have.has(sub.submissionId)) continue; const c = summary(sub); if (c) { S.mind.checkins.push(c); have.add(c.sub); n++; } }
    if (n) S.mind.checkins.sort((a, b) => String(a.t).localeCompare(String(b.t)));
    return n;
  }
  function hook() {
    const G = AU.G, Sv = AU.Survey; if (!G || !Sv || G._mindHooked) return; G._mindHooked = true;
    const init = G.init; G.init = function () { const r = init.apply(this, arguments); try { if (mirrorAll(this.S)) this.save("mind"); } catch (e) { console.warn("[마음 점검] 옮기기 실패", e); } return r; };
    const submit = Sv.submit; Sv.submit = function () { const res = submit.apply(this, arguments); try { if (res && res.ok && G.S && mirrorAll(G.S)) { G.save("mind"); G.changed(); } } catch (e) { /* 요약 실패는 설문 제출에 영향 없음 */ } return res; };
  }
  if (AU.G && AU.Survey) hook(); else document.addEventListener("DOMContentLoaded", hook);
  AU.MindSync = { summary, mirrorAll };
})();
