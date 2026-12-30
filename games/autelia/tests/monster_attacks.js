/* 몬스터 공격 방식(js/attacks.js) 시험
   게임 시간은 updateMonsters·updateProjs를 직접 돌려 진행합니다(실제 키 입력 시험이 아님).
   A 몬스터마다 두 가지 이상, 준비 0.5초 이상 · B 가만히 서 있으면 맞음 · C 알맞게 피하면 안 맞음 · D 하는 중에 때려도 끊기지 않음 · E 맵을 옮기면 날아가던 것이 사라짐 */
const { chromium } = require('playwright');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards';
const R = []; const note = (id, name, ok, ev) => { R.push({ id, ok }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + ev); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const ev = (fn, a) => p.evaluate(fn, a);
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); } if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('arche')); await sleep(200);
  await ev(() => { AU.World.enterMap('forest', 300, true); }); await sleep(300);

  const act1 = await ev(() => { const s = new Set(); for (const k of ['harbor_road', 'forest', 'docks', 'docks_inner', 'valley', 'gorge', 'hide_outer', 'hide_tunnel', 'hide_lab', 'east_road', 'loading', 'crystal']) for (const q of ((AU.MAPS[k] || {}).spawns || [])) s.add(q.type); return [...s]; });
  const a1 = await ev((l) => Object.keys(AU.Attacks.TABLE).concat(Object.keys(AU.Attacks.ACT2 || {})).map((k) => ({ k, n: (AU.MONSTERS[k].attacks || []).length, kinds: AU.MONSTERS[k].attacks.map((r) => r[0]), known: AU.MONSTERS[k].attacks.every((r) => AU.Attacks.KINDS[r[0]]) })), act1);
  note('A1', '몬스터마다 공격 두 가지 이상', a1.length >= 19 && a1.every((x) => x.n >= 2 && x.known), a1.filter((x) => x.n < 2 || !x.known).map((x) => x.k).join(',') || a1.length + '종');
  const miss = await ev((l) => l.filter((k) => !AU.MONSTERS[k].attacks), act1);
  note('A2', '1막 사냥터의 일반 몬스터는 모두 새 방식', miss.length === 0, act1.length + '종 확인, 빠진 것: ' + (miss.join(',') || '없음'));

  // 공격 하나만 쓰게 해서 돌려 봄. move(m, p, t): 주인공을 옮기는 법
  const run = (type, kind, how, gap) => ev(([type, kind, how, gap]) => {
    const W = AU.World, pl = W.player, S = AU.G.S; W.monsters = []; W.projs = []; W.fx = []; pl.dead = false; pl.invuln = 0; pl.x = 900; pl.y = 590; pl.vy = 0; W.trans = null; W.map = Object.assign({}, W.map, { width: 2400, noMonster: null }); let hits = 0, seen = new Set(), wt = 9, air = -1;
    const m = W.spawn(type, 900 + gap, 590, 100, 2300, 't'); m.d = Object.assign({}, m.d, { chase: 900, sight: 0, kite: 0, arena: null, opener: null, summon: null }); const row = AU.MONSTERS[type].attacks.concat(AU.MONSTERS[type].rageAttacks || []).find((r) => r[0] === kind); m.d.attacks = [row]; m.d.rageAttacks = null; m.cd = 0; m.dir = -1; m.state = 'chase';
    const ans = AU.Attacks.KINDS[kind].answer; let done = false, side = 0, tEnd = 0, tgt = 0; S.hp = AU.G.d().maxHp;
    for (let i = 0; i < 60 * 9 && !done; i++) {
      const dt = 1 / 60, hp = S.hp; seen.add(m.state); if (m.state === 'windup') wt = Math.min(wt, m.wt);
      if (how === 'dodge' && m.atk) {
        const react = m.state !== 'windup' || m.st > 0.25, go = (d) => { pl.x += d * 180 * dt; };
        if (kind === 'leapslam' && air < 0 && W.projs.some((q) => q.own === 'spike' && q.t > -0.05 && !q.done && Math.abs(q.x - pl.x) < 60)) air = 0;   // 내려앉은 뒤 옆으로 솟는 결정은 뛰어넘음
        if (ans === 'jump') { const q = W.projs.filter((q) => q.t >= 0 && Math.abs(q.x - pl.x) < Math.abs(q.vx) * 0.17 + 50 && !q.done)[0]; const run = m.state === 'lunge' && Math.abs(m.x - pl.x) < m.d.w / 2 + 24 + m.d.speed * m.atk.speed * 0.15; const lb = kind === 'longbite' && m.state === 'windup' && m.wt - m.st < 0.1; if ((q || run || lb) && air < 0) air = 0; }
        else if ((kind === 'sweep' || (ans === 'back' && !['lob', 'volley', 'boulder'].includes(kind))) && react) go(pl.x < m.x ? -1 : 1);
        else if (['lob', 'boulder'].includes(kind) && W.projs.some((q) => q.own === 'flask' && !q.done)) go(-1);
        else if (kind === 'volley') { const q = W.projs.filter((q) => q.own === 'flask'); if (q.length && !tgt) tgt = pl.x - 75; if (tgt && pl.x > tgt) go(-1); }
        else if (ans === 'past') { if (['pounce', 'leapslam'].includes(kind) ? m.state === 'lunge' : m.state !== 'windup' || m.st > m.wt * m.atk.lock + 0.05) { side = side || (['pounce', 'leapslam'].includes(kind) ? -1 : 1); if (side < 0 || pl.x < m.x + 60) go(side); } }
        else if (ans === 'close' && react && Math.abs(m.x - pl.x) > 30) go(pl.x < m.x ? 1 : -1);
      }
      if (air >= 0) { air += dt; const h = 520 * air - 700 * air * air; if (h <= 0) { air = -1; pl.y = 590; } else pl.y = 590 - h; }
      const was = m.state; W.updateMonsters(dt); pl.vx = 0; pl.invuln = Math.max(0, pl.invuln - dt); if (S.hp < hp) hits++; if (S.hp < 50) S.hp = AU.G.d().maxHp;
      if (was === 'recover' && m.state === 'chase') { m.cd = 99; tEnd = i; m.d.speed = 0; } if (tEnd && i > tEnd + 100 || (tEnd && !W.projs.length)) done = true;
    }
    return { hits, wt: +wt.toFixed(2), seen: [...seen], done, dodgeStat: AU.G.d().dodge };
  }, [type, kind, how, gap]);
  const GAP = { charge: 150, backcharge: 120, turncharge: 120, pounce: 150, sting: 135, kunai: 260, thrust: 125, dashstab: 150, lob: 260, roll: 260, quake: 120, longbite: 120 };
  const bad = { stand: [], dodge: [], wt: [], end: [] }; let n = 0;
  await ev(() => { AU.G.S.level = 30; const d0 = AU.G.d; AU.G.d = function () { return Object.assign({}, d0.apply(this, arguments), { dodge: 0, maxHp: 99999 }); }; });   // 확률 회피는 빼고 거리와 때만 봄
  for (const { k, kinds } of a1) for (const kind of kinds) {
    if (kind === 'summon') continue; n++; const g = GAP[kind] || 85, s = await run(k, kind, 'stand', g), d = await run(k, kind, 'dodge', g);
    if (!s.hits) bad.stand.push(k + ':' + kind); if (d.hits) bad.dodge.push(k + ':' + kind + '×' + d.hits); if (s.wt < 0.5) bad.wt.push(k + ':' + kind); if (!s.done) bad.end.push(k + ':' + kind + JSON.stringify(s.seen));
  }
  // 보스 비렌: 연구원(hide_viren2)과 변한 뒤(hide_viren_mut)
  const vk = await ev(() => Object.keys(AU.Attacks.VIREN).map((k) => { const d = AU.MONSTERS[k]; return { k, kinds: [...new Set(d.attacks.concat(d.rageAttacks).map((r) => r[0]))] }; }));
  const VGAP = { sweep: 160, rampage: 105, leapslam: 260, rush: 260, boulder: 280, stomp: 170, spray: 110, volley: 260, lob: 260, roll: 260 };
  for (const { k, kinds } of vk) for (const kind of kinds) { if (kind === 'summon') continue; n++; const s = await run(k, kind, 'stand', VGAP[kind]), d = await run(k, kind, 'dodge', VGAP[kind]); if (!s.hits) bad.stand.push(k + ':' + kind); if (d.hits) bad.dodge.push(k + ':' + kind + '×' + d.hits); if (s.wt < 0.5) bad.wt.push(k + ':' + kind); if (!s.done) bad.end.push(k + ':' + kind + JSON.stringify(s.seen)); }
  const own = await ev(() => { const a = new Set(AU.MONSTERS.hide_viren2.attacks.concat(AU.MONSTERS.hide_viren2.rageAttacks).map((r) => r[0])), b = AU.MONSTERS.hide_viren_mut.attacks.concat(AU.MONSTERS.hide_viren_mut.rageAttacks).map((r) => r[0]); return { same: b.filter((k) => a.has(k)), n1: a.size, n2: new Set(b).size }; });
  note('V1', '비렌은 변하기 전과 뒤의 공격이 하나도 겹치지 않음', own.same.length === 0 && own.n1 >= 4 && own.n2 >= 6, JSON.stringify(own));
  const v2 = await ev(() => { const W = AU.World, pl = W.player; W.monsters = []; W.projs = []; pl.dead = false; pl.x = 600; pl.y = 590; const m = W.spawn('hide_viren_mut', 850, 590, 100, 2300, 't'); m.d = Object.assign({}, m.d, { arena: [185, 1095] }); const seen = []; let last = '', stun = 0, half = false; const D0 = AU.G.S.hp;
    for (let i = 0; i < 60 * 90; i++) { pl.invuln = 9; pl.vx = 0; pl.y = 590; pl.x = 600; if (i === 60 * 40) { m.hp = m.maxHp * 0.45; half = true; } W.updateMonsters(1 / 60); if (m.state === 'windup' && last !== 'windup') seen.push((half ? '2' : '1') + m.pat); if (m.stun) stun = Math.max(stun, m.st); last = m.state; if (m.x < 184 || m.x > 1096) return { out: m.x }; }
    return { seen: [...new Set(seen)], first2: seen.find((s) => s[0] === '2' && s !== '2' + seen.filter((q) => q[0] === '1').pop().slice(1)), roars: seen.filter((s) => /roar/.test(s)).length, stun: +stun.toFixed(1) }; });
  note('V2', '성나면 한 번 울부짖고 새 공격이 더해지며, 벽에 부딪히면 1.5초 넘게 비틀거림', !v2.out && v2.roars === 1 && ['rampage', 'boulder', 'stomp'].some((k) => v2.seen.includes('2' + k)) && !['rampage', 'boulder', 'stomp'].some((k) => v2.seen.includes('1' + k)) && v2.stun >= 1.5, JSON.stringify(v2));
  const v3 = await ev(() => { const W = AU.World, pl = W.player, S = AU.G.S, out = {}, L = AU.MONSTERS.hide_viren_mut.arena;
    for (const [n, x, up] of [['corner', 40, 0], ['jump', 40, 120], ['behind', 700, 0]]) { W.monsters = []; W.projs = []; pl.dead = false; pl.x = x; pl.y = 590 - up; const m = W.spawn('hide_viren_mut', 500, 590, 100, 2300, 't'); m.atk = Object.assign({}, AU.Attacks.KINDS.rush, { kind: 'rush' }); m.pat = 'rush'; m.state = 'lunge'; m.st = 0; m.hitN = 0; m.dir = -1; m.wt = 1; S.hp = AU.G.d().maxHp; const hp = S.hp; for (let i = 0; i < 240 && m.state === 'lunge'; i++) { pl.invuln = 0; pl.x = x; pl.y = 590 - up; pl.vx = pl.vy = 0; W.updateMonsters(1 / 60); } out[n] = { hit: S.hp < hp, x: Math.round(m.x), st: m.state }; }
    return { out, L, maps: ['hide_study', 'hide_boss'].map((k) => AU.MAPS[k].width) }; });
  note('V3', '벽까지 돌진: 방의 구석에 서 있으면 맞고, 뛰거나 등 뒤에 있으면 안 맞음', v3.out.corner.hit && !v3.out.jump.hit && !v3.out.behind.hit && v3.out.corner.x === v3.L[0] && v3.maps.every((w) => w === 1280), JSON.stringify(v3));
  const p1 = await ev(() => { const rec = () => { const c = { n: 0 }; return new Proxy(c, { get: (t, k) => (k === 'n' ? t.n : k === 'drawImage' ? () => { t.n++; } : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); }, s = AU.Attacks.KINDS, q = { blade: { own: 'blade', x: 0, y: 0, t: 0.2, h: 40, dir: 1 }, spike: { own: 'spike', x: 0, y: 0, t: 0.2, h: 50, w: 20, seed: 1 }, flask: { own: 'flask', x: 0, y: 0, t: 0.2, dir: 1, s: s.lob }, rock: { own: 'flask', x: 0, y: 0, t: 0.2, dir: 1, s: s.boulder } }, has = AU.Img.has, get = AU.Img.get, out = {};
    for (const on of [1, 0]) { AU.Img.has = () => !!on; AU.Img.get = () => ({ naturalWidth: 10, naturalHeight: 10 }); for (const k in q) { const c = rec(); AU.Attacks.drawProj(c, AU.World, q[k]); out[k + on] = c.n; } } AU.Img.has = has; AU.Img.get = get; return out; });
  note('P1', '결정·약병·돌덩이·쿠나이는 그림이 있으면 그림으로, 없으면 도형으로 그림', ['spike', 'flask', 'rock', 'blade'].every((k) => p1[k + 1] === 1 && p1[k + 0] === 0), JSON.stringify(p1));
  const r1 = await ev(() => { const W = AU.World, M = AU.MONSTERS, bad = []; let n = 0; for (const k in M) { if (!M[k].atk || !M[k].hp) continue; n++; W.monsters = []; W.projs = []; W.fx = []; W.player.x = 600; W.player.y = 590; W.player.invuln = 99; const m = W.spawn(k, 760, 590, 100, 1200, 'r'); m.dir = -1; W.startAttack(m); for (let i = 0; i < 60 && m.state === 'windup' && m.st < m.wt - 0.05; i++) W.updateMonsters(1 / 60); if (W.fx.some((f) => !['mbit'].includes(f.kind)) || W.projs.length) bad.push(k + ':' + W.fx.map((f) => f.kind).join('+')); } W.monsters = []; W.projs = []; W.fx = []; return { n, bad, warn: typeof W.drawBossWarn }; });
  note('R1', '공격을 준비하는 동안 원이나 다른 표시를 그리지 않음(보스 포함)', r1.n > 60 && !r1.bad.length && r1.warn === 'undefined', r1.bad.join(',') || r1.n + '종 확인');
  const k1 = await ev(() => { const W = AU.World; W.projs = []; W.monsters = []; W.player.x = 80; const m = W.spawn('merc', 700, 590, 100, 1200, 'k'); m.dir = 1; AU.Attacks.SHOOT.blades(W, m, Object.assign({}, AU.Attacks.KINDS.kunai, { range: 200 })); let stuck = 0; for (let i = 0; i < 40; i++) { W.updateProjs(1 / 60); if (W.projs.some((q) => q.own === 'stuck')) stuck++; } const hp = AU.G.S.hp, q = W.projs.find((q) => q.own === 'stuck'); if (q) W.player.x = q.x; for (let i = 0; i < 70; i++) W.updateProjs(1 / 60); return { stuck: stuck > 0, hurt: AU.G.S.hp < hp, left: W.projs.length }; });
  note('K1', '빗나간 쿠나이는 바닥에 박혔다가 사라지고, 박힌 것에는 안 맞음', k1.stuck && !k1.hurt && k1.left === 0, JSON.stringify(k1));
  note('A3', '모든 공격이 0.5초 이상 준비함', bad.wt.length === 0, bad.wt.join(',') || n + '가지 확인');
  note('B1', '가만히 서 있으면 맞음', bad.stand.length === 0, bad.stand.join(',') || n + '가지 확인');
  note('B2', '공격이 끝나면 다시 다가오기로 돌아감', bad.end.length === 0, bad.end.join(',') || n + '가지 확인');
  note('C1', '공격마다 정해 둔 방법으로 피하면 안 맞음', bad.dodge.length === 0, bad.dodge.join(',') || n + '가지 확인');

  const c2 = await ev(() => { const A = AU.Attacks, W = AU.World, m = { x: 1000, y: 590, dir: -1, d: { w: 60 } }, s = A.KINDS.thrust, p = W.player; p.y = 590; const at = (x) => { p.x = x; return A.inReach(W, m, s); }; return { tip: at(860), hug: at(965), behind: at(1080), far: at(800) }; });
  note('C2', '창 찌르기: 창끝은 맞고, 붙거나 뒤에 있거나 멀면 안 맞음', c2.tip && !c2.hug && !c2.behind && !c2.far, JSON.stringify(c2));
  const d1 = await ev(() => { const W = AU.World, pl = W.player; W.monsters = []; pl.x = 900; pl.y = 590; const m = W.spawn('crab', 980, 590, 100, 2300, 't'); m.hp = m.maxHp = 1e9; m.cd = 0; m.state = 'chase'; const st = new Set(), pt = new Set(); for (let i = 0; i < 60 * 20; i++) { pl.invuln = 9; pl.x = 900; if (i % 20 === 0) W.hurtMonster(m, 0.01, 1, 120); W.updateMonsters(1 / 60); st.add(m.state); if (m.atk) pt.add(m.pat); } return { st: [...st], pt: [...pt] }; });
  note('D1', '맞는 중에도 공격이 이어지고 두 가지를 섞음', ['windup', 'strike', 'recover'].every((s) => d1.st.includes(s)) && d1.pt.length === 2, JSON.stringify(d1));
  const e1 = await ev(() => { const W = AU.World; W.projs = []; const m = W.spawn('lab_thrower', 1100, 590, 100, 2300, 't'); m.dir = -1; const s = Object.assign({}, AU.Attacks.KINDS.lob); AU.Attacks.SHOOT.flask(W, m, s); const a = W.projs.length; for (let i = 0; i < 70; i++) W.updateProjs(1 / 60); const pool = W.projs.some((q) => q.own === 'pool'); W.enterMap('forest', 300, true); return { a, pool, left: W.projs.length }; });
  note('E1', '약병이 깨지면 독이 남고, 맵을 옮기면 사라짐', e1.a === 1 && e1.pool && e1.left === 0, JSON.stringify(e1));
  const f1 = await ev(() => { const S = AU.G.S; const d = AU.eliteOf('dark_boar'); return { atk: d.attacks && d.attacks.length, k: d.atkScale }; });
  note('F1', '정예도 같은 공격을 쓰고 닿는 거리는 몸집만큼 커짐', f1.atk === 2 && f1.k === 1.3, JSON.stringify(f1));
  note('Z1', '페이지 오류 없음', errs.length === 0, errs.join(' | ') || 'none');
  await b.close(); const f = R.filter((r) => !r.ok); console.log(f.length ? 'FAILED ' + f.map((r) => r.id).join(',') : 'ALL PASS'); process.exit(f.length ? 1 : 0);
})();
