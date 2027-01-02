/* 서버(Firebase) 연결: 회원 인증(Authentication) + 데이터베이스(Cloud Firestore, 서울).
   - Firebase 가 불러와지지 않았거나 enabled=false 이면 enabled=false 로 남고, store.js 가 시제품(메모리) 방식으로 동작합니다.
   - 저장 위치: users/{uid} 프로필, users/{uid}/saves/{게임id} 게임 진행, users/{uid}/consentLog/{id} 동의 기록(추가만 가능),
     users/{uid}/gameData/{게임id} 미니게임 상세 기록(인내의 미로·마율: 단계 기록, 호흡 수 등을 JSON 문자열 하나로. 자유 서술 글은 담지 않음).
   - 이메일은 Authentication 과 idlink/{확인 계정} 문서(본인만 읽음, 아래 '아이디 로그인' 참고)에만 있고, 프로필·기록 문서에는 넣지 않습니다. */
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
  // 서버에서 마지막으로 읽거나 쓴 게임 기록의 지문(계정/게임 → 53비트 해시). 저장할 때 다른 기기의 기록을 덮지 않는 데 씀
  const gdSeen = {};
  const gdHash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  out.hash = gdHash;
  let registering = false, onUser = null, held = null;
  const deliver = (u, sv, gd) => { if (onUser) onUser(u, sv, gd); else held = [u, sv, gd]; }; // 화면 쪽이 아직 연결 전이면 잠시 보관
  const GAME_DATA_IDS = ["maze", "maul", "farm", "wallet", "autelia"], GAME_DATA_MAX = 20000, GAME_DATA_MAX_BIG = 900000;   // farm: 농장 게임 저장, wallet: 공용 토큰 지갑, autelia: 캐릭터·진행 전체(큰 묶음)

  async function loadUser(fb) {
    const ref = db.collection("users").doc(fb.uid);
    const snap = await ref.get();
    const d = snap.exists ? snap.data() : null;
    const user = {
      id: fb.uid, demo: false, email: fb.email || "",
      loginId: fb.displayName || "", emailVerified: !!fb.emailVerified,
      needVerify: !!fb.displayName && !fb.emailVerified,   // 아이디가 있는 새 회원만: 이메일 확인 전에는 게임을 시작하지 않음(예전 회원은 그대로)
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
      GAME_DATA_IDS.forEach((g) => { gdSeen[fb.uid + "/" + g] = ""; });
      gs.forEach((doc) => { try { gdSeen[fb.uid + "/" + doc.id] = gdHash(doc.data().json); gameData[doc.id] = JSON.parse(doc.data().json); } catch (_) { /* 깨진 문서는 무시 */ } });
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
        if (fb) { const r = await loadUser(fb); if (!auth.currentUser || auth.currentUser.uid !== fb.uid) return; deliver(r.user, r.saves, r.gameData); if (!claiming) watchSession(fb.uid); }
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

  /* ---------- 아이디 로그인 ----------
     Firebase 로그인은 이메일로만 되고 서버 코드(유료)도 없어서, 회원마다 로그인 계정을 두 개 둡니다.
     - 본 계정: 실제 이메일 + 비밀번호. 모든 기록은 이 계정 번호(uid)에 붙고, 비밀번호 재설정 메일도 이 계정으로 갑니다.
     - 확인 계정: 무작위 주소(받을 수 없는 주소) + 같은 비밀번호. '아이디의 비밀번호를 아는지'만 확인합니다.
     ids/{아이디} = { key: 확인 계정 주소의 무작위 값 } (누구나 한 건씩 조회, 목록 조회 불가)
     idlink/{확인 계정 uid} = { email, owner } (그 확인 계정으로 로그인한 사람만 읽음 = 비밀번호를 맞힌 사람만 이메일을 앎)
     users/{uid}/login/current = { id, gate } (본인만)
     메일로 비밀번호를 새로 정하면 확인 계정의 비밀번호는 옛것이므로, 이메일로 로그인할 때 확인 계정을 새로 만들어 갈아 끼웁니다(syncGate). */
  const GATE_DOMAIN = "id." + cfg.config.authDomain;
  const gateMail = (key) => "g" + key + "@" + GATE_DOMAIN;
  const fail = (code) => Object.assign(new Error(code), { code });
  const isMismatch = (e) => ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/wrong-password", "auth/user-not-found"].includes(e && e.code);
  let gateApp = null;
  async function gateAuth() {   // 본 계정의 로그인 상태를 건드리지 않게 따로 연결하고, 기기에 남기지 않음
    if (!gateApp) gateApp = firebase.initializeApp(cfg.config, "id-gate");
    await gateApp.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    return gateApp.auth();
  }
  const idDoc = (id) => db.collection("ids").doc(id), linkDoc = (gate) => db.collection("idlink").doc(gate);
  const loginDoc = (uid) => db.collection("users").doc(uid).collection("login").doc("current");
  async function gateSignIn(id, password) {
    const s = await idDoc(id).get(); if (!s.exists) throw fail("auth/invalid-credential");   // 없는 아이디도 '비밀번호가 틀림'과 같은 답
    return (await (await gateAuth()).signInWithEmailAndPassword(gateMail(s.data().key), password)).user;
  }
  const gateSignOut = () => { if (gateApp) gateApp.auth().signOut().catch(() => {}); };
  async function makeGate(password) {
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16))).map((x) => x.toString(16).padStart(2, "0")).join("");
    const c = await (await gateAuth()).createUserWithEmailAndPassword(gateMail(key), password);
    return { key, user: c.user };
  }
  async function emailById(id, password) {
    try {
      const g = await gateSignIn(id, password), s = await gateApp.firestore().collection("idlink").doc(g.uid).get();
      if (!s.exists) throw fail("auth/invalid-credential");   // 갈아 끼우고 남은 옛 확인 계정
      return s.data().email;
    } finally { gateSignOut(); }
  }
  async function syncGate(fb, password) {
    const s = await loginDoc(fb.uid).get(); if (!s.exists) return;   // 아이디가 없는 예전 회원
    const { id, gate: old } = s.data();
    try {
      try { await gateSignIn(id, password); return; } catch (e) { if (!isMismatch(e)) throw e; }
      const g = await makeGate(password);
      try {
        const b = db.batch();
        b.update(idDoc(id), { key: g.key }); b.update(loginDoc(fb.uid), { gate: g.user.uid });
        b.delete(linkDoc(old)); b.set(linkDoc(g.user.uid), { email: fb.email, owner: fb.uid });
        await b.commit();
      } catch (e) { await g.user.delete().catch(() => {}); throw e; }
    } finally { gateSignOut(); }
  }
  // 아이디를 저장할 규칙이 게시됐는지: 게시 전에는 ids 조회 자체가 막힘
  const denied = (e) => !!e && e.code === "permission-denied";
  out.idReady = async () => { try { await idDoc("ready_check").get(); return true; } catch (e) { return !denied(e); } };
  out.idTaken = async (id) => (await idDoc(id).get()).exists;

  out.register = async function (profile, password) {
    registering = true;
    let cred, gate;
    try {
      const id = profile.loginId || "";   // 비어 있으면 이메일로 로그인하는 계정(시행 전 가입 화면, 또는 규칙이 아직 게시되지 않았을 때)
      if (id && !(await out.idReady())) throw fail("onoff/id-off");
      if (id && await out.idTaken(id)) throw fail("onoff/id-taken");
      cred = await auth.createUserWithEmailAndPassword(profile.email, password);
      if (id) gate = await makeGate(password);
      if (id) await cred.user.updateProfile({ displayName: id });   // 재설정 메일 양식의 %DISPLAY_NAME% 자리에 아이디가 들어감
      const uid = cred.user.uid, ref = db.collection("users").doc(uid);
      const c = profile.consents || {};
      const batch = db.batch();   // 한 묶음: 하나라도 막히면(그사이 아이디를 다른 사람이 씀 등) 아무것도 저장되지 않음
      batch.set(ref, {
        name: id || profile.name, gender: profile.gender || "", adult: true, goals: profile.goals || [], goalsFree: profile.goalsFree || "",   // 아이디 가입: 이름 자리에 아이디를 넣음. 성별·이용 목표는 따로 동의한 경우에만 들어옴(아니면 빈 값)
        consents: { terms: c.terms || "", privacy: c.privacy || "", research: c.research || "", sensitive: c.sensitive || "", ...(id ? { profile: c.profile || "" } : {}) },   // profile(성별·이용 목표 동의)은 새 규칙에서만 받음. 규칙 게시 전 이메일 가입은 칸 없이 내용만 넣고, 가입한 날을 동의한 날로 봄(js/reconsent.js profileDate)
        joined: new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }), createdAt: FV.serverTimestamp()
      });
      ["terms", "privacy", "research", "sensitive", ...(id ? ["profile"] : [])].filter((k) => !(k === "privacy" && profile.privacyNotice)).forEach((k) => {   // 가입에 꼭 필요한 정보를 안내만 한 가입(시행일부터)은 동의로 적지 않음
        batch.set(ref.collection("consentLog").doc(), { item: k, granted: !!c[k], version: policyVersion(), at: FV.serverTimestamp() });
      });
      if (id) {
        batch.set(idDoc(id), { key: gate.key });
        batch.set(loginDoc(uid), { id, gate: gate.user.uid });
        batch.set(linkDoc(gate.user.uid), { email: cred.user.email, owner: uid });
      }
      try { await batch.commit(); } catch (e) { if (id && denied(e) && await out.idTaken(id)) throw fail("onoff/id-taken"); throw e; }
      if (id) try { await cred.user.sendEmailVerification(); } catch (e) { console.warn("확인 메일을 보내지 못했습니다(다시 보내기 가능)", e); }
      try { await claimSession(uid); } catch (e) { console.warn("로그인 기기 기록 실패", e); }
      const r = await loadUser(cred.user);
      watchSession(uid);
      return r;
    } catch (e) {
      if (gate) await gate.user.delete().catch(() => {});
      if (cred && cred.user) { try { await cred.user.delete(); } catch (_) { try { await auth.signOut(); } catch (__) {} } } // 일부만 저장된 계정이 남지 않게 되돌립니다.
      throw e;
    } finally { registering = false; gateSignOut(); }
  };

  /* ---------- 새 가입(js/join.js): 이메일을 먼저 확인하고 아이디와 비밀번호를 정함 ----------
     무료 요금제에는 서버 코드가 없어, 무작위 임시 비밀번호로 계정을 먼저 만들어 확인 메일을 보내고, 확인되면 회원이 정한 비밀번호와 아이디를 넣습니다.
     그때까지 서버에 있는 것은 이메일과 확인 여부뿐입니다(이름·성별은 가입을 마칠 때 한 번에 저장).
     본 로그인 상태와 섞이지 않게 따로 연결(join)하고, 이 기기에는 이메일과 임시 비밀번호만 남겨 창이 다시 열려도 이어 갑니다. 가입을 마치거나 그만두면 지우고, 하루가 지나면 다음에 가입 화면을 열 때 계정까지 지웁니다.
     같은 기기로 다시 오지 않은 미완성 계정은 운영자가 Firebase 콘솔에서 지워야 합니다(확인만 하고 아이디가 없는 계정). */
  const JKEY = "onoff-join", joinOn = () => !!(OnOff.Join && OnOff.Join.on());
  const jRead = () => { try { const v = JSON.parse(localStorage.getItem(JKEY) || "null"); return v && v.email && v.pw ? v : null; } catch (e) { return null; } };
  const jDrop = () => { jMem = null; try { localStorage.removeItem(JKEY); } catch (e) { /* 무시 */ } };
  const jWrite = (email, pw) => { jMem = { email, pw, at: Date.now() }; try { localStorage.setItem(JKEY, JSON.stringify(jMem)); } catch (e) { /* 이 창에서만 이어 감 */ } };
  const tempPw = () => "a1" + Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
  let joinApp = null, jMem = null, jSent = "";   // jSent: 이미 가입된 이메일이라 확인 메일 대신 재설정 메일을 보낸 주소(화면에는 구별해 보이지 않음)
  async function joinAuth() {
    if (!joinApp) { joinApp = firebase.initializeApp(cfg.config, "join"); joinApp.auth().languageCode = "ko"; }
    await joinApp.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    return joinApp.auth();
  }
  async function joinUser(fresh) {
    const j = jMem || jRead(); if (!j) return null;
    const a = await joinAuth(); if (!fresh && a.currentUser && a.currentUser.email === j.email) return a.currentUser;
    try { return (await a.signInWithEmailAndPassword(j.email, j.pw)).user; } catch (e) { if (isMismatch(e)) { jDrop(); return null; } throw e; }   // 그사이 메일로 비밀번호를 새로 정했거나 지워진 계정
  }
  // 가입하다 만 계정으로 로그인했을 때(재설정 메일로 비밀번호를 정한 경우 등): 로그인하지 않고 가입 화면에서 이어 가게 함
  async function joinAdopt(fb) { const pw = tempPw(); await fb.updatePassword(pw); jWrite(fb.email, pw); await auth.signOut(); deliver(null, {}, {}); throw fail("onoff/join-more"); }
  /* 이 기기에서 하던 가입. { email, verified } 또는 null */
  out.joinState = async function () {
    const j = jMem || jRead(); if (!j) return null;
    if (Date.now() - j.at > 864e5) { await out.joinCancel(); return null; }
    const u = await joinUser(); if (!u) return null;
    await u.reload(); return { email: u.email, verified: !!joinApp.auth().currentUser.emailVerified };
  };
  out.joinStart = async function (email) {
    jSent = ""; email = email.toLowerCase(); const now = await out.joinState();
    if (now && now.email === email) { if (!now.verified) await joinApp.auth().currentUser.sendEmailVerification(); return now; }
    if (now) await out.joinCancel();
    const a = await joinAuth(), pw = tempPw(); let c;
    try { c = await a.createUserWithEmailAndPassword(email, pw); } catch (e) {
      if (!e || e.code !== "auth/email-already-in-use") throw e;
      jSent = email; await auth.sendPasswordResetEmail(email); return { email, verified: false };   // 가입된 주소인지 화면에 드러내지 않고, 주인에게는 아이디가 적힌 재설정 메일이 감
    }
    jWrite(c.user.email, pw); await c.user.sendEmailVerification();
    return { email: c.user.email, verified: false };
  };
  out.joinResend = async function () { if (jSent) return auth.sendPasswordResetEmail(jSent); const u = await joinUser(); if (!u) throw fail("onoff/join-lost"); await u.sendEmailVerification(); };
  out.joinVerified = async function () { if (jSent) return false; const s = await out.joinState(); return !!(s && s.verified); };
  out.joinCancel = async function () { jSent = ""; const u = await joinUser(true).catch(() => null); if (u) await u.delete(); jDrop(); };
  const statsDoc = () => db.collection("stats").doc("gender");
  const moveGender = (batch, ref, was, now) => { if (was === now) return; const d = {}; if (was) d[was] = FV.increment(-1); if (now) d[now] = FV.increment(1); batch.set(ref, d, { merge: true }); };   // 가입한 분의 성별 통계(남녀 각각 몇 명인지만)
  out.joinFinish = async function (p, password) {
    const fb = await joinUser(true); if (!fb) throw fail("onoff/join-lost");
    const temp = (jMem || jRead()).pw, id = p.loginId;
    await fb.reload(); if (!joinApp.auth().currentUser.emailVerified) throw fail("onoff/join-unverified");
    if (!(await out.idReady())) throw fail("onoff/id-off");
    if (await out.idTaken(id)) throw fail("onoff/id-taken");
    let gate = null, changed = false;
    try {
      await fb.getIdToken(true);   // 규칙이 이메일을 확인한 계정인지 보므로 새 표시를 받아 둠
      gate = await makeGate(password);
      await fb.updatePassword(password); changed = true;
      await fb.updateProfile({ displayName: id });
      const jdb = joinApp.firestore(), ref = jdb.collection("users").doc(fb.uid), c = p.consents, batch = jdb.batch();
      batch.set(ref, { name: p.nick || id, gender: p.gender, adult: true, goals: p.goals || [], goalsFree: p.goalsFree || "", consents: c, joined: new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }), createdAt: FV.serverTimestamp() });
      batch.set(ref.collection("private").doc("basic"), { name: p.name, updatedAt: FV.serverTimestamp() });   // 이름은 본인만 읽는 문서에만
      ["terms", "basic", "research", "sensitive", "profile"].forEach((k) => batch.set(ref.collection("consentLog").doc(), { item: k, granted: !!c[k], version: policyVersion(), at: FV.serverTimestamp() }));
      batch.set(jdb.collection("ids").doc(id), { key: gate.key });
      batch.set(ref.collection("login").doc("current"), { id, gate: gate.user.uid });
      batch.set(jdb.collection("idlink").doc(gate.user.uid), { email: fb.email, owner: fb.uid });
      moveGender(batch, jdb.collection("stats").doc("gender"), "", p.gender);
      try { await batch.commit(); } catch (e) { if (denied(e) && await out.idTaken(id)) throw fail("onoff/id-taken"); throw e; }
    } catch (e) {
      if (gate) await gate.user.delete().catch(() => {});
      if (changed) await fb.updateProfile({ displayName: "" }).then(() => fb.updatePassword(temp)).catch(() => {});   // 다시 시도할 수 있게 되돌림
      throw e;
    } finally { gateSignOut(); }
    const email = fb.email; jDrop(); joinApp.auth().signOut().catch(() => {});
    try { return await out.login(email, password, true); } catch (e) { throw Object.assign(fail("onoff/join-login"), { cause: e }); }
  };
  /* 기본정보(이름·성별): 마이페이지에서 보고 고치고, 동의를 철회하면 지움 */
  const basicDoc = (uid) => db.collection("users").doc(uid).collection("private").doc("basic");
  out.basicName = async (uid) => { const d = await basicDoc(uid).get(); return d.exists ? d.data().name : ""; };
  out.setBasic = async function (uid, info, was) {
    const batch = db.batch();
    batch.set(basicDoc(uid), { name: info.name, updatedAt: FV.serverTimestamp() });
    if (info.gender !== was) { batch.update(db.collection("users").doc(uid), { gender: info.gender, updatedAt: FV.serverTimestamp() }); moveGender(batch, statsDoc(), was, info.gender); }
    await batch.commit();
  };
  out.dropBasic = async function (uid, was) {
    const ref = db.collection("users").doc(uid), batch = db.batch();
    batch.update(ref, { gender: "", "consents.basic": "", updatedAt: FV.serverTimestamp() }); batch.delete(basicDoc(uid));
    batch.set(ref.collection("consentLog").doc(), { item: "basic", granted: false, version: policyVersion(), at: FV.serverTimestamp() });
    moveGender(batch, statsDoc(), was, ""); await batch.commit();
  };
  out.genderStats = async () => { const d = await statsDoc().get(); return d.exists ? d.data() : {}; };

  // 아이디 또는 이메일로 로그인. @가 있으면 이메일(아이디에는 @를 쓸 수 없음)
  out.login = async function (idOrEmail, password, waitSync) {
    claiming = true;   // 로그인 직후 예전 기기 기록을 보고 스스로 쫓겨나지 않도록, 이 기기로 기록할 때까지 확인을 미룸
    try {
      const byId = !idOrEmail.includes("@"), email = byId ? await emailById(idOrEmail.toLowerCase(), password) : idOrEmail;
      const cred = await auth.signInWithEmailAndPassword(email, password);
      if (joinOn() && cred.user.emailVerified && !cred.user.displayName && !(await db.collection("users").doc(cred.user.uid).get({ source: "server" })).exists) await joinAdopt(cred.user);
      try { await claimSession(cred.user.uid); } catch (e) { console.warn("로그인 기기 기록 실패", e); }
      if (!byId) { const p = syncGate(cred.user, password).catch((e) => console.warn("아이디 로그인 맞추기 실패(다음에 이메일로 로그인할 때 다시 시도)", e)); if (waitSync) await p; }
      const r = await loadUser(cred.user);
      claiming = false; watchSession(cred.user.uid);
      return r;
    } finally { claiming = false; }
  };

  /* 이메일 확인과 비밀번호 재설정(메일 링크). 링크는 Firebase 콘솔의 메일 양식에 적힌 주소로 열리며, 이 사이트로 지정하면 #account 화면이 처리합니다. */
  out.resendVerify = () => auth.currentUser.sendEmailVerification();
  out.checkVerified = async () => { const fb = auth.currentUser; if (!fb) return false; await fb.reload(); return !!auth.currentUser.emailVerified; };
  out.applyVerify = (code) => auth.applyActionCode(code);
  out.checkResetCode = (code) => auth.verifyPasswordResetCode(code);   // 맞는 링크면 이메일을 돌려줌
  out.confirmReset = async (code, email, password) => { await auth.confirmPasswordReset(code, password); return out.login(email, password, true); };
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
  /* 성별·이용 목표와 그 동의를 한 묶음으로 저장(철회 = 내용과 동의 날짜를 함께 비움). since: 이미 동의한 날(내용만 고칠 때), plain: 새 규칙 게시 전에는 내용만 저장해도 되는지. 돌려주는 값: 동의 날짜, 내용만 저장했으면 undefined */
  out.setProfileInfo = async function (uid, info, granted, since, plain) {
    const ref = db.collection("users").doc(uid), value = !granted ? "" : since || new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
    const data = { gender: info.gender, goals: info.goals, goalsFree: info.goalsFree, updatedAt: FV.serverTimestamp() };
    const batch = db.batch();
    batch.update(ref, { ...data, "consents.profile": value });
    if (!(granted && since)) batch.set(ref.collection("consentLog").doc(), { item: "profile", granted: !!granted, version: policyVersion(), at: FV.serverTimestamp() });
    try { await batch.commit(); return value; } catch (e) { if (!(plain && denied(e))) throw e; }
    await ref.update(data);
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
  // 먼저 비밀번호를 확인합니다: 오래전에 로그인한 상태면 Firebase가 계정 삭제를 거부해 기록만 지워질 수 있고, 아이디 확인 계정도 비밀번호가 있어야 지울 수 있습니다.
  out.checkPassword = async (password) => { const fb = auth.currentUser; if (!fb) throw new Error("not-signed-in"); await fb.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(fb.email, password)); };
  out.deleteAccount = async function (uid, password) {
    const fb = auth.currentUser; if (!fb || fb.uid !== uid) throw new Error("not-signed-in");
    if (password !== undefined) await out.checkPassword(password);   // 시행 전 탈퇴 화면은 비밀번호를 묻지 않음
    const lg = await loginDoc(uid).get().catch(() => null), li = lg && lg.exists ? lg.data() : null;
    let gate = null; if (li && password !== undefined) try { gate = await gateSignIn(li.id, password); } catch (e) { console.warn("아이디 확인 계정에 로그인하지 못했습니다(무작위 주소만 남음)", e); }
    const ref = db.collection("users").doc(uid), me = (await ref.get()).data() || {}, basic = !!(me.consents && me.consents.basic);   // 새 가입 회원만 이름 문서와 성별 통계가 있음(예전 규칙에서도 탈퇴가 되게 나눔)
    stopSession();
    for (const sub of ["saves", "gameData", "consentLog", "events", "session", ...(basic ? ["private"] : [])]) {
      const snap = await ref.collection(sub).get();
      for (let i = 0; i < snap.docs.length; i += 400) {   // 한 번에 500개까지만 지울 수 있어 나눠서
        const batch = db.batch(); snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref)); await batch.commit();
      }
    }
    const last = db.batch(); last.delete(ref); if (basic) moveGender(last, statsDoc(), me.gender || "", "");
    if (li) { last.delete(idDoc(li.id)); last.delete(loginDoc(uid)); last.delete(linkDoc(li.gate)); }
    await last.commit();
    if (gate) await gate.delete().catch((e) => console.warn(e));
    gateSignOut();
    await fb.delete();
  };
  /* 미니게임 상세 기록: 게임별 1문서, JSON 문자열(최대 2만 자)로 저장.
     2027-01-02 계정 기록 지키기: 쓰기 직전에 서버 글의 지문(gdHash)을 다시 보고, 이 기기가 마지막으로 읽거나 쓴 것과 다르면(다른 기기가 그사이 저장함) 덮지 않고 "save-conflict"로 거절합니다.
     지문은 글에서 바로 계산하므로 새 항목이나 서버 규칙이 필요 없습니다. 인터넷이 끊긴 동안 쌓였다가 나중에 덮는 일도 없습니다(트랜잭션은 연결돼 있을 때만 됨). */
  const gdQueue = {}, gdTried = {};
  out.setGameData = function (uid, gameId, data) {
    if (!GAME_DATA_IDS.includes(gameId)) return Promise.resolve();
    const json = JSON.stringify(data), key = uid + "/" + gameId;
    if (!json || json.length > (gameId === "autelia" ? GAME_DATA_MAX_BIG : GAME_DATA_MAX)) return Promise.reject(new Error("game data too large"));
    const ref = db.collection("users").doc(uid).collection("gameData").doc(gameId), hash = gdHash(json);
    const write = () => db.runTransaction(async (tx) => {
      const d = await tx.get(ref), cur = d.exists ? d.data().json : "", now = cur ? gdHash(cur) : "";
      if (cur === json) return;
      if (now && now !== gdSeen[key] && !(gdTried[key] || []).includes(now)) throw Object.assign(new Error("다른 기기가 먼저 저장함"), { code: "save-conflict", hash: now, latest: JSON.parse(cur) });
      gdTried[key] = (gdTried[key] || []).slice(-4).concat(hash);   // 답을 못 받고 끊겨도, 내가 쓴 것을 남의 것으로 보지 않게
      tx.set(ref, { json, updatedAt: FV.serverTimestamp() });
    }).then(() => { gdSeen[key] = hash; gdTried[key] = []; });
    return (gdQueue[key] = (gdQueue[key] || Promise.resolve()).catch(() => {}).then(write));   // 같은 게임의 저장은 차례로
  };
  /* 서버 것을 확인하고 정리한 뒤에만 부름: 이 지문 위에 이어서 써도 된다는 뜻 */
  out.acceptGameData = (uid, gameId, hash) => { gdSeen[uid + "/" + gameId] = hash; };
  out.knowsGameData = (uid, gameId) => gdSeen[uid + "/" + gameId] !== undefined;   // 이번 접속에서 계정 기록을 읽는 데 성공했는지
  /* 게임을 열 때 계정 기록을 다시 읽음. 연결이 안 되면 거절 */
  out.getGameData = async function (uid, gameId) {
    const key = uid + "/" + gameId; await (gdQueue[key] || Promise.resolve()).catch(() => {});
    const d = await db.collection("users").doc(uid).collection("gameData").doc(gameId).get({ source: "server" }), json = d.exists ? d.data().json : "";
    const data = json ? JSON.parse(json) : null; gdSeen[key] = json ? gdHash(json) : ""; return data;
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
      const joined = d.joined || koDate(d.createdAt), mine = !OnOff.Usage || !OnOff.Usage.active() || !!OnOff.Reconsent.profileDate({ ...d, joined });   // 시행일부터 성별·이용 목표는 그 동의도 있는 분만. 직접 적은 목표는 늘 읽어 오지 않음
      const row = {
        uid: doc.id, gender: mine ? d.gender || "" : "", goals: mine ? d.goals || [] : [], joined,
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

  /* ---------- 홈페이지 공지사항(js/notice-view.js, js/notice-edit.js) ----------
     notices/{글 주소}: 공개한 글(누구나 읽음). noticeDrafts/{글 주소}: 작성 중이거나 내린 글(관리자만). 쓰기는 둘 다 관리자만이고 서버 규칙이 막습니다. */
  const posts = db.collection("notices"), drafts = db.collection("noticeDrafts"), stamp = (d) => Object.assign({}, d, { updatedAt: FV.serverTimestamp() });
  const all = (snap) => { const o = {}; snap.forEach((x) => { const v = x.data(); o[x.id] = Object.assign({}, v, { updatedAt: v.updatedAt && v.updatedAt.toDate ? v.updatedAt.toDate().getTime() : 0 }); }); return o; };
  out.notices = () => posts.limit(100).get().then(all);
  out.noticeDrafts = () => drafts.limit(100).get().then(all);
  out.noticeDraft = (id, d) => drafts.doc(id).set(stamp(d));
  out.noticeDraftDrop = (id) => drafts.doc(id).delete();
  out.noticeOpen = (id, d) => { const b = db.batch(); b.set(posts.doc(id), stamp(d)); b.delete(drafts.doc(id)); return b.commit(); };
  // 글 내리기. inFile: js/notices.js 파일에도 있는 글이면 지우는 대신 내렸다는 표시를 남겨야 파일의 글이 다시 나오지 않음. keep이 있으면 작성 중인 글로 옮겨 둠
  out.noticeClose = (id, inFile, keep) => {
    const b = db.batch();
    if (inFile) b.set(posts.doc(id), stamp({ gone: true })); else b.delete(posts.doc(id));
    if (keep) b.set(drafts.doc(id), stamp(keep)); else b.delete(drafts.doc(id));
    return b.commit();
  };
  return out;
})();
