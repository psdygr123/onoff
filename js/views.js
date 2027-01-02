/* 화면별 구조. 각 화면은 { title, render(ctx) -> html, mount(root, ctx) } 형태입니다. */
window.OnOff = window.OnOff || {};
OnOff.Views = (function () {
  const { esc, field, checks, V, setError, toast, val, vals, icons } = OnOff.UI;
  const S = OnOff.State;
  const GAMES = OnOff.GAMES;
  const CLOUD = () => !!(OnOff.Cloud && OnOff.Cloud.enabled);
  const first = () => GAMES.find((g) => g.status !== "soon" && OnOff.Device.canPlay(g)) || GAMES.find((g) => g.status !== "soon");
  const go = (to) => { location.hash = to; };
  const RC = OnOff.Reconsent, RN = RC.RESEARCH;   // 새 동의 문구와 다시 여쭙는 창(js/reconsent.js)
  const U = OnOff.Usage;   // 게임 개선용 이용 기록(js/usage.js). 시행일을 정하기 전에는 아래 문구와 화면이 모두 예전 그대로 나옴
  const J = OnOff.Join;   // 새 가입: 기본정보 → 이메일 인증 → 아이디(js/join.js). 꺼 둔 동안에는 예전 가입 그대로
  // 개발용 표시(게임 연결 기록·연결 규격)는 내 컴퓨터(localhost)에서 개발할 때만 보임. 12-28 관리자 계정에서도 숨김(주소의 ?dev=1로도 열리지 않음)
  const DEV_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  /* ---------- 공통 조각 ---------- */
  // 추천 대상: 배열이면 목록으로, 예전처럼 문장이면 그대로
  const whoList = (who) => Array.isArray(who) ? `<ul class="checklist">${who.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="lead">${esc(who || "")}</p>`;
  const factTags = (g) => (g.facts || []).length ? `<div class="facts">${g.facts.map((x) => `<span class="tag">${esc(x)}</span>`).join("")}</div>` : "";
  function gameCard(g) {
    const user = S.user;
    const soon = g.status === "soon";
    const save = user ? S.getSave(g.id) : null;
    let cta;
    if (soon) cta = `<button class="btn ghost sm" type="button" disabled aria-disabled="true">준비 중</button>`;
    else cta = `<button class="btn sm" type="button" data-action="go" data-to="intro-${g.id}">${save ? "이어하기 · 설명 보기" : "게임 설명 보기"}</button>`;
    const art = soon
      ? (g.cover ? `<div class="card-art"><img src="${g.cover}" alt="${esc(g.coverAlt || "")}" loading="lazy" width="1000" height="720">${g.statusLabel ? `<span class="badge soon">${esc(g.statusLabel)}</span>` : ""}</div>` : `<div class="card-art soon">${icons.soon}${g.statusLabel ? `<span class="badge soon">${esc(g.statusLabel)}</span>` : ""}</div>`)
      : `<div class="card-art"><img src="${g.cover}" alt="${esc(g.coverAlt || (g.title + " 대표 이미지: 노을 진 항구에 정박한 범선"))}" loading="lazy" width="1000" height="720">${g.statusLabel ? `<span class="badge">${esc(g.statusLabel)}</span>` : ""}</div>`;
    return `<article class="card${soon ? "" : " card-link"}"${soon ? "" : ` data-action="go" data-to="intro-${g.id}"`}>${art}<div class="card-body">
      <h3>${esc(g.title)}</h3>
      <div class="card-meta">${esc(g.genre)}${!soon && g.metaNote ? " · " + esc(g.metaNote) : ""}</div>
      <div><p>${esc(g.summary)}</p>${g.audienceNote ? `<p class="card-aud">${esc(g.audienceNote)}</p>` : ""}${!soon && !OnOff.Device.canPlay(g) ? `<p class="card-aud pc-note">${esc(OnOff.PC_ONLY_NOTE)}</p>` : !soon && OnOff.Device.partial(g) ? `<p class="card-aud pc-note">${esc(OnOff.MOBILE_PRO_NOTE)}</p>` : ""}</div>
      <div class="card-foot">${cta}</div>
    </div></article>`;
  }

  /* ---------- 동의 문구 (한곳에서 관리) ----------
     온앤오프에서 수집되는 모든 정보는 심리학 연구 자료로 활용됩니다. 연구 범위는 아직 정해지지 않았으므로 '범위 미정 포괄 동의 + 확정 시 고지·철회' 구조입니다.
     RESEARCH_REQUIRED=false: 연구 활용 동의는 [선택](개인정보 보호법상 서비스에 꼭 필요하지 않은 동의는 선택으로 받아야 함). 11-30 정식 문구로 교체. */
  const RESEARCH_REQUIRED = false;
  const TAG = RESEARCH_REQUIRED ? "[필수]" : "[선택]";
  const CONSENT = {
    privacy: ["수집 항목", "[필수] 이메일, 비밀번호, 이름(닉네임), 성인 여부, 게임 진행·기록, 토큰 내역 / [선택] 성별, 이용 목표"],
    purpose: ["이용 목적", RESEARCH_REQUIRED ? "회원 가입·로그인, 게임 제공·이어하기, 문의 응대, 서비스 개선, 아래 '연구 목적 활용'" : "회원 가입·로그인, 게임 제공·이어하기, 문의 응대, 서비스 개선 (연구 활용은 아래 선택 동의에서 따로 받습니다)"],
    keep: ["보관 기간", "회원 탈퇴 시까지 보관하며, 탈퇴하면 지체 없이(탈퇴 화면에서 즉시) 파기합니다."],
    refuse: ["거부할 권리", "동의를 거부할 수 있습니다. 다만 필수 항목 없이는 가입과 서비스 이용이 어렵습니다. 회원 인증 정보는 Google LLC(미국 등)에서 처리될 수 있습니다(개인정보 처리방침 6항)."]
  };
  // 민감정보(정신건강 관련) 처리 별도 동의(개인정보 보호법 제23조): 다른 동의와 분리해 [선택]으로 받습니다.
  const SENSITIVE = {
    items: "마음 상태와 관련될 수 있는 응답과 글: 마음 점검 설문 응답(지각된 스트레스 척도 PSS, 웰빙 척도 K-PERMA 등), 걱정 풍선처럼 직접 적은 자유 서술 글, 감정·마음과 관련된 게임 속 선택",
    purpose: "본인의 마음 변화 기록을 보여 드리는 기능 제공, 그리고 연구 활용에 함께 동의하신 경우 심리학 연구",
    keep: "회원 탈퇴 시 또는 이 동의를 철회할 때까지(철회 뒤에는 새로 기록하지 않습니다). 연구 자료는 가명처리 후 연구에 필요한 기간 동안 보관",
    refuse: "동의하지 않아도 가입과 게임 이용에 제한이 없습니다. 다만 위 응답과 글은 기록하거나 연구에 쓰지 않습니다."
  };
  // 새 처리방침(시행 뒤): 활동 평점을 항목에 드러내 적고, 이야기 속 선택은 연구에 쓸 때만 이 동의에 넣음(이야기를 이어 가는 데 필요한 저장은 게임 진행 기록)
  const SENSITIVE_NEW = {
    items: "마음 상태와 관련될 수 있는 응답과 글: 마음 점검 설문 응답(지각된 스트레스 척도 PSS, 웰빙 척도 K-PERMA 등), 일상 활동 뒤에 남긴 평점·기분·소감·메모. 연구 활용에도 동의하신 경우에는 이야기 속에서 고른 선택도 연구에 씁니다. 걱정 풍선에 적은 글은 서버로 보내지 않습니다. 민감정보 처리와 연구 활용에 모두 동의하신 경우에만 화면을 열어 둔 동안 내려받을 수 있는 기록에 담기며, 새로고침하면 사라집니다.",
    keep: "회원 탈퇴 시 또는 이 동의를 철회할 때까지. 철회하면 서버에 있던 마음 기록과, 연구용으로 모은 평점·이야기 속 선택을 지우고 새로 기록하지 않습니다.",
    refuse: "동의하지 않아도 가입과 게임 이용에 제한이 없습니다. 다만 위 응답과 글은 서버에 저장하거나 연구에 쓰지 않습니다. 이야기 속에서 고른 선택은 이야기를 이어 가는 데만 씁니다."
  };
  const SENSITIVE_OLD = Object.assign({}, SENSITIVE);
  if (U.active()) {   // 시행일부터 가입 화면은 아이디 가입으로 바뀌고 성별·이용 목표는 따로 동의한 분께만 받음(js/reconsent.js PROFILE). '서비스 개선'은 동의가 아니라 따로 알리는 이용 기록으로 함
    /* 가입과 게임 제공에 꼭 필요한 정보는 동의가 아니라 안내로 바꿈: 계약 이행에 필요한 정보는 동의 없이 처리할 수 있고(제15조 제1항 제4호), 동의받는 정보와 나누어 알려야 하며(제22조 제3항),
       개인정보 처리 통합 안내서(2025.7.)는 이런 항목을 동의란에서 빼라고 함 */
    CONSENT.privacy = ["받는 정보", "아이디(이메일로 가입하면 화면에 보이는 이름), 이메일, 비밀번호, 성인 여부, 게임 진행·기록, 토큰 내역, 로그인 기기 표시값(무작위 식별자)"];
    CONSENT.purpose = ["쓰는 곳", "회원 가입·로그인, 이메일 확인, 아이디·비밀번호 찾기, 게임 제공·이어하기, 문의 응대"];
    CONSENT.refuse = ["알아 두실 점", "가입하지 않으시면 이 정보를 받지 않습니다. 회원 인증 정보는 Google LLC(미국 등)에서 처리될 수 있습니다(개인정보 처리방침 6항)."];
  }
  if (U.active()) Object.assign(SENSITIVE, SENSITIVE_NEW);
  const consentTable = (c) => `<dl class="kv"><dt>처리 항목</dt><dd>${c.items}</dd><dt>처리 목적</dt><dd>${c.purpose}</dd><dt>보유 기간</dt><dd><b>${c.keep}</b></dd><dt>거부할 권리</dt><dd>${c.refuse}</dd></dl>`;
  const sensitiveDetail = () => `<details class="consent-more"><summary>민감정보 처리 내용 보기</summary><dl class="kv"><dt>처리 항목</dt><dd>${SENSITIVE.items}</dd><dt>처리 목적</dt><dd>${SENSITIVE.purpose}</dd><dt>보유 기간</dt><dd>${SENSITIVE.keep}</dd><dt>거부할 권리</dt><dd>${SENSITIVE.refuse}</dd></dl></details>`;
  const researchDetail = () => U.active() ? `<details class="consent-more"><summary>연구 목적 활용 내용 보기</summary><ol>${RN.detail.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join("")}</ol></details>` : `<details class="consent-more"><summary>연구 목적 활용 내용 보기</summary><ol>
      <li><b>활용 대상</b>: ${RESEARCH_REQUIRED ? "" : "동의하시면 "}온앤오프에서 수집되는 정보(위 수집 항목과 게임 행동 기록: 게임을 연 시각·머문 시간, 단계 결과·속도, 퀘스트·활동 상태·점수)가 심리학 연구와 서비스 개선 분석에 활용됩니다.</li>
      <li><b>활용 범위</b>: 스트레스·웰빙·습관·충동 조절·게임 이용 행동 등 심리·행동에 관한 연구에 활용됩니다. 이 동의로 앞으로 진행되는 위 범위의 연구에 활용되며, 연구를 진행할 때는 필요한 연구윤리 절차를 거칩니다.</li>
      <li><b>사용 방식</b>: 연구에는 이름·이메일 등 개인을 직접 알아볼 수 있는 정보를 지운 가명정보만 쓰고, 결과는 개인을 알아볼 수 없는 통계 형태로만 발표·제공합니다.</li>
      <li><b>철회</b>: 언제든 동의를 철회할 수 있으며, 철회한 뒤 수집되는 정보는 연구에 쓰지 않습니다. 이미 분석되었거나 발표된 결과에서는 제외하기 어려울 수 있습니다.</li>
      <li><b>${RESEARCH_REQUIRED ? "동의하지 않을 경우" : "동의하지 않아도"}</b>: ${RESEARCH_REQUIRED ? "이 서비스는 연구 자료 활용을 전제로 운영되므로, 동의하지 않으시면 가입하실 수 없습니다. 연구 활용을 원하지 않으시면 가입하지 않으셔도 됩니다." : "가입과 서비스 이용에 제한이 없습니다."}</li>
    </ol></details>`;
  const PF = RC.PROFILE;
  const profileDetail = () => `<details class="consent-more"><summary>성별·이용 목표 처리 내용 보기</summary><dl class="kv">${PF.detail.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></details>`;
  // 성별·이용 목표 적는 칸(가입 화면과 마이페이지). 동의에 표시한 뒤에만 보임
  const profileFields = (id, u) => `<div class="field"><span class="legend">성별</span>${checks("gender", OnOff.GENDERS.concat({ id: "", label: "답하지 않음" }), [u.gender || ""], "radio", true)}</div>
            <div class="field"><span class="legend">온앤오프를 통해 얻고 싶은 점 <span class="hint">(여러 개 고를 수 있어요)</span></span>${checks("goals", OnOff.GOALS, u.goals || [], "checkbox", true)}</div>
            ${field({ id, name: "goalsFree", label: "직접 적기", area: true, max: 200, value: u.goalsFree || "", hint: "건강 상태나 병력 같은 민감한 내용은 적지 말아 주세요. 200자까지 쓸 수 있어요." })}`;
  const profileInput = (form) => ({ gender: vals(form, "gender")[0] || "", goals: vals(form, "goals"), goalsFree: val(form, "goalsFree").trim() });
  const privacyDetail = () => `<details class="consent-more"><summary>수집·이용 내용 보기</summary><dl class="kv">${["privacy", "purpose", "keep", "refuse"].map((k) => `<dt>${CONSENT[k][0]}</dt><dd>${CONSENT[k][1]}</dd>`).join("")}</dl></details>`;

  /* ---------- 홈 ---------- */
  let io = null, onScroll = null;
  // 홈 배너: 게임이 아니라 서비스·이용 방식을 소개합니다. 문구는 기존 홈·서비스 소개 화면의 내용을 그대로 씁니다.
  const BANNERS = [
    { label: "하루 몇 분이어도", sub: "내 속도로 즐기는 여정", kicker: "내 속도로", title: "<span>하루 몇 분이어도</span><span><em>괜찮아요</em></span>",
      text: "쉬어 가도 괜찮은 여정입니다. 게임마다 진행 기록이 따로 저장되어, 언제든 이어서 할 수 있어요.", img: "img/banner-1.webp", pos: "70% 50%",
      alt: "따뜻한 오후 햇살 아래 들판 길가 나무 벤치 위의 여행 가방, 밀짚모자와 김 오르는 찻잔", cta: '<button class="btn" type="button" data-action="start">모험 시작하기</button>' },
    { label: "일상 밖의 모험", sub: "일상 속의 성장", kicker: "심리학 전공자들이 만든 성장형 게임", title: "<span>일상 밖의 모험,</span><span><em>일상 속</em>의 성장</span>",
      text: "이야기 속 작은 선택과 경험이 쌓여, 일상의 변화로 이어지는 여정을 함께합니다.", img: "img/banner-2.webp", pos: "70% 50%",
      alt: "창가 책상 위 낡은 지도와 나침반, 창밖으로 보이는 항구 도시", cta: '<button class="btn" type="button" data-action="scroll" data-target="lib">게임 둘러보기</button>' },
    { label: "내 선택이 이야기로", sub: "갈림길에서 고르는 모험", kicker: "게임 방식", title: "<span>내 선택이</span><span><em>이야기</em>가 됩니다</span>",
      text: "갈림길에서 내린 선택이 쌓여 나만의 이야기가 만들어지고, 어떤 선택을 좋아하는지도 자연스럽게 알게 됩니다.", img: "img/banner-3.webp", pos: "70% 50%",
      alt: "햇살이 스며드는 숲길의 갈림길과 나무 이정표", cta: '<button class="btn" type="button" data-action="scroll" data-target="lib">어떤 게임이 있나요</button>' },
    { label: "아우텔리아", sub: "지금 만날 수 있는 모험", kicker: "아우텔리아", title: "<span>햇살 가득한 항구에서</span><span><em>첫 모험</em>이 시작됩니다</span>",
      text: "판타지 세계를 탐험하며 캐릭터를 키우는 스토리 RPG. 이야기의 갈림길과 작은 현실 실천이 이어집니다.", img: "img/banner-4.webp", pos: "70% 50%",
      alt: "햇살 가득한 항구 마을의 꽃과 깃발로 장식된 축제 광장", cta: '<button class="btn" type="button" data-action="go" data-to="intro-autelia">아우텔리아 보기</button>' },
    { label: "직접 만듭니다", sub: "심리학 전공자들", kicker: "온앤오프의 약속", title: "<span>심리학 전공자들이</span><span><em>직접</em> 만듭니다</span>",
      text: "심리학 이론을 바탕으로 만들고, 효과를 부풀려 말하지 않습니다. 확인된 것만 말하고 지킬 수 있는 약속만 합니다.", img: "img/banner-5.webp", pos: "70% 50%",
      alt: "책과 노트, 스탠드가 놓인 따뜻한 서재 창가", cta: '<button class="btn" type="button" data-action="go" data-to="about">서비스 소개 보기</button>' }
  ];

  const home = {
    render() {
      const user = S.user, g = first(), save = user ? S.getSave(g.id) : null;
      const g0 = GAMES[0], it = g0.intro || { who: "", purpose: "", parts: [], partsNote: "" };
      // B안(풀화면 배너): 그림이 화면 폭 전체를 채우고, 글은 어두운 그늘 위 흰 글씨. 아래 띠에 번호 목록(01~05).
      const num = (i) => String(i + 1).padStart(2, "0");
      const more = (b) => (/data-target="lib"/.test(b.cta) ? "" : '<button class="link-line" type="button" data-action="scroll" data-target="lib">게임 둘러보기</button>');
      const slides = BANNERS.map((b, i) => `<div class="slide${i === 0 ? " on" : ""}" id="slide-${i}" role="group" aria-roledescription="슬라이드" aria-label="${i + 1} / ${BANNERS.length}" ${i === 0 ? "" : 'aria-hidden="true"'}>
          <img src="${b.img}" alt="${esc(b.alt)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} width="1280" height="720" style="object-position:${b.pos}">
          <div class="slide-shade"></div>
          <div class="slide-copy"><p class="kicker"><span class="no">N°${num(i)}</span>${esc(b.kicker)}</p><h2 class="slide-title">${b.title}</h2><p>${esc(b.text)}</p>
            <div class="hero-actions">${b.cta}${more(b)}</div></div></div>`).join("");
      const list = BANNERS.map((b, i) => `<button class="banner-item${i === 0 ? " on" : ""}" type="button" data-idx="${i}" aria-controls="slide-${i}" aria-current="${i === 0 ? "true" : "false"}">
          <span class="no">${num(i)}</span><b>${esc(b.label)}</b><i class="bar" aria-hidden="true"></i></button>`).join("");
      return `
      <h1 class="sr-only">온앤오프 — 심리학 전공자들이 만든 성장형 게임 플랫폼</h1>
      <section class="banner" aria-roledescription="캐러셀" aria-label="온앤오프 소개 배너">
        <div class="banner-main">${slides}</div>
        <div class="banner-rail"><div class="wrap">
          <div class="banner-list" role="group" aria-label="배너 목록">${list}</div>
          <button class="banner-ctrl" type="button" data-banner="toggle" aria-label="자동 넘김 멈춤">❚❚</button>
        </div></div>
      </section>
      ${OnOff.Notice ? OnOff.Notice.strip() : ""}
      <div class="statement"><div class="wrap"><p>성장과 행복, <em>마음 건강</em>을 응원하는 심리 서비스</p></div></div>
      <section class="section reveal" id="lib" aria-labelledby="lib-title"><div class="wrap">
        <div class="section-head row"><div><p class="eyebrow"><span class="no">01</span>추천 게임</p><h2 id="lib-title">지금 만날 수 있는 게임</h2></div><p>하나의 계정으로 게임을 고르고, 게임마다 따로 저장됩니다.</p></div>
        <div class="cards">${GAMES.map(gameCard).join("")}</div>
      </div></section>
      <section class="section tint reveal" aria-labelledby="gi-title"><div class="wrap duo">
        <div class="section-head"><p class="eyebrow"><span class="no">02</span>게임 소개</p><h2 id="gi-title">${esc(g0.title)}는<br>이런 게임입니다</h2></div>
        <div>
        <div class="tabs" role="tablist" aria-label="게임 소개 항목">
          <button class="tab on" type="button" role="tab" id="tab-0" aria-selected="true" aria-controls="tp-0" data-tab="0">이런 게임이에요</button>
          <button class="tab" type="button" role="tab" id="tab-1" aria-selected="false" aria-controls="tp-1" data-tab="1" tabindex="-1">이렇게 즐겨요</button>
          <button class="tab" type="button" role="tab" id="tab-2" aria-selected="false" aria-controls="tp-2" data-tab="2" tabindex="-1">이런 분께</button>
        </div>
        <div class="panel tabpanels">
          <div class="tabpanel on" role="tabpanel" id="tp-0" aria-labelledby="tab-0"><p class="lead">${esc(g0.summary)}</p><p class="lead">${esc(it.purpose ? it.purpose + "." : "")}</p></div>
          <div class="tabpanel" role="tabpanel" id="tp-1" aria-labelledby="tab-1" hidden><ul class="checklist">${it.parts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${it.partsNote ? `<p class="hero-foot">${esc(it.partsNote)}</p>` : ""}</div>
          <div class="tabpanel" role="tabpanel" id="tp-2" aria-labelledby="tab-2" hidden>${whoList(it.who)}</div>
        </div>
        </div>
      </div></section>
      <section class="section dark reveal" aria-labelledby="feat-title"><div class="wrap">
        <div class="section-head"><p class="eyebrow"><span class="no">03</span>온앤오프의 방식</p><h2 id="feat-title">천천히, 내 속도로<br>즐기는 모험</h2></div>
        <div class="features">
          <div class="feature"><span class="no">i.</span><div class="ico">${icons.compass}</div><h3>이야기 속에서 즐기는 모험</h3><p>낯선 지도를 걷고, 단서를 모으고, 캐릭터를 키웁니다. 재미있는 모험이 먼저입니다.</p></div>
          <div class="feature"><span class="no">ii.</span><div class="ico">${icons.branch}</div><h3>선택이 쌓이며 보이는 나</h3><p>갈림길에서 내린 선택들이 모이면서, 내가 어떤 선택을 좋아하는지 자연스럽게 알게 됩니다.</p></div>
          <div class="feature"><span class="no">iii.</span><div class="ico">${icons.link}</div><h3>쉬어 가도 괜찮은 여정</h3><p>하루에 몇 분이어도 좋습니다. 게임마다 진행 기록이 따로 저장되어, 언제든 이어서 할 수 있습니다.</p></div>
        </div>
      </div></section>
      <section class="section reveal" aria-labelledby="about-title"><div class="wrap split">
        <figure class="art"><img src="img/about-desk.webp" alt="오후 햇살이 드는 창가 책상 위에 펼쳐진 모험 일지와 찻잔, 창밖으로 노을 진 판타지 항구 마을이 보이는 그림" loading="lazy" width="1200" height="900"><figcaption><i>Fig.</i> 창가 책상의 모험 일지 — 게임 속 세계가 오늘 하루로 이어지는 순간</figcaption></figure>
        <div class="copy">
          <p class="eyebrow"><span class="no">04</span>서비스 소개</p>
          <h2 id="about-title">게임 속 경험이<br>일상에 닿기를</h2>
          <p class="lead">온앤오프는 성장하고 싶은 분, 이야기가 있는 게임을 좋아하는 분, 자신의 마음을 돌아보고 싶은 분을 위해 기획했습니다. 이용하시는 분들의 행복과 성장을 바라는 마음으로 만들었습니다.</p><p class="lead">잠시 현실을 잊고 쉬어 가는 데서 그치지 않고, 게임에서 쌓은 경험이 내 하루에도 닿기를 바랍니다.</p>
          <ul class="checklist rules">
            <li>심리학 이론을 바탕으로, 심리학을 전공한 사람들이 직접 만듭니다.</li>
            <li>효과를 부풀려 말하지 않습니다. 확인된 것만 말하고, 지킬 수 있는 약속만 합니다.</li>
            <li>수집되는 정보의 심리학 연구 활용은 가입할 때 선택 동의로 받으며, 동의하지 않아도 이용에 제한이 없습니다.</li>
          </ul>
          <div><button class="link-line" type="button" data-action="go" data-to="about">자세히 보기 →</button></div>
        </div>
      </div></section>`;
    },
    mount(root) {
      const banner = root.querySelector(".banner"); if (!banner) return;
      const slides = Array.from(banner.querySelectorAll(".slide")), items = Array.from(banner.querySelectorAll(".banner-item"));
      const ctrl = banner.querySelector(".banner-ctrl"), reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      let idx = 0, paused = reduce;
      const apply = () => { banner.classList.toggle("paused", paused); ctrl.textContent = paused ? "▶" : "❚❚"; ctrl.setAttribute("aria-label", paused ? "자동 넘김 시작" : "자동 넘김 멈춤"); banner.querySelector(".banner-main").setAttribute("aria-live", paused ? "polite" : "off"); };
      const show = (i) => {
        idx = (i + slides.length) % slides.length;
        slides.forEach((el, k) => { el.classList.toggle("on", k === idx); el.setAttribute("aria-hidden", k === idx ? "false" : "true"); });
        items.forEach((el, k) => { el.classList.toggle("on", k === idx); el.setAttribute("aria-current", k === idx ? "true" : "false"); const bar = el.querySelector(".bar"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; });
      };
      banner.addEventListener("click", (e) => {
        const it = e.target.closest(".banner-item"); if (it) { show(+it.dataset.idx); return; }
        if (e.target.closest("[data-banner='toggle']")) { paused = !paused; apply(); }
      });
      banner.addEventListener("animationend", (e) => { if (e.target.classList.contains("bar") && !paused) show(idx + 1); });
      let hold = false; const hoverOn = () => { hold = true; banner.classList.add("hold"); }, hoverOff = () => { hold = false; banner.classList.remove("hold"); };
      banner.addEventListener("mouseenter", hoverOn); banner.addEventListener("mouseleave", hoverOff); banner.addEventListener("focusin", hoverOn); banner.addEventListener("focusout", hoverOff);
      apply(); show(0);
      // 홈에서는 상단 메뉴가 배너 그림 위에 투명하게 겹치고, 배너를 지나 내려가면 원래 색으로 고정됩니다.
      document.body.classList.add("home-hero");
      const hdr = document.getElementById("site-header");
      onScroll = () => { if (hdr) hdr.classList.toggle("stuck", window.scrollY > banner.offsetTop + banner.offsetHeight - 80); };
      window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
      // 게임 소개 탭
      const tabs = Array.from(root.querySelectorAll(".tab")), panels = Array.from(root.querySelectorAll(".tabpanel"));
      const pick = (i, focus) => { tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; }); panels.forEach((p, k) => { p.classList.toggle("on", k === i); p.hidden = k !== i; }); if (focus) tabs[i].focus(); };
      tabs.forEach((t, k) => { t.addEventListener("click", () => pick(k)); t.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); pick((k + 1) % tabs.length, true); } else if (e.key === "ArrowLeft") { e.preventDefault(); pick((k + tabs.length - 1) % tabs.length, true); } }); });
      // 스크롤하면 부드럽게 나타남(움직임 줄이기 설정이면 생략)
      const els = Array.from(root.querySelectorAll(".reveal"));
      if ("IntersectionObserver" in window && !reduce) {
        els.forEach((el) => el.classList.add("pre"));
        io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.remove("pre"); io.unobserve(en.target); } }), { threshold: 0.12 });
        els.forEach((el) => io.observe(el));
      }
    },
    unmount() {
      if (io) { io.disconnect(); io = null; }
      if (onScroll) { window.removeEventListener("scroll", onScroll); onScroll = null; }
      document.body.classList.remove("home-hero");
    }
  };

  /* ---------- 게임 둘러보기 ---------- */
  const games = {
    render() {
      return `<div class="wrap page">
        <div class="section-head"><p class="eyebrow">게임 라이브러리</p><h1 style="font-family:var(--font-display);font-size:var(--fs-2xl)">게임 둘러보기</h1>
        <p>${S.user ? "이용 중인 게임은 ‘이어하기’로 표시됩니다." : "게임을 시작하려면 로그인이 필요합니다."}</p></div>
        <div class="cards">${GAMES.map(gameCard).join("")}</div>
        <p class="note" style="margin-top:28px">출시 예정 카드는 자리만 마련해 둔 것으로, 장르와 일정은 아직 정해지지 않았습니다.</p>
      </div>`;
    }
  };

  /* ---------- 서비스 소개 ---------- */
  const about = {
    render() {
      return `<div class="wrap page"><div class="page-narrow" style="max-width:720px;display:grid;gap:28px">
        <div class="section-head" style="margin:0"><p class="eyebrow">서비스 소개</p><h1 style="font-family:var(--font-display);font-size:var(--fs-2xl)">일상 밖의 모험, 일상 속의 성장</h1></div>
        <p class="lead" style="max-width:none">온앤오프는 심리학 전공자들이 만든 성장형 게임 플랫폼입니다. 하나의 계정으로 여러 게임을 즐기며, 행복과 성장에 한 걸음 더 가까워지시기를 바랍니다.</p>
        <div class="panel"><h2>미리 알려 드립니다</h2><ul class="checklist"><li>치료를 목적으로 한 서비스가 아니며, 의료·상담을 대신하지 않습니다.</li><li>효과를 부풀려 말하지 않습니다.</li><li>${RESEARCH_REQUIRED ? "이용 중 수집되는 정보는 심리학 연구 자료로 활용되며, 가입할 때 이에 대한 동의를 받습니다. 연구 범위는 아직 정해지지 않았고, 정해지면 안내합니다." : "수집되는 정보의 심리학 연구 활용은 가입할 때 선택 동의로 받으며, 동의하지 않아도 이용에 제한이 없습니다. " + (U.active() ? "실제 연구에 쓰기 전에는 연구 내용을 알리고 다시 동의를 받습니다." : "연구 범위는 아직 정해지지 않았고, 정해지면 안내합니다.")}</li></ul></div>
        <div class="panel"><h2>계정과 저장 데이터</h2><p>하나의 계정으로 여러 게임을 이용합니다. 게임별 캐릭터와 진행 기록은 서로 독립적으로 저장되도록 설계했습니다.</p></div>
        <div><button class="btn" type="button" data-action="go" data-to="games">게임 둘러보기</button></div>
      </div></div>`;
    }
  };

  /* ---------- 로그인 ---------- */
  const login = {
    render() {
      const why = S.pending ? `<div class="note">게임을 시작하려면 로그인이 필요합니다. 로그인하면 바로 이어서 진행합니다.</div>` : "";
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="login-form" novalidate>
          <h1>로그인</h1>${why}
          <div class="note err summary-err" id="login-summary" role="alert" tabindex="-1"></div>
          ${field({ id: "li-email", name: "email", label: "이메일", type: "email", auto: "email", required: true })}
          ${field({ id: "li-pw", name: "password", label: "비밀번호", type: "password", auto: "current-password", required: true })}
          <button class="btn block" type="submit">로그인</button>
          <div class="link-row"><button type="button" data-action="go" data-to="reset">비밀번호를 잊으셨나요?</button><button type="button" data-action="go" data-to="signup">회원가입</button></div>
          <hr style="border:0;border-top:1px solid var(--line);width:100%">
          ${CLOUD() ? `` : `<div class="note"><strong>시제품 안내</strong> 실제 인증은 아직 없습니다. 이 화면에서 가입한 계정으로만 로그인되며, 새로고침하면 사라집니다. 화면 구성을 보려면 체험 계정을 쓰세요.</div>`}
          <button class="btn ghost block" type="button" data-action="demo">체험 계정으로 둘러보기</button>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#login-form"), sum = root.querySelector("#login-summary");
      let busy = false;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const email = val(form, "email").trim(), pw = val(form, "password");
        const e1 = V.email(email), e2 = pw ? "" : "비밀번호를 입력해 주세요.";
        setError(form, "li-email", e1); setError(form, "li-pw", e2);
        sum.classList.remove("show");
        if (e1 || e2) { form.querySelector(e1 ? "#li-email" : "#li-pw").focus(); return; }
        busy = true; const sb = form.querySelector('[type="submit"]'); if (sb) sb.disabled = true;
        const r = await S.login(email, pw);
        busy = false; if (sb) sb.disabled = false;
        if (!r.ok) {
          const m = { "too-many": "로그인 시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요.", network: "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.", server: "로그인 중 문제가 생겼습니다. 잠시 뒤에 다시 시도해 주세요." }[r.error];
          sum.textContent = m || (CLOUD() ? "이메일 또는 비밀번호가 맞지 않습니다." : "이메일 또는 비밀번호가 맞지 않습니다. 시제품에서는 이 화면에서 가입한 계정만 쓸 수 있습니다.");
          sum.classList.add("show"); sum.focus(); return;
        }
        toast("로그인했습니다.");
        const p = S.pending; S.pending = null; go(p || "games");
      });
    }
  };

  /* ---------- 비밀번호 재설정 ---------- */
  const reset = {
    render() {
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="reset-form" novalidate>
          <h1>비밀번호 재설정</h1>
          <p style="color:var(--ink-2)">가입한 이메일을 입력하면 재설정 안내를 받는 화면입니다.</p>
          ${field({ id: "rs-email", name: "email", label: "이메일", type: "email", auto: "email", required: true })}
          <button class="btn block" type="submit">재설정 안내 요청</button>
          <div id="reset-result" role="status"></div>
          <div class="link-row"><button type="button" data-action="go" data-to="login">로그인으로 돌아가기</button></div>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#reset-form"), out = root.querySelector("#reset-result");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const em = val(form, "email").trim(), err = V.email(em);
        setError(form, "rs-email", err);
        if (err) { out.innerHTML = ""; form.querySelector("#rs-email").focus(); return; }
        if (CLOUD()) {
          const r = await S.sendReset(em);
          out.innerHTML = r.ok || r.error === "mismatch"
            ? `<div class="note"><strong>안내</strong> 가입된 이메일이라면 비밀번호 재설정 메일이 발송됩니다. 몇 분 안에 오지 않으면 스팸함을 확인해 주세요.</div>`
            : `<div class="note err">${r.error === "network" ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요." : r.error === "too-many" ? "요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." : "요청을 처리하지 못했습니다. 잠시 뒤에 다시 시도해 주세요."}</div>`;
          return;
        }
        out.innerHTML = `<div class="note"><strong>시제품 안내</strong> 입력한 형식은 올바릅니다. 시제품에는 메일 서버가 없어 실제로 메일을 보내지 않았습니다. 서비스 출시 때 이 자리에서 재설정 안내를 보냅니다.</div>`;
      });
    }
  };

  /* ---------- 회원가입 (4단계) ---------- */
  const STEPS = ["계정", "기본정보", "이용 목표", "동의"];
  const signup = {
    render() {
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="su-form" novalidate>
          <h1>회원가입</h1>
          <ol class="steps" aria-label="가입 단계">${STEPS.map((s, i) => `<li data-step="${i}">${i + 1}. ${s}</li>`).join("")}</ol>
          <div class="note err summary-err" id="su-summary" role="alert" tabindex="-1"></div>

          <fieldset data-pane="0" style="border:0;padding:0;margin:0;display:grid;gap:20px;min-width:0"><legend class="sr-only">계정 만들기</legend>
            ${field({ id: "su-email", name: "email", label: "이메일", type: "email", auto: "email", required: true })}
            ${field({ id: "su-pw", name: "password", label: "비밀번호", type: "password", auto: "new-password", required: true, hint: "8자 이상, 영문 소문자와 숫자를 함께 넣어 주세요." })}
            ${field({ id: "su-pw2", name: "password2", label: "비밀번호 확인", type: "password", auto: "new-password", required: true })}
          </fieldset>

          <fieldset data-pane="1" hidden style="border:0;padding:0;margin:0;display:grid;gap:20px;min-width:0"><legend class="sr-only">기본정보</legend>
            ${field({ id: "su-name", name: "name", label: "이름", auto: "name", required: true })}
            <div class="field" data-field="su-gender" id="su-gender" tabindex="-1"><span class="legend" id="su-gender-l">성별</span>${checks("gender", OnOff.GENDERS, [], "radio", true)}<div class="err-msg" id="su-gender-err" role="alert"></div></div>
            <div class="field" data-field="su-adult"><label class="choice"><input type="checkbox" id="su-adult" name="adult"><span>만 19세 이상 성인입니다.</span></label><div class="err-msg" id="su-adult-err" role="alert"></div></div>
          </fieldset>

          <fieldset data-pane="2" hidden style="border:0;padding:0;margin:0;display:grid;gap:20px;min-width:0"><legend class="sr-only">이용 목표</legend>
            <div class="field"><span class="legend">온앤오프를 통해 얻고 싶은 점 <span class="hint">(여러 개 선택, 건너뛰어도 됩니다)</span></span>${checks("goals", OnOff.GOALS, [], "checkbox", true)}</div>
            ${field({ id: "su-goal-free", name: "goalsFree", label: "직접 적기", area: true, max: 200 })}
          </fieldset>

          <fieldset data-pane="3" hidden style="border:0;padding:0;margin:0;display:grid;gap:16px;min-width:0"><legend class="sr-only">약관 동의</legend>
            <div class="field" data-field="su-terms"><label class="choice"><input type="checkbox" id="su-terms" name="terms"><span><b>[필수]</b> 서비스 이용약관에 동의합니다. <a href="#terms" target="_blank" rel="noopener">내용 보기</a></span></label><div class="err-msg" id="su-terms-err" role="alert"></div></div>
            <div class="field" data-field="su-privacy"><label class="choice"><input type="checkbox" id="su-privacy" name="privacy"><span><b>[필수]</b> 개인정보 수집·이용에 동의합니다. <a href="#privacy" target="_blank" rel="noopener">처리방침 보기</a></span></label>${privacyDetail()}${U.signupNote()}<div class="err-msg" id="su-privacy-err" role="alert"></div></div>
            <div class="field" data-field="su-sensitive"><label class="choice"><input type="checkbox" id="su-sensitive" name="sensitive"><span><b>[선택]</b> 마음 상태와 관련될 수 있는 응답과 글(<b>민감정보</b>)의 처리에 동의합니다. 동의하지 않아도 이용에 제한이 없습니다.</span></label>${sensitiveDetail()}</div>
            <div class="field" data-field="su-research"><label class="choice"><input type="checkbox" id="su-research" name="research"><span><b>${TAG}</b> ${U.active() ? RN.sign : "수집되는 모든 정보를 <b>심리학 연구 자료로 활용</b>하는 것에 동의합니다. 연구 범위는 아직 정해지지 않았으며, 정해지면 안내받고 언제든 철회할 수 있습니다."}</span></label>${researchDetail()}<div class="err-msg" id="su-research-err" role="alert"></div></div>
            ${CLOUD() ? `` : `<div class="note"><strong>시제품 안내</strong> 입력한 정보는 서버로 전송되지 않고, 이 탭을 새로고침하면 사라집니다. 실제 개인정보는 입력하지 않아도 됩니다.</div>`}
          </fieldset>

          <div class="form-actions">
            <button class="btn ghost" type="button" data-su="prev">이전</button>
            <button class="btn" type="button" data-su="next">다음</button>
            <button class="btn" type="submit" data-su="done" hidden>가입 완료</button>
          </div>
          <div class="link-row"><span>이미 계정이 있나요?</span><button type="button" data-action="go" data-to="login">로그인</button></div>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#su-form"), sum = root.querySelector("#su-summary");
      const panes = Array.from(form.querySelectorAll("[data-pane]")), lis = Array.from(form.querySelectorAll(".steps li"));
      const prev = form.querySelector('[data-su="prev"]'), next = form.querySelector('[data-su="next"]'), done = form.querySelector('[data-su="done"]');
      let step = 0;

      const validate = (n) => {
        let first = null;
        const set = (id, msg) => { setError(form, id, msg); if (msg && !first) first = form.querySelector("#" + id); };
        if (n === 0) {
          const em = val(form, "email").trim(), pw = val(form, "password"), p2 = val(form, "password2");
          let e1 = V.email(em); if (!e1 && S.emailTaken(em)) e1 = "이미 이 화면에서 가입한 이메일입니다.";
          set("su-email", e1); set("su-pw", V.password(pw));
          set("su-pw2", p2 ? (p2 === pw ? "" : "비밀번호가 서로 다릅니다.") : "비밀번호를 한 번 더 입력해 주세요.");
        }
        if (n === 1) {
          set("su-name", V.required(val(form, "name"), "이름을 입력해 주세요."));
          set("su-gender", vals(form, "gender").length ? "" : "성별을 선택해 주세요.");
          set("su-adult", form.querySelector("#su-adult").checked ? "" : "성인만 가입할 수 있습니다. 확인란을 체크해 주세요.");
        }
        if (n === 3) {
          set("su-terms", form.querySelector("#su-terms").checked ? "" : "이용약관 동의가 필요합니다.");
          set("su-privacy", form.querySelector("#su-privacy").checked ? "" : "개인정보 수집·이용 동의가 필요합니다.");
          if (RESEARCH_REQUIRED) set("su-research", form.querySelector("#su-research").checked ? "" : "연구 목적 활용 동의가 필요합니다.");
        }
        sum.classList.remove("show");
        if (first) { sum.textContent = "입력을 확인해 주세요. 표시된 항목을 고치면 다음으로 넘어갈 수 있습니다."; sum.classList.add("show"); first.focus(); return false; }
        return true;
      };
      const show = (n) => {
        step = n;
        panes.forEach((p, i) => { p.hidden = i !== n; });
        lis.forEach((li, i) => { li.toggleAttribute("aria-current", i === n); if (i === n) li.setAttribute("aria-current", "step"); li.classList.toggle("done", i < n); });
        prev.hidden = n === 0; next.hidden = n === STEPS.length - 1; done.hidden = n !== STEPS.length - 1;
        const f = panes[n].querySelector("input,textarea"); if (f) f.focus();
      };
      next.addEventListener("click", () => { if (validate(step)) show(step + 1); });
      prev.addEventListener("click", () => show(step - 1));
      let busy = false;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (U.stale()) { location.reload(); return; }   // 적는 사이 시행일이 되면 새 화면에서 다시
        if (busy || !validate(3)) return;
        busy = true; const dbtn = form.querySelector('[data-su="done"]'); if (dbtn) dbtn.disabled = true;
        const r = await S.register({
          email: val(form, "email").trim(), name: val(form, "name").trim(), gender: vals(form, "gender")[0] || "", adult: true,
          goals: vals(form, "goals"), goalsFree: val(form, "goalsFree").trim(),
          consents: (() => { const d = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }); return { terms: d, privacy: d, research: form.querySelector("#su-research").checked ? d : "", sensitive: form.querySelector("#su-sensitive").checked ? d : "" }; })()
        }, val(form, "password"));
        busy = false; if (dbtn) dbtn.disabled = false;
        if (!r.ok) {
          if (r.error === "email-taken") { show(0); setError(form, "su-email", CLOUD() ? "이미 가입된 이메일입니다. 로그인해 주세요." : "이미 이 화면에서 가입한 이메일입니다."); return; }
          const sm = form.querySelector("#su-summary");
          if (sm) { sm.textContent = r.error === "network" ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요." : r.error === "weak" ? "비밀번호가 너무 단순합니다. 다른 비밀번호를 입력해 주세요." : "가입 중 문제가 생겨 가입이 완료되지 않았습니다. 잠시 뒤에 다시 시도해 주세요."; sm.classList.add("show"); sm.focus(); }
          return;
        }
        toast(CLOUD() ? "가입했습니다." : "가입했습니다. (시제품: 실제 계정은 만들어지지 않았습니다)");
        const p = S.pending; S.pending = null; go(p || "games");
      });
      show(0);
    }
  };

  /* ==================== 시행일부터 쓰는 가입·로그인 화면(처리방침 새 판과 함께) ====================
     시행 전에는 위의 login·reset·signup, 시행일부터는 아래 것을 씁니다(맨 아래 pick). 시행 뒤 안정되면 위의 예전 화면 세 개는 지워도 됩니다. */
  // 메일 보내기 버튼: 잇달아 누르지 못하게 잠시 막고 남은 초를 보여 줌(무료 서버의 하루 발송 한도 보호)
  function cooldown(btn, label, sec) {
    btn.disabled = true;
    const tick = () => { if (!btn.isConnected) return; if (sec <= 0) { btn.disabled = false; btn.textContent = label; return; } btn.textContent = label + " (" + sec-- + "초 뒤)"; setTimeout(tick, 1000); };
    tick();
  }

  /* ---------- 로그인(시행일부터: 아이디 또는 이메일) ---------- */
  const loginNew = {
    render() {
      const why = S.pending ? `<div class="note">게임을 시작하려면 로그인이 필요합니다. 로그인하면 바로 이어서 진행합니다.</div>` : "";
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="login-form" novalidate>
          <h1>로그인</h1>${why}
          <div class="note err summary-err" id="login-summary" role="alert" tabindex="-1"></div>
          ${field({ id: "li-id", name: "loginId", label: "아이디 또는 이메일", auto: "username", required: true })}
          ${field({ id: "li-pw", name: "password", label: "비밀번호", type: "password", auto: "current-password", required: true })}
          <button class="btn block" type="submit">로그인</button>
          <div class="link-row"><button type="button" data-action="go" data-to="reset">아이디·비밀번호 찾기</button><button type="button" data-action="go" data-to="signup">회원가입</button></div>
          <hr style="border:0;border-top:1px solid var(--line);width:100%">
          ${CLOUD() ? `` : `<div class="note"><strong>시제품 안내</strong> 실제 인증은 아직 없습니다. 이 화면에서 가입한 계정으로만 로그인되며, 새로고침하면 사라집니다. 화면 구성을 보려면 체험 계정을 쓰세요.</div>`}
          <button class="btn ghost block" type="button" data-action="demo">체험 계정으로 둘러보기</button>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#login-form"), sum = root.querySelector("#login-summary");
      let busy = false;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const id = val(form, "loginId").trim(), pw = val(form, "password");
        const e1 = !id ? "아이디나 이메일을 입력해 주세요." : id.includes("@") ? V.email(id) : "", e2 = pw ? "" : "비밀번호를 입력해 주세요.";
        setError(form, "li-id", e1); setError(form, "li-pw", e2);
        sum.classList.remove("show");
        if (e1 || e2) { form.querySelector(e1 ? "#li-id" : "#li-pw").focus(); return; }
        busy = true; const sb = form.querySelector('[type="submit"]'); if (sb) sb.disabled = true;
        const r = await S.login(id, pw);
        busy = false; if (sb) sb.disabled = false;
        if (r.error === "join-more") { toast("아직 가입을 마치지 않은 계정입니다. 이어서 진행해 주세요."); go("signup"); return; }   // js/cloud.js joinAdopt
        if (!r.ok) {
          const m = { "too-many": "로그인 시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요.", network: "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.", server: "로그인 중 문제가 생겼습니다. 잠시 뒤에 다시 시도해 주세요." }[r.error];
          sum.textContent = m || (CLOUD() ? "아이디(이메일) 또는 비밀번호가 맞지 않습니다." + (id.includes("@") ? "" : " 메일로 비밀번호를 새로 정하신 뒤라면, 이번 한 번만 이메일로 로그인해 주세요.") : "아이디(이메일) 또는 비밀번호가 맞지 않습니다. 시제품에서는 이 화면에서 가입한 계정만 쓸 수 있습니다.");
          sum.classList.add("show"); sum.focus(); return;
        }
        if (S.user.needVerify) { go("verify"); return; }
        toast("로그인했습니다.");
        const p = S.pending; S.pending = null; go(p || "games");
      });
    }
  };

  /* ---------- 아이디·비밀번호 찾기 ----------
     재설정 링크를 메일로 보냅니다. Firebase 콘솔의 재설정 메일 양식에 %DISPLAY_NAME%(=아이디)을 넣으면 메일에서도 아이디를 볼 수 있음(docs/온앤오프_아이디가입_콘솔설정.md) */
  const resetNew = {
    render() {
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="reset-form" novalidate>
          <h1>아이디·비밀번호 찾기</h1>
          ${J.on() ? `<p style="color:var(--ink-2)">가입한 이메일로 아이디와 비밀번호 재설정 링크를 보내 드립니다.</p>` : `<p style="color:var(--ink-2)">가입할 때 적은 이메일로 <b>비밀번호를 새로 정하는 링크</b>를 보내 드려요. 로그인은 이메일로도 할 수 있고, <b>아이디</b>는 로그인한 뒤 마이페이지에 나와요. 비밀번호 자체는 운영자도 볼 수 없어 알려 드릴 수 없습니다.</p>`}
          ${field({ id: "rs-email", name: "email", label: "이메일", type: "email", auto: "email", required: true })}
          <button class="btn block" type="submit">메일 받기</button>
          <div id="reset-result" role="status"></div>
          <div class="link-row"><button type="button" data-action="go" data-to="login">로그인으로 돌아가기</button></div>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#reset-form"), out = root.querySelector("#reset-result");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const em = val(form, "email").trim(), err = V.email(em);
        setError(form, "rs-email", err);
        if (err) { out.innerHTML = ""; form.querySelector("#rs-email").focus(); return; }
        if (CLOUD()) {
          const sb = form.querySelector('[type="submit"]'); if (sb.disabled) return; sb.disabled = true;
          const r = await S.sendReset(em);
          cooldown(sb, "메일 다시 받기", r.ok || r.error === "mismatch" ? 60 : 3);
          out.innerHTML = r.ok || r.error === "mismatch"
            ? J.on() ? `<div class="note">가입된 이메일이라면 메일이 발송됩니다. 오지 않으면 스팸함을 확인해 주세요.</div>` : `<div class="note"><strong>안내</strong> 가입된 이메일이라면 비밀번호 재설정 메일이 발송됩니다. 몇 분 안에 오지 않으면 스팸함을 확인해 주세요.</div>`
            : `<div class="note err">${r.error === "network" ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요." : r.error === "too-many" ? "요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." : "요청을 처리하지 못했습니다. 잠시 뒤에 다시 시도해 주세요."}</div>`;
          return;
        }
        out.innerHTML = `<div class="note"><strong>시제품 안내</strong> 입력한 형식은 올바릅니다. 시제품에는 메일 서버가 없어 실제로 메일을 보내지 않았습니다. 서비스 출시 때 이 자리에서 재설정 안내를 보냅니다.</div>`;
      });
    }
  };

  /* ---------- 회원가입(시행일부터: 아이디, 2단계) ----------
     서버 규칙(firestore.rules)이 아직 게시되지 않았으면 아이디를 저장할 수 없으므로, 아이디 대신 '화면에 보이는 이름'을 받고 이메일로 로그인하는 계정을 만듭니다(예전 회원과 같은 계정). 성별·이용 목표는 어느 쪽에서도 따로 동의한 경우에만 받습니다(동의에 표시해야 칸이 열림). */
  const STEPS2 = ["계정 만들기", "약관 동의"];
  const signupNew = {
    render() {
      return `<div class="wrap page"><div class="page-narrow">
        <form class="panel" id="su-form" novalidate>
          <h1>회원가입</h1>
          <ol class="steps" aria-label="가입 단계">${STEPS2.map((s, i) => `<li data-step="${i}">${i + 1}. ${s}</li>`).join("")}</ol>
          <div class="note err summary-err" id="su-summary" role="alert" tabindex="-1"></div>

          <fieldset data-pane="0" style="border:0;padding:0;margin:0;display:grid;gap:20px;min-width:0"><legend class="sr-only">계정 만들기</legend>
            <div id="su-name-box" hidden>${field({ id: "su-name", name: "name", label: "화면에 보이는 이름", required: true, hint: "게임과 화면에 보이는 별명이에요. 실명은 넣지 마세요." })}</div>
            <div id="su-id-box">${field({ id: "su-id", name: "loginId", label: "아이디", auto: "username", required: true, hint: "영문 소문자로 시작하는 4~20자(영문 소문자·숫자·밑줄). 이름·전화번호·학번은 넣지 마세요." })}</div>
            ${field({ id: "su-pw", name: "password", label: "비밀번호", type: "password", auto: "new-password", required: true, hint: "8자 이상, 영문 소문자와 숫자를 함께 넣어 주세요." })}
            ${field({ id: "su-pw2", name: "password2", label: "비밀번호 확인", type: "password", auto: "new-password", required: true })}
            ${field({ id: "su-email", name: "email", label: "이메일", type: "email", auto: "email", required: true, hint: "확인 메일을 보내 드려요. 아이디나 비밀번호를 잊었을 때 이 메일로 찾습니다." })}
          </fieldset>

          <fieldset data-pane="1" hidden style="border:0;padding:0;margin:0;display:grid;gap:16px;min-width:0"><legend class="sr-only">약관 동의</legend>
            <div class="field" data-field="su-adult"><label class="choice"><input type="checkbox" id="su-adult" name="adult"><span><b>[필수]</b> 만 19세 이상 성인입니다.</span></label><div class="err-msg" id="su-adult-err" role="alert"></div></div>
            <div class="field" data-field="su-terms"><label class="choice"><input type="checkbox" id="su-terms" name="terms"><span><b>[필수]</b> 서비스 이용약관에 동의합니다. <a href="#terms" target="_blank" rel="noopener">내용 보기</a></span></label><div class="err-msg" id="su-terms-err" role="alert"></div></div>
            <div class="field" id="su-need"><div class="note"><strong>가입에 꼭 필요한 정보 안내</strong> 아이디·이메일·비밀번호와 게임 진행 기록은 가입과 게임 제공에 꼭 필요해서, 동의를 따로 받지 않고 알려 드립니다(개인정보 보호법 제15조 제1항 제4호). 탈퇴하면 지웁니다. <a href="#privacy" target="_blank" rel="noopener">처리방침 보기</a></div>${privacyDetail()}${U.signupNote()}</div>
            <div class="field" data-field="su-profile"><label class="choice"><input type="checkbox" id="su-profile" name="profile" aria-controls="su-more"><span><b>[선택]</b> ${PF.sign}</span></label>${profileDetail()}</div>
            <div id="su-more" class="more-box" hidden>${profileFields("su-goal-free", {})}</div>
            <div class="field" data-field="su-sensitive"><label class="choice"><input type="checkbox" id="su-sensitive" name="sensitive"><span><b>[선택]</b> 마음 상태와 관련될 수 있는 응답과 글(<b>민감정보</b>)의 처리에 동의합니다. 동의하지 않아도 이용에 제한이 없습니다.</span></label>${sensitiveDetail()}</div>
            <div class="field" data-field="su-research"><label class="choice"><input type="checkbox" id="su-research" name="research"><span><b>${TAG}</b> ${RN.sign}</span></label>${researchDetail()}<div class="err-msg" id="su-research-err" role="alert"></div></div>
            ${CLOUD() ? `` : `<div class="note"><strong>시제품 안내</strong> 입력한 정보는 서버로 전송되지 않고, 이 탭을 새로고침하면 사라집니다. 실제 개인정보는 입력하지 않아도 됩니다.</div>`}
          </fieldset>

          <div class="form-actions">
            <button class="btn ghost" type="button" data-su="prev">이전</button>
            <button class="btn" type="button" data-su="next">다음</button>
            <button class="btn" type="submit" data-su="done" hidden>가입 완료</button>
          </div>
          <div class="link-row"><span>이미 계정이 있나요?</span><button type="button" data-action="go" data-to="login">로그인</button></div>
        </form></div></div>`;
    },
    mount(root) {
      const form = root.querySelector("#su-form"), sum = root.querySelector("#su-summary");
      const panes = Array.from(form.querySelectorAll("[data-pane]")), lis = Array.from(form.querySelectorAll(".steps li"));
      const prev = form.querySelector('[data-su="prev"]'), next = form.querySelector('[data-su="next"]'), done = form.querySelector('[data-su="done"]');
      let step = 0;

      const idIn = form.querySelector("#su-id"), idHint = form.querySelector("#su-id-hint"), idHint0 = idHint.textContent;
      const readId = () => (idIn.value = idIn.value.trim().toLowerCase());
      idIn.addEventListener("input", () => { idHint.textContent = idHint0; idHint.classList.remove("ok"); });
      idIn.addEventListener("change", async () => {   // 칸을 벗어나면 바로 중복 확인
        const id = readId(), e0 = V.loginId(id); setError(form, "su-id", e0); if (e0) return;
        const taken = await S.idTaken(id); if (idIn.value !== id) return;
        setError(form, "su-id", taken ? "이미 쓰고 있는 아이디입니다. 다른 아이디를 적어 주세요." : "");
        if (!taken) { idHint.textContent = "쓸 수 있는 아이디입니다."; idHint.classList.add("ok"); }
      });

      const pfOn = form.querySelector("#su-profile"), more = form.querySelector("#su-more");
      pfOn.addEventListener("change", () => { more.hidden = !pfOn.checked; });   // 표시를 풀면 적은 내용은 보내지 않음

      // 서버가 아이디를 받을 준비가 됐는지(규칙 게시) 먼저 확인. 안 됐으면 이메일 가입으로 바꿈
      let byId = true;
      const useEmail = () => { byId = false; form.querySelector("#su-id-box").hidden = true; form.querySelector("#su-name-box").hidden = false; form.querySelector("#su-email-hint").textContent = "이 이메일로 로그인해요."; if (document.activeElement === idIn || document.activeElement === document.body) form.querySelector("#su-name").focus(); };
      const ready = S.idReady().then((ok) => { if (!ok && form.isConnected) useEmail(); });

      const validate = (n) => {
        let first = null;
        const set = (id, msg) => { setError(form, id, msg); if (msg && !first) first = form.querySelector("#" + id); };
        if (n === 0) {
          const em = val(form, "email").trim(), pw = val(form, "password"), p2 = val(form, "password2");
          if (byId) set("su-id", V.loginId(readId())); else { const nm = val(form, "name").trim(); set("su-name", !nm ? "이름을 입력해 주세요." : nm.length > 40 ? "40자까지 쓸 수 있습니다." : ""); }
          let e1 = V.email(em); if (!e1 && S.emailTaken(em)) e1 = "이미 이 화면에서 가입한 이메일입니다.";
          set("su-pw", V.password(pw));
          set("su-pw2", p2 ? (p2 === pw ? "" : "비밀번호가 서로 다릅니다.") : "비밀번호를 한 번 더 입력해 주세요.");
          set("su-email", e1);
        }
        if (n === 1) {
          set("su-adult", form.querySelector("#su-adult").checked ? "" : "성인만 가입할 수 있습니다. 확인란을 체크해 주세요.");
          set("su-terms", form.querySelector("#su-terms").checked ? "" : "이용약관 동의가 필요합니다.");
          if (RESEARCH_REQUIRED) set("su-research", form.querySelector("#su-research").checked ? "" : "연구 목적 활용 동의가 필요합니다.");
        }
        sum.classList.remove("show");
        if (first) { sum.textContent = "입력을 확인해 주세요. 표시된 항목을 고치면 다음으로 넘어갈 수 있습니다."; sum.classList.add("show"); first.focus(); return false; }
        return true;
      };
      const show = (n) => {
        step = n;
        panes.forEach((p, i) => { p.hidden = i !== n; });
        lis.forEach((li, i) => { li.toggleAttribute("aria-current", i === n); if (i === n) li.setAttribute("aria-current", "step"); li.classList.toggle("done", i < n); });
        prev.hidden = n === 0; next.hidden = n === STEPS2.length - 1; done.hidden = n !== STEPS2.length - 1;
        const f = panes[n].querySelector("input,textarea"); if (f) f.focus();
      };
      next.addEventListener("click", async () => {
        if (next.disabled) return;
        next.disabled = true; await ready; next.disabled = false;
        if (!validate(step)) return;
        if (!byId) { show(step + 1); return; }
        next.disabled = true; const taken = await S.idTaken(idIn.value); next.disabled = false;
        if (taken) { setError(form, "su-id", "이미 쓰고 있는 아이디입니다. 다른 아이디를 적어 주세요."); idIn.focus(); return; }
        show(step + 1);
      });
      prev.addEventListener("click", () => show(step - 1));
      let busy = false;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (step !== 1) { next.click(); return; }   // 첫 단계에서 엔터: 다음으로
        if (U.stale()) { location.reload(); return; }   // 적는 사이 시행일이 되면 새 화면에서 다시
        if (busy || !validate(1)) return;
        busy = true; const dbtn = form.querySelector('[data-su="done"]'); if (dbtn) dbtn.disabled = true;
        const info = pfOn.checked ? profileInput(form) : {}, infoOk = RC.filled(info);
        const r = await S.register({
          ...info, ...(byId ? { loginId: idIn.value } : { name: val(form, "name").trim() }), email: val(form, "email").trim(), adult: true, privacyNotice: true,   // consents.privacy 에는 동의한 날이 아니라 필수 정보를 안내한 날이 들어감(서버 규칙이 빈 값을 받지 않음)
          consents: (() => { const d = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }); return { terms: d, privacy: d, research: form.querySelector("#su-research").checked ? d : "", sensitive: form.querySelector("#su-sensitive").checked ? d : "", profile: infoOk ? d : "" }; })()
        }, val(form, "password"));
        busy = false; if (dbtn) dbtn.disabled = false;
        if (!r.ok) {
          if (r.error === "id-taken") { show(0); setError(form, "su-id", "방금 다른 분이 먼저 쓴 아이디입니다. 다른 아이디를 적어 주세요."); return; }
          if (r.error === "email-taken") { show(0); setError(form, "su-email", CLOUD() ? "이미 가입된 이메일입니다. 로그인하거나 아이디·비밀번호 찾기를 이용해 주세요." : "이미 이 화면에서 가입한 이메일입니다."); return; }
          if (r.error === "id-off") { useEmail(); show(0); return; }   // 확인한 뒤에 규칙이 바뀐 드문 경우
          const sm = form.querySelector("#su-summary");
          if (sm) { sm.textContent = r.error === "network" ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요." : r.error === "weak" ? "비밀번호가 너무 단순합니다. 다른 비밀번호를 입력해 주세요." : r.error === "too-many" ? "가입 시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." : "가입 중 문제가 생겨 가입이 완료되지 않았습니다. 잠시 뒤에 다시 시도해 주세요."; sm.classList.add("show"); sm.focus(); }
          return;
        }
        if (S.user.needVerify) { go("verify"); return; }
        toast(CLOUD() ? "가입했습니다." : "가입했습니다. (시제품: 실제 계정은 만들어지지 않았습니다)");
        const p = S.pending; S.pending = null; go(p || "games");
      });
      show(0);
    }
  };

  /* ---------- 이메일 확인 기다리기(#verify) ----------
     확인 전에는 게임을 시작하지 않습니다: 이메일을 잘못 적으면 그 주소의 주인이 재설정 링크로 계정을 가져갈 수 있어서, 기록이 쌓이기 전에 본인 메일인지 확인합니다. */
  let verifyTimer = null, verifyFocus = null;
  const verify = {
    render() {
      const u = S.user;
      if (!u || !u.needVerify) return `<div class="wrap page"><div class="page-narrow"><div class="panel"><h1>이메일 확인</h1><p>확인할 이메일이 없습니다.</p><div><button class="btn" type="button" data-action="go" data-to="${u ? "games" : "login"}">${u ? "게임 둘러보기" : "로그인"}</button></div></div></div></div>`;
      return `<div class="wrap page"><div class="page-narrow"><div class="panel">
        <h1>메일함을 확인해 주세요</h1>
        <p><b>${esc(u.email)}</b> 주소로 확인 메일을 보냈어요. 메일 속 링크를 누르면 가입이 끝나고 게임을 시작할 수 있어요.</p>
        <p class="hint">몇 분 안에 오지 않으면 스팸함도 살펴봐 주세요.</p>
        <button class="btn block" type="button" id="vf-check">확인했어요</button>
        <button class="btn ghost block" type="button" id="vf-resend">메일 다시 받기</button>
        <div id="vf-msg" role="status"></div>
        <details class="consent-more"><summary>이메일을 잘못 적었어요</summary><form id="vf-redo" novalidate style="display:grid;gap:14px;margin-top:12px"><p>지금 만든 계정을 지우고 처음부터 다시 가입합니다. 아이디는 다시 쓸 수 있어요.</p>
          ${field({ id: "vf-pw", name: "password", label: "비밀번호", type: "password", auto: "current-password", required: true })}
          <div><button class="btn ghost sm" type="submit">계정 지우고 다시 가입하기</button></div></form></details>
        <div class="link-row"><button type="button" data-action="logout">로그아웃</button></div>
      </div></div></div>`;
    },
    mount(root) {
      const chk = root.querySelector("#vf-check"); if (!chk) return;
      const msg = root.querySelector("#vf-msg"), re = root.querySelector("#vf-resend");
      const done = () => { toast("이메일을 확인했습니다. 환영합니다!"); const p = S.pending; S.pending = null; go(p || "games"); };
      const look = async () => { const v = await S.checkVerified(); if (v && chk.isConnected) done(); return v; };
      chk.addEventListener("click", async () => { chk.disabled = true; const v = await look(); chk.disabled = false; if (!v) msg.innerHTML = `<div class="note err">아직 확인되지 않았습니다. 메일 속 링크를 누른 뒤 다시 눌러 주세요.</div>`; });
      re.addEventListener("click", async () => {
        re.disabled = true; const r = await S.resendVerify();
        msg.innerHTML = r.ok ? `<div class="note">확인 메일을 다시 보냈습니다.</div>` : `<div class="note err">${r.error === "too-many" ? "요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." : "메일을 보내지 못했습니다. 잠시 뒤에 다시 시도해 주세요."}</div>`;
        cooldown(re, "메일 다시 받기", r.ok ? 60 : 10);
      });
      root.querySelector("#vf-redo").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = e.target, b = f.querySelector("button"), pw = val(f, "password");
        setError(f, "vf-pw", pw ? "" : "비밀번호를 입력해 주세요."); if (!pw || b.disabled) return;
        b.disabled = true; const r = await S.deleteAccount(pw); b.disabled = false;
        if (r.ok) { toast("계정을 지웠습니다. 다시 가입해 주세요."); go("signup"); }
        else setError(f, "vf-pw", r.error === "mismatch" ? "비밀번호가 맞지 않습니다." : "지우지 못했습니다. 잠시 뒤에 다시 시도해 주세요.");
      });
      verifyTimer = setInterval(() => { if (!document.hidden) look(); }, 8000);   // 다른 창·휴대폰에서 링크를 눌러도 자동으로 넘어감
      verifyFocus = () => look(); window.addEventListener("focus", verifyFocus);
    },
    unmount() { clearInterval(verifyTimer); if (verifyFocus) window.removeEventListener("focus", verifyFocus); verifyFocus = null; }
  };

  /* ---------- 메일 링크로 들어온 화면(#account) ----------
     Firebase 콘솔 > Authentication > 템플릿의 '작업 URL'을 이 사이트 주소로 정하면 ?mode=…&oobCode=… 로 열립니다(app.js 가 OnOff.mailAction 에 담고 주소에서 지움).
     정하지 않으면 Firebase 기본 화면에서 처리되고, 그때는 비밀번호를 바꾼 뒤 한 번만 이메일로 로그인하면 됩니다. */
  const account = {
    render() { return `<div class="wrap page"><div class="page-narrow"><div class="panel" id="ac-box"><h1>확인하는 중…</h1></div></div></div>`; },
    async mount(root) {
      const box = root.querySelector("#ac-box"), a = OnOff.mailAction || {}; OnOff.mailAction = null;
      const show = (title, html) => { box.innerHTML = `<h1>${title}</h1>${html}`; };
      const btn = (to, label) => `<div><button class="btn" type="button" data-action="go" data-to="${to}">${label}</button></div>`;
      const bad = (r, retry) => (r.error === "network" ? show("연결하지 못했습니다", `<p>인터넷 연결을 확인한 뒤 메일의 링크를 다시 눌러 주세요.</p>`) : show("쓸 수 없는 링크입니다", `<p>이미 사용했거나 기간이 지난 링크입니다.</p>${retry}`));
      if (a.mode === "verifyEmail" && a.code) {
        const r = await S.applyVerify(a.code);
        if (!r.ok) return bad(r, `<p>이미 확인을 마치셨다면 그대로 로그인하시면 됩니다.</p>${btn("login", "로그인")}`);
        if (S.user && S.user.needVerify) await S.checkVerified();
        if (J.on() && !S.user) return show("이메일을 인증했습니다", `<p>가입하던 화면으로 돌아가면 다음 단계로 넘어갑니다.</p><div class="link-row"><span>이미 가입을 마치셨나요?</span><button type="button" data-action="go" data-to="login">로그인</button></div>`);
        return show("이메일을 확인했습니다", `<p>가입이 끝났어요. 이제 게임을 시작할 수 있습니다.</p>${S.user && !S.user.needVerify ? btn("games", "게임 둘러보기") : btn("login", "로그인")}`);
      }
      if (a.mode !== "resetPassword" || !a.code) return show("쓸 수 없는 링크입니다", btn("login", "로그인"));
      const c = await S.checkResetCode(a.code);
      if (!c.ok) return bad(c, btn("reset", "메일 다시 받기"));
      show("비밀번호 새로 정하기", `<p>${esc(c.email)} 계정의 새 비밀번호를 적어 주세요.</p><form id="ac-form" novalidate style="display:grid;gap:20px">
        <input type="hidden" autocomplete="username" value="${esc(c.email)}">
        ${field({ id: "ac-pw", name: "password", label: "새 비밀번호", type: "password", auto: "new-password", required: true, hint: "8자 이상, 영문 소문자와 숫자를 함께 넣어 주세요." })}
        ${field({ id: "ac-pw2", name: "password2", label: "새 비밀번호 확인", type: "password", auto: "new-password", required: true })}
        <button class="btn block" type="submit">비밀번호 바꾸기</button></form>`);
      const f = box.querySelector("#ac-form");
      f.addEventListener("submit", async (e) => {
        e.preventDefault(); const pw = val(f, "password"), p2 = val(f, "password2"), b = f.querySelector('[type="submit"]'); if (b.disabled) return;
        const e1 = V.password(pw), e2 = p2 === pw ? "" : "비밀번호가 서로 다릅니다."; setError(f, "ac-pw", e1); setError(f, "ac-pw2", e2);
        if (e1 || e2) { f.querySelector(e1 ? "#ac-pw" : "#ac-pw2").focus(); return; }
        b.disabled = true; const r = await S.confirmReset(a.code, c.email, pw); b.disabled = false;
        if (r.error === "join-more") return show("이메일을 인증했습니다", `<p>아직 가입을 마치지 않은 계정입니다. 이어서 아이디와 비밀번호를 정해 주세요.</p>${btn("signup", "가입 계속하기")}`);
        if (!r.ok) { if (r.error === "bad-link") return bad(r, btn("reset", "메일 다시 받기")); setError(f, "ac-pw", r.error === "weak" ? "비밀번호가 너무 단순합니다. 다른 비밀번호를 적어 주세요." : "바꾸지 못했습니다. 잠시 뒤에 다시 시도해 주세요."); return; }
        const u = S.user; OnOff.App.refreshHeader();
        show("비밀번호를 바꿨습니다", `${u.loginId ? `<p>회원님의 아이디는 <b>${esc(u.loginId)}</b>입니다.</p>` : ""}<p>새 비밀번호로 로그인했습니다. 다른 기기에서는 로그아웃됩니다.</p>${btn("games", "게임 둘러보기")}`);
      });
    }
  };

  /* ---------- 마이페이지 ---------- */
  const mypage = {
    render() {
      const u = S.user, jm = J.isMember(u);   // 새 가입 회원(기본정보를 따로 받은 분)
      const gname = (OnOff.GENDERS.find((g) => g.id === u.gender) || {}).label || "입력 안 함";
      const goals = u.goals.map((id) => (OnOff.GOALS.find((g) => g.id === id) || {}).label).filter(Boolean);
      const pfDate = RC.profileDate(u), pfOld = RC.stale("profile", u);   // 성별·이용 목표: 동의한 날, 아직 답하지 않은 예전 회원인지
      const rows = GAMES.filter((g) => g.status !== "soon").map((g) => {
        const sv = S.getSave(g.id);
        return `<div class="game-row"><img src="${g.cover}" alt="" width="96" height="64"><div><h3>${esc(g.title)}</h3>
          <p>${sv ? `${esc(sv.label)}${sv.percent != null ? " · " + sv.percent + "%" : ""} · 마지막 기록 ${esc(sv.updatedAt)}` : "아직 시작하지 않았습니다."}</p>
          ${sv && sv.example ? '<span class="tag example">예시 데이터</span>' : ""}${sv && sv.test ? '<span class="tag example">연결 시험 기록</span>' : ""}</div>
          ${OnOff.Device.canPlay(g) ? `<button class="btn sm ${sv ? "" : "ghost"}" type="button" data-action="open-game" data-id="${g.id}">${sv ? "이어하기" : "게임 시작"}</button>` : `<button class="btn ghost sm" type="button" disabled aria-disabled="true">PC에서 이용</button>`}</div>`;
      }).join("");
      return `<div class="wrap page"><div class="account-grid">
        <nav class="side" aria-label="마이페이지 메뉴">
          <a href="#mypage" data-action="scroll" data-target="sec-account">계정 정보</a>
          <a href="#mypage" data-action="scroll" data-target="sec-goals">${jm ? "맞춤 추천" : U.active() ? "성별·이용 목표" : "이용 목표"}</a>
          <a href="#mypage" data-action="scroll" data-target="sec-games">이용 중인 게임</a>
          <a href="#mypage" data-action="scroll" data-target="sec-records">내 플레이 기록</a>
          <a href="#mypage" data-action="scroll" data-target="sec-consent">동의 관리</a>
          <a href="#mypage" data-action="scroll" data-target="sec-leave">로그아웃·탈퇴</a>
        </nav>
        <div class="stack">
          <h1 style="font-family:var(--font-display);font-size:var(--fs-2xl)">마이페이지</h1>
          ${u.demo ? '<div class="note"><strong>체험 계정</strong> 화면 구성을 보여 주기 위한 예시 데이터입니다. 실제 이용 기록이 아닙니다. 게임은 일부만 체험할 수 있어요(인내의 미로 1~3단계, 마율 호흡 정원, 아우텔리아 프롤로그). 가입하면 모두 이용할 수 있어요.</div>' : ""}
          ${u.admin ? '<div class="note"><strong>관리자 계정</strong> 전체 데이터는 상단 메뉴의 <a href="#admin">관리자 대시보드</a>에서 볼 수 있어요. 아우텔리아에서는 시작 화면의 ‘장면 이동’과 F2(개발 창)를 쓸 수 있어요.</div>' : ""}

          <section class="panel" id="sec-account" aria-labelledby="h-account"><h2 id="h-account">계정 정보</h2>
${U.active() ? `            <dl class="kv">${u.loginId ? `<dt>아이디</dt><dd>${esc(u.loginId)}</dd>` : ""}<dt>이메일</dt><dd>${esc(u.email)}${u.loginId && u.emailVerified ? " (확인됨)" : ""}</dd><dt>${jm ? "별명" : "화면에 보이는 이름"}</dt><dd>${esc(u.name)}</dd><dt>가입일</dt><dd>${esc(u.joined)}</dd></dl>
            <form id="profile-form" novalidate style="display:grid;gap:16px">
              ${field({ id: "mp-name", name: "name", label: jm ? "별명 바꾸기" : "화면에 보이는 이름 바꾸기", value: u.name, required: true })}
              <div><button class="btn sm" type="submit">저장</button></div></form>${jm ? J.mypageBox(u) : ""}` : `            <dl class="kv"><dt>이메일</dt><dd>${esc(u.email)}</dd><dt>이름</dt><dd>${esc(u.name)}</dd><dt>성별</dt><dd>${esc(gname)}</dd><dt>가입일</dt><dd>${esc(u.joined)}</dd></dl>
            <form id="profile-form" novalidate style="display:grid;gap:16px"><h3>기본정보 수정</h3>
              ${field({ id: "mp-name", name: "name", label: "이름", value: u.name, auto: "name", required: true })}
              <div class="field"><span class="legend">성별</span>${checks("gender", OnOff.GENDERS, [u.gender], "radio", true)}</div>
              <div><button class="btn sm" type="submit">저장</button></div></form>`}
          </section>

          ${U.active() ? `<section class="panel" id="sec-goals" aria-labelledby="h-goals"><h2 id="h-goals">${jm ? "맞춤 추천" : "성별과 이용 목표"} <small>선택</small></h2>
            ${pfOld ? `<div class="note" id="old-info"><strong>예전에 적으신 내용</strong> ${esc(RC.profileText(u).join(" / "))}<br>동의 내용이 바뀌어, 답하시기 전까지는 쓰지 않고 보관만 합니다.<div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap">${RC.needs(u).includes("profile") ? `<button class="btn sm" type="button" id="old-ask">답하기</button>` : ""}<button class="btn ghost sm" type="button" id="old-clear">지우기</button></div></div>` : `<form id="more-form" novalidate style="display:grid;gap:16px">
              ${pfDate ? `<p style="color:var(--ink-2);font-size:var(--fs-sm)">${esc(pfDate)}에 동의하셨습니다. ${RC.SOON}</p>` : `<label class="choice"><input type="checkbox" id="mp-profile" aria-controls="mp-more"><span><b>[선택]</b> ${jm ? J.GOAL_SIGN : PF.sign}</span></label>`}
              ${jm ? `<details class="consent-more"><summary>동의 내용 보기</summary><div class="agree-body">${J.suggestText()}</div></details>` : profileDetail()}
              <div id="mp-more" class="more-box" ${pfDate ? "" : "hidden"}>${jm ? J.goalFields("mp-free", u) : profileFields("mp-free", u)}<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" type="submit">저장</button>${pfDate ? `<button class="btn ghost sm" type="button" id="more-off">동의 철회하고 지우기</button>` : ""}</div></div></form>`}
          </section>` : `<section class="panel" id="sec-goals" aria-labelledby="h-goals"><h2 id="h-goals">서비스 이용 목표</h2>
            <p style="color:var(--ink-2);font-size:var(--fs-sm)">이 목표는 개별 게임이 아니라 온앤오프 전체에 적용됩니다.${goals.length ? " 현재: " + esc(goals.join(", ")) : " 현재 선택한 목표가 없습니다."}</p>
            <form id="goal-form" style="display:grid;gap:16px">${checks("goals", OnOff.GOALS, u.goals, "checkbox", true)}
              ${field({ id: "mp-free", name: "goalsFree", label: "직접 적기", area: true, value: u.goalsFree })}
              <div><button class="btn sm" type="submit">저장</button></div></form>
          </section>`}

          <section class="panel" id="sec-games" aria-labelledby="h-games"><h2 id="h-games">이용 중인 게임</h2><p class="note">모험을 시작하지 않고도 나만의 공간에서 현실 활동과 갤러리 기록을 관리할 수 있습니다.</p>${u.demo ? `<p class="note">나만의 공간은 가입한 계정에서 이용할 수 있어요.</p>` : `<a class="btn" href="#space-autelia">나만의 공간 열기</a>`}<div>${rows}</div>
            <p style="color:var(--ink-2);font-size:var(--fs-xs)">게임별 진행 기록은 서로 독립적으로 저장됩니다.</p></section>

          <section class="panel" id="sec-records" aria-labelledby="h-records"><h2 id="h-records">내 플레이 기록 내려받기</h2>
            <p style="font-size:var(--fs-sm);color:var(--ink-2)">게임을 하면 단계마다 소요 시간·속도 같은 행동 기록이 남습니다. 여기서 내려받는 파일은 이 화면을 열어 둔 동안의 기록이며, 새로고침하면 사라지니 필요하면 먼저 내려받아 주세요. ${(u.consents || {}).research && !u.demo ? "연구 활용에 동의하셔서 같은 행동 기록(글 내용 제외)이 서버에도 저장됩니다." : "연구 활용에 동의하지 않았거나 체험 계정이라 서버에는 저장되지 않습니다."}</p>
            ${GAMES.filter((g) => g.status !== "soon").map((g) => { const n = S.getRecords(g.id).length; return `<div class="game-row" style="grid-template-columns:1fr auto"><div><h3>${esc(g.title)}</h3><p>${n ? n + "건의 기록이 있습니다." : "아직 기록이 없습니다."}</p></div><button class="btn sm ${n ? "" : "ghost"}" type="button" data-action="export-records" data-id="${g.id}" ${n && !u.demo ? "" : "disabled"}>${u.demo ? "가입 후 이용" : "CSV 내려받기"}</button></div>`; }).join("")}
          </section>

          <section class="panel" id="sec-consent" aria-labelledby="h-consent"><h2 id="h-consent">개인정보 및 이용 동의</h2>${RC.mypageBox()}
            <dl class="kv"><dt>이용약관</dt><dd>동의함 (${esc((u.consents || {}).terms || "-")})</dd>${jm ? `<dt>개인정보 수집·이용(이름·생년월일·성별)</dt><dd>${u.consents.basic ? `동의함 (${esc(u.consents.basic)})` : "철회함"}</dd>` : ""}${U.active() ? `<dt>가입에 꼭 필요한 정보</dt><dd>동의 없이 처리(계약 이행). 안내한 날: ${esc((u.consents || {}).privacy || "-")}</dd>` : `<dt>개인정보 수집·이용</dt><dd>동의함 (${esc((u.consents || {}).privacy || "-")})</dd>`}<dt>민감정보 처리</dt><dd>${(u.consents || {}).sensitive ? `동의함 (${esc(u.consents.sensitive)})${RC.stale("sensitive") ? ". 바뀐 내용에는 아직 답하지 않음" : ""}` : "동의하지 않음"}</dd><dt>연구 목적 활용</dt><dd>${(u.consents || {}).research ? `동의함 (${esc(u.consents.research)})${RC.stale("research") ? ". 바뀐 내용에는 아직 답하지 않음" : U.active() ? "" : ". 연구 범위가 정해지면 안내합니다."}` : "동의하지 않음"}</dd>${U.active() ? `<dt>${jm ? "맞춤 추천" : "성별·이용 목표"}</dt><dd>${pfDate ? `동의함 (${esc(pfDate)})` : pfOld ? "바뀐 내용에는 아직 답하지 않음" : "동의하지 않음"}</dd>` : ""}</dl>
            ${sensitiveDetail()}${U.active() ? researchDetail() : ""}
            <h3 style="margin-top:6px">게임 이용 안내와 연구 수집 정보</h3>
            <div class="note"><strong>알아 두세요.</strong> 게임은 의료·상담을 대신하지 않습니다. 하다가 마음이 불편해지면 언제든 멈추셔도 되고, 마음이 많이 힘들 때는 가까운 전문 상담기관이나 의료기관의 도움을 받아 보세요. 게임에서 입력하거나 응답한 내용은 가입 때 연구 활용에 동의하신 경우에 한해 심리학 연구 자료로 활용될 수 있습니다.</div>
            ${GAMES.filter((g) => g.status !== "soon" && RESEARCH_ITEMS[g.id]).map((g) => `<details class="consent-more"><summary>${esc(g.title)} — 연구 자료로 수집되는 정보</summary>${researchPage(g)}</details>`).join("")}
            ${u.demo ? `<p class="note">체험 계정은 동의 내용을 바꿀 수 없어요. 가입하면 동의를 관리할 수 있어요.</p>` : ""}<div class="consent-act" ${u.demo ? "hidden" : ""}>${(u.consents || {}).research
              ? `<button class="btn ghost sm" type="button" id="research-off">연구 활용 동의 철회</button><p class="hint" style="font-size:var(--fs-xs);color:var(--ink-2);margin-top:6px">${U.active() ? "철회하면 모아 둔 게임 행동 기록을 지우고 새로 모으지 않습니다. 이미 분석을 마친 통계 결과에서는 제외하기 어려울 수 있습니다. 서비스 이용에는 제한이 없습니다." : "철회하면 그 뒤로 수집되는 정보는 연구에 쓰지 않고, 걱정 풍선에 적은 글도 기록하지 않습니다. 이미 분석·발표된 결과에서는 제외하기 어려울 수 있습니다. 서비스 이용에는 제한이 없습니다."}</p>`
              : `<button class="btn ghost sm" type="button" id="research-on">연구 활용에 다시 동의하기</button>`}</div>
            <div class="consent-act" ${u.demo ? "hidden" : ""}>${(u.consents || {}).sensitive
              ? `<button class="btn ghost sm" type="button" id="sensitive-off">민감정보 처리 동의 철회</button><p class="hint" style="font-size:var(--fs-xs);color:var(--ink-2);margin-top:6px">${U.active() ? "철회하면 서버에 있던 마음 점검 점수, 활동 평점·소감·메모와 연구용으로 모은 평점·이야기 속 선택을 지우고," : "철회하면 서버에 있던 마음 점검 점수와 활동 소감·메모를 지우고,"} 그 뒤로는 서버에 기록하거나 연구에 쓰지 않습니다. 게임에서 직접 적은 기기에는 그대로 남습니다. 서비스 이용에는 제한이 없습니다.</p>`
              : `<button class="btn ghost sm" type="button" id="sensitive-on">민감정보 처리에 동의하기</button><p class="hint" style="font-size:var(--fs-xs);color:var(--ink-2);margin-top:6px">지금은 마음 점검 점수와 활동 소감·메모가 적은 기기에만 저장됩니다. 동의하면 이 기기에 이미 적어 둔 것도 다음에 아우텔리아를 할 때 내 계정(서버)에 저장되어, 다른 기기에서도 볼 수 있습니다.</p>`}</div>
            ${U.mypageBox()}
          </section>

          ${OnOff.Sync ? OnOff.Sync.box() : ""}

          <section class="panel" id="sec-leave" aria-labelledby="h-leave"><h2 id="h-leave">로그아웃 · 계정 탈퇴</h2>
            <p style="font-size:var(--fs-sm);color:var(--ink-2)">로그아웃하면 내 계정(서버)에 저장된 미니게임 기록을 이 기기에서 지웁니다. 다시 로그인하면 돌아옵니다. 아직 저장되지 않은 기록은 잃지 않도록 남겨 두었다가 다음에 로그인할 때 저장합니다.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" type="button" data-action="logout">로그아웃</button><button class="btn danger" type="button" id="leave-btn" aria-expanded="false" aria-controls="leave-info">계정 탈퇴</button></div>
            <div id="leave-info" hidden class="note">
              <p><strong>탈퇴하면 되돌릴 수 없습니다.</strong> 계정과 함께 서버에 저장된 프로필, 게임 진행, 미니게임 기록, 게임 행동 기록, 동의 기록, 그리고 이 기기에 남은 게임 기록이 모두 삭제됩니다.${U.active() ? " 게임 개선용 이용 기록은 이 기기에서 남긴 것을 함께 지우고, 다른 기기에서 남긴 것은 최대 " + U.MAX_DAYS + "일 안에 지워집니다." : ""} 이미 분석·발표된 연구 결과에서는 제외하기 어려울 수 있습니다.</p>
              <label class="choice" style="margin-top:10px"><input type="checkbox" id="leave-ok"><span>위 내용을 확인했고, 계정과 기록을 모두 삭제합니다.</span></label>
              ${!U.active() || u.demo || !CLOUD() ? "" : `<div style="margin-top:12px">${field({ id: "leave-pw", name: "leavePw", label: "비밀번호 확인", type: "password", auto: "current-password", required: true })}</div>`}
              <div style="margin-top:10px"><button class="btn danger" type="button" id="leave-go" disabled>계정과 기록 영구 삭제</button></div>
            </div>
          </section>
        </div></div></div>`;
    },
    mount(root) {
      const pf = root.querySelector("#profile-form"), gf = root.querySelector("#goal-form"), oc = root.querySelector("#old-clear"), mf = root.querySelector("#more-form");
      pf.addEventListener("submit", (e) => {
        e.preventDefault();
        const nm = val(pf, "name").trim(), err = !nm ? "이름을 입력해 주세요." : nm.length > 40 ? "40자까지 쓸 수 있습니다." : ""; setError(pf, "mp-name", err);
        if (err) { pf.querySelector("#mp-name").focus(); return; }
        S.updateUser(gf ? { name: nm, gender: vals(pf, "gender")[0] || S.user.gender || "" } : { name: nm });
        toast(CLOUD() && !S.user.demo ? "저장했습니다." : "저장했습니다. (시제품: 이 탭에서만 유지됩니다)"); OnOff.App.render();
      });
      // 성별·이용 목표(시행일부터): 동의와 내용을 함께 저장하거나 함께 지움
      const setInfo = async (btn, info, on) => { btn.disabled = true; const r = await S.setProfileInfo(info, on); if (!r.ok) { btn.disabled = false; toast("저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); return; } const what = J.isMember(S.user) ? "이용 목표를" : "성별과 이용 목표를"; toast(what + (r.granted ? " 저장했습니다." : " 지웠습니다.")); OnOff.App.render(); };
      if (oc) oc.addEventListener("click", () => setInfo(oc, null, false));
      const oa = root.querySelector("#old-ask"); if (oa) oa.addEventListener("click", RC.open);
      if (mf) {
        const on = mf.querySelector("#mp-profile"), off = mf.querySelector("#more-off"), box = mf.querySelector("#mp-more");
        if (on) on.addEventListener("change", () => { box.hidden = !on.checked; });
        if (off) off.addEventListener("click", () => setInfo(off, null, false));
        mf.addEventListener("submit", (e) => { e.preventDefault(); if (on && !on.checked) return; const info = profileInput(mf);
          if (!RC.filled(info) && on) { toast("적거나 고른 내용이 없습니다."); return; } setInfo(mf.querySelector('[type="submit"]'), info, true); });
      }
      if (gf) gf.addEventListener("submit", (e) => {
        e.preventDefault();
        S.updateUser({ goals: vals(gf, "goals"), goalsFree: val(gf, "goalsFree").trim() });
        toast("이용 목표를 저장했습니다."); OnOff.App.render();
      });
      root.querySelectorAll("[data-kept]").forEach((b) => b.addEventListener("click", async () => { b.disabled = true; const ok = await OnOff.Sync.restore(b.dataset.kept); toast(ok ? "보관한 기록으로 되돌렸습니다. 게임을 열면 이어서 할 수 있습니다." : "되돌리지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요."); OnOff.App.render(); }));
      const lb = root.querySelector("#leave-btn"), li = root.querySelector("#leave-info");
      lb.addEventListener("click", () => { li.hidden = !li.hidden; lb.setAttribute("aria-expanded", String(!li.hidden)); });
      // 계정 탈퇴: 확인 체크 후에만 삭제 버튼이 켜짐
      const lok = root.querySelector("#leave-ok"), lgo = root.querySelector("#leave-go");
      lok.addEventListener("change", () => { lgo.disabled = !lok.checked; });
      lgo.addEventListener("click", async () => {
        const pwEl = root.querySelector("#leave-pw");
        if (pwEl) { setError(root, "leave-pw", pwEl.value ? "" : "비밀번호를 입력해 주세요."); if (!pwEl.value) { pwEl.focus(); return; } }
        lgo.disabled = true; lgo.textContent = "삭제하는 중…";
        const r = await S.deleteAccount(pwEl ? pwEl.value : undefined);
        if (r.ok) { toast("계정과 기록을 모두 삭제했습니다."); go("home"); return; }
        lgo.disabled = false; lgo.textContent = "계정과 기록 영구 삭제";
        if (pwEl && r.error === "mismatch") { setError(root, "leave-pw", "비밀번호가 맞지 않습니다."); pwEl.focus(); return; }
        toast(r.error === "too-many" ? "시도가 너무 많습니다. 잠시 뒤에 다시 시도해 주세요." : r.error === "recent-login" ? "보안을 위해 다시 로그인한 뒤 탈퇴해 주세요." : "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        if (r.error === "recent-login") { S.logout(); S.pending = "mypage"; go("login"); }
      });
      // 연구 활용 동의 철회 / 다시 동의
      const roff = root.querySelector("#research-off"), ron = root.querySelector("#research-on");
      const setResearch = async (on, btn) => { btn.disabled = true; const r = await S.setResearchConsent(on); if (r.ok) { toast(on ? "연구 활용에 동의했습니다." : r.eraseFailed ? "동의를 철회했습니다. 남은 기록은 다음에 접속할 때 마저 지웁니다." : r.erased ? "동의를 철회하고 모아 둔 게임 행동 기록을 지웠습니다." : "연구 활용 동의를 철회했습니다."); OnOff.App.render(); } else { btn.disabled = false; toast("저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); } };
      if (roff) roff.addEventListener("click", () => setResearch(false, roff));
      if (ron) ron.addEventListener("click", () => setResearch(true, ron));
      // 민감정보 처리 동의 철회 / 동의
      const soff = root.querySelector("#sensitive-off"), son = root.querySelector("#sensitive-on");
      const setSensitive = async (on, btn) => { btn.disabled = true; const r = await S.setConsent("sensitive", on); if (r.ok) { toast(on ? "민감정보 처리에 동의했습니다." : r.eraseFailed ? (U.active() ? "동의를 철회했습니다. 남은 서버 기록은 다음에 접속하거나 게임을 할 때 마저 지웁니다." : "동의를 철회했습니다. 서버 기록은 다음에 게임을 할 때 지웁니다.") : "동의를 철회하고 서버에 있던 마음 기록을 지웠습니다."); OnOff.App.render(); } else { btn.disabled = false; toast("저장하지 못했습니다. 잠시 후 다시 시도해 주세요."); } };
      if (soff) soff.addEventListener("click", () => setSensitive(false, soff));
      if (son) son.addEventListener("click", () => setSensitive(true, son));
      U.mypageMount(root); RC.mypageMount(root); J.mypageMount(root);
    }
  };

  /* ---------- 게임별 연구 수집 정보 안내 (시작 전 안내 2쪽) ----------
     게임에서 실제로 저장되는 항목만 적습니다. 항목을 추가·삭제하면 이 목록도 함께 고칩니다. [확정 필요] 표시는 연구윤리(IRB) 검토로 정합니다. */
  const RESEARCH_ITEMS = {
    autelia: [
      ["캐릭터 설정", "이름(별명), 성별, 머리·조끼·바지 색"],
      ["진행 기록", "레벨, 직업, 진행한 장면, 스토리 중 고른 선택, 쓰러졌을 때 고른 자기 수용 문장과 시각"],
      ["현실 미션 기록", "미션 이름·영역(긍정정서·몰입·관계·의미·성취), 완료·건너뜀 여부(직접 보고), 쉼 미션 사용, 받은 점수, 기록 시각"],
      ["마음 능력치·피로도", "현실 미션으로 쌓이는 5개 영역 점수와 변화, 피로도 상태"],
      ["스트레스·웰빙 설문(‘나의 마음 점검’)", "스트레스(PSS)와 웰빙(K-PERMA) 척도의 문항별 응답, 점수, 응답한 날짜와 시각. 하고 싶을 때만 합니다."],
      ["한 줄 메모(선택)", "점검할 때 직접 적은 메모. 적지 않아도 되며, 적으면 위 설문 기록과 함께 연구 자료가 될 수 있습니다."],
      ["플레이 사건 기록(서버 저장)", "레벨업·직업 변경 시점, 퀘스트 수락·완료, 대화에서 고른 선택, 쓰러짐, 지역 이동, 피로도 변화, 일상 미션 상태와 평점(숫자), 프롤로그 장면 진행. 대화에서 고른 선택과 평점은 민감정보 처리에도 동의한 계정만 보냅니다. 메모·기분 글 같은 글 내용은 보내지 않습니다."]
    ],
    maul: [
      ["걱정 글(자유 서술)", "‘걱정 풍선’에 직접 적은 글 전문(최대 35자씩), 적은 시각. 이름·연락처 같은 개인정보는 적지 않도록 안내합니다. 적지 않아도 게임을 할 수 있습니다."],
      ["행동 기록", "탭별(걱정 풍선·호흡·물결) 머문 시간, 첫 반응까지 걸린 시간, 풍선을 터뜨린 수와 반응 시간, 호흡 횟수·중단 여부, 물결을 만진 횟수, 화면 크기·입력 방식(터치/마우스), 소리 설정"],
      ["호흡 회기 기록(서버 저장)", "호흡을 시작해서 멈출 때까지의 시간, 완료한 호흡 수, 고른 호흡법, 끝까지 했는지·도중에 멈췄는지, 배경음 사용"]
    ],
    maze: [
      ["행동 기록(서버 저장)", "시도마다: 단계, 걸린 시간, 시작 전 망설인 시간, 벽·장애물에 닿은 원인, 이동 속도와 안전 속도를 넘긴 시간의 비율, 숨 원에 머문 시간과 그 안에서 움직인 시간, 실패 뒤 다시 도전하기까지 걸린 시간, 성공·실패 여부, 사용한 기회 수, 입력 방식(터치/마우스)·화면 크기"]
    ]
  };
  // 모든 게임 공통: 게임을 연 시각(시간대·요일), 머문 시간(실제로 화면을 본 시간), 사용 기기 종류
  const researchPage = (g) => {
    const items = RESEARCH_ITEMS[g.id]; if (!items) return "";
    return `<div class="note"><strong>연구 자료로 수집되는 정보</strong> 아래 정보는 가입할 때 연구 활용에 동의하신 경우에 한해 심리학 연구 자료로 활용될 수 있습니다.</div>
      <dl class="kv">${items.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      <ul class="checklist">
        <li>연구 활용은 <b>${RESEARCH_REQUIRED ? "필수" : "선택"}</b>입니다. ${RESEARCH_REQUIRED ? "" : "동의하지 않아도 게임을 그대로 이용할 수 있습니다."}</li>
        ${g.id === "autelia" ? "<li>‘나의 마음 점검’ 결과는 내가 변화를 보기 위한 기록이며, 진단이 아니고 게임 진행에 영향을 주지 않습니다.</li>" : "<li>이 기록은 점수나 진단이 아니며, 게임 진행에 영향을 주지 않습니다.</li>"}
        <li>언제든 동의를 철회할 수 있고, ${U.active() ? "철회하면 모아 둔 게임 행동 기록을 지우고 새로 모으지 않습니다" : "철회한 뒤 수집되는 정보는 연구에 쓰지 않습니다"}.</li>
        <li>모든 게임 공통으로 게임을 연 시각(시간대·요일), 머문 시간(실제로 화면을 본 시간), 사용 기기 종류(PC·터치)를 기록합니다.</li>
        <li>'서버 저장'이라고 적힌 행동 기록은 연구 활용에 동의한 가입 계정에 한해 서버(서울)에 저장됩니다. 동의하지 않았거나 체험 계정이면 서버에 남기지 않습니다. 글 내용(걱정 글·메모)은 서버 행동 기록에 넣지 않습니다.</li>
        <li>연구 자료는 이름·이메일을 지운 가명정보로만 쓰고 탈퇴 또는 동의 철회 시까지 보관합니다. ${g.id === "autelia" ? "마음 점검 점수·메모와 활동 소감·메모는 민감정보 처리에 동의하면 내 계정(서버)에 저장되고, 동의하지 않으면 적은 기기에만 저장됩니다. 설문의 문항별 응답은 동의와 상관없이 적은 기기에만 저장됩니다." : "그 밖의 응답·메모·글은 이 기기(브라우저 화면)에만 저장되며, 마이페이지에서 CSV로 내려받을 수 있습니다."}</li>
      </ul>`;
  };

  /* ---------- 게임 설명 (카드를 누르면 열림: 설명 + 시작 버튼) ---------- */
  const intro = {
    render(ctx) {
      const g = GAMES.find((x) => x.id === ctx.param);
      if (!g || g.status === "soon") return notfound.render();
      const save = S.user ? S.getSave(g.id) : null, research = researchPage(g), playable = OnOff.Device.canPlay(g);
      const acked = !!(S.user && (S.hasAck(g.id) || (save && !save.example)));   // 이 게임의 안내를 이미 확인한 사람에게는 다시 묻지 않습니다
      if (acked) {   // 이미 안내를 확인한 사람: 설명·동의 전문 없이 플레이 버튼만 보여 줍니다(전문은 마이페이지 › 동의 관리)
        return `<div class="wrap page"><div class="intro">
        <div class="art"><img src="${g.cover}" alt="${esc(g.coverAlt || (g.title + " 대표 이미지"))}" width="1000" height="720"></div>
        <div class="panel"><div>
          <h1>${esc(g.title)}</h1>
          <p style="color:var(--ink-2);font-size:var(--fs-sm)">${esc(g.summary || "")}</p>
          ${playable ? (OnOff.Device.partial(g) ? `<div class="note"><strong>휴대폰은 프롤로그까지.</strong> ${esc(OnOff.MOBILE_PRO_NOTE)}</div>` : "") : `<div class="note"><strong>PC 전용 게임입니다.</strong> ${esc(OnOff.PC_ONLY_NOTE)}</div>`}
          <div class="form-actions"><button class="btn ghost" type="button" data-action="go" data-to="games">뒤로</button><button class="btn" type="button" id="intro-go" ${playable ? "" : "disabled aria-disabled=\"true\" data-blocked=\"1\""}>게임 플레이하기</button></div>
          <p style="color:var(--ink-2);font-size:var(--fs-xs)">안내·동의 내용은 <a href="#mypage" id="to-consent">마이페이지 › 동의 관리</a>에서 다시 볼 수 있습니다.</p>
        </div></div></div></div>`;
      }
      return `<div class="wrap page"><div class="intro">
        <div class="art"><img src="${g.cover}" alt="${esc(g.coverAlt || (g.title + " 대표 이미지"))}" width="1000" height="720"></div>
        <div class="panel">
          <div>
          <h1>${esc(g.title)}</h1>
          <p class="lead" style="max-width:none">${esc(g.summary || "")}</p>
          ${factTags(g)}
          <div><h3>이런 분께 추천해요</h3>${whoList(g.intro.who)}</div>
          <div><h3>이런 경험을 드려요</h3><p style="color:var(--ink-2);font-size:var(--fs-sm)">${esc(g.intro.purpose)}.</p></div>
          <div><h3>게임 구성</h3><ul class="checklist">${g.intro.parts.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><p style="color:var(--ink-2);font-size:var(--fs-xs);margin-top:8px">${esc(g.intro.partsNote)}</p></div>
          <div class="note"><strong>알아 두세요.</strong> 이 게임은 의료·상담을 대신하지 않습니다. 하다가 마음이 불편해지면 언제든 멈추셔도 됩니다. 마음이 많이 힘들 때는 가까운 전문 상담기관이나 의료기관의 도움을 받아 보세요. 이 게임에서 입력하거나 응답한 내용은 가입 때 연구 활용에 동의하신 경우에 한해 심리학 연구 자료로 활용될 수 있습니다.</div>
          ${playable ? (OnOff.Device.partial(g) ? `<div class="note"><strong>휴대폰은 프롤로그까지.</strong> ${esc(OnOff.MOBILE_PRO_NOTE)}</div>` : "") : `<div class="note"><strong>PC 전용 게임입니다.</strong> ${esc(OnOff.PC_ONLY_NOTE)}</div>`}
          ${research ? `<details class="consent-more"><summary>연구 자료로 수집되는 정보 보기</summary>${research}</details>` : ""}
          <div class="intro-bar">
            <label class="choice"><input type="checkbox" id="intro-ok"><span>${research ? "안내(연구 수집 정보 포함)를 읽었습니다." : "안내를 읽었습니다."}</span></label>
            <div class="form-actions"><button class="btn ghost" type="button" data-action="go" data-to="games">뒤로</button><button class="btn" type="button" id="intro-go" disabled aria-disabled="true" ${playable ? "" : 'data-blocked="1"'}>${esc(g.startLabel || "모험 시작")}</button></div>
          </div>
        </div></div></div></div>`;
    },
    mount(root, ctx) {
      const ok = root.querySelector("#intro-ok"), btn = root.querySelector("#intro-go"), tc = root.querySelector("#to-consent");
      if (tc) tc.addEventListener("click", () => { setTimeout(() => { const t = document.getElementById("sec-consent"); if (t) t.scrollIntoView({ block: "start" }); }, 200); });
      if (!btn) return;
      const blocked = !!btn.dataset.blocked;
      if (ok) ok.addEventListener("change", () => { const off = !ok.checked || blocked; btn.disabled = off; btn.setAttribute("aria-disabled", String(off)); });
      btn.addEventListener("click", () => {
        if (blocked || btn.disabled) return;
        if (ok) { if (!ok.checked) return; S.setAck(ctx.param); }   // 처음 한 번 확인하면 이후에는 묻지 않습니다
        go("play-" + ctx.param);
      });
    }
  };

  /* ---------- 게임 실행 ---------- */
  let disposeBridge = null, fsCleanup = null;
  const play = {
    render(ctx) {
      const g = GAMES.find((x) => x.id === ctx.param);
      if (!g || g.status === "soon") return notfound.render();
      if (!OnOff.Device.canPlay(g)) return `<div class="wrap page"><div class="page-narrow"><div class="panel"><h1>${esc(g.title)}</h1><p>${esc(OnOff.PC_ONLY_NOTE)}</p><div><button class="btn" type="button" data-action="go" data-to="games">게임 둘러보기</button></div></div></div></div>`;
      return `<div class="wrap page">
        <div class="play-bar"><h1>${esc(g.title)}</h1><div class="play-acts"><a class="btn ghost sm nt-play" href="#notice" target="_blank" rel="noopener">공지사항</a><button class="btn ghost sm" type="button" id="fs-btn" style="white-space:nowrap">전체화면</button><button class="btn ghost sm" type="button" data-action="go" data-to="games" style="white-space:nowrap"><span class="hide-sm">플랫폼으로 </span>돌아가기</button></div></div>
        <div class="play-shell" id="play-shell">
          <div class="stage" id="stage" aria-live="polite"></div>
          <button class="fs-exit" type="button" id="fs-exit" aria-label="전체화면 끝내기">✕ 전체화면 끝내기</button>
          ${OnOff.Device.touch() ? `<div class="fs-start" id="fs-start"><p>화면을 가득 채워서 할까요?</p><button class="btn" type="button" id="fs-go">전체화면으로 하기</button><button class="btn ghost sm" type="button" id="fs-no">이대로 하기</button></div>` : ""}
        </div>
        ${DEV_HOST ? `<p class="bridge-log" id="bridge-log" role="status"></p>
        <details class="dev"><summary>개발용: 게임 연결 규격</summary>
          <p style="font-size:var(--fs-sm);color:var(--ink-2);margin:8px 0">게임 파일을 <code>${esc(g.entry)}</code> 에 넣으면 이 영역에 iframe으로 열립니다. 플랫폼과 게임은 아래 메시지로만 대화하며, 이름·이메일 같은 개인정보는 게임에 전달하지 않습니다.</p>
          <pre>${esc(OnOff.Bridge.SPEC)}</pre></details>` : ""}
      </div>`;
    },
    mount(root, ctx) {
      const g = GAMES.find((x) => x.id === ctx.param);
      if (!g || !OnOff.Device.canPlay(g)) return;
      document.body.classList.add("play-full");   // 휴대폰에서는 게임이 화면을 가득 채움(CSS)
      const stage = root.querySelector("#stage"), log = root.querySelector("#bridge-log");
      const open = (override) => {
        if (disposeBridge) { disposeBridge(); disposeBridge = null; }
        OnOff.Bridge.mount(stage, g, { entryOverride: override, onLog: (m) => { if (log) log.textContent = m; }, onExit: () => { toast("플랫폼으로 돌아왔습니다."); go("games"); } })
          .then((d) => { disposeBridge = d; });
      };
      stage.addEventListener("click", (e) => { if (e.target.closest('[data-action="stub-open"]')) open("games/_stub/index.html"); });
      open(null);
      /* 전체화면: 게임 틀(플랫폼 쪽 상자)을 통째로 화면 가득. 브라우저 전체화면을 못 쓰는 기기(아이폰 사파리)는 화면을 덮는 방식으로 대신함.
         휴대폰은 전체화면이 되면 가로로 고정을 시도(안드로이드 크롬). 나갈 때는 ✕ 버튼, Esc, 뒤로 가기.
         12-30 Esc를 창 닫기·메뉴에 쓰는 게임(games.js의 escKey)은 짧은 Esc를 게임이 먼저 받고, 길게 누르면 브라우저가 전체화면을 끝냄. 못 하는 브라우저는 예전처럼 바로 끝남 */
      const shell = root.querySelector("#play-shell"), fsBtn = root.querySelector("#fs-btn"), fsExit = root.querySelector("#fs-exit"), fsStart = root.querySelector("#fs-start");
      const realFs = () => document.fullscreenElement || document.webkitFullscreenElement;
      const focusGame = () => { const f = stage.querySelector("iframe"); if (f) try { f.focus(); } catch (e) { /* 무시 */ } };
      /* Esc를 게임에 넘기기: 크롬·엣지는 Keyboard Lock(전체화면이 된 뒤 맨 바깥 문서에서만), 사파리 26.4·파이어폭스 151부터는 requestFullscreen의 keyboardLock.
         길게 눌러 나가는 길은 두 방식 모두 브라우저가 지키므로 페이지가 막을 수 없음 */
      const kb = g.escKey && navigator.keyboard && navigator.keyboard.lock ? navigator.keyboard : null; let escLock = false, escOpt = false;   // escOpt: 이 브라우저가 keyboardLock 선택 항목을 읽어 감
      const fsOpt = () => (g.escKey ? { navigationUI: "hide", get keyboardLock() { escOpt = true; return "browser"; } } : { navigationUI: "hide" });
      const hint = () => { if (fsExit) fsExit.textContent = "✕ 전체화면 끝내기" + (realFs() && (escLock || escOpt) ? " (Esc 길게)" : ""); };
      const lockEsc = (on) => {
        if (kb && on !== escLock) { escLock = on; try { if (on) kb.lock(["Escape"]).catch(() => { escLock = false; hint(); }); else kb.unlock(); } catch (e) { escLock = false; } }
        hint();
      };
      const sync = () => { const on = !!realFs() || document.body.classList.contains("fs-fake"); document.body.classList.toggle("fs-on", on); if (fsBtn) fsBtn.textContent = on ? "전체화면 끝내기" : "전체화면"; lockEsc(!!realFs()); };
      const enter = () => {
        if (fsStart) fsStart.remove();
        const req = shell.requestFullscreen || shell.webkitRequestFullscreen;
        const fake = () => { document.body.classList.add("fs-fake"); sync(); window.scrollTo(0, 0); focusGame();
        };
        if (!req) return fake();
        try {
          let p = req.call(shell, fsOpt());
          if (escOpt && p && p.catch) p = p.catch((e) => { if (e && (e.name === "TypeError" || e.name === "NotSupportedError")) { escOpt = false; return req.call(shell, { navigationUI: "hide" }); } throw e; });   // 값을 받아 주지 않는 브라우저는 예전 방식으로
          const after = () => { sync(); focusGame(); if (OnOff.Device.touch() && screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); };
          let done = false; const ok = () => { if (done) return; done = true; after(); }, no = () => { if (done) return; done = true; fake(); };
          if (p && p.then) p.then(ok).catch(no); else setTimeout(() => (realFs() ? ok() : no()), 300);
          setTimeout(() => { if (!done) (realFs() ? ok() : no()); }, 900);   // 응답이 없는 브라우저도 있어 잠시 뒤 결과로 판단
        } catch (e) { fake(); }
      };
      const exit = () => { document.body.classList.remove("fs-fake"); if (realFs()) { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* 무시 */ } (document.exitFullscreen || document.webkitExitFullscreen).call(document); } sync(); };
      const onEsc = (e) => { if (e.key !== "Escape") return; if (document.body.classList.contains("fs-fake")) exit(); else if (realFs() && (escLock || escOpt)) { e.preventDefault(); focusGame(); } };   // 초점이 바깥에 있었으면 다음 Esc부터 게임이 받게
      document.addEventListener("fullscreenchange", sync); document.addEventListener("webkitfullscreenchange", sync); document.addEventListener("keydown", onEsc);
      fsCleanup = () => { document.removeEventListener("fullscreenchange", sync); document.removeEventListener("webkitfullscreenchange", sync); document.removeEventListener("keydown", onEsc); exit(); lockEsc(false); document.body.classList.remove("fs-on"); };
      if (fsExit) fsExit.addEventListener("click", exit);
      /* 12-01 아이폰 사파리: 웹페이지 전체화면이 막혀 있어(애플 정책) 버튼으로는 주소창이 안 사라짐 →
         '홈 화면에 추가'로 앱처럼 여는 방법을 그림과 단계로 안내. 홈 화면 앱으로 열었으면 안내 없이 바로 화면을 채움 */
      const standalone = navigator.standalone === true || !!(window.matchMedia && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches);
      const noRealFs = !(shell.requestFullscreen || shell.webkitRequestFullscreen);
      const ios = /iPhone|iPod|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const fillOnly = () => { document.body.classList.add("fs-fake"); sync(); window.scrollTo(0, 0); focusGame(); };
      const NEVER = "onoff.homeGuide.off", never = () => { try { return localStorage.getItem(NEVER) === "1"; } catch (e) { return false; } };
      const shareIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
      const showGuide = () => {
        let g = shell.querySelector("#fs-start"); if (!g) { g = document.createElement("div"); g.className = "fs-start"; g.id = "fs-start"; shell.append(g); }
        g.classList.add("fs-guide");
        g.innerHTML = `<div class="fs-gbox"><b class="fs-gt">${ios ? "아이폰은 '홈 화면에 추가'로 열어야 화면이 꽉 차요" : "'홈 화면에 추가'로 열면 화면이 꽉 차요"}</b>
          <p class="fs-gs">${ios ? "사파리는 웹페이지의 전체화면 기능을 막아 두었어요." : "이 브라우저는 웹페이지 전체화면을 지원하지 않아요."} 한 번만 추가해 두면 다음부터는 앱처럼 주소창 없이 열려요.</p>
          <ol class="fs-gl"><li>${ios ? "사파리의 공유 버튼 " + shareIcon + "을 눌러요 (화면 아래나 주소창 옆)" : "브라우저 메뉴(⋮ 또는 공유)를 열어요"}</li><li>목록에서 <b>'홈 화면에 추가'</b>를 눌러요</li><li>홈 화면에 생긴 <b>온앤오프</b> 아이콘으로 열어요</li></ol>
          <div class="fs-gb"><button class="btn" type="button" id="fs-go">지금은 이대로 크게 하기</button><button class="btn ghost sm" type="button" id="fs-no">닫기</button></div>
          <label class="fs-never"><input type="checkbox" id="fs-never"> 다음부터 자동으로 띄우지 않기</label></div>`;
        const done = () => { const c = g.querySelector("#fs-never"); if (c && c.checked) try { localStorage.setItem(NEVER, "1"); } catch (e) { /* 무시 */ } g.remove(); };
        g.querySelector("#fs-go").addEventListener("click", () => { done(); fillOnly(); });
        g.querySelector("#fs-no").addEventListener("click", done);
      };
      const touch = OnOff.Device.touch();
      if (touch && standalone) { if (fsStart) fsStart.remove(); fillOnly(); }   // 홈 화면 앱: 이미 주소창이 없으니 바로 게임이 화면을 채움
      else if (touch && noRealFs) { if (fsStart) fsStart.remove(); if (!never()) showGuide(); }
      else if (fsStart) { fsStart.querySelector("#fs-go").addEventListener("click", enter); fsStart.querySelector("#fs-no").addEventListener("click", () => fsStart.remove()); }
      if (fsBtn) fsBtn.addEventListener("click", () => (document.body.classList.contains("fs-on") ? exit() : touch && noRealFs && !standalone ? showGuide() : enter()));
    },
    unmount() { document.body.classList.remove("play-full"); if (fsCleanup) { fsCleanup(); fsCleanup = null; } if (disposeBridge) { disposeBridge(); disposeBridge = null; } }
  };

  /* ---------- 나만의 공간: 마음 쉼터 기록(인내의 미로·마율) + 아우텔리아 공간 ----------
     미니게임 기록은 게임이 같은 출처(localStorage)에 계정별 키("<게임 키>@<saveKey>")로 저장한 것을 그대로 읽어 보여 줍니다. */
  // 계정별 기록: 서버 기록과 이 기기 기록 중 더 최근 것을 보여 줍니다
  const readGameStore = (base, gameId) => {
    const sv = S.getGameData(gameId); let local = null;
    try { const k = S.saveKey(gameId); local = k ? JSON.parse(localStorage.getItem(base + "@" + k) || "null") : null; } catch (e) { local = null; }
    if (sv && local) return (sv.updatedAt || 0) >= (local.updatedAt || 0) ? sv : local;
    return sv || local;
  };
  const minutes = (ms) => { const m = Math.round((ms || 0) / 60000); return m < 1 ? "1분 미만" : m < 60 ? m + "분" : Math.floor(m / 60) + "시간 " + (m % 60) + "분"; };
  const lastDay = (iso) => iso ? String(iso).slice(0, 10).replace(/-/g, ".") : "아직 없음";
  function restCards() {
    const mz = readGameStore("onoff.mindfulmaze.v1", "maze"), ml = readGameStore("onoff.maul.v1", "maul");
    const mzCleared = mz ? Object.values(mz.best || {}).filter((b) => b && b.clears > 0).length : 0;
    const stat = (n, label) => `<div><b>${esc(String(n))}</b><span>${esc(label)}</span></div>`;
    const card = (g, body, cta) => `<article class="rest-card"><img src="${g.cover}" alt="" loading="lazy" width="1000" height="720"><div class="rest-body"><h3>${esc(g.title)}</h3>${body}<div><button class="btn sm" type="button" data-action="go" data-to="intro-${g.id}">${esc(cta)}</button></div></div></article>`;
    const gMaze = GAMES.find((x) => x.id === "maze"), gMaul = GAMES.find((x) => x.id === "maul");
    const mazeBody = mz && mz.totals && mz.totals.tries
      ? `<div class="rest-stats">${stat((Math.min(19, mz.unlocked || 0) + 1) + "/20", "열린 단계")}${stat(mzCleared, "완주한 단계")}${stat(minutes(mz.totals.playMs), "누적 플레이")}</div><p class="rest-note">마지막으로 걸은 날 ${esc(lastDay(mz.lastPlayed))}</p>`
      : `<p class="rest-note">아직 걸어 본 기록이 없어요. 한 판은 1~3분이면 충분해요.</p>`;
    const maulBody = ml && (ml.breaths || ml.released || ml.zenTaps)
      ? `<div class="rest-stats">${stat(ml.released || 0, "놓아준 걱정")}${stat(ml.breaths || 0, "정원에 쌓인 호흡")}${stat((ml.days || []).length, "쉬어 간 날")}</div><p class="rest-note">정원의 나무는 호흡이 쌓일수록 자라고, 다음에 와도 그대로 있어요.</p>`
      : `<p class="rest-note">아직 정원에 쌓인 호흡이 없어요. 5분이면 첫 꽃이 피어요.</p>`;
    return `<section class="rest" aria-labelledby="rest-title"><div class="section-head"><p class="eyebrow"><span class="no">01</span>마음 쉼터 기록</p><h2 id="rest-title">내가 쉬어 간 흔적</h2><p>미니게임에서 쌓은 기록이 이곳에 모여요. 이 기기와 이 계정에만 저장됩니다.</p></div>
      <div class="rest-grid">${card(gMaze, mazeBody, mz && mz.totals && mz.totals.tries ? "이어서 걷기" : "처음 걸어 보기")}${card(gMaul, maulBody, ml && ml.breaths ? "정원 가꾸러 가기" : "마음 쉼터 열기")}</div></section>`;
  }
  /* ---------- 나만의 공간 = 농장 안 '농부의 집' ----------
     집 안 그림 위의 탁자 책을 누르면 '마음기록 책'이 펼쳐짐: 아우텔리아의 일상 활동·쉼·마음 점검 기록과 미니게임(인내의 미로·마율) 쉼터 기록을 한데 모아 봄.
     기록은 계정 서버 저장(또는 이 기기 저장 중 더 최근 것)을 읽기만 하고 바꾸지 않음. 아우텔리아 갤러리(키보드 화면)는 PC에서 아래에 펼쳐 열 수 있음. */
  const PERMA_NAME = { P: "긍정정서", E: "몰입", R: "관계", M: "의미", A: "성취" };
  let auNames = null;   // 활동 id → 이름(아우텔리아 데이터 파일에서 한 번 읽어 옴)
  function loadActivityNames() {
    if (auNames) return Promise.resolve(auNames);
    return fetch("games/autelia/js/data.js", { cache: "force-cache" }).then((r) => (r.ok ? r.text() : "")).then((txt) => {
      const map = {}, re = /\{\s*id:\s*"((?:m|r)_[A-Za-z0-9_]+)",([^\n]*?)title:\s*"([^"]+)"/g; let m;
      while ((m = re.exec(txt))) { const pm = /perma:\s*"([PERMA])"/.exec(m[2]); map[m[1]] = { title: m[3], perma: pm ? pm[1] : null }; }
      auNames = map; return map;
    }).catch(() => { auNames = {}; return auNames; });
  }
  function readAutelia() {
    const k = S.saveKey("autelia"), sv = S.getGameData("autelia");
    const loc = (key) => { try { return k ? JSON.parse(localStorage.getItem(key + ":onoff:" + k) || "null") : null; } catch (e) { return null; } };
    const localAt = Number(loc("autelia.syncAt")) || 0;
    let keys = null;
    if (sv && sv.keys && (Number(sv.updatedAt) || 0) >= localAt) keys = sv.keys;
    else if (k) keys = { "autelia.active": loc("autelia.active"), "autelia.save": loc("autelia.save"), "autelia.save.2": loc("autelia.save.2"), "autelia.save.3": loc("autelia.save.3") };
    if (!keys) return null;
    const slot = [1, 2, 3].includes(keys["autelia.active"]) ? keys["autelia.active"] : 1, st = keys[slot === 1 ? "autelia.save" : "autelia.save." + slot];
    if (!st || typeof st !== "object") return null;
    // 민감정보에 동의하지 않은 계정은 서버 기록에 마음 기록이 없으므로, 이 기기에 있는 것을 합쳐 보여 줌
    const mine = loc(slot === 1 ? "autelia.save" : "autelia.save." + slot);
    return mine && window.OnOffPrivate ? OnOffPrivate.merge(JSON.parse(JSON.stringify(st)), mine) : st;
  }
  const dstr = (t) => { const s = String(t || ""); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10).replace(/-/g, ".") : s; };
  function bookPages(names) {
    const au = readAutelia(), mz = readGameStore("onoff.mindfulmaze.v1", "maze"), ml = readGameStore("onoff.maul.v1", "maul");
    const who = (au && au.profile && au.profile.name) || (S.user && S.user.name) || "나";
    const acts = au && au.missions && Array.isArray(au.missions.log) ? au.missions.log.filter((e) => e && (e.state === "done" || e.state === "partial")) : [];
    const rests = au && au.rest && Array.isArray(au.rest.log) ? au.rest.log : [];
    const checks = au && au.mind && Array.isArray(au.mind.checkins) ? au.mind.checkins : [];
    const mzCleared = mz ? Object.values(mz.best || {}).filter((b) => b && b.clears > 0).length : 0;
    const nm = (id) => (names[id] && names[id].title) || "이름을 찾지 못한 활동";
    const chunk = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out.length ? out : [[]]; };
    const stars = (v) => (Number.isFinite(v) ? "●".repeat(Math.max(0, Math.min(5, v))) + "○".repeat(Math.max(0, 5 - Math.min(5, v))) : "");
    const pages = [];
    // 1. 표지 안쪽: 한눈에 보기
    const permaCount = { P: 0, E: 0, R: 0, M: 0, A: 0 }; acts.forEach((e) => { if (e.state === "done" && permaCount[e.perma] != null) permaCount[e.perma]++; });
    const maxP = Math.max(1, ...Object.values(permaCount));
    pages.push({ key: "cover", tab: "처음", html: `<h3 class="bk-h">${esc(who)}의 마음기록</h3>
      <p class="bk-sub">게임 속에서, 그리고 일상에서 내가 해 온 작은 일들이 이 책에 쌓여요.</p>
      <div class="bk-sum"><div><b>${acts.length}</b><span>일상 활동</span></div><div><b>${rests.length}</b><span>쉬어 간 기록</span></div><div><b>${checks.length}</b><span>마음 점검</span></div></div>
      <h4 class="bk-h4">다섯 가지 마음 영역에서 해 본 활동</h4>
      <div class="bk-perma">${Object.keys(PERMA_NAME).map((p) => `<div><span>${PERMA_NAME[p]}</span><i style="width:${Math.round(permaCount[p] / maxP * 100)}%"></i><b>${permaCount[p]}</b></div>`).join("")}</div>
      ${au ? "" : `<p class="bk-empty">아직 아우텔리아 기록이 없어요. 모험을 시작하면 이곳에 기록이 쌓여요.</p>`}` });
    // 2. 일상 활동(최근 것부터)
    chunk(acts.slice().reverse(), 4).forEach((grp, i) => pages.push({ key: "acts", tab: i ? null : "일상 활동", html: `<h3 class="bk-h">일상에서 해 본 작은 활동</h3>${grp.length ? grp.map((e) => { const r = e.reflection || {}; return `<article class="bk-item"><div class="bk-top"><span class="bk-date">${esc(dstr(e.t))}</span>${PERMA_NAME[e.perma] ? `<span class="bk-chip">${PERMA_NAME[e.perma]}</span>` : ""}${e.state === "partial" ? `<span class="bk-chip soft">조금 해 봄</span>` : ""}</div><b class="bk-title">${esc(nm(e.id))}</b>${Number.isFinite(r.satisfaction) ? `<span class="bk-rate">만족 ${stars(r.satisfaction)}</span>` : ""}${r.mood ? `<span class="bk-rate">기분: ${esc(r.mood)}</span>` : ""}${r.note ? `<p class="bk-note">“${esc(r.note)}”</p>` : ""}</article>`; }).join("") : `<p class="bk-empty">아직 기록한 활동이 없어요. 아우텔리아의 모험일지에서 오늘 해 볼 작은 활동을 골라 보세요.</p>`}` }));
    // 3. 쉼 기록
    chunk(rests.slice().reverse(), 4).forEach((grp, i) => pages.push({ key: "rests", tab: i ? null : "쉼", html: `<h3 class="bk-h">쉬어 간 기록</h3>${grp.length ? grp.map((e) => `<article class="bk-item"><div class="bk-top"><span class="bk-date">${esc(dstr(e.t))}</span>${e.feeling ? `<span class="bk-chip soft">${esc(e.feeling)}</span>` : ""}</div><b class="bk-title">${esc(nm(e.id))}</b>${e.did ? `<p class="bk-note">${esc(e.did)}</p>` : ""}${e.note ? `<p class="bk-note">“${esc(e.note)}”</p>` : ""}</article>`).join("") : `<p class="bk-empty">아직 쉬어 간 기록이 없어요. 지칠 때는 모험일지의 '쉼' 활동을 해 보세요.</p>`}` }));
    // 4. 마음 점검(점수만, 판정 없이)
    // 12-01 아우텔리아 '나의 마음 점검' 설문 결과가 게임 저장에 요약으로 들어옴(mind_sync.js): 점수·5영역·한 줄 메모
    const valid = checks.filter((c) => c && (c.scale === "PSS" || c.scale === "PERMA") && Number.isFinite(Number(c.score)));
    const recent = valid.slice(-8).reverse(), lastP = valid.slice().reverse().find((c) => c.scale === "PERMA" && c.areas);
    const scaleName = (c) => (c.scale === "PSS" ? "스트레스" : "웰빙"), scoreTxt = (c) => (Math.round(Number(c.score) * 10) / 10) + " / " + (c.max || (c.scale === "PSS" ? 40 : 10));
    const areaBars = lastP ? `<h4 class="bk-h4">가장 최근 웰빙 점검의 다섯 영역 (${esc(dstr(lastP.t))})</h4><div class="bk-perma">${Object.keys(PERMA_NAME).filter((k) => Number.isFinite(lastP.areas[k])).map((k) => `<div><span>${PERMA_NAME[k]}</span><i style="width:${Math.round(lastP.areas[k] / 10 * 100)}%"></i><b>${lastP.areas[k]}</b></div>`).join("")}</div>` : "";
    pages.push({ key: "checks", tab: "마음 점검", html: `<h3 class="bk-h">마음 점검</h3><p class="bk-sub">좋고 나쁨을 가르는 점수가 아니라, 그날의 나를 기억하기 위한 기록이에요. 스트레스(0~40)는 낮을수록 덜 느꼈다는 뜻이고, 웰빙(0~10)은 높을수록 그 시기를 더 좋게 느꼈다는 뜻이에요.</p>
      ${recent.length ? recent.map((c) => `<article class="bk-item"><div class="bk-top"><span class="bk-date">${esc(dstr(c.t))}</span><span class="bk-chip${c.scale === "PSS" ? " soft" : ""}">${scaleName(c)}</span></div><b class="bk-title">${esc(scoreTxt(c))}</b>${c.memo ? `<p class="bk-note">“${esc(c.memo)}”</p>` : ""}</article>`).join("") + areaBars : `<p class="bk-empty">아직 마음 점검 기록이 없어요. 아우텔리아의 모험일지에서 언제든 '나의 마음 점검'을 해 볼 수 있어요.</p>`}` });
    // 5. 마음 쉼터(미니게임)
    pages.push({ key: "rest-games", tab: "마음 쉼터", html: `<h3 class="bk-h">마음 쉼터에서 보낸 시간</h3>
      <div class="bk-item"><b class="bk-title">인내의 미로</b>${mz && mz.totals && mz.totals.tries ? `<p class="bk-note">열린 단계 ${Math.min(19, mz.unlocked || 0) + 1}/20 · 완주한 단계 ${mzCleared} · 누적 ${esc(minutes(mz.totals.playMs))} · 마지막으로 걸은 날 ${esc(lastDay(mz.lastPlayed))}</p>` : `<p class="bk-note">아직 걸어 본 기록이 없어요. 한 판은 1~3분이면 충분해요.</p>`}<button class="btn sm ghost" type="button" data-action="go" data-to="intro-maze">미로 걸으러 가기</button></div>
      <div class="bk-item"><b class="bk-title">마율</b>${ml && (ml.breaths || ml.released || ml.zenTaps) ? `<p class="bk-note">놓아준 걱정 ${ml.released || 0} · 정원에 쌓인 호흡 ${ml.breaths || 0} · 쉬어 간 날 ${(ml.days || []).length}</p>` : `<p class="bk-note">아직 정원에 쌓인 호흡이 없어요. 5분이면 첫 꽃이 피어요.</p>`}<button class="btn sm ghost" type="button" data-action="go" data-to="intro-maul">정원 가꾸러 가기</button></div>` });
    // 6. 이웃의 편지(농장에서 선물하고 받은 답장)
    const farm = readGameStore("onoff.farm.v1", "farm"), letters = farm && Array.isArray(farm.letters) ? farm.letters.slice(-12).reverse() : [];
    // 12-01 이웃 친밀도(하트 0~5): 농장 game의 friend 점수 → 3·8·15·25·40점마다 하트 하나
    const NB = { marta: "마르타 할머니", nico: "꼬마 니코", elena: "엘레나 선생님", jonas: "요나스 아저씨" }, fr = farm && farm.friend && typeof farm.friend === "object" ? farm.friend : {};
    const heartsOf = (p) => [3, 8, 15, 25, 40].filter((t) => (Number(p) || 0) >= t).length;
    const friends = Object.keys(NB).filter((k) => fr[k] > 0);
    const friendHtml = friends.length ? `<div class="bk-friends">${friends.map((k) => { const h = heartsOf(fr[k]); return `<span>${esc(NB[k])} <b aria-label="친밀도 ${h}/5">${"♥".repeat(h)}${"♡".repeat(5 - h)}</b></span>`; }).join("")}</div>` : "";
    chunk(letters, 4).forEach((grp, i) => pages.push({ key: "letters", tab: i ? null : "이웃의 편지", html: `<h3 class="bk-h">이웃에게 받은 편지</h3>${i ? "" : friendHtml}${grp.length ? grp.map((l) => `<article class="bk-item"><div class="bk-top"><span class="bk-date">${esc(dstr(l.t))}</span><span class="bk-chip${l.liked ? "" : " soft"}">${esc(l.special ? "♥" + l.special + " 특별한 편지" : l.gift || "선물")}</span></div><b class="bk-title">${esc(l.from || "이웃")}</b><p class="bk-note">“${esc(l.text || "")}”</p></article>`).join("") : `<p class="bk-empty">아직 받은 편지가 없어요. 농장의 집에서 이웃에게 수확물이나 음식을 선물하면 답장이 와요.</p>`}` }));
    return pages;
  }
  // 농장 '집 꾸미기'에서 놓은 장식을 집 그림 위에 그림(위치는 그림 기준 %, b = 물건 바닥 높이)
  const DECO_SPOT = { ceil: { x: 46, t: 0, h: 30 }, tl: { x: 33.5, b: 68, h: 13 }, tr: { x: 69, b: 68, h: 13 }, fr: { x: 80, b: 88, h: 20 }, fl: { x: 26, b: 87, h: 14 } };
  function decoHtml() {
    const farm = readGameStore("onoff.farm.v1", "farm"), deco = farm && farm.deco && typeof farm.deco === "object" ? farm.deco : {};
    return Object.keys(DECO_SPOT).filter((s) => typeof deco[s] === "string" && /^[a-z]+_[a-z]+$/.test(deco[s])).map((s) => { const p = DECO_SPOT[s];
      return `<img class="house-deco" src="img/deco/${deco[s]}.webp" alt="" style="left:${p.x}%;${p.t != null ? "top:" + p.t + "%;transform:translateX(-50%)" : "top:" + p.b + "%;transform:translate(-50%,-100%)"};height:${p.h}%">`; }).join("");
  }
  function openBook(root) {
    const modal = root.querySelector("#book-modal"), body = modal.querySelector(".bk-pages"), tabs = modal.querySelector(".bk-tabs"), num = modal.querySelector(".bk-num");
    let pages = [], at = 0;
    const per = () => (window.matchMedia && matchMedia("(min-width: 900px)").matches ? 2 : 1);
    const show = () => {
      const n = per(); at = Math.max(0, Math.min(at - (at % n), pages.length - 1));
      body.innerHTML = pages.slice(at, at + n).map((p, i) => `<section class="bk-page${n === 2 ? (i ? " right" : " left") : ""}">${p.html}<span class="bk-pno">${at + i + 1}</span></section>`).join("");
      num.textContent = (at + 1) + (n === 2 && at + 1 < pages.length ? "–" + (at + 2) : "") + " / " + pages.length;
      modal.querySelector(".bk-prev").disabled = at === 0; modal.querySelector(".bk-next").disabled = at + n >= pages.length;
      tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.i <= at + n - 1 && (+b.dataset.next || pages.length) > at));
    };
    const turn = (d) => { at = Math.max(0, Math.min(pages.length - 1, at + d * per())); show(); };
    modal.hidden = false; document.body.classList.add("book-open"); body.innerHTML = `<section class="bk-page"><p class="bk-sub">책을 펼치는 중…</p></section>`;
    loadActivityNames().then((names) => {
      pages = bookPages(names); at = 0;
      const starts = pages.map((p, i) => (p.tab ? i : -1)).filter((i) => i >= 0);
      tabs.innerHTML = starts.map((i, j) => `<button type="button" data-i="${i}" data-next="${starts[j + 1] || pages.length}">${esc(pages[i].tab)}</button>`).join("");
      tabs.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { at = +b.dataset.i; show(); }));
      show(); modal.querySelector(".bk-close").focus();
    });
    const close = () => { modal.hidden = true; document.body.classList.remove("book-open"); document.removeEventListener("keydown", onKey); window.removeEventListener("resize", show); root.querySelector("#house-book").focus(); };
    const onKey = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); };
    modal.querySelector(".bk-close").onclick = close; modal.querySelector(".bk-prev").onclick = () => turn(-1); modal.querySelector(".bk-next").onclick = () => turn(1);
    modal.querySelector(".bk-dim").onclick = close;
    let sx = null; body.onpointerdown = (e) => { sx = e.clientX; }; body.onpointerup = (e) => { if (sx != null && Math.abs(e.clientX - sx) > 50) turn(e.clientX < sx ? 1 : -1); sx = null; };   // 휴대폰: 옆으로 밀어 넘기기
    document.addEventListener("keydown", onKey); window.addEventListener("resize", show);
  }
  let disposeSpaceBridge = null;
  const space = {
    render(ctx) {
      const g = GAMES.find(x => x.id === ctx.param);
      if (!g || g.id !== "autelia") return notfound.render();
      const pc = !OnOff.Device.touch();   // 아우텔리아 갤러리는 키보드 화면이라 PC에서만
      const au = readAutelia(), who = (au && au.profile && au.profile.name) || (S.user && S.user.name) || "";
      return `<div class="wrap page space-page house-page">
        <div class="house-scene">
          <div class="house-art"><img class="house-bg" src="img/farmhouse.webp" alt="햇살이 드는 농부의 집 안. 벽난로와 흔들의자, 창밖의 밭, 탁자 위에 펼쳐진 책" width="1600" height="900">${decoHtml()}
          <button class="house-book" id="house-book" type="button" aria-label="마음기록 책 열기"><span>마음기록 책</span></button></div>
          <div class="house-top"><h1>${esc(who ? who + "의 집" : "나만의 공간")}</h1><div class="house-acts"><button class="btn sm" type="button" data-action="go" data-to="intro-farm">농장으로 나가기</button><button class="btn ghost sm" type="button" data-action="go" data-to="mypage">마이페이지</button></div></div>
          <p class="house-hint">탁자 위의 책을 눌러 지금까지의 마음기록을 펼쳐 보세요.</p>
        </div>
        <details class="house-gallery" ${pc ? "" : "data-touch"}><summary>아우텔리아 갤러리·모험일지 꾸미기${pc ? "" : " (PC에서 열 수 있어요)"}</summary>
          ${pc ? `<p class="note">RPG를 플레이하지 않아도 오늘의 방문을 기록하거나 갤러리를 꾸밀 수 있어요. 게임 안에서 열어도 같은 캐릭터 기록이 유지됩니다.</p><div class="stage" id="space-stage"></div>${DEV_HOST ? `<p class="bridge-log" id="space-log" role="status"></p>` : ""}` : `<p class="note">아우텔리아 갤러리는 키보드로 조작하는 화면이라 PC에서 열 수 있어요. 마음기록 책은 휴대폰에서도 볼 수 있어요.</p>`}
        </details>
        <div class="book-modal" id="book-modal" hidden role="dialog" aria-modal="true" aria-label="마음기록 책">
          <div class="bk-dim"></div>
          <div class="bk-book"><div class="bk-bar"><div class="bk-tabs"></div><button class="bk-close" type="button" aria-label="책 덮기">✕</button></div>
            <div class="bk-pages"></div>
            <div class="bk-nav"><button class="bk-prev" type="button" aria-label="이전 쪽">◀</button><span class="bk-num"></span><button class="bk-next" type="button" aria-label="다음 쪽">▶</button></div></div>
        </div>
      </div>`;
    },
    mount(root, ctx) {
      const g = GAMES.find(x => x.id === ctx.param);
      if (!g || g.id !== "autelia") return;
      const book = root.querySelector("#house-book"); if (book) book.addEventListener("click", () => openBook(root));
      if (OnOff.Device.touch()) return;
      // 갤러리는 펼칠 때 처음 엶(집 화면은 가볍게)
      const det = root.querySelector(".house-gallery");
      det.addEventListener("toggle", () => {
        if (!det.open || disposeSpaceBridge) return;
        const stage = root.querySelector("#space-stage"), log = root.querySelector("#space-log");
        OnOff.Bridge.mount(stage, g, {
          entryOverride: "games/autelia/index.html?space=1",
          onLog: msg => { if (log) log.textContent = msg; },
          onExit: () => { toast("갤러리를 닫았습니다."); det.open = false; }
        }).then(dispose => { disposeSpaceBridge = dispose; });
      });
    },
    unmount() { document.body.classList.remove("book-open"); if (disposeSpaceBridge) { disposeSpaceBridge(); disposeSpaceBridge = null; } }
  };

  /* ---------- 정책·문의·없는 화면 ---------- */
  /* 11-30 정식 문서: 이용약관·개인정보 처리방침(공정위 온라인게임 표준약관·개인정보위 작성지침 구성 기반). 운영자·문의 정보는 OPERATOR 한곳에서 바꿉니다. */
  const OPERATOR = { name: "온앤오프", rep: "렬", officer: "렬 (대표)", email: "추후 게시", posted: "2026년 11월 30일" };
  /* 새 처리방침과 함께 쓰는 대표자 이름·보호책임자·문의 이메일(2026-12-30 공개하기로 정함). 시행일부터 OPERATOR 대신 쓰고, 알림 기간에는 전후 비교표에만 보임 */
  const NEXT = { rep: "백광렬", officer: "백광렬 (대표)", email: "wksk456@gmail.com" };
  const nx = (k) => NEXT[k] || "[공개 전에 채움]";
  const REP = "대표: " + OPERATOR.rep + " · 문의: " + OPERATOR.email, REP2 = "대표: " + nx("rep") + " · 문의: " + nx("email");
  const doc = (title, lead, sections) => ({
    render() {
      const list = typeof sections === "function" ? sections() : sections;
      const body = list.map((s) => `<section style="display:grid;gap:8px"><h2 style="font-size:var(--fs-lg)">${s[0]}</h2>${s[1].map((t) => (t.indexOf("<div") === 0 ? t : `<p>${t}</p>`)).join("")}</section>`).join("");
      return `<div class="wrap page"><div class="page-narrow"><div class="panel" style="display:grid;gap:22px"><h1>${title}</h1>${lead ? `<p class="note">${lead}</p>` : ""}${body}<div><button class="btn ghost" type="button" data-action="go" data-to="home">홈으로</button></div></div></div></div>`;
    }
  });
  const terms = doc("이용약관", "", [
    ["제1조(목적)", ["이 약관은 " + OPERATOR.name + "(이하 ‘회사’)이 제공하는 온앤오프 플랫폼과 그 안의 게임(이하 ‘서비스’)의 이용 조건과 절차, 회사와 회원의 권리·의무를 정합니다."]],
    ["제2조(용어)", ["① ‘회원’: 이 약관에 동의하고 계정을 만든 성인 ② ‘계정’: " + U.text("이용약관 제2조", "회원이 등록한 이메일과 비밀번호", "회원이 등록한 아이디·이메일과 비밀번호") + " ③ ‘게임 내 재화’: 서비스 안에서만 쓰는 토큰·은화 등 ④ ‘게시물’: 회원이 서비스에 입력한 글·사진"]],
    ["제3조(약관의 게시와 변경)", ["① 회사는 이 약관을 서비스 화면과 가입 화면에 게시합니다.", "② 약관을 바꿀 때는 시행 7일 전(회원에게 불리한 변경은 30일 전)부터 바뀐 내용과 시행일을 알립니다.", "③ 회원이 시행일까지 거부 의사를 밝히지 않고 계속 이용하면 동의한 것으로 봅니다. 거부하면 언제든 탈퇴할 수 있습니다."]],
    ["제4조(이용계약의 성립)", [U.text("이용약관 제4조", "① 이용계약은 가입 신청자가 이 약관과 필수 개인정보 수집·이용에 동의하고 회사가 승낙하면 성립합니다.", "① 이용계약은 가입 신청자가 이 약관에 동의하고 회사가 승낙하면 성립합니다. 가입에 꼭 필요한 개인정보는 가입 화면에서 알려 드립니다."), "② 성인이 아니면 가입할 수 없습니다.", "③ 다른 사람의 정보를 쓰거나 허위 정보를 입력한 경우 승낙하지 않거나 나중에 계약을 해지할 수 있습니다."]],
    ["제5조(계정 관리)", ["① 계정과 비밀번호의 관리 책임은 회원에게 있습니다.", "② 한 계정은 한 기기에서만 로그인된 상태를 유지하며, 다른 기기에서 로그인하면 이전 기기는 로그아웃됩니다.", "③ 계정을 다른 사람에게 양도·대여할 수 없습니다."]],
    ["제6조(회사의 의무)", ["회사는 안정적으로 서비스를 제공하도록 노력하고, 회원의 개인정보를 개인정보 처리방침에 따라 보호하며, 회원의 의견·불만을 문의 창구(" + (U.active() ? nx("email") : OPERATOR.email) + ")로 받아 처리합니다."]],
    ["제7조(회원의 의무)", ["회원은 다음 행위를 하지 않습니다. ① 다른 사람의 정보 도용 ② 서비스의 정상 운영을 방해하거나 프로그램·데이터를 무단으로 바꾸는 행위(게임 내 재화 조작 포함) ③ 타인의 권리를 침해하거나 법령에 어긋나는 게시물 입력 ④ 회사의 동의 없는 영리 목적 이용"]],
    ["제8조(서비스의 제공·변경·중단)", ["① 서비스는 연중무휴 24시간 제공을 원칙으로 하되, 점검·장애·천재지변 등으로 일시 중단할 수 있습니다.", "② 게임 내용이나 기능은 운영상 필요에 따라 바뀔 수 있으며, 중요한 변경은 미리 알립니다.", "③ 서비스를 종료할 때는 30일 전에 알립니다."]],
    ["제9조(게임 내 재화)", ["① 토큰·은화 등은 회사가 무상으로 제공하는 것으로, 현금이나 재산적 가치가 없으며 환급·양도·매매할 수 없습니다.", "② 회사는 회원의 활동에 따라 토큰을 주는 기준과 하루 한도를 정하고 바꿀 수 있습니다.", "③ 부정한 방법으로 얻은 재화는 회수할 수 있습니다."]],
    ["제10조(이용 제한과 계약 해지)", ["① 회원이 제7조를 어기면 회사는 경고, 일시 정지, 영구 정지 순으로 이용을 제한할 수 있고, 그 사유를 알립니다.", "② 회원은 이의를 제기할 수 있습니다.", "③ 회원은 언제든 마이페이지에서 탈퇴할 수 있으며, 탈퇴하면 게임 기록과 게임 내 재화는 삭제되어 복구할 수 없습니다."]],
    ["제11조(게시물)", ["회원이 입력한 글·사진의 권리는 회원에게 있습니다. 회사는 서비스 제공에 필요한 범위에서만 이를 저장·표시하고, 연구 활용은 개인정보 처리방침과 회원의 동의에 따릅니다."]],
    ["제12조(연구 활용)", [U.text("이용약관 제12조", "서비스 이용 중 수집되는 정보는 회원이 가입할 때 [선택]으로 동의한 경우 심리학 연구에 활용됩니다.", "회사는 회원이 [선택]으로 동의한 경우에만 개인정보 처리방침에 적은 정보를 심리학 연구에 활용합니다.") + " 동의하지 않아도 서비스 이용에 제한이 없으며, 자세한 내용은 개인정보 처리방침을 따릅니다."]],
    ["제13조(마음 돌봄 기능에 대한 안내)", ["서비스의 일상 활동·쉼·마음 점검 기능은 여가와 자기 돌봄을 돕기 위한 것으로, 의료·상담·치료를 대신하지 않으며 효과를 보장하지 않습니다. 마음이 많이 힘들거나 위기 상황이라면 자살예방상담전화 109 등 전문 기관에 연락해 주십시오."]],
    ["제14조(책임 제한)", ["① 회사는 천재지변, 회원의 귀책사유, 통신사업자의 장애 등 회사의 고의·과실이 없는 손해에는 책임지지 않습니다.", "② 다만 회사의 고의 또는 중과실로 인한 손해는 예외로 합니다."]],
    ["제15조(분쟁 해결과 관할)", ["① 회사와 회원은 분쟁을 원만히 해결하기 위해 협의합니다.", "② 소송은 민사소송법에 따른 법원을 관할로 하고, 대한민국 법을 적용합니다."]],
    ["부칙", [U.text("이용약관 부칙", "이 약관은 회원이 동의한 때부터 적용됩니다. (게시일: " + OPERATOR.posted + ")", "이 약관은 " + U.startKo() + "부터 시행합니다. (처음 게시한 날: " + OPERATOR.posted + ")"), "운영자: " + OPERATOR.name + " · " + U.text("이용약관 부칙, 문의 화면", REP, REP2)]]
  ]);
  const GAME_ROW = "[필수] 게임 제공·이어하기, 게임 내 재화(토큰) 관리, 동시 로그인 방지 — 게임 진행·기록(아우텔리아·마율·인내의 미로·나의 작은 농장), 토큰 내역, 로그인 기기 표시값(무작위 식별자) — 탈퇴 시까지";
  const policy = () => [
    ["1. 처리 목적·항목·보유 기간", [
      ...U.add("1. 처리 목적·항목·보유 기간", "동의 없이 처리하는 정보와 동의를 받아 처리하는 정보를 나누어 적었습니다(개인정보 보호법 제22조 제3항). 동의는 모두 선택이며, 하지 않아도 가입과 이용에 제한이 없습니다."),
      U.text("1. 처리 목적·항목·보유 기간", "[필수] 회원 가입·로그인·본인 확인, 공지·문의 응대 — 이메일, 비밀번호(암호화 저장), 이름(닉네임), 성인 여부, 동의 기록 — 탈퇴 시까지", "[동의 없이 처리·가입에 꼭 필요] 회원 가입·로그인·본인 확인, 이메일 확인, 아이디·비밀번호 찾기, 공지·문의 응대 — 아이디, 이메일, 비밀번호(암호화 저장), 화면에 보이는 이름(처음에는 아이디), 성인 여부, 동의 기록 — 탈퇴 시까지. 근거: 개인정보 보호법 제15조 제1항 제4호(계약의 체결과 이행)"),
      U.text("1. 처리 목적·항목·보유 기간", GAME_ROW, GAME_ROW.replace("[필수]", "[동의 없이 처리·이용에 꼭 필요]") + ". 근거: 개인정보 보호법 제15조 제1항 제4호(계약의 이행). 게임 진행에는 이야기 속에서 고른 선택이 들어 있으며, 이야기를 이어 가는 데만 쓰고 마음 상태를 짐작하는 데 쓰지 않습니다(연구에 쓰는 것은 민감정보 처리와 연구 활용에 모두 동의하신 경우뿐입니다)."),
      ...U.add("1. 처리 목적·항목·보유 기간", "[동의 없이 처리·언제든 끌 수 있음] 게임 개선(어디서 막히고 그만두는지 살펴 난이도·이야기·오류를 고침) — 이용 기록: " + U.ITEMS + " — 수집한 날부터 최대 " + U.MAX_DAYS + "일. 근거: 개인정보 보호법 제15조 제1항 제6호(회사의 정당한 이익)"),
      U.text("1. 처리 목적·항목·보유 기간", "[선택] 맞춤 추천·통계 — 성별, 이용 목표, 목표 자유 서술 — 탈퇴 또는 동의 철회 시까지", PF.policyItem(U.startKo())),
      U.text("1. 처리 목적·항목·보유 기간", "[선택·연구 활용 동의] 심리학 연구와 서비스 개선 분석 — 위 정보와 게임 행동 기록(게임을 연 시각·요일·기기 종류·화면 크기·머문 시간, 단계 결과·속도, 퀘스트·활동 상태·점수) — 탈퇴 또는 동의 철회 시까지", RN.policyItem),
      U.text("1. 처리 목적·항목·보유 기간", "[선택·민감정보 동의] 마음 상태 돌아보기와 연구 — 마음 점검 응답, 활동 소감·메모, 걱정 풍선에 적은 글 — 탈퇴 또는 동의 철회 시까지", "[동의를 받아 처리·선택] 민감정보: 마음 상태 돌아보기와 연구 — 마음 점검 응답, 활동 평점·기분·소감·메모, 이야기 속에서 고른 선택(연구 활용에도 동의하신 경우의 연구) — 탈퇴 또는 동의 철회 시까지. 근거: 개인정보 보호법 제23조 제1항 제1호(별도 동의)"),
      "활동 인증 사진은 찍은 위치·날짜·기기 정보와 파일 이름을 지운 뒤 이용자의 기기(브라우저)에만 저장되고 회사로 전송되지 않습니다. 다른 법령이 보관을 정한 경우에는 그 기간 동안 보관합니다.",
      ...U.add("1. 처리 목적·항목·보유 기간", "이용자의 기기에만 두는 정보: 활동 인증 사진, 그리고 민감정보 처리에 동의하지 않은 분의 마음 점검 응답과 활동 평점·기분·소감·메모. 게임에서 지우거나 브라우저의 사이트 데이터를 지우면 바로 없어집니다. 탈퇴하면 그 기기에 있던 것도 지웁니다. 다른 기기에 남은 것은 그 기기에서 지워 주세요.")
    ]],
    ["2. 저장과 전송", [...(CLOUD() ? [U.text("2. 저장과 전송", "가입하면 이메일과 비밀번호는 로그인 서비스(Google Firebase Authentication)가 관리하고, 이름·성별·이용 목표·동의 기록·게임 진행 정보는 데이터베이스(Google Cloud Firestore, 서울 리전)에 저장됩니다. 이메일은 데이터베이스 문서에 따로 복사하지 않습니다.", "가입하면 이메일과 비밀번호는 로그인 서비스(Google Firebase Authentication)가 관리하고, 아이디·화면에 보이는 이름·동의 기록·게임 진행 정보와, 따로 동의하신 분의 성별·이용 목표는 데이터베이스(Google Cloud Firestore, 서울 리전)에 저장됩니다. 이메일은 아이디 로그인을 위해 본인만 읽을 수 있는 별도 문서(서울 리전)에도 저장하며, 프로필·게임 기록에는 넣지 않습니다."), "로그인 상태는 이 브라우저에 유지될 수 있으며, 로그아웃하면 해제됩니다. 로그아웃하면 서버에 저장된 미니게임 기록을 이 기기에서 지웁니다(다시 로그인하면 돌아옵니다). 아직 서버에 저장되지 않은 기록은 잃지 않도록 이 기기에 남기고, 다음에 로그인할 때 저장합니다.", "인내의 미로·마율의 기록(단계 기록, 호흡 수 등)은 계정별로 같은 데이터베이스에 저장됩니다. 걱정 풍선에 적은 글의 내용은 이 기록에 넣지 않습니다.", "연구 활용에 동의한 가입 계정은 게임 행동 기록(게임을 연 시각과 머문 시간, 미로의 시도별 결과·속도, 마율의 호흡 회기, 아우텔리아의 레벨업·퀘스트·미션 상태 등 숫자 위주의 기록)도 같은 데이터베이스에 저장됩니다. 글 내용은 담지 않으며, 동의하지 않았거나 체험 계정이면 저장하지 않습니다. 아직 보내지 못한 기록은 이 기기에 잠시 보관했다가 보내고, 보낸 뒤 지웁니다.", ...U.add("2. 저장과 전송", "연구 활용에 동의하지 않은 가입 계정은 게임 개선용 이용 기록을 같은 데이터베이스(서울)에 따로 저장합니다. 이름·이메일·계정 번호·IP 주소는 넣지 않고, 기기에서 만든 무작위 코드로만 구분하며, 코드는 " + U.CODE_DAYS + "일마다 새로 만듭니다. 설문 응답, 일상 활동의 메모와 기분, 직접 쓴 글, 대화에서 고른 선택은 넣지 않습니다. 연구 활용에 동의한 계정은 이 기록을 남기지 않으며, 연구용 게임 행동 기록은 게임 통계에 쓰지 않습니다."),
      ...U.add("2. 저장과 전송", "이 기록만으로는 누구인지 알 수 없습니다. 다만 이용자가 적을 때 다른 서버 기록과 날짜를 맞춰 보면 짐작할 가능성이 있어 개인정보로 보호하며, 누구인지 알아내려고 맞춰 보지 않습니다. 연구에는 쓰지 않습니다."),
      U.text("2. 저장과 전송", "운영자(지정된 관리자 계정)는 관리 화면에서 전체 가입자 수와 동의 현황을 보고, 연구 활용에 동의한 분의 게임 기록만 이름·이메일 없이 가명 번호로 볼 수 있습니다. 관리자도 기록을 고치거나 지울 수 없습니다.", "운영자(지정된 관리자 계정)는 관리 화면에서 연구 활용에 동의한 분의 가입일과 게임 기록, 그리고 성별·이용 목표에도 동의한 분의 성별과 고른 목표만 이름·이메일 없이 가명 번호로 볼 수 있으며, 동의를 철회하면 볼 수 없습니다. 게임 개선용 이용 기록은 여러 명을 합친 통계로 보며, 3명 미만인 숫자는 가립니다. 관리자는 기록을 고칠 수 없고, 보관 기간이 지난 이용 기록만 지울 수 있습니다.")] : ["입력한 정보는 이 브라우저 화면 안에서만 임시로 쓰이며 서버로 전송되거나 저장되지 않습니다. 새로고침하거나 창을 닫으면 사라집니다."]), "게임 화면으로 전달되는 정보에는 이메일이 포함되지 않습니다. 이름(닉네임)은 ‘나의 작은 농장’의 농장 이름 표시에만 전달됩니다."]],
    ["3. 연구 목적 활용 (선택 동의)", [U.text("3. 연구 목적 활용", "가입할 때 [선택] 연구 활용에 동의하신 경우, 서비스 이용 중 수집되는 정보(1항의 정보와 게임 행동 기록)는 심리학 연구와 서비스 개선 분석에 활용됩니다. 동의하지 않아도 가입과 서비스 이용에 제한이 없습니다.", RN.policyUse), U.text("3. 연구 목적 활용", "활용 범위는 심리·행동(스트레스, 웰빙, 습관, 충동 조절, 게임 이용 행동 등)에 관한 연구이며, 연구를 진행할 때는 필요한 연구윤리 절차를 거칩니다.", RN.policyScope), "연구에는 이름·이메일 등 개인을 직접 알아볼 수 있는 정보를 지운 가명정보만 쓰고, 결과는 개인을 알아볼 수 없는 통계 형태로만 발표합니다. 연구 자료를 외부에 제공하는 경우에도 같은 형태로만 제공합니다.", U.text("3. 연구 목적 활용", "동의는 마이페이지에서 언제든 철회할 수 있으며, 철회한 뒤 수집되는 정보는 연구에 쓰지 않습니다. 이미 분석·발표된 결과에서는 제외하기 어려울 수 있습니다.", RN.policyOff), U.text("3. 연구 목적 활용", "연구 활용에 동의하지 않은 분의 정보도 개인정보 보호법 제28조의2에 따라 가명처리한 경우 통계 작성·과학적 연구에 활용될 수 있으며, 이때 가명처리에 쓴 추가 정보는 분리해 보관합니다.", "연구 활용에 동의하지 않은 분의 정보는 연구에 쓰지 않습니다. 게임 개선용 이용 기록도 연구에 쓰지 않습니다. 회사는 동의 없이 가명정보를 만들어 통계나 연구에 쓰는 특례(개인정보 보호법 제28조의2)를 쓰지 않습니다.")]],
    ["4. 처리 위탁과 제3자 제공", ["회사는 개인정보를 제3자에게 제공하지 않습니다(법령에 따른 요청은 예외). " + U.text("4. 처리 위탁과 제3자 제공", "서비스 운영을 위해 6항의 업체에 회원 인증·데이터 저장·사이트 제공 업무를 맡기고 있습니다.", "서비스 운영을 위해 Google LLC(클라우드 서비스)에 회원 인증과 데이터 저장을, GitHub, Inc.(웹 호스팅)에 사이트 제공을 맡기고 있습니다. 맡긴 정보와 보유 기간은 6항에 적었습니다.")]],
    ["5. 민감정보 처리 (별도 동의)", ["마음 상태와 관련될 수 있는 응답과 글은 개인정보 보호법 제23조의 민감정보에 해당할 수 있어, 다른 동의와 분리해 [선택]으로 동의를 받습니다.", U.text("5. 민감정보 처리", "처리 항목: " + SENSITIVE_OLD.items, "처리 항목: " + SENSITIVE_NEW.items), "처리 목적: " + SENSITIVE.purpose, U.text("5. 민감정보 처리", "보유 기간: " + SENSITIVE_OLD.keep, "보유 기간: " + SENSITIVE_NEW.keep), U.text("5. 민감정보 처리", "거부할 권리: " + SENSITIVE_OLD.refuse, "거부할 권리: " + SENSITIVE_NEW.refuse), "연구에 쓰는 경우는 민감정보 처리와 연구 활용 두 동의가 모두 있을 때뿐이며, 연구마다 연구윤리 심의(IRB)를 거칩니다. 마이페이지에서 언제든 철회할 수 있습니다.", ...U.add("5. 민감정보 처리", "온앤오프에는 내 기록을 다른 이용자에게 보여 주는 기능이 없어, 위 내용이 다른 이용자에게 공개되지 않습니다.")]],
    ["6. 개인정보의 국외 이전", [
      "온앤오프는 서비스 제공(계약 이행)을 위해 아래와 같이 해외 사업자의 서버를 이용하며, 이 과정에서 개인정보가 국외로 이전될 수 있습니다(개인정보 보호법 제28조의8 제1항 제3호).",
      "① 이전받는 자: Google LLC(Firebase Authentication) · 연락처: Google 개인정보 문의(policies.google.com/privacy) · 이전 국가: 미국 등 Google 데이터센터 소재국 · 이전 항목: " + U.text("6. 개인정보의 국외 이전 ①", "이메일, 비밀번호(암호화된 값), 로그인 기록", "아이디, 이메일, 이메일 확인 여부, 비밀번호(암호화된 값), 로그인 기록") + " · 시기·방법: 가입·로그인할 때 암호화된 네트워크로 전송 · 목적: 로그인 인증과 계정 보안 · 보유 기간: 회원 탈퇴 시까지",
      "② 이전받는 자: Google LLC(Google Cloud Firestore) · " + U.text("6. 개인정보의 국외 이전 ②", "", "연락처: Google 개인정보 문의(policies.google.com/privacy) · 시기·방법: 가입하거나 기록을 저장할 때 암호화된 네트워크로 전송 · ") + "보관 위치: 대한민국 서울 리전(asia-northeast3) · 항목: " + U.text("6. 개인정보의 국외 이전 ②", "이름, 성별, 이용 목표, 동의 기록", "아이디, 화면에 보이는 이름, 이메일(아이디 로그인용), 동의 기록, 성별·이용 목표(동의하신 분만)") + ", 게임 진행·미니게임 기록, " + U.text("6. 개인정보의 국외 이전 ②", "게임 행동 기록(연구 동의 시) · 목적: 서비스 제공 · 보유 기간: 회원 탈퇴 시까지", "게임 행동 기록(연구 동의 시), 게임 개선용 이용 기록 · 목적: 서비스 제공과 개선 · 보유 기간: 회원 탈퇴 시까지(게임 개선용 이용 기록은 최대 " + U.MAX_DAYS + "일)") + " · 데이터는 서울에 보관되지만 운영사가 해외 사업자이므로 함께 안내합니다.",
      "③ 이전받는 자: GitHub, Inc.(GitHub Pages, 사이트 호스팅) · " + U.text("6. 개인정보의 국외 이전 ③", "", "연락처: privacy@github.com · ") + "이전 국가: 미국 · 항목: 접속 IP 주소, 브라우저 정보 등 접속 기록 · 시기·방법: 사이트에 접속할 때 자동 전송 · 목적: 웹사이트 전송 · 보유 기간: GitHub 정책에 따름",
      "이전을 원하지 않으시면 가입하지 않거나 탈퇴하실 수 있습니다. 다만 ①~③ 없이는 서비스를 제공할 수 없습니다. 글꼴은 사이트에서 직접 제공해 해외 글꼴 서버로 접속 정보가 가지 않습니다."
    ]],
    ["7. 보관 기간과 파기", [
      U.text("7. 보관 기간과 파기", "회원 정보(이름, 성별, 이용 목표, 동의 기록)", "회원 정보(아이디, 이메일, 화면에 보이는 이름, 동의 기록, 동의하신 분의 성별·이용 목표)") + "와 게임 기록은 회원 탈퇴 시까지 보관하고, 탈퇴하면 지체 없이 파기합니다. 마이페이지의 '계정 탈퇴'에서 바로 삭제되며, 서버의 프로필·진행·미니게임 기록·게임 행동 기록·동의 기록과 로그인 계정, 이 기기에 남은 기록이 함께 지워집니다.",
      U.text("7. 보관 기간과 파기", "온앤오프는 유료 결제를 운영하지 않아, 결제·계약 기록을 법령에 따라 따로 보관하는 대상이 없습니다. 접속 기록은 온앤오프가 직접 수집·보관하지 않으며, 위 국외 이전 사업자의 정책에 따릅니다.", "온앤오프는 유료 결제를 운영하지 않아, 결제·계약 기록을 법령에 따라 따로 보관하는 대상이 없습니다. 접속 IP 주소와 브라우저 정보는 온앤오프가 직접 수집·보관하지 않으며, 위 국외 이전 사업자의 정책에 따릅니다."),
      ...U.add("7. 보관 기간과 파기", "게임 개선용 이용 기록은 수집한 날부터 최대 " + U.MAX_DAYS + "일 보관하며, " + U.KEEP_DAYS + "일이 지난 것부터 차례로 지웁니다. 기록을 끄거나 탈퇴하면 그 기기에서 남긴 기록을 바로 지웁니다. 계정과 잇는 정보를 서버에 두지 않아 다른 기기에서 남긴 기록은 찾아 지울 수 없으며, 그 기록은 위 기간 안에 지워집니다."),
      "장기간 이용하지 않은 계정의 별도 파기 의무는 2023년 9월 개정 개인정보 보호법 시행으로 없어졌습니다. 온앤오프는 탈퇴하실 때까지 정보를 보관하며, 장기 미이용 계정 정책을 정하면 미리 안내합니다.",
      U.text("7. 보관 기간과 파기", "연구 활용에 동의하신 분의 연구 자료는 가명처리(이름·이메일 등 직접 식별 정보 제거) 후 연구에 필요한 기간 동안 보관하고, 연구가 끝나면 파기합니다.", "연구 활용에 동의하신 분의 게임 행동 기록은 탈퇴하거나 동의를 철회할 때까지 보관합니다. 실제 연구에 쓸 자료의 보관 기간은 그 연구의 동의를 받을 때 따로 알립니다."),
      ...U.add("7. 보관 기간과 파기", "파기 절차: 탈퇴하거나 동의를 철회하면 해당 기록을 바로 지웁니다. 보관 기간이 지난 이용 기록은 이용자가 로그인할 때와 관리자가 관리 화면을 열 때 골라 지웁니다."),
      "파기는 서버의 전자 파일을 복구할 수 없는 방법으로 삭제하는 방식으로 합니다."
    ]],
    ["8. 이용자의 권리", [
      U.text("8. 이용자의 권리", "마이페이지에서 프로필을 고치고, 연구 활용 동의를 철회하거나 다시 동의하고, 계정을 탈퇴(삭제)할 수 있습니다. 연구 동의를 철회하면 그 뒤 수집되는 정보는 연구에 쓰지 않으며, 걱정 풍선에 적은 글도 기록하지 않습니다.", "마이페이지에서 프로필을 고치고, 연구 활용, 민감정보 처리, 성별·이용 목표 동의를 각각 철회하거나 다시 동의하고, 계정을 탈퇴(삭제)할 수 있습니다. 연구 동의를 철회하면 모아 둔 게임 행동 기록을 지우고 새로 모으지 않습니다. 성별·이용 목표 동의를 철회하면 적어 둔 내용을 바로 지웁니다."),
      ...U.add("8. 이용자의 권리", "게임 개선용 이용 기록은 마이페이지의 동의 관리에서 언제든 끌 수 있습니다(처리정지). 끄면 모든 기기에서 기록을 멈추며, 게임 이용에는 제한이 없습니다."),
      ...U.add("8. 이용자의 권리", "열람·정정·삭제·처리정지를 요청하거나 동의를 철회하실 때는 마이페이지에서 직접 하시거나 " + nx("email") + "으로 보내 주세요. 가입한 이메일로 본인인지 확인한 뒤 10일 이내에 답합니다. 위임장을 보내시면 대리인도 요청하실 수 있습니다. 법에 정한 까닭으로 요청을 들어 드리지 못할 때는 그 까닭을 알려 드리며, 13항의 기관에 도움을 청하실 수 있습니다."),
      ...U.add("8. 이용자의 권리", "게임 개선용 이용 기록은 누구의 것인지 서버에 적지 않아, 메일로 요청하셔도 찾아 드리지 못할 수 있습니다. 마이페이지에서 끄면 그 기기에서 남긴 기록이 바로 지워집니다.")
    ]],
    ["9. 안전성 확보 조치", ["비밀번호 암호화 저장, 전송 구간 암호화(HTTPS), 본인만 자기 기록을 읽고 쓸 수 있는 접근 권한 규칙, " + U.text("9. 안전성 확보 조치", "관리자 지정 최소화(관리자도 기록을 고치거나 지울 수 없음)", "관리자 지정 최소화(관리자는 기록을 고칠 수 없고, 보관 기간이 지난 이용 기록만 지울 수 있음), 이용 기록에 계정 번호를 넣지 않음") + ", 활동 인증 사진의 위치·날짜 정보 제거."]],
    ["10. 자동 수집 장치", ["회사는 광고·추적용 쿠키를 쓰지 않습니다. 로그인 유지와 게임 저장을 위해 브라우저 저장소(로컬 스토리지)를 쓰며, 브라우저 설정에서 지울 수 있습니다(지우면 다시 로그인해야 합니다).", ...U.add("10. 자동 수집 장치", "지우는 방법: 브라우저 설정의 개인정보 보호(인터넷 사용 기록) 항목에서 이 사이트의 쿠키와 사이트 데이터를 지웁니다."), ...U.add("10. 자동 수집 장치", "게임 개선용 이용 기록에 쓰는 무작위 코드도 브라우저 저장소에 둡니다. 원하지 않으면 마이페이지에서 기록을 끄면 됩니다.")]],
    ["11. 아동의 개인정보", ["서비스는 성인만 가입할 수 있으며 만 14세 미만 아동의 개인정보를 수집하지 않습니다."]],
    ["12. 개인정보 보호책임자", [U.text("12. 개인정보 보호책임자", "책임자: " + OPERATOR.officer + " · 연락처: " + OPERATOR.email, "책임자: " + nx("officer") + " · 연락처: " + nx("email")) + ". 개인정보 열람·정정·삭제·처리정지 요청과 관련 문의에 10일 이내에 답합니다."]],
    ["13. 권익침해 구제", [U.text("13. 권익침해 구제", "개인정보분쟁조정위원회 1833-6972 (kopico.go.kr) · 개인정보침해신고센터 118 (privacy.kisa.or.kr) · 대검찰청 1301 · 경찰청 182", "회사의 답으로 해결되지 않으면 다음 기관에 도움을 청하실 수 있습니다. 개인정보분쟁조정위원회 1833-6972 (kopico.go.kr) · 개인정보침해신고센터 118 (privacy.kisa.or.kr) · 경찰청 182")]],
    ["14. 변경", [U.text("14. 변경", "이 처리방침은 이용자가 동의한 때부터 적용되며(게시일: " + OPERATOR.posted + "), 내용이 바뀌면 시행 7일 전부터 이 화면에 알립니다.", "이 처리방침은 " + U.startKo() + "부터 시행합니다(처음 게시한 날: " + OPERATOR.posted + "). 내용이 바뀌면 시행 7일 전부터 이 화면에 알리고, 바뀌기 전과 뒤를 비교해 보여 드립니다."), ...U.add("14. 변경", "이전 처리방침은 이 화면 맨 아래에서 적용 기간과 함께 볼 수 있습니다.")]]
  ];
  const PRIVACY = policy();
  /* 이전 처리방침(작성지침: 이전 버전과 적용 기간을 함께 공개). 시행일부터 맨 아래에 접어서 보여 줌. 다음에 또 바꿀 때는 그때까지의 문구를 이 목록에 더할 것 */
  const older = U.active() ? [["이전 처리방침", [`<div><details class="consent-more" id="policy-old"><summary>${OPERATOR.posted} ~ ${U.untilKo()}에 적용한 처리방침 보기</summary>${U.asOld(policy).map((x) => `<h3>${x[0]}</h3>${x[1].map((q) => `<p>${q}</p>`).join("")}`).join("")}</details></div>`]]] : [];
  const privacy = doc(U.active() ? "온앤오프 개인정보 처리방침" : "개인정보 처리방침", OPERATOR.name + "(이하 ‘회사’)은 개인정보 보호법에 따라 이용자의 개인정보를 보호하고, 이와 관련한 고충을 신속하게 처리하기 위해 다음과 같이 처리방침을 공개합니다.", () => U.compare(nx("email")).concat(PRIVACY, older));
  const contact = doc("문의", "", [
    ["문의 창구", [U.active() ? "문의 이메일: " + nx("email") : "문의 이메일: " + OPERATOR.email + ". 문의 창구가 마련되면 이 화면에 안내합니다."]],
    ["운영자", [OPERATOR.name + " · 대표: " + (U.active() ? nx("rep") : OPERATOR.rep)]]
  ]);
  /* ---------- 관리자(개발자) 데이터 화면: #admin ----------
     admins/{uid} 문서가 있는 계정만 볼 수 있습니다(서버 규칙으로 막음). 이름·이메일은 보여 주지 않고 가명 번호(P-xxxxxx)로 표시합니다.
     지금 연구 활용에 동의한 사람의 자료만 받아 옵니다. 전체 가입자 수는 Firebase 콘솔의 Authentication 에서 봅니다. */
  const admin = (() => {
    let rows = null, pid = {};
    const hash = async (s) => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("onoff:" + s)); return "P-" + Array.from(new Uint8Array(b)).slice(0, 3).map((x) => x.toString(16).padStart(2, "0")).join(""); };
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const mins = (ms) => { const m = Math.round((ms || 0) / 60000); return m >= 60 ? Math.floor(m / 60) + "시간 " + (m % 60) + "분" : m + "분"; };
    const card = (label, value, sub) => `<div class="adm-card"><span>${esc(label)}</span><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
    const bars = (items, max) => `<div class="adm-bars">${items.map(([k, v, note]) => `<div class="adm-bar"><span>${esc(k)}</span><i style="width:${max && v ? Math.max(2, Math.round((v / max) * 100)) : 0}%"></i><b>${esc(note != null ? note : v)}</b></div>`).join("")}</div>`;
    const GOAL = { happiness: "행복", stress: "스트레스", growth: "성장", relation: "관계", self: "자기이해", fun: "재미" };
    const days = (l) => (Array.isArray(l && l.days) ? l.days.length : 0);   // 12-27 이용자가 보낸 기록의 모양을 믿지 않음: 배열일 때만 셈(글자가 화면에 그대로 섞여 들어가던 틈)
    const maze = (r) => r.gameData.maze || null, maul = (r) => r.gameData.maul || null;
    const csvq = (v) => { let s = String(v == null ? "" : v); if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

    function body() {
      const all = rows, R = all.filter((r) => r.research), N = all.length;
      const week = Date.now() - 7 * 864e5, recent = all.filter((r) => r.createdAt >= week).length;
      const goals = {}; all.forEach((r) => r.goals.forEach((g) => { goals[g] = (goals[g] || 0) + 1; }));
      const gMax = Math.max(1, ...Object.values(goals));
      // 인내의 미로: 단계별로 완주한 사람 수(연구 동의자)
      const MZ = R.map(maze).filter(Boolean), stageClear = Array.from({ length: 20 }, (_, i) => MZ.filter((m) => m.best && m.best[i] && m.best[i].clears > 0).length);
      const mzT = MZ.reduce((a, m) => { const t = m.totals || {}; a.tries += t.tries || 0; a.clears += t.clears || 0; a.crashes += t.crashes || 0; a.ms += t.playMs || 0; return a; }, { tries: 0, clears: 0, crashes: 0, ms: 0 });
      const ML = R.map(maul).filter(Boolean), mlT = ML.reduce((a, m) => { a.br += m.breaths || 0; a.rel += m.released || 0; a.zen += m.zenTaps || 0; a.days += days(m); return a; }, { br: 0, rel: 0, zen: 0, days: 0 });
      const AU = R.filter((r) => r.saves.autelia), auAvg = AU.length ? Math.round(AU.reduce((a, r) => a + (r.saves.autelia.percent || 0), 0) / AU.length) : 0;
      const table = R.map((r) => { const m = maze(r) || {}, t = m.totals || {}, l = maul(r) || {}, a = r.saves.autelia;
        return `<tr><td><code>${pid[r.uid]}</code></td><td>${esc(r.joined)}</td><td>${esc(r.gender || "-")}</td><td>${r.sensitive ? "동의" : "-"}</td>
          <td>${a ? esc(a.label) + " · " + (a.percent | 0) + "%" : "-"}</td>
          <td>${maze(r) ? `${(m.unlocked | 0) + 1}단계 · 완주 ${t.clears | 0} · 실패 ${t.crashes | 0} · ${mins(t.playMs)}` : "-"}</td>
          <td>${maul(r) ? `호흡 ${l.breaths | 0} · 풍선 ${l.released | 0} · ${days(l)}일` : "-"}</td></tr>`; }).join("");
      return `
        <section class="adm-grid">${card("연구 활용 동의", N + "명", "최근 7일 가입 +" + recent)}${card("민감정보도 동의", all.filter((r) => r.sensitive).length + "명", "연구 동의자의 " + pct(all.filter((r) => r.sensitive).length, N) + "%")}</section>
        <p class="note">연구에 동의하지 않은 분의 정보는 이 화면에서 볼 수 없어요. 전체 가입자 수는 Firebase 콘솔의 Authentication에서 확인해 주세요.</p>
        <section class="panel adm-sec"><h2>이용 목표 <small>연구 동의자 기준${U.active() ? ", 성별·이용 목표에도 동의한 분만" : ""}</small></h2>${Object.keys(goals).length ? bars(Object.entries(goals).sort((a, b) => b[1] - a[1]).map(([k, v]) => [GOAL[k] || k, v, v + "명"]), gMax) : "<p>아직 없습니다.</p>"}</section>
        <section class="panel adm-sec"><h2>게임별 요약 <small>연구 동의자 ${R.length}명 기준</small></h2>
          <div class="adm-grid">${card("아우텔리아 참여", AU.length + "명", "평균 진행 " + auAvg + "%")}${card("인내의 미로 참여", MZ.length + "명", "시도 " + mzT.tries + " · 완주 " + mzT.clears + " · 실패 " + mzT.crashes)}${card("미로 누적 플레이", mins(mzT.ms), MZ.length ? "1인 평균 " + mins(mzT.ms / MZ.length) : "")}${card("마율 참여", ML.length + "명", "호흡 " + mlT.br + " · 풍선 " + mlT.rel + " · 방문 " + mlT.days + "일")}</div>
          <h3 style="margin-top:20px">인내의 미로: 단계별 완주한 사람 수</h3>${MZ.length ? bars(stageClear.map((v, i) => [(i + 1) + "단계", v, v + "명"]), Math.max(1, MZ.length)) : "<p>아직 기록이 없습니다.</p>"}</section>
        <section class="panel adm-sec"><div class="adm-head"><h2>참여자별 기록 <small>연구 동의자만 · 가명 번호</small></h2><button class="btn sm" type="button" id="adm-csv" ${R.length ? "" : "disabled"}>CSV 내려받기</button></div>
          ${R.length ? `<div class="adm-table"><table><thead><tr><th>번호</th><th>가입일</th><th>성별</th><th>민감정보</th><th>아우텔리아</th><th>인내의 미로</th><th>마율</th></tr></thead><tbody>${table}</tbody></table></div>` : "<p>연구 활용에 동의한 참여자가 아직 없습니다.</p>"}</section>
        <div class="adm-head" style="margin:28px 0 12px"><h2 style="font-size:var(--fs-xl)">행동 기록 분석 <small>연구 동의자 · 최근 기록 1인 최대 3000건</small></h2><button class="btn sm" type="button" id="adm-ev-csv">행동 기록 원자료 CSV</button></div>
        ${analytics(R)}`;
    }
    /* ---------- 행동 기록 분석(연구 동의자의 events) ---------- */
    const DAY = 864e5, dayKey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const r1 = (x) => Math.round(x * 10) / 10;
    const GN = { autelia: "아우텔리아", maze: "인내의 미로", maul: "마율" };
    const tbl = (head, rws) => `<div class="adm-table"><table style="min-width:0"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rws.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    function analytics(R) {
      const users = R.filter((r) => r.events && r.events.length), all = [];
      users.forEach((r) => r.events.forEach((e) => all.push(Object.assign({ uid: r.uid }, e))));
      if (!all.length) return `<section class="panel adm-sec"><p>아직 쌓인 행동 기록이 없어요. 연구 활용에 동의한 가입 계정이 게임을 하면 여기에 쌓여요.</p></section>`;
      const now = Date.now(), ofType = (g, t) => all.filter((e) => e.game === g && e.type === t);
      // 1) 회기
      const ends = ofType("platform", "session_end"), starts = ofType("platform", "session_start");
      const sesRows = ["autelia", "maze", "maul"].map((g) => { const s = ends.filter((e) => e.data.game === g), v = s.map((e) => (e.data.visible_ms || 0) / 60000);
        return [GN[g], s.length + "회", new Set(s.map((e) => e.uid)).size + "명", r1(avg(v)) + "분", r1(median(v)) + "분", r1(v.reduce((a, b) => a + b, 0)) + "분"]; });
      const hours = Array(8).fill(0); starts.forEach((e) => { if (typeof e.data.hour === "number") hours[Math.floor(e.data.hour / 3)]++; });
      const wd = Array(7).fill(0); starts.forEach((e) => { if (typeof e.data.weekday === "number") wd[e.data.weekday]++; });
      const WD = ["일", "월", "화", "수", "목", "금", "토"];
      // 2) 재방문(활동한 날 기준)
      const ret = users.map((r) => { const days = new Set(r.events.map((e) => dayKey(e.t))).size, first = Math.min(...r.events.map((e) => e.t));
        return { days, d1: now - first >= DAY ? r.events.some((e) => e.t >= first + DAY) : null, d7: now - first >= 7 * DAY ? r.events.some((e) => e.t >= first + 7 * DAY) : null }; });
      const rate = (k) => { const a = ret.filter((x) => x[k] !== null); return a.length ? Math.round((a.filter((x) => x[k]).length / a.length) * 100) + "%" : "-"; };
      const rateN = (k) => { const a = ret.filter((x) => x[k] !== null); return a.length ? a.length + "명 중" : "아직 해당자 없음"; };
      // 3) 인내의 미로: 학습 곡선·끈기·이탈 깔때기
      const mz = ofType("maze", "stage_end"), fail = (e) => !!e.data.result && e.data.result !== "clear";
      const byUser = {}; mz.forEach((e) => (byUser[e.uid] = byUser[e.uid] || []).push(e));
      const B = [[1, 3], [4, 6], [7, 10], [11, 20], [21, 1e9]], curve = B.map(() => ({ over: [], fail: [], restless: [], ms: [] }));
      Object.values(byUser).forEach((list) => list.sort((a, b) => a.t - b.t).forEach((e, i) => { const k = B.findIndex(([a, b]) => i + 1 >= a && i + 1 <= b), c = curve[k], d = e.data;
        c.over.push(d.over_safe_ratio || 0); c.fail.push(fail(e) ? 1 : 0); if (d.zone_ms) c.restless.push((d.zone_restless_ms || 0) / d.zone_ms); if (d.result === "clear") c.ms.push((d.duration_ms || 0) / 1000); }));
      const curveRows = B.map(([a, b], k) => { const c = curve[k]; return [b > 1e8 ? a + "번째~" : a + "~" + b + "번째", c.over.length + "회", Math.round(avg(c.over) * 100) + "%", Math.round(avg(c.fail) * 100) + "%", c.restless.length ? Math.round(avg(c.restless) * 100) + "%" : "-", c.ms.length ? r1(avg(c.ms)) + "초" : "-"]; }).filter((r) => r[1] !== "0회");
      const funnel = Array.from({ length: 20 }, (_, s) => { const at = mz.filter((e) => e.data.stage === s + 1); return { users: new Set(at.map((e) => e.uid)).size, tries: at.length, fails: at.filter(fail).length }; });
      const fMax = Math.max(1, ...funnel.map((f) => f.users)), lastStage = funnel.reduce((m, f, i) => (f.tries ? i : m), 0);
      const fails = mz.filter(fail).length, retries = mz.filter((e) => e.data.prev_result && e.data.prev_result !== "clear" && e.data.same_stage_retry), gaps = retries.map((e) => (e.data.retry_gap_ms || 0) / 1000).filter((x) => x > 0);
      // 4) 마율
      const br = ofType("maul", "breath_session"), brDone = br.filter((e) => e.data.ended !== "stopped_mid_cycle" && (e.data.cycles || 0) >= 1);
      const pat = {}; br.forEach((e) => { const k = e.data.pattern || "?"; pat[k] = (pat[k] || 0) + 1; });
      const tabs = { bubble: 0, breath: 0, zen: 0 }; ofType("maul", "tab_visit").forEach((e) => { if (e.data.tab in tabs) tabs[e.data.tab] += e.data.dwell_ms || 0; });
      const tabSum = Math.max(1, tabs.bubble + tabs.breath + tabs.zen), PN = { "478": "4-7-8", box: "박스", easy: "편안한" };
      // 5) 아우텔리아
      const au = all.filter((e) => e.game === "autelia"), auUsers = new Set(au.map((e) => e.uid));
      const maxLv = {}; au.forEach((e) => { const l = e.type === "level_up" ? e.data.to : e.data.level; if (typeof l === "number") maxLv[e.uid] = Math.max(maxLv[e.uid] || 1, l); });
      const lvRows = [[1, 1], [2, 4], [5, 9], [10, 14], [15, 99]].map(([a, b]) => [a === b ? "Lv." + a : b > 50 ? "Lv." + a + " 이상" : "Lv." + a + "~" + b, Object.values(maxLv).filter((l) => l >= a && l <= b).length]);
      const proStart = new Set(au.filter((e) => e.type === "prologue_scene").map((e) => e.uid)), proDone = new Set(au.filter((e) => e.type === "prologue_done").map((e) => e.uid));
      const ms = au.filter((e) => e.type === "mission"), msc = (s) => ms.filter((e) => e.data.state === s).length;
      const eff = ms.map((e) => e.data.efficacy).filter((x) => typeof x === "number");
      return `
        <section class="panel adm-sec"><h2>회기 <small>게임을 한 번 연 것 · 화면을 실제로 본 시간 기준</small></h2>
          ${tbl(["게임", "회기 수", "참여자", "평균 길이", "중앙값", "누적"], sesRows)}
          <div class="adm-duo"><div><h3>시간대별 시작</h3>${bars(hours.map((v, i) => [i * 3 + "~" + (i * 3 + 3) + "시", v, v + "회"]), Math.max(1, ...hours))}</div>
          <div><h3>요일별 시작</h3>${bars(wd.map((v, i) => [WD[i], v, v + "회"]), Math.max(1, ...wd))}</div></div></section>
        <section class="panel adm-sec"><h2>재방문 <small>처음 기록된 날 기준</small></h2>
          <div class="adm-grid">${card("다음 날 이후 다시 옴", rate("d1"), rateN("d1"))}${card("7일 뒤에도 옴", rate("d7"), rateN("d7"))}${card("1인 평균 활동일", r1(avg(ret.map((x) => x.days))) + "일")}${card("기록이 있는 참여자", users.length + "명")}</div></section>
        <section class="panel adm-sec"><h2>인내의 미로 <small>시도 ${mz.length}회</small></h2>
          <h3>학습 곡선: 시도가 쌓일수록 달라지는지</h3>
          ${curveRows.length ? tbl(["몇 번째 시도", "시도 수", "과속 비율", "실패율", "숨 원에서 못 멈춘 비율", "완주 시간"], curveRows) : "<p>아직 없습니다.</p>"}
          <p style="font-size:12px;color:var(--ink-2)">과속 비율은 안전 속도를 넘긴 시간의 비율(충동 조절 지표), 숨 원에서 못 멈춘 비율은 숨 원 안에서 움직인 시간의 비율이에요. 시도가 쌓일수록 줄어들면 조절이 나아진 것으로 볼 수 있어요.</p>
          <div class="adm-grid">${card("실패 뒤 같은 단계 재도전", fails ? Math.min(100, Math.round((retries.length / fails) * 100)) + "%" : "-", "실패 " + fails + "회 중 " + retries.length + "회")}${card("재도전까지 걸린 시간", gaps.length ? r1(median(gaps)) + "초" : "-", "중앙값 · 짧을수록 바로 다시 도전")}</div>
          <h3>단계별로 도달한 사람 수 (이탈 깔때기)</h3>${mz.length ? bars(funnel.slice(0, lastStage + 1).map((f, i) => [(i + 1) + "단계", f.users, f.users + "명" + (f.tries ? " · 실패 " + Math.round((f.fails / f.tries) * 100) + "%" : "")]), fMax) : "<p>아직 없습니다.</p>"}</section>
        <section class="panel adm-sec"><h2>마율</h2>
          <div class="adm-grid">${card("호흡 회기", br.length + "회", "끝까지 한 비율 " + (br.length ? Math.round((brDone.length / br.length) * 100) : 0) + "%")}${card("회기당 호흡 수", r1(avg(br.map((e) => e.data.cycles || 0))) + "회")}${card("호흡 회기 길이", r1(avg(br.map((e) => (e.data.duration_ms || 0) / 60000))) + "분", "평균")}${card("배경음 켠 비율", br.length ? Math.round((br.filter((e) => e.data.bgm_on).length / br.length) * 100) + "%" : "-")}</div>
          <div class="adm-duo"><div><h3>호흡법</h3>${Object.keys(pat).length ? bars(Object.entries(pat).map(([k, v]) => [PN[k] || k, v, v + "회"]), Math.max(1, ...Object.values(pat))) : "<p>아직 없습니다.</p>"}</div>
          <div><h3>기능별 머문 시간</h3>${bars([["걱정 풍선", tabs.bubble], ["호흡 정원", tabs.breath], ["젠 물결", tabs.zen]].map(([k, v]) => [k, v, Math.round((v / tabSum) * 100) + "%"]), tabSum)}</div></div></section>
        <section class="panel adm-sec"><h2>아우텔리아 <small>참여자 ${auUsers.size}명</small></h2>
          <div class="adm-grid">${card("프롤로그 완료", proStart.size ? Math.round((proDone.size / proStart.size) * 100) + "%" : "-", proDone.size + " / " + proStart.size + "명")}${card("퀘스트 완료", au.filter((e) => e.type === "quest_done").length + "회", "수락 " + au.filter((e) => e.type === "quest_start").length + "회")}${card("쓰러짐", au.filter((e) => e.type === "died").length + "회")}${card("일상 미션 완료", msc("done") + "회", "일부 " + msc("partial") + " · 건너뜀 " + msc("skip") + (eff.length ? " · 효능감 평균 " + r1(avg(eff)) : ""))}</div>
          <h3>도달한 최고 레벨</h3>${bars(lvRows.map(([k, v]) => [k, v, v + "명"]), Math.max(1, ...lvRows.map((x) => x[1])))}</section>`;
    }
    const isoOf = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toISOString(); };   // 엉뚱한 시각 한 건 때문에 내려받기 전체가 멈추지 않게
    function eventsCsv() {
      const head = ["번호", "게임", "종류", "시각", "회기", "내용(JSON)"], lines = [];
      rows.filter((r) => r.research && r.events).forEach((r) => r.events.forEach((e) => lines.push([pid[r.uid], e.game, e.type, isoOf(e.t), e.sid, JSON.stringify(e.data)].map(csvq).join(","))));
      return "﻿" + [head.join(",")].concat(lines).join("\r\n");
    }
    function csv() {
      const head = ["번호", "가입일", "성별", "민감정보동의", "아우텔리아_진행", "아우텔리아_퍼센트", "미로_열린단계", "미로_시도", "미로_완주", "미로_실패", "미로_플레이분", "미로_전체완주", "마율_호흡", "마율_풍선", "마율_명상탭", "마율_방문일수"];
      const lines = rows.filter((r) => r.research).map((r) => { const m = maze(r) || {}, t = m.totals || {}, l = maul(r) || {}, a = r.saves.autelia || {};
        return [pid[r.uid], r.joined, r.gender, r.sensitive ? "Y" : "N", a.label || "", a.percent == null ? "" : a.percent, maze(r) ? (m.unlocked | 0) + 1 : "", t.tries || 0, t.clears || 0, t.crashes || 0, Math.round((t.playMs || 0) / 60000), t.allClears || 0, l.breaths || 0, l.released || 0, l.zenTaps || 0, days(l)].map(csvq).join(","); });
      return "﻿" + [head.join(",")].concat(lines).join("\r\n");
    }
    return {
      render() {
        return `<div class="wrap page adm"><div class="play-bar"><h1>관리자 대시보드</h1><button class="btn ghost sm" type="button" id="adm-reload">새로 불러오기</button></div>
          <p class="note">이 화면은 지정된 관리자 계정만 볼 수 있어요. 이름·이메일은 보이지 않고, 개인별 기록은 연구 활용에 동의한 분만 가명 번호로 보여 줍니다. ${U.noticed() ? "게임 개선용 통계는 여러 명을 합친 숫자만 보여 주며 연구에 쓰지 않습니다. " : ""}내려받은 파일은 연구 목적 외로 쓰거나 외부에 공유하지 마세요.</p>
          <div id="adm-body"><p>불러오는 중…</p></div></div>`;
      },
      async mount(root) {
        const box = root.querySelector("#adm-body");
        const load = async () => {
          box.innerHTML = "<p>불러오는 중…</p>";
          if (!CLOUD()) { box.innerHTML = '<div class="panel"><p>서버에 연결되지 않은 시제품 화면에서는 관리자 데이터를 볼 수 없어요.</p></div>'; return; }
          if (!(await OnOff.Cloud.isAdmin())) {
            box.innerHTML = `<div class="panel" style="display:grid;gap:10px"><h2>관리자 권한이 없는 계정이에요</h2><p>관리자로 등록하려면 아래 계정 번호(UID)를 Firebase 콘솔의 <code>admins</code> 모음에 문서 이름으로 추가해야 해요.</p><p><code>${esc(S.user ? S.user.id : "")}</code></p></div>`;
            return;
          }
          try {
            rows = await OnOff.Cloud.adminLoad(); pid = {};
            for (const r of rows) pid[r.uid] = await hash(r.uid);
            rows.sort((a, b) => b.createdAt - a.createdAt);
            const two = U.noticed();   // 이용 기록을 알리기 시작한 뒤에만 두 칸으로 나눔
            if (two) box.innerHTML = `<div class="us-tabs" role="tablist" aria-label="관리자 화면 구분"><button type="button" role="tab" id="us-tab-use" aria-controls="us-use" aria-selected="true">게임 개선용 통계</button><button type="button" role="tab" id="us-tab-res" aria-controls="us-res" aria-selected="false" tabindex="-1">연구 자료 <small>동의한 분만</small></button></div><div id="us-use" role="tabpanel" aria-labelledby="us-tab-use"></div><div id="us-res" role="tabpanel" aria-labelledby="us-tab-res" hidden>${body()}</div>`;
            else box.innerHTML = body();
            if (two) {
              const tabs = [...box.querySelectorAll('[role="tab"]')], pick = (t, focus) => tabs.forEach((x) => { const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; box.querySelector("#" + x.getAttribute("aria-controls")).hidden = !on; if (on && focus) x.focus(); });
              tabs.forEach((t, i) => { t.addEventListener("click", () => pick(t)); t.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); pick(tabs[1 - i], true); } }); });
              const use = box.querySelector("#us-use"); if (J.on()) use.innerHTML = '<div id="us-join"></div><div id="us-main"></div>';
              OnOff.UsageDash.mount(J.on() ? use.lastElementChild : use, rows); if (J.on()) J.statsBox(use.firstElementChild);
            }
            const save = (text, name) => { const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
            const b = box.querySelector("#adm-csv"); if (b) b.addEventListener("click", () => save(csv(), "onoff-admin"));
            const be = box.querySelector("#adm-ev-csv"); if (be) be.addEventListener("click", () => save(eventsCsv(), "onoff-events"));
          } catch (e) {
            console.warn("관리자 데이터 불러오기 실패", e);
            box.innerHTML = '<div class="panel"><p>데이터를 불러오지 못했어요. 서버 보안 규칙이 게시되었는지 확인해 주세요.</p></div>';
          }
        };
        root.querySelector("#adm-reload").addEventListener("click", load);
        load();
      }
    };
  })();

  const notfound = { render() { return `<div class="wrap page"><div class="page-narrow"><div class="panel"><h1>찾을 수 없는 화면입니다</h1><p>주소가 바뀌었거나 아직 없는 화면입니다.</p><div><button class="btn" type="button" data-action="go" data-to="home">홈으로</button></div></div></div></div>`; } };

  // 시행일을 기준으로 예전 화면과 새 화면 중 하나를 고름
  const pick = (a, b) => { let v = a; return { render(c) { v = U.active() ? b : a; return v.render(c); }, mount(r, c) { if (v.mount) return v.mount(r, c); }, unmount() { if (v.unmount) v.unmount(); } }; };
  const signupJoin = J.signup({ cooldown, sensitive: () => consentTable(SENSITIVE), research: () => `<ol>${RN.detail.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join("")}</ol>` });   // 새 가입(js/join.js). 그 스위치가 켜진 뒤에만
  const signupAny = pick(signup, signupNew), signupNow = { v: signupAny, render(c) { this.v = J.on() ? signupJoin : signupAny; return this.v.render(c); }, mount(r, c) { return this.v.mount(r, c); }, unmount() { if (this.v.unmount) this.v.unmount(); } };
  return { home, games, about, login: pick(login, loginNew), reset: pick(reset, resetNew), signup: signupNow, verify, account, mypage, intro, play, space, admin, terms, privacy, contact, notfound, GATED: { mypage: true } };
})();
