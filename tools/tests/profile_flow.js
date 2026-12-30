/* 성별·이용 목표 선택 동의(consents.profile) 시험: 가입(아이디·이메일), 마이페이지, 다시 여쭙는 창, 관리 화면, 서버 규칙. 진짜 브라우저 + 내 컴퓨터 안의 가짜 서버(실제 서버에는 닿지 않음)
   준비와 실행은 release_flow.js 와 같음: OLD_RULES=<지금 게시된 규칙 파일> node tools/tests/profile_flow.js */
const fs = require("fs"), path = require("path"), F = require("./usage_flow.js"), { t, ROOT, SHOTS, ymd, list, put, joinedLongAgo } = F;
const RULES = { old: fs.readFileSync(process.env.OLD_RULES, "utf8"), new: fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8") };
const publish = async (k) => { const r = await fetch("http://127.0.0.1:8085/emulator/v1/projects/onandoffdb:securityRules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: RULES[k] }] } }) }); if (!r.ok) throw new Error(await r.text()); };
const FS = "http://127.0.0.1:8085/v1/projects/onandoffdb/databases/(default)/documents", OWN = { Authorization: "Bearer owner" };
const plain = (v) => (v.arrayValue ? (v.arrayValue.values || []).map(plain) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])) : v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : v.timestampValue || null);
const user = async (name) => { const r = await (await fetch(FS + "/users?pageSize=300", { headers: OWN })).json(), d = (r.documents || []).map((x) => ({ id: x.name.split("/").pop(), ...Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k, plain(v)])) })); return d.find((x) => x.name === name); };
const log = async (id) => { const r = await (await fetch(FS + "/users/" + id + "/consentLog?pageSize=300", { headers: OWN })).json(); return (r.documents || []).map((x) => x.fields.item.stringValue + ":" + x.fields.granted.booleanValue).filter((x) => /^profile/.test(x)).sort().join(); };
const go = async (p, h) => { await p.evaluate((x) => { location.hash = "#" + x; }, h); await p.waitForTimeout(300); }, main = (p) => p.locator("#main").innerText(), PW = "abcd1234", NOW = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
const noToast = (p) => p.addStyleTag({ content: ".toast{display:none!important}" });   // 그림을 가리지 않게
const again = async (p) => { await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user); await noToast(p); await p.waitForTimeout(900); };
const empty = (u) => !!u && !u.gender && !u.goals.length && !u.goalsFree;
async function step1(p, id, byId) { await go(p, "signup"); await p.waitForTimeout(500); await p.fill(byId ? "#su-id" : "#su-name", id); await p.fill("#su-pw", PW); await p.fill("#su-pw2", PW); await p.fill("#su-email", id + "@example.com"); await p.click('[data-su="next"]'); await p.check("#su-adult"); await p.check("#su-terms"); }
async function fillMore(p, root) { await p.click(root + ' input[name="gender"][value="f"]'); await p.check(root + ' input[name="goals"][value="stress"]'); await p.check(root + ' input[name="goals"][value="fun"]'); await p.fill(root + ' textarea', "저녁에 푹 쉬기"); }
const done = async (p, byId) => { await p.click('[data-su="done"]'); await p.waitForFunction((v) => OnOff.State.user && (!v || location.hash === "#verify"), byId, { timeout: 20000 }); await p.waitForTimeout(400); };
const verified = async (p, mail) => { const r = await (await fetch("http://127.0.0.1:9099/emulator/v1/projects/onandoffdb/oobCodes")).json(), c = r.oobCodes.filter((x) => x.email === mail && x.requestType === "VERIFY_EMAIL").pop(); await fetch(c.oobLink); await p.click("#vf-check"); await p.waitForFunction(() => location.hash !== "#verify", null, { timeout: 20000 }); };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

(async () => {
  F.serve(ROOT, { notice: ymd(-9), start: ymd(0) }, 8841); F.serve(ROOT, { notice: ymd(-1), start: ymd(7) }, 8842);
  const b = await F.browser(), run = async (n, port, fn, opt) => { await F.clear(); const p = await F.newPage(b, opt); await F.open(p, port); await noToast(p); try { await fn(p); } catch (e) { t(n + ": 끝까지 진행", false, String(e).slice(0, 500)); await p.screenshot({ path: SHOTS + "/fail_profile.png" }); } t(n + ": 화면 오류와 바깥 요청 없음", !p.errs.length && !p.out.length, [p.errs, p.out]); await p.context().close(); };
  try {
    await publish("new");
    await run("아이디 가입", 8841, async (p) => {
      await step1(p, "with_info", true);
      t("가입: 미리 표시되어 있지 않고 칸도 닫혀 있음", !(await p.isChecked("#su-profile")) && !(await p.locator("#su-more").isVisible()) && !(await p.isChecked("#su-sensitive")) && !(await p.isChecked("#su-research")));
      await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: SHOTS + "/signup_closed_pc.png", fullPage: true });
      await p.check("#su-profile"); t("가입: 동의하면 칸이 열리고 미리 고른 답이 없음", (await p.locator("#su-more").isVisible()) && (await p.locator('#su-more input[name="goals"]:checked').count()) === 0 && (await p.locator('#su-more input[name="gender"]:checked').inputValue()) === "");
      await fillMore(p, "#su-more"); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: SHOTS + "/signup_open_pc.png", fullPage: true }); await done(p, true);
      let u = await user("with_info"); t("가입: 동의하면 내용과 날짜가 저장됨", u.gender === "f" && u.goals.join() === "stress,fun" && u.goalsFree === "저녁에 푹 쉬기" && u.consents.profile === NOW, u); t("가입: 동의 기록이 남음", (await log(u.id)) === "profile:true", await log(u.id)); t("가입: 민감정보·연구 동의는 따로 비어 있음", u.consents.sensitive === "" && u.consents.research === "");
      await verified(p, "with_info@example.com"); await go(p, "mypage"); t("마이페이지: 적은 내용과 동의한 날", (await main(p)).includes(NOW + "에 동의하셨습니다") && (await p.inputValue("#mp-free")) === "저녁에 푹 쉬기"); await p.locator("#sec-goals").screenshot({ path: SHOTS + "/mypage_on_pc.png" });
      await p.fill("#mp-free", "산책"); await p.click('#more-form [type="submit"]'); await p.waitForTimeout(700); u = await user("with_info"); t("마이페이지: 고쳐도 동의한 날과 동의 기록은 그대로", u.goalsFree === "산책" && u.consents.profile === NOW && (await log(u.id)) === "profile:true", u);
      await p.click("#more-off"); await p.waitForSelector("#mp-profile"); u = await user("with_info"); t("철회: 내용과 동의가 함께 지워지고 기록이 남음", empty(u) && u.consents.profile === "" && (await log(u.id)) === "profile:false,profile:true", u); await p.locator("#sec-goals").screenshot({ path: SHOTS + "/mypage_off_pc.png" });
      await again(p); await go(p, "mypage"); t("철회: 다시 열어도 비어 있고 다시 묻지 않음", (await p.locator("#mp-profile").count()) === 1 && (await p.locator("dialog.reask").count()) === 0);
      await p.check("#mp-profile"); await p.click('#more-form [type="submit"]'); t("마이페이지: 아무것도 안 적으면 저장하지 않음", (await user("with_info")).consents.profile === ""); await p.check('#mp-more input[name="goals"][value="self"]'); await p.click('#more-form [type="submit"]'); await p.waitForSelector("#more-off"); u = await user("with_info"); t("마이페이지: 다시 동의", u.goals.join() === "self" && u.consents.profile === NOW && !u.gender);
      await p.click("#leave-btn"); await p.check("#leave-ok"); await p.fill("#leave-pw", PW); await p.click("#leave-go"); await p.waitForFunction(() => !OnOff.State.user, null, { timeout: 20000 }); await p.waitForTimeout(400); t("탈퇴: 프로필이 통째로 지워짐", !(await user("with_info")));
    });
    await run("동의하지 않은 가입", 8841, async (p) => {
      await step1(p, "no_info", true); await p.check("#su-profile"); await fillMore(p, "#su-more"); await p.uncheck("#su-profile"); t("표시를 풀면 칸이 닫힘", !(await p.locator("#su-more").isVisible())); await done(p, true); const u = await user("no_info");
      t("적었다가 표시를 풀면 저장되지 않음", empty(u) && u.consents.profile === "" && (await log(u.id)) === "profile:false", u); await verified(p, "no_info@example.com"); await go(p, "games"); t("동의하지 않아도 가입과 이용이 됨", (await main(p)).includes("게임 둘러보기"));
    });
    /* 예전 회원 */
    const legacy = async (p, name, c) => { await p.evaluate(([n, x]) => OnOff.State.register({ email: n + "@example.com", name: n, gender: "f", goals: ["stress", "growth"], goalsFree: "잘 쉬기", consents: { terms: "2026. 11. 30.", privacy: "2026. 11. 30.", research: x, sensitive: x } }, "abcd1234"), [name, c || ""]); await joinedLongAgo(name); await again(p); };
    await run("예전 회원 세 가지", 8841, async (p) => {
      await legacy(p, "old3", "2026. 11. 30."); await go(p, "games"); await p.waitForSelector("dialog.reask"); t("세 질문이 한 창에, 미리 고른 답 없음", (await p.locator(".rq:visible").count()) === 3 && (await p.locator(".rq input:checked").count()) === 0 && (await p.locator("dialog.reask").innerText()).includes("이용 목표: 스트레스 관리, 자기성장"));
      await p.screenshot({ path: SHOTS + "/reask3_pc.png" }); await p.keyboard.press("Escape"); await go(p, "mypage"); t("나중에: 마이페이지에 세 가지가 적힘", (await p.locator(".reask-note").innerText()).includes("민감정보 처리, 연구 활용과 성별·이용 목표"), await p.locator(".reask-note").innerText()); await p.locator("#sec-goals").screenshot({ path: SHOTS + "/mypage_old_pc.png" });
      t("답하기 전: 내용은 그대로 보관", (await user("old3")).goalsFree === "잘 쉬기"); await p.click("#old-ask"); await p.check('input[name="rq-sensitive"][value="no"]'); await p.check('input[name="rq-research"][value="yes"]'); await p.check('input[name="rq-profile"][value="yes"]'); await p.click('[data-r="save"]'); await p.waitForSelector("dialog.reask", { state: "detached" });
      const u = await user("old3"); t("동의: 내용이 남고 오늘 날짜로 적힘", u.goalsFree === "잘 쉬기" && u.gender === "f" && u.consents.profile === NOW && u.consents.research === NOW && u.consents.sensitive === "" && (await log(u.id)) === "profile:true", u);
      await again(p); await go(p, "games"); t("동의: 다시 묻지 않음", (await p.locator("dialog.reask").count()) === 0);
    });
    await run("예전 회원 휴대폰", 8841, async (p) => {
      await legacy(p, "oldp", "2026. 11. 30."); await go(p, "games"); await p.waitForSelector("dialog.reask"); for (const k of ["sensitive", "research"]) { t("휴대폰: 한 가지씩 " + k, (await p.locator(".rq:visible").count()) === 1 && (await p.locator("#rq-" + k).isVisible()) && !(await p.locator('[data-r="save"]').isVisible())); await p.check(`input[name="rq-${k}"][value="yes"]`); await p.click('[data-r="next"]'); }
      t("휴대폰: 마지막 질문에서 저장", (await p.locator("#rq-profile").isVisible()) && (await p.locator('[data-r="save"]').isVisible()) && !(await p.locator('[data-r="next"]').isVisible()) && (await p.locator('[data-r="prev"]').isVisible()) && (await p.locator(".reask-bar").innerText()).includes("3 / 3")); t("휴대폰: 가로로 넘치지 않음", await p.evaluate(() => { const d = document.querySelector(".reask"); return d.scrollWidth <= d.clientWidth; }));
      await p.screenshot({ path: SHOTS + "/reask3_phone.png" }); await p.check('input[name="rq-profile"][value="no"]'); await p.click('[data-r="save"]'); await p.waitForSelector("dialog.reask", { state: "detached" }); const u = await user("oldp"); t("동의하지 않음: 적어 둔 내용이 지워짐", empty(u) && u.consents.profile === "" && u.consents.research === NOW && (await log(u.id)) === "profile:false", u);
    }, PHONE);
    await run("예전 회원 하나만", 8841, async (p) => { await legacy(p, "old1"); await go(p, "games"); await p.waitForSelector("dialog.reask"); t("성별·이용 목표만 물음", (await p.locator(".rq").count()) === 1 && (await p.locator("#rq-profile").isVisible())); await p.screenshot({ path: SHOTS + "/reask1_pc.png" }); });
    await run("적은 것이 없는 예전 회원", 8841, async (p) => { await F.reg(p, "blank", false); await joinedLongAgo("blank"); await again(p); await go(p, "games"); t("적은 것이 없으면 묻지 않음", (await p.locator("dialog.reask").count()) === 0); });
    await run("알림 기간", 8842, async (p) => { await legacy(p, "before", "2026. 11. 30."); await go(p, "games"); t("알림 기간: 묻지 않음", (await p.locator("dialog.reask").count()) === 0); await go(p, "mypage"); t("알림 기간: 마이페이지는 지금 그대로", (await p.locator("#goal-form").count()) === 1 && (await p.locator("#more-form").count()) === 0); await p.check('#goal-form input[value="fun"]'); await p.click('#goal-form [type="submit"]'); await p.waitForTimeout(600); t("알림 기간·새 규칙: 지금 방식으로 저장됨", (await user("before")).goals.includes("fun")); });
    /* 관리 화면: 연구 동의자 가운데 성별·이용 목표에도 동의한 분 것만 */
    await run("관리 화면", 8841, async (p) => {
      for (const [n, info] of [["r_yes", { gender: "f", goals: ["fun"], goalsFree: "비밀 목표" }], ["r_no", {}]]) { await p.evaluate(([n, i, d]) => OnOff.State.register({ email: n + "@example.com", loginId: n, ...i, consents: { terms: d, privacy: d, research: d, sensitive: "", profile: i.gender ? d : "" } }, "abcd1234"), [n, info, NOW]); await p.evaluate(() => OnOff.State.logout()); await p.waitForTimeout(500); }
      await p.evaluate(() => OnOff.State.register({ email: "r_old@example.com", name: "r_old", gender: "m", goals: ["self"], goalsFree: "", consents: { terms: "x", privacy: "x", research: "2026. 11. 30.", sensitive: "" } }, "abcd1234")); await joinedLongAgo("r_old"); await p.evaluate(() => OnOff.State.logout()); await p.waitForTimeout(500);
      const boss = await F.reg(p, "boss", false); await put("admins/" + boss, { ok: true }); const rows = await p.evaluate(() => OnOff.Cloud.adminLoad()); const by = rows.map((r) => r.gender + "|" + r.goals.join()).sort();
      t("관리 화면: 동의한 분 것만 나오고 직접 적은 목표는 없음", rows.length === 3 && by.join(" ") === "f|fun | |".split(" ").sort().join(" ") && !JSON.stringify(rows).includes("비밀 목표"), by);
    });
    /* 서버 규칙이 어긋난 저장을 막는지 */
    await run("서버 규칙", 8841, async (p) => {
      await p.evaluate((d) => OnOff.State.register({ email: "rule1@example.com", loginId: "rule1", consents: { terms: d, privacy: d, profile: "" } }, "abcd1234"), NOW); const code = (patch) => p.evaluate((x) => firebase.firestore().collection("users").doc(OnOff.State.user.id).update(x).then(() => "ok", (e) => e.code), patch);
      t("규칙: 동의 없이 내용만 저장하는 것은 거절", (await code({ gender: "f" })) === "permission-denied"); t("규칙: 직접 적은 목표도 거절", (await code({ goalsFree: "글" })) === "permission-denied"); t("규칙: 동의와 함께면 저장", (await code({ goals: ["fun"], "consents.profile": NOW })) === "ok"); t("규칙: 내용을 남긴 채 동의만 비우는 것은 거절", (await code({ "consents.profile": "" })) === "permission-denied"); t("규칙: 함께 비우면 저장", (await code({ goals: [], "consents.profile": "" })) === "ok");
    });
    /* 규칙을 아직 게시하지 않았을 때 */
    await publish("old");
    await run("옛 규칙", 8841, async (p) => {
      await step1(p, "늦은이", false); await p.check("#su-profile"); await fillMore(p, "#su-more"); await done(p, false); let u = await user("늦은이"); t("옛 규칙·이메일 가입: 동의하면 내용이 저장됨", u.gender === "f" && u.goalsFree === "저녁에 푹 쉬기" && !("profile" in u.consents), u); await go(p, "mypage"); t("옛 규칙: 가입한 날을 동의한 날로 봄", (await main(p)).includes("에 동의하셨습니다") && (await p.locator("dialog.reask").count()) === 0);
      await p.click("#more-off"); await p.waitForSelector("#mp-profile"); u = await user("늦은이"); t("옛 규칙: 철회하면 지워짐", empty(u)); await p.check("#mp-profile"); await p.check('#mp-more input[name="goals"][value="fun"]'); await p.click('#more-form [type="submit"]'); await p.waitForSelector("#more-off"); t("옛 규칙: 다시 동의하면 저장됨", (await user("늦은이")).goals.join() === "fun");
      await publish("new"); await again(p); await go(p, "mypage"); await p.fill("#mp-free", "글"); await p.click('#more-form [type="submit"]'); await p.waitForTimeout(700); u = await user("늦은이"); t("규칙을 게시한 뒤 저장하면 동의한 날도 적힘", u.goalsFree === "글" && !!u.consents.profile, u); await publish("old");
    });
    await run("옛 규칙·예전 회원", 8841, async (p) => { await legacy(p, "oldr"); await go(p, "games"); await p.waitForTimeout(700); t("옛 규칙: 저장할 수 없는 질문은 띄우지 않음", (await p.locator("dialog.reask").count()) === 0); await go(p, "mypage"); await p.click("#old-clear"); await p.waitForSelector("#mp-profile"); t("옛 규칙: 예전 내용 지우기는 됨", empty(await user("oldr"))); });
    /* 문구와 휴대폰 화면 */
    await publish("new");
    await run("휴대폰 가입 화면", 8841, async (p) => { await step1(p, "phone1", true); await p.check("#su-profile"); await fillMore(p, "#su-more"); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: SHOTS + "/signup_open_phone.png", fullPage: true }); t("휴대폰: 가로로 넘치지 않음", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }, PHONE);
    for (const [n, port] of [["시행", 8841], ["알림", 8842]]) await run("문구 " + n, port, async (p) => { for (const h of ["privacy", "terms", "signup"]) { await go(p, h); const x = await p.locator("#main").evaluate((e) => { const c = e.cloneNode(true), o = c.querySelector("#policy-old"); if (o) o.remove(); return c.textContent; }); t(n + " " + h + ": 받지 않는다는 옛 문구가 없음", !/새로 받지 않습니다|예전에 적은 (성별|회원)|예전 회원만|성별과 이용 목표를 받지 않/.test(x)); if (h === "privacy") t(n + ": 처리방침에 새 문구와 고친 사실", x.includes("맞춤 추천(성별과 이용 목표를") ); } });
  } finally { await publish("new"); await b.close(); }
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
