/* 1막 탈출(hideout_escape.js): 카야의 "멈춰! / 지금! / 위로!"를 듣고 직접 서고 달림. 반응이 늦은 사람(0.25~0.7초)을 흉내 내어 통과하는지, 말을 듣지 않으면 처음부터 다시인지 봄.
   실행: SITE_PORT=8800 node tests/act1_escape.js (저장소 맨 위에서 http.server) */
const L = require('./test_mode_lib.js'), sleep = L.sleep;
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n, x === undefined ? '' : ':: ' + JSON.stringify(x)); };
// 한 번 달리기를 화면 없이 계산(1/60초씩). delay: 듣고 움직이기까지, how: 'ok' | 'nostop'(멈추지 않음) | 'late'(출발하지 않음) | 'nojump'(뛰어오르지 않음)
const run = (s, delay, how, jitter) => s.G(async ({ delay, how, jitter }) => {
  const W = AU.World, H = AU.Hideout, T = H.fall, dt = 1 / 60, ev = []; W.virt = null; W.enterMap('hide_fall', 3620); for (let i = 0; i < 100 && T.tok !== W.monsters; i++) await new Promise((r) => setTimeout(r, 20)); T.tries = 0; T.busy = false; T.last = W.time;
  let t = 0, want = true, q = [], kind = '', jumped = false, end = null, hits = 0, stops = [];
  const at = (fn) => q.push([t + delay * (1 + (jitter || 0) * (Math.random() - 0.5)), fn]);
  while (t < 90 && !end) {
    const st = H.fallState(), k = st.s ? st.s.kind + st.i : 'run' + st.i, p = W.player;
    if (k !== kind) { if (/^stop/.test(k) && how !== 'nostop') { const x = p.x, e = st.s.edge; at(() => { want = false; stops.push(Math.round(p.x - e)); }); } if (/^go/.test(k) && how !== 'late') at(() => { want = true; }); kind = k; }
    for (const e of q.filter((e) => e[0] <= t)) e[1](); q = q.filter((e) => e[0] > t);
    if (st.pit && t > 0 && how !== 'nojump' && !jumped && p.x < 2360 + 34 && p.x > 2360 - 60 && p.onGround) { W.onAction('jump'); jumped = true; }
    W.virt = want ? { dir: -1 } : { dir: 0 }; W.update(dt); t += dt; H.fallBeat();
    if (st.tries > 0 || T.tries > 0) end = 'fail@' + st.i + ' x' + Math.round(p.x); else if (p.x < 175) end = 'out';
  }
  W.virt = null; return { end, sec: +t.toFixed(1), stops };
}, { delay, how, jitter });
(async () => {
  const s = await L.open('admin'); await s.title(); await s.jump('escape'); await sleep(600);
  // 1. 설명 → 안내 창
  const said = []; for (let i = 0; i < 400; i++) { const r = await s.G(() => { const d = AU.UI.dialog; if (d) { const l = d.lines[d.i]; AU.UI.advanceDialog(); return l.t || l; } return document.querySelector('.stealthguide') ? '#' : null; }); if (r === '#') break; if (r) said.push(r); await sleep(40); }
  ok('카야가 먼저 설명함', said.some((t) => /'멈춰' 하면 서/.test(t)) && said.some((t) => /발판으로 올라가/.test(t)), said.length);
  const g = await s.G(() => { const e = document.querySelector('.stealthguide'); return e && [e.querySelector('h3').textContent, e.querySelectorAll('.pg-card canvas').length, /처음부터/.test(e.textContent), (() => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; })()]; }); ok('그다음 안내 창(그림 세 장, 화면 안에 다 들어옴)', g && /^탈출/.test(g[0]) && g[1] === 3 && g[2] && g[3], g); if (process.env.SHOT) await s.p.screenshot({ path: process.env.SHOT + '/guide.png' });
  await s.G(() => document.querySelector('.stealthguide button').click()); await s.until(() => !AU.World.isBlocked() && AU.G.S.flags.fall_seen); ok('닫으면 바로 달릴 수 있음', await s.G(() => !AU.UI.modal && !AU.Hideout.fall.busy && Math.abs(AU.World.player.x - 3620) < 5));
  await s.G(() => { window.requestAnimationFrame = () => 0; window.__noIv = true; }); await sleep(100);   // 화면 갱신을 멈추고 계산으로만 돌림
  for (const d of [0.25, 0.4, 0.55]) { const r = await run(s, d, 'ok'); ok('반응 ' + d + '초: 한 번에 빠져나옴', r.end === 'out', r); }
  { let n = 0; const c = 20, bad = []; for (let i = 0; i < c; i++) { const r = await run(s, 0.4, 'ok', 0.8); if (r.end === 'out') n++; else bad.push(r.end); } ok('반응 0.24~0.56초로 들쭉날쭉해도 20번 가운데 ' + n + '번 통과', n === c, bad); }
  for (const d of [0.7, 0.85, 1]) { const r = await run(s, d, 'ok'); console.log('  참고: 반응 ' + d + '초 →', JSON.stringify(r)); }
  let r = await run(s, 0.3, 'nostop'); ok('멈추라는데 달리면 첫 자리에서 맞음', /^fail@0/.test(r.end), r);
  r = await run(s, 0.3, 'late'); ok('지금이라는데 서 있으면 맞음', /^fail@1/.test(r.end), r);
  r = await run(s, 0.3, 'nojump'); ok('뛰어오르지 않으면 꺼진 바닥에 빠짐', /^fail@3/.test(r.end), r);
  // 실패 뒤: 처음 자리, 체력·저장 그대로, 다시 설명하지 않음
  const hp = await s.G(() => { AU.G.S.hp = 77; return AU.G.S.hp; });
  const f = await s.G(async () => { const W = AU.World, T = AU.Hideout.fall; W.enterMap('hide_fall', 3620); const z = (ms) => new Promise((r) => setTimeout(r, ms)); await z(400); for (let i = 0; i < 400 && !(T.tries && !T.busy); i++) { W.virt = T.busy ? null : { dir: -1 }; W.update(0.03); await z(8); } W.virt = null; return { x: W.player.x, tries: T.tries, busy: T.busy, cut: W.cutting(), dlg: !!AU.UI.dialog, modal: !!AU.UI.modal, hp: AU.G.S.hp, i: T.i, say: T.say && T.say.t, crew: W.map.npcs.map((n) => Math.round(n.x)) }; });
  ok('맞으면 처음 자리에서 바로 다시(설명 없이 한마디만)', f.x > 3500 && f.tries === 1 && !f.busy && !f.cut && !f.dlg && !f.modal && f.i === 0 && /말/.test(f.say), f); ok('체력은 그대로', f.hp === hp, f.hp);
  await s.G(() => AU.World.enterMap('hide_fall', 1500)); await sleep(400); ok('달리다 끈 저장도 처음 자리에서', await s.G(() => AU.World.player.x === 3620 && AU.Hideout.fall.i === 0));
  // 창을 열어 두면 시간이 멈춤
  ok('창을 여는 동안 돌이 떨어지지 않음', await s.G(() => { const T = AU.Hideout.fall, W = AU.World, a = T.clk; AU.UI.modal = true; for (let i = 0; i < 60; i++) { W.update(0.05); AU.Hideout.fallBeat(); } AU.UI.modal = false; return T.clk === a; }));
  const err = s.errors.filter((e) => !/focus-without|gstatic/.test(e)); ok('콘솔 오류 없음', !err.length, err.slice(0, 4)); console.log((fail ? 'FAIL ' : 'PASS ') + pass + '/' + (pass + fail)); await s.browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
