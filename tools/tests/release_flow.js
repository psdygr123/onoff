/* 시행 순서 시험: 알림 기간·시행일·규칙 게시 전후·이용 기록 보류를 진짜 브라우저와 내 컴퓨터 안의 가짜 서버로 확인합니다(실제 서버에는 닿지 않음).
   준비와 실행은 usage_flow.js 와 같고, 옛 규칙 파일이 하나 더 필요합니다: OLD_RULES=<지금 게시된 규칙 파일> node tools/tests/release_flow.js */
const fs = require("fs"), path = require("path");
const { serve, list, clear, ymd, t, SHOTS, ROOT, browser, newPage, open, reg, joinedLongAgo } = require("./usage_flow.js");
const RULES = { old: fs.readFileSync(process.env.OLD_RULES, "utf8"), new: fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8") };
const publish = async (k) => { const r = await fetch("http://127.0.0.1:8085/emulator/v1/projects/onandoffdb:securityRules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: RULES[k] }] } }) }); if (!r.ok) throw new Error("규칙을 바꾸지 못함: " + await r.text()); };
const go = async (p, h) => { await p.evaluate((x) => { location.hash = "#" + x; }, h); await p.waitForTimeout(250); };
const text = (p) => p.locator("#main").innerText();
const out = (p) => p.evaluate(() => OnOff.State.logout()).then(() => p.waitForTimeout(600));
const PW = "abcd1234";
const playOnce = async (p) => { await go(p, "play-autelia"); await p.waitForSelector("#stage iframe"); const f = await (await p.$("#stage iframe")).contentFrame(); await f.waitForFunction(() => window.AU && AU.main && AU.G && AU.G.S && AU.Telemetry, null, { timeout: 40000 }); await f.waitForTimeout(500); await go(p, "games"); await p.waitForTimeout(900); };
const verifyMail = async (mail) => { const r = await (await fetch("http://127.0.0.1:9099/emulator/v1/projects/onandoffdb/oobCodes")).json(), c = r.oobCodes.filter((x) => x.email === mail && x.requestType === "VERIFY_EMAIL").pop(); if (!c) return false; await fetch(c.oobLink); return true; };
const agree = async (p) => { for (const k of ["adult", "terms"]) await p.check("#su-" + k); };   // 필수 정보는 동의란이 아니라 안내
// 로그인 단추를 누르고, 로그인 뒤 저절로 옮겨 가는 것까지 기다림
const login = async (p, id, pw) => { await go(p, "login"); await p.fill("#li-id", id); await p.fill("#li-pw", pw || PW); await p.click('#login-form [type="submit"]'); await p.waitForFunction(() => OnOff.State.user && location.hash !== "#login", null, { timeout: 20000 }); await p.waitForTimeout(300); };
// 지금 쓰는 가입 화면(4단계)
async function oldSignup(p, name) {
  await go(p, "signup"); await p.fill("#su-email", name + "@example.com"); await p.fill("#su-pw", PW); await p.fill("#su-pw2", PW); await p.click('[data-su="next"]');
  await p.fill("#su-name", name); await p.click('input[name="gender"]'); await p.check("#su-adult"); await p.click('[data-su="next"]'); await p.click('[data-su="next"]');
  await p.check("#su-terms"); await p.check("#su-privacy"); await p.click('[data-su="done"]'); await p.waitForFunction(() => OnOff.State.user, null, { timeout: 15000 });
}
async function idSignup(p, id, mail) {
  await go(p, "signup"); await p.waitForTimeout(400); await p.fill("#su-id", id); await p.fill("#su-pw", PW); await p.fill("#su-pw2", PW); await p.fill("#su-email", mail); await p.click('[data-su="next"]');
}
(async () => {
  await clear();
  const NOTICE = { notice: ymd(-1), start: ymd(6) }, ON = { notice: ymd(-9), start: ymd(-1) };
  // 파일에 날짜가 아직 없으면(올리기 전) 보기 날짜로 시험하고, 이름과 이메일 칸은 '공개 전에 채움'으로 남아 있는지만 봄
  const src = fs.readFileSync(path.join(ROOT, "js/usage.js"), "utf8"), shipped = /const PLAN = \{ notice: "([\d-]+)", start: "([\d-]+)", hold: (\w+)(?:, fixed: "([\d-]*)")? \}/.exec(src);
  const plan = shipped || ["", "2031-03-02", "2031-03-09", "false"], filled = !/const NEXT = \{ rep: "",/.test(fs.readFileSync(path.join(ROOT, "js/views.js"), "utf8"));
  t(shipped ? "올릴 준비: 날짜와 이름·이메일이 모두 적힘" : "올리기 전: 날짜와 이름·이메일이 모두 비어 있음", shipped ? filled : !filled && /const PLAN = \{ notice: "", start: "", hold: false \};/.test(src));
  serve(ROOT, shipped ? "shipped" : { notice: plan[1], start: plan[2], hold: false }, 8821); serve(ROOT, NOTICE, 8822); serve(ROOT, ON, 8823); serve(ROOT, Object.assign({ hold: true }, ON), 8824); serve(ROOT, null, 8825); serve(ROOT, Object.assign({ hold: true }, NOTICE), 8826);
  const b = await browser();
  const run = async (label, port, fn, opt, clock) => { const p = await newPage(b, opt); try { if (clock) await p.clock.install({ time: new Date(clock) }); await open(p, port); await fn(p); t(label + ": 화면 오류 없음", !p.errs.length, p.errs); t(label + ": 바깥 서버로 나간 요청 없음", !p.out.length, p.out); } catch (e) { t(label + ": 끝까지 실행", false, String(e).slice(0, 400)); await p.screenshot({ path: SHOTS + "/fail_" + label.replace(/\W+/g, "_") + ".png" }).catch(() => {}); } finally { await p.context().close(); } };
  const views = async (p) => { const r = {}; for (const h of ["login", "signup", "reset", "terms", "contact", "about", "home"]) { await go(p, h); r[h] = await p.locator("#main").innerHTML(); } return r; };
  try {
    /* 1) 규칙을 아직 게시하지 않은 알림 기간 */
    await publish("old");
    await run("알림·옛 규칙", 8822, async (p) => {
      t("알림: 띠에 시행일이 적힘", (await p.locator("#usage-bar").innerText()).includes("변경 예정"));
      await oldSignup(p, "olduser"); t("알림·옛 규칙: 지금 가입 화면으로 가입됨", await p.evaluate(() => OnOff.State.user.name === "olduser" && !OnOff.State.user.needVerify && !!OnOff.State.user.gender));
      await playOnce(p); t("알림·옛 규칙: 이용 기록 없음", (await list("usage")).length === 0);
      await go(p, "mypage"); await p.click("#usage-off"); await p.waitForSelector("#usage-on"); t("알림·옛 규칙: 끄기가 이 기기에 적용됨", (await text(p)).includes("지금: 기록하지 않음"));
      await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user); await go(p, "mypage"); t("알림·옛 규칙: 다시 열어도 꺼져 있음", (await p.locator("#usage-on").count()) === 1);
      await publish("new"); await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user && OnOff.State.user.consents.usage, null, { timeout: 15000 }); t("규칙을 게시하면 끄기가 계정에도 적힘", true); await publish("old");
    });
    /* 2) 시행일이 됐는데 규칙이 아직 게시되지 않음 */
    await run("시행·옛 규칙", 8823, async (p) => {
      await idSignup(p, "minji01", "late@example.com").catch(() => {});
      t("시행·옛 규칙: 아이디 칸 대신 이름 칸", await p.evaluate(() => document.querySelector("#su-id-box").hidden && !document.querySelector("#su-name-box").hidden));
      await p.screenshot({ path: SHOTS + "/signup_norules.png" });
      await p.fill("#su-name", "늦은사람"); await p.fill("#su-pw", PW); await p.fill("#su-pw2", PW); await p.fill("#su-email", "late@example.com"); await p.click('[data-su="next"]'); await agree(p); await p.click('[data-su="done"]'); await p.waitForFunction(() => OnOff.State.user, null, { timeout: 15000 });
      t("시행·옛 규칙: 이메일 계정으로 가입되고 바로 게임 가능", await p.evaluate(() => { const u = OnOff.State.user; return u.name === "늦은사람" && !u.loginId && !u.needVerify && !u.gender && !u.goals.length; }));
      await playOnce(p); t("시행·옛 규칙: 게임은 되고 이용 기록은 남지 않음", (await list("usage")).length === 0);
      await p.evaluate(() => OnOff.State.setSave("maze", { label: "3단계", percent: 20 })); await p.waitForTimeout(500);
      await out(p); await login(p, "late@example.com"); t("시행·옛 규칙: 이메일로 다시 로그인", true);
      await joinedLongAgo("olduser"); await out(p); await login(p, "olduser@example.com"); await go(p, "mypage"); const m = await text(p); t("시행·옛 규칙: 예전 회원 로그인과 마이페이지", m.includes("olduser") && m.includes("예전에 적으신 내용") && (await p.locator("#old-ask").count()) === 0 && (await p.locator("dialog.reask").count()) === 0, m.slice(0, 200));
      await out(p); await go(p, "login"); await p.fill("#li-id", "nobody01"); await p.fill("#li-pw", PW); await p.click('#login-form [type="submit"]'); await p.waitForSelector("#login-summary.show"); t("시행·옛 규칙: 없는 아이디로 로그인하면 안내", true);
    });
    /* 3) 규칙을 게시한 알림 기간: 가입은 지금 그대로 */
    await publish("new");
    await run("알림·새 규칙", 8822, async (p) => { await oldSignup(p, "olduser2"); t("알림·새 규칙: 지금 가입 화면으로 가입됨", await p.evaluate(() => OnOff.State.user.name === "olduser2" && !OnOff.State.user.loginId)); await playOnce(p); t("알림·새 규칙: 이용 기록 없음", (await list("usage")).length === 0);
      await go(p, "mypage"); await p.click("#leave-btn"); t("알림: 탈퇴 화면은 지금 그대로(비밀번호 칸 없음)", (await p.locator("#leave-pw").count()) === 0); await p.check("#leave-ok"); await p.click("#leave-go"); await p.waitForFunction(() => !OnOff.State.user, null, { timeout: 15000 }); t("알림: 탈퇴됨", true); });
    await run("알림 화면 비교", 8822, async (p) => { const q = await newPage(b); await open(q, 8825); const A = await views(p), B = await views(q); const note = (h) => h.replace(/<div class="note"><strong>동의와 별도로[\s\S]*?<\/div>/, ""); for (const k of Object.keys(A)) t("알림 기간의 " + k + " 화면이 꺼진 상태와 같음", note(A[k]) === B[k]); await q.context().close(); });
    /* 4) 규칙을 게시한 시행일 */
    await run("시행·새 규칙", 8823, async (p) => {
      await idSignup(p, "minji01", "minji@example.com"); await agree(p); t("시행: 가입 화면에 이용 기록 안내", (await text(p)).includes("동의와 별도로 기록하는 정보")); await p.click('[data-su="done"]'); await p.waitForFunction(() => location.hash === "#verify", null, { timeout: 20000 }); t("시행: 아이디로 가입하면 메일 확인 화면", (await text(p)).includes("메일함을 확인해 주세요"));
      await go(p, "play-autelia"); t("시행: 확인 전에는 게임을 열 수 없음", await p.evaluate(() => location.hash === "#verify"));
      t("시행: 확인 메일이 감", await verifyMail("minji@example.com")); await p.click("#vf-check"); await p.waitForFunction(() => location.hash !== "#verify", null, { timeout: 20000 });
      await playOnce(p); t("시행: 이용 기록이 남음", (await list("usage")).length === 1, await list("usage")); t("시행: 이용 기록에 아이디가 없음", !JSON.stringify(await list("usage")).includes("minji"));
      await go(p, "mypage"); t("시행: 마이페이지에 아이디", (await text(p)).includes("minji01"));
      await out(p); await go(p, "login"); await p.fill("#li-id", "minji01"); await p.fill("#li-pw", "wrong1234"); await p.click('#login-form [type="submit"]'); await p.waitForSelector("#login-summary.show"); t("시행: 틀린 비밀번호는 거절", !(await p.evaluate(() => !!OnOff.State.user)));
      await p.fill("#li-pw", PW); await p.click('#login-form [type="submit"]'); await p.waitForFunction(() => OnOff.State.user && location.hash !== "#login", null, { timeout: 20000 }); await p.waitForTimeout(300); t("시행: 아이디로 로그인", true);
      const uid = await p.evaluate(() => OnOff.State.user.id);
      t("시행: 필수 정보 안내는 동의로 적지 않음", await p.evaluate(async (u) => { const q = await firebase.firestore().collection("users/" + u + "/consentLog").get(); return q.docs.map((d) => d.data().item).sort().join() === "profile,research,sensitive,terms"; }, uid));
      await p.evaluate((u) => new Promise((ok, no) => { const id = "11111111-aaaa-bbbb-cccc-000000000001"; localStorage.setItem("autelia.save:onoff:" + u + ":autelia", JSON.stringify({ photoId: id })); localStorage.setItem("autelia.survey:onoff:" + u + ":autelia", "{}"); localStorage.setItem("autelia.save:onoff:other:autelia", "{}"); const q = indexedDB.open("autelia-private-activity-photos", 1); q.onupgradeneeded = () => q.result.createObjectStore("photos"); q.onerror = no; q.onsuccess = () => { const db = q.result, tx = db.transaction("photos", "readwrite"); tx.objectStore("photos").put(new Blob(["x"]), id); tx.objectStore("photos").put(new Blob(["y"]), "22222222-aaaa-bbbb-cccc-000000000002"); tx.oncomplete = () => { db.close(); ok(); }; }; }), uid);
      await go(p, "mypage"); await p.click("#leave-btn"); await p.check("#leave-ok"); await p.fill("#leave-pw", "wrong1234"); await p.click("#leave-go"); await p.waitForFunction(() => /맞지 않습니다/.test(document.querySelector("#leave-pw-err").textContent), null, { timeout: 15000 }); t("시행: 탈퇴 비밀번호가 틀리면 아무것도 지우지 않음", (await list("usage")).length === 1);
      await p.fill("#leave-pw", PW); await p.click("#leave-go"); await p.waitForFunction(() => !OnOff.State.user, null, { timeout: 20000 }); await p.waitForTimeout(500); t("시행: 탈퇴하면 아이디·연결 문서·이용 기록까지 지워짐", !(await list("ids")).length && !(await list("idlink")).length && !(await list("usage")).length, [await list("ids"), await list("idlink"), await list("usage")]);
      t("시행: 탈퇴하면 이 기기의 게임 저장·마음 점검·내 사진이 지워지고 다른 계정 것은 남음", await p.evaluate((u) => new Promise((ok) => { const left = Object.keys(localStorage).filter((k) => k.includes(u)); const q = indexedDB.open("autelia-private-activity-photos", 1); q.onsuccess = () => { const r = q.result.transaction("photos").objectStore("photos").getAllKeys(); r.onsuccess = () => { q.result.close(); ok(!left.length && !!localStorage.getItem("autelia.save:onoff:other:autelia") && r.result.join() === "22222222-aaaa-bbbb-cccc-000000000002"); }; }; }), uid));
      await go(p, "privacy"); const pv = await text(p); t("시행: 이전 처리방침을 기간과 함께 볼 수 있음", pv.includes("2026년 11월 30일 ~ ") && await p.evaluate(() => { const d = document.querySelector("#policy-old"); return !!d && /대검찰청 1301/.test(d.textContent) && /\[필수\] 회원 가입/.test(d.textContent) && !/게임 개선용 이용 기록/.test(d.textContent); }));
    });
    await run("시행·겹치는 아이디", 8823, async (p) => { await idSignup(p, "same_id", "a1@example.com"); await agree(p); await p.click('[data-su="done"]'); await p.waitForFunction(() => location.hash === "#verify", null, { timeout: 20000 }); await out(p); await idSignup(p, "same_id", "a2@example.com"); await p.waitForTimeout(500); t("시행: 이미 있는 아이디는 막힘", (await p.locator("#su-id-err").innerText()).includes("이미 쓰고 있는")); });
    await run("시행·예전 회원", 8823, async (p) => { await reg(p, "legacy", false); await p.evaluate(() => OnOff.State.updateUser({ gender: "f", goals: ["stress"] })); await p.waitForTimeout(400); await joinedLongAgo("legacy"); await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user); await go(p, "mypage"); await p.waitForSelector("dialog.reask"); await p.keyboard.press("Escape"); t("시행: 예전 정보 지우기 단추", (await p.locator("#old-clear").count()) === 1); await p.click("#old-clear"); await p.waitForTimeout(500); t("시행: 예전 정보가 지워짐", await p.evaluate(() => !OnOff.State.user.gender && !OnOff.State.user.goals.length)); await playOnce(p); t("시행: 예전 회원도 이용 기록이 남음", (await list("usage")).length === 1); await p.evaluate(() => OnOff.State.deleteAccount()); });
    /* 5) 이용 기록만 보류 */
    await run("보류", 8824, async (p) => {
      t("보류: 띠에 미루었다고 적힘", (await p.locator("#usage-bar").innerText()).includes("시작을 미루었고")); await go(p, "privacy"); t("보류: 처리방침 맨 위에 미루었다고 적힘", (await text(p)).includes("시작을 미루었습니다"));
      await idSignup(p, "holdme", "hold@example.com"); await agree(p); t("보류: 가입 화면에 이용 기록 안내 없음", !(await text(p)).includes("동의와 별도로 기록하는 정보")); await p.click('[data-su="done"]'); await p.waitForFunction(() => location.hash === "#verify", null, { timeout: 20000 }); await verifyMail("hold@example.com"); await p.click("#vf-check"); await p.waitForFunction(() => location.hash !== "#verify", null, { timeout: 20000 });
      const n = (await list("usage")).length; await playOnce(p); t("보류: 아이디 가입은 되고 이용 기록은 남지 않음", (await list("usage")).length === n); await go(p, "mypage"); t("보류: 마이페이지에도 미루었다고 적힘", (await text(p)).includes("시작을 미루어 기록하지 않음"));
    });
    await run("보류·알림", 8826, async (p) => { t("보류·알림: 띠에 미루었다고 적힘", (await p.locator("#usage-bar").innerText()).includes("시작을 미루었고")); });
    /* 6) 파일에 적힌 날짜 그대로, 시계만 바꿔 봄 */
    {
      const [, n, s] = plan, T = (d, h) => d + "T" + h + "+09:00", day = (d, k) => new Date(Date.parse(T(d, "12:00:00")) + k * 864e5).toISOString().slice(0, 10);
      t("날짜: 마지막으로 알린 날과 시행일 사이에 꽉 찬 7일", Date.parse(s) - Date.parse(plan[4] || n) >= 8 * 864e5, plan.slice(1));
      await run("날짜: 알리기 전날", 8821, async (p) => { t("알리기 전날 23:50: 띠 없음", (await p.locator("#usage-bar").count()) === 0); await go(p, "privacy"); t("알리기 전날: 비교표 없음", !(await text(p)).includes("변경 안내")); }, null, T(day(n, -1), "23:50:00"));
      await run("날짜: 알리는 날", 8821, async (p) => { t("알리는 날: 띠", (await p.locator("#usage-bar").innerText()).includes("변경 예정")); await go(p, "contact"); t("알리는 날: 문의 화면은 아직 예전 것", !(await text(p)).includes("@")); await go(p, "privacy"); const x = await text(p); t("알리는 날: 비교표에 이름과 이메일, 빈칸 표시 없음", (filled ? !x.includes("[공개 전에 채움]") : x.includes("[공개 전에 채움]")) && !x.includes("미정"), x.slice(0, 300)); }, null, T(n, "09:00:00"));
      await run("날짜: 시행 직전에 열어 둔 화면", 8821, async (p) => { await go(p, "signup"); t("시행 전날 23:59: 지금 가입 화면", (await p.locator("#su-id").count()) === 0); await p.clock.fastForward(120000); await p.evaluate(() => { location.hash = "#login"; }); await p.waitForFunction(() => window.OnOff && OnOff.App && document.querySelector("#li-id"), null, { timeout: 20000 }); t("자정이 지나 화면을 옮기면 새로 불러와 새 화면", true); }, null, T(day(s, -1), "23:59:00"));
      await run("날짜: 시행일", 8821, async (p) => { t("시행일: 띠", (await p.locator("#usage-bar").innerText()).includes("바뀌었습니다")); await go(p, "contact"); t("시행일: 문의 화면에 이메일과 대표자", filled ? /@/.test(await text(p)) : (await text(p)).includes("[공개 전에 채움]")); await go(p, "signup"); t("시행일: 아이디 가입 화면", (await p.locator("#su-id").count()) === 1 && !(await p.locator('input[name="gender"]').first().isVisible()) && !(await p.isChecked("#su-profile"))); }, null, T(s, "00:00:30"));
      await run("날짜: 31일 뒤", 8821, async (p) => { t("시행 31일 뒤: 띠가 사라지고 비교표는 남음", (await p.locator("#usage-bar").count()) === 0); await go(p, "privacy"); t("시행 31일 뒤: 비교표", (await text(p)).includes("변경 안내")); }, null, T(day(s, 31), "12:00:00"));
    }
  } finally { await publish("new"); await b.close(); }
  console.log(process.exitCode ? "실패한 것이 있음" : "모두 통과"); process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
