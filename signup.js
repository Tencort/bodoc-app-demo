/**
 * Role: 보닥 앱 데모의 홈 이전 플로우 — 카카오 로그인 동의부터 본인확인·가입 완료·추가정보·마이데이터 약관·앱 비밀번호,
 *       보험사 연결(카카오 인증서)·연결 결과·서비스 선택까지 클릭으로 넘어가게 그린다
 * Key Features: 해시 라우터(밀기/돌아오기 애니메이션), 바텀시트·확인 팝업, 숫자 키패드, 인증번호 타이머, 로딩 화면 자동 진행
 * Dependencies: data.js(window.BODOC — 이름·가입 보험), style.css·screens2.css(폰 셸·공통), signup.css, img/su_*.webp(녹화 크롭)
 * Notes: 사용자 실기기 녹화(2026-11-30 「휴대폰 목업.mp4」) 순서를 따른다. 공개 저장소에 배포되므로 녹화 속 실제 이메일·전화번호·
 *        생년월일은 쓰지 않고 더미 값(DUMMY)만 쓴다. 문자 수신 팝업·지문 인증 같은 휴대폰 시스템 화면과 가입 직후 AI 상담 채팅은 뺐다.
 *        경로 — #kakao #verify #done #survey #mdterms #pw #pw2 (→ index.html#homenew) / #connect #terms #terms2 #linking #kcert #kdone #linking2 #result #select (→ index.html#home)
 */
(function () {
  const D = window.BODOC;
  // 이름은 데모앱(app.js)과 같은 규칙 — ?p= 프로필·?name= 이 기기에 기억된 값을 쓴다
  let name = D.userName;
  let hidden = [];
  try {
    const qs = new URLSearchParams(location.search);
    // 직접 연 주소(login.html?p=park 등)의 프로필도 데모앱과 같이 기기에 기억해 둔다
    if (qs.get('p') && D.profiles[qs.get('p')]) localStorage.setItem('bodocProfile', qs.get('p'));
    if (qs.get('name')) localStorage.setItem('bodocName', qs.get('name'));
    const prof = D.profiles[qs.get('p') || localStorage.getItem('bodocProfile')];
    name = qs.get('name') || localStorage.getItem('bodocName') || (prof && prof.name) || name;
    if (prof && prof.policies) D.policies = prof.policies;
    hidden = (prof && prof.hidden) || [];
  } catch (e) { /* 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)는 기본 이름으로 */ }

  // 녹화 속 실제 값 대신 쓰는 더미 개인정보 — 공개 배포본이라 실제 값 금지
  const DUMMY = { email: 'bodoc_demo@kakao.com', birth: '900101', sex: '1', phone: '01012345678', otp: '482913' };
  const $screen = document.getElementById('screen');
  const st = { telco: '', otpOn: false, otp: '', answers: {}, pw: '', pw2: '' };

  // ---------- 조각 ----------
  const chev = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="#494d53" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const backIco = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="#1d2024" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const closeIco = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const check = (on) => `<span class="su-chk${on ? ' on' : ''}"><svg viewBox="0 0 24 24" fill="none"><path d="M6 12.5l4 4 8-9" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  const yck = '<span class="su-yck"><svg viewBox="0 0 24 24" fill="none"><path d="M6 12.5l4 4 8-9" stroke="#191600" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  // 상단 바 — 본인 확인만 파란 화살표(녹화 그대로), 나머지는 검은 꺾쇠
  const bar = (title, kind) => {
    if (kind === 'blue') return `<div class="su-bar"><button data-act="back" class="su-bk blue"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M20 12H5m6-6l-6 6 6 6" stroke="#16c5ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 class="big">${title}</h2></div>`;
    // 서비스 선택 화면만 닫기 버튼이 오른쪽(녹화 그대로)
    if (kind === 'xr') return `<div class="su-bar" style="justify-content:flex-end"><button data-act="${title}" class="su-bk">${closeIco}</button></div>`;
    if (kind === 'x') return `<div class="su-bar"><button data-act="${title}" class="su-bk">${closeIco}</button></div>`;
    return `<div class="su-bar"><button data-act="back" class="su-bk">${backIco}</button><h2>${title}</h2></div>`;
  };
  const foot = (label, act, on = true, extra = '') => `<div class="su-foot">${extra}<button class="su-btn${on ? '' : ' off'}" data-act="${on ? act : ''}">${label}</button></div>`;
  const view = (inner, cls = '') => `<div class="view su ${cls}">${inner}</div>`;
  const insurers = () => [...new Set(D.policies.map((p) => p.insurer))];
  const logo = (ins) => (D.logos[ins] ? `<img class="su-logo" src="img/${D.logos[ins]}.png" alt="">` : '<span class="su-logo"></span>');
  const pad2 = (n) => String(n).padStart(2, '0');
  const stamp = () => { const d = new Date(Date.now() + 5 * 60000); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; };

  // ---------- 화면 ----------
  // 카카오 로그인 동의 — 카카오 계정 화면(이메일은 더미)
  function vKakao() {
    return view(`<div class="kk-wrap">
      <div class="kk-logo">kakao</div>
      <div class="kk-box"><div class="kk-app"><img src="img/su_app_icon.webp" alt=""><b>보닥</b><span>아이지넷</span></div>
        <div class="kk-mail">${DUMMY.email}</div></div>
      <div class="kk-box kk-terms">
        <h4>카카오 로그인 동의</h4><p>보닥 서비스 이용을 위해 회원번호와 함께 개인정보가 제공됩니다.</p>
        <div class="kk-row">${'<i>✓</i>'}(필수) 카카오 개인정보 제3자 제공 동의${chev}</div>
        <p class="kk-sub">카카오계정(이메일), 성별, 카카오계정(전화번호), 출생 연도, 생일, 이름</p>
        <hr>
        <h4>보닥 서비스 동의</h4><p>보닥 서비스 이용을 위해 설정한 동의항목입니다.</p>
        <div class="kk-row"><i>✓</i>(필수) 서비스 이용약관${chev}</div>
        <div class="kk-row"><i>✓</i>(필수) 개인정보 수집·이용 동의${chev}</div>
        <hr>
        <h4>안내사항</h4><p class="kk-note">· 본 서비스는 카카오계정을 통한 로그인 기능을 활용하고 있습니다. 서비스 제공에 대한 책임은 해당 서비스 제공자에게 있습니다.</p>
      </div>
      <button class="kk-go" data-act="go:verify">동의하고 계속하기</button>
      <button class="kk-cancel" data-act="back">취소</button></div>`, 'kk');
  }
  // 본인 확인 — 통신사를 고르면 인증하기가 켜지고, 동의 시트 → 인증번호 입력 단계로 바뀐다
  function vVerify() {
    const dis = st.otpOn ? ' dis' : '';
    const otp = st.otpOn ? `<div class="su-in otp${st.otp ? ' filled' : ''}" data-act="otp-fill"><span>${st.otp || '인증번호 6자리'}</span><em id="otp-t">02:59</em><b>재요청</b></div>
      <p class="su-help">인증번호 문자가 오지 않나요? <span>?</span></p>` : '';
    const btn = st.otpOn ? foot('확인하기', 'go:done', !!st.otp) : foot('인증하기', 'vagree', !!st.telco);
    return view(`${bar('본인 확인', 'blue')}<div class="scroll su-body">
      <div class="su-hero"><h3 class="reg">본인확인을 위해<br>인증을 진행해주세요.</h3><img src="img/su_avatar.webp" alt=""></div>
      <div class="su-info"><i>i</i><span>입력하신 전화번호는 저장되지 않습니다.<br>본인 명의 휴대폰만 인증 가능합니다.</span></div>
      <div class="su-in${dis}">${name}</div>
      <div class="su-rrn"><div class="su-in${dis}">${DUMMY.birth}</div><span class="dash">–</span><div class="su-in one${dis}">${DUMMY.sex}</div><span class="dots">●●●●●●</span></div>
      <div class="su-in tel${dis}" data-act="${st.otpOn ? '' : 'telco'}"><span class="tc${st.telco ? ' on' : ''}">${st.telco || '통신사'}<svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></span>${DUMMY.phone}</div>
      ${otp}</div>${btn}`);
  }
  function vDone() {
    return view(`<div class="scroll su-body done">
      <h3 class="done-t">${name}님,<br><em>가입이 완료</em>되었습니다.</h3>
      <p class="su-sub">이제 보닥의 <b>보험, 건강 서비스</b>를 이용하실 수 있어요.</p>
      <div class="done-card"><img src="img/su_doctor_clip.webp" alt="">
        <div class="box"><b>가입한 보험료, 보장 내역이<br>괜찮은지 확인해 볼까요?</b><p>내 보험을 불러오고 진단을 시작해 보세요.<br>보장 내역을 확인하려면 마이데이터 연결이 필요해요.</p></div></div>
      </div>${foot('보험 진단받기', 'go:survey', true)}<button class="su-link" data-act="home-new">홈으로 가기</button>`, 'has-link');
  }
  const QS = [
    ['평소 운전을 하시나요?', ['예', '아니오']], ['결혼은 하셨나요?', ['예', '아니오']], ['자녀는 있으신가요?', ['예', '아니오']],
    ['본인 혹은 배우자가 출산예정이세요?', ['예', '아니오']],
    ['거주 지역을 선택해 주세요.', ['서울특별시', '경기도', '인천광역시', '부산광역시', '대구광역시', '광주광역시', '대전광역시', '울산광역시', '세종시', '강원도', '충청북도', '충청남도', '전라북도', '전라남도', '경상북도', '경상남도', '제주도']],
  ];
  const JOBS = [['비위험군', '사무직, IT분야, 전문직, 종교인, 주부, 학생 등'], ['중위험군', '영업직, 자영업, 기술&기능 현장직 등'], ['고위험군', '단순노무, 군인, 경찰, 소방관, 농축업, 어업 등']];
  function vSurvey() {
    const radio = (q, v) => `<button class="su-radio${st.answers[q] === v ? ' on' : ''}" data-ans="${q}|${v}"><i></i>${v}</button>`;
    const qs = QS.map(([t, opts], q) => `<div class="sv-q"><h4>${q + 1}. ${t}</h4><div class="sv-opts">${opts.map((v) => radio(q, v)).join('')}</div></div>`).join('');
    const jobs = JOBS.map(([t, d]) => `<button class="sv-job${st.answers[5] === t ? ' on' : ''}" data-ans="5|${t}"><i></i><div><b>${t}</b><span>${d}</span></div></button>`).join('');
    const all = Object.keys(st.answers).length === 6;
    return view(`${bar('마이데이터 연결')}<div class="scroll su-body sv">
      <div class="sv-top"><p>정확한 보험 분석과 진단 및 추천을 위해<br>추가정보 입력이 필요합니다.</p><img src="img/su_doctor_small.webp" alt=""></div>
      ${qs}<div class="sv-q"><h4>6. 직업군을 선택해주세요.</h4>${jobs}</div></div>${foot('완료', 'survey-ok', all)}`);
  }
  function vMdTerms() {
    return view(`${bar('약관 동의')}<div class="scroll su-body">
      <h3 class="md-t">마이데이터 서비스로<br><em>내 보험 관리</em>해 보세요</h3>
      <p class="su-sub">보닥은 마이데이터를 통해 흩어진 보험정보를 통합 조회하고<br>나에게 꼭 맞는 보험관리를 도와드려요.</p>
      <div class="md-row">(필수) 보닥(마이데이터) 서비스 이용약관${chev}</div>
      <div class="md-row">(필수) 개인(신용)정보수집·이용 동의${chev}</div>
      <ul class="md-note"><li>소중한 내 정보를 위해 마이데이터 서비스 가입은 충분히 검토해주세요.</li><li>잘 이용하지 않는 서비스는 언제든지 정보 삭제 및 탈퇴를 할 수 있어요.</li>
        <li>가입하신 마이데이터 서비스는 <u>마이데이터 종합포털</u>에서 확인할 수 있어요.</li><li>개인정보 관련 내용은 <u>개인정보처리방침</u>을 확인해주세요.</li></ul>
      </div>${foot('동의하고 시작하기', 'go:pw')}`);
  }
  // 앱 비밀번호 — 6자리를 누르면 확인 화면으로, 확인까지 끝나면 미연결 홈
  function vPw(confirm) {
    const v = confirm ? st.pw2 : st.pw;
    const dots = [0, 1, 2, 3, 4, 5].map((i) => `<i class="${i < v.length ? 'on' : ''}"></i>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', ''].map((k) => k === 'del'
      ? '<button data-key="del" class="del"><svg width="22" height="16" viewBox="0 0 22 16"><path d="M6 0h14a2 2 0 012 2v12a2 2 0 01-2 2H6L0 8z" fill="#45c7f7"/><path d="M10 5l6 6m0-6l-6 6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></button>'
      : `<button data-key="${k}"${k ? '' : ' disabled'}>${k}</button>`).join('');
    return view(`${bar('home-new', 'x')}<div class="pw-top"><h3>앱 비밀번호 ${confirm ? '확인' : '설정'}</h3><div class="pw-dots">${dots}</div>
      <button class="pw-later" data-act="home-new">나중에 설정</button>
      <div class="pw-auto"><span class="pw-tog${confirm ? '' : ' on'}"><svg viewBox="0 0 24 24" fill="none"><path d="M6 12.5l4 4 8-9" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>자동 로그인 사용</div><span class="pw-q">?</span></div>
      <div class="pw-keys" data-pw="${confirm ? 2 : 1}">${keys}</div>`, 'pw');
  }
  function vConnect() {
    return view(`${bar('보험사 연결')}<div class="scroll su-body">
      <h3>보험사 연결 방식을<br>선택해 주세요.</h3><p class="su-sub">가입한 보험이 있는 보험사만 연결됩니다.</p>
      <img class="cn-ph" src="img/su_connect_ph.webp" alt=""></div>
      <div class="su-foot two"><button class="su-btn" data-act="certsheet">한 번에 연결하기</button><button class="su-btn soft" data-act="toast:금융사 직접 선택은 프로토타입 범위 밖이에요">금융사 직접 선택</button></div>`);
  }
  function vTerms() {
    return view(`${bar('약관 동의')}<div class="scroll su-body">
      <h3>${name}님의<br>보험을 확인하기 위한 동의예요.</h3><hr class="tm-hr">
      <p class="tm-p">나의 보험 정보를 정기적으로 <u>1주 1회</u> ▾ 가져오고<br>정보 가져오기 종료일은 <u>1년</u> ▾ 으로 할게요.</p>
      <p class="tm-s">*6개월 동안 로그인하지 않을 경우 정기적 전송은 자동 중단</p></div>${foot('동의하고 계속하기', 'go:terms2')}`);
  }
  function vTerms2() {
    return view(`${bar('약관 동의')}<div class="scroll su-body tm2">
      <h4>2. 제공하는 개인신용정보 항목</h4><p>회원가입 여부, 서비스목록, USER ID, 전송요구 내역 목록, 정보제공자 기관코드, 권한범위, 전송요구일자, 전송요구 종료 시점, 동의 내역 수, 동의내역 목록, 관리번호, 동의서 상태, 일회성 제공 여부, 철회 일시, 서비스명, 동의서명, 동의 일시, 제공하는 자, 제공받는 자, 제공받는 자의 이용 목적 구분, 제공받는 자의 이용 목적, 보유 및 이용기간, 제공 항목</p>
      <h4>3. 제공받는 자의 보유 및 이용기간</h4><p>- 제공 목적 달성시 까지<br>- 전문야 마이데이터 개인정보전송지원플랫폼 제3자 제공 동의내역 조회 서비스 목적 달성시 까지</p>
      <p>이용자는 개인신용정보의 제3자 제공에 대한 동의를 거부할 수 있으나, 동의 거부 시 본인신용정보 통합조회, 데이터분석 서비스, 마이데이터 서비스 가입현황 및 전송요구 내역 통합조회 서비스의 이용이 제한됩니다.</p>
      <div class="tm-box"><div>${check(true)}개인신용정보 수집·이용 동의</div><div>${check(true)}개인신용정보 제3자 제공 동의</div><div>${check(true)}본인인증을 위한 개인정보 제3자 제공 동의${chev}</div></div>
      </div>${foot('동의하고 계속하기', 'linking')}`);
  }
  // 연결 중 — 의사 캐릭터가 걸어가는 대기 화면, 잠시 뒤 자동으로 다음 단계
  function vLinking() {
    return view(`${bar('마이데이터 연결')}<div class="lk"><h3>연결 중입니다.<br>잠시만 기다려주세요!</h3><p>최대 1분까지 소요될 수 있습니다.</p><img src="img/su_walk.webp" alt=""></div>`, 'white');
  }
  const CERT_INS = 'AXA손해보험 정보 | DB생명보험 정보 | IBK연금보험 정보 | iM라이프 정보 | KB라이프생명 정보 | KB손해보험 정보 | KDB생명보험 정보 | 교보라이프플래닛생명보험 정보 | 교보생명보험 정보 | 농협생명보험 정보 | 농협손해보험 정보 | 동양생명보험 정보 | DB손해보험 정보';
  function vKcert() {
    return view(`${bar('back', 'x')}<div class="scroll su-body kc">
      <h3 class="kc-t">카카오 인증서로 인증합니다</h3>
      <div class="kc-box"><div class="kc-co"><img src="img/logo.svg" alt="보닥"><b>(주)아이지넷(보닥)</b></div>
        <dl><dt>이름</dt><dd>${name}</dd><dt>요청구분</dt><dd>마이데이터 통합인증</dd><dt>유효일시</dt><dd>${stamp()}</dd><dt>전송정보</dt><dd>${CERT_INS.split(' | ').join(' | ')}</dd></dl></div>
      <div class="kc-ck">${yck}[필수] 개인정보 제3자 제공 동의${chev}</div><div class="kc-ck">${yck}연계정보(CI)</div><div class="kc-ck">${yck}전자서명값</div>
      </div><div class="su-foot"><button class="su-btn yellow" data-act="go:kdone">인증하기</button></div>`, 'white');
  }
  function vKdone() {
    return view(`<div class="kd"><h3>인증이 완료되었습니다.</h3><p>요청한 서비스로 돌아가 인증결과를 확인하거나<br>다음단계를 진행하세요.</p><img src="img/su_shield.webp" alt=""></div>
      <div class="su-foot"><button class="su-btn yellow" data-act="linking2">확인</button></div>`, 'white');
  }
  function vResult() {
    const list = insurers();
    const rows = list.map((ins) => `<div class="rs-row">${logo(ins)}<b>${ins}</b>${chev}</div>`).join('');
    // 숨은 보험금이 있는 프로필은 녹화 화면(없음 안내)과 달라 상자를 뺀다 — 있음 상태 원본 화면은 확인 못 함
    const hid = hidden.length ? '' : `<div class="rs-hid"><div><b>현재 숨은 보험금이 없어요.</b><span>보험금을 잘 관리하고 계시네요.</span></div><img src="img/su_clap.webp" alt=""></div>`;
    return view(`${bar('보험 정보 연결 결과')}<div class="scroll su-body">
      <h3><em>${list.length}개</em>의 보험 정보를<br>불러왔습니다.</h3>${rows}${hid}
      <div class="rs-fail"><p class="h"><i>!</i>연결 실패</p><p>보험사의 사정으로 정보를 가져오지 못했습니다.<br>잠시후 다시 시도해 주세요.</p><hr><p class="n">미래에셋생명, 처브라이프생명보험</p></div>
      </div>${foot('확인', 'go:select', true)}<button class="su-link" data-act="toast:전체 동의 철회는 프로토타입 범위 밖이에요">전체 동의 철회 및 정보 삭제</button>`, 'has-link white');
  }
  function vSelect() {
    return view(`${bar('home', 'xr')}<div class="scroll su-body">
      <h3>나에게 바로<br>필요한 보험 서비스는?</h3><p class="su-sub">내 보험이 궁금하다면 내 보험 조회·진단부터</p>
      <div class="sl-grid"><button class="sl on" data-pick="0"><span class="pk"></span><img src="img/su_doc_bust.png" alt=""><b>내 보험 조회·진단</b><p>가입한 보험을 한번에<br>조회하고 불필요한<br>보장·보험료는 없는지<br>진단해드려요.</p></button>
        <button class="sl" data-pick="1"><span class="pk"></span><img src="img/su_moneybag.png" alt=""><b>보험금 보상 문의</b><p>보상 청구에 대해<br>궁금한 내용을<br>손해사정사가<br>구체적으로<br>답변해드려요</p></button></div>
      </div>${foot('확인', 'home')}`, 'white');
  }

  // ---------- 라우터 ----------
  const VIEWS = { kakao: vKakao, verify: vVerify, done: vDone, survey: vSurvey, mdterms: vMdTerms, pw: () => vPw(false), pw2: () => vPw(true),
    connect: vConnect, terms: vTerms, terms2: vTerms2, linking: vLinking, linking2: vLinking, kcert: vKcert, kdone: vKdone, result: vResult, select: vSelect };
  const cur = () => location.hash.slice(1) || 'kakao';
  let stack = [cur()], pending = null, otpTimer = null;
  function render(r, anim) {
    clearInterval(otpTimer);
    const sc = $screen.querySelector('.scroll');
    const keep = anim === null && sc ? sc.scrollTop : 0;
    $screen.innerHTML = (VIEWS[r] || vKakao)();
    // 앱 비밀번호 화면은 녹화처럼 상태바까지 파란 배경
    document.querySelector('.status').classList.toggle('blue', r === 'pw' || r === 'pw2');
    const v = $screen.firstElementChild;
    if (anim) v.classList.add('enter-' + anim);
    if (keep) $screen.querySelector('.scroll').scrollTop = keep;
    // 로딩 화면은 녹화처럼 잠시 보여준 뒤 다음 화면으로 넘어간다(뒤로 돌아올 때 다시 머물지 않도록 교체)
    if (r === 'linking') setTimeout(() => { if (cur() === 'linking') swap('kcert'); }, 1600);
    if (r === 'linking2') setTimeout(() => { if (cur() === 'linking2') swap('result'); }, 1800);
    if (r === 'verify' && st.otpOn) startTimer();
  }
  function go(r) { pending = 'push'; stack.push(r); location.hash = r; }
  function swap(r) { stack[stack.length - 1] = r; history.replaceState(null, '', '#' + r); render(r, 'fade'); }
  addEventListener('hashchange', () => {
    const r = cur();
    let a = pending; pending = null;
    if (!a) { if (stack.length > 1 && stack[stack.length - 2] === r) { stack.pop(); a = 'pop'; } else { stack.push(r); a = 'push'; } }
    render(r, a);
  });
  function back() { if (stack.length > 1) history.back(); else location.href = 'login.html' + location.search; }
  // 인증번호 3분 타이머 — 숫자만 줄어드는 흉내
  function startTimer() {
    let s = 179;
    otpTimer = setInterval(() => { const el = document.getElementById('otp-t'); if (!el) return clearInterval(otpTimer); s = Math.max(0, s - 1); el.textContent = `0${Math.floor(s / 60)}:${pad2(s % 60)}`; }, 1000);
  }

  // ---------- 레이어(시트·팝업) ----------
  function layer(html, cls) {
    closeLayer();
    const l = document.createElement('div');
    l.id = 'su-layer'; l.className = 'su-layer ' + cls; l.innerHTML = html;
    l.addEventListener('click', (e) => { if (e.target === l) closeLayer(); });
    document.querySelector('.phone').appendChild(l);
  }
  function closeLayer() { const l = document.getElementById('su-layer'); if (l) l.remove(); }
  const sheetHd = (t) => `<div class="sh-hd"><b>${t}</b><button data-act="close">${closeIco}</button></div>`;
  function telcoSheet() {
    layer(`<div class="sheet">${sheetHd('통신사 선택')}${['SKT', 'KT', 'LG U+', 'SKT 알뜰폰', 'KT 알뜰폰', 'LG U+ 알뜰폰'].map((t) => `<button class="sh-opt" data-telco="${t}">${t}</button>`).join('')}</div>`, 'bottom');
  }
  function vagreeSheet() {
    const rows = ['고유식별정보 처리 동의', '서비스 이용약관 동의', '개인정보 수집·이용 동의', '통신사 이용약관 동의', '개인정보 제3자 제공 동의'].map((t) => `<div class="sh-row">${t}${chev}</div>`).join('');
    layer(`<div class="sheet">${sheetHd('본인확인 이용 동의(필수)')}${rows}<button class="su-btn" data-act="otp-on">동의하고 인증하기</button></div>`, 'bottom');
  }
  function certSheet() {
    layer(`<div class="pop cert"><button class="pop-x" data-act="close"><svg width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" fill="#c9ccd1"/><path d="M7.5 7.5l7 7m0-7l-7 7" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      <b class="ct-t">인증수단을 선택해주세요.</b>
      <button class="ct-opt" data-act="go:terms"><span class="ic kakao"><svg viewBox="0 0 24 24" fill="#191600"><path d="M12 4C7 4 3 7.1 3 10.9c0 2.4 1.6 4.6 4.1 5.8-.2.6-.6 2.3-.7 2.7-.1.4.2.4.3.3.2-.1 2.3-1.5 3.2-2.2.7.1 1.4.2 2.1.2 5 0 9-3.1 9-6.8S17 4 12 4z"/></svg></span><div><b>카카오 인증서</b><span>최신 버전 인증서 필요</span></div>${chev}</button>
      <button class="ct-opt" data-act="toast:프로토타입은 카카오 인증서로만 진행해요"><span class="ic naver">N</span><div><b>네이버 인증서</b><span>최신 버전 앱으로 사용 가능</span></div>${chev}</button>
      <button class="ct-pub" data-act="toast:프로토타입은 카카오 인증서로만 진행해요">공동 인증서</button></div>`, 'center lift');
  }
  // 마이데이터 약관에서 뒤로 — 녹화의 중단 확인 팝업
  function stopPop() {
    layer(`<div class="pop stop"><p>연결을 중단하면 처음부터 다시 작성해야 합니다. 연결을 중단할까요?</p>
      <div class="two"><button class="gray" data-act="home-new">확인</button><button class="blue" data-act="close">취소</button></div></div>`, 'center');
  }
  let toastT;
  function toast(msg) {
    const o = document.querySelector('.toast'); if (o) o.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.querySelector('.phone').appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 1800);
  }
  function spinThen(fn, ms) {
    const ld = document.createElement('div'); ld.className = 'su-spin'; ld.innerHTML = '<span class="spin"></span>';
    $screen.firstElementChild.appendChild(ld); setTimeout(fn, ms);
  }

  // ---------- 클릭 ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act], [data-telco], [data-ans], [data-key], [data-pick]');
    if (!el) return;
    const ds = el.dataset;
    if (ds.telco) { st.telco = ds.telco; closeLayer(); return render('verify', null); }
    if (ds.ans) { const [q, v] = ds.ans.split('|'); st.answers[q] = v; return render('survey', null); }
    if (ds.pick) { $screen.querySelectorAll('.sl').forEach((b) => b.classList.toggle('on', b.dataset.pick === ds.pick)); return; }
    if (ds.key !== undefined) {
      const k = el.closest('.pw-keys').dataset.pw === '2' ? 'pw2' : 'pw';
      if (ds.key === 'del') st[k] = st[k].slice(0, -1); else if (ds.key && st[k].length < 6) st[k] += ds.key;
      $screen.querySelectorAll('.pw-dots i').forEach((d, i) => d.classList.toggle('on', i < st[k].length));
      if (st[k].length === 6) setTimeout(() => { if (k === 'pw') go('pw2'); else location.href = 'index.html' + location.search + '#homenew'; }, 250);
      return;
    }
    const a = ds.act || '';
    if (!a) return;
    if (a === 'back') { if (cur() === 'mdterms') return stopPop(); return back(); }
    if (a === 'close') return closeLayer();
    if (a.startsWith('go:')) { closeLayer(); return go(a.slice(3)); }
    if (a.startsWith('toast:')) return toast(a.slice(6));
    if (a === 'telco') return telcoSheet();
    if (a === 'vagree') return vagreeSheet();
    if (a === 'otp-on') { closeLayer(); st.otpOn = true; return render('verify', null); }
    if (a === 'otp-fill') { st.otp = DUMMY.otp; return render('verify', null); }
    if (a === 'survey-ok') return spinThen(() => go('mdterms'), 700);
    if (a === 'certsheet') return certSheet();
    if (a === 'linking') return go('linking');
    if (a === 'linking2') return go('linking2');
    if (a === 'home-new') { location.href = 'index.html' + location.search + '#homenew'; return; }
    if (a === 'home') { location.href = 'index.html' + location.search + '#home'; return; }
  });

  // ---------- 폰 프레임 축소·시계 (app.js 와 같은 규칙) ----------
  function fit() {
    const ph = document.querySelector('.phone');
    if (innerWidth <= 480) { ph.style.transform = ''; return; }
    ph.style.transform = `scale(${Math.min((innerHeight - 48) / 792, (innerWidth - 48) / 360, 1.25)})`;
  }
  addEventListener('resize', fit); fit();
  const clock = () => { const d = new Date(); document.getElementById('clock').textContent = `${d.getHours()}:${pad2(d.getMinutes())}`; };
  clock(); setInterval(clock, 30000);
  render(cur(), 'fade');
})();
