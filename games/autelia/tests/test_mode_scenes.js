/* 장면 이동: 목록의 모든 장면을 앞에서 뒤로, 다시 뒤에서 앞으로 옮겨 다니며 상태·오류·원래 저장을 확인.
   PART=1/3 처럼 나누어 돌릴 수 있음(장면을 몇 개씩 건너뛰며 나눔), IDS=viren-mut,night-raid 처럼 고를 수도 있음. 저장소 맨 위에서 http.server 8800 필요 */
const L = require('./test_mode_lib.js');
(async () => {
  let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; if (!c) console.log('FAIL', n, '::', x === undefined ? '' : JSON.stringify(x)); };
  const [pi, pn] = (process.env.PART || '1/1').split('/').map(Number), s = await L.open('admin'); await s.title(); await L.sleep(2500);
  const all = await s.G(() => AU.Test.list().map((x) => x.id)), ids = process.env.IDS ? process.env.IDS.split(',') : all.filter((_, i) => i % pn === pi - 1), real = await s.real(), srv = (await s.server()).filter((x) => x[0] !== 'addEvents').length;
  const base = s.errors.length, states = {};
  const look = () => s.G(() => {
    const T = AU.Test, sc = T.scene, S = AU.G.S, W = AU.World, ch = T.chain(), q = sc.quest || sc.after, k = ch.indexOf(q), st = Object.fromEntries(Object.entries(S.quests).map(([i, r]) => [i, r.state])), bad = [];
    if (sc.pro != null) { if (!AU.Prologue.on || S.prologue.state !== AU.Prologue.ORDER[sc.pro]) bad.push('프롤로그 장면이 아님'); }
    else {
      if (AU.Prologue.on) bad.push('프롤로그가 켜져 있음');
      if (k >= 0) {
        ch.slice(0, k).forEach((i) => { if (st[i] !== 'done') bad.push('앞 퀘스트가 안 끝남 ' + i); });
        ch.slice(k + 1).forEach((i) => { if (st[i] && !(sc.after && AU.QUESTS[q].next === i)) bad.push('뒤 퀘스트가 섞임 ' + i); });
        const want = sc.after ? 'done' : sc.at === 'offer' ? undefined : sc.at === 'ready' ? 'ready' : 'active'; if (st[q] !== want) bad.push('상태 ' + st[q] + ' ≠ ' + want);
        if (sc.at === 'offer') { if (AU.G.questStatus(q) !== 'available') bad.push('의뢰를 받을 수 없음 ' + AU.G.questStatus(q)); if (!W.map.npcs.some((n) => n.id === AU.QUESTS[q].giver && Math.abs(n.x - W.player.x) < 260)) bad.push('의뢰인이 곁에 없음'); }
        if (sc.at === 'ready' && !W.map.npcs.some((n) => n.id === (AU.QUESTS[q].turnIn || AU.QUESTS[q].giver) && Math.abs(n.x - W.player.x) < 260)) bad.push('보고할 사람이 곁에 없음');
        if (S.level < AU.QUESTS[q].minLevel) bad.push('레벨 모자람 ' + S.level);
        if (AU.chapterOf(q).act === 1 && (S.level > 15 || S.jobChanged)) bad.push('1막인데 Lv' + S.level); if (AU.G.awakened() !== (k > ch.indexOf('q_a3_scout') || (sc.after === 'q_a3_scout'))) bad.push('각성 상태가 다름');
        if (k > 1 && !S.equip.weapon) bad.push('무기 없음');
      }
      if (S.hp !== AU.G.d().maxHp) bad.push('HP ' + S.hp + '/' + AU.G.d().maxHp);
      if (W.mapId !== S.map || !(W.player.x >= 0 && W.player.x <= W.map.width)) bad.push('위치 이상');
      for (const i of Object.keys(S.inv)) if (!AU.ITEMS[i] || !(S.inv[i] > 0)) bad.push('물건 이상 ' + i);
      if (sc.boss && !W.monsters.some((m) => m.alive && (m.d.boss || sc.boss === 'mob'))) bad.push('싸울 상대가 없음');
    }
    if (document.querySelectorAll('.testbar').length !== 1) bad.push('띠 ' + document.querySelectorAll('.testbar').length); if (AU.main.lastError) bad.push('오류 ' + AU.main.lastError.slice(0, 200));
    const Q = Object.fromEntries(Object.entries(S.quests).map(([i, r]) => [i, [r.state, r.prog, r.spots]]));
    return { bad, at: W.mapId, name: T.titleOf(sc), state: JSON.stringify([S.level, S.exp, S.job, S.silver, S.stats, S.alloc, S.freePoints, S.inv, S.equip, Q, sc.pro != null ? S.prologue : Object.fromEntries(Object.entries(S.flags).filter(([k]) => !/_hint$/.test(k))), S.skills]) };
  });
  const run = async (list, dir) => { for (const id of list) {
    const okj = await s.jump(id); ok(id + ' 열림(' + dir + ')', okj); if (!okj) continue; await L.sleep(250);
    const r = await look(); ok(id + ' 상태(' + dir + ')', !r.bad.length, r.bad); if (process.env.LIST && dir === '앞으로') console.log(id.padEnd(22), r.at.padEnd(14), r.name, JSON.parse(r.state)[0]);
    if (states[id]) ok(id + ' 앞으로·뒤로 갔을 때 같은 상태', states[id] === r.state, (() => { const a = states[id], b = r.state; let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a.slice(Math.max(0, i - 80), i + 160), b.slice(Math.max(0, i - 80), i + 160)]; })()); else states[id] = r.state;
    if (process.env.SHOT_DIR && dir === '앞으로') { await L.sleep(700); await s.page.screenshot({ path: process.env.SHOT_DIR + '/' + id.replace(/:/g, '_') + '.png', clip: { x: 120, y: 190, width: 1160, height: 652 } }); }
  } };
  await run(ids, '앞으로'); await run(ids.slice().reverse(), '뒤로');
  ok('원래 저장이 한 글자도 안 바뀜', (await s.real()) === real); ok('서버로 진행·저장을 보내지 않음', (await s.server()).filter((x) => x[0] !== 'addEvents').length === srv, await s.server());
  const err = s.errors.slice(base).filter((e) => !/focus-without-user-activation/.test(e)); ok('콘솔 오류 없음', !err.length, err.slice(0, 5));
  console.log((fail ? 'FAIL' : 'PASS') + ' 장면 ' + ids.length + '개(전체 ' + all.length + '개) × 앞뒤 · ' + pass + '/' + (pass + fail) + ' 통과'); await s.browser.close(); process.exit(fail ? 1 : 0);
})();
