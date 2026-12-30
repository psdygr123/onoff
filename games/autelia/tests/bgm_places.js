/* 무료 음원(js/music_list.js) 연결: 자리마다 맞는 곡, 파일이 없을 때 예전 곡으로 돌아감, 같은 곡이 두 자리·두 게임에 없음, 제작자 표시 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const URL = (process.env.GAME_URL || 'http://localhost:8801') + '/index.html?dev=1&intro=cards', ROOT = path.join(__dirname, '..'), GAMES = path.join(ROOT, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let pass = 0, fail = 0;
const note = (id, name, ok, ev) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + (ev ? ' :: ' + ev : '')); };
/* [맵, 야영지·우물 장면, 새 곡, 예전 묶음] */
const PLACES = [['hide_fall', 0, 'hide_fall', 'boss'], ['hide_exit', 0, 'hide_exit', 'main'], ['d_camp', 'valley', 'camp_night', 'valley'], ['d_camp', 'raid', 'camp_raid', 'raid'], ['d_city', 0, 'tamaris_day', 'main'], ['d_room', 0, 'tamaris_day', 'guild'],
  ['d_city_night', 0, 'tamaris_night', 'valley'], ['d_well', 0, 'tamaris_night', 'valley'], ['d_wellnight', 'valley', 'tamaris_night', 'valley'], ['d_wellnight', 'raid', 'well_guard', 'raid'], ['d_bonfire', 0, 'tamaris_night', 'valley'],
  ['d_store', 0, 'green_store', 'hide_tunnel'], ['d_store_empty', 0, 'green_store', 'hide_tunnel'], ['d_store_hall', 0, 'vasan', 'boss'], ['d_sluice', 0, 'vasan', 'boss'], ['d_domegate', 0, 'green_guard', 'boss'], ['d_domefire', 0, 'dome_fire', 'raid'], ['d_dome', 0, 'green_dome', 'valley'], ['d_understone', 0, 'green_dome', 'hide_tunnel'],
  ...['d_shaft', 'd_mine', 'd_cell', 'd_bunk', 'd_post', 'd_dust'].map((m) => [m, 0, 'mine', 'hide_tunnel'])];
/* 붙어 있어 한 곡을 이어 쓰는 지역(같은 상대와의 싸움 포함). 여기에 없는 맵은 저마다 한 지역 */
const REGION = [['jandari', 'jandari_shop'], ['forest', 'harbor_road', 'docks', 'docks_inner'], ['valley', 'yard', 'ridge', 'gorge'], ['hide_outer', 'hide_duel'], ['hide_study', 'hide_boss'], ['d_road', 'd_oldcamp'], ['d_city', 'd_room'], ['d_city_night', 'd_well', 'd_wellnight', 'd_bonfire'], ['d_store', 'd_store_empty'], ['d_store_hall', 'd_sluice'], ['d_dome', 'd_understone'], ['d_shaft', 'd_mine', 'd_cell', 'd_bunk', 'd_post', 'd_dust']];
const LATER = /^(west_|north_|east_(?!road)|o_|r_|t_|pro_|arche$)/;   // 아직 갈 수 없는 뒤쪽 막, 옛 프롤로그 맵
const KNOWN = new Set(['east_road', 'harbor_clearing']);   // 전용 곡(east_road.mp3)이 연결되지 않아 기본 곡이 나오는 두 곳. 연결하면 여기서 뺄 것
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (/^(node_modules|sfx)$/.test(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); const ev = (fn, a) => p.evaluate(fn, a);
  await p.goto(URL); await ev(() => localStorage.clear()); await p.goto(URL); await p.waitForSelector('#btn-start'); await p.click('#btn-start'); await sleep(300);
  for (let i = 0; i < 2 && await p.$('#job-next'); i++) { await p.click('#job-next'); await sleep(200); }
  if (await p.$('#charsetup')) { await p.fill('#sname', '시험용'); await p.click('#setup-ok'); await sleep(300); }
  await ev(() => AU.Prologue.debugComplete('porto')); await sleep(300);
  const real = await ev(() => AU.MUSIC.map((s) => [s.key, s.ready]));

  /* A. 실제 상태 그대로: ready 표시와 파일이 맞는지 */
  const badReady = real.filter(([k, r]) => r !== fs.existsSync(path.join(ROOT, 'assets/audio/bgm', k + '.mp3'))).map(([k]) => k);
  note('A1', '준비됨 표시와 실제 파일이 맞음(준비된 곡 ' + real.filter((x) => x[1]).length + '/13)', real.length === 13 && !badReady.length, badReady.join(','));

  const loud = await ev(() => AU.MUSIC.filter((x) => !(x.gain >= 1 && x.gain * AU.Bgm.cfg.vol <= 1)).map((x) => x.key)); note('A2', '소리 크기 보정이 최대 음량을 넘지 않음', !loud.length, loud.join(','));

  /* 묶음 고르기만 봄: 그 맵에 있다고 두고 장면(야영지·우물)은 bgm 값을 바꿔 확인 */
  const groupAt = (map, scene) => ev(([m, sc]) => { const W = AU.World, o = { map: W.map, id: W.mapId, mon: W.monsters }; let r;
    try { W.mapId = m; W.monsters = []; W.map = sc ? new Proxy(AU.MAPS[m], { get: (t, k) => k === 'bgm' ? sc : Reflect.get(t, k) }) : AU.MAPS[m]; r = AU.Bgm.pick(); } finally { W.map = o.map; W.mapId = o.id; W.monsters = o.mon; } return r; }, [map, scene]);
  const set = (on) => ev((v) => { AU.MUSIC.forEach((s) => { s.ready = v; }); AU.Bgm.bad = {}; AU.Bgm.wire(); }, on);
  const compare = async (idx) => { const bad = []; for (const x of PLACES) { const g = await groupAt(x[0], x[1]); if (g.g !== x[idx] || !g.key) bad.push(x[0] + (x[1] || '') + '=' + g.g); } return bad; };
  await set(false); let r = await compare(3); note('B1', '곡이 준비되지 않았으면 모든 자리에서 예전 곡', !r.length, r.join(','));
  await set(true); r = await compare(2); note('B2', '준비되면 25개 장면에서 정한 새 곡', !r.length, r.join(','));
  const linked = await ev(() => AU.MUSIC.flatMap((s) => Object.keys(s.places).map((m) => m + ':' + s.key))), want = new Set(PLACES.map((x) => x[0] + ':' + x[2]));
  note('B3', '곡 목록의 연결이 이 시험의 표와 같음(빠지거나 남는 자리 없음)', linked.length === want.size && linked.every((x) => want.has(x)), linked.length + '/' + want.size);
  const scenes = await ev(() => { const o = {}; for (const m of ['d_camp', 'd_wellnight']) { const d = Object.getOwnPropertyDescriptor(AU.MAPS[m], 'bgm'); o[m] = String(d.get || d.value); } return o; });
  note('B4', '야영지와 밤의 우물가는 실제로 밤 곡과 싸움 곡을 오감', Object.values(scenes).every((s) => /raid/.test(s) && /valley/.test(s)));

  /* C. 같은 곡이 두 지역에서 나오지 않음(지금 갈 수 있는 곳) */
  const ids = (await ev(() => Object.keys(AU.MAPS))).filter((m) => !LATER.test(m)), regionOf = (m) => { const i = REGION.findIndex((a) => a.includes(m)); return i < 0 ? m : 'R' + i; }, use = {};
  for (const m of ids) for (const sc of PLACES.filter((x) => x[0] === m && x[1]).map((x) => x[1]).concat(PLACES.some((x) => x[0] === m && x[1]) ? [] : [0])) { const g = (await groupAt(m, sc)).g, files = await ev((k) => AU.Bgm.groups[k].map((t) => AU.Bgm.tracks[t].split('?')[0]), g); for (const f of files) (use[f] = use[f] || new Map()).set(regionOf(m), m); }
  const dup = Object.entries(use).filter(([, s]) => s.size > 1), unknown = dup.filter(([, s]) => ![...s.values()].every((m) => KNOWN.has(m)));
  note('C1', '갈 수 있는 ' + ids.length + '곳에서 서로 다른 지역이 같은 곡을 쓰지 않음', !unknown.length, dup.map(([f, s]) => path.basename(f) + ': ' + [...s.values()].join(', ')).join(' / '));
  const audio = walk(GAMES).filter((f) => /\.(mp3|m4a|ogg|opus|wav|flac)$/i.test(f)), by = {}; for (const f of audio) { const h = crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex'); (by[h] = by[h] || []).push(path.relative(GAMES, f)); }
  const same = Object.values(by).filter((a) => a.length > 1); note('C2', '게임끼리도, 한 게임 안에서도 내용이 같은 음악 파일 없음(' + audio.length + '개)', !same.length, same.join(' / '));
  const titles = await ev(() => [AU.MUSIC.map((s) => s.title), AU.MUSIC.map((s) => s.key)]); note('C3', '13곡의 제목과 이름이 모두 다름', new Set(titles[0]).size === 13 && new Set(titles[1]).size === 13);

  /* D. 재생: 파일이 없으면(404) 예전 곡으로, 있으면 새 곡이 실제로 나옴 */
  const stub = fs.readFileSync(path.join(ROOT, 'assets/audio/bgm/ending.mp3')); let serve = false, asked = [];
  const isNew = new RegExp('/bgm/(' + real.map((x) => x[0]).join('|') + ')\\.mp3');
  await p.route(isNew, (rt) => { asked.push(rt.request().url().split('/').pop()); return serve ? rt.fulfill({ status: 200, contentType: 'audio/mpeg', body: stub }) : rt.fulfill({ status: 404, body: '' }); });
  /* 의뢰 없이 들어가면 1초쯤 뒤 도시로 돌려보내는 곳이 있어(불타는 서가, 일꾼들의 잠자리) 그 의뢰를 받은 상태로 둠 */
  await ev(() => { const S = AU.G.S, on = (id, prog, spots) => { S.quests[id] = { state: 'active', prog, spots, at: Date.now() }; }; on('q_v30', [1, 0], { dm_back: 1 }); on('q_v20', AU.QUESTS.q_v20.objectives.map(() => 0), {}); S.flags.bunk_in = true; });
  const go = async (m) => { await ev((x) => { AU.World.enterMap(x, AU.MAPS[x].start || 200, true); }, m); };
  const st = () => ev(() => ({ map: AU.World.mapId, cur: AU.Bgm.cur, src: AU.Bgm.el && AU.Bgm.el.src.split('/').pop(), playing: !!AU.Bgm.el && !AU.Bgm.el.paused && AU.Bgm.el.currentTime > 0, vol: AU.Bgm.el && +AU.Bgm.el.volume.toFixed(3), failed: AU.Bgm.failed, loop: !!AU.Bgm.el && AU.Bgm.el.loop }));
  const until = async (cur) => { let s; for (let i = 0; i < 60; i++) { s = await st(); if (s.cur === cur && s.playing && s.vol > 0.05) return s; await sleep(250); } return s; };
  await go('d_mine'); let s = await until('hide_tunnel'); note('D1', '새 곡 파일이 없으면 예전 곡이 이어서 나옴', s.cur === 'hide_tunnel' && s.playing && s.vol > 0.05 && !s.failed && asked.some((x) => /^mine/.test(x)), JSON.stringify(s));
  await go('d_domefire'); s = await until('raid'); await sleep(1500); s = await st(); note('D2', '싸움 자리도 예전 곡으로 돌아감', s.map === 'd_domefire' && s.cur === 'raid' && s.playing && !s.failed, JSON.stringify(s));
  serve = true; await ev(() => { AU.Bgm.bad = {}; }); await go('d_mine'); s = await until('mine'); note('D3', '파일이 있으면 새 곡이 나옴', s.cur === 'mine' && s.playing && s.vol > 0.05, JSON.stringify(s));
  const ver = await ev(() => AU.MUSIC.find((x) => x.key === 'mine').ver); note('D3b', '새로 간 파일 번호로 부르고, 곡이 끝나면 처음부터 반복하도록 켜져 있음', s.src === 'mine.mp3?v=' + ver && ver > 1 && s.loop === true, s.src);
  await go('d_bunk'); await sleep(1500); const s2 = await st(); note('D4', '같은 갱도 안에서는 끊기지 않고 이어짐', s2.map === 'd_bunk' && s2.cur === 'mine' && s2.playing && s2.vol > 0.05, JSON.stringify(s2));
  const frames = await ev(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t > 1000 ? ok(n) : requestAnimationFrame(f); }; f(); })); note('D5', '게임 화면이 계속 돌아감', frames > 5, frames + '장/초');

  /* E. 제작자 표시 */
  await ev(() => { AU.UI.close(); AU.UI.open('menu'); }); await sleep(150); const mb = await p.$('text=음악 제작자'); note('E1', '메뉴에 음악 제작자 단추', !!mb); if (mb) await mb.click(); await sleep(150);
  const rows = await ev(() => [...document.querySelectorAll('.musiclist li')].map((l) => ({ t: l.textContent, a: [...l.querySelectorAll('a')].map((x) => x.href) }))), all = await ev(() => AU.MUSIC.map((x) => ({ title: x.title, artist: x.artist, lic: x.license, url: x.url, credit: x.credit })));
  const miss = all.filter((x) => !rows.some((q) => q.t.includes(x.title) && q.t.includes(x.artist) && q.t.includes(x.lic.name) && q.a.includes(x.lic.url) && q.a.some((u) => u.startsWith('https://')))); const kind = (n) => all.filter((x) => x.lic.name === n), by4 = kind('CC BY 4.0');
  note('E2', '13곡의 곡·제작자·조건·조건 링크가 보임(CC0 ' + kind('CC0 1.0').length + '곡, CC BY 4.0 ' + by4.length + '곡)', !miss.length && rows.length === 13 && kind('CC0 1.0').length === 2 && by4.length === 11, miss.map((x) => x.title).join(','));
  /* 제작자가 누리집에 적어 둔 표시 문구가 곡마다 그대로 보여야 함 */
  const plain = by4.filter((x) => !rows.some((q) => q.t.includes('"' + x.title + '" Kevin MacLeod (incompetech.com)Licensed under Creative Commons: By Attribution 4.0 Licensehttp://creativecommons.org/licenses/by/4.0/') && q.a.includes('http://creativecommons.org/licenses/by/4.0/')));
  note('E2b', 'CC BY 11곡에 제작자가 정한 표시 문구가 그대로 있음', by4.length === 11 && !plain.length, plain.map((x) => x.title).join(','));
  note('E3', '바꾼 점을 밝힘', await ev(() => document.querySelector('.win, #window, body').textContent.includes(AU.MUSIC.CHANGES)));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/music_credits.png' });
  await set(false); await ev(() => { AU.UI.open('menu'); }); await sleep(100); note('E4', '준비된 곡이 없으면 단추도 없음', !(await p.$('text=음악 제작자')));
  note('Z', '페이지 오류 없음', errs.length === 0, errs.join('|'));
  console.log(`합계 ${pass}/${pass + fail} 통과`); await b.close(); process.exit(fail ? 1 : 0);
})();
