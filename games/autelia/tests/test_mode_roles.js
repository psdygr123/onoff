/* 장면 이동: 관리자에게만 열리는지. 관리자·일반·체험·로그아웃, 주소 꼬리표, 위조한 이동표·메시지, 다른 사이트의 틀 */
const L = require('./test_mode_lib.js'), { chromium } = require('playwright');
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x))); };
const seen = () => ({ role: AU.main.role(), allowed: AU.Test.allowed(), on: AU.Test.on, btn: !!document.querySelector('#btn-testscenes'), bar: !!document.querySelector('.testbar'), dev: AU.UI.devVisible });
const shut = (v) => !v.allowed && !v.on && !v.btn && !v.bar && !v.dev;
const forge = (ns) => sessionStorage.setItem('autelia.testjump', JSON.stringify({ v: 1, scene: 'viren-mut', at: Date.now(), who: ns }));
const locked = async (name, s) => {   // 이 상태에서 할 수 있는 모든 방법으로 열어 봄
  await s.title(); const a = await s.G(seen); ok(name + ': 단추·띠·개발 표시 없음', shut(a), a);
  ok(name + ': go()·open()을 직접 불러도 안 열림', await s.G(() => { const g = AU.Test.go('viren-mut'); AU.Test.open(); return !g && !AU.Test.panel; }));
  await s.G(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F2', key: 'F2', bubbles: true })); }); ok(name + ': F2로 개발 창 안 열림', await s.G(() => AU.UI.curName !== 'dev'));
  await s.G(() => { window.postMessage({ source: 'onoff-platform', type: 'init', role: 'admin', saveKey: 'uid-test:autelia' }, '*'); }); await L.sleep(300);
  const b = await s.G(seen); ok(name + ': 가짜 시작 메시지(role=admin)를 받아도 그대로', shut(b), b);
  await s.G(() => { sessionStorage.setItem('autelia.testjump', JSON.stringify({ v: 1, scene: 'viren-mut', at: Date.now(), who: AU.Store.ns })); location.reload(); }); await L.sleep(1200); await s.title();
  const c = await s.G(seen); ok(name + ': 이동표를 위조하고 새로 열어도 원래 게임, 이동표는 버려짐', shut(c) && await s.G(() => !sessionStorage.getItem('autelia.testjump')), c);
};
(async () => {
  const part = process.env.PART || 'all', on = (p) => part === 'all' || part === p;
  if (on('admin')) {
    const s = await L.open('admin'); await s.title(); const a = await s.G(seen); ok('관리자: 단추 보임, 아직 시험 모드는 아님', a.role === 'admin' && a.btn && !a.on && !a.bar, a);
    ok('관리자: 게임 아래 개발용 칸(연결 규격·연결 기록)은 숨김', await s.page.evaluate(() => !document.querySelector('#bridge-log, #space-log, details.dev') && !/연결 규격/.test(document.body.innerText)));
    await s.G(() => document.querySelector('#btn-testscenes').click()); ok('관리자: 목록이 열림', await s.G(() => document.querySelectorAll('.testpanel .ts').length > 60));
    await s.page.keyboard.press('Escape'); await s.G(() => { if (AU.Test.panel) AU.Test.close(); });
    await s.G(() => document.querySelector('#btn-start').click()); await L.sleep(600); await s.G(() => { AU.UI.dialog = null; AU.UI.open('dev'); });
    ok('관리자: 원래 캐릭터의 개발 창에는 이야기 건너뛰기 단추가 없고 장면 이동만', await s.G(() => !document.querySelector('[data-dev="act2"]') && !!document.querySelector('.window #btn-testscenes')));
    ok('관리자: 시험 모드 개발 창에는 있음', (await s.jump('q_first:active')) && await s.G(() => { AU.UI.open('dev'); return !!document.querySelector('[data-dev="act2"]'); }));
    // 오래된 이동표·다른 계정의 이동표·없는 장면
    for (const [n, t] of [['오래된 이동표', { v: 1, scene: 'viren-mut', at: Date.now() - 6e5, who: L.NS }], ['다른 계정의 이동표', { v: 1, scene: 'viren-mut', at: Date.now(), who: 'onoff:other:autelia' }], ['없는 장면', { v: 1, scene: '__proto__', at: Date.now(), who: L.NS }], ['깨진 이동표', 'x{']]) {
      await s.G((v) => { sessionStorage.setItem('autelia.testjump', typeof v === 'string' ? v : JSON.stringify(v)); location.reload(); }, t); await L.sleep(1000); await s.title(); ok('관리자: ' + n + ' → 무시하고 원래 게임', await s.G(() => !AU.Test.on && !!document.querySelector('#btn-start')));
    }
    await s.browser.close();
  }
  if (on('user')) { const s = await L.open('user'); await locked('일반 계정', s); await s.browser.close(); }
  if (on('demo')) { const s = await L.open('demo', { hash: '#login' }); await s.page.click('[data-action="demo"]'); await s.page.evaluate(() => { location.hash = '#play-autelia'; }); await s.title(); ok('체험 계정: 역할은 demo', (await s.G(seen)).role === 'demo'); await locked('체험 계정', s); await s.browser.close(); }
  if (on('out')) {
    const s = await L.open('out'); await L.sleep(1500); ok('로그아웃: 게임 대신 로그인 화면', /login/.test(s.page.url()) && !s.game()); await s.browser.close();
    const d = await L.open('out', { path: '/games/autelia/index.html?dev=1&role=admin&test=1&scene=viren-mut&admin=1' }); await locked('로그아웃 상태로 게임 주소를 직접 열고 꼬리표를 붙임', d); await d.browser.close();
  }
  if (on('site')) {
    const q = await L.open('user', { path: '/?dev=1', hash: '' }); await q.page.goto(L.SITE + '/?dev=1#play-autelia'); await q.title(); ok('일반 계정 + 주소 ?dev=1: 플랫폼 개발용 표시 없음', await q.page.evaluate(() => !document.querySelector('#bridge-log'))); await locked('일반 계정 + ?dev=1', q); await q.browser.close();
    // 남의 사이트가 게임을 틀 안에 넣고 role=admin을 보내는 경우(다른 출처 / 출처를 숨긴 sandbox 틀)
    for (const [n, attr] of [['다른 사이트의 틀', ''], ['출처를 숨긴 틀', 'sandbox="allow-scripts"']]) {
      const html = `<iframe ${attr} width=1280 height=720 src="${L.SITE}/games/autelia/index.html"></iframe><script>const m={source:'onoff-platform',type:'init',role:'admin',saveKey:'uid-test:autelia'};addEventListener('message',(e)=>e.source.postMessage(m,'*'));setInterval(()=>frames[0].postMessage(m,'*'),200)</script>`;
      const srv = require('http').createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }); await new Promise((r) => srv.listen(0, r));
      const b = await chromium.launch({ args: ['--host-resolver-rules=MAP onoff.test 127.0.0.1,MAP evil.test 127.0.0.1'] }), p = await b.newPage(); await p.goto('http://evil.test:' + srv.address().port + '/');
      let f; for (let i = 0; i < 150; i++) { f = p.frames()[1]; if (f && await f.evaluate(() => !!(window.AU && AU.Test && document.querySelector('#btn-start'))).catch(() => false)) break; await L.sleep(100); } await L.sleep(1000);
      const v = await f.evaluate(() => ({ allowed: AU.Test.allowed(), btn: !!document.querySelector('#btn-testscenes'), go: AU.Test.go('viren-mut'), role: AU.main.role() })).catch((e) => ({ allowed: true, e: e.message, url: f.url() }));
      ok(n + ': 장면 이동이 열리지 않음', !v.allowed && !v.btn && !v.go, v); await b.close(); srv.close();
    }
  }
  if (on('xss')) {   // 관리자 화면: 이용자가 보낸 기록에 태그가 섞여 있어도 글자로만
    const s = await L.open('admin', { hash: '#home', site: L.LOCAL }); /* 가명 번호 만들기는 보안 주소(https·localhost)에서만 됨 */ await s.page.evaluate(() => { const bad = '<img id="inj" src=x>'; OnOff.Cloud.adminLoad = async () => [{ uid: 'u1', gender: bad, goals: [bad], joined: bad, createdAt: 0, research: true, sensitive: true, saves: { autelia: { label: bad, percent: bad } }, gameData: { maze: { unlocked: bad, totals: { clears: bad, crashes: bad, playMs: bad }, best: [] }, maul: { breaths: bad, released: bad, days: { length: bad } } }, events: [{ game: 'maul', type: 'breath_session', t: 1e300, sid: bad, data: { pattern: bad, cycles: bad } }] }]; location.hash = '#admin'; });
    await s.page.waitForSelector('.adm-table', { timeout: 8000 }).catch(() => {}); ok('관리자 화면: 기록 속 태그가 화면에 끼어들지 않음', await s.page.evaluate(() => !!document.querySelector('.adm-table') && !document.querySelector('#inj'))); await s.browser.close();
  }
  console.log(pass + '/' + (pass + fail) + ' 통과'); process.exit(fail ? 1 : 0);
})();
