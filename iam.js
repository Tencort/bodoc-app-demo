/**
 * Role: 데모앱 위에 보험점수 사유 인앱메시지(Braze Custom HTML 프리뷰)를 띄운다 — 주소에 ?iam=a 또는 ?iam=b 를 붙였을 때만
 * Key Features: 홈 화면에 들어오고 1.2초 뒤 한 번 표시(실제 home_reach 트리거 흉내), ✕·위쪽 딤·아래로 끌기로 닫힘, 버튼을 누르면 닫고 안내 토스트
 * Dependencies: iam/iam-a.html·iam-b.html(bodoc-marketing build.py 프리뷰 사본), app.js 의 해시 라우터(#home)
 * Notes: 기본 주소(?iam 없음)에서는 아무것도 하지 않는다 — 촬영용 화면에는 인앱메시지를 넣지 않는 규칙(2026-10-29) 유지.
 *        원본 발송본은 bodoc-marketing/outputs/bodoc/braze-iam/보험점수-사유/v0001/ 이고, 이 사본의 숫자는 예시값이다.
 */
(function () {
  const v = new URLSearchParams(location.search).get('iam');
  if (v !== 'a' && v !== 'b') return;
  let shown = false, timer = null, frame = null;

  // 홈일 때만 예약하고, 홈을 벗어나면 취소한다 — 한 번 뜨면 다시 띄우지 않는다(재자격 7일 흉내)
  function check() {
    clearTimeout(timer);
    const onHome = (location.hash.slice(1) || 'home') === 'home';
    if (shown || !onHome) return;
    timer = setTimeout(show, 1200);
  }
  function show() {
    shown = true;
    frame = document.createElement('iframe');
    frame.src = 'iam/iam-' + v + '.html';
    frame.title = '인앱메시지';
    frame.setAttribute('allowtransparency', 'true');
    frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;z-index:1000';
    document.querySelector('.phone').appendChild(frame);
  }
  function close() { if (frame) { frame.remove(); frame = null; } }
  // 프리뷰 사본의 가짜 브리지가 보내는 신호 — 데모앱에는 상담 신청 화면이 없어 버튼은 닫고 안내만 한다
  window.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.iam === 'close') close();
    // 라벨 없는 클릭 = 칩을 눌러 펼친 본문 클릭이라 닫지 않는다. 라벨 있는 클릭만 버튼(상담 신청)
    if (m.iam === 'click' && m.label) { close(); toast('실제 앱에서는 상담 신청 화면으로 이동해요'); }
  });
  function toast(t) {
    const el = document.createElement('div');
    el.textContent = t;
    el.style.cssText = 'position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:1001;background:rgba(29,32,36,.88);color:#fff;font:500 14px Pretendard,sans-serif;padding:10px 16px;border-radius:12px;white-space:nowrap';
    document.querySelector('.phone').appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
  window.addEventListener('hashchange', check);
  check();
})();
