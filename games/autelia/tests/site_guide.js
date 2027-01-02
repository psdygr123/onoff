/* 홈페이지 이용 가이드 시험(jsdom: 브라우저 없이 화면 코드만 돌림). 저장소 맨 위 폴더의 파일을 그대로 읽음.
   실행: NODE_PATH=<jsdom이 있는 node_modules> node tests/site_guide.js
   OUT=<폴더> 를 주면 그린 화면의 HTML을 남김(그림으로 볼 때 씀) */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = path.join(__dirname, "..", "..", ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const INDEX = read("index.html"), FILES = [...INDEX.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]).filter((f) => !/^https?:|guard\.js|boot\.js/.test(f));
let pass = 0, fail = 0;
const ok = (name, v, more) => { if (v) pass++; else { fail++; console.log("실패:", name, more === undefined ? "" : more); } };
function open({ now, hash = "", hold }) {
  const errors = [], vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(INDEX.replace(/<script[^>]*><\/script>/g, ""), { url: "https://example.test/onoff/" + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), w = dom.window;
  w.eval("Date.now = function () { return " + Date.parse(now) + "; };"); w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); w.scrollTo = () => {};
  for (const f of FILES) {
    w.eval(f === "js/usage.js" && hold ? read(f).replace("hold: false", "hold: true") : read(f));
    if (f === "js/cloud.js") w.OnOff.Cloud = new Proxy({ enabled: true, ready: Promise.resolve() }, { get: (t, k) => (k in t ? t[k] : () => Promise.resolve()) });
  }
  w.OnOff.App.start();
  const moved = (act) => new Promise((r) => { w.addEventListener("hashchange", () => setTimeout(r, 0), { once: true }); act(); });
  return { w, errors, $: (s) => w.document.querySelector(s), $$: (s) => [...w.document.querySelectorAll(s)], to: (h) => moved(() => { w.location.hash = h; }), back: () => moved(() => w.history.back()), press: (el) => moved(() => el.click()),
    save: (n) => { if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, n + ".html"), "<body>" + w.document.body.innerHTML + "</body>"); } };
}
const BEFORE = "2027-01-07T23:59:00+09:00", AFTER = "2027-01-08T00:00:00+09:00";
const CSS = read("css/guide.css"), phone = CSS.slice(CSS.indexOf("@media (max-width: 760px)"));

(async () => {
  let p = open({ now: BEFORE, hash: "#guide" }); const T = p.w.OnOff.Guide.TOPICS;
  ok("목록에 모든 주제와 설명", p.$$(".gd-side li").length === T.length && T.length === 7 && p.$$(".gd-side small").every((s) => s.textContent));
  ok("목록 화면의 큰 제목은 하나", p.$$("#main h1").length === 1 && p.$("#main h1").textContent === "이용 가이드");
  ok("하단 메뉴에서 이어짐", !!p.$('.foot-cols a[href="#guide"]') && p.$('.foot-cols a[href="#guide"]').textContent === "이용 가이드");
  ok("주소가 겹치지 않음", new Set(T.map((t) => t.id)).size === T.length && T.every((t) => /^[a-z]+$/.test(t.id)));
  ok("고르는 곳은 모두 진짜 링크(Tab과 Enter로 고를 수 있음)", p.$$(".gd-side a, .gd-turn a, .gd-back").every((a) => a.getAttribute("href").startsWith("#guide") && a.tabIndex === 0));
  ok("휴대폰: 목록 화면은 목록만, 주제 화면은 내용만", phone.includes(".gd-home .gd-main, .gd-one .gd-side { display: none; }"));
  p.save("home");
  for (let i = 0; i < T.length; i++) {
    const t = T[i]; await p.press(p.$('.gd-side a[href="#guide-' + t.id + '"]')); p.save("before-" + t.id);
    ok("주제 화면 " + t.id, p.w.location.hash === "#guide-" + t.id && p.$$("#main h1").length === 1 && p.$("#main h1").textContent === t.title);
    ok("지금 주제 표시 " + t.id, p.$$('[aria-current="page"]').length === 1 && p.$('.gd-side [aria-current="page"] b').textContent === t.title);
    ok("항목마다 제목과 설명 " + t.id, p.$$(".gd-items li").length > 2 && p.$$(".gd-items li").every((l) => l.querySelector("b").textContent && l.querySelector("span").textContent));
    ok("앞뒤 주제 " + t.id, p.$$(".gd-turn a").map((a) => a.getAttribute("href")).join() === [T[i - 1], T[i + 1]].filter(Boolean).map((x) => "#guide-" + x.id).join());
    ok("초점이 본문으로 " + t.id, p.w.document.activeElement === p.$("#main"));
    await p.back(); ok("뒤로 가면 목록 " + t.id, p.w.location.hash === "#guide" && !!p.$(".gd-home"));
  }
  await p.to("#guide-keys"); ok("조작 키 18개", p.$$(".gd-keys > div").length === 18 && p.$$("kbd").length === 21);
  for (const h of ["#guide-no-such", "#guide-%3Cimg%20src=x%3E", "#guide-constructor"]) { await p.to(h); ok("없는 주제는 목록으로 " + h, !!p.$(".gd-home") && !p.$("#main img")); }

  // 새 처리방침 시행일에 저절로 바뀌는 것
  const text = async (q, id) => { await q.to("#guide-" + id); return q.$(".gd-main").textContent; };
  const a1 = await text(p, "start"), a2 = await text(p, "consent");
  ok("전날: 이메일 가입과 예고", /이메일과 비밀번호, 기본정보/.test(a1) && p.w.OnOff.Guide.now(T[0]).length === 4 && /비밀번호를 잊으셨나요\?/.test(a1) && !/아이디·비밀번호 찾기/.test(a1));
  ok("전날: 1월 8일부터 표시", (a1.match(/1월 8일부터/g) || []).length === 1 && (a2.match(/1월 8일부터/g) || []).length === 2);
  // 안내가 가리키는 단추가 실제 화면에 있는지
  await p.to("#login"); ok("전날: 로그인 화면의 단추", /비밀번호를 잊으셨나요\?/.test(p.$("#main").textContent) && /체험 계정으로 둘러보기/.test(p.$("#main").textContent));
  ok("오류 없음", !p.errors.length, p.errors);

  p = open({ now: AFTER, hash: "#guide" }); p.save("after-home"); let all = "";
  for (const t of T) { await p.to("#guide-" + t.id); p.save("after-" + t.id); all += p.$(".gd-main").textContent; }
  const b1 = await text(p, "start");
  ok("시행일: 이메일 가입 설명과 예고가 남지 않음", !/기본정보|비밀번호를 잊으셨나요|1월 8일/.test(all));
  ok("시행일: 아이디 가입, 로그인, 찾기", /아이디와 비밀번호, 이메일을 적고/.test(b1) && /아이디나 이메일로 로그인/.test(b1) && /'아이디·비밀번호 찾기'/.test(b1) && /만 19세/.test(b1));
  ok("시행일: 같은 제목이 두 번 나오지 않음", T.every((t) => { const n = p.w.OnOff.Guide.now(t).map((x) => x[0]); return new Set(n).size === n.length; }));
  await p.to("#login"); ok("시행일: 로그인 화면의 단추", /아이디 또는 이메일/.test(p.$("#main").textContent) && /아이디·비밀번호 찾기/.test(p.$("#main").textContent) && /체험 계정으로 둘러보기/.test(p.$("#main").textContent));
  await p.to("#signup"); ok("시행일: 가입 화면에 아이디·이메일·성인 확인 칸", !!p.$("#su-id") && !!p.$("#su-email") && !!p.$("#su-adult"));
  ok("시행일: 오류 없음", !p.errors.length, p.errors);

  p = open({ now: AFTER, hash: "#guide-consent", hold: true });
  ok("이용 기록을 미루면 그 항목은 나오지 않음", !/이용 기록 끄기/.test(p.$(".gd-main").textContent) && /성별과 이용 목표/.test(p.$(".gd-main").textContent));
  console.log("이용 가이드 시험: " + pass + " 통과, " + fail + " 실패");
  process.exit(fail ? 1 : 0);
})();
