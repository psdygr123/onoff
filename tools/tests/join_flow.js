/* 새 가입(js/join.js) 시험: 기본정보 → 이메일 인증 → 아이디. 이어 하기, 취소, 이미 가입된 이메일, 하다 만 계정, 마이페이지, 탈퇴, 관리 화면, 서버 규칙.
   진짜 브라우저 + 내 컴퓨터 안의 가짜 서버(실제 서버에는 닿지 않음). 준비와 실행은 profile_flow.js 와 같음: node tools/tests/join_flow.js */
const fs = require("fs"), path = require("path"), F = require("./usage_flow.js"), { t, ROOT, SHOTS, ymd, list, clear } = F;
const PRJ = "http://127.0.0.1:8085/emulator/v1/projects/onandoffdb", FS = "http://127.0.0.1:8085/v1/projects/onandoffdb/databases/(default)/documents", AU = "http://127.0.0.1:9099", OWN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const publish = async (src) => { const r = await fetch(PRJ + ":securityRules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: src }] } }) }); if (!r.ok) throw new Error(await r.text()); };
const plain = (v) => (v.arrayValue ? (v.arrayValue.values || []).map(plain) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])) : v.integerValue !== undefined ? +v.integerValue : v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : v.timestampValue || null);
const doc = async (p) => { const r = await fetch(FS + "/" + p, { headers: OWN }); if (!r.ok) return null; const d = await r.json(); return Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])); };
const accounts = async () => (await (await fetch(AU + "/identitytoolkit.googleapis.com/v1/projects/onandoffdb/accounts:query", { method: "POST", headers: OWN, body: "{}" })).json()).userInfo || [];
const people = async () => (await accounts()).filter((a) => !/@id\./.test(a.email) && !/^[0-9a-f]{32}@/.test(a.email)), who = async (m) => (await people()).find((a) => a.email === m);
const mails = async (m, type) => (await (await fetch(AU + "/emulator/v1/projects/onandoffdb/oobCodes")).json()).oobCodes.filter((x) => x.email === m && x.requestType === type);
const click = async (m) => { const c = (await mails(m, "VERIFY_EMAIL")).pop(); await fetch(c.oobLink); };
const go = async (p, h) => { await p.evaluate((x) => { location.hash = "#" + x; }, h); await p.waitForTimeout(400); }, text = (p) => p.locator("#main").innerText(), PW = "abcd1234";
const noToast = (p) => p.addStyleTag({ content: ".toast{display:none!important}" });
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const birth = (years, days) => { const d = new Date(Date.now() + 9 * 36e5); return new Date(Date.UTC(d.getUTCFullYear() - years, d.getUTCMonth(), d.getUTCDate() + (days || 0))).toISOString().slice(0, 10).replace(/-/g, ""); };
async function step1(p, mail, o) { o = o || {}; await p.waitForSelector("#jn-name"); await p.fill("#jn-name", o.name || "김하늘"); await p.fill("#jn-birth", o.birth || "20000131"); await p.click(`.two .choice:has([value="${o.gender || "f"}"])`); await p.fill("#jn-email", mail); await p.check("#jn-terms"); await p.check("#jn-basic"); }
const send = async (p, n) => { await p.click('#jn-form [type="submit"]'); await p.waitForSelector(n || "#jn-check"); };
async function step3(p, id, nick) { await p.waitForSelector("#jn-id"); await p.fill("#jn-id", id); await p.fill("#jn-pw", PW); await p.fill("#jn-pw2", PW); if (nick) await p.fill("#jn-nick", nick); }
const join = async (p) => { await p.click('#jn-form [type="submit"]'); await p.waitForFunction(() => OnOff.State.user, null, { timeout: 20000 }); await p.waitForTimeout(500); };
const shot = async (p, n) => { if (await p.locator("#toast").count()) await p.evaluate(() => { document.getElementById("toast").hidden = true; }); const bar = p.locator("#usage-bar"); if (await bar.count()) await bar.evaluateAll((x) => x.forEach((e) => e.remove())); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: SHOTS + "/" + n + ".png", fullPage: true }); };

(async () => {
  const rules = fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8"); await publish(rules);
  F.serve(ROOT, { notice: ymd(-9), start: ymd(-1), join: ymd(0) }, 8851); F.serve(ROOT, { notice: ymd(-9), start: ymd(-1), join: ymd(1) }, 8852); F.serve(ROOT, { notice: ymd(-9), start: ymd(-1) }, 8853);
  const b = await F.browser(), run = async (n, port, fn, opt) => { const only = process.env.ONLY; if (only && !n.includes(only)) return; await clear(); const p = await F.newPage(b, opt); await F.open(p, port); await noToast(p); try { await fn(p); } catch (e) { t(n + ": 끝까지 진행", false, [String(e).slice(0, 300), (String(e.stack).match(/join_flow.js:\d+:\d+/g) || [])[0], p.url(), (await text(p)).slice(0, 300)]); await p.screenshot({ path: SHOTS + "/fail_join.png" }); } t(n + ": 화면 오류와 바깥 요청 없음", !p.errs.length && !p.out.length, [p.errs, p.out]); await p.context().close(); };
  try {
    await run("꺼 둔 상태", 8853, async (p) => { await go(p, "signup"); t("START가 비어 있으면 예전 가입 화면", (await p.locator("#su-id").count()) === 1 && !(await p.locator("#jn-name").count())); });
    await run("시행일 전", 8852, async (p) => { await go(p, "signup"); t("START 전날에는 예전 가입 화면", (await p.locator("#su-id").count()) === 1); });

    await run("처음부터 끝까지", 8851, async (p) => {
      await go(p, "signup"); await p.waitForSelector("#jn-name"); await shot(p, "join1_pc");
      await p.click('#jn-form [type="submit"]'); let s = await text(p);
      t("1단계: 빈칸과 필수 동의를 알려 줌", ["이름을 입력해", "생년월일을 입력해", "성별을 선택해", "이메일 형식으로", "이용약관에 동의해", "개인정보 수집·이용에 동의해"].every((x) => s.includes(x)), s);
      await step1(p, "haneul@example.com", { birth: birth(19, 1) }); await p.click('#jn-form [type="submit"]'); t("1단계: 만 19세 생일 하루 전이면 가입할 수 없음", (await text(p)).includes("만 19세 이상만") && !(await accounts()).length);
      await p.fill("#jn-birth", "20000231"); await p.click('#jn-form [type="submit"]'); t("1단계: 없는 날짜는 받지 않음", (await text(p)).includes("생년월일 8자리"));
      await p.fill("#jn-birth", birth(19)); await p.click('[aria-controls="jn-basic-body"]'); s = await p.locator("#jn-basic-body").innerText();
      t("'보기': 항목·목적·보유 기간·거부할 권리와 그 결과", ["이름", "생년월일", "성별", "보유 기간", "탈퇴하거나 동의를 철회할 때까지", "저장하지 않음", "동의하지 않으실 수 있습니다", "가입하실 수 없습니다"].every((x) => s.includes(x)), s);
      await p.click('[aria-controls="jn-basic-body"]'); await p.click('[aria-controls="jn-terms-body"]'); t("'보기': 이용약관 전문", (await p.locator("#jn-terms-body").innerText()).includes("제1조")); await p.click('[aria-controls="jn-terms-body"]');
      await send(p); await shot(p, "join2_pc");
      let u = await who("haneul@example.com"); t("2단계: 계정에는 이메일만 있고 이름·성별은 서버에 없음", u && !u.emailVerified && !u.displayName && !(await list("users")).length, u);
      const ss = await p.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage)]); t("생년월일은 어디에도 남기지 않고, 이름은 창을 닫으면 사라지는 곳에만", !ss.join().includes(birth(19)) && !ss[0].includes("김하늘") && ss[1].includes("김하늘"), ss);
      await p.click("#jn-check"); await p.waitForTimeout(800); t("2단계: 누르기 전에는 넘어가지 않음", (await text(p)).includes("아직 인증되지 않았습니다"));
      await p.reload(); await p.waitForSelector("#jn-check"); await noToast(p); t("2단계: 새로고침해도 이어짐", (await text(p)).includes("haneul@example.com"));
      await click("haneul@example.com"); await p.waitForSelector("#jn-id", { timeout: 15000 }); t("2단계: 링크를 누르면 저절로 넘어감", true); await shot(p, "join3_pc");
      await p.fill("#jn-id", "ab"); await p.click('#jn-form [type="submit"]'); t("3단계: 아이디와 비밀번호 확인", (await text(p)).includes("4~20자로") && (await text(p)).includes("비밀번호는 8자 이상"));
      await step3(p, "haneul_id", "하늘이"); await p.check("#jn-goal"); await p.check('#jn-goals input[value="stress"]'); await p.fill("#jn-free", "푹 쉬기"); await shot(p, "join3_open_pc"); await join(p);
      u = await who("haneul@example.com"); const d = await doc("users/" + u.localId);
      t("가입: 게임 화면으로 가고 로그인됨", p.url().endsWith("#games") && (await p.evaluate(() => OnOff.State.user.loginId)) === "haneul_id");
      t("가입: 별명·성별·동의 저장", d && d.name === "하늘이" && d.gender === "f" && d.adult === true && !!d.consents.basic && !!d.consents.profile && d.consents.sensitive === "" && d.consents.research === "" && d.goals.join() === "stress" && !JSON.stringify(d).includes("김하늘"), d);
      t("가입: 이름은 따로 둔 문서에만", (await doc("users/" + u.localId + "/private/basic")).name === "김하늘"); t("가입: 성별 통계 1명", ((await doc("stats/gender")) || {}).f === 1); t("가입: 임시 기록을 지움", (await p.evaluate(() => localStorage.getItem("onoff-join") || sessionStorage.getItem("onoff-join-info"))) === null);
      const log = (await list("users/" + u.localId + "/consentLog")).map((x) => x.item + ":" + x.granted).sort().join(); t("가입: 동의 기록", log === "basic:true,profile:true,research:false,sensitive:false,terms:true", log);
      // 마이페이지
      await go(p, "mypage"); await p.waitForFunction(() => document.querySelector("#mp-real") && !document.querySelector("#mp-real").disabled); await p.locator("#sec-account").screenshot({ path: SHOTS + "/join_mypage_pc.png" });
      t("마이페이지: 이름·성별·별명", (await p.inputValue("#mp-real")) === "김하늘" && (await p.inputValue("#mp-name")) === "하늘이" && (await p.isChecked('#basic-form [value="f"]'))); t("마이페이지: 추천 칸에 성별을 다시 묻지 않음", !(await p.locator('#more-form [name="gender"]').count()) && (await p.locator("#sec-goals").innerText()).includes("맞춤 추천"));
      await p.fill("#mp-real", "김바다"); await p.click('#basic-form .choice:has([value="m"])'); await p.click('#basic-form [type="submit"]'); await p.waitForTimeout(700); let st = await doc("stats/gender");
      t("마이페이지: 고치면 통계도 옮겨짐", (await doc("users/" + u.localId)).gender === "m" && (await doc("users/" + u.localId + "/private/basic")).name === "김바다" && st.f === 0 && st.m === 1, st);
      await p.click("#more-off"); await p.waitForSelector("#mp-profile"); let x = await doc("users/" + u.localId); t("추천 동의 철회: 목표만 지우고 성별은 남음", x.gender === "m" && !x.goals.length && !x.goalsFree && x.consents.profile === "" && !!x.consents.basic, x);
      await p.click("#sec-account details summary"); await p.click("#basic-off"); await p.waitForFunction(() => !document.querySelector("#basic-form")); x = await doc("users/" + u.localId); st = await doc("stats/gender");
      t("기본정보 동의 철회: 이름·성별을 지우고 통계에서 뺌", x.gender === "" && x.consents.basic === "" && !(await doc("users/" + u.localId + "/private/basic")) && st.m === 0 && st.f === 0, [x, st]);
      await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user); await p.waitForTimeout(600); t("철회한 뒤에도 계정을 쓸 수 있고 다시 묻는 창이 없음", !(await p.locator("dialog.reask").count())); await go(p, "mypage"); await p.click("#leave-btn"); await p.check("#leave-ok"); await p.fill("#leave-pw", PW); await p.click("#leave-go"); await p.waitForFunction(() => !OnOff.State.user, null, { timeout: 20000 }); await p.waitForTimeout(500);
      t("탈퇴: 계정과 기록이 모두 사라짐", !(await accounts()).length && !(await list("users")).length && !(await list("ids")).length, await accounts());
    });

    await run("아이디 로그인과 탈퇴", 8851, async (p) => {
      await go(p, "signup"); await step1(p, "bada@example.com", { gender: "m" }); await send(p); await click("bada@example.com"); await step3(p, "bada_id"); await join(p); const u = await who("bada@example.com");
      t("별명을 비우면 아이디가 보임", (await doc("users/" + u.localId)).name === "bada_id"); await p.evaluate(() => OnOff.State.logout()); await go(p, "login"); await p.fill("#li-id", "bada_id"); await p.fill("#li-pw", PW); await p.click('#login-form [type="submit"]'); await p.waitForFunction(() => OnOff.State.user && location.hash === "#games"); t("아이디로 다시 로그인", true);
      await go(p, "mypage"); await p.click("#leave-btn"); await p.check("#leave-ok"); await p.fill("#leave-pw", PW); await p.click("#leave-go"); await p.waitForFunction(() => !OnOff.State.user, null, { timeout: 20000 }); await p.waitForTimeout(500);
      const st = await doc("stats/gender"); t("탈퇴: 이름 문서와 통계에서도 빠짐", st.m === 0 && !(await doc("users/" + u.localId + "/private/basic")) && !(await accounts()).length, st);
    });

    await run("취소와 주소 바꾸기", 8851, async (p) => {
      await go(p, "signup"); await step1(p, "wrong@example.com"); await send(p); await p.click("#jn-change"); await p.waitForSelector("#jn-name"); t("이메일 바꾸기: 이름과 성별은 남아 있음", (await p.inputValue("#jn-name")) === "김하늘" && (await p.isChecked('[name="gender"][value="f"]')));
      await step1(p, "right@example.com"); await send(p); t("이메일 바꾸기: 앞의 계정은 지움", (await people()).map((a) => a.email).join() === "right@example.com", await people());
      await p.click("#jn-cancel"); await p.waitForFunction(() => location.hash === "#home"); t("가입 취소: 계정과 임시 기록을 지움", !(await people()).length && (await p.evaluate(() => localStorage.getItem("onoff-join") || sessionStorage.getItem("onoff-join-info"))) === null);
      await go(p, "signup"); await step1(p, "old@example.com"); await send(p); await p.evaluate(() => { const j = JSON.parse(localStorage.getItem("onoff-join")); j.at -= 2 * 864e5; localStorage.setItem("onoff-join", JSON.stringify(j)); }); await p.reload(); await p.waitForSelector("#jn-name"); t("하루가 지난 미완성 가입은 다시 올 때 지움", !(await people()).length);
    });

    await run("이미 가입된 이메일", 8851, async (p) => {
      await go(p, "signup"); await step1(p, "dup@example.com"); await send(p); await click("dup@example.com"); await step3(p, "dup_id"); await join(p); await p.evaluate(() => OnOff.State.logout()); await p.waitForTimeout(300);
      await go(p, "signup"); await step1(p, "DUP@example.com"); const n0 = (await mails("dup@example.com", "PASSWORD_RESET")).length; await send(p); t("같은 화면이 나오고 재설정 메일이 감", (await text(p)).includes("인증 메일을 보냈습니다") && (await mails("dup@example.com", "PASSWORD_RESET")).length === n0 + 1);
      await p.click("#jn-check"); await p.waitForTimeout(500); t("넘어가지 않음", !(await p.locator("#jn-id").count())); await p.click("#jn-cancel"); await p.waitForTimeout(500); t("취소해도 원래 계정은 그대로", !!(await who("dup@example.com")));
      await go(p, "signup"); await step1(p, "new@example.com"); await send(p); await click("new@example.com"); await step3(p, "dup_id"); await p.click('#jn-form [type="submit"]'); await p.waitForFunction(() => document.querySelector("#jn-id-err").textContent.includes("사용 중")); t("쓰고 있는 아이디는 알려 줌", true);
      await p.fill("#jn-id", "dup_id2"); await join(p); t("아이디를 바꿔 다시 가입됨", (await p.evaluate(() => OnOff.State.user.loginId)) === "dup_id2");
    });

    await run("하다 만 계정", 8851, async (p) => {
      await go(p, "signup"); await step1(p, "half@example.com"); await send(p); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await p.waitForSelector("#jn-name");   // 다른 기기로 온 것과 같음
      await step1(p, "half@example.com"); await send(p); await p.evaluate(() => sessionStorage.clear()); const c = (await mails("half@example.com", "PASSWORD_RESET")).pop(); await p.goto("http://127.0.0.1:8851/index.html?mode=resetPassword&oobCode=" + c.oobCode); await p.waitForSelector("#ac-pw"); await p.fill("#ac-pw", "newpass99"); await p.fill("#ac-pw2", "newpass99"); await p.click('#ac-form [type="submit"]');
      await p.waitForFunction(() => document.querySelector("#main").innerText.includes("아직 가입을 마치지 않은")); await p.click("#main .btn"); await p.waitForSelector("#jn-name"); t("재설정 메일로 들어오면 이어서 가입", (await p.inputValue("#jn-email")) === "half@example.com" && !(await p.evaluate(() => OnOff.State.user)));
      await step1(p, "half@example.com"); await send(p, "#jn-id"); await step3(p, "half_id"); await join(p); t("메일을 다시 받지 않고 3단계로 가서 가입을 마침", (await p.evaluate(() => OnOff.State.user.loginId)) === "half_id");
    });

    await run("관리 화면과 규칙", 8851, async (p) => {
      await go(p, "signup"); await step1(p, "boss@example.com"); await send(p); await click("boss@example.com"); await step3(p, "boss_id"); await join(p); const me = (await who("boss@example.com")).localId;
      await fetch(FS + "/stats/gender", { method: "PATCH", headers: OWN, body: JSON.stringify({ fields: { f: { integerValue: 7 }, m: { integerValue: 2 } } }) });
      const tryIt = (fn, a) => p.evaluate(async ([src, x]) => { const db = firebase.firestore(), FV = firebase.firestore.FieldValue, uid = firebase.auth().currentUser.uid; try { await new Function("db", "FV", "uid", "x", "return (" + src + ")")(db, FV, uid, x); return "ok"; } catch (e) { return e.code; } }, [fn, a]);
      t("규칙: 통계는 관리자가 아니면 못 읽음", (await tryIt("db.doc('stats/gender').get()")) === "permission-denied"); t("규칙: 통계만 따로 올릴 수 없음", (await tryIt("db.doc('stats/gender').update({ f: FV.increment(1) })")) === "permission-denied");
      t("규칙: 성별을 바꾸며 수를 부풀릴 수 없음", (await tryIt("(() => { const b = db.batch(); b.update(db.doc('users/' + uid), { gender: 'm' }); b.update(db.doc('stats/gender'), { m: FV.increment(5), f: FV.increment(-1) }); return b.commit(); })()")) === "permission-denied");
      t("규칙: 기본정보 동의가 있는데 성별을 비울 수 없음", (await tryIt("db.doc('users/' + uid).update({ gender: '' })")) === "permission-denied"); t("규칙: 이름 문서에 다른 칸을 못 넣음", (await tryIt("db.doc('users/' + uid + '/private/basic').update({ birth: '20000101' })")) === "permission-denied"); t("규칙: 이름 문서는 하나뿐", (await tryIt("db.doc('users/' + uid + '/private/more').set({ name: 'a', updatedAt: FV.serverTimestamp() })")) === "permission-denied");
      await fetch(FS + "/admins/" + me, { method: "PATCH", headers: OWN, body: JSON.stringify({ fields: { ok: { booleanValue: true } } }) });
      await fetch(FS + "/users/other/private/basic", { method: "PATCH", headers: OWN, body: JSON.stringify({ fields: { name: { stringValue: "남의 이름" } } }) }); t("규칙: 관리자도 남의 이름은 못 읽음", (await tryIt("db.doc('users/other/private/basic').get({ source: 'server' })")) === "permission-denied");
      await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user && OnOff.State.user.admin); await go(p, "admin"); await p.waitForSelector(".us-join"); const s = await p.locator(".us-join").innerText(); t("관리 화면: 합계만, 3명 미만은 가림", s.includes("7명") && s.includes("적음") && !s.includes("2명"), s); await p.locator(".us-join").screenshot({ path: SHOTS + "/join_stats_pc.png" });
      // 이메일을 확인하지 않은 계정은 새 가입을 저장할 수 없음
      const r = await p.evaluate(async () => { const a = firebase.initializeApp(firebase.app().options, "x"); a.auth().useEmulator("http://127.0.0.1:9099", { disableWarnings: true }); a.firestore().useEmulator("127.0.0.1", 8085); const c = await a.auth().createUserWithEmailAndPassword("raw@example.com", "abcd1234"); try { await a.firestore().doc("users/" + c.user.uid).set({ name: "a", gender: "f", adult: true, goals: [], goalsFree: "", consents: { terms: "1", privacy: "1", research: "", basic: "1" }, joined: "1", createdAt: firebase.firestore.FieldValue.serverTimestamp() }); return "ok"; } catch (e) { return e.code; } });
      t("규칙: 이메일을 확인하지 않으면 새 가입을 저장할 수 없음", r === "permission-denied", r);
    });

    await run("휴대폰", 8851, async (p) => {
      await go(p, "signup"); await p.waitForSelector("#jn-name"); await shot(p, "join1_m"); const wide = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); t("휴대폰 1단계: 옆으로 넘치지 않음", await wide());
      await step1(p, "phone@example.com"); await p.click('[aria-controls="jn-basic-body"]'); t("휴대폰 '보기': 옆으로 넘치지 않음", await wide()); await shot(p, "join1_open_m"); await p.click('[aria-controls="jn-basic-body"]'); await send(p); await shot(p, "join2_m"); await click("phone@example.com"); await p.waitForSelector("#jn-id", { timeout: 15000 }); await shot(p, "join3_m"); t("휴대폰 3단계: 옆으로 넘치지 않음", await wide());
      await p.check("#jn-goal"); for (const k of ["goal", "sens", "res"]) await p.click(`[aria-controls="jn-${k}-body"]`); t("선택 동의 전문도 넘치지 않음", await wide()); await shot(p, "join3_open_m"); await p.click("#jn-cancel"); await p.waitForTimeout(600); await go(p, "reset"); await shot(p, "join_reset_m"); await go(p, "login"); await shot(p, "join_login_m");
    }, PHONE);
  } finally { await b.close(); process.exit(process.exitCode || 0); }
})();
