/* 1막 4장 끝 장면(hideout_finale.js): 서서 대사 → 싸움 → 주사 → 다시 싸움 → 도망 → 마지막 실험 → 움브라 → 삼켜짐 → 깨진 안경.
   이미 지난 저장·장면 도중에 나간 저장·쓰러진 뒤 다시 들어온 경우에 막히지 않는지도 확인. PART=1 흐름, PART=2 저장(없으면 둘 다) */
const L = require('./test_mode_lib.js'), sleep = L.sleep, PART = process.env.PART || '';
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n, c || x === undefined ? '' : ':: ' + JSON.stringify(x)); };
const prep = (s) => s.G(() => { if (window.__p) return; window.__p = 1; window.__log = []; setInterval(() => { if (!AU.UI.anyOpen()) AU.World.update(0.03); }, 15); });
const st = (s) => s.G(() => { const W = AU.World, c = AU.Hideout.cast(), F = AU.G.S.flags, o = {}; for (const k of Object.keys(c)) if (c[k]) o[k] = Object.assign({}, c[k]); return { map: W.mapId, cut: W.cutting(), blocked: W.isBlocked(), dlg: AU.UI.dialog ? AU.UI.dialog.i : null, px: W.player.x, hp: AU.G.S.hp, cast: o, mon: Object.fromEntries(W.monsters.filter((m) => m.alive).map((m) => [m.type, { x: m.x, hp: m.hp, max: m.maxHp }])), q: [AU.G.questStatus('q_h1d'), AU.G.questStatus('q_h1f')], met: !!F.study_met, mut: !!F.viren_mutated, sum: !!F.umbra_summoned, time: W.time }; });
// 대사를 넘기며 조건이 될 때까지. 넘긴 대사를 돌려줌
const play = async (s, cond, god = true) => { for (let i = 0; i < 900; i++) { const r = await s.G(([f, god]) => { const d = AU.UI.dialog, W = AU.World; if (god) { AU.G.S.hp = 9999; } if (d && !d.opt.choices) { const l = d.lines[d.i]; __log.push((l.npc ? AU.Profile.fmt(l.npc.name) + ': ' : '') + (l.t || l)); AU.UI.advanceDialog(); return null; } return !d && new Function('W', 'C', 'return ' + f)(W, AU.Hideout.cast()) ? __log.splice(0) : null; }, [cond, god]); if (r) return r; await sleep(30); } return null; };
const free = (t) => `!W.isBlocked() && W.monsters.some((m) => m.alive && m.type === '${t}')`;
const strike = (s, type, hp) => s.G(([t, hp]) => { const W = AU.World, m = W.monsters.find((m) => m.alive && m.type === t); if (hp) { m.hp = Math.floor(m.maxHp * hp) - 1; } else { m.hp = 1; W.hurtMonster(m, 1, 1, 0); } }, [type, hp]);
const enter = async (s, map, x) => { await s.G(([m, x]) => AU.World.enterMap(m, x), [map, x]); await sleep(60); };

const flow = async () => {
  const s = await L.open('admin'); await s.title(); await s.jump('q_h1d:active'); await prep(s); await sleep(150);
  let a = await st(s); ok('들어가면 둘 다 서 있고 장면이 시작됨', a.cut && a.mon.hide_viren2 && a.mon.hide_viren2.x === 820 && a.cast.fa.x === 960 && a.cast.fa.dir === -1, a);
  await s.until(() => !!AU.UI.dialog); const h0 = (await st(s)).mon; await sleep(600); a = await st(s); ok('대사하는 동안 비렌이 움직이거나 부르지 않음', a.mon.hide_viren2.x === 820 && Object.keys(a.mon).length === 1 && Object.keys(h0).length === 1, a.mon);
  let log = await play(s, free('hide_viren2')); a = await st(s); ok('대사 12줄 뒤 싸움, 파우스토스는 문 앞에 섬', log && log.length === 12 && a.cast.fa.x === 1140 && a.met, [log, a]);
  const p0 = await s.G(() => JSON.stringify(AU.Hideout.cast().fa)); await sleep(900); ok('싸우는 동안 파우스토스가 제자리에서 왼쪽을 보고 서 있음', (await s.G(() => JSON.stringify(AU.Hideout.cast().fa))) === p0 && a.cast.fa.dir === -1, p0);
  ok('싸움은 실제로 진행됨(주인공이 움직일 수 있음)', !(await st(s)).blocked);
  await strike(s, 'hide_viren2', 0.5); await s.until(() => !!AU.Hideout.cast().viren); a = await st(s); ok('절반이 되면 싸움이 멈추고 비렌이 무릎 꿇음(깃발은 아직)', a.cast.viren && a.cast.viren.pose === 'kneel' && !a.mon.hide_viren2 && !a.mut, a);
  let near = null, used = 0; for (let i = 0; i < 500; i++) { const r = await s.G(() => { const d = AU.UI.dialog, c = AU.Hideout.cast(); if (d) AU.UI.advanceDialog(); AU.G.S.hp = 9999; return { syr: c.fa && c.fa.syringe, push: c.fa && c.fa.push || 0, d: c.viren ? Math.abs(c.fa.x - c.viren.x) : null, done: !!AU.G.S.flags.viren_mutated }; }); if (r.syr && r.push > 0) { near = r.d; used = Math.max(used, r.push); } if (r.done) break; await sleep(25); }
  ok('파우스토스가 곁까지 걸어와 주사를 놓음', near != null && near < 80 && used > 0, [near, used]);
  await play(s, free('hide_viren_mut')); a = await st(s); ok('변형된 비렌(HP 그대로 2800)과 다시 싸움, 파우스토스는 문 앞으로 돌아감', a.mon.hide_viren_mut.max === 2800 && a.mut && a.cast.fa.x === 1140 && !a.cast.fa.syringe, a);
  await strike(s, 'hide_viren_mut'); await s.until(() => AU.World.cutting()); log = await play(s, '!W.isBlocked()'); a = await st(s);
  ok('비렌이 쓰러지면 당황한 파우스토스가 심부로 도망감', log && log.some((t) => /오지 말게/.test(t)) && !log.some((t) => /상관없네|따라올 용기/.test(t)) && a.cast.fa.gone && a.cast.viren.pose === 'lie' && a.q[0] === 'done' && a.q[1] === 'active', [log, a]);
  await enter(s, 'hide_study', 90); a = await st(s); ok('연구실에 다시 들르면 비렌이 쓰러져 있고 막히지 않음', a.cast.viren && !a.cast.fa && !a.cut, a);
  await enter(s, 'hide_boss', 90); a = await st(s); ok('심부: 늑대와 파우스토스가 있고 움브라는 아직 없음', a.cut && a.cast.beast && a.cast.fa.syringe && !a.mon.umbra_boss && !a.sum, a);
  log = await play(s, free('umbra_boss')); a = await st(s); ok('마지막 실험 → 움브라 탄생 → 파우스토스가 삼켜짐 → 싸움(HP 그대로 4500)', log && log.length === 12 && /삼켜진/.test(log.join()) && !a.cast.fa && !a.cast.umbra && a.mon.umbra_boss.max === 4500 && a.sum, [log, a]);
  await strike(s, 'umbra_boss'); await sleep(500); log = await play(s, "!W.isBlocked() && __log.some((t) => /살펴봐야겠다/.test(t))"); a = await st(s);
  ok('쓰러뜨린 자리에 깨진 안경, 뒤쪽 대사도 맞음', log && a.cast.glasses && /안경/.test(log.join()) && /삼켜졌어요/.test(log.join()) && !/달아났|달아나/.test(log.join()), log);
  await enter(s, 'hide_boss', 90); a = await st(s); ok('장부를 살피기 전에 다시 들어와도 안경이 남아 있고 막히지 않음', a.cast.glasses && !a.cut && !a.mon.umbra_boss, a);
  const err = s.errors.filter((e) => !/focus-without|gstatic/.test(e)); ok('콘솔 오류 없음(흐름)', !err.length, err.slice(0, 4)); await s.browser.close();
};

const saves = async () => {
  const s = await L.open('admin'); await s.title(); await s.jump('q_h1d:active'); await prep(s); await s.until(() => !!AU.UI.dialog);
  await enter(s, 'hide_lab', 2400); await sleep(400); let a = await st(s); ok('첫 대사 도중 맵이 바뀌어도(다시 불러오기 등) 풀려 있음', a.map === 'hide_lab' && !a.cut, a);
  await s.G(() => { if (AU.UI.dialog) AU.UI.cancelDialog(); }); await sleep(100); ok('나간 뒤 움직일 수 있음', !(await st(s)).blocked);
  await enter(s, 'hide_study', 90); await sleep(200); a = await st(s); ok('다시 들어오면 첫 대사부터', a.cut && a.cast.fa.x === 960 && !a.met, a); await play(s, free('hide_viren2'));
  await enter(s, 'hide_study', 90); let log = await play(s, free('hide_viren2')); ok('싸우다 나갔다 오면 짧은 대사 두 줄만', log && log.length === 2, log);
  await strike(s, 'hide_viren2', 0.5); await s.until(() => AU.World.cutting()); await enter(s, 'hide_study', 90); a = await st(s); ok('주사 장면 도중 나갔다 오면 싸움부터 다시(변형 전)', !a.mut, a); await play(s, free('hide_viren2')); ok('그 뒤 정상 진행', !!(await st(s)).mon.hide_viren2);
  await s.G(() => { AU.G.S.flags.viren_mutated = true; }); await enter(s, 'hide_study', 90); await play(s, free('hide_viren_mut')); a = await st(s); ok('변형 뒤 저장(예전 저장: study_met 없음 포함) → 바로 변형된 비렌과 싸움', a.mon.hide_viren_mut && !a.mon.hide_viren2 && a.cast.fa.x === 1140 && !a.blocked, a);
  await s.G(() => { const S = AU.G.S; delete S.flags.study_met; }); await enter(s, 'hide_study', 90); await play(s, free('hide_viren_mut')); ok('예전 저장도 같음', !!(await st(s)).mon.hide_viren_mut);
  await strike(s, 'hide_viren_mut'); await s.until(() => AU.World.cutting()); await enter(s, 'hide_boss', 90); a = await st(s); ok('쓰러뜨린 직후 나가도 심부 장면으로 이어짐', a.q[1] === 'active' && a.cut && a.cast.beast, a);
  await s.until(() => !!AU.UI.dialog); await s.G(() => AU.UI.cancelDialog()); await enter(s, 'hide_boss', 90); await sleep(100); a = await st(s); ok('심부 장면 도중 나갔다 오면 처음부터', a.cut && a.cast.beast && !a.sum, a);
  await s.G(() => { AU.G.S.flags.umbra_summoned = true; }); await enter(s, 'hide_boss', 90); await sleep(200); a = await st(s); ok('움브라를 이미 깨운 저장은 바로 싸움', a.mon.umbra_boss && !a.cut && !a.cast.fa, a);
  // 싸우다 쓰러졌을 때: 장면이 남아 막지 않음
  await s.G(() => { AU.G.S.flags.viren_mutated = false; AU.G.S.quests.q_h1d.state = 'active'; AU.G.S.quests.q_h1d.prog = [0]; delete AU.G.S.quests.q_h1f; }); await enter(s, 'hide_study', 90); await play(s, free('hide_viren2'));
  await s.G(() => { const W = AU.World, v = W.monsters.find((m) => m.type === 'hide_viren2'); W.player.dead = true; W.deadT = 0; v.hp = v.maxHp * 0.3; }); await sleep(600); a = await st(s); ok('쓰러진 동안에는 주사 장면이 시작되지 않음', !a.cut && !a.mut, a);
  const err = s.errors.filter((e) => !/focus-without|gstatic/.test(e)); ok('콘솔 오류 없음(저장)', !err.length, err.slice(0, 4)); await s.browser.close();
};
(async () => { if (PART !== '2') await flow(); if (PART !== '1') await saves(); console.log((fail ? 'FAIL' : 'PASS') + ' ' + pass + '/' + (pass + fail) + ' 통과'); process.exit(fail ? 1 : 0); })();
