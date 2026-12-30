/* 시작·반복 처리·저장·온앤오프 연결. 규칙은 systems.js, 화면은 ui.js, 월드는 world.js */
window.AU = window.AU || {};
(function () {
  const C = AU.CONFIG;
  const embedded = window.parent !== window;
  const main = AU.main = { embedded, galleryOnly: /[?&]space=1(?:&|$)/.test(location.search), resetting: false, running: false, platform: null, post(type, payload) { if (embedded) { try { parent.postMessage({ source: "onoff-game", type, payload }, main.targetOrigin()); } catch (e) { /* 무시 */ } } } };
  /* 보안: 부모 창(같은 출처)에서 온 메시지만 믿고, 보낼 때도 같은 출처로만 보냅니다. file:// 처럼 출처가 "null"이면 어쩔 수 없이 "*" */
  main.targetOrigin = () => (location.origin && location.origin !== "null" ? location.origin : "*");
  main.trusted = (e) => e.source === window.parent && (location.origin === "null" || e.origin === location.origin);
  /* 개발용 주소(?dev=1, F2 개발창)는 내 컴퓨터(localhost)에서만 켜집니다. */
  main.isLocalHost = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  /* 플랫폼이 알려 주는 계정 종류: "demo"(체험, 프롤로그까지만) | "admin"(관리자, 개발 창 사용) | "user" */
  main.role = () => (main.platform && main.platform.role) || "user";
  main.isDemo = () => main.role() === "demo";
  // 휴대폰(터치)은 프롤로그까지만: 체험 계정과 같은 길(본편 대신 안내·다시 보기). 저장은 그대로 되어 PC에서 제1장부터 이어짐
  main.proOnly = () => main.isDemo() || !!AU.TOUCH;
  main.proOnlyNote = () => main.isDemo() ? "체험은 여기까지예요. 가입하면 제1장부터 이어서 할 수 있어요." : "휴대폰에서는 여기까지예요. 제1장부터는 PC에서 같은 계정으로 이어서 할 수 있어요.";
  main.isDev = () => main.isLocalHost() || main.role() === "admin";

  /* ---------- 설정(키 배치 등): 게임 저장과 분리 ---------- */
  main.saveSettings = function () { AU.Store.set(C.save.settingsKey, { v: 1, bindings: AU.Input.bindings, confirmUnload: AU.UI.settings.confirmUnload, reduceFx: !!AU.UI.settings.reduceFx, mute: !!AU.UI.settings.mute, volBgm: AU.UI.settings.volBgm, volSfx: AU.UI.settings.volSfx, volCombat: AU.UI.settings.volCombat }); };
  main.loadSettings = function () {
    const s = AU.Store.get(C.save.settingsKey);
    AU.Input.load(s && s.bindings);
    if (s && typeof s.confirmUnload === "boolean") AU.UI.settings.confirmUnload = s.confirmUnload;
    if (s && typeof s.reduceFx === "boolean") AU.UI.settings.reduceFx = s.reduceFx;
    if (s && typeof s.mute === "boolean") AU.UI.settings.mute = s.mute;
    const vol = (x) => (typeof x === "number" && isFinite(x)) ? Math.max(0, Math.min(1, x)) : 1;
    if (s) { AU.UI.settings.volBgm = vol(s.volBgm); AU.UI.settings.volSfx = vol(s.volSfx); AU.UI.settings.volCombat = vol(s.volCombat); }
  };

  /* ---------- 화면 크기 맞추기: 1280×720 고정 무대를 창 크기에 맞춰 확대·축소 ---------- */
  function fit() {
    const vv = AU.TOUCH && window.visualViewport;   // 휴대폰: 주소창이 생기고 사라질 때도 실제로 보이는 크기에 맞춤
    const st = document.getElementById("stage"), w = vv ? Math.min(vv.width, window.innerWidth) : window.innerWidth, hh = vv ? Math.min(vv.height, window.innerHeight) : window.innerHeight, k = Math.min(w / C.W, hh / C.H);
    st.style.transform = "translate(-50%,-50%) scale(" + k + ")"; main.scale = k;
  }

  /* ---------- 온앤오프 연결: 시작 정보(init)를 받으면 저장 칸 이름을 맞춤 ---------- */
  function handshake() {
    return new Promise((resolve) => {
      if (!embedded) return resolve();
      let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
      window.addEventListener("message", (e) => {
        if (!main.trusted(e)) return; const m = e.data; if (!m || m.source !== "onoff-platform") return;
        if (m.type === "init") { main.platform = m; if (m.saveKey) { AU.Store.ns = "onoff:" + String(m.saveKey).slice(0, 80); if (!(AU.Test && AU.Test.arm())) main.cloudLoad(m.gameData); } fin(); }
      });
      main.post("ready"); setTimeout(fin, AU.Test && AU.Test.pending() ? 8000 : 900);   // 장면 이동 중이면 관리자 확인이 올 때까지 조금 더 기다림
    });
  }
  /* ---------- 11-30 계정 저장: 캐릭터 3칸·설정을 한 묶음으로 플랫폼에 보내 계정(서버)에 저장. 어느 기기에서 로그인해도 이어서 하기 ----------
     게임을 열 때 서버 묶음과 이 기기 기록 중 더 최근 것을 씁니다(같은 계정이 다른 기기에서 더 나중에 저장했으면 서버 것).
     마음 기록(점검 점수·소감·메모)은 민감정보에 동의한 계정만 서버에 남습니다. 빼는 일은 플랫폼(js/store.js)이 하고, 여기서는 어느 쪽을 쓰든 다른 쪽에만 있는 마음 기록을 합쳐 잃지 않게 합니다(private_save.js). */
  const SYNC_KEYS = ["autelia.save", "autelia.save.2", "autelia.save.3", "autelia.active", "autelia.settings", "autelia.introSeen"];
  const PV = window.OnOffPrivate;
  main.cloudLoad = function (gd) {
    const local = Number(AU.Store.get("autelia.syncAt")) || 0;
    if (gd && typeof gd === "object" && gd.keys && typeof gd.keys === "object" && (Number(gd.updatedAt) || 0) > local) {
      const save = AU.Store.onSet; AU.Store.onSet = null;   // 받아 쓰는 동안은 다시 올려 보내지 않음
      for (const k of SYNC_KEYS) if (k in gd.keys) { const v = gd.keys[k]; if (v == null) AU.Store.remove(k); else AU.Store.set(k, PV.SLOTS.includes(k) ? PV.merge(v, AU.Store.get(k)) : v); }
      AU.Store.set("autelia.syncAt", Number(gd.updatedAt)); AU.Store.onSet = save;
    } else if (local) {   // 이 기기 기록이 더 최근이면 서버로 올림
      const save = AU.Store.onSet; AU.Store.onSet = null;
      if (gd && gd.keys && typeof gd.keys === "object") for (const k of PV.SLOTS) { const mine = AU.Store.get(k); if (mine && gd.keys[k]) AU.Store.set(k, PV.merge(mine, gd.keys[k])); }   // 서버에만 남아 있던 마음 기록도 기기에 받아 둠
      AU.Store.onSet = save; setTimeout(() => main.cloudPush(), 2000);
    }
    else if (AU.Store.get("autelia.save")) setTimeout(() => main.cloudPush(), 2000);   // 예전(기기 전용) 저장을 처음으로 계정에 올림
  };
  let pushT = null;
  main.cloudPush = function () {
    if (!embedded || !main.platform || !main.platform.saveKey || main.isDemo()) return;
    const keys = {}; for (const k of SYNC_KEYS) { const v = AU.Store.get(k); keys[k] = v == null ? null : v; }
    const at = Date.now(); AU.Store.set("autelia.syncAt", at);
    main.post("data", { keys, updatedAt: at });
  };
  AU.Store.onSet = (key) => { if (!SYNC_KEYS.includes(key) || !embedded) return; clearTimeout(pushT); pushT = setTimeout(main.cloudPush, 1500); };
  window.addEventListener("pagehide", () => { if (pushT) { clearTimeout(pushT); main.cloudPush(); } });   // 닫기 직전 남은 저장을 보냄
  /* 적은 글이 어디에 저장되는지 알려 주는 문장. 민감정보 처리에 동의한 가입 계정만 서버에도 저장됨 */
  main.keepsMind = () => !!(embedded && main.platform && main.platform.saveKey && !main.isDemo() && main.platform.consents && main.platform.consents.sensitive);
  main.noteWhere = () => (main.keepsMind() ? "적은 글은 내 계정에도 저장돼, 다른 기기에서도 볼 수 있어요." : "적은 글은 이 기기에만 저장돼요.");
  main.reportProgress = function () {
    if (!embedded || !AU.G.S) return;
    const S = AU.G.S; if (AU.Prologue && AU.Prologue.on) { main.post("progress", { label: "프롤로그", percent: 0 }); return; }
    main.post("progress", { label: AU.jobName(S) + " Lv." + S.level, percent: Math.min(100, Math.round(S.level / 10 * 100)) });
  };

  /* ---------- 캐릭터 슬롯(3칸): 1번 칸은 예전 저장 키를 그대로 씀 ---------- */
  main.SLOTS = [1, 2, 3];
  main.slotKey = (n) => n === 1 ? "autelia.save" : "autelia.save." + n;
  main.activeSlot = () => { const v = AU.Store.get("autelia.active"); return main.SLOTS.includes(v) ? v : 1; };
  main.setSlot = (n) => { AU.Store.set("autelia.active", n); location.reload(); };
  main.slotInfo = (n) => {
    const raw = AU.Store.get(main.slotKey(n)); if (!raw || typeof raw !== "object") return null;
    let job = "견습 모험가"; try { job = AU.JOBS[(raw.job || "apprentice")].name; } catch (e) {}
    const pro = raw.prologue && raw.prologue.state !== "COMPLETED" && !raw.prologue.legacy;
    return { name: (raw.profile && raw.profile.name) || "이름 없음", gender: raw.profile && raw.profile.gender, level: raw.level || 1, job, look: raw.profile && raw.profile.look,  pro, savedAt: raw.savedAt };
  };
  main.paintSlot = async function (cv, info) { // 설정한 성별·머리·조끼·바지 색으로 초상화를 그려 넣음(그림이 읽히는 동안 잠깐 기다림)
    const key = info.gender === "f" ? "pt_player_female" : "pt_player_male";
    AU.Img.need(key); for (let i = 0; i < 300 && !AU.Img.settled(key); i++) await new Promise((r) => setTimeout(r, 100));
    let src = null; try { src = await AU.Tint.paint(key, info.look || {}); } catch (e) { /* 아래에서 원본으로 */ }
    if (!src) src = AU.Img.get(key); if (!src) return;
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, sz = Math.min(w, h), x = cv.getContext("2d");
    x.drawImage(src, (w - sz) / 2, 0, sz, sz, 0, 0, cv.width, cv.height);
  };
  main.exitGame = function () {
    AU.G.save("exit");
    if (embedded) { AU.main.post("exit"); return; }
    main.running = false; main.resetting = true;
    if (main.galleryOnly) { location.replace("index.html"); return; }
    location.reload();
  };
  main.resetAll = function () {
    main.resetting = true; AU.Store.remove(C.save.key); location.reload();
  };

  /* ---------- 시작 ---------- */
  async function boot() {
    fit(); window.addEventListener("resize", fit);
    if (AU.TOUCH) { if (window.visualViewport) visualViewport.addEventListener("resize", fit); window.addEventListener("orientationchange", () => setTimeout(fit, 300)); setTimeout(fit, 500); }
    AU.Img.load();   // 이름표만 만듦. 그림은 place_art.js가 장소별로 받음
    await handshake();
    if (AU.Test) AU.Test.arm();   // 관리자용 장면 이동(test_mode.js): 관리자이고 이동표가 있을 때만 시험 모드
    AU.UI.devVisible = (main.isLocalHost() && /[?&]dev=1/.test(location.search)) || main.role() === "admin";   // 관리자 계정은 개발 버튼이 보임(체험·일반 계정은 숨김)
    main.slot = main.activeSlot(); C.save.key = main.slotKey(main.slot);
    const saved = AU.G.load(), state = saved || AU.newState();
    AU.G.init(state);
    if (!AU.MAPS[state.map]) { state.map = "porto"; state.x = AU.MAPS.porto.start; }
    AU.UI.root = document.getElementById("ui"); AU.UI.init(); main.loadSettings();
    AU.Prologue.normalize(); AU.World.init(); AU.World.blockedFn = () => AU.UI.anyOpen(); AU.Prologue.init();
    AU.G.S.hp = Math.min(AU.G.S.hp, AU.G.d().maxHp); if (AU.G.S.hp <= 0) AU.G.S.hp = AU.G.d().maxHp;

    AU.Input.attach();
    AU.Input.handlers.push((id) => { if (!main.running) return; if (AU.UI.onAction(id)) return; AU.World.onAction(id); });
    AU.Input.rawHandlers.push((e) => {
      if ((e.code === "Enter" || e.code === "NumpadEnter") && !e.repeat && main.running && AU.UI.onEnterKey && AU.UI.onEnterKey()) return true;   // 퀘스트 수락창: Enter로 수락
      if (e.code === "F2" && main.running && main.isDev()) { AU.UI.devVisible = true; AU.UI.toggleWin("dev"); return true; }
      return false;
    });

    AU.Profile.apply();
    if (AU.Test && AU.Test.on) AU.Test.start(); else buildTitle(!!saved);
    if (main.galleryOnly) {
      // 게임 루프를 시작하지 않은 상태에서 동일한 저장 슬롯의 갤러리만 엽니다.
      document.getElementById("title").classList.add("hidden");
      AU.UI.open("gallery");
    }
    main.saveTimer = setInterval(() => { if (main.running) AU.G.save("autosave"); }, C.save.autosaveSec * 1000);
    const flush = () => { if (main.running && !main.resetting) AU.G.save("autosave"); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { flush(); AU.Input.held.clear(); } });
    window.addEventListener("beforeunload", (e) => { flush(); if (main.running && !main.resetting && AU.UI.settings.confirmUnload && !embedded) { e.preventDefault(); e.returnValue = ""; } });
    AU.Ev.on("levelup", main.reportProgress); AU.Ev.on("jobchange", main.reportProgress);
    AU.Ev.on("saved", (d) => { if (d.reason !== "autosave") main.reportProgress(); });
    window.addEventListener("message", (e) => { if (!main.trusted(e)) return; const m = e.data; if (m && m.source === "onoff-platform" && m.type === "pause") AU.Input.held.clear(); });

    // 누락 이미지 경고: 멈추지 않고 대체 그래픽으로 표시
    setTimeout(() => { if (AU.Img.missing.size) AU.UI.toast("이미지 " + AU.Img.missing.size + "개를 불러오지 못해 대체 그래픽으로 표시 중입니다.", "warn"); }, 2500);
    requestAnimationFrame(loop);
    document.getElementById("boot").style.display = "none";
  }

  function buildTitle(hasSave) {
    const S = AU.G.S, t = document.getElementById("title"); t.innerHTML = "";
    const P = AU.Prologue, inPro = P.inProgress();
    const start = () => { if (P.isDone()) t.classList.add("hidden"); AU.Place.whenReady(begin); }, begin = () => { t.classList.add("hidden"); main.running = true; window.focus(); if (P.onGameStart()) { main.reportProgress(); return; } AU.G.catchUpLevels(); AU.UI.mapBanner(AU.MAPS[AU.World.mapId].name); AU.G.save("start"); try { if (AU.G.S.flags.missionsUnlocked) AU.UI.missionNotice(); } catch (e) {} setTimeout(() => { try { AU.UI.stealthGuide(); } catch (e) {} }, 900); main.reportProgress(); };   // 잠입 구역에서 이어하면 처음 한 번 규칙 안내
    const b1 = document.createElement("button"); b1.type = "button"; b1.className = "btn primary big"; b1.id = "btn-start";
    b1.textContent = inPro ? P.titleLabel() : "이어하기 (" + AU.jobName(S) + " Lv." + S.level + " · " + AU.MAPS[S.map].name.replace(" (임시 명칭)", "") + ")";
    // 신규 시작(프롤로그 전, 캐릭터 설정이 없음)이면 먼저 캐릭터 설정 화면을 거침
    const needSetup = !AU.Profile.isSet() && S.prologue.state === "NOT_STARTED";
    const openSetup = (mode, onDone) => AU.Profile.openSetup(t, { mode, initial: AU.Profile.get(), onBack: () => buildTitle(hasSave), onDone });
    b1.onclick = needSetup ? () => openSetup("new", (name, gender, look, line) => { AU.Profile.set(name, gender, look, line); AU.G.save("profile"); start(); }) : start;
    // 체험 계정: 프롤로그를 마쳤으면 본편 대신 프롤로그 다시 보기만
    if (main.proOnly() && !inPro && P.isDone()) { b1.textContent = main.isDemo() ? "체험은 프롤로그까지예요 · 다시 보기" : "프롤로그 다시 보기 (휴대폰)"; b1.onclick = () => { t.classList.add("hidden"); main.running = true; window.focus(); P.startReplay(); }; }
    const box = document.createElement("div"); box.className = "panel titlebox";
    box.innerHTML = '<div class="tlogo">아우텔리아</div><div class="tsub">Autelia</div>';
    box.append(b1);
    if (hasSave && !inPro && !(main.proOnly() && P.isDone())) { const bp = document.createElement("button"); bp.type = "button"; bp.className = "btn"; bp.id = "btn-replay"; bp.textContent = "프롤로그 다시 보기"; bp.onclick = () => { t.classList.add("hidden"); main.running = true; window.focus(); P.startReplay(); }; box.append(bp); }
    if (hasSave) { const bc = document.createElement("button"); bc.type = "button"; bc.className = "btn"; bc.id = "btn-profile"; bc.textContent = "캐릭터 설정 (" + AU.Profile.name() + ")"; bc.onclick = () => openSetup("edit", (name, gender, look) => { AU.Profile.set(name, gender, look); AU.G.save("profile"); buildTitle(hasSave); }); box.append(bc); }
    const strip = document.createElement("div"); strip.className = "slotstrip";
    for (const n of main.SLOTS) {
      const info = main.slotInfo(n), card = document.createElement("div"); card.className = "slotcard" + (n === main.slot ? " on" : "") + (info ? "" : " empty"); card.dataset.slot = n;
      const open = () => { if (n !== main.slot) main.setSlot(n); };
      if (info) {
        const when = info.savedAt ? new Date(info.savedAt).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) + " 저장" : "";
        card.innerHTML = '<canvas class="sport" width="112" height="112"></canvas><b></b><span></span><em></em>'; card.children[1].textContent = info.name; card.children[2].textContent = info.pro ? "프롤로그 진행 중" : info.job + " Lv." + info.level; card.children[3].textContent = when;
        main.paintSlot(card.children[0], info);
        const del = document.createElement("button"); del.type = "button"; del.className = "sdel"; del.textContent = "삭제"; del.title = "이 캐릭터 삭제";
        del.onclick = (e) => { e.stopPropagation(); AU.UI.confirm("캐릭터 '" + info.name + "'의 기록을 삭제할까요? 되돌릴 수 없습니다.", "삭제", () => { AU.Store.remove(main.slotKey(n)); if (main.activeSlot() === n) { const left = main.SLOTS.find((k) => k !== n && AU.Store.get(main.slotKey(k))); if (left) AU.Store.set("autelia.active", left); } location.reload(); /* 12-11 지운 칸이 선택돼 있었으면 남은 캐릭터로 */ }); }; card.append(del);
      } else { card.innerHTML = '<b>＋ 새 캐릭터</b><span>비어 있는 칸</span>'; }
      card.onclick = open; strip.append(card);
    }
    box.insertBefore(strip, b1);
    const bt = AU.Test && AU.Test.opener("btn"); if (bt) box.append(bt);   // 관리자에게만
    t.append(box); t.classList.remove("hidden");
    if (inPro && !main.galleryOnly) AU.Place.sceneSoon(Math.max(0, P.ORDER.indexOf(S.prologue.state)));   // 프롤로그 앞: 첫 장면의 그림을 미리
    b1.focus();
  }

  let last = 0; const titleEl = document.getElementById("title"), titleUp = () => !main.running && !titleEl.classList.contains("hidden");
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts;
    try {
      AU.Place.tick();
      if (main.running) { const paused = AU.UI.anyOpen(); AU.Prologue.update(dt, paused); if (!paused) AU.World.update(dt); else if (AU.Prologue.on) AU.World.updateCam(dt); }
      if (AU.Bgm) AU.Bgm.tick(dt);
      const ctx = document.getElementById("cv").getContext("2d");
      ctx.clearRect(0, 0, C.W, C.H);
      if (!(AU.Test && AU.Test.on && !main.running)) { if (!AU.Place.busy && !AU.Place.waiting && !titleUp()) AU.World.draw(ctx); AU.UI.updateHud(); }   // 제목 화면·로딩 화면·가림막 뒤에서는 그리지 않음(반쯤 온 그림이나 필요 없는 그림을 찾지 않게)
    } catch (err) { console.error("[아우텔리아] 오류(게임은 계속 실행):", err); AU.main.lastError = String(err && err.stack || err); }
    requestAnimationFrame(loop);
  }
  window.addEventListener("DOMContentLoaded", boot);
})();
