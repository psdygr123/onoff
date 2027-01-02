/* 게임 실행 연결부.
   게임 파일은 iframe으로 열리고, 플랫폼과 게임은 postMessage로만 대화합니다.
   플랫폼 → 게임: { source:"onoff-platform", type:"init", version:1, gameId, saveKey, locale, savedProgress }
   게임 → 플랫폼: { source:"onoff-game", type:"ready" | "progress" | "record" | "exit", payload }
   - record: 단계 종료마다 행동 지표(소요시간·첫 입력 지연·속도·실패 원인 등). 개인정보는 담지 않습니다. 지금은 마이페이지에서 CSV로 내려받습니다.
   - saveKey는 사용자·게임별로 분리된 불투명 값이며 이름·이메일 같은 개인정보는 보내지 않습니다.
   - 게임 안의 상세 기록(PSS, PERMA 등)을 어디에 저장할지는 정해지지 않았으며, 서버 연동 때 정합니다. */
window.OnOff = window.OnOff || {};
OnOff.Bridge = (function () {
  const { esc } = OnOff.UI;

  const SPEC = `// 게임 쪽 (games/<게임 id>/index.html 안에서)
parent.postMessage({ source: "onoff-game", type: "ready" }, "*");
window.addEventListener("message", (e) => {
  const m = e.data;
  if (!m || m.source !== "onoff-platform" || m.type !== "init") return;
  // m.gameId, m.saveKey, m.savedProgress 로 저장 위치와 이어하기 상태를 받습니다.
});
parent.postMessage({ source: "onoff-game", type: "progress", payload: { label: "프롤로그", percent: 10 } }, "*");
parent.postMessage({ source: "onoff-game", type: "exit" }, "*"); // 플랫폼으로 복귀`;

  async function mount(stage, game, opts) {
    const entry = opts.entryOverride || game.entry;
    let iframe = null, handler = null;

    const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || !!(OnOff.State.user && OnOff.State.user.admin);   // 12-27 주소의 ?dev=1로는 열리지 않음
    const placeholder = (why) => {
      stage.innerHTML = DEV ? `<div class="stage-empty">
        <h2>게임 파일이 아직 연결되지 않았습니다</h2>
        <p>${esc(why)}</p>
        <p>연결 위치: <code>${esc(game.entry || "(없음)")}</code></p>
        <div><button class="btn ghost sm" type="button" data-action="stub-open">연결 시험 화면 열기</button></div>
      </div>` : `<div class="stage-empty">
        <h2>게임을 불러오지 못했어요</h2>
        <p>잠시 후 다시 열어 주세요. 계속되면 새로고침해 주세요.</p>
      </div>`;
    };

    if (!entry) { placeholder("이 게임은 아직 실행 파일이 없습니다."); return () => {}; }

    let ok = false;
    try { const r = await fetch(entry, { method: "HEAD", cache: "no-store" }); ok = r.ok; } catch (e) { ok = false; }
    if (!ok) { placeholder("실행 파일을 찾지 못했습니다. 게임이 완성되면 위 위치에 파일을 넣고 이 화면에서 바로 열 수 있습니다."); return () => {}; }

    /* 계정의 기록을 먼저 가져와 이 기기의 기록과 맞춤(js/save_sync.js). 서로 다르면 어느 것을 쓸지 고른 뒤에 엶 */
    if (OnOff.Sync) {
      stage.innerHTML = `<div class="stage-empty"><p>내 계정의 기록을 가져오는 중…</p></div>`;
      const st = await OnOff.Sync.settle(game.id).catch((e) => { console.warn(e); return "offline"; });
      if (!stage.isConnected) return () => {};
      if (st !== true) {
        stage.innerHTML = `<div class="stage-empty"><h2>${st === "later" ? "아직 기록을 고르지 않았어요" : "계정의 기록을 가져오지 못했어요"}</h2>
          <p>${st === "later" ? "고르기 전에는 이 기기의 기록도 계정의 기록도 바꾸지 않아요." : "인터넷 연결을 확인하고 다시 열어 주세요. 기록은 그대로 있어요."}</p>
          <div><button class="btn" type="button" id="sync-again">${st === "later" ? "기록 고르기" : "다시 열기"}</button></div></div>`;
        let inner = null; stage.querySelector("#sync-again").onclick = () => { mount(stage, game, opts).then((d) => { inner = d; }); };
        return () => { if (inner) inner(); };
      }
    }

    const synced = !!(OnOff.Sync && OnOff.Sync.ready(game.id) && OnOff.State.user && !OnOff.State.user.demo);
    const loads = OnOff.State.gameDataLoads(game.id);   // 이 창이 어느 계정 기록으로 열렸는지
    if (OnOff.Sync) OnOff.Sync.playing(game.id);
    stage.innerHTML = "";
    iframe = document.createElement("iframe");
    iframe.title = game.title + " 실행 화면";
    iframe.src = entry;
    iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
    stage.appendChild(iframe);

    /* 회기(게임을 한 번 연 것) 기록: 시작 시각·요일·기기, 끝날 때 전체 시간과 실제로 화면을 본 시간. 연구 동의 가입 계정만 서버에 남습니다. */
    const S = OnOff.State, sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), mode = opts.entryOverride && /space=1/.test(opts.entryOverride) ? "space" : "play";
    const T0 = Date.now(); let vis = 0, visSince = document.hidden ? null : Date.now(), hiddenN = 0, started = false, ended = false;
    const visibleMs = () => vis + (visSince ? Date.now() - visSince : 0);
    let usage = null;   // 게임 개선용 이용 기록(js/usage.js). 켜져 있고 기록 대상인 계정일 때만 남김
    const onVis = () => { if (document.hidden) { if (visSince) vis += Date.now() - visSince; visSince = null; hiddenN++; if (usage) usage.save(); } else visSince = Date.now(); };
    const endSession = (how) => {
      if (!started || ended) return; ended = true;
      const visible = visibleMs();
      if (usage) usage.end();
      S.addEvent("platform", "session_end", { game: game.id, mode, wall_ms: Date.now() - T0, visible_ms: visible, hidden_count: hiddenN, ended: how }, sid);
      if (how !== "close") S.flushEvents();
    };
    const onHide = () => endSession("close");   // 창을 닫으면 기기에 남겨 두었다가 다음 접속 때 보냄
    document.addEventListener("visibilitychange", onVis); window.addEventListener("pagehide", onHide);

    const win = iframe.contentWindow;   // 화면을 떠날 때 게임이 마지막 기록을 보내도록 창 참조를 따로 둠
    const reply = (msg) => { try { win.postMessage(Object.assign({ source: "onoff-platform" }, msg), location.origin && location.origin !== "null" ? location.origin : "*"); } catch (e) { /* 무시 */ } };
    if (OnOff.Wallet && !OnOff.Wallet._hooked) { OnOff.Wallet._hooked = true; OnOff.Wallet.onChange(() => { if (OnOff.Bridge._reply) OnOff.Bridge._reply({ type: "wallet", ok: true, wallet: OnOff.Wallet.summary() }); }); }
    OnOff.Bridge._flush = () => { try { win.dispatchEvent(new Event("pagehide")); } catch (e) { /* 무시 */ } };
    OnOff.Bridge._reply = reply;   // 지갑이 바뀌면 지금 열린 게임에 잔액을 알려 줌
    handler = (ev) => {
      if (!iframe || ev.source !== win) return;
      if (location.origin !== "null" && ev.origin !== location.origin) return; // 같은 출처 게임만 허용
      const m = ev.data;
      if (!m || m.source !== "onoff-game") return;
      if (m.type === "ready") {
        OnOff.State.setAck(game.id);   // 게임이 실제로 열렸다면 안내 확인을 거친 것이므로 다시 묻지 않습니다
        const save = OnOff.State.getSave(game.id);
        iframe.contentWindow.postMessage({ source: "onoff-platform", type: "init", version: 1, gameId: game.id, saveKey: OnOff.State.saveKey(game.id), locale: "ko", savedProgress: save, synced, gameData: OnOff.State.getGameData(game.id), wallet: OnOff.Wallet ? OnOff.Wallet.summary() : null, player: game.id === "farm" && OnOff.State.user ? { name: String(OnOff.State.user.name || "").slice(0, 20) } : null, role: (() => { const u = OnOff.State.user; return u && u.demo ? "demo" : u && u.admin ? "admin" : "user"; })(), consents: { research: OnOff.State.researchConsent, sensitive: OnOff.State.sensitiveConsent } }, location.origin && location.origin !== "null" ? location.origin : "*");
        opts.onLog("게임이 준비되었습니다. 플랫폼이 시작 정보를 보냈습니다.");
        if (!started) { started = true; const d = new Date(); S.addEvent("platform", "session_start", { game: game.id, mode, hour: d.getHours(), weekday: d.getDay(), device: matchMedia("(pointer:coarse)").matches ? "touch" : "pc", vw: innerWidth, vh: innerHeight }, sid);
          if (OnOff.Usage) usage = OnOff.Usage.session({ game: game.id, mode, test: !!opts.entryOverride, win, visible: visibleMs }); }
      } else if (m.type === "progress" && m.payload) {
        const p = m.payload;
        OnOff.State.setSave(game.id, { label: String(p.label || "진행 중").slice(0, 40), percent: Math.max(0, Math.min(100, Number(p.percent) || 0)), test: !!opts.entryOverride });
        opts.onLog("진행 상태를 받았습니다: " + String(p.label || "진행 중"));
      } else if (m.type === "data" && m.payload && typeof m.payload === "object") {
        if (OnOff.State.gameDataLoads(game.id) !== loads) { if (!OnOff.State.gameDataHeld(game.id)) OnOff.State.holdGameData(game.id); return; }   // 창이 열린 뒤 다른 기록으로 다시 로그인됨(다른 탭 등): 낡은 창의 기록으로 덮지 않음. 다시 열면 맞춤
        OnOff.State.setGameData(game.id, m.payload);   // 미니게임 상세 기록(계정별 서버 저장)
      } else if (m.type === "spend" && m.payload && OnOff.Wallet) {   // 농장: 토큰 쓰기 요청 → 결과와 잔액을 돌려줌
        const ok = OnOff.Wallet.spend(m.payload.amount, m.payload.why);
        reply({ type: "wallet", req: m.payload.req || null, ok, wallet: OnOff.Wallet.summary() });
      } else if (m.type === "nav" && m.payload && ["space-autelia"].includes(m.payload.to)) {   // 농장 집 안 → 아우텔리아 활동 갤러리(나만의 공간)
        location.hash = "#" + m.payload.to;
      } else if (m.type === "wallet" && OnOff.Wallet) {
        reply({ type: "wallet", req: (m.payload && m.payload.req) || null, ok: true, wallet: OnOff.Wallet.summary() });
      } else if (m.type === "record" && m.payload) {
        if (OnOff.Wallet) OnOff.Wallet.fromGame(game.id, String(m.payload.event || ""), m.payload);   // 게임 기록으로 농장 토큰 얻기(게임별 하루 한도)
        // 자유 서술 글(걱정 풍선 등)은 민감정보일 수 있어, 민감정보 처리와 연구 활용에 모두 동의한 경우에만 기록합니다.
        if (m.payload.event === "worry_text" && !(OnOff.State.researchConsent && OnOff.State.sensitiveConsent)) return;
        OnOff.State.addRecord(game.id, m.payload);
        if (usage) usage.event(String(m.payload.event || ""), m.payload);
        // 서버 행동 기록: 글 내용이 있는 기록(worry_text)은 보내지 않음. 나머지 수치 기록(단계 결과·탭 체류 등)만
        if (m.payload.event !== "worry_text") S.addEvent(game.id, String(m.payload.event || "record"), m.payload, sid);
      } else if (m.type === "event" && m.payload && typeof m.payload === "object") {
        if (OnOff.Wallet) OnOff.Wallet.fromGame(game.id, String(m.payload.type || ""), m.payload.data);
        S.addEvent(game.id, String(m.payload.type || "event"), m.payload.data, sid); if (usage) usage.event(String(m.payload.type || ""), m.payload.data);   // 게임 사건(레벨업·퀘스트·호흡 회기 등)
      } else if (m.type === "exit") {
        opts.onExit();
      }
    };
    window.addEventListener("message", handler);
    return () => {
      // 게임 화면이 사라지기 전에 '닫힘'을 알려 진행 중이던 기록(마율 탭 체류 등)을 마저 보내게 하고, 1.5초 뒤에 듣기를 멈춤
      try { win.dispatchEvent(new Event("pagehide")); } catch (e) { /* 무시 */ }
      endSession("leave"); if (OnOff.Sync) OnOff.Sync.playing(null); OnOff.Bridge._flush = null;
      setTimeout(() => window.removeEventListener("message", handler), 1500);
      if (OnOff.Bridge._reply === reply) OnOff.Bridge._reply = null;
      document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pagehide", onHide);
    };
  }

  /* 로그아웃하기 직전: 열려 있는 게임이 마지막 기록을 보내게 하고 잠깐 기다림 */
  const flush = () => { const f = OnOff.Bridge._flush; if (!f) return Promise.resolve(); f(); return new Promise((r) => setTimeout(r, 150)); };
  return { mount, flush, SPEC };
})();
