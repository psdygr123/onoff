/* 캐릭터 색 바꾸기: 머리·조끼·바지만 색을 바꿉니다(피부·눈·셔츠·벨트·장갑·장화·윤곽선은 그대로).
   원본 그림은 그대로 두고, 부위 표시 그림(assets/mask/*.png, 픽셀 값 0=그대로 1=머리 2=조끼 3=바지)을 이용해
   브라우저에서 색을 입힌 사본을 만들어 원래 그림 대신 사용합니다. 마스크가 없거나 읽지 못하면 원본 그림을 그대로 씁니다.
   마스크는 1차 초안이라 일부 가장자리에 원래 색이 남을 수 있습니다(assets/mask 만 교체하면 코드 수정 없이 개선됩니다). */
window.AU = window.AU || {};
(function () {
  "use strict";
  const AU = window.AU;

  /* 그림 이름 → 마스크 파일 */
  const MASKS = {
    player_male: "01_char_player_male", player_female: "02_char_player_female",
    pc_player_m_locomotion: "03_pro_player_m_locomotion", pc_player_f_locomotion: "04_pro_player_f_locomotion",
    pc_player_m_actions: "05_pro_player_m_actions", pc_player_f_actions: "06_pro_player_f_actions", pc_player_m_combat: "12_pro_player_m_combat", pc_player_f_combat: "13_pro_player_f_combat",
    pt_player_male: "07_portrait_player_male", pt_player_female: "08_portrait_player_female",
    pt_pro_hero_m: "09_pt_pro_hero_m", pt_pro_hero_f: "10_pt_pro_hero_f", pt_pro_hero_m_surprised: "11_pt_pro_hero_m_surprised",
    pc_player_m_work: "14_pro_player_m_work", pc_player_f_work: "15_pro_player_f_work", pc_player_m_bag: "16_pro_player_m_bag"   // 목공·가방 시트(자동 생성 1차 초안)
  };
  /* 주인공이 그려진 그림의 이름 규칙(player_*, pc_player_*, pt_player_*, pt_pro_hero_*). 이 이름이면 위 표에 없어도
     assets/mask/auto_<그림 이름>.png 마스크를 자동으로 찾아 색을 입힙니다(새 주인공 그림은 마스크 파일만 넣으면 코드 수정이 필요 없음).
     마스크가 없거나 크기가 다르면 T.stats.missing 에 기록되고 tests/hero_tint_audit.js 가 실패합니다. 마스크 초안은 tools/art/hero_mask.py 로 만듭니다. */
  const HERO_RE = /(^|_)player_|^pt_pro_hero_/;
  const maskName = (key) => MASKS[key] || (HERO_RE.test(key) ? "auto_" + key : null);
  /* 색 후보: 첫 칸(null)은 원본색. h=색상(0~360), s=채도, v=밝기 배율. sw=견본 색 */
  const PALETTE = {
    hair: [null,
      { n: "검정", h: 25, s: 0.30, v: 0.35, sw: "#2b2420" }, { n: "금발", h: 48, s: 0.55, v: 1.45, sw: "#e0c458" },
      { n: "은청", h: 215, s: 0.25, v: 1.4, sw: "#a9bcd8" }, { n: "적갈", h: 8, s: 0.75, v: 1.0, sw: "#b5452c" }, { n: "연보라", h: 270, s: 0.35, v: 1.3, sw: "#b9a3d6" }],
    vest: [null,
      { n: "진홍", h: 350, s: 0.60, v: 1.0, sw: "#a5304a" }, { n: "보라", h: 280, s: 0.50, v: 1.0, sw: "#6a3d8f" },
      { n: "갈색", h: 30, s: 0.65, v: 1.1, sw: "#8a5a34" }, { n: "남색", h: 225, s: 0.60, v: 0.8, sw: "#33468a" }, { n: "초록", h: 130, s: 0.45, v: 0.9, sw: "#3f7a48" }],
    pants: [null,
      { n: "남청", h: 215, s: 0.35, v: 0.9, sw: "#4f6f9a" }, { n: "초록", h: 130, s: 0.40, v: 0.8, sw: "#3f7a48" },
      { n: "검정", h: 30, s: 0.15, v: 0.45, sw: "#3a3530" }, { n: "회색", h: 30, s: 0.08, v: 0.75, sw: "#8d8a85" }]
  };
  const PARTS = ["hair", "vest", "pants"], LABEL = { hair: 1, vest: 2, pants: 3 };

  function hsv(r, g, b) { // 0~1
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d > 0) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx === 0 ? 0 : d / mx, mx];
  }
  function rgb(h, s, v) {
    h = ((h % 360) + 360) % 360 / 60; const i = Math.floor(h) % 6, f = h - Math.floor(h), p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  }

  const T = AU.Tint = {
    MASKS, PALETTE, PARTS, HERO_RE, maskName, look: { hair: 0, vest: 0, pants: 0 }, maskCache: {}, stats: { tinted: 0, failed: 0, missing: {} },
    clean(l) {
      const o = l && typeof l === "object" ? l : {}, r = {};
      for (const p of PARTS) { const n = Number(o[p]); r[p] = Number.isInteger(n) && n >= 0 && n < PALETTE[p].length ? n : 0; }
      return r;
    },
    heroKeys() { return Array.from(new Set(Object.keys(MASKS).concat(Object.keys(AU.ASSETS || {}).filter((k) => HERO_RE.test(k))))); },
    /* 마스크가 없거나 크기가 맞지 않아 색이 안 입혀지는 주인공 그림(읽힌 것만) */
    missingMasks() { return this.heroKeys().filter((k) => { const r = AU.Img && AU.Img.map[k]; return r && r.done && r.ok && this.stats.missing[k]; }); },
    isDefault(l) { return PARTS.every((p) => !l[p]); },
    sig(l) { return PARTS.map((p) => l[p] | 0).join("-"); },
    mask(key) { // 마스크를 한 번만 읽어 라벨 배열로 보관
      if (this.maskCache[key]) return this.maskCache[key];
      return (this.maskCache[key] = new Promise((res) => {
        const im = new Image(); im.onload = () => {
          try { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
            const d = x.getImageData(0, 0, c.width, c.height).data, L = new Uint8Array(c.width * c.height); for (let i = 0; i < L.length; i++) L[i] = d[i * 4]; res({ w: c.width, h: c.height, L }); } catch (e) { res(null); }
        };
        im.onerror = () => { T.stats.missing[key] = "마스크 파일 없음"; res(null); }; im.src = "assets/mask/" + maskName(key) + ".png";
      }));
    },
    /* 색을 입힌 그림을 캔버스로 돌려줌(AU.Img 그림은 건드리지 않음). 제목 화면의 캐릭터 카드처럼 현재 모습과 다른 모습을 그릴 때 씀 */
    async paint(key, look, eq) {
      const rec = AU.Img && AU.Img.map[key]; if (!rec || !rec.orig || !maskName(key)) return null;
      look = this.clean(look); eq = eq || {};
      const m = await this.mask(key), o = rec.orig;
      if (!m || m.w !== o.naturalWidth || m.h !== o.naturalHeight) { if (m) this.stats.missing[key] = "마스크 크기 불일치"; return null; } // 크기가 다르면 쓰지 않음
      delete this.stats.missing[key];
      const c = document.createElement("canvas"); c.width = m.w; c.height = m.h; const x = c.getContext("2d"); x.drawImage(o, 0, 0);
      const id = x.getImageData(0, 0, m.w, m.h), d = id.data, N = m.w * m.h;
      // 11-30 신발 부위: 마스크에 따로 없어서, 걷기·동작 시트(그림 칸마다)의 발 쪽(아래 13%, 장화 목까지) 중 '그대로(0)' 부위를 신발로 봄. 얼굴 그림(pt_)은 제외
      const shoeSel = eq.shoes && /^(pc_)?player_|^pc_player_/.test(key) ? new Uint8Array(N) : null;
      if (shoeSel) { const fr = Math.max(1, rec.frames || 1), fw = Math.floor(m.w / fr);
        for (let f = 0; f < fr; f++) { let yMax = -1; for (let y = m.h - 1; y >= 0 && yMax < 0; y--) for (let x = f * fw; x < (f + 1) * fw; x++) if (d[(y * m.w + x) * 4 + 3] > 40) { yMax = y; break; }
          if (yMax < 0) continue; const y0 = Math.max(0, Math.round(yMax - m.h * 0.13));   // 장화 목까지
          for (let y = y0; y <= yMax; y++) for (let x = f * fw; x < (f + 1) * fw; x++) { const i = y * m.w + x; if (m.L[i] === 0 && d[i * 4 + 3] > 0) shoeSel[i] = 1; } } }
      const parts = PARTS.map((p) => [p, (eq[p] || (look[p] ? PALETTE[p][look[p]] : null)), null]).concat(shoeSel ? [["shoes", eq.shoes, shoeSel]] : []);
      for (const [p, pal, sel] of parts) {
        if (!pal) continue; const lab = LABEL[p], hit = sel ? (i) => sel[i] === 1 : (i) => m.L[i] === lab, hist = new Uint32Array(101); let cnt = 0;
        for (let i = 0; i < N; i++) if (hit(i) && d[i * 4 + 3] > 0) { hist[Math.round(hsv(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255)[1] * 100)]++; cnt++; }
        if (!cnt) continue; let acc = 0, med = 0.05; for (let k = 0; k <= 100; k++) { acc += hist[k]; if (acc >= cnt / 2) { med = Math.max(k / 100, 0.05); break; } }
        for (let i = 0; i < N; i++) {
          if (!hit(i) || d[i * 4 + 3] === 0) continue;
          const [, s, v] = hsv(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255);
          const s2 = Math.min(1, pal.s * (0.55 + 0.45 * Math.min(s / med, 1.6))), v2 = Math.min(1, v * pal.v), q = rgb(pal.h, s2, v2);
          d[i * 4] = Math.round(q[0] * 255); d[i * 4 + 1] = Math.round(q[1] * 255); d[i * 4 + 2] = Math.round(q[2] * 255);
        }
      }
      x.putImageData(id, 0, 0);
      return c;
    },
    /* 그림 1장에 색 적용(완료되면 AU.Img의 그림과 AU.ASSETS 경로를 교체) */
    async tint(key, look) {
      const rec = AU.Img && AU.Img.map[key], spec = AU.ASSETS && AU.ASSETS[key];
      if (!rec || !rec.orig || !spec || !maskName(key)) return false;
      const sg = this.sig(look) + "|" + this.eqSig; if (rec.tsig === sg) return true;
      const ver = (rec.tver = (rec.tver || 0) + 1);
      if (!spec.origPath) spec.origPath = spec.path;
      if (this.isDefault(look) && !this.eqSig) { rec.image = rec.orig; spec.path = spec.origPath; rec.tsig = sg; return true; }
      const c = await this.paint(key, look, this.eqLook); if (!c) { this.stats.failed++; return false; }
      const blob = await new Promise((r) => c.toBlob(r, "image/png")); if (!blob) { this.stats.failed++; return false; }
      if (ver !== rec.tver) return false; // 그 사이 더 새로운 요청이 있으면 버림
      const url = URL.createObjectURL(blob), im = new Image();
      await new Promise((r) => { im.onload = r; im.onerror = r; im.src = url; });
      if (ver !== rec.tver) { URL.revokeObjectURL(url); return false; }
      const old = spec.path; rec.image = im; spec.path = url; rec.tsig = sg; this.stats.tinted++;
      if (old && old.indexOf("blob:") === 0) setTimeout(() => URL.revokeObjectURL(old), 4000);
      return true;
    },
    /* 현재 모습을 정함. keys를 주면 그 그림만(설정 화면 미리보기용), 없으면 전부. 아직 읽히지 않은 그림은 읽히는 대로 적용됨 */
    async setLook(look, keys) {
      this.look = this.clean(look);
      const list = keys || this.heroKeys(), L = this.look;
      await Promise.all(list.map((k) => this.tint(k, L)));
      if (AU.Ev && AU.Ev.emit && !keys) { /* 필요 시 화면이 다시 그리도록 알림 자리 */ }
    },
    onLoaded(key) { return maskName(key) ? this.tint(key, this.look) : null; },

    /* ---------- 11-30 착용 장비에 따른 외형 ----------
       상의(look {h,s,v}) → 조끼 색, 하의 → 바지 색, 신발 → 발끝 색 / 모자 → 아이콘 그림을 머리 위에, 목걸이 → 가슴에 작은 펜던트.
       장비 색이 있으면 캐릭터 설정의 조끼·바지 색보다 우선합니다. */
    eqLook: {}, eqSig: "", eqIds: "", hat: null, neck: null, anchors: {},
    syncEquip(equip) {   // 매 프레임 불러도 됨(바뀐 경우에만 다시 칠함)
      const e = equip || {}, ids = [e.hat, e.top, e.bottom, e.shoes, e.neck].join(","); if (ids === this.eqIds) return; this.eqIds = ids;
      const lk = (id) => { const it = id && AU.ITEMS[id]; return it && it.look && it.look.h != null ? it.look : null; };
      this.eqLook = { vest: lk(e.top), pants: lk(e.bottom), shoes: lk(e.shoes) };
      this.eqSig = [e.top, e.bottom, e.shoes].map((id) => (lk(id) ? id : "")).join("-").replace(/^-+$/, "");
      // 모자·목걸이는 '착용용 그림'(assets/wear/<id>.webp, 주인공과 같은 3/4 각도)을 머리·목 위치에 겹쳐 그림. 그림이 없으면 아무것도 안 그림(어색하게 띄우지 않음)
      // 11-30 덧그린 모자·목걸이가 어색해(사용자 확인) 꺼 둠. 조각(뼈대) 방식 주인공으로 바꾸면 그쪽에서 씌움. 켜려면 AU.CONFIG.wearOverlay = true
      const on = !!(AU.CONFIG && AU.CONFIG.wearOverlay);
      this.hat = on && e.hat && AU.ITEMS[e.hat] ? e.hat : null; this.neck = on && e.neck && AU.ITEMS[e.neck] ? e.neck : null;
      for (const id of [this.hat, this.neck]) { const lk = id && (AU.ITEMS[id].look || {}); if (lk && lk.wear && !this._tpl[lk.wear]) { const im = new Image(); im.src = "assets/wear/" + lk.wear + ".webp"; this._tpl[lk.wear] = im; } }
      this.setLook(this.look);
    },
    /* 틀(wear)별 위치: 모자 = 머리 상자 기준(w 너비 배율, cx 가로 위치 0~1, by 모자 아래끝이 머리 위에서 몇 % 내려오는지) / 목걸이 = 조끼 상자 기준(dy 위아래) */
    FIT: { wear_cap: { w: 1.45, cx: 0.5, by: 0.6 }, wear_hood: { w: 1.45, cx: 0.45, by: 0.78 }, wear_helmet: { w: 1.3, cx: 0.52, by: 0.88 }, wear_widehat: { w: 2.05, cx: 0.5, by: 0.55 },
      neck_scarf: { w: 0.85, cx: 0.55, dy: -0.15 }, _hat: { w: 1.4, cx: 0.5, by: 0.6 }, _neck: { w: 0.42, cx: 0.6, dy: -0.05 } },
    _tpl: {}, _wear: {},
    wearImg(id) {   // 장비 → 틀 그림(색 지정이 있으면 한 번 칠해 둔 사본)
      const lk = id && AU.ITEMS[id] && AU.ITEMS[id].look; if (!lk || !lk.wear) return null; const im = this._tpl[lk.wear]; if (!im || !im.complete || !im.naturalWidth) return null;
      if (!lk.tint) return im; const ck = id + "|" + lk.wear; if (this._wear[ck]) return this._wear[ck];
      const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
      const D = x.getImageData(0, 0, c.width, c.height), d = D.data, P = lk.tint;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const [, s, v] = hsv(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255), q = rgb(P.h, Math.min(1, (P.s != null ? P.s : 0.6) * (0.5 + s)), Math.min(1, v * (P.v || 1))); d[i] = q[0] * 255; d[i + 1] = q[1] * 255; d[i + 2] = q[2] * 255; }
      x.putImageData(D, 0, 0); return (this._wear[ck] = c);
    },
    /* 그림 칸마다 머리(1)·조끼(2) 부위의 상자를 마스크로 구함(한 번만) */
    anchor(key, frame) {
      const A = this.anchors[key]; if (A === "wait") return null; if (A) return A[frame] || null;
      const rec = AU.Img && AU.Img.map[key]; if (!rec || !maskName(key)) return null;
      this.anchors[key] = "wait";
      this.mask(key).then((m) => { if (!m) { this.anchors[key] = []; return; } const fr = Math.max(1, rec.frames || 1), fw = Math.floor(m.w / fr), out = [];
        for (let f = 0; f < fr; f++) { const b = { 1: [1e9, -1, 1e9, -1], 2: [1e9, -1, 1e9, -1] };
          for (let y = 0; y < m.h; y++) for (let x = f * fw; x < (f + 1) * fw; x++) { const l = m.L[y * m.w + x]; if (l !== 1 && l !== 2) continue; const q = b[l], lx = x - f * fw; if (lx < q[0]) q[0] = lx; if (lx > q[1]) q[1] = lx; if (y < q[2]) q[2] = y; if (y > q[3]) q[3] = y; }
          out.push({ fw, fh: m.h, hair: b[1][1] >= 0 ? b[1] : null, vest: b[2][1] >= 0 ? b[2] : null }); }
        this.anchors[key] = out; });
      return null;
    },
    /* World.sprite 가 주인공 그림을 그린 직후 부름: 그 칸의 머리·가슴 위치에 모자·목걸이를 덧그림 */
    overlay(ctx, key, frame, x, y, height, dir) {
      if (!this.hat && !this.neck) return; if (!HERO_RE.test(key) || /^pt_/.test(key)) return;
      const a = this.anchor(key, frame); if (!a) return; const k = height / a.fh, X = (px) => (px - a.fw / 2) * k, Y = (py) => (py - a.fh) * k;
      ctx.save(); ctx.translate(x, y); ctx.scale(dir < 0 ? -1 : 1, 1);
      // 위치 값(W.fit): 머리 상자(hair)·조끼 상자(vest) 기준 비율. 장비별로 look.fit 로 미세 조정 가능
      const fitOf = (id, def) => { const lk = (AU.ITEMS[id] || {}).look || {}; return Object.assign({}, def, this.FIT[lk.wear] || {}, lk.fit || {}); };
      const sz = (im) => [im.naturalWidth || im.width, im.naturalHeight || im.height];
      const ni = this.wearImg(this.neck);
      if (ni && a.vest && a.hair) { const v = a.vest, hb = a.hair, f = fitOf(this.neck, this.FIT._neck), vw = (v[1] - v[0]) * k, w = vw * f.w, h = w * sz(ni)[1] / sz(ni)[0];
        const cx = X(v[0] + (v[1] - v[0]) * f.cx), top = Y(v[2]) + (v[3] - v[2]) * k * f.dy; ctx.drawImage(ni, cx - w / 2, top, w, h); }
      const im = this.wearImg(this.hat);
      if (im && a.hair) { const hb = a.hair, f = fitOf(this.hat, this.FIT._hat), hw = (hb[1] - hb[0]) * k, hh = (hb[3] - hb[2]) * k, w = hw * f.w, h = w * sz(im)[1] / sz(im)[0];
        const cx = X(hb[0] + (hb[1] - hb[0]) * f.cx), bottom = Y(hb[2]) + hh * f.by; ctx.drawImage(im, cx - w / 2, bottom - h, w, h); }
      ctx.restore();
    }
  };
})();
