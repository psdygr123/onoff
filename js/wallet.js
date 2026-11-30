/* 온앤오프 공용 토큰 지갑.
   - 아우텔리아·마율·인내의 미로에서 '이미 플랫폼으로 보내고 있는' 기록·사건을 보고 토큰을 넣어 줍니다(게임마다 하루 한도).
   - 농장 게임이 토큰을 꺼내 써서 집을 짓고 밭을 넓힙니다.
   - 저장: 계정별 미니게임 기록과 같은 자리(users/{uid}/gameData/wallet, JSON 문자열). 체험 계정은 이 탭의 메모리에만 둡니다.
   - 주의: 서버 쪽 검증 코드가 없어 마음먹으면 숫자를 바꿀 수 있습니다(연구용 시제품 수준). 하루 한도는 기기에서 지킵니다. */
window.OnOff = window.OnOff || {};
OnOff.Wallet = (function () {
  const ID = "wallet";
  const CAP = { autelia: 15, maul: 6, maze: 6 };   // 게임별 하루 최대 획득 토큰
  const GAME_NAME = { autelia: "아우텔리아", maul: "마율", maze: "인내의 미로" };
  const day = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const subs = [];

  function read() {
    const w = OnOff.State.getGameData(ID) || {};
    const o = { balance: Number.isFinite(w.balance) && w.balance >= 0 ? Math.floor(w.balance) : 0, earnedTotal: Number.isFinite(w.earnedTotal) ? w.earnedTotal : 0, spentTotal: Number.isFinite(w.spentTotal) ? w.spentTotal : 0,
      day: typeof w.day === "string" ? w.day : "", today: w.today && typeof w.today === "object" ? w.today : {}, log: Array.isArray(w.log) ? w.log.slice(-60) : [] };
    if (o.day !== day()) { o.day = day(); o.today = {}; }   // 날이 바뀌면 오늘 획득량 초기화
    return o;
  }
  function write(o) { OnOff.State.setGameData(ID, o); subs.forEach((f) => { try { f(o); } catch (e) { /* 무시 */ } }); }

  /* 게임 기록·사건 → 토큰. 돌려주는 값: 얻은 토큰 수(0이면 없음) */
  function rule(gameId, kind, p) {
    p = p || {};
    if (gameId === "maze" && kind === "stage_end" && p.result === "clear") return { n: 1, why: "미로 " + (p.stage || "") + "단계 통과" };
    if (gameId === "maul" && kind === "breath_session" && (p.cycles | 0) >= 3) return { n: 2, why: "호흡 쉼 마침" };
    if (gameId === "autelia") {
      if (kind === "mission" && p.state === "done") return { n: 3, why: "일상 활동 완료" };
      if (kind === "mission" && p.state === "partial") return { n: 1, why: "일상 활동 일부 해 봄" };
      if (kind === "rest") return { n: 1, why: "쉼 기록" };
      if (kind === "quest_done") return { n: 2, why: "퀘스트 완료" };
    }
    return null;
  }

  return {
    CAP, GAME_NAME,
    onChange(f) { subs.push(f); },
    get() { return read(); },
    balance() { return read().balance; },
    /* 게임이 보낸 기록·사건으로 토큰 넣기. 하루 한도를 넘으면 넣지 않음 */
    fromGame(gameId, kind, payload) {
      if (!OnOff.State.user) return 0;
      const r = rule(gameId, kind, payload); if (!r) return 0;
      const o = read(), cap = CAP[gameId] || 0, got = o.today[gameId] || 0, n = Math.max(0, Math.min(r.n, cap - got));
      if (n <= 0) return 0;
      o.today[gameId] = got + n; o.balance += n; o.earnedTotal += n;
      o.log.push({ t: Date.now(), g: gameId, n, why: r.why }); if (o.log.length > 60) o.log.shift();
      write(o);
      if (OnOff.UI && OnOff.UI.toast) OnOff.UI.toast("농장 토큰 +" + n + " (" + (GAME_NAME[gameId] || gameId) + " · " + r.why + ")");
      return n;
    },
    /* 농장에서 쓰기. 잔액이 모자라면 false */
    spend(n, why) {
      n = Math.floor(Number(n) || 0); if (!OnOff.State.user || n <= 0) return false;
      const o = read(); if (o.balance < n) return false;
      o.balance -= n; o.spentTotal += n; o.log.push({ t: Date.now(), g: "farm", n: -n, why: String(why || "농장").slice(0, 30) }); if (o.log.length > 60) o.log.shift();
      write(o); return true;
    },
    /* 농장 화면에 보낼 요약(오늘 게임별 획득량 포함) */
    summary() { const o = read(); return { balance: o.balance, today: o.today, cap: CAP, recent: o.log.slice(-8) }; }
  };
})();
