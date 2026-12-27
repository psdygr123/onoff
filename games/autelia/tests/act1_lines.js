/* 12-27 1막 새 대사: 정식 등록 뒤 항구에서 니코스가 불러 세움(한 번만), 창고 선택지에 따라 달라지는 카시안의 마무리 말, 예전 저장 */
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards';
const R = []; const note = (id, name, ok, ev) => { R.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + ev); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); const ev = (fn, a) => p.evaluate(fn, a);
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); } if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('porto')); await sleep(300);
  const DONE1 = ['q_s1_silver', 'q_s1_test', 'q_first', 'q_forest'], REG = DONE1.concat('q_guild_talk');
  const set = (done, act, flags, level) => ev(([done, act, flags, level]) => { const S = AU.G.S; AU.UI.dialog = null; AU.UI.dlgEl.classList.add('hidden'); if (AU.UI.cur) AU.UI.close(); S.level = level || 5; S.exp = 0; S.hp = 200; S.quests = {}; delete S.flags.nikos_leo; delete S.flags.choice_traces; S.flags.gd_dash = S.flags.gd_stat = true; Object.assign(S.flags, flags || {});
    for (const id of done) S.quests[id] = { state: 'done', prog: [], spots: {} }; for (const [id, rec] of Object.entries(act || {})) S.quests[id] = Object.assign({ state: 'active', prog: AU.QUESTS[id].objectives.map(() => 0), spots: {} }, rec); }, [done, act, flags, level]);
  const enter = async (map, x) => { await ev(([map, x]) => AU.World.enterMap(map, x), [map, x]); await sleep(3800); };
  const dlg = () => ev(() => { const d = AU.UI.dialog; return d ? d.lines.map((l) => typeof l === 'string' ? l : (l.npc.name + ': ' + l.t)) : null; });
  const nik = () => ev(() => { const n = AU.MAPS.porto.npcs.find((v) => v.id === 'porto_dock'); return { x: Math.round(n.x), gap: Math.round(Math.abs(n.x - AU.World.player.x)), walk: n.walkIn != null }; });
  const close = async () => { for (let i = 0; i < 20 && await ev(() => !!AU.UI.dialog); i++) { await ev(() => AU.UI.advanceDialog()); await sleep(60); } };
  const gx = await ev(() => AU.MAPS.guild_hall.portals[0].toX), home = (await nik()).x;
  // A. 니코스
  await set(DONE1, { q_guild_talk: {} }); await enter('porto', gx); note('A1', '등록을 마치기 전에는 부르지 않음', (await dlg()) === null, '대화 없음');
  await set(REG); await enter('guild_hall', 420); note('A2', '길드 안에서는 부르지 않음', (await dlg()) === null, '대화 없음');
  await ev((x) => AU.World.travel('porto', x), gx); await sleep(4600); const d1 = await dlg(), n1 = await nik();
  note('A3', '항구로 나오면 니코스가 불러 세움(8줄)', !!d1 && d1.length === 8 && /^니코스: 저기, 잠깐만요!/.test(d1[0]) && /나도 안다\.\)$/.test(d1[7]) && d1.filter((t) => /^니코스: /.test(t)).length === 5, JSON.stringify(d1));
  note('A4', '니코스가 곁으로 달려와 멈춤', n1.gap >= 80 && n1.gap <= 100, JSON.stringify(n1));
  await close(); const f1 = await ev(() => AU.G.S.flags.nikos_leo); await sleep(1200); const n2 = await nik(); note('A5', '대화 뒤 돌아가기 시작하고 기록됨', f1 === true && n2.gap > n1.gap && !n2.walk, JSON.stringify(n2));
  await enter('guild_hall', 420); const n3 = await nik(); note('A6', '맵을 나가면 제자리', Math.abs(n3.x - home) < 130, home + ' → ' + n3.x);
  await enter('porto', gx); note('A7', '두 번은 나오지 않음', (await dlg()) === null, '대화 없음');
  await set(REG); await ev(() => AU.UI.open('menu')); await enter('porto', gx); const w1 = await dlg(); await ev(() => AU.UI.close()); await sleep(3200); note('A8', '다른 창이 떠 있으면 닫힌 뒤에 나옴', w1 === null && !!(await dlg()), '창을 닫은 뒤 나옴'); await close();
  await set(REG); await enter('porto', home + 40); const n4 = await nik(); note('A9', '니코스 바로 옆으로 들어와도 자연스럽게 섬', !!(await dlg()) && n4.gap >= 60 && n4.gap <= 100, JSON.stringify(n4)); await close(); await sleep(1500);
  await set(REG); await ev((x) => AU.World.enterMap('porto', x), gx); let ran = 0; for (; ran < 90 && !(await dlg()); ran++) { await ev(() => { AU.World.player.x += 40; }); await sleep(100); }
  const n5 = await nik(); note('A10', '주인공이 계속 달아나도 곁에 와서 말을 검', !!(await dlg()) && n5.gap <= 110, ran + '번 움직인 뒤 ' + JSON.stringify(n5)); await close();
  // B. 예전 저장
  await set(REG.concat('q_a1_variant', 'q_a1_traces', 'q_a1_boars'), null, null, 7); await enter('porto', 400); note('B1', '등록은 끝났고 4장 전인 저장은 한 번 들음', !!(await dlg()), '나옴'); await close();
  await set(REG, { q_h1a: {} }, null, 10); await enter('porto', gx); note('B2', '4장을 이미 시작한 저장은 건너뜀', (await dlg()) === null, '대화 없음');
  await set(REG, { q_h1g: { state: 'done' }, q_h1a: { state: 'done' } }, null, 15); await enter('porto', gx); note('B3', '1막을 끝낸 저장은 건너뜀', (await dlg()) === null, '대화 없음');
  await set(REG); await ev(() => { AU.G.S.map = 'guild_hall'; AU.G.S.x = 420; AU.G.save('t'); }); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(500);
  await enter('porto', gx); note('B4', '저장을 이어한 뒤에도 나옴', !!(await dlg()), '나옴'); await close();
  await ev(() => AU.G.save('t')); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(500); await enter('porto', gx); note('B5', '들은 뒤 다시 불러오면 나오지 않음', (await dlg()) === null, '대화 없음');
  // C. 카시안
  const cass = async (label) => { await set(REG.concat('q_a1_variant'), { q_a1_traces: { prog: [2, 0], spots: { trace_stain: true, trace_crate: true } } }, { nikos_leo: true });
    await ev(() => { AU.World.enterMap('guild_hall', 700, true); AU.UI.talkNpc('porto_foreman'); }); await sleep(100); await ev(() => AU.UI.advanceDialog()); await sleep(100);
    await ev((label) => { const c = AU.UI.dialog.opt.choices.find((x) => x.label === label); AU.UI.finishDialog(c); }, label); await sleep(100);
    for (let i = 0; i < 4 && (await dlg()).length < 7; i++) { await ev(() => AU.UI.advanceDialog()); await sleep(80); }
    const t = await dlg(); await close(); return Object.assign({ t }, await ev(() => ({ s: AU.G.questStatus('q_a1_traces'), next: AU.G.questStatus('q_a1_boars'), letter: AU.G.count('teodoros_letter'), lv: AU.G.S.level, silver: AU.G.S.silver }))); };
  await ev(() => { AU.G.S.silver = 0; AU.G.S.inv = {}; }); const r = await cass('길드에 알린다'); await ev(() => { AU.G.S.silver = 0; AU.G.S.inv = {}; }); const a = await cass('일단 혼자 알아본다');
  note('C1', '길드에 알린다', r.t.length === 7 && /자네 혼자 짊어질 일은 아닐세\.$/.test(r.t[0]) && /^다만 우리 힘만으로/.test(r.t[1]) && /^자네가 본 것을 내 장부에/.test(r.t[2]) && /자네 보고에/.test(r.t[5]), JSON.stringify(r.t));
  note('C2', '일단 혼자 알아본다', a.t.length === 7 && /조용히 다루지\.$/.test(a.t[0]) && /^길드 장부에는 올리지 않겠네/.test(a.t[1]) && /^혼자 움직일수록/.test(a.t[2]) && a.t[3] === r.t[3] && a.t[4] === r.t[4] && /자네 말에/.test(a.t[5]) && a.t[6] === r.t[6], JSON.stringify(a.t));
  const same = (o) => JSON.stringify([o.s, o.next, o.letter, o.lv, o.silver]); note('C3', '완료·다음 의뢰·서신·레벨·은화는 같음', r.s === 'done' && r.letter === 1 && same(r) === same(a), same(r) + ' ' + same(a));
  await set(REG.concat('q_a1_variant'), { q_a1_traces: { state: 'ready', prog: [2, 1] } }, { nikos_leo: true, choice_traces: 'alone' }); await ev(() => AU.UI.talkNpc('porto_foreman')); const c4 = await dlg(); note('C4', '고른 뒤 저장하고 다시 말을 걸어도 고른 쪽 말', /조용히 다루지/.test(c4[0]), c4[0]); await close();
  await set(REG.concat('q_a1_variant'), { q_a1_traces: { state: 'ready', prog: [2, 1] } }, { nikos_leo: true }); await ev(() => AU.UI.talkNpc('porto_foreman')); const c5 = await dlg(); note('C5', '선택 기록이 없는 저장은 전과 같은 말', c5.length === 7 && c5[0] === '수고했네. 자네 덕에 창고 일이 한결 분명해졌어.', c5[0]); await close();
  note('Z', '오류 없음', errs.length === 0, errs.join(' | ') || '0건');
  await b.close(); const f = R.filter((x) => !x).length; console.log('\n' + (R.length - f) + '/' + R.length + ' 통과'); process.exit(f ? 1 : 0);
})();
