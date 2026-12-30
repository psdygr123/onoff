/* 서버(Firebase) 연결: 회원 인증(Authentication) + 데이터베이스(Cloud Firestore, 서울).
   - Firebase 가 불러와지지 않았거나 enabled=false 이면 enabled=false 로 남고, store.js 가 시제품(메모리) 방식으로 동작합니다.
   - 저장 위치: users/{uid} 프로필, users/{uid}/saves/{게임id} 게임 진행, users/{uid}/consentLog/{id} 동의 기록(추가만 가능),
     users/{uid}/gameData/{게임id} 미니게임 상세 기록(인내의 미로·마율: 단계 기록, 호흡 수 등을 JSON 문자열 하나로. 자유 서술 글은 담지 않음).
   - 이메일은 Authentication 에만 있고 Firestore 문서에는 넣지 않습니다. */
window.OnOff = window.OnOff || {};
OnOff.Cloud = (function () {
  const cfg = window.ONOFF_FIREBASE;
  const out = { enabled: false, ready: Promise.resolve() };
  if (!cfg || !cfg.enabled || !window.firebase || !firebase.initializeApp) return out;

  let app, auth, db;
  try {
    app = firebase.initializeApp(cfg.config);
    auth = firebase.auth();
    db = firebase.firestore();
    auth.languageCode = "ko";
  } catch (e) { console.warn("Firebase 초기화 실패 — 시제품(메모리) 방식으로 동작합니다.", e); return out; }

  const FV = firebase.firestore.FieldValue;
  const koDate = (ts) => { try { return (ts && ts.toDate ? ts.toDate() : new Date()).toLocaleDateString("ko-KR"); } catch (_) { return ""; } };
  const POLICY_VERSION = "2026-11-30"; // 약관·처리방침 버전(동의 기록에 남음). 11-30 정식 문구
  const policyVersion = () => (OnOff.Usage ? OnOff.Usage.policyVersion(POLICY_VERSION) : POLICY_VERSION);   // 이용 기록을 시작하면 그 시행일이 새 버전
  let registering = false, onUser = null, held = null;
  const deliver = (u, sv, gd) => { if (onUser) onUser(u, sv, gd); else held = [u, sv, gd]; }; // 화면 쪽이 아직 연결 전이면 잠시 보관
  const GAME_DATA_IDS = ["maze", "maul", "farm", "wallet", "autelia"], GAME_DATA_MAX = 20000, GAME_DATA_MAX_BIG = 900000;   // farm: 농장 게임 저장, wallet: 공용 토큰 지갑, autelia: 캐릭터·진행 전체(큰 묶음)

  async function loadUser(fb) {
    const ref = db.collection("users").doc(fb.uid);
    const snap = await ref.get();
    const d = snap.exists ? snap.data() : null;
    const user = {
      id: fb.uid, demo: false, email: fb.email || "",
      name: d ? d.name : "이용자", gender: d ? d.gender || "" : "", adult: true,
      goals: d ? d.goals || [] : [], goalsFree: d ? d.goalsFree || "" : "",
      joined: d ? d.joined || koDate(d.createdAt) : "", consents: d ? d.consents || {} : {}, incomplete: !d
    };
    try { user.admin = (await db.collection("admins").doc(fb.uid).get()).exists; } catch (_) { user.admin = false; }   // 관리자: 콘솔에서만 지정
    const saves = {};
    const ss = await ref.collection("saves").get();
    ss.forEach((doc) => { const v = doc.data(); saves[doc.id] = { label: v.label, percent: v.percent, test: !!v.test, updatedAt: koDate(v.updatedAt) }; });
    const gameData = {};
    try {   // 규칙이 아직 게시되지 않았으면 읽기가 막힐 수 있음: 그때는 기기 기록만 씁니다
      const gs = await ref.collection("gameData").get();
      gs.forEach((doc) => { try { gameData[doc.id] = JSON.parse(doc.data().json); } catch (_) { /* 깨진 문서는 무시 */ } });
    } catch (e) { console.warn("미니게임 기록을 서버에서 불러오지 못했습니다.", e); }
    return { user, saves, gameData };
  }

  /* ---------- 11-30 동시 로그인 막기: 계정마다 '마지막으로 로그인한 기기' 하나만 유지 ----------
     로그인할 때 이 기기 표시(device)를 users/{uid}/session/current 에 적고, 다른 기기가 나중에 로그인해 값이 바뀌면 이 기기는 로그아웃합니다. */
  const DEVICE = (() => { try { let d = localStorage.getItem("onoff-device"); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem("onoff-device", d); } return d; } catch (e) { return "tmp" + Math.random().toString(36).slice(2, 12); } })();
  let sessUnsub = null, claiming = false;
  const sessRef = (uid) => db.collection("users").doc(uid).collection("session").doc("current");
  const claimSession = (uid) => sessRef(uid).set({ device: DEVICE, at: FV.serverTimestamp() });
  function watchSession(uid) {
    if (sessUnsub) sessUnsub();
    sessUnsub = sessRef(uid).onSnapshot((snap) => {
      if (claiming) return;
      if (!snap.exists) { claimSession(uid).catch((e) => console.warn("로그인 기기 기록 실패", e)); return; }   // 예전 계정: 처음 한 번 이 기기로 기록
      const d = snap.data() || {};
      if (d.device && d.device !== DEVICE && out.onKick) out.onKick();   // 다른 기기에서 로그인함 → 이 기기는 로그아웃
    }, (e) => console.warn("로그인 기기 확인 실패(규칙 게시 전일 수 있음)", e));
  }
  const stopSession = () => { if (sessUnsub) { sessUnsub(); sessUnsub = null; } };

  out.ready = new Promise((resolve) => {
    let first = true;
    auth.onAuthStateChanged(async (fb) => {
      if (registering) return;
      try {
        if (fb) { const r = await loadUser(fb); deliver(r.user, r.saves, r.gameData); if (!claiming) watchSession(fb.uid); }
        else { stopSession(); deliver(null, {}, {}); }
      } catch (e) {
        console.warn("계정 정보를 불러오지 못했습니다.", e);
        deliver(null, {}, {});
      }
      if (first) { first = false; resolve(); }
    });
  });

  out.enabled = true;
  out.bind = (fn) => { onUser = fn; if (held) { const h = held; held = null; fn(h[0], h[1], h[2]); } };

  out.register = async function (profile, password) {
    registering = true;
    let cred;
    try {
      cred = await auth.createUserWithEmailAndPassword(profile.email, password);
      const uid = cred.user.uid, ref = db.collection("users").doc(uid);
      const c = profile.consents || {};
      const body = {
        name: profile.name, gender: profile.gender || "", adult: true,
        goals: profile.goals || [], goalsFree: profile.goalsFree || "",
        consents: { terms: c.terms || "", privacy: c.privacy || "", research: c.research || "", sensitive: c.sensitive || "" },
        joined: new Date().toLocaleDateString("ko-KR"), createdAt: FV.serverTimestamp()
      };
      await ref.set(body);
      const batch = db.batch();
      ["terms", "privacy", "research", "sensitive"].forEach((k) => {
        batch.set(ref.collection("consentLog").doc(), { item: k, granted: !!c[k], version: policyVersion(), at: FV.serverTimestamp() });
      });
      await batch.commit();
      try { await claimSession(uid); } catch (e) { console.warn("로그인 기기 기록 실패", e); }
      const r = await loadUser(cred.user);
      watchSession(uid);
      return r;
    } catch (e) {
      if (cred && cred.user) { try { await cred.user.delete(); } catch (_) { try { await auth.signOut(); } catch (__) {} } } // 일부만 저장된 계정이 남지 않게 되돌립니다.
      throw e;
    } finally { registering = false; }
  };

  out.login = async function (email, password) {
    claiming = true;   // 로그인 직후 예전 기기 기록을 보고 스스로 쫓겨나지 않도록, 이 기기로 기록할 때까지 확인을 미룸
    try {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      try { await claimSession(cred.user.uid); } catch (e) { console.warn("로그인 기기 기록 실패", e); }
      const r = await loadUser(cred.user);
      claiming = false; watchSession(cred.user.uid);
      return r;
    } finally { claiming = false; }
  };
  out.logout = () => { stopSession(); return auth.signOut(); };
  out.sendReset = (email) => auth.sendPasswordResetEmail(email);

  out.updateProfile = function (uid, patch) {
    const allowed = {};
    ["name", "gender", "goals", "goalsFree"].forEach((k) => { if (k in patch) allowed[k] = patch[k]; });
    allowed.updatedAt = FV.serverTimestamp();
    return db.collection("users").doc(uid).update(allowed);
  };
  out.setSave = function (uid, gameId, data) {
    return db.collection("users").doc(uid).collection("saves").doc(gameId).set({
      label: String(data.label || "").slice(0, 40), percent: Math.max(0, Math.min(100, Number(data.percent) || 0)), test: !!data.test, updatedAt: FV.serverTimestamp()
    });
  };
  // 선택 동의(연구 활용·민감정보) 변경(철회 = 빈 문자열). 프로필의 동의 날짜를 바꾸고 동의 기록(consentLog)에 남깁니다.
  out.setConsent = async function (uid, item, granted) {
    if (item !== "research" && item !== "sensitive") throw new Error("bad consent item");
    const ref = db.collection("users").doc(uid), value = granted ? new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }) : "";   // 시행일(한국 날짜)과 비교하므로 한국 날짜로 적음
    const batch = db.batch();
    batch.update(ref, { ["consents." + item]: value, updatedAt: FV.serverTimestamp() });
    batch.set(ref.collection("consentLog").doc(), { item, granted: !!granted, version: policyVersion(), at: FV.serverTimestamp() });
    await batch.commit();
    return value;
  };
  // 연구 활용 철회: 그 동의로 모은 게임 행동 기록(before까지)을 지움. 지우는 중에 끊기면 같은 before로 다시 부름
  out.eraseEvents = async function (uid, before) {
    const col = db.collection("users").doc(uid).collection("events");
    for (;;) {
      const old = await col.where("t", "<=", before).limit(400).get(); if (old.empty) return;
      const batch = db.batch(); old.docs.forEach((d) => batch.delete(d.ref)); await batch.commit();
    }
  };
  // 민감정보 처리 철회: 연구용 기록 가운데 이야기 속 선택과 활동 평점이 든 것만 지움(나머지 행동 기록은 연구 활용 동의로 남음)
  out.eraseMindEvents = async function (uid, before) {
    const q = db.collection("users").doc(uid).collection("events").where("type", "in", ["dialogue_choice", "mission"]).limit(400), RATE = ["efficacy", "satisfaction", "challenge", "meaning"];
    for (let last = null; ;) {
      const got = await (last ? q.startAfter(last) : q).get(); if (got.empty) return;
      const hit = got.docs.filter((d) => { const v = d.data(); return v.t <= before && (v.type === "dialogue_choice" || RATE.some((k) => v.data && k in v.data)); });
      if (hit.length) { const batch = db.batch(); hit.forEach((d) => batch.delete(d.ref)); await batch.commit(); }
      last = got.docs[got.docs.length - 1];
    }
  };
  /* ---------- 게임 개선용 이용 기록(js/usage.js) ----------
     usage/{무작위 문서 이름}. 문서에 계정 번호를 넣지 않습니다. 끄기 여부만 계정(consents.usage = 끈 날짜)에 남깁니다. */
  out.setUsageOff = async function (uid, off) {
    const ref = db.collection("users").doc(uid), value = off ? new Date().toLocaleDateString("ko-KR") : "", batch = db.batch();
    batch.update(ref, { "consents.usage": value, updatedAt: FV.serverTimestamp() });
    batch.set(ref.collection("consentLog").doc(), { item: "usage", granted: !off, version: policyVersion(), at: FV.serverTimestamp() });
    await batch.commit();
    return value;
  };
  out.usageSave = (id, doc) => db.collection("usage").doc(id).set(Object.assign({}, doc, { d: firebase.firestore.Timestamp.fromMillis(doc.d) }));
  out.usageDelete = (id) => db.collection("usage").doc(id).delete();
  // 관리자 화면: 보관 기간이 지난 기록을 먼저 지우고(지운 수와 시각만 usageLog에 남김) 나머지를 읽음
  out.adminUsage = async function (keepDays) {
    const col = db.collection("usage"), edge = firebase.firestore.Timestamp.fromMillis(Date.now() - keepDays * 864e5), late = firebase.firestore.Timestamp.fromMillis(edge.toMillis() - 864e5); let removed = 0, cleaned = true;   // late: 기기 시계가 조금 빨라도 규칙(60일)에 걸리지 않게 하루 더 둠
    try {
      for (let i = 0; i < 20; i++) {
        const old = await col.where("d", "<", late).orderBy("d").limit(400).get(); if (old.empty) break;
        const batch = db.batch(); old.docs.forEach((d) => batch.delete(d.ref)); await batch.commit(); removed += old.docs.length;
      }
      if (removed) await db.collection("usageLog").add({ removed, at: FV.serverTimestamp() });
    } catch (e) { cleaned = false; console.warn("오래된 이용 기록을 지우지 못했습니다.", e); }
    const LIMIT = 5000, snap = await col.where("d", ">=", edge).orderBy("d", "desc").limit(LIMIT).get();
    return { rows: snap.docs.map((x) => { const v = x.data(); return Object.assign({}, v, { d: v.d.toMillis() }); }), removed, cleaned, full: snap.docs.length >= LIMIT };
  };
  // 계정 탈퇴: 이 계정의 서버 기록(진행·미니게임 기록·동의 기록·프로필)을 모두 지우고 로그인 계정을 삭제합니다.
  // 최근에 로그인하지 않았으면 Firebase가 계정 삭제를 거부하므로(requires-recent-login), 그때는 다시 로그인하게 안내합니다.
  out.deleteAccount = async function (uid) {
    const fb = auth.currentUser; if (!fb || fb.uid !== uid) throw new Error("not-signed-in");
    const ref = db.collection("users").doc(uid);
    stopSession();
    for (const sub of ["saves", "gameData", "consentLog", "events", "session"]) {
      const snap = await ref.collection(sub).get();
      for (let i = 0; i < snap.docs.length; i += 400) {   // 한 번에 500개까지만 지울 수 있어 나눠서
        const batch = db.batch(); snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref)); await batch.commit();
      }
    }
    await ref.delete();
    await fb.delete();
  };
  // 미니게임 상세 기록: 게임별 1문서, JSON 문자열(최대 2만 자)로 저장
  out.setGameData = function (uid, gameId, data) {
    if (!GAME_DATA_IDS.includes(gameId)) return Promise.resolve();
    const json = JSON.stringify(data);
    if (!json || json.length > (gameId === "autelia" ? GAME_DATA_MAX_BIG : GAME_DATA_MAX)) return Promise.reject(new Error("game data too large"));
    return db.collection("users").doc(uid).collection("gameData").doc(gameId).set({ json, updatedAt: FV.serverTimestamp() });
  };

  /* 게임 행동 기록(회기·시도·사건): 연구 동의자만. 문서 이름을 기기에서 정해 같은 기록을 두 번 보내도 한 번만 남습니다(이미 있으면 규칙상 거절 → 보낸 것으로 처리). */
  out.addEvents = async function (uid, list) {
    if (!list.length) return [];
    const ref = db.collection("users").doc(uid).collection("events"), done = [];
    const batch = db.batch();
    list.forEach((e) => batch.set(ref.doc(e.id), { game: e.game, type: e.type, at: FV.serverTimestamp(), t: e.t, sid: e.sid, data: e.data }));
    try { await batch.commit(); list.forEach((e) => done.push(e.id)); }
    catch (err) {   // 묶음 중 하나라도 이미 있으면 전체가 거절되므로 하나씩 다시
      for (const e of list) {
        try { await ref.doc(e.id).set({ game: e.game, type: e.type, at: FV.serverTimestamp(), t: e.t, sid: e.sid, data: e.data }); done.push(e.id); }
        catch (er) { if (er && er.code === "permission-denied") done.push(e.id); }   // 이미 저장됐거나 동의가 없으면 다시 보내지 않음
      }
    }
    return done;
  };

  /* ---------- 관리자(개발자) 화면용 ----------
     관리자는 Firebase 콘솔에서 admins/{uid} 문서를 만든 계정뿐입니다(사이트에서는 만들 수 없음).
     프로필과 개인 기록 모두 지금 연구 활용에 동의한 사람 것만 읽습니다(서버 규칙도 그것만 허용). 이메일은 Firestore에 없으므로 읽지 않습니다. */
  out.isAdmin = async function () {
    const fb = auth.currentUser; if (!fb) return false;
    try { return (await db.collection("admins").doc(fb.uid).get()).exists; } catch (_) { return false; }
  };
  out.adminLoad = async function () {
    const us = await db.collection("users").where("consents.research", ">", "").get();   // 규칙은 거름망이 아니어서, 동의한 사람만 달라고 물어야 통과함(firestore.rules 와 같은 조건)
    const rows = [];
    for (const doc of us.docs) {
      const d = doc.data() || {}, c = d.consents || {};
      const row = {
        uid: doc.id, gender: d.gender || "", goals: d.goals || [], joined: d.joined || koDate(d.createdAt),
        createdAt: d.createdAt && d.createdAt.toDate ? d.createdAt.toDate().getTime() : 0,
        research: !!c.research, sensitive: !!c.sensitive, saves: {}, gameData: {}
      };
      if (!row.research) continue;
      let ss, gs;
      try { [ss, gs] = await Promise.all([doc.ref.collection("saves").get(), doc.ref.collection("gameData").get()]); }
      catch (e) { if (e && e.code === "permission-denied") continue; throw e; }   // 불러오는 사이 동의를 철회한 사람은 빼고 계속
      ss.forEach((s) => { const v = s.data(); row.saves[s.id] = { label: v.label, percent: v.percent, updatedAt: koDate(v.updatedAt) }; });
      gs.forEach((g) => { try { row.gameData[g.id] = JSON.parse(g.data().json); } catch (_) { /* 깨진 문서는 무시 */ } });
      row.events = [];
      try {   // 최근 기록 최대 3000건(시험 운영 규모 기준)
        const es = await doc.ref.collection("events").orderBy("t", "desc").limit(3000).get();
        es.forEach((e) => { const v = e.data(); row.events.push({ game: v.game, type: v.type, t: v.t, sid: v.sid, data: v.data || {} }); });
        row.events.reverse();
      } catch (e) { console.warn("행동 기록을 읽지 못했습니다(규칙 게시 전일 수 있음)", e); }
      rows.push(row);
    }
    return rows;
  };
  return out;
})();
