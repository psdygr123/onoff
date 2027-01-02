/* 홈페이지 고객센터(자주 묻는 질문) 시험(jsdom: 브라우저 없이 화면 코드만 돌림). 저장소 맨 위 폴더의 파일을 그대로 읽음.
   실행: NODE_PATH=<jsdom이 있는 node_modules> node tests/site_help.js
   OUT=<폴더> 를 주면 그린 화면의 HTML을 남김(그림으로 볼 때 씀) */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = path.join(__dirname, "..", "..", ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const INDEX = read("index.html"), FILES = [...INDEX.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]).filter((f) => !/^https?:|guard\.js|boot\.js/.test(f));
let pass = 0, fail = 0;
const ok = (name, v, more) => { if (v) pass++; else { fail++; console.log("실패:", name, more === undefined ? "" : more); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function open({ now, hash = "", hold }) {
  const errors = [], vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(INDEX.replace(/<script[^>]*><\/script>/g, ""), { url: "https://example.test/onoff/" + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), w = dom.window;
  w.eval("Date.now = function () { return " + Date.parse(now) + "; };"); w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); w.scrollTo = () => {};
  for (const f of FILES) {
    w.eval(f === "js/usage.js" && hold ? read(f).replace("hold: false", "hold: true") : read(f));
    if (f === "js/cloud.js") w.OnOff.Cloud = new Proxy({ enabled: true, ready: Promise.resolve() }, { get: (t, k) => (k in t ? t[k] : () => Promise.resolve()) });
  }
  w.OnOff.App.start();
  const moved = (act) => new Promise((r) => { w.addEventListener("hashchange", () => setTimeout(r, 5), { once: true }); act(); });
  return { w, errors, $: (s) => w.document.querySelector(s), $$: (s) => [...w.document.querySelectorAll(s)], to: (h) => moved(() => { w.location.hash = h; }), press: (el) => moved(() => el.click()),
    save: (n) => { if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, n + ".html"), "<body>" + w.document.body.innerHTML + "</body>"); } };
}
const BEFORE = "2027-01-07T23:59:00+09:00", AFTER = "2027-01-08T00:00:00+09:00";
const seen = (p) => p.$$(".fq").filter((q) => !q.hidden), text = (p) => p.$("#main").textContent;

(async () => {
  const scripts = [...INDEX.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  ok("index.html: 합치다 남은 표시와 두 번 적힌 파일이 없음", !/^(<{7}|={7}|>{7})/m.test(INDEX) && new Set(scripts).size === scripts.length);
  for (const [name, now] of [["before", BEFORE], ["after", AFTER]]) {
    const p = open({ now, hash: "#help" }), H = p.w.OnOff.Help, N = H.GROUPS.reduce((n, g) => n + H.now(g).length, 0), ids = p.$$(".fq").map((q) => q.id);
    ok(name + ": 질문이 모두 나오고 답은 닫혀 있음", p.$$(".fq").length === N && N >= 25 && !p.$("details[open]"), N);
    ok(name + ": 질문마다 답이 있음", p.$$(".fq").every((q) => q.querySelector("summary b").textContent && q.querySelector("p").textContent.length > 8));
    ok(name + ": 이름과 질문이 겹치지 않음", new Set(ids).size === ids.length && new Set(p.$$(".fq b").map((b) => b.textContent)).size === ids.length);
    ok(name + ": 큰 제목 하나, 하단 메뉴에서 이어짐", p.$$("#main h1").length === 1 && p.$('.foot-cols a[href="#help"]').textContent === "고객센터");
    p.save("help-" + name);
    for (const g of H.GROUPS) {
      p.$('[data-fq="' + g.id + '"]').click();
      ok(name + ": 갈래 " + g.id, seen(p).length === H.now(g).length && seen(p).every((q) => q.dataset.group === g.id) && p.$('[aria-pressed="true"]').dataset.fq === g.id);
    }
    // 답에 있는 링크가 가는 화면이 실제로 있음
    const links = [...new Set(p.$$(".fq a").map((a) => a.getAttribute("href").slice(1)))];
    for (const l of links) { await p.to("#" + l); ok(name + ": 이어지는 화면 " + l, !/찾을 수 없는/.test(text(p)) && (!l.startsWith("guide-") || !!p.$(".gd-one"))); }
    await p.to("#help"); ok(name + ": 다녀와도 갈래가 그대로", p.$('[aria-pressed="true"]').dataset.fq === "privacy" && seen(p).every((q) => q.dataset.group === "privacy"));
    // 질문마다 주소가 있고, 가려진 갈래의 질문도 열림
    await p.to("#help-sound"); await wait(5);
    ok(name + ": 주소로 온 질문만 열림", p.$$("details[open]").length === 1 && p.$("details[open]").id === "q-sound" && !p.$("#q-sound").hidden && p.w.document.activeElement === p.$("#q-sound summary"));
    await p.to("#help-%3Cimg%20src=x%3E"); ok(name + ": 이상한 주소", !p.$("details[open]") && !p.$("#main img") && !!p.$(".fq"));
    await p.press(p.$(".fq-ask button")); ok(name + ": 문의 화면으로", p.w.location.hash === "#contact" && /문의/.test(p.$("#main h1").textContent));
    ok(name + ": 오류 없음", !p.errors.length, p.errors);
  }
  let p = open({ now: BEFORE, hash: "#help" });
  ok("전날: 아이디와 확인 메일 질문은 아직 없음", !p.$("#q-id") && !p.$("#q-verify-mail") && !p.$("#q-usage") && !p.$("#q-profile") && /1월 8일부터 문의 화면에/.test(text(p)));
  p = open({ now: AFTER, hash: "#help" });
  ok("시행일: 새 질문이 나오고 예고가 사라짐", !!p.$("#q-id") && !!p.$("#q-verify-mail") && !!p.$("#q-usage") && !!p.$("#q-profile") && !/1월 8일/.test(text(p)) && !/이메일과 비밀번호로만/.test(text(p)));
  p = open({ now: AFTER, hash: "#help", hold: true }); ok("이용 기록을 미루면 그 질문은 없음", !p.$("#q-usage") && !!p.$("#q-profile"));
  // 숫자는 코드의 값과 같음
  const num = (f, re) => +re.exec(read(f))[1];
  ok("경험치 5%", num("games/autelia/js/config.js", /deathExpLoss: ([\d.]+)/) === 0.05 && /경험치의 5%/.test(p.$("#q-fall p").textContent));
  ok("토큰 한도", p.$("#q-token p").textContent.includes("아우텔리아는 15개, 마율과 인내의 미로는 6개") && p.w.OnOff.Wallet.CAP.maul === p.w.OnOff.Wallet.CAP.maze);
  ok("캐릭터 세 칸", /main\.SLOTS = \[1, 2, 3\]/.test(read("games/autelia/js/main.js")));
  console.log("고객센터 시험: " + pass + " 통과, " + fail + " 실패");
  process.exit(fail ? 1 : 0);
})();
