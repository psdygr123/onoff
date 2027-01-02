/* 시제품용 상태 저장소.
   - OnOff.Cloud.enabled 가 false(서버 연결 없음)이면: 모든 데이터는 이 탭의 메모리에만 있고, 새로고침하면 사라집니다. 서버로 전송하지 않으며 브라우저 저장소에도 쓰지 않습니다.
   - OnOff.Cloud.enabled 가 true 이면: 가입·로그인·프로필·게임 진행·동의 기록을 서버(Firebase)에 저장하고, 이 객체는 화면용 복사본으로 씁니다. 체험 계정은 서버에 쓰지 않습니다.
   - register/login 은 서버 연결 시 Promise 를 돌려줍니다(호출하는 쪽은 await 로 받습니다).
   - 게임별 저장 데이터는 saves[사용자 id][게임 id]로 분리되어 서로 섞이지 않습니다. */
window.OnOff = window.OnOff || {};
OnOff.State = (function () {
  const s = { user: null, accounts: [], saves: {}, pending: null, records: {}, gameData: {} };
  const gdTimers = {};
  // 계정(서버)에 들어간 것이 확인된 게임 기록. "계정:게임" → 그 기록
  const onServer = {}, held = {}, unsent = {}, loads = {};   // held: 계정에 다른 기록이 있어 올리기를 멈춘 게임(열 때 정리되면 풀림) · loads: 로그인으로 계정 기록이 바뀌어 들어온 횟수
  /* 이 기기(브라우저 저장소)에 남은 계정별 기록을 지웁니다: 미니게임 기록("...@<계정>:<게임>")과 안내 확인 표시
     - 로그아웃: 공용 기기 보호를 위해 지우되, 계정에 올라간 것이 확인되지 않은 기록은 남깁니다(지우면 되돌릴 곳이 없음. 다시 로그인하면 올라감).
     - full=true(탈퇴)면 모두 지웁니다: 아우텔리아의 기기 저장("<게임 키>:onoff:<계정>:autelia"), 보관한 기록, 맞춤 표시까지.
     아우텔리아는 로그아웃 때 예전부터 남깁니다. */
  function clearDeviceData(userId, full) {
    try {
      const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      keys.forEach((k) => {
        if (!k) return; const at = k.indexOf("@" + userId + ":");
        if (at > -1) { if (!full && notSent(userId, k.slice(at + userId.length + 2), localStorage.getItem(k))) return; localStorage.removeItem(k); }
        else if (k.indexOf("onoff-ack:" + userId + ":") === 0 || (full && (k.indexOf(":onoff:" + userId + ":") > -1 || k.indexOf("onoff-sync:" + userId + ":") === 0 || k.indexOf("onoff-backup:" + userId + ":") === 0))) localStorage.removeItem(k);
      });
    } catch (e) { /* 저장소를 못 쓰면 지울 것도 없음 */ }
  }
  /* 기기의 기록(글자)이 아직 계정에 올라가지 않았는지. 체험 계정과 서버가 없는 시제품은 늘 false(예전처럼 지움) */
  function notSent(userId, gameId, raw) {
    if (!cloud() || (s.user && s.user.id === userId && s.user.demo)) return false;
    let v = null; try { v = JSON.parse(raw); } catch (e) { return false; }
    if (!v || typeof v !== "object") return false;
    const sent = onServer[userId + ":" + gameId];
    if (OnOff.Sync && OnOff.Sync.has(gameId)) return OnOff.Sync.notSent(userId, gameId, v, sent);
    return !(sent && (Number(sent.updatedAt) || 0) >= (Number(v.updatedAt) || 0));
  }
  /* 탈퇴할 때 이 기기의 활동 인증 사진(IndexedDB)도 지웁니다. 사진에는 계정 표시가 없어 그 계정의 저장 기록에 적힌 사진 번호로 찾고,
     이 기기에 다른 계정의 기록이 없으면 남은 사진도 모두 지웁니다(지운 활동의 사진처럼 어디에도 적히지 않은 것). mission_evidence.js 의 db() 와 같은 이름·모양이어야 합니다. */
  function clearPhotos(userId, saves) {
    try {
      let mine = JSON.stringify(saves || {}), others = false;
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf(":onoff:" + userId + ":") > -1) mine += localStorage.getItem(k); else if (k.indexOf(":onoff:") > -1) others = true; }
      const q = indexedDB.open("autelia-private-activity-photos", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("photos");
      q.onsuccess = () => {
        const db = q.result, tx = db.transaction("photos", "readwrite"), st = tx.objectStore("photos"), ks = st.getAllKeys();
        ks.onsuccess = () => ks.result.forEach((id) => { if (!others || mine.indexOf(String(id)) > -1) st.delete(id); });
        tx.oncomplete = tx.onabort = () => db.close();
      };
    } catch (e) { /* 사진 저장소를 못 쓰면 지울 것도 없음 */ }
  }
  /* 로그인하거나 다시 열었을 때 계정에서 읽어 온 게임 기록을 받음 */
  function takeGameData(user, gameData) {
    const id = user.id, was = {}, mine = (k) => k.indexOf(id + ":") === 0; s.gameData[id] = gameData || {};
    Object.keys(onServer).filter(mine).forEach((k) => { was[k] = JSON.stringify(onServer[k]); delete onServer[k]; });
    Object.keys(s.gameData[id]).forEach((g) => { onServer[id + ":" + g] = s.gameData[id][g]; });
    // 그사이 계정의 기록이 바뀌었으면, 그 전부터 열려 있던 게임 창은 낡은 기록으로 하고 있는 것(js/bridge.js가 이 숫자를 보고 올리지 않음)
    new Set(Object.keys(was).concat(Object.keys(onServer).filter(mine))).forEach((k) => { if (was[k] !== JSON.stringify(onServer[k])) loads[k] = (loads[k] || 0) + 1; });
    if (OnOff.Sync) setTimeout(() => OnOff.Sync.sweep(id), 0);
  }
  // 아직 서버로 보내지 않은(2초 대기 중) 미니게임 기록을 바로 보냅니다(로그아웃 직전)
  function flushGameData(userId) {
    const c = cloud(), jobs = [];
    Object.keys(gdTimers).forEach((key) => {
      if (key.indexOf(userId + ":") !== 0 || !gdTimers[key]) return;
      clearTimeout(gdTimers[key]); gdTimers[key] = null;
      if (c) jobs.push(sendGameData(userId, key.slice(userId.length + 1)));
    });
    return Promise.all(jobs);
  }
  /* 게임 기록 한 벌을 계정에 저장. 들어간 것이 확인되면 적어 두고, 다른 기기가 먼저 저장했으면 덮지 않고 멈춤 */
  function sendGameData(uid, gameId) {
    const c = cloud(), key = uid + ":" + gameId, data = s.gameData[uid] && s.gameData[uid][gameId];
    if (!c || !data || held[key]) return Promise.resolve(false);
    return c.setGameData(uid, gameId, data).then(() => { delete unsent[key]; onServer[key] = data; if (OnOff.Sync) OnOff.Sync.landed(uid, gameId, data); return true; }, (e) => {
      console.warn("게임 기록 서버 저장 실패", e);
      if (!e || e.code !== "save-conflict") { unsent[key] = true; return false; }   // 연결 문제: 다시 연결되면 보냄
      if (!s.gameData[uid]) return false;
      s.gameData[uid][gameId] = onServer[key] = e.latest;   // 계정의 기록이 기준
      if (gameId === "wallet") { c.acceptGameData(uid, gameId, e.hash); emit(); return false; }   // 지갑은 기기에 따로 두지 않으므로 계정 것을 그대로 받음
      held[key] = e.hash;   // 게임을 다시 열 때까지 이 게임은 더 올리지 않음(하던 기록은 기기에 그대로 있음)
      if (OnOff.UI && OnOff.UI.toast && s.user && s.user.id === uid) OnOff.UI.toast("다른 곳에서 저장한 기록이 있어 덮지 않았어요. 지금 하던 기록은 이 기기에 있으니, 게임을 다시 열어 주세요.");
      return false;
    });
  }
  /* ---------- 게임 행동 기록(회기·시도·사건) ----------
     연구 활용에 동의한 가입 계정만 서버(users/{uid}/events)에 보냅니다. 체험 계정·미동의 계정은 아무것도 남기지 않습니다.
     네트워크가 끊기거나 창을 닫아도 잃지 않도록 이 기기에 잠시 모았다가 15초마다·화면을 옮길 때 묶어서 보내고, 보낸 것은 지웁니다.
     값은 숫자·참거짓·짧은 글(80자)만, 항목 40개까지. 자유 서술 글(text)은 담지 않습니다. */
  const EVQ = (id) => "onoff-evq:" + id;
  const readQ = (id) => { try { const v = JSON.parse(localStorage.getItem(EVQ(id)) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const writeQ = (id, q) => { try { if (q.length) localStorage.setItem(EVQ(id), JSON.stringify(q)); else localStorage.removeItem(EVQ(id)); } catch (e) { /* 저장소가 가득 차면 이번 기록은 버림 */ } };
  const cleanData = (d) => {
    const o = {}; let n = 0; if (!d || typeof d !== "object") return o;
    for (const k of Object.keys(d)) {
      if (n >= 40) break; const v = d[k];
      if (!/^[A-Za-z0-9_]{1,30}$/.test(k) || k === "text" || k === "event") continue;
      if (typeof v === "number" && isFinite(v)) o[k] = Math.round(v * 1000) / 1000;
      else if (typeof v === "boolean") o[k] = v;
      else if (typeof v === "string" && v !== "") o[k] = v.slice(0, 80);
      else continue;
      n++;
    }
    return o;
  };
  // 이야기 속 선택과 활동 평점은 민감정보 처리에도 동의한 계정만 연구 자료로 보냄. 빼는 규칙(private_save.js)을 읽지 못했으면 아우텔리아 사건은 보내지 않음
  const stale = (item) => !!(OnOff.Reconsent && OnOff.Reconsent.stale(item, s.user));   // 바뀐 동의 문구에 아직 답하지 않음(js/reconsent.js)
  const mindOk = (userId) => !!(s.user && s.user.id === userId && s.user.consents && s.user.consents.sensitive) && !stale("sensitive");
  // 걱정 글의 평균 길이(text_len_mean)는 직접 적은 글에서 나온 값이라 누구 것도 연구 자료로 보내지 않음(마이페이지에서 내려받는 CSV에는 남음)
  const noLen = (e) => { if (e && e.data) delete e.data.text_len_mean; return e; };
  const evAllowed = (userId, e) => (noLen(e), mindOk(userId) ? e : window.OnOffPrivate ? OnOffPrivate.event(e) : e && e.game === "autelia" ? null : e);
  let evTimer = null, evBusy = false;
  function flushEvents(userId, list) {
    const c = cloud(); if (!c || !userId || evBusy || stale("research")) return Promise.resolve();
    // 모아 둔 뒤에 동의를 철회했거나 예전 코드가 모아 둔 것도 있어, 보내기 직전에 한 번 더 뺌
    const all = list || readQ(userId), q = all.map((e) => evAllowed(userId, e)).filter(Boolean);
    if (!list && q.length !== all.length) writeQ(userId, q);
    if (!q.length) return Promise.resolve();
    evBusy = true; const chunk = q.slice(0, 100);
    return c.addEvents(userId, chunk).then((done) => {
      if (!list) { const set = new Set(done); writeQ(userId, readQ(userId).filter((e) => !set.has(e.id))); }
      if (!list && q.length > 100) setTimeout(() => flushEvents(userId), 500);
    }).catch((e) => console.warn("행동 기록 서버 저장 실패(다음에 다시 보냄)", e)).finally(() => { evBusy = false; });
  }
  /* 연구 활용을 철회하면 그 동의로 모은 게임 행동 기록을, 민감정보 처리를 철회하면 그 가운데 평점과 이야기 속 선택을 지움(새 처리방침 시행 뒤). 끊기면 이 기기에 시각을 남겨 두었다가 다음에 접속할 때 마저 지움 */
  const EVX = (id, mind) => (mind ? "onoff-evdel-mind:" : "onoff-evdel:") + id;
  const eraseAt = (id, mind) => { try { return +localStorage.getItem(EVX(id, mind)) || 0; } catch (e) { return 0; } };
  function eraseEvents(userId, before, mind) {
    const c = cloud(); if (!c || !before) return Promise.resolve(true);
    try { localStorage.setItem(EVX(userId, mind), String(before)); } catch (e) { /* 표시를 못 남겨도 지금은 지움 */ }
    return (mind ? c.eraseMindEvents(userId, before) : c.eraseEvents(userId, before)).then(() => { try { localStorage.removeItem(EVX(userId, mind)); } catch (e) { /* 무시 */ } return true; }, (e) => { console.warn("게임 행동 기록을 모두 지우지 못했습니다(다음에 다시 지움)", e); return false; });
  }
  const subs = [];
  const emit = () => subs.forEach((f) => f());
  const uid = () => "u" + Math.random().toString(36).slice(2, 10);
  const today = () => new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const pub = (a) => { const { password, ...rest } = a; return rest; };
  const cloud = () => (OnOff.Cloud && OnOff.Cloud.enabled ? OnOff.Cloud : null);
  const warn = (e) => { console.warn("서버 저장 실패", e); if (OnOff.UI && OnOff.UI.toast) OnOff.UI.toast("서버에 저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); };
  const authError = (e) => {
    const c = e && e.code || "";
    if (c === "auth/email-already-in-use") return "email-taken";
    if (c === "onoff/id-taken") return "id-taken";
    if (c === "onoff/id-off") return "id-off";
    if (/^onoff\/join-/.test(c)) return c.slice(6);   // 새 가입(js/join.js)
    if (c === "auth/expired-action-code" || c === "auth/invalid-action-code") return "bad-link";
    if (c === "auth/invalid-credential" || c === "auth/wrong-password" || c === "auth/user-not-found" || c === "auth/invalid-login-credentials") return "mismatch";
    if (c === "auth/too-many-requests") return "too-many";
    if (c === "auth/network-request-failed") return "network";
    if (c === "auth/weak-password" || c === "auth/password-does-not-meet-requirements") return "weak";
    return "server";
  };

  return {
    get user() { return s.user; },
    get pending() { return s.pending; },
    set pending(v) { s.pending = v; },
    onChange(f) { subs.push(f); },

    get cloud() { return !!cloud(); },
    /* 서버 연결 시 로그인 상태가 바뀔 때(새로고침 후 복원 포함) 불립니다. */
    _fromCloud(user, saves, gameData) { s.user = user; if (user) { s.saves[user.id] = saves || {}; takeGameData(user, gameData); setTimeout(() => { [false, true].forEach((m) => { if (eraseAt(user.id, m)) eraseEvents(user.id, eraseAt(user.id, m), m); }); flushEvents(user.id); }, 3000); } emit(); },   // 지난번에 못 보낸 기록이 있으면 보냄

    /* 서버가 아이디를 받을 준비가 됐는지(firestore.rules 게시 여부). 연결이 안 되면 준비된 것으로 보고 가입할 때 다시 확인 */
    idReady() { const c = cloud(); return c ? c.idReady() : Promise.resolve(true); },
    /* 아이디 중복 확인. 서버에 묻지 못하면(연결 문제 등) false로 두고, 가입할 때 서버가 다시 막습니다. */
    idTaken(id) { const c = cloud(); return c ? c.idTaken(id).catch((e) => { console.warn(e); return false; }) : Promise.resolve(s.accounts.some((a) => a.loginId === id)); },
    emailTaken(email) { return s.accounts.some((a) => a.email.toLowerCase() === email.toLowerCase()); },

    register(profile, password) {
      const c = cloud();
      if (c) {
        return c.register(profile, password).then((r) => { s.user = r.user; s.saves[r.user.id] = r.saves; s.gameData[r.user.id] = r.gameData || {}; emit(); return { ok: true }; })
          .catch((e) => { console.warn(e); return { ok: false, error: authError(e) }; });
      }
      if (profile.loginId && s.accounts.some((a) => a.loginId === profile.loginId)) return { ok: false, error: "id-taken" };
      if (this.emailTaken(profile.email)) return { ok: false, error: "email-taken" };
      const acc = { gender: "", goals: [], goalsFree: "", ...profile, name: profile.loginId || profile.name, id: uid(), password, demo: false, joined: today() };
      s.accounts.push(acc);
      s.user = pub(acc);
      emit();
      return { ok: true };
    },

    login(idOrEmail, password) {
      const c = cloud();
      if (c) {
        return c.login(idOrEmail, password).then((r) => { s.user = r.user; s.saves[r.user.id] = r.saves; takeGameData(r.user, r.gameData); emit(); return { ok: true }; })
          .catch((e) => { console.warn(e); return { ok: false, error: authError(e) }; });
      }
      const key = idOrEmail.toLowerCase(), acc = s.accounts.find((a) => a.email.toLowerCase() === key || a.loginId === key);
      if (!acc || acc.password !== password) return { ok: false, error: "mismatch" };
      s.user = pub(acc);
      emit();
      return { ok: true };
    },

    demoLogin() {
      const id = "demo";
      s.user = {
        id, demo: true, email: "체험 계정 (실제 이메일 없음)", name: "체험 이용자", gender: "", adult: true,
        goals: ["happiness", "growth"], goalsFree: "", joined: today(),
        consents: { terms: today(), privacy: today(), research: today(), sensitive: today(), profile: today() }
      };
      s.saves[id] = s.saves[id] || {};   // 체험 계정도 처음에는 저장 기록이 없습니다(가짜 "이어하기" 방지)
      emit();
    },

    logout() {
      const wasDemo = s.user && s.user.demo, id = s.user && s.user.id;
      const evLeft = id && !wasDemo ? readQ(id) : [];   // 아직 못 보낸 행동 기록은 지우기 전에 꺼내 두었다가 보냄
      if (id) { clearDeviceData(id); writeQ(id, []); }   // 공용 기기 보호: 계정에 올라간 것이 확인된 미니게임 기록을 기기에서 지움(다시 로그인하면 돌아옴)
      const pending = id && !wasDemo ? Promise.all([flushGameData(id).then(() => clearDeviceData(id)), evLeft.length ? flushEvents(id, evLeft.slice(0, 100)) : null]) : Promise.resolve();   // 방금 마저 올린 것도 지움
      s.user = null; s.pending = null; emit();
      const c = cloud(); if (c && !wasDemo) pending.then(() => c.logout()).catch(warn);
    },
    /* 선택 동의(연구 활용 research · 민감정보 sensitive) 철회·다시 동의. 서버 연결 시 서버에도 기록합니다. */
    setConsent(item, granted) {
      if (!s.user || (item !== "research" && item !== "sensitive")) return Promise.resolve({ ok: false });
      const apply = (v) => { s.user = { ...s.user, consents: { ...(s.user.consents || {}), [item]: v } }; emit(); return { ok: true }; };
      const c = cloud();
      if (!c || s.user.demo) return Promise.resolve(apply(granted ? today() : ""));
      const uid = s.user.id;
      return c.setConsent(uid, item, granted).then(async (v) => {
        let r = apply(v);
        if (item === "research" && !granted && OnOff.Usage && OnOff.Usage.active()) { writeQ(uid, []); return eraseEvents(uid, Date.now()).then((ok) => (ok ? { ok: true, erased: true } : { ok: true, eraseFailed: true })); }
        const au = item === "sensitive" && !granted && s.gameData[uid] && s.gameData[uid].autelia;
        const noMind = item === "sensitive" ? !granted : granted && !s.user.consents.sensitive;   // 연구에만 동의한 분: 예전에 연구 동의만으로 모은 평점과 선택도 지움
        if (noMind && OnOff.Usage && OnOff.Usage.active() && !(await eraseEvents(uid, Date.now(), true))) r = { ok: true, eraseFailed: true };
        if (!au) return r;
        if (!window.OnOffPrivate) return { ok: true, eraseFailed: true };   // 빼는 규칙을 읽지 못했으면 아무것도 보내지 않고, 지웠다고 말하지도 않음(다음에 게임을 저장할 때 지움)
        this.setGameData("autelia", au);   // 철회하면 서버에 있던 마음 기록을 바로 지움(위 규칙으로 빼고 다시 저장). 게임에서 적은 기기의 기록은 그대로
        clearTimeout(gdTimers[uid + ":autelia"]); gdTimers[uid + ":autelia"] = null;
        // 그사이 다른 기기가 저장했으면 그 기록은 덮지 않고, 거기서 마음 기록만 뺌
        return c.setGameData(uid, "autelia", s.gameData[uid].autelia).catch((e) => { if (!e || e.code !== "save-conflict") throw e; s.gameData[uid].autelia = OnOffPrivate.strip(e.latest); c.acceptGameData(uid, "autelia", e.hash); return c.setGameData(uid, "autelia", s.gameData[uid].autelia); })
          .then(() => r, (e) => { console.warn(e); return { ok: true, eraseFailed: true }; });
      }).catch((e) => { console.warn(e); return { ok: false }; });
    },
    /* 게임 개선용 이용 기록 끄기(consents.usage = 끈 날짜, 비어 있으면 켜짐) */
    setUsageOff(off) {
      const c = cloud(); if (!c || !s.user || s.user.demo) return Promise.resolve({ ok: false });
      return c.setUsageOff(s.user.id, off).then((v) => { s.user = { ...s.user, consents: { ...(s.user.consents || {}), usage: v } }; emit(); return { ok: true }; }).catch((e) => { console.warn(e); return { ok: false, denied: !!e && e.code === "permission-denied" }; });
    },
    /* 성별·이용 목표(선택 동의 profile). info가 없으면 적어 둔 내용 그대로. 동의하지 않거나 모두 비우면 내용과 동의를 함께 지움 */
    setProfileInfo(info, granted) {
      const u = s.user; if (!u) return Promise.resolve({ ok: false });
      const RC = OnOff.Reconsent, pick = (x) => ({ gender: x.gender || "", goals: x.goals || [], goalsFree: x.goalsFree || "" });
      let next = pick(granted ? info || u : {}); granted = !!granted && RC.filled(next); if (!granted) next = pick({});
      if ((u.consents || {}).basic) next.gender = u.gender;   // 기본정보로 받은 성별은 이 동의와 따로 둠(철회하면 추천에 쓰지 않을 뿐)
      const since = granted ? RC.profileDate(u) : "";
      const apply = (v) => { s.user = { ...s.user, ...next, consents: { ...(s.user.consents || {}), ...(v === undefined ? {} : { profile: v }) } }; const acc = s.accounts.find((a) => a.id === u.id); if (acc) Object.assign(acc, next, { consents: s.user.consents }); emit(); return { ok: true, granted }; };
      const c = cloud();
      if (!c || u.demo) return Promise.resolve(apply(granted ? since || today() : ""));
      return c.setProfileInfo(u.id, next, granted, since, !granted || !RC.legacy(u)).then(apply).catch((e) => { console.warn(e); return { ok: false }; });
    },
    setResearchConsent(granted) { return this.setConsent("research", granted); },
    get researchConsent() { return !!(s.user && s.user.consents && s.user.consents.research); },
    get sensitiveConsent() { return !!(s.user && s.user.consents && s.user.consents.sensitive); },
    /* 계정 탈퇴: 서버 기록과 로그인 계정을 지우고, 이 기기에 남은 기록과 화면의 기록도 지웁니다. */
    deleteAccount(password) {
      if (!s.user) return Promise.resolve({ ok: false });
      const u = s.user, c = cloud();
      const stopTimers = () => Object.keys(gdTimers).forEach((k) => { if (k.indexOf(u.id + ":") === 0) { clearTimeout(gdTimers[k]); gdTimers[k] = null; } });   // 지운 뒤 다시 저장되지 않게
      const wipe = () => { stopTimers(); clearPhotos(u.id, s.saves[u.id]); clearDeviceData(u.id, true); delete s.saves[u.id]; delete s.records[u.id]; delete s.gameData[u.id]; s.accounts = s.accounts.filter((a) => a.id !== u.id); s.user = null; s.pending = null; emit(); return { ok: true }; };
      if (!c || u.demo) return Promise.resolve(wipe());
      stopTimers();
      // 비밀번호를 먼저 확인한 뒤에 지움(틀리면 아무것도 지우지 않음). 이용 기록은 계정 번호가 없어, 이 기기가 아는 문서 이름으로 계정보다 먼저 지움
      const check = password === undefined ? Promise.resolve() : c.checkPassword(password);
      return check.then(() => (OnOff.Usage ? OnOff.Usage.erase(u.id, true).catch(() => {}) : null)).then(() => c.deleteAccount(u.id, password)).then(wipe).catch((e) => { console.warn(e); return { ok: false, error: e && e.code === "auth/requires-recent-login" ? "recent-login" : authError(e) }; });
    },
    /* 새 가입(js/join.js): 이메일 확인 → 아이디·비밀번호. 이름은 화면용 복사본(user)에 두지 않고 필요할 때만 읽음 */
    joinState() { return cloud().joinState().catch((e) => { console.warn(e); return null; }); },
    joinStart(email) { return cloud().joinStart(email).then((r) => ({ ok: true, ...r })).catch((e) => { console.warn(e); return { ok: false, error: authError(e) }; }); },
    joinResend() { return cloud().joinResend().then(() => ({ ok: true })).catch((e) => ({ ok: false, error: authError(e) })); },
    joinVerified() { return cloud().joinVerified().catch((e) => { console.warn(e); return false; }); },
    joinCancel() { return cloud().joinCancel().catch((e) => console.warn(e)); },
    joinFinish(p, password) {
      return cloud().joinFinish(p, password).then((r) => { s.user = r.user; s.saves[r.user.id] = r.saves; takeGameData(r.user, r.gameData); emit(); return { ok: true }; })
        .catch((e) => { console.warn(e); return { ok: false, error: authError(e) }; });
    },
    basicName() { return s.user ? cloud().basicName(s.user.id).catch((e) => { console.warn(e); return null; }) : Promise.resolve(""); },
    setBasic(info) { const u = s.user; return cloud().setBasic(u.id, info, u.gender).then(() => { s.user = { ...s.user, gender: info.gender }; emit(); return { ok: true }; }).catch((e) => { console.warn(e); return { ok: false }; }); },
    dropBasic() { const u = s.user; return cloud().dropBasic(u.id, u.gender).then(() => { s.user = { ...s.user, gender: "", consents: { ...s.user.consents, basic: "" } }; emit(); return { ok: true }; }).catch((e) => { console.warn(e); return { ok: false }; }); },
    /* 가입 이메일 확인(새 회원) */
    resendVerify() { const c = cloud(); return c ? c.resendVerify().then(() => ({ ok: true })).catch((e) => ({ ok: false, error: authError(e) })) : Promise.resolve({ ok: true }); },
    checkVerified() {
      const c = cloud(); if (!c || !s.user) return Promise.resolve(false);
      return c.checkVerified().then((v) => { if (v && s.user) { s.user = { ...s.user, emailVerified: true, needVerify: false }; emit(); } return v; }).catch((e) => { console.warn(e); return false; });
    },
    /* 메일 링크 처리 */
    applyVerify(code) { const c = cloud(); return c ? c.applyVerify(code).then(() => ({ ok: true })).catch((e) => ({ ok: false, error: authError(e) })) : Promise.resolve({ ok: false, error: "server" }); },
    checkResetCode(code) { const c = cloud(); return c ? c.checkResetCode(code).then((email) => ({ ok: true, email })).catch((e) => ({ ok: false, error: authError(e) })) : Promise.resolve({ ok: false, error: "server" }); },
    confirmReset(code, email, password) {
      return cloud().confirmReset(code, email, password).then((r) => { s.user = r.user; s.saves[r.user.id] = r.saves; s.gameData[r.user.id] = r.gameData || {}; emit(); return { ok: true }; })
        .catch((e) => { console.warn(e); return { ok: false, error: authError(e) }; });
    },
    sendReset(email) { const c = cloud(); return c ? c.sendReset(email).then(() => ({ ok: true })).catch((e) => ({ ok: false, error: authError(e) })) : Promise.resolve({ ok: true, local: true }); },

    updateUser(patch) {
      if (!s.user) return;
      s.user = { ...s.user, ...patch };
      const acc = s.accounts.find((a) => a.id === s.user.id);
      if (acc) Object.assign(acc, patch);
      emit();
      const c = cloud(); if (c && !s.user.demo) c.updateProfile(s.user.id, patch).catch(warn);
    },

    getSave(gameId) { return s.user && s.saves[s.user.id] ? s.saves[s.user.id][gameId] || null : null; },
    setSave(gameId, data) {
      if (!s.user) return;
      s.saves[s.user.id] = s.saves[s.user.id] || {};
      s.saves[s.user.id][gameId] = { ...data, updatedAt: today() };
      emit();
      const c = cloud(); if (c && !s.user.demo) c.setSave(s.user.id, gameId, data).catch(warn);
    },
    /* 미니게임 상세 기록(인내의 미로·마율). 계정별로 서버(users/{uid}/gameData/{게임})에 저장하고, 게임을 열 때 init으로 돌려줍니다.
       자주 바뀌므로 2초 모아서 한 번에 저장합니다. 체험 계정은 서버에 쓰지 않습니다. */
    getGameData(gameId) { return s.user && s.gameData[s.user.id] ? s.gameData[s.user.id][gameId] || null : null; },
    setGameData(gameId, data) {
      if (!s.user || !data || typeof data !== "object" || Array.isArray(data)) return;
      if (gameId === "autelia" && !this.sensitiveConsent) {   // 마음 점검 점수·소감·메모는 민감정보 처리에 동의한 계정만 서버에 남김(빼는 규칙을 읽지 못했으면 아예 보내지 않음)
        if (!window.OnOffPrivate) return; data = OnOffPrivate.strip(data);
      } else if (gameId === "autelia" && stale("sensitive")) {   // 새 문구에 답하기 전에는 새로 적힌 항목(활동 평점)을 기기에만 둠
        if (!window.OnOffPrivate) return; data = OnOffPrivate.stripRatings(data);
      }
      let json; try { json = JSON.stringify(data); } catch (e) { return; }
      if (json.length > (gameId === "autelia" ? 900000 : 20000)) return;   // 아우텔리아는 캐릭터·진행 전체라 크게 허용
      if (held[s.user.id + ":" + gameId]) return;   // 계정에 다른 기록이 있음: 게임을 다시 열어 정리할 때까지 기기에만 둠
      (s.gameData[s.user.id] = s.gameData[s.user.id] || {})[gameId] = JSON.parse(json);
      const c = cloud(); if (!c || s.user.demo) return;
      const uid = s.user.id, key = uid + ":" + gameId;
      clearTimeout(gdTimers[key]);
      gdTimers[key] = setTimeout(() => { gdTimers[key] = null; sendGameData(uid, gameId); }, 2000);
    },
    /* 게임을 열 때 계정의 기록을 다시 읽음(js/save_sync.js). 읽으면 true. 읽은 뒤에는 그 위에 이어서 저장할 수 있음 */
    gameDataHeld(gameId) { return !!(s.user && held[s.user.id + ":" + gameId]); },
    holdGameData(gameId) { if (s.user && !s.user.demo) held[s.user.id + ":" + gameId] = "old"; },
    gameDataLoads(gameId) { return s.user ? s.user.id + "/" + (loads[s.user.id + ":" + gameId] || 0) : ""; },
    async refreshGameData(gameId) {
      const c = cloud(), u = s.user; if (!c || !u || u.demo || !c.getGameData) return true;
      const key = u.id + ":" + gameId;
      if (gdTimers[key]) { clearTimeout(gdTimers[key]); gdTimers[key] = null; await sendGameData(u.id, gameId); }
      let data; try { data = await Promise.race([c.getGameData(u.id, gameId), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 8000))]); } catch (e) { console.warn("계정 기록을 읽지 못했습니다.", e); return false; }
      if (!s.user || s.user.id !== u.id) return false;
      delete held[key]; const all = (s.gameData[u.id] = s.gameData[u.id] || {});
      if (data) all[gameId] = onServer[key] = data; else { delete all[gameId]; delete onServer[key]; }
      return true;
    },
    /* 아직 계정에 못 올린 것을 바로 올림(화면을 가리거나 다시 연결됐을 때) */
    flushGameData() { const u = s.user; if (!u || u.demo || !cloud()) return Promise.resolve(); const again = Object.keys(unsent).filter((k) => k.indexOf(u.id + ":") === 0 && !gdTimers[k]); return Promise.all([flushGameData(u.id)].concat(again.map((k) => sendGameData(u.id, k.slice(u.id.length + 1))))); },
    /* 게임이 보내는 행동 기록(반응시간·속도 등). 지금은 이 탭의 메모리에만 두고 마이페이지에서 CSV로 내려받습니다(서버 전송 없음). */
    addRecord(gameId, rec) {
      if (!s.user || !rec || typeof rec !== "object") return;
      const list = (s.records[s.user.id] = s.records[s.user.id] || {});
      const arr = (list[gameId] = list[gameId] || []);
      const clean = {};
      Object.keys(rec).slice(0, 40).forEach((k) => { const v = rec[k]; clean[String(k).slice(0, 40)] = typeof v === "number" || typeof v === "boolean" ? v : String(v == null ? "" : v).slice(0, k === "text" ? 200 : 80); });
      arr.push(clean); if (arr.length > 5000) arr.shift();
    },
    getRecords(gameId) { return s.user && s.records[s.user.id] ? s.records[s.user.id][gameId] || [] : []; },
    /* 행동 기록 한 건 추가(연구 동의 가입 계정만). sid = 회기(한 번 게임을 연 것) 구분 값 */
    get canLogEvents() { const u = s.user; return !!(u && !u.demo && u.consents && u.consents.research && cloud()) && !stale("research"); },
    addEvent(game, type, data, sid) {
      if (!this.canLogEvents || !game || !type) return;
      const id = s.user.id, q = readQ(id), ev = evAllowed(id, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), game: String(game).slice(0, 20), type: String(type).slice(0, 30), t: Date.now(), sid: String(sid || "").slice(0, 40), data: cleanData(data) });
      if (!ev) return; q.push(ev);
      if (q.length > 3000) q.splice(0, q.length - 3000);
      writeQ(id, q);
      if (!evTimer) evTimer = setTimeout(() => { evTimer = null; if (s.user) flushEvents(s.user.id); }, 15000);
    },
    flushEvents() { if (s.user && !s.user.demo) return flushEvents(s.user.id); return Promise.resolve(); },
    recordsCsv(gameId) {
      const rows = this.getRecords(gameId); if (!rows.length) return "";
      const cols = []; rows.forEach((r) => Object.keys(r).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
      // CSV 수식 주입 방지: =, +, -, @, 탭, 줄바꿈으로 시작하는 글은 엑셀이 수식으로 실행하지 않도록 앞에 '를 붙입니다(숫자 값은 그대로)
      const q = (v) => { const num = typeof v === "number"; v = v == null ? "" : String(v); if (!num && /^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      return "\ufeff" + [cols.join(",")].concat(rows.map((r) => cols.map((c) => q(r[c])).join(","))).join("\r\n");
    },
    /* 게임 안내(연구 수집 정보 포함)를 읽었다고 확인한 기록. 사용자·게임별로 이 브라우저에 남겨 다시 묻지 않습니다(동의 철회·내용 변경 때는 지우면 다시 묻습니다). */
    hasAck(gameId) { if (!s.user) return false; try { return localStorage.getItem("onoff-ack:" + s.user.id + ":" + gameId) === "1"; } catch (e) { return !!(s.ack && s.ack[s.user.id + ":" + gameId]); } },
    setAck(gameId) { if (!s.user) return; s.ack = s.ack || {}; s.ack[s.user.id + ":" + gameId] = 1; try { localStorage.setItem("onoff-ack:" + s.user.id + ":" + gameId, "1"); } catch (e) { /* 무시 */ } },
    saveKey(gameId) { return s.user ? s.user.id + ":" + gameId : null; }
  };
})();
/* 서버 연결 시 로그인 상태 변화를 이 저장소로 받습니다. */
if (OnOff.Cloud && OnOff.Cloud.enabled) OnOff.Cloud.bind((u, sv, gd) => OnOff.State._fromCloud(u, sv, gd));
/* 창을 가리거나 닫을 때, 다시 연결됐을 때 못 올린 게임 기록을 마저 올림 */
if (OnOff.Cloud && OnOff.Cloud.enabled) { document.addEventListener("visibilitychange", () => { if (document.hidden) OnOff.State.flushGameData(); }); window.addEventListener("online", () => OnOff.State.flushGameData()); }
/* 11-30 동시 로그인 막기: 같은 계정이 다른 기기에서 로그인하면 이 기기는 로그아웃하고 알림 */
if (OnOff.Cloud && OnOff.Cloud.enabled) OnOff.Cloud.onKick = async () => {
  const u = OnOff.State.user; if (!u) return;
  await (OnOff.Bridge ? OnOff.Bridge.flush() : null);   // 하던 게임의 마지막 기록까지 계정에 올리고 나감
  if (!OnOff.State.user || OnOff.State.user.id !== u.id) return;
  OnOff.State.logout();
  try { location.hash = "#login"; } catch (e) { /* 무시 */ }
  setTimeout(() => { try { window.alert("다른 기기에서 같은 계정으로 로그인해, 이 기기에서는 로그아웃되었습니다.\n계속하려면 다시 로그인해 주세요."); } catch (e) { /* 무시 */ } }, 100);
};
