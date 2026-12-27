/* 장면 이동(시험 모드) 시험 도우미: 온앤오프 플랫폼을 실제 주소처럼(localhost가 아닌 이름) 열고, 서버(js/cloud.js)만 가짜로 바꿔 계정 종류를 정함.
   저장소 맨 위에서 python3 -m http.server 8800 을 켜 두어야 함. SITE_PORT로 바꿀 수 있음 */
const { chromium } = require('playwright');
const PORT = process.env.SITE_PORT || '8800', SITE = 'http://onoff.test:' + PORT;
const UID = 'uid-test', NS = 'onoff:' + UID + ':autelia', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 실제로 있었던 옛 저장 모양(v1: 활력 저장, 옛 장비 칸, 프롤로그·마음 스탯 없음)
const OLD = { v: 1, level: 6, exp: 120, job: 'apprentice', jobChanged: false, stats: { STR: 10, VIT: 10, AGI: 7, DEX: 7, WIL: 6 }, alloc: { STR: 0, VIT: 0, AGI: 0, DEX: 0, WIL: 0 }, freePoints: 0, trainingPoints: 0, hp: 300, resource: 70, resourceMax: 100, silver: 77,
  inv: { potion: 3, fur: 2 }, equip: { weapon: 'sword_a', armor: 'cloth_a', accessory: null }, map: 'porto', x: 900, visited: { porto: true, harbor_road: true }, quests: { q_first: { state: 'done', prog: [3] }, q_forest: { state: 'done', prog: [5] } }, flags: { missionsUnlocked: true },
  profile: { name: '렬이', gender: 'f' }, missions: { states: {}, weekId: '2026-11-02', weekPoints: 0, log: [] }, journal: [{ t: '2026-11-03', text: '옛 기록' }], savedAt: '2026-11-03T10:00:00.000Z' };
const SURVEY = { participantId: 'P-real', drafts: {}, submissions: [{ submissionId: 'S1', draftId: 'D1', instrumentId: 'x', phase: 'check', completionStatus: 'complete', submittedAt: '2026-12-01T00:00:00Z' }] };
const mock = (role) => `window.OnOff=window.OnOff||{};window.__srv=[];(function(){const L=(n)=>(...a)=>{window.__srv.push([n,JSON.stringify(a).slice(0,300)]);return Promise.resolve(n==='addEvents'?a[1].map(e=>e.id):undefined)};
const u=${role === 'out' || role === 'demo' ? 'null' : `{id:'${UID}',demo:false,admin:${role === 'admin'},name:'시험',email:'',gender:'',adult:true,goals:[],consents:{terms:'1',privacy:'1',research:'1',sensitive:'1'}}`};
OnOff.Cloud={enabled:true,ready:Promise.resolve(),bind(f){f(u,{},{})},setSave:L('setSave'),setGameData:L('setGameData'),addEvents:L('addEvents'),logout:L('logout'),isAdmin:()=>Promise.resolve(${role === 'admin'})}})();`;
async function open(role, { save = OLD, hash = '#play-autelia', path = '/', site = SITE } = {}) {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP onoff.test 127.0.0.1'] });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300) + ' @' + (m.location().url || '')); });
  await page.route('**/js/cloud.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: mock(role) }));
  await page.route(/gstatic\.com/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('**/js/firebase-config.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.ONOFF_FIREBASE={enabled:false};' }));
  await page.route(/firebasejs/, (r) => r.abort());
  if (save) await ctx.addInitScript(({ ns, save, survey }) => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('autelia.save:' + ns, JSON.stringify(save)); localStorage.setItem('autelia.survey:' + ns, JSON.stringify(survey)); localStorage.setItem('autelia.settings:' + ns, JSON.stringify({ v: 1, mute: true })); }, { ns: NS, save, survey: SURVEY });
  await page.goto(site + path + (path === '/' ? hash : ''));
  const game = () => page.frames().find((f) => /games\/autelia\/index\.html/.test(f.url()));
  const G = async (fn, arg) => { for (let i = 0; i < 60; i++) { const f = game(); if (f) { try { return await f.evaluate(fn, arg); } catch (e) { if (!/destroyed|detached|navigat|Cannot find context/i.test(e.message)) throw e; } } await sleep(100); } throw Error('게임 창 없음'); };
  const until = async (fn, arg, ms = 25000) => { const t = Date.now(); for (;;) { const v = await G(fn, arg); if (v) return v; if (Date.now() - t > ms) return null; await sleep(60); } };
  return { browser, ctx, page, errors, game, G, until, title: () => until(() => !!document.querySelector('#btn-start') && !document.querySelector('#title').classList.contains('hidden')),
    jump: async (id) => { await G((i) => { AU.Test.go(i); }, id); return until((i) => !!(window.AU && AU.Test && AU.Test.ready && AU.Test.scene && AU.Test.scene.id === i && !AU.Test.leaving), id); },
    // 원래 기록 전체(기기 저장소 + 사진 보관함 수)
    real: () => page.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage).sort()) o[k] = localStorage.getItem(k); return JSON.stringify(o); }),
    server: () => page.evaluate(() => window.__srv.slice()) };
}
module.exports = { open, sleep, NS, SITE, LOCAL: 'http://localhost:' + PORT, OLD };
