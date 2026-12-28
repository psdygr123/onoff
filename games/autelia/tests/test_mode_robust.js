/* 장면 이동: 마구 옮겨도 멀쩡한지, 시험 중에 무엇을 해도 원래 저장이 그대로인지, 나가면 원래 캐릭터로 돌아오는지 */
const L = require('./test_mode_lib.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x).slice(0, 700))); };
const errs = (s, b) => s.errors.slice(b).filter((e) => !/focus-without-user-activation/.test(e));
const saves = async (s) => (await s.server()).filter((x) => x[0] !== 'addEvents');
(async () => {
  const part = process.env.PART || 'all', on = (p) => part === 'all' || part === p;
  if (on('rapid')) {
    const s = await L.open('admin'); await s.title(); await L.sleep(5000); const real = await s.real(), srv = (await saves(s)).length, b = s.errors.length;
    const seq = ['viren-mut', 'q_first:active', 'pro:5', 'q_h1d:active', 'warehouse-choice', 'pro:1', 'gorge-take', 'q_a3_scout:active', 'viren-end', 'q_v2:active', 'nikos', 'q_h1a:active', 'pro:8', 'lab-records', 'researcher', 'q_v1:ready', 'pro:3', 'lab-cell', 'q_s1_silver:offer', 'viren-mut'];
    for (let i = 0; i < 20; i++) { await s.until((id) => !!(window.AU && AU.main && AU.Test && AU.Test.go(id)), seq[i]); await L.sleep([0, 120, 700, 1600, 60][i % 5]); }   // 여는 도중·컷신·대화·전투 중에 옮김
    ok('20번 연달아 옮긴 뒤 마지막에 고른 장면', await s.until(() => !!(window.AU && AU.Test && AU.Test.ready && AU.Test.scene.id === 'viren-mut' && !AU.Test.leaving)), await s.G(() => [AU.Test.scene && AU.Test.scene.id, AU.Test.ready])); await L.sleep(1200);
    // 한 화면에서 같은 순간에 스무 번
    await s.G((q) => { for (const id of q) AU.Test.go(id); }, seq.slice().reverse()); ok('같은 순간에 20번 눌러도 마지막 장면 하나만', await s.until((id) => !!(window.AU && AU.Test && AU.Test.ready && AU.Test.scene.id === id && !AU.Test.leaving), seq[0])); await L.sleep(1200);
    const v = await s.G(() => ({ bars: document.querySelectorAll('.testbar').length, boss: AU.World.monsters.filter((m) => m.alive && m.d.boss).length, dlg: !!AU.UI.dialog, pro: AU.Prologue.on, map: AU.World.mapId, err: AU.main.lastError || null })); ok('남은 적·창·프롤로그 없음', v.bars === 1 && v.boss === 1 && !v.dlg && !v.pro && v.map === 'hide_boss' && !v.err, v);
    ok('콘솔 오류 없음', !errs(s, b).length, errs(s, b)); ok('원래 저장 그대로', (await s.real()) === real); ok('서버로 보낸 저장 없음', (await saves(s)).length === srv); await s.browser.close();
  }
  if (on('use')) {
    const s = await L.open('admin'); await s.title(); await L.sleep(5000); const real = await s.real(), srv = await saves(s), b = s.errors.length, ev0 = (await s.server()).filter((x) => x[0] === 'addEvents').length;
    ok('변형된 비렌전 열림', await s.jump('viren-mut')); const frame = s.page.frameLocator('iframe'); await L.sleep(300);
    const x0 = await s.G(() => AU.World.player.x); await s.page.keyboard.down('ArrowRight'); await s.until((x) => AU.World.player.x > x + 20, x0, 5000); await s.page.keyboard.up('ArrowRight'); const x1 = await s.G(() => AU.World.player.x); ok('열리자마자 키보드가 먹음', x1 > x0 + 20, [x0, x1]);
    // 전투 중 목록을 열면 멈추고, 닫으면 이어짐
    await frame.locator('#test-list').click(); const t0 = await s.G(() => AU.World.time); await L.sleep(400); ok('목록을 열면 게임이 멈춤', (await s.G(() => AU.World.time)) === t0); await s.page.keyboard.press('Escape'); await L.sleep(300); ok('Esc로 닫으면 이어짐', await s.G((t) => !AU.Test.panel && AU.World.time > t, t0));
    // 시험 중 온갖 저장: 쓰러짐·설정·창 위치·설문·미션·사진·슬롯 지우기·직접 쓰기
    const r = await s.G(async () => { const G = AU.G, o = {}; G.gainSilver(999); G.save('exit'); AU.UI.settings.mute = false; AU.main.saveSettings(); AU.UI.setTrackFold(true); AU.Store.set('autelia.winPos', { stats: { x: 9, y: 9 } }); AU.Store.remove('autelia.save'); AU.Store.set('autelia.active', 3);
      const ph = AU.SCALES.pss10_ko; ph.items.forEach((it) => AU.Survey.setAnswer('pss', 'check', it.itemId, 1)); o.survey = AU.Survey.submit('pss', 'check').ok; G.discoverMissions(); G.addCheckin({ scale: 'PSS', score: 10 }); const id = AU.MISSIONS.find((m) => G.ms(m.id).state === 'available').id; o.mission = G.setMissionState(id, 'accept');
      localStorage.setItem('hack', '1'); localStorage.removeItem('autelia.save:' + AU.Store.ns); localStorage.clear(); try { await AU.MissionEvidence.op('readwrite', (st) => st.add(new Blob(['x']), 'x')); o.photo = '저장됨'; } catch (e) { o.photo = '막힘'; } AU.main.cloudPush(); AU.main.reportProgress(); AU.Telemetry.send('quest_done', { quest: 'q_first' }); AU.main.post('record', { event: 'x' }); AU.main.post('data', { keys: {} }); return o; });
    ok('시험 중에도 설문·미션은 화면에서 정상 동작, 사진 저장만 막힘', r.survey && r.mission && r.photo === '막힘', r);
    await s.G(() => { AU.G.S.hp = 0; AU.World.player.dead = true; AU.World.deadT = 0; }); ok('쓰러짐 창', await s.until(() => !!document.querySelector('.death-note .dn-opt'), null, 8000)); await frame.locator('#test-again').click();
    ok('쓰러진 채로 [이 장면 다시] → 처음 상태', await s.until(() => !!(window.AU && AU.Test && AU.Test.ready && !AU.Test.leaving && AU.Test.scene.id === 'viren-mut' && AU.G.S.hp === AU.G.d().maxHp && !AU.World.player.dead && !document.querySelector('.death-note') && AU.G.S.silver < 900)));
    // 보스를 실제로 쓰러뜨리면 다음 이야기가 이어지는지
    await s.G(() => { const m = AU.World.monsters.find((q) => q.type === 'hide_viren_mut'); m.hp = 1; AU.World.player.x = m.x - 90; AU.World.player.dir = 1; }); const until = Date.now() + 15000; while (Date.now() < until && !(await s.G(() => !!AU.G.S.flags.boss_hide_viren_mut))) { await s.G(() => { const m = AU.World.monsters.find((q) => q.type === 'hide_viren_mut'), p = AU.World.player; if (m) { p.x = m.x - 90; p.dir = 1; } AU.G.S.hp = AU.G.d().maxHp; }); await s.page.keyboard.down('ControlLeft'); await L.sleep(120); await s.page.keyboard.up('ControlLeft'); }
    ok('비렌을 쓰러뜨리면 마지막 장면이 이어짐', await s.until(() => !!AU.UI.dialog && AU.World.cutting() && AU.Hideout.cast().viren, null, 9000));
    await L.sleep(17000);   // 플랫폼이 행동 기록을 모아 보내는 15초를 넘김
    ok('원래 저장이 한 글자도 안 바뀜', (await s.real()) === real, null); ok('서버로 보낸 진행·저장·토큰 없음', JSON.stringify(await saves(s)) === JSON.stringify(srv), await saves(s)); ok('행동 기록도 보내지 않음', (await s.server()).filter((x) => x[0] === 'addEvents').length <= ev0 + 1 && !/quest|umbra|map_enter/.test(JSON.stringify((await s.server()).slice(ev0))), null);
    await frame.locator('#test-exit').click(); await L.sleep(500); await s.title(); const back = await s.G(() => ({ on: AU.Test.on, t: document.querySelector('#btn-start').textContent, bar: !!document.querySelector('.testbar') })); ok('나가면 원래 캐릭터의 시작 화면', !back.on && !back.bar && /Lv\.6/.test(back.t), back); ok('나간 뒤에도 원래 저장 그대로', (await s.real()) === real);
    await s.G(() => document.querySelector('#btn-start').click()); await L.sleep(800); const g = await s.G(() => ({ lv: AU.G.S.level, sil: AU.G.S.silver, n: AU.G.S.profile.name, fat: AU.G.S.fatigue, top: AU.G.S.equip.top })); ok('옛 저장(v1)으로 이어하기 정상', g.lv === 6 && g.sil === 77 && g.n === '렬이' && g.fat === 30 && g.top === 'cloth_a', g);
    // 원래 캐릭터로 놀던 중에 이동 → 그 자리까지 저장되고, 돌아오면 거기서 이어짐
    await s.G(() => { AU.UI.dialog = null; AU.G.gainSilver(23); }); ok('놀던 중에 이동', await s.jump('q_v2:active')); const mid = await s.real(); ok('이동 직전까지의 진행이 원래 저장에 남음', /"silver":100/.test(JSON.parse(mid)['autelia.save:' + L.NS])); await L.sleep(3000); ok('그 뒤 시험 중에는 그대로', (await s.real()) === mid);
    await s.G(() => location.reload()); await L.sleep(1200); await s.title(); ok('시험 중 그냥 새로고침해도 원래 캐릭터', await s.G(() => !AU.Test.on)); 
    ok('콘솔 오류 없음', !errs(s, b).length, errs(s, b)); await s.browser.close();
  }
  if (on('new')) { const s = await L.open('admin', { save: null }); await s.title(); await L.sleep(5000); const real = await s.real(); ok('저장이 하나도 없는 관리자도 열림', await s.jump('q_h1f:active')); ok('이름·모습은 기본값', await s.G(() => AU.G.S.profile.name === '시험이')); await L.sleep(500); ok('저장이 생기지 않음', (await s.real()) === real); await s.browser.close(); }
  console.log(pass + '/' + (pass + fail) + ' 통과'); process.exit(fail ? 1 : 0);
})();
