/* 제조1-B PC 화면 v2 (2026-11-30 · PC에서 열 때만 불러옴 · 휴대폰은 이 파일을 받지 않음)
 * - 서버 요청 · 저장은 휴대폰 화면 코드를 그대로 씀 (같은 자료 · 같은 권한)
 * - PC 전용: 로딩 화면 · 로그인 · 왼쪽 메뉴 · 현황판 · 금일/명일 · 근무시간 표 · 움직임
 * - 1시간 동안 쓰지 않으면 잠금 · '이 PC 기억'을 끄면 브라우저를 닫을 때 로그아웃 */
(function () {
  if (!window.PCX) return;
  var D = document, H0 = D.documentElement;
  function E(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function q(s, r) { return (r || D).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || D).querySelectorAll(s)); }
  function vis(e) { return !!e && e.offsetParent !== null; }
  var WDK = "일월화수목금토";
  function ymdOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function todayY() { return ymdOf(new Date()); }
  function addY(k, n) { var d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + n); return ymdOf(d); }
  function dowOf(k) { return new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)).getDay(); }
  function md(k) { return +k.slice(5, 7) + "/" + +k.slice(8, 10); }
  function dday(k) { var a = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)), t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate()); return Math.round((a - t) / 864e5); }
  function now() { return Date.now(); }

  /* 팀장님은 '고현우 팀장'으로 (PC 화면 표시만 · 저장 값은 그대로) */
  var LEADERS = ["고현우"];
  function pnm(n) { n = String(n || ""); return LEADERS.indexOf(n) >= 0 ? n + " 팀장" : n; }
  function pnmTxt(s) { s = String(s == null ? "" : s); LEADERS.forEach(function (n) { s = s.replace(new RegExp(n + "(?!\\s*팀장)", "g"), n + " 팀장"); }); return s; }
  function eqNm(s) { return String(s == null ? "" : s).replace(/\s*팀장(?!님)/g, ""); }   /* 장비 담당(대시보드 · 금일 · 명일 · 장비 창)은 팀장 호칭 없이 이름만 */

  /* ───────── 0) 움직임: 윈도우 '애니메이션 효과'를 꺼 둔 PC도 PC 화면은 부드럽게 움직임 ───────── */
  (function () {
    try {
      var mm = window.matchMedia;
      window.matchMedia = function (qq) {
        var dk = /prefers-color-scheme\s*:\s*(dark|light)/.exec(String(qq));
        if (dk) return { matches: dk[1] === (H0.getAttribute("data-pct") === "light" ? "light" : "dark"), media: qq, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };   // PC 화면은 늘 어두운 관제 화면
        if (/prefers-reduced-motion/.test(String(qq))) return { matches: false, media: qq, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };
        return mm.call(window, qq);
      };
    } catch (e) {}
    try {
      [].forEach.call(D.styleSheets, function (ss) {
        var rr; try { rr = ss.cssRules; } catch (e) { return; }
        for (var i = rr.length - 1; i >= 0; i--) { var r = rr[i]; if (!r.media) continue; var mt = r.media.mediaText;
          if (/prefers-reduced-motion\s*:\s*reduce/.test(mt)) { try { ss.deleteRule(i); } catch (e2) {} continue; }
          if (/prefers-color-scheme/.test(mt)) { (window.PCMQ = window.PCMQ || []).push([r, mt]); }
          if (/prefers-color-scheme/.test(mt) && false) { try { r.media.mediaText = mt.replace(/\(\s*prefers-color-scheme\s*:\s*dark\s*\)/g, "(min-width: 0px)").replace(/\(\s*prefers-color-scheme\s*:\s*light\s*\)/g, "(max-width: 0px)"); } catch (e3) {} } }   // 휴대폰 화면의 어두운 색을 늘 씀 (윈도우가 밝은 테마여도)
      });
    } catch (e) {}
  })();

  /* 숫자 올라가기 · 막대 자라기 */
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el, to, ms, dec) {
    to = +to || 0; var from = +(el.dataset.v || 0); el.dataset.v = to;
    var fmt = function (x) { return dec ? (Math.round(x * 10) / 10).toFixed(dec) : String(Math.round(x)); };
    if (from === to) { el.textContent = fmt(to); return; }
    var t0 = 0, T = ms || 700;
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / T); el.textContent = fmt(from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  function num(v, cls, dec) { var b = E("b", "cu" + (cls ? " " + cls : "")); b.dataset.to = String(v); b.dataset.dec = dec || ""; b.textContent = "0"; return b; }
  function runNums(root, anim) { if (!anim && root && root.closest && root.closest(".pgin")) anim = true;   /* 들어오는 중에 다시 그려도 숫자는 올라가게 */ qa(".cu", root).forEach(function (b) { var v = +b.dataset.to; if (!anim) { b.dataset.v = v; b.textContent = b.dataset.dec ? v.toFixed(+b.dataset.dec) : String(v); } else { var dl = b.closest && b.closest(".pgin,.pin") ? 220 : 0; b.textContent = b.dataset.dec ? (0).toFixed(+b.dataset.dec) : "0"; setTimeout(function () { countUp(b, v, 1100, +b.dataset.dec || 0); }, dl); } }); }   // 판이 떠오르는 동안 같이 올라가게
  function grow(root, anim) {   // [data-g] 요소의 --g 값을 0에서 목표로
    qa("[data-g]", root).forEach(function (x) { if (!anim) { x.style.setProperty("--g", x.dataset.g); return; } x.style.setProperty("--g", "0"); });
    if (anim) requestAnimationFrame(function () { requestAnimationFrame(function () { qa("[data-g]", root).forEach(function (x) { x.style.setProperty("--g", x.dataset.g); }); }); });
  }
  function enter(root) {   // 화면에 처음 들어올 때만 위로 살짝 떠오르며 나타남 (다시 그릴 때는 안 움직임)
    if (!root) return; root.classList.remove("pin", "pgin"); void root.offsetWidth; root.classList.add("pin", "pgin");
    var tag = function () { var i = 0; qa("tbody tr, .lys, .bcd, .stc, .srr, .ie", root).forEach(function (x) { if (i < 48) x.style.setProperty("--ri", i++); }); };   // 줄 · 칸이 차례로 나타나게
    tag(); requestAnimationFrame(tag); setTimeout(tag, 120);
    clearTimeout(root._pinT); root._pinT = setTimeout(function () { root.classList.remove("pin", "pgin"); }, 1600);
  }

  /* ───────── 1) 첫 장면: 웨이퍼 (로그인 → 로딩 → 앱이 한 장면으로 이어짐) ─────────
   *  주소를 누르는 순간 head에서 그린 웨이퍼가 돌고 있음 (CSS 움직임이라 무거운 작업 중에도 안 끊김)
   *  로그인: 가운데 = 이름 · 개인 PIN, 바깥 고리 6칸 = 넣은 자리 수 · 아래 = 이름 칸 / 숫자 줄
   *  로딩: 바깥 고리 = 진행률 · 끝나면 웨이퍼가 앞으로 다가오며 사라지고 앱이 그 자리에 떠오름 */
  var S = { el: null, mode: "", pin: "", name: sget("pcName") || "", names: null, step: 0, busy: false, ask: 0 };
  var RING = 2 * Math.PI * 306;
  function sc() {
    if (S.el && S.el.parentNode) return S.el;
    var e = D.getElementById("pcs");
    if (!e && window.PCS_HTML) { var t = D.createElement("div"); t.innerHTML = PCS_HTML; e = t.firstChild; D.body.appendChild(e); }
    S.el = e; return e;
  }
  function sq(x) { return q(x, sc()); }
  /* 2026-12-19 PIN 확인 중 표시: 멈춘 줄 알지 않게 초를 셈 (PIN 칸은 CSS로 물결) */
  setInterval(function () { var e = S.el; if (!e || !e.classList.contains("busy") || !S.busyT0) return; var m = q(".pcs-core .m", e); if (!m || m.classList.contains("bad")) return; var n = Math.floor((Date.now() - S.busyT0) / 1000); m.textContent = "서버에서 PIN을 확인하고 있습니다 · " + n + "초" + (n >= 8 ? " · 서버가 조금 느립니다" : ""); }, 500);
  function ring(p, snap) {
    var c = sq(".pcs-ring .pg"); if (!c) return;
    if (snap) { c.style.transition = "none"; void c.getBBox(); }
    c.style.strokeDasharray = RING.toFixed(1); c.style.strokeDashoffset = (RING * (1 - Math.max(0, Math.min(1, p)))).toFixed(1);
    if (snap) setTimeout(function () { c.style.transition = ""; }, 30);
  }
  function ticks(n) { qa(".pcs-ring .tk rect", sc()).forEach(function (r, i) { r.classList.toggle("on", i < n); }); }
  function core(k, t, m, bad) {
    var e = sc(); if (!e) return;
    var kk = sq(".pcs-core .k"), tt = sq(".pcs-core .t"), mm = sq(".pcs-core .m");
    if (k != null) { if (typeof k === "string") kk.textContent = k; else { kk.innerHTML = ""; kk.appendChild(k); } }
    if (t != null) { tt.textContent = t; fitT(tt); }
    if (m != null) { mm.textContent = m; mm.classList.toggle("bad", !!bad); var am = sq(".pcs-ai .pa-m"); if (am) { am.textContent = bad ? m : ""; am.classList.toggle("bad", !!bad); } }
  }
  function fitT(tt) {   // 가운데 제목은 한 줄로 (넘치면 글자를 줄임)
    tt.style.fontSize = ""; var c = tt.parentNode; if (!c || !c.clientWidth) return;
    var max = c.clientWidth * 0.86, w = tt.scrollWidth, fs = parseFloat(getComputedStyle(tt).fontSize);
    if (w > max && fs) tt.style.fontSize = Math.max(18, Math.floor(fs * max / w)) + "px";
  }
  function coreSwap() { var c = sq(".pcs-core"); if (!c) return; c.classList.remove("sw"); void c.offsetWidth; c.classList.add("sw"); }
  function dock(node) { var d = sq(".pcs-dock"); if (!d) return; d.innerHTML = ""; if (node) d.appendChild(node); d.classList.remove("sw"); void d.offsetWidth; d.classList.add("sw"); }
  function sMode(m) {
    var e = sc(); if (!e) return; S.mode = m;
    e.classList.remove("ld", "lg", "out", "gone", "busy", "ok");
    e.classList.add(m); e.style.display = "";
    if (m === "gone") { try { aiUpdOff(); } catch (eG) {} }   // 다 사라진 뒤에 바뀐 점 화면 정리
    if (m === "gone") setTimeout(function () { try { if (typeof lvNagBoot === "function") lvNagBoot(); } catch (eL) {} }, 1500);   // 🗓 2026-12-28 PC 로그인 뒤에도 새해 생성연차 확인
    H0.classList.toggle("pcauth", m === "lg"); H0.classList.toggle("pcscene", m !== "gone" && m !== "out");   // 사라지는 중부터 바로 스크롤 됨
  }
  setInterval(function () { var c = sq(".pcs-clk"); if (c) { var d = new Date(); c.textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); } }, 5000);
  function keep() { return sget("pcKeep") === "1"; }
  function brw() { var u = navigator.userAgent; return /Edg\//.test(u) ? "Edge" : /Whale/.test(u) ? "Whale" : /Chrome\//.test(u) ? "Chrome" : /Firefox/.test(u) ? "Firefox" : /Safari/.test(u) ? "Safari" : "브라우저"; }
  function footBuild() {   // 아래 줄: 이 PC 기억 · 이 PC 정보
    var l = sq(".pcs-ft .l"); if (!l || l.childNodes.length) return;
    var sw = E("button", "pcs-sw2" + (keep() ? " on" : "")); sw.type = "button";
    sw.innerHTML = "<i></i><span><b>이 PC 기억</b><small>" + (keep() ? "30일 동안 로그인 유지" : "브라우저를 닫으면 로그아웃") + "</small></span>";
    sw.onclick = function () { var on = !keep(); if (on) sset("pcKeep", "1"); else sdel("pcKeep"); sw.classList.toggle("on", on); q("small", sw).textContent = on ? "30일 동안 로그인 유지" : "브라우저를 닫으면 로그아웃"; };
    l.appendChild(sw);
    var dv = E("span", "pcs-dev"); dv.appendChild(D.createTextNode("이 PC · " + brw() + " · 기기 ")); dv.appendChild(E("b", null, devId().toUpperCase())); l.appendChild(dv);
  }

  /* 로딩 (로그인돼 있을 때 · 로그인 직후) */
  var BT = { on: false, t0: 0, st: [0, 0, 0, 0], pct: 0, fresh: false, cache: false, dashAt: 0, net: 0 };
  var BSTEP = ["서버 연결", "금일 · 명일", "장비 일정", "근무시간 · 업로드", "화면 준비"];
  function bootShow() {
    if (BT.on) return; BT.on = true; BT.t0 = now(); BT.st = [0, 0, 0, 0, 0]; BT.stT = []; BT.aiSig = ""; BT.doneAt = 0; BT.skip = 0; BT.fromUpd = 0; BT.w0 = Date.now(); BT.pct = 0;   // 2026-12-12 지난번 로딩 숫자가 남아 86% → 45%로 거꾸로 내려가던 것
    window.NET_BOOT = 1;   // ⚡ 2026-12-12 로딩 동안은 조회를 동시에 4개 (대시보드 · 업로드 · 근무시간이 3자리를 다 써서 장비 목록이 3초 뒤에 따로 나가던 것)
    var late = function () { try { if (!BT.on && HM.on) homeRender(false); } catch (eL) {} };   // ⚡ 2026-12-08 로딩이 먼저 끝났으면 받은 뒤 대시보드만 조용히 다시 그림
    try { if (!(window.U && U.data) && !viewOnly() && typeof loadUpload === "function") Promise.resolve(loadUpload(false)).then(late, function () {}); } catch (eU) {}   // 업로드 현황도 처음부터 같이 (나란히 받음)
    BT.hDone = 0; BT.core = 0; try { if (hoursLock()) BT.hDone = 1; else { var hp = loadHoursMeta(true); Promise.resolve(hp).then(function () { BT.hDone = 1; late(); }, function () { BT.hDone = 1; }); } } catch (eH) { BT.hDone = 1; }   // 근무시간(미입력 · 휴가)도 로딩 안에서 최신으로 BT.pct = 0; BT.fresh = false; BT.dashAt = 0; BT.net = 0;
    try { var cd = cget("dash"), tdy = (new Date().getMonth() + 1) + "/" + new Date().getDate(); BT.cache = !!(cd && cd.d0 && String(cd.d0.label || "").indexOf(tdy + "(") === 0); } catch (e) { BT.cache = false; }
    if (S.mode !== "ld") sMode("ld");
    var nm = myName(), upd0 = ""; try { upd0 = sessionStorage.getItem("pcUpd") || ""; } catch (eU) {}
    core(upd0 ? "업데이트 마무리" : nm ? pnm(nm) : "제조1-B", "0%", "서버에 연결하고 있습니다"); var pv = sq(".pcs-core .pv"); if (pv) pv.innerHTML = ""; coreSwap(); ticks(0); ring(0, true);
    bootDock();
    footBuild();
    BT.hold = false; BT.ready = false;
    if (!window.PCX_DONE && upd0 && !window.PCX_SHOWN) { try { var fr = sget("updFrom") || sget("lastVer"); if (fr && fr !== APP_VER && typeof notesSince === "function") window.PCX_DONE = [fr, notesSince(APP_HISTORY, fr)]; } catch (eD) {} }   // 업데이트 직후면 바뀐 점을 기다리지 않고 바로
    if (window.PCX_DONE) bootDone();   // 업데이트 직후: 바뀐 점을 먼저 바로 보여 주고, 공정 받기는 뒤에서 이어감
    bootTick();
  }
  /* ───────── 2026-12-19 로딩 · 업데이트 화면 (2027 · AI 문장) ─────────
   *  웨이퍼 대신 AI가 말하듯 큰 문장: 오늘 공정 · 출하 → 정리하고 있습니다 / 정리했습니다
   *  아래: 오늘 휴가 인원 · 이번 주 근무 TOP 3 · 단계 진행선(실제 걸린 시간) · 업데이트면 바뀐 점 + 시작합니다
   *  로그인(이름 · PIN)은 웨이퍼 그대로 */
  function aiL() { return sq(".pcs-ai"); }
  function aiHello() { var h = new Date().getHours(), g = h < 11 ? "좋은 아침입니다" : h < 17 ? "좋은 오후입니다" : "좋은 저녁입니다", nm = myName(); return nm ? pnm(nm) + (LEADERS.indexOf(nm) >= 0 ? "님, " : " 프로님, ") + g : "제조1-B · " + g; }
  function aiFacts() {
    var f = { proc: null, wk: null, nx: null, lv: null, top: null, topLab: "" };
    try { var d0 = window.store && bS(store[0]); if (d0 && d0.stages && !d0.error) { var n = 0, m = 0; d0.stages.forEach(function (st) { var k = (st.items || []).filter(function (x) { try { return vfOk(x); } catch (e) { return true; } }).length; n += k; if (k) m++; }); f.proc = [n, m]; } } catch (e1) {}
    try { var I = window.SR && SR.idx; if (I && I.rows) { var T = ymdLocal(), si = shipI(), wE = weekRange(T)[1], nA = addY(wE, 1), nB = addY(wE, 7), live = I.rows.filter(function (r) { return rOk(r); }), shp = function (r) { return (r[5] && r[5][si]) || ""; }; f.wk = live.filter(function (r) { var d = shp(r); return d && d >= T && d <= wE; }).length; f.nx = live.filter(function (r) { var d = shp(r); return d && d >= nA && d <= nB; }).length; } } catch (e2) {}
    try { var L = (window.store && store.leave) || (function () { try { var cd = cget("dash"); return cd && cd.leave; } catch (eC) { return null; } })(); if (L && L.d0) { var sn = {}; f.lv = L.d0.filter(function (x) { if (sn[x.n]) return false; sn[x.n] = 1; return true; }); } } catch (e3) {}
    try { var hm0 = (window.H && H.meta) || (function () { try { return cget("hours"); } catch (eC) { return null; } })(), w = hm0 && hm0.week; /* 처음부터 같은 자리에 보이게: 받기 전에는 지난번 받아 둔 근무시간으로 */ if (w && w.rows && w.rows.length && w.weeks && w.weeks.length) { var ci = w.cur >= 0 ? w.cur : (typeof wkLastDone === "function" ? wkLastDone(w) : -1); if (ci >= 0) { f.topLab = w.cur >= 0 ? "이번 주 근무 TOP" : "지난주 근무 TOP"; f.top = w.rows.map(function (r) { return [r.n, wkPure(r, ci)]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3); } } } catch (e4) {}
    return f;
  }
  function aiDraw(ci, fin) {
    var A = aiL(); if (!A || A.classList.contains("up")) return;
    var f = aiFacts(), sig = JSON.stringify([f, BT.st, (BT.stT || []).map(function (x) { return x == null ? -1 : Math.round(x / 100); }), ci, !!fin]); if (sig === BT.aiSig) return; BT.aiSig = sig;
    var who = aiHello(), wEl = q(".pa-who", A); if (wEl.textContent !== who) wEl.textContent = who;
    // 2026-12-19 바뀐 부분만 다시 그림 (휴가 · 근무 TOP 줄이 단계가 바뀔 때마다 다시 나타나며 깜빡이던 것)
    var hSig = JSON.stringify([f.proc, f.wk, f.nx, !!fin]), fxSig = JSON.stringify([f.lv, f.top, f.topLab]);
    var h = q(".pa-h", A);
    if (A._hSig !== hSig) { A._hSig = hSig; h.innerHTML = "";
    var add = function (t, g) { if (g) h.appendChild(E("span", "pa-g", t)); else h.appendChild(D.createTextNode(t)); };
    if (f.proc || f.nx != null) {
      if (f.proc) { add("오늘 공정 "); add(f.proc[0] + "대 · " + f.proc[1] + "곳", 1); }
      if (f.proc && f.nx != null) add(", ");
      if (f.wk) { add("이번 주 출하 "); add(f.wk + "대", 1); } else if (f.nx != null) { add("다음 주 출하 "); add(f.nx + "대", 1); }
      h.appendChild(E("br")); h.appendChild(E("span", "pa-d", fin ? "정리했습니다" : "정리하고 있습니다"));
    } else add(fin ? "준비했습니다" : "오늘 화면을 준비하고 있습니다");
    if (!fin) h.appendChild(E("span", "pa-cur"));
    }
    var sk = q(".pa-sk", A); if (fin && !sk) { sk = E("p", "pa-sk", "화면을 누르거나 아무 키나 누르면 바로 시작합니다"); q(".pa-w", A).appendChild(sk); } else if (!fin && sk) sk.parentNode.removeChild(sk);
    var fx = q(".pa-fx", A), fxNew = A._fxSig !== fxSig; if (fxNew) { A._fxSig = fxSig; fx.innerHTML = ""; }
    if (fxNew) {
    if (f.lv) { var r1 = E("div", "pa-r"); r1.appendChild(E("b", null, "오늘 휴가")); var v1 = E("span"); if (f.lv.length) { v1.appendChild(E("em", null, f.lv.length + "명")); v1.appendChild(D.createTextNode(f.lv.map(function (x) { return pnm(x.n) + " " + (x.k || "연차"); }).join(" · "))); } else v1.appendChild(D.createTextNode("없습니다")); r1.appendChild(v1); fx.appendChild(r1); }
    if (f.top && f.top.length) { var r2 = E("div", "pa-r"); r2.appendChild(E("b", null, f.topLab)); var v2 = E("span", "pa-top"); f.top.forEach(function (x, i) { var c = E("span"); c.appendChild(E("i", null, String(i + 1))); c.appendChild(D.createTextNode(pnm(x[0]) + " ")); c.appendChild(E("em", null, (Math.round(x[1] * 10) / 10) + "시간")); v2.appendChild(c); }); r2.appendChild(v2); fx.appendChild(r2); }
    }
    var tl = q(".pa-tl", A);
    if (tl.children.length !== BSTEP.length) { tl.innerHTML = ""; BSTEP.forEach(function (t) { var x = E("div"); x.appendChild(D.createTextNode(t)); x.appendChild(E("em")); tl.appendChild(x); }); }   // 단계 칸은 한 번만 만들고 글자 · 색만 바꿈 (깜빡임 없음)
    BSTEP.forEach(function (t, i) { var x = tl.children[i], on = !!BT.st[i], go = !on && i === ci, c = on ? "ok" : go ? "go" : "", em = on && BT.stT && BT.stT[i] != null ? (BT.stT[i] < 100 ? "바로" : (Math.round(BT.stT[i] / 100) / 10) + "초") : go ? "받는 중" : "";
      if (x.className !== c) x.className = c; var e2 = x.lastChild; if (e2.textContent !== em) e2.textContent = em; });
  }
  function aiUpd(from, list, btn) {   // 업데이트 직후: 큰 문장 + 바뀐 점 + 시작합니다 (로딩 · 로그인 어느 화면이든)
    var A = aiL(); if (!A) return false; A.classList.add("up"); sc().classList.add("aiup"); var sk0 = q(".pa-sk", A); if (sk0) sk0.parentNode.removeChild(sk0);
    q(".pa-who", A).textContent = "업데이트를 마쳤습니다";
    var h = q(".pa-h", A); h.innerHTML = ""; h.appendChild(D.createTextNode(verLabel(from) + "에서 ")); h.appendChild(E("span", "pa-g", verLabel(APP_VER))); h.appendChild(D.createTextNode("까지")); h.appendChild(E("br")); h.appendChild(D.createTextNode("이렇게 바뀌었습니다"));
    q(".pa-fx", A).innerHTML = ""; q(".pa-tl", A).innerHTML = ""; A._hSig = A._fxSig = "";
    var up = q(".pa-up", A); up.innerHTML = ""; var ol = E("ol");
    list.slice(0, 4).forEach(function (n, i) { var li = E("li"); li.appendChild(E("b", null, ("0" + (i + 1)).slice(-2))); li.appendChild(E("span", null, n)); li.style.setProperty("--i", i); ol.appendChild(li); });
    if (list.length > 4) ol.appendChild(E("li", "m", "그 밖에 " + (list.length - 4) + "가지"));
    up.appendChild(ol); var bar = E("div", "act"); bar.appendChild(btn); bar.appendChild(E("kbd", null, "Enter")); up.appendChild(bar);
    return true;
  }
  function aiUpdOff(fade) { var A = aiL(); if (!A) return; A._hSig = A._fxSig = ""; if (fade) { var w0 = q(".pa-w", A); if (w0) { w0.style.animation = "none"; void w0.offsetWidth; w0.style.animation = ""; } } A.classList.remove("up"); try { sc().classList.remove("aiup"); } catch (eX) {} var up = q(".pa-up", A); if (up) up.innerHTML = ""; BT.aiSig = ""; }
  D.addEventListener("keydown", function () { if (BT.on && BT.doneAt) BT.skip = 1; }, true);
  D.addEventListener("pointerdown", function () { if (BT.on && BT.doneAt) BT.skip = 1; }, true);
  function bootDock() { var st = E("div", "pcs-steps"); BSTEP.forEach(function (t) { var x = E("span"); x.appendChild(E("i")); x.appendChild(D.createTextNode(t)); st.appendChild(x); }); dock(st); }
  function bootDone() {
    if (BT.hold) return; BT.hold = true;
    doneStep(function () {
      BT.hold = false;
      if (BT.ready) { bootOut(); return; }   // 그사이 다 받았으면 바로 앱으로
      var e = sc(); if (e) e.classList.remove("ok"); BT.on = true; coreSwap(); core(nmLabel(), Math.round(BT.pct) + "%", "화면을 준비하고 있습니다"); var pv = sq(".pcs-core .pv"); if (pv) pv.innerHTML = ""; bootDock(); requestAnimationFrame(bootTick);
    });
  }
  function nmLabel() { var nm = myName(); return nm ? pnm(nm) : "제조1-B"; }
  function bootTick() {
    if (!BT.on) return;
    var t = now() - BT.t0;
    if (BT.net || BT.cache) BT.st[0] = 1;
    if (BT.fresh) { BT.st[0] = 1; BT.st[1] = 1; }
    if (window.SR && SR.idx && SR.idx.rows) BT.st[2] = 1;
    var hOk = false, uOk = false; try { hOk = !!BT.hDone || hoursLock(); } catch (e1) {} try { uOk = viewOnly() || !!(window.U && U.data); } catch (e2) {}
    if (hOk && uOk) BT.st[3] = 1;
    BT.stT = BT.stT || []; BT.st.forEach(function (v, i) { if (v && BT.stT[i] == null) BT.stT[i] = t; });
    var done = BT.st.reduce(function (a, b) { return a + b; }, 0);
    var target = Math.min(96, done / 5 * 100 + Math.min(14, t / 300));
    /* ⚡ 2026-12-08 금일 · 명일과 장비 일정을 최신으로 받으면 메인으로 (받아 둔 옛 화면으로 먼저 넘어가지 않음)
     *  근무시간 · 업로드는 1.5초만 더 기다리고 늦으면 뒤에서 이어 받음 (근무시간 서버가 가끔 30초 넘게 걸려 74%에서 멈춰 보였음) */
    if (BT.st[1] && BT.st[2]) { if (!BT.core) BT.core = t; if (BT.st[3] || t - BT.core > 1500) { BT.st[4] = 1; target = 100; } }
    if (t > 25000) target = 100;   // 서버가 아예 답을 안 줄 때만
    BT.pct = Math.max(BT.pct, BT.pct + (target - BT.pct) * (target === 100 ? 0.3 : 0.12)); if (target === 100 && BT.pct > 98.5) BT.pct = 100;   // 숫자는 줄어들지 않게
    var p = Math.round(BT.pct), seq = true, ci = 4;
    if (BT.hold) { if (p >= 100) { BT.ready = true; BT.on = false; return; } requestAnimationFrame(bootTick); return; }   // 바뀐 점 화면을 보는 동안은 뒤에서만 받음
    qa(".pcs-steps span", sc()).forEach(function (x, i) { var on = seq && !!BT.st[i]; x.className = on ? "son" : seq ? "scur" : ""; if (!on && seq) ci = i; if (!on) seq = false; });
    var MSG = ["서버에 연결하고 있습니다", "오늘 · 내일 공정을 받고 있습니다", "장비 일정을 맞추고 있습니다", "근무시간 · 휴가 · 업로드를 받고 있습니다", "화면을 그리고 있습니다"];
    core(null, p + "%", p >= 100 ? "준비했습니다" : MSG[ci]); ring(BT.pct / 100);
    try { aiDraw(ci, p >= 100); } catch (eAD) {}
    if (p >= 100) {   // 2026-12-19 휴가 · 근무 TOP을 읽을 수 있게 '정리했습니다' 화면을 2.6초 보여 줌 (누르거나 아무 키나 누르면 바로)
      if (!BT.doneAt) BT.doneAt = t;
      var aA = aiL(), fxN = aA ? q(".pa-fx", aA) : null;
      if (fxN && fxN.children.length && !BT.skip && !BT.fromUpd && t - BT.doneAt < 2600 && S.mode === "ld") { requestAnimationFrame(bootTick); return; }
      bootHide(); return;
    }
    requestAnimationFrame(bootTick);
  }
  function bootHide(now0) {
    window.NET_BOOT = 0;
    if (!BT.on && !now0) return; BT.on = false;
    if (now0) return;
    var e = sc(); if (!e) return;
    if (window.PCX_DONE) { doneStep(bootOut); return; }   // 업데이트 직후: 바뀐 점을 보여 준 뒤 앱으로
    bootOut();
  }
  function bootOut() {
    var e = sc(); if (!e) return;
    e.classList.add("ok");
    setTimeout(function () {
      if (S.mode !== "ld") return;   // 그사이 로그인 화면으로 바뀌었으면 걷지 않음
      sMode("out");   // 웨이퍼가 앞으로 다가오며 사라짐 → 앱이 그 자리에서 떠오름
      setTimeout(function () { if (S.mode === "out") sMode("gone"); }, 900);   // 화면 그리기에서 오류가 나도 장면은 꼭 걷음 (스크롤 막힘 방지)
      try { pageEnter(); } catch (eP) { console.error(eP); }
    }, 260);
  }
  (function () { var o = window.rawCall; if (typeof o !== "function") return; window.rawCall = rawCall = function () { var p = o.apply(this, arguments); try { p.then(function () { BT.net = 1; }, function () {}); } catch (e) {} return p; }; })();
  (function () {
    var o = window.applyDash; if (typeof o !== "function") return;
    window.applyDash = applyDash = function () { var r = o.apply(this, arguments); BT.fresh = true; try { if (HM.on) homeRender(false); } catch (e) {} return r; };
  })();

  /* ───────── 2) 로그인: 이름 → 개인 PIN 6자리 (넣으면 바로 확인) ───────── */
  window.PIN6 = true;
  function pcMsg(t) {   // 서버 문구를 PC 화면 말로 (모두 '~습니다'로 끝나게)
    t = String(t || "");
    if (!t || /^PIN을 입력|^B팀원은 개인톡으로/.test(t)) return "";
    if (/저장된 PIN이 맞지 않습니다|PIN이 변경되었거나/.test(t)) return "로그인 시간이 지났습니다. 개인 PIN을 다시 넣습니다.";
    if (/보기 전용은 휴대폰/.test(t)) return "PC는 개인 PIN으로만 들어옵니다.";
    return t.replace(/입력해 주십시오\.?/g, "입력합니다.").replace(/시도해 주십시오\.?/g, "시도합니다.").replace(/확인해 주십시오\.?/g, "확인합니다.").replace(/주십시오/g, "줍니다")
      .replace(/PIN을 다시 입력합니다/, "개인 PIN을 다시 넣습니다").replace(/PIN을 입력합니다/, "개인 PIN을 넣습니다");
  }
  function loginShow(note, bad) {
    if (S.mode === "lg" && S.step === 2 && !window.PCX_DONE) return;   // 2026-12-02 PIN을 넣는 중이면(개인 · 전용) 뒤에서 온 '다시 로그인' 신호로 이름 목록으로 되돌리지 않음
    BT.on = false; sMode("lg"); footBuild(); ring(0, true); ticks(0);
    if (window.PCX_DONE) { doneStep(function () { sc().classList.remove("ok"); ring(0, true); if (S.name) pinStep(note, bad); else nameStep(note, bad); }); return; }
    if (sget("pcVip") === "1" && sget("vip") === "1") { vipStep(note, bad); return; }   // 전용 PIN으로 쓰던 PC: 잠그면 전용 PIN 칸으로
    if (S.name) pinStep(note, bad); else nameStep(note, bad);
  }
  function nameStep(note, bad) {
    S.step = 1; S.pin = ""; coreSwap();
    core((function () { var h = new Date().getHours(); return h < 11 ? "좋은 아침입니다" : h < 17 ? "좋은 오후입니다" : "좋은 저녁입니다"; })(), "이름을 고릅니다", note || "휴대폰 앱에서 개인 PIN을 만든 팀원만 보입니다", bad);
    sq(".pcs-core .pv").innerHTML = ""; ticks(0); ring(0);
    if (!S.names) { try { var cn = JSON.parse(localStorage.getItem("pcNames") || "null"); if (cn && cn.length) S.names = senSort(cn); } catch (eC) {} }   // 지난번 명단으로 바로 보여 주고 뒤에서 새로 확인
    if (S.names) { drawNames(); loadNames(); } else { dock(nameSkel()); loadNames(); }
  }
  var SEN = ["고현우", "나영훈", "손성민", "김규태", "박제민", "최재혁", "김정준", "엄민식"];   // 입사 순 (개인 PIN이 없는 사람은 빠지고 앞으로 당겨짐)
  function senSort(L) { return (L || []).slice().sort(function (a, b) { var x = SEN.indexOf(a), y = SEN.indexOf(b); if (x < 0) x = 900; if (y < 0) y = 900; return x - y || a.localeCompare(b, "ko"); }); }
  function nameSkel() { var g = E("div", "pcs-names sk"); for (var i = 0; i < 10; i++) g.appendChild(E("span")); return g; }
  function loadNames() {
    if (S.ask) return; S.ask = 1;
    rawCall("", "upNames", []).then(function (j) {
      S.ask = 0;
      var r = j && j.ok ? j.data : null;
      if (!r || !r.names) { var w = E("div", "pcs-wait"); w.appendChild(E("p", null, pcMsg((j && j.error) || "이름 목록을 불러오지 못했습니다."))); w.appendChild(retry()); dock(w); return; }
      var nn = senSort(r.names), was = (S.names || []).join();
      S.names = nn; try { localStorage.setItem("pcNames", JSON.stringify(nn)); } catch (eN) {}
      if (S.name && S.names.indexOf(S.name) < 0) { S.name = ""; sdel("pcName"); }
      if (S.step === 1 && was !== nn.join()) drawNames();
    }).catch(function () { S.ask = 0; var w = E("div", "pcs-wait"); w.appendChild(E("p", null, "서버에 연결할 수 없습니다. 네트워크를 확인합니다.")); w.appendChild(retry()); dock(w); });
  }
  function retry() { var b = E("button", "pcs-btn", "다시 불러오기"); b.type = "button"; b.onclick = function () { dock(nameSkel()); loadNames(); }; return b; }
  function drawNames() {
    if (!S.names.length) { var w = E("div", "pcs-wait"); w.appendChild(E("p", null, "아직 개인 PIN을 만든 팀원이 없습니다. 휴대폰 앱을 열면 개인 PIN 만들기가 먼저 나옵니다.")); dock(w); return; }
    var g = E("div", "pcs-names");
    S.names.forEach(function (n, i) {
      var c = E("button", n === S.name ? "on" : ""); c.type = "button"; c.style.setProperty("--i", i);
      var b = E("b", null, n); if (LEADERS.indexOf(n) >= 0) b.appendChild(E("em", null, " 팀장")); c.appendChild(b);
      if (i < 9) c.appendChild(E("kbd", null, String(i + 1)));
      c.onclick = function () { S.name = n; sset("pcName", n); pinStep(""); };
      g.appendChild(c);
    });
    var wr = E("div", "pcs-nw"); wr.appendChild(g);
    var vb = E("button", "pcs-vip", "전용 PIN으로 들어가기"); vb.type = "button"; vb.title = "팀원이 아닌 전용 계정 (휴대폰 앱과 같은 PIN)"; vb.onclick = function () { vipStep(""); }; wr.appendChild(vb);
    dock(wr);
  }
  /* 🔑 2026-12-02 전용 PIN 계정(이트라이브 등 · 보기 전용): 휴대폰 앱과 같은 4자리 PIN으로 PC에서도 봄 */
  function vipStep(note, bad) {
    S.step = 2; S.vip = 1; S.len = 4; S.pin = ""; coreSwap();
    var k = E("button", "pcs-who"); k.type = "button"; k.appendChild(E("b", null, "전용 PIN")); k.appendChild(E("span", null, "이름 고르기")); k.onclick = function () { nameStep(""); };
    core(k, "전용 PIN", note || "휴대폰 앱과 같은 숫자 4자리를 넣으면 바로 확인합니다", bad);
    var pv = sq(".pcs-core .pv"); pv.innerHTML = ""; for (var i = 0; i < 4; i++) pv.appendChild(E("i"));
    drawPin(); dock(keypad());
    if (bad) shake();
  }
  function vipSubmit() {
    S.busy = true; G.busy = true; sc().classList.add("busy"); S.busyT0 = Date.now();
    core(null, "확인하고 있습니다", "서버에서 PIN을 확인하고 있습니다 · 0초");
    var pin = S.pin;
    rawCall(pin, "ping", []).then(function (j) {
      S.busy = false; G.busy = false; sc().classList.remove("busy");
      var d = j && j.ok ? j.data : null;
      if (d && d.level === "vip" && d.ceo && d.name) {
        var old = myName();
        sset("appPin", pin); sdel("editPin"); sset("vip", "1"); sset("pcVip", "1"); sset("myName", d.name); sset("nameOK", "1"); sset("hoursName", d.name);
        ["viewOnly", "vipEd", "vipEh", "voEd", "chiefPin", "pinFails", "lockUntil"].forEach(function (x) { sdel(x); });
        if (old && old !== d.name) cwipe();
        try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (eS) {}
        sc().classList.add("ok"); core(null, pnm(d.name) + "님 환영합니다", "");
        setTimeout(function () { enterApp(pin); }, 600);
        return;
      }
      S.pin = ""; drawPin(); core(null, "전용 PIN", d ? "전용 PIN이 아닙니다. 팀원은 이름을 고른 뒤 개인 PIN을 넣습니다." : j && j.code === "PIN" ? "전용 PIN이 맞지 않습니다. 다시 넣습니다." : pcMsg((j && j.error) || "전용 PIN이 맞지 않습니다."), true); shake();
    }).catch(function () { S.busy = false; G.busy = false; sc().classList.remove("busy"); S.pin = ""; drawPin(); core(null, "전용 PIN", "서버에 연결할 수 없습니다. 네트워크를 확인하고 다시 넣습니다.", true); });
  }
  function pinStep(note, bad) {
    if (!S.name) { nameStep(note, bad); return; }
    S.step = 2; S.vip = 0; S.len = 6; S.pin = ""; coreSwap();
    var k = E("button", "pcs-who"); k.type = "button"; k.appendChild(E("b", null, pnm(S.name))); k.appendChild(E("span", null, "다른 이름")); k.onclick = function () { nameStep(""); };
    core(k, "개인 PIN", note || "숫자 6자리를 넣으면 바로 확인합니다", bad);
    var pv = sq(".pcs-core .pv"); pv.innerHTML = ""; for (var i = 0; i < 6; i++) pv.appendChild(E("i"));
    drawPin(); dock(keypad());
    if (bad) shake();
  }
  function keypad() {
    var g = E("div", "pcs-keys");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "del"].forEach(function (x) {
      var b = E("button", x === "del" ? "del" : "", x === "del" ? "지우기" : x); b.type = "button"; b.dataset.k = x;
      b.onclick = function () { press(x); }; g.appendChild(b);
    });
    return g;
  }
  function press(x) {
    if (S.busy || S.step !== 2) return;
    var L = S.len || 6;
    if (x === "del") S.pin = S.pin.slice(0, -1); else if (S.pin.length < L) S.pin += x;
    var m = sq(".pcs-core .m"); if (m && m.classList.contains("bad")) core(null, null, S.vip ? "휴대폰 앱과 같은 숫자 4자리를 넣으면 바로 확인합니다" : "숫자 6자리를 넣으면 바로 확인합니다");
    drawPin();
    var b = sq('.pcs-keys button[data-k="' + x + '"]'); if (b) { b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
    if (S.pin.length === L) setTimeout(submit, 160);
  }
  function drawPin() { qa(".pcs-core .pv i", sc()).forEach(function (x, i) { x.className = i < S.pin.length ? "f" : i === S.pin.length ? "c" : ""; }); ticks(S.pin.length); ring(S.pin.length / (S.len || 6)); }
  function shake() { var pv = sq(".pcs-core .pv"); if (!pv) return; pv.classList.remove("shk"); void pv.offsetWidth; pv.classList.add("shk"); }
  /* ⚡ 개인 PIN이 맞으면 확인 요청(ping) 없이 바로 · 금일 · 명일과 장비 일정을 같은 순간 요청 · 화면은 한 번만 그림 */
  function submit() {
    if (S.busy || S.step !== 2) return;
    if (S.vip) { if (/^\d{4}$/.test(S.pin)) vipSubmit(); return; }
    if (!/^\d{6}$/.test(S.pin)) return;
    S.busy = true; G.busy = true; sc().classList.add("busy"); S.busyT0 = Date.now();
    core(null, "확인하고 있습니다", "서버에서 PIN을 확인하고 있습니다 · 0초"); 
    rawCall("", "upLogin", [S.name, S.pin, keep() ? 1 : 0]).then(function (j) {
      S.busy = false; G.busy = false; sc().classList.remove("busy");
      var r = j && j.ok ? j.data : null;
      if (r && r.ok && r.tok) {
        sset("appPin", r.tok); sset("editPin", r.tok);
        var old = myName();
        sset("myName", r.name); sset("nameOK", "1"); sset("pcName", r.name);
        if (!sget("hoursName") || sget("hoursName") === old) sset("hoursName", r.name);
        ["viewOnly", "vip", "pcVip", "vipEd", "vipEh", "voEd", "chiefPin", "pinFails", "lockUntil"].forEach(function (k) { sdel(k); });
        if (old && old !== r.name) cwipe();
        try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (eS) {}
        sc().classList.add("ok"); core(null, "확인했습니다", ""); 
        setTimeout(function () { enterApp(r.tok); }, 380);
        return;
      }
      var e = pcMsg((r && r.error) || (j && j.error) || "서버에 연결할 수 없습니다.");
      if (/이름을 다시|아직 개인 PIN이 없|승인을 기다/.test(e)) { S.names = null; nameStep(e, true); return; }
      S.pin = ""; drawPin(); core(null, "개인 PIN", e, true); shake();
    }).catch(function () { S.busy = false; G.busy = false; sc().classList.remove("busy"); S.pin = ""; drawPin(); core(null, "개인 PIN", "서버에 연결할 수 없습니다. 네트워크를 확인하고 다시 넣습니다.", true); });
  }
  function enterApp(tok) {
    bootShow(); BT.net = 1;
    try { if (typeof loadEquipIndex === "function") loadEquipIndex(false); } catch (eEq) {}   // ⚡ 2026-12-12 장비 목록도 대시보드와 같이 바로 (예전엔 대시보드 다음에 나가서 3초 늦음)
    var pre = rawCall(tok, "getDashboardAll", [false]).then(function (j) {
      if (j && !j.ok && j.code === "PIN" && getPin() === tok) lockApp("로그인 시간이 지났습니다. 개인 PIN을 다시 넣습니다.");
      return j;
    }).catch(function () { return null; });
    HM.on = true; H0.classList.add("pchm");
    try { unlock(tok, pre); } catch (e) { console.error(e); }
    try { loadEquipIndex(false); } catch (e2) {}
    pre.then(function () { idleHours(); });
  }
  // 원래 PIN 화면(setGate)이 뜨는 모든 경우 → 웨이퍼 장면의 로그인으로
  var _sg = window.setGate;
  if (typeof _sg === "function") window.setGate = setGate = function (mode, m0) {
    var r = _sg.apply(this, arguments);
    try { var note = pcMsg($("gmsg").textContent); if (mode === "enter") loginShow(note, $("gmsg").className === "bad" && !!note); else { loginShow(""); core(null, mode === "loading" ? "확인하고 있습니다" : "연결할 수 없습니다", note, mode !== "loading"); } } catch (e) { console.error(e); }
    return r;
  };
  D.addEventListener("keydown", function (e) {   // 키보드: 이름 1~9 · PIN 숫자 · Backspace · Esc
    if (S.mode !== "lg") return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (S.step === 1 && /^[1-9]$/.test(e.key)) { var b = qa(".pcs-names button", sc())[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } return; }
    if (S.step === 2) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); press("del"); }
      else if (e.key === "Escape") { e.preventDefault(); nameStep(""); }
      else if (e.key === "Enter") { e.preventDefault(); submit(); }
    }
  });

  /* ───────── 3) 자동 잠금 (1시간) · 잠그기 · 로그아웃 ───────── */
  var LOCK_MS = 3600e3, last = Date.now();
  ["mousemove", "mousedown", "keydown", "wheel", "touchstart"].forEach(function (ev) { D.addEventListener(ev, function () { last = Date.now(); }, { passive: true, capture: true }); });
  try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (e) {}
  function appOn() { var a = $("app"); return a && a.style.display !== "none"; }
  function tokOut() { var p = getPin(); if (/^u_/.test(p)) { try { rawCall(p, "upLogout", []).catch(function () {}); } catch (e0) {} } }
  function lockNow(m) { tokOut(); try { lockApp(m || "개인 PIN을 넣습니다."); } catch (e) {} last = Date.now(); }
  function logoutNow() {   // 로그아웃: 이 PC 열쇠를 지우고 이름 고르기부터
    tokOut(); sdel("pcName"); S.name = "";
    try { lockApp("로그아웃했습니다."); } catch (e) {} last = Date.now();
    setTimeout(function () { try { nameStep("로그아웃했습니다"); } catch (e) {} }, 0);
  }
  setInterval(function () {
    if (!appOn()) { last = Date.now(); return; }
    var left = LOCK_MS - (Date.now() - last);
    if (left <= 0) { lockNow(lockMsg()); return; }
    var t = D.getElementById("pclk"); if (t) { var m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60; t.textContent = "자동 잠금 " + m + ":" + ("0" + s).slice(-2); }
  }, 1000);
  D.addEventListener("visibilitychange", function () { if (!D.hidden && appOn() && Date.now() - last > LOCK_MS) lockNow(lockMsg()); });
  function lockMsg() { var mm = Math.round(LOCK_MS / 60000); return (mm >= 60 ? "1시간" : mm + "분") + " 동안 사용하지 않아 잠겼습니다. 개인 PIN을 다시 넣습니다."; }

  /* ───────── 4) 앱 틀: 왼쪽 메뉴 · 위 줄 ───────── */
  var NAV = [["오늘 작업", [["home", "대시보드"], [0, "금일"], [1, "명일"], [2, "업로드"], [16, "장비 배정"], ["d3", "제조현장 3D"]]],   /* 2026-12-28 제조현장 3D: 장비 배정 밑 (손성민 요청) */ ["근태", [[3, "근무시간"], [4, "연차 현황"]]],
    ["장비", [[5, "장비통계"], [11, "배치도"], [12, "PJ 전환"], [6, "입출하 일정"], ["ven", "업체 현황"], [14, "나인벨 지원"]]],
    ["자재", [[9, "입고 불출"], [7, "수입검사"], [8, "부적합"], [15, "재발방지 대책서"]]], ["AI", [["ai", "AI 비서"], ["wr", "주간 업무 보고"], ["agl", "ERP 자동화"]]]];   // 2026-12-19 AI_Assist · 에이전트를 AI 한 묶음으로 (AI 비서 안에 NIA 탭)   // 2026-12-16 연차 신청: PC 에이전트 방식으로 다시 넣음 (지금은 개발자만 보임 · AG_WHO)   // 2026-12-08 연차 신청 빼고 주간 업무 보고 (팀장님 · 손성민만 보임)   // 2026-12-05 Ai_Sheet · 니아: 새 창으로 엶   // 2026-12-02 에이전트: ERP 근태신청 → 결재 양식까지 순서대로 채움 (상신은 직접)   // 2026-12-02 연장근로 신청서 메뉴 뺌 · 장비 아래 '자재' 묶음 (입고 불출 · 수입검사 · 부적합)
  var NAME = {}; NAV.forEach(function (g) { g[1].forEach(function (x) { NAME[x[0]] = x[1]; }); });
  var rail = E("nav"); rail.id = "pcrail"; rail.setAttribute("aria-label", "메뉴");
  var br = E("div", "br"); br.innerHTML = '<img src="logo_dark.png" alt="NINEBELL"><span>제조1-B' + (IS_TEST ? " · 테스트" : "") + '</span>'; rail.appendChild(br);
  br.setAttribute("role", "link"); br.tabIndex = 0; br.title = "대시보드로";
  br.onclick = function () { try { if (window.SR && SR.open) closeSearch(); } catch (e) {} pcGo("home"); };   // 로고를 누르면 현황판 (기본 화면)
  br.onkeydown = function (e) { if (e.key === "Enter") br.onclick(); };
  NAV.forEach(function (g) {
    rail.appendChild(E("div", "gp", g[0]));
    g[1].forEach(function (x) { var b = E("button", "nv"); b.type = "button"; b.dataset.k = String(x[0]); b.appendChild(E("span", null, x[1])); b.appendChild(E("em"));
      b.onclick = function () { pcGo(x[0]); }; rail.appendChild(b); });
  });
  rail.appendChild(E("div", "sp"));
  var me = E("div", "me"); me.innerHTML = '<div class="who"><b id="pcme"></b><span id="pcmesub"></span></div><div class="lk" id="pclk">자동 잠금 60:00</div><div class="bts"><button type="button" id="pcmenu">설정</button><button type="button" id="pclock">잠그기</button><button type="button" id="pcout" class="out">로그아웃</button></div>';
  rail.appendChild(me);
  D.body.appendChild(rail);
  D.getElementById("pclock").onclick = function () { lockNow("잠갔습니다. 개인 PIN을 다시 넣습니다."); };
  D.getElementById("pcout").onclick = logoutNow;
  D.getElementById("pcmenu").onclick = function () { var t = $("ttlbtn"); if (t) t.click(); };
  var HM = { on: false, sel: -1, el: null };
  var LASTK = "pcLastTab";
  window.pcGo = function (k) {
    if (k === "ai") { try { aiOpen(); } catch (eAi) { console.error(eAi); } return; }   // AI_Assist · AI 비서 (안에 AI 비서 · NIA 탭)   // 🤖 2026-12-19 AI 비서 (화면 위에 한 장)
    if (k === "nia") { try { aiOpen("nia"); } catch (eN) { console.error(eN); } return; }   // 2026-12-19 니아는 AI 비서 안 탭으로 (제조1-B 안에서 열림 · 예전 즐겨찾기도 여기로)
    try { if (window.AIP && AIP.isOpen()) AIP.close(); } catch (eAc) {}
    if (k === "ven") { VN.anim = true; try { openVendor(""); } catch (e) {} pcSync(); return; }
    if (k === "ot") k = "home";
    if (k === "wr") { try { wrOpen(); } catch (eW) { console.error(eW); } return; }   // 2026-12-08 주간 업무 보고 (창)
    if (k === "d3") { try { d3Open(); } catch (eD) { console.error(eD); } return; }   // 2026-12-28 제조현장 3D (도면 뷰어)를 제조1-B 안 창으로
    if (k === "agl") { try { agOpen(); } catch (eA) { console.error(eA); } return; }   // 에이전트는 창으로 열고 마지막 화면은 그대로 둠   // 2026-12-02 연장근로 신청서 메뉴를 뺌 (예전에 즐겨찾기에 넣어 둔 경우 현황판으로)
    try { sessionStorage.setItem(LASTK, String(k)); } catch (e) {}
    if (k === "home") {
      try { if (window.SR && SR.open) closeSearch(); } catch (e) {}
      HM.on = true; H0.classList.add("pchm"); window.cur = 0; homeRender(true); try { enter(HM.el); } catch (eE) {} window.scrollTo(0, 0); pcSync(); return;   // 🎬 2026-12-04 대시보드로 올 때도 다른 화면처럼 떠오르며 나타남 · 새로고침 = 금일 · 명일 · 일정 새로 받기
    }
    HM.on = false; H0.classList.remove("pchm");
    setTab(k); window.scrollTo(0, 0);
  };
  function pageEnter() { var a = HM.on ? HM.el : sectionOf(window.cur); enter(a); if (HM.on) homeRender(true); else if (window.cur < 2) { DY.anim = true; try { render(); } catch (e) {} } }
  function sectionOf(n) { var ids = ["main", "main", "upload", "hours", "leave", "stats", "sched", "insp", "nc", "mat", "dash", "lay", "pj", "ft", "helpt", "ncrt", "asgt"]; return $(ids[n] || "main"); }
  // 위 줄: 검색 칸 (Ctrl K) · 새로고침 (글자 한 번만)
  var hb = q("header .hb");
  if (hb) { var sb = E("button"); sb.id = "pcsrch"; sb.type = "button";
    sb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>장비 · 담당자 · 업체 찾기</span><kbd>Ctrl K</kbd>';
    sb.onclick = function () { try { if (window.AIP && AIP.isOpen()) AIP.close(); } catch (eAc2) {} try { if (SR.open) { closeSearch(); return; } openSearch(); setTimeout(function () { var i = D.getElementById("pgq") || $("sq"); if (i) i.focus(); }, 60); } catch (e) {} };   // 장비 검색이 열려 있으면 다시 누를 때 원래 화면으로
    hb.insertBefore(sb, hb.firstChild); }
  D.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K") && appOn() && !D.documentElement.classList.contains("lvgate")) { e.preventDefault(); var b = $("pcsrch"); if (b) b.click(); } });
  function pcSync() {
    var vn = window.SR && SR.open && SR.ven != null, srch = window.SR && SR.open && !vn, k = vn ? "ven" : HM.on ? "home" : String(window.cur);
    if (window.AIP && AIP.isOpen()) { k = "ai"; srch = false; }
    qa(".nv", rail).forEach(function (b) { b.classList.toggle("on", b.dataset.k === k && !srch); });
    if (H0.classList.contains("rpt") || H0.classList.contains("rpb")) { var on1 = q(".nv.on", rail); if (on1) { var rl = rail.getBoundingClientRect(), bl = on1.getBoundingClientRect(); if (bl.left < rl.left + 20 || bl.right > rl.right - 50) rail.scrollTo({ left: rail.scrollLeft + bl.left - rl.left - rl.width / 2 + bl.width / 2, behavior: "smooth" }); } }   // 가로 메뉴: 지금 화면이 보이게
    if (window.pcEqOpen && q(".eqw .nv.on", rail)) window.pcEqOpen(); else if (window.pcEqMark) window.pcEqMark();
    var t = $("ttlbtn"); if (t) { var sm = q("small", t); t.firstChild.nodeValue = (vn ? "업체 현황" : srch ? "장비 검색" : (NAME[k] || "제조1-B")); if (sm) t.appendChild(sm); }
    if (HM.on && window.store && bS(store[0]) && !bS(store[0]).error) { try { $("upd").textContent = updTxt(bS(store[0]), "dash"); } catch (e) {} }
    try { var hOn = helpOk(); qa('.nv[data-k="14"]', rail).forEach(function (b) { b.style.display = hOn ? "" : "none"; }); } catch (eH) {}
    try { var asOn = asgOk(); qa('.nv[data-k="16"]', rail).forEach(function (b) { b.style.display = asOn ? "" : "none"; }); } catch (eAs) {}   // 🧑‍🔧 장비 배정: B팀만   // 🤝 나인벨 지원: B팀만
    try { var wOn = wrOk(); qa('.nv[data-k="wr"]', rail).forEach(function (b) { b.style.display = wOn ? "" : "none"; var gp = b.previousElementSibling; if (gp && gp.classList.contains("gp") && !b.classList.contains("fv")) gp.style.display = wOn ? "" : "none"; }); } catch (eW) {}
    try { var aOn = agOk(); qa('.nv[data-k="agl"]', rail).forEach(function (b) { b.style.display = aOn ? "" : "none"; }); } catch (eA) {}   // 연차 신청 에이전트: AG_WHO만   // 📝 주간 업무 보고: 팀장님 · 손성민만
    var nm = myName(); D.getElementById("pcme").textContent = nm ? pnm(nm) : "이름 미선택";
    var lv = ""; try { lv = adminOn() ? "관리자 모드" : sget("editPin") ? "편집 권한" : "보기"; } catch (e) {}
    D.getElementById("pcmesub").textContent = lv + " · " + (keep() ? "이 PC 기억" : "창을 닫으면 로그아웃");
    try { [0, 1].forEach(function (i) { var d = bS(store[i]), n = d && d.stages ? d.stages.reduce(function (a, s) { return a + s.items.length; }, 0) : 0; setCnt(i, n ? String(n) : ""); }); } catch (e) {}
    try { var u = window.U && U.data && U.data.total; setCnt(2, u ? String(u) : "", true); } catch (e) {}
  }
  function setCnt(k, v, red) { var b = rail.querySelector('.nv[data-k="' + k + '"] em'); if (b) { b.textContent = v; b.className = red ? "r" : ""; } }
  window.pcSync = pcSync;
  var _st = window.setTab;
  window.setTab = setTab = function (n) {
    if (n === 10) DP.anim = true;
    if (n === 5) SP2.anim = true;
    if (n === 6) SD.anim = true;
    if (n === 4) LP.anim = true;
    if (n === 2) UP2.anim = true;
    if (n === 11) { LAYV = "all"; LAYNX = false; }   // 배치도는 들어올 때마다 전체 · 지금 배치부터
    var r = _st.apply(this, arguments);
    try { pcLayout(n); if (!HM.on) enter(sectionOf(n)); pcSync(); } catch (e) { console.error(e); }
    return r;
  };
  var SRB = { k: null };   // 장비 검색을 열기 전 화면 (닫거나 '찾기'를 다시 누르면 그 화면으로)
  ["openSearch", "closeSearch", "openVendor", "openEquip"].forEach(function (f) { var o = window[f]; if (typeof o === "function") window[f] = function () {
    if (f !== "closeSearch") { if (!(window.SR && SR.open)) SRB.k = HM.on ? "home" : window.cur; HM.on = false; H0.classList.remove("pchm"); }
    var r = o.apply(this, arguments);
    if (f === "closeSearch" && SRB.k === "home") { SRB.k = null; try { pcGo("home"); } catch (e) {} return r; }
    if (f === "closeSearch") SRB.k = null;
    try { pcSync(); } catch (e) {} return r; }; });
  function pcLayout(n) { $("main").classList.toggle("pcw", n < 2); $("hours").classList.toggle("pcw", n === 3); if (n === 3) hrsMount(); }

  /* ───────── 5) 현황판 (금일 앞 · 한눈에 보는 전체 공정 흐름) ───────── */
  var STC = { "자재": "#94a3b8", "입고": "#22d3ee", "배선": "#f59e0b", "module": "#a78bfa", "i/o": "#3b82f6", "level": "#f472b6", "검수": "#e879f9", "완료": "#a3e635", "qc": "#fb7185", "acm": "#6366f1", "packing": "#2dd4bf", "출하": "#22c55e" };
  function stColor(label) { var l = String(label || "").toLowerCase().replace(/\s/g, ""); if (/acm/.test(l)) return STC.acm; if (/^qc/.test(l)) return STC.qc; if (/1차검수/.test(l)) return STC["검수"]; if (/level/.test(l)) return STC.level; if (/i\/o/.test(l)) return STC["i/o"]; if (/module/.test(l)) return STC.module; if (/배선/.test(l)) return STC["배선"]; if (/입고/.test(l)) return STC["입고"]; if (/자재/.test(l)) return STC["자재"]; if (/완료/.test(l)) return STC["완료"]; if (/packing/.test(l)) return STC.packing; if (/출하/.test(l)) return STC["출하"]; return "#8b96ad"; }
  function siteOf(x) { var l = lc(x); return /동탄/.test(l) ? "동탄" : /본사|성남/.test(l) ? "성남" : (x.site || "-"); }
  function lc(x) { if (!x) return ""; if (x.loc) return x.loc; var r = x.n ? idxRow(x.n) : null; return r && r[4] ? r[4] : ""; }
  /* 제조1-B = 동탄 장비만 · 예외는 TYPE이 TRACK인 장비 (PC 화면 전체 공통) */
  function isTrk(t) { return /TRACK/i.test(String(t || "")); }
  /* 보기 거르기 (현황판 · 금일 · 명일 공통 · 이 PC에 기억): 사내업체(동오정밀 · 시노드)만 · TRACK 빼기 */
  var VF = (function () { try { return JSON.parse(localStorage.getItem("pcVf") || "{}") || {}; } catch (e) { return {}; } })();
  function vfSave() { try { localStorage.setItem("pcVf", JSON.stringify(VF)); } catch (e) {} }
  window.PCVF = VF;
  function inHouse(x) { var r = null; try { r = idxRow(x.n); } catch (e) {} var v = (r && r[8]) || x.v || ""; return /동오정밀|시노드/.test(v); }
  function vfOk(x) { if (VF.in && !inHouse(x)) return false; if (VF.nt && isTrk(x.t)) return false; return true; }
  function vfChips(redraw) {   // [사내업체] [TRACK 제외] 켜고 끄기
    var w = E("div", "vfc"); [["in", "사내업체", "동오정밀 · 시노드 장비만 봅니다"], ["nt", "TRACK 제외", "TRACK 장비를 빼고 봅니다"]].forEach(function (o2) {
      var b = E("button", "vfb" + (VF[o2[0]] ? " on" : ""), o2[1]); b.type = "button"; b.title = o2[2]; b.setAttribute("aria-pressed", VF[o2[0]] ? "true" : "false");
      b.onclick = function () { VF[o2[0]] = !VF[o2[0]]; vfSave(); redraw(); }; w.appendChild(b); });
    return w;
  }
  function siteR(r) { if (typeof fltSite === "function") return fltSite(r); if (r[9] === "동탄" || r[9] === "성남") return r[9]; return /\(동탄\)/.test(r[4] || "") || !!r[8] ? "동탄" : "성남"; }
  function rOk(r) { return !!r && (isTrk(r[1]) || siteR(r) === "동탄"); }
  function rAll(r) { return !!r; }   // 🔍 2026-12-08 찾기(장비 검색 · Ctrl K)는 성남 장비까지 모두
  function snTag(r) { return r && !rOk(r) ? E("span", "pcsn", siteR(r)) : null; }   // 동탄이 아닌 장비는 이름 옆에 사업장
  function srCount(idx) { var a = idx.rows.length, d = idx.rows.filter(rOk).length; return "전체 장비 " + a + "대에서 찾습니다 (동탄 " + d + "대 · 성남 " + (a - d) + "대)"; }
  function eqKey(n) { var c = (String(n || "").toUpperCase().match(/[A-Z]{2}\d{2}-\d{3}/) || [])[0]; return c || normQ(n); }
  function idxBy(n) { var I = window.SR && SR.idx; if (!I || !I.rows) return null; if (!I._k) { I._k = {}; I.rows.forEach(function (r) { var k = eqKey(r[0]); (I._k[k] = I._k[k] || []).push(r); }); } return I._k[eqKey(n)] || null; }
  function nOk(n) { var r = idxRow(n); if (r) return rOk(r); var rs = idxBy(n); return rs ? rs.some(rOk) : null; }   // null = 장비 목록에 없음
  function nTrk(n) { var r = idxRow(n) || (idxBy(n) || [])[0]; return !!r && isTrk(r[1]); }
  function bOk(x) {
    if (isTrk(x.t)) return true;
    var l = String(x.loc || ""); if (/동탄/.test(l)) return true;
    var v = nOk(x.n); if (v !== null) return v;
    if (/본사|성남/.test(l)) return false;
    return x.team !== "A";
  }
  var BW = typeof WeakMap === "function" ? new WeakMap() : null;
  function bKey() { return (window.SR && SR.idx) || 0; }
  function cp(o) { var z = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) z[k] = o[k]; return z; }
  function bS(d) {   // 금일 · 명일 자료 → 동탄 장비만
    if (!d || !d.stages) return d; var k = bKey(), c = BW && BW.get(d); if (c && c.k === k) return c.v;
    var o = cp(d); o.stages = d.stages.map(function (st) { var z = cp(st); z.items = (st.items || []).filter(bOk); return z; });
    if (BW) BW.set(d, { k: k, v: o }); return o;
  }
  function bD(sv) {   // 출하 · FRAME 입고 일정 → 동탄 장비만
    if (!sv || !sv.days) return sv; var k = bKey(), c = BW && BW.get(sv); if (c && c.k === k) return c.v;
    var o = cp(sv); o.days = sv.days.map(function (d) { var z = cp(d); z.items = (d.items || []).filter(function (x) { return bOk(x) && (x.team !== "A" || isTrk(x.t)); });   /* 입출하: A팀 장비는 빼고 동탄 B팀 · 미지정만 */ return z; }).filter(function (d) { return d.items.length; });
    if (BW) BW.set(sv, { k: k, v: o }); return o;
  }
  function idxRow(n) { var I = window.SR && SR.idx; if (!I || !I.rows) return null; if (!I._m || I._mr !== I.rows) { I._m = {}; I._mn = {}; I._mr = I.rows; I.rows.forEach(function (r) { var k2 = nKey(r[0]); if (!I._m[r[0]]) I._m[r[0]] = r; if (!I._mn[k2]) I._mn[k2] = r; }); } return I._m[n] || I._mn[nKey(n)] || null; }
  function nKey(n) { return String(n || "").replace(/\s+/g, "").toUpperCase(); }   // 띄어쓰기 · 대소문자 달라도 같은 장비로 (출하일 못 찾아 "-"로 나오던 것)
  function shipI() { var S = (window.SR && SR.idx && SR.idx.stages) || [], k = -1; S.forEach(function (s, i) { if (s[0] === "ship") k = i; }); return k >= 0 ? k : S.length ? S.length - 1 : 10; }
  function shipOf(n) { var r = idxRow(n); return r && r[5] ? r[5][shipI()] || "" : ""; }
  function locTxt(l) { return String(l || "미배정").replace(/[()]/g, "").replace(/\s+/g, " ").trim(); }
  function pane(cls, h, sub, right) {
    var p = E("section", "pcpane hp " + (cls || "")); p.setAttribute("data-a", "");
    if (h) { var ph = E("div", "pcph"); ph.appendChild(E("h2", null, h)); if (sub) ph.appendChild(E("span", "c", sub)); ph.appendChild(E("span", "sp")); if (right) ph.appendChild(right); p.appendChild(ph); }
    return p;
  }
  function go(k, lab) { var b = E("button", "pclink", lab); b.type = "button"; b.onclick = function () { pcGo(k); }; return b; }
  function homeMount() {
    if (HM.el) return HM.el;
    var s = E("section"); s.id = "pchome"; var app = $("app"), hdr = q("header", app);
    if (hdr && hdr.nextSibling) app.insertBefore(s, hdr.nextSibling); else app.appendChild(s);
    HM.el = s; return s;
  }
  function weekRange(T) { var w = dowOf(T), mon = addY(T, w === 0 ? -6 : 1 - w); return [mon, addY(mon, 6)]; }
  function daysOf(s, a, b) { return s && s.days ? s.days.filter(function (d) { return d.ymd >= a && d.ymd <= b; }) : []; }
  function cnt(days, pred) { var n = 0; days.forEach(function (d) { d.items.forEach(function (it) { if (!pred || pred(it)) n++; }); }); return n; }
  function teamOf(it) { return it.team === "A" ? "A" : it.team === "B" ? "B" : "U"; }
  function homeRender(anim) {
    var s = homeMount(); if (!HM.on) return;
    var d0 = window.store && bS(store[0]), d1 = window.store && bS(store[1]);
    if (!d0 || d0.error || !d0.stages) {
      s.innerHTML = ""; s.appendChild(homeSkel()); if (d0 && d0.error) s.insertBefore(E("div", "warn", d0.error), s.firstChild); return;
    }
    var keepSel = HM.sel, real = s; s = E("section");   // 따로 그린 뒤 바뀐 게 있을 때만 바꿔 끼움 (같은 내용이면 화면을 건드리지 않음)
    var T = (bD(store.ship) && bD(store.ship).today) || todayY(), wk = weekRange(T);
    var items0 = []; d0.stages.forEach(function (st, i) { st.items.forEach(function (x) { items0.push({ x: x, i: i }); }); });
    var dt = items0.filter(function (o) { return siteOf(o.x) === "동탄"; }).length, sn = items0.length - dt;
    var urg = items0.filter(function (o) { return o.x.u; });
    var shipT = daysOf(bD(store.ship), T, T), shipN = daysOf(bD(store.ship), addY(T, 1), addY(T, 1)), shipW = daysOf(bD(store.ship), wk[0], wk[1]);
    var inW = daysOf(bD(store.sched), T, addY(T, 6)), inT = daysOf(bD(store.sched), T, T);
    // 머리
    var hd = E("div", "hhd"); hd.setAttribute("data-a", "");
    var hl = E("div"); hl.appendChild(E("h1", null, (+T.slice(5, 7)) + "월 " + (+T.slice(8, 10)) + "일 " + WDK[dowOf(T)] + "요일"));
    var nm = myName(); hl.appendChild(E("p", null, (nm ? pnm(nm) + " · " : "") + "제조1팀 B 현황 · " + (d0.updated ? d0.updated + " 기준" : "")));
    hd.appendChild(hl);
    var lg = E("div", "hlg"); [["동탄", dt]].concat(sn ? [["TRACK", sn]] : []).forEach(function (x) { var c = E("span"); c.appendChild(E("i", x[0] === "동탄" ? "dt" : "sn")); c.appendChild(D.createTextNode(x[0] + " ")); c.appendChild(num(x[1])); c.appendChild(D.createTextNode("대")); lg.appendChild(c); });
    hd.appendChild(lg); s.appendChild(hd);
    // 숫자 칸 5개
    var kp = E("div", "hkp");
    function kpi(lab, n, unit, sub, mini, cls, k) {
      var c = E(k != null ? "button" : "div", "hk " + (cls || "")); c.setAttribute("data-a", ""); if (k != null) { c.type = "button"; c.onclick = function () { pcGo(k); }; }
      c.appendChild(E("span", "l", lab)); var v = E("div", "v"); v.appendChild(num(n)); v.appendChild(E("small", null, unit)); c.appendChild(v);
      if (sub) c.appendChild(E("span", "s", sub)); if (mini) c.appendChild(mini); kp.appendChild(c);
    }
    var stMini = E("div", "mini st"), mx0 = Math.max.apply(null, d0.stages.map(function (x) { return x.items.length; }).concat([1]));
    d0.stages.forEach(function (st) { var b = E("i"); b.dataset.g = (st.items.length / mx0).toFixed(3); b.style.background = stColor(st.label); b.title = st.label + " " + st.items.length + "대"; stMini.appendChild(b); });
    kpi("진행 중 장비", items0.length, "대", "내일 " + (d1 && d1.stages ? d1.stages.reduce(function (a, x) { return a + x.items.length; }, 0) : "-") + "대 · 공정 " + d0.stages.filter(function (x) { return x.items.length; }).length + "곳", stMini, "", 0);
    var sT = cnt(shipT), sB = cnt(shipT, function (it) { return teamOf(it) === "B"; });
    var sm = E("div", "mini ls"); shipT.forEach(function (d) { d.items.slice(0, 3).forEach(function (it) { sm.appendChild(E("span", teamOf(it) === "B" ? "b" : "", it.n)); }); }); if (sT > 3) sm.appendChild(E("span", "m", "외 " + (sT - 3) + "대")); if (!sT) sm.appendChild(E("span", "m", "오늘 출하가 없습니다"));
    kpi("오늘 출하", sT, "대", "B팀 " + sB + " · A팀 " + cnt(shipT, function (it) { return teamOf(it) === "A"; }) + " · 내일 " + cnt(shipN) + "대", sm, sT ? "gr" : "", 6);
    var wMini = E("div", "mini wkc"), wmx = 1, wd = [];
    for (var i = 0; i < 7; i++) { var k = addY(wk[0], i), n = cnt(daysOf(bD(store.ship), k, k)); wd.push([k, n]); wmx = Math.max(wmx, n); }
    wd.forEach(function (x) { var c = E("span", x[0] === T ? "td" : x[0] < T ? "ps" : ""); var b = E("i"); b.dataset.g = (x[1] / wmx).toFixed(3); c.appendChild(b); c.appendChild(E("em", null, WDK[dowOf(x[0])])); c.title = md(x[0]) + " 출하 " + x[1] + "대"; wMini.appendChild(c); });
    kpi("이번 주 출하", cnt(shipW), "대", md(wk[0]) + " ~ " + md(wk[1]) + " · 지난 날 " + cnt(daysOf(bD(store.ship), wk[0], addY(T, -1))) + "대", wMini, "", 6);
    var iMini = E("div", "mini wkc"), imx = 1, idd = [];
    for (var j = 0; j < 7; j++) { var k2 = addY(T, j), n2 = cnt(daysOf(bD(store.sched), k2, k2)); idd.push([k2, n2]); imx = Math.max(imx, n2); }
    idd.forEach(function (x) { var c = E("span", x[0] === T ? "td" : ""); var b = E("i", "in"); b.dataset.g = (x[1] / imx).toFixed(3); c.appendChild(b); c.appendChild(E("em", null, WDK[dowOf(x[0])])); c.title = md(x[0]) + " FRAME 입고 " + x[1] + "대"; iMini.appendChild(c); });
    kpi("FRAME 입고 · 7일", cnt(inW), "대", "오늘 " + cnt(inT) + "대 · 자리 미배정 " + cnt(inW, function (it) { return it.noLoc; }) + "대", iMini, "", 6);
    var um = E("div", "mini ls"); urg.slice(0, 3).forEach(function (o) { um.appendChild(E("span", "r", o.x.n)); }); if (urg.length > 3) um.appendChild(E("span", "m", "외 " + (urg.length - 3) + "대")); if (!urg.length) um.appendChild(E("span", "m", "긴급 장비가 없습니다"));
    kpi("긴급 장비", urg.length, "대", "진행 중 장비의 " + (items0.length ? Math.round(urg.length / items0.length * 100) : 0) + "%", um, urg.length ? "rd" : "", 0);
    s.appendChild(kp);
    // 공정 흐름
    var fl = pane("hflow", "공정 흐름", "오늘 공정별 장비 · 막대를 누르면 아래에 장비 목록", null);
    var ch = E("div", "fch"), mx = Math.max.apply(null, d0.stages.map(function (x) { return x.items.length; }).concat([1]));
    if (keepSel < 0 || keepSel >= d0.stages.length || !d0.stages[keepSel].items.length) { keepSel = 0; d0.stages.forEach(function (x, i) { if (x.items.length > d0.stages[keepSel].items.length) keepSel = i; }); }
    HM.sel = keepSel;
    d0.stages.forEach(function (st, i) {
      var n = st.items.length, nu = st.items.filter(function (x) { return x.u; }).length, n1 = d1 && d1.stages && d1.stages[i] ? d1.stages[i].items.length : null;
      var c = E("button", "hfc" + (i === keepSel ? " on" : "") + (n ? "" : " z")); c.type = "button"; c.style.setProperty("--c", stColor(st.label)); c.style.setProperty("--i", i);
      var top = E("div", "hfn"); top.appendChild(num(n)); c.appendChild(top);
      var bw = E("div", "hfb"); var bar = E("i"); bar.dataset.g = (n / mx).toFixed(3); bw.appendChild(bar); c.appendChild(bw);
      c.appendChild(E("span", "fl", st.label));
      c.appendChild(E("span", "fs", (n1 == null ? "" : "내일 " + n1) + (nu ? " · 긴급 " + nu : "")));
      if (nu) c.classList.add("u");
      c.onclick = function () { HM.sel = i; homeRender(false); var l = q("#pchome .flist"); if (l) l.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
      ch.appendChild(c);
    });
    var rv = E("div", "frv"); for (var r = 0; r < 3; r++) rv.appendChild(E("i", null)); ch.appendChild(rv);   // 흐르는 점 (공정 진행 방향 · 막대 바닥선을 따라)
    fl.appendChild(ch);
    requestAnimationFrame(function () { var b0 = q(".hfb", ch); if (b0) rv.style.top = (b0.parentNode.offsetTop + b0.offsetTop + b0.offsetHeight - 2) + "px"; });
    var st0 = d0.stages[keepSel], lst = E("div", "flist");
    var lh = E("div", "flh"); var lb = E("b", null, st0.label); lb.style.setProperty("--c", stColor(st0.label)); lh.appendChild(lb); lh.appendChild(E("span", null, st0.items.length + "대 · 출하가 빠른 순"));
    lh.appendChild(E("span", "sp")); lh.appendChild(go(0, "금일에서 보기")); lst.appendChild(lh);
    if (!st0.items.length) lst.appendChild(E("div", "pcempty", "이 공정에 있는 장비가 없습니다."));
    else {
      var tb = E("table", "pctb"), th = E("thead"), hr = E("tr");
      ["PROJECT NO.", "TYPE", "자리", "담당 · 업체", "출하", "남은 날"].forEach(function (t) { hr.appendChild(E("th", null, t)); }); th.appendChild(hr); tb.appendChild(th);
      var bd = E("tbody");
      st0.items.slice().sort(function (a, b) { var x = shipOf(a.n) || "9999", y = shipOf(b.n) || "9999"; return (b.u ? 1 : 0) - (a.u ? 1 : 0) || (x < y ? -1 : x > y ? 1 : 0); }).forEach(function (x, k) {
        var tr = E("tr", "r"); tr.style.setProperty("--i", k);
        var c1 = E("td"); c1.appendChild(E("span", "pn" + (x.u ? " u" : ""), x.n)); if (x.u) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } tr.appendChild(c1);
        tr.appendChild(E("td", "ty", x.t || "-")); tr.appendChild(E("td", null, locTxt(lc(x))));
        var who = eqNm(x.v || x.owner || ""); tr.appendChild(who ? E("td", null, who) : E("td", "un", "미지정"));
        var sh = shipOf(x.n); tr.appendChild(E("td", "pcn", sh ? md(sh) : "-"));
        var td = E("td"); if (sh) { var dd = dday(sh); td.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "출하됨" : "D-" + dd)); } else td.appendChild(E("span", "mut", window.SR && SR.loading ? "불러오는 중" : "-")); tr.appendChild(td);
        tr.onclick = function () { try { openEquip(x.n); } catch (e) {} };
        bd.appendChild(tr);
      });
      tb.appendChild(bd); lst.appendChild(tb);
    }
    fl.appendChild(lst); s.appendChild(fl);
    // 이번 달 출하 · 이번 주 일정
    var row = E("div", "hrow");
    row.appendChild(monthShip(T));
    row.appendChild(weekAgenda(T, wk));
    s.appendChild(row);
    // 오늘 확인할 것
    var row2 = E("div", "hrow3");
    row2.appendChild(leaveCard()); row2.appendChild(uploadCard()); row2.appendChild(hoursCard(T));
    s.appendChild(row2);
    var html = s.innerHTML;
    if (!anim && html === HM.last && real.firstChild && real.firstChild.className !== "hsk") { pcSync(); return; }
    HM.last = html;
    if (!anim) { clearTimeout(HM.aT); real.classList.remove("pa", "pin"); }   // 들어오는 움직임 중에 자료가 와도 다시 움직이지 않음
    runNums(s, anim); grow(s, anim);
    real.innerHTML = ""; while (s.firstChild) real.appendChild(s.firstChild); s = real;
    if (anim) { s.classList.add("pa"); clearTimeout(HM.aT); HM.aT = setTimeout(function () { s.classList.remove("pa"); }, 1600); }
    pcSync();
  }
  function homeSkel() { var w = E("div", "hsk"); w.appendChild(E("div", "a")); var r = E("div", "b"); for (var i = 0; i < 5; i++) r.appendChild(E("i")); w.appendChild(r); w.appendChild(E("div", "c")); return w; }
  function monthShip(T) {
    var y = +T.slice(0, 4), m = +T.slice(5, 7), nd = new Date(y, m, 0).getDate(), pre = T.slice(0, 8);
    var days = [], mxv = 1, doneA = 0, doneB = 0, leftN = 0, tot = 0;
    for (var d = 1; d <= nd; d++) {
      var k = pre + ("0" + d).slice(-2), dd = daysOf(bD(store.ship), k, k), a = cnt(dd, function (it) { return teamOf(it) === "A"; }), b = cnt(dd, function (it) { return teamOf(it) === "B"; }), u = cnt(dd, function (it) { return teamOf(it) === "U"; });
      days.push([k, a, b, u]); mxv = Math.max(mxv, a, b + u); tot += a + b + u;
      if (k <= T) { doneA += a; doneB += b + u; } else leftN += a + b + u;
    }
    var p = pane("hmon", m + "월 출하", "날짜별 · 막대 2개는 B팀 · A팀 (오늘까지는 진하게, 남은 날은 예정)", go(6, "입출하 일정"));
    var sm = E("div", "hmsum");
    [["B팀 실적", doneB, "b"], ["A팀 실적", doneA, "a"], ["남은 예정", leftN, "p"], ["이번 달 합계", tot, ""]].forEach(function (x) { var c = E("div", x[2]); c.appendChild(E("span", null, x[0])); var v = E("div"); v.appendChild(num(x[1])); v.appendChild(E("small", null, "대")); c.appendChild(v); sm.appendChild(c); });
    p.appendChild(sm);
    var ch = E("div", "mch"), gy = E("div", "gy"); var top = Math.max(2, Math.ceil(mxv / 2) * 2);
    [top, top / 2, 0].forEach(function (v) { gy.appendChild(E("span", null, String(v))); }); ch.appendChild(gy);
    var bars = E("div", "mbs");
    days.forEach(function (x, i) {
      var c = E("div", "md" + (x[0] === T ? " td" : x[0] > T ? " fu" : "") + (dowOf(x[0]) === 0 || dowOf(x[0]) === 6 ? " we" : "")); c.style.setProperty("--i", i);
      var g = E("div", "g"); var bB = E("i", "b"); bB.dataset.g = ((x[2] + x[3]) / top).toFixed(3); var bA = E("i", "a"); bA.dataset.g = (x[1] / top).toFixed(3); g.appendChild(bB); g.appendChild(bA); c.appendChild(g);
      c.appendChild(E("em", null, String(+x[0].slice(8, 10))));
      c.title = md(x[0]) + " (" + WDK[dowOf(x[0])] + ") · B팀 " + (x[2] + x[3]) + "대 · A팀 " + x[1] + "대" + (x[0] > T ? " · 예정" : "");
      bars.appendChild(c);
    });
    ch.appendChild(bars); p.appendChild(ch);
    var lg = E("div", "mlg"); [["b", "B팀 (담당 미지정 포함)"], ["a", "A팀"], ["fu", "남은 날 = 예정"]].forEach(function (x) { var c = E("span"); c.appendChild(E("i", x[0])); c.appendChild(D.createTextNode(x[1])); lg.appendChild(c); }); p.appendChild(lg);
    return p;
  }
  function weekAgenda(T, wk) {
    var p = pane("hwk", "이번 주 일정", md(wk[0]) + " ~ " + md(wk[1]) + " · 출하 · FRAME 입고", go(6, "자세히"));
    var g = E("div", "wag");
    for (var i = 0; i < 7; i++) {
      var k = addY(wk[0], i), sh = daysOf(bD(store.ship), k, k), fi = daysOf(bD(store.sched), k, k), r = E("div", "wr" + (k === T ? " td" : k < T ? " ps" : "")); r.style.setProperty("--i", i);
      var dl = E("div", "wd"); dl.appendChild(E("b", null, String(+k.slice(8, 10)))); dl.appendChild(E("span", null, WDK[dowOf(k)] + (k === T ? " · 오늘" : ""))); r.appendChild(dl);
      [["출하", sh, "o"], ["입고", fi, "i"]].forEach(function (x) {
        var c = E("div", "wc " + x[2]), n = cnt(x[1]); c.appendChild(E("span", "k", x[0] + " " + n));
        var chips = E("div", "wch"); var all = []; x[1].forEach(function (d) { d.items.forEach(function (it) { all.push(it); }); });
        all.slice(0, 4).forEach(function (it) { var ci = E("span", (teamOf(it) === "B" ? "b" : "") + (it.u ? " u" : ""), it.n); ci.title = it.n + (it.t ? " · " + it.t : "") + " · " + (it.team || "미지정") + (it.team === "A" || it.team === "B" ? "팀" : ""); chips.appendChild(ci); });
        if (all.length > 4) chips.appendChild(E("span", "m", "외 " + (all.length - 4)));
        if (!all.length) chips.appendChild(E("span", "z", "-"));
        c.appendChild(chips); r.appendChild(c);
      });
      g.appendChild(r);
    }
    p.appendChild(g); return p;
  }
  function leaveCard() {
    var L = store.leave, ls = L && L.d0 ? L.d0 : [], l1 = L && L.d1 ? L.d1 : [];
    var p = pane("hsm", "오늘 휴가", "", go(4, "연차 현황"));
    var v = E("div", "bn"); v.appendChild(num(ls.length)); v.appendChild(E("small", null, "명")); p.appendChild(v);
    var lst = E("div", "pl"); ls.forEach(function (x) { var c = E("span"); c.appendChild(E("b", null, pnm(x.n))); c.appendChild(D.createTextNode(" " + (x.k || "연차"))); lst.appendChild(c); });
    if (!ls.length) lst.appendChild(E("span", "z", "오늘 휴가인 팀원이 없습니다"));
    p.appendChild(lst); p.appendChild(E("p", "ft", l1.length ? "내일 " + l1.map(function (x) { return pnm(x.n) + " " + (x.k || "연차"); }).join(" · ") : "내일 휴가인 팀원이 없습니다"));
    return p;
  }
  function uploadCard() {
    var u = window.U && U.data && !U.data.error ? U.data : null;
    var p = pane("hsm", "검수 업로드", "", go(2, "업로드"));
    var v = E("div", "bn" + (u && u.total ? " r" : "")); v.appendChild(num(u ? u.total || 0 : 0)); v.appendChild(E("small", null, "대 업로드 필요")); p.appendChild(v);
    var lst = E("div", "pl");
    if (!u) lst.appendChild(E("span", "z", "불러오는 중입니다"));
    else { (u.people || []).slice(0, 5).forEach(function (x) { var c = E("span"); c.appendChild(E("b", null, pnm(x.name))); c.appendChild(D.createTextNode(" " + (x.items ? x.items.length : 0) + "대")); lst.appendChild(c); }); if (!(u.people || []).length) lst.appendChild(E("span", "z", "올릴 검수 시트가 없습니다")); }
    p.appendChild(lst); p.appendChild(E("p", "ft", u && u.updated ? u.updated + " 기준" : ""));
    return p;
  }
  function hoursCard(T) {
    var m = window.H && H.meta, p = pane("hsm", "오늘 근무시간", "", go(3, "근무시간"));
    if (!m || !m.grid || !m.grid.rows) { var v0 = E("div", "bn"); v0.appendChild(E("b", null, "-")); v0.appendChild(E("small", null, "받는 중")); p.appendChild(v0); p.appendChild(E("div", "pl")).appendChild(E("span", "z", "근무시간을 미리 받고 있습니다")); return p; }
    var names = (m.names || Object.keys(m.grid.rows)).filter(function (n) { return m.grid.rows[n]; }), d = +T.slice(8, 10), miss = m.missing && m.missing.names ? m.missing.names : null;
    var inN = names.filter(function (n) { var v = String((m.grid.rows[n].v || [])[d - 1] || "").trim(); return v && !/^(토|일)$/.test(v); }).length;
    var v = E("div", "bn"); v.appendChild(num(inN)); v.appendChild(E("small", null, "/ " + names.length + "명 입력")); p.appendChild(v);
    var bar = E("div", "pbar"); var bi = E("i"); bi.dataset.g = names.length ? (inN / names.length).toFixed(3) : "0"; bar.appendChild(bi); p.appendChild(bar);
    var lst = E("div", "pl"); (miss || []).forEach(function (n) { var c = E("span", "w"); c.appendChild(E("b", null, pnm(n))); c.appendChild(D.createTextNode(" 미입력")); lst.appendChild(c); });
    if (miss && !miss.length) lst.appendChild(E("span", "z", "모두 입력했습니다"));
    p.appendChild(lst); return p;
  }
  // 근무시간은 로그인 뒤 한가할 때 미리 받아 둠 (근무시간 메뉴를 누르면 바로 보이게)
  function idleHours() {
    try { if (H.loaded || hoursLock()) return; } catch (e) { return; }
    setTimeout(function () { try { idle(function () { if (H.loaded || hoursLock()) return null; return loadHoursMeta(true).then(function (x) { if (HM.on) homeRender(false); return x; }); }, "pchr"); } catch (e) {} }, 1800);
  }

  /* ───────── 6) 금일 · 명일: 공정 흐름 + 장비 표 + 오른쪽 상세 ───────── */
  var DY = { st: -1, sel: "", site: "", anim: true };
  var _render = window.render;
  window.render = render = function () {
    if (HM.on && window.cur < 2) { try { homeRender(false); } catch (e) { console.error(e); } return; }
    if (cur > 1) return _render.apply(this, arguments);
    try { return dayPc(); } catch (e) { console.error(e); return _render.apply(this, arguments); }
  };
  function dayPc() {
    var main = $("main"); main.classList.add("pcw");
    var d = bS(store[cur]), anim = DY.anim; DY.anim = false;
    if (!d) { main.innerHTML = ""; DY.last = ""; main.appendChild(homeSkel()); return; }
    if (d.error) { main.innerHTML = ""; DY.last = ""; main.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "dash");
    var wrap = E("div", "pcday");
    var pb = null; try { if (cur === 0) pb = prevBanner(); } catch (e) {}
    var lvL = E("div", "pcbn"), L = store.leave, ls = L ? (cur === 0 ? L.d0 : L.d1) : [];
    if (pb) lvL.appendChild(pb);
    if (false) { var lt = E("span", "lvp"); lt.textContent = (cur === 0 ? "오늘 휴가 " : "내일 휴가 ") + ls.map(function (x) { return pnm(x.n) + " " + (x.k || "연차"); }).join(" · "); lvL.appendChild(lt); }
    if (lvL.childNodes.length) wrap.appendChild(lvL);
    var vfI = function (s) { return s.items.filter(vfOk); };   // 사내업체 · TRACK 제외를 위 숫자에도 같이
    var fl = E("div", "pcflow"), total = 0, mx = Math.max.apply(null, d.stages.map(function (s) { return vfI(s).length; }).concat([1]));
    d.stages.forEach(function (s, i) { var n = vfI(s).length; total += n; var nu = vfI(s).filter(function (x) { return x.u; }).length;
      var b = E("button", "st" + (DY.st === i ? " on" : "") + (n ? "" : " z")); b.type = "button"; b.style.setProperty("--c", stColor(s.label)); b.style.setProperty("--i", i);
      b.appendChild(E("span", null, s.label)); var bb = E("div", "nb"); bb.appendChild(num(n)); bb.appendChild(E("small", null, "대")); b.appendChild(bb);
      var gb = E("div", "gb"); var gi = E("i"); gi.dataset.g = (n / mx).toFixed(3); gb.appendChild(gi); b.appendChild(gb);
      b.appendChild(E("em", null, nu ? "긴급 " + nu : ""));
      b.onclick = function () { DY.st = DY.st === i ? -1 : i; dayPc(); }; fl.appendChild(b); });
    wrap.appendChild(fl);
    var pn = E("div", "pcpane pcdtb"), ph = E("div", "pcph");   /* 2026-12-03 금일 · 명일도 대시보드와 같은 공정 표 */
    ph.appendChild(E("h2", null, DY.st >= 0 ? d.stages[DY.st].label : "공정별 장비"));
    ph.appendChild(E("span", "c", (cur === 0 && typeof dashOldDay === "function" && dashOldDay({ d0: d }) ? (d.label || "") + " 자료 · 오늘 자료를 받는 중입니다" : (cur === 0 ? "오늘" : "내일") + " " + (d.label || "")) + " · 진행 장비 " + total + "대"));
    ph.appendChild(E("span", "sp"));
    var chp = E("div", "pcchips");
    [["", "전체"], ["u", "긴급만"]].forEach(function (x) { var c = E("button", "pcchip" + (DY.site === x[0] ? " on" : ""), x[1]); c.type = "button"; c.onclick = function () { DY.site = x[0]; dayPc(); }; chp.appendChild(c); });
    ph.appendChild(vfChips(function () { DY.last = ""; dayPc(); })); ph.appendChild(chp); pn.appendChild(ph);
    var SG = (window.SR && SR.idx && SR.idx.stages) || d.stages.map(function (c0) { return ["", c0.label]; }), eqs = {}, order = [];
    d.stages.forEach(function (st, si) { st.items.forEach(function (x) { if (!vfOk(x) || (DY.site && (DY.site === "u" ? !x.u : siteOf(x) !== DY.site))) return; if (DY.st >= 0 && si !== DY.st) return; var e = eqs[x.n]; if (!e) { e = eqs[x.n] = { x: x, on: {}, cur: -1 }; order.push(e); } e.on[si] = 1; if (si > e.cur) e.cur = si; }); });
    order.sort(function (A, B) { var a = A.x, b = B.x, sa = shipOf(a.n) || "9999", sb = shipOf(b.n) || "9999"; return (b.u ? 1 : 0) - (a.u ? 1 : 0) || (sa < sb ? -1 : sa > sb ? 1 : 0); });
    var PT = ptTable(order, { T: todayY(), wkm: false, stg: DY.st, SG: SG, pick: DY.sel, setPick: function (n) { DY.sel = n; } });
    pn.appendChild(PT.w);
    var lg = E("div", "ptlg"); [["lgc", (cur === 0 ? "오늘" : "내일") + " 진행하는 공정"], ["lgt", "오늘 날짜"], ["lgp", "지난 날짜"]].forEach(function (y) { var c = E("span", y[0]); c.appendChild(E("i")); c.appendChild(D.createTextNode(y[1])); lg.appendChild(c); }); lg.appendChild(E("span", "n", order.length + "대 · 긴급 먼저 · 출하 빠른 순 · 줄을 누르면 장비 일정 창이 열립니다")); pn.appendChild(lg);
    wrap.appendChild(pn);
    var html = cur + wrap.innerHTML;
    if (!anim && html === DY.last && main.firstChild === DY.w) { try { pcSync(); } catch (e) {} return; }   // 같은 내용이면 화면을 건드리지 않음
    DY.last = html; DY.w = wrap;
    if (!anim) { clearTimeout(DY.aT); main.classList.remove("pa", "pin"); }
    main.innerHTML = ""; main.appendChild(wrap);
    if (anim) { main.classList.add("pa"); clearTimeout(DY.aT); DY.aT = setTimeout(function () { main.classList.remove("pa"); }, 1600); }
    runNums(main, anim); grow(main, anim);
    if (!(window.SR && SR.idx) && !dayPc.ask) { dayPc.ask = 1; try { loadEquipIndex(false).then(function () { if (cur < 2 && !HM.on) dayPc(); }); } catch (e) {} }
    try { pcSync(); } catch (e) {}
  }
  function dayDet(d) {
    var p = E("div", "pcpane pcdet"), x = null, sg = -1;
    d.stages.forEach(function (s, i) { s.items.forEach(function (y) { if (y.n === DY.sel) { x = y; sg = i; } }); });
    if (!x) { p.appendChild(E("div", "pcempty", "장비를 고르면 여기에 일정이 보입니다.")); return p; }
    var ir = idxRow(x.n), dts = ir && ir[5] ? ir[5] : [], STG = (window.SR && SR.idx && SR.idx.stages) || [];
    var h = E("div", "pcdh"), k = E("div", "k"); if (x.u) k.appendChild(E("span", "pctag r", "긴급")); if (lc(x)) k.appendChild(E("span", "pctag", locTxt(lc(x))));
    var stt = E("span", "pctag c", d.stages[sg].label); stt.style.setProperty("--c", stColor(d.stages[sg].label)); k.appendChild(stt);
    h.appendChild(k);
    h.appendChild(E("h3", null, x.n)); h.appendChild(E("p", null, [x.t || "", ir && ir[12] ? "대체 프로젝트 " + ir[12] : ""].filter(Boolean).join(" · ") || "-")); p.appendChild(h);
    var kv = E("div", "pckv");
    var sh = dts[shipI()];
    [["담당 · 업체", eqNm(x.v || x.owner || "") || "미지정"], ["지금 공정", d.stages[sg].label], ["출하", sh ? md(sh) + " · " + (dday(sh) === 0 ? "D-DAY" : dday(sh) < 0 ? "지남" : "D-" + dday(sh)) : "-"]].forEach(function (a) { var c = E("div"); c.appendChild(E("span", null, a[0])); c.appendChild(E("b", null, a[1])); kv.appendChild(c); });
    p.appendChild(kv);
    var tl = E("div", "pctl"); tl.appendChild(E("h4", null, "공정 일정"));
    var lab = STG.length ? STG.map(function (s) { return s[1]; }) : d.stages.map(function (s) { return s.label; });
    var ref = cur === 0 ? todayY() : addY(todayY(), 1);
    var nnP = eqNowNext([0, 0, 0, 0, 0, dts], STG.length ? STG : lab.map(function (l) { return ["", l]; }), ref);
    lab.forEach(function (l, i) { var dt = dts[i] || "", st = nnP.all.indexOf(i) >= 0 ? "c" : dt && dt < ref ? "d" : "";
      var r = E("div", "pctr " + st); r.style.setProperty("--i", i); r.appendChild(E("i")); r.appendChild(E("span", null, l)); r.appendChild(E("em", null, dt ? md(dt) + (dt === ref ? (cur === 0 ? " 오늘" : " 내일") : "") : "-")); tl.appendChild(r); });
    if (!dts.length) tl.appendChild(E("div", "pcempty", (window.SR && SR.loading) ? "일정을 불러오는 중입니다." : "일정 정보가 없습니다."));
    p.appendChild(tl);
    var da = E("div", "pcda"), ac = E("div", "pcact"), b1 = E("button", "pcbtn", "장비 상세"), b2 = E("button", "pcbtn pri", "입고 불출 보기");
    b1.type = b2.type = "button";
    b1.onclick = function () { try { openEquip(x.n); } catch (e) {} };
    b2.onclick = function () { try { pcMatGo(x.n); } catch (e) {} };
    ac.appendChild(b1); ac.appendChild(b2); da.appendChild(ac); p.appendChild(da);
    return p;
  }

  /* ───────── 6-2) 대시보드 (PC 전용 · 생산 · 품질 · 팀을 한 화면 격자로) ─────────
   *  자료는 휴대폰 대시보드와 같음 (금일 · 일정 · 장비통계 · 부적합 · 수입검사 · 업로드 · 연차 · 근무시간) · 서버 요청 추가 없음 */
  var DP = { anim: true };
  var _rDash = window.renderDash;
  if (typeof _rDash === "function") window.renderDash = renderDash = function () { try { return dashPc(); } catch (e) { console.error(e); return _rDash.apply(this, arguments); } };
  function okD(d) { return d && !d.error; }
  function tile(cls, title, tab, right) {
    var p = E("section", "pcpane dpt " + (cls || "")); p.setAttribute("data-a", "");
    var h = E("div", "pcph"); h.appendChild(E("h2", null, title)); h.appendChild(E("span", "sp")); if (right) h.appendChild(right);
    if (tab != null) h.appendChild(go(tab, "열기"));
    p.appendChild(h); return p;
  }
  function bigN(v, unit, sub, cls) { var b = E("div", "dpb" + (cls ? " " + cls : "")); if (typeof v === "number") b.appendChild(num(v)); else b.appendChild(E("b", null, String(v))); b.appendChild(E("small", null, unit)); if (sub) b.appendChild(E("em", null, sub)); return b; }
  function kvs(rows) { var w = E("div", "dpkv"); rows.forEach(function (x) { var d = E("div", x[2] ? "r" : ""); d.appendChild(E("span", null, x[0])); d.appendChild(E("b", null, String(x[1]))); w.appendChild(d); }); return w; }
  function wait(p, msg) { p.appendChild(E("div", "pcempty", msg || "불러오는 중입니다")); return p; }
  function hbars(list, max, lim) {   // 가로 막대 [이름, 값, 빨강, 글자]
    var w = E("div", "dphb"); if (lim) w.style.setProperty("--x", Math.min(100, lim / max * 100).toFixed(1) + "%");
    list.forEach(function (x, i) { var r = E("div", "r" + (x[2] ? " hot" : "")); r.style.setProperty("--i", i); r.appendChild(E("span", "n", x[0])); var t = E("span", "t"), b = E("i"); b.dataset.g = Math.min(1, max ? x[1] / max : 0).toFixed(3); t.appendChild(b); r.appendChild(t); r.appendChild(E("b", null, x[3] != null ? x[3] : String(x[1]))); w.appendChild(r); });
    return w;
  }
  function dayBars(s, kind) {   // 2주 날짜별 막대 (오늘부터)
    var r = schedListRange(s), w = E("div", "dpdb"), arr = [], mx = 1;
    for (var k = r[0]; k <= r[1]; k = addY(k, 1)) { var n = schedCount(schedDaysIn(s, k, k)).total; arr.push([k, n]); mx = Math.max(mx, n); }
    arr.forEach(function (x, i) { var c = E("span", (i === 0 ? "td" : "") + (dowOf(x[0]) % 6 === 0 ? " we" : "")); c.title = md(x[0]) + " " + (kind === "in" ? "입고 " : "출하 ") + x[1] + "대"; var b = E("i", kind); b.dataset.g = (x[1] / mx).toFixed(3); c.appendChild(E("u", null, x[1] ? String(x[1]) : "")); c.appendChild(b); c.appendChild(E("em", null, i === 0 ? "오늘" : String(+x[0].slice(8, 10)))); w.appendChild(c); });
    return w;
  }
  function dashPc() {
    var box = $("dash"); if (!box) return;
    var anim = DP.anim; DP.anim = false;
    var d0 = okD(bS(store[0])) ? bS(store[0]) : null, d1 = okD(bS(store[1])) ? bS(store[1]) : null, eq0 = d0 ? eqsList(d0, 0) : null, eq1 = d1 ? eqsList(d1, 1) : null, vo = viewOnly();
    var nw = new Date(); $("upd").textContent = "생산 · 품질 · 팀 · " + ("0" + nw.getHours()).slice(-2) + ":" + ("0" + nw.getMinutes()).slice(-2) + (window.DB && DB.ld ? " · 받는 중" : " 기준");
    box.innerHTML = ""; var g = E("div", "dpg");
    // 오늘 확인할 것 (가로 한 줄 · 누르면 그 화면)
    var L = [];
    if (eq0) { var u0 = eq0.filter(function (e) { return e.u; }).length; L.push(["긴급 장비", u0, "대", 0, u0 > 0]); }
    var ut = okD(U.data) ? U.data.total || 0 : null; if (ut != null) L.push(["업로드 필요", ut, "대", 2, ut > 0]);
    if (okD(NC.data)) L.push(["부적합 재납일 지남", NC.data.late || 0, "건", 8, NC.data.late > 0]);
    if (okD(IN.data)) { var iu = 0; (IN.data.list || []).forEach(function (x) { iu += x.u || 0; }); L.push(["수입검사 긴급 대기", iu, "건", 7, iu > 0]); }
    if (!vo) { var pm = prevMissing(); if (pm) L.push([pm.label + " 근무시간 미입력", pm.names.length, "명", 3, pm.names.length > 0, pm.names.map(pnm).join(" · ")]); }
    var at = E("section", "pcpane dpat"); at.setAttribute("data-a", "");
    var ah = E("div", "dph"); var hot = L.filter(function (x) { return x[4]; }).length; ah.appendChild(E("h2", null, "오늘 확인할 것")); ah.appendChild(E("span", hot ? "c r" : "c", hot ? hot + "가지" : "모두 정상입니다")); at.appendChild(ah);
    var al = E("div", "dpal");
    L.forEach(function (x) { var b = E("button", x[4] ? "hot" : ""); b.type = "button"; b.appendChild(E("span", "l", x[0])); var v = E("div", "v"); v.appendChild(num(x[1])); v.appendChild(E("small", null, x[2])); b.appendChild(v); if (x[5]) b.appendChild(E("span", "s", x[5])); b.onclick = function () { pcGo(x[3]); }; al.appendChild(b); });
    if (!L.length) al.appendChild(E("div", "pcempty", "불러오는 중입니다"));
    at.appendChild(al); g.appendChild(at);
    // 오늘 공정별 진행
    var t1 = tile("s6", "오늘 공정별 진행", 0);
    if (!d0) wait(t1); else {
      var top = E("div", "dptop"); top.appendChild(bigN(eq0.length, "대", "내일 " + (eq1 ? eq1.length : "-") + "대"));
      var soon = eq0.filter(function (e) { return e.due && e.due.dd <= 2; }).length, urg = eq0.filter(function (e) { return e.u; }).length;
      top.appendChild(kvs([["긴급", urg + "대", urg > 0], ["다음 공정 2일 안", soon + "대"]])); t1.appendChild(top);
      var mx = Math.max.apply(null, d0.stages.map(function (x) { return x.items.length; }).concat([1])), sc0 = E("div", "dpst");
      d0.stages.forEach(function (st, i) { var n = st.items.length, c = E("button", n ? "" : "z"); c.type = "button"; c.style.setProperty("--c", stColor(st.label)); c.style.setProperty("--i", i); c.title = st.label + " " + n + "대"; c.appendChild(E("b", null, String(n))); var bw = E("span", "bw"), bi = E("i"); bi.dataset.g = (n / mx).toFixed(3); bw.appendChild(bi); c.appendChild(bw); c.appendChild(E("em", null, st.label)); c.onclick = function () { HM.sel = i; pcGo("home"); }; sc0.appendChild(c); });
      t1.appendChild(sc0);
    }
    g.appendChild(t1);
    // 2주 입고 · 출하
    [["in", "2주 입고", bD(store.sched)], ["out", "2주 출하", bD(store.ship)]].forEach(function (k) {
      var s = k[2], t = tile("s3", k[1], null); var ob = go(6, "열기"); ob.onclick = function () { try { if (SC.kind !== k[0]) { SC.kind = k[0]; SC.sel = null; sset("schedKind", k[0]); } } catch (e) {} pcGo(6); }; q(".pcph", t).appendChild(ob);
      if (!s || s.error || !s.days) { g.appendChild(wait(t)); return; }
      var r = schedListRange(s), c = schedCount(schedDaysIn(s, r[0], r[1])), td = schedCount(schedDaysIn(s, schedToday(s), schedToday(s)));
      var top = E("div", "dptop"); top.appendChild(bigN(c.total, "대", md(r[0]) + " ~ " + md(r[1])));
      var rows = [["오늘", td.total + "대"], ["A팀 · B팀", c.A + " · " + c.B]]; if (c.U) rows.push(["팀 · 담당 미지정", c.U + "대", true]); if (c.noLoc && k[0] === "in") rows.push(["자리 미배정", c.noLoc + "대", true]);
      top.appendChild(kvs(rows)); t.appendChild(top); t.appendChild(dayBars(s, k[0])); g.appendChild(t);
    });
    // 이번 달 출하 (월별 · A팀 B팀 나란히)
    var sd = ST.data, t2 = tile("s4", (okD(sd) ? +String(sd.current).slice(5) + "월" : "이번 달") + " 출하", 5);
    if (!okD(sd)) wait(t2); else {
      var ms = (sd.months || []).filter(function (m) { return m.m <= sd.current; }), cm = ms.filter(function (m) { return m.m === sd.current; })[0] || {}, dn = (cm.aCnt || 0) + (cm.bCnt || 0), pl = sd.info && sd.info.planned != null ? sd.info.planned : null;
      var top2 = E("div", "dptop"); top2.appendChild(bigN(dn, pl != null ? "/ " + pl + "대" : "대", pl ? "계획의 " + Math.round(dn / pl * 100) + "%" : ""));
      top2.appendChild(kvs([["A팀 점수", cm.aPts == null ? "-" : (+cm.aPts).toFixed(1)], ["B팀 점수", cm.bPts == null ? "-" : (+cm.bPts).toFixed(1)]])); t2.appendChild(top2);
      var last = ms.slice(-6), mx2 = Math.max.apply(null, last.map(function (m) { return Math.max(m.aCnt || 0, m.bCnt || 0); }).concat([1])), mc = E("div", "dpmc");
      last.forEach(function (m, i) { var c = E("span", m.m === sd.current ? "td" : ""); c.style.setProperty("--i", i); c.title = +m.m.slice(5) + "월 · B팀 " + (m.bCnt || 0) + "대 · A팀 " + (m.aCnt || 0) + "대"; var gg = E("span", "gg"); var bB = E("i", "b"), bA = E("i", "a"); bB.dataset.g = ((m.bCnt || 0) / mx2).toFixed(3); bA.dataset.g = ((m.aCnt || 0) / mx2).toFixed(3); gg.appendChild(bB); gg.appendChild(bA); c.appendChild(gg); c.appendChild(E("em", null, +m.m.slice(5) + "월")); mc.appendChild(c); });
      t2.appendChild(mc); var lg = E("div", "dplg"); lg.innerHTML = '<span><i class="b"></i>B팀</span><span><i class="a"></i>A팀</span>'; t2.appendChild(lg);
    }
    g.appendChild(t2);
    // 부적합
    var nd = NC.data, t3 = tile("s4", "부적합 미처리", 8);
    if (!okD(nd)) wait(t3); else {
      var pe = (nd.list || []).filter(function (x) { return x.c != null ? x.c : x.p > 0; }).length;
      var top3 = E("div", "dptop"); top3.appendChild(bigN(nd.pend || 0, "건", nd.pend ? "" : "모두 처리했습니다", nd.late > 0 ? "r" : "")); top3.appendChild(kvs([["재납일 지남", (nd.late || 0) + "건", nd.late > 0], ["업체 반출", (nd.out || 0) + "건"], ["대기 장비", pe + "대"]])); t3.appendChild(top3);
      var nl = (nd.list || []).filter(function (x) { return x.p > 0; }).sort(function (a, b) { return (b.p || 0) - (a.p || 0); }).slice(0, 5), ul = E("div", "dpls");
      nl.forEach(function (x) { var r = E("button"); r.type = "button"; r.appendChild(E("b", null, x.e || "-")); r.appendChild(E("span", null, "미처리 " + (x.p || 0) + "건 · 전체 " + (x.n || 0) + "건")); r.onclick = function () { try { ncOpen(x.e); } catch (e) { pcGo(8); } }; ul.appendChild(r); });
      if (nl.length) t3.appendChild(ul);
    }
    g.appendChild(t3);
    // 수입검사
    var idd = IN.data, t4 = tile("s4", "수입검사 대기", 7);
    if (!okD(idd)) wait(t4); else {
      var tt = { p: 0, u: 0, g: 0 }, IL = (idd.list || []).map(function (x) { var v = inV(x); return { e: x.e, p: v.p || 0, u: v.u || 0, g: v.g || 0 }; });
      IL.forEach(function (x) { tt.p += x.p; tt.u += x.u; tt.g += x.g; });
      var top4 = E("div", "dptop"); top4.appendChild(bigN(tt.p, "건", tt.p ? "" : "대기 없음")); var rr = []; rr.push(["긴급 대기", tt.u + "건", tt.u > 0]); rr.push(["NG", tt.g + "건", tt.g > 0]); top4.appendChild(kvs(rr)); t4.appendChild(top4);
      var il = IL.filter(function (x) { return x.p > 0; }).sort(function (a, b) { return (b.u || 0) - (a.u || 0) || (b.p || 0) - (a.p || 0); }).slice(0, 5), ul2 = E("div", "dpls");
      il.forEach(function (x) { var r = E("button", x.u ? "r" : ""); r.type = "button"; r.appendChild(E("b", null, x.e || "-")); r.appendChild(E("span", null, "대기 " + x.p + (x.u ? " · 긴급 " + x.u : ""))); r.onclick = function () { pcGo(7); try { inspOpen(x.e); } catch (e) {} }; ul2.appendChild(r); });
      if (il.length) t4.appendChild(ul2);
    }
    g.appendChild(t4);
    // 업로드
    var ud = U.data, t5 = tile("s4", "검수 업로드 필요", 2);
    if (!okD(ud)) wait(t5); else {
      var who = 0, noOp = 0, noSite = 0; (ud.people || []).forEach(function (p) { if (p.name !== "(작업자 미입력)") who++; (p.items || []).forEach(function (it) { if (it.noOp || p.name === "(작업자 미입력)") noOp++; if (!it.site) noSite++; }); });
      var top5 = E("div", "dptop"); top5.appendChild(bigN(ud.total || 0, "대", ud.total ? "" : "올릴 것이 없습니다", ud.total ? "r" : "")); top5.appendChild(kvs([["담당자", who + "명"], ["작업자 미입력", noOp + "대", noOp > 0], ["SITE 빈칸", noSite + "대", noSite > 0]])); t5.appendChild(top5);
      var pp = (ud.people || []).slice().sort(function (a, b) { return (b.items || []).length - (a.items || []).length; }).slice(0, 6);
      if (pp.length) { var mxp = Math.max.apply(null, pp.map(function (p) { return (p.items || []).length; }).concat([1])); t5.appendChild(hbars(pp.map(function (p) { return [pnm(p.name), (p.items || []).length, false, (p.items || []).length + "대"]; }), mxp)); }
    }
    g.appendChild(t5);
    // 연차
    var LvS = store.leave, lv = LV.data, t6 = tile("s3", "오늘 연차", 4);
    if (!LvS && !okD(lv)) wait(t6); else {
      var tr = 0, tl = 0; if (okD(lv) && lv.people) lv.people.forEach(function (p) { tr += +p.remain || 0; if (p.remain != null && p.remain <= 2) tl++; });
      var top6 = E("div", "dptop"); top6.appendChild(bigN(LvS ? LvS.d0.length : "-", "명", "")); if (okD(lv)) top6.appendChild(kvs([["팀 남은 연차", (Math.round(tr * 10) / 10) + "일"], ["2일 이하", tl + "명", tl > 0]])); t6.appendChild(top6);
      if (LvS) { var pl6 = E("div", "dpnm"); [["오늘", LvS.d0], ["내일", LvS.d1]].forEach(function (x) { var r = E("div"); r.appendChild(E("span", null, x[0])); r.appendChild(E("b", null, x[1].length ? x[1].map(function (y) { return pnm(y.n) + (y.k && y.k !== "연차" ? " " + y.k : ""); }).join(" · ") : "없음")); pl6.appendChild(r); }); t6.appendChild(pl6); }
    }
    g.appendChild(t6);
    // 근무시간 (이번 주)
    var m = window.H && H.meta, t7 = tile("s5", "근무시간 · 이번 주", 3);
    if (vo) t7.appendChild(E("div", "pcempty", "보기 전용에서는 볼 수 없습니다"));
    else if (!m) wait(t7); else {
      var w = m.week, lim = (w && w.limit) || 52, pm2 = prevMissing(), near = 0, rs = [];
      if (w && w.rows && w.cur != null) { rs = w.rows.map(function (x) { return [x.n, +(x.h && x.h[w.cur]) || 0]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }); rs.forEach(function (x) { if (x[1] >= lim - 4) near++; }); }
      var top7 = E("div", "dptop"); top7.appendChild(bigN(pm2 ? pm2.names.length : "-", "명", pm2 ? pm2.label + " 미입력" : "", pm2 && pm2.names.length ? "r" : "")); top7.appendChild(kvs([[(lim - 4) + "시간 넘은 사람", near + "명", near > 0], ["주 기준", lim + "시간"]])); t7.appendChild(top7);
      if (rs.length) t7.appendChild(hbars(rs.map(function (x) { return [pnm(x[0]), x[1], x[1] >= lim - 4, (Math.round(x[1] * 10) / 10) + "시간"]; }), Math.max(lim, rs[0][1]), lim));
      else t7.appendChild(E("div", "pcempty", "이번 주 입력된 시간이 아직 없습니다"));
    }
    g.appendChild(t7);
    box.appendChild(g);
    if (anim) { box.classList.add("pa"); clearTimeout(DP.aT); DP.aT = setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim); grow(box, anim);
  }

  /* ───────── 6-3) 장비통계 (PC 전용 · 달 고르기 · 월별 점수 · 표) ───────── */
  var SP2 = { anim: true };
  var _rStats = window.renderStats;
  if (typeof _rStats === "function") window.renderStats = renderStats = function (d) { try { return statsPc(d); } catch (e) { console.error(e); return _rStats.apply(this, arguments); } };
  function f1x(n) { return n == null ? "-" : (Math.round(n * 10) / 10).toFixed(1); }
  function th(tr, t, cls) { tr.appendChild(E("th", cls || null, t)); }
  function statsPc(d) {
    var box = $("stats"); box.innerHTML = ""; var anim = SP2.anim; SP2.anim = false;
    var yb0 = stYearBar(d); if (yb0) box.appendChild(yb0);   // 📅 연도 고르기 (지난해 기록이 있을 때만 · 2026-12-06)
    if (!d) { box.appendChild(homeSkel()); return; }
    if (d.error) { box.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "stats");
    var months = d.months || [], okM = months.filter(function (m) { return m.m <= d.current; }).map(function (m) { return m.m; });
    if (!ST.sel || okM.indexOf(ST.sel) < 0) ST.sel = d.current;
    var cm = months.filter(function (m) { return m.m === ST.sel; })[0] || {}, isCur = !d.past && ST.sel === d.current, plan = isCur && d.info && d.info.planned != null;
    var tp = d.totals && d.totals.pts, tc = d.totals && d.totals.cnt, ML = function (k) { return +String(k).slice(5) + "월"; };
    var g = E("div", "spg");
    // 달 고르기
    var hd = E("div", "sphd"); hd.setAttribute("data-a", "");
    var h1 = E("div"); h1.appendChild(E("h1", null, ML(ST.sel) + " 출하 점수")); h1.appendChild(E("p", null, (isCur ? "이번 달 · " : "") + "세트 환산 점수 · 장비 대수" + (d.info && d.info.total != null ? " · 제조1팀 올해 " + d.info.total + "대 출하" : ""))); hd.appendChild(h1);
    var seg = E("div", "spms"); okM.forEach(function (k) { var b = E("button", k === ST.sel ? "on" : "", ML(k)); b.type = "button"; b.onclick = function () { ST.sel = k; statsPc(stView()); }; seg.appendChild(b); }); hd.appendChild(seg); g.appendChild(hd);
    // 숫자 칸
    var kp = E("div", "hkp h4"), dn = (cm.aCnt || 0) + (cm.bCnt || 0);
    function k4(l, v, u, s, cls, dec) { var c = E("div", "hk " + (cls || "")); c.setAttribute("data-a", ""); c.appendChild(E("span", "l", l)); var vv = E("div", "v"); vv.appendChild(num(v, "", dec)); vv.appendChild(E("small", null, u)); c.appendChild(vv); if (s) c.appendChild(E("span", "s", s)); kp.appendChild(c); }
    k4(plan ? "출하 / 예정" : "출하", dn, plan ? "/ " + d.info.planned + "대" : "대", plan ? "예정의 " + Math.round(dn / Math.max(1, d.info.planned) * 100) + "%" : "A팀 " + (cm.aCnt || 0) + " · B팀 " + (cm.bCnt || 0) + "대");
    var aw = (cm.bPts || 0) > (cm.aPts || 0);
    k4("B팀 점수", Math.round((cm.bPts || 0) * 10) / 10, "점", (cm.bCnt || 0) + "대 출하", aw ? "win" : "", 1);
    k4("A팀 점수", Math.round((cm.aPts || 0) * 10) / 10, "점", (cm.aCnt || 0) + "대 출하", !aw && (cm.aPts || 0) > (cm.bPts || 0) ? "win" : "", 1);
    if (tp) { var df = Math.round(((tp.B || 0) - (tp.A || 0)) * 10) / 10; k4("올해 누적", Math.abs(df), "점 차이", "B팀 " + f1x(tp.B) + " · A팀 " + f1x(tp.A) + "점", "", 1); kp.lastChild.querySelector(".l").textContent = "올해 누적 · " + (df >= 0 ? "B팀 앞섬" : "A팀 앞섬"); }
    if (kp.children.length === 3) kp.className = "hkp h3";
    g.appendChild(kp);
    // 월별 점수 그래프 (A · B 나란히)
    var p1 = pane("spch", "월별 점수", "세트 환산 · 막대를 누르면 그 달", null), mx = 1;
    months.forEach(function (m) { mx = Math.max(mx, m.aPts || 0, m.bPts || 0); });
    var ch = E("div", "spc");
    months.forEach(function (m, i) {
      var ok = m.m <= d.current, c = E(ok ? "button" : "div", "c" + (m.m === ST.sel ? " on" : "") + (ok ? "" : " fu")); if (ok) { c.type = "button"; c.onclick = function () { ST.sel = m.m; statsPc(stView()); }; }
      c.style.setProperty("--i", i);
      var gg = E("span", "gg"); [["b", m.bPts], ["a", m.aPts]].forEach(function (x) { var w = E("span", "w " + x[0]); w.appendChild(E("u", null, x[1] ? f1x(x[1]) : "")); var b = E("i"); b.dataset.g = ((x[1] || 0) / mx).toFixed(3); w.appendChild(b); gg.appendChild(w); }); c.appendChild(gg);
      c.appendChild(E("em", null, ML(m.m))); c.title = ML(m.m) + " · B팀 " + f1x(m.bPts) + "점 " + (m.bCnt || 0) + "대 · A팀 " + f1x(m.aPts) + "점 " + (m.aCnt || 0) + "대"; ch.appendChild(c);
    });
    p1.appendChild(ch); var lg = E("div", "dplg"); lg.innerHTML = '<span><i class="b"></i>B팀</span><span><i class="a"></i>A팀</span>'; p1.appendChild(lg);
    // 고른 달 카테고리
    var p2 = pane("spcat", ML(ST.sel) + " 카테고리별", "점수", null);
    if (cm.cats && (cm.cats.A || cm.cats.B)) p2.appendChild(catPc(d.catKeys || [], cm.cats)); else p2.appendChild(E("div", "pcempty", "이 달 카테고리 점수가 없습니다"));
    var row = E("div", "sprow"); row.appendChild(p1); row.appendChild(p2); g.appendChild(row);
    // 월별 상세 표
    var p3 = pane("", "월별 상세", "행을 누르면 그 달", null), t = E("table", "pctb sptb"), tr = E("tr");
    ["월", "B팀 점수", "B팀 대수", "A팀 점수", "A팀 대수", "합계 대수", "점수 차이"].forEach(function (x, i) { th(tr, x, i ? "nm" : ""); });
    var thd = E("thead"); thd.appendChild(tr); t.appendChild(thd); var tb = E("tbody");
    months.forEach(function (m, i) {
      var empty = m.m > d.current || (!m.aPts && !m.bPts && m.aCnt == null && m.bCnt == null), r = E("tr", "r" + (m.m === ST.sel ? " sel" : "") + (empty ? " em" : "")); r.style.setProperty("--i", i);
      var dif = Math.round(((m.bPts || 0) - (m.aPts || 0)) * 10) / 10;
      [ML(m.m), empty ? "-" : f1x(m.bPts), empty || m.bCnt == null ? "-" : m.bCnt, empty ? "-" : f1x(m.aPts), empty || m.aCnt == null ? "-" : m.aCnt, empty ? "-" : (m.aCnt || 0) + (m.bCnt || 0), empty ? "-" : dif === 0 ? "동점" : (dif > 0 ? "B팀 +" : "A팀 +") + Math.abs(dif).toFixed(1)].forEach(function (v, j) { var td = E("td", j ? "nm" : "", String(v)); if (j === 1 && dif > 0) td.className += " w"; if (j === 3 && dif < 0) td.className += " w"; r.appendChild(td); });
      if (m.m <= d.current) r.onclick = function () { ST.sel = m.m; statsPc(stView()); window.scrollTo({ top: 0, behavior: "smooth" }); };
      tb.appendChild(r);
    });
    if (tp) { var tt = E("tr", "tot"); ["합계", f1x(tp.B), tc ? tc.B : "-", f1x(tp.A), tc ? tc.A : "-", tc ? (tc.A || 0) + (tc.B || 0) : "-", ""].forEach(function (v, j) { tt.appendChild(E("td", j ? "nm" : "", String(v))); }); tb.appendChild(tt); }
    t.appendChild(tb); p3.appendChild(t);
    var row2 = E("div", "sprow b"); row2.appendChild(p3);
    var side = E("div", "spside");
    if (d.overall && (d.overall.heads || []).length) { var p4 = pane("", d.overall.title || "전체 기간 합산", "카테고리별", null); p4.appendChild(catPc(d.overall.heads || [], d.overall.rows || {})); side.appendChild(p4); }
    if (d.review) {
      var p5 = pane("", "검토 필요", d.review.count ? d.review.count + "건 · TYPE으로 분류하지 못한 장비" : "모든 장비가 자동 분류되었습니다", null);
      if (d.review.count && d.review.items && d.review.items.length) { var rt = E("table", "pctb"), rh = E("tr"); ["팀", "PROJECT NO.", "TYPE", "점수"].forEach(function (x) { th(rh, x); }); var rth = E("thead"); rth.appendChild(rh); rt.appendChild(rth); var rb = E("tbody");
        d.review.items.forEach(function (x) { var r = E("tr"); r.appendChild(E("td", null, (x.team || "?") + "팀")); r.appendChild(E("td", null, x.proj || "-")); r.appendChild(E("td", "ty", x.type || "-")); r.appendChild(E("td", x.manual !== "" ? "" : "un", x.manual !== "" ? "확정 " + x.manual + "점" : "임시 " + (x.base || "1") + "점")); rb.appendChild(r); });
        rt.appendChild(rb); p5.appendChild(rt); p5.appendChild(E("p", "spnote", "점수는 검토 필요 목록의 수동 점수 칸에 넣으면 확정됩니다")); }
      side.appendChild(p5);
    }
    if (d.rules && d.rules.length) { var p6 = pane("", "카테고리 점수 기준", "", null), rl = E("div", "sprl"); d.rules.forEach(function (r) { var x = E("div"); x.appendChild(E("b", null, r.label)); x.appendChild(E("em", null, String(r.pts))); x.appendChild(E("span", null, r.desc || "")); rl.appendChild(x); }); p6.appendChild(rl); side.appendChild(p6); }
    row2.appendChild(side); g.appendChild(row2);
    box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim); grow(box, anim);
  }
  function catPc(heads, rows) {
    var t = E("table", "pctb spct"), tr = E("tr"); th(tr, "팀"); heads.forEach(function (h) { th(tr, h, "nm"); }); var hd = E("thead"); hd.appendChild(tr); t.appendChild(hd); var tb = E("tbody");
    ["B", "A"].forEach(function (k) { if (!rows[k]) return; var r = E("tr"); r.appendChild(E("td", "tm " + k.toLowerCase(), k + "팀")); heads.forEach(function (h) { r.appendChild(E("td", "nm", f1x(rows[k][h]))); }); tb.appendChild(r); });
    t.appendChild(tb); return t;
  }

  /* ───────── 6-4) 입출하 일정 (PC 전용 · 6주 달력 + 고른 날 표) ───────── */
  var SD = { anim: true, sel: "" };
  var _rSched = window.renderSched;
  if (typeof _rSched === "function") window.renderSched = renderSched = function () { try { return schedPc(); } catch (e) { console.error(e); return _rSched.apply(this, arguments); } };
  function schedPc() {
    var box = $("sched"); box.innerHTML = ""; var anim = SD.anim; SD.anim = false;
    var out = SC.kind === "out", s = schedData();
    var g = E("div", "sdg");
    var hd = E("div", "sphd"); var h1 = E("div"); h1.appendChild(E("h1", null, out ? "출하 일정" : "FRAME 입고 일정")); h1.appendChild(E("p", null, out ? "Backlog 출하일 기준 · A팀 · B팀 · 팀/담당 미지정 모두" : "Backlog FRAME 입고일 기준 (ROBOT은 Module 작업일) · A팀 · B팀 · 팀/담당 미지정 모두")); hd.appendChild(h1);
    var seg = E("div", "spms"); [["in", "입고"], ["out", "출하"]].forEach(function (x) { var b = E("button", SC.kind === x[0] ? "on" : "", x[1]); b.type = "button"; b.onclick = function () { if (SC.kind !== x[0]) { SC.kind = x[0]; SC.sel = null; SD.sel = ""; sset("schedKind", x[0]); SD.anim = true; schedPc(); } }; seg.appendChild(b); }); hd.appendChild(seg);
    g.appendChild(hd);
    if (!s) { g.appendChild(E("div", "pcempty", "일정을 불러오는 중입니다")); box.appendChild(g); return; }
    if (s.error) { g.appendChild(E("div", "warn", s.error)); box.appendChild(g); return; }
    if (bS(store[0]) && bS(store[0]).updated) $("upd").textContent = updTxt(bS(store[0]), "dash");
    var T = schedToday(s), r = schedListRange(s), c = schedCount(schedDaysIn(s, r[0], r[1]));
    if (!SD.sel || SD.sel < s.from || SD.sel > s.to) SD.sel = T;
    // 숫자 칸
    var kp = E("div", "hkp");
    function k5(l, v, u, sub, cls) { var x = E("div", "hk " + (cls || "")); x.setAttribute("data-a", ""); x.appendChild(E("span", "l", l)); var vv = E("div", "v"); vv.appendChild(num(v)); vv.appendChild(E("small", null, u)); x.appendChild(vv); if (sub) x.appendChild(E("span", "s", sub)); kp.appendChild(x); }
    var td = schedCount(schedDaysIn(s, T, T));
    k5("앞으로 2주", c.total, "대", md(r[0]) + " ~ " + md(r[1]));
    k5("오늘", td.total, "대", "내일 " + schedCount(schedDaysIn(s, addY(T, 1), addY(T, 1))).total + "대", td.total ? "gr" : "");
    k5("B팀", c.B, "대", "2주 안"); k5("A팀", c.A, "대", "2주 안");
    k5(out ? "팀 · 담당 미지정" : "미지정 · 자리 미배정", out ? c.U : c.U + c.noLoc, "대", out ? "Backlog에 팀 정보가 없음" : "미지정 " + c.U + " · 자리 미배정 " + c.noLoc, (out ? c.U : c.U + c.noLoc) ? "rd" : "");
    g.appendChild(kp);
    // 달력 (이번 주 월요일부터 6주)
    var sp = E("div", "sdsp"), cal = pane("sdcal", "달력", "날짜를 누르면 그날 장비 · 달을 넘기면 그 달 전체를 오른쪽에 봅니다", null);
    var w0 = weekRange(T)[0], grid = E("div", "sdcg");
    WDK.split("").slice(1).concat(["일"]).forEach(function (d, i) { grid.appendChild(E("div", "wh" + (i >= 5 ? " we" : ""), d)); });
    for (var i = 0; i < 42; i++) {
      var k = addY(w0, i), dd = schedDaysIn(s, k, k)[0], its = dd ? dd.items : [], inR = k >= s.from && k <= s.to;
      var cell = E("button", "dc" + (k === T ? " td" : "") + (k < T ? " ps" : "") + (k === SD.sel && !SD.mm ? " on" : "") + (dowOf(k) % 6 === 0 ? " we" : "") + (inR ? "" : " no")); cell.type = "button";
      var top = E("div", "dt"); top.appendChild(E("b", null, (+k.slice(8, 10) === 1 || i === 0 ? +k.slice(5, 7) + "/" : "") + +k.slice(8, 10))); if (its.length) top.appendChild(E("em", null, its.length + "대")); cell.appendChild(top);
      var ch = E("div", "ch"); urgFirst(its).slice(0, 3).forEach(function (it) { ch.appendChild(E("span", teamKey(it).toLowerCase() + (it.u ? " u" : ""), it.n)); }); if (its.length > 3) ch.appendChild(E("span", "m", "외 " + (its.length - 3) + "대")); cell.appendChild(ch);
      (function (k) { cell.onclick = function () { SD.sel = k; schedPc(); }; })(k);
      grid.appendChild(cell);
    }
    cal.appendChild(grid);
    var lg = E("div", "dplg"); lg.innerHTML = '<span><i class="b"></i>B팀</span><span><i class="a"></i>A팀</span><span><i class="u"></i>팀 · 담당 미지정</span><span><i class="r"></i>긴급</span>'; cal.appendChild(lg);
    sp.appendChild(cal);
    // 고른 날 표
    var sd = schedDaysIn(s, SD.sel, SD.sel)[0], items = sd ? urgFirst(sd.items) : [], dc = schedCount(sd ? [sd] : []);
    var rp = pane("sdday pcdet", +SD.sel.slice(5, 7) + "월 " + +SD.sel.slice(8, 10) + "일 " + WDK[dowOf(SD.sel)] + "요일" + (SD.sel === T ? " · 오늘" : SD.sel === addY(T, 1) ? " · 내일" : ""), items.length + "대" + (items.length ? " · B팀 " + dc.B + " · A팀 " + dc.A + (dc.U ? " · 미지정 " + dc.U : "") : ""), null);
    if (!items.length) rp.appendChild(E("div", "pcempty", out ? "이날 출하가 없습니다" : "이날 FRAME 입고가 없습니다"));
    else {
      var t = E("table", "pctb"), hr = E("tr"); ["PROJECT NO.", "팀", out ? "TYPE" : "자리"].forEach(function (x) { hr.appendChild(E("th", null, x)); }); var th0 = E("thead"); th0.appendChild(hr); t.appendChild(th0); var tb = E("tbody");
      items.forEach(function (it, j) {
        var tr = E("tr", "r"); tr.style.setProperty("--i", j);
        var c1 = E("td"); c1.appendChild(E("span", "pn" + (it.u ? " u" : ""), it.n)); if (it.u) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } if (it.t && !out) c1.appendChild(E("div", "sub", it.t)); tr.appendChild(c1);
        var tk = teamKey(it); tr.appendChild(tk === "U" ? E("td", "un", "미지정") : E("td", "tm " + tk.toLowerCase(), it.team + "팀" + (it.owner ? " · " + eqNm(it.owner) : "")));
        tr.appendChild(out ? E("td", "ty", it.t || "-") : it.loc ? E("td", null, locTxt(lc(it))) : E("td", "un", it.noLoc ? "자리 미배정" : "-"));
        tr.onclick = function () { try { openEquip(it.n); } catch (e) {} };
        tb.appendChild(tr);
      });
      t.appendChild(tb); rp.appendChild(t);
    }
    sp.appendChild(rp); g.appendChild(sp);
    box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim);
  }

  /* ───────── 6-5) 연차 현황 (PC 전용 · 사람별 표 + 팀 달력) ───────── */
  var LP = { anim: true, open: "" };
  var _rLeave = window.renderLeave;
  if (typeof _rLeave === "function") window.renderLeave = renderLeave = function (d) { try { return leavePc(d); } catch (e) { console.error(e); return _rLeave.apply(this, arguments); } };
  function tOrd(n) { var L = (window.H && H.meta && H.meta.names) || []; var i = L.indexOf(n); return i < 0 ? 999 : i; }
  function fn1(x) { return x == null || x === "" ? "-" : String(Math.round(+x * 10) / 10); }
  function leavePc(d0) {
    var box = $("leave"); box.innerHTML = ""; var anim = LP.anim; LP.anim = false;
    if (!d0) { box.appendChild(homeSkel()); return; }
    if (d0.error) { box.appendChild(E("div", "warn", d0.error)); return; }
    $("upd").textContent = updTxt(d0, "leave");
    /* 🗓 2026-12-01 연도 전환 (지난 해 연차) · 본인 생성연차 입력 */
    try { lvNorm(d0); } catch (eN0) {}
    var d = typeof lvView === "function" ? lvView(d0) : d0; try { lvNorm(d); } catch (eN1) {} var yb = typeof lvYearBar === "function" ? lvYearBar(d0) : null;
    var g = E("div", "lpg");
    var hd = E("div", "sphd"), h1 = E("div"); hd.appendChild(h1); if (yb) { yb.className = "lpyr"; hd.appendChild(yb); } g.appendChild(hd);
    if (!d || d.error) { h1.appendChild(E("h1", null, LV.y + "년 연차")); g.appendChild(d ? E("div", "warn", d.error) : homeSkel()); box.appendChild(g); return; }
    var past = d !== d0, P = d.people || [], tr = 0, tu = 0, tpl = 0, tl = 0, tg0 = 0;
    P.forEach(function (p) { var mm = p.m && !past ? p.m : null; tr += +p.remain || 0; tu += (+p.used || 0) + (mm ? +mm.used || 0 : 0); tpl += (+p.planned || 0) + (mm ? +mm.plan || 0 : 0); tg0 += +p.gen || 0; if (!past && p.remain != null && p.remain <= 2) tl++; });
    h1.appendChild(E("h1", null, past ? d.year + "년 연차" : "올해 연차")); h1.appendChild(E("p", null, P.length + "명 · " + (past ? "반차 0.5일 · 반반차 0.25일" : "2일 이하는 빨간색") + " · 행을 누르면 쓴 날짜"));
    if (d.warn) g.appendChild(E("div", "warn", d.warn));
    var gb = typeof lvGenBox === "function" ? lvGenBox(d) : null; if (gb) { gb.className = gb.className.replace("card ", "pcpane "); g.appendChild(gb); }
    var kp = E("div", "hkp h4"); (past ? [["팀 안 쓴 연차", Math.round(tr * 10) / 10, "일", P.length + "명 합계", ""], ["팀 사용", Math.round(tu * 10) / 10, "일", "생성 " + fn1(tg0) + "일 중", ""], ["사람당 평균 사용", P.length ? Math.round(tu / P.length * 10) / 10 : 0, "일", d.year + "년 기준", ""], ["많이 남긴 사람", P.length ? Math.max.apply(null, P.map(function (p) { return +p.remain || 0; })) : 0, "일", P.length ? P.slice().sort(function (a, b) { return (+b.remain || 0) - (+a.remain || 0); }).slice(0, 2).map(function (p) { return pnm(p.name); }).join(" · ") : "없음", ""]] : [["팀 남은 연차", Math.round(tr * 10) / 10, "일", P.length + "명 합계", ""], ["팀 사용", Math.round(tu * 10) / 10, "일", "예정 " + fn1(tpl) + "일", ""], ["오늘 휴가", store.leave ? store.leave.d0.length : 0, "명", store.leave && store.leave.d0.length ? store.leave.d0.map(function (x) { return pnm(x.n); }).join(" · ") : "없음", ""], ["2일 이하 남음", tl, "명", tl ? P.filter(function (p) { return p.remain != null && p.remain <= 2; }).map(function (p) { return pnm(p.name); }).join(" · ") : "없음", tl ? "rd" : ""]]).forEach(function (x) { var c = E("div", "hk " + x[4]); c.setAttribute("data-a", ""); c.appendChild(E("span", "l", x[0])); var v = E("div", "v"); v.appendChild(num(x[1], "", x[1] % 1 ? 1 : 0)); v.appendChild(E("small", null, x[2])); c.appendChild(v); c.appendChild(E("span", "s", x[3])); kp.appendChild(c); });
    g.appendChild(kp);
    var sp = E("div", "lpsp");
    var pn = pane("", "사람별 연차", "팀 순서", null), t = E("table", "pctb lptb"), hr = E("tr");
    ["이름", past ? "안 쓴 연차" : "남은 연차", "", "생성", "사용", "예정", past ? "입사" : "입사 · 근속"].forEach(function (x, i) { hr.appendChild(E("th", i >= 3 && i <= 5 ? "nm" : null, x)); }); var th0 = E("thead"); th0.appendChild(hr); t.appendChild(th0); var tb = E("tbody");
    var me = myName(), mxg = Math.max.apply(null, P.map(function (p) { return +p.gen || 0; }).concat([1]));
    P.slice().sort(function (a, b) { return tOrd(a.name || a.n) - tOrd(b.name || b.n) || P.indexOf(a) - P.indexOf(b); }).forEach(function (p, i) {   // 팀 순서(근무시간 표와 같은 순서) 그대로
      var low = !past && p.remain != null && p.remain <= 2, r = E("tr", "r" + (low ? " low" : "") + (p.name === me ? " me" : "") + (LP.open === p.name ? " sel" : "")); r.style.setProperty("--i", i);
      r.appendChild(E("td", "pn", pnm(p.name)));
      var rv = E("td", "lrv"); rv.appendChild(E("b", null, fn1(p.remain))); rv.appendChild(E("small", null, p.gen == null && !p.m ? "생성 미입력" : p.m && !past ? "일 · 월차 " + fn1(p.m.left) + " 포함" + (p.gen == null && !p.hy ? " · 생성 미입력" : "") : "일"));   /* 2027-01-01 1년 미만도 올해 생성연차를 한 번 넣음 */ if (!past && p.name === me && p.gen != null && !LV.ge && typeof lvCanGen === "function" && lvCanGen(d)) { var gx = E("button", "lpgx", "생성 고치기"); gx.type = "button"; gx.onclick = function (ev) { ev.stopPropagation(); LV.ge = true; leavePc(LV.data); }; rv.appendChild(gx); } r.appendChild(rv);
      var bc = E("td", "bc"), bar = E("span", "lpb"), u = E("i", "u"), rm = E("i", "m"); u.dataset.g = ((+p.used || 0) / mxg).toFixed(3); rm.dataset.g = ((+p.remain || 0) / mxg).toFixed(3); bar.appendChild(u); bar.appendChild(rm); bar.title = "사용 " + fn1(p.used) + "일 · 남음 " + fn1(p.remain) + "일 / 생성 " + fn1(p.gen) + "일"; bc.appendChild(bar); r.appendChild(bc);
      /* 2026-12-21 사용 · 예정에 월차에서 빠진 것도 더함 (전에는 회계연도 연차만 보여서 1년 미만은 반차를 올려도 0으로 보였음) */
      var mU = p.m && !past ? +p.m.used || 0 : 0, mP = p.m && !past ? +p.m.plan || 0 : 0, uT = p.used == null && !mU ? p.used : (+p.used || 0) + mU, pT = p.planned == null && !mP ? p.planned : (+p.planned || 0) + mP;
      [[p.gen, 0], [uT, mU], [pT, mP]].forEach(function (v) { var td = E("td", "nm"); td.appendChild(E("b", null, fn1(v[0]))); if (v[0] != null && v[0] !== "") td.appendChild(E("small", null, "일")); if (v[1]) td.appendChild(E("small", "lpm", "월차 " + fn1(v[1]))); r.appendChild(td); });
      if (!past && p.remain != null && pT > 0) rv.appendChild(E("small", "lpaf", "예정까지 쓰면 " + fn1(Math.round((p.remain - pT) * 100) / 100) + "일"));
      var tyc = E("td", "ty", [p.hire ? "입사 " + p.hire : "", p.tenure || ""].filter(Boolean).join(" · ") || "-");
      if (p.m && !past) tyc.appendChild(E("small", "lpm", "월차 " + fn1(p.m.gen) + "일 생김 · " + lvMd(p.m.end) + " 소멸"));   // 🗓 1년 미만
      r.appendChild(tyc);
      if (p.days) r.onclick = function () { LP.open = LP.open === p.name ? "" : p.name; leavePc(LV.data); };
      tb.appendChild(r);
      if (LP.open === p.name && p.days) {
        var dr = E("tr", "lpdr"), dtd = E("td"); dtd.colSpan = 7; var w = E("div", "lpdays");
        [["사용", p.days.used || [], ""]].concat(past ? [] : [["예정", p.days.plan || [], "pl"]]).forEach(function (x) { var sec = E("div", "sec"); sec.appendChild(E("span", "k", x[0] + " " + x[1].length + "건")); var cs = E("div", "cs"); x[1].forEach(function (y) { var c = E("span", x[2], y.l); if (y.k) c.appendChild(E("b", null, y.k)); cs.appendChild(c); }); if (!x[1].length) cs.appendChild(E("span", "z", "기록이 없습니다")); sec.appendChild(cs); w.appendChild(sec); });
        var nw = null; try { if (!past) nw = p.m ? lvMLine(p) : d.year ? null : lvNewNote(p.hire); } catch (eN) {} if (nw) w.appendChild(nw);
        dtd.appendChild(w); dr.appendChild(dtd); tb.appendChild(dr);
      }
    });
    t.appendChild(tb); pn.appendChild(t);
    var lg = E("div", "dplg"); lg.innerHTML = '<span><i class="lu"></i>사용</span><span><i class="lm"></i>남음</span>'; pn.appendChild(lg);
    sp.appendChild(pn);
    if (!P.some(function (p) { return p.days; })) sp.classList.add("one");
    if (P.some(function (p) { return p.days; })) { var cp = E("div", "pcpane lpcal"); try { renderLeaveCal(cp, d); } catch (eC) { console.error(eC); } sp.appendChild(cp); }
    g.appendChild(sp); box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim); grow(box, anim);
  }

  /* ───────── 6-6) 업로드 (PC 전용 · 사람별로 묶은 표 · 오른쪽 최근 완료) ───────── */
  var UP2 = { anim: true };
  var _rUp = window.renderUpload;
  if (typeof _rUp === "function") window.renderUpload = renderUpload = function (d) { try { return upPc(d); } catch (e) { console.error(e); return _rUp.apply(this, arguments); } };
  /* ⬆ 2026-12-04 검수 업로드 다시 설계: 위 한 줄 요약 · 사람 고르기 · 한 표(출하 빠른 순) · 작업자는 표 안에서 바로 입력
   *  같은 그리기를 업로드 화면과 '업로드 창'(대시보드에서 누를 때)에 같이 씀 */
  var UPV = { f: "" };
  function upFlat(d) {
    var L = [];
    (d.people || []).forEach(function (p) { var none = p.name === "(작업자 미입력)"; p.items.forEach(function (it) { var w0 = none || it.noOp ? "" : p.name, bk0 = ""; if (!w0) { try { bk0 = upBkName(it.n, d.opNames); } catch (eB) {} }   // 2026-12-05 작업자 빈칸 → Backlog 담당자를 기본으로 (완료 기록할 때 함께 저장)
        L.push({ it: it, p: p, who: w0 || bk0, bk: !w0 && !!bk0, sh: (function () { try { return upShip(it.n) || ""; } catch (e) { return ""; } })() }); }); });
    L.sort(function (a, b) { var x = a.sh || "9999", y = b.sh || "9999"; return x < y ? -1 : x > y ? 1 : 0; });
    return L;
  }
  function upStats(d) {
    var L = upFlat(d), ST0 = window.UP_STALE || 3, o = { all: L.length, noOp: 0, noSite: 0, old: 0, soon: 0, L: L, T: ymdLocal() };
    L.forEach(function (x) { if (!x.who) o.noOp++; if (!x.it.site) o.noSite++; if (x.it.sheets.some(function (s0) { return s0.age >= ST0; })) o.old++; if (x.sh && dday(x.sh) <= 7 && dday(x.sh) >= 0) o.soon++; });
    return o;
  }
  function upOpNames(d) { var n = (d && d.opNames) || []; if (!n.length) { try { var cn = cget("names"); n = (cn && cn.names) || (H.meta && H.meta.names) || []; } catch (e) {} } return n.filter(function (x) { return x && x !== "총괄팀장"; }); }
  function upOpSave(it, name, d) {   // 표 안 작업자 입력 → 휴대폰과 같은 저장 길 (바로 목록에서 빼고 뒤에서 저장 · 실패하면 되돌림)
    name = String(name || "").trim(); if (!name) { toast("작업자 이름을 넣습니다", true); return; }
    if (!sget("editPin")) { try { openOp(it, upOpNames(d)); var i0 = $("opin"); if (i0) i0.value = name; } catch (e) {} return; }
    OP.it = it; OP.prev = ""; OP.pick = ""; $("opin").value = name; $("opgo").onclick();
  }
  function upStrip(st) {
    var w = E("div", "ups2");
    [["올릴 장비", st.all, "대", st.all ? "" : "g"], ["작업자 미입력", st.noOp, "대", st.noOp ? "w" : ""], ["일주일 안 출하", st.soon, "대", st.soon ? "r" : ""], ["3일 넘은 검수", st.old, "대", st.old ? "w" : ""], ["SITE 빈칸", st.noSite, "대", st.noSite ? "w" : ""]].forEach(function (x) {
      var c = E("div", x[3]); c.appendChild(E("span", null, x[0])); var b = E("div", "v"); b.appendChild(num(x[1])); b.appendChild(E("small", null, x[2])); c.appendChild(b); w.appendChild(c);
    });
    return w;
  }
  function upTable(d, st, redraw) {
    var wrap = E("div", "upv2");
    var who = {}; st.L.forEach(function (x) { var k = x.who || "-"; who[k] = (who[k] || 0) + 1; });
    var chips = [["", "전체", st.all]]; if (who["-"]) chips.push(["-", "작업자 미입력", who["-"], true, "w"]);
    Object.keys(who).filter(function (k) { return k !== "-"; }).sort(function (a, b) { return hgOrd(a) - hgOrd(b); }).forEach(function (k) { chips.push([k, pnm(k), who[k]]); });
    if (UPV.f && !who[UPV.f]) UPV.f = "";
    var bar = E("div", "upbar"); bar.appendChild(fchips(chips, UPV.f, function (k) { UPV.f = k; redraw(); })); wrap.appendChild(bar);
    var L = st.L.filter(function (x) { return !UPV.f || (UPV.f === "-" ? !x.who : x.who === UPV.f); });
    if (!L.length) { wrap.appendChild(E("div", "pcempty", st.all ? "고른 사람의 업로드가 없습니다" : "올릴 검수가 없습니다")); return wrap; }
    var t = E("table", "pctb uptb2"), cg = E("colgroup"); [0, 96, 76, 92, 0, 210].forEach(function (w0) { var c = E("col"); if (w0) c.style.width = w0 + "px"; cg.appendChild(c); }); t.appendChild(cg);
    var hr = E("tr"); ["PROJECT NO.", "업체", "SITE", "출하", "올릴 검수", "작업자"].forEach(function (x) { hr.appendChild(E("th", null, x)); }); var th0 = E("thead"); th0.appendChild(hr); t.appendChild(th0);
    var tb = E("tbody"), names = upOpNames(d), dl = E("datalist"); dl.id = "upnm" + Math.random().toString(36).slice(2, 7); names.forEach(function (n) { var o = E("option"); o.value = n; dl.appendChild(o); }); wrap.appendChild(dl);
    L.forEach(function (x, k) {
      var it = x.it, r = idxRow(it.n), tr = E("tr", "r" + (r && r[7] ? " u" : "")); tr.style.setProperty("--i", Math.min(24, k)); tr.setAttribute("data-upr", String(it.n).replace(/"/g, ""));
      var c1 = E("td", "upn2"), nb = E("button", "upn", it.n); nb.type = "button"; nb.onclick = function () { try { openEquip(it.n); } catch (e) {} }; c1.appendChild(nb); c1.appendChild(window.eqFolderBtn(it.n, "", "eqfd eqfdn", it.t));   /* 📁 장비 폴더 */
      var sub = [it.t || ""]; try { var sn = upSn(it.n); if (sn) sub.push("대체 " + sn); } catch (eS) {} if (it.un) sub.push("Backlog 담당자 미지정"); c1.appendChild(E("div", "sub", sub.filter(Boolean).join(" · "))); tr.appendChild(c1);
      tr.appendChild(E("td", "mut", r && r[8] ? String(r[8]) : "-"));
      var c2 = E("td"), sb = E("button", "upsite" + (it.site ? (it.site === "동탄" ? "" : " hq") : " empty"), it.site || "빈칸"); sb.type = "button"; sb.title = "동탄 · 본사를 고릅니다"; sb.onclick = function () { try { openSite(it); } catch (e) {} }; c2.appendChild(sb); tr.appendChild(c2);
      var cS = E("td", "upsh"); if (x.sh) { var dd = dday(x.sh); cS.appendChild(E("span", "d", md(x.sh))); cS.appendChild(E("em", dd <= 1 ? "r" : dd <= 3 ? "o" : "", dd < 0 ? "출하함" : dd === 0 ? "D-DAY" : "D-" + dd)); } else cS.appendChild(E("span", "mut", "미정")); tr.appendChild(cS);
      var c3 = E("td", "upk"); it.sheets.forEach(function (s0) { var b = E("button", "upb" + (s0.age >= (window.UP_STALE || 3) ? " old" : s0.age >= 1 ? " mid" : "")); b.type = "button"; b.setAttribute("data-upk", (it.n + "|" + s0.label).replace(/"/g, "")); b.appendChild(E("b", null, s0.label)); b.appendChild(E("span", null, s0.age >= 1 ? s0.age + "일 지남" : "오늘")); b.title = s0.label + " 업로드를 마쳤으면 눌러 완료 처리합니다"; b.onclick = function () { try { openConfirm(it, s0); } catch (e) {} }; var bw = E("span", "upbw"); bw.appendChild(b); bw.appendChild(window.eqFolderBtn(it.n, s0.label, "eqfd eqfdk", it.t)); c3.appendChild(bw); });   /* 📁 칸마다 회사 서버 폴더 */ if (it.done1) c3.appendChild(E("span", "updn", "1차검수 완료")); tr.appendChild(c3);
      var c4 = E("td", "upw2");
      if (x.bk) {   // Backlog 담당자 기본값: 이름만 표시 · 바꾸기 = 작업자 입력 창 (Backlog 이름을 골라 둔 상태)
        var bw = E("div", "upwho"); bw.appendChild(E("b", null, pnm(x.who))); var be = E("button", "pclink", "바꾸기"); be.type = "button"; be.title = "Backlog 담당자를 기본으로 보여 줍니다 · 검수를 완료로 기록할 때 이 이름이 작업자로 함께 저장됩니다"; be.onclick = function () { try { openOp(it, upOpNames(d)); } catch (e) {} }; bw.appendChild(be); c4.appendChild(bw);
      } else if (!x.who) {
        var f = E("div", "upf"), ip = E("input"); ip.type = "text"; ip.placeholder = "작업자 이름"; ip.setAttribute("list", dl.id); ip.maxLength = 20; ip.autocomplete = "off"; ip.spellcheck = false;
        var bkn = ""; try { bkn = upBkName(it.n, names); } catch (eB) {} if (bkn) { ip.value = bkn; ip.className = "bk"; ip.title = "Backlog 담당자를 미리 넣었습니다 · 실제 작업자가 다르면 고쳐서 넣습니다"; ip.oninput = function () { ip.classList.toggle("bk", ip.value.trim() === bkn); }; f.classList.add("hasbk"); }
        var ok = E("button", "pcbtn", "넣기"); ok.type = "button";
        var go = function () { var v = ip.value.trim(); if (!v) { ip.focus(); ip.classList.add("bad"); setTimeout(function () { ip.classList.remove("bad"); }, 600); return; } ok.disabled = true; ok.textContent = "저장 중"; tr.classList.add("going"); upOpSave(it, v, d); };
        ip.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } };
        ok.onclick = go; f.appendChild(ip); f.appendChild(ok); c4.appendChild(f);
      } else {
        var nw = E("div", "upwho"); nw.appendChild(E("b", null, pnm(x.who))); var ed = E("button", "pclink", "바꾸기"); ed.type = "button"; ed.onclick = function () { try { openOp(it, upOpNames(d), x.who); } catch (e) {} }; nw.appendChild(ed); c4.appendChild(nw);
      }
      tr.appendChild(c4); tb.appendChild(tr);
    });
    t.appendChild(tb); var tw = E("div", "uptw"); tw.appendChild(t); wrap.appendChild(tw);
    return wrap;
  }
  function upSideFit() {
    var rc = D.querySelector("#upload .upside"); if (!rc) return;
    if (getComputedStyle(rc).position !== "sticky") { rc.style.maxHeight = ""; return; }   /* 좁은 화면(한 줄로 쌓일 때)은 그대로 */
    var tb = D.getElementById("pctool"), tbH = tb && tb.getClientRects().length ? tb.getBoundingClientRect().height + 24 : 20;
    var top = Math.max(84, rc.getBoundingClientRect().top);
    rc.style.maxHeight = Math.max(360, Math.floor(window.innerHeight - top - tbH)) + "px";
  }
  if (!window.__upFitR) { window.__upFitR = 1; window.addEventListener("resize", function () { if ($("upload") && $("upload").offsetParent) upSideFit(); }); }
  function upDonePane(d) {
    var dn = pane("pcdet", "최근 완료", d.done.length + "건 · 3일 안 · 잘못 누른 것은 되돌리기", null), lst = E("div", "updl");
    d.done.forEach(function (x) {
      var r = E("div", "r"); var top = E("div", "t"); var nb = E("button", "upn", x.n); nb.type = "button"; nb.onclick = function () { try { openEquip(x.n); } catch (e) {} }; top.appendChild(nb); top.appendChild(E("span", "lb", x.label + " 완료")); r.appendChild(top);
      var bt = E("div", "b"); bt.appendChild(E("span", "who", x.at + " · " + (x.by === "시트" ? "직접 완료" : x.by ? pnmTxt(x.by) + " 완료" : "앱에서 완료")));
      var ub = E("button", "undo", "되돌리기"); ub.type = "button"; ub.onclick = function () { if (!ub.classList.contains("sure")) { ub.classList.add("sure"); ub.textContent = "한 번 더 누르면 되돌립니다"; setTimeout(function () { if (!ub.disabled) { ub.classList.remove("sure"); ub.textContent = "되돌리기"; } }, 4000); return; } try { upUndo(x, ub); } catch (e) {} };
      bt.appendChild(ub); r.appendChild(bt); lst.appendChild(r);
    });
    dn.appendChild(lst); return dn;
  }
  /* 2026-12-07 이번 달 출하 완료: 검수 업로드까지 끝내고 이번 달(1일 ~ 오늘)에 출하한 B팀 장비 · 장비 목록으로 계산 (서버 요청 없음) */
  function upShipDone(d) {
    if (!(window.SR && SR.idx && SR.idx.rows)) return null;
    var T = ymdLocal(), m0 = T.slice(0, 8) + "01", si = shipI(), pend = {};
    try { upFlat(d).forEach(function (x) { pend[normQ(x.it.n)] = 1; }); } catch (e) {}
    var L = SR.idx.rows.filter(function (r) { var sd = r[5] && r[5][si]; return r[3] === "B" && sd && sd >= m0 && sd <= T && !pend[normQ(r[0])]; });
    L.sort(function (a, b) { var x = a[5][si], y = b[5][si]; return x < y ? 1 : x > y ? -1 : (a[0] < b[0] ? -1 : 1); });
    return L;
  }
  function upShipPane(L) {
    var T = ymdLocal(), p = pane("pcdet upshp", "이번 달 출하 완료", L.length + "대 · 검수 업로드까지 끝낸 장비", null), lst = E("div", "updl");
    if (!L.length) lst.appendChild(E("div", "inote ipad", "이번 달에 출하한 장비가 아직 없습니다"));
    L.forEach(function (r) {
      var sd = r[5][shipI()], row = E("div", "r"), top = E("div", "t"), nb = E("button", "upn", r[0]); nb.type = "button"; nb.onclick = function () { try { openEquip(r[0]); } catch (e) {} };
      top.appendChild(nb); top.appendChild(E("span", "lb", sd === T ? "오늘 출하" : md(sd) + " 출하")); row.appendChild(top);
      var bt = E("div", "b"), mg = ""; try { mg = eqNm(mgrOf(r)); } catch (e) {}
      bt.appendChild(E("span", "who", [r[1] || "", mg].filter(Boolean).join(" · "))); row.appendChild(bt); lst.appendChild(row);
    });
    p.appendChild(lst); return p;
  }
  function upPc(d) {
    var box = $("upload"); box.innerHTML = ""; var anim = UP2.anim; UP2.anim = false;
    try { upModalDraw(); } catch (eM) {}
    if (!d) { box.appendChild(homeSkel()); return; }
    if (d.error) { box.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "up"); try { setBadge(d.total); } catch (eB) {}
    try { upSort(d); } catch (eS) {}
    var g = E("div", "upg upg2");
    if (U.msg) { var mm = E("div", U.msg.err ? "warn" : "okmsg", String(U.msg.t).replace(EMO, "")); mm.style.whiteSpace = "pre-line"; g.appendChild(mm); U.msg = null; }
    var st = upStats(d);
    var hd = E("div", "sphd uphd2"); var h1 = E("div"); h1.appendChild(E("h1", null, "검수 업로드")); h1.appendChild(E("p", null, "출하 빠른 순입니다. 검수를 누르면 완료 처리하고, 작업자 칸에 이름을 넣으면 목록에서 빠집니다.")); hd.appendChild(h1); hd.appendChild(upStrip(st)); g.appendChild(hd);
    var shL = upShipDone(d); if (!shL && !UP2.ixAsk) { UP2.ixAsk = 1; try { loadEquipIndex(false).then(function () { if (window.cur === 2 && U.data) upPc(U.data); }); } catch (eI) {} }
    var hasR = (d.done && d.done.length) || shL;
    var sp = E("div", "upsp" + (hasR ? "" : " one"));
    var pn = E("div", "pcpane upmain"); pn.appendChild(upTable(d, st, function () { upPc(U.data); })); sp.appendChild(pn);
    if (hasR) { var rc = E("div", "upside"); if (shL) rc.appendChild(upShipPane(shL)); if (d.done && d.done.length) rc.appendChild(upDonePane(d)); sp.appendChild(rc); }
    if (hasR) requestAnimationFrame(upSideFit);   /* 2026-12-21 오른쪽 두 칸이 화면 아래(도구 줄 위)에서 끝나게 → 목록은 안에서 스크롤 */   /* 오른쪽 위 = 이번 달 출하 완료 · 아래 = 최근 완료 */
    g.appendChild(sp); box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim);
  }
  /* 업로드 창: 대시보드 · 홈에서 '업로드'를 누르면 화면을 넘기지 않고 창으로 (같은 표 · 같은 입력) */
  function upModalDraw() {
    var ov = D.getElementById("pcupm"); if (!ov) return;
    var a0 = D.activeElement; if (a0 && a0.tagName === "INPUT" && ov.contains(a0) && a0.value) return;   // 작업자 이름을 적는 중이면 다시 그리지 않음
    var body = q(".fmb", ov), d = U.data, y = body.scrollTop; body.innerHTML = "";
    if (!d) { body.appendChild(homeSkel()); return; }
    if (d.error) { body.appendChild(E("div", "warn", d.error)); return; }
    try { upSort(d); } catch (eS) {}
    var st = upStats(d), sb = q(".fmh .sub", ov); if (sb) sb.textContent = updTxt(d, "up");
    body.appendChild(upStrip(st)); body.appendChild(upTable(d, st, upModalDraw)); runNums(body, false); body.scrollTop = y;
  }
  window.pcUpModal = function () {
    var old = D.getElementById("pcupm"); if (old) old.parentNode.removeChild(old);
    var ov = E("div"); ov.id = "pcupm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "검수 업로드"); ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div"); ht.appendChild(E("h3", null, "검수 업로드")); ht.appendChild(E("p", "sub", "")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    bx.appendChild(E("div", "fmb"));
    var ft = E("div", "fmf"), g2 = E("button", "pcbtn", "업로드 화면에서 보기"); g2.type = "button"; ft.appendChild(g2); ft.appendChild(E("span", "sp")); ft.appendChild(E("small", null, "검수를 누르면 완료 처리 · 작업자 칸에 이름을 넣고 Enter · Esc로 닫습니다")); bx.appendChild(ft);
    D.body.appendChild(ov); upModalDraw(); requestAnimationFrame(function () { ov.classList.add("on"); });
    var usig = function () { var d = U.data; try { return d ? JSON.stringify([d.total, (d.people || []).map(function (p) { return [p.name, p.items.map(function (i) { return i.n + (i.noOp ? "*" : "") + (i.site || "") + i.sheets.map(function (x) { return x.label; }).join(); })]; }), (d.done || []).length]) : ""; } catch (e) { return ""; } }, last = usig();
    var tw = setInterval(function () { if (!ov.parentNode) { clearInterval(tw); return; } var a2 = D.activeElement; if (a2 && a2.tagName === "INPUT" && ov.contains(a2) && a2.value) return; var s2 = usig(); if (s2 !== last) { last = s2; upModalDraw(); } }, 700);   // 업로드 자료가 바뀌면 창도 바로 (적는 중이면 기다림)
    if (!U.data || Date.now() - (U.at || 0) > 60000) { try { loadUpload(); } catch (e) {} }
    function key(e) { if (e.key === "Escape" && !q(".ov.on") && !D.getElementById("pccfm")) { e.stopPropagation(); close(); } }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
    xb.onclick = close; g2.onclick = function () { close(); pcGo(2); }; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  };

  /* ───────── 6-7) 수입검사 · 부적합 · 입고 불출 (PC 전용 · 왼쪽 장비 목록 + 오른쪽 상세 한 화면) ─────────
   *  휴대폰은 목록 → 상세로 화면이 바뀜 · PC는 목록을 그대로 두고 오른쪽에 고른 장비 상세 (같은 그리기 · 같은 자료) */
  function splitPc(id, key, getEq, setEq, orig, empty) {
    var box = $(id); if (!box) return;
    var eq = getEq(), L = E("div", "mdL"), R = E("div", "pcpane mdR");
    try { setEq(""); orig(); } catch (e) { console.error(e); } finally { setEq(eq); }
    while (box.firstChild) L.appendChild(box.firstChild);
    if (eq) {
      try { orig(); } catch (e2) { console.error(e2); }
      while (box.firstChild) R.appendChild(box.firstChild);
      qa(".ib", R).forEach(function (b) { if (/장비 목록|목록/.test(b.textContent)) { b.textContent = "닫기"; b.classList.add("mdx"); } });
      qa("button", L).forEach(function (b) { var t = b.querySelector("b"); if (t && normQ(t.textContent) === normQ(eq)) b.classList.add("pcsel"); });
    } else { var z = E("div", "mdz"); z.appendChild(E("b", null, "장비를 고릅니다")); z.appendChild(E("span", null, empty)); R.appendChild(z); }
    box.appendChild(L); box.appendChild(R); box.classList.add("mdw");
    if (eq && box._eq !== eq) { R.classList.remove("in"); void R.offsetWidth; R.classList.add("in"); }
    box._eq = eq;
  }
  [["renderInsp", "insp", function () { return IN.eq; }, function (v) { IN.eq = v; }, "왼쪽 목록에서 장비를 누르면 여기에 검사 목록 · NG 이력이 나옵니다"],
   ["renderNc", "nc", function () { return NC.eq; }, function (v) { NC.eq = v; }, "왼쪽 목록에서 장비를 누르면 여기에 부적합 기록이 나옵니다"],
   ["renderMat", "mat", function () { return MT.prj; }, function (v) { MT.prj = v; }, "왼쪽에서 장비를 누르면 여기에 입고 · 불출 품목이 나옵니다"]].forEach(function (x) {
    var o = window[x[0]]; if (typeof o !== "function") return;
    var f = function () { var a = arguments, me = this; splitPc(x[1], x[0], x[2], x[3], function () { return o.apply(me, a); }, x[4]); };
    window[x[0]] = f; try { if (x[0] === "renderInsp") renderInsp = f; else if (x[0] === "renderNc") renderNc = f; else renderMat = f; } catch (e) {}
  });
  // 상세를 열 때 휴대폰처럼 맨 위로 올리지 않음 (목록 자리 그대로)
  ["inspOpen", "ncOpen"].forEach(function (fn) { var o = window[fn]; if (typeof o !== "function") return; var f = function () { var y = window.pageYOffset, r = o.apply(this, arguments); window.scrollTo(0, y); return r; }; window[fn] = f; try { if (fn === "inspOpen") inspOpen = f; else ncOpen = f; } catch (e) {} });

  /* ───────── 7) 근무시간: 위 요약 · 팀 한 장 표 (칸을 누르고 숫자 → Enter) · 사람별 막대 ───────── */
  var HG = { sel: null, sig: "", msg: "", anim: true };
  function hrsMount() {
    var hs = $("hours"); if (!hs) return;
    var box = D.getElementById("pchg");
    if (!box) { box = E("div", "pcpane"); box.id = "pchg"; hs.insertBefore(box, hs.firstChild); }
    var sum = D.getElementById("pchs"); if (!sum) { sum = E("div"); sum.id = "pchs"; hs.insertBefore(sum, box); }
    HG.anim = true; HG.sig = ""; hrsArrange(); hrsDraw();
  }
  function hrsArrange() {
    var hs = $("hours"), L = D.getElementById("pcL"), R = D.getElementById("pcR"), box = D.getElementById("pchg"), sum = D.getElementById("pchs");
    if (!L) { L = E("div"); L.id = "pcL"; R = E("div"); R.id = "pcR"; hs.appendChild(L); hs.appendChild(R); }
    if (sum && hs.firstChild !== sum) hs.insertBefore(sum, hs.firstChild);
    if (box && sum && box.previousSibling !== sum) hs.insertBefore(box, sum.nextSibling);
    var hero = $("hhero"); if (hero && hero.parentNode !== R) R.insertBefore(hero, R.firstChild);
    [].slice.call(hs.children).forEach(function (c) {
      if (c === box || c === L || c === R || c === sum) return;
      if (c.classList.contains("form") || (c.classList.contains("hsec") && c.id !== "hsecTeam")) R.appendChild(c); else L.appendChild(c);
    });
  }
  function isLv(v) { return /연차|반차|공가|대휴|휴가|병가|경조/.test(String(v || "")); }
  function hrsSum(m, g, names, today, nd, pre) {
    var sum = D.getElementById("pchs"); if (!sum) return;
    var tot = {}, all = 0, d = +today.slice(8, 10), inN = 0;
    names.forEach(function (n) { var v = g.rows[n].v || [], t = 0; v.forEach(function (x) { if (/^\d+(\.\d+)?$/.test(String(x).trim())) t += +x; }); tot[n] = t; all += t; var tv = String(v[d - 1] || "").trim(); if (tv && !/^(토|일)$/.test(tv)) inN++; });
    var w = m.week, over = 0; if (w && w.rows) w.rows.forEach(function (r) { (r.h || []).forEach(function (h, i) { if (i < w.cur && +h > (w.limit || 52)) over++; }); });
    var sig = JSON.stringify(tot) + inN + over; if (sum._sig === sig && sum.childNodes.length) return; sum._sig = sig;
    sum.innerHTML = "";
    var kp = E("div", "hkp h4");
    [["이번 달 팀 합계", all, "시간", (g.m || +today.slice(5, 7)) + "월 1일 ~ 오늘"], ["1인 평균", names.length ? all / names.length : 0, "시간", names.length + "명 기준", 1], ["오늘 입력", inN, "/ " + names.length + "명", m.missing && m.missing.names && m.missing.names.length ? "미입력 " + m.missing.names.map(pnm).join(" · ") : "모두 입력했습니다"], ["주 52시간 넘은 주", over, "번", over ? "지난 주까지 · 아래 표에서 빨간 칸" : "지난 주까지 없습니다"]].forEach(function (x) {
      var c = E("div", "hk" + (x[0] === "주 52시간 넘은 주" && x[1] ? " rd" : "")); c.setAttribute("data-a", ""); c.appendChild(E("span", "l", x[0])); var v = E("div", "v"); v.appendChild(num(Math.round(x[1] * 10) / 10, "", x[4] ? 1 : 0)); v.appendChild(E("small", null, x[2])); c.appendChild(v); c.appendChild(E("span", "s", x[3])); kp.appendChild(c); });
    sum.appendChild(kp);
    var pb = E("div", "pcpane hbars"); pb.setAttribute("data-a", ""); var ph = E("div", "pcph"); ph.appendChild(E("h2", null, "사람별 이번 달 근무시간")); ph.appendChild(E("span", "c", "많은 순 · 막대를 누르면 그 사람 입력 칸이 열립니다")); pb.appendChild(ph);
    var mxh = Math.max.apply(null, names.map(function (n) { return tot[n]; }).concat([1])), avg = names.length ? all / names.length : 0, me = myName();
    var bl = E("div", "hbl");
    names.slice().sort(function (a, b) { return (tot[b] - tot[a]) || hgOrd(a) - hgOrd(b); }).forEach(function (n, i) {
      var r = E("button", "hbr" + (n === me ? " me" : "")); r.type = "button"; r.style.setProperty("--i", i);
      r.appendChild(E("span", "n", pnm(n)));
      var t = E("span", "t"); var b = E("i"); b.dataset.g = (tot[n] / mxh).toFixed(3); t.appendChild(b); r.appendChild(t);
      r.appendChild(num(Math.round(tot[n] * 10) / 10, "h", tot[n] % 1 ? 1 : 0));
      if (mn) r.onclick = function () { pick(n, today); HG.sig = ""; hrsDraw(); var v0 = $("hval"); if (v0) v0.focus(); };
      bl.appendChild(r);
    });
    bl.style.setProperty("--x", (avg / mxh * 100).toFixed(1) + "%");
    var avl = E("span", "havl"); avl.appendChild(E("i")); avl.appendChild(D.createTextNode("팀 평균 " + (Math.round(avg * 10) / 10) + "시간")); ph.appendChild(E("span", "sp")); ph.appendChild(avl);
    pb.appendChild(bl); sum.appendChild(pb);
    runNums(sum, HG.anim); grow(sum, HG.anim);
  }
  function hrsSeg() { return agOk() ? pgSeg([["h", "근무시간"], ["ap", "결재상신"]], "h", function (v) { if (v === "ap") apOpen(); }) : null; }
  function hrsDraw() {
    var box = D.getElementById("pchg"); if (!box) return;
    var m = window.H && H.meta, g = m && m.grid;
    if (!g || !g.rows) {
      var hd0 = D.getElementById("pchh"); if (hd0 && !hd0.childNodes.length) { hd0._s = ""; hd0.appendChild(pgHead("근무시간", "근무시간을 받는 중입니다", hrsSeg())); }   // 제목은 바로
      try { hrsPanel(pgPanel(3)); } catch (eP) {}
      if (box.firstChild && /gsk|pcempty/.test(box.firstChild.className || "") && box.childNodes.length === 1) return;   // 받는 중 화면을 1.2초마다 다시 그리지 않음 (깜빡임)
      box.innerHTML = ""; box.appendChild(window.hoursLock && viewOnly() ? E("div", "pcempty", "보기 전용에서는 근무시간을 볼 수 없습니다.") : gridSkel()); var s0 = D.getElementById("pchs"); if (s0 && !s0.childNodes.length) s0.appendChild(homeSkel()); return; }
    var tdy0 = m.today || todayY(), cym0 = tdy0.slice(0, 7);
    if (!HG.mon && g.m && g.m !== +tdy0.slice(5, 7)) {   // 🗓 달이 바뀌었는데 서버 표가 아직 지난달이면 → 이번 달 표를 따로 받아서 보여 줌 (12시 지나도 11월로 남던 것)
      var cg = hgPast(cym0); if (cg && cg.rows) { cg.m = cg.m || +tdy0.slice(5, 7); g = cg; }
      else { if (!(box.firstChild && /pcempty/.test(box.firstChild.className || ""))) { box.innerHTML = ""; box.appendChild(E("div", "pcempty", (+tdy0.slice(5, 7)) + "월 근무시간을 받는 중입니다")); } HG.sig = ""; return; }
    }
    var gCur = g, pastG = HG.mon ? hgPast(HG.mon) : null; if (HG.mon && pastG && pastG.rows) g = pastG;   // 지난달 · 지지난달 보기
    var sig = (HG.mon || "") + (HG.mon && !pastG ? "ld" : "") + JSON.stringify(g.rows) + ":" + (HG.sel ? HG.sel.join() : "") + HG.msg + (HG.clr ? HG.clr.join() : ""); if (sig === HG.sig && box.childNodes.length) return; HG.sig = sig;
    var today = m.today || todayY(), y = +today.slice(0, 4), mon = g.m || +today.slice(5, 7); if (mon > +today.slice(5, 7) + 1) y--;
    var nd = new Date(y, mon, 0).getDate(), pre = y + "-" + ("0" + mon).slice(-2) + "-", names = hgNames((m.names || Object.keys(g.rows)).filter(function (n) { return g.rows[n]; }));
    var anim = HG.anim; HG.anim = false;
    if (!anim) { var hs0 = $("hours"); if (hs0 && hs0.classList.contains("pgin")) { hs0.classList.remove("pin", "pgin"); clearTimeout(hs0._pinT); } }   // 새 값으로 다시 그릴 땐 줄 움직임을 다시 틀지 않음 (두 번 새로고침처럼 보이던 것)
    if (g === gCur) { try { hrsSum(m, g, names, today, nd, pre); } catch (eS) { console.error(eS); } }
    var me = myName(), past = g !== gCur;
    box.innerHTML = "";
    /* 한 표에 다 담음: 주는 월~일로 묶고(주 52시간 체크와 같은 기준) 주 합계 칸 = 서버 주 합계(휴가 인정 · 지난달 포함) · 끝난 주만 색으로 판정 */
    var W = m.week && m.week.weeks ? m.week : null, lim = (W && W.limit) || 52, wrow = {}, wlv = {}; if (W) (W.rows || []).forEach(function (r) { wlv[r.n] = r.lv || []; wrow[r.n] = (r.h || []).map(function (h, i) { return h === "" || h == null ? h : Math.round(((+h || 0) - (+(r.lv || [])[i] || 0)) * 10) / 10; }); });   /* 2026-12-07 주 합계 = 순수 근무시간 (연차 · 공가 인정 시간 빼고) */
    function wIdx(k) { if (!W) return -1; for (var i = 0; i < W.weeks.length; i++) if (k >= W.weeks[i].from && k <= W.weeks[i].to) return i; return -1; }
    var cols = [], grp = [], cg = null;
    for (var d = 1; d <= nd; d++) { var w = new Date(y, mon - 1, d).getDay(), k0 = pre + ("0" + d).slice(-2); if (!cg) { cg = { a: d, n: 0, wi: wIdx(k0) }; grp.push(cg); } cols.push({ d: d, w: w }); cg.n++; if (w === 0 || d === nd) { cols.push({ ws: 1, end: d, g: cg }); cg.b = d; cg = null; } }
    var ph = E("div", "pcph"); ph.appendChild(E("h2", null, mon + "월 근무시간"));
    ph.appendChild(E("span", "c", "주는 월요일부터 일요일까지 · 주 합계는 실제 근무시간만 (연차 · 공가 빼고) · 끝난 주만 " + lim + "시간 판정 · 휴가가 있는 주는 모자람 판정을 하지 않습니다"));
    ph.appendChild(E("span", "sp"));
    var lgd = E("div", "hlgd"); [["q0", "8 이하"], ["q1", "9"], ["q2", "10"], ["q3", "11 이상"]].forEach(function (x) { var c = E("span"); c.appendChild(E("i", x[0])); c.appendChild(D.createTextNode(x[1])); lgd.appendChild(c); });
    var l2 = E("span", "wl"); l2.appendChild(E("i", "wun")); l2.appendChild(D.createTextNode(lim + " 미달")); lgd.appendChild(l2); var l3 = E("span", "wl"); l3.appendChild(E("i", "wov")); l3.appendChild(D.createTextNode(lim + " 넘음")); lgd.appendChild(l3);
    ph.appendChild(lgd);
    /* 달 넘기기 ‹ 10월 › : 7월(앱으로 넣기 시작한 달)부터 이번 달까지 */
    var tm0 = +today.slice(5, 7), ty0 = +today.slice(0, 4), curYm = ty0 + "-" + ("0" + tm0).slice(-2), viewYm = HG.mon || curYm, firstYm = HY_START;   // 🗓 앱으로 넣기 시작한 2026년 7월부터 · 해가 바뀌어도 작년 달까지 ‹로 넘겨 봄
    var mv = function (ym, d) { var x = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + d, 1); return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2); };
    var go = function (ym) { HG.mon = ym === curYm ? null : ym; HG.sel = null; HG.msg = ""; HG.sig = ""; try { var yy = +String(ym).slice(0, 4), ty0 = +String(curYm).slice(0, 4); HY.y = yy && yy < ty0 ? yy : 0; } catch (eHy) {} hrsDraw(); };   /* 2027-01-01 위 표를 지난해 달로 넘기면 아래 순위도 그해 전체로 */
    var mseg = E("div", "hmn"), pb = E("button", "a", "‹"), nb2 = E("button", "a", "›"), lb2 = E("button", "l" + (HG.mon ? " past" : ""), (viewYm.slice(0, 4) !== String(ty0) ? viewYm.slice(2, 4) + "년 " : "") + (+viewYm.slice(5)) + "월" + (HG.mon ? "" : " · 이번 달"));
    pb.type = nb2.type = lb2.type = "button"; pb.title = "이전 달"; nb2.title = "다음 달"; lb2.title = HG.mon ? "누르면 이번 달로 돌아갑니다" : "이번 달";
    pb.disabled = viewYm <= firstYm; nb2.disabled = viewYm >= curYm;
    pb.onclick = function () { if (!pb.disabled) go(mv(viewYm, -1)); }; nb2.onclick = function () { if (!nb2.disabled) go(mv(viewYm, 1)); }; lb2.onclick = function () { go(curYm); };
    mseg.appendChild(pb); mseg.appendChild(lb2); mseg.appendChild(nb2);
    ph.insertBefore(mseg, ph.childNodes[1]); box.appendChild(ph);
    if (HG.mon && !pastG) { box.appendChild(E("div", "pcempty", (+HG.mon.slice(5)) + "월 기록을 받는 중입니다")); return; }
    if (past) box.appendChild(E("div", "hpnote", mon + "월은 보기만 합니다 · 고칠 때는 오른쪽 입력 칸에서 날짜를 골라 저장합니다 · 주 합계는 숫자로 넣은 시간만 더합니다"));
    var tw = E("div", "pchw"), t = E("table", "pchg v2"), th = E("thead"), h1 = E("tr", "hwb"), hr = E("tr");
    var cg0 = E("colgroup"); function col(w) { var c = E("col"); if (w) c.style.width = w + "px"; cg0.appendChild(c); } col(94); cols.forEach(function (c) { col(c.ws ? 42 : 0); }); col(52); t.appendChild(cg0);
    var nmh = E("th", "nm", "이름"); nmh.rowSpan = 2; h1.appendChild(nmh);
    grp.forEach(function (gp, gi) {
      var a = pre + ("0" + gp.a).slice(-2), b = pre + ("0" + gp.b).slice(-2), cw = W && gp.wi === W.cur, wk = W && gp.wi >= 0 ? W.weeks[gp.wi] : null;
      var x = E("th", "wb" + (cw ? " wkn" : "") + (gp.n <= 2 ? " nar" : "")); x.colSpan = gp.n + 1;
      var lb0 = wk ? md(wk.from) + " ~ " + md(wk.to) : md(a) + " ~ " + md(b); x.title = lb0 + (cw ? " · 이번 주" : ""); x.appendChild(E("b", null, gp.n <= 2 ? (cw ? "이번 주" : md(a)) : lb0)); if (gp.n <= 2) cw = false;
      if (cw) x.appendChild(E("em", null, "이번 주")); else if (gp.n > 2 && wk && (wk.from < pre + "01" || wk.to > pre + ("0" + nd).slice(-2))) x.appendChild(E("small", null, "달 걸침"));
      h1.appendChild(x);
    });
    var toth = E("th", "tot", "합계"); toth.rowSpan = 2; h1.appendChild(toth);
    cols.forEach(function (c) { if (c.ws) { hr.appendChild(E("th", "ws", "주 합계")); return; } var k = pre + ("0" + c.d).slice(-2), hn = otHoli(k), x2 = E("th", (c.w === 0 || hn ? "su" : c.w === 6 ? "sa" : "") + (hn ? " hol" : "") + (k === today ? " td" : "")); x2.appendChild(E("b", null, String(c.d))); x2.appendChild(D.createTextNode(WDK[c.w])); if (hn) x2.title = hn; hr.appendChild(x2); });   /* 🔴 2027-01-01 빨간날(공휴일)도 일요일처럼 */
    th.appendChild(h1); th.appendChild(hr); t.appendChild(th);
    var tb = E("tbody"), order = names.slice();   // 팀 순서 그대로 (내 줄을 위로 올리지 않음)
    order.forEach(function (n, ri) {
      var row = g.rows[n], v = row.v || [], mine = hrsMine(n) && !past, tr = E("tr", (n === me ? "mine" : "") + (mine ? " ed" : "")), ws = 0, tot = 0, wd = 0, unN = 0; tr.style.setProperty("--i", ri);
      var nc = E("td", "nm" + (mine ? "" : " ro")); nc.appendChild(E("span", null, pnm(n))); if (n === me) nc.appendChild(E("em", null, "나"));
      if (mine) { nc.title = "입력 칸 열기"; nc.onclick = function () { pick(n, today); HG.sig = ""; hrsDraw(); }; } else nc.title = "다른 사람 근무시간은 보기만 합니다"; tr.appendChild(nc);
      cols.forEach(function (c) {
        if (c.ws) {
          var gp = c.g, endK = pre + ("0" + c.end).slice(-2), srv = gp.wi >= 0 && wrow[n] ? wrow[n][gp.wi] : null, hv = srv != null && srv !== "" ? +srv || 0 : ws, done = W && gp.wi >= 0 ? gp.wi < W.cur : endK < today;
          var lvw = gp.wi >= 0 && wlv[n] ? +wlv[n][gp.wi] || 0 : 0;
          var cl = !hv ? "wz" : !done ? "wp" : hv > lim ? "wov" : hv < lim ? (lvw ? "wp" : "wun") : "wok"; if (done && hv && hv < lim && !lvw) unN++;
          var wc = E("td", "ws " + cl + (W && gp.wi === W.cur ? " wkn" : "")); wc.appendChild(E("b", null, hv ? fmtN(hv) : "-"));
          wc.title = pnm(n) + " · " + (gp.wi >= 0 && W ? md(W.weeks[gp.wi].from) + " ~ " + md(W.weeks[gp.wi].to) : "") + " 주 실제 근무 " + fmtN(hv) + "시간" + (lvw ? " (휴가 " + fmtN(lvw) + "시간은 빼고 셈)" : "") + (done ? (hv < lim && lvw ? " · 휴가가 있는 주라 모자람 판정 안 함" : hv < lim ? " · " + fmtN(lim - hv) + "시간 모자람" : hv > lim ? " · " + fmtN(hv - lim) + "시간 넘음" : "") : " · 아직 진행 중인 주");
          tr.appendChild(wc); ws = 0; wd = 0; return; }
        var k = pre + ("0" + c.d).slice(-2), raw = String(v[c.d - 1] == null ? "" : v[c.d - 1]).trim(), we = c.w === 0 || c.w === 6 || !!otHoli(k);
        if (/^(토|일|토요일|일요일)$/.test(raw)) raw = "";
        var nn = /^\d+(\.\d+)?$/.test(raw) ? +raw : 0; ws += nn; tot += nn; if (raw) wd++;
        var off = false; try { off = !!hOffDay(k); } catch (e) { off = we; }
        var gap = !past && !raw && !off && !we && k < today, fut = k > today, tdn = !past && !raw && k === today;   // 오늘 칸이 비어 있으면 표시 · 값을 넣으면 원래대로
        var td = E("td", "c" + (we ? " we" : "") + (k === today ? " tdc" : "") + (nn ? (nn >= 11 ? " q3" : nn >= 10 ? " q2" : nn >= 9 ? " q1" : " q0") : "") + (isLv(raw) ? " lv" : "") + (gap ? " gap" : "") + (fut ? " qf" : "") + (tdn ? " tdn" : ""));
        if (HG.sel && HG.sel[0] === n && HG.sel[1] === k) td.className += " sel"; if (HG.clr && HG.clr[0] === n && HG.clr[1] === k) td.className += " del";
        if (isLv(raw)) td.appendChild(E("span", null, raw.replace(/오전|오후/, "").replace("반반차", "반반").slice(0, 3)));
        else if (gap) td.appendChild(E("span"));
        else if (tdn) td.appendChild(E("i", null, "오늘"));
        else td.textContent = raw;
        td.title = pnm(n) + " · " + md(k) + " (" + WDK[c.w] + ")" + (raw ? " · " + raw : gap ? " · 미입력" : tdn ? " · 오늘 · 아직 입력 전" : " · 비어 있음");
        if (mine) td.onclick = function () { edit(td, n, k, raw); }; else { td.className += " ro"; td.title += " · 보기만 합니다"; }
        tr.appendChild(td);
      });
      tr.appendChild(E("td", "tot", fmtN(tot))); tb.appendChild(tr);
    });
    t.appendChild(tb); tw.appendChild(t); box.appendChild(tw);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1400); }
    var oldW = D.getElementById("pcwk"); if (oldW && oldW.parentNode) oldW.parentNode.removeChild(oldW);
    try { hrsYear(m, (m.names || Object.keys(gCur.rows)).filter(function (n) { return gCur.rows[n]; }), today, gCur); } catch (eY) { console.error(eY); }   // 주 52시간 표는 위 표의 주 합계 칸으로 합침
    var eb = E("div", "pcedb"); eb.id = "pchgbar";
    var a = E("span"); if (HG.sel) { a.appendChild(E("b", null, pnm(HG.sel[0]))); a.appendChild(D.createTextNode(" · " + md(HG.sel[1]) + " (" + WDK[dowOf(HG.sel[1])] + ")")); } else a.textContent = "내 줄 칸을 누르면 그 날짜로 입력합니다 · 다른 사람 줄은 보기만 합니다";
    eb.appendChild(a);
    var kb = E("span"); kb.innerHTML = "숫자 입력 후 <kbd>Enter</kbd> 저장 · <kbd>Tab</kbd> 다음 날 · <kbd>Esc</kbd> 취소 · 숫자를 지우고 <kbd>Enter</kbd>면 지울지 묻습니다 · 연차 · 반차는 오른쪽 입력 칸에서"; eb.appendChild(kb);
    eb.appendChild(E("span", "sp")); if (HG.msg) eb.appendChild(E("span", /실패|못|없|만/.test(HG.msg) ? "er" : "ok", HG.msg));
    box.appendChild(eb);
  }
  /* 올해 근무시간 순위: 지난달까지는 달마다 한 번 받아 이 PC에 기억 (지난달 1시간 · 그 전 달 하루) · 이번 달은 위 표 그대로 */
  var HY = { d: {}, ing: false, y: 0, fail: {} }, HY_FROM = 7, HY_START = "2026-07";   // 근무시간을 앱으로 넣기 시작한 2026년 7월부터 셈 (그 전 기록은 사람 이름이 맞지 않는 줄이 있어서 뺌) · 해마다 1월부터 · ‹ ›로 지난해 순위
  function hyRowT(r) { if (!r) return 0; if (!r.v && typeof r.t === "number") return r.t; var t = 0; (r.v || []).forEach(function (x) { if (/^\d+(\.\d+)?$/.test(String(x).trim())) t += +x; }); return t; }
  function hyGet(ym) { if (HY.d[ym]) return HY.d[ym]; try { var o = JSON.parse(localStorage.getItem("pcHy_" + ym) || "null"); if (o) HY.d[ym] = o; return o; } catch (e) { return null; } }
  function hyPut(ym, o) { HY.d[ym] = o; try { localStorage.setItem("pcHy_" + ym, JSON.stringify(o)); } catch (e) {} }
  function hrsYear(m, names, today, g) {
    var hs = $("hours"), gb = D.getElementById("pchg"); if (!hs || !gb) return;
    var pn = D.getElementById("pcyr"); if (!pn) { pn = E("div", "pcpane"); pn.id = "pcyr"; }
    if (pn.parentNode !== hs || pn.previousSibling !== gb) hs.insertBefore(pn, gb.nextSibling);
    var ty = +today.slice(0, 4), y = HY.y && HY.y < ty && HY.y >= +HY_START.slice(0, 4) ? HY.y : ty, tm = +today.slice(5, 7), gm = y === ty ? (g.m || tm) : 0, yms = [], need = [], miss = [];   // ⚡ 2026-12-04: need = 새로 받을 달 · miss = 이 PC에 한 번도 없는 달 (miss가 있을 때만 기다림 · 나머지는 기억한 값을 바로 보여 주고 뒤에서 조용히 새로)
    var m1 = y === +HY_START.slice(0, 4) ? +HY_START.slice(5, 7) : 1, m2 = y === ty ? tm : 12;   // 🗓 그해 1월(첫해는 7월)부터 · 지난해는 12월까지
    for (var mo = m1; mo <= m2; mo++) { var ym = y + "-" + ("0" + mo).slice(-2); yms.push([mo, ym]); if (mo === gm) continue; var o = hyGet(ym), fresh = o && (y < ty && o.ok ? true : Date.now() - o.at < (y === ty && mo === tm - 1 ? 3600000 : 86400000)); if (!fresh && !(HY.fail[ym] && Date.now() - HY.fail[ym] < 600000)) need.push(ym); if (!(o && o.rows)) miss.push(ym); }
    var data = {}, has = {};
    yms.forEach(function (x) {
      var rows = {};
      if (x[0] === gm) names.forEach(function (n) { rows[n] = hyRowT(g.rows[n]); }); else { var o = hyGet(x[1]); if (o && o.rows) rows = o.rows; }
      names.forEach(function (n) { var v = +rows[n] || 0; (data[n] = data[n] || {})[x[0]] = v; if (v) has[x[0]] = 1; });
    });
    var shown = yms.filter(function (x) { return has[x[0]]; }).map(function (x) { return x[0]; }), first = shown[0];
    var sig = JSON.stringify([y, data, miss.length, myName(), today]); if (pn._s === sig) return;   /* today: 날짜가 바뀌면 '○일까지'도 다시 */ pn._s = sig; pn.innerHTML = "";
    var ph = E("div", "pcph"); ph.appendChild(E("h2", null, y + "년 근무시간 순위"));
    ph.appendChild(E("span", "c", m1 + "월 ~ " + m2 + "월 합계" + (m1 > 1 ? " · 근무시간을 앱으로 넣기 시작한 " + m1 + "월부터 셉니다" : "")));
    if (ty > +HY_START.slice(0, 4)) {   // 해가 바뀌면 지난해 순위도 ‹ ›로
      ph.appendChild(E("span", "sp")); var yn = E("div", "hmn"), yp = E("button", "a", "‹"), yl = E("button", "l" + (y < ty ? " past" : ""), y + "년"), yx = E("button", "a", "›"); yp.type = yl.type = yx.type = "button";
      yp.disabled = y <= +HY_START.slice(0, 4); yx.disabled = y >= ty; yp.onclick = function () { HY.y = y - 1; pn._s = ""; hrsYear(m, names, today, g); }; yx.onclick = function () { HY.y = y + 1 >= ty ? 0 : y + 1; pn._s = ""; hrsYear(m, names, today, g); }; yl.onclick = function () { HY.y = 0; pn._s = ""; hrsYear(m, names, today, g); };
      yn.appendChild(yp); yn.appendChild(yl); yn.appendChild(yx); ph.appendChild(yn);
    }
    pn.appendChild(ph);
    if (miss.length) {   // 처음 한 번만: 지난 달 기록을 다 받은 뒤에 한 번에 보여 줌 (받는 동안 숫자가 하나씩 늘어나 보이지 않게)
      var lw = E("div", "hyld"); lw.appendChild(E("span", null, "지난 달 기록을 받는 중입니다 · " + (yms.length - 1 - miss.length) + " / " + (yms.length - 1))); var bb = E("i"); bb.style.width = Math.round((yms.length - 1 - miss.length) / Math.max(1, yms.length - 1) * 100) + "%"; var bw = E("div", "hyb2"); bw.appendChild(bb); lw.appendChild(bw); pn.appendChild(lw);
    }

    if (!miss.length) {
    var L = names.map(function (n) { var t = 0, c = 0, at = 0, ac = 0; shown.forEach(function (mo) { var v = data[n][mo] || 0; t += v; if (v) c++; if (v && !(mo === tm && y === ty)) { at += v; ac++; } }); return { n: n, t: t, c: c, at: ac ? at : t, ac: ac || c }; })   /* 월 평균은 다 끝난 달로만 (이번 달은 아직 쌓이는 중) */.sort(function (a, b) { return (b.t - a.t) || hgOrd(a.n) - hgOrd(b.n); });
    var mx = Math.max.apply(null, L.map(function (x) { return x.t; }).concat([1])), me = myName(), rk = 0, prev = null;
    var mmx = {}; shown.forEach(function (mo) { mmx[mo] = Math.max.apply(null, names.map(function (n) { return data[n][mo] || 0; })); });
    var t = E("table", "pctb hyr"), cg = E("colgroup"); [52, 110].forEach(function (w) { var c = E("col"); c.style.width = w + "px"; cg.appendChild(c); }); shown.forEach(function () { cg.appendChild(E("col")); }); [70, 64, 0].forEach(function (w) { var c = E("col"); if (w) c.style.width = w + "px"; else c.style.width = "22%"; cg.appendChild(c); }); t.appendChild(cg);
    var hd = E("thead"), hr = E("tr"); hr.appendChild(E("th", "nm", "순위")); hr.appendChild(E("th", null, "이름")); shown.forEach(function (mo) { var th0 = E("th", "nm" + (mo === tm ? " hynow" : ""), mo + "월"); if (mo === tm && y === ty) th0.appendChild(E("small", "hyto", +String(today).slice(8, 10) + "일까지")); hr.appendChild(th0); });   /* 2026-12-07 이번 달은 오늘까지 쌓이는 중이라고 표시 */ hr.appendChild(E("th", "nm", "합계")); hr.appendChild(E("th", "nm", "월 평균")); hr.appendChild(E("th", null, "")); hd.appendChild(hr); t.appendChild(hd);
    var tb = E("tbody");
    L.forEach(function (x, i) {
      if (prev === null || x.t !== prev) rk = i + 1; prev = x.t;
      var tr = E("tr", (x.n === me ? "hyme" : "") + (rk <= 3 && x.t ? " hy3" : ""));
      var rc = E("td", "nm hyrk"); rc.appendChild(E("b", "r" + (x.t ? Math.min(rk, 4) : 4), x.t ? String(rk) : "-")); tr.appendChild(rc);
      tr.appendChild(E("td", "hypn", pnm(x.n)));
      shown.forEach(function (mo) { var v = data[x.n][mo] || 0; tr.appendChild(E("td", "nm" + (v && v === mmx[mo] ? " hymx" : "") + (v ? "" : " mut") + (mo === tm ? " hynow" : ""), v ? fmtN(v) : "-")); });
      tr.appendChild(E("td", "nm hytt", fmtN(x.t))); tr.appendChild(E("td", "nm mut", x.ac ? fmtN(Math.round(x.at / x.ac * 10) / 10) : "-"));
      var bc = E("td", "hyb"), bi = E("i"); bi.style.width = (x.t / mx * 100).toFixed(1) + "%"; bc.appendChild(bi); tr.appendChild(bc);
      tb.appendChild(tr);
    });
    t.appendChild(tb); var sw = E("div", "xrs"); sw.appendChild(t); pn.appendChild(sw);
    pn.appendChild(E("div", "xnote", "굵은 글자 = 그 달 1위 · 숫자로 넣은 근무시간만 더합니다 (연차 · 공가 글자는 빼고) · 이번 달은 오늘까지 넣은 값이라 합계에는 더하고 월 평균에서는 뺍니다"));
    }
    if (need.length && !HY.ing) {   // ⚡ 2026-12-04: 한 달씩 차례로(달마다 3~6초) → 3달씩 함께 · 없는 달 먼저 · 기억한 달은 조용히 새로
      HY.ing = true; var nm = myName() || names[0], q0 = need.slice().sort(function (a, b) { return (miss.indexOf(a) < 0) - (miss.indexOf(b) < 0) || (a < b ? 1 : -1); }), run = 0;
      var redraw = function () { pn._s = ""; try { hrsYear(H.meta, names, today, H.meta.grid); } catch (e) {} };
      var step = function () {
        var ym = q0.shift();
        if (!ym || window.cur !== 3) { if (--run <= 0) { HY.ing = false; redraw(); } return; }
        call("getHoursCell", [nm, ym + "-01"]).then(function (r) {
          var rows = {}, ok = !!(r && r.grid && r.grid.rows); if (ok) { Object.keys(r.grid.rows).forEach(function (n) { rows[n] = hyRowT(r.grid.rows[n]); }); try { hpgPut(r.grid); } catch (e) {} }
          var old0 = hyGet(ym); if (ok) hyPut(ym, { at: Date.now(), rows: rows, ok: ok }); else { HY.fail[ym] = Date.now(); if (!(old0 && old0.rows)) hyPut(ym, { at: Date.now(), rows: {}, ok: false }); }   // 실패하면 기억한 값 유지 · 10분 뒤 다시
        }, function () {}).then(function () { redraw(); step(); });
      };
      setTimeout(function () { run = Math.min(3, q0.length); for (var k = 0; k < run; k++) step(); }, miss.length ? 0 : 1500);
    }
  }
  /* 지난달 · 지지난달 표: 그 달 전원 값(getHoursCell의 grid)을 받아 이 PC에 기억 · 지난달 10분 · 그 전 1시간 뒤 다시 받음 */
  var HGP = {};
  /* 팀 순서는 처음 받은 순서로 고정 (서버 · 저장해 둔 값이 순서를 다르게 줘도 줄이 왔다 갔다 하지 않게) */
  var HGO = (function () { var a = []; try { a = JSON.parse(localStorage.getItem("pcHgOrd2") || "[]") || []; } catch (e) {} return a.length ? a : SEN.slice(); })();   // 처음엔 입사 순
  function hgNames(L) {
    var add = false; L.forEach(function (n) { if (HGO.indexOf(n) < 0) { HGO.push(n); add = true; } });
    if (add) { try { localStorage.setItem("pcHgOrd2", JSON.stringify(HGO)); } catch (e) {} }
    return L.slice().sort(function (a, b) { return HGO.indexOf(a) - HGO.indexOf(b); });
  }
  function hgOrd(n) { var i = HGO.indexOf(n); return i < 0 ? 999 : i; }
  function hgCurYm() { var t = (window.H && H.meta && H.meta.today) || todayY(); return t.slice(0, 7); }
  function hgMis() { try { var g = H.meta.grid; return !!(g && g.m && g.m !== +hgCurYm().slice(5, 7)); } catch (e) { return false; } }
  function hgPast(ym) {
    var o = HGP[ym]; if (!o) { try { var c = (hpgAll() || {})[ym]; if (c && c.rows) o = HGP[ym] = { g: c, at: c.at || 0 }; } catch (e) {} }
    var tm = todayY().slice(0, 7), prev = (function () { var d = new Date(+tm.slice(0, 4), +tm.slice(5, 7) - 2, 1); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); })();
    var stale = !o || Date.now() - o.at > (ym === tm ? 12000 : ym === prev ? 600000 : 3600000);   // 이번 달(서버 표가 아직 지난달일 때)은 12초마다 새로
    if (stale && !HGP["_" + ym]) {
      HGP["_" + ym] = 1;
      call("getHoursCell", [myName() || (H.meta && H.meta.names ? H.meta.names[0] : ""), ym + "-01"]).then(function (r) {
        HGP["_" + ym] = 0; if (r && r.grid && r.grid.rows) { r.grid.ym = r.grid.ym || ym; HGP[ym] = { g: r.grid, at: Date.now() }; try { hpgPut(r.grid); } catch (e) {} }
        if (HG.mon === ym) { HG.sig = ""; hrsDraw(); } else if (!HG.mon && ym === hgCurYm() && hgMis()) hrsDraw();   // 이번 달: 값이 바뀌었을 때만 다시 그림
      }, function () { HGP["_" + ym] = 0; });
    }
    return o ? o.g : null;
  }
  function hrsMine(n) { var me = myName(); try { if (adminOn()) return true; } catch (e) {} return !!me && n === me; }   // 본인 줄만 입력 (관리자 모드는 모두)
  function hrsWeek(m, names, today) {   // 주 52시간 표 (월~일 · 끝난 주만 판정 · 휴가 인정 시간 포함은 서버 계산 그대로)
    var w = m.week, hs = $("hours"); if (!w || !w.rows || !w.weeks || !hs) return;
    var pn = D.getElementById("pcwk"); if (!pn) { pn = E("div", "pcpane"); pn.id = "pcwk"; }
    var gb = D.getElementById("pchg"); if (gb && pn.previousSibling !== gb) hs.insertBefore(pn, gb.nextSibling);
    var lim = w.limit || 52, sig = JSON.stringify(w.rows) + w.cur; if (pn._s === sig) return; pn._s = sig; pn.innerHTML = "";
    var ph = E("div", "pcph"); ph.appendChild(E("h2", null, "주 " + lim + "시간 체크")); ph.appendChild(E("span", "c", "월~일 · 실제 근무시간만 (연차 · 공가 빼고) · 끝난 주만 판정합니다 · " + lim + "시간을 못 채운 주는 주황, 넘은 주는 빨강 · 휴가가 있는 주는 모자람 판정을 하지 않습니다")); pn.appendChild(ph);
    var t = E("table", "pctb xt hwk"), hd = E("thead"), tr = E("tr"); tr.appendChild(E("th", null, "이름"));
    w.weeks.forEach(function (k, i) { var x = E("th", "nm" + (i === w.cur ? " wcur" : ""), md(k.from) + " ~ " + md(k.to)); if (i === w.cur) x.appendChild(E("small", null, " 이번 주")); tr.appendChild(x); });
    tr.appendChild(E("th", "nm", "못 채운 주")); hd.appendChild(tr); t.appendChild(hd); var tb = E("tbody"), me = myName();
    w.rows.filter(function (r) { return names.indexOf(r.n) >= 0; }).forEach(function (r) {
      var row = E("tr", r.n === me ? "mine" : ""), un = 0; row.appendChild(E("td", "pn" + (r.n === me ? " me" : ""), pnm(r.n)));
      w.weeks.forEach(function (k, i) { var lvw = +(r.lv || [])[i] || 0, h = Math.round(((+(r.h || [])[i] || 0) - lvw) * 10) / 10, done = i < w.cur, cls = !h ? "mut" : !done ? "mut" : h > lim ? "r b" : h < lim ? (lvw ? "mut" : "w b") : "g b"; if (done && h && h < lim && !lvw) un++;   /* 실제 근무시간만 · 휴가 있는 주는 모자람 판정 안 함 */ var c = E("td", "nm " + cls, h ? fmtN(h) : "-"); if (i === w.cur) c.className += " wcur"; row.appendChild(c); });
      row.appendChild(E("td", "nm" + (un ? " w b" : " mut"), un ? un + "주" : "-")); tb.appendChild(row);
    });
    t.appendChild(tb); var sw = E("div", "xrs"); sw.appendChild(t); pn.appendChild(sw);
  }
  function gridSkel() { var w = E("div", "gsk"); for (var i = 0; i < 8; i++) w.appendChild(E("i")); return w; }
  function fmtN(x) { return String(Math.round(x * 10) / 10); }
  function pick(n, k) {
    HG.sel = [n, k];
    var hn = $("hname"), hd = $("hdate");
    if (hn && hn.value !== n) { hn.value = n; hn.dispatchEvent(new Event("change", { bubbles: true })); }
    if (hd && hd.value !== k) { hd.value = k; hd.dispatchEvent(new Event("change", { bubbles: true })); hd.dispatchEvent(new Event("input", { bubbles: true })); }
  }
  function edit(td, n, k, raw, pre) {
    pick(n, k); if (pre == null) HG.msg = ""; HG.sig = ""; hrsDraw();
    var cell = null; qa("#pchg td.sel").forEach(function (x) { cell = x; }); if (!cell) return;
    if (isLv(raw)) { var v0 = $("hval"); if (v0) v0.focus(); return; }
    cell.className = "c ed"; cell.textContent = "";
    var ip = E("input"); ip.value = pre != null ? pre : raw; ip.inputMode = "decimal"; ip.setAttribute("aria-label", pnm(n) + " " + md(k) + " 근무시간"); cell.appendChild(ip); ip.focus(); ip.select();
    var gone = false;
    function next(dir) { var d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + dir), k2 = ymdOf(d); if (+k2.slice(5, 7) !== +k.slice(5, 7)) return; var g = H.meta.grid.rows[n], r2 = String((g.v || [])[d.getDate() - 1] || ""); HG.sig = ""; pick(n, k2); hrsDraw(); var c2 = null; qa("#pchg td.sel").forEach(function (x) { c2 = x; }); if (c2) edit(c2, n, k2, /^(토|일)$/.test(r2) ? "" : r2); }
    ip.onkeydown = function (e) {
      if (e.key === "Escape") { gone = true; HG.sig = ""; hrsDraw(); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); var v = ip.value.trim(); gone = true;
        if (!v && raw && !isLv(raw)) { clrAsk(n, k, raw); return; }   // 숫자를 지우고 Enter → 지울지 묻기
        if (v && (v !== raw || pre != null)) save(n, k, v, e.key === "Tab" ? function () { next(e.shiftKey ? -1 : 1); } : null, pre != null);
        else if (e.key === "Tab") next(e.shiftKey ? -1 : 1); else { HG.sig = ""; hrsDraw(); } }
    };
    ip.onblur = function () { if (gone) return; gone = true; var v = ip.value.trim(); if (!v && raw && !isLv(raw)) { setTimeout(function () { clrAsk(n, k, raw); }, 60); return; } setTimeout(function () { HG.sig = ""; hrsDraw(); }, 120); };
  }
  /* 칸 지우기 확인: 숫자를 지우고 Enter를 누르거나 다른 곳을 누르면 그 칸 아래에 묻는 창 */
  function clrAsk(n, k, raw) { HG.clr = [n, k, raw]; HG.msg = ""; HG.sig = ""; hrsDraw(); clrPop(); }
  function clrOff(keep) { var o = D.getElementById("pcclr"); if (o) o.parentNode.removeChild(o); D.removeEventListener("mousedown", clrOut, true); if (!keep) { HG.clr = null; HG.sig = ""; hrsDraw(); } }
  function clrOut(e) { var o = D.getElementById("pcclr"); if (o && !o.contains(e.target)) clrOff(); }
  function clrPop() {
    clrOff(true); if (!HG.clr) return; var n = HG.clr[0], k = HG.clr[1], raw = HG.clr[2], c = null; qa("#pchg td.del").forEach(function (x) { c = x; }); if (!c) { HG.clr = null; return; }
    var w = E("div", "pcclr"); w.id = "pcclr"; w.setAttribute("role", "alertdialog");
    var h = E("div", "h"); h.appendChild(E("b", null, md(k) + "(" + WDK[dowOf(k)] + ") " + pnm(n))); h.appendChild(E("span", null, raw + (/^\d/.test(raw) ? "시간" : ""))); w.appendChild(h);
    w.appendChild(E("p", null, "이 칸의 값을 지웁니다. 지우면 빈칸이 되고 미입력으로 셉니다."));
    var bar = E("div", "b"), ok = E("button", "go", "지우기"), no = E("button", null, "그대로 둡니다"); ok.type = no.type = "button";
    ok.onclick = function () { clrOff(true); clrGo(n, k, raw); }; no.onclick = function () { clrOff(); };
    bar.appendChild(no); bar.appendChild(ok); w.appendChild(bar);
    w.onkeydown = function (e) { if (e.key === "Escape") { e.preventDefault(); clrOff(); } else if (e.key === "Enter" && D.activeElement !== no) { e.preventDefault(); ok.onclick(); } };
    D.body.appendChild(w);
    var r = c.getBoundingClientRect(), ww = w.offsetWidth, x = Math.max(12, Math.min(window.innerWidth - ww - 12, r.left + r.width / 2 - ww / 2)), up = r.bottom + w.offsetHeight + 16 > window.innerHeight;
    w.style.left = (x + window.pageXOffset) + "px"; w.style.top = ((up ? r.top - w.offsetHeight - 10 : r.bottom + 10) + window.pageYOffset) + "px"; w.style.setProperty("--ax", (r.left + r.width / 2 - x) + "px"); if (up) w.classList.add("up");
    setTimeout(function () { try { ok.focus(); } catch (e) {} D.addEventListener("mousedown", clrOut, true); }, 30);
  }
  function clrGo(n, k, raw) {
    HG.clr = null; pick(n, k); HG.msg = "지우는 중입니다"; HG.sig = ""; hrsDraw();
    setTimeout(function () {
      try { doSave("__CLEAR__", true, !!H.curSched); } catch (e) { HG.msg = "지우지 못했습니다"; }
      var t0 = Date.now(), iv = setInterval(function () {
        if (H.busy && Date.now() - t0 < 15000) return; clearInterval(iv);
        var rs = $("hres"), tx = rs ? rs.textContent.replace(/\s+/g, " ").trim() : "", ok = cellNow(n, k) === "";
        HG.msg = ok ? md(k) + " " + pnm(n) + " " + raw + (/^\d/.test(raw) ? "시간" : "") + "을 지웠습니다" : (tx ? tx.slice(0, 70) : "지우지 못했습니다");
        HG.sig = ""; hrsDraw();
      }, 120);
    }, 160);
  }
  /* 다른 사람이 넣은 근무시간도 새로고침 없이: 근무시간 화면이 보이는 동안 10초마다 바뀐 게 있는지만 확인 (작은 요청 1개) → 바뀌었으면 그때만 새로 받음 */
  var HS = { t: 0 };
  function hrsLive(force) {
    if (window.cur !== 3 || HM.on || D.hidden || !appOn() || !window.H || !H.loaded || H.busy || H.confirm || HS.ing || HG.clr) return;
    try { if (hoursLock()) return; } catch (e) {}
    if (q("#pchg td.ed") || String(($("hval") || {}).value || "").trim()) return;
    if (!force && Date.now() - HS.t < 29500) return; if (HG.mon) return;   // ⚡ 2026-12-07 속도 분석: 10초 → 30초   // 지난달 보는 중엔 안 받음
    if (hgMis()) hgPast(hgCurYm());   // 서버 표가 아직 지난달이면 이번 달 표를 12초마다 새로
    HS.t = Date.now(); HS.ing = true;
    (force ? Promise.resolve(true) : hVerNeed()).then(function (need) {   // ⚡ 2026-12-07 속도 분석: 예전엔 10초마다 팀 전체 근무시간을 통째로 다시 받았음(PC 한 대가 1시간 70번+) → '바뀐 시각'만 먼저 묻고 바뀌었을 때만 받음
      return need;
    }, function () { return false; }).then(function (need) {
      if (!need || window.cur !== 3 || H.busy || q("#pchg td.ed") || HG.clr) { HS.ing = false; return; }
      var before = JSON.stringify(H.meta && H.meta.grid && H.meta.grid.rows || {}), p = loadHoursMeta(true);
      return Promise.resolve(p).then(function () {
        HS.ing = false; if (window.cur !== 3) return;
        if (JSON.stringify(H.meta && H.meta.grid && H.meta.grid.rows || {}) !== before) { var d = new Date(); HG.msg = "다른 사람이 입력한 값을 반영했습니다 · " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); HG.sig = ""; HG.live = Date.now(); hrsDraw(); }
      });
    }, function () { HS.ing = false; })["catch"](function () { HS.ing = false; });
  }
  setInterval(function () { hrsLive(false); }, 3000);   // 3초마다 조건만 보고 · 실제로 받는 건 10초에 한 번
  window.addEventListener("focus", function () { setTimeout(function () { hrsLive(true); }, 400); });
  function cellNow(n, k) { try { var gg = H.meta.grid; if (hgMis() && HGP[hgCurYm()] && k.slice(0, 7) === hgCurYm()) gg = HGP[hgCurYm()].g; var r = gg.rows[n]; return String((r.v || [])[+k.slice(8, 10) - 1] == null ? "" : r.v[+k.slice(8, 10) - 1]).trim(); } catch (e) { return ""; } }
  function save(n, k, v, after, again) {
    if (!/^\d+(\.\d+)?$/.test(v) && !isLv(v)) { HG.msg = "숫자(예: 8 · 10.5)로 입력합니다"; HG.sig = ""; hrsDraw(); return; }
    if (!again) pick(n, k);
    var hv = $("hval"); if (hv && !again) { hv.value = v; hv.dispatchEvent(new Event("input", { bubbles: true })); }
    HG.msg = "저장하는 중입니다"; HG.sig = ""; hrsDraw();
    setTimeout(function () {
      try { doSave(v); } catch (e) { HG.msg = "저장하지 못했습니다"; }
      // ⏱ 2026-12-11 서버 답이 올 때까지 기다림 (예전엔 15초가 지나면 화면에 먼저 넣어 둔 값만 보고 '저장했습니다'라고 띄웠는데, 오른쪽은 계속 '저장 중'이라 서로 달랐음)
      var t0 = Date.now(), iv = setInterval(function () {
        var rs = $("hres"), tx = rs ? rs.textContent.replace(/\s+/g, " ").trim() : "";
        var wait = /^저장 중|확인하고 있습니다/.test(tx) || H.busy;
        if (wait && Date.now() - t0 < 120000) { var sec = Math.round((Date.now() - t0) / 1000); if (sec >= 3) { var m2 = "저장하는 중입니다 · " + sec + "초" + (sec >= 12 ? " · 서버 응답을 기다리고 있습니다" : ""); if (HG.msg !== m2) { HG.msg = m2; HG.sig = ""; hrsDraw(); } } return; }
        clearInterval(iv);
        if (/덮어쓰려면|한 번 더/.test(tx)) {
          HG.msg = "이미 " + (cellNow(n, k) ? cellNow(n, k) + " " : "") + "값이 들어 있습니다. Enter를 한 번 더 누르면 덮어씁니다"; HG.sig = ""; hrsDraw();
          var c = null; qa("#pchg td.sel").forEach(function (x) { c = x; }); if (c) edit(c, n, k, cellNow(n, k), v);
          return; }
        if (hgMis() && k.slice(0, 7) === hgCurYm()) { var oc = HGP[hgCurYm()]; if (oc) oc.at = 0; hgPast(hgCurYm()); }   // 이번 달 표를 따로 받는 중이면 저장 뒤 바로 다시 받음
        var ok = /저장 완료|저장했습니다|입력했습니다|폰에 보관/.test(tx) && !/실패|않았습니다|못했습니다/.test(tx);
        HG.msg = ok ? md(k) + " " + pnm(n) + " " + v + (/^\d/.test(v) ? "시간" : "") + " 저장했습니다" : (tx ? tx.slice(0, 70) : "저장하지 못했습니다. 오른쪽 입력 칸을 확인합니다");
        HG.sig = ""; hrsDraw(); if (ok && after) after();
      }, 120);
    }, 160);
  }
  setInterval(function () { if (window.cur === 3 && appOn() && !HM.on) { try { hrsArrange(); } catch (e) {} var a = D.activeElement; if (a && a.closest && a.closest("#pchg")) return; hrsDraw(); } }, 1200);

  /* ───────── 8) 스크롤 지킴이: 창이 닫혔는데 화면이 안 움직이는 경우를 풀어 줌 ───────── */
  // 휴대폰 화면은 창(.ov)이 열리면 바탕을 고정(position:fixed)함 → PC에서 숨겨 둔 창(알림 켜기 등)이 '열림' 상태면 바탕이 계속 고정돼 스크롤이 안 됐음
  function ovVis() { return qa(".ov.on").some(function (o) { var cs = getComputedStyle(o); return cs.display !== "none" && cs.visibility !== "hidden" && o.getClientRects().length > 0; }); }
  (function () { var o = window.ovLock; if (typeof o !== "function") return; window.ovLock = ovLock = function (on) { return o.call(this, !!on && ovVis()); }; })();
  function unfix() { try { if (D.body.style.position === "fixed" && !ovVis()) { var y = -parseInt(D.body.style.top || "0", 10) || 0; ["position", "top", "left", "right", "width"].forEach(function (k) { D.body.style[k] = ""; }); try { OVL.on = false; } catch (e) {} window.scrollTo(0, y); } } catch (e2) {} }
  setInterval(unfix, 600); D.addEventListener("wheel", unfix, { passive: true, capture: true });
  setInterval(function () {
    try {
      if (H0.classList.contains("vrvon") && !(window.VRV && VRV.open)) H0.classList.remove("vrvon");
      var b = D.body; if (b.style.overflow === "hidden" && !q(".ov.on") && !(window.SR && SR.open && false)) b.style.overflow = "";
      if (H0.style.overflow === "hidden" && !q(".ov.on")) H0.style.overflow = "";
    } catch (e) {}
  }, 1500);

  /* ───────── 9) 장식 그림 글자(이모지) 빼기: PC 화면은 글자만 (휴대폰 화면 코드의 ⚠️ · 📅 등) ───────── */
  var EMO = /(?:[\u{1F000}-\u{1FAFF}\u{2600}-\u{2604}\u{2607}-\u{2712}\u{2719}-\u{27BF}\u{2B05}-\u{2B07}\u{2B1B}-\u{2B55}\u{23F0}-\u{23FA}][\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]*)+\s?/gu;
  function emoClean(root) {
    if (root && root.nodeType === 3 && /십시오/.test(root.nodeValue) && !(root.parentNode && root.parentNode.closest && root.parentNode.closest("#pcs,textarea"))) root.nodeValue = root.nodeValue.replace(/해\s?주십시오/g, "합니다").replace(/주십시오/g, "줍니다").replace(/보십시오/g, "봅니다").replace(/하십시오/g, "합니다");
    if (!root || root.nodeType === 3) { if (root && EMO.test(root.nodeValue)) { EMO.lastIndex = 0; root.nodeValue = root.nodeValue.replace(EMO, ""); } EMO.lastIndex = 0; return; }
    if (root.nodeType !== 1 || root.closest && root.closest("#pcs,input,textarea,[contenteditable]")) return;
    var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT), t, L = [], Ld = [];
    var Lp = [];
    while ((t = w.nextNode())) { if (/십시오|드립니까/.test(t.nodeValue)) Lp.push(t); EMO.lastIndex = 0; if (EMO.test(t.nodeValue)) L.push(t); if (LEADERS.indexOf(t.nodeValue.trim()) >= 0) Ld.push(t); }
    L.forEach(function (x) { EMO.lastIndex = 0; var v = x.nodeValue.replace(EMO, ""); if (v !== x.nodeValue) x.nodeValue = v; });
    Lp.forEach(function (x) { var v = x.nodeValue.replace(/해\s?주십시오/g, "합니다").replace(/주십시오/g, "줍니다").replace(/보십시오/g, "봅니다").replace(/하십시오/g, "합니다").replace(/드립니까\?/g, "드립니다"); if (v !== x.nodeValue) x.nodeValue = v; });   // 화면 문구는 '~니다'로
    Ld.forEach(function (x) { var p = x.parentNode; if (!p || /^(OPTION|SELECT|SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest("#pcs,#pchome,#main,#srch,#pceqm,#pcflt,#pcinsp")) return; if (!p.hasAttribute("data-nm")) p.setAttribute("data-nm", x.nodeValue.trim()); x.nodeValue = x.nodeValue.replace(/(\S+)/, "$1 팀장"); });   // 이름만 있는 칸은 '고현우 팀장'으로 (화면 표시만)
  }
  (function () {
    var pend = [], sch = false;
    function run() { sch = false; var L = pend; pend = []; L.forEach(function (n) { try { if (n.isConnected) emoClean(n); } catch (e) {} }); }
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) { if (m.type === "characterData") pend.push(m.target); else m.addedNodes.forEach(function (n) { pend.push(n); }); });
        if (!sch && pend.length) { sch = true; requestAnimationFrame(run); }
      }).observe(D.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
    emoClean(D.body);
  })();

  /* ───────── 10) PC 앱 설치 (왼쪽 메뉴 · 이름 위) ───────── */
  (function () {
    var me0 = q("#pcrail .me"); if (!me0) return;
    var b = E("button", "pcinst"); b.type = "button";
    b.innerHTML = "<span><b>PC 앱 설치</b><small>바탕화면에서 바로 엽니다</small></span><em>설치</em>";
    me0.parentNode.insertBefore(b, me0);
    function standalone() { try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: minimal-ui)").matches || matchMedia("(display-mode: window-controls-overlay)").matches; } catch (e) { return false; } }
    function sync() { var ok = !standalone() && !(window.IG && IG.installed) && !sget("pcInstDone"); b.classList.toggle("on", ok); q("em", b).textContent = window.IG && IG.prompt ? "설치" : "방법"; }
    b.onclick = function () {
      var g = q(".pcinstg"); if (g) { g.remove(); return; }
      if (window.IG && IG.prompt) {
        var pr = IG.prompt; IG.prompt = null;
        try { pr.prompt(); pr.userChoice.then(function (c) { if (c && c.outcome === "accepted") { sset("pcInstDone", "1"); try { toast("PC 앱을 설치했습니다"); } catch (e) {} } sync(); }); } catch (e) {}
        return;
      }
      g = E("div", "pcinstg");
      g.innerHTML = "<b>PC 앱으로 설치합니다</b><br>크롬 · 엣지 주소창 오른쪽의 <b>설치</b> 표시를 누르거나, 오른쪽 위 점 세 개 메뉴에서 <b>앱 설치</b>를 누릅니다.<br>설치하면 바탕화면 · 작업 표시줄에서 바로 열립니다.";
      var c = E("button", null, "닫기"); c.type = "button"; c.onclick = function () { g.remove(); }; g.appendChild(c);
      D.body.appendChild(g);
    };
    try { IG.onPrompt = sync; IG.onInstalled = function () { sset("pcInstDone", "1"); sync(); }; } catch (e) {}
    sync(); setInterval(sync, 4000);
  })();

  /* ───────── 11) 새 버전: PC는 오른쪽 아래 안내 + [지금 업데이트] · 누를 때까지 기다림 ─────────
   *  켜 둔 PC도 알 수 있게 2분마다 주소의 '바뀐 표시'(ETag · 몇십 바이트)만 확인 → 바뀌었으면 그때만 새 버전 번호를 읽음 */
  var UP5 = { nv: "", t0: 0, el: null, tm: 0, tag: "" };
  var UP_AUTO = 15000;   // 새 버전 안내가 뜨고 자동으로 넘어가기까지 (2026-12-14: 새 버전이 30초 안에 적용되게 · 확인 8초 + 15초 + 흩기 0~7초)
  /* [지금 업데이트] · 5분 뒤: 웨이퍼 장면이 다시 덮이며 '새 버전 받기 → 화면 파일 받기 → 다시 열기'를 보여 주고 다시 엶
   *  새 버전 파일을 미리 받아 두므로 다시 열 때 바로 뜸 · 로그인은 그대로 (같은 창) */
  function upGo() {
    if (UP5.going) return; UP5.going = 1; clearInterval(UP5.tm);
    var nv = UP5.nv, t0 = now();
    (function w() { if (window.H && H.busy && now() - t0 < 20000) { setTimeout(w, 500); return; } run(); })();   // 근무시간 저장 중이면 끝난 뒤
    function run() {
      var c = UP5.el; if (c) { c.classList.add("bye"); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 320); }
      try { if (window.SR && SR.open) closeSearch(); } catch (e0) {}
      BT.on = false; S.hold = true; sMode("ld"); var e = sc(); e.classList.add("upg");
      var pv = sq(".pcs-core .pv"); if (pv) pv.innerHTML = "";
      core("업데이트", "0%", verLabel(APP_VER) + " → " + verLabel(nv)); coreSwap(); ticks(0); ring(0, true);
      var st = E("div", "pcs-steps"); ["새 버전 받기", "화면 파일 받기", "다시 열기"].forEach(function (t) { var x = E("span"); x.appendChild(E("i")); x.appendChild(D.createTextNode(t)); st.appendChild(x); }); dock(st);
      var P = { st: [0, 0, 0], pct: 0, t0: now(), gone: false }, u = location.pathname + "?v=" + encodeURIComponent(nv);
      fetch(u, { cache: "reload" }).then(function (r) { return r.text(); }).catch(function () {}).then(function () { P.st[0] = 1; });
      Promise.all(["pcx.css", "pcx.js"].map(function (f) { return fetch(f + "?v=" + encodeURIComponent(nv), { cache: "reload" }).catch(function () {}); })).then(function () { P.st[1] = 1; });
      if (D.hidden) { P.gone = true; go(); return; }   // 화면을 안 보고 있으면 장면 없이 바로 다시 엶 (안 보이는 창은 그림을 안 그려서 멈춰 있게 됨) · 돌아오면 '업데이트를 마쳤습니다'
      var MSG = ["새 버전을 받고 있습니다", "화면 파일을 받고 있습니다", "새 버전으로 다시 엽니다"];
      (function tick() {
        if (P.gone) return;
        var t = now() - P.t0, ready = P.st[0] && P.st[1] && t > 1300;
        if (ready || t > 4500) P.st = [1, 1, 1];   // ⏱ 2026-12-04: 파일 받기가 늦어도 4.5초면 넘어감 (예전 8초 · 중간에 멈춘 것처럼 보였음)
        var done = P.st[0] + P.st[1] + P.st[2], target = P.st[2] ? 100 : Math.min(94, done / 3 * 50 + t / 48);   // 시간에 따라 계속 차오름 (한 자리에 멈춰 보이지 않게)
        P.pct += (target - P.pct) * (target === 100 ? 0.22 : 0.1); if (target === 100 && P.pct > 98.5) P.pct = 100;
        var seq = true, ci = 2; qa(".pcs-steps span", sc()).forEach(function (x, i) { var on = seq && !!P.st[i] && !(i === 2 && P.pct < 100); x.className = on ? "son" : seq ? "scur" : ""; if (!on && seq) ci = i; if (!on) seq = false; });
        core(null, Math.round(P.pct) + "%", P.pct >= 100 ? "다시 엽니다" : MSG[ci]); ring(P.pct / 100);
        if (P.pct >= 100) { P.gone = true; e.classList.add("ok"); setTimeout(go, 420); return; }
        requestAnimationFrame(tick);
      })();
      function go() {
        try { sset("updFrom", APP_VER); sessionStorage.setItem("pcUpd", "1"); sessionStorage.setItem(SP + "pcAlive", "1"); } catch (e1) {}
        location.replace(u);
      }
    }
  }
  /* 업데이트 직후 (다시 연 뒤): 웨이퍼 가운데 '업데이트를 마쳤습니다' + 새 버전 번호 · 아래에 바뀐 점 · [시작합니다] (Enter) */
  window.pcUpdDone = function (from, notes) { if (window.PCX_SHOWN) return; window.PCX_DONE = [from, notes]; if (BT.on && !BT.hold) bootDone(); };
  function doneStep(next) {
    var d = window.PCX_DONE; window.PCX_DONE = null; if (!d) { next(); return; } window.PCX_SHOWN = 1;
    try { sessionStorage.removeItem("pcUpd"); } catch (e0) {}
    S.hold = true; var e = sc(); e.classList.remove("busy"); e.classList.add("ok"); ring(1); ticks(0);
    var pv = sq(".pcs-core .pv"); if (pv) pv.innerHTML = "";
    coreSwap(); core("업데이트를 마쳤습니다", verLabel(APP_VER), verLabel(d[0]) + " → " + verLabel(APP_VER) + " · 바뀐 점입니다");
    var w = E("div", "pcs-done"), ul = E("ul"), list = (d[1] || []).map(function (n) { return String(n).replace(EMO, "").trim(); }).filter(Boolean);
    if (!list.length) list = ["자잘한 개선과 오류 수정"];
    list.slice(0, 4).forEach(function (n, i) { var li = E("li", null, n); li.style.setProperty("--i", i); ul.appendChild(li); });
    if (list.length > 4) ul.appendChild(E("li", "m", "그 밖에 " + (list.length - 4) + "가지"));
    w.appendChild(ul);
    var b = E("button", "pcs-btn pri", "시작합니다"); b.type = "button";
    if (!aiUpd(d[0], list, b)) { var bar = E("div", "act"); bar.appendChild(b); bar.appendChild(E("span", null, "Enter")); w.appendChild(bar); dock(w); }
    setTimeout(function () { try { b.focus(); } catch (eF) {} }, 60);
    var gone = false, tm = setTimeout(fin, 25000);
    function key(ev) { if (ev.key === "Enter") { ev.preventDefault(); fin(); } }
    function fin() { if (gone) return; gone = true; clearTimeout(tm); D.removeEventListener("keydown", key, true); S.hold = false;
      // 2026-12-19 업데이트 뒤에는 로딩 문장(오늘 공정 · 출하 · 휴가 · 근무 TOP)을 다시 보여 주지 않음
      //  다 받아 뒀으면 바뀐 점 화면 그대로 사라지고, 아직 받는 중이면 같은 화면에서 버튼만 '준비하고 있습니다'로 바꿨다가 다 받으면 바로 앱으로
      if (S.mode !== "ld") aiUpdOff(true);
      else if (!(BT.ready || next === bootOut)) { BT.fromUpd = 1; b.textContent = "화면을 준비하고 있습니다"; b.disabled = true; b.classList.add("wait"); }
      next(); }
    b.onclick = fin; D.addEventListener("keydown", key, true);
  }
  function upCard(nv, notes) {
    if (UP5.el) return;
    if (S.mode === "ld" || S.mode === "out") { UP5.wait = [nv, notes]; clearTimeout(UP5.wt); UP5.wt = setTimeout(function () { upCard(nv, notes); }, 800); return; }   // 로딩 중이면 화면이 다 열린 뒤에 띄움
    UP5.nv = nv; UP5.t0 = now();
    var c = E("div", "pcupd"); c.setAttribute("role", "alert");
    var h = E("div", "h"); h.appendChild(E("b", null, "새 버전이 나왔습니다")); h.appendChild(E("span", null, verLabel(APP_VER) + " → " + verLabel(nv))); c.appendChild(h);
    if (notes && notes.length) { var ul = E("ul"); notes.slice(0, 3).forEach(function (n) { ul.appendChild(E("li", null, String(n).replace(EMO, ""))); }); if (notes.length > 3) ul.appendChild(E("li", "m", "외 " + (notes.length - 3) + "개")); c.appendChild(ul); }
    var bar = E("div", "bar"); var bi = E("i"); bar.appendChild(bi); c.appendChild(bar);
    var ft = E("div", "ft"), tx = E("span", "t"), b = E("button", null, "지금 업데이트"); b.type = "button"; b.onclick = function () { b.disabled = true; b.textContent = "업데이트하고 있습니다"; upGo(); };
    ft.appendChild(tx); ft.appendChild(b); c.appendChild(ft);
    D.body.appendChild(c); UP5.el = c;
    // ⏱ 2026-12-04: 1분 뒤 자동 업데이트 (새 버전 확인 15초 + 1분 → 5분 안) · 입력 · 저장 · 창이 열려 있으면 끝날 때까지 기다림 (적던 내용 안 날아가게)
    UP5.jit = Math.floor(Math.random() * 7000);   // 2026-12-14: 30초 안 적용 · PC마다 0~7초만 흩음   // ⚡ 2026-12-07 속도 분석: 배포하면 켜 있는 PC가 같은 순간에 다시 열려 서버가 막혔음 → PC마다 0~3분 흩어서
    UP5.end = now() + UP_AUTO + UP5.jit; UP5.t0 = now();
    var tk = function () {
      if (UP5.going) return;
      var busy = upBusy(), left = Math.max(0, UP5.end - now());
      if (busy) { UP5.end = Math.max(UP5.end, now() + 8000); left = UP5.end - now(); tx.textContent = "입력을 마치면 자동으로 업데이트합니다"; }
      else tx.textContent = Math.ceil(left / 1000) + "초 뒤 자동으로 업데이트합니다";
      bi.style.width = (left / (UP_AUTO + (UP5.jit || 0)) * 100).toFixed(1) + "%";
      if (!busy && (left <= 0 || (D.hidden && now() - UP5.t0 >= (UP5.jit || 0)))) { b.disabled = true; b.textContent = "업데이트하고 있습니다"; upGo(); }   // 화면을 안 보고 있으면 기다리지 않음
    };
    clearInterval(UP5.tm); UP5.tm = setInterval(tk, 1000); tk();
  }
  /* 지금 손대는 중인지: 근무시간 저장 중 · 열린 창 · 글자를 적는 칸에 값이 있음 */
  function upBusy() {
    try {
      if (window.H && H.busy) return true;
      if (ovVis()) return true;
      var a = D.activeElement;
      if (a && a !== D.body && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) && !(a.closest && a.closest(".pcupd")) && String(a.value || a.textContent || "").trim()) return true;
    } catch (e) {}
    return false;
  }
  window.pcUpdCard = upCard;
  if (window.PCX_UPD) { upCard(PCX_UPD[0], PCX_UPD[1]); window.PCX_UPD = null; }   // pcx.js보다 먼저 새 버전을 찾은 경우
  function upPeek() {
    if (UP5.el) return;   // 화면을 안 보고 있어도 확인 (켜 둔 PC가 5분 안에 새 버전으로 바뀌게 · 주소 머리만 확인해서 아주 가벼움)
    try {
      fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(function (r) {
        var tg = r.headers.get("etag") || r.headers.get("last-modified") || "";
        if (!tg) { try { UPD.last = 0; checkUpdate(); } catch (e) {} return; }
        if (!UP5.tag) { UP5.tag = tg; return; }
        if (tg !== UP5.tag) { UP5.tag = tg; try { UPD.last = 0; checkUpdate(); } catch (e) {} }
      }).catch(function () {});
    } catch (e) {}
  }
  setTimeout(upPeek, 2500); setInterval(upPeek, 8000);   // 2026-12-14: 8초마다 (주소 머리만)   // 새 버전 확인: 15초마다 (주소 머리만 확인 · 아주 가벼움)
  D.addEventListener("visibilitychange", function () { if (!D.hidden) setTimeout(upPeek, 800); });

  /* 장면 지킴이: CSS를 못 받았거나(예전 파일이 섞임) 로딩이 12초 넘게 멈추면 장면을 걷어 앱을 바로 씀 (스크롤 막힘 방지) */
  setInterval(function () {
    try {
      var e = D.getElementById("pcs"); if (!e) return;
      if (getComputedStyle(e).position !== "fixed") { e.style.display = "none"; H0.classList.remove("pcscene", "pcauth"); return; }
      if (S.mode === "out" && !S.outAt) S.outAt = now(); if (S.mode !== "out") S.outAt = 0;
      if (S.mode === "out" && now() - S.outAt > 2500) sMode("gone");
      if (H0.classList.contains("pcscene") && (S.mode === "gone" || S.mode === "out" || getComputedStyle(e).display === "none")) H0.classList.remove("pcscene");   // 장면이 안 보이는데 스크롤만 막혀 있는 경우
      if (S.hold) return;
      if (S.mode === "ld" && appOn() && now() - BT.t0 > 12000) { BT.on = false; sMode("gone"); pageEnter(); }
      if (S.mode === "ld" && !BT.on && appOn() && !e.classList.contains("ok")) { sMode("gone"); pageEnter(); }   // 로딩이 끝났는데 장면이 남은 경우
      if (S.mode === "lg" && !S.busy && appOn() && /^u_/.test(getPin())) bootShow();   // 앱이 열렸는데 로그인 장면이 덮고 있으면 → 로딩을 거쳐 걷음
      if ((S.mode === "gone" || S.mode === "") && H0.classList.contains("pcscene")) H0.classList.remove("pcscene");
    } catch (e2) {}
  }, 1000);

  /* ════════ 12) 새 틀 (2026-11-30 · 디자인 툴 같은 작업 화면) ════════
   *  위 줄(로고 · 오늘/내일 · 기준 시각 · 이름) · 왼쪽 번호 메뉴 · 가운데 캔버스 · 오른쪽 속성 칸(현황판) · 아래 떠 있는 도구 줄 · 둥근 창 틀
   *  밝은 화면 / 어두운 화면 (도구 줄에서 바꿈 · 이 PC에 기억) */
  function themeSet(t) {
    t = t === "light" ? "light" : "dark"; H0.setAttribute("data-pct", t); try { sset("pcTheme", t); } catch (e) {}
    (window.PCMQ || []).forEach(function (x) { try { x[0].media.mediaText = x[1].replace(/\(\s*prefers-color-scheme\s*:\s*dark\s*\)/g, t === "dark" ? "(min-width: 0px)" : "(max-width: 0px)").replace(/\(\s*prefers-color-scheme\s*:\s*light\s*\)/g, t === "light" ? "(min-width: 0px)" : "(max-width: 0px)"); } catch (e) {} });
    var b = D.getElementById("pctheme"); if (b) b.textContent = t === "light" ? "어둡게" : "밝게";
    try { var m = D.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#ffffff" : "#000000"; } catch (e) {}
  }
  themeSet(sget("pcTheme") || "dark");
  // 둥근 창 틀 (바깥 검정 + 가장자리 푸른 빛) · 위 줄
  var frame = E("div"); frame.id = "pcframe"; D.body.appendChild(frame); var chin = E("div"); chin.id = "pcchin"; D.body.appendChild(chin);
  var top = E("div"); top.id = "pctop";
  top.innerHTML = '<div class="l"><button type="button" class="lgc" id="pclogo"><img src="logo_dark.png" class="lgd" alt="NINEBELL"><img src="logo.png" class="lgl" alt="NINEBELL"><span>제조1-B' + (IS_TEST ? " · 테스트" : "") + '</span></button></div>' +
    '<div class="c"><div class="pseg" id="pcday"><button type="button" data-d="0" class="on">오늘</button><button type="button" data-d="1">내일</button></div><div class="pchip"><span id="pcdate"></span><i></i><b id="pcupd2">-</b></div></div>' +
    '<div class="r"><button type="button" id="pccusb" title="내 화면을 꾸밉니다">꾸미기</button><span class="dot"></span><span id="pclk2">자동 잠금 60:00</span><b id="pcme2"></b><button type="button" id="pcbell" aria-label="재발방지 대책서 알림" title="재발방지 대책서 알림" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg><b id="pcbelld" hidden></b></button><button type="button" id="pcout2" class="tout">로그아웃</button></div>';
  D.body.appendChild(top);
  setTimeout(function () { try { topSync(); } catch (e) {} }, 0);   // 이름 · 날짜를 바로 채움
  D.getElementById("pcout2").onclick = function () { var b = $("pcout"); if (b) b.click(); };   // 메뉴를 위 · 아래로 두면 이름 옆에서 로그아웃
  // 🔔 2026-12-15 재발방지 대책서 알림 종 (PC 위 줄 · 이름 오른쪽) — 폰 종(#ncrbtn)과 같은 창 · 같은 새 알림 수
  D.getElementById("pcbell").onclick = function () { if (typeof openNcr === "function") openNcr(); };
  D.getElementById("pclogo").onclick = function () { try { if (window.SR && SR.open) closeSearch(); } catch (e) {} pcGo("home"); };
  qa("#pcday button").forEach(function (b) { b.onclick = function () { var d = +b.dataset.d; if (HM.on) { HM.day = d; HM.rk = "t"; homeRender(false); } else pcGo(d); topSync(); }; });
  function topSync() {
    var n = new Date(); D.getElementById("pcdate").textContent = (n.getMonth() + 1) + "월 " + n.getDate() + "일 " + WDK[n.getDay()] + "요일";
    var d0 = window.store && bS(store[HM.on ? HM.day || 0 : 0]); D.getElementById("pcupd2").textContent = d0 && d0.updated ? d0.updated + " 기준" : "받는 중";
    var dd = HM.on ? HM.day || 0 : window.cur; qa("#pcday button").forEach(function (b) { b.classList.toggle("on", +b.dataset.d === dd && (HM.on ? (HM.rk || "t") === "t" : window.cur < 2)); });
    var nm = myName(); D.getElementById("pcme2").textContent = nm ? pnm(nm) : "";
    var nb = $("ncrbtn"), pb = D.getElementById("pcbell"), nd = $("ncrdot"), pd = D.getElementById("pcbelld");
    if (nb && pb) { pb.style.display = nb.style.display === "none" ? "none" : ""; if (nd && pd) { pd.hidden = nd.hidden; pd.textContent = nd.textContent; } pb.setAttribute("aria-label", nb.getAttribute("aria-label") || "재발방지 대책서 알림"); }
    var lk = D.getElementById("pclk"); if (lk) D.getElementById("pclk2").textContent = lk.textContent;
  }
  setInterval(topSync, 1000);
  // 왼쪽: 묶음 고르기 · 지금 화면 · 번호 메뉴
  (function () {
    rail.addEventListener("wheel", function (e) { if (!(H0.classList.contains("rpt") || H0.classList.contains("rpb")) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); rail.scrollLeft += e.deltaY; }, { passive: false });   // 가로 메뉴는 휠로 옆으로
    var seg = E("div", "pseg rg"); [["all", "전체"], ["work", "작업"], ["qa", "장비 · 품질"]].forEach(function (x, i) { var b = E("button", i ? "" : "on", x[1]); b.type = "button"; b.dataset.g = x[0]; b.onclick = function () { qa("button", seg).forEach(function (y) { y.classList.toggle("on", y === b); }); rail.setAttribute("data-g", x[0]); }; seg.appendChild(b); });
    var cur0 = E("div", "rcur"); cur0.innerHTML = '<b id="pccur">대시보드</b><span>' + qa(".nv", rail).length + '개 화면</span>';
    var br0 = q(".br", rail); rail.insertBefore(seg, br0.nextSibling); rail.insertBefore(cur0, seg.nextSibling); rail.insertBefore(E("hr"), cur0.nextSibling);
    var i = 0, grp = "";
    [].slice.call(rail.children).forEach(function (c) {
      if (c.classList.contains("gp")) { grp = /오늘/.test(c.textContent) ? "work" : /근태/.test(c.textContent) ? "work" : "qa"; c.dataset.grp = grp; }
      if (c.classList.contains("nv")) { i++; var sp = E("sup", null, (i < 10 ? "0" : "") + i); c.insertBefore(sp, c.firstChild); c.dataset.grp = grp; }
    });
    // 장비 묶음: 처음엔 접고, 머리를 누르면 한 번에 펼침
    var eh = [].slice.call(rail.children).filter(function (c) { return c.classList.contains("gp") && /장비/.test(c.textContent); })[0];
    if (eh) {
      var wrap = E("div", "eqw"), inn = E("div", "eqi"), list = [], n = eh.nextElementSibling;
      while (n && n.classList.contains("nv")) { list.push(n); n = n.nextElementSibling; }
      wrap.dataset.grp = "qa"; wrap.appendChild(inn); eh.parentNode.insertBefore(wrap, eh.nextSibling);
      list.forEach(function (b, j) { b.style.setProperty("--d", (j * 22) + "ms"); inn.appendChild(b); });
      var hd = E("button", "gp eqh"); hd.type = "button"; hd.dataset.grp = "qa"; hd.setAttribute("aria-expanded", "false");
      hd.innerHTML = '<span>장비</span><small><b>' + list.length + '</b><i>펼치기</i></small>';
      eh.parentNode.replaceChild(hd, eh);
      var setEq = function (o) { rail.classList.toggle("eqo", o); hd.setAttribute("aria-expanded", o ? "true" : "false"); q("i", hd).textContent = o ? "접기" : "펼치기"; window.pcEqMark && window.pcEqMark(); };
      /* 2026-12-21 직접 접으면 계속 접힌 채로 (화면이 바뀌거나 새로 그려질 때 다시 펼쳐지던 것 고침 · 다음에 켜도 기억)
       *  접혀 있을 때 지금 보는 화면이 장비 묶음 안이면 머리에 그 이름을 같이 보여 줌 */
      var EQX = false; try { EQX = localStorage.getItem("pcEqX") === "1"; } catch (eX) {}
      var nmS = E("em", "eqcur"); hd.insertBefore(nmS, q("small", hd));
      window.pcEqMark = function () { var on = q(".eqw .nv.on", rail), sh = on && !rail.classList.contains("eqo"); nmS.textContent = sh ? (on.textContent || "").replace(/^\d+/, "").trim() : ""; hd.classList.toggle("hon", !!sh); };
      setEq(false);
      hd.onclick = function () { var o = !rail.classList.contains("eqo"); EQX = !o; try { localStorage.setItem("pcEqX", EQX ? "1" : "0"); } catch (eS) {} setEq(o); };
      window.pcEqOpen = function (force) { if (EQX && force !== true) { window.pcEqMark(); return; } if (!rail.classList.contains("eqo")) setEq(true); };
      qa("button", seg).forEach(function (sb) { if (sb.dataset.g === "qa") sb.addEventListener("click", function () { EQX = false; try { localStorage.setItem("pcEqX", "0"); } catch (eS) {} window.pcEqOpen(true); }); });
    }
  })();
  // 아래 떠 있는 도구 줄
  var tool = E("div"); tool.id = "pctool";
  tool.innerHTML = '<button type="button" class="on" id="pctname">대시보드</button><button type="button" id="pcfind">찾기 <kbd>Ctrl K</kbd></button><button type="button" id="pcref">새로고침</button><i></i><button type="button" id="pctheme" style="display:none">밝게</button><button type="button" id="pclock2">잠그기</button><button type="button" id="pcsetb">설정</button>';
  D.body.appendChild(tool);
  D.getElementById("pcfind").onclick = function () { var b = $("pcsrch"); if (b) b.click(); };
  /* 2026-12-01 새로고침: 누르면 바로 '새로고침 중…' + 알림 → 끝나면 원래대로 (예전: 버튼은 그대로라 눌렸는지 몰랐음) */
  D.getElementById("pcref").onclick = function () {
    var me = this, b = $("ref"); if (!b || window.REF || me.classList.contains("busy")) return;
    me.classList.add("busy"); me.textContent = "새로고침 중…"; me.disabled = true;
    try { toast("최신 내용을 불러오는 중입니다"); } catch (eT) {}
    b.click();
    var t0 = Date.now(), done = function () { me.classList.remove("busy"); me.textContent = "새로고침"; me.disabled = false; };
    (function wait() { if (!window.REF || Date.now() - t0 > 60000) { setTimeout(done, 250); return; } setTimeout(wait, 200); })();
  };
  D.getElementById("pctheme").onclick = function () { try { if (window.PCCUS && PCCUS.theme) { PCCUS.theme = ""; localStorage.setItem("pcCus_" + (sget("pcName") || ""), JSON.stringify(PCCUS)); } } catch (eC) {} themeSet(H0.getAttribute("data-pct") === "light" ? "dark" : "light"); try { if (HM.on) homeRender(false); } catch (e) {} };
  D.getElementById("pclock2").onclick = function () { D.getElementById("pclock").click(); };
  D.getElementById("pcsetb").onclick = function () { D.getElementById("pcmenu").click(); };   /* 2027-01-01 설정 창(#pcset)과 id가 같아 창을 닫으면 이 버튼이 지워졌음 → pcsetb */
  D.getElementById("pctname").onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
  /* 도구 줄 숨기기: 표 아래쪽을 가릴 때 접어 둠 · 오른쪽 아래 '도구' 버튼으로 다시 엶 · 이 PC에 기억 */
  (function () {
    var hb = E("button"); hb.type = "button"; hb.id = "pctmin"; hb.textContent = "숨기기"; hb.title = "도구 줄을 접습니다"; var sep = E("i"); tool.appendChild(sep); tool.appendChild(hb);
    var sh = E("button", null, "도구"); sh.type = "button"; sh.id = "pctshow"; sh.title = "도구 줄을 다시 엽니다"; D.body.appendChild(sh);
    function set(m) { H0.classList.toggle("pctmin", m); try { localStorage.setItem("pctoolMin", m ? "1" : ""); } catch (e) {} }
    hb.onclick = function () { set(true); }; sh.onclick = function () { set(false); };
    try { if (localStorage.getItem("pctoolMin") === "1") H0.classList.add("pctmin"); } catch (e) {}
  })();
  themeSet(H0.getAttribute("data-pct"));
  /* 오늘 휴가 · 근무시간 미입력: 금일 · 명일은 위 시각 오른쪽, 현황판은 제목 줄에 */
  function dayChips(day) {
    var w = E("div", "pcdc"), L = window.store && store.leave, ls = L ? (day ? L.d1 : L.d0) : [];
    if (ls && ls.length) { var sn = {}; ls = ls.filter(function (x) { var k = x.n + "|" + (x.k || ""); if (sn[k]) return false; sn[k] = 1; return true; }); }   // 🧹 같은 사람 · 같은 휴가 두 번 나오지 않게
    var a = E("span", "lv"); a.appendChild(E("b", null, day ? "내일 휴가" : "오늘 휴가")); a.appendChild(E("span", null, ls && ls.length ? ls.map(function (x) { return pnm(x.n) + " " + (x.k || "연차"); }).join(" · ") : "없음")); if (!(ls && ls.length)) a.classList.add("z"); w.appendChild(a);
    var ms = window.H && H.meta && H.meta.missing, T0 = ymdLocal(), dw0 = dowOf(T0), hol = false;
    try { hol = dw0 === 0 || dw0 === 6 || !!(window.KR_HOLI && KR_HOLI[T0]) || !!(ms && ms.weekend); } catch (eH) { hol = dw0 === 0 || dw0 === 6; }
    /* 2026-12-05 주말 · 공휴일: 미입력 대신 그날 근무시간을 넣은(출근한) 사람 · 이 PC가 받아 둔 이번 달 표로 계산 (요청 없음) */
    if (hol && window.H && H.meta && H.meta.grid && H.meta.grid.rows && +H.meta.grid.m === +T0.slice(5, 7)) {
      var G = H.meta.grid, dd = +T0.slice(8, 10), wk = [];
      (H.meta.names || Object.keys(G.rows)).forEach(function (n) { var r = G.rows[n]; if (!r || !r.v) return; var v = String(r.v[dd - 1] == null ? "" : r.v[dd - 1]).trim(); if (/^\d+(\.\d+)?$/.test(v) && +v > 0) wk.push(n); }); try { wk.sort(function (a, b) { return hgOrd(a) - hgOrd(b); }); } catch (eO) {}
      var hb = E("span", "ms ho" + (wk.length ? "" : " z")); hb.appendChild(E("b", null, md(T0) + "(" + WDK[dw0] + ") 휴일 출근")); hb.appendChild(E("span", null, wk.length ? wk.map(pnm).join(" · ") : "없음"));
      hb.title = "주말 · 공휴일에 근무시간을 넣은 사람입니다 · 누르면 근무시간으로 갑니다"; hb.onclick = function () { pcGo(3); }; w.appendChild(hb);
      return w;
    }
    var ms0 = ms;
    try { if (!ms || !ms.weekend) { if (typeof missToday === "function" && !missToday()) { var pm0 = prevMissing(); ms = pm0 ? { label: pm0.label, names: pm0.names } : ms0; } } } catch (eM) {}   // ⏰ 17:30 전엔 지난 근무일(어제) 미입력 · 17:30부터 오늘 (지난 근무일 값을 못 구하면 오늘 기준을 그대로 보여 줌 · 칸이 사라지지 않게)
    if (ms && ms.names) { var b = E("span", "ms" + (ms.names.length ? "" : " z")); b.appendChild(E("b", null, "근무시간 미입력" + (ms.label ? " " + ms.label : ""))); b.appendChild(E("span", null, ms.names.length ? ms.names.map(pnm).join(" · ") : "모두 입력")); if (ms.names.length) { b.title = "누르면 근무시간으로 갑니다"; b.onclick = function () { pcGo(3); }; } w.appendChild(b); }
    return w;
  }
  /* 2026-12-07 근무시간 화면 제목 줄에도 대시보드와 같은 '오늘 휴가 · 근무시간 미입력' (받아 둔 값으로만 · 요청 없음) */
  function hrsChips() {
    var hd = D.getElementById("pchh"), h = hd && q(".pgh", hd); if (!h) return;
    var c = dayChips(0); c.classList.add("hrc");
    qa(".ms", c).forEach(function (b) { b.onclick = null; b.removeAttribute("title"); b.classList.add("here"); });   // 이미 근무시간 화면이라 누를 곳 없음
    var old = q(".pcdc", h), sg = c.innerHTML;
    if (old && old._s === sg) return; c._s = sg;
    if (old) h.replaceChild(c, old); else h.appendChild(c);
  }
  window.hrsChips = hrsChips;
  function todaySync() {
    var h1 = q("#app header h1"); if (!h1) return; var el = D.getElementById("pctoday");
    var on = !HM.on && (window.cur || 0) < 2 && appOn();
    if (!on) { if (el) el.style.display = "none"; return; }
    if (!el) { el = E("span"); el.id = "pctoday"; h1.appendChild(el); }
    var c = dayChips(window.cur || 0); try { var st0 = shipStat((bD(store.ship) && bD(store.ship).today) || todayY()); if (st0) c.insertBefore(st0, c.firstChild); } catch (eSs) {}   // 2026-12-05 금일 · 명일에도 출하 줄
    var sg = c.innerHTML; el.style.display = "";
    if (el._s !== sg) { el._s = sg; el.innerHTML = ""; el.appendChild(c); }
  }
  var _ps = pcSync; pcSync = window.pcSync = function () { _ps(); try { todaySync(); try { if (!HM.on && window.cur === 3) hrsChips(); } catch (eHc) {} var t = $("ttlbtn"), nm = t ? t.firstChild.nodeValue : "대시보드"; D.getElementById("pctname").textContent = nm; D.getElementById("pccur").textContent = nm; var pk0 = pgKey(); H0.classList.toggle("pcinsp", !HM.on && pk0 != null && !PGN[pk0]); /* 대시보드는 오른쪽 칸 없이 표를 넓게 */ pgShow(); topSync(); } catch (e) {} };

  // 오른쪽 속성 칸 (현황판에서만)
  var insp = E("aside"); insp.id = "pcinsp"; D.body.appendChild(insp);
  var PGR = {}, PGP = {}, PGN = { 9: 1 };   // PGN: 오른쪽 칸 없이 넓게 (입고 불출 표)
  function pgPanel(k) { var p = PGP[k]; if (!p) { p = E("div", "ipg"); p.dataset.k = String(k); insp.appendChild(p); PGP[k] = p; } return p; }
  function iRow(lab, val, cls, unit) { var r = E("div", "irow"); r.appendChild(E("span", null, lab)); var v = E("div", "iv" + (cls ? " " + cls : "")); v.appendChild(E("b", null, String(val))); if (unit) v.appendChild(E("small", null, unit)); r.appendChild(v); return r; }
  function iSec(h, sub) { var s0 = E("section", "isec"); var hh = E("h4"); hh.appendChild(D.createTextNode(h)); if (sub) hh.appendChild(E("span", null, sub)); s0.appendChild(hh); return s0; }
  function pickInfo() {
    var d = HM.wcols ? { stages: HM.wcols } : bS(store[HM.day || 0]); if (!d || !d.stages) return null; var hit = null;
    d.stages.forEach(function (st, i) { st.items.forEach(function (x) { if (x.n === HM.pick) { if (hit) hit[2] += " · " + st.label; else hit = [x, i, st.label]; } }); });   // 오늘 끝나는 공정이 여럿이면 함께 (예: FRAME 배선 · Module 작업)
    return hit;
  }
  function inspRender() {
    if (!HM.on) return; var IH = pgPanel("home"); IH.innerHTML = "";
    var f = E("div", "iseg"); [["", "전체"], ["u", "긴급만"]].forEach(function (x) { var b = E("button", (HM.site || "") === x[0] ? "on" : "", x[1]); b.type = "button"; b.onclick = function () { HM.site = x[0]; homeRender(false); }; f.appendChild(b); }); IH.appendChild(f);
    var pk = pickInfo();
    if (pk) {
      var x = pk[0], s1 = iSec("선택한 장비", pk[2]); s1.classList.add("ipk");
      s1.appendChild(E("div", "ipn", x.n)); s1.appendChild(E("div", "ipt", [x.t || "", x.u ? "긴급" : ""].filter(Boolean).join(" · ")));
      s1.appendChild(iRow("자리", locTxt(lc(x))));
      s1.appendChild(iRow("담당 · 업체", eqNm(x.v || x.owner || "") || "미지정", x.v || x.owner ? "" : "w"));
      var sh = shipOf(x.n), dd0 = sh ? dday(sh) : null;
      var r = E("div", "irow two"); r.appendChild(E("span", null, "출하")); var a1 = E("div", "iv"); a1.appendChild(E("b", null, sh ? md(sh) : "-")); r.appendChild(a1); var a2 = E("div", "iv " + (dd0 != null && dd0 <= 3 ? "r" : "")); a2.appendChild(E("b", null, dd0 == null ? "출하 미정" : dd0 === 0 ? "D-DAY" : dd0 < 0 ? "출하됨" : "D-" + dd0)); r.appendChild(a2); s1.appendChild(r);
      var ir = idxRow(x.n), dts = ir && ir[5] ? ir[5] : [], STG = (window.SR && SR.idx && SR.idx.stages) || [], ref = (HM.day || 0) ? addY(todayY(), 1) : todayY();
      if (dts.length) { var nnI = eqNowNext([0, 0, 0, 0, 0, dts], STG, ref), tl = E("div", "itl"); STG.forEach(function (sg, i) { var dt = dts[i] || "", st = nnI.all.indexOf(i) >= 0 ? "c" : dt && dt < ref ? "d" : ""; var rr = E("div", st); rr.appendChild(E("i")); rr.appendChild(E("span", null, sg[1])); rr.appendChild(E("em", null, dt ? md(dt) + (dt === ref ? " 오늘" : st === "c" ? "까지" : "") : "-")); tl.appendChild(rr); }); s1.appendChild(tl); }
      else s1.appendChild(E("div", "inote", window.SR && SR.loading ? "공정 일정을 받는 중입니다" : "공정 일정 정보가 없습니다"));
      var ac = E("div", "iacts"), b1 = E("button", null, "장비 상세"), b2 = E("button", "p", "입고 불출 보기"); b1.type = b2.type = "button";
      b1.onclick = function () { try { openEquip(x.n); } catch (e) {} }; b2.onclick = function () { try { pcMatGo(x.n); } catch (e) {} };
      ac.appendChild(b1); ac.appendChild(b2); s1.appendChild(ac); IH.appendChild(s1);
    }
    var T = (bD(store.ship) && bD(store.ship).today) || todayY(), wk = weekRange(T), s2 = iSec("출하 · 입고", "");
    var sv = E("div", "irow"); sv.appendChild(E("span", null, "보기")); var sg2 = E("div", "iseg2"); [["out", "출하"], ["in", "입고"]].forEach(function (y) { var b = E("button", (HM.sk || "out") === y[0] ? "on" : "", y[1]); b.type = "button"; b.onclick = function () { HM.sk = y[0]; inspRender(); }; sg2.appendChild(b); }); sv.appendChild(sg2); s2.appendChild(sv);
    var src = (HM.sk || "out") === "out" ? bD(store.ship) : bD(store.sched);
    s2.appendChild(iRow("오늘", cnt(daysOf(src, T, T)), "g", "대")); s2.appendChild(iRow("내일", cnt(daysOf(src, addY(T, 1), addY(T, 1))), "", "대")); s2.appendChild(iRow("이번 주", cnt(daysOf(src, wk[0], wk[1])), "", "대"));
    if ((HM.sk || "out") === "in") s2.appendChild(iRow("자리 미배정 · 7일", cnt(daysOf(bD(store.sched), T, addY(T, 6)), function (it) { return it.noLoc; }), "r", "대"));
    IH.appendChild(s2);
    var s3 = iSec("오늘 확인할 것", ""), n3 = 0;
    var u0 = window.U && U.data && !U.data.error ? U.data.total || 0 : null; if (u0 != null) { s3.appendChild(iRow("검수 업로드", u0, u0 ? "r" : "", "대")); if (u0) n3++; }
    if (window.NC && NC.data && !NC.data.error) { s3.appendChild(iRow("부적합 재납일 지남", NC.data.late || 0, NC.data.late ? "r" : "", "건")); if (NC.data.late) n3++; }
    if (window.IN && IN.data && !IN.data.error) { var iu = 0; (IN.data.list || []).forEach(function (y) { iu += y.u || 0; }); s3.appendChild(iRow("수입검사 긴급", iu, iu ? "r" : "", "건")); if (iu) n3++; }
    try { if (!viewOnly()) { var pm = prevMissing(); if (pm) { s3.appendChild(iRow("근무시간 미입력", pm.names.length ? pm.names.map(pnm).join(" · ") : "없음", pm.names.length ? "w" : "")); if (pm.names.length) n3++; } } } catch (e) {}
    q("h4", s3).appendChild(E("span", null, n3 ? n3 + "가지" : "모두 정상"));
    IH.appendChild(s3);
    var L = store.leave; if (L) { var s4 = iSec("팀", ""); s4.appendChild(iRow("오늘 휴가", L.d0 && L.d0.length ? L.d0.map(function (y) { return pnm(y.n); }).join(" · ") : "없음", L.d0 && L.d0.length ? "" : "d")); s4.appendChild(iRow("내일 휴가", L.d1 && L.d1.length ? L.d1.map(function (y) { return pnm(y.n); }).join(" · ") : "없음", L.d1 && L.d1.length ? "" : "d")); IH.appendChild(s4); }
  }

  // 대시보드 = 공정 보드 (공정마다 세로 칸 · 장비 카드)
  //   2026-12-03 TODAY(기본) · 주차 보기: 그달 1주차 ~ 마지막 주차를 달력에서 자동으로 만들고, 그 주에 날짜가 잡힌 공정(자재불출 ~ 출하)을 한 화면에
  //   · TODAY = 금일과 같은 기준(오늘 진행 중인 공정) · 주차 = 공정 날짜(그 공정이 끝나는 날)가 그 주에 있는 장비 · 아래에 업로드 미입력
  function monWeeks(ym) {   // 월 ~ 일 한 주 · 목요일이 그달에 있는 주가 그달 주차 (예: 2026년 12월 = 11/30 ~ 1/3, 5주차)
    var f = ym + "-01", a = addY(f, -((dowOf(f) + 6) % 7)), out = [];
    if (addY(a, 3).slice(0, 7) !== ym) a = addY(a, 7);
    while (addY(a, 3).slice(0, 7) === ym) { out.push([a, addY(a, 6)]); a = addY(a, 7); }
    return out;
  }
  function wkYm(T) { var a = addY(T, -((dowOf(T) + 6) % 7)); return addY(a, 3).slice(0, 7); }   // 오늘이 속한 주차의 달
  function ymAdd(ym, n) { var d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function wkCols(a, b) {   // 장비 목록의 공정별 날짜에서 a ~ b 사이 (서버 요청 없음)
    var I = window.SR && SR.idx; if (!I || !I.rows || !I.stages) return null;
    var cols = I.stages.map(function (sg) { return { label: sg[1], items: [] }; });
    I.rows.forEach(function (r) {
      if (!rOk(r)) return; var x = { n: r[0], t: r[1], loc: r[4], v: r[8], owner: r[9], u: r[7] }; if (!vfOk(x)) return;
      (r[5] || []).forEach(function (d, k) { if (d && d >= a && d <= b && cols[k]) { var z = cp(x); z.d = d; cols[k].items.push(z); } });
    });
    return cols;
  }
  function wkCount(a, b) { var c = wkCols(a, b); return c ? c.reduce(function (s, x) { return s + x.items.length; }, 0) : null; }
  function rngBar(T) {   // [TODAY] | ‹ 12월 › [1주차] … [5주차]
    var ym = HM.ym || wkYm(T), rk = HM.rk || "t", w = E("div", "rgb");
    var tb = E("button", "rgt" + (rk === "t" ? " on" : "")); tb.type = "button"; tb.appendChild(E("b", null, "TODAY")); tb.appendChild(E("span", null, md(T) + " " + WDK[dowOf(T)]));
    tb.onclick = function () { HM.rk = "t"; HM.ym = wkYm(T); HM.day = 0; HM.last = ""; homeRender(false); topSync(); }; w.appendChild(tb);
    var g = E("div", "rgw"), nav = E("div", "rgm");
    var pv = E("button", "rgn", "이전 달"), nx = E("button", "rgn", "다음 달"); pv.type = nx.type = "button";
    pv.onclick = function () { HM.ym = ymAdd(ym, -1); HM.rk = HM.ym + "|0"; HM.last = ""; homeRender(false); };
    nx.onclick = function () { HM.ym = ymAdd(ym, 1); HM.rk = HM.ym + "|0"; HM.last = ""; homeRender(false); };
    nav.appendChild(pv); nav.appendChild(E("b", null, (+ym.slice(5, 7)) + "월 주차")); nav.appendChild(nx); g.appendChild(nav);
    var ch = E("div", "rgc");
    monWeeks(ym).forEach(function (wk, i) {
      var on = rk === ym + "|" + i, now = T >= wk[0] && T <= wk[1], n = wkCount(wk[0], wk[1]);
      var b = E("button", "rgk" + (on ? " on" : "") + (now ? " now" : "") + (wk[1] < T ? " ps" : "")); b.type = "button";
      var h = E("span", "h"); h.appendChild(E("b", null, (i + 1) + "주차")); if (now) h.appendChild(E("em", null, "이번 주")); b.appendChild(h);
      b.appendChild(E("span", "r", md(wk[0]) + " ~ " + md(wk[1]))); b.appendChild(E("span", "n", n == null ? "" : n + "건"));
      b.onclick = function () { HM.rk = ym + "|" + i; HM.last = ""; homeRender(false); };
      ch.appendChild(b);
    });
    g.appendChild(ch); w.appendChild(g); return w;
  }
  function upPane() {   // 업로드 미입력: 검수 업로드가 남은 장비 · 작업자 미입력 · SITE 빈칸
    var u = window.U && U.data && !U.data.error ? U.data : null, w = E("div", "bup");
    var hd = E("div", "blb2"); hd.appendChild(E("b", null, "업로드 미입력"));
    var its = [], noOp = 0, noSite = 0, old = 0, ST0 = window.UP_STALE || 3;
    if (u) (u.people || []).forEach(function (pp) { (pp.items || []).forEach(function (it) { var nop = it.noOp || pp.name === "(작업자 미입력)", bkw = ""; if (nop) { try { bkw = upBkName(it.n, u.opNames); } catch (eB) {} if (bkw) nop = false; } if (nop) noOp++; if (!it.site) noSite++; var ag = Math.max.apply(null, (it.sheets || []).map(function (x) { return x.age || 0; }).concat([0])); if (ag >= ST0) old++; its.push({ it: it, who: bkw || pp.name, nop: nop, ag: ag }); }); });
    hd.appendChild(E("span", null, !u ? "불러오는 중입니다" : its.length ? "업로드 필요 " + its.length + "대 · 작업자 미입력 " + noOp + "대 · SITE 빈칸 " + noSite + "대" + (old ? " · " + ST0 + "일 넘음 " + old + "대" : "") : "올릴 검수가 없습니다"));
    var gl = E("button", "pclink", "업로드에서 처리"); gl.type = "button"; gl.onclick = function () { pcGo(2); }; hd.appendChild(gl); w.appendChild(hd);
    if (!u || !its.length) return w;
    its.sort(function (a, b) { return (b.nop ? 1 : 0) - (a.nop ? 1 : 0) || (!a.it.site ? 0 : 1) - (!b.it.site ? 0 : 1) || b.ag - a.ag; });
    var gr = E("div", "bupg");
    its.slice(0, 12).forEach(function (o) {
      var c = E("button", "bupc" + (o.nop ? " w" : "") + (o.ag >= ST0 ? " r" : "")); c.type = "button"; c.onclick = function () { try { openEquip(o.it.n); } catch (e) {} };
      var t = E("div", "t"); t.appendChild(E("b", null, o.it.n)); t.appendChild(E("span", null, o.it.t || "")); c.appendChild(t);
      var k = E("div", "k"); (o.it.sheets || []).forEach(function (x) { k.appendChild(E("em", x.age >= ST0 ? "r" : x.age >= 1 ? "o" : "", x.label + " " + (x.age >= 1 ? x.age + "일" : "오늘"))); }); c.appendChild(k);
      var m = E("div", "m"); m.appendChild(E("span", o.nop ? "w" : "", o.nop ? "작업자 미입력" : pnm(o.who))); m.appendChild(E("span", o.it.site ? "" : "w", o.it.site || "SITE 빈칸")); c.appendChild(m);
      gr.appendChild(c);
    });
    if (its.length > 12) { var mo = E("button", "bupc more", "외 " + (its.length - 12) + "대 · 업로드에서 보기"); mo.type = "button"; mo.onclick = function () { pcGo(2); }; gr.appendChild(mo); }
    w.appendChild(gr); return w;
  }
  function shipStat(T) {   // 제조1팀(A · B) 올해 출하 · 이번 달 출하 예정 (팀별로 나눔 · 장비 목록의 출하 날짜 · 서버 요청 없음)
    var I = window.SR && SR.idx; if (!I || !I.rows) return null; var si = shipI(), y = T.slice(0, 4), m = T.slice(0, 7), tot = 0, mon = { A: 0, B: 0 }, monD = { A: 0, B: 0 };
    I.rows.forEach(function (r) { var tm = r[3]; if (tm !== "A" && tm !== "B") return; var d = r[5] && r[5][si]; if (!d) return; if (d.slice(0, 4) === y && d < T) tot++; if (d.slice(0, 7) === m) { mon[tm]++; if (d < T) monD[tm]++; } });
    var w = E("span", "shs"); w.title = "제조1팀(A팀 · B팀) 담당 장비의 출하 날짜 기준 · 오늘 출하는 아직 나가지 않은 것으로 셉니다";
    var a = E("span"); a.appendChild(E("b", null, "제조1팀 총 출하")); a.appendChild(E("span", null, tot + "대")); w.appendChild(a);
    var mn = (+m.slice(5)) + "월", b = E("span"); b.appendChild(E("b", null, mn + " 출하")); b.appendChild(E("span", null, (mon.A + mon.B) + "대 예정")); w.appendChild(b);
    ["A", "B"].forEach(function (k) { var c = E("span", "tm"); c.appendChild(E("b", null, k + "팀")); c.appendChild(E("span", null, mon[k] + "대 예정")); if (monD[k]) c.appendChild(E("em", null, "그중 " + monD[k] + "대 출하함"));   /* 2026-12-03-13 '33대'만 있으면 출하한 대수로 보여서 '예정'을 붙임 */ w.appendChild(c); });
    return w;
  }
  function mgrOf(r) {   // 제조1팀 담당자: "동오정밀 · 손성민" → 손성민 (업체 이름은 빼고 사람만)
    if (!r) return ""; var v = String(r[8] || "").trim();
    return String(r[2] || "").split(" · ").map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== v && x !== "동탄" && x !== "성남"; }).join(" · ");
  }
  function prOf(r) { return !r ? 0 : r.length > 10 && +r[10] ? +r[10] : r[7] ? 1 : 0; }
  /* 대시보드 한눈에 (2026-12-03): 이번 주 결론 · 할 일 줄 · 숫자 칸 3 · 누르면 장비 목록 창 (장비 목록 · 업로드 자료로 계산 · 서버 요청 없음) */
  function bSum(T) {
    var I = window.SR && SR.idx; if (!I || !I.rows) return null;
    var si = shipI(), S = I.stages || [], live = I.rows.filter(function (r) { var sd = r[5] && r[5][si]; return rOk(r) && (!sd || sd >= T); });
    var shp = function (r) { return (r[5] && r[5][si]) || ""; }, by = function (a, b) { return shp(a) < shp(b) ? -1 : shp(a) > shp(b) ? 1 : 0; };
    var inR = function (a, b) { return live.filter(function (r) { var d = shp(r); return d && d >= a && d <= b; }).sort(by); };
    var dT = function (k) { return Math.round((new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) - new Date(+T.slice(0, 4), +T.slice(5, 7) - 1, +T.slice(8, 10))) / 864e5); };
    // 📅 2026-12-04 이번 주 = 달력처럼 월 ~ 일 (오늘부터 이번 일요일까지) · 다음 주 = 다음 월 ~ 일 · 주차 표기
    var wR = weekRange(T), wE = wR[1], nA = addY(wE, 1), nB = addY(wE, 7), wkNo = function (k) { var ym = wkYm(k), L = monWeeks(ym); for (var i = 0; i < L.length; i++) if (k >= L[i][0] && k <= L[i][1]) return (i + 1) + "주차"; return ""; };
    var wLab = md(T) + " ~ " + md(wE) + " (" + wkNo(T) + ")", nLab = md(nA) + " ~ " + md(nB) + " (" + wkNo(nA) + ")";
    var wk = inR(T, wE), nx = inR(nA, nB), soon = wk.filter(function (r) { return dT(shp(r)) <= 3; });
    var tdy = []; live.forEach(function (r) { (r[5] || []).forEach(function (d, j) { if (d === T && j !== si) tdy.push([r, j]); }); });
    var urg = live.filter(function (r) { return !!r[7]; }).sort(by), un = live.filter(function (r) { return !r[3]; }).sort(by);
    var u = window.U && U.data && !U.data.error ? U.data : null, upN = 0, noOp = 0; if (u) (u.people || []).forEach(function (pp) { (pp.items || []).forEach(function (it) { upN++; if (it.noOp || pp.name === "(작업자 미입력)") noOp++; }); });
    var tmN = function (L) { var b = 0; L.forEach(function (r) { if (r[3] === "B") b++; }); return "B팀 " + b + "대"; };   /* 2026-12-03-12 1-B 앱이라 A팀 숫자는 안 보여 줌 */
    var w = E("div", "bsm"), lf = E("div", "bsl");
    var cap = E("div", "bcap"); cap.appendChild(E("b", null, "이번 주")); cap.appendChild(E("span", null, wLab)); lf.appendChild(cap);
    var h = E("h3"); h.appendChild(D.createTextNode("출하 ")); h.appendChild(E("em", null, wk.length + "대")); h.appendChild(D.createTextNode(wk.length ? " 예정입니다" : " · 이번 주 출하가 없습니다")); lf.appendChild(h);
    lf.appendChild(E("p", "bsp", wk.length ? tmN(wk) + (soon.length ? " · 3일 안에 " + soon.length + "대" : "") : nx.length ? "다음 주 " + nx.length + "대 예정입니다" : "2주 안 출하 일정이 없습니다"));
    var rw = E("div", "bsr");
    function row(k, cls, txt, val, fn) { var b = E("button", "brw" + (cls ? " " + cls : "")); b.type = "button"; b.onclick = fn; b.appendChild(E("span", "k", k)); var t = E("span", "t"); t.innerHTML = txt; b.appendChild(t); b.appendChild(E("span", "v", val)); rw.appendChild(b); }
    row("오늘", tdy.length ? "on" : "", "오늘 끝나는 공정 <b>" + tdy.length + "건</b>", "Backlog 날짜 = 끝나는 날", function () { listWin("오늘 끝나는 공정", md(T) + " · 공정 날짜가 오늘인 장비", tdy.map(function (x) { return x[0]; }), function (r) { return tdy.filter(function (x) { return x[0] === r; }).map(function (x) { return S[x[1]] ? S[x[1]][1] : ""; }).join(" · "); }); });
    row("업로드", noOp ? "w" : "", "검수 업로드 남음 <b>" + upN + "대</b>" + (noOp ? " · 작업자 미입력 <b>" + noOp + "대</b>" : ""), "업로드 창 열기", function () { try { pcUpModal(); } catch (e) { pcGo(2); } });
    row("긴급", urg.length ? "r" : "", "긴급 장비 <b>" + urg.length + "대</b>", "출하 빠른 순", function () { listWin("긴급 장비", "출하 전 · 출하 빠른 순", urg); });
    if (un.length) row("미지정", "w", "팀 · 담당 미지정 <b>" + un.length + "대</b>", "Backlog에서 지정", function () { listWin("팀 · 담당 미지정 장비", "출하 전 · Backlog 제조1팀 담당자가 비어 있는 장비", un); });
    lf.appendChild(rw); w.appendChild(lf);
    var cs = E("div", "bsc3");
    function card(lab, n, sub, L, fn, aux, dt) {
      var c = E("button", "bcd"); c.type = "button"; c.onclick = fn;
      var lb = E("span", "l", lab); if (dt) lb.appendChild(E("em", "dt", dt)); c.appendChild(lb); var nb = E("b"); nb.appendChild(D.createTextNode(String(n))); nb.appendChild(E("small", null, aux || "대")); c.appendChild(nb); c.appendChild(E("span", "s", sub));
      var ul = E("ul"); L.slice(0, 3).forEach(function (x) { var li = E("li", x[2] ? "hot" : ""); li.appendChild(E("b", null, x[0])); li.appendChild(E("i", null, x[1])); ul.appendChild(li); }); if (L.length > 3) ul.appendChild(E("li", "more", "외 " + (L.length - 3) + (aux || "대"))); if (!L.length) ul.appendChild(E("li", "more", "없음"));
      c.appendChild(ul); cs.appendChild(c);
    }
    var shL = function (L) { return L.map(function (r) { var dd = dT(shp(r)); return [r[0], md(shp(r)) + (dd <= 3 ? " · " + (dd === 0 ? "D-DAY" : "D-" + dd) : ""), dd <= 1]; }); };
    card("이번 주 출하", wk.length, wk.length ? tmN(wk) : "출하 없음", shL(wk), function () { listWin("이번 주 출하", wLab + " · 출하 빠른 순", wk); }, "", wLab);
    card("다음 주 출하", nx.length, nx.length ? tmN(nx) : "출하 없음", shL(nx), function () { listWin("다음 주 출하", nLab + " · 출하 빠른 순", nx); }, "", nLab);
    card("오늘 끝나는 공정", tdy.length, "공정 날짜가 오늘인 장비", tdy.map(function (x) { return [x[0][0], S[x[1]] ? S[x[1]][1] : "", x[0][7]]; }), function () { rw.firstChild.click(); }, "건", md(T) + " (" + WDK[dowOf(T)] + ")");
    w.appendChild(cs);
    return w;
  }
  /* 장비 목록 창 (대시보드 숫자 칸 · 할 일 줄에서 열림) · 줄을 누르면 장비 일정 창 */
  function listWin(title, sub, L, extra) {
    var idx = SR.idx, today = ymdLocal(), si = shipI(), old = D.getElementById("pcflt"); if (old) old.parentNode.removeChild(old);
    var ov = E("div"); ov.id = "pcflt"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", title); ov.appendChild(bx);
    var hd = E("div", "fh"), ht = E("div"); ht.appendChild(E("h3", null, title)); ht.appendChild(E("p", null, L.length + "대 · " + sub + " · 줄을 누르면 장비 일정")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var tw = E("div", "fb"), t = E("table", "pctb fmt"), th = E("thead"), tr = E("tr");
    ["PROJECT NO.", "TYPE", "업체", "제조1팀 담당", extra ? "공정" : "지금 공정", "출하", "남은 날"].forEach(function (h, i) { tr.appendChild(E("th", i >= 5 ? "nm" : "", h)); }); th.appendChild(tr); t.appendChild(th);
    var tb = E("tbody");
    if (!L.length) { var er = E("tr"), et = E("td", "pcempty", "해당하는 장비가 없습니다"); et.colSpan = 7; er.appendChild(et); tb.appendChild(er); }
    L.forEach(function (r, i) {
      var nn = eqNowNext(r, idx.stages, today), sd = r[5] && r[5][si], dd = sd ? dday(sd) : null, mg = mgrOf(r);
      var row = E("tr", "r" + (r[7] ? " u" : "")); row.style.setProperty("--ri", Math.min(i, 30));
      var c1 = E("td"); c1.appendChild(E("span", "pn" + (r[7] ? " u" : ""), r[0])); if (r[7]) c1.appendChild(E("span", "lwu", "긴급")); row.appendChild(c1);
      row.appendChild(E("td", "ty", r[1] || "-")); row.appendChild(E("td", null, r[8] || "-"));
      row.appendChild(E("td", r[3] ? "" : "un", r[3] ? r[3] + "팀" + (mg ? " · " + eqNm(mg) : "") : "미지정"));
      row.appendChild(E("td", null, extra ? extra(r) : nn.nowI >= 0 ? eqNowLabel(nn, idx.stages) : "시작 전"));
      row.appendChild(E("td", "nm", sd ? md(sd) : "-"));
      var tdd = E("td", "nm"); if (dd != null) tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "출하됨" : "D-" + dd)); else tdd.appendChild(E("span", "mut", "출하 미정")); row.appendChild(tdd);
      row.onclick = function () { eqModal(r); };
      tb.appendChild(row);
    });
    t.appendChild(tb); tw.appendChild(t); bx.appendChild(tw);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape" && !D.querySelector("#pceqm:not(.x)")) close(); }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
    xb.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  }
  /* 공정 표 (대시보드 · 금일 · 명일 같이 씀): 장비 한 줄 · PR · PROJECT NO. · 자리 · 업체 · 제조1팀 담당자 · 자재불출 ~ 출하 날짜 */
  function ptTable(order, o) {
    var T = o.T, wkm = o.wkm, stg = o.stg, SG = o.SG;
    var tw = E("div", "ptw"), tb = E("table", "ptb"), th = E("thead"), hr = E("tr");
    hr.appendChild(E("th", "pr", "PR")); hr.appendChild(E("th", "pn", "PROJECT NO.")); hr.appendChild(E("th", "lo", "자리")); hr.appendChild(E("th", "ow", "담당 · 업체")); hr.appendChild(E("th", "mg", "제조1팀 담당자"));
    SG.forEach(function (sg, si) { var h = E("th", "sg" + (si === stg ? " on" : "")); h.style.setProperty("--c", stColor(sg[1])); h.appendChild(E("i")); h.appendChild(E("span", null, sg[1])); hr.appendChild(h); });
    th.appendChild(hr); tb.appendChild(th);
    var tbd = E("tbody"), first = "";
    if (!order.length) { var er = E("tr"), ec = E("td", "pemp", stg >= 0 ? "이 공정에 해당하는 장비가 없습니다." : wkm ? "이 주에 잡힌 공정이 없습니다." : "진행 중인 장비가 없습니다."); ec.colSpan = SG.length + 5; er.appendChild(ec); tbd.appendChild(er); }
    order.forEach(function (e, ri) {
      var x = e.x, r = idxRow(x.n), ds = r && r[5] ? r[5] : [], sh = shipOf(x.n), dd0 = sh ? dday(sh) : null; if (!first && x.u) first = x.n;
      var tr = E("tr", (x.n === o.pick ? "pick" : "") + (x.u ? " u" : "")); tr.dataset.n = x.n; tr.style.setProperty("--i", Math.min(ri, 30));
      var pv = prOf(r) || (x.u ? 1 : 0), cp0 = E("td", "pr"); cp0.appendChild(E("em", pv === 1 ? "p1" : pv ? "" : "z", pv ? String(pv) : "-")); tr.appendChild(cp0);
      var c1 = E("td", "pn"); var nb = E("b", null, x.n); c1.appendChild(nb); if (x.u) c1.appendChild(E("em", "pu", "긴급")); var tsp = E("span", null, x.t || "-"); if (r && r[12]) { var ta = E("i", "alt", "대체 " + r[12]); ta.title = "대체 프로젝트 " + r[12]; tsp.appendChild(ta); } c1.appendChild(tsp); tr.appendChild(c1);
      tr.appendChild(E("td", "lo", locTxt(lc(x)).replace(/^동탄\s*/, "")));
      var ven = r ? String(r[8] || "").trim() : String(x.v || "").trim(), tm = r && (r[3] === "A" || r[3] === "B") ? r[3] : "", mg = r ? mgrOf(r) : "";
      tr.appendChild(E("td", "ow" + (ven ? "" : " un"), ven || (tm ? "-" : "미지정")));
      var cm = E("td", "mg" + (tm || mg ? "" : " un")); if (tm) cm.appendChild(E("em", "t" + tm.toLowerCase(), tm + "팀")); cm.appendChild(D.createTextNode(mg ? eqNm(mg) : tm ? "" : "미지정")); if (mg) cm.title = (tm ? tm + "팀 " : "") + eqNm(mg); tr.appendChild(cm);
      SG.forEach(function (sg, si) {
        var d = ds[si] || "", on = !!e.on[si], cls = "sd";
        if (on) cls += wkm ? " in" : " nw"; else if (d && d < T) cls += " ps";   // 2026-12-04 "cur" → "nw" (휴대폰 화면의 .cur 회색 점선 상자 모양이 섞여 들어와 회색 칸으로 보였음)
        if (d === T) cls += " td"; if (si === stg) cls += " col";
        var c = E("td", cls); c.style.setProperty("--c", stColor(sg[1]));
        c.appendChild(E("span", null, d ? md(d) : "-")); if (on && !wkm) c.title = sg[1] + " 진행 중" + (d ? " · " + md(d) + " 마감" : "");
        if (sg[0] === "ship" && d) { c.classList.add("shp"); c.appendChild(E("small", dd0 != null && dd0 >= 0 && dd0 <= 1 ? "r" : dd0 != null && dd0 >= 0 && dd0 <= 3 ? "o" : "", dd0 == null ? "" : dd0 === 0 ? "D-DAY" : dd0 < 0 ? "출하됨" : "D-" + dd0)); }
        tr.appendChild(c);
      });
      tr.onclick = function () { o.setPick(x.n); qa("tr.pick", tbd).forEach(function (y) { y.classList.remove("pick"); }); tr.classList.add("pick"); var rr = idxRow(x.n); if (rr && window.pcEqModal) { try { pcEqModal(rr); return; } catch (e2) { console.error(e2); } } try { openEquip(x.n); } catch (e3) {} };
      tbd.appendChild(tr);
    });
    tb.appendChild(tbd); tw.appendChild(tb);
    return { w: tw, tbd: tbd, first: first };
  }
  homeRender = function (anim) {
    var s0 = homeMount(); if (!HM.on) return;
    var T0 = (bD(store.ship) && bD(store.ship).today) || todayY(), rk = HM.rk || "t", wkm = rk !== "t", rg = null;
    if (wkm) { var ym0 = rk.split("|")[0], wi = +rk.split("|")[1], ws = monWeeks(ym0); rg = ws[Math.min(wi, ws.length - 1)]; HM.ym = ym0; }
    var day = wkm ? 0 : HM.day || 0, d0 = window.store && bS(store[day]);
    var cols = wkm ? wkCols(rg[0], rg[1]) : d0 && d0.stages ? d0.stages : null;
    if (!cols || (!wkm && (d0.error || !d0.stages))) { s0.innerHTML = ""; HM.last = ""; s0.appendChild(homeSkel()); if (!wkm && d0 && d0.error) s0.insertBefore(E("div", "warn", d0.error), s0.firstChild); if (wkm) s0.insertBefore(rngBar(T0), s0.firstChild); return; }
    var real = s0; s0 = E("section");   // 따로 그린 뒤 바뀐 게 있을 때만 바꿔 끼움 (같은 자료로 다시 그려도 화면이 깜빡이거나 다시 움직이지 않음)
    var T = T0, all = [];
    cols.forEach(function (st) { st.items.forEach(function (x) { if (wkm || vfOk(x)) all.push(x); }); });
    var fl = function (x) { return (wkm || vfOk(x)) && (!HM.site || (HM.site === "u" ? x.u : siteOf(x) === HM.site)); };
    var urg = all.filter(function (x) { return x.u; }).length, eqn = {}; all.forEach(function (x) { eqn[x.n] = 1; });
    HM.wcols = wkm ? cols : null;
    var hd = E("div", "bdh"); var hl = E("div"); hl.appendChild(E("h2", null, "대시보드"));
    hl.appendChild(E("span", null, wkm ? (+HM.ym.slice(5, 7)) + "월 " + (+rk.split("|")[1] + 1) + "주차 · " + md(rg[0]) + " ~ " + md(rg[1]) + " · 공정 " + all.length + "건 · 장비 " + Object.keys(eqn).length + "대" + (urg ? " · 긴급 " + urg + "건" : "")
      : (day ? "내일 · " : "오늘 · ") + all.length + "대 · 공정 " + cols.filter(function (x) { return x.items.length; }).length + "곳" + (urg ? " · 긴급 " + urg + "대" : "")));
    hd.appendChild(hl);
    var dcw = wkm ? E("div", "pcdc") : dayChips(day), sst = shipStat(T); if (sst) dcw.insertBefore(sst, dcw.firstChild); hd.appendChild(dcw);
    if (!HM.sort && window.PCCUS && PCCUS.sort) HM.sort = PCCUS.sort;
    var hr0 = E("div", "bdr"); hr0.appendChild(vfChips(function () { HM.last = ""; homeRender(false); }));
    var uf = E("div", "pseg"); [["", "전체"], ["u", "긴급만"]].forEach(function (y) { var b = E("button", (HM.site || "") === y[0] ? "on" : "", y[1]); b.type = "button"; b.onclick = function () { HM.site = y[0]; HM.last = ""; homeRender(false); }; uf.appendChild(b); }); hr0.appendChild(uf);
    if (!wkm) { var so = E("div", "pseg"); [["ship", "출하 빠른 순"], ["urg", "긴급 먼저"], ["loc", "자리 순"]].forEach(function (y) { var b = E("button", (HM.sort || "ship") === y[0] ? "on" : "", y[1]); b.type = "button"; b.onclick = function () { HM.sort = y[0]; homeRender(false); }; so.appendChild(b); }); hr0.appendChild(so); }
    hd.appendChild(hr0); s0.appendChild(hd);
    if (!wkm) try { var mst = meStrip(T); if (mst) s0.appendChild(mst); } catch (eMe) { console.error(eMe); }   // 🙋 2026-12-08 내 오늘 · 내 장비 일정 바뀜
    try { var bsm = bSum(T); if (bsm) s0.appendChild(bsm); } catch (eS) { console.error(eS); }
    s0.appendChild(rngBar(T));
    s0.appendChild(E("p", "rgnote", wkm ? "그 주에 공정 날짜(그 공정이 끝나는 날)가 잡힌 장비입니다. 지난 날은 흐리게, 오늘은 진하게 보입니다." : "오늘 진행 중인 공정입니다. 금일 화면과 같은 기준입니다."));
    // 공정 한눈에: 자재불출 ~ 출하 열두 곳 건수 (누르면 아래 표를 그 공정으로 거름 · 한 번 더 누르면 전체)
    var stg = HM.stg != null && HM.stg < cols.length ? HM.stg : -1;
    var sm = E("div", "bsum"), smx = 1, cnts = cols.map(function (st) { var n = st.items.filter(fl).length; smx = Math.max(smx, n); return n; });
    cols.forEach(function (st, si) {
      var n = cnts[si], nu = st.items.filter(fl).filter(function (x) { return x.u; }).length, nt = wkm ? st.items.filter(fl).filter(function (x) { return x.d === T; }).length : 0;
      var c = E("button", "bsc" + (n ? "" : " z") + (si === stg ? " on" : "")); c.type = "button"; c.style.setProperty("--c", stColor(st.label));
      c.appendChild(E("span", "l", st.label)); c.appendChild(E("b", null, String(n)));
      var bar = E("i"); bar.style.width = Math.round(n / smx * 100) + "%"; var bw = E("span", "g"); bw.appendChild(bar); c.appendChild(bw);
      c.appendChild(E("span", "s", nu ? "긴급 " + nu : nt ? "오늘 " + nt : n ? "" : "-"));
      if (nu) c.classList.add("u");
      c.onclick = function () { HM.stg = si === stg ? null : si; HM.last = ""; homeRender(false); };
      sm.appendChild(c);
    });
    s0.appendChild(sm);
    // 공정 표: 장비 한 줄 · 자재불출 ~ 출하 날짜 (TODAY = 지금 진행 중인 공정 칸 강조 · 주차 = 그 주에 잡힌 칸 강조)
    var SG = (window.SR && SR.idx && SR.idx.stages) || cols.map(function (c0) { return ["", c0.label]; }), eqs = {}, order = [];
    cols.forEach(function (st, si) { st.items.filter(fl).forEach(function (x) { if (stg >= 0 && si !== stg) return; var e = eqs[x.n]; if (!e) { e = eqs[x.n] = { x: x, on: {}, cur: -1, mn: x.d || "" }; order.push(e); } e.on[si] = 1; if (si > e.cur) e.cur = si; if (x.d && x.d < e.mn) e.mn = x.d; }); });
    order.sort(function (A, B) { var a = A.x, b = B.x, k = HM.sort || "ship", sa = shipOf(a.n) || "9999", sb = shipOf(b.n) || "9999";
      if (wkm && k === "ship" && A.mn !== B.mn) return A.mn < B.mn ? -1 : 1;   // 주차: 그 주 공정 날짜가 빠른 순
      if (k === "urg") return (b.u ? 1 : 0) - (a.u ? 1 : 0) || (sa < sb ? -1 : sa > sb ? 1 : 0);
      if (k === "loc") return locTxt(lc(a)) < locTxt(lc(b)) ? -1 : locTxt(lc(a)) > locTxt(lc(b)) ? 1 : 0;
      return (sa < sb ? -1 : sa > sb ? 1 : 0) || (b.u ? 1 : 0) - (a.u ? 1 : 0); });
    var PT = ptTable(order, { T: T, wkm: wkm, stg: stg, SG: SG, pick: HM.pick, setPick: function (n) { HM.pick = n; } }), tw = PT.w, tbd = PT.tbd, first = PT.first; s0.appendChild(tw);
    var lg = E("div", "ptlg"); [["lgc", wkm ? "그 주에 잡힌 공정" : "지금 진행 중인 공정"], ["lgt", "오늘 날짜"], ["lgp", "지난 날짜"]].forEach(function (y) { var c = E("span", y[0]); c.appendChild(E("i")); c.appendChild(D.createTextNode(y[1])); lg.appendChild(c); }); lg.appendChild(E("span", "n", order.length + "대 · 줄을 누르면 장비 일정 창이 열립니다")); s0.appendChild(lg);
    if (!HM.pick || !order.some(function (e) { return e.x.n === HM.pick; })) { HM.pick = first || (order[0] && order[0].x.n) || ""; var pr = HM.pick && tbd.querySelector('tr[data-n="' + HM.pick.replace(/"/g, '\\"') + '"]'); if (pr) pr.classList.add("pick"); }
    if (!wkm) {   // 이번 주 (TODAY에서만 · 주차 보기는 위 보드가 그 주 전체)
      var wk = weekRange(T), wf = E("div", "bwk"), wl = E("div", "blb2"); wl.appendChild(E("b", null, "이번 주")); wl.appendChild(E("span", null, md(wk[0]) + " ~ " + md(wk[1]) + " · 출하와 FRAME 입고 · 누르면 입출하 일정")); wf.appendChild(wl);
      var wr = E("div", "bwr");
      for (var i = 0; i < 7; i++) {
        var k = addY(wk[0], i), sh2 = [], fi = []; daysOf(bD(store.ship), k, k).forEach(function (d) { sh2 = sh2.concat(d.items); }); daysOf(bD(store.sched), k, k).forEach(function (d) { fi = fi.concat(d.items); });
        var c2 = E("button", "bwc" + (k === T ? " td" : k < T ? " ps" : "")); c2.type = "button";
        var h2 = E("span", "h"); h2.appendChild(E("b", null, String(+k.slice(8, 10)))); h2.appendChild(E("span", null, WDK[dowOf(k)] + (k === T ? " · 오늘" : ""))); c2.appendChild(h2);
        sh2.slice(0, 3).forEach(function (it) { c2.appendChild(E("em", "o" + (it.u ? " u" : ""), "출하 " + it.n)); });
        fi.slice(0, 3).forEach(function (it) { c2.appendChild(E("em", "i" + (it.u ? " u" : ""), "입고 " + it.n)); });
        if (sh2.length + fi.length > 6) c2.appendChild(E("span", "m", "외 " + (sh2.length + fi.length - 6) + "대"));
        if (!sh2.length && !fi.length) c2.appendChild(E("span", "z", "일정 없음"));
        c2.onclick = function () { pcGo(6); };
        wr.appendChild(c2);
      }
      wf.appendChild(wr); s0.appendChild(wf);
    }
    s0.appendChild(upPane());
    var html = rk + day + (HM.stg == null ? "" : HM.stg) + s0.innerHTML;
    if (!anim && html === HM.last && real.firstChild && real.firstChild.className !== "hsk") { inspRender(); pcSync(); return; }
    HM.last = html;
    if (!anim) { clearTimeout(HM.aT); real.classList.remove("pa", "pin"); }   // 들어오는 움직임 중에 자료가 또 와도 처음부터 다시 움직이지 않음
    var fy = real.querySelector(".bfr") ? [].slice.call(real.querySelectorAll(".bfr")).map(function (x) { return x.scrollTop; }) : null, bx = real.querySelector(".board"), bsx = bx ? bx.scrollLeft : 0;
    real.innerHTML = ""; while (s0.firstChild) real.appendChild(s0.firstChild); s0 = real;
    if (fy) [].slice.call(s0.querySelectorAll(".bfr")).forEach(function (x, i) { if (fy[i]) x.scrollTop = fy[i]; });   // 칸 안 스크롤 위치 유지
    if (bsx) { var bx2 = s0.querySelector(".board"); if (bx2) bx2.scrollLeft = bsx; }
    if (anim) { s0.classList.add("pa"); clearTimeout(HM.aT); HM.aT = setTimeout(function () { s0.classList.remove("pa"); }, 1600); }
    inspRender(); pcSync();
  };
  ["ship", "sched"].forEach(function () {});
  setInterval(function () { if (HM.on && appOn()) inspRender(); }, 20000);

  /* ───────── 13) 탭마다 PC 작업 화면 ─────────
   *  현황판(공정 보드)과 같은 틀: 위 머리(제목 · 기준 시각 · 고르기) · 가운데 작업 칸 · 오른쪽 속성 칸
   *  자료 · 서버 요청은 휴대폰 화면과 같음 (PC라서 더 부르는 요청 없음) */
  function pgKey() {
    if (HM.on || !appOn()) return null;
    if (window.SR && SR.open) return SR.ven != null && !SR.pr ? "ven" : null;
    var c = window.cur; return PGR[c] ? c : null;
  }
  function pgShow() {
    var k = HM.on ? "home" : pgKey();
    qa(".ipg", insp).forEach(function (p) { p.hidden = p.dataset.k !== String(k); });
    H0.classList.toggle("pcpg", !HM.on && k != null);
    if (!HM.on && k != null) H0.setAttribute("data-pg", String(k)); else H0.removeAttribute("data-pg");
  }
  function pgInsp(k) { if (k == null) k = pgKey(); if (k == null || !PGR[k]) return; try { PGR[k](pgPanel(k)); } catch (e) { console.error(e); } pgShow(); }
  function pgHead(title, meta, right) {
    var hd = E("div", "bdh pgh"), l = E("div", "pgt"); l.appendChild(E("h2", null, title));
    var m = E("span", "pgm"); if (meta) m.appendChild(E("span", null, meta)); var u = $("upd"); m.appendChild(E("span", "pgup", u ? u.textContent : "")); l.appendChild(m); hd.appendChild(l);
    if (right) hd.appendChild(right); return hd;
  }
  function pgSeg(list, curV, fn) { var s = E("div", "pseg"); list.forEach(function (x) { var b = E("button", String(curV) === String(x[0]) ? "on" : "", x[1]); b.type = "button"; if (x[2] != null && x[2] !== "") b.appendChild(E("small", null, String(x[2]))); b.onclick = function () { fn(x[0]); }; s.appendChild(b); }); return s; }
  function pgRight() { var r = E("div", "pgr"); [].slice.call(arguments).forEach(function (x) { if (x) r.appendChild(x); }); return r; }
  function iItem(name, sub, tag, cls, fn) {
    var b = E(fn ? "button" : "div", "ili" + (cls ? " " + cls : "")); if (fn) { b.type = "button"; b.onclick = fn; }
    var t = E("div", "t"); t.appendChild(E("b", null, name)); if (sub) t.appendChild(E("span", null, sub)); b.appendChild(t);
    if (tag != null && tag !== "") b.appendChild(E("em", null, String(tag))); return b;
  }
  function iBtn(lab, fn, p) { var b = E("button", "ibtn" + (p ? " p" : ""), lab); b.type = "button"; b.onclick = fn; return b; }
  (function () { var u = $("upd"); if (!u || !window.MutationObserver) return; new MutationObserver(function () { var t = u.textContent; qa(".pgup").forEach(function (s) { s.textContent = t; }); }).observe(u, { childList: true, characterData: true, subtree: true }); })();
  // 대시보드는 PC에서 뺌 (현황판이 같은 역할) · 예전에 대시보드를 보던 PC는 현황판으로
  try { if (sessionStorage.getItem(LASTK) === "10") sessionStorage.setItem(LASTK, "home"); } catch (e) {}
  var _pgGo = window.pcGo; window.pcGo = pcGo = function (k) { if (String(k) === "10" || String(k) === "13") k = "home"; return _pgGo(k); };   /* 2026-12-19 FT 화면은 안 씀 → 홈 */

  /* ── 장비통계: 가운데 = 월별 점수 그래프 + 월별 표 · 오른쪽 = 고른 달 · 카테고리 · 올해 누적 · 검토 ── */
  var ML = function (k) { return +String(k).slice(5) + "월"; };
  PGR[5] = function (p) { stIns(p, stView()); };
  statsPc = function (d) {
    var box = $("stats"); box.innerHTML = ""; var anim = SP2.anim; SP2.anim = false;
    var yb0 = stYearBar(d);   // 📅 연도 고르기 (지난해 기록이 있을 때만 · 2026-12-06) · 제목 줄 오른쪽 달 고르기 앞에
    if (!d || d.error) { if (yb0) box.appendChild(yb0); }
    if (!d) { box.appendChild(homeSkel()); return; }
    if (d.error) { box.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "stats");
    if (ST.v === "l") { stListPc(d, box, yb0, anim); return; }   // 📋 2026-12-28 목록
    if (ST.v === "f") { stFtPc(d, box, yb0, anim); return; }   // 🧪 2027-01-01 FT(FinalTest) 사람별
    var months = d.months || [], okM = months.filter(function (m) { return m.m <= d.current; }).map(function (m) { return m.m; });
    if (!ST.sel || okM.indexOf(ST.sel) < 0) ST.sel = d.current;
    var g = E("div", "pgw"), go2 = function (k) { ST.sel = k; statsPc(stView()); };
    g.appendChild(pgHead("장비통계", "세트 환산 점수 · 장비 대수" + (d.info && d.info.total != null ? " · 제조1팀 " + (d.past ? d.year + "년 " : "올해 ") + d.info.total + "대 출하" : ""), pgRight(stVSeg(), pgSeg(okM.map(function (k) { return [k, ML(k)]; }), ST.sel, go2))));
    if (yb0) { try { var hh = g.querySelector(".pgh"), sg0 = hh && hh.lastElementChild; if (hh) { var rw = E("div", "styrw"); rw.appendChild(yb0); if (sg0 && sg0 !== hh.firstElementChild) { hh.removeChild(sg0); rw.appendChild(sg0); } hh.appendChild(rw); } } catch (eY) { box.appendChild(yb0); } }
    try { g.appendChild(stCards(d)); } catch (eC) { console.error(eC); }
    // 월별 점수 (B팀 · A팀 나란히)
    var lg = E("div", "pglg"); lg.innerHTML = '<span><i class="b"></i>B팀</span><span><i class="a"></i>A팀</span>';
    var p1 = pane("pgch", "월별 점수", "막대를 누르면 그 달 · 오른쪽에 그 달 내용", lg), mx = 1;
    months.forEach(function (m) { mx = Math.max(mx, m.aPts || 0, m.bPts || 0); });
    var ax = E("div", "pgax"), stp = mx > 16 ? 5 : mx > 8 ? 4 : 2, top = Math.ceil(mx / stp) * stp;
    for (var v = top; v >= 0; v -= stp) { var ln = E("div", "l"); ln.style.bottom = (v / top * 100) + "%"; ln.appendChild(E("span", null, String(v))); ax.appendChild(ln); }
    var ch = E("div", "pgc");
    months.forEach(function (m, i) {
      var ok = m.m <= d.current, c = E(ok ? "button" : "div", "c" + (m.m === ST.sel ? " on" : "") + (ok ? "" : " fu")); if (ok) { c.type = "button"; c.onclick = function () { go2(m.m); }; }
      c.style.setProperty("--i", i);
      var gg = E("span", "gg"); [["b", m.bPts], ["a", m.aPts]].forEach(function (x) { var w = E("span", "w " + x[0]); var b = E("i"); b.dataset.g = ((x[1] || 0) / top).toFixed(3); b.appendChild(E("u", null, x[1] ? f1x(x[1]) : "")); w.appendChild(b); gg.appendChild(w); }); c.appendChild(gg);
      c.appendChild(E("em", null, ML(m.m))); c.title = ML(m.m) + " · B팀 " + f1x(m.bPts) + "점 " + (m.bCnt || 0) + "대 · A팀 " + f1x(m.aPts) + "점 " + (m.aCnt || 0) + "대"; ch.appendChild(c);
    });
    var cw = E("div", "pgcw"); cw.appendChild(ax); cw.appendChild(ch); p1.appendChild(cw); g.appendChild(p1);
    // 월별 상세 표
    var tp = d.totals && d.totals.pts, tc = d.totals && d.totals.cnt;
    var p3 = pane("pgtb", "월별 상세", "행을 누르면 그 달", null), t = E("table", "pctb sptb"), tr = E("tr");
    ["월", "B팀 점수", "B팀 대수", "A팀 점수", "A팀 대수", "합계 대수", "점수 차이"].forEach(function (x, i) { th(tr, x, i ? "nm" : ""); });
    var thd = E("thead"); thd.appendChild(tr); t.appendChild(thd); var tb = E("tbody");
    months.forEach(function (m, i) {
      var empty = m.m > d.current || (!m.aPts && !m.bPts && m.aCnt == null && m.bCnt == null), r = E("tr", "r" + (m.m === ST.sel ? " sel" : "") + (empty ? " em" : "")); r.style.setProperty("--i", i);
      var dif = Math.round(((m.bPts || 0) - (m.aPts || 0)) * 10) / 10;
      [ML(m.m), empty ? "-" : f1x(m.bPts), empty || m.bCnt == null ? "-" : m.bCnt, empty ? "-" : f1x(m.aPts), empty || m.aCnt == null ? "-" : m.aCnt, empty ? "-" : (m.aCnt || 0) + (m.bCnt || 0), empty ? "-" : dif === 0 ? "동점" : (dif > 0 ? "B팀 +" : "A팀 +") + Math.abs(dif).toFixed(1)].forEach(function (x, j) { var td = E("td", j ? "nm" : "", String(x)); if (j === 1 && dif > 0 && !empty) td.className += " w"; if (j === 3 && dif < 0 && !empty) td.className += " w"; r.appendChild(td); });
      if (m.m <= d.current) r.onclick = function () { go2(m.m); };
      tb.appendChild(r);
    });
    if (tp) { var tt = E("tr", "tot"); ["합계", f1x(tp.B), tc ? tc.B : "-", f1x(tp.A), tc ? tc.A : "-", tc ? (tc.A || 0) + (tc.B || 0) : "-", ""].forEach(function (x, j) { tt.appendChild(E("td", j ? "nm" : "", String(x))); }); tb.appendChild(tt); }
    t.appendChild(tb); p3.appendChild(t); g.appendChild(p3);
    box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    runNums(box, anim); grow(box, anim);
    stIns(pgPanel(5), d); pgShow();
  };
  /* 위 카드 3장: 제조1팀 · A팀 · B팀 — 올해 출하 · 제조1팀 중 몇 % · 고른 달 대수와 지난달 비교 · 장비 점수(카테고리) */
  function stCards(d) {
    var M = (d.months || []).filter(function (m) { return m.m <= d.current; }), sel = ST.sel || d.current;
    var si = -1; M.forEach(function (m, i) { if (m.m === sel) si = i; }); var cm = M[si] || {}, pm = si > 0 ? M[si - 1] : null;
    var yA = 0, yB = 0; M.forEach(function (m) { yA += m.aCnt || 0; yB += m.bCnt || 0; });
    var yT = d.info && d.info.total != null ? +d.info.total : yA + yB, yN = Math.max(0, yT - yA - yB);
    var tp = (d.totals && d.totals.pts) || { A: 0, B: 0 }, keys = d.catKeys || [], rules = d.rules || [], ov = (d.overall && d.overall.rows) || {};
    var isCur = sel === d.current, mm = +sel.slice(5), pmm = pm ? +pm.m.slice(5) : null;
    function dBadge(now, prev) {
      if (prev == null) return E("span", "stbd z", "지난달 없음");
      var df = now - prev, pc = prev ? Math.round(df / prev * 100) : 0;
      return E("span", "stbd " + (df > 0 ? "up" : df < 0 ? "dn" : "z"), df === 0 ? "지난달과 같음" : (df > 0 ? "+" : "") + df + "대 · " + (df > 0 ? "+" : "") + pc + "%");
    }
    function bars(key, cls) {
      var w = E("div", "stbr"), mx = 1; M.forEach(function (m) { mx = Math.max(mx, key(m)); });
      M.forEach(function (m) { var b = E("i", (m.m === sel ? "on " : "") + cls); b.style.height = Math.max(6, key(m) / mx * 100) + "%"; b.title = ML(m.m) + " " + key(m) + "대"; w.appendChild(b); }); return w;
    }
    function head(t, sub) { var h = E("div", "sth"); h.appendChild(E("b", null, t)); h.appendChild(E("span", null, sub)); return h; }
    function big(n, sub) { var b = E("div", "stbig"); b.appendChild(num(n)); b.appendChild(E("small", null, "대")); b.appendChild(E("span", null, sub)); return b; }
    function monthLine(now, prev) { var l = E("div", "stml"); var a = E("span"); a.appendChild(D.createTextNode(mm + "월 ")); var nb0 = num(now); a.appendChild(nb0); a.appendChild(E("b", null, "대")); l.appendChild(a); l.appendChild(dBadge(now, prev)); if (pm) l.appendChild(E("span", "mut", pmm + "월 " + (prev == null ? "-" : prev + "대") + (isCur ? " (달 전체)" : ""))); return l; }
    var w = E("div", "stcards");
    // 제조1팀
    var c0 = E("div", "pcpane stc t"); c0.appendChild(head("제조1팀 총 출하", (d.past ? d.year + "년 출하 · 12월 31일까지" : "올해 출하 · 오늘까지")));
    c0.appendChild(big(yT, (d.past ? d.year + "년 출하" : "올해 출하"))); var n0 = (cm.aCnt || 0) + (cm.bCnt || 0), p0 = pm ? (pm.aCnt || 0) + (pm.bCnt || 0) : null; c0.appendChild(monthLine(n0, p0));
    c0.appendChild(bars(function (m) { return (m.aCnt || 0) + (m.bCnt || 0); }, "t"));
    var tl = E("div", "stlg"); [["a", "A팀 " + yA], ["b", "B팀 " + yB]].concat(yN ? [["n", "담당자 없음 " + yN]] : []).forEach(function (x) { var sp = E("span"); sp.appendChild(E("i", x[0])); sp.appendChild(D.createTextNode(x[1])); tl.appendChild(sp); }); c0.appendChild(tl);
    var sc = E("div", "stsc"), dfp = Math.round(((tp.B || 0) - (tp.A || 0)) * 10) / 10;
    var sh = E("div", "sth2"); sh.appendChild(E("span", null, (d.past ? d.year + "년 장비 점수" : "올해 장비 점수"))); sh.appendChild(E("em", dfp ? "g" : "", dfp === 0 ? "동점" : (dfp > 0 ? "B팀 " : "A팀 ") + Math.abs(dfp).toFixed(1) + "점 앞섬")); sc.appendChild(sh);
    var sr = E("div", "stab"); [["A", "A팀", tp.A], ["B", "B팀", tp.B]].forEach(function (x) { var c = E("div", "stt " + x[0].toLowerCase() + ((x[0] === "B" ? dfp > 0 : dfp < 0) ? " win" : "")); c.appendChild(E("span", null, x[1])); var v = E("b"); v.appendChild(num(Math.round((+x[2] || 0) * 10) / 10, null, 1)); v.appendChild(E("small", null, "점")); c.appendChild(v); sr.appendChild(c); }); sc.appendChild(sr); c0.appendChild(sc);
    w.appendChild(c0);
    // A팀 · B팀
    [["A", "a", yA], ["B", "b", yB]].forEach(function (T) {
      var k = T[0], c = E("div", "pcpane stc " + T[1]), cntK = k === "A" ? "aCnt" : "bCnt";
      c.appendChild(head(k + "팀 출하", "제조1팀의 " + (yT ? Math.round(T[2] / yT * 100) : 0) + "%"));
      c.appendChild(big(T[2], (d.past ? d.year + "년 출하" : "올해 출하"))); c.appendChild(monthLine(cm[cntK] || 0, pm ? pm[cntK] || 0 : null));
      c.appendChild(bars(function (m) { return m[cntK] || 0; }, T[1]));
      var ps = E("div", "stsc"), h2 = E("div", "sth2"); h2.appendChild(E("span", null, (d.past ? d.year + "년 장비 점수" : "올해 장비 점수"))); var pv = E("b", "stpv"); pv.appendChild(num(Math.round((+tp[k] || 0) * 10) / 10, null, 1)); pv.appendChild(E("small", null, "점")); h2.appendChild(pv);
      var o = Math.round(((tp[k] || 0) - (tp[k === "A" ? "B" : "A"] || 0)) * 10) / 10; if (o > 0) h2.appendChild(E("em", "g", Math.abs(o).toFixed(1) + "점 앞섬")); ps.appendChild(h2);
      var cg = E("div", "stcg"), row = ov[k] || {};
      keys.forEach(function (h, i) { var pts = +row[h] || 0, rp = rules[i] && rules[i].pts ? +rules[i].pts : 0, cnt = rp ? Math.round(pts / rp) : null; var x = E("div", "stk" + (pts ? "" : " z")); x.appendChild(E("span", null, String(h).replace(/\s*,\s*/, "·"))); x.title = h; x.appendChild(num(Math.round(pts * 10) / 10, null, 1)); x.appendChild(E("small", null, cnt == null ? "" : cnt + "대")); cg.appendChild(x); });
      ps.appendChild(cg);
      if (rules.length) ps.appendChild(E("div", "strl", rules.map(function (r) { return r.label + " " + r.pts + "점"; }).join(" · ")));
      c.appendChild(ps); w.appendChild(c);
    });
    return w;
  }
  /* ── 🧪 2027-01-01 장비통계 'FT(FinalTest)': B팀 사람별(입사 순) 그해 출하 장비 대수 · 환산 점수 (Backlog 제조1팀 담당자 이름 기준 · 목록과 같은 데이터)
   *  환산: SET 1 · EFEM,PRO 0.5 · ROBOT(단품) 0.4 · 못 가른 장비는 장비통계와 같이 1 (검토필요 수동 점수가 있으면 그 점수) · 2027년부터 TRACK 제외
   *  한 장비에 두 사람이 적혀 있으면 두 사람 모두 1대로 셈 (팀 합계는 장비마다 한 번) · 줄을 누르면 그 사람 장비가 펼쳐짐 */
  var STF = { open: "" };
  function stFtCalc(rows, y) {
    rows = (rows || []).filter(function (r) { return !(+y >= 2027 && r[3] === "TRACK"); });
    var P = SEN.map(function (n, i) { return { n: n, i: i, L: [], pts: 0, cat: { SET: 0, "EFEM,PRO": 0, ROBOT: 0, "기타": 0 }, mon: {}, monP: {} }; }), seen = {}, tot = { n: 0, pts: 0, mon: {}, monP: {} };
    rows.forEach(function (r) {
      var who = stLsWho(r).map(function (x) { return String(x).replace(/\s*(팀장|프로|님)$/, "").trim(); });
      P.forEach(function (p) {
        if (who.indexOf(p.n) < 0) return;
        p.L.push(r); p.pts += +r[4] || 0; var ck = p.cat[r[3]] != null ? r[3] : "기타"; p.cat[ck] += 1; var mo = +r[0].slice(5, 7); p.mon[mo] = (p.mon[mo] || 0) + 1; p.monP[mo] = (p.monP[mo] || 0) + (+r[4] || 0);
        if (!seen[r[1] + "|" + r[0]]) { seen[r[1] + "|" + r[0]] = 1; tot.n++; tot.pts += +r[4] || 0; tot.mon[mo] = (tot.mon[mo] || 0) + 1; tot.monP[mo] = (tot.monP[mo] || 0) + (+r[4] || 0); }
      });
    });
    P.forEach(function (p) { p.pts = Math.round(p.pts * 10) / 10; p.L.sort(function (a, b) { return a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0; }); });
    P.sort(function (a, b) { return b.L.length - a.L.length || b.pts - a.pts || a.i - b.i; });   // 출하 많은 순 (같으면 점수 · 입사 순)
    var rk = 0, prev = null; P.forEach(function (p, i) { var key = p.L.length + "|" + p.pts; if (key !== prev) { rk = i + 1; prev = key; } p.rk = p.L.length ? rk : 0; });
    tot.pts = Math.round(tot.pts * 10) / 10;
    var T0 = todayY(), M = String(y) === T0.slice(0, 4) ? +T0.slice(5, 7) : 12;   // 올해는 이번 달까지 · 지난해는 12월까지
    return { P: P, tot: tot, M: M };
  }
  function stFtPc(d, box, yb0, anim) {
    var y = stLsYear(d), L = stLsGet(y);
    if (!L || stLsOld(y, L)) stLsLoad(y);
    var g = E("div", "pgw stfw"), xb = E("button", "ibtn", "엑셀"); xb.type = "button";
    g.appendChild(pgHead("장비통계", "FT(FinalTest) · " + (d.past ? d.year + "년" : "올해") + " 출하 장비를 제조1팀 담당자 이름으로 셉니다", pgRight(xb, stVSeg())));
    if (yb0) g.appendChild(yb0);
    box.innerHTML = ""; box.appendChild(g);
    if (!L) { g.appendChild(E("div", "pcempty", ST.lerr ? "목록을 받지 못했습니다 · " + ST.lerr : "출하 장비를 받는 중입니다")); xb.disabled = true; stFtIns(pgPanel(5), null, y); pgShow(); return; }
    var C = stFtCalc(L.rows, y), mx = 1; C.P.forEach(function (p) { mx = Math.max(mx, p.L.length); });
    var p1 = E("div", "pcpane stft"), ph = E("div", "pcph"); ph.appendChild(E("h2", null, "사람별 FT 실적")); ph.appendChild(E("span", "c", "출하 대수 많은 순 · 같으면 환산 점수 · 줄을 누르면 장비가 나옵니다")); p1.appendChild(ph);
    var t = tb0([["순위", "nm", "48px"], ["이름", "", "110px"], ["출하 대수", "nm", "96px"], ["환산 점수", "nm", "96px"], ["1인 평균 대비", "nm", "104px"], ["팀 비중", "nm", "80px"], ["SET", "nm", "70px"], ["EFEM,PRO", "nm", "86px"], ["ROBOT", "nm", "76px"], ["", "", ""]]);
    var avg = C.tot.pts / SEN.length;   // B팀 1인 평균 환산 점수 (팀 합계 ÷ 8명)
    C.P.forEach(function (p, i) {
      var on = STF.open === p.n, tr = E("tr", "r stfr" + (on ? " on" : "") + (p.L.length ? "" : " z")); tr.tabIndex = 0;
      var rc = td(tr, "", "nm"); rc.textContent = ""; rc.appendChild(E("b", "stfrk r" + (p.rk ? Math.min(p.rk, 4) : 4), p.rk ? String(p.rk) : "-")); td(tr, typeof pnm === "function" ? pnm(p.n) : p.n, "stfn");
      var cN = td(tr, "", "nm"); cN.textContent = ""; cN.appendChild(E("b", p.rk === 1 ? "stftopn" : null, String(p.L.length))); cN.appendChild(E("small", null, "대"));
      var cP = td(tr, "", "nm"); cP.textContent = ""; cP.appendChild(E("b", "stfp", p.pts.toFixed(1))); cP.appendChild(E("small", null, "점"));
      var xv = avg ? p.pts / avg : 0, cX = td(tr, "", "nm"); cX.textContent = ""; if (xv) { cX.appendChild(E("b", "stfx" + (xv >= 1 ? " up" : ""), xv.toFixed(1))); cX.appendChild(E("small", null, "배")); } else cX.appendChild(E("span", "mut", "-"));
      var cS = td(tr, "", "nm"); cS.textContent = ""; if (p.L.length && C.tot.n) { cS.appendChild(E("b", "stfx" + (p.rk === 1 ? " up" : ""), String(Math.round(p.L.length / C.tot.n * 100)))); cS.appendChild(E("small", null, "%")); } else cS.appendChild(E("span", "mut", "-"));
      ["SET", "EFEM,PRO", "ROBOT"].forEach(function (k) { td(tr, p.cat[k] ? String(p.cat[k]) : "-", "nm" + (p.cat[k] ? "" : " mut")); });
      var bc = td(tr, "", "stfb"); bc.textContent = ""; var bi = E("i"); bi.style.width = (p.L.length / mx * 100).toFixed(1) + "%"; bc.appendChild(bi);
      var tog = function () { STF.open = on ? "" : p.n; stFtPc(d, box, yb0, false); };
      tr.onclick = tog; tr.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tog(); } };
      t[1].appendChild(tr);
      if (on) {
        var dr = E("tr", "stfd"), dc = E("td"); dc.colSpan = 10;
        if (!p.L.length) dc.appendChild(E("div", "stfe", y + "년에 담당으로 적힌 출하 장비가 없습니다"));
        else {
          var it = E("table", "stfi"), ih = E("tr"); ["출하일", "PROJECT NO.", "TYPE", "구분", "점수", "개발/양산", "사업장"].forEach(function (h) { ih.appendChild(E("th", null, h)); }); it.appendChild(ih);
          p.L.forEach(function (r) { var ir = E("tr"); [(+r[0].slice(5, 7)) + "/" + (+r[0].slice(8)), r[1], r[2] || "-", r[3], (+r[4]).toFixed(1), r[12] || "-", r[8] || "-"].forEach(function (v, j) { ir.appendChild(E("td", j === 1 ? "pn" : j === 5 ? (v === "개발" ? "stfdv" : "mut") : j === 3 ? "stlk stlk-" + ({ "SET": "s", "EFEM,PRO": "e", "ROBOT": "r" }[r[3]] || "x") : null, String(v))); }); it.appendChild(ir); });
          dc.appendChild(it);
        }
        dr.appendChild(dc); t[1].appendChild(dr);
      }
    });
    var sr = E("tr", "stfs"); td(sr, "", "nm"); td(sr, "B팀 합계", "stfn"); var sN = td(sr, "", "nm"); sN.textContent = ""; sN.appendChild(E("b", null, String(C.tot.n))); sN.appendChild(E("small", null, "대"));
    var sP = td(sr, "", "nm"); sP.textContent = ""; sP.appendChild(E("b", null, C.tot.pts.toFixed(1))); sP.appendChild(E("small", null, "점"));
    var sX = td(sr, "", "nm"); sX.textContent = ""; sX.appendChild(E("b", null, avg ? avg.toFixed(1) : "-")); sX.appendChild(E("small", null, "점 = 1.0배"));
    var sS = td(sr, "", "nm"); sS.textContent = ""; sS.appendChild(E("b", null, C.tot.n ? "100" : "-")); if (C.tot.n) sS.appendChild(E("small", null, "%"));
    ["SET", "EFEM,PRO", "ROBOT"].forEach(function () { td(sr, "", "nm"); }); td(sr, "장비마다 한 번 · 두 사람이 적힌 장비는 각자 1대로 셉니다", "stfsn"); t[1].appendChild(sr);
    var tw = E("div", "xrs"); tw.appendChild(t[0]); p1.appendChild(tw);
    p1.appendChild(E("div", "xnote", "환산 점수: SET 1점 · EFEM,PRO 0.5점 · ROBOT(단품) 0.4점 · 1인 평균 대비 = 내 환산 점수가 B팀 1인 평균(환산 점수 합계 ÷ " + SEN.length + "명)의 몇 배인지 · 1.0배면 평균 한 사람만큼, 2.0배면 평균 두 사람만큼 했다는 뜻입니다 · 팀 비중 = 내 출하 대수 ÷ B팀 출하 대수 (두 사람이 적힌 장비는 각자 세서 합이 100%를 넘을 수 있습니다)" + (+y >= 2027 ? " · 2027년부터 TRACK은 세지 않습니다" : "") + " · " + (L.at ? L.at + " 기준" : "")));
    g.appendChild(p1);
    g.appendChild(stFtMon(C, y));
    xb.onclick = function () { xb.disabled = true; xb.textContent = "만드는 중"; stFtXlsx(C, y, L).then(function () { xb.disabled = false; xb.textContent = "엑셀"; }, function (e) { xb.disabled = false; xb.textContent = "엑셀"; try { toast("엑셀을 만들지 못했습니다 · " + (e && e.message || e)); } catch (e2) {} }); };
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    stFtIns(pgPanel(5), C, y); pgShow();
  }
  /* 월별 FT 실적: 위 = 요약 숫자 한 줄 (팀 월 평균 · 1인 월 평균 · 가장 많은 달 · 1위) · 아래 = 사람 × 달 표 (그 달 1위 굵게) + 합계 · 월 평균 대수 · 월 평균 점수 · 팀 안 비중 */
  function stFtMon(C, y) {
    var M = C.M, ms = []; for (var m = 1; m <= 12; m++) ms.push(m);   // 1~12월 항상 (올해 남은 달은 빈 칸으로)
    var pn = E("div", "pcpane stft stfm"), ph = E("div", "pcph"); ph.appendChild(E("h2", null, "월별 FT 실적")); ph.appendChild(E("span", "c", y + "년 1월 ~ 12월" + (M < 12 ? " · 지금 " + M + "월까지" : "") + " · 월 평균은 " + (String(y) === todayY().slice(0, 4) ? "지난 달까지 끝난 달로 (이번 달은 아직 진행 중)" : "12달로") + " 나눕니다")); pn.appendChild(ph);
    var done = String(y) === todayY().slice(0, 4) ? Math.max(0, M - 1) : 12, div = done || 1;
    var bestM = 0, bestN = 0; ms.forEach(function (m) { if ((C.tot.mon[m] || 0) > bestN) { bestN = C.tot.mon[m]; bestM = m; } });
    var act = C.P.filter(function (p) { return p.L.length; }).length, top = C.P[0];
    var doneN = 0, doneP = 0; ms.forEach(function (m) { if (m <= done) { doneN += C.tot.mon[m] || 0; doneP += C.tot.monP[m] || 0; } });
    var kp = E("div", "stfk");
    [["팀 월 평균", done ? (doneN / div).toFixed(1) : "-", done ? "대 · " + (doneP / div).toFixed(1) + "점" : "끝난 달이 아직 없습니다"],
     ["1인 월 평균", done ? (doneN / div / SEN.length).toFixed(1) : "-", done ? "대 · 8명 기준" : ""],
     ["가장 많은 달", bestN ? bestM + "월" : "-", bestN ? bestN + "대" : "출하 없음"],
     ["1위", top && top.L.length ? (typeof pnm === "function" ? pnm(top.n) : top.n) : "-", top && top.L.length ? top.L.length + "대 · " + top.pts.toFixed(1) + "점" : ""],
     ["참여 인원", act, "/ " + SEN.length + "명 · 출하 장비가 있는 사람"]].forEach(function (x) { var c = E("div", "k"); c.appendChild(E("span", null, x[0])); c.appendChild(E("b", null, String(x[1]))); c.appendChild(E("small", null, x[2])); kp.appendChild(c); });
    pn.appendChild(kp);
    var cols = [["순위", "nm", "48px"], ["이름", "", "100px"]]; ms.forEach(function (m) { cols.push([m + "월", "nm", ""]); }); cols.push(["출하 대수", "nm", "72px"], ["월 평균 대수", "nm", "86px"], ["월 평균 점수", "nm", "86px"], ["비중", "nm", "62px"]);
    var t = tb0(cols), mmx = {}; ms.forEach(function (m) { mmx[m] = 0; C.P.forEach(function (p) { mmx[m] = Math.max(mmx[m], p.mon[m] || 0); }); });
    C.P.forEach(function (p) {
      var tr = E("tr", "r" + (p.L.length ? "" : " z")); td(tr, p.rk ? String(p.rk) : "-", "nm mut"); td(tr, typeof pnm === "function" ? pnm(p.n) : p.n, "stfn");
      ms.forEach(function (m) { if (m > M) { td(tr, "", "nm stffu").textContent = ""; return; } var v = p.mon[m] || 0; td(tr, v ? String(v) : "-", "nm" + (v && v === mmx[m] ? " stfmx" : "") + (v ? "" : " mut") + (m === M && String(y) === todayY().slice(0, 4) ? " stfnow" : ""), v ? v + "대 · " + (Math.round((p.monP[m] || 0) * 10) / 10).toFixed(1) + "점" : ""); });
      var dn = 0, dp = 0; ms.forEach(function (m) { if (m <= done) { dn += p.mon[m] || 0; dp += p.monP[m] || 0; } });
      td(tr, String(p.L.length), "nm stft2" + (p.rk === 1 ? " stftop" : "")); td(tr, done ? (dn / div).toFixed(1) : "-", "nm"); td(tr, done ? (dp / div).toFixed(1) : "-", "nm");
      td(tr, C.tot.n ? Math.round(p.L.length / C.tot.n * 100) + "%" : "-", "nm mut");
      t[1].appendChild(tr);
    });
    var sr = E("tr", "stfs"); td(sr, "", "nm"); td(sr, "B팀", "stfn"); ms.forEach(function (m) { var c0 = td(sr, m > M ? "" : C.tot.mon[m] ? String(C.tot.mon[m]) : "-", "nm" + (m > M ? " stffu" : "")); if (m > M) c0.textContent = ""; }); td(sr, String(C.tot.n), "nm"); td(sr, done ? (doneN / div).toFixed(1) : "-", "nm"); td(sr, done ? (doneP / div).toFixed(1) : "-", "nm"); td(sr, "", "nm"); t[1].appendChild(sr);
    var tw = E("div", "xrs"); tw.appendChild(t[0]); pn.appendChild(tw);
    pn.appendChild(E("div", "xnote", "월 평균 대수 = 출하 장비 대수의 한 달 평균 · 굵은 숫자 = 그 달 1위 · 칸에 마우스를 올리면 그 달 환산 점수 · 비중 = 사람 대수 ÷ B팀 출하 대수 (두 사람이 적힌 장비가 있으면 합이 100%를 넘을 수 있습니다)"));
    return pn;
  }
  function stFtIns(p, C, y) {
    p.innerHTML = ""; if (!C) { p.appendChild(E("div", "inote ipad", ST.lerr ? "목록을 받지 못했습니다" : "불러오는 중입니다")); return; }
    var s1 = iSec("FT · " + y + "년", "B팀"); s1.appendChild(iRow("출하", C.tot.n, "", "대")); s1.appendChild(iRow("환산 점수", C.tot.pts.toFixed(1), "", "점")); s1.appendChild(iRow("1인 평균", (C.tot.pts / SEN.length).toFixed(1), "", "점")); p.appendChild(s1);
    var R = C.P.slice().sort(function (a, b) { return b.pts - a.pts || b.L.length - a.L.length; }), mx = 0.1; R.forEach(function (x) { mx = Math.max(mx, x.pts); });
    var s2 = iSec("환산 점수 순", ""); R.forEach(function (x) { var b = E("button", "stlb" + (STF.open === x.n ? " on" : "")); b.type = "button"; b.appendChild(E("span", null, typeof pnm === "function" ? pnm(x.n) : x.n)); var bar = E("i"); bar.style.width = Math.max(4, x.pts / mx * 100) + "%"; b.appendChild(bar); b.appendChild(E("b", null, x.pts.toFixed(1) + "점")); b.onclick = function () { STF.open = STF.open === x.n ? "" : x.n; statsPc(stView()); }; s2.appendChild(b); }); p.appendChild(s2);
    p.appendChild(E("div", "inote ifoot", "Backlog '제조1팀 담당자'에 이름이 적힌 출하 장비 · 출하일 " + y + "년 1월 1일 ~ " + (y === todayY().slice(0, 4) ? "오늘" : "12월 31일")));
  }
  function stFtXlsx(C, y, L) {
    var lib = window.ExcelJS ? Promise.resolve() : new Promise(function (res, rej) { var sc = D.createElement("script"); sc.src = "lib/exceljs.min.js?v=" + encodeURIComponent(window.PCX_V || ""); sc.onload = function () { window.ExcelJS ? res() : rej(new Error("도구를 불러오지 못했습니다")); }; sc.onerror = function () { rej(new Error("도구를 불러오지 못했습니다")); }; D.head.appendChild(sc); });
    return lib.then(function () {
      var wb = new window.ExcelJS.Workbook(); wb.creator = "제조1-B"; wb.created = new Date();
      var F = "맑은 고딕", NAVY = "FF0B2A5B", LINE = "FFDDE2EC", SOFT = "FFF3F5FA";
      var bd = { top: { style: "thin", color: { argb: LINE } }, bottom: { style: "thin", color: { argb: LINE } }, left: { style: "thin", color: { argb: LINE } }, right: { style: "thin", color: { argb: LINE } } };
      function sheet(name, title, sub, head, rows, widths, sumRow) {
        var ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 4, showGridLines: false }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
        var last = String.fromCharCode(64 + head.length);
        ws.mergeCells("A1:" + last + "1"); var c1 = ws.getCell("A1"); c1.value = title; c1.font = { name: F, size: 15, bold: true, color: { argb: NAVY } }; ws.getRow(1).height = 28;
        ws.mergeCells("A2:" + last + "2"); var c2 = ws.getCell("A2"); c2.value = sub; c2.font = { name: F, size: 9.5, color: { argb: "FF5B6478" } };
        var hr = ws.getRow(4); hr.values = head; hr.height = 22; hr.eachCell(function (c) { c.font = { name: F, size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = bd; });
        rows.forEach(function (rw, i) { var row = ws.getRow(5 + i); row.height = 19; rw.forEach(function (v, k) { var c = row.getCell(k + 1); c.value = v; c.font = { name: F, size: 10, bold: !!(sumRow && i === rows.length - 1), color: { argb: "FF141A2E" } }; c.alignment = { vertical: "middle", horizontal: "center" }; c.border = bd; if (sumRow && i === rows.length - 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SOFT } }; }); });
        widths.forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
        return ws;
      }
      var sub = (L.at || "") + " 기준 · 출하일 " + y + "년 · Backlog 제조1팀 담당자 이름 기준 · 환산 SET 1 · EFEM,PRO 0.5 · ROBOT(단품) 0.4" + (+y >= 2027 ? " · TRACK 제외" : "");
      var r1 = C.P.map(function (p, i) { return [p.rk || "-", p.n, p.L.length, p.pts, C.tot.pts ? Math.round(p.pts / (C.tot.pts / SEN.length) * 10) / 10 : 0, C.tot.n ? Math.round(p.L.length / C.tot.n * 1000) / 10 : 0, p.cat.SET, p.cat["EFEM,PRO"], p.cat.ROBOT]; }); r1.push(["", "B팀 합계 (장비마다 한 번)", C.tot.n, C.tot.pts, "1인 평균 " + (Math.round(C.tot.pts / SEN.length * 10) / 10) + "점", 100, "", "", ""]);
      var w1 = sheet("FT 사람별", y + "년 FT(FinalTest) 사람별 실적", sub, ["순위", "이름", "출하 대수", "환산 점수", "1인 평균 대비(배)", "팀 비중(%)", "SET", "EFEM,PRO", "ROBOT"], r1, [6, 14, 11, 11, 16, 11, 9, 11, 9], true);
      for (var i = 0; i < r1.length; i++) w1.getRow(5 + i).getCell(4).numFmt = "0.0";
      var hm = ["순위", "이름"], ms2 = []; for (var mm = 1; mm <= C.M; mm++) { ms2.push(mm); hm.push(mm + "월"); } hm.push("출하 대수");
      var r3 = C.P.map(function (p) { return [p.rk || "-", p.n].concat(ms2.map(function (m) { return p.mon[m] || 0; })).concat([p.L.length]); }); r3.push(["", "B팀"].concat(ms2.map(function (m) { return C.tot.mon[m] || 0; })).concat([C.tot.n]));
      sheet("FT 월별", y + "년 FT(FinalTest) 월별 대수", sub, hm, r3, [6, 12].concat(ms2.map(function () { return 7; })).concat([8]), true);
      var r2 = []; C.P.forEach(function (p) { p.L.forEach(function (r) { r2.push([p.n, r[0], r[1], r[2], r[3], +r[4], r[12] || "", r[8] || ""]); }); });
      var w2 = sheet("FT 장비", y + "년 FT(FinalTest) 사람별 장비", sub, ["이름", "출하일", "PROJECT NO.", "TYPE", "구분", "점수", "개발/양산", "사업장"], r2, [12, 12, 22, 26, 11, 8, 11, 9], false);
      for (var j = 0; j < r2.length; j++) w2.getRow(5 + j).getCell(6).numFmt = "0.0";
      return wb.xlsx.writeBuffer().then(function (buf) { var a = D.createElement("a"); a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); a.download = y + "년_FT_사람별_실적.xlsx"; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); });
    });
  }
  /* ── 📋 2026-12-28 장비통계 '목록': 가운데 = 필터 + 출하 장비 표 (머리글을 누르면 정렬) · 오른쪽 = 고른 조건 요약 (월 · 팀 · 구분 · 담당) · 엑셀 ── */
  function stVSeg() { if ((ST.v || "g") === "g") stLsPre();
    return stVSeg0(); }
  function stVSeg0() { return pgSeg([["g", "그래프"], ["l", "목록"], ["f", "FT(FinalTest)"]], ST.v || "g", function (k) { if ((ST.v || "g") === k) return; ST.v = k; SP2.anim = true; statsPc(stView()); }); }
  // 2026-12-28 손성민 요청 순서: NO · 출하일 · 사업장 · 개발/양산 · PROJECT NO. · TYPE · 팀 · 구분 · 점수 · Frame/판금 업체 · Panel 업체 · 가공업체
  var STLC = [["출하일", 0, "nm", "78px", "최근 출하일 순"], ["사업장", 8, "", "76px", "사업장 순"], ["개발/양산", 12, "", "72px", "개발/양산 순"], ["PROJECT NO.", 1, "pn", "", "장비명 순"], ["TYPE", 2, "", "13%", "TYPE 순"], ["팀", 5, "", "56px", "팀 순"], ["구분", 3, "", "84px", "구분 순"], ["점수", 4, "nm", "64px", "점수 높은 순"], ["Frame/판금 업체", 14, "", "96px", "Frame/판금 업체 순"], ["Panel 업체", 15, "", "82px", "Panel 업체 순"], ["가공업체", 9, "", "10%", "가공업체 순"]];   // 긴 머리글은 두 줄로 (Frame/판금 · 업체)
  // 열마다 거를 값: 출하일은 월로 묶음 (엑셀 날짜 필터처럼) · 담당은 이름마다 · 빈칸은 '(비어 있음)'
  var STL_EMPTY = "(비어 있음)";
  function stColVals(r, k) {
    if (k === 0) return [r[0].slice(5, 7)];
    if (k === 4) return [(+r[4]).toFixed(1)];
    if (k === 5) return [stLsTeam(r)];
    if (k === 6) { var w = stLsWho(r); return w.length ? w : [STL_EMPTY]; }
    if (k === 9) return [r[9] ? r[9] + (r[10] ? " / " + r[10] : "") : STL_EMPTY];
    var v = String(r[k] == null ? "" : r[k]).trim(); return [v || STL_EMPTY];
  }
  function stColLbl(k, v) { return k === 0 ? +v + "월" : v; }
  function stColOk(r, k, set) { var vs = stColVals(r, k); for (var i = 0; i < vs.length; i++) if (set[vs[i]]) return true; return false; }
  function stColApply(rows, skip) { var C = ST.lc || {}; return rows.filter(function (r) { for (var k in C) { if (+k === skip) continue; if (!stColOk(r, +k, C[k])) return false; } return true; }); }
  function stColN() { return Object.keys(ST.lc || {}).length; }
  function stColTxt() { var C = ST.lc || {}, o = []; STLC.forEach(function (c) { var s = C[c[1]]; if (!s) return; var v = Object.keys(s); o.push(c[0] + " " + (v.length > 2 ? v.slice(0, 2).map(function (x) { return stColLbl(c[1], x); }).join(", ") + " 외 " + (v.length - 2) : v.map(function (x) { return stColLbl(c[1], x); }).join(", "))); }); return o; }
  var STL_FUN = '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M1.5 2h9l-3.4 4.1v3.4L4.9 8.4V6.1z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  function stListPc(d, box, yb0, anim) {
    var y = stLsYear(d), L = stLsGet(y);
    if (!L || stLsOld(y, L)) stLsLoad(y);
    var g = E("div", "pgw stlw"), xb = E("button", "ibtn", "엑셀"); xb.type = "button";
    g.appendChild(pgHead("장비통계", (d.past ? d.year + "년" : "올해") + " 출하한 장비 · 그래프와 같은 기준", pgRight(xb, stVSeg())));
    if (yb0) { try { var hh = g.querySelector(".pgh"), sg0 = hh && hh.lastElementChild; if (hh) { var rw = E("div", "styrw"); rw.appendChild(yb0); if (sg0 && sg0 !== hh.firstElementChild) { hh.removeChild(sg0); rw.appendChild(sg0); } hh.appendChild(rw); } } catch (eY) { box.appendChild(yb0); } }
    if (!L) {
      xb.disabled = true;
      if (ST.lerr) g.appendChild(E("div", "warn", "목록을 받지 못했습니다 · " + ST.lerr));
      else { var sk = pane("stlp", "출하 장비", "받는 중입니다"), sw = E("div", "stlsk"); for (var i0 = 0; i0 < 12; i0++) sw.appendChild(E("i")); sk.appendChild(sw); g.appendChild(sk); }
      box.appendChild(g); stLsIns(pgPanel(5), null, null); pgShow(); return;
    }
    if (!ST.lf) ST.lf = {}; if (!ST.lc) ST.lc = {}; var f = ST.lf, all = L.rows || [];
    // 도구 줄: 찾기 · 긴급만 · (필터 상태 · 지우기)
    var fb = E("div", "stlf2"), qi = E("input", "stlq"); qi.type = "search"; qi.placeholder = "장비 · TYPE · 담당 · 업체 찾기"; qi.value = f.q || ""; fb.appendChild(qi);
    var ub = E("button", "stlu" + (f.urg ? " on" : ""), "긴급만"); ub.type = "button"; fb.appendChild(ub);
    var bt = E("span", "stlbt"), rb = E("button", "stlx", "필터 모두 지우기"); rb.type = "button"; fb.appendChild(bt); fb.appendChild(rb);
    g.appendChild(fb);
    var p1 = pane("stlp", "출하 장비", ""), tw = E("div", "xrs stlt"); p1.appendChild(tw);
    g.appendChild(p1); box.appendChild(g);
    var tq = 0; qi.oninput = function () { clearTimeout(tq); tq = setTimeout(function () { f.q = qi.value.trim(); draw(); }, 160); };
    ub.onclick = function () { f.urg = f.urg ? 0 : 1; ub.className = "stlu" + (f.urg ? " on" : ""); draw(); };
    rb.onclick = function () { ST.lf = {}; ST.lc = {}; statsPc(stView()); };
    xb.onclick = function () { var rows = stColApply(stLsFilter(all, { q: f.q, urg: f.urg })); xb.disabled = true; xb.textContent = "만드는 중"; stLsXlsx(rows, y, f, L).then(function () { xb.disabled = false; xb.textContent = "엑셀"; }, function (e) { xb.disabled = false; xb.textContent = "엑셀"; try { toast("엑셀을 만들지 못했습니다 · " + errText(e)); } catch (eT) {} }); };
    function draw() {
      var base = stLsFilter(all, { q: f.q, urg: f.urg }), rows = stColApply(base), s = stLsSum(rows), n = stColN() + (f.q ? 1 : 0) + (f.urg ? 1 : 0);
      var sk0 = ST.ls || { k: 0, d: -1 }, sc0 = STLC.filter(function (c) { return c[1] === sk0.k; })[0];
      rb.style.display = n ? "" : "none";
      bt.textContent = (n ? "필터 " + n + "개 · " : "") + "정렬: " + (sc0 ? sc0[0] + (sk0.k === 0 || sk0.k === 4 ? (sk0.d < 0 ? " 큰 순" : " 작은 순") : (sk0.d > 0 ? " 가나다순" : " 역순")) : "출하일") + " · 머리글 필터 버튼으로 거르고 정렬합니다";
      var ph = p1.querySelector(".pcph"); if (ph) { var c = ph.querySelector(".c"); if (!c) { c = E("span", "c"); ph.insertBefore(c, ph.children[1] || null); } c.textContent = s.n + "대 · 점수 " + s.p.toFixed(1) + " · B팀 " + s.B + " · A팀 " + s.A + (s.N ? " · 담당 미지정 " + s.N : ""); }
      tw.innerHTML = "";
      var sk = ST.ls || { k: 0, d: -1 }, C = ST.lc;
      var t = tb0([["No.", "nm", "40px"]].concat(STLC.map(function (c) { return ["", c[2] + (C[c[1]] ? " fon" : "") + (sk.k === c[1] ? " son" : ""), c[3]]; })));
      [].slice.call(t[0].querySelectorAll("th")).forEach(function (h, i) {
        if (!i) return; var c = STLC[i - 1], w = E("div", "stth"), b = E("button", "stfb" + (C[c[1]] ? " on" : "")); b.type = "button"; b.title = c[0] + " 필터 · 정렬"; b.innerHTML = STL_FUN;
        w.appendChild(E("span", null, c[0].replace("/", "/\u200b"))); w.appendChild(b); h.textContent = ""; h.appendChild(w);
        h.onclick = function (e) { e.stopPropagation(); stFiltPop(h, c, base, draw); };
      });
      if (!rows.length) { tw.appendChild(t[0]); tw.appendChild(E("div", "pcempty", "조건에 맞는 장비가 없습니다")); stLsIns(pgPanel(5), [], L); return; }
      var lm = "";
      rows.forEach(function (r, i) {
        if (sk.k === 0 && r[0].slice(0, 7) !== lm) { lm = r[0].slice(0, 7); var mr = E("tr", "stlm"), mc = E("td", null, +lm.slice(5) + "월 · " + rows.filter(function (x) { return x[0].slice(0, 7) === lm; }).length + "대"); mc.colSpan = STLC.length + 1; mr.appendChild(mc); t[1].appendChild(mr); }
        var tr = E("tr", "r"); td(tr, String(i + 1), "nm mut"); td(tr, (+r[0].slice(5, 7)) + "/" + (+r[0].slice(8)), "nm"); td(tr, r[8] || "-", r[8] ? "" : "mut"); td(tr, r[12] || "-", r[12] ? "" : "mut");
        var c1 = td(tr, "", "pn"), pw = E("div", "stpn"); c1.textContent = ""; pw.appendChild(E("b", null, r[1])); if (r[11]) pw.appendChild(E("em", "stlu1", "긴급")); c1.appendChild(pw);
        td(tr, r[2] || "-", "sty"); td(tr, r[5] ? r[5] + "팀" : "미지정", r[5] ? "stt" + r[5].toLowerCase() : "mut"); td(tr, r[3], "stlk stlk-" + ({ "SET": "s", "EFEM,PRO": "e", "ROBOT": "r", "TRACK": "t" }[r[3]] || "x")); td(tr, (+r[4]).toFixed(1), "nm");
        td(tr, r[14] || "-", r[14] ? "" : "mut"); td(tr, r[15] || "-", r[15] ? "" : "mut"); td(tr, r[9] ? r[9] + (r[10] ? " / " + r[10] : "") : "-", r[9] ? "" : "mut");
        tr.title = [r[1], r[2], r[3] + " " + (+r[4]).toFixed(1) + "점", stLsTeam(r) + (r[6] ? " " + r[6] : ""), r[7] ? "사내업체 " + r[7] : "", r[14] ? "Frame/판금 " + r[14] : "", r[15] ? "Panel " + r[15] : "", r[9] ? "가공 " + r[9] + (r[10] ? " · 하네스 " + r[10] : "") : "", r[13] ? "대체 프로젝트 " + r[13] : ""].filter(Boolean).join("\n");
        t[1].appendChild(tr);
      });
      tw.appendChild(t[0]);
      stLsIns(pgPanel(5), rows, L);
    }
    ST.lredraw = draw;
    draw();
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    pgShow();
  }
  // 엑셀식 머리글 필터 창: 정렬 두 가지 · 값 찾기 · (모두 선택) + 값 체크 (다른 열 필터를 건 뒤 남은 값과 대수) · 필터 지우기 · 취소 · 확인
  function stFiltPop(th, c, base, redraw) {
    var old = D.getElementById("stlfp"); if (old) { var same = old._k === c[1]; old._close(); if (same) return; }
    var k = c[1], C = ST.lc || (ST.lc = {}), src = stColApply(base, k), cnt = {}, ord = [];
    src.forEach(function (r) { stColVals(r, k).forEach(function (v) { if (!(v in cnt)) { cnt[v] = 0; ord.push(v); } cnt[v]++; }); });
    if (C[k]) Object.keys(C[k]).forEach(function (v) { if (!(v in cnt)) { cnt[v] = 0; ord.push(v); } });
    ord.sort(function (a, b) { if (a === STL_EMPTY) return 1; if (b === STL_EMPTY) return -1; if (k === 0 || k === 4) return +a - +b; return a.localeCompare(b, "ko", { numeric: true }); });
    var sel = {}; ord.forEach(function (v) { sel[v] = C[k] ? !!C[k][v] : true; });
    var pp = E("div"); pp.id = "stlfp"; pp._k = k; pp.setAttribute("role", "dialog");
    var s1 = E("button", "srt", k === 0 || k === 4 ? "큰 것부터 정렬" : "가나다순 정렬"), s2 = E("button", "srt", k === 0 || k === 4 ? "작은 것부터 정렬" : "역순 정렬"); s1.type = s2.type = "button";
    var cur0 = ST.ls || { k: 0, d: -1 }, dA = k === 0 || k === 4 ? -1 : 1;
    if (cur0.k === k) (cur0.d === dA ? s1 : s2).className = "srt on";
    s1.onclick = function () { ST.ls = { k: k, d: dA }; close(); redraw(); }; s2.onclick = function () { ST.ls = { k: k, d: -dA }; close(); redraw(); };
    pp.appendChild(s1); pp.appendChild(s2); pp.appendChild(E("div", "hr"));
    var qi = E("input", "fq"); qi.type = "search"; qi.placeholder = c[0] + " 찾기"; pp.appendChild(qi);
    var ls = E("div", "fl"); pp.appendChild(ls);
    var ft = E("div", "ft"), clr = E("button", "clr", "필터 지우기"), no = E("button", null, "취소"), ok = E("button", "ok", "확인"); clr.type = no.type = ok.type = "button";
    if (!C[k]) clr.disabled = true; ft.appendChild(clr); ft.appendChild(E("span", "sp")); ft.appendChild(no); ft.appendChild(ok); pp.appendChild(ft);
    function list() {
      ls.innerHTML = ""; var q = qi.value.trim().toUpperCase(), vis = ord.filter(function (v) { return !q || stColLbl(k, v).toUpperCase().indexOf(q) >= 0; });
      var allOn = vis.length && vis.every(function (v) { return sel[v]; }), some = vis.some(function (v) { return sel[v]; });
      var a = E("label", "all"), ab = E("input"); ab.type = "checkbox"; ab.checked = allOn; ab.indeterminate = !allOn && some; a.appendChild(ab); a.appendChild(E("span", null, q ? "(찾은 값 모두 선택)" : "(모두 선택)")); ls.appendChild(a);
      ab.onchange = function () { vis.forEach(function (v) { sel[v] = ab.checked; }); list(); };
      vis.forEach(function (v) { var l = E("label"), cb = E("input"); cb.type = "checkbox"; cb.checked = sel[v]; cb.onchange = function () { sel[v] = cb.checked; list(); }; l.appendChild(cb); l.appendChild(E("span", null, stColLbl(k, v))); l.appendChild(E("em", null, String(cnt[v]))); ls.appendChild(l); });
      if (!vis.length) ls.appendChild(E("div", "nv", "찾는 값이 없습니다"));
      ok.disabled = q ? !vis.some(function (v) { return sel[v]; }) : !ord.some(function (v) { return sel[v]; });
    }
    function apply() { var q = qi.value.trim().toUpperCase(), on = ord.filter(function (v) { return sel[v] && (!q || stColLbl(k, v).toUpperCase().indexOf(q) >= 0); }); if (!on.length) return; /* 12/30 엑셀과 같게: 찾기 중에 확인하면 찾은 값 중 고른 것만 남김 */ if (on.length === ord.length) delete C[k]; else { var o = {}; on.forEach(function (v) { o[v] = 1; }); C[k] = o; } close(); redraw(); }
    qi.oninput = list; ok.onclick = apply; no.onclick = function () { close(); }; clr.onclick = function () { delete C[k]; close(); redraw(); };
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } else if (e.key === "Enter" && D.activeElement !== no && D.activeElement !== clr) { e.preventDefault(); apply(); } }
    function out(e) { if (!pp.contains(e.target) && !th.contains(e.target)) close(); }
    function close() { D.removeEventListener("keydown", key, true); D.removeEventListener("mousedown", out, true); if (pp.parentNode) pp.parentNode.removeChild(pp); th.classList.remove("fop"); }
    pp._close = close;
    list(); D.body.appendChild(pp); th.classList.add("fop");
    var rc = th.getBoundingClientRect(), w = 264, x = Math.min(Math.max(8, rc.left), innerWidth - w - 8), yy = rc.bottom + 4, mh = innerHeight - yy - 12;
    pp.style.left = x + "px"; pp.style.top = yy + "px"; pp.style.maxHeight = Math.max(240, mh) + "px";
    D.addEventListener("keydown", key, true); D.addEventListener("mousedown", out, true);
    setTimeout(function () { try { qi.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  // 오른쪽: 고른 조건 요약 — 줄을 누르면 그 값으로 거름 (다시 누르면 풂)
  function stLsIns(p, rows, L) {
    p.innerHTML = ""; if (!rows) { p.appendChild(E("div", "inote ipad", ST.lerr ? "목록을 받지 못했습니다" : "불러오는 중입니다")); return; }
    var f = ST.lf || {}, s = stLsSum(rows), fn = stColN() + (f.q ? 1 : 0) + (f.urg ? 1 : 0);
    var s1 = iSec("고른 조건", fn ? "필터 " + fn + "개" : "전체");
    s1.appendChild(iRow("출하", s.n, "", "대")); s1.appendChild(iRow("점수", s.p.toFixed(1), "", "점")); s1.appendChild(iRow("B팀", s.B, "", "대")); s1.appendChild(iRow("A팀", s.A, "", "대")); if (s.N) s1.appendChild(iRow("담당 미지정", s.N, "d", "대"));
    p.appendChild(s1);
    [[0, "월별"], [3, "구분별"], [14, "Frame/판금 업체별"], [15, "Panel 업체별"], [9, "가공업체별"]].forEach(function (x) {
      var k = x[0], cnt = {}; rows.forEach(function (r) { stColVals(r, k).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; }); });
      var o = Object.keys(cnt).map(function (v) { return [v, cnt[v]]; }); if (!o.length) return;
      if (k === 0) o.sort(function (a2, b2) { return +a2[0] - +b2[0]; }); else if (k === 3) o.sort(function (a2, b2) { return STL_CAT.indexOf(a2[0]) - STL_CAT.indexOf(b2[0]); }); else o.sort(function (a2, b2) { return b2[1] - a2[1] || a2[0].localeCompare(b2[0], "ko"); });
      var lim = k === 0 ? 12 : 8, sec = iSec(x[1], o.length + "가지"), mx = 1, C0 = (ST.lc || {})[k]; o.forEach(function (v) { mx = Math.max(mx, v[1]); });
      o.slice(0, lim).forEach(function (v) {
        var one = C0 && Object.keys(C0).length === 1 && C0[v[0]], b = E("button", "stlb" + (one ? " on" : "")); b.type = "button";
        b.appendChild(E("span", null, stColLbl(k, v[0]))); var bar = E("i"); bar.style.width = Math.max(4, v[1] / mx * 100) + "%"; b.appendChild(bar); b.appendChild(E("b", null, v[1] + "대"));
        b.onclick = function () { var C = ST.lc || (ST.lc = {}); if (one) delete C[k]; else { C[k] = {}; C[k][v[0]] = 1; } if (ST.lredraw) ST.lredraw(); else statsPc(stView()); };
        sec.appendChild(b);
      });
      if (o.length > lim) sec.appendChild(E("div", "inote", "외 " + (o.length - lim) + "가지는 머리글 필터에서 고릅니다"));
      p.appendChild(sec);
    });
    if (L && L.vc && (!L.vc.fr || !L.vc.pn)) p.appendChild(E("div", "inote ifoot", "Backlog에서 " + [!L.vc.fr ? "Frame/판금 업체" : "", !L.vc.pn ? "Panel 업체" : ""].filter(Boolean).join(" · ") + " 열을 찾지 못해 그 칸은 비어 있습니다"));   // 2026-12-28 열 이름이 바뀌면 바로 알 수 있게
    if (L && L.at) p.appendChild(E("div", "inote ifoot", L.at + " 기준 · 출하일이 " + (L.year === todayY().slice(0, 4) ? "1월 1일 ~ 오늘" : L.year + "년") + "인 장비 · 팀은 제조1팀 담당자에 적힌 A팀 · B팀으로 셉니다"));
  }
  // 엑셀: 화면 목록(필터 그대로) + 요약 · 월별
  function stLsXlsx(rows, y, f, L) {
    var lib = window.ExcelJS ? Promise.resolve() : new Promise(function (res, rej) { var sc = D.createElement("script"); sc.src = "lib/exceljs.min.js?v=" + encodeURIComponent(window.PCX_V || ""); sc.onload = function () { window.ExcelJS ? res() : rej(new Error("도구를 불러오지 못했습니다")); }; sc.onerror = function () { rej(new Error("도구를 불러오지 못했습니다")); }; D.head.appendChild(sc); });
    return lib.then(function () {
      var wb = new window.ExcelJS.Workbook(); wb.creator = "제조1-B"; wb.created = new Date();
      var F = "맑은 고딕", NAVY = "FF0B2A5B", LINE = "FFDDE2EC", SOFT = "FFF3F5FA", s = stLsSum(rows), on = [];
      on = stColTxt(); if (f.urg) on.push("긴급만"); if (f.q) on.push("찾기 '" + f.q + "'");
      var title = y + "년 출하 장비 · 장비통계";
      function hdr(ws, r0, head) { var hr = ws.getRow(r0); hr.values = head; hr.height = 22; hr.eachCell(function (c) { c.font = { name: F, size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = { left: { style: "thin", color: { argb: NAVY } }, right: { style: "thin", color: { argb: NAVY } } }; }); }
      function body(ws, r0, data, left, numc) { data.forEach(function (rw, i) { var row = ws.getRow(r0 + i); row.height = 19; rw.forEach(function (v, k) { var c = row.getCell(k + 1); c.value = v; c.font = { name: F, size: 10, bold: !!rw._sum, color: { argb: "FF141A2E" } }; c.alignment = { vertical: "middle", horizontal: numc.indexOf(k) >= 0 ? "right" : left.indexOf(k) >= 0 ? "left" : "center" }; if (rw._sum) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEFF" } }; else if (i % 2) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SOFT } }; c.border = { bottom: { style: "thin", color: { argb: LINE } }, left: { style: "thin", color: { argb: LINE } }, right: { style: "thin", color: { argb: LINE } } }; if (k === 4 && typeof v === "number") c.numFmt = "0.0"; }); }); }
      function top(ws, last, t2) { ws.mergeCells("A1:" + last + "1"); var c1 = ws.getCell("A1"); c1.value = title; c1.font = { name: F, size: 15, bold: true, color: { argb: NAVY } }; ws.getRow(1).height = 28; ws.mergeCells("A2:" + last + "2"); var c2 = ws.getCell("A2"); c2.value = t2; c2.font = { name: F, size: 9.5, color: { argb: "FF5A6378" } }; }
      var head = ["No.", "출하일", "사업장", "개발/양산", "PROJECT NO.", "TYPE", "팀", "구분", "점수", "Frame/판금 업체", "Panel 업체", "가공업체", "하네스", "긴급", "대체 프로젝트"];   // 2026-12-28 화면 목록과 같은 순서
      var ws = wb.addWorksheet("출하 장비", { views: [{ state: "frozen", ySplit: 4, showGridLines: false }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
      top(ws, "O", (L.at || "") + " 기준 · " + s.n + "대 · 점수 " + s.p.toFixed(1) + " · B팀 " + s.B + " · A팀 " + s.A + (s.N ? " · 담당 미지정 " + s.N : "") + (on.length ? " · 필터: " + on.join(", ") : " · 필터 없음"));
      hdr(ws, 4, head);
      var data = rows.map(function (r, i) { return [i + 1, r[0], r[8], r[12], r[1], r[2], stLsTeam(r), r[3], +r[4], r[14] || "", r[15] || "", r[9], r[10], r[11] ? "긴급" : "", r[13]]; });
      var sr = ["합계", "", "", "", s.n + "대", "", "", "", s.p, "", "", "", "", "", ""]; sr._sum = 1; data.push(sr);
      body(ws, 5, data, [4, 5, 9, 10, 11, 12, 14], [0, 8]);
      [6, 11, 8, 10, 18, 22, 8, 11, 7, 16, 14, 14, 12, 7, 18].forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
      for (var ri = 0; ri < rows.length + 1; ri++) ws.getRow(5 + ri).getCell(9).numFmt = "0.0";
      if (rows.length) ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + rows.length, column: head.length } };
      ws.headerFooter.oddFooter = "&L&8제조1-B · 장비통계&R&8&P / &N";
      // 요약: 월별 · 구분별 · 담당별
      var w2 = wb.addWorksheet("요약", { views: [{ showGridLines: false }] }); top(w2, "F", "위 '출하 장비'와 같은 조건 · 그래프와 같은 기준 (SET 1 · EFEM,PRO 0.5 · ROBOT · TRACK 0.4)");
      var r0 = 4;
      [["월", "m", function (v) { return +v + "월"; }], ["구분", "cat"], ["Frame/판금 업체", "fr"], ["Panel 업체", "pn"], ["가공업체", "gv"], ["사업장", "site"]].forEach(function (x) {
        hdr(w2, r0, [x[0], "대수", "점수", "B팀", "A팀", "담당 미지정"]);
        var o = stLsOpts(rows, x[1]).map(function (v) { var sub = rows.filter(function (r) { return x[1] === "who" ? stLsWho(r).indexOf(v[0]) >= 0 : (x[1] === "m" ? r[0].slice(5, 7) : r[{ cat: 3, gv: 9, site: 8, fr: 14, pn: 15 }[x[1]]]) === v[0]; }), q = stLsSum(sub); return [x[2] ? x[2](v[0]) : v[0], q.n, q.p, q.B, q.A, q.N]; });
        body(w2, r0 + 1, o, [0], [1, 2, 3, 4, 5]); o.forEach(function (rw, i) { w2.getRow(r0 + 1 + i).getCell(3).numFmt = "0.0"; });
        r0 += o.length + 3;
      });
      [16, 10, 10, 10, 10, 12].forEach(function (w, i) { w2.getColumn(i + 1).width = w; });
      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      var b = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), a = D.createElement("a"), d0 = new Date(), p2 = function (n) { return ("0" + n).slice(-2); };
      a.href = URL.createObjectURL(b); a.download = "장비통계_" + y + "년_출하장비_" + String(d0.getFullYear()).slice(2) + p2(d0.getMonth() + 1) + p2(d0.getDate()) + ".xlsx"; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    });
  }
  function stIns(p, d) {
    p.innerHTML = ""; if (!d || d.error || !d.months) { p.appendChild(E("div", "inote ipad", d && d.error ? d.error : "불러오는 중입니다")); return; }
    var cm = d.months.filter(function (m) { return m.m === ST.sel; })[0] || {}, isCur = !d.past && ST.sel === d.current, dn = (cm.aCnt || 0) + (cm.bCnt || 0), plan = isCur && d.info && d.info.planned != null;
    var s1 = iSec(ML(ST.sel), isCur ? "이번 달" : "지난 달");
    s1.appendChild(iRow(plan ? "출하 / 예정" : "출하", plan ? dn + " / " + d.info.planned : dn, "", plan ? "대 · " + Math.round(dn / Math.max(1, d.info.planned) * 100) + "%" : "대"));
    var bw = (cm.bPts || 0) > (cm.aPts || 0), aw = (cm.aPts || 0) > (cm.bPts || 0);
    s1.appendChild(iRow("B팀 점수", f1x(cm.bPts), bw ? "g" : "", (cm.bCnt || 0) + "대"));
    s1.appendChild(iRow("A팀 점수", f1x(cm.aPts), aw ? "g" : "", (cm.aCnt || 0) + "대"));
    var df = Math.round(((cm.bPts || 0) - (cm.aPts || 0)) * 10) / 10;
    s1.appendChild(iRow("점수 차이", df === 0 ? "동점" : (df > 0 ? "B팀 +" : "A팀 +") + Math.abs(df).toFixed(1), df > 0 ? "g" : df < 0 ? "w" : "d"));
    p.appendChild(s1);
    var keys = d.catKeys || [], cats = cm.cats || {};
    var s2 = iSec("카테고리별 점수", ML(ST.sel));
    if (keys.length && (cats.A || cats.B)) s2.appendChild(catMini(keys, cats)); else s2.appendChild(E("div", "inote", "이 달 카테고리 점수가 없습니다"));
    p.appendChild(s2);
    var tp = d.totals && d.totals.pts;
    if (tp) { var s3 = iSec(d.past ? d.year + "년 누적" : "올해 누적", ""), d2 = Math.round(((tp.B || 0) - (tp.A || 0)) * 10) / 10; s3.appendChild(iRow("B팀", f1x(tp.B), d2 > 0 ? "g" : "", "점")); s3.appendChild(iRow("A팀", f1x(tp.A), d2 < 0 ? "g" : "", "점")); s3.appendChild(iRow(d2 >= 0 ? "B팀이 앞섬" : "A팀이 앞섬", Math.abs(d2).toFixed(1), "", "점")); p.appendChild(s3); }
    if (d.overall && (d.overall.heads || []).length) { var s4 = iSec(d.overall.title || "전체 기간 합산", "카테고리별"); s4.appendChild(catMini(d.overall.heads, d.overall.rows || {})); p.appendChild(s4); }
    if (d.review) {
      var s5 = iSec("검토 필요", d.review.count ? d.review.count + "건" : "없음");
      if (d.review.count && d.review.items && d.review.items.length) { d.review.items.forEach(function (x) { s5.appendChild(iItem(x.proj || "-", (x.team || "?") + "팀 · " + (x.type || "-"), x.manual !== "" ? "확정 " + x.manual : "임시 " + (x.base || "1"), x.manual !== "" ? "" : "w")); }); s5.appendChild(E("div", "inote", "검토 필요 목록의 수동 점수 칸에 넣으면 확정됩니다")); }
      else s5.appendChild(E("div", "inote", "모든 장비가 자동 분류되었습니다"));
      p.appendChild(s5);
    }
    if (d.rules && d.rules.length) { var s6 = iSec("카테고리 점수 기준", ""); d.rules.forEach(function (r) { s6.appendChild(iItem(r.label, r.desc || "", String(r.pts) + "점")); }); p.appendChild(s6); }
  }
  function catMini(keys, rows) {
    var t = E("table", "itb"), hr = E("tr"); hr.appendChild(E("th")); ["B", "A"].forEach(function (k) { if (rows[k]) hr.appendChild(E("th", "tm " + k.toLowerCase(), k + "팀")); }); t.appendChild(hr);
    keys.forEach(function (h) { var r = E("tr"); r.appendChild(E("td", "k", h)); ["B", "A"].forEach(function (k) { if (rows[k]) r.appendChild(E("td", null, f1x(rows[k][h]))); }); t.appendChild(r); });
    return t;
  }

  /* ── 입출하 일정: 가운데 = 6주 달력 · 오른쪽 = 앞으로 2주 숫자 · 고른 날 장비 ── */
  PGR[6] = function (p) { sdIns(p); };
  try { window.schedData = schedData = function () { return bD(SC.kind === "out" ? store.ship : store.sched); }; } catch (eSd) {}   // 입출하도 동탄 장비만
  schedPc = function () {
    var box = $("sched"); box.innerHTML = ""; var anim = SD.anim; SD.anim = false;
    var out = SC.kind === "out", s = schedData();
    var g = E("div", "pgw");
    var seg = pgSeg([["in", "FRAME 입고"], ["out", "출하"]], SC.kind, function (k) { if (SC.kind !== k) { SC.kind = k; SC.sel = null; SD.sel = ""; sset("schedKind", k); SD.anim = true; schedPc(); } });
    g.appendChild(pgHead(out ? "출하 일정" : "FRAME 입고 일정", out ? "Backlog 출하일 기준 · 동탄 장비 (TRACK 포함)" : "Backlog FRAME 입고일 기준 (ROBOT은 Module 작업일) · 동탄 장비 (TRACK 포함)", seg));
    if (!s) { g.appendChild(E("div", "pcempty", "일정을 불러오는 중입니다")); box.appendChild(g); sdIns(pgPanel(6)); return; }
    if (s.error) { g.appendChild(E("div", "warn", s.error)); box.appendChild(g); return; }
    if (bS(store[0]) && bS(store[0]).updated) $("upd").textContent = updTxt(bS(store[0]), "dash");
    var T = schedToday(s);
    if (!SD.sel || SD.sel < s.from || SD.sel > s.to) SD.sel = T;
    /* 진짜 달력: 한 달 · 일요일부터 · ‹ › 로 달 넘기기 (받은 일정 범위 안에서) */
    var cm = SD.mon || T.slice(0, 7); SD.mon = cm;
    var mFrom = (s.from || T).slice(0, 7), mTo = (s.to || T).slice(0, 7); if (cm < mFrom) cm = SD.mon = mFrom; if (cm > mTo) cm = SD.mon = mTo;
    var cy = +cm.slice(0, 4), cmo = +cm.slice(5, 7), first = cm + "-01", nd = new Date(cy, cmo, 0).getDate(), lead = dowOf(first), rows = Math.ceil((lead + nd) / 7);
    var mv2 = function (d) { var x = new Date(cy, cmo - 1 + d, 1); return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2); };
    var nav = E("div", "pcmn"), pb = E("button", "a", "‹"), nb = E("button", "a", "›"), lb = E("button", "l", cmo + "월" + (cm === T.slice(0, 7) ? " · 이번 달" : ""));
    pb.type = nb.type = lb.type = "button"; pb.disabled = mv2(-1) < mFrom; nb.disabled = mv2(1) > mTo; lb.title = "이번 달로";
    pb.onclick = function () { if (!pb.disabled) { SD.mon = mv2(-1); SD.mm = true; schedPc(); } }; nb.onclick = function () { if (!nb.disabled) { SD.mon = mv2(1); SD.mm = true; schedPc(); } }; lb.onclick = function () { SD.mon = T.slice(0, 7); SD.mm = true; schedPc(); };   // 달을 넘기면 오른쪽 = 그 달 전체
    nav.appendChild(pb); nav.appendChild(lb); nav.appendChild(nb);
    var cal = pane("pgcal", cy + "년 " + cmo + "월", "날짜를 누르면 그날 장비 · 달을 넘기면 그 달 전체를 오른쪽에 봅니다", null);
    var ph0 = q(".pcph", cal); ph0.insertBefore(nav, ph0.childNodes[1]);
    var lg = E("div", "pglg"); lg.innerHTML = '<span><i class="b"></i>B팀</span><span><i class="u"></i>팀 · 담당 미지정</span><span><i class="r"></i>긴급</span>'; ph0.appendChild(lg);
    var w0 = addY(first, -lead), grid = E("div", "pgcg sun");
    ["일", "월", "화", "수", "목", "금", "토"].forEach(function (d0, i) { grid.appendChild(E("div", "wh" + (i === 0 ? " su" : i === 6 ? " sa" : ""), d0)); });
    for (var i = 0; i < rows * 7; i++) {
      var k = addY(w0, i), inM = k.slice(0, 7) === cm, dd = inM ? schedDaysIn(s, k, k)[0] : null, its = dd ? urgFirst(dd.items) : [], dw = dowOf(k);
      var hn = otHoli(k), cell = E(inM ? "button" : "div", "dc" + (k === T ? " td" : "") + (k < T ? " ps" : "") + (k === SD.sel && !SD.mm ? " on" : "") + (dw === 0 || hn ? " su" : dw === 6 ? " sa" : "") + (hn ? " hol" : "") + (inM ? "" : " no")); if (inM) cell.type = "button"; cell.style.setProperty("--i", i);
      var top = E("div", "dt"); top.appendChild(E("b", null, String(+k.slice(8, 10)))); if (hn && inM) top.appendChild(E("span", "hln", hn)); if (k === T) top.appendChild(E("span", "tdl", "오늘"));   /* 🔴 빨간날 이름 */ if (its.length) top.appendChild(E("em", null, its.length + "대")); cell.appendChild(top);
      var chp = E("div", "ch"); its.slice(0, 4).forEach(function (it) { chp.appendChild(E("span", teamKey(it).toLowerCase() + (it.u ? " u" : ""), it.n)); }); if (its.length > 4) chp.appendChild(E("span", "m", "외 " + (its.length - 4) + "대")); cell.appendChild(chp);
      if (inM) (function (k) { cell.onclick = function () { SD.sel = k; SD.mm = false; qa(".pgcg .dc.on", box).forEach(function (x) { x.classList.remove("on"); }); this.classList.add("on"); sdIns(pgPanel(6)); }; })(k);
      grid.appendChild(cell);
    }
    cal.appendChild(grid); g.appendChild(cal);
    box.appendChild(g);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1600); }
    sdIns(pgPanel(6)); pgShow();
  };
  function sdIns(p) {
    p.innerHTML = ""; var s = schedData(), out = SC.kind === "out";
    if (!s || s.error) { p.appendChild(E("div", "inote ipad", s && s.error ? s.error : "일정을 불러오는 중입니다")); return; }
    var T = schedToday(s), r = schedListRange(s), c = schedCount(schedDaysIn(s, r[0], r[1])), td = schedCount(schedDaysIn(s, T, T)), tm = schedCount(schedDaysIn(s, addY(T, 1), addY(T, 1)));
    var s1 = iSec("앞으로 2주", md(r[0]) + " ~ " + md(r[1]));
    s1.appendChild(iRow(out ? "출하" : "FRAME 입고", c.total, "", "대")); s1.appendChild(iRow("오늘", td.total, td.total ? "g" : "", "대")); s1.appendChild(iRow("내일", tm.total, "", "대"));
    s1.appendChild(iRow("B팀", c.B, "", "대"));
    s1.appendChild(iRow(out ? "팀 · 담당 미지정" : "미지정", c.U, c.U ? "w" : "", "대")); if (!out) s1.appendChild(iRow("자리 미배정", c.noLoc, c.noLoc ? "r" : "", "대"));
    // 보고 있는 달: 몇 대인지 (지난 날 = 완료 · 남은 날 = 예정)
    var cm = SD.mon || T.slice(0, 7), cmo = +cm.slice(5, 7), mEnd = cm + "-" + ("0" + new Date(+cm.slice(0, 4), cmo, 0).getDate()).slice(-2), mDays = schedDaysIn(s, cm + "-01", mEnd);
    var mAll = 0, mDone = 0, mLeft = 0, mU = 0; mDays.forEach(function (d) { var n = (d.items || []).length; mAll += n; if (d.ymd <= T) mDone += n; else mLeft += n; mU += (d.items || []).filter(function (x) { return x.u; }).length; });
    var kd = out ? "출하" : "FRAME 입고", sm = iSec(cmo + "월 " + kd + (cm > T.slice(0, 7) ? " 예정" : ""), cm === T.slice(0, 7) ? "이번 달" : cm < T.slice(0, 7) ? "지난 달" : "다음 달");
    var big = E("div", "smb"); var bv = E("b"); bv.appendChild(num(cm < T.slice(0, 7) ? mAll : mLeft)); big.appendChild(bv); big.appendChild(E("small", null, "대 " + (cm < T.slice(0, 7) ? kd : kd + " 예정"))); sm.appendChild(big);
    if (cm === T.slice(0, 7)) { sm.appendChild(iRow("이번 달 전체", mAll, "", "대")); sm.appendChild(iRow("오늘까지 " + (out ? "출하" : "입고"), mDone, mDone ? "g" : "d", "대")); }
    if (mU) sm.appendChild(iRow("그중 긴급", mU, "r", "대"));
    p.insertBefore(sm, p.firstChild); runNums(sm, true);
    p.appendChild(s1);
    if (SD.mm) {   // 달을 넘겼을 때: 그 달 장비를 날짜별로
      var s3 = iSec(cmo + "월 " + kd + " 장비", mAll ? mAll + "대" : "");
      if (!mAll) s3.appendChild(E("div", "inote", cmo + "월에는 " + kd + " 일정이 없습니다"));
      mDays.forEach(function (d) { if (!(d.items || []).length) return; s3.appendChild(E("div", "smd" + (d.ymd === T ? " td" : d.ymd < T ? " ps" : ""), +d.ymd.slice(5, 7) + "/" + +d.ymd.slice(8, 10) + " (" + WDK[dowOf(d.ymd)] + ")" + (d.ymd === T ? " · 오늘" : "") + " · " + d.items.length + "대"));
        urgFirst(d.items).forEach(function (it) { var tk = teamKey(it), who = tk === "U" ? "미지정" : it.team + "팀" + (it.owner ? " · " + eqNm(it.owner) : ""); s3.appendChild(iItem(it.n, [who, it.t || ""].filter(Boolean).join(" · "), it.u ? "긴급" : "", "tm" + tk.toLowerCase() + (it.u ? " u" : ""), function () { try { openEquip(it.n); } catch (e) {} })); }); });
      p.appendChild(s3); return;
    }
    var sd = schedDaysIn(s, SD.sel, SD.sel)[0], items = sd ? urgFirst(sd.items) : [], dc = schedCount(sd ? [sd] : []);
    var s2 = iSec(+SD.sel.slice(5, 7) + "월 " + +SD.sel.slice(8, 10) + "일 " + WDK[dowOf(SD.sel)] + "요일" + (SD.sel === T ? " · 오늘" : SD.sel === addY(T, 1) ? " · 내일" : ""), items.length ? items.length + "대" : "");
    if (items.length) s2.appendChild(E("div", "inote", "B팀 " + dc.B + (dc.U ? " · 미지정 " + dc.U : "")));
    if (!items.length) s2.appendChild(E("div", "inote", out ? "이날 출하가 없습니다" : "이날 FRAME 입고가 없습니다"));
    items.forEach(function (it) {
      var tk = teamKey(it), who = tk === "U" ? "미지정" : it.team + "팀" + (it.owner ? " · " + eqNm(it.owner) : "");
      var sub = [who, out ? it.t || "" : it.loc ? locTxt(lc(it)) : it.noLoc ? "자리 미배정" : (it.t || "")].filter(Boolean).join(" · ");
      s2.appendChild(iItem(it.n, sub, it.u ? "긴급" : "", "tm" + tk.toLowerCase() + (it.u ? " u" : ""), function () { try { openEquip(it.n); } catch (e) {} }));
    });
    p.appendChild(s2);
  }

  /* ── 근무시간: 가운데 = 팀 한 장 표 + 팀 표들 · 오른쪽 = 이번 달 숫자 · 사람별 합계 · 입력 칸 ── */
  PGR[3] = function (p) { hrsPanel(p); };
  function hrsPanel(p) {   // 오른쪽 칸 순서: 입력 → 이번 달 숫자 · 사람별
    var ih = D.getElementById("pcih"); if (!ih) { ih = E("div", "isec ish"); ih.id = "pcih"; ih.appendChild(E("h4", null, "입력")); }
    var R = D.getElementById("pcR"); if (!R) { R = E("div"); R.id = "pcR"; }
    var sum = D.getElementById("pchs"); if (!sum) { sum = E("div"); sum.id = "pchs"; }
    var ld = !(window.H && H.meta && H.meta.grid); p.classList.toggle("hld", ld);   // 근무시간을 받기 전엔 빈 입력 칸 대신 '받는 중' 한 줄만
    var nt = D.getElementById("pcihl"); if (!nt) { nt = E("div", "inote ipad"); nt.id = "pcihl"; nt.textContent = "근무시간을 받는 중입니다 · 받으면 바로 입력할 수 있습니다"; }
    /* 순서: 입력 제목 → 받는 중 한 줄 → 입력 칸 → 숫자 · 이미 그 자리면 건드리지 않음
       (2026-12-05 예전엔 매번 입력 칸을 다시 끼워 넣어 이름 목록 · 입력 중인 칸이 1초 만에 닫혔음) */
    if (p.firstChild !== ih) p.insertBefore(ih, p.firstChild);
    if (ih.nextSibling !== nt) p.insertBefore(nt, ih.nextSibling);
    if (nt.nextSibling !== R) p.insertBefore(R, nt.nextSibling);
    if (R.nextSibling !== sum) p.insertBefore(sum, R.nextSibling);
  }
  /* 근무시간 날짜 칸: 한 번 누르면 달력이 열리고 다시 누르면 닫힘 (PC 전용 달력 · 휴대폰은 기본 그대로) */
  var HC = { el: null, mon: "" };
  function hcalInit() {
    var hd = $("hdate"); if (!hd || hd._pcc) return; hd._pcc = 1;
    hd.addEventListener("mousedown", function (e) { e.preventDefault(); hcalToggle(hd); });
    hd.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " " || (e.altKey && e.key === "ArrowDown")) { e.preventDefault(); hcalToggle(hd); } else if (e.key === "Escape") hcalClose(); });
  }
  function hcalClose() { if (HC.el) { var x = HC.el; HC.el = null; x.classList.remove("on"); setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 160); D.removeEventListener("mousedown", hcalOut, true); window.removeEventListener("resize", hcalClose); } }
  function hcalOut(e) { var hd = $("hdate"); if (HC.el && !HC.el.contains(e.target) && e.target !== hd) hcalClose(); }
  function hcalToggle(hd) { if (HC.el) { hcalClose(); return; } HC.mon = (hd.value || ymdLocal()).slice(0, 7); hcalDraw(hd); D.addEventListener("mousedown", hcalOut, true); window.addEventListener("resize", hcalClose); }
  function hcalDraw(hd) {
    var el = HC.el, fresh = !el; if (!el) { el = HC.el = E("div"); el.id = "pchcal"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "날짜 고르기"); D.body.appendChild(el); }
    el.innerHTML = ""; var T = ymdLocal(), v = hd.value || "", cm = HC.mon, y = +cm.slice(0, 4), m = +cm.slice(5, 7), mn = hd.min || "", mx = hd.max || "";
    var mv = function (d) { var x = new Date(y, m - 1 + d, 1); return x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2); };
    var hdr = E("div", "hh"), pb = E("button", "a", "‹"), nb = E("button", "a", "›"); pb.type = nb.type = "button";
    pb.disabled = !!mn && mv(-1) < mn.slice(0, 7); nb.disabled = !!mx && mv(1) > mx.slice(0, 7);
    pb.onclick = function () { HC.mon = mv(-1); hcalDraw(hd); }; nb.onclick = function () { HC.mon = mv(1); hcalDraw(hd); };
    hdr.appendChild(pb); hdr.appendChild(E("b", null, y + "년 " + m + "월")); hdr.appendChild(nb); el.appendChild(hdr);
    var g = E("div", "hg"); ["일", "월", "화", "수", "목", "금", "토"].forEach(function (d0, i) { g.appendChild(E("span", "w" + (i === 0 ? " su" : i === 6 ? " sa" : ""), d0)); });
    var first = cm + "-01", lead = dowOf(first), nd = new Date(y, m, 0).getDate();
    for (var i = 0; i < lead; i++) g.appendChild(E("span", "e"));
    for (var d = 1; d <= nd; d++) (function (d) {
      var k = cm + "-" + ("0" + d).slice(-2), dw = (lead + d - 1) % 7, b = E("button", "d" + (k === T ? " td" : "") + (k === v ? " on" : "") + (dw === 0 ? " su" : dw === 6 ? " sa" : ""), String(d)); b.type = "button";
      if ((mn && k < mn) || (mx && k > mx)) b.disabled = true;
      b.onclick = function () { hd.value = k; hd.dispatchEvent(new Event("change", { bubbles: true })); hd.dispatchEvent(new Event("input", { bubbles: true })); try { if (typeof hd.onchange === "function") {} } catch (e) {} hcalClose(); try { hd.focus({ preventScroll: true }); } catch (e) {} };
      g.appendChild(b);
    })(d);
    el.appendChild(g);
    var ft = E("div", "hf"), tb = E("button", null, "오늘"); tb.type = "button"; tb.onclick = function () { hd.value = T; hd.dispatchEvent(new Event("change", { bubbles: true })); hd.dispatchEvent(new Event("input", { bubbles: true })); hcalClose(); }; ft.appendChild(tb); el.appendChild(ft);
    var r = hd.getBoundingClientRect(), w = 272, left = Math.min(window.innerWidth - w - 16, Math.max(16, r.right - w)), h0 = el.offsetHeight || 320, top = r.bottom + 6; if (top + h0 > window.innerHeight - 12) top = Math.max(12, r.top - h0 - 6);
    el.style.left = left + "px"; el.style.top = top + "px";
    if (fresh) requestAnimationFrame(function () { el.classList.add("on"); }); else el.classList.add("on");
  }
  hrsArrange = function () {
    try { hcalInit(); } catch (eH) {}
    var hs = $("hours"), box = D.getElementById("pchg"); if (!hs || !box) return;
    hrsPanel(pgPanel(3));
    var hd = D.getElementById("pchh"); if (!hd) { hd = E("div"); hd.id = "pchh"; }
    if (hs.firstChild !== hd) hs.insertBefore(hd, hs.firstChild);
    if (box.previousSibling !== hd) hs.insertBefore(box, hd.nextSibling);
    var L = D.getElementById("pcL"); if (!L) { L = E("div"); L.id = "pcL"; } if (L.parentNode !== hs) hs.appendChild(L);
    var R = D.getElementById("pcR"), hero = $("hhero"); if (hero && hero.parentNode !== R) R.insertBefore(hero, R.firstChild);
    [].slice.call(hs.children).forEach(function (c) {
      if (c === box || c === L || c === hd || c.id === "pchs" || c.id === "pcwk" || c.id === "pcyr") return;
      if (c.classList.contains("form") || (c.classList.contains("hsec") && c.id !== "hsecTeam")) R.appendChild(c); else L.appendChild(c);
    });
    qa("#pcL button.mis").forEach(function (b) { var ok = hrsMine(b.textContent.trim()); b.disabled = !ok; b.classList.toggle("ro", !ok); if (!ok) b.title = "다른 사람 근무시간은 보기만 합니다"; });   // 미입력 이름도 본인만 누름
    qa("#pcL .hsd").forEach(function (x) { if (x.textContent !== "본인 이름을 누르면 바로 입력합니다") x.textContent = "본인 이름을 누르면 바로 입력합니다"; });
  };
  hrsSum = function (m, g, names, today, nd, pre) {
    var sum = D.getElementById("pchs"); if (!sum) return;
    var tot = {}, all = 0, d = +today.slice(8, 10), inN = 0, mon = g.m || +today.slice(5, 7);
    names.forEach(function (n) { var v = g.rows[n].v || [], t = 0; v.forEach(function (x) { if (/^\d+(\.\d+)?$/.test(String(x).trim())) t += +x; }); tot[n] = t; all += t; var tv = String(v[d - 1] || "").trim(); if (tv && !/^(토|일)$/.test(tv)) inN++; });
    var w = m.week, over = 0; if (w && w.rows) w.rows.forEach(function (r) { (r.h || []).forEach(function (h, i) { if (i < w.cur && +h > (w.limit || 52)) over++; }); });
    var hd = D.getElementById("pchh"), hsig = mon + ":" + names.length; if (hd && hd._s !== hsig) { hd._s = hsig; hd.innerHTML = ""; hd.appendChild(pgHead("근무시간", mon + "월 · " + names.length + "명 · 내 줄 칸을 누르고 숫자를 넣은 뒤 Enter로 저장합니다 · 다른 사람 줄은 보기만 합니다", hrsSeg())); }   // 2026-12-16 근무시간 안 결재상신 탭 (상신문서함 목록 · 결재상태)
    try { hrsChips(); } catch (eHc) {}
    var me = myName(), sig = JSON.stringify(tot) + inN + over + (HG.sel ? HG.sel[0] : "") + "|" + (function () { try { return wkMine(me) + ":" + wkLeftDays(me).length; } catch (e) { return ""; } })(); if (sum._sig === sig && sum.childNodes.length) return; sum._sig = sig;
    sum.innerHTML = "";
    var s1 = iSec(mon + "월 근무시간", "1일 ~ 오늘"), miss = m.missing && m.missing.names ? m.missing.names : [];
    s1.appendChild(iRow("팀 합계", fmtN(all), "", "시간")); s1.appendChild(iRow("1인 평균", names.length ? fmtN(all / names.length) : "0", "", "시간 · " + names.length + "명"));
    s1.appendChild(iRow("오늘 입력", inN + " / " + names.length, inN >= names.length ? "g" : "", "명"));
    s1.appendChild(iRow("주 52시간 넘은 주", over, over ? "r" : "d", "번"));
    sum.appendChild(s1);
    var rk = names.slice().filter(function (n) { return tot[n] > 0; }).sort(function (a, b) { return (tot[b] - tot[a]) || hgOrd(a) - hgOrd(b); }).slice(0, 3);   // 이번 달 TOP 3 (예전 노란 1위 카드 대신)
    if (rk.length) { var st3 = iSec(mon + "월 근무시간 TOP 3", "1일 ~ 오늘"), tw3 = E("div", "itop"), mx3 = tot[rk[0]] || 1;
      rk.forEach(function (n, i) { var r = E("div", "r" + (i === 0 ? " f" : "") + (n === me ? " me" : "")); r.appendChild(E("b", "k", String(i + 1))); var nm3 = E("div", "n"); nm3.appendChild(E("span", null, pnm(n))); var br = E("i"); br.style.width = (tot[n] / mx3 * 100).toFixed(1) + "%"; var bw3 = E("em"); bw3.appendChild(br); nm3.appendChild(bw3); r.appendChild(nm3); var hv = E("div", "h"); hv.appendChild(E("b", null, fmtN(tot[n]))); hv.appendChild(E("small", null, "시간")); r.appendChild(hv); tw3.appendChild(r); });
      st3.appendChild(tw3); sum.appendChild(st3); }
    var mTitle = "오늘 미입력";
    try { if (m.missing && !m.missing.weekend && typeof missToday === "function" && !missToday()) { var pm1 = prevMissing(); miss = pm1 && pm1.names ? pm1.names : []; mTitle = pm1 ? String(pm1.label).replace(/\(.*$/, "") + " 미입력" : "어제 미입력"; } } catch (eMs) {}   // ⏰ 17:30 전엔 지난 근무일(어제)
    if (miss.length) { var sm = iSec(mTitle, miss.length + "명"), cw = E("div", "ichips"); miss.forEach(function (n) { cw.appendChild(E("span", n === me ? "me" : "", pnm(n))); }); sm.appendChild(cw); sum.appendChild(sm); }
    if (me && g.rows[me]) {   // 내 근무시간
      var sme = iSec("내 근무시간", pnm(me)), wk = m.week, wr = wk && wk.rows ? wk.rows.filter(function (x) { return x.n === me; })[0] : null;
      sme.appendChild(iRow("이번 달", fmtN(tot[me] || 0), "", "시간"));
      if (wr && wk.cur != null && wr.h) { var wgP = null; try { wgP = wkGauge(me, 1); } catch (eWg) {} if (wgP) sme.appendChild(wgP); else { var wh = wkPure(wr, wk.cur), lim = wk.limit || 52, left = Math.max(0, lim - wh); sme.appendChild(iRow("이번 주", fmtN(wh), "", "시간")); sme.appendChild(iRow(lim + "시간까지", fmtN(left), left <= 4 ? "w" : "d", "시간")); } }   // 📏 2026-12-07 이번 주 52시간 게이지
      sum.appendChild(sme);
    }
    var s2 = iSec("사람별 합계", "많은 순"), mxh = Math.max.apply(null, names.map(function (n) { return tot[n]; }).concat([1])), avg = names.length ? all / names.length : 0;
    var bl = E("div", "ihb"); bl.style.setProperty("--x", (avg / mxh * 100).toFixed(1) + "%");
    names.slice().sort(function (a, b) { return (tot[b] - tot[a]) || hgOrd(a) - hgOrd(b); }).forEach(function (n, i) {
      var mn = hrsMine(n), r = E(mn ? "button" : "div", "r" + (n === me ? " me" : "") + (mn ? "" : " ro") + (HG.sel && HG.sel[0] === n ? " on" : "")); if (mn) r.type = "button"; r.style.setProperty("--i", i);
      r.appendChild(E("span", "n", pnm(n))); var t = E("span", "t"), b = E("i"); b.style.width = (tot[n] / mxh * 100).toFixed(1) + "%"; t.appendChild(b); r.appendChild(t); r.appendChild(E("b", null, fmtN(tot[n])));
      if (mn) r.onclick = function () { pick(n, today); HG.sig = ""; hrsDraw(); var v0 = $("hval"); if (v0) v0.focus(); };
      bl.appendChild(r);
    });
    s2.appendChild(bl); s2.appendChild(E("div", "inote", "세로 선 = 팀 평균 " + fmtN(avg) + "시간"));
    sum.appendChild(s2);
  };

  /* ── 배치도: 가운데 = 도면 크게 · 오른쪽 = 현황 숫자 · 고른 자리 · 자리별 장비 ── */
  var LS = { id: "", list: null };
  PGR[11] = function (p) { layIns(p); };
  var _rLay = window.renderLay;
  if (typeof _rLay === "function") window.renderLay = renderLay = function () {
    var box = $("lay"); if (!box) return;
    try { _rLay.apply(this, arguments); } catch (e) { console.error(e); return; }
    var cd = q(".layc", box), ls = q(".layl", box); if (!cd) return;
    var lays = q(".lays", cd), vf = q(".layv", cd), zb = q(".layzb", cd), hd0 = q(".layh", cd);
    LS.sum = lays ? [].slice.call(lays.children).map(function (c) { return c.textContent.replace(/\s+/g, " ").trim(); }) : [];
    LS.list = ls;
    var segs = null;
    if (vf) { segs = E("div", "pseg"); qa("button", vf).forEach(function (b) { var nb = E("button", b.classList.contains("on") ? "on" : ""); nb.type = "button"; var ii = q("i", b); if (ii) { var dot = E("i", "vd"); dot.style.background = getComputedStyle(ii).backgroundColor; nb.appendChild(dot); } nb.appendChild(D.createTextNode(b.childNodes[ii ? 1 : 0] ? b.childNodes[ii ? 1 : 0].textContent : b.textContent)); var em = q("em", b); if (em) nb.appendChild(E("small", null, em.textContent)); nb.onclick = function () { b.click(); }; segs.appendChild(nb); }); }
    var zz = null; if (zb) { zz = E("button", "pgbtn" + (zb.classList.contains("on") ? " on" : ""), zb.textContent === "확대" ? "크게 보기" : "한눈에 보기"); zz.type = "button"; zz.onclick = function () { zb.click(); }; }
    [lays, vf, hd0].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); });
    var built = (window.SR && SR.idx && SR.idx.built) ? "Backlog " + SR.idx.built + " 기준" : "";
    var g = E("div", "pgw"), lh = pgHead("동탄 CR4 배치도", "칸을 누르면 오른쪽에 그 자리 장비 · " + built, pgRight(segs, zz)); if (built) { var u0 = q(".pgup", lh); if (u0) u0.parentNode.removeChild(u0); } g.appendChild(lh);
    box.innerHTML = ""; cd.className = "pcpane laypg"; g.appendChild(cd); box.appendChild(g);
    if (LS.id && !(window.SR && SR.idx)) LS.id = "";
    layIns(pgPanel(11)); pgShow();
  };
  var _layPick = window.layPick;
  if (typeof _layPick === "function") window.layPick = layPick = function (id, list) { LS.id = id; LS.pick = list || []; PGR[11](pgPanel(11)); var p = pgPanel(11); p.scrollTop = 0; insp.scrollTop = 0; };
  function layIns(p) {
    p.innerHTML = "";
    if (!(window.SR && SR.idx)) { p.appendChild(E("div", "inote ipad", "배치도를 불러오는 중입니다")); return; }
    var s1 = iSec("현황", "동탄 CR4"); (LS.sum || []).forEach(function (t) { if (Array.isArray(t)) { s1.appendChild(iRow(t[0], t[1], /예정/.test(t[0]) ? "g" : "", t[2])); return; } var m = t.match(/^(\S+(?:\s\S+)?)\s+([\d\s\/]+)(대)?$/); if (m) s1.appendChild(iRow(m[1], m[2].trim(), /예정/.test(m[1]) ? "g" : "", m[3] || "")); else s1.appendChild(E("div", "inote", t)); }); p.appendChild(s1);
    var s2 = iSec(LS.id ? LS.id + " 자리" : "선택한 자리", LS.pick && LS.pick.length ? LS.pick.length + "대" : "");
    if (!LS.id || !LS.pick || !LS.pick.length) s2.appendChild(E("div", "inote", "도면에서 칸을 누르면 그 자리 장비와 공정 일정이 여기에 나옵니다"));
    else {
      var STG = SR.idx.stages || [], T = SR.idx.today;
      if (LS.pick.length > 1) {   /* 2026-12-21 한 자리에 여러 대 → 목록에서 골라 봄 (누른 장비가 위 · 자세히) */
        var ch = E("div", "ichs");
        LS.pick.forEach(function (o, j) {
          var b = E("button", "ich" + (j === 0 ? " on" : "")); b.type = "button";
          var inn = o.inD && o.inD <= T, sh0 = (idxRow(o.n) || [])[5]; sh0 = sh0 ? sh0[shipI()] : "";
          b.appendChild(E("b", null, o.n)); b.appendChild(E("span", null, [inn ? LSN(Math.max(0, o.st)) + (layWait(o) ? " 대기" : "") : "입고 전", sh0 ? "출하 " + md(sh0) : ""].filter(Boolean).join(" · ")));
          b.onclick = function () { if (!j) return; var L2 = LS.pick.slice(); L2.splice(j, 1); layPick(LS.id, [o].concat(L2)); };
          ch.appendChild(b);
        });
        s2.appendChild(ch);
      }
      LS.pick.slice(0, 1).forEach(function (o, i) {
        var r = idxRow(o.n);
        var ipn = E("div", "ipn ipw2" + (o.u ? " u" : "")), mg = eqNm(mgrOf(r || o.r)); ipn.appendChild(E("span", null, o.n)); ipn.appendChild(E("em", mg ? "" : "un", mg || "담당 미지정")); s2.appendChild(ipn);   /* 장비명 오른쪽 = 제조1팀 담당자 */
        s2.appendChild(E("div", "ipt", [o.t || "", o.v || "", o.u ? "긴급" : ""].filter(Boolean).join(" · ")));
        s2.appendChild(iRow("FRAME 입고", o.inD ? md(o.inD) : "-", o.inD && o.inD > T ? "g" : "", o.inD && o.inD > T ? "예정" : ""));
        var tdN = r && r[5] ? STG.filter(function (sg, j) { return r[5][j] === T; }).map(function (sg) { return sg[1]; }) : [];   /* 2026-12-07 오늘 날짜인 공정이 여러 개면 같이 (예: QC 검수 · ACM 검수) */
        var nwR = iRow("지금 공정", o.inD && o.inD <= T ? (tdN.length > 1 ? tdN.join(" · ") : LSN(Math.max(0, o.st)) + (layWait(o) ? " 대기" : "")) : "입고 전", ""); if (tdN.length > 1 && o.inD && o.inD <= T) nwR.classList.add("wide"); s2.appendChild(nwR);
        var sh = r && r[5] ? r[5][shipI()] : ""; s2.appendChild(iRow("출하", sh ? md(sh) : "-", sh && dday(sh) <= 3 && dday(sh) >= 0 ? "r" : "", sh && dday(sh) >= 0 ? (dday(sh) === 0 ? "D-DAY" : "D-" + dday(sh)) : ""));
        if (i === 0 && r && r[5]) { var tl = E("div", "itl"), nwA = eqNowNext(r, STG, T).all;   /* 2026-12-15 지금 = 오늘 끝나는 공정 · 없으면 날짜가 아직 안 온 첫 공정 (지난 공정은 완료) */
          STG.forEach(function (sg, j) { var dt = r[5][j] || "", nx = "", jj; for (jj = j + 1; jj < STG.length && !nx; jj++) nx = r[5][jj] || "";   /* 오늘 날짜인 공정은 전부 지금 + 오늘 표시 */
            var st = dt === T ? "c t" : nwA.indexOf(j) >= 0 ? "c" : dt && dt < T ? "d" : "";
            var rr = E("div", st); rr.appendChild(E("i")); rr.appendChild(E("span", null, sg[1])); var em = E("em", null, dt ? md(dt) : "-"); if (dt === T) em.insertBefore(E("b", null, "오늘"), em.firstChild); rr.appendChild(em); tl.appendChild(rr); }); s2.appendChild(tl); }
        var ac = E("div", "iacts one"); ac.appendChild(iBtn("장비 상세", function () { try { openEquip(o.n); } catch (e) {} }, i === 0)); s2.appendChild(ac);
      });
    }
    p.appendChild(s2);
    if (LS.list) { var s3 = iSec("자리별 장비", ""); var cl = LS.list.cloneNode(true); var bt = q(".layt", cl); if (bt) cl.removeChild(bt); cl.className = "ilay"; qa("button.layr", cl).forEach(function (b, i) { var src = qa("button.layr", LS.list)[i]; b.onclick = function () { if (src) src.click(); }; }); s3.appendChild(cl); p.appendChild(s3); }
  }

  /* ── 업체 현황: 가운데 = 업체 표 (진행 · 시작 전 · 이번 달 · 올해) · 오른쪽 = 고른 업체 장비 ── */
  var VN = { sel: "" };
  PGR.ven = function (p) { venIns(p); };
  var _rVen = window.renderVendor;
  if (typeof _rVen === "function") window.renderVendor = renderVendor = function (box, idx, today) {
    if (!idx.rows.length || idx.rows[0].length < 9) return _rVen.apply(this, arguments);
    var gs = venGroups(idx, today), m = +today.slice(5, 7), st = idx.stages;
    gs.sort(function (a, b) { return (b.ing.length - a.ing.length) || (b.out.length - a.out.length) || (a.v < b.v ? -1 : 1); });
    if (SR.ven && gs.some(function (g) { return g.v === SR.ven; })) VN.sel = SR.ven;
    if (!VN.sel || !gs.some(function (g) { return g.v === VN.sel; })) VN.sel = gs[0] ? gs[0].v : "";
    VN.gs = gs; VN.today = today; VN.st = st; VN.m = m;
    var ti = 0, tp = 0, tom = 0, to = 0; gs.forEach(function (g) { ti += g.ing.length; tp += g.pre.length; tom += g.om; to += g.out.length; });
    var g0 = E("div", "pgw"), vh = pgHead("업체 현황", gs.length + "곳 · 진행 " + ti + "대 · " + m + "월 출하 " + tom + "대 · 올해 출하 " + to + "대 · Backlog " + (idx.built || "--:--") + " 기준", null), u1 = q(".pgup", vh); if (u1) u1.parentNode.removeChild(u1); g0.appendChild(vh);
    var p1 = pane("pgven", "업체별", "진행 중 많은 순 · 행을 누르면 오른쪽에 그 업체 장비", null);
    if (!gs.length) p1.appendChild(E("div", "pcempty", "Backlog 담당자 칸에 업체가 적힌 장비가 없습니다"));
    else {
      var t = E("table", "pctb vtb"), hr = E("tr"); ["업체", "진행 중", "지금 공정", "시작 전", m + "월 출하", "올해 출하"].forEach(function (x, i) { th(hr, x, i && i !== 2 ? "nm" : ""); }); var thd = E("thead"); thd.appendChild(hr); t.appendChild(thd); var tb = E("tbody");
      var mxI = Math.max.apply(null, gs.map(function (g) { return g.ing.length; }).concat([1]));
      gs.forEach(function (g, i) {
        var r = E("tr", "r" + (g.v === VN.sel ? " sel" : "")); r.style.setProperty("--i", i);
        r.appendChild(E("td", "pn", g.v));
        var c2 = E("td", "nm vbar"), bw = E("span", "vb"), bi = E("i"); bi.style.width = (g.ing.length / mxI * 100).toFixed(1) + "%"; bw.appendChild(bi); c2.appendChild(bw); c2.appendChild(E("b", null, String(g.ing.length))); r.appendChild(c2);
        var by = {}; g.ing.forEach(function (x) { var k = x.k.nowI >= 0 ? st[x.k.nowI][1] : ""; if (k) by[k] = (by[k] || 0) + 1; });
        var c3 = E("td", "vst"); Object.keys(by).forEach(function (k) { var s = E("span", null, k + " " + by[k]); s.style.setProperty("--c", stColor(k)); c3.appendChild(s); }); if (!g.ing.length) c3.appendChild(E("span", "z", "-")); r.appendChild(c3);
        r.appendChild(E("td", "nm", String(g.pre.length))); r.appendChild(E("td", "nm", String(g.om))); r.appendChild(E("td", "nm", String(g.out.length)));
        r.onclick = function () { VN.sel = g.v; qa(".vtb tr.sel", box).forEach(function (x) { x.classList.remove("sel"); }); r.classList.add("sel"); venIns(pgPanel("ven")); };
        tb.appendChild(r);
      });
      t.appendChild(tb); p1.appendChild(t);
    }
    g0.appendChild(p1);
    if (gs.length) {   // 월별 출하 (업체 나란히)
      var y = today.slice(0, 4), cols = ["#4b8bff", "#f2a55a", "#34d27b", "#b9a2ff", "#5d5d66"], lg2 = E("div", "pglg");
      gs.slice(0, 5).forEach(function (g, i) { var s0 = E("span"); var ii = E("i"); ii.style.background = cols[i]; s0.appendChild(ii); s0.appendChild(D.createTextNode(g.v)); lg2.appendChild(s0); });
      var p2 = pane("pgch", y + "년 월별 출하", "업체마다 나란히 · Backlog 출하일 기준", lg2), mc = {}, mx2 = 1;
      gs.slice(0, 5).forEach(function (g) { mc[g.v] = []; for (var k = 1; k <= 12; k++) mc[g.v].push(0); g.out.forEach(function (x) { if (x.k.sd.slice(0, 4) === y) mc[g.v][+x.k.sd.slice(5, 7) - 1]++; }); mx2 = Math.max.apply(null, [mx2].concat(mc[g.v])); });
      var stp2 = mx2 > 10 ? 5 : 2, top2 = Math.max(stp2, Math.ceil(mx2 / stp2) * stp2), ax2 = E("div", "pgax"), ch2 = E("div", "pgc");
      for (var v2 = top2; v2 >= 0; v2 -= stp2) { var ln2 = E("div", "l"); ln2.style.bottom = (v2 / top2 * 100) + "%"; ln2.appendChild(E("span", null, String(v2))); ax2.appendChild(ln2); }
      for (var k2 = 1; k2 <= 12; k2++) { var fu = k2 > m, c2 = E("div", "c" + (k2 === m ? " on" : "") + (fu ? " fu" : "")), gg2 = E("span", "gg");
        gs.slice(0, 5).forEach(function (g, i) { var n2 = mc[g.v][k2 - 1], w2 = E("span", "w"), b2 = E("i"); b2.style.background = cols[i]; b2.style.setProperty("--g", (n2 / top2).toFixed(3)); b2.appendChild(E("u", null, n2 ? String(n2) : "")); w2.appendChild(b2); gg2.appendChild(w2); });
        c2.appendChild(gg2); c2.appendChild(E("em", null, k2 + "월")); ch2.appendChild(c2); }
      var cw2 = E("div", "pgcw"); cw2.appendChild(ax2); cw2.appendChild(ch2); p2.appendChild(cw2); g0.appendChild(p2);
    }
    box.appendChild(g0);
    venIns(pgPanel("ven")); pgShow();
  };
  function venIns(p) {
    p.innerHTML = ""; var g = (VN.gs || []).filter(function (x) { return x.v === VN.sel; })[0];
    if (!g) { p.appendChild(E("div", "inote ipad", "업체를 고르면 그 업체 장비가 여기에 나옵니다")); return; }
    var st = VN.st, s0 = iSec(g.v, "");
    s0.appendChild(iRow("진행 중", g.ing.length, "", "대")); s0.appendChild(iRow("시작 전", g.pre.length, "", "대")); s0.appendChild(iRow(VN.m + "월 출하", g.om, g.om ? "g" : "", "대")); s0.appendChild(iRow("올해 출하", g.out.length, "", "대"));
    p.appendChild(s0);
    var nx = function (x) { return x.k.nxI >= 0 ? x.r[5][x.k.nxI] : "9999"; };
    var sec = function (title, arr, line) {
      if (!arr.length) return; var s = iSec(title, arr.length + "대");
      arr.forEach(function (x) { var r = x.r, who = String(r[2] || "").split(" · ").slice(1).join(" · "); s.appendChild(iItem(r[0], line(x.k, r) + (who ? " · " + who : ""), r[7] ? "긴급" : "", r[7] ? "u" : "", function () { try { openEquip(r[0]); } catch (e) {} })); });
      p.appendChild(s);
    };
    sec("진행 중", g.ing.slice().sort(function (a, b) { return ((b.r[7] || 0) - (a.r[7] || 0)) || (nx(a) < nx(b) ? -1 : 1); }), function (k) { return "지금 " + st[k.nowI][1] + nnWait(k) + (k.sd ? " · 출하 " + md(k.sd) : ""); });
    sec("시작 전", g.pre.slice().sort(function (a, b) { return nx(a) < nx(b) ? -1 : 1; }), function (k, r) { return k.nxI >= 0 ? st[k.nxI][1] + " " + md(r[5][k.nxI]) : "일정 없음"; });
    sec("올해 출하", g.out.slice().sort(function (a, b) { return a.k.sd < b.k.sd ? 1 : -1; }).slice(0, 30), function (k) { return "출하 " + md(k.sd); });
  }

  /* ── FT: 가운데 = 장비별 구동 기록 · 오른쪽 = 숫자 · 구동 시간 기록 칸 ── */
  PGR[13] = function (p) { ftIns(p); };
  var _rFt = window.renderFt;
  if (typeof _rFt === "function") window.renderFt = renderFt = function (soft) {
    var box = $("ft"), ae = D.activeElement, p = pgPanel(13);
    if (soft && ae && p.contains(ae) && ae.tagName === "INPUT" && ae.type !== "search") { FT.pend = true; return; }   // 오른쪽 칸에 입력 중이면 다시 그리지 않음
    var sy = window.pageYOffset;
    try { _rFt.apply(this, arguments); } catch (e) { console.error(e); return; }
    var vs = q(".ftvs, .zvs", box) || (box.firstChild && box.firstChild.tagName === "DIV" && /seg|vs/.test(box.firstChild.className) ? box.firstChild : null);
    var hx = q(".hx", box), fm = D.getElementById("ftform"), note = q(".zn", box), ms = hx ? q(".zms", hx) : null;
    var segs = null;
    if (vs) { var bs = qa("button", vs); if (bs.length > 1) { segs = E("div", "pseg"); bs.forEach(function (b) { var nb = E("button", /on/.test(b.className) ? "on" : "", b.textContent); nb.type = "button"; nb.onclick = function () { b.click(); }; segs.appendChild(nb); }); vs.parentNode.removeChild(vs); } }
    FT.hx = hx ? [].slice.call(qa(".tl>div", hx)).map(function (d) { return [q("span", d) ? q("span", d).textContent : "", q("b", d) ? q("b", d).firstChild.textContent : "", q("b small", d) ? q("b small", d).textContent : ""]; }) : [];
    FT.big = hx && q(".bg", hx) ? q(".bg", hx).firstChild.textContent : "";
    if (hx && hx.parentNode) hx.parentNode.removeChild(hx);
    if (note && note.parentNode) note.parentNode.removeChild(note);
    FT.note = note ? note.textContent : "";
    var rest = []; while (box.firstChild) { var c = box.firstChild; box.removeChild(c); if (c !== fm) rest.push(c); }
    var g = E("div", "pgw"); g.appendChild(pgHead("FT · Final Test", (ms ? ms.textContent : "DRY + FULL CYCLE 합계 " + FT_NEED + "시간 이상이면 OK") + " · 동탄 장비", segs));
    var w = E("div", "pcpane ftpg"); rest.forEach(function (c) { w.appendChild(c); }); g.appendChild(w); box.appendChild(g);
    FT.form = fm || null;
    ftIns(p); pgShow();
    if (soft) window.scrollTo(0, sy);
  };
  function ftIns(p) {
    var keep = FT.form; p.innerHTML = "";
    if (FT.big !== "" || (FT.hx && FT.hx.length)) {
      var s1 = iSec("FT 현황", "동탄 장비 · 1차 검수 후 ~ 출하 전");
      if (FT.big !== "") s1.appendChild(iRow("진행 중", FT.big, "", "대"));
      (FT.hx || []).forEach(function (x) { s1.appendChild(iRow(x[0], x[1], /OK/.test(x[0]) && x[0] !== "조건부 OK" ? "g" : /대기/.test(x[0]) && +x[1] ? "w" : "", x[2])); });
      p.appendChild(s1);
    }
    if (keep) { var s2 = E("div", "isec ift"); s2.appendChild(keep); p.appendChild(s2); }
    if (FT.note) p.appendChild(E("div", "inote ipad", FT.note));
  }

  /* ── PJ 전환: 가운데 = 관계도 · 진행 현황 · 제조 · 편집 로그 · 오른쪽 = 전체 진행 숫자 ── */
  PGR[12] = function (p) { pjIns(p); };
  var _rPj = window.renderPj;
  if (typeof _rPj === "function") window.renderPj = renderPj = function () {
    var box = $("pj");
    try { _rPj.apply(this, arguments); } catch (e) { console.error(e); return; }
    var hx = q(".hx", box), sg = q(".pjseg", box), w = q(".pjw", box), note = q(".pjnote", box), bk = q(".pjbk", box);
    var segs = null; if (sg) { var SUBK = ["map", "st", "mfg", "log"]; segs = E("div", "pseg"); qa("button", sg).forEach(function (b, i) { var nb = E("button", b.classList.contains("on") ? "on" : "", b.textContent); nb.type = "button"; nb.onclick = function () { PJ.sub = SUBK[i]; PJ.lim = 60; renderPj(); window.scrollTo(0, 0); }; segs.appendChild(nb); }); }
    var D0 = pjCached(), n = D0 ? (D0.projects || []).length : 0;
    var g = E("div", "pgw"); g.appendChild(pgHead("PJ 전환", (D0 ? n + "개 프로젝트 · " : "") + "생산관리팀 PJ 전환 자료 · 보기 전용", segs));
    if (bk) g.appendChild(bk);
    if (w) { var pn = E("div", "pcpane pjpg pj-" + PJ.sub); if (note) w.removeChild(note); pn.appendChild(w); g.appendChild(pn); } else { qa(":scope>*", box).forEach(function (c) { if (c !== hx && c !== sg) g.appendChild(c); }); }
    PJ.note = note ? note.textContent : "";
    box.innerHTML = ""; box.appendChild(g);
    pjIns(pgPanel(12)); pgShow();
  };
  function pjIns(p) {
    p.innerHTML = ""; var D0 = pjCached();
    if (!D0) { p.appendChild(E("div", "inote ipad", PJ.err ? "불러오지 못했습니다 · " + PJ.err : "불러오는 중입니다")); return; }
    var all = (D0.items || []).filter(function (r) { return r.k !== "스왑불가"; }), ok = all.filter(pjDone).length, ing = all.filter(function (r) { return r.st === "진행중"; }).length, wt = all.length - ok - ing, late = all.filter(pjLate).length;
    var s1 = iSec("전체 진행", (D0.projects || []).length + "개 프로젝트"), pc = all.length ? Math.round(ok / all.length * 100) : 0;
    var big = E("div", "ibig"); big.appendChild(E("b", null, String(pc))); big.appendChild(E("small", null, "% 완료")); s1.appendChild(big);
    var bar = E("div", "ipbar"); [["ok", ok], ["ing", ing], ["wait", wt]].forEach(function (x) { var i = E("i", x[0]); i.style.flex = String(x[1] || 0); bar.appendChild(i); }); s1.appendChild(bar);
    s1.appendChild(iRow("완료", ok, "g", "건")); s1.appendChild(iRow("진행중", ing, "", "건")); s1.appendChild(iRow("대기", wt, "d", "건")); s1.appendChild(iRow("납기 지남", late, late ? "r" : "d", "건"));
    var nx = all.filter(function (r) { return r.du && !pjDone(r) && r.du >= pjToday(); }).map(function (r) { return r.du; }).sort()[0];
    if (nx) s1.appendChild(iRow("가장 가까운 납기", pjMd(nx) + " · " + pjDtxt(pjDday(nx)), "", all.filter(function (r) { return r.du === nx && !pjDone(r); }).length + "건"));
    p.appendChild(s1);
    var s2 = iSec("프로젝트별", "누르면 진행 현황");
    (D0.projects || []).forEach(function (pr) { var its = pjItems(pr.c), dn = its.filter(pjDone).length, lt = its.filter(pjLate).length; s2.appendChild(iItem(String(pr.r || pr.c).split("_")[0], (pr.s ? pr.s + " · " : "") + (its.length ? "완료 " + dn + " / " + its.length : "자재 변동 없음"), lt ? "지남 " + lt : its.length ? Math.round(dn / its.length * 100) + "%" : "", lt ? "u" : "", pr.c && its.length ? function () { PJ.sub = "st"; PJ.f = { p: pr.c, k: "", st: "", q: "" }; PJ.lim = 60; renderPj(); window.scrollTo(0, 0); } : null)); });
    p.appendChild(s2);
    if (PJ.note) p.appendChild(E("div", "inote ipad", PJ.note));
  }

  /* ── 수입검사 · 부적합 · 입고 불출: 가운데 = 왼쪽 장비 목록 + 오른쪽 고른 장비 상세 · 오른쪽 칸 = 숫자 · 사업장 · 할 일 ──
   *  목록 · 상세 그리기는 휴대폰과 같은 코드 (같은 자료 · 같은 버튼) · 처음 열면 맨 위 장비를 바로 보여 줌 */
  var MDK = {
    insp: { k: 7, t: "수입검사", m: "품질팀 수입검사 관리대장 · 올해 B팀 장비", lt: "장비", mode: function () { return !!(window.IN && IN.ngv); }, setMode: function (v) { IN.ngv = v; }, auto: true },
    nc: { k: 8, t: "부적합", m: "품질팀 공정별 부적합 관리대장 · 처리 현황", lt: "장비", mode: function () { return !!(window.NC && NC.form); }, setMode: function (v) { NC.form = v; }, auto: true },
    mat: { k: 9, t: "입고 · 불출", m: "자재팀 입고 · 불출 현황 · 장비별 품목", lt: "장비 찾기", auto: false }
  };
  PGR[7] = PGR[8] = PGR[9] = function (p) { var id = { 7: "insp", 8: "nc", 9: "mat" }[window.cur]; if (MDK[id] && MDK[id].ins) MDK[id].ins(p); };
  // 오른쪽 칸으로 옮긴 입력 칸(근무시간 · FT)이 휴대폰 화면 모양을 그대로 쓰도록: '#hours …' · '#ft …' 규칙을 오른쪽 칸 이름으로 한 벌 더
  (function () {
    var map = [[/#hours(?![\w-])/g, '#pcinsp .ipg[data-k="3"]'], [/#ft(?![\w-])/g, '#pcinsp .ipg[data-k="13"]'], [/#srch(?![\w-])/g, '#pcinsp .ipg[data-k="srch"]']], out = [];
    function walk(rules, wrap) { [].forEach.call(rules || [], function (r) { try {
      if (r.cssRules && r.media) { var o = []; walk(r.cssRules, o); if (o.length) out.push("@media " + r.media.mediaText + "{" + o.join("") + "}"); return; }
      var st = r.selectorText; if (!st) return;
      var parts = st.split(",").map(function (p0) { var hit = null; map.forEach(function (m) { if (!hit && m[0].test(p0)) hit = m; m[0].lastIndex = 0; }); if (!hit) return ""; var p1 = p0.replace(hit[0], hit[1]); hit[0].lastIndex = 0; return /\]\s+\S/.test(p1.slice(p1.indexOf(hit[1]))) ? p1 : ""; }).filter(Boolean);
      if (parts.length) (wrap || out).push(parts.join(",") + "{" + r.style.cssText + "}");
    } catch (e) {} }); }
    [].forEach.call(D.styleSheets, function (sh) { try { if (sh.href) return; walk(sh.cssRules, null); } catch (e) {} });
    var tag = E("style"); tag.id = "pcxcl"; tag.textContent = out.join("\n"); D.head.appendChild(tag);
  })();
  function heroRows(hx, sec) {
    if (!hx) return;
    var pl = q(".pl", hx), bg = q(".bg", hx);
    if (bg && bg.firstChild) sec.appendChild(iRow(pl ? pl.textContent : "", bg.firstChild.textContent, "", q("small", bg) ? q("small", bg).textContent : ""));
    qa(".tl>div", hx).forEach(function (d) {
      var sp = q("span", d), b = q("b", d); if (!sp || !b) return;
      var r = iRow(sp.textContent, b.firstChild ? b.firstChild.textContent : "", d.classList.contains("r") ? "r" : "", q("small", b) ? q("small", b).textContent : "");
      if (typeof d.onclick === "function") { r.classList.add("tap"); if (d.classList.contains("on")) r.classList.add("on"); r.onclick = d.onclick; r.title = "누르면 목록을 이것만 거릅니다"; }
      sec.appendChild(r);
    });
  }
  splitPc = function (id, key, getEq, setEq, orig, empty) {
    var box = $(id), C = MDK[id]; if (!box || !C) return;
    var eq = getEq(), md = C.mode ? C.mode() : false, L = E("div", "pcpane mdL"), R = E("div", "pcpane mdR");
    try { setEq(""); if (C.setMode) C.setMode(false); orig(); } catch (e) { console.error(e); } finally { setEq(eq); if (C.setMode) C.setMode(md); }
    var tmp = E("div"); while (box.firstChild) tmp.appendChild(box.firstChild);
    if (C.auto && !eq && !md && !C.done && q(".il", tmp)) { var f0 = q(".il .ie", tmp); C.done = true; if (f0 && typeof f0.onclick === "function") { var y = window.pageYOffset; f0.onclick(); window.scrollTo(0, y); return; } }
    if (eq || md) {
      try { orig(); } catch (e2) { console.error(e2); }
      while (box.firstChild) R.appendChild(box.firstChild);
      qa(".ib, .sback", R).forEach(function (b) { if (/목록/.test(b.textContent)) b.parentNode.removeChild(b); });
    } else { var z = E("div", "mdz"); z.appendChild(E("b", null, "장비를 고릅니다")); z.appendChild(E("span", null, empty)); R.appendChild(z); }
    var hx = q(".hx", tmp), iq = q(".iq", tmp), so = q(".isort", tmp), sg = q(".iseg", tmp), ng = q(".ngent", tmp), nf = q(".nfbtn", tmp), hint = q(":scope>.hint", tmp);
    [hx, iq, so, sg, ng, nf, hint].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); });
    // 왼쪽 목록
    var lh = E("div", "pcph"); lh.appendChild(E("h2", null, C.lt)); var cn = qa(".il .ie", tmp).length; if (cn) lh.appendChild(E("span", "c", cn + "대"));
    lh.appendChild(E("span", "sp"));
    if (so) { var ps = E("div", "pseg sm"); qa("button", so).forEach(function (b) { var nb = E("button", b.classList.contains("on") ? "on" : "", b.textContent.replace(/순$/, "")); nb.type = "button"; nb.title = b.textContent; nb.onclick = function () { b.click(); qa("button", ps).forEach(function (x) { x.classList.toggle("on", x === nb); }); markSel(); }; ps.appendChild(nb); }); lh.appendChild(ps); so.style.display = "none"; tmp.appendChild(so); }
    L.appendChild(lh);
    var lb = E("div", "mdlb"); while (tmp.firstChild) lb.appendChild(tmp.firstChild); L.appendChild(lb);
    function markSel() { qa(".ie, .mtc, .mtlist button", lb).forEach(function (b) { var t = q("b", b); b.classList.toggle("pcsel", !!(t && eq && normQ(t.textContent) === normQ(eq))); }); }
    markSel();
    if (window.MutationObserver) new MutationObserver(markSel).observe(lb, { childList: true, subtree: true });
    // 머리
    var g = E("div", "pgw"); g.appendChild(pgHead(C.t, C.m, pgRight(iq)));
    var body = E("div", "mdg"); body.appendChild(L); body.appendChild(R); g.appendChild(body);
    box.appendChild(g); box.classList.add("mdw");
    if (eq && box._eq !== eq) { R.classList.remove("in"); void R.offsetWidth; R.classList.add("in"); }
    box._eq = eq;
    // 오른쪽 칸
    C.parts = { hx: hx, sg: sg, ng: ng, nf: nf, hint: hint };
    C.ins = function (p) {
      p.innerHTML = ""; var P = C.parts;
      if (P.sg) { var ss = E("div", "iseg"); qa("button", P.sg).forEach(function (b) { var nb = E("button", b.classList.contains("on") ? "on" : ""); nb.type = "button"; nb.appendChild(E("b", null, b.firstChild ? b.firstChild.textContent : b.textContent)); var sm = q("small", b); if (sm) nb.appendChild(E("small", null, sm.textContent)); nb.onclick = function () { b.click(); }; ss.appendChild(nb); }); ss.classList.add("two"); p.appendChild(ss); }
      var s1 = iSec(id === "insp" ? "수입검사 현황" : id === "nc" ? "부적합 현황" : "입고 · 불출", P.hx && q(".ch", P.hx) ? q(".ch", P.hx).textContent : "");
      heroRows(P.hx, s1); if (s1.childNodes.length > 1) p.appendChild(s1);
      if (P.nf || P.ng) { var s2 = iSec("바로 가기", ""); if (P.nf) s2.appendChild(iBtn(P.nf.textContent.trim(), function () { P.nf.click(); }, true)); if (P.ng) { var nb2 = iItem("NG 이력", q("small", P.ng) ? q("small", P.ng).textContent : "", qa(".bd", P.ng).map(function (x) { return x.textContent; }).join(" · "), md ? "on" : "", function () { P.ng.click(); }); s2.appendChild(nb2); } p.appendChild(s2); }
      if (id === "mat" && window.MT && MT.prj && MT.data && MT.data[MT.prj] && MT.data[MT.prj].rows) { var Rw = MT.data[MT.prj].rows, w = Rw.filter(mtWait).length, s3 = iSec(MT.prj, "고른 장비"); s3.appendChild(iRow("품목", Rw.length, "", "건")); s3.appendChild(iRow("미입고", w, w ? "w" : "g", "건")); if (MT.data[MT.prj].at) s3.appendChild(iRow("기준", MT.data[MT.prj].at, "d")); p.appendChild(s3); }
      if (P.hint) p.appendChild(E("div", "inote ipad", P.hint.textContent));
    };
    C.ins(pgPanel(C.k)); pgShow();
  };


  /* ── 장비 검색: 위 = 찾기 칸 · 가운데 = 왼쪽 결과(비우면 진행 중 장비) + 오른쪽 고른 장비 일정 · 오른쪽 칸 = 숫자 · 바로 가기 ──
   *  받아 둔 장비 목록 안에서 찾음 → 서버 요청 · 시트 읽기 없음 */
  var SRP = { f: "all", head: null };
  PGR.srch = function (p) { srIns(p); };
  var _pgKey0 = pgKey; pgKey = function () { if (!HM.on && appOn() && window.SR && SR.open && SR.ven == null && !SR.pr) return "srch"; return _pgKey0(); };
  var _rSr = window.renderSearch;
  if (typeof _rSr === "function") window.renderSearch = renderSearch = function () {
    if (!(window.SR && SR.open) || SR.ven != null || SR.pr) return _rSr.apply(this, arguments);
    try { srPc(); } catch (e) { console.error(e); return _rSr.apply(this, arguments); }
  };
  function srHead() {
    if (SRP.head) return SRP.head;
    var q0 = E("label", "pgq"); q0.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var ip = E("input"); ip.id = "pgq"; ip.type = "search"; ip.placeholder = "장비명 · 담당자 · 업체 · '다음 주 출하'처럼 말로도 찾습니다"; ip.setAttribute("autocomplete", "off"); ip.spellcheck = false;
    ip.oninput = function () { $("sq").value = ip.value; SR.sel = -1; SR.ven = null; SR.venBack = null; SR.pr = false; SR.prBack = false; renderSearch(); };
    ip.onkeydown = function (e) { if (e.key === "Escape") { if (ip.value) { ip.value = ""; ip.oninput(); } else closeSearch(); } if (e.key === "Enter") { var fj = q(".srj .sj.f", $("srch")); if (fj && !q("#srch .srt tbody tr")) { e.preventDefault(); fj.click(); } } };   // 🗣 바로 가기만 있으면 Enter = 첫 번째
    q0.appendChild(ip); q0.appendChild(E("kbd", null, "Esc"));
    var bk = E("button", "pgbtn", "뒤로"); bk.type = "button"; bk.title = "장비 검색을 열기 전 화면으로 돌아갑니다"; bk.onclick = function () { closeSearch(); };
    SRP.head = pgHead("장비 검색", "Backlog", pgRight(q0, bk)); var u2 = q(".pgup", SRP.head); if (u2) u2.parentNode.removeChild(u2); SRP.ip = ip; return SRP.head;
  }
  function srRows(idx, q, today) {
    var hits = [];
    if (q) {
      idx.rows.forEach(function (r, i) {
        var n = normQ(r[0]), sc = -1;
        if (n === q) sc = 0; else if (n.indexOf(q) === 0) sc = 1; else if (n.indexOf(q) >= 0) sc = 2;
        else if (r[12] && normQ(r[12]).indexOf(q) >= 0) sc = 2;
        else if (r[2] && normQ(r[2]).indexOf(q) >= 0) sc = 3;
        else if (r[6] && r[6].some(function (v) { return normQ(v[1]).indexOf(q) >= 0; })) sc = 4;
        if (sc >= 0) hits.push({ i: i, sc: sc, sn: rOk(r) ? 0 : 1 });   // 🔍 2026-12-08 성남 장비도 찾음 (같은 점수면 동탄 먼저)
      });
      try { srRel(idx, hits, rAll); } catch (eR) {}   // 🚚 2026-12-04 대체 프로젝트로 이어진 장비도 같이
    } else {
      idx.rows.forEach(function (r, i) {
        if (venInfo(r, idx.stages, today).st === "out") return;
        if (!rOk(r)) return;
        var f = SRP.f;
        if (f === "u" && !r[7]) return; if (f === "un" && r[3]) return;
        hits.push({ i: i, sc: 0 });
      });
    }
    var nd = function (h) { var nx = eqNext(idx.rows[h.i], idx.stages, today); return nx && !nx.done ? nx.d : "9999"; };
    hits.sort(function (a, b) { if (a.sc !== b.sc) return a.sc - b.sc; if ((a.sn || 0) !== (b.sn || 0)) return (a.sn || 0) - (b.sn || 0); var da = nd(a), db = nd(b); return da < db ? -1 : da > db ? 1 : 0; });
    return hits;
  }
  function srPc() {
    if (SR.want && SR.idx && SR.idx.rows) { var wq = normQ(SR.want), wi = -1; SR.idx.rows.forEach(function (r, k) { if (wi < 0 && normQ(r[0]) === wq) wi = k; }); if (wi >= 0) SR.sel = wi; SR.want = ""; }
    var box = $("srch"), hadF = SRP.ip && D.activeElement === SRP.ip, cp = hadF ? SRP.ip.selectionStart : 0; var idx = SR.idx, today = ymdLocal(), qv = $("sq").value, qq = normQ(qv);
    var hd = srHead(); if (SRP.ip.value !== qv && D.activeElement !== SRP.ip) SRP.ip.value = qv;
    // ⌨ 2026-12-08 입력 칸이 든 머리는 떼지 않고 아래만 다시 그림 (떼었다 붙이면 한글 조합이 끊겨 'ㄷㅏㅇㅡㅁ'처럼 풀렸음)
    var g = SRP.g || (SRP.g = E("div", "pgw"));
    if (g.parentNode !== box) { box.innerHTML = ""; box.appendChild(g); } else [].slice.call(box.childNodes).forEach(function (n) { if (n !== g) box.removeChild(n); });
    [].slice.call(g.childNodes).forEach(function (n) { if (n !== hd) g.removeChild(n); }); if (hd.parentNode !== g) g.insertBefore(hd, g.firstChild);
    var mt = q(".pgm>span:first-child", hd); if (mt) mt.textContent = idx ? srCount(idx) + (idx.built ? " · " + idx.built + " 기준" : "") : "";
    if (hadF && D.activeElement !== SRP.ip) { try { SRP.ip.focus(); SRP.ip.setSelectionRange(cp, cp); } catch (e) {} }
    if (!idx) { g.appendChild(E(SR.err ? "div" : "div", SR.err ? "warn" : "pcempty", SR.err || "장비 목록을 불러오는 중입니다 (처음 한 번만)")); srIns(pgPanel("srch")); pgShow(); return; }
    var SI = { on: false }; try { if (qq) SI = srIntent(qv, idx, today, rOk); } catch (eSi) { console.error(eSi); }   // 🗣 2026-12-07 말로 찾기
    var LS = SI.on && SI.list ? SI.list : null, onlyJ = SI.on && !LS && !normQ(SI.rest);
    if (SI.on && !LS) qq = normQ(SI.rest);
    var hits = LS ? LS.hits : onlyJ ? [] : srRows(idx, qq, today);
    var wantI = SR.sel; SR.sel = -1;   // 검색 화면은 목록만 · 장비는 누르면 창으로
    var L = E("div", "pcpane srt");
    if (SI.on && SI.jumps.length) { var jr = srJumpRow(SI.jumps); jr.classList.add("pc"); g.appendChild(jr); }
    var lh = E("div", "pcph"); lh.appendChild(E("h2", null, LS ? LS.title : qq ? "찾은 장비" : onlyJ ? "바로 가기" : "진행 중 장비")); lh.appendChild(E("span", "c", onlyJ ? "Enter를 누르면 첫 번째로 갑니다" : hits.length + "대" + (LS ? " · 날짜 빠른 순" : ""))); lh.appendChild(E("span", "sp"));
    if (!qq && !LS && !onlyJ) { var ps = pgSeg([["all", "전체"], ["u", "긴급"], ["un", "미지정"]], /^(u|un)$/.test(SRP.f) ? SRP.f : "all", function (k) { SRP.f = k; renderSearch(); }); ps.classList.add("sm"); lh.appendChild(ps); }
    L.appendChild(lh);
    if (onlyJ) { g.appendChild(E("div", "srjn", "누르거나 Enter를 누르면 첫 번째 화면으로 바로 갑니다 · 장비를 찾으려면 장비명 · 담당자 · 업체를 같이 씁니다")); L = null; }
    else if (!hits.length) L.appendChild(E("div", "pcempty", LS ? "이 기간에 " + LS.label + " 일정이 잡힌 장비가 없습니다" : qq ? "'" + qv.trim() + "' 장비를 찾지 못했습니다" : "조건에 맞는 장비가 없습니다"));
    else {
      var shI = -1; idx.stages.forEach(function (s0, j) { if (s0[0] === "ship") shI = j; });
      var lk = LS ? LS.k : shI, lLab = LS ? stName(idx.stages[LS.k]) : "출하";
      var t = tb0([["PROJECT NO.", ""], ["TYPE", ""], ["팀", "", "64px"], ["지금 공정", ""], ["다음 공정", ""], ["자리", "", "70px"], ["업체 · 담당", ""], [lLab, "nm", LS ? "96px" : "64px"], ["남은 날", "nm", "84px"]]);
      hits.slice(0, 200).forEach(function (h, k) {
        var r = idx.rows[h.i], nn = eqNowNext(r, idx.stages, today), sd = lk >= 0 ? r[5][lk] : "", dd = sd ? dday(sd) : null, tr = E("tr", "r" + (r[7] ? " u" : "")); tr.style.setProperty("--ri", Math.min(k, 30));
        var c1 = td(tr, "", "pn"); c1.textContent = r[0]; if (r[7]) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } var sn1 = snTag(r); if (sn1) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(sn1); }
        td(tr, r[1], "mut"); td(tr, pill(r[3] ? r[3] + "팀" : "미지정", r[3] === "B" ? "b" : r[3] ? "" : "w"));
        td(tr, nn.nowI >= 0 ? stName(idx.stages[nn.nowI]) + nnWait(nn) : "시작 전", nn.nowI >= 0 ? "b" : "mut");
        var nx = td(tr, nn.nxI >= 0 ? stName(idx.stages[nn.nxI]) + " " : "-", "mut"); if (nn.nxI >= 0) nx.appendChild(E("small", null, md(r[5][nn.nxI])));
        td(tr, r[4] ? locTxt(r[4]).replace(/^동탄\s*/, "") : "-", "mut"); td(tr, eqNm(r[2] || ""), "mut"); td(tr, sd ? md(sd) : "-", "nm");
        var tdd = td(tr, "", "nm"); tdd.textContent = ""; if (dd != null) tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? (LS && LS.label !== "출하" ? "지남" : "출하됨") : "D-" + dd)); else tdd.appendChild(E("span", "mut", lLab + " 미정"));
        tr.onclick = function () { eqModal(r); };
        t[1].appendChild(tr);
      });
      var w = E("div", "srw"); w.appendChild(t[0]); L.appendChild(w);
      if (hits.length > 200) L.appendChild(E("div", "xnote", "외 " + (hits.length - 200) + "대 · 더 쳐서 좁힙니다"));
      L.appendChild(E("div", "xnote", "줄을 누르면 창이 열리고 그 장비 공정 일정 · 담당 · 업로드가 나옵니다"));
    }
    if (L) g.appendChild(L);
    if (wantI >= 0 && idx.rows[wantI]) eqModal(idx.rows[wantI]);
    SRP.q = qq; srIns(pgPanel("srch")); pgShow();
  }
  function srDet(R, idx, today) {
    R.innerHTML = "";
    if (SR.sel < 0 || !idx.rows[SR.sel]) { var z = E("div", "mdz"); z.appendChild(E("b", null, "장비를 고릅니다")); z.appendChild(E("span", null, "왼쪽에서 장비를 누르면 여기에 공정 일정 · 담당 · 업로드가 나옵니다")); R.appendChild(z); return; }
    try { renderEquipDetail(R, idx.rows[SR.sel], idx.stages, today, false); } catch (e) { console.error(e); }
    qa(".sback", R).forEach(function (b) { if (/목록|결과/.test(b.textContent) && !/업체|필터/.test(b.textContent)) b.parentNode.removeChild(b); });
    R.classList.remove("in"); void R.offsetWidth; R.classList.add("in");
  }
  /* ⚙️ 2026-12-14 설정 창 (PC 전용 설계): 왼쪽 묶음 · 오른쪽 항목 줄 (이름 · 설명 | 값 · 버튼) — 예전엔 폰 메뉴 카드를 그대로 2칸으로 보여 줬음
   *  각 버튼이 여는 창(관리자 PIN · 공지 · 팀원 · 알림 현황 · Developer)은 그대로 쓰고, 그 창의 '설정으로'를 누르면 이 창으로 돌아옴 */
  var SET = { sec: "me" };
  window.openMenu = openMenu = function (secK) {
    try { closeMenu(); } catch (e0) {}
    var old = D.getElementById("pcset"); if (old) old.parentNode.removeChild(old);
    if (typeof secK === "string") SET.sec = secK;
    var adm = false, dev = false; try { adm = noticeIsAdmin(); } catch (e) {} try { dev = !!rsDev(); } catch (e) {}
    var SECS = [["me", "내 정보"], ["noti", "알림"]].concat(adm || dev ? [["adm", "관리"]] : []).concat([["app", "앱 정보"], ["dev", "개발자"]]);
    if (!SECS.some(function (s) { return s[0] === SET.sec; })) SET.sec = "me";
    var ov = E("div"); ov.id = "pcset";
    var bx = E("div", "sw"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "설정"); ov.appendChild(bx);
    var hd = E("div", "sh"); hd.appendChild(E("h3", null, "설정")); var xb = E("button", "sx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var mid = E("div", "sm"), nav = E("nav", "sn"), pane = E("div", "sp"); mid.appendChild(nav); mid.appendChild(pane); bx.appendChild(mid);
    SECS.forEach(function (s) { var b = E("button", SET.sec === s[0] ? "on" : "", s[1]); b.type = "button"; b.onclick = function () { SET.sec = s[0]; draw(); qa("button", nav).forEach(function (x) { x.classList.toggle("on", x === b); }); }; nav.appendChild(b); });
    var nid = E("div", "sid"); nid.appendChild(E("span", null, "이 기기")); nid.appendChild(E("b", null, "기기-" + devId())); nav.appendChild(nid);
    function go(fn, ovId) { close(true); try { mnBackHide(); } catch (e) {} fn(); if (ovId) try { mnBackShow(ovId); } catch (e2) {} }
    function row(t, desc, right) {
      var r = E("div", "sr"), l = E("div", "sl"); l.appendChild(E("b", null, t)); if (desc) l.appendChild(E("p", null, desc)); r.appendChild(l);
      var rr = E("div", "sv"); (Array.isArray(right) ? right : [right]).forEach(function (x) { if (!x) return; rr.appendChild(typeof x === "string" ? E("span", null, x) : x); }); r.appendChild(rr); return r;
    }
    function btn(t, fn, pri) { var b = E("button", "sb" + (pri ? " pri" : ""), t); b.type = "button"; b.onclick = fn; return b; }
    function tag(t, cls) { return E("em", "st" + (cls ? " " + cls : ""), t); }
    function draw() {
      pane.innerHTML = ""; var k = SET.sec, title = SECS.filter(function (s) { return s[0] === k; })[0][1];
      pane.appendChild(E("h4", null, title));
      if (k === "me") {
        var lv = "보기"; try { lv = adminOn() ? "관리자 모드" : sget("editPin") ? "편집 권한" : viewOnly() ? "보기 전용" : "보기"; } catch (e) {}
        pane.appendChild(row("이름", "이름이 틀렸으면 " + DEV_NAME + "에게 말합니다.", [E("strong", null, myName() || "이름 미선택"), tag("고정")]));
        pane.appendChild(row("권한", "편집 권한이 있으면 근무시간 · 업로드 · 기록을 저장합니다.", tag(lv, lv === "보기" || lv === "보기 전용" ? "" : "ok")));
        if (viewOnly()) pane.appendChild(row("편집 PIN으로 바꾸기", "B팀원은 편집 PIN으로 바꾸면 저장할 수 있습니다.", btn("바꾸기", function () { go(voToEdit); })));
        var lm = Math.round(LOCK_MS / 60000);
        pane.appendChild(row("로그인 유지", keep() ? "이 PC를 기억합니다. 다음에 열면 개인 PIN만 넣습니다." : "창을 닫으면 로그아웃됩니다.", tag(keep() ? "이 PC 기억" : "창을 닫으면 로그아웃")));
        pane.appendChild(row("자동 잠금", (lm >= 60 ? "1시간" : lm + "분") + " 동안 쓰지 않으면 잠깁니다. 꾸미기에서 바꿉니다.", btn("지금 잠그기", function () { close(true); lockNow("잠갔습니다. 개인 PIN을 다시 넣습니다."); })));
        pane.appendChild(row("로그아웃", "이 PC에 저장된 로그인을 지우고 이름 고르기부터 다시 합니다.", btn("로그아웃", function () { close(true); logoutNow(); })));
      } else if (k === "noti") {
        var on = false; try { on = pushOn(); } catch (e) {}
        var perm = "지원 안 함"; try { perm = !window.Notification ? "지원 안 함" : Notification.permission === "granted" ? "허용됨" : Notification.permission === "denied" ? "차단됨" : "아직 안 물어봄"; } catch (e) {}
        // 🔒 2026-12-14 알림은 끌 수 없음: 켜져 있으면 상태만 · 꺼져 있으면 켜기 버튼만
        pane.appendChild(row("앱 알림", on ? "공지 · 일정 변경 · 업로드 알림을 이 PC로 받습니다. 알림은 끌 수 없습니다." : "B팀 알림은 꼭 켜 둡니다. 켜면 공지 · 일정 변경 · 업로드 알림을 이 PC로 받습니다.", [tag(on ? "켜짐" : "꺼짐", on ? "ok" : "bad"), !on && typeof ONESIGNAL_APP_ID !== "undefined" && ONESIGNAL_APP_ID ? btn("알림 켜기", function () { go(openPush, "pushov"); }, true) : null]));
        pane.appendChild(row("브라우저 권한", perm === "차단됨" ? "브라우저 주소창 왼쪽 자물쇠 표시에서 알림을 허용으로 바꿉니다." : "브라우저가 이 사이트의 알림을 허용했는지입니다.", tag(perm, perm === "허용됨" ? "ok" : perm === "차단됨" ? "bad" : "")));
      } else if (k === "adm") {
        var ao = false; try { ao = adminOn(); } catch (e) {}
        if (adm) {
          var sw = E("button", "tg" + (ao ? " on" : "")); sw.type = "button"; sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", ao ? "true" : "false"); sw.setAttribute("aria-label", "관리자 모드"); sw.appendChild(E("i"));
          sw.onclick = function () { if (adminOn()) { adminOff(); toast("관리자 모드를 껐습니다"); draw(); } else go(function () { openAdminGate("mode"); }, "apov"); };
          pane.appendChild(row("관리자 모드", ao ? "켜져 있습니다. 오늘 자정에 저절로 꺼집니다." : "관리자 PIN을 넣으면 오늘 자정까지 켜집니다.", sw));
          pane.appendChild(row("공지 보내기", "B팀 전체에 앱 알림으로 공지를 보냅니다. 밤에는 다음 근무일 아침으로 미룰 수 있습니다.", btn("공지 쓰기", function () { go(function () { openAdminGate("notice"); }, "apov"); })));
        }
        pane.appendChild(row("팀원 관리", dev ? "팀원 추가 · 퇴사 · 팀 이동을 합니다." : "새 팀원을 추가합니다.", btn("팀원 관리", function () { if (adminOn() || rsDev()) go(openRoster, "rsov"); else go(function () { openAdminGate("roster"); }, "apov"); })));
        if (adm && typeof ONESIGNAL_APP_ID !== "undefined" && ONESIGNAL_APP_ID) pane.appendChild(row("알림 현황", "팀원마다 앱 알림을 켰는지 봅니다.", btn("보기", function () { go(openPushStatus); })));
      } else if (k === "app") {
        pane.appendChild(row("버전", "새 버전이 나오면 30초 안에 자동으로 바뀝니다. 글을 적는 중이면 다 적은 뒤에 바뀝니다.", [E("strong", null, "v" + APP_VER.slice(5).replace("-", ".")), IS_TEST ? tag("테스트") : null]));
        pane.appendChild(row("앱 새로 불러오기", "화면이 이상하거나 최신 내용이 안 보일 때 누릅니다. 입력 중인 내용은 사라집니다.", btn("새로 불러오기", function () { location.reload(); })));
        pane.appendChild(row("바뀐 점", "최근 업데이트에서 바뀐 내용입니다.", null));
        var ul = E("ul", "snotes"); (APP_HISTORY || []).slice(0, 6).forEach(function (h) { var li = E("li"); li.appendChild(E("b", null, "v" + String(h[0]).slice(5).replace("-", "."))); var p = E("div"); (h[1] || []).forEach(function (t) { p.appendChild(E("p", null, String(t).replace(EMO, "").trim())); }); li.appendChild(p); ul.appendChild(li); }); pane.appendChild(ul);
      } else if (k === "dev") {
        pane.appendChild(row("Developer", "개발자 PIN으로 들어갑니다. 기기 · 이름 관리와 서버 점검을 합니다.", btn("열기", function () { go(function () { openAdminGate("dev"); }, "apov"); })));
        pane.appendChild(row("이 기기 번호", "문제가 생기면 이 번호를 " + DEV_NAME + "에게 알려 줍니다.", E("strong", null, "기기-" + devId())));
        // 🙈 2027-01-01 팀 전체 메뉴 숨기기: 고른 화면은 팀원 모두의 PC 왼쪽 메뉴 · 폰 더보기에서 빠짐 (찾기로는 계속 열림) · 개발자 모드에선 '팀 숨김' 표시로 보임
        var dvp = ""; try { dvp = rsDev(); } catch (eDp) {}
        var tm = E("div", "tmhw"); tm.appendChild(E("h4", null, "팀 전체 메뉴 숨기기"));
        tm.appendChild(E("p", null, dvp ? "고른 화면은 팀원 모두의 메뉴(PC 왼쪽 메뉴 · 폰 더보기)에서 빠집니다 · 개발자 메뉴에서도 빠지고 여기서 풀면 다시 보입니다 · 바로 저장됩니다" : "Developer를 먼저 열면 고를 수 있습니다 (개발자 PIN)"));
        if (dvp) {
          var tl = E("div", "tmhl"), seen = {}, busy = false, msg = E("span", "tmhm");
          NAV.forEach(function (g) { g[1].forEach(function (x) { var k0 = String(x[0]); if (k0 === "home" || seen[k0]) return; seen[k0] = 1;
            var lb = E("label", "tmhi"), cb = E("input"); cb.type = "checkbox"; cb.checked = tmhOn(k0); lb.appendChild(cb); lb.appendChild(E("span", null, x[1])); lb.appendChild(E("em", null, g[0]));
            cb.onchange = function () {
              if (busy) { cb.checked = !cb.checked; return; }
              var next = TMH.slice(), j = next.indexOf(k0); if (cb.checked && j < 0) next.push(k0); if (!cb.checked && j >= 0) next.splice(j, 1);
              busy = true; tl.classList.add("busy"); msg.textContent = "저장하는 중입니다"; msg.className = "tmhm";
              call("setTeamMenuHide", [{ dev: rsDev(), keys: next }]).then(function (r) {
                busy = false; tl.classList.remove("busy");
                if (r && r.ok) { tmhSet(r.keys); msg.textContent = x[1] + (cb.checked ? " 화면을 팀 전체 메뉴에서 숨겼습니다" : " 화면을 다시 보이게 했습니다"); msg.className = "tmhm ok"; }
                else { cb.checked = !cb.checked; try { rsDevBad(r); } catch (eB) {} msg.textContent = (r && r.error) || "저장하지 못했습니다"; msg.className = "tmhm bad"; }
              }, function () { busy = false; tl.classList.remove("busy"); cb.checked = !cb.checked; msg.textContent = "저장하지 못했습니다 · 연결을 확인합니다"; msg.className = "tmhm bad"; });
            };
            tl.appendChild(lb); }); });
          tm.appendChild(tl); tm.appendChild(msg);
        } else tm.appendChild(btn("Developer 열기", function () { go(function () { openAdminGate("dev"); }, "apov"); }, true));
        pane.appendChild(tm);
      }
      pane.scrollTop = 0;
    }
    draw();
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    function close(now) { D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, now ? 0 : 200); }
    xb.onclick = function () { close(); }; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
    setTimeout(function () { try { q("button.on", nav).focus({ preventScroll: true }); } catch (e) {} }, 40);
  };
  try { var ttB = $("ttlbtn"); if (ttB) ttB.onclick = function () { openMenu(); }; } catch (eT) {}   // 제목 버튼이 예전 메뉴 함수를 직접 물고 있어서 새 설정 창으로 바꿔 줌
  try { D.getElementById("pcmenu").onclick = function () { openMenu(); }; } catch (eM) {}

  /* 대체 프로젝트: 장비 이름이 보이는 모든 곳에 '대체 ○○' 꼬리표 (Backlog에 있을 때만 · 서버 요청 없음 · 받아 둔 장비 목록으로) */
  var AM = { I: null, m: null };
  function altMap() { var I = window.SR && SR.idx; if (!I || !I.rows) return null; if (AM.I !== I) { var m = {}; I.rows.forEach(function (r) { if (r[12]) m[normQ(r[0])] = String(r[12]).trim(); }); AM = { I: I, m: m }; } return AM.m; }
  var ALT_SEL = "td.pn, span.pn, .bcd .bn, .vq>b, .ili .t>b, .srt td.pn, #pcftp .fit b, #pcftm .fmh h3, .pcdet h2, .pcdet h3";
  function altScan(root) {
    var m = altMap(); if (!m) return; root = root || D.body;
    var L = root.matches && root.matches(ALT_SEL) ? [root] : []; L = L.concat(qa(ALT_SEL, root));
    L.forEach(function (el) {
      if (el._alt || el.closest("#pchg,.pchg")) return; var tn = ""; for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) { tn = c.nodeValue; break; }
      if (!tn) return; el._alt = 1; var v = m[normQ(tn)]; if (!v) return;
      var t = E("span", "pcalt", "대체 " + v); t.title = "대체 프로젝트 " + v; el.appendChild(t);
    });
  }
  (function () {
    var pend = [], sch = false;
    function run() { sch = false; var L = pend; pend = []; L.forEach(function (n) { if (n.nodeType === 1 && n.isConnected) try { altScan(n); } catch (e) {} }); }
    try { new MutationObserver(function (ms) { ms.forEach(function (m0) { m0.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !(n.classList && n.classList.contains("pcalt"))) pend.push(n); }); }); if (!sch && pend.length) { sch = true; requestAnimationFrame(run); } }).observe(D.body, { childList: true, subtree: true }); } catch (e) {}
    var lastI = null; setInterval(function () { var I = window.SR && SR.idx; if (I && I !== lastI) { lastI = I; qa(".pcalt").forEach(function (x) { x.parentNode && (x.parentNode._alt = 0, x.parentNode.removeChild(x)); }); qa(ALT_SEL).forEach(function (x) { x._alt = 0; }); altScan(D.body); } }, 2000);   // 장비 목록이 새로 오면 한 번 다시
  })();
  /* 장비 창: 어디서 장비를 눌러도 화면을 넘기지 않고 가운데 창으로 (공정 흐름 · 담당 · 업로드 · PJ 전환) */
  var STN = { mat: "자재불출", frameIn: "FRAME 입고", wire: "FRAME 배선", module: "Module 작업", io: "I/O CHECK", lv1: "1차 LEVEL", insp1: "1차검수(DRY)", done: "제조완료", qc: "QC검수", acm: "ACM검수", pack: "PACKING", ship: "출하" };
  function stName(s) { return (s && STN[s[0]]) || (s ? s[1] : ""); }
  var _openEq = window.openEquip;
  window.openEquip = openEquip = function (name) {
    var go = function () { var idx = SR.idx, k = normQ(name), r = null; if (idx && idx.rows) idx.rows.forEach(function (x) { if (!r && normQ(x[0]) === k) r = x; }); if (r) { eqModal(r); return true; } return false; };
    if (go()) return;
    if (!SR.idx) { loadEquipIndex(false).then(function () { if (!go()) _openEq(name); }); return; }
    _openEq(name);
  };
  /* 2026-12-01 업로드 완료 처리 (PC 전용 창 · 장비 창과 같은 모양) — 저장은 폰과 같은 처리(cfgo)를 그대로 씀 */
  var _oc = window.openConfirm;
  if (typeof _oc === "function") window.openConfirm = openConfirm = function (it, s) { try { return cfModal(it, s); } catch (e) { console.error(e); return _oc.apply(this, arguments); } };
  /* ───────── 연장근로 신청서 (토/일/휴일) · 2026-12-01
   *  날짜 · 시간 · 사유만 넣으면 전자결재에 붙여 넣을 제목 · 본문(표 그대로)을 만들어 줌
   *  본문 서식은 기결문서의 실제 신청서와 같게 · 결재는 각자 전자결재에서 상신 (앱은 서버에 아무것도 쓰지 않음) */
  var OTK = function () { return "pcOT_" + (myName() || ""); };
  function otLoad() { try { return JSON.parse(localStorage.getItem(OTK()) || "{}") || {}; } catch (e) { return {}; } }
  function otSaveP(o) { try { localStorage.setItem(OTK(), JSON.stringify(o)); } catch (e) {} }
  function otHoli(k) { try { return (window.KR_HOLI || {})[k] || ""; } catch (e) { return ""; } }
  function otOff(k) { var w = dowOf(k); return w === 0 || w === 6 || !!otHoli(k); }
  function otNextOff() { var k = addY(todayY(), 1); for (var i = 0; i < 14; i++) { if (otOff(k)) return k; k = addY(k, 1); } return addY(todayY(), 1); }
  function otMin(s) { var m = String(s || "").match(/(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : 0; }
  function otHm(m) { return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); }
  function otLab(m) { var h = Math.floor(m / 60), mm = m % 60; return ("0" + h).slice(-2) + "시" + (mm ? mm + "분" : ""); }
  function otNum(v) { v = Math.round(v * 100) / 100; return String(v); }
  var OT_BRK = [[720, 780, "점심시간 및 휴게시간"], [1080, 1110, "휴게시간"]];
  function otRows(st, en) {   // 시간 테이블 줄: 1시간씩 · 점심 12~13시 · 저녁 18시~18시30분은 휴게
    var out = [], t = st, guard = 0;
    while (t < en && guard++ < 60) {
      var b = null; OT_BRK.forEach(function (x) { if (t >= x[0] && t < x[1]) b = x; });
      if (b) { var e0 = Math.min(b[1], en); out.push({ a: t, b: e0, brk: b[2] }); t = e0; continue; }
      var nx = Math.min(t + 60, en); OT_BRK.forEach(function (x) { if (x[0] > t && x[0] < nx) nx = x[0]; });
      out.push({ a: t, b: nx }); t = nx;
    }
    return out;
  }
  function otWork(rows) { return rows.reduce(function (s, r) { return s + (r.brk ? 0 : r.b - r.a); }, 0) / 60; }
  function otCell(name, k) {   // 앱 근무시간 기록 (그 달 표) → 숫자 · 휴가 글자 · 빈칸 · 없으면 null
    try {
      var ym = k.slice(0, 7), day = +k.slice(8, 10), G = window.H && H.meta && H.meta.grid, ty = String((H.meta && H.meta.today) || "").slice(0, 4);
      var g = G && G.rows && (G.ym ? G.ym === ym : (+G.m === +k.slice(5, 7) && ty === k.slice(0, 4))) ? G : (hpgAll() || {})[ym];
      var r = g && g.rows && g.rows[name]; return r ? String((r.v || [])[day - 1] || "").trim() : null;
    } catch (e) { return null; }
  }
  function otWeek(k) { var w = dowOf(k), mon = addY(k, -((w + 6) % 7)), a = []; for (var i = 0; i < 7; i++) a.push(addY(mon, i)); return a; }
  function otDw(k) { return WDK[dowOf(k)]; }
  // 본문 HTML (기결문서 서식 그대로 · 붙여 넣으면 표 · 색 · 글꼴이 같게 들어감)
  var OTS = {
    p: "margin:0px;line-height:21.3333px;text-indent:0pt;vertical-align:baseline;letter-spacing:0pt;font-size:10pt;text-align:center;word-break:keep-all;font-family:돋움체;color:rgb(0, 0, 0);",
    pl: "margin:0px 0px 0px 40px;letter-spacing:0pt;text-indent:0pt;line-height:1.5;text-align:justify;vertical-align:baseline;font-size:10pt;word-break:keep-all;font-family:돋움체;color:rgb(0, 0, 0);",
    f: "font-family:'맑은 고딕', monospace;",
    tb: "margin:0px 0px 0px 40px;padding:0px;border-collapse:collapse;border-spacing:0px;font-size:12px;word-break:normal;table-layout:fixed;color:rgb(0, 0, 0);font-family:굴림;background-color:rgb(255, 255, 255);overflow-wrap:break-word;",
    td: "margin:0px;padding:2px 8px;border-collapse:collapse;border-spacing:0px;border:1px solid rgb(0, 0, 0);",
    hd: "background:rgb(179, 197, 243);"
  };
  function otEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function otTd(txt, w, h, head, big) { return '<td valign="middle" style="' + OTS.td + 'width:' + w + 'px;height:' + h + 'px;' + (head ? OTS.hd : "") + '"><p style="' + OTS.p + '"><span style="' + OTS.f + (big ? "font-size:11pt;" : "") + '">' + (txt === "" || txt == null ? "&nbsp;" : txt) + '</span></p></td>'; }
  function otHtml(S) {
    var o = [], days = otWeek(S.date), cum = 0, f = OTS.f;
    o.push('<p style="' + OTS.p + '"><span style="font-size:20pt;font-family:\'맑은 고딕\';"><br></span></p>');
    o.push('<p style="' + OTS.p + '"><span style="font-size:20pt;font-family:\'맑은 고딕\';">연장근로 신청서(토/일/휴일)</span></p>');
    o.push('<p style="' + OTS.p + 'line-height:53.3333px;font-size:25pt;"><span style="' + f + 'font-size:25pt;">&nbsp;</span></p>');
    o.push('<p style="' + OTS.pl + 'line-height:21.3333px;"><span style="font-size:11pt;' + f + '">1. 주 근로시간</span></p>');
    o.push('<table style="' + OTS.tb + 'width:719px;"><colgroup><col style="width:129px;">' + "<col style=\"width:84px;\">".repeat(7) + '</colgroup><tbody>');
    o.push('<tr style="height:47px;">' + otTd("구분", 112, 42, 1) + "월화수목금토일".split("").map(function (w) { return otTd(w, 67, 42, 1); }).join("") + '</tr>');
    var hr = [], cr = [];
    days.forEach(function (k, i) { var v = S.week[i]; if (v === "" || v == null || isNaN(+v)) { hr.push(""); cr.push(""); } else { cum += +v; hr.push(otNum(+v)); cr.push(otNum(cum)); } });
    o.push('<tr style="height:47px;">' + otTd("근로시간", 112, 44) + hr.map(function (v) { return otTd(v, 67, 44); }).join("") + '</tr>');
    o.push('<tr style="height:52px;"><td valign="middle" style="' + OTS.td + 'width:112px;height:49px;"><p style="' + OTS.p + '"><span style="' + f + '">누적</span></p><p style="' + OTS.p + '"><span style="' + f + '">근로시간</span></p></td>' + cr.map(function (v) { return otTd(v, 67, 49); }).join("") + '</tr>');
    o.push('</tbody></table>');
    o.push('<p style="' + OTS.pl + 'line-height:32px;font-size:15pt;margin:0px;"><span style="' + f + '">&nbsp;</span></p>');
    o.push('<p style="' + OTS.pl + 'line-height:21.3333px;"><span style="font-size:11pt;' + f + '">2. 연장근무</span></p>');
    var li = function (a, b) { o.push('<p style="' + OTS.pl + '"><span style="' + f + 'font-size:11pt;">&nbsp; &nbsp;- ' + a + (b != null ? ": " + otEsc(b) : "") + '</span></p>'); };
    li("연장 근무일", S.date.slice(2, 4) + "." + S.date.slice(5, 7) + "." + S.date.slice(8, 10) + "(" + otDw(S.date) + ")");
    li("연장 근무 사유", S.why);
    li("주요 업무내용(시간 테이블)");
    o.push('<p style="' + OTS.pl + '"><span style="' + f + 'font-size:11pt;">&nbsp; &nbsp; &nbsp;12시~13시: 휴게시간 표기, 18시~18시30분: 휴게시간 표기</span></p>');
    o.push('<table style="' + OTS.tb + 'width:712px;"><colgroup><col style="width:164px;"><col style="width:364px;"><col style="width:183px;"></colgroup><tbody>');
    o.push('<tr style="height:36px;">' + otTd("구분", 147, 31, 1) + otTd("업무내용", 347, 31, 1) + otTd("비고", 166, 31, 1) + '</tr>');
    S.rows.forEach(function (r) { o.push('<tr style="height:27px;">' + otTd(otEsc(r.lab || (otLab(r.a) + " ~ " + otLab(r.b))), 147, 22) + otTd(otEsc(r.brk || r.job || S.why), 347, 22, 0, !r.brk) + otTd(otEsc(r.note || ""), 166, 22) + '</tr>'); });
    o.push('</tbody></table>');
    o.push('<p style="' + OTS.pl + 'margin:0px;line-height:21.3333px;"><span style="' + f + 'font-size:12pt;"><br></span></p>');
    o.push('<p style="' + OTS.pl + 'margin:0px;line-height:21.3333px;"><span style="' + f + 'font-size:12pt;">상기명 본인은 시간외 추가 근무시 미 승인된 연장근로임을 인지합니다.</span></p>');
    o.push('<p style="margin:0px;font-size:10pt;line-height:1.2;"><br></p><p style="margin:0px;font-size:10pt;line-height:1.2;"><br></p>');
    o.push('<p style="' + OTS.pl + 'margin:0px;line-height:21.3333px;text-align:left;"><span style="' + f + 'font-size:12pt;">' + "&nbsp; ".repeat(38) + '성명: ' + otEsc(S.name) + '</span></p>');
    return o.join("");
  }
  function otTitle(S) { return "[연장근무신청서] " + S.date.replace(/-/g, ".") + "(" + otDw(S.date) + ") 휴일 근무 신청서"; }
  function otCopyHtml(html, plain) {
    var ok = false;
    try { var box = E("div"); box.setAttribute("contenteditable", "true"); box.style.cssText = "position:fixed;left:-99999px;top:0;width:820px;background:#fff;color:#000"; box.innerHTML = html; D.body.appendChild(box);
      var rg = D.createRange(); rg.selectNodeContents(box); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(rg); ok = D.execCommand("copy"); sl.removeAllRanges(); D.body.removeChild(box); } catch (e) {}
    if (!ok && navigator.clipboard && window.ClipboardItem) { try { navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]); ok = true; } catch (e2) {} }
    return ok;
  }
  function otCopyText(t) {
    var ok = false; try { var ta = E("textarea"); ta.value = t; ta.style.cssText = "position:fixed;left:-9999px"; D.body.appendChild(ta); ta.select(); ok = D.execCommand("copy"); D.body.removeChild(ta); } catch (e) {}
    if (!ok && navigator.clipboard) { try { navigator.clipboard.writeText(t); ok = true; } catch (e2) {} }
    return ok;
  }
  function otFormUrl() { var u = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }); return "https://uc.ninebell.co.kr/#/popup?MicroModuleCode=eap&formId=1036&callComp=UBAP001&popupUUID=" + u; }
  function otExt() { return D.documentElement.getAttribute("data-nb-ext") || ""; }
  // 전자결재 자동 입력: 확장 프로그램 없이 크롬 즐겨찾기 버튼 하나로 (회사 보안 프로그램이 설치한 확장을 지우는 PC가 있어서)
  // 앱 → 양식 탭으로 신청서를 넘기는 길: ① 양식 탭이 이 창에 물어보면 답함 ② 탭 이름에 실어 보냄 ③ 클립보드 (붙여 넣기 칸용) ④ 확장이 있으면 확장 저장소
  var OT_BM = "javascript:(function(){window.__nbManual=1;if(window.NB&&NB.run){NB.run(1);return}var s=document.createElement('script');s.charset='utf-8';s.src='https://sungminson97.github.io/bteam-app/ext/hub.js?v='+Date.now();document.body.appendChild(s)})()";
  var otPay = null; try { otPay = JSON.parse(sessionStorage.getItem("otPay") || "null"); } catch (e) {}
  window.addEventListener("message", function (e) {
    if (!/^https:\/\/(uc|erp)\.ninebell\.co\.kr$/.test(e.origin) || !e.data || !e.source) return;
    if (e.data.nb === "want") { var ok = otPay && Date.now() - otPay.at < 30 * 60000; try { e.source.postMessage({ nb: "pay", payload: ok ? otPay : null }, e.origin); } catch (e2) {} }
    else if (e.data.nb === "used") { otPay = null; try { sessionStorage.removeItem("otPay"); } catch (e3) {} }
  });
  function otBmOk() { try { return localStorage.getItem("otBm") === "1"; } catch (e) { return false; } }
  function otBmGuide(after) {   // 즐겨찾기 버튼 만들기 안내 (크롬 · 처음 한 번만)
    var old = D.getElementById("pcextm"); if (old) old.parentNode.removeChild(old);
    var ov = E("div"); ov.id = "pcextm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div"); ht.appendChild(E("span", "cap", "크롬 · 처음 한 번만")); ht.appendChild(E("h3", null, "자동 입력 버튼 만들기")); ht.appendChild(E("p", null, "크롬 즐겨찾기에 버튼 하나를 만들어 둡니다. 설치하는 파일이 없어 회사 PC에서도 그대로 쓸 수 있습니다. 상신은 직접 확인한 뒤 누릅니다.")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var ol = E("ol", "exst");
    var li1 = E("li"); li1.appendChild(E("b", null, "크롬 창에서 즐겨찾기 막대가 안 보이면 Ctrl+Shift+B를 눌러 켭니다")); ol.appendChild(li1);
    var APPW = false; try { APPW = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches; } catch (eW) {}   // 설치한 앱 창: 즐겨찾기 막대가 없어 끌어다 놓기가 안 됨
    var li2 = E("li"), t2 = E("b");
    if (APPW) { t2.appendChild(D.createTextNode("주소 복사를 누르고 크롬 창의 즐겨찾기 막대에 저장합니다")); t2.appendChild(E("small", null, "앱 창에는 즐겨찾기 막대가 없습니다. 크롬 창을 열고 즐겨찾기 막대에서 오른쪽 클릭 → 페이지 추가 → 이름은 제조1-B 자동 입력, URL에 붙여 넣고 저장합니다. 이미 만들어 두었으면 바로 아래 만들었습니다를 누릅니다.")); }
    else { t2.appendChild(D.createTextNode("오른쪽 버튼을 즐겨찾기 막대로 끌어다 놓습니다")); t2.appendChild(E("small", null, "끌어다 놓기가 안 되면 주소 복사를 누르고, 즐겨찾기 막대에서 오른쪽 클릭 → 페이지 추가 → 이름은 제조1-B 자동 입력, URL에 붙여 넣고 저장합니다.")); } li2.appendChild(t2);
    var bm = E("a", "pcbtn pri bm", "제조1-B 자동 입력"); bm.setAttribute("href", OT_BM); bm.title = "즐겨찾기 막대로 끌어다 놓습니다";
    bm.onclick = function (e) { e.preventDefault(); toast("이 버튼은 즐겨찾기 막대로 끌어다 놓아야 합니다"); };
    var cp = E("button", "pcbtn", "주소 복사"); cp.type = "button"; cp.onclick = function () { if (otCopyText(OT_BM)) toast("버튼 주소를 복사했습니다 · 즐겨찾기 페이지 추가의 URL 칸에 붙여 넣습니다"); };
    var bw = E("span", "bmw"); if (!APPW) bw.appendChild(bm); else cp.className = "pcbtn pri"; bw.appendChild(cp); li2.appendChild(bw); ol.appendChild(li2);
    var li3 = E("li"); li3.appendChild(E("b", null, "앱에서 전자결재에 자동 입력을 누르면 양식이 크롬 탭으로 열립니다. 양식이 다 뜨면 즐겨찾기의 제조1-B 자동 입력을 누릅니다. 제목 · 본문 · 수신및참조가 채워집니다")); ol.appendChild(li3);
    var body = E("div", "fmb"); body.appendChild(ol);
    var dn = E("button", "pcbtn pri", after ? "만들었습니다 · 양식 열기" : "만들었습니다"); dn.type = "button"; var dw = E("div", "exft"); dw.appendChild(dn); body.appendChild(dw);
    body.appendChild(E("p", "exnote", "이 버튼은 나인벨 전자결재 양식에 제목과 본문을 넣는 일만 합니다. 비밀번호나 결재 상신에는 손대지 않습니다.")); bx.appendChild(body);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function close() { ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); }
    xb.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); };
    dn.onclick = function () { try { localStorage.setItem("otBm", "1"); } catch (e) {} close(); if (after) after(); };
  }
  window.otOpen = otOpen;
  function otOpen() {
    var me = myName(); if (!me) { toast("이름을 먼저 골라야 합니다", true); return; }
    var old = D.getElementById("pcotm"); if (old) old.parentNode.removeChild(old);
    var P = otLoad(), S = { date: otNextOff(), st: P.st || "08:00", en: P.en || "17:00", why: "", week: [], rows: [], name: me, edited: {} };
    var lead = LEADERS.indexOf(me) >= 0;
    var ov = E("div"); ov.id = "pcotm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "연장근로 신청서"); ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div"); ht.appendChild(E("span", "cap", "근태 · 전자결재에 붙여 넣는 신청서")); ht.appendChild(E("h3", null, "연장근로 신청서 (토/일/휴일)"));
    ht.appendChild(E("p", null, "날짜 · 시간 · 사유만 넣으면 제목과 본문을 만듭니다. 결재는 전자결재에서 직접 상신합니다.")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "otb"), L = E("div", "otl"), R = E("div", "otr"); body.appendChild(L); body.appendChild(R); bx.appendChild(body);
    // 1) 날짜
    var s1 = E("section", "ots"); s1.appendChild(E("h4", null, "연장 근무일"));
    var r1 = E("div", "otrow"), din = E("input", "otin"); din.type = "date"; din.value = S.date; r1.appendChild(din);
    var dtag = E("span", "ottag"); r1.appendChild(dtag); s1.appendChild(r1);
    var quick = E("div", "otq"); s1.appendChild(quick); L.appendChild(s1);
    (function () { var k = addY(todayY(), 1), n = 0; for (var i = 0; i < 21 && n < 4; i++) { if (otOff(k)) { (function (kk) { var b = E("button", null, md(kk) + " " + otDw(kk) + (otHoli(kk) ? " · " + otHoli(kk) : "")); b.type = "button"; b.dataset.k = kk; b.onclick = function () { din.value = kk; setDate(kk); }; quick.appendChild(b); })(k); n++; } k = addY(k, 1); } })();
    // 2) 시간
    var s2 = E("section", "ots"); s2.appendChild(E("h4", null, "근무 시간"));
    var r2 = E("div", "otrow"), sst = E("select", "otin"), sen = E("select", "otin");
    for (var m = 300; m <= 1440; m += 30) { var a1 = E("option", null, otHm(m)); a1.value = otHm(m); sst.appendChild(a1); var a2 = E("option", null, otHm(m)); a2.value = otHm(m); sen.appendChild(a2); }
    sst.value = S.st; sen.value = S.en; r2.appendChild(sst); r2.appendChild(E("span", "otdash", "~")); r2.appendChild(sen); var htag = E("span", "ottag g"); r2.appendChild(htag); s2.appendChild(r2);
    s2.appendChild(E("p", "otnote", "12시~13시 점심, 18시~18시30분 저녁은 휴게시간으로 자동 표기하고 근로시간에서 뺍니다.")); L.appendChild(s2);
    // 3) 사유
    var s3 = E("section", "ots"); s3.appendChild(E("h4", null, "연장 근무 사유"));
    var win = E("input", "otin wide"); win.type = "text"; win.maxLength = 80; win.placeholder = "예: HH91-249 (긴급) Final Test 작업"; s3.appendChild(win);
    var rec = E("div", "otq"); (P.why || []).slice(0, 5).forEach(function (w) { var b = E("button", null, w); b.type = "button"; b.onclick = function () { win.value = w; S.why = w; draw(); }; rec.appendChild(b); }); if (rec.childNodes.length) s3.appendChild(rec);
    L.appendChild(s3);
    // 4) 주 근로시간
    var s4 = E("section", "ots"); var h4 = E("h4", null, "주 근로시간"); s4.appendChild(h4);
    s4.appendChild(E("p", "otnote", "평일은 8시간, 앱에 연차 · 공가를 넣은 날은 0, 반차는 그 시간으로 넣었습니다. 연장 근무일은 근무 시간으로 계산합니다. 모든 칸을 고칠 수 있고 누적은 자동입니다."));
    var wk = E("div", "otwk"); s4.appendChild(wk); L.appendChild(s4);
    // 5) 시간 테이블
    var s5 = E("section", "ots"); s5.appendChild(E("h4", null, "시간별 업무내용"));
    s5.appendChild(E("p", "otnote", "시간 · 업무내용 · 비고 모두 고칠 수 있습니다. 업무내용을 비워 두면 사유가 그대로 들어갑니다."));
    var tbx = E("div", "ottb"); s5.appendChild(tbx); L.appendChild(s5);
    // 결재선
    var s6 = E("section", "ots"); s6.appendChild(E("h4", null, "결재선"));
    var line = (lead ? [me] : [me, "고현우"]).concat(["천래경", "최동원"]);
    var lw = E("div", "otln"); line.forEach(function (n, i) { var c = E("span", i === 0 ? "me" : ""); c.textContent = pnm(n); lw.appendChild(c); }); s6.appendChild(lw);
    s6.appendChild(E("p", "otnote", "양식을 열면 결재선 · 합의 · 수신 및 참조가 미리 들어가 있습니다. 상신 전에 확인만 하면 됩니다."));
    var dl = E("dl", "otdl"); [["합의", "남희곤"], ["수신 및 참조", "남희곤 · 인사/기획팀 · 제조본부"]].forEach(function (x) { dl.appendChild(E("dt", null, x[0])); dl.appendChild(E("dd", null, x[1])); }); s6.appendChild(dl);
    L.appendChild(s6);
    // 오른쪽: 미리보기
    var rh = E("div", "otrh"); rh.appendChild(E("span", null, "붙여 넣을 내용")); var tl = E("b", "ottl"); rh.appendChild(tl); R.appendChild(rh);
    var paper = E("div", "otpp"), inner = E("div", "otpi"); paper.appendChild(inner); R.appendChild(paper);
    // 아래: 순서 · 복사
    var ft = E("div", "fmf ot");
    var steps = E("ol", "otst"); ["신청서 양식 열기로 전자결재 양식을 엽니다", "제목 칸에 제목을 붙여 넣습니다", "본문을 누르고 Ctrl+A로 모두 고른 뒤 Ctrl+V로 붙여 넣습니다", "미리 들어가 있는 결재선을 확인하고 상신합니다"].forEach(function (t) { steps.appendChild(E("li", null, t)); });
    ft.appendChild(steps); ft.appendChild(E("span", "sp"));
    var EXT = otExt() >= "1.3.0", bErp = E("button", "pcbtn", "신청서 양식 열기"), bT = E("button", "pcbtn", "제목 복사"), bB = E("button", "pcbtn", "본문 복사"), bA = E("button", "pcbtn pri otgo", "전자결재에 자동 입력");
    [bErp, bT, bB, bA].forEach(function (b) { b.type = "button"; ft.appendChild(b); });
    steps.innerHTML = ""; (EXT ? ["전자결재에 자동 입력을 누릅니다", "열린 양식에 제목 · 본문 · 수신및참조가 자동으로 채워집니다 · 로그인 화면이 나오면 로그인만 합니다", "미리 들어가 있는 결재선과 내용을 확인하고 상신합니다"] : ["전자결재에 자동 입력을 누르면 양식이 새 탭으로 열립니다 · 로그인 화면이 나오면 로그인합니다", "양식이 열리면 즐겨찾기의 제조1-B 자동 입력을 누릅니다", "채워진 결재선과 내용을 확인하고 상신합니다"]).forEach(function (t) { steps.appendChild(E("li", null, t)); });
    if (!EXT) { var ex = E("button", "otext", otBmOk() ? "자동 입력 버튼 다시 만들기" : "자동 입력 버튼 만들기 (처음 한 번만)"); ex.type = "button"; ex.onclick = function () { otBmGuide(); }; ft.insertBefore(ex, ft.children[1]); }
    bx.appendChild(ft);
    function setDate(k) {
      S.date = k; S.otOver = null; var days = otWeek(k);
      S.week = days.map(function (d) {   // 평일 기본 8시간 · 그날 연차 · 공가면 0 · 반차처럼 8보다 적게 적었으면 그 값 · 주말 · 휴일은 빈칸 (모두 고칠 수 있음)
        if (d === k) return null; if (otOff(d)) return "";
        var v = otCell(me, d); if (v == null || v === "") return 8;
        if (/^[\d.]+$/.test(v)) { var n = +v; return n > 0 && n < 8 ? n : 8; }
        return /^(토|일)$/.test(v) ? 8 : 0;   // 연차 · 공가 · 병가 등 글자
      });
      draw();
    }
    function draw() {
      S.st = sst.value; S.en = sen.value; S.why = win.value.trim();
      var a = otMin(S.st), b = otMin(S.en), bad = b <= a;
      var keep = {}; S.rows.forEach(function (r) { keep[r.a + "-" + r.b] = r; });
      S.rows = bad ? [] : otRows(a, b).map(function (r) { var o = keep[r.a + "-" + r.b]; if (o) { r.lab = o.lab; if (!r.brk) { r.job = o.job; r.note = o.note; } } return r; });
      var hrs = bad ? 0 : otWork(S.rows), days = otWeek(S.date), di = days.indexOf(S.date);
      S.week[di] = S.otOver != null && S.otOver !== "" ? S.otOver : hrs;   // 연장 근무일: 근무 시간으로 계산 · 직접 고치면 그 값 (시간을 다시 고르면 다시 계산)
      htag.textContent = bad ? "끝나는 시간이 시작보다 빠릅니다" : "휴게 빼고 " + otNum(hrs) + "시간"; htag.className = "ottag " + (bad ? "r" : "g");
      var w = dowOf(S.date), hol = otHoli(S.date); dtag.textContent = otDw(S.date) + "요일" + (hol ? " · " + hol : "") + (otOff(S.date) ? "" : " · 평일입니다"); dtag.className = "ottag " + (otOff(S.date) ? "" : "r");
      qa("button", quick).forEach(function (x) { x.classList.toggle("on", x.dataset.k === S.date); });
      // 주 근로시간 칸
      wk.innerHTML = ""; var cum = 0;
      days.forEach(function (k, i) {
        var c = E("div", "otd" + (k === S.date ? " on" : "") + (otOff(k) ? " off" : "")); c.appendChild(E("span", null, otDw(k) + " " + md(k)));
        var inp = E("input"); inp.type = "text"; inp.inputMode = "decimal"; inp.value = S.week[i] === "" || S.week[i] == null ? "" : otNum(S.week[i]);
        if (k === S.date) inp.title = "근무 시간에서 자동으로 계산합니다 · 직접 고칠 수 있습니다";
        inp.oninput = function () { var v = inp.value.replace(/[^\d.]/g, ""); inp.value = v; S.week[i] = v === "" ? "" : +v; if (k === S.date) S.otOver = S.week[i]; cumDraw(); paint(); };
        c.appendChild(inp); var cu = E("small"); c.appendChild(cu); wk.appendChild(c);
      });
      cumDraw();
      // 시간 테이블
      tbx.innerHTML = "";
      if (!S.rows.length) tbx.appendChild(E("p", "otnote", "근무 시간을 다시 골라야 합니다."));
      S.rows.forEach(function (r) {
        var row = E("div", "ottr" + (r.brk ? " brk" : "")), tm = E("input", "tm"); tm.type = "text"; tm.maxLength = 20; tm.value = r.lab || (otLab(r.a) + " ~ " + otLab(r.b)); tm.title = "시간 표기를 고칠 수 있습니다";
        tm.oninput = function () { var v = tm.value.trim(); r.lab = v && v !== otLab(r.a) + " ~ " + otLab(r.b) ? v : ""; paint(); }; row.appendChild(tm);
        if (r.brk) { row.appendChild(E("span", "bk", r.brk)); }
        else {
          var j = E("input"); j.type = "text"; j.placeholder = S.why || "사유와 같습니다"; j.value = r.job || ""; j.oninput = function () { r.job = j.value; paint(); }; row.appendChild(j);
          var n = E("input", "nt"); n.type = "text"; n.placeholder = "비고"; n.value = r.note || ""; n.oninput = function () { r.note = n.value; paint(); }; row.appendChild(n);
        }
        tbx.appendChild(row);
      });
      paint();
    }
    function cumDraw() { var cum = 0; qa(".otd", wk).forEach(function (c, i) { var v = S.week[i], sm = q("small", c); if (v === "" || v == null || isNaN(+v)) { sm.textContent = ""; } else { cum += +v; sm.textContent = "누적 " + otNum(cum); } c.classList.toggle("over", cum > 52 && v !== "" && v != null); }); h4.textContent = "주 근로시간 · 누적 " + otNum(cum) + "시간" + (cum > 52 ? " · 52시간 넘음" : ""); h4.className = cum > 52 ? "r" : ""; }
    function paint() {
      var bad = !S.rows.length; tl.textContent = otTitle(S);
      inner.innerHTML = otHtml({ date: S.date, why: S.why || "(사유를 넣어야 합니다)", week: S.week, rows: S.rows, name: me });
      bB.disabled = bad || !S.why; bT.disabled = bad;
      bB.title = !S.why ? "연장 근무 사유를 넣어야 합니다" : "";
    }
    function remember() { var w = (P.why || []).filter(function (x) { return x !== S.why; }); if (S.why) w.unshift(S.why); P.why = w.slice(0, 8); P.st = S.st; P.en = S.en; otSaveP(P); }
    din.onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(din.value)) setDate(din.value); };
    sst.onchange = sen.onchange = function () { S.otOver = null; draw(); }; win.oninput = function () { S.why = win.value.trim(); paint(); qa(".ottr input:not(.nt)", tbx).forEach(function (j) { j.placeholder = S.why || "사유와 같습니다"; }); };
    bT.onclick = function () { if (otCopyText(otTitle(S))) toast("제목을 복사했습니다 · 전자결재 제목 칸에 붙여 넣습니다"); else toast("복사하지 못했습니다 · 제목을 직접 골라 복사합니다", true); bT.classList.add("done"); remember(); };
    bB.onclick = function () {
      if (!S.why) { win.focus(); toast("연장 근무 사유를 넣어야 합니다", true); return; }
      var html = otHtml({ date: S.date, why: S.why, week: S.week, rows: S.rows, name: me });
      if (otCopyHtml(html, inner.innerText)) toast("본문을 복사했습니다 · 전자결재 본문에서 Ctrl+A 뒤 Ctrl+V로 붙여 넣습니다"); else toast("복사하지 못했습니다 · 다시 눌러 봅니다", true);
      bB.classList.add("done"); remember();
    };
    bA.onclick = function () {   // 신청서를 넘기고 양식을 새 탭으로 엶 → 양식에서 즐겨찾기 버튼(또는 확장)이 제목 · 본문 · 수신및참조를 채움
      if (!S.why) { win.focus(); toast("연장 근무 사유를 넣어야 합니다", true); return; }
      if (!EXT && !otBmOk()) { otBmGuide(send); return; }
      send();
    };
    function send() {
      var url = otFormUrl(), html = otHtml({ date: S.date, why: S.why, week: S.week, rows: S.rows, name: me });
      var p = { formId: "1036", title: otTitle(S), html: html, url: url, at: Date.now(), refs: [{ q: "남희곤", id: "남희곤", label: "남희곤", user: 1 }, { q: "인사", id: "ERP10_1000_D2006", label: "인사/기획팀" }, { q: "제조본부", id: "ERP10_1000_D2500", label: "제조본부" }] };
      otPay = p; try { sessionStorage.setItem("otPay", JSON.stringify(p)); } catch (e) {}
      if (otExt()) window.postMessage({ type: "NB_AUTO_FILL", payload: p }, location.origin);
      if (!EXT) otCopyText("NBP1" + JSON.stringify(p));   // 양식 탭이 이 창을 못 찾을 때 붙여 넣기용
      try { window.open(url, "NBP1" + JSON.stringify(p)); } catch (e2) {}
      toast(EXT ? "전자결재 양식을 열고 자동으로 채웁니다 · 로그인 화면이 나오면 로그인만 합니다" : "양식이 열리면 즐겨찾기의 제조1-B 자동 입력을 누릅니다"); bA.classList.add("done"); remember();
    }
    bErp.onclick = function () {   // 전자결재 '연장근로 신청서(토/일/휴일)' 양식(1036)을 새 탭으로 바로 엶 · 그룹웨어에 로그인되어 있지 않으면 로그인 화면이 먼저 나옴
      try { window.open(otFormUrl(), "_blank"); } catch (e) {}
      remember();
    };
    D.body.appendChild(ov); setDate(S.date); requestAnimationFrame(function () { ov.classList.add("on"); try { win.focus(); } catch (eF) {} });
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); try { pcSync(); } catch (e) {} }
    xb.onclick = function () { close(); }; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  }

  /* ───────── 에이전트 · 연차 신청 (2026-12-16 · PC 대기 프로그램 방식) ─────────
   *  이 PC에 켜 둔 '제조1-B 에이전트'(127.0.0.1:47615)가 전용 크롬에서 ERP를 직접 처리
   *  ERP 근태신청 → 휴가신청서 입력 → 일수산정 · 잔여 연차 확인 → ERP 결재상신(자동) → 결재 양식 제목 · 결재선 · 수신및참조 → 마지막 상신은 직접
   *  서버(구글) 요청 없음 · ERP 화면은 이 PC 안에서만 오감 · 에이전트가 꺼져 있으면 설치 · 실행 안내 */
  var AG_PORT = 47615, AG_EXE = "https://sungminson97.github.io/bteam-app/agent/NB_Agent_Setup.zip";
  var AG_TYPES = [["연차", 1, "연차"], ["오전반차", .5, "오전반차"], ["오후반차", .5, "오후반차"], ["오전반반차", .25, "오전반반차"], ["오후반반차", .25, "오후반반차"], ["공가", 1, "공가"]];
  // 2026-12-16 제조1-B 전체에 엶 (ERP 자동화 메뉴 · 근무시간 결재상신 탭) — 로그인한 팀원이면 모두
  function agOk() { return !!String(myName() || "").replace(/\s+/g, ""); }
  var AG = { log: [], live: null, tok: "", ok: null, st: null, ver: "" };
  try { AG.log = JSON.parse(localStorage.getItem("agLeaveLog2") || "[]") || []; } catch (e) {}
  try { AG.tok = localStorage.getItem("agTok") || ""; } catch (e) {}
  function agSave() { try { localStorage.setItem("agLeaveLog2", JSON.stringify(AG.log.slice(0, 20))); } catch (e) {} }
  function agDot(k) { return k.slice(0, 4) + "." + k.slice(5, 7) + "." + k.slice(8, 10); }
  function agWork(a, b) { var n = 0, k = a; for (var i = 0; i < 60 && k <= b; i++) { if (!otOff(k)) n++; k = addY(k, 1); } return n; }
  function agTitle(t, a, b) { var full = t === "연차" || t === "공가"; return "[연차신청서] " + agDot(a) + (full && b && b !== a ? " ~ " + agDot(b) : "") + " " + (t === "공가" ? "연차" : t) + "를 신청 합니다" + (t === "공가" ? " (공가)" : ""); }
  function agMine() { try { var d = window.LV && LV.data, me = myName(); return d && d.people ? d.people.filter(function (p) { return p.name === me; })[0] || null : null; } catch (e) { return null; } }
  function agMates(a, b) { var out = {}; try { var m = lvcDays(LV.data || {}), me = myName(), k = a; for (var i = 0; i < 60 && k <= b; i++) { (m[k] || []).forEach(function (x) { if (x.n !== me) (out[x.n] = out[x.n] || []).push(md(k)); }); k = addY(k, 1); } } catch (e) {} return out; }
  function agNextWork() { var k = addY(todayY(), 1); for (var i = 0; i < 14 && otOff(k); i++) k = addY(k, 1); return k; }
  function agUrl(p) { return "http://127.0.0.1:" + AG_PORT + p + (p.indexOf("?") < 0 ? "?" : "&") + "k=" + encodeURIComponent(AG.tok); }
  function agFetch(p, opt) { return fetch(agUrl(p), Object.assign({ cache: "no-store" }, opt || {})).then(function (r) { if (r.status === 401) { AG.tok = ""; throw new Error("tok"); } return r.json(); }); }
  function agPair() {   // 이 PC의 에이전트에서 연결 열쇠 받기 (제조1-B 주소에서만 받을 수 있음)
    return fetch("http://127.0.0.1:" + AG_PORT + "/pair", { cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.token) throw new Error("x"); AG.tok = j.token; AG.ver = j.ver || ""; try { localStorage.setItem("agTok", AG.tok); } catch (e) {} return true; });
  }
  function agStatus() {
    var go = AG.tok ? agFetch("/status") : agPair().then(function () { return agFetch("/status"); });
    return go.catch(function (e) { if (String(e && e.message) === "tok") return agPair().then(function () { return agFetch("/status"); }); throw e; })
      .then(function (s) { AG.ok = true; AG.st = s; try { localStorage.setItem("agLnaOk", "1"); localStorage.setItem("agSeen", "1"); } catch (eL) {} AG.ver = s.ver || AG.ver; agTrack(s); return s; })
      .catch(function () { AG.ok = false; AG.st = null; return null; });
  }
  // 📄 2026-12-29 재발방지 대책서 미리보기 · 파일 열기 · 폴더 열기 (이 PC의 에이전트가 회사 서버에서 바로 엶 · PC 전용)
  var NCV = { url: {}, pre: {}, ov: null };
  function ncrAg(op, x, prog) {
    var go = function () {
      return fetch(agUrl("/ncr"), { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: op, prj: x.prj, file: x.file }) })
        .then(function (r) {
          if (r.status === 401) { AG.tok = ""; throw new Error("tok"); }
          if (r.status === 404) return { ok: false, old: true };   // 예전 에이전트 (대책서 기능 없음)
          var ct = r.headers.get("Content-Type") || ""; return ct.indexOf("json") >= 0 ? r.json() : r.blob().then(function (b) { return { ok: true, blob: b }; });
        });
    };
    var p = AG.tok ? go() : agPair().then(go);
    return p.catch(function (e) { if (String(e && e.message) === "tok") return agPair().then(go); throw e; })
      .then(function (j) { return j && j.old ? ncrUpgrade(prog).then(function (ok) { return ok ? go() : { ok: false, error: "에이전트를 새 버전으로 바꾸지 못했습니다 · 진행 중인 ERP 작업이 끝난 뒤 다시 엽니다" }; }) : j; })
      .catch(function () { return { ok: false, off: true, error: "이 PC에서 ERP 에이전트가 실행 중일 때 볼 수 있습니다" }; });
  }
  var NCUP = null;
  function ncrUpgrade(prog, minV) {   // 대책서 기능이 없는 예전 에이전트 → 그 자리에서 새 버전으로 바꾸고 이어서 엶 (ERP 작업 중이면 바꾸지 않음)
    if (NCUP) return NCUP;
    if (prog) prog("에이전트를 새 버전으로 바꾸고 있습니다 · 5초쯤 걸립니다");
    var t0 = Date.now();
    NCUP = agFetch("/update").then(function (r) {
      if (!r || !r.ok) return false;
      return new Promise(function (res) {
        (function wait() {
          if (Date.now() - t0 > 40000) return res(false);
          setTimeout(function () {
            fetch("http://127.0.0.1:" + AG_PORT + "/ping", { cache: "no-store" }).then(function (q) { return q.json(); })
              .then(function (q) { var v = String(q && q.ver || "").split(" ")[0]; if (v && agVcmp(v, minV || "2.3.1") >= 0) { AG.ver = q.ver; res(true); } else wait(); })
              .catch(wait);
          }, 1200);
        })();
      });
    }).catch(function () { return false; }).then(function (ok) { NCUP = null; return ok; });
    return NCUP;
  }
  function ncrMsg(m, t, bad) { if (!m) return; m.textContent = t || ""; m.className = "ncrm" + (bad ? " bad" : ""); }
  var NCT = { el: null, tm: 0 };
  function ncrToast(t, sub, st) {   // 화면 아래 가운데 알림: st = run(진행 막대) · ok · bad
    var el = NCT.el;
    if (!el) { el = NCT.el = document.createElement("div"); el.id = "ncrtoast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); el.innerHTML = "<b></b><span></span><i></i>"; document.body.appendChild(el); }
    clearTimeout(NCT.tm);
    el.children[0].textContent = t; el.children[1].textContent = sub || ""; el.className = "on " + (st || "");
    if (st !== "run") NCT.tm = setTimeout(function () { el.className = ""; }, st === "bad" ? 6000 : 3200);
  }
  function ncrAct(op, x, m, btn) {
    var isOpen = op === "open", ext = (String(x.file).match(/\.([a-z0-9]+)$/i) || [, ""])[1].toLowerCase();
    var app = /^pptx?$/.test(ext) ? "PowerPoint" : /^docx?$/.test(ext) ? "Word" : /^xlsx?$/.test(ext) ? "Excel" : /^pdf$/.test(ext) ? "PDF 보기 프로그램" : "프로그램";
    if (btn) { if (btn.disabled) return; btn.disabled = true; btn.classList.add("busy"); }
    var done = function () { if (btn) { btn.disabled = false; btn.classList.remove("busy"); } };
    ncrMsg(m, "");
    ncrToast(isOpen ? "파일을 여는 중입니다" : "폴더를 여는 중입니다", x.file, "run");
    return ncrAg(op, x, function (t) { ncrToast(t, x.file, "run"); }).then(function (j) {
      if (!(j && j.ok)) { done(); ncrToast(isOpen ? "파일을 열지 못했습니다" : "폴더를 열지 못했습니다", (j && j.error) || "", "bad"); return; }
      if (!isOpen) { done(); ncrToast("폴더를 열었습니다", "탐색기에서 이 파일이 선택돼 있습니다", "ok"); return; }
      ncrToast(app + "로 여는 중입니다", "회사 서버 파일이라 창이 뜨기까지 5~10초 걸립니다", "run");   // 에이전트는 바로 답하고 프로그램 창은 몇 초 뒤에 뜸
      setTimeout(function () { done(); ncrToast(app + " 창이 열렸습니다", "작업 표시줄에서 " + app + "를 확인합니다", "ok"); }, 7000);
    });
  }
  function ncrView(x) {
    var ov = NCV.ov;
    if (!ov) {
      ov = NCV.ov = document.createElement("div"); ov.id = "ncrv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
      document.body.appendChild(ov);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov.classList.contains("on")) { e.stopImmediatePropagation(); e.preventDefault(); ov.classList.remove("on"); } }, true);
      ov.addEventListener("click", function (e) { if (e.target === ov) ov.classList.remove("on"); });
    }
    ov.innerHTML = "";
    var bx = document.createElement("div"); bx.className = "ncrb";
    var hd = document.createElement("div"); hd.className = "ncrh";
    var tl = document.createElement("div"); tl.innerHTML = "<span></span><b></b>"; tl.firstChild.textContent = x.prj + " · " + x.v; tl.lastChild.textContent = x.file; hd.appendChild(tl);
    var m = document.createElement("span"); m.className = "ncrm";
    var bt = document.createElement("div"); bt.className = "ncra";
    [["파일 열기", "open"], ["폴더 열기", "folder"], ["닫기", ""]].forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; if (a[1] === "open") b.className = "pri";
      b.onclick = a[1] ? function () { ncrAct(a[1], x, m, b); } : function () { ov.classList.remove("on"); };
      bt.appendChild(b);
    });
    hd.appendChild(m); hd.appendChild(bt); bx.appendChild(hd);
    var k = x.prj + "|" + x.file, t0 = Date.now();
    var body = document.createElement("div"); body.className = "ncrbody";
    var bar = document.createElement("i"); bar.className = "ncrbar"; body.appendChild(bar);
    var wait = document.createElement("p"); wait.className = "ncrw"; wait.textContent = "회사 서버에서 파일을 불러오는 중입니다"; body.appendChild(wait);
    var sec = document.createElement("p"); sec.className = "ncrsec"; body.appendChild(sec);
    var tk = setInterval(function () { if (!document.body.contains(sec) || !ov.classList.contains("on")) return clearInterval(tk); sec.textContent = Math.floor((Date.now() - t0) / 1000) + "초"; }, 250);
    var sub = document.createElement("p"); sub.className = "ncrw2"; sub.textContent = /\.(pptx?|docx?|xlsx?)$/i.test(x.file) ? "PowerPoint 파일은 처음 한 번 PDF로 바꾸느라 몇 초 걸립니다 · 다음부터는 1초 안에 열립니다" : ""; body.appendChild(sub);
    bx.appendChild(body); ov.appendChild(bx); ov.classList.add("on");
    var show = function (u, img) {
      body.innerHTML = "";
      var f = document.createElement(img ? "img" : "iframe"); f.src = img ? u : u + "#navpanes=0&view=FitH"; if (!img) f.title = x.file; else f.alt = x.file;
      body.appendChild(f);
    };
    if (NCV.url[k]) return show(NCV.url[k][0], NCV.url[k][1]);
    (NCV.pre[k] || ncrPre(x, function (t) { wait.textContent = t; sub.textContent = "새 버전으로 바뀌면 바로 미리보기를 엽니다"; })).then(function (j) {
      if (!ov.classList.contains("on")) return;
      if (j && j.ok && j.blob) {
        var img = /^image\//.test(j.blob.type), u = NCV.url[k] ? NCV.url[k][0] : URL.createObjectURL(j.blob); NCV.url[k] = [u, img]; show(u, img);
        ncrMsg(m, "불러온 시간 " + ((Date.now() - t0) / 1000).toFixed(1) + "초");
        return;
      }
      clearInterval(tk); bar.remove(); sec.remove();
      wait.textContent = (j && j.error) || "미리보기를 만들지 못했습니다"; wait.className = "ncrw bad";
      var er = (j && j.error) || ""; sub.textContent = j && j.off ? "ERP 자동화 메뉴에서 에이전트를 켠 뒤 다시 엽니다" : /Y:/.test(er) ? "회사 네트워크와 Y: 드라이브 연결을 확인한 뒤 다시 엽니다" : /찾지 못/.test(er) ? "" : "파일 열기 · 폴더 열기로 이 PC에서 직접 볼 수 있습니다";
    });
  }
  function ncrPre(x, prog) {   // 미리보기 받기 (버튼에 마우스를 올리면 미리 시작 · 같은 파일은 한 번만)
    var k = x.prj + "|" + x.file;
    if (!NCV.pre[k]) NCV.pre[k] = ncrAg("preview", x, prog).then(function (j) { if (!(j && j.ok)) delete NCV.pre[k]; return j; });
    return NCV.pre[k];
  }
  // 📁 2026-12-29 업로드 탭 · 장비 일정 창 '폴더 열기' — 이 PC의 에이전트가 회사 서버 프로젝트 폴더를 엶 (1차 · 2차 · ISSUE 칸이면 그 하위 폴더 · PC 전용)
  function eqAg(prj, kind, op, typ) {
    var go = function () {
      return fetch(agUrl("/eqdir"), { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: op || "open", prj: prj, kind: kind || "", type: typ || "" }) })
        .then(function (r) { if (r.status === 401) { AG.tok = ""; throw new Error("tok"); } if (r.status === 404 || r.status >= 500) return { ok: false, old: true }; return r.json(); });
    };
    var p = AG.tok ? go() : agPair().then(go);
    return p.catch(function (e) { if (String(e && e.message) === "tok") return agPair().then(go); throw e; })
      .then(function (j) { return j && j.old ? ncrUpgrade(function (t) { ncrToast(t, prj, "run"); }, "2.3.10").then(function (ok) { return ok ? go() : { ok: false, error: "에이전트를 새 버전으로 바꾸지 못했습니다 · 진행 중인 ERP 작업이 끝난 뒤 다시 누릅니다" }; }) : j; })
      .catch(function () { return { ok: false, error: "이 PC에서 ERP 에이전트가 실행 중일 때 열립니다" }; });
  }
  var EQK = { "1차검수": "1", "2차검수": "2", "ISSUE": "issue" };
  function eqFolder(prj, kind, btn, typ) {
    if (btn) { if (btn.disabled) return; btn.disabled = true; btn.classList.add("busy"); }
    var nm = kind === "1" ? "1차 검수 폴더" : kind === "2" ? "2차 검수 폴더" : kind === "issue" ? "장비 이슈사항 폴더" : "프로젝트 폴더";
    ncrToast(nm + "를 여는 중입니다", prj, "run");
    eqAg(prj, kind, "open", typ).then(function (j) {
      if (btn) { btn.disabled = false; btn.classList.remove("busy"); }
      if (!(j && j.ok)) return ncrToast("폴더를 열지 못했습니다", (j && j.error) || "", "bad");
      var wh = String(j.where || "").replace(/^2\. PROJECT › /, ""), last = wh.split(" › ").pop();
      ncrToast(kind && !j.sub ? "장비 폴더를 열었습니다" : "‘" + last + "’ 폴더를 열었습니다", (kind && !j.sub ? "맞는 하위 폴더가 없어 장비 폴더를 열었습니다 · " : "") + wh, "ok");
    });
  }
  window.eqFolderBtn = function (prj, label, cls, typ) {   // label: 업로드 칸 이름(1차검수 · 2차검수 · ISSUE) · 없으면 장비 폴더
    var kind = label ? EQK[String(label).replace(/\s/g, "")] || "" : "";
    var b = document.createElement("button"); b.type = "button"; b.className = cls || "eqfd"; b.textContent = label ? "폴더" : "폴더 열기";
    b.title = (label ? label + " " : "") + "회사 서버 폴더 열기"; b.setAttribute("aria-label", prj + " " + (label || "프로젝트") + " 폴더 열기");
    b.onclick = function (e) { e.stopPropagation(); eqFolder(prj, kind, b, typ); };
    return b;
  };
  window.ncrWarm = function (rows) {   // 대책서 현황을 받으면 최근 7일 PPT · 워드 · 엑셀 대책서를 이 PC 에이전트가 뒤에서 PDF로 미리 만들어 둠 (하루 한 번 · 에이전트 켜져 있을 때만)
    try {
      if (!AG.tok || !rows || !rows.length) return;
      var lim = Date.now() - 7 * 86400000, it = [];
      rows.forEach(function (r) { if (it.length < 12 && r[0] >= lim && r[4] === 1 && r[3] && /\.(pptx?|docx?|xlsx?)$/i.test(r[3])) it.push({ prj: r[2], file: r[3] }); });
      if (!it.length) return;
      var sig = new Date().toDateString() + "|" + it.map(function (o) { return o.file; }).join("|");
      if (localStorage.getItem("ncrWarm1") === sig) return;
      fetch(agUrl("/ncr"), { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "warm", items: it }) })
        .then(function (r) { if (r.ok) localStorage.setItem("ncrWarm1", sig); }).catch(function () {});
    } catch (e) {}
  };
  window.ncrFileBtns = function (x) {   // 대책서 자세히 → '올린 파일' 아래 버튼 (회사 서버에 저장된 것만)
    var w = document.createElement("div"); w.className = "ncrfb";
    var m = document.createElement("span"); m.className = "ncrm";
    [["미리보기", "view"], ["파일 열기", "open"], ["폴더 열기", "folder"]].forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; if (a[1] === "view") b.className = "pri";
      b.onclick = function () { if (a[1] === "view") ncrView(x); else ncrAct(a[1], x, m, b); };
      if (a[1] === "view") b.addEventListener("mouseenter", function () { if (/\.(pptx?|docx?|xlsx?)$/i.test(x.file) && !NCV.url[x.prj + "|" + x.file]) ncrPre(x); }, { once: true });
      w.appendChild(b);
    });
    w.appendChild(m);
    if (/\.(pptx?|docx?|xlsx?)$/i.test(x.file) && !NCV.url[x.prj + "|" + x.file] && AG.tok) setTimeout(function () { ncrPre(x); }, 300);   // 창을 열면 바로 미리보기 준비 (읽는 동안 만들어 둠)
    return w;
  };
  function agTrack(s) {   // 최근 실행 기록 (이 PC에만)
    var j = s && s.job; if (!j || (j.kind !== "leave" && j.kind !== "overtime" && j.kind !== "card")) return;
    var r = AG.log.filter(function (x) { return x.id === j.id; })[0];
    if (!r) { r = { id: j.id, at: j.id, title: j.title }; AG.log.unshift(r); }
    var ch = r.state !== j.state || r.i !== j.i; r.state = j.state; r.i = j.i; r.n = j.steps.length; r.msg = j.msg || ""; r.title = j.title;
    if (ch) agSave();
    if (ch && j.state !== "running" && !r.up) {   // 2026-12-21: 작업이 끝나면(완료 · 멈춤 · 중지) 에이전트 실행 기록을 서버로 → 어느 PC에서 멈췄든 원인 확인
      r.up = 1; agSave();
      setTimeout(function () {
        agFetch("/run_last").then(function (x) { if (x && x.rec && (!x.rec.id || x.rec.id === j.id)) return call("agentRun", [x.rec]); }).catch(function () {});
      }, 2500);
    }
    if (j.state === "running" && j.need && !r.upMid) {   // 2026-12-22: 건별 입력 차례가 되면 그때까지의 기록도 한 번 올림 (끝나기 전에도 느린 곳 · 프로젝트 목록 확인)
      r.upMid = 1; agSave();
      setTimeout(function () { agFetch("/run_last").then(function (x) { if (x && x.rec && x.rec.id === j.id) return call("agentRun", [x.rec]); }).catch(function () {}); }, 1500);
    }
  }
  // 에이전트 버전별 바뀐 점 (업데이트되면 창으로 한 번 보여 줌 · 화면 문구라 ~니다)
  var AG_NOTES = {
    "2.2.2": ["결재 양식 창이 화면에 맞게 열립니다. 아래가 잘리거나 확대돼 보이던 것을 고쳤습니다."],
    "2.2.1": ["법인카드 예산단위를 결의부서 코드로 한 번 더 확인해, 다른 부서 예산이 들어가지 않습니다."],
    "2.2.0": ["법인카드 예산단위가 다른 부서 것이면 넣기 전에 멈추고 알려 줍니다.", "묶음 사이에 예산현황 창이 떠 있으면 확인하고 이어서 진행합니다."],
    "2.1.9": ["법인카드 승인일이 하루 앞당겨져 읽히던 것을 고쳤습니다."],
    "2.1.8": ["ERP 로그인: 로그아웃한 뒤 로그인 화면을 미리 열어 두어, 실행을 누르면 바로 로그인 창이 뜹니다", "로그인 창이 이 화면 가운데에 바로 뜨고, 아이디는 미리 넣어 두어 비밀번호만 넣으면 됩니다", "로그인 확인을 더 자주 해서 로그인 뒤 다음 단계로 더 빨리 넘어갑니다"],
    "1.8.0": ["법인카드: Smart PM과 같은 18단계로 바꿨습니다 · 승인내역 조회 뒤 건별 입력 표에서 행마다 예산단위 · 프로젝트 · 적요를 고르면 과세분 · 불공분 적용과 저장까지 합니다", "상신은 ERP 결의서에서 직접 합니다"],
    "1.7.1": ["법인카드: ERP 결의서입력(결의구분 카드) 기준으로 바꿨습니다 · 회계일 · 결의내역 · 증빙 법인카드 · 승인내역 조회까지 자동으로 합니다"],
    "1.7.0": ["법인카드: 지출결의서(법인카드)를 열어 회계일자 · 지급요청일을 넣고 카드사용내역을 불러옵니다 · 나머지는 화면에서 직접 이어서 합니다"],
    "1.6.2": ["실행을 누르면 ERP · 전자결재 화면이 다 열리기 전부터 실시간 화면이 바로 나옵니다 · ERP 자동화를 열 때 미리 준비해 둡니다"],
    "1.6.1": ["근무시간 화면의 결재상신에 제조1-B팀 결재 문서(연차 · 주말 근무 · 구매요청 등)를 상신자와 함께 보여 줍니다 · 두 번째부터는 1초 안에 나옵니다", "결재상신 화면에서 새 버전으로 바꾸기와 전자결재 로그인을 바로 합니다", "불러오는 동안 로그인 · 전자결재 열기 · 문서 받기 단계와 걸린 시간을 보여 줍니다"],
    "1.4.0": ["작업 화면이 실시간 영상으로 바뀌어 끊김 없이 부드럽게 보입니다", "연장근로 신청서(토/일/휴일)도 에이전트가 채웁니다"],
    "1.3.0": ["연장근로 신청서(토/일/휴일)도 에이전트가 채웁니다"],
    "1.2.1": ["작업 화면이 1.5배 선명해졌습니다", "화면을 누르면 바로 반응합니다 · 누른 결과가 곧바로 보입니다"],
    "1.2.0": ["크롬 새 창을 띄우지 않고 제조1-B 화면 안에서 모두 처리합니다", "아래 ERP 화면을 직접 눌러 조작할 수 있습니다 · 칸을 누른 뒤 바로 글자를 칠 수 있습니다", "ERP 로그인을 제조1-B 화면에서 바로 합니다 · 비밀번호는 저장하지 않습니다", "로그인을 기다리는 중에도 새 버전으로 바꿀 수 있습니다"],
    "1.1.7": ["에이전트 이름과 아이콘을 '1-B ERP 에이전트'(주황 ERP)로 바꿨습니다"]
  };
  function agNotes(v) { v = String(v || "").split(" ")[0]; return AG_NOTES[v] || ["화면에서 달라지는 것 없이 안정성을 높였습니다."]; }
  // 2026-12-23: 지난번에 본 버전 다음부터 지금 버전까지 바뀐 점을 모음 (최신 순 · [문장, 버전])
  function agNotesSince(from, to) {
    var out = [], vs = Object.keys(AG_NOTES).filter(function (k) { return agVcmp(k, to) <= 0 && (!from || agVcmp(k, from) > 0); }).sort(function (a, b) { return agVcmp(b, a); });
    vs.forEach(function (k) { AG_NOTES[k].forEach(function (t) { out.push([t, k]); }); });
    if (!out.length) agNotes(to).forEach(function (t) { out.push([t, to]); });
    return out;
  }
  function agVcmp(a, b) { a = String(a).split("."); b = String(b).split("."); for (var i = 0; i < 4; i++) { var x = +(a[i] || 0), y = +(b[i] || 0); if (x !== y) return x < y ? -1 : 1; } return 0; }
  function agLatest() {   // 올라와 있는 최신 에이전트 버전 (창을 열 때 한 번 · 같은 사이트 파일이라 가벼움)
    return fetch("agent/version.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { AG.latest = j.ver || ""; }).catch(function () {});
  }
  function agLnaOk() { try { return localStorage.getItem("agLnaOk") === "1"; } catch (e) { return false; } }
  function agPerm() {   // 크롬 '로컬 네트워크 액세스' 권한 상태 · 크롬이 상태를 못 알려 줘도 이 PC에서 한 번도 연결한 적 없으면 안내 창부터
    return agPerm0().then(function (st) {
      if (st === "granted") { try { localStorage.setItem("agLnaOk", "1"); } catch (e) {} }
      else if (st !== "denied" && st !== "asked" && !agLnaOk()) AG.perm = "prompt";
      return AG.perm;
    });
  }
  function agPerm0() {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(AG.perm = "");
      return navigator.permissions.query({ name: "local-network-access" }).then(function (r) { AG.perm = AG.perm === "asked" && r.state === "prompt" ? "asked" : r.state; return AG.perm; })
        .catch(function () { return navigator.permissions.query({ name: "loopback-network" }).then(function (r) { AG.perm = AG.perm === "asked" && r.state === "prompt" ? "asked" : r.state; return AG.perm; }); })
        .catch(function () { return (AG.perm = ""); });
    } catch (e) { return Promise.resolve(AG.perm = ""); }
  }
  /* 연차 신청 화면 (2026-12-16 · Smart PM 방식 전체 화면)
   *  왼쪽: 에이전트가 조종하는 ERP 화면(실시간) · 오른쪽: 신청 / 워크플로우 / 기록 탭 · 위: 실행 / 내역 전환 · 에이전트 버전
   *  워크플로우 6단계 · 세부 항목은 에이전트가 보내는 marks로 초록(끝남) · 파랑(진행 중) */
  var AG_GROUPS = [
    ["접속", [["login", "로그인 확인"], ["popup", "공지 창 닫기"], ["menu", "근태신청 이동"]]],
    ["휴가신청서 입력", [["open", "신청서 열기"], ["kind", "휴가 종류"], ["date", "기간"], ["reason", "사유"]]],
    ["일수 · 잔여 확인", [["calc", "일수산정"], ["bal", "잔여 연차 읽기"]]],
    ["ERP 결재상신", [["submit", "결재상신"], ["confirm", "결재 양식 열림"]]],
    ["결재 양식", [["gwtitle", "제목"], ["gwline", "결재선"], ["gwref", "수신 및 참조 제조본부"]]],
    ["상신", [["final", "직접 확인 후 상신"]], 1]];
  var AG_TEST_GROUP = ["취소로 닫기", [["cancel", "저장 없이 취소"]]];
  var AG_STEPMARK = [["login", "popup", "menu"], ["open"], ["kind", "date", "reason"], ["calc", "bal"], ["submit", "confirm"], ["gwtitle", "gwline", "gwref"], []];   // 예전 에이전트(세부 항목 없음)용
  function agGroups(test, lead) {
    var g = AG_GROUPS.slice(0, test ? 3 : 6).map(function (x) { return [x[0], x[1].map(function (c) { return c[0] === "gwline" ? [c[0], lead ? "결재선 확인" : "결재선 고현우"] : c; }), x[2]]; });
    if (test) g.push(AG_TEST_GROUP);
    return g;
  }
  function agMarks(j) {
    if (!j) return {};
    var m = {}, test = /^\[시험\]/.test(j.title);
    if (j.marks) j.marks.forEach(function (k) { m[k] = (j.mt || {})[k] != null ? j.mt[k] : true; });
    else {
      var lim = j.state === "done" ? j.steps.length : j.i;
      for (var i = 0; i < lim; i++) (test && i === 4 ? ["cancel"] : AG_STEPMARK[i] || []).forEach(function (k) { m[k] = true; });
    }
    if (j.state === "done" && test) m.cancel = m.cancel || true;
    return m;
  }
  // 근무시간 → 결재상신 탭: 전자결재 상신문서함 목록(연차 · 주말 근무 등)과 결재상태 · 에이전트가 이 PC에서 읽어 옴 (보기만)
  var AP = { list: null, at: 0 }; try { var ap0 = JSON.parse(localStorage.getItem("agApList") || "null"); if (ap0) { AP.list = ap0.list; AP.at = ap0.at; } } catch (eA) {}
  var AP_KINDS = ["전체", "연차", "주말 근무", "구매요청", "기타"];
  function apKind(x) { var f = String(x.FORM_ID), n = x.FORM_NM || ""; return f === "1061" || /연차|휴가/.test(n) ? "연차" : f === "1036" || /연장근로/.test(n) ? "주말 근무" : /구매요청/.test(n) ? "구매요청" : "기타"; }
  function apSt(x) { var t = x.DOC_STSNM || "", c = /반려/.test(t) ? "r" : /종결/.test(t) || String(x.DOC_STS) === "90" ? "g" : /회수|보류|취소/.test(t) ? "d" : "b"; return [t || "진행", c]; }   // 2026-12-16 색은 결재상태 글자 기준 (REJECT_FLAG는 반려 이력이라 종결도 1일 수 있음)
  function apOpen() {
    var old = D.getElementById("pcotm"); if (old) old.parentNode.removeChild(old);
    var F0 = "전체", P0 = "", polT0 = 0, closed0 = false; AP.up = null; AP.login = false; AP.err = "";
    var ov = E("div", "agp apv"); ov.id = "pcotm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "결재상신"); ov.appendChild(bx);
    var hd = E("div", "agph"), ht = E("div", "agpt"); ht.appendChild(E("span", "cap", "근무시간")); ht.appendChild(E("h3", null, "결재상신")); hd.appendChild(ht);
    var seg = E("div", "agseg"); [["h", "근무시간"], ["ap", "결재상신"]].forEach(function (x) { var b = E("button", x[0] === "ap" ? "on" : "", x[1]); b.type = "button"; b.onclick = function () { if (x[0] === "h") close(); }; seg.appendChild(b); }); ht.appendChild(seg);
    var acts = E("div", "apacts"), bL = E("button", "pcbtn", "연차 신청"), bO = E("button", "pcbtn pri", "주말 근무 신청"), bR = E("button", "pcbtn", "새로고침"), xb = E("button", "fx", "닫기");
    [bL, bO, bR].forEach(function (b) { b.type = "button"; acts.appendChild(b); }); xb.type = "button"; hd.appendChild(acts); hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "apb"), top = E("div", "aptop"), fl = E("div", "apfl"), meta = E("span", "apmeta"), pf = E("div", "apfl appf"); top.appendChild(fl); top.appendChild(meta); body.appendChild(top); body.appendChild(pf);
    var sb0 = E("div", "apsb"), tw = E("div", "aptw"); body.appendChild(sb0); body.appendChild(tw); bx.appendChild(body);
    function draw() {
      var L = (AP.list || []).filter(function (x) { return SEN.indexOf(String(x.USER_NM || "").trim()) >= 0; }), LP = P0 ? L.filter(function (x) { return x.USER_NM === P0; }) : L, cnt = { "전체": LP.length, "연차": 0, "주말 근무": 0, "구매요청": 0, "기타": 0 }; LP.forEach(function (x) { cnt[apKind(x)]++; });
      fl.innerHTML = ""; AP_KINDS.forEach(function (k) { var b = E("button", k === F0 ? "on" : ""); b.type = "button"; b.appendChild(D.createTextNode(k)); b.appendChild(E("small", null, String(cnt[k]))); b.onclick = function () { F0 = k; draw(); }; fl.appendChild(b); });
      // 상신자 고르기 (문서가 많은 순 · 나는 맨 앞)
      var pc = {}; L.forEach(function (x) { if (x.USER_NM) pc[x.USER_NM] = (pc[x.USER_NM] || 0) + 1; });
      var me = (function () { try { return localStorage.getItem("myName") || ""; } catch (eN) { return ""; } })();
      var ppl = SEN.filter(function (n) { return pc[n]; });   // 2027-01-01 손성민 요청: 짬순(입사 순) · 팀 8명만 (나간 사람 · 다른 팀은 뺌)
      pf.innerHTML = ""; if (P0 && !pc[P0]) P0 = "";
      [""].concat(ppl).forEach(function (n) { var b = E("button", n === P0 ? "on" : ""); b.type = "button"; b.appendChild(D.createTextNode(n || "팀 전체")); b.appendChild(E("small", null, String(n ? pc[n] : L.length))); b.onclick = function () { P0 = n; draw(); }; pf.appendChild(b); });
      pf.style.display = L.length ? "" : "none";
      var d = AP.at ? new Date(AP.at * 1000) : null;
      meta.textContent = (AP.err && L.length && !AP.login ? AP.err : d ? (AP.dept || "제조1-B팀") + " · 전자결재 최근 3개월 · " + (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + " 기준" : "");
      meta.className = "apmeta" + (AP.err && L.length && !AP.login ? " r" : "");
      tw.innerHTML = ""; sb0.innerHTML = "";
      if (AG.ok === false) { var em = E("div", "apempty"); em.appendChild(E("b", null, "이 PC의 에이전트와 연결되어 있지 않습니다")); em.appendChild(E("p", null, "결재상신 목록은 에이전트가 이 PC에서 전자결재를 읽어 옵니다. ERP 자동화에서 에이전트를 켜거나 설치합니다.")); var gb = E("button", "pcbtn pri", "ERP 자동화 열기"); gb.type = "button"; gb.onclick = function () { close(); agOpen(); }; em.appendChild(gb); tw.appendChild(em); return; }
      if (AP.up) { tw.appendChild(upPanel()); return; }
      if (AP.busy && (!L.length || AP.withLogin)) { tw.appendChild(progPanel()); return; }
      if (AP.login && !L.length) { tw.appendChild(loginPanel()); return; }
      if (AP.err && !L.length && !AP.busy) { var em4 = E("div", "apempty"); em4.appendChild(E("b", null, "결재 문서를 받지 못했습니다")); em4.appendChild(E("p", null, AP.err)); var rb = E("button", "pcbtn pri", "다시 받기"); rb.type = "button"; rb.onclick = function () { bR.onclick(); }; em4.appendChild(rb); tw.appendChild(em4); return; }
      if (AP.busy) sb0.appendChild(progStrip());
      if (AP.login) tw.appendChild(loginPanel(true));
      if (AP.old) { var em3 = E("div", "apempty"); em3.appendChild(E("b", null, "에이전트를 새 버전으로 바꿔야 합니다")); em3.appendChild(E("p", null, "결재상신 목록은 에이전트 1.6.1부터 읽어 옵니다. ERP 자동화를 열면 새 버전으로 바로 바꿉니다.")); var ub = E("button", "pcbtn pri", "ERP 자동화 열기"); ub.type = "button"; ub.onclick = function () { close(); agOpen(); }; em3.appendChild(ub); tw.appendChild(em3); return; }
      if (!L.length) { var em2 = E("div", "apempty"); em2.appendChild(E("b", null, AP.busy || !AP.at ? "결재 문서를 받는 중입니다" : "최근 3개월 결재 문서가 없습니다")); em2.appendChild(E("p", null, AP.busy || !AP.at ? "처음 한 번은 5초쯤 걸리고 그다음부터는 바로 나옵니다." : "연차 신청 · 주말 근무 신청으로 결재를 올리면 여기에 나옵니다.")); tw.appendChild(em2); return; }
      var t = E("table", "aptb"), th = E("thead"), hr = E("tr");
      ["상신일", "상신자", "종류", "제목", "결재상태", "결재자", "종결일", "문서번호"].forEach(function (h) { hr.appendChild(E("th", null, h)); }); th.appendChild(hr); t.appendChild(th);
      var tb = E("tbody");
      var shown = LP.filter(function (x) { return F0 === "전체" || apKind(x) === F0; });
      if (!shown.length) { var em5 = E("div", "apempty"); em5.appendChild(E("b", null, "해당하는 문서가 없습니다")); em5.appendChild(E("p", null, "최근 3개월 동안 " + (P0 || "팀") + " " + (F0 === "전체" ? "" : F0 + " ") + "결재 문서가 없습니다.")); tw.appendChild(em5); return; }
      shown.sort(function (a, b) { return String(b.REP_DT || "").localeCompare(String(a.REP_DT || "")); }).forEach(function (x) {
        var tr = E("tr"), st = apSt(x), k = apKind(x);
        tr.appendChild(E("td", "dt", String(x.REP_DT || "").slice(0, 10)));
        tr.appendChild(E("td", "nm" + (x.USER_NM === me ? " me" : ""), x.USER_NM || ""));
        tr.appendChild(E("td", "kd", k === "기타" ? (x.FORM_NM || "기타") : k));
        var tt = E("td", "tt"); tt.appendChild(E("b", null, x.DOC_TITLE || "")); tr.appendChild(tt);
        var sc = E("td"); sc.appendChild(E("span", "apst " + st[1], st[0])); tr.appendChild(sc);
        tr.appendChild(E("td", "ln", x.lineUserName || ""));
        tr.appendChild(E("td", "dt", String(x.END_DT || "").slice(0, 10) || "-"));
        tr.appendChild(E("td", "no", x.DOC_NO || ""));
        tb.appendChild(tr);
      });
      t.appendChild(tb); tw.appendChild(t);
    }
    // 예전 에이전트면 이 화면에서 바로 새 버전으로 바꿈 (다른 화면으로 가지 않음 · 다시 설치 안 함)
    function upCheck(force) {
      return agLatest().then(function () {
        var a = String(AG.ver || "").split(" ")[0], b = String(AG.latest || "").split(" ")[0];
        AP.up = force || (a && b && agVcmp(a, b) < 0) ? (AP.up || { st: "need", from: a, to: b }) : null;
        if (AP.up) { AP.up.from = a; AP.up.to = b; } draw(); return !!AP.up;
      });
    }
    function upPanel() {
      var u = AP.up, em = E("div", "apempty apup");
      if (u.st === "done") {
        em.appendChild(E("span", "apcap", "에이전트 업데이트 완료"));
        em.appendChild(E("b", null, "최신 버전(v" + u.to + ")으로 바뀌었습니다"));
        em.appendChild(E("p", null, agNotesSince(u.from, u.to).slice(0, 3).map(function (x) { return x[0]; }).join(" ")));
        var ok = E("button", "pcbtn pri", "확인하고 목록 보기"); ok.type = "button"; ok.onclick = function () { AP.up = null; try { localStorage.setItem("agVerSeen", u.to); } catch (eV) {} AP.busy = true; draw(); load(true); }; em.appendChild(ok); return em;
      }
      em.appendChild(E("span", "apcap", "에이전트 업데이트"));
      em.appendChild(E("b", null, "새 버전" + (u.to ? "(v" + u.to + ")" : "") + "으로 바꿔야 결재상신 목록이 나옵니다"));
      em.appendChild(E("p", null, u.st === "run" ? "새 버전으로 바꾸고 있습니다. 5초쯤 걸립니다." : u.st === "bad" ? u.msg : "지금 버전 v" + (u.from || "-") + " · 버튼 한 번으로 바꾸고 다시 설치하지 않습니다."));
      if (u.st !== "run") { var bt = E("button", "pcbtn pri", "지금 새 버전으로 바꾸기"); bt.type = "button"; bt.onclick = upRun; em.appendChild(bt); }
      else em.appendChild(E("span", "apspin"));
      return em;
    }
    function upRun() {
      var want = AP.up.to, t0 = Date.now(); AP.up.st = "run"; draw();
      agFetch("/update").then(function (r) {
        if (!r.ok) { AP.up.st = "bad"; AP.up.msg = (r.error || "바꾸지 못했습니다") + ". 진행 중인 작업이 끝난 뒤 다시 누릅니다."; draw(); return; }
        (function wait() {
          if (closed0) return;
          if (Date.now() - t0 > 30000) { AP.up.st = "bad"; AP.up.msg = "새 버전으로 바뀌지 않았습니다. 바탕화면의 1-B ERP 에이전트를 한 번 실행한 뒤 다시 누릅니다."; draw(); return; }
          setTimeout(function () { agStatus().then(function () { var v = String(AG.ver || "").split(" ")[0]; if (AG.ok && v && (!want || agVcmp(v, want) >= 0)) { AP.up = { st: "done", to: v }; AP.old = false; draw(); } else wait(); }); }, 1200);
        })();
      }).catch(function () { AP.up.st = "bad"; AP.up.msg = "에이전트에 연결하지 못했습니다."; draw(); });
    }
    // 전자결재 로그인 (에이전트 전용 브라우저는 내 크롬과 따로라 처음 한 번 필요 · 비밀번호는 저장하지 않음)
    var LG = null;
    function loginPanel(slim) {
      if (!LG) {
        LG = E("form", "aplg"); var idI = E("input"), pwI = E("input"), sb = E("button", "pcbtn pri", "로그인"), ms = E("span", "aplgm");
        idI.placeholder = "ERP 아이디"; idI.autocomplete = "username"; pwI.type = "password"; pwI.placeholder = "비밀번호"; pwI.autocomplete = "current-password"; sb.type = "submit";
        try { idI.value = localStorage.getItem("agErpId") || ""; } catch (eI) {}
        LG.appendChild(idI); LG.appendChild(pwI); LG.appendChild(sb); LG._m = ms;
        LG.onsubmit = function (e) {
          e.preventDefault(); var id = idI.value.trim(), pw = pwI.value; if (!id || !pw) { ms.textContent = "아이디와 비밀번호를 넣습니다."; return; }
          try { localStorage.setItem("agErpId", id); } catch (eS) {}
          sb.disabled = true; ms.textContent = "로그인하는 중입니다"; AP.busy = true; AP.withLogin = true; AP.stage = "wait"; AP.marks = {}; AP.el = 0; draw();
          agFetch("/aplogin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: id, pw: pw }) }).then(function (r) {
            pwI.value = ""; sb.disabled = false; if (!r.ok) { ms.textContent = r.error || "로그인하지 못했습니다."; return; }
            AP.busy = true; clearTimeout(polT0); polT0 = setTimeout(function () { load(false); }, 800);
          }).catch(function () { sb.disabled = false; ms.textContent = "에이전트에 연결하지 못했습니다."; });
        };
      }
      LG._m.textContent = AP.busy ? (AP.lmsg || "로그인하는 중입니다") : /로그인되지/.test(AP.err) ? AP.err : "";
      var em = E("div", "apempty aplogin" + (slim ? " slim" : ""));
      em.appendChild(E("span", "apcap", "처음 한 번만"));
      em.appendChild(E("b", null, "전자결재에 로그인하면 목록이 나옵니다"));
      em.appendChild(E("p", null, "에이전트는 크롬과 따로 쓰는 전용 브라우저라서 전자결재 로그인을 한 번 해야 합니다. 비밀번호는 저장하지 않고, 에이전트가 켜져 있는 동안 5분마다 목록을 받아 로그인이 유지됩니다."));
      em.appendChild(LG); em.appendChild(LG._m); return em;
    }
    // 받는 과정 표시 — 누가 열어도 지금 어디까지 왔는지 보이게 (로그인 → 전자결재 열기 → 문서 받기 → 팀 문서 고르기)
    function apSteps() {
      var st = [["ready", "에이전트 준비"], ["open", "전자결재 열기"], ["fetch", "결재 문서 받기"], ["filter", (AP.dept || "제조1-B팀") + " 문서 고르기"]];
      if (AP.withLogin) st.splice(1, 0, ["login", "전자결재 로그인"]);
      var cur = AP.stage === "wait" ? -1 : st.map(function (x) { return x[0]; }).indexOf(AP.stage);
      return { list: st, cur: cur };
    }
    function apSec(v) { return (Math.round((+v || 0) * 10) / 10).toFixed(1) + "초"; }
    function progPanel() {
      var S = apSteps(), em = E("div", "apempty approg");
      em.appendChild(E("span", "apcap", AP.withLogin ? "로그인하고 불러오는 중" : "불러오는 중"));
      em.appendChild(E("b", null, AP.stage === "wait" ? "진행 중인 작업이 끝나면 바로 불러옵니다" : "전자결재에서 " + (AP.dept || "제조1-B팀") + " 결재 문서를 불러오고 있습니다"));
      var ol = E("ol", "apsteps");
      S.list.forEach(function (x, i) {
        var li = E("li", i < S.cur ? "dn" : i === S.cur ? "on" : ""); li.appendChild(E("i", null, String(i + 1))); li.appendChild(E("span", null, x[1]));
        var m = AP.marks && AP.marks[S.list[i + 1] && S.list[i + 1][0]];
        li.appendChild(E("em", null, i < S.cur ? (m != null ? apSec(m - (AP.marks[x[0]] || 0)) : "완료") : i === S.cur ? "진행 중" : "대기"));
        ol.appendChild(li);
      });
      em.appendChild(ol);
      em.appendChild(E("p", null, "경과 " + apSec(AP.el) + " · 처음 한 번은 5초쯤, 그다음부터는 1초 안에 끝납니다."));
      return em;
    }
    function progStrip() {
      var S = apSteps(), d = E("div", "apstrip"), cur = S.cur >= 0 ? S.list[S.cur][1] : "다른 작업이 끝나기를 기다리는 중";
      d.appendChild(E("span", "apbarx")); d.appendChild(E("b", null, "새로 불러오는 중입니다")); d.appendChild(E("span", null, cur + " · " + apSec(AP.el)));
      return d;
    }
    function load(refresh) {
      clearTimeout(polT0); if (closed0 || AP.up) return;
      agStatus().then(function () {
        if (closed0) return;
        if (!AG.ok) { draw(); polT0 = setTimeout(function () { load(false); }, 5000); return; }
        return agFetch("/approvals" + (refresh ? "?refresh=1" : "")).then(function (r) {
          if (!r || !("list" in r)) { AP.old = true; AP.busy = false; upCheck(true); return; }   // 예전 에이전트(1.5 전)는 목록을 못 받음 → 새 버전 안내
          AP.old = false; AP.dept = r.dept || AP.dept; AP.stage = r.stage || ""; AP.marks = r.marks || {}; AP.withLogin = !!r.withLogin; AP.el = r.el || 0; AP.busy = r.busy; AP.jobBusy = r.jobBusy; AP.err = r.err || ""; AP.login = !!r.login; AP.lmsg = r.loginMsg || "";
          if (r.at && r.at !== AP.at) { AP.list = r.list || []; AP.at = r.at; try { localStorage.setItem("agApList", JSON.stringify({ list: AP.list, at: AP.at })); } catch (eS) {} }
          draw(); polT0 = setTimeout(function () { load(!r.busy); }, r.busy ? 400 : 60000);   // 받는 중이면 0.7초마다 확인 · 다 받으면 열려 있는 동안 1분마다 새로 받음
        });
      }).catch(function () { draw(); });
    }
    bR.onclick = function () { AP.busy = true; draw(); load(true); };
    bL.onclick = function () { close(); agOpen("leave"); };
    bO.onclick = function () { close(); agOpen("ot"); };
    D.body.appendChild(ov); draw(); requestAnimationFrame(function () { ov.classList.add("on"); });
    agStatus().then(function () { return AG.ok ? upCheck(false) : false; }).then(function (need) { if (!need) load(true); });   // 예전 버전이면 이 화면에서 먼저 바꿈 · 아니면 바로 새로 읽음 (받는 동안은 지난번 목록을 보여 줌)
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    function close() { closed0 = true; clearTimeout(polT0); D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); try { pcSync(); } catch (e) {} }
    xb.onclick = function () { close(); }; D.addEventListener("keydown", key, true);
  }
  window.apOpen = apOpen;
  function agOpen(job0) {   // job0: "leave" · "ot" · "card" (근무시간 결재상신 목록에서 바로 열 때)
    var me = myName(); if (!me) { toast("이름을 먼저 골라야 합니다", true); return; }
    var old = D.getElementById("pcotm"); if (old) old.parentNode.removeChild(old);
    agStatus().then(function () { if (AG.ok) agFetch("/warm").catch(function () {}); }).catch(function () {});   // 2026-12-17 화면을 여는 동안 전용 브라우저를 미리 켜 둠 → 실행을 누르면 바로 화면이 나옴
    var S = { t: "연차", a: agNextWork(), b: "", why: "", title: "", tEdit: false, test: false, tab: 0, mode: 0, job: "leave" };
    try { var jb = job0 || localStorage.getItem("agJob"); if (jb === "card" || jb === "ot" || jb === "leave") S.job = jb; if (job0) localStorage.setItem("agJob", job0); } catch (eJ) {}
    var lead = LEADERS.indexOf(me) >= 0, line = (lead ? [me] : [me, "고현우"]).concat(["천래경", "최동원"]);
    var ov = E("div", "agp"); ov.id = "pcotm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "에이전트 연차 신청"); ov.appendChild(bx);
    /* 2026-12-29: 창 안 목록 끝까지 굴린 뒤 휠이 뒤 앱 화면까지 굴리던 것 — 굴릴 수 있는 칸 안에서만 굴러갑니다 */
    ov.addEventListener("wheel", function (e) { if (e.defaultPrevented) return; var el = e.target, dy = e.deltaY, dx = e.deltaX;
      while (el && el !== ov) { var cs = getComputedStyle(el); if (Math.abs(dy) >= Math.abs(dx) ? /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) : /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1)) return; el = el.parentElement; }
      e.preventDefault(); }, { passive: false });
    bx.setAttribute("aria-label", "에이전트 ERP 자동화");
    // 위 줄: ERP 자동화 · 작업(연차 신청 · 법인카드) · 실행/내역
    var hd = E("div", "agph"), ht = E("div", "agpt"); ht.appendChild(E("span", "cap", "에이전트")); var h3 = E("h3", null, "ERP 자동화"); ht.appendChild(h3);
    var jobs = E("div", "agjobs"); [["leave", "연차 신청"], ["ot", "연장근로"], ["card", "법인카드"]].forEach(function (x) { var b = E("button"); b.type = "button"; b.dataset.k = x[0]; b.appendChild(E("b", null, x[1])); b.onclick = function () { if (S.job === x[0]) return; S.job = x[0]; S.tab = 0; try {   /* 2026-12-19 내역을 보던 중이면 내역 그대로 (작업마다 기록) */ localStorage.setItem("agJob", S.job); } catch (eJ) {} layout(); flowDraw(); }; jobs.appendChild(b); }); ht.appendChild(jobs);
    var seg = E("div", "agseg"); ["실행", "내역", "메모"].forEach(function (t, i) {   /* 2026-12-28 메모: 법인카드일 때만 */ var b = E("button", null, t); b.type = "button"; b.onclick = function () { S.mode = i; layout(); }; seg.appendChild(b); }); ht.appendChild(seg); hd.appendChild(ht);
    var vr = E("div", "agver"), vt = E("span"), upb = E("button", "otext", "지금 새 버전으로 바꾸기"); upb.type = "button"; upb.style.display = "none"; vr.appendChild(vt); vr.appendChild(upb); hd.appendChild(vr);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    // 본문: 왼쪽 실시간 화면 · 오른쪽 탭
    var body = E("div", "agpb"), LP = E("div", "aglp"), RP = E("div", "agrp"); body.appendChild(LP); body.appendChild(RP); bx.appendChild(body);
    var bar = E("div", "agbar"), wurl = E("span", "agwu"), wst = E("em", "agws"); bar.appendChild(wurl); bar.appendChild(wst); LP.appendChild(bar);
    var strip = E("div", "agstrip"); LP.appendChild(strip);
    var view = E("div", "agview"); LP.appendChild(view);
    var tabs = E("div", "agtabs"); RP.appendChild(tabs);
    var prog = E("div", "agprog"), pgT = E("div", "agpgt"), pgL = E("b"), pgR = E("span"), trk = E("div", "agtrk"), trkI = E("i"), pgS = E("small");
    pgT.appendChild(pgL); pgT.appendChild(pgR); trk.appendChild(trkI); prog.appendChild(pgT); prog.appendChild(trk); prog.appendChild(pgS); RP.appendChild(prog);
    var pane = E("div", "agpane"); RP.appendChild(pane);
    var hist = E("div", "aghist"); body.appendChild(hist);
    // 신청 탭 (입력)
    var F = E("div", "agform");
    var s1 = E("section", "ots"); s1.appendChild(E("h4", null, "휴가 종류")); var ty = E("div", "agty"); s1.appendChild(ty); F.appendChild(s1);
    AG_TYPES.forEach(function (o) { var b = E("button"); b.type = "button"; b.dataset.k = o[0]; b.appendChild(E("b", null, o[0])); b.appendChild(E("small", null, o[1] === 1 ? (o[0] === "공가" ? "연차 차감 없음" : "하루") : o[1] + "일")); b.onclick = function () { S.t = o[0]; draw(); }; ty.appendChild(b); });
    var s2 = E("section", "ots"); s2.appendChild(E("h4", null, "기간"));
    var r2 = E("div", "otrow"), da = E("input", "otin"), dsh = E("span", "otdash", "~"), db = E("input", "otin"); da.type = db.type = "date"; r2.appendChild(da); r2.appendChild(dsh); r2.appendChild(db);
    var dtag = E("span", "ottag"); s2.appendChild(r2); s2.appendChild(dtag);
    var quick = E("div", "otq"); s2.appendChild(quick); F.appendChild(s2);
    (function () { var k = addY(todayY(), 1), n = 0; for (var i = 0; i < 21 && n < 5; i++) { if (!otOff(k)) { (function (kk) { var b = E("button", null, md(kk) + " " + otDw(kk)); b.type = "button"; b.dataset.k = kk; b.onclick = function () { S.a = kk; S.b = ""; draw(); }; quick.appendChild(b); })(k); n++; } k = addY(k, 1); } })();
    var s3 = E("section", "ots"); s3.appendChild(E("h4", null, "잔여 연차 · 같은 날 연차")); var kp = E("div", "agk"), mates = E("div", "agm"); s3.appendChild(kp); s3.appendChild(mates); F.appendChild(s3);
    var s4 = E("section", "ots"); s4.appendChild(E("h4", null, "신청 사유"));
    var win = E("input", "otin wide"); win.type = "text"; win.maxLength = 60; win.placeholder = "개인사유"; s4.appendChild(win);
    s4.appendChild(E("h4", "agh2", "결재 제목")); var tin = E("input", "otin wide"); tin.type = "text"; tin.maxLength = 80; s4.appendChild(tin);
    s4.appendChild(E("p", "otnote", "제목은 지난 신청서와 같은 형식으로 만듭니다. 직접 고칠 수 있습니다.")); F.appendChild(s4);
    var s5 = E("section", "ots"); s5.appendChild(E("h4", null, "결재선"));
    var lw = E("div", "otln"); line.forEach(function (n, i) { lw.appendChild(E("span", i === 0 ? "me" : "", pnm(n))); }); s5.appendChild(lw);
    var dl = E("dl", "otdl"); [["합의", "없음"], ["수신 및 참조", "남희곤 · 황정하 (양식 기본값) + 제조본부"]].forEach(function (x) { dl.appendChild(E("dt", null, x[0])); dl.appendChild(E("dd", null, x[1])); }); s5.appendChild(dl); F.appendChild(s5);
    var WF = E("ol", "agwf"), LG = E("div", "aglg");
    // 실행 버튼 · 시험 체크 (왼쪽 대기 화면에 놓임)
    var go = E("button", "pcbtn pri agrun", "실행"); go.type = "button";
    var tst = E("label", "agtest"), tcb = E("input"); tcb.type = "checkbox"; tst.appendChild(tcb); tst.appendChild(E("span", null, "시험만 해 보기 · 일수산정까지 하고 취소로 닫습니다 (저장 안 함)"));
    tcb.onchange = function () { S.test = tcb.checked; go.textContent = S.test ? "시험 실행" : "실행"; flowDraw(); };
    // ── 연장근로 신청서 (토/일/휴일 · 양식 1036) — 예전 연장근로 창의 입력을 그대로 씀 · 에이전트가 양식을 열고 채움 ──
    var OT_G = [["접속", [["gwlogin", "로그인 확인"], ["form", "양식 열기"]]], ["제목 · 본문", [["temp", "임시 저장 안내 닫기"], ["title", "제목"], ["body", "본문 (주 근로시간 · 시간 테이블)"]]],
      ["수신 및 참조", [["ref_남희곤", "남희곤"], ["ref_인사/기획팀", "인사/기획팀"], ["ref_제조본부", "제조본부"]]], ["상신", [["final", "직접 확인 후 상신"]], 1]];
    var OP = otLoad(), O = { date: otNextOff(), st: OP.st || "08:00", en: OP.en || "17:00", why: "", week: [], rows: [], name: me, otOver: null };
    var OF = E("div", "agform");
    var o1 = E("section", "ots"); o1.appendChild(E("h4", null, "연장 근무일"));
    var or1 = E("div", "otrow"), odin = E("input", "otin"); odin.type = "date"; or1.appendChild(odin); var odtag = E("span", "ottag"); o1.appendChild(or1); o1.appendChild(odtag);
    var oq = E("div", "otq"); o1.appendChild(oq); OF.appendChild(o1);
    (function () { var k = addY(todayY(), 1), n = 0; for (var i = 0; i < 21 && n < 4; i++) { if (otOff(k)) { (function (kk) { var b = E("button", null, md(kk) + " " + otDw(kk) + (otHoli(kk) ? " · " + otHoli(kk) : "")); b.type = "button"; b.dataset.k = kk; b.onclick = function () { otSetDate(kk); }; oq.appendChild(b); })(k); n++; } k = addY(k, 1); } })();
    var o2 = E("section", "ots"); o2.appendChild(E("h4", null, "근무 시간"));
    var or2 = E("div", "otrow"), ost = E("select", "otin"), oen = E("select", "otin");
    for (var mm0 = 300; mm0 <= 1440; mm0 += 30) { var x1 = E("option", null, otHm(mm0)); x1.value = otHm(mm0); ost.appendChild(x1); var x2 = E("option", null, otHm(mm0)); x2.value = otHm(mm0); oen.appendChild(x2); }
    ost.value = O.st; oen.value = O.en; or2.appendChild(ost); or2.appendChild(E("span", "otdash", "~")); or2.appendChild(oen); o2.appendChild(or2); var ohtag = E("span", "ottag g"); o2.appendChild(ohtag);
    o2.appendChild(E("p", "otnote", "12시~13시 점심, 18시~18시30분 저녁은 휴게시간으로 자동 표기하고 근로시간에서 뺍니다.")); OF.appendChild(o2);
    var o3 = E("section", "ots"); o3.appendChild(E("h4", null, "연장 근무 사유"));
    var owin = E("input", "otin wide"); owin.type = "text"; owin.maxLength = 80; owin.placeholder = "예: HH91-249 (긴급) Final Test 작업"; o3.appendChild(owin);
    var orec = E("div", "otq"); (OP.why || []).slice(0, 5).forEach(function (w) { var b = E("button", null, w); b.type = "button"; b.onclick = function () { owin.value = w; O.why = w; otDraw(); }; orec.appendChild(b); }); if (orec.childNodes.length) o3.appendChild(orec);
    OF.appendChild(o3);
    var o4 = E("section", "ots"); o4.appendChild(E("h4", null, "주 근로시간")); o4.appendChild(E("p", "otnote", "평일은 8시간, 앱에 연차 · 공가를 넣은 날은 0, 반차는 그 시간입니다. 연장 근무일은 근무 시간으로 계산합니다. 모든 칸을 고칠 수 있습니다."));
    var owk = E("div", "otwk"); o4.appendChild(owk); OF.appendChild(o4);
    var o5 = E("section", "ots"); o5.appendChild(E("h4", null, "시간별 업무내용")); o5.appendChild(E("p", "otnote", "업무내용을 비워 두면 사유가 그대로 들어갑니다."));
    var otbx = E("div", "ottb"); o5.appendChild(otbx); OF.appendChild(o5);
    var o6 = E("section", "ots"); o6.appendChild(E("h4", null, "결재선"));
    var olw = E("div", "otln"); line.forEach(function (n, i) { olw.appendChild(E("span", i === 0 ? "me" : "", pnm(n))); }); o6.appendChild(olw);
    var odl = E("dl", "otdl"); [["합의", "남희곤"], ["수신 및 참조", "남희곤 · 인사/기획팀 · 제조본부"]].forEach(function (x) { odl.appendChild(E("dt", null, x[0])); odl.appendChild(E("dd", null, x[1])); }); o6.appendChild(odl);
    o6.appendChild(E("p", "otnote", "결재선 · 합의는 양식에 미리 들어가 있습니다. 수신 및 참조는 에이전트가 넣습니다.")); OF.appendChild(o6);
    function otSetDate(k) {
      O.date = k; O.otOver = null;
      O.week = otWeek(k).map(function (d) { if (d === k) return null; if (otOff(d)) return ""; var v = otCell(me, d); if (v == null || v === "") return 8; if (/^[\d.]+$/.test(v)) { var n = +v; return n > 0 && n < 8 ? n : 8; } return /^(토|일)$/.test(v) ? 8 : 0; });
      otDraw();
    }
    function otDraw() {
      O.st = ost.value; O.en = oen.value; O.why = owin.value.trim(); odin.value = O.date;
      var a = otMin(O.st), b = otMin(O.en), bad = b <= a, keep = {};
      O.rows.forEach(function (r) { keep[r.a + "-" + r.b] = r; });
      O.rows = bad ? [] : otRows(a, b).map(function (r) { var k0 = keep[r.a + "-" + r.b]; if (k0) { r.lab = k0.lab; if (!r.brk) { r.job = k0.job; r.note = k0.note; } } return r; });
      var hrs = bad ? 0 : otWork(O.rows), days = otWeek(O.date), di = days.indexOf(O.date);
      O.week[di] = O.otOver != null && O.otOver !== "" ? O.otOver : hrs;
      ohtag.textContent = bad ? "끝나는 시간이 시작보다 빠릅니다" : "휴게 빼고 " + otNum(hrs) + "시간"; ohtag.className = "ottag " + (bad ? "r" : "g");
      var hol = otHoli(O.date); odtag.textContent = otDw(O.date) + "요일" + (hol ? " · " + hol : "") + (otOff(O.date) ? "" : " · 평일입니다 (평일 연장근로는 다른 양식입니다)"); odtag.className = "ottag " + (otOff(O.date) ? "g" : "r");
      qa("button", oq).forEach(function (x) { x.classList.toggle("on", x.dataset.k === O.date); });
      owk.innerHTML = "";
      days.forEach(function (k, i) {
        var c = E("div", "otd" + (k === O.date ? " on" : "") + (otOff(k) ? " off" : "")); c.appendChild(E("span", null, otDw(k) + " " + md(k)));
        var inp = E("input"); inp.type = "text"; inp.inputMode = "decimal"; inp.value = O.week[i] === "" || O.week[i] == null ? "" : otNum(O.week[i]);
        inp.oninput = function () { var v = inp.value.replace(/[^\d.]/g, ""); inp.value = v; O.week[i] = v === "" ? "" : +v; if (k === O.date) O.otOver = O.week[i]; otCum(); };
        c.appendChild(inp); c.appendChild(E("small")); owk.appendChild(c);
      });
      otCum();
      otbx.innerHTML = "";
      if (!O.rows.length) otbx.appendChild(E("p", "otnote", "근무 시간을 다시 골라야 합니다."));
      O.rows.forEach(function (r) {
        var row = E("div", "ottr" + (r.brk ? " brk" : "")), tm = E("input", "tm"); tm.type = "text"; tm.maxLength = 20; tm.value = r.lab || (otLab(r.a) + " ~ " + otLab(r.b));
        tm.oninput = function () { var v = tm.value.trim(); r.lab = v && v !== otLab(r.a) + " ~ " + otLab(r.b) ? v : ""; }; row.appendChild(tm);
        if (r.brk) row.appendChild(E("span", "bk", r.brk));
        else { var jj = E("input"); jj.type = "text"; jj.placeholder = O.why || "사유와 같습니다"; jj.value = r.job || ""; jj.oninput = function () { r.job = jj.value; }; row.appendChild(jj);
          var nt = E("input", "nt"); nt.type = "text"; nt.placeholder = "비고"; nt.value = r.note || ""; nt.oninput = function () { r.note = nt.value; }; row.appendChild(nt); }
        otbx.appendChild(row);
      });
      if (S.job === "ot" && SV) flowDraw();   // 처음 그릴 때(화면 준비 전)는 건너뜀
    }
    function otCum() { var cum = 0; qa(".otd", owk).forEach(function (c, i) { var v = O.week[i], sm = q("small", c); if (v === "" || v == null || isNaN(+v)) sm.textContent = ""; else { cum += +v; sm.textContent = "누적 " + otNum(cum); } c.classList.toggle("over", cum > 52 && v !== "" && v != null); }); }
    odin.onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(odin.value)) otSetDate(odin.value); };
    ost.onchange = oen.onchange = function () { O.otOver = null; otDraw(); };
    owin.oninput = function () {   // 2026-12-17 글자마다 화면을 다시 그려서 입력 칸이 풀리던 것 → 왼쪽 신청 내용만 바로 고침
      var had = !!O.why; O.why = owin.value.trim(); qa(".ottr input:not(.nt):not(.tm)", otbx).forEach(function (x) { x.placeholder = O.why || "사유와 같습니다"; });
      if (!(S.job === "ot" && SV)) return;
      if (had !== !!O.why) {   // 비었다 ↔ 채워졌다가 바뀔 때만 다시 그림 · 입력 칸과 글자 위치는 그대로
        var a0 = owin.selectionStart, a1 = owin.selectionEnd; flowDraw();
        if (document.activeElement !== owin) { try { owin.focus(); owin.setSelectionRange(a0, a1); } catch (eF) {} }
      } else { var ab = document.querySelector(".agpv h4"); if (ab) ab.textContent = otTitle(O); var aw = document.querySelector(".agpv .why"); if (aw) aw.textContent = O.why || "아직 넣지 않았습니다"; }
    };
    function otStart() {
      O.why = owin.value.trim();
      if (!O.why) { S.tab = 0; flowDraw(); try { owin.focus(); } catch (eF) {} toast("연장 근무 사유를 넣어야 합니다", true); return; }
      if (!O.rows.length) { toast("근무 시간을 다시 골라야 합니다", true); return; }
      var title = otTitle(O), html = otHtml({ date: O.date, why: O.why, week: O.week, rows: O.rows, name: me });
      agDlg({ cap: "연장근로 신청서 (토/일/휴일)", title: title, text: "전자결재 양식을 열고 제목 · 본문 · 수신 및 참조까지 채웁니다. 마지막 상신은 아래 화면에서 직접 누릅니다.",
        rows: [["근무일", agDot(O.date) + " (" + otDw(O.date) + ")" + (otHoli(O.date) ? " · " + otHoli(O.date) : "")], ["근무 시간", O.st + " ~ " + O.en + " · " + ohtag.textContent], ["사유", O.why], ["수신 및 참조", "남희곤 · 인사/기획팀 · 제조본부"], ["마지막 상신", "직접 누릅니다", "acc"]],
        buttons: [{ t: "취소" }, { t: "진행", pri: 1, fn: function () {
          var w0 = (OP.why || []).filter(function (x) { return x !== O.why; }); w0.unshift(O.why); OP.why = w0.slice(0, 8); OP.st = O.st; OP.en = O.en; otSaveP(OP);
          go.disabled = true;
          agFetch("/overtime", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: title, html: html, url: otFormUrl() }) })
            .then(function (r) { if (!r.ok) { toast(r.error || "시작하지 못했습니다", true); go.disabled = false; return; } AG.livePrev = (AG.st && AG.st.job && AG.st.job.id) || ""; AG.live = null; S.tab = 1; setTimeout(function () { agStatus().then(function (s0) { if (s0 && s0.job && s0.job.id !== AG.livePrev) { AG.live = s0.job.id; AG.livePrev = null; } draw(); poll(); }); }, 400); toast("에이전트가 연장근로 신청서를 채우기 시작했습니다"); })
            .catch(function () { toast("에이전트에 연결하지 못했습니다", true); go.disabled = false; AG.ok = false; flowDraw(); });
        } }] });
    }
    otSetDate(O.date);
    // ── 법인카드 결의서 (2026-12-18 Smart PM 법인카드 에이전트와 같은 흐름 · 6묶음 18단계) ──
    //    에이전트가 ERP 결의서입력에서 카드 결의서를 만들고 승인내역을 조회 → 이 화면 '건별 입력'에서 행마다 예산단위 · 프로젝트 · 적요를 고르고 [입력 완료]
    //    → 에이전트가 과세분 적용 · 불공분 적용 · 저장(F7)까지 · 상신은 ERP 결의서에서 직접
    var CD_STEP = {   // id: [이름, 설명, 예상 초]
      login: ["로그인", "ERP(옴니솔) 접속 · 로그인 확인", 6], user_type: ["회계 사용자 전환", "소속이 전사공통(회계)가 아니면 에이전트가 바꿉니다", 1], menu_nav: ["결의서입력 화면", "재무회계 · 전표관리 · 결의서입력", 1],
      set_gubun: ["결의구분: 카드", "결의구분을 카드로 바꿉니다", 1], add_row: ["상세행 추가(F3)", "카드 결의서와 상세행을 만듭니다", 2], set_acct_date: ["회계일 설정", "카드 쓴 달의 말일 · 결의내역", 1],
      open_evdn: ["증빙유형 선택", "상세행 증빙 돋보기", 3], select_evdn: ["법인카드 선택", "증빙 01 법인카드 → 승인내역 창", 2],
      select_all_cards: ["카드 전체선택", "카드번호 돋보기 → 전체선택 → 적용", 2], set_period: ["승인일 기간", "카드 사용 기간", 1], query: ["조회", "승인내역을 읽습니다", 3],
      prefill: ["예산단위 · 프로젝트 준비", "목록을 받고 행마다 추천값을 채웁니다", 6], collect_rows: ["건별 입력", "행마다 예산단위 · 프로젝트 · 적요를 확인하고 [입력 완료]", 0],
      fill_rows: ["입력값 반영", "같은 값끼리 묶어 체크 → 일괄적용", 4], apply_doc: ["과세분 적용", "과세 행 체크 → 적용 → 결의서 반영", 3],
      switch_evdn: ["불공 전환", "상세행 추가(F3) → 증빙 02 법인카드(불공) → 재조회", 4], apply_pass2: ["불공분 반영 · 적용", "불공 행에 같은 값을 넣고 적용", 5], save_final: ["저장(F7) · 결재상신", "저장 · 결의번호 확인 → ERP 결재상신으로 결재 양식 띄움 (상신은 직접)", 6]
    };
    var CARD_G = [["접속", ["login", "user_type", "menu_nav"]], ["결의서 준비", ["set_gubun", "add_row", "set_acct_date", "open_evdn", "select_evdn"]], ["승인내역 조회", ["select_all_cards", "set_period", "query"]],
      ["건별 입력", ["prefill", "collect_rows", "fill_rows"]], ["문서 반영", ["apply_doc", "switch_evdn", "apply_pass2"]], ["저장", ["save_final"]]].map(function (g) { return [g[0], g[1].map(function (k) { return [k, CD_STEP[k][0]]; })]; });
    var CD_CUT = 9;   // 회계시점 결정일: 9일까지는 지난달 사용분 · 10일부터 이번 달
    function cdLast(y, m) { return ymdOf(new Date(y, m, 0)); }   // m: 1~12
    var C = (function () {
      var t = todayY(), y = +t.slice(0, 4), m = +t.slice(5, 7), d = +t.slice(8, 10), a, b;
      if (d <= CD_CUT) { var pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y; a = py + "-" + ("0" + pm).slice(-2) + "-01"; b = cdLast(py, pm); }
      else { a = t.slice(0, 8) + "01"; b = t; }
      return { a: a, b: b, acc: "", accEd: false };
    })();
    function cdCalc() {   // 회계일 (회계팀 매뉴얼 2026-12-22): 지난달 사용분 = 그달 말일 · 이번 달 사용분을 1~20일에 쓰면 마지막 사용일 ~ 24일(오늘 · 24일 넘지 않게) · 21일부터 쓰면 말일
      var b = C.b || todayY(), y = +b.slice(0, 4), m = +b.slice(5, 7), T = todayY();
      if (C.accEd) return;
      if (b.slice(0, 7) === T.slice(0, 7) && +T.slice(8, 10) <= 20) { var d24 = b.slice(0, 8) + "24", t0 = T < b ? b : T; C.acc = t0 > d24 ? d24 : t0; }
      else C.acc = cdLast(y, m);
    }
    function cdN(n) { return Math.round(+n || 0).toLocaleString("ko-KR"); }
    function cdTitle() { return (+(C.b || todayY()).slice(5, 7)) + "월 법인카드 지출결의서(" + (S.asWho || me) + ")"; }   // 2026-12-23: 다른 ERP 계정으로 그대로 실행하면 그 계정 이름
    var CD_LINE = ["고현우", "천래경", "최동원"], CD_AGREE = ["이정호"], CD_RANK = { "고현우": "팀장", "천래경": "총괄팀장", "최동원": "COO", "이정호": "회계팀" };   // 2026-12-30 손성민 기준 (제조1-B): 결재 본인 → 고현우 → 천래경 → 최동원 · 합의 이정호 · 수신및참조 제조본부(동탄) · 회계팀 · 제조본부(성남)
    function cdLineArr() { var w = S.asWho || me; return CD_LINE.filter(function (n) { return n !== w; }); }   // 기안자 본인은 담당 칸 · 팀장이 쓰면 고현우(담당) → 천래경 → 최동원
    function cdLine() { return [(S.asWho || me) + "(기안)"].concat(cdLineArr().map(function (n) { return n + " " + CD_RANK[n]; })).join(" → ") + " · 합의 " + CD_AGREE.join(" · "); }
    var CF = E("div", "agform cdform");
    var c1 = E("section", "ots"); c1.appendChild(E("h4", null, "카드 사용 기간"));
    var cr1 = E("div", "otrow"), ca = E("input", "otin"), cb = E("input", "otin"); ca.type = cb.type = "date"; cr1.appendChild(ca); cr1.appendChild(E("span", "otdash", "~")); cr1.appendChild(cb); c1.appendChild(cr1);
    var cq = E("div", "otq"); c1.appendChild(cq);
    c1.appendChild(E("p", "otnote", "매월 " + CD_CUT + "일까지는 지난달 사용분, " + (CD_CUT + 1) + "일부터는 이번 달 사용분을 고릅니다. 결의서는 카드를 쓴 달 기준으로 한 장씩 씁니다."));
    CF.appendChild(c1);
    var c2 = E("section", "ots"); c2.appendChild(E("h4", null, "회계일"));
    var cdl2 = E("div", "cdd"), cacc = E("input", "otin"); cacc.type = "date";
    var cr2 = E("label", "cdr"); cr2.appendChild(E("span", null, "회계일")); cr2.appendChild(cacc); cr2.appendChild(E("small", null, "카드 쓴 달의 말일 · 지난달 사용분은 지난달 말일, 이번 달 사용분은 이번 달 말일입니다")); cdl2.appendChild(cr2);
    c2.appendChild(cdl2); CF.appendChild(c2);
    /* 2026-12-30 손성민 요청: 결재 본문 '사용인원'을 날짜별로 여기서 고름 → 결재 양식 본문에 그대로 들어감 (메모에 적은 인원이 먼저 채워짐 · 없으면 본인) */
    var c4 = E("section", "ots cdppl"), c4h = E("h4", null, "사용인원"); c4.appendChild(c4h);
    c4.appendChild(E("p", "otnote", "결재 본문에 날짜별로 들어가는 사용인원입니다. 이름을 눌러 고르고, 팀원이 아닌 사람은 아래 칸에 쉼표로 적습니다. 메모에 적은 인원이 먼저 채워집니다."));
    var cpl = E("div", "cpl"); c4.appendChild(cpl);
    var cpa = E("div", "cpadd"), cpd = E("input", "otin"), cpb = E("button", "otext", "날짜 추가"); cpd.type = "date"; cpb.type = "button"; cpa.appendChild(cpd); cpa.appendChild(cpb); c4.appendChild(cpa);
    CF.appendChild(c4);
    var CDP = {}; try { CDP = JSON.parse(localStorage.getItem("cdPpl2") || "{}") || {}; } catch (eP) { CDP = {}; }
    function cpSave() { try { var k = Object.keys(CDP).sort(); while (k.length > 120) delete CDP[k.shift()]; localStorage.setItem("cdPpl2", JSON.stringify(CDP)); } catch (eS) {} }
    function cpSplit(t) { return String(t || "").split(/[,，、\s]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
    function cpMemo(d, amt) {   // 메모: 같은 날짜 · 같은 금액 먼저, 없으면 같은 날짜
      var memo = (CM.rows || []).filter(function (m) { return m.who === meK && m.d === d && String(m.ppl || "").trim(); });
      var m = (amt ? memo.filter(function (x) { return +String(x.amt || "").replace(/[^0-9]/g, "") === amt; })[0] : null) || memo[0];
      return m ? cpSplit(m.ppl) : null;
    }
    function cpFor(d, amt) { return CDP[d] && CDP[d].length ? CDP[d].slice() : cpMemo(d, amt) || [String(me || "").trim()]; }
    function cpDates() {
      var a0 = C.a || "", b0 = C.b || "", L = {}, inR = function (d) { return /^\d{4}-\d\d-\d\d$/.test(d) && (!a0 || d >= a0) && (!b0 || d <= b0); };
      (CM.rows || []).forEach(function (m) { if (m.who === meK && inR(m.d)) L[m.d] = L[m.d] || "memo"; });
      (CIr || []).forEach(function (o) { if (o && o.r && inR(o.r.dt)) L[o.r.dt] = "card"; });
      Object.keys(CDP).forEach(function (d) { if (inR(d) && !L[d]) L[d] = "add"; });
      return Object.keys(L).sort().map(function (d) { return { d: d, src: L[d] }; });
    }
    function cpDraw() {
      if (!cpl) return; var fo = D.activeElement && cpl.contains(D.activeElement) ? D.activeElement.dataset.d : null;
      cpl.innerHTML = ""; var L = cpDates();
      c4h.innerHTML = ""; c4h.appendChild(D.createTextNode("사용인원")); c4h.appendChild(E("small", null, L.length ? L.length + "일" : ""));
      if (!L.length) { cpl.appendChild(E("p", "cpe", "이 기간에 메모 · 승인내역이 아직 없습니다. 실행하면 승인내역 날짜가 여기에 나옵니다. 미리 적으려면 아래에서 날짜를 추가합니다.")); return; }
      L.forEach(function (x) {
        var cur = cpFor(x.d), row = E("div", "cpr"), lb = E("div", "cpd");
        lb.appendChild(E("b", null, x.d.slice(5).replace("-", "/") + " (" + otDw(x.d) + ")")); lb.appendChild(E("span", otOff(x.d) ? "h" : "", otOff(x.d) ? "휴일" : "야근"));
        row.appendChild(lb); var rc = E("div", "cpc"); row.appendChild(rc);
        var ch = E("div", "otq cpn");
        SEN.forEach(function (n) { var b = E("button", cur.indexOf(n) >= 0 ? "on" : "", n); b.type = "button";
          b.onclick = function () { var c = cpFor(x.d), i = c.indexOf(n); if (i >= 0) c.splice(i, 1); else c.push(n); CDP[x.d] = c.length ? c : [String(me || "").trim()]; cpSave(); cpDraw(); }; ch.appendChild(b); });
        rc.appendChild(ch);
        var ex = E("input", "otin cpx"); ex.type = "text"; ex.placeholder = "그 밖의 인원"; ex.dataset.d = x.d; ex.value = cur.filter(function (n) { return SEN.indexOf(n) < 0; }).join(", ");
        ex.onchange = function () { var c = cpFor(x.d).filter(function (n) { return SEN.indexOf(n) >= 0; }).concat(cpSplit(ex.value)); CDP[x.d] = c.length ? c : [String(me || "").trim()]; cpSave(); cpDraw(); };
        rc.appendChild(ex);
        if (x.src === "add") { var rm = E("button", "otext cprm", "빼기"); rm.type = "button"; rm.onclick = function () { delete CDP[x.d]; cpSave(); cpDraw(); }; lb.appendChild(rm); }
        else if (CDP[x.d] && CDP[x.d].length) { var rs = E("button", "otext cprm", "처음대로"); rs.type = "button"; rs.title = "메모 기준으로 되돌립니다"; rs.onclick = function () { delete CDP[x.d]; cpSave(); cpDraw(); }; lb.appendChild(rs); }
        cpl.appendChild(row);
      });
      if (fo) { var f2 = qa("input.cpx", cpl).filter(function (i) { return i.dataset.d === fo; })[0]; if (f2) f2.focus(); }
    }
    cpb.onclick = function () { var d = cpd.value; if (!/^\d{4}-\d\d-\d\d$/.test(d)) { toast("날짜를 고릅니다", true); return; } if ((C.a && d < C.a) || (C.b && d > C.b)) { toast("카드 사용 기간 안의 날짜를 고릅니다", true); return; } if (!CDP[d]) CDP[d] = cpFor(d); cpSave(); cpd.value = ""; cpDraw(); };
    var cres = E("section", "ots cdres"); CF.appendChild(cres);
    var c3 = E("section", "ots"); c3.appendChild(E("h4", null, "입력 기준 (회계팀)"));
    var ct = E("table", "cdt"), cth = E("tr"); ["용도", "표준적요 (제조본부 · 제품)"].forEach(function (h) { cth.appendChild(E("th", null, h)); }); ct.appendChild(cth);
    var CD_NOTES = [["평일 식대", "직원 야근식대(법인카드)"], ["휴일 식대 (주말 · 공휴일)", "직원식대(휴일)"], ["외근 식대", "외근식대(법인카드)-제품"], ["회식", "직원 회식비(법인카드)-제품"], ["대리운전", "대리운전비(법인카드)-제품"],
      ["국내출장 식대", "국내출장 식대-제품"], ["국내출장 주차", "국내출장 주차료-제품"], ["국내출장 교통", "국내출장 교통비-제품"], ["국내출장 숙박", "국내출장 숙박비-제품"], ["통행료", "통행료(법인카드)-제품"], ["해외출장", "해외출장 경비(법인카드)-제품"]];
    CD_NOTES.forEach(function (x) { var tr = E("tr"); tr.appendChild(E("td", null, x[0])); tr.appendChild(E("td", null, x[1])); ct.appendChild(tr); });
    c3.appendChild(ct);
    var cdl3 = E("dl", "otdl");
    [["부가세", "카드내역 부가세구분이 과세면 과세(01 법인카드) · 간이 · 면세 · 빈칸이면 불공(02 법인카드(불공)) · 접대비 · 업무추진비 · 해외출장 · 차량 관련(유류 · 통행 · 주차) · 우체국 등기도 불공입니다"],
     ["적요", "표준적요와 같게"], ["프로젝트", "구분이 명확하면 해당 프로젝트 · 야근 식대 · 회식처럼 불명확하면 [500] 제조원가"],
     ["결재라인", "본인 → 고현우 팀장 → 천래경 총괄팀장 → 최동원 COO (에이전트가 결재 양식에 넣습니다)"], ["합의 · 수신및참조", "합의 이정호 (회계팀) · 수신및참조 제조본부 · 회계팀 · 제조본부(성남) (에이전트가 넣습니다)"],
     ["상세내역 · 첨부", "상세내역은 필수 · 접대비는 접대비명세서, 유류비는 차량운행일지, 출장 · 외근은 신청서를 참조문서나 파일로 붙입니다"],
     ["한도", "복리후생비 규정을 넘긴 금액은 정산되지 않습니다 (예: 저녁 한도 1만 원 → 넘는 금액은 개인카드로 따로 결제)"]].forEach(function (x) { cdl3.appendChild(E("dt", null, x[0])); cdl3.appendChild(E("dd", null, x[1])); });
    c3.appendChild(cdl3); CF.appendChild(c3);
    function cdDraw() {
      cdCalc(); ca.value = C.a; cb.value = C.b; cacc.value = C.acc; try { cpDraw(); } catch (eCp) {}
      cq.innerHTML = "";
      var t = todayY(), y = +t.slice(0, 4), m = +t.slice(5, 7), pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y;
      [["지난달 " + pm + "월", py + "-" + ("0" + pm).slice(-2) + "-01", cdLast(py, pm)], ["이번 달 " + m + "월 (오늘까지)", t.slice(0, 8) + "01", t]].forEach(function (x) {
        var b = E("button", C.a === x[1] && C.b === x[2] ? "on" : "", x[0]); b.type = "button"; b.onclick = function () { C.a = x[1]; C.b = x[2]; C.accEd = false; cdDraw(); if (SV) flowDraw(); }; cq.appendChild(b); });
    }
    ca.onchange = cb.onchange = function () { if (ca.value) C.a = ca.value; if (cb.value) C.b = cb.value; C.accEd = false; cdDraw(); if (SV) flowDraw(); };
    cacc.onchange = function () { if (cacc.value) { C.acc = cacc.value; C.accEd = true; } };
    var cdLastId = null;
    function cdResult(j) {   // 저장한 결의서 · 넣은 행 · 합계 · 결재라인 (신청 탭 위쪽)
      var R = j && j.result, key = j ? j.id + ":" + j.state : "";
      if (key === cdLastId) return; cdLastId = key; cres.innerHTML = "";
      if (!j || !R || j.state !== "done" || !R.no) { cres.style.display = "none"; return; }
      cres.style.display = "";
      var tx = R.tax || { n: 0, amt: 0 }, nn = R.non || { n: 0, amt: 0 }, tot = (+tx.amt || 0) + (+nn.amt || 0);
      var hh = E("h4", null, "저장한 결의서"); hh.appendChild(E("small", null, (tx.n + nn.n) + "건 · 합계 " + cdN(tot) + "원")); cres.appendChild(hh);
      var dl = E("dl", "otdl"); [["결의번호", R.no], ["과세분", tx.n + "건 · " + cdN(tx.amt) + "원 · 증빙 01 법인카드"], ["불공분", nn.n + "건 · " + cdN(nn.amt) + "원 · 증빙 02 법인카드(불공)"], ["결재라인", cdLine(tot)], ["제목", cdTitle()], ["상신", "결재 양식에서 직접 누릅니다"]].forEach(function (x) { dl.appendChild(E("dt", null, x[0])); dl.appendChild(E("dd", null, x[1])); }); cres.appendChild(dl); ckmAuto(j, dl);
    }
    // ── 법인카드 메모 (2026-12-28 손성민 요청) ── 위쪽 '실행 · 내역 · 메모'의 메모: 엑셀 표처럼 칸에 바로 적음 (행마다 자동 저장)
    //    팀원끼리 서로 봄 · 적기 · 고치기 · 지우기는 본인 것만 (서버가 PC 개인 PIN 열쇠 이름으로 확인) · 가맹점은 ERP 카드 내역에 있어서 안 적음
    //    그 기간으로 자동화를 돌려 결의서가 저장되면 결의번호 · 상태를 표시 · ERP 입력에는 쓰지 않음
    var CKM_USE0 = ["평일 야근 식대", "휴일 식대"];
    var CKM_ST = { "": ["상신 전", "w"], "저장": ["결의서 저장", "b"], "상신": ["상신 완료", "g"], "결재": ["결재 완료", "k"] };
    var meK = String(me || "").replace(/\s+/g, "");
    var CM = { rows: null, busy: false, got: 0, err: "", mon: todayY().slice(0, 7), who: meK, save: 0, at: "" };
    try { var cmc0 = JSON.parse(localStorage.getItem("ckmC2") || "null"); if (cmc0 && cmc0.rows) CM.rows = cmc0.rows; } catch (eCm) {} if (AG.ckmRows) CM.rows = AG.ckmRows;   // 지난번 받은 메모를 바로 보여 주고 뒤에서 새로 받음
    function ckmUses() {   // 용도: 기본 2개 + 직접 추가한 것 + 팀이 이미 쓴 것
      var L = CKM_USE0.slice(), add = function (u) { u = String(u || "").trim(); if (u && L.indexOf(u) < 0) L.push(u); };
      try { (JSON.parse(localStorage.getItem("ckmUse") || "[]") || []).forEach(add); } catch (eU) {}
      (CM.rows || []).forEach(function (o) { add(o.use); }); return L;
    }
    function ckmUseAdd(u) { var L = []; try { L = JSON.parse(localStorage.getItem("ckmUse") || "[]") || []; } catch (eU) {} if (L.indexOf(u) < 0) L.push(u); try { localStorage.setItem("ckmUse", JSON.stringify(L.slice(-20))); } catch (eS) {} }
    function ckmDefUse(d) { return /^\d{4}-\d\d-\d\d$/.test(d) && otOff(d) ? "휴일 식대" : "평일 야근 식대"; }
    function ckmKeep(rows) { CM.rows = rows || []; try { localStorage.setItem("ckmC2", JSON.stringify({ rows: CM.rows })); } catch (eS) {} AG.ckmRows = CM.rows; try { cpDraw(); } catch (eCp) {} try { window.dispatchEvent(new CustomEvent("ckmrows", { detail: CM })); } catch (eE) {} }
    function ckmOther(e) { if (!e.detail || e.detail === CM) return; CM.rows = AG.ckmRows; if (ckmOn() && !ckmBusyRow()) ckmGrid(); }   // 닫은 창에서 끝난 저장도 바로 반영
    window.addEventListener("ckmrows", ckmOther);
    // 2026-12-28 메모가 절대 안 사라지게: 고치는 중인 줄은 바로 이 PC에도 적어 둠 (저장되면 지움) → 창을 닫거나 오류가 나도 다시 열면 되살려 저장
    var CMF = AG.ckmFly || (AG.ckmFly = {}), CMD = {}; try {   // CMF: 지금 저장 중인 줄 (창을 닫았다 열거나 다시 그려도 두 번 저장하지 않게 · 창끼리 같이 씀)
      CMD = JSON.parse(localStorage.getItem("ckmDraft") || "{}") || {}; } catch (eD) { CMD = {}; }
    function ckmDraftKey(tr) { return tr.dataset.id || "new|" + (tr.dataset.mon || CM.mon); }
    function ckmDraftRd() { try { CMD = JSON.parse(localStorage.getItem("ckmDraft") || "{}") || {}; } catch (eD) {} return CMD; }   // 매번 새로 읽음 (닫은 창의 저장과 섞여도 안 덮어씀)
    function ckmDraftPut(tr) { ckmDraftRd(); CMD[ckmDraftKey(tr)] = ckmRowVals(tr); try { localStorage.setItem("ckmDraft", JSON.stringify(CMD)); } catch (eS) {} }
    function ckmDraftDel(k) { ckmDraftRd(); if (!(k in CMD)) return; delete CMD[k]; try { localStorage.setItem("ckmDraft", JSON.stringify(CMD)); } catch (eS) {} }
    function ckmDirtyN() { return qa("tbody tr.dirty", KG).length + qa("tbody tr.saving", KG).length; }
    function ckmFlush() { qa("tbody tr.dirty", KG).forEach(function (tr) { ckmSaveRow(tr, true); }); }   // 저장 버튼 · 달 바꿈 · 창 닫기 전에
    function ckmCall(op, a) {
      return call("cardMemo", [op, a || {}]).then(function (r) {
        if (r && r.rows) ckmKeep(r.rows);
        if (!r || r.error) throw new Error((r && r.error) || "저장하지 못했습니다");
        return r;
      });
    }
    function ckmOn() { return S.mode === 2 && S.job === "card"; }
    function ckmMine(o) { return o && o.who === meK; }
    function ckmLoad() {   // 법인카드를 고르면 미리 받아 둠 → 메모를 누를 때는 바로 그림
      if (CM.busy) return; CM.busy = true; CM.err = ""; CM.got = 1;
      ckmCall("list").then(function () { CM.busy = false; if (ckmOn() && !ckmBusyRow()) ckmGrid(); }, function (e) { CM.busy = false; CM.err = String((e && e.message) || e); if (ckmOn() && !CM.rows) ckmGrid(); });
    }
    function ckmMark(a, msg) { return ckmCall("mark", a).then(function (r) { if (ckmOn()) ckmGrid(); if (msg) toast(msg.replace("{n}", r.n || 0)); return r; }, function (e) { toast(String((e && e.message) || e), true); }); }
    function ckmAmt(v) { return String(v || "").replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""); }
    var KG = E("div", "ckg"), KGT = null, kgStat = E("span", "ckgsv");
    function ckmBusyRow() { var a = D.activeElement; return !!(a && KG.contains(a) && a.closest("tr")) || qa("tr.dirty, tr.saving", KG).length > 0 || Object.keys(CMF).length > 0; }
    function ckmSv(t, bad) { kgStat.textContent = t; kgStat.className = "ckgsv" + (bad ? " bad" : ""); }
    function ckmRowVals(tr) { var g = function (k) { var x = tr.querySelector("[data-k='" + k + "']"); return x ? x.value : ""; }; return { d: g("d"), amt: ckmAmt(g("amt")), use: g("use"), ppl: g("ppl").trim(), memo: g("memo").trim(), st: g("st"), no: g("no").trim() }; }
    function ckmSaveRow(tr, force) {   // 행에서 나갈 때 · Enter · 저장 버튼: 바뀐 행만 저장 (새 행은 사용일 · 금액이 있어야)
      if (!tr.classList.contains("dirty") || tr.dataset.sv === "1" || tr.dataset.ro) return;
      var v = ckmRowVals(tr), id = tr.dataset.id || "";
      if (!id && !(+v.amt > 0)) { if (v.ppl || v.memo) ckmSv("금액을 넣으면 저장합니다", true); return; }
      if (!/^\d{4}-\d\d-\d\d$/.test(v.d)) { ckmSv("사용일을 넣어야 저장합니다", true); return; }
      if (!(+v.amt > 0)) { ckmSv("금액을 넣어야 저장합니다", true); return; }
      var dk = ckmDraftKey(tr); CMF[dk] = 1; tr.dataset.sv = "1"; tr.classList.add("saving"); CM.save++; ckmSv("저장하는 중입니다");
      var before = (CM.rows || []).map(function (o) { return o.id; });
      var a = { id: id, d: v.d, amt: +v.amt, use: v.use, ppl: v.ppl, memo: v.memo }; if (id) { a.st = v.st; a.no = v.st ? v.no : ""; }
      ckmCall("save", a).then(function (r) {
        CM.save--; delete CMF[dk]; tr.dataset.sv = ""; tr.classList.remove("saving"); ckmDraftDel(dk);   // 저장됨 → 이 PC 보관본 지움 (새 빈 줄이 되살리지 않게 먼저)
        if (!id) { var nw = (r.rows || []).filter(function (o) { return before.indexOf(o.id) < 0 && ckmMine(o); })[0]; if (nw) { tr.dataset.id = nw.id; tr.classList.remove("new"); qa("input", tr).forEach(function (x) { x.placeholder = ""; x.disabled = false; }); var sx = tr.querySelector("[data-k='st']"); if (sx) sx.disabled = false; var tx0 = tr.querySelector("td.x"); if (tx0 && !tx0.firstChild) { var bx0 = E("button", null, "삭제"); bx0.type = "button"; bx0.tabIndex = -1; bx0.onclick = function () { ckmDel(tr); }; tx0.appendChild(bx0); } ckmAddNew(); } }
        var cur = ckmRowVals(tr); if (JSON.stringify(cur) === JSON.stringify(v)) tr.classList.remove("dirty"); else { ckmDraftPut(tr); ckmSaveRow(tr); }   // 저장하는 동안 또 고쳤으면 이어서 저장
        var d0 = new Date(); CM.at = ("0" + d0.getHours()).slice(-2) + ":" + ("0" + d0.getMinutes()).slice(-2); ckmOk(v, !id);
        if (!CM.save) { var nd = qa("tbody tr.dirty", KG).length; ckmSv(nd ? "저장 안 된 줄 " + nd + "개 · 저장을 누릅니다" : "모두 저장했습니다 · " + CM.at, !!nd); }
        ckmSum();
      }, function (e) { CM.save--; delete CMF[dk]; tr.dataset.sv = ""; tr.classList.remove("saving"); tr.classList.add("err"); ckmSv("저장하지 못했습니다 · 이 PC에 보관했습니다 · 저장을 다시 누릅니다 (" + String((e && e.message) || e) + ")", true); });
    }
    // 2026-12-28 저장되면 창을 띄워 알림 (저장한 줄 · 시각) · 여러 줄이 한꺼번에 저장되면 한 창에 모음 · 3초 뒤 저절로 닫힘 · 입력 중인 칸 포커스는 그대로
    var KOK = E("div", "ckgok"), kokT = null, kokL = [];
    KOK.setAttribute("role", "status"); KOK.setAttribute("aria-live", "polite");
    function ckmOk(v, isNew) {
      kokL.push([v, isNew]); clearTimeout(kokT);
      KOK.innerHTML = ""; var hd = E("div", "h"); hd.appendChild(E("b", null, kokL.length > 1 ? kokL.length + "줄을 저장했습니다" : (isNew ? "새 메모를 저장했습니다" : "고친 내용을 저장했습니다"))); hd.appendChild(E("span", null, CM.at)); KOK.appendChild(hd);
      var ul = E("ul"); kokL.slice(-4).forEach(function (x) { var o = x[0], li = E("li"); li.appendChild(E("span", "d", md(o.d) + " " + otDw(o.d))); li.appendChild(E("b", null, cdN(o.amt) + "원")); li.appendChild(E("span", "u", [o.use, o.ppl].filter(Boolean).join(" · "))); ul.appendChild(li); }); KOK.appendChild(ul);
      if (kokL.length > 4) KOK.appendChild(E("p", "m", "그 밖에 " + (kokL.length - 4) + "줄"));
      var ft = E("div", "f"); ft.appendChild(E("span", null, "서버에 저장했습니다 · 팀원 화면에도 보입니다")); var ok = E("button", null, "확인"); ok.type = "button"; ok.tabIndex = -1; ok.onclick = function () { ckmOkClose(); }; ft.appendChild(ok); KOK.appendChild(ft);
      if (KOK.parentNode !== KG) KG.appendChild(KOK); KOK.classList.remove("out"); void KOK.offsetWidth; KOK.classList.add("on");
      kokT = setTimeout(ckmOkClose, 3200);
    }
    function ckmOkClose() { clearTimeout(kokT); KOK.classList.remove("on"); kokL = []; }
    function ckmDw(tr) { var x = tr.querySelector("[data-k='d']"), w = tr.querySelector("td.dw"); if (w) { var ok = /^\d{4}-\d\d-\d\d$/.test(x.value); w.textContent = ok ? otDw(x.value) : ""; w.classList.toggle("off", ok && otOff(x.value)); } }
    function ckmStC(sel) { sel.className = "ckgst " + CKM_ST[sel.value || ""][1]; }
    function ckmUseSel(sel, val) {   // 용도 고르기 + 맨 아래 '용도 추가'
      sel.innerHTML = ""; var L = ckmUses(); if (val && L.indexOf(val) < 0) L.push(val);
      L.forEach(function (u) { var op = E("option", null, u); op.value = u; sel.appendChild(op); });
      var ad = E("option", null, "용도 추가"); ad.value = "__add"; sel.appendChild(ad); sel.value = val || L[0]; sel.dataset.prev = sel.value;
    }
    function ckmAll() { return CM.who === ""; }
    function ckmRow(o) {   // o 없으면 새 행 (내 것)
      var tr = E("tr", o ? "" : "new"), ro = !!(o && !ckmMine(o)); tr.dataset.id = o ? o.id : ""; tr.dataset.mon = CM.mon; if (ro) { tr.dataset.ro = "1"; tr.classList.add("ro"); }
      var newD = CM.mon === todayY().slice(0, 7) ? todayY() : CM.mon + "-01";
      var v = o || { d: newD, amt: "", use: ckmDefUse(newD), ppl: "", memo: "", st: "", no: "" }, dk0 = o ? o.id : "new|" + CM.mon, dft = ro || CMF[dk0] ? null : CMD[dk0];
      if (dft) v = { d: dft.d || v.d, amt: dft.amt, use: dft.use || v.use, ppl: dft.ppl, memo: dft.memo, st: o ? dft.st : "", no: o ? dft.no : "" };   // 저장 못 한 내용이 이 PC에 있으면 되살림
      if (ckmAll()) tr.appendChild(E("td", "nm", pnm(o ? o.who : meK)));
      function inp(k, val, ph, cls) { var td = E("td", cls || ""), x = E("input"); x.type = k === "d" ? "date" : "text"; x.dataset.k = k; x.value = val == null ? "" : val; if (ph) x.placeholder = ph; if (k === "amt") { x.inputMode = "numeric"; x.maxLength = 12; } else if (k !== "d") x.maxLength = k === "memo" ? 200 : k === "ppl" ? 80 : 30; x.disabled = ro; td.appendChild(x); tr.appendChild(td); return x; }
      var xd = inp("d", v.d, "", "c"); tr.appendChild(E("td", "dw"));
      var xa = inp("amt", v.amt ? cdN(v.amt) : "", o ? "" : "금액", "r");
      var tdu = E("td", "u"), su = E("select"); su.dataset.k = "use"; ckmUseSel(su, v.use); su.disabled = ro; tdu.appendChild(su); tr.appendChild(tdu);
      inp("ppl", v.ppl, o ? "" : "함께한 사람"); inp("memo", v.memo, o ? "" : "메모");
      var tds = E("td"), ss = E("select"); ss.dataset.k = "st"; ["", "저장", "상신", "결재"].forEach(function (s) { var op = E("option", null, CKM_ST[s][0]); op.value = s; ss.appendChild(op); }); ss.value = v.st || ""; ss.disabled = !o || ro; ckmStC(ss); tds.appendChild(ss); tr.appendChild(tds);
      var xn = inp("no", v.no, "", "c"); xn.disabled = !o || ro;
      var tdx = E("td", "x"); if (o && !ro) { var bx = E("button", null, "삭제"); bx.type = "button"; bx.tabIndex = -1; bx.onclick = function () { ckmDel(tr); }; tdx.appendChild(bx); } tr.appendChild(tdx);
      ckmDw(tr); if (ro) return tr; if (dft) { tr.classList.add("dirty"); tr.dataset.useEd = "1"; }
      tr.addEventListener("input", function (e) { tr.classList.add("dirty"); tr.classList.remove("err"); if (e.target === xa) { var n = ckmAmt(xa.value); xa.value = n ? cdN(n) : ""; } ckmDraftPut(tr); });
      tr.addEventListener("change", function (e) {
        if (e.target === su && su.value === "__add") {   // 용도 추가: 칸이 입력칸으로 바뀜 → Enter로 넣음 · Esc는 취소
          var prev = su.dataset.prev || ckmDefUse(xd.value), ni = E("input"); ni.type = "text"; ni.maxLength = 20; ni.placeholder = "새 용도 · Enter"; ni.className = "ckgadd";
          su.value = prev; su.style.display = "none"; tdu.appendChild(ni); ni.focus();
          var fin = 0, done = function (ok) { if (fin) return; fin = 1; var t = ni.value.trim(); if (ni.parentNode) ni.remove(); su.style.display = ""; if (ok && t) { ckmUseAdd(t); ckmUseSel(su, t); tr.dataset.useEd = "1"; tr.classList.add("dirty"); ckmSaveRow(tr); toast("용도 '" + t + "'을 추가했습니다"); } su.focus(); };
          ni.addEventListener("keydown", function (ev) { if (ev.isComposing) return; if (ev.key === "Enter") { ev.preventDefault(); ev.stopPropagation(); done(true); } else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); done(false); } });
          ni.addEventListener("blur", function () { done(true); });
          return;
        }
        tr.classList.add("dirty"); ckmDraftPut(tr); if (e.target === xd) { ckmDw(tr); if (!tr.dataset.useEd && CKM_USE0.indexOf(su.value) >= 0 && /^\d{4}-\d\d-\d\d$/.test(xd.value)) su.value = ckmDefUse(xd.value); }
        if (e.target === su) { su.dataset.prev = su.value; tr.dataset.useEd = "1"; ckmSaveRow(tr); } if (e.target === ss) { ckmStC(ss); ckmSaveRow(tr); }
      });
      if (o) tr.dataset.useEd = "1";
      tr.addEventListener("focusout", function (e) { if (e.relatedTarget && tr.contains(e.relatedTarget)) return; setTimeout(function () { if (!tr.contains(D.activeElement)) ckmSaveRow(tr); }, 0); });
      tr.addEventListener("keydown", function (e) {   // 엑셀처럼: Enter · 위아래 화살표로 위아래 칸 이동 (날짜 · 고르기 칸에선 화살표는 그 칸이 씀)
        var t = e.target, k = t.dataset && t.dataset.k; if (!k || e.isComposing) return;
        var up = e.key === "ArrowUp", dn = e.key === "ArrowDown" || (e.key === "Enter" && !e.shiftKey), upE = e.key === "Enter" && e.shiftKey;
        if ((up || e.key === "ArrowDown") && (t.tagName === "SELECT" || t.type === "date")) return;
        if (!up && !dn && !upE) return;
        e.preventDefault(); if (e.key === "Enter") ckmSaveRow(tr);
        var to = (up || upE) ? tr.previousElementSibling : tr.nextElementSibling; while (to && to.dataset.ro) to = (up || upE) ? to.previousElementSibling : to.nextElementSibling; if (!to) return;
        var y = to.querySelector("[data-k='" + k + "']"); if (y && !y.disabled) { y.focus(); if (y.select && y.type === "text") y.select(); }
      });
      return tr;
    }
    function ckmAddNew() { if (KGT && !KGT.querySelector("tr.new") && (CM.who === "" || CM.who === meK)) KGT.appendChild(ckmRow(null)); }
    function ckmDel(tr) {
      var o = (CM.rows || []).filter(function (x) { return x.id === tr.dataset.id; })[0]; if (!o) return;
      agDlg({ cap: "메모 삭제", warn: 1, title: md(o.d) + " " + (o.use || "메모") + " · " + cdN(o.amt) + "원", text: "이 메모를 목록에서 지웁니다. 지운 메모는 따로 보관합니다.",
        rows: o.st ? [["상태", CKM_ST[o.st][0] + (o.no ? " · 결의번호 " + o.no : "")]] : [],
        buttons: [{ t: "취소" }, { t: "삭제", pri: 1, fn: function () { ckmCall("del", { id: o.id }).then(function () { tr.remove(); ckmDraftDel(o.id); ckmSum(); toast("메모를 지웠습니다"); }, function (e) { toast(String((e && e.message) || e), true); }); } }] });
    }
    var kgH = E("div", "ckgh"), kgT = E("div", "ckgt"), kgNav = E("div", "ckgnv"), kpv = E("button", null, "이전 달"), kmn = E("b"), knx = E("button", null, "다음 달"); kpv.type = knx.type = "button";
    kgT.appendChild(E("h4", null, "법인카드 메모")); kgNav.appendChild(kpv); kgNav.appendChild(kmn); kgNav.appendChild(knx); kgT.appendChild(kgNav);
    var kwho = E("div", "ckgwho"); kgT.appendChild(kwho);
    var ksum = E("div", "ckgs"), ksv = E("button", "pcbtn pri", "저장"), kxl = E("button", "pcbtn", "엑셀"); ksv.type = kxl.type = "button"; kgT.appendChild(ksum); kgT.appendChild(kgStat); kgT.appendChild(ksv); kgT.appendChild(kxl); kgH.appendChild(kgT);
    ksv.onclick = function () { var a0 = D.activeElement; if (a0 && KG.contains(a0)) a0.blur(); var n = qa("tbody tr.dirty", KG).length; if (!n) { ckmSv(CM.at ? "모두 저장했습니다 · " + CM.at : "저장할 내용이 없습니다"); return; } ckmFlush(); };
    var kbar = E("div", "ckgb"); kgH.appendChild(kbar); KG.appendChild(kgH);
    var kgW = E("div", "ckgw"); KG.appendChild(kgW);
    KG.appendChild(E("p", "ckgn", "칸에 바로 적고 다른 줄로 옮기거나 Enter를 누르면 저장합니다. 팀원 메모는 볼 수만 있고, 내 메모만 고칠 수 있습니다. 법인카드 자동화로 결의서를 저장하면 그 기간 내 상신 전 메모에 결의번호가 붙습니다. 상신 · 결재가 끝나면 위에서 [상신 완료로 표시] · [결재 완료로 표시]를 누르거나 상태 칸에서 고릅니다."));
    function ckmMonAdd(n) { var y = +CM.mon.slice(0, 4), m = +CM.mon.slice(5, 7) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } CM.mon = y + "-" + ("0" + m).slice(-2); ckmGrid(); }
    kpv.onclick = function () { ckmMonAdd(-1); }; knx.onclick = function () { ckmMonAdd(1); };
    function ckmMonAll() { return (CM.rows || []).filter(function (o) { return o.d.slice(0, 7) === CM.mon; }); }
    function ckmMonRows() { return ckmMonAll().filter(function (o) { return CM.who === "" || o.who === CM.who; }); }
    function ckmWho() {   // 사람 고르기: 내 메모 · 팀 전체 · 이번 달 메모가 있는 팀원
      kwho.innerHTML = ""; var cnt = {}; ckmMonAll().forEach(function (o) { cnt[o.who] = (cnt[o.who] || 0) + 1; });
      var L = [[meK, "내 메모"], ["", "팀 전체"]]; Object.keys(cnt).filter(function (n) { return n !== meK; }).sort(function (a, b) { return a.localeCompare(b, "ko"); }).forEach(function (n) { L.push([n, pnm(n)]); });
      L.forEach(function (x) { var b = E("button", CM.who === x[0] ? "on" : ""); b.type = "button"; b.appendChild(D.createTextNode(x[1])); var n = x[0] === "" ? ckmMonAll().length : cnt[x[0]] || 0; if (n) b.appendChild(E("small", null, String(n))); b.onclick = function () { if (CM.who === x[0]) return; CM.who = x[0]; ckmGrid(); }; kwho.appendChild(b); });
    }
    function ckmSum() {   // 위 합계 · 상태별 건수 · 결의번호별 다음 단계 버튼 (표는 다시 그리지 않음)
      var L = ckmMonRows(), tot = L.reduce(function (a0, o) { return a0 + (+o.amt || 0); }, 0), cnt = {}; L.forEach(function (o) { cnt[o.st || ""] = (cnt[o.st || ""] || 0) + 1; });
      ksum.innerHTML = ""; var t = E("span", "tot"); t.appendChild(E("b", null, cdN(tot))); t.appendChild(D.createTextNode("원 · " + L.length + "건")); ksum.appendChild(t);
      ["", "저장", "상신", "결재"].forEach(function (s) { if (cnt[s]) ksum.appendChild(E("span", "ckmp " + CKM_ST[s][1], CKM_ST[s][0] + " " + cnt[s])); });
      kxl.disabled = !L.length;
      kbar.innerHTML = ""; var grp = {}; ckmMonAll().forEach(function (o) { if (ckmMine(o) && (o.st === "저장" || o.st === "상신") && o.no) { var k = o.st + "|" + o.no; (grp[k] = grp[k] || []).push(o); } });   // 상태 버튼은 내 메모만
      Object.keys(grp).sort().forEach(function (k) {
        var st = k.split("|")[0], no = k.slice(st.length + 1), g = grp[k], amt = g.reduce(function (a0, o) { return a0 + (+o.amt || 0); }, 0);
        var r = E("div", "ckgbr"); r.appendChild(E("b", null, "결의번호 " + no)); r.appendChild(E("span", null, g.length + "건 · " + cdN(amt) + "원 · " + CKM_ST[st][0]));
        var b = E("button", "pcbtn pri", st === "저장" ? "상신 완료로 표시" : "결재 완료로 표시"); b.type = "button";
        b.onclick = function () { b.disabled = true; ckmMark({ no: no, ids: g.map(function (o) { return o.id; }), st: st === "저장" ? "상신" : "결재" }, (st === "저장" ? "상신 완료" : "결재 완료") + "로 {n}건을 표시했습니다"); };
        r.appendChild(b); kbar.appendChild(r);
      });
    }
    function ckmGrid() {   // 메모 화면 전체 (달 · 사람 바꿈 · 처음 열 때 · 받은 뒤 · 상태 표시 뒤)
      if (!CM.got && !CM.busy) ckmLoad();
      if (KGT) ckmFlush();   // 다시 그리기 전에 고치던 줄부터 저장 (내용은 이 PC에도 남아 있음)
      if (hist.firstChild !== KG) { hist.innerHTML = ""; hist.appendChild(KG); }
      kmn.textContent = CM.mon.slice(0, 4) + "년 " + (+CM.mon.slice(5, 7)) + "월"; knx.disabled = CM.mon >= todayY().slice(0, 7);
      kgW.innerHTML = ""; KGT = null; ckmWho();
      if (CM.rows == null) { ckmSum(); var p = E("p", "ckgemp", CM.err ? "메모를 불러오지 못했습니다 · " + CM.err : "메모를 불러오는 중입니다"); kgW.appendChild(p); if (CM.err) { var rt = E("button", "otext", "다시 불러오기"); rt.type = "button"; rt.onclick = function () { CM.err = ""; CM.got = 0; ckmGrid(); }; p.appendChild(rt); } return; }
      ckmDraftRd(); var all = ckmAll(), tb = E("table", "ckgtb" + (all ? " all" : "")), cg = E("colgroup"), W = (all ? [92] : []).concat([132, 44, 128, 150, 230, 0, 128, 150, 60]);
      W.forEach(function (w) { var c = E("col"); if (w) c.style.width = w + "px"; cg.appendChild(c); }); tb.appendChild(cg);
      var th = E("thead"), hr = E("tr"), H = (all ? ["이름"] : []).concat(["사용일", "요일", "금액", "용도", "함께한 사람", "메모", "상태", "결의번호", ""]);
      H.forEach(function (h) { hr.appendChild(E("th", h === "금액" ? "r" : h === "사용일" || h === "요일" || h === "결의번호" ? "c" : "", h)); }); th.appendChild(hr); tb.appendChild(th);
      KGT = E("tbody"); tb.appendChild(KGT);
      ckmMonRows().slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.ca < b.ca ? -1 : 1; }).forEach(function (o) { KGT.appendChild(ckmRow(o)); });
      ckmAddNew(); kgW.appendChild(tb); ckmSum();
      if (CM.rows && !CM.busy) setTimeout(function () { qa("tbody tr.dirty", KG).forEach(function (tr) { if (tr.dataset.id || +ckmAmt((tr.querySelector("[data-k='amt']") || {}).value) > 0) ckmSaveRow(tr); }); }, 0);   // 지난번 저장 못 한 줄은 다시 열면 바로 저장
      if (!KGT.children.length) kgW.appendChild(E("p", "ckgemp", pnm(CM.who) + "의 " + (+CM.mon.slice(5, 7)) + "월 메모가 없습니다."));
    }
    kxl.onclick = function () { ckmXlsx(); };
    function ckmXlsx() {   // 엑셀: 화면에 보이는 달 · 사람 그대로 (팀 전체면 이름 열 · 상태 · 결의번호 포함)
      var all = ckmAll(), L = ckmMonRows().slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : String(a.who).localeCompare(String(b.who), "ko"); }); if (!L.length) return;
      kxl.disabled = true;
      var lib = window.ExcelJS ? Promise.resolve() : new Promise(function (res, rej) { var sc = D.createElement("script"); sc.src = "lib/exceljs.min.js?v=" + encodeURIComponent(window.PCX_V || ""); sc.onload = function () { window.ExcelJS ? res() : rej(new Error("도구를 불러오지 못했습니다")); }; sc.onerror = function () { rej(new Error("도구를 불러오지 못했습니다")); }; D.head.appendChild(sc); });
      var whoT = all ? "팀 전체" : pnm(CM.who);
      lib.then(function () {
        var wb = new window.ExcelJS.Workbook(); wb.creator = "제조1-B"; wb.created = new Date();
        var y = CM.mon.slice(0, 4), m = +CM.mon.slice(5, 7), ws = wb.addWorksheet(m + "월 법인카드 메모", { views: [{ state: "frozen", ySplit: 3 }], pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } } });
        var H0 = (all ? ["이름"] : []).concat(["사용일", "요일", "금액", "용도", "함께한 사람", "메모", "상태", "결의번호", "상태 표시 시각"]), W0 = (all ? [10] : []).concat([12, 6, 13, 15, 24, 34, 12, 16, 17]), o0 = all ? 1 : 0;
        ws.columns = W0.map(function (w) { return { width: w }; });
        ws.mergeCells(1, 1, 1, H0.length); var c1 = ws.getCell(1, 1); c1.value = y + "년 " + m + "월 법인카드 메모 (" + whoT + ")"; c1.font = { name: "맑은 고딕", size: 14, bold: true }; ws.getRow(1).height = 26;
        var tot = L.reduce(function (a0, o) { return a0 + (+o.amt || 0); }, 0), cnt = {}; L.forEach(function (o) { cnt[o.st || ""] = (cnt[o.st || ""] || 0) + 1; });
        ws.mergeCells(2, 1, 2, H0.length); var c2 = ws.getCell(2, 1);
        c2.value = L.length + "건 · 합계 " + cdN(tot) + "원 · " + ["", "저장", "상신", "결재"].filter(function (s) { return cnt[s]; }).map(function (s) { return CKM_ST[s][0] + " " + cnt[s] + "건"; }).join(" · ") + " · " + todayY().replace(/-/g, ".") + " 받음";
        c2.font = { name: "맑은 고딕", size: 10, color: { argb: "FF555F70" } }; ws.getRow(2).height = 18;
        var hr = ws.getRow(3); hr.values = H0; hr.height = 22;
        hr.eachCell(function (c) { c.font = { name: "맑은 고딕", size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2A44" } }; c.alignment = { vertical: "middle", horizontal: "center" }; });
        var SC = { "": "FFB25E09", "저장": "FF2F5BD3", "상신": "FF1E8A5A", "결재": "FF1F6B47" }, cA = o0 + 3, cS = o0 + 8, cW = o0 + 2;
        L.forEach(function (o, i) {
          var r = ws.getRow(4 + i); r.values = (all ? [pnm(o.who)] : []).concat([o.d.replace(/-/g, "."), otDw(o.d), +o.amt || 0, o.use, o.ppl, o.memo, CKM_ST[o.st || ""][0], o.st ? o.no : "", o.st ? o.sa : ""]); r.height = 20;
          r.eachCell({ includeEmpty: true }, function (c, ci) {
            c.font = { name: "맑은 고딕", size: 10, color: ci === cS ? { argb: SC[o.st || ""] } : ci === cW && otOff(o.d) ? { argb: "FFC0392B" } : undefined, bold: ci === cS || ci === cA };
            c.alignment = { vertical: "middle", horizontal: ci === cA ? "right" : ci === o0 + 5 || ci === o0 + 6 ? "left" : "center", wrapText: ci === o0 + 6 };
            c.border = { bottom: { style: "hair", color: { argb: "FFD5DAE3" } } };
            if (i % 2) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6F8FB" } };
          });
          r.getCell(cA).numFmt = "#,##0";
        });
        var colA = String.fromCharCode(64 + cA), tr = ws.getRow(4 + L.length); tr.getCell(cA - 1).value = "합계"; tr.getCell(cA).value = { formula: "SUM(" + colA + "4:" + colA + (3 + L.length) + ")", result: tot }; tr.getCell(cA).numFmt = "#,##0"; tr.height = 22;
        [cA - 1, cA].forEach(function (ci) { var c = tr.getCell(ci); c.font = { name: "맑은 고딕", size: 10, bold: true }; c.alignment = { vertical: "middle", horizontal: ci === cA ? "right" : "center" }; });
        for (var ci = 1; ci <= H0.length; ci++) tr.getCell(ci).border = { top: { style: "thin", color: { argb: "FF1F2A44" } } };
        ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3 + L.length, column: H0.length } };
        ws.pageSetup.printTitlesRow = "3:3";
        return wb.xlsx.writeBuffer();
      }).then(function (buf) {
        var b = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), a = D.createElement("a");
        a.href = URL.createObjectURL(b); a.download = "법인카드메모_" + CM.mon.replace("-", "년_") + "월_" + whoT.replace(/\s+/g, "") + ".xlsx"; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        kxl.disabled = false;
      }).catch(function (e) { kxl.disabled = false; toast(String((e && e.message) || e), true); });
    }
    function ckmSent() {   // 2026-12-28: 결재 양식에서 상신하면 에이전트가 ERP 결재상태로 확인 → 그 결의번호 메모를 '결재 완료'로 (한 번만)
      var c = AG.st && AG.st.cardSent; if (!c || !c.no) return;
      var eid = (AG.st && AG.st.erpId) || ""; if (eid && accNm(eid) !== accNm(me)) return;   // 다른 사람 ERP 계정이면 내 메모는 건드리지 않음
      var k = c.no + ":" + Math.round(c.at || 0), done = []; try { done = JSON.parse(localStorage.getItem("ckmSent2") || "[]"); } catch (eD) {}
      if (done.indexOf(k) >= 0 || AG.ckmSentBusy === k || Date.now() - (AG.ckmSentTry || 0) < 60000) return;   /* 못 찾았으면 1분 뒤에 다시 (매 확인마다 서버에 묻지 않게) */
      AG.ckmSentBusy = k; AG.ckmSentTry = Date.now();
      var jr = AG.st && AG.st.job && AG.st.job.result, rg = jr && jr.no === c.no ? { from: jr.from, to: jr.to } : {};   // 2026-12-30: 메모가 예전 결의번호(저장만 하고 지운 것)에 묶여 있어도 그 기간 메모를 찾아 바꿈
      ckmCall("mark", { no: c.no, st: "결재", from: rg.from, to: rg.to }).then(function (r) {
        if (!r.n && !rg.from) { AG.ckmSentBusy = ""; return; }      // 기간을 모르면 다음 확인 때 다시
        done.push(k); try { localStorage.setItem("ckmSent2", JSON.stringify(done.slice(-30))); } catch (eS) {}
        AG.ckmSentBusy = ""; if (ckmOn()) ckmGrid();
        if (r && r.n) toast("상신을 확인했습니다 · 법인카드 메모 " + r.n + "건을 결재 완료로 바꿨습니다");
      }, function () { AG.ckmSentBusy = ""; });
    }
    function ckmAuto(j, box) {   // 결의서를 저장한 실행: 그 기간 상신 전 메모에 결의번호 · '결의서 저장' 표시 (실행마다 한 번)
      var R = j && j.result; if (!R || !R.no || !R.from || !R.to) return;
      var eid = (AG.st && AG.st.erpId) || ""; if (eid && accNm(eid) !== accNm(me)) return;   // 다른 사람 ERP 계정으로 만든 결의서는 내 메모에 안 붙임
      var done = []; try { done = JSON.parse(localStorage.getItem("ckmMk") || "[]"); } catch (eD) {}
      var k = j.id + ":" + R.no, line = E("dd");
      box.appendChild(E("dt", null, "카드 메모")); box.appendChild(line);
      function after() {
        line.innerHTML = ""; var inR = (CM.rows || []).filter(function (o) { return o.no === R.no && ckmMine(o); }), sv = inR.filter(function (o) { return o.st === "저장"; });
        line.appendChild(D.createTextNode(!inR.length ? "이 기간 상신 전 메모가 없습니다" : sv.length ? sv.length + "건에 결의번호를 붙였습니다" : inR.length + "건을 " + (inR.every(function (o) { return o.st === "결재"; }) ? "결재 완료" : "상신 완료") + "로 표시했습니다"));
        if (sv.length) { var b = E("button", "otext", "상신했습니다 · 상신 완료로 표시"); b.type = "button"; b.style.marginLeft = "8px"; b.onclick = function () { b.disabled = true; ckmMark({ no: R.no, ids: sv.map(function (o) { return o.id; }), st: "상신" }, "상신 완료로 {n}건을 표시했습니다").then(function () { after(); }); }; line.appendChild(b); }
      }
      if (done.indexOf(k) >= 0) { after(); return; }
      line.textContent = "메모에 결의번호를 붙이는 중입니다";
      ckmCall("mark", { from: R.from, to: R.to, no: R.no, st: "저장" }).then(function (r) {
        done.push(k); try { localStorage.setItem("ckmMk", JSON.stringify(done.slice(-30))); } catch (eS) {}
        after(); if (ckmOn()) ckmGrid();
      }, function (e) { line.textContent = "메모에 표시하지 못했습니다 · " + String((e && e.message) || e); });
    }
    function cdStart() {
      cdCalc();
      if (!C.a || !C.b || C.b < C.a) { toast("카드 사용 기간을 다시 골라야 합니다", true); return; }
      if (C.a.slice(0, 7) !== C.b.slice(0, 7)) { toast("카드 사용 기간은 한 달 안에서 골라야 합니다", true); return; }
      agDlg({ cap: "법인카드 지출결의서", title: cdTitle(), text: "에이전트가 ERP 결의서입력에서 카드 결의서를 만들고 승인내역을 조회합니다. 행마다 예산단위 · 프로젝트 · 적요를 이 화면에서 고르고 [입력 완료]를 누르면 과세분 · 불공분 적용과 저장까지 합니다.",
        rows: [["승인일 기간", agDot(C.a) + " ~ " + agDot(C.b)], ["회계일", agDot(C.acc)], ["건별 입력", "약 " + cdEst(0) + "초 뒤 이 화면에서 요청합니다"], ["저장(F7) · 결재상신", "입력 완료 뒤 에이전트가 누르고 결재 양식을 띄웁니다"], ["상신", "결재 양식에서 직접 누릅니다", "acc"]],
        buttons: [{ t: "취소" }, { t: "실행", pri: 1, fn: function () {
          go.disabled = true;
          agFetch("/card", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from: C.a, to: C.b, acc: C.acc, memo: cdTitle() }) })
            .then(function (r) { if (!r.ok) { toast(r.error || "시작하지 못했습니다", true); go.disabled = false; call("agentRun", [{ kind: "card", state: "nostart", msg: "실행 거절: " + (r.error || ""), ver: (AG.st && AG.st.ver) || "", erpId: (AG.st && AG.st.erpId) || "" }]).catch(function () {}); return; }
              var t0c = Date.now(), prevId = AG.st && AG.st.job && AG.st.job.id; AG.live = null; AG.livePrev = prevId || ""; S.tab = 1; S.cdView = ""; setTimeout(function () { agStatus().then(function (s0) { if (s0 && s0.job && s0.job.id !== prevId) { AG.live = s0.job.id; AG.livePrev = null; } draw(); poll(); }); }, 400); toast("에이전트가 법인카드 결의서를 만들기 시작했습니다");
              setTimeout(function () { agStatus().then(function (s1) { var j1 = s1 && s1.job; if (!j1 || j1.id === prevId || j1.kind !== "card") call("agentRun", [{ kind: "card", state: "nostart", msg: "실행 요청 뒤 " + Math.round((Date.now() - t0c) / 1000) + "초 동안 시작하지 않았습니다", ver: (s1 && s1.ver) || "", erpId: (s1 && s1.erpId) || "", logs: ((s1 && s1.logs) || []).slice(-30) }]).catch(function () {}); }).catch(function () {}); }, 20000);   // 2026-12-22 실행이 늦거나 무반응이면 그때 상태를 기록으로 남김
            })
            .catch(function () { toast("에이전트에 연결하지 못했습니다", true); go.disabled = false; AG.ok = false; flowDraw(); });
        } }] });
    }
    function cdEst(from) {   // 건별 입력 전까지 남은 예상 초 (from: 지난 초)
      var t = 0; ["login", "user_type", "menu_nav", "set_gubun", "add_row", "set_acct_date", "open_evdn", "select_evdn", "select_all_cards", "set_period", "query", "prefill"].forEach(function (k) { t += CD_STEP[k][2]; });
      return Math.max(3, Math.round(t - (from || 0)));
    }
    function cdSent(j) { var c = AG.st && AG.st.cardSent; return j && j.kind === "card" && j.state === "done" && c && c.no && j.result && j.result.no === c.no ? c : null; }   // 2026-12-30: 결재 양식에서 상신을 누른 것을 에이전트가 ERP 결재상태로 확인했을 때
    function cdFlow(j, M, run, fin) {   // 법인카드 워크플로우: 6묶음 18단계 · 단계마다 걸린 시간 · 건별 입력까지 남은 시간
      var ids = []; CARD_G.forEach(function (g) { g[1].forEach(function (c) { ids.push(c[0]); }); });
      var cur = ids.filter(function (k) { return M[k] == null; })[0], need = !!(j && run && j.need), el = j ? Math.max(0, Math.round(Date.now() / 1000 - j.t0)) : 0;
      var after = ["fill_rows", "apply_doc", "switch_evdn", "apply_pass2", "save_final"].reduce(function (a0, k) { return a0 + CD_STEP[k][2]; }, 0);
      var tC = typeof M.collect_rows === "number" ? M.collect_rows : null, endT = 0; ids.forEach(function (k) { if (typeof M[k] === "number") endT = Math.max(endT, M[k]); });
      if (j && !run) el = Math.round(endT);
      pgL.textContent = !j ? "대기 — 6묶음 18단계" : need ? "입력 차례 — 건별 입력" : run ? "진행 중 — " + (cur ? CD_STEP[cur][0] : "") : fin && cdSent(j) ? "상신 완료 — 모두 끝났습니다" : fin ? "저장 완료 — 상신만 남았습니다" : (TAG[j.state] || "멈춤") + " — " + (cur ? CD_STEP[cur][0] : "");
      pgS.textContent = !j ? "건별 입력까지 약 " + cdEst(0) + "초 · 입력 완료 뒤 저장까지 약 " + after + "초 · 상신은 직접 합니다"
        : need ? "입력을 마치면 저장까지 약 " + after + "초 · 지난 시간 " + el + "초"
        : run && tC == null ? "곧 입력을 요청합니다 — 약 " + cdEst(el) + "초 후 · 지난 시간 " + el + "초"
        : run ? "남은 예상 약 " + Math.max(2, Math.round(after - (el - tC))) + "초 · 지난 시간 " + el + "초"
        : "걸린 시간 " + Math.round(endT) + "초" + (tC != null && typeof M.prefill === "number" ? " · 그중 건별 입력 " + Math.round(tC - M.prefill) + "초" : "");
      WF.innerHTML = ""; WF.className = "agwf cdwf"; var prev = 0;
      CARD_G.forEach(function (g, gi) {
        var ks = g[1].map(function (c) { return c[0]; }), dn = ks.every(function (k) { return M[k] != null; }), has = ks.indexOf(cur) >= 0;
        var stt = dn ? "done" : j && has ? (need && cur === "collect_rows" ? "me" : run ? "run" : fin ? "" : "bad") : "";
        var li = E("li", stt); li.appendChild(E("i", null, String(gi + 1)));
        var t = E("div"), gb = E("b", null, g[0]); if (ks.indexOf("collect_rows") >= 0) gb.appendChild(E("em", "me", "직접")); t.appendChild(gb);
        var ul = E("ul", "cds");
        ks.forEach(function (k) {
          var on = M[k] != null, isCur = j && k === cur, sc = on ? "d" : isCur ? (need && k === "collect_rows" ? "m" : run ? "c" : "x") : "";
          var row = E("li", sc + (k === "collect_rows" ? " me" : "")), lab = E("div"), lb0 = E("b", null, CD_STEP[k][0]); if (k === "collect_rows") lb0.appendChild(E("em", "me", "직접")); lab.appendChild(lb0); lab.appendChild(E("span", null, CD_STEP[k][1]));   // 2026-12-21 사람이 직접 하는 단계는 초록으로 티 나게
          var nt = j && j.notes && j.notes[k]; if (nt) lab.appendChild(E("p", "nt", nt));   // 2026-12-22 실제로 넣은 값 · 결과 (회계일 · 기간 · 행마다 예산단위 · 프로젝트 · 적요)
          else if (isCur && run && j.sub) lab.appendChild(E("p", "nt nw", j.sub));
          row.appendChild(lab);
          var tm = "";
          if (on && typeof M[k] === "number") { tm = Math.max(0.1, Math.round((M[k] - prev) * 10) / 10) + "초"; prev = Math.max(prev, M[k]); }
          else if (on) tm = "완료";
          else if (isCur) tm = sc === "m" ? "입력 차례" : sc === "c" ? "진행 중" : "멈춤";
          else tm = k === "collect_rows" ? "직접" : "약 " + CD_STEP[k][2] + "초";
          row.appendChild(E("small", k === "collect_rows" && !on && !isCur ? "me" : null, tm)); ul.appendChild(row);
        });
        t.appendChild(ul); li.appendChild(t);
        var right = dn ? "완료" : stt === "run" ? "진행 중" : stt === "me" ? "입력 차례" : stt === "bad" ? "멈춤" : ks.filter(function (k) { return M[k] != null; }).length + "/" + ks.length;
        li.appendChild(E("small", null, right)); WF.appendChild(li);
      });
    }
    // ── 건별 입력 표 (에이전트가 '건별 입력' 단계에서 기다릴 때 왼쪽 화면 자리에 띄움) ──
    var CDR = { at: -1, budgets: [], projects: [], busy: false };   // 예산단위 · 프로젝트 목록 (에이전트에서 한 번 받음)
    var CI = E("div", "cdin"), CIk = "", CIr = [], CIsend = false, CIdept = "", CIdeptCd = "";
    function cdNorm(s) { return String(s || "").replace(/\(주\)|주식회사|\s+|[()\[\]·.,\-_/]/g, "").replace(/\d+호?점?$/, "").toLowerCase(); }
    function cdLearnLoad() { try { return JSON.parse(localStorage.getItem("cdLearn_" + me) || "{}") || {}; } catch (e) { return {}; } }
    function cdLearnSave(L) { try { var ks = Object.keys(L); if (ks.length > 400) ks.sort(function (a, b) { return (L[a].t || 0) - (L[b].t || 0); }).slice(0, ks.length - 400).forEach(function (k) { delete L[k]; }); localStorage.setItem("cdLearn_" + me, JSON.stringify(L)); } catch (e) {} }
    var CD_NOVAT = ["접대비", "업무추진비", "복리후생비-업무", "여비교통비-해외", "여비교통비-기타", "차량유지비", "기부금"];
    function cdBudgetVat(bu) { var a = bu && bu.n ? cdNorm(bu.n[2]) : ""; return a && CD_NOVAT.some(function (k) { return a.indexOf(cdNorm(k)) >= 0; }); }
    function cdInDept(b) {   /* 2026-12-23: 결의서의 결의부서 예산단위인지 · 코드(D2505 ↔ 2505)가 있으면 코드로, 없으면 부서 이름으로 */
      if (!b || !b.n) return false;
      var bc = String((b.m || {}).BG_CD || "").replace(/\D/g, "");
      if (CIdeptCd && bc) return bc === CIdeptCd;
      if (CIdept) return cdNorm(b.n[0]) === cdNorm(CIdept);
      return /제조1-?B/.test(b.n[0]);
    }
    function cdTeam() { var h = CDR.budgets.filter(cdInDept)[0]; return h ? h.n[0] : ""; }   // 결의부서 예산단위의 부서 이름 (없으면 빈 값 → 추천하지 않음)
    function cdFindBudget(kws) {
      var bs = CDR.budgets.filter(cdInDept); if (!bs.length) return null;   /* 결의부서 예산단위가 없으면 추천하지 않고 직접 고르게 */
      for (var i = 0; i < kws.length; i++) { var k = cdNorm(kws[i]), hit = bs.filter(function (b) { var a = cdNorm(b.n[2]); return a.indexOf(k) >= 0 && !(k === "복리후생비" && /보험|경조|검진|포상|선물|교육/.test(b.n[2])); }); if (hit.length) {   /* 2026-12-23: '복리후생비'로 찾을 때 4대보험료 등이 먼저 골리던 것 */ var z = hit.filter(function (b) { return /^\(제\)/.test(b.n[2]); })[0]; return z || hit[0]; } }
      return null;
    }
    function cdBuRank(b) { var a = b.n[2] || ""; return /석식/.test(a) ? (/^\(제\)/.test(a) ? 0 : 1) : 2; }
    function cdFindProject(no) { var ps = CDR.projects; return ps.filter(function (p) { return p.no === no || p.no === ("0000" + no).slice(-4); })[0] || ps.filter(function (p) { return /제조원가/.test(p.nm); })[0] || null; }
    function cdSameBudget(a, b) { return a && b && a.n && b.n && a.n.join("|") === b.n.join("|"); }
    function cdCat(r) {   // 가맹점 · 시간 · 요일로 고르는 용도 (추천 · 확인 필요)
      var m = r.mer || "", h = +(r.tm || "12").slice(0, 2), off = r.dt && otOff(r.dt);
      if (/주유|에너지|오일|칼텍스|S-?OIL|충전소/i.test(m)) return ["유류", ["차량유지비-유류", "유류"], "차량 유류비(법인카드)-제품", 1];
      if (/하이패스|도로공사|통행/.test(m)) return ["통행료", ["차량유지비-통행", "차량유지비", "여비교통비"], "통행료(법인카드)-제품", 1];
      if (/주차/.test(m)) return ["주차", ["여비교통비-국내", "차량유지비", "여비교통비"], "국내출장 주차료-제품", 1];
      if (/대리/.test(m)) return ["대리운전", ["여비교통비", "복리후생비"], "대리운전비(법인카드)-제품", 0];
      if (/호텔|모텔|숙박|리조트|스테이|게스트/.test(m)) return ["숙박", ["여비교통비-국내", "여비교통비"], "국내출장 숙박비-제품", 0];
      if (/택시|코레일|KTX|SRT|고속버스|시외버스|버스/i.test(m)) return ["교통", ["여비교통비-국내", "여비교통비"], "국내출장 교통비-제품", 0];
      if (/우체국|우편/.test(m)) return ["우체국", ["통신비", "운반비"], "우체국 등기(법인카드)-제품", 1];
      if (Math.abs(+r.amt || 0) >= 100000) return ["회식", ["복리후생비-회식", "복리후생비"], "직원 회식비(법인카드)-제품", 0];
      if (off) return ["휴일 식대", ["복리후생비-석식", "복리후생비-휴일", "복리후생비-식대", "복리후생비"], "직원식대(휴일)", 0];
      return ["평일 식대", ["복리후생비-석식", "복리후생비-야근", "복리후생비-식대", "복리후생비"], "직원 야근식대(법인카드)", 0];   /* 2026-12-30 손성민: 평일 적요는 '직원 야근식대(법인카드)' */   /* 2026-12-23 팀장님 기준: 평일 식대는 시간과 상관없이 석식 · 주말 · 공휴일은 휴일 */   /* 2026-12-22 팀장님 확인: 석식 적요는 직원식대(석식) */
    }
    function cdVat(r, bu, cat) { if (cdBudgetVat(bu) || (cat && cat[3])) return "불공"; var v = String(r.vtp == null ? "" : r.vtp).trim(); return (v === "1" || v === "과세") ? "과세" : "불공"; }   // 2026-12-22 ERP 결의서 입력 매뉴얼(카드) 8쪽: 부가세구분이 과세면 과세(01) · 간이미발급이나 빈칸이면 카드 불공(02) · 접대비 · 업무추진비 · 차량 관련 등은 예산계정 기준으로 불공
    function cdPrefill(rows) {   // 학습(이 PC에서 같은 가맹점에 확정한 값) → 없으면 회계팀 기준 추천
      var L = cdLearnLoad(), pj500 = cdFindProject("500");
      return rows.map(function (r) {
        var o = { r: r, i: r.i, skip: false, vatEd: false }, l = L[cdNorm(r.mer)], cat = cdCat(r);
        var lb = l && l.bu ? CDR.budgets.filter(function (b) { return b.n.join("|") === l.bu.join("|"); })[0] : null;
        if (lb && cdBuOther(lb)) lb = null;   /* 2026-12-23: 다른 부서(예: 회계팀) 예산단위로 기억한 것은 쓰지 않음 */
        var lp = l && l.pj ? CDR.projects.filter(function (p) { return p.no === l.pj[0] && p.wbs === l.pj[1]; })[0] : null;
        o.bu = lb || cdFindBudget(cat[1]); o.buSrc = lb ? "l" : o.bu ? "a" : "";
        o.pj = lp || pj500; o.pjSrc = lp ? "l" : o.pj ? "a" : "";
        var ln = l && l.note && !/^(직원 (야근|휴일)식대|외근식대)\(법인카드\)-제품$/.test(l.note) && !/^직원식대\((석식|휴일)\)$/.test(l.note) && !/^직원 (야근|휴일)식대\(법인카드\)$/.test(l.note) ? l.note : "";   /* 예전 석식 적요로 기억한 것은 새 기준으로 · 2026-12-23: 직원식대(석식/휴일)은 가맹점 기억 말고 그날이 평일인지 휴일인지로 (같은 가게 평일 결제가 휴일로 들어가던 것) */
        o.note = ln || cat[2]; o.noteSrc = ln ? "l" : "a";
        o.vat = l && l.vat && l.vatEd ? l.vat : cdVat(r, o.bu, cat); o.cat = cat[0];
        return o;
      });
    }
    // 고르기 창 (예산단위 · 프로젝트) — 칸 아래에 뜨는 검색 목록 하나를 같이 씀
    var CP = E("div", "cdpk"), CPi = E("input", "otin"), CPl = E("div", "cdpl"); CPi.type = "text"; CP.appendChild(CPi); CP.appendChild(CPl);
    var CPs = null;
    function cdPickClose() { if (CP.parentNode) CP.parentNode.removeChild(CP); CPs = null; D.removeEventListener("mousedown", cdPickOut, true); }
    function cdPickOut(e) { if (!CP.contains(e.target)) cdPickClose(); }
    function cdPick(anchor, kind, cur, onPick) {
      cdPickClose(); CPs = { kind: kind, onPick: onPick, sel: 0, list: [] };
      CPi.value = ""; CPi.placeholder = kind === "bu" ? "예산계정 · 예산단위 검색 (예: 야근, 유류)" : "프로젝트번호 · 이름 검색 (예: 500, AiBT)";
      var r = anchor.getBoundingClientRect(), hr = CI.getBoundingClientRect();
      CP.style.left = Math.max(0, Math.min(r.left - hr.left, hr.width - 420)) + "px"; CP.style.top = (r.bottom - hr.top + CI.scrollTop + 4) + "px";
      CI.appendChild(CP); cdPickList(); setTimeout(function () { try { CPi.focus(); } catch (eF) {} }, 0); D.addEventListener("mousedown", cdPickOut, true);
    }
    function cdPickList() {
      var k = cdNorm(CPi.value), out = [];
      if (CPs.kind === "bu") {
        var team = cdTeam(), bs = CDR.budgets.slice().sort(function (a, b) { return (cdInDept(a) ? 0 : 1) - (cdInDept(b) ? 0 : 1) || cdBuRank(a) - cdBuRank(b); });   /* 2026-12-23 팀장님 요청: (제)복리후생비-석식을 맨 위로 */
        bs.forEach(function (b) { if (out.length < 80 && (!k || cdNorm(b.n.join(" ")).indexOf(k) >= 0)) out.push(b); });
      } else CDR.projects.forEach(function (p) { if (out.length < 80 && (!k || cdNorm(p.no + p.nm + p.wbs + p.wn).indexOf(k) >= 0)) out.push(p); });
      var raw = String(CPi.value || "").trim();
      if (CPs.kind !== "bu" && raw) out.sort(function (a, b) { var ra = String(a.no) === raw ? 0 : String(a.no).indexOf(raw) === 0 ? 1 : 2, rb = String(b.no) === raw ? 0 : String(b.no).indexOf(raw) === 0 ? 1 : 2; return ra - rb; });   // 2026-12-22 번호가 딱 맞는 것 → 번호로 시작하는 것 순 (500을 치면 1500이 먼저 골리던 것)
      if (CPs.kind !== "bu" && /^[0-9A-Za-z][0-9A-Za-z\-_]{0,19}$/.test(raw) && !out.some(function (p) { return String(p.no) === raw || String(p.wbs) === raw; })) {   // 목록에 없는 번호도 그대로 넣음 (에이전트가 ERP 프로젝트 창에서 번호로 찾아 고름)
        out.unshift({ no: raw, nm: "", wbs: raw, wn: "", m: {}, typed: true });
      }
      CPs.list = out; CPs.sel = Math.min(CPs.sel, Math.max(0, out.length - 1)); CPl.innerHTML = "";
      if (!out.length) { CPl.appendChild(E("p", "cdpe", CPs.kind === "bu" ? "맞는 예산단위가 없습니다." : "맞는 프로젝트가 없습니다.")); return; }
      out.forEach(function (x, i) {
        var b = E("button", i === CPs.sel ? "on" : ""); b.type = "button";
        if (CPs.kind === "bu") { b.appendChild(E("b", null, x.n[2] || x.n[0])); b.appendChild(E("span", null, x.n[0] + (x.n[1] ? " · " + x.n[1] : ""))); }
        else if (x.typed) { b.appendChild(E("b", null, x.no + " 번호로 넣기")); b.appendChild(E("span", null, "목록에 없는 번호입니다. ERP 프로젝트 창에서 이 번호로 찾아 넣습니다.")); }
        else { b.appendChild(E("b", null, (x.wbs || x.no) + " " + (x.wn || x.nm))); b.appendChild(E("span", null, x.no + " " + x.nm)); }
        b.onmousedown = function (e) { e.preventDefault(); var f = CPs.onPick; cdPickClose(); f(x); };
        CPl.appendChild(b);
      });
    }
    CPi.oninput = function () { if (CPs) { CPs.sel = 0; cdPickList(); } };
    CPi.onkeydown = function (e) {
      if (!CPs) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); CPs.sel = Math.max(0, Math.min(CPs.list.length - 1, CPs.sel + (e.key === "ArrowDown" ? 1 : -1))); cdPickList(); var on = q("button.on", CPl); if (on) on.scrollIntoView({ block: "nearest" }); }
      else if (e.key === "Enter") { e.preventDefault(); var x = CPs.list[CPs.sel]; if (x) { var f = CPs.onPick; cdPickClose(); f(x); } }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cdPickClose(); }
    };
    function cdBuLabel(b) { if (!b) return ""; return (cdBuOther(b) ? b.n[0] + " · " : "") + (b.n[2] || b.n[0]); }   /* 결의부서와 다른 부서 예산단위면 부서 이름을 앞에 */
    function cdBuOther(b) { return !!(b && b.n && !cdInDept(b)); }
    function cdPjLabel(p) { return p ? (p.wbs || p.no) + " " + (p.wn || p.nm) : ""; }
    function cdOk(o) { return o.skip || !!(o.bu && o.pj && String(o.note || "").trim()); }
    function cdSpread(o, kind) {   /* 2026-12-23 팀장님 요청: 한 행을 고치면 같은 용도(평일 식대 등)의 추천 · 빈 칸 행에도 같이 넣음 (학습 · 직접 고친 행은 그대로) */
      var n = 0;
      CIr.forEach(function (x) {
        if (x === o || x.skip || x.cat !== o.cat) return;
        if (kind === "bu") { if (x.bu && x.buSrc !== "a") return; x.bu = o.bu; x.buSrc = "s"; if (!x.vatEd) x.vat = cdVat(x.r, o.bu, null); }
        else if (kind === "pj") { if (x.pj && x.pjSrc !== "a") return; x.pj = o.pj; x.pjSrc = "s"; }
        else { if (String(x.note || "").trim() && x.noteSrc !== "a") return; x.note = o.note; x.noteSrc = "s"; }
        n++;
      });
      if (n) toast("같은 용도(" + o.cat + ") " + n + "행에도 넣었습니다");
    }
    function cdTag(src) { return src === "l" ? E("em", "cdsl", "학습") : src === "a" ? E("em", "cdsa", "추천") : null; }
    function cdInBuild(j) {   // 같은 요청이면 다시 만들지 않음 (입력 중 칸이 안 풀림)
      var nd = j.need, k = j.id + ":" + nd.since;
      if (k === CIk) return;
      if (CDR.at !== nd.ref) {   // 목록 받기 (처음 한 번)
        CI.innerHTML = ""; var w0 = E("div", "agidle"); w0.appendChild(E("h4", null, "예산단위 · 프로젝트 목록을 받는 중입니다")); CI.appendChild(w0);
        if (!CDR.busy) { CDR.busy = true; agFetch("/cardref").then(function (r) { CDR.busy = false; if (r && r.ok) { CDR.at = r.at; CDR.budgets = r.budgets || []; CDR.projects = r.projects || []; } CIk = ""; flowDraw(); }).catch(function () { CDR.busy = false; }); }
        return;
      }
      CIk = k; CIsend = false; CIdept = nd.dept || ""; CIdeptCd = String(nd.deptCd || "").replace(/\D/g, ""); CIr = cdPrefill(nd.rows || []); S.cdSel = {}; try { cpDraw(); } catch (eCp) {}
      cdInDraw();
    }
    function cdInDraw() {
      var st = CI.scrollTop; CI.innerHTML = "";
      var ok = CIr.filter(function (o) { return !o.skip; }), tot = ok.reduce(function (a0, o) { return a0 + (+o.r.amt || 0); }, 0), done = CIr.filter(cdOk).length, nTax = ok.filter(function (o) { return o.vat === "과세"; }).length;
      var hd0 = E("div", "cdh"), ht0 = E("div"); ht0.appendChild(E("h4", null, "건별 입력"));
      ht0.appendChild(E("p", null, "주황 띠 행의 빈 칸을 채우고 [입력 완료]를 누릅니다. 같은 값은 위의 일괄 지정으로 한 번에 넣고, 뺄 결제는 오른쪽 끝 제외에 체크합니다.")); hd0.appendChild(ht0);
      var lg = E("div", "cdlg"); lg.appendChild(E("em", "cdsl", "학습")); lg.appendChild(E("span", null, "이 PC에서 같은 가맹점에 확정한 값")); lg.appendChild(E("em", "cdsa", "추천")); lg.appendChild(E("span", null, "회계팀 기준으로 고른 값 · 확인이 필요합니다")); hd0.appendChild(lg);
      CI.appendChild(hd0);
      // 일괄 지정
      var bk = E("div", "cdbk"); bk.appendChild(E("span", "cap", "일괄 지정"));
      var selN = Object.keys(S.cdSel).filter(function (k) { return S.cdSel[k]; }).length;
      function bulk(fn) { CIr.forEach(function (o) { if (o.skip) return; if (selN && !S.cdSel[o.i]) return; fn(o); }); cdInDraw(); }
      var b1 = E("button", "pcbtn", "예산단위"), b2 = E("button", "pcbtn", "프로젝트"), b3 = E("select", "otin");
      b1.type = b2.type = "button";
      b1.onclick = function () { cdPick(b1, "bu", null, function (x) { bulk(function (o) { o.bu = x; o.buSrc = ""; if (!o.vatEd) o.vat = cdVat(o.r, x, null); }); }); };
      b2.onclick = function () { cdPick(b2, "pj", null, function (x) { bulk(function (o) { o.pj = x; o.pjSrc = ""; }); }); };
      b3.appendChild(E("option", null, "적요 고르기")); CD_NOTES.forEach(function (x) { var op = E("option", null, x[1]); op.value = x[1]; b3.appendChild(op); });
      b3.onchange = function () { var v = b3.value; if (v && v !== "적요 고르기") bulk(function (o) { o.note = v; o.noteSrc = ""; }); };
      bk.appendChild(b1); bk.appendChild(b2); bk.appendChild(b3);
      var cats = {}; CIr.forEach(function (o) { if (!o.skip) (cats[o.cat] = cats[o.cat] || []).push(o); });
      var ck = Object.keys(cats);
      if (ck.length > 1) {   /* 용도별로 한 번에 체크 → 위 일괄 지정으로 그 행들만 */
        var cg = E("span", "cdcat"); cg.appendChild(E("span", "cap", "용도별"));
        ck.forEach(function (c) {
          var on = cats[c].every(function (o) { return S.cdSel[o.i]; }) && selN === cats[c].length, cb = E("button", "otext" + (on ? " on" : ""), c + " " + cats[c].length); cb.type = "button";
          cb.title = on ? "체크를 풉니다" : c + " 행만 체크합니다";
          cb.onclick = function () { S.cdSel = {}; if (!on) cats[c].forEach(function (o) { S.cdSel[o.i] = true; }); cdInDraw(); };
          cg.appendChild(cb);
        });
        bk.appendChild(cg);
      }
      bk.appendChild(E("small", null, selN ? "체크한 " + selN + "행에 넣습니다" : "체크한 행이 없으면 제외하지 않은 모든 행에 넣습니다 · 한 행을 고치면 같은 용도의 추천 행도 같이 바뀝니다"));
      CI.appendChild(bk);
      // 표
      var tw = E("div", "cdtw"), tb = E("table", "cdg"), th = E("tr");
      var all = E("input"); all.type = "checkbox"; all.checked = CIr.length > 0 && CIr.every(function (o) { return S.cdSel[o.i]; });
      all.onchange = function () { CIr.forEach(function (o) { S.cdSel[o.i] = all.checked; }); cdInDraw(); };
      var c0 = E("th", "ck"); c0.appendChild(all); th.appendChild(c0);
      ["승인일시", "가맹점", "금액", "부가세", "예산단위", "프로젝트", "적요", "제외"].forEach(function (h, i) { th.appendChild(E("th", ["", "", "am", "", "", "", "", "ck"][i] || null, h)); });
      tb.appendChild(th);
      CIr.forEach(function (o) {
        var r = o.r, tr = E("tr", (o.skip ? "sk" : cdOk(o) ? "" : "need") + (r.cancel ? " cx" : ""));
        var td0 = E("td", "ck"), cb0 = E("input"); cb0.type = "checkbox"; cb0.checked = !!S.cdSel[o.i]; cb0.onchange = function () { S.cdSel[o.i] = cb0.checked; cdInDraw(); }; td0.appendChild(cb0); tr.appendChild(td0);
        var t1 = E("td", "dt"), hol = r.dt && otOff(r.dt); t1.appendChild(E("b", hol ? "ho" : null, (r.dt || "").slice(5).replace("-", "/") + (r.dt ? " (" + otDw(r.dt) + ")" : ""))); t1.appendChild(E("span", null, r.tm || "")); tr.appendChild(t1);   /* 2026-12-23: 요일 · 휴일 표시 (평일 석식 · 휴일 구분 확인용) */
        var t2 = E("td", "mr"); t2.appendChild(E("b", null, r.mer || "-")); t2.appendChild(E("span", null, [o.cat, r.user, r.card, r.vtp ? "가맹점 " + r.vtp : "가맹점 부가세 빈칸", r.cancel ? "취소" : ""].filter(Boolean).join(" · "))); tr.appendChild(t2);
        tr.appendChild(E("td", "am", cdN(r.amt)));
        var t4 = E("td"), vb = E("button", "cdv " + (o.vat === "과세" ? "t" : "n"), o.vat); vb.type = "button"; vb.title = "누르면 과세 · 불공이 바뀝니다"; vb.disabled = o.skip;
        vb.onclick = function () { o.vat = o.vat === "과세" ? "불공" : "과세"; o.vatEd = true; cdInDraw(); }; t4.appendChild(vb); tr.appendChild(t4);
        function cell(kind, val, src, empty) {
          var td = E("td", "pk"), b = E("button", "cdc" + (val ? "" : " e") + (kind === "bu" && cdBuOther(o.bu) ? " ot" : "")); b.type = "button"; b.disabled = o.skip;
          b.appendChild(E("span", null, val || empty)); var tg = val && cdTag(src); if (tg) b.appendChild(tg);
          b.onclick = function () { cdPick(b, kind, null, function (x) { if (kind === "bu") { o.bu = x; o.buSrc = ""; if (!o.vatEd) o.vat = cdVat(o.r, x, null); } else { o.pj = x; o.pjSrc = ""; } cdSpread(o, kind); cdInDraw(); }); };
          td.appendChild(b); return td;
        }
        tr.appendChild(cell("bu", cdBuLabel(o.bu), o.buSrc, "예산단위 선택"));
        tr.appendChild(cell("pj", cdPjLabel(o.pj), o.pjSrc, "프로젝트 선택"));
        var t7 = E("td", "nt"), t7w = E("div"), ni = E("input", "otin" + (String(o.note || "").trim() ? "" : " e")); ni.type = "text"; ni.value = o.note || ""; ni.maxLength = 60; ni.disabled = o.skip; ni.setAttribute("list", "cdNotes");
        ni.oninput = function () { o.note = ni.value; o.noteSrc = ""; ni.classList.toggle("e", !ni.value.trim()); cdFoot(); tr.className = (o.skip ? "sk" : cdOk(o) ? "" : "need") + (r.cancel ? " cx" : ""); };
        ni.onchange = function () { if (String(o.note || "").trim()) { cdSpread(o, "note"); cdInDraw(); } };
        t7w.appendChild(ni); var tg7 = String(o.note || "").trim() && cdTag(o.noteSrc); if (tg7) t7w.appendChild(tg7); t7.appendChild(t7w); tr.appendChild(t7);
        var t8 = E("td", "ck"), sk = E("input"); sk.type = "checkbox"; sk.checked = o.skip; sk.title = "이 결제는 결의서에 넣지 않습니다"; sk.onchange = function () { o.skip = sk.checked; cdInDraw(); }; t8.appendChild(sk); tr.appendChild(t8);
        tb.appendChild(tr);
      });
      tw.appendChild(tb); CI.appendChild(tw);
      var dlN = D.getElementById("cdNotes"); if (!dlN) { dlN = E("datalist"); dlN.id = "cdNotes"; CD_NOTES.forEach(function (x) { var op = E("option"); op.value = x[1]; dlN.appendChild(op); }); D.body.appendChild(dlN); }
      // 아래: 입력 상태 · 입력 완료
      var ft = E("div", "cdft"); ft.id = "cdft"; CI.appendChild(ft); cdFoot();
      CI.scrollTop = st;
    }
    function cdFoot() {
      var ft = q("#cdft", CI); if (!ft) return; ft.innerHTML = "";
      var ok = CIr.filter(function (o) { return !o.skip; }), done = CIr.filter(cdOk).length, miss = CIr.length - done, tot = ok.reduce(function (a0, o) { return a0 + (+o.r.amt || 0); }, 0);
      var nTax = ok.filter(function (o) { return o.vat === "과세"; }).length, nNon = ok.length - nTax;
      var l = E("p"); l.appendChild(D.createTextNode(CIr.length + "행 중 ")); l.appendChild(E("b", miss ? "w" : "g", done + "행")); l.appendChild(D.createTextNode(" 입력 완료"));
      if (miss) { l.appendChild(D.createTextNode(" · ")); var fb = E("button", "otext", "빈 칸 " + miss + "행으로 이동"); fb.type = "button"; fb.onclick = function () { var tr = q("tr.need", CI); if (tr) tr.scrollIntoView({ block: "center", behavior: "smooth" }); }; l.appendChild(fb); }
      ft.appendChild(l);
      var rt = E("div", "cdgo"); rt.appendChild(E("span", null, "실 ERP에 " + ok.length + "건 · " + cdN(tot) + "원 · 과세 " + nTax + " · 불공 " + nNon));
      var gb = E("button", "pcbtn pri", CIsend ? "보내는 중" : "입력 완료"); gb.type = "button"; gb.disabled = !!miss || !ok.length || CIsend;
      gb.title = miss ? "빈 칸을 모두 채워야 합니다" : ""; gb.onclick = cdSubmit; rt.appendChild(gb); ft.appendChild(rt);
    }
    function cdAppr(ok) {   /* 2026-12-28 팀장님 기준: 결재 양식 제목 '[지출결의서] 11/30 야근 식대' · 본문 날짜별 '1.식대 / 사용일자 / 사용인원 / 사용내역' (사용인원은 법인카드 메모 → 없으면 내 이름) */
      var meN = String(me || "").trim(), memo = (CM.rows || []).filter(function (m) { return m.who === meK; });
      var pplOf = function (o) { return cpFor(o.r.dt, +o.r.amt || 0); };   /* 2026-12-30: 신청 탭 '사용인원'에서 고른 것 → 메모 → 본인 */
      var kindOf = function (o) { return o.cat === "휴일 식대" ? "휴일" : o.cat === "평일 식대" ? "야근" : ""; };
      var byD = {}, order = [];
      ok.slice().sort(function (a, b) { return (a.r.dt + a.r.tm) < (b.r.dt + b.r.tm) ? -1 : 1; }).forEach(function (o) {
        var k = kindOf(o), key = o.r.dt + "|" + (k || o.note);
        if (!byD[key]) { byD[key] = { d: o.r.dt, k: k, note: o.note, ppl: [], src: 0 }; order.push(key); }
        pplOf(o).forEach(function (n) { if (byD[key].ppl.indexOf(n) < 0) byD[key].ppl.push(n); });
      });
      var ds = order.map(function (k) { return byD[k].d; }).filter(Boolean).sort(), md = function (d) { return d.slice(5).replace("-", "/"); };
      var kinds = []; order.forEach(function (k) { var x = byD[k].k; if (x && kinds.indexOf(x) < 0) kinds.push(x); });
      var when = !ds.length ? "" : ds[0] === ds[ds.length - 1] ? md(ds[0]) : md(ds[0]) + "~" + md(ds[ds.length - 1]);
      var title = "[지출결의서] " + when + " " + (kinds.length ? ["야근", "휴일"].filter(function (k) { return kinds.indexOf(k) >= 0; }).map(function (k) { return k + " 식대"; }).join(" 및 ") : "법인카드 사용");   /* 2026-12-30: 휴일이 섞이면 '야근 식대 및 휴일 식대' */
      var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
      var lines = [];
      order.forEach(function (k, i) {
        var g = byD[k];
        if (i) lines.push("");
        lines.push((i + 1) + "." + (g.k ? "식대" : esc(g.note || "법인카드 사용")));
        lines.push("사용일자:" + g.d.replace(/-/g, ".") + "(" + otDw(g.d) + ")");
        lines.push("사용인원:" + esc(g.ppl.join(", ")));
        lines.push("사용내역:" + (g.k ? g.k + "식대" : esc(g.note || "")));   /* 2026-12-28: 야근식대 · 휴일식대 (직원 뺌) */
      });
      var html = lines.map(function (t) { return '<p style="margin:0">' + (t || "&nbsp;") + "</p>"; }).join("");
      return { title: title, html: html, line: cdLineArr(), agree: CD_AGREE.slice(), n: order.length, sum: (function () { var all = order.map(function (k) { return byD[k].ppl.join(", "); }); return all.every(function (x) { return x === all[0]; }) ? "모두 " + all[0] + " (" + order.length + "일)" : order.map(function (k) { return md(byD[k].d) + " " + byD[k].ppl.join(", "); }).join(" · "); })() };
    }
    function cdSubmit() {
      var ok = CIr.filter(function (o) { return !o.skip; }), tot = ok.reduce(function (a0, o) { return a0 + (+o.r.amt || 0); }, 0), nTax = ok.filter(function (o) { return o.vat === "과세"; }), nNon = ok.filter(function (o) { return o.vat !== "과세"; });
      var AP = cdAppr(ok);
      agDlg({ cap: "입력 완료", title: "결의서에 " + ok.length + "건을 넣고 저장합니다", text: "에이전트가 같은 값끼리 묶어 ERP 법인카드 창에 넣고 과세분 · 불공분을 적용한 뒤 저장(F7)과 ERP 결재상신까지 누릅니다. 결재 양식에는 제목 · 날짜별 사용일자 · 사용인원 · 사용내역 · 결재선 · 합의 · 수신및참조까지 넣습니다. 내용을 확인하고 상신만 직접 누릅니다.",
        rows: [["예산단위 부서", (function () { var t = cdTeam() || CIdept, nO = ok.filter(function (o) { return cdBuOther(o.bu); }).length; return !t ? "결의부서를 확인하지 못했습니다 · 예산단위 부서를 직접 확인합니다" : nO ? "결의부서(" + t + ")와 다른 부서 예산단위 " + nO + "건이 있습니다" : "모두 결의부서(" + t + ") 예산단위입니다"; })()], ["과세분", nTax.length + "건 · " + cdN(nTax.reduce(function (a0, o) { return a0 + (+o.r.amt || 0); }, 0)) + "원 · 증빙 01 법인카드"], ["불공분", nNon.length + "건 · " + cdN(nNon.reduce(function (a0, o) { return a0 + (+o.r.amt || 0); }, 0)) + "원 · 증빙 02 법인카드(불공)"],
          ["제외", (CIr.length - ok.length) + "건"], ["합계", cdN(tot) + "원"], ["저장(F7) · 결재상신", "에이전트가 누르고 결재 양식을 띄웁니다", "acc"], ["결재 제목", AP.title], ["사용인원", AP.sum + " (신청 탭 사용인원 기준)"], ["결재선 · 합의", cdLine()], ["수신및참조", "제조본부 · 회계팀 · 제조본부(성남)"]],
        buttons: [{ t: "다시 보기" }, { t: "저장까지 진행", pri: 1, fn: function () {
          CIsend = true; cdFoot();
          var L = cdLearnLoad(), now0 = Date.now();
          var rows = CIr.map(function (o) {
            if (!o.skip) L[cdNorm(o.r.mer)] = { bu: o.bu.n, pj: [o.pj.no, o.pj.wbs], note: o.note, vat: o.vat, vatEd: o.vatEd, t: now0 };
            return { i: o.i, skip: o.skip, vat: o.vat, bu: { n: o.bu ? o.bu.n : null, m: o.bu ? o.bu.m : null }, pj: o.pj ? { no: o.pj.no, nm: o.pj.nm, wbs: o.pj.wbs, m: o.pj.m } : null, note: String(o.note || "").trim() };
          });
          agFetch("/cardinput", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: rows, appr: { title: AP.title, html: AP.html, line: AP.line, agree: AP.agree } }) })
            .then(function (r) { if (!r.ok) { CIsend = false; cdFoot(); toast(r.error || "보내지 못했습니다", true); return; } cdLearnSave(L); S.cdView = ""; toast("입력값을 보냈습니다 · 에이전트가 반영하고 저장합니다"); poll(); })
            .catch(function () { CIsend = false; cdFoot(); toast("에이전트에 보내지 못했습니다", true); });
        } }] });
    }
    cdDraw();
    function half() { return AG_TYPES.filter(function (o) { return o[0] === S.t; })[0][1] < 1; }
    var shotT = 0, shotImg = null, polT = 0, closed = false, lastKey = "";
    function curJob() {   /* 2026-12-29: 에이전트가 새로 켜지는 중(10초 남짓)에 실행을 누르면 400ms 뒤 상태가 아직 '지난 실행'이라 그 번호를 지금 실행으로 잡아 → 진짜 실행 화면 대신 '실행' 첫 화면이 뜨던 것 → 실행을 누른 뒤 처음 나타나는 새 번호를 지금 실행으로 잡음 */
      var s = AG.st, kd = S.job === "ot" ? "overtime" : S.job === "card" ? "card" : "leave";
      if (!AG.live && AG.livePrev != null && s && s.job && s.job.kind === kd && s.job.id !== AG.livePrev) { AG.live = s.job.id; AG.livePrev = null; }
      var j = s && s.job && s.job.kind === kd && (!AG.live || s.job.id === AG.live) ? s.job : null; if (j && !AG.live && j.state !== "running") j = null; return j; }
    function layout() {
      qa("button", jobs).forEach(function (b) { b.classList.toggle("on", b.dataset.k === S.job); });
      if (S.mode === 2 && S.job !== "card") S.mode = 0;
      if (S.job === "card" && !CM.got && !CM.busy) ckmLoad();   // 2026-12-28 법인카드를 고르면 메모를 미리 받아 둠 (메모를 누를 때 기다리지 않게)
      qa("button", seg).forEach(function (b, i) { b.classList.toggle("on", i === S.mode); if (i === 2) b.style.display = S.job === "card" ? "" : "none"; });
      body.classList.toggle("hist", S.mode >= 1); body.classList.toggle("memo", S.mode === 2);
      if (S.mode === 1) histDraw(); else if (S.mode === 2) ckmGrid();
    }
    function draw() {   // 신청 탭 값 계산 · 표시
      if (half()) S.b = S.a; if (!S.b || S.b < S.a) S.b = S.a;
      da.value = S.a; db.value = S.b; db.disabled = half(); db.classList.toggle("off", half()); dsh.style.opacity = half() ? ".35" : "";
      qa("button", ty).forEach(function (x) { x.classList.toggle("on", x.dataset.k === S.t); });
      qa("button", quick).forEach(function (x) { x.classList.toggle("on", x.dataset.k === S.a && S.a === S.b); });
      var unit = AG_TYPES.filter(function (o) { return o[0] === S.t; })[0][1], wd = agWork(S.a, S.b), days = half() ? (otOff(S.a) ? 0 : unit) : wd, cut = S.t === "공가" ? 0 : days;
      var off = otOff(S.a) || otOff(S.b);
      dtag.textContent = days === 0 ? "쉬는 날입니다" : (S.a === S.b ? otDw(S.a) + "요일 · " : "평일 ") + fnumA(days) + "일" + (off && days ? " · 주말 · 휴일 빼고 셈" : "");
      dtag.className = "ottag " + (days === 0 ? "r" : "g");
      var p = agMine(), rem = p && p.remain != null && p.remain !== "" ? +p.remain : null; kp.innerHTML = "";
      var c1 = E("div"); c1.appendChild(E("span", null, "지금 잔여")); c1.appendChild(E("b", null, rem == null ? "-" : fnumA(rem))); c1.appendChild(E("small", null, rem == null ? "연차 현황을 연 뒤 보입니다" : "일 · 앱 연차 현황 기준")); kp.appendChild(c1);
      var c2 = E("div"); c2.appendChild(E("span", null, "이번 신청")); c2.appendChild(E("b", null, fnumA(cut))); c2.appendChild(E("small", null, S.t === "공가" ? "일 · 공가는 차감 없음" : "일 차감")); kp.appendChild(c2);
      var c3 = E("div", rem != null && rem - cut < 0 ? "r" : "g"); c3.appendChild(E("span", null, "신청 후")); c3.appendChild(E("b", null, rem == null ? "-" : fnumA(Math.round((rem - cut) * 100) / 100))); c3.appendChild(E("small", null, rem != null && rem - cut < 0 ? "일 · 잔여보다 많습니다" : "일 · ERP 잔여로 다시 확인")); kp.appendChild(c3);
      if (rem != null && rem > 0) { var mt0 = E("div", "agmt"), mA = E("i"), mB = E("i", rem - cut < 0 ? "r" : "n"), cc = Math.min(cut, rem); mA.style.width = ((rem - cc) / rem * 100).toFixed(1) + "%"; mB.style.width = (cc / rem * 100).toFixed(1) + "%"; mt0.appendChild(mA); if (cc > 0) mt0.appendChild(mB); kp.appendChild(mt0); }   // 2026-12-19 남는 연차 · 이번에 쓰는 연차 막대
      var mt = agMates(S.a, S.b), mk = Object.keys(mt); mates.innerHTML = "";
      if (!mk.length) mates.appendChild(E("p", "otnote", "같은 날 연차를 쓰는 팀원이 없습니다."));
      else mk.forEach(function (n) { var c = E("span"); c.appendChild(E("b", null, pnm(n))); c.appendChild(D.createTextNode(" " + mt[n].join(", "))); mates.appendChild(c); });
      if (!S.tEdit) { S.title = agTitle(S.t, S.a, S.b); tin.value = S.title; }
      go.disabled = days === 0 || !AG.ok || !!(AG.st && AG.st.busy); go.title = days === 0 ? "쉬는 날은 신청하지 않습니다" : "";
      flowDraw();
    }
    var TAG = { done: "완료", running: "진행 중", error: "멈춤", stopped: "중지" };
    function verDraw() {
      var s = AG.st, vNow = String(AG.ver || "").split(" ")[0], vNew = String(AG.latest || "").split(" ")[0], oldV = AG.ok && vNow && vNew && agVcmp(vNow, vNew) < 0;
      vt.innerHTML = "";
      if (AG.ok) {
        vt.appendChild(D.createTextNode("에이전트 연결됨 · v" + vNow + " · "));
        vt.appendChild(E("b", oldV ? "w" : "g", oldV ? "새 버전(v" + vNew + ")이 있습니다" : vNew ? "최신 버전" : "버전 확인 중"));
        if (s && s.login != null) vt.appendChild(D.createTextNode(s.login ? " · ERP 로그인됨" + (s.erpId ? " (" + s.erpId + ")" : "") : " · ERP 로그인 필요"));
        if (s && s.login && s.erpId && me && accNm(s.erpId) !== accNm(me)) { vt.appendChild(D.createTextNode(" · ")); vt.appendChild(E("b", "w", me + " 프로 계정이 아닙니다")); }   // 2026-12-23: 다른 사람 ERP 계정이면 위에서 바로 보이게
        if (s && s.login && !s.busy) {   // 2026-12-21: 이 PC 에이전트에 다른 사람 계정이 로그인돼 있으면 바꿀 수 있게
          var lo = E("button", "otext", "다른 계정으로"); lo.type = "button"; lo.style.marginLeft = "8px";
          lo.onclick = function () { lo.disabled = true; lo.textContent = "로그아웃하는 중입니다"; agFetch("/erp_logout").then(function () { setTimeout(function () { agStatus().then(verDraw); }, 1500); }); };
          vt.appendChild(lo);
        }
        var rs = E("button", "otext", "새로 시작"); rs.type = "button"; rs.style.marginLeft = "8px"; rs.title = "진행 중인 작업을 멈추고 에이전트와 전용 크롬을 새로 켭니다";   // 2026-12-22 고현우 팀장 요청: 꼬였을 때 한 번에 새로
        rs.onclick = function () { agDlg({ cap: "에이전트 새로 시작", title: "에이전트를 새로 켭니다", text: (s && s.busy ? "진행 중인 작업을 멈춘 뒤 " : "") + "에이전트와 전용 크롬을 끄고 다시 켭니다. 저장하기 전 단계에서 멈추면 ERP에 남는 것은 없습니다. 10초쯤 걸립니다.", rows: [["지금 버전", "v" + vNow]],
          buttons: [{ t: "취소" }, { t: "새로 시작", pri: 1, fn: function () { agRestart(); } }] }); };
        vt.appendChild(rs);
      } else vt.textContent = AG.ok === false ? (AG.perm === "prompt" ? "에이전트 연결 전" : AG.perm === "denied" ? "크롬에서 연결이 막혀 있습니다" : "에이전트가 꺼져 있습니다") : AG.perm === "prompt" ? "에이전트 연결 전" : "에이전트 연결 확인 중입니다";
      upb.style.display = oldV ? "" : "none";   // 2026-12-21: 작업 중에도 보임 (누르면 작업을 멈추고 바꿈 · 저장 전이라 ERP에 남는 것 없음)
      upb.textContent = s && s.busy && !s.needLogin ? "작업을 멈추고 새 버전으로 바꾸기" : "지금 새 버전으로 바꾸기";
    }
    function tabsDraw(j) {
      var n = ((AG.st && AG.st.logs) || []).length, names = ["신청", "워크플로우", "기록 " + n];
      if (tabs.children.length !== names.length) { tabs.innerHTML = ""; names.forEach(function (t, i) { var b = E("button"); b.type = "button"; b.onclick = function () { S.tab = i; flowDraw(); }; tabs.appendChild(b); }); }
      qa("button", tabs).forEach(function (b, i) { b.textContent = names[i]; b.classList.toggle("on", i === S.tab); });
      var pnd = [S.job === "ot" ? OF : S.job === "card" ? CF : F, WF, LG][S.tab]; if (pane.firstChild !== pnd || pane.childNodes.length !== 1) { pane.innerHTML = ""; pane.appendChild(pnd); }   /* 같은 화면이면 다시 붙이지 않음 → 입력 중인 칸이 안 풀림 (2026-12-17) */
    }
    var wfLast = "";
    function wfFollow(j) {   // 2026-12-21 진행 중인 단계가 바뀌면 워크플로우 목록도 그 단계까지 부드럽게 따라 내려감 (멈춤 · 입력 차례도)
      if (!j || S.tab !== 1) return;
      var cur = WF.querySelector("ul.cds li.c, ul.cds li.m, ul.cds li.x") || WF.querySelector("li.run, li.me, li.bad"); if (!cur) return;
      var k = j.id + ":" + (j.i || 0) + ":" + j.state; if (k === wfLast) return; wfLast = k;
      var sc = cur.parentElement; while (sc && sc !== D.body) { var oy = getComputedStyle(sc).overflowY; if ((oy === "auto" || oy === "scroll") && sc.scrollHeight > sc.clientHeight + 4) break; sc = sc.parentElement; }
      if (!sc || sc === D.body) return;
      requestAnimationFrame(function () {
        var cr = cur.getBoundingClientRect(), sr = sc.getBoundingClientRect(), to = sc.scrollTop + (cr.top - sr.top) - sc.clientHeight * 0.35;
        try { sc.scrollTo({ top: Math.max(0, to), behavior: "smooth" }); } catch (e) { sc.scrollTop = Math.max(0, to); }
      });
    }
    function flowDraw() {
      var s = AG.st, j = curJob(), isOt = S.job === "ot", isCd = S.job === "card", test = isOt || isCd ? false : j ? /^\[시험\]/.test(j.title) : S.test, G = isOt ? OT_G : isCd ? CARD_G : agGroups(test, lead), M = agMarks(j);
      if (isCd) cdResult(j);
      var key = (j ? j.id + ":" + j.state : "") ; if (j && key !== lastKey && j.state === "running") S.tab = 1; lastKey = key;
      verDraw(); tabsDraw(j);
      // 진행 막대
      var all = 0, dn = 0; G.forEach(function (g) { g[1].forEach(function (c) { all++; if (M[c[0]] != null) dn++; }); });
      var run = j && j.state === "running", fin = j && j.state === "done", nowG = -1;
      for (var gi = 0; gi < G.length; gi++) { if (G[gi][1].some(function (c) { return M[c[0]] == null; })) { nowG = gi; break; } }
      pgL.textContent = !j ? "대기 — " + G.length + "단계 계획" : run ? "진행 중 — " + (G[nowG] ? G[nowG][0] : "") : fin ? (test ? "시험 완료" : isCd ? "직접 이어서 할 차례입니다" : "상신만 남았습니다") : (TAG[j.state] || "멈춤") + " — " + (G[nowG] ? G[nowG][0] : "");
      pgR.textContent = dn + "/" + all + " · " + Math.round(all ? dn / all * 100 : 0) + "%";
      trkI.style.width = (all ? dn / all * 100 : 0) + "%"; prog.className = "agprog" + (j && !run && !fin ? " bad" : fin ? " fin" : "");
      var est = isOt ? 20 : isCd ? 15 : test ? 18 : 30, el = j ? Math.max(0, Date.now() / 1000 - j.t0) : 0;
      pgS.textContent = !j ? "예상 약 " + est + "초" + (test ? " · 저장하지 않습니다" : isCd ? " · 적용 · 저장 · 상신은 직접 누릅니다" : " · 마지막 상신만 직접 누릅니다") : run ? "지난 시간 " + Math.round(el) + "초 · 남은 시간 약 " + Math.max(3, Math.round(est - el)) + "초" : "걸린 시간 " + (j.times && j.times.length ? Math.round(j.times.reduce(function (a, b) { return a + b; }, 0)) : Math.round(el)) + "초";
      // 워크플로우 목록
      WF.innerHTML = ""; var prevT = 0;
      G.forEach(function (g, i) {
        var cs = g[1], done = cs.every(function (c) { return M[c[0]] != null; }), me1 = !!g[2];
        var stt = done ? "done" : j && i === nowG ? (run ? "run" : fin && me1 ? "me" : "bad") : "";
        var li = E("li", stt); li.appendChild(E("i", null, String(i + 1)));
        var t = E("div"), tb = E("b", null, g[0]); if (me1) tb.appendChild(E("em", "me", "직접")); t.appendChild(tb);
        var cp = E("p"); cs.forEach(function (c, ci) { var on = M[c[0]] != null, cur = run && i === nowG && !on && cs.slice(0, ci).every(function (x) { return M[x[0]] != null; }); cp.appendChild(E("span", on ? "d" : cur ? "c" : "", c[1])); }); t.appendChild(cp);
        if (stt === "run" && j.sub) t.appendChild(E("small", null, j.sub));
        li.appendChild(t);
        var lastT = 0; cs.forEach(function (c) { if (typeof M[c[0]] === "number") lastT = Math.max(lastT, M[c[0]]); });
        var right = done ? (lastT ? (Math.max(0.1, Math.round((lastT - prevT) * 10) / 10)) + "초" : "완료") : stt === "run" ? "진행 중" : stt === "me" ? "직접 차례" : stt === "bad" ? "멈춤" : "0/" + cs.length;
        if (lastT) prevT = lastT;
        li.appendChild(E("small", null, right)); WF.appendChild(li);
      });
      if (isCd) cdFlow(j, M, run, fin); else WF.className = "agwf";
      wfFollow(j);
      // 기록
      LG.innerHTML = ""; var lgs = ((s && s.logs) || []).slice().reverse();
      if (!lgs.length) LG.appendChild(E("p", "otnote", "아직 기록이 없습니다. 실행하면 에이전트가 하는 일이 한 줄씩 남습니다."));
      lgs.forEach(function (v) { var r = E("div"); r.appendChild(E("time", null, v[0].slice(-8))); r.appendChild(E("p", null, v[1])); LG.appendChild(r); });
      if (isCd) {   // 법인카드: 화면 구조 · 직접 누른 곳 기록을 복사해 손성민 프로에게 보내면 다음 버전에서 나머지도 자동으로 붙임
        var dg = E("div", "cddiag"), db = E("button", "pcbtn", "진단 기록 복사"); db.type = "button";
        dg.appendChild(E("p", "otnote", "법인카드가 중간에 멈추면 진단 기록을 복사해 손성민 프로에게 붙여 넣어 보냅니다. 화면 구조와 멈춘 곳이 담기고, 카드번호는 가려서 기록합니다."));
        db.onclick = function () { agFetch("/diag").then(function (r) { var t = JSON.stringify(r); var done = function () { toast("진단 기록을 복사했습니다 (" + Math.max(1, Math.round(t.length / 1024)) + "KB)"); };
          var old = function () { var ta = E("textarea"); ta.value = t; ta.style.cssText = "position:fixed;left:-9999px;top:0"; D.body.appendChild(ta); ta.select(); var ok = false; try { ok = D.execCommand("copy"); } catch (eX) {} D.body.removeChild(ta); if (ok) done(); else toast("복사하지 못했습니다", true); };
          try { navigator.clipboard.writeText(t).then(done, old); } catch (eC) { old(); } }).catch(function () { toast("에이전트에서 기록을 받지 못했습니다", true); }); };
        dg.appendChild(db); LG.insertBefore(dg, LG.firstChild);
      }
      leftDraw(j, test, fin, run);
    }
    // ERP 로그인 (제조1-B 화면에서 바로 · 크롬 창을 띄우지 않음) — 한 번 만든 칸을 계속 써서 입력 중에 지워지지 않게 함
    var LF = E("form", "aglf"), lfId = E("input", "otin"), lfPw = E("input", "otin"), lfGo = E("button", "pcbtn pri", "로그인"), lfMsg = E("p", "aglm"), lfSv = E("label", "agtest"), lfCb = E("input");
    lfId.type = "text"; lfId.placeholder = "ERP 아이디"; lfId.autocomplete = "username"; lfPw.type = "password"; lfPw.placeholder = "비밀번호"; lfPw.autocomplete = "current-password"; lfGo.type = "submit"; lfCb.type = "checkbox";
    try { lfId.value = localStorage.getItem("agErpId") || ""; lfCb.checked = !!lfId.value; } catch (eI) {}
    lfSv.appendChild(lfCb); lfSv.appendChild(E("span", null, "아이디 기억 · 비밀번호는 저장하지 않습니다"));
    var lfH = E("div", "aglh"); lfH.appendChild(E("span", "cap", "ERP 로그인")); var lfT = E("b", null, "ERP 아이디와 비밀번호를 넣습니다"); lfH.appendChild(lfT); lfH.appendChild(E("span", null, "에이전트가 ERP 로그인 칸에 넣고 LOG IN을 누른 뒤 이어서 실행합니다."));
    var lfR = E("div", "aglr"); lfR.appendChild(lfId); lfR.appendChild(lfPw); lfR.appendChild(lfGo);
    LF.appendChild(lfH); LF.appendChild(lfR); LF.appendChild(lfSv); LF.appendChild(lfMsg);
    // 2026-12-23: 로그인 칸을 위 띠 대신 화면 가운데 창으로 · 에이전트가 로그인 화면을 알아채기 전에도(로그아웃 직후 로그인 단계) 바로 띄움
    var LM = E("div", "aglmod"), lmC = E("div", "aglmc"), lmX = E("button", "otext", "ERP 화면에서 직접 로그인"); lmX.type = "button";
    lmC.appendChild(LF); var lmF = E("div", "aglmf"); lmF.appendChild(lmX); lmC.appendChild(lmF); LM.appendChild(lmC);
    lmX.onclick = function () { S.lgHide = S.lgKey; lgSync(null); };
    function lgSync(j, run, s) {   // 로그인 창 보이기 · 숨기기 (같은 칸을 계속 써서 입력 중에 지워지지 않게)
      var want = !!(j && run && s && s.loginMsg !== "로그인했습니다" && (s.needLogin || (j.i === 0 && s.login === false)));   /* 2026-12-30: 로그인되면 바로 닫음 (ERP가 다 그려질 때까지 떠 있던 것) */
      var key = j ? (j.id || j.t0 || "") : ""; S.lgKey = key;
      if (want && S.lgHide === key) want = false;
      if (S.lgPend && (!j || !run || Date.now() - S.lgPend.at > 120000)) { S.lgPend = null; lfGo.disabled = false; }   // 작업이 끝났거나 2분 지나면 들고 있던 값은 버림
      if (S.lgPend && s && s.needLogin) { var pd = S.lgPend; S.lgPend = null; lgSend(pd.id, pd.pw); }
      if (!want) { if (LM.parentNode) { LM.classList.remove("on"); LM.parentNode.removeChild(LM); } return; }
      if (LM.parentNode !== bx && me && !S.asWho && accNm(lfId.value) !== accNm(me)) lfId.value = me;   // 2026-12-23: 처음 뜰 때 아이디 = 지금 제조1-B 사람 (ERP 아이디는 이름) · 바꿔 넣을 수 있음
      var who = String(lfId.value || "").trim(); lfT.textContent = who ? who + " 계정 비밀번호를 넣습니다" : "ERP 아이디와 비밀번호를 넣습니다";
      if (s.loginMsg && s.loginMsg !== "로그인하는 중입니다") { lfMsg.textContent = s.loginMsg + (/[.다]$/.test(s.loginMsg) ? "" : "."); lfMsg.className = "aglm" + (s.loginMsg === "로그인했습니다" ? " g" : " r"); }
      if (LM.parentNode !== bx) { bx.appendChild(LM); lfMsg.textContent = lfMsg.className === "aglm r" ? lfMsg.textContent : ""; requestAnimationFrame(function () { LM.classList.add("on"); }); setTimeout(function () { try { (lfId.value ? lfPw : lfId).focus(); } catch (eF) {} }, 60); }
    }
    LF.onsubmit = function (e) {
      e.preventDefault(); var id = lfId.value.trim(), pw = lfPw.value; if (!id || !pw) { lfMsg.textContent = "아이디와 비밀번호를 넣어야 합니다."; lfMsg.className = "aglm r"; return; }
      try { if (lfCb.checked) localStorage.setItem("agErpId", id); else localStorage.removeItem("agErpId"); } catch (eS) {}
      if (!(AG.st && AG.st.needLogin)) {   // 2026-12-23: 에이전트가 아직 로그인 화면을 못 알아챘으면 잠깐 들고 있다가 알아채는 순간 바로 보냄 (비밀번호는 이 화면 메모리에만 · 보내면 지움)
        S.lgPend = { id: id, pw: pw, at: Date.now() }; lfPw.value = ""; lfGo.disabled = true; lfMsg.textContent = "ERP 로그인 화면이 열리면 바로 넣습니다."; lfMsg.className = "aglm"; return;
      }
      lgSend(id, pw);
    };
    function lgSend(id, pw) {
      lfGo.disabled = true; lfMsg.textContent = "로그인하는 중입니다."; lfMsg.className = "aglm";
      agFetch("/erplogin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: id, pw: pw }) })
        .then(function (r) { lfPw.value = ""; if (!r.ok) { lfMsg.textContent = (r.error || "보내지 못했습니다") + "."; lfMsg.className = "aglm r"; } setTimeout(function () { lfGo.disabled = false; }, 1500); })
        .catch(function () { lfGo.disabled = false; lfMsg.textContent = "에이전트에 보내지 못했습니다."; lfMsg.className = "aglm r"; });
    }
    function leftDraw(j, test, fin, run) {
      var s = AG.st;
      lgSync(j, run, s);   // 로그인 창 (화면 가운데)
      if (!j) { view.innerHTML = ""; view.className = "agview"; shotImg = null; }
      LP.classList.toggle("agwin", !j);   // 2026-12-28 대기 화면: 왼쪽을 브라우저 창처럼 (주소 줄 + 가운데 시작 화면)   // 작업 화면(직접 조작)은 그대로 두어 입력 중 포커스가 안 풀리게 함
      strip.innerHTML = ""; strip.style.display = "none";
      wurl.textContent = S.job === "ot" ? "uc.ninebell.co.kr · 전자결재 연장근로 신청서(토/일/휴일)" : S.job === "card" ? "erp.ninebell.co.kr/FI/GLDDOC00300 · 결의서입력" : j && j.i >= 5 ? "uc.ninebell.co.kr · 전자결재 연차휴가신청서" : "erp.ninebell.co.kr/HR/PAMAAH00100 · 근태신청";
      function idle(h, p, sm) { view.classList.add("idle"); var w = E("div", "agidle"); w.appendChild(E("h4", null, h)); if (p) w.appendChild(E("p", null, p)); if (sm) w.appendChild(E("small", null, sm)); view.appendChild(w); return w; }
      function pill(t, c) { wst.textContent = t; wst.className = "agws" + (c ? " " + c : ""); }
      if (AG.perm === "prompt" && !AG.ok) {
        pill("연결 전"); var w0 = idle("이 PC의 에이전트와 아직 연결하지 않았습니다", "처음 한 번만 연결하면 다음부터는 열자마자 바로 이어집니다.");
        var cb = E("button", "pcbtn pri agrun", "연결하기"); cb.type = "button"; cb.onclick = function () { lnaDlg(); }; w0.appendChild(cb);
        if (!S.dlg) { S.dlg = 1; setTimeout(lnaDlg, 250); }   // 창을 열면 안내 창을 한 번 먼저 띄움
        return;
      }
      if (AG.perm === "denied" && !AG.ok) {
        pill("크롬에서 막힘", "r"); var w1 = idle("크롬에서 연결을 막아 두었습니다", "권한 창에서 차단을 누르면 에이전트와 연결할 수 없습니다. 아래 순서로 한 번만 바꾸면 됩니다.");
        var ol0 = E("ol", "agsteps"); ["크롬 주소창 왼쪽의 사이트 정보 버튼을 누릅니다", "'이 기기의 다른 앱 및 서비스에 액세스'를 허용으로 바꿉니다", "페이지를 새로고침한 뒤 연차 신청을 다시 엽니다"].forEach(function (t) { ol0.appendChild(E("li", null, t)); }); w1.appendChild(ol0);
        var rc0 = E("button", "pcbtn agrun2", "다시 확인"); rc0.type = "button"; rc0.onclick = function () { agPerm().then(function () { flowDraw(); if (AG.perm !== "denied") poll(); }); }; w1.appendChild(rc0); return;
      }
      if (AG.ok === false) {
        // 이 PC에서 한 번이라도 연결된 적 있으면 '설치한 PC' → 켜기가 먼저 · 없으면 설치가 먼저 · 켜기를 눌렀는데 12초 안에 안 붙으면 설치 안내로 바꿈
        var inst = (function () { try { return localStorage.getItem("agSeen") === "1"; } catch (e) { return false; } })(), since = AG.kick ? Date.now() - AG.kick : 1e9, tried = since < 12000, failed = since >= 12000 && since < 600000;
        pill(tried ? "켜는 중" : failed ? "켜지지 않음" : "꺼짐", tried ? "b" : "r");
        var w2 = idle(tried ? "에이전트를 켜는 중입니다" : failed ? "에이전트가 켜지지 않았습니다" : inst ? "에이전트가 꺼져 있습니다" : "이 PC에 에이전트가 없습니다",
          tried ? "보통 5초 안에 연결됩니다. 크롬이 '1-B ERP 에이전트'를 열지 물으면 '항상 허용'에 체크하고 열기를 누릅니다."
            : failed ? "이 PC에 아직 설치하지 않았거나 예전 버전이 설치되어 있습니다. 설치 파일을 받아 '1-B ERP 에이전트 설치'를 한 번 실행하면 바로 켜집니다."
            : inst ? "에이전트 켜기를 누르면 바로 켜집니다. PC를 켤 때도 자동으로 켜집니다."
            : "처음 쓰는 PC는 설치 파일을 받아 압축을 풀고 '1-B ERP 에이전트 설치'를 한 번 실행합니다. 1~3분 걸리고, 다음부터는 PC를 켤 때 자동으로 켜집니다.");
        var gd2 = E("div", "agperm"); [["설치", "설치 파일 받기 → 압축 풀기 → '1-B ERP 에이전트 설치' 실행"], ["켜기", "PC를 켤 때 자동 · 꺼져 있으면 에이전트 켜기"], ["업데이트", "자동으로 받습니다 · 다시 설치하지 않습니다"]].forEach(function (x) { var r0 = E("div", "agpr"); r0.appendChild(E("span", null, x[0])); r0.appendChild(E("b", null, x[1])); gd2.appendChild(r0); }); w2.appendChild(gd2);
        var bw = E("div", "agbtns"), kb = E("button", "pcbtn agrun" + (inst && !failed ? " pri" : "2"), tried ? "켜는 중" : "에이전트 켜기"); kb.type = "button"; kb.disabled = !!tried;
        kb.onclick = function () { AG.kick = Date.now(); AG.ok = null; try { location.href = "nbagent://start"; } catch (e) {} flowDraw(); setTimeout(poll, 1500); setTimeout(function () { if (!closed && !AG.ok) flowDraw(); }, 12300); };
        var a1 = E("a", "pcbtn " + (inst && !failed ? "agrun2" : "pri agrun"), "설치 파일 받기"); a1.href = AG_EXE; a1.target = "_blank"; a1.rel = "noopener";
        if (inst && !failed) { bw.appendChild(kb); bw.appendChild(a1); } else { bw.appendChild(a1); bw.appendChild(kb); }
        w2.appendChild(bw); return;
      }
      if (!j) {   // 2026-12-19 대기 화면 = 이번 신청 미리보기 (실행하면 이 내용 그대로 채움)
        pill(AG.ok ? (s && s.busy ? "다른 작업 중" : "대기") : "확인 중");
        view.classList.add("idle"); var pv = E("div", "agpv"), isO = S.job === "ot", isC = S.job === "card";
        /* 2026-12-28 시작 화면 (손성민 요청 참고 그림): 브라우저 창 안 가운데 · 실행 표시 · 제목 · 한 줄 설명 · 걸리는 시간 · 실행 */
        pv.appendChild(E("span", "k", "에이전트 실행"));
        pv.appendChild(E("h4", null, isO ? otTitle(O) : isC ? cdTitle() : S.title || agTitle(S.t, S.a, S.b)));
        pv.appendChild(E("p", null, isC ? "ERP 결의서입력에서 카드 결의서를 만들고 승인내역을 조회합니다. 건별 입력 표에서 행마다 확인하면 저장까지 단계별로 진행합니다."
          : isO ? "전자결재 연장근로 신청서(토/일/휴일)를 열고 제목 · 본문 · 수신 및 참조까지 단계별로 채웁니다. 마지막 상신만 직접 누릅니다."
          : "ERP 근태신청부터 결재 양식까지 오른쪽에 넣은 내용 그대로 단계별로 채웁니다. 마지막 상신만 직접 누릅니다."));
        go.disabled = S.job === "ot" ? (!AG.ok || !!(s && s.busy) || !O.rows.length) : S.job === "card" ? (!AG.ok || !!(s && s.busy) || !C.a || !C.b || C.b < C.a) : go.disabled;
        pv.appendChild(E("small", "eta", isC ? "약 " + (cdEst(0) + 20) + "초 소요 · 첫 입력 요청까지 약 " + cdEst(0) + "초" : isO ? "약 20초 소요 · 마지막 상신만 직접 누릅니다" : "약 30초 소요 · 시험은 약 18초이고 저장하지 않습니다"));
        var gw = E("div", "go"); gw.appendChild(go); if (S.job === "leave") gw.appendChild(tst); pv.appendChild(gw);
        if (S.job === "ot" && !O.why) pv.appendChild(E("small", "agwhy", "연장 근무 사유를 넣어야 실행할 수 있습니다"));
        if (AG.ok && s && s.busy) pv.appendChild(E("small", "agwhy", "에이전트가 다른 작업(" + ((s.job && s.job.title) || "결재 목록 받기 · 크롬 미리 켜기") + ")을 마치는 중입니다. 끝나면 실행 버튼이 켜집니다"));   // 2026-12-22 실행이 무반응처럼 보이던 것
        view.appendChild(pv);
        return;
      }
      var notes = (j.result && j.result.notes) || [], cdNeed = j.kind === "card" && run && j.need && j.need.type === "cardgrid";
      var sent = cdSent(j);
      pill(cdNeed ? "입력 차례" : run ? "진행 중" : fin ? (test ? "시험 완료" : j.kind === "card" ? (sent ? "상신 완료" : "저장 완료") : "상신 대기") : TAG[j.state] || j.state, cdNeed ? "w" : run ? "b" : fin ? (notes.length && !test ? "w" : "g") : "r");
      strip.style.display = ""; strip.className = "agstrip " + (run ? "" : fin ? (notes.length && !test ? "w" : "g") : "r");
      var st0 = E("div"), bal = j.result && j.result.balance, info = [];
      if (bal && bal.left != null) info.push("ERP 잔여 연차 " + fnumA(bal.left) + "일"); if (j.result && j.result.days != null) info.push("일수산정 " + fnumA(j.result.days) + "일");
      if (run) { var el0 = Math.max(0, Math.round(Date.now() / 1000 - j.t0)); st0.appendChild(E("em", "aglive", "실시간 · 경과 " + ("0" + Math.floor(el0 / 60)).slice(-2) + ":" + ("0" + el0 % 60).slice(-2))); }
      st0.appendChild(E("b", null, cdNeed ? "건별 입력 차례입니다 · 행마다 예산단위 · 프로젝트 · 적요를 확인하고 [입력 완료]를 누릅니다" : run ? (j.sub || j.steps[j.i]) : fin ? (test ? "시험을 마쳤습니다" : j.kind === "card" ? (sent ? "결의번호 " + sent.no + " 상신을 확인했습니다 · ERP 결재상태 " + (sent.st || "결재중") : j.msg || "결의서를 저장했습니다 · 상신은 직접 합니다") : s && s.remote ? "아래 화면에서 결재 양식을 확인하고 상신을 직접 누릅니다" : "결재 양식 창에서 확인 후 상신을 직접 누릅니다") : (j.msg || "멈췄습니다")));
      if (!run && j.msg && (fin || notes.length)) st0.appendChild(E("span", null, (fin ? j.msg : "") + (info.length ? " · " + info.join(" · ") : "")));
      else if (info.length) st0.appendChild(E("span", null, info.join(" · ")));
      strip.appendChild(st0);
      var acts = E("div", "agact");
      if (run) { var sb = E("button", "pcbtn", "작업 중지"); sb.type = "button"; sb.onclick = function () { agFetch("/stop").then(poll).catch(function () {}); }; acts.appendChild(sb); }
      if (cdNeed) { var vt0 = E("button", "pcbtn", S.cdView === "live" ? "건별 입력으로" : "실시간 화면 보기"); vt0.type = "button"; vt0.onclick = function () { S.cdView = S.cdView === "live" ? "" : "live"; flowDraw(); }; acts.appendChild(vt0); }
      if (!(s && s.remote)) { var wb = E("button", "pcbtn", "에이전트 크롬 창 앞으로"); wb.type = "button"; wb.onclick = function () { agFetch("/window?show=1").catch(function () {}); }; acts.appendChild(wb); }
      if (!run) { var nw = E("button", "pcbtn", "새로 실행"); nw.type = "button"; nw.onclick = function () { AG.live = null; S.tab = 0; flowDraw(); }; acts.appendChild(nw); }
      strip.appendChild(acts);
      if (run && s && s.needLogin) strip.className = "agstrip lg";
      if (notes.length && !test) notes.forEach(function (n) { strip.appendChild(E("p", "agn", n + ".")); });
      if (cdNeed && S.cdView !== "live") { if (CI.parentNode !== view) { view.innerHTML = ""; view.className = "agview cdview"; view.appendChild(CI); } cdInBuild(j); return; }
      if (SV.parentNode !== view) { view.innerHTML = ""; view.className = "agview shot"; view.appendChild(SV); }
      SV.classList.toggle("rc", !!(s && s.remote)); shotImg = SI;
      SO.innerHTML = ""; SO.className = "agov";   // 화면 위 안내: 멈췄을 때 '다시 실행' · 처음 화면이 오기 전 '여는 중'
      var ovK = (j.id || j.started || j.title || "") + "|" + j.state + "|" + (j.msg || "");   // 2026-12-21: '닫고 화면 보기'를 누른 멈춤 안내는 다시 그려도 안 띄움
      if (!run && !fin && S.ovHide !== ovK) { SO.classList.add("on", "bad"); SO.appendChild(E("b", null, j.state === "stopped" ? "작업을 중지했습니다" : "실행이 멈췄습니다")); if (j.msg && j.state !== "stopped") SO.appendChild(E("p", "why", j.msg)); SO.appendChild(E("p", null, "같은 내용으로 새로 실행할 수 있습니다. 화면은 그대로 눌러 볼 수 있습니다.")); var rb0 = E("button", "pcbtn pri", "다시 실행"); rb0.type = "button"; rb0.onclick = function () { AG.live = null; S.tab = 0; flowDraw(); start(false); }; SO.appendChild(rb0);
        if (/법인카드가 없습니다/.test(j.msg || "")) {   // 2026-12-21: 다른 사람(카드 명의자) 계정으로 바로 바꿔 실행
          var who0 = AG.st && AG.st.erpId ? AG.st.erpId : ""; rb0.textContent = "같은 계정으로 다시 실행"; rb0.className = "pcbtn";
          var sw0 = E("button", "pcbtn pri", "다른 ERP 계정으로 로그인해 실행"); sw0.type = "button";
          sw0.onclick = function () { sw0.disabled = true; sw0.textContent = "로그아웃하는 중입니다"; agFetch("/erp_logout").then(function () { setTimeout(function () { AG.live = null; S.tab = 0; S.ovHide = ovK; flowDraw(); start(false); }, 1500); }).catch(function () { sw0.disabled = false; sw0.textContent = "다른 ERP 계정으로 로그인해 실행"; }); };
          SO.insertBefore(sw0, rb0); if (who0) SO.insertBefore(E("p", null, "지금 에이전트에 로그인된 ERP 계정은 " + who0 + "입니다. 카드 명의자 계정으로 바꿔 실행합니다."), sw0);
        }
        var cl0 = E("button", "pcbtn", "닫고 화면 보기"); cl0.type = "button"; cl0.onclick = function () { S.ovHide = ovK; SO.className = "agov"; SO.innerHTML = ""; }; SO.appendChild(cl0); }
      else if (fin && j.kind === "card" && !sent && !test && j.result && j.result.no && j.result.gw && S.ovHide !== "ready|" + j.result.no) {   /* 2026-12-30 손성민 요청: 결재 양식을 다 채웠으면 '상신만 직접 누르면 됩니다' 창 */
        var G0 = j.result.gw, ln0 = (G0.lineNames || []), ok0 = function (b) { return b ? "넣었습니다" : "직접 넣습니다"; };
        SO.classList.add("on", "ok", "rdy"); SO.appendChild(E("b", null, "상신 버튼만 직접 누르면 됩니다"));
        SO.appendChild(E("p", "why", "결의번호 " + j.result.no + " · 결재 양식을 모두 채웠습니다"));
        var dl0 = E("dl", "agrdl");
        [["제목", ok0(G0.title)], ["본문 (사용일자 · 사용인원 · 사용내역)", ok0(G0.body)], ["결재선", G0.line ? [S.asWho || me].concat(ln0).join(" → ") : "직접 넣습니다"], ["합의", G0.line ? (G0.agree || []).join(" · ") : "직접 넣습니다"], ["수신및참조", G0.refs ? "제조본부 · 회계팀 · 제조본부(성남)" : "직접 넣습니다"]].forEach(function (x) {
          dl0.appendChild(E("dt", null, x[0])); var dd = E("dd", /^직접/.test(x[1]) ? "w" : "", x[1]); dl0.appendChild(dd); });
        SO.appendChild(dl0);
        SO.appendChild(E("p", null, "창을 닫고 결재 양식 내용을 한 번 확인한 뒤 오른쪽 위 상신을 누릅니다. 상신하면 이 화면이 상신 완료로 바뀝니다."));
        var ok1 = E("button", "pcbtn pri", "확인하고 결재 양식 보기"); ok1.type = "button"; ok1.onclick = function () { S.ovHide = "ready|" + j.result.no; SO.className = "agov"; SO.innerHTML = ""; }; SO.appendChild(ok1); }
      else if (sent && S.ovHide !== "sent|" + sent.no) { SO.classList.add("on", "ok"); SO.appendChild(E("b", null, "상신 완료")); SO.appendChild(E("p", "why", "결의번호 " + sent.no + " · ERP 결재상태 " + (sent.st || "결재중"))); SO.appendChild(E("p", null, "결재 양식 상신을 ERP에서 확인했습니다. 법인카드 메모도 결재 완료로 바뀝니다."));
        var nw1 = E("button", "pcbtn pri", "새로 실행"); nw1.type = "button"; nw1.onclick = function () { AG.live = null; S.tab = 0; flowDraw(); }; SO.appendChild(nw1);
        var cl1 = E("button", "pcbtn", "닫고 화면 보기"); cl1.type = "button"; cl1.onclick = function () { S.ovHide = "sent|" + sent.no; SO.className = "agov"; SO.innerHTML = ""; }; SO.appendChild(cl1); }
      else if (run && !SI.naturalWidth) { var cold = j && j.i === 0 && !(s && s.browser); SO.classList.add("on"); SO.appendChild(E("b", null, cold ? "전용 크롬을 켜는 중입니다" : "화면을 여는 중입니다")); SO.appendChild(E("p", null, cold ? "에이전트를 새로 켠 뒤 처음 한 번만 20초 정도 걸립니다. 그다음부터는 바로 나옵니다." : "잠시 뒤 이 자리에 ERP 화면이 실시간으로 나옵니다.")); }
      // 실시간 영상 (연결 하나로 계속 받음) · 2026-12-21: 에이전트가 새 버전으로 다시 켜지면 예전 연결이 조용히 끊겨 '화면을 여는 중'에 멈추던 것 → 에이전트 버전이 바뀌거나, 진행 중인데 4초 넘게 첫 화면이 안 오면 다시 붙음
      var liveK = AG.tok + "|" + (s && s.ver || "");
      if (s && s.stream && (SI.dataset.live !== liveK || (run && !SI.naturalWidth && Date.now() - (SI._at || 0) > 4000))) { SI.dataset.live = liveK; SI._at = Date.now(); SI.src = agUrl("/stream.mjpg") + "&t=" + Date.now(); }
      else shot(true);
    }
    function agDlg(o) {   // 이 화면 안에서 띄우는 안내 · 확인 창 (브라우저 기본 확인 창 대신)
      var old0 = q(".agdlg", bx); if (old0) old0.parentNode.removeChild(old0);
      var dw = E("div", "agdlg"), card = E("div", "agdc" + (o.warn ? " w" : "") + (o.cls ? " " + o.cls : ""));
      if (o.cap) card.appendChild(E("span", "cap", o.cap));
      card.appendChild(E("h4", null, o.title)); if (o.text) card.appendChild(E("p", null, o.text));
      if (o.sub) card.appendChild(E("p", "sub", o.sub));
      if (o.body) card.appendChild(o.body);
      if (o.rows) { var gd = E("div", "agperm"); o.rows.forEach(function (x) { var r0 = E("div", "agpr"); r0.appendChild(E("span", null, x[0])); r0.appendChild(E("b", x[2] || "", x[1])); gd.appendChild(r0); }); card.appendChild(gd); }
      var ft0 = E("div", "agdf"), first = null;
      function shut() { D.removeEventListener("keydown", dk, true); dw.classList.remove("on"); setTimeout(function () { if (dw.parentNode) dw.parentNode.removeChild(dw); }, 180); }
      (o.buttons || []).forEach(function (b0) { var b = E("button", "pcbtn" + (b0.pri ? " pri" : "") + (b0.warn ? " warn" : ""), b0.t); b.type = "button"; b.onclick = function () { shut(); if (b0.fn) b0.fn(); }; ft0.appendChild(b); if (b0.pri) first = b; });
      card.appendChild(ft0); dw.appendChild(card); bx.appendChild(dw);
      function dk(e) { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); if (o.must) return; shut(); if (o.onCancel) o.onCancel(); } }
      D.addEventListener("keydown", dk, true);
      dw.onmousedown = function (e) { if (e.target === dw && !o.must) { shut(); if (o.onCancel) o.onCancel(); } };   // must: 꼭 눌러야 하는 창 (바깥 · Esc로 안 닫힘)
      requestAnimationFrame(function () { dw.classList.add("on"); try { (first || ft0.lastChild).focus(); } catch (eF) {} });
    }
    function lnaDlg() {   // 크롬 권한 창 전에 띄우는 우리 안내 창 (크롬 창 자체는 바꿀 수 없어 먼저 설명)
      agDlg({ cap: "처음 한 번만", title: "이 PC의 에이전트와 연결합니다", text: "제조1-B가 이 PC에 켜 둔 에이전트에 일을 맡기려면 크롬의 허용이 한 번 필요합니다. 연결하기를 누르면 크롬 화면 오른쪽 위에 작은 창이 뜹니다.",
        rows: [["크롬 창 문구", "이 기기의 다른 앱 및 서비스에 액세스"], ["누를 버튼", "허용", "acc"], ["허용하는 범위", "이 PC에서 켜 둔 1-B ERP 에이전트와만 연결합니다"], ["다음부터", "다시 묻지 않습니다"]],
        buttons: [{ t: "나중에" }, { t: "연결하기", pri: 1, fn: function () { AG.perm = "asked"; AG.ok = null; flowDraw(); poll(); } }] });
    }
    function agOld() { var a = String(AG.ver || "").split(" ")[0], b = String(AG.latest || "").split(" ")[0]; return !!(AG.ok && a && b && agVcmp(a, b) < 0); }
    function agUpgrade(then) {   // 새 버전으로 바꾸고 다시 붙을 때까지 기다림 (최대 30초) → then()
      var want = String(AG.latest || "").split(" ")[0], t0 = Date.now(), bz = AG.st && AG.st.busy && !AG.st.needLogin;
      // 작업 중이면 먼저 멈추고(작업 중지와 같음) 멈출 때까지 기다린 뒤 바꿈
      var pre = bz ? agFetch("/stop").then(function () { return new Promise(function (ok) { (function w(n) { agStatus().then(function () { if (!(AG.st && AG.st.busy) || n > 20) ok(); else setTimeout(function () { w(n + 1); }, 500); }); })(0); }); }) : Promise.resolve();
      pre.then(function () { return agFetch("/update"); }).then(function (r) {
        if (!r.ok) { toast(r.error || "바꾸지 못했습니다", true); return; }
        toast("새 버전으로 바꾸고 있습니다 · 5초쯤 걸립니다"); AG.ok = null; AG.kick = Date.now(); flowDraw();
        (function wait() {
          if (closed) return;
          if (Date.now() - t0 > 30000) { toast("새 버전으로 바뀌지 않았습니다 · 바탕화면 1-B ERP 에이전트를 한 번 실행합니다", true); return; }
          setTimeout(function () { agStatus().then(function () { draw(); if (AG.ok && agVcmp(String(AG.ver).split(" ")[0], want) >= 0) { doneDlg(then); } else wait(); }); }, 1200);
        })();
      }).catch(function () { toast("에이전트에 연결하지 못했습니다", true); });
    }
    function agRestart() {   // 작업 멈춤 → 에이전트 다시 켜기 (/update는 버전이 같아도 런처를 다시 켬) → 다시 붙을 때까지 기다림
      var t0 = Date.now(), bz = AG.st && AG.st.busy;
      var pre = bz ? agFetch("/stop").then(function () { return new Promise(function (ok) { (function w(n) { agStatus().then(function () { if (!(AG.st && AG.st.busy) || n > 20) ok(); else setTimeout(function () { w(n + 1); }, 500); }); })(0); }); }) : Promise.resolve();
      pre.then(function () { return agFetch("/update"); }).then(function (r) {
        if (!r.ok) { toast(r.error || "새로 켜지 못했습니다", true); return; }
        toast("에이전트를 새로 켜고 있습니다 · 10초쯤 걸립니다"); AG.ok = null; AG.kick = Date.now(); S.ovHide = null; flowDraw();
        (function wait() {
          if (closed) return;
          if (Date.now() - t0 > 40000) { toast("다시 켜지지 않았습니다 · 바탕화면 1-B ERP 에이전트를 한 번 실행합니다", true); return; }
          setTimeout(function () { agStatus().then(function () { if (AG.ok && Date.now() - t0 > 4000) { draw(); toast("에이전트를 새로 켰습니다 · 실행을 다시 누르면 됩니다"); } else wait(); }); }, 1200);
        })();
      }).catch(function () { toast("에이전트에 연결하지 못했습니다", true); });
    }
    function doneDlg(then) {   // 업데이트가 끝나면 (버튼으로 바꿨든 에이전트가 알아서 바꿨든) 최신 버전이 됐다고 한 번 알림
      // 2026-12-23 다시 꾸밈(시안 A): 위 작은 제목 · 구분선 · 표를 빼고 바뀐 점을 문장으로 · 지난번 본 버전 이후 것을 모두 모아 보여 줌
      var v = String(AG.ver || "").split(" ")[0], prev = ""; try { prev = localStorage.getItem("agVerSeen") || ""; localStorage.setItem("agVerSeen", v); } catch (eV) {}
      if (prev && agVcmp(prev, v) >= 0) prev = "";
      var ns = agNotesSince(prev, v), ul = E("ul", "chg"), more = ns.length > 6 ? ns.length - 5 : 0;
      ns.slice(0, more ? 5 : 6).forEach(function (x) { var li = E("li", null, x[0]); li.appendChild(E("em", null, x[1])); ul.appendChild(li); });
      if (more) ul.appendChild(E("li", "more", "그 밖에 " + more + "가지를 더 고쳤습니다."));
      agDlg({ cls: "agq", title: "에이전트를 v" + v + "로 바꿨습니다", sub: (prev ? "지난번 v" + prev + " · " : "") + (then ? "바뀐 점을 확인하면 바로 이어서 실행합니다" : "다시 설치하지 않아도 됩니다"), body: ul,
        buttons: [{ t: then ? "확인하고 실행" : "확인", pri: 1, fn: function () { if (then) then(); } }] });
    }
    function verDlg(run) {   // 새 버전이 있으면 실행 전에 크게 알림
      var a = String(AG.ver || "").split(" ")[0], b = String(AG.latest || "").split(" ")[0];
      // 2026-12-16 '나중에'는 없앰 — 예전 버전으로 쓰지 않게 바로 바꿈 (5초 · 다시 설치 안 함)
      agDlg({ cap: "에이전트 업데이트", title: "새 버전(v" + b + ")으로 바꿉니다", text: run ? "새 버전으로 바꾼 뒤 바로 이어서 실행합니다. 5초쯤 걸립니다." : (AG.st && AG.st.busy && !AG.st.needLogin ? "진행 중인 작업을 멈추고 새 버전으로 바꿉니다. 바꾼 뒤 실행을 다시 누르면 됩니다. 10초쯤 걸립니다." : "지금 쓰는 에이전트가 예전 버전입니다. 새 버전으로 바꿔야 고친 점이 적용됩니다. 5초쯤 걸립니다."),
        rows: [["지금 버전", "v" + a], ["새 버전", "v" + b, "acc"], ["바꾸는 방법", "버튼 한 번 · 다시 설치하지 않습니다"]], must: 1,
        buttons: run ? [{ t: "새 버전으로 바꾸고 실행", pri: 1, fn: function () { agUpgrade(function () { run(true); }); } }]
          : [{ t: "지금 새 버전으로 바꾸기", pri: 1, fn: function () { agUpgrade(); } }] });
    }
    // 실시간 화면 직접 조작 (창 없이 켠 에이전트 브라우저) — 누르기 · 두 번 누르기 · 스크롤 · 글자(한글 포함) · Enter/Backspace/Tab 등
    var SV = E("div", "agsv"), SI = E("img"), SK = E("textarea", "agkb"), SH = E("span", "agsh", "화면을 눌러 직접 조작합니다 · 누른 뒤 바로 글자를 칠 수 있습니다"), rcT = 0, rcQ = [], rcTm = 0;
    SI.alt = "에이전트 작업 화면"; SI.draggable = false; SK.setAttribute("aria-label", "에이전트 화면에 글자 입력"); SK.autocomplete = "off"; SK.spellcheck = false;
    var SO = E("div", "agov");
    SV.appendChild(SI); SV.appendChild(SK); SV.appendChild(SH); SV.appendChild(SO);
    SI.addEventListener("load", function () { if (SO.classList.contains("on") && !SO.classList.contains("bad")) SO.className = "agov"; });
    function rcPos(e) {   // 이미지가 칸 안에서 비율 맞춰 줄어든 경우까지 계산
      var r = SI.getBoundingClientRect(), nw = SI.naturalWidth || 1, nh = SI.naturalHeight || 1, k = Math.min(r.width / nw, r.height / nh), w = nw * k, h = nh * k, ox = r.left + (r.width - w) / 2, oy = r.top;
      var x = (e.clientX - ox) / w, y = (e.clientY - oy) / h; return x < 0 || y < 0 || x > 1 || y > 1 ? null : { x: Math.round(x * 10000) / 10000, y: Math.round(y * 10000) / 10000 };
    }
    function rcSend(ev0) { if (!(AG.st && AG.st.remote)) return; if (SO.classList.contains("on") && SO.classList.contains("bad")) return;   /* 멈춤 안내가 떠 있으면 키 · 글자도 뒤 화면에 안 보냄 */ rcQ.push(ev0); rcT = Date.now(); clearTimeout(rcTm); rcTm = setTimeout(rcFlush, ev0.t === "text" ? 60 : 10); }
    function rcFlush() { if (!rcQ.length) return; var b = rcQ; rcQ = []; agFetch("/input", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evs: b }) }).then(function () { shot(true); clearTimeout(polT); polT = setTimeout(poll, 300); }).catch(function () {}); }   // 실시간 영상이면 화면은 저절로 바뀜
    SI.onmousedown = function (e) { if (!(AG.st && AG.st.remote)) return; e.preventDefault(); var p0 = rcPos(e); if (p0) rcSend({ t: "click", x: p0.x, y: p0.y, dbl: e.detail === 2 }); setTimeout(function () { try { SK.focus({ preventScroll: true }); } catch (eF) {} }, 0); };
    // 2026-12-16 스크롤: 휠을 굴린 양을 모아 한 번에 하나씩만 보냄 (보내는 동안 굴린 양은 다음에 합쳐서) → 요청이 밀려 늦게 따라오던 버벅임 없앰
    var whDy = 0, whP = null, whBusy = false;
    function whSend() {
      if (whBusy || !whDy) return; var dy = Math.max(-1600, Math.min(1600, whDy)); whDy -= dy; whBusy = true;
      agFetch("/input", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ evs: [{ t: "wheel", x: whP.x, y: whP.y, dy: dy }], fast: 1 }) })
        .catch(function () {}).then(function () { whBusy = false; if (whDy) whSend(); });
    }
    SV.addEventListener("wheel", function (e) { if (!(AG.st && AG.st.remote)) return; if (SO.classList.contains("on") && SO.contains(e.target)) return;   /* 2026-12-28: 멈춤 · 완료 안내가 떠 있을 때 휠이 뒤 ERP 화면을 굴리던 것 */ e.preventDefault(); whP = rcPos(e) || whP || { x: .5, y: .5 }; whDy += Math.round(e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY); whSend(); }, { passive: false });
    var rcComp = false;
    SK.addEventListener("compositionstart", function () { rcComp = true; });
    SK.addEventListener("compositionend", function (e) { rcComp = false; if (e.data) rcSend({ t: "text", v: e.data }); SK.value = ""; });
    SK.addEventListener("input", function (e) { if (rcComp || e.isComposing) return; if (SK.value) rcSend({ t: "text", v: SK.value }); SK.value = ""; });
    SK.addEventListener("keydown", function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (/^(Enter|Backspace|Tab|Delete|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); rcSend({ t: "key", k: e.key }); }
    });
    SI.onload = function () { if (SI.dataset.live && !SI.naturalWidth) SI.dataset.live = ""; };   // 영상이 끝나 버린 경우 다음 그리기에서 다시 붙음
    SI.onerror = function () { if (SI.dataset.live) { SI.dataset.live = ""; setTimeout(function () { if (!closed && AG.st && AG.st.stream) flowDraw(); }, 1000); } };   // 영상이 끊기면 1초 뒤 다시 붙음
    function shot(force) {   // 에이전트 화면 캡처 (예전 에이전트용 · 실시간 영상이 있으면 안 씀)
      if (!shotImg || !AG.ok || (AG.st && AG.st.stream)) return;
      var s = AG.st; if (!force && !(s && (s.busy || s.remote))) return;
      if (s && s.shotAt && s.shotAt === shotT && !force) return;
      shotT = s ? s.shotAt : 0;
      var im = new Image(); im.onload = function () { if (shotImg) shotImg.src = im.src; }; im.src = agUrl("/screen.jpg") + "&t=" + Date.now();
    }
    // ── 내역 (2026-12-19) ── 연차 신청 · 연장근로: 제조1-B팀이 전자결재에 올린 실제 문서 (서버가 평일 15분마다 수신참조문서에서 읽어 둠 · B팀만)
    //    법인카드: 예전처럼 이 PC에서 실행한 기록
    var GW = { v: "", rows: [], at: "", t: 0, busy: false, err: "", key: "" };
    try { var gc0 = JSON.parse(localStorage.getItem("gwhrC") || "null"); if (gc0 && gc0.rows) { GW.v = gc0.v || ""; GW.rows = gc0.rows; GW.at = gc0.at || ""; } } catch (eGc) {}   // 2026-12-19 지난번 받은 기록을 바로 보여 주고, 바뀐 게 있을 때만 새로 받음
    setTimeout(function () { gwLoad(false); }, 0);   // 창을 열 때 미리 받아 둠 (내역을 누르기 전에)
    if (!S.gw) S.gw = { per: "m", who: "", st: "", q: "" };
    function gwLoad(force) {
      if (GW.busy || (!force && Date.now() - GW.t < 60000)) return;
      GW.busy = true;
      call("getGwHr", [GW.v]).then(function (r) {
        GW.busy = false; GW.t = Date.now(); GW.err = "";
        if (r && !r.same) { GW.rows = r.rows || []; GW.v = r.v || ""; GW.at = r.at || ""; GW.key = ""; try { localStorage.setItem("gwhrC", JSON.stringify({ v: GW.v, rows: GW.rows, at: GW.at })); } catch (eGs) {} }
        if (S.mode === 1) histDraw();
      }, function (e) { GW.busy = false; GW.t = Date.now(); GW.err = String((e && e.message) || e || "불러오지 못했습니다"); GW.key = ""; if (S.mode === 1) histDraw(); });
    }
    var GW_WD = ["일", "월", "화", "수", "목", "금", "토"];
    function gwMD(d) { if (!/^\d{4}-\d\d-\d\d/.test(d || "")) return "-"; var x = new Date(d.slice(0, 10) + "T00:00:00"); return (x.getMonth() + 1) + "/" + x.getDate() + "(" + GW_WD[x.getDay()] + ")"; }
    function gwTD(t) {   // 본문을 아직 못 읽은 문서: 제목에서 날짜 (2026.12.19 · 2026년 12월 20일 · 26년12월19일 · 261221)
      t = String(t || ""); var m = /(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/.exec(t), y, mo, d;
      if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else if ((m = /(?:^|\D)(\d\d)\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})/.exec(t))) { y = 2000 + +m[1]; mo = +m[2]; d = +m[3]; } else if ((m = /(?:^|\D)(2\d)(\d\d)(\d\d)(?!\d)/.exec(t)) && +m[2] >= 1 && +m[2] <= 12) { y = 2000 + +m[1]; mo = +m[2]; d = +m[3]; } else return "";
      return y + "-" + ("0" + mo).slice(-2) + "-" + ("0" + d).slice(-2);
    }
    function gwDay(o) { var b = o.body || {}; if (o.kind === "ot") return b.d || gwTD(o.title); var l = (b.leave || [])[0]; return (l && l.s) || gwTD(o.title); }
    function gwStC(o) { var t = o.st || ""; return /종결/.test(t) ? "g" : /반려|회수|취소/.test(t) ? "r" : "b"; }
    function gwTurn(o) { if (/종결|반려|회수|취소/.test(o.st || "")) return ""; var L = ((o.body || {}).line || []).filter(function (x, i) { return i > 0; }); for (var i = 0; i < L.length; i++) if (!L[i].d) return L[i].r + " " + L[i].n + " 차례"; return ""; }
    function gwDays(o) { return ((o.body || {}).leave || []).reduce(function (a0, l) { var n = parseFloat(String(l.days || "").replace(/[^0-9.]/g, "")); return a0 + (isNaN(n) ? 0 : n); }, 0); }
    function gwType(o) { var l = ((o.body || {}).leave || [])[0]; if (!l) { var m = /(공가|반반차|반차|연차|경조|병가|대체)/.exec(o.title || ""); return m ? m[1] : "휴가"; } var t = l.type || "휴가"; if (/반차/.test(t) && l.ps && l.ps !== "전일" && t.indexOf(l.ps) < 0 && !/오전|오후/.test(t)) t = l.ps + " " + t; return t.replace(/(오전|오후)\s*(반차)/, "$1 $2"); }
    function gwPeriod(o) { var l = ((o.body || {}).leave || [])[0]; if (!l || !l.s) return gwMD(gwDay(o)); var a0 = gwMD(l.s), tp = /(오전|오후)/.exec(l.type || ""), part = tp ? " " + tp[1] : l.ps && l.ps !== "전일" ? " " + l.ps : ""; return l.e && l.e !== l.s ? a0 + " ~ " + gwMD(l.e) : a0 + part; }
    function gwOtTime(o) { var b = o.body || {}; return b.s ? b.s + " ~ " + b.e + (b.h ? " · " + b.h + "시간" : "") : "-"; }
    function gwWho(o) { return String(o.who || "").replace(/\s+(총괄팀장|팀장|프로|책임|선임|사원|님)$/, "").trim(); }
    function gwTeam() { var L = (window.H && H.meta && H.meta.names) || []; var o0 = []; L.forEach(function (n) { n = String(n || "").replace(/\s+(총괄팀장|팀장|프로|책임|선임|사원|님)$/, "").trim(); if (n && n !== "총괄팀장" && o0.indexOf(n) < 0) o0.push(n); }); return o0; }   // 2026-12-19 '고현우 팀장'처럼 직책이 붙어 와도 이름만   // 팀 명단 (나간 사람 · 다른 팀 빼기)
    function gwIn(o) { var T = gwTeam(); return !T.length || T.indexOf(gwWho(o)) >= 0; }
    function gwCat(o) { var t = (((o.body || {}).leave || [])[0] || {}).type || gwType(o); return /반반차/.test(t) ? "반반차" : /반차/.test(t) ? "반차" : /공가/.test(t) ? "공가" : /연차/.test(t) ? "연차" : t || "기타"; }   // 요약용 종류 (오전 · 오후 반차는 반차로)
    function gwFiltered(kind) {
      var F = S.gw, t = todayY(), ym = t.slice(0, 7), y = t.slice(0, 4), pm = (function () { var d0 = new Date(t + "T00:00:00"); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); return d0.getFullYear() + "-" + ("0" + (d0.getMonth() + 1)).slice(-2); })();
      var q0 = (F.q || "").replace(/\s+/g, "").toLowerCase();
      return GW.rows.filter(function (o) {
        if (o.kind !== kind || !gwIn(o)) return false;
        var d0 = gwDay(o) || String(o.rep || "").slice(0, 10);
        if (F.per === "m" && d0.slice(0, 7) !== ym) return false;
        if (F.per === "p" && d0.slice(0, 7) !== pm) return false;
        if (F.per === "y" && d0.slice(0, 4) !== y) return false;
        if (F.st === "ing" && gwStC(o) !== "b") return false;
        if (F.st === "done" && gwStC(o) !== "g") return false;
        if (F.st === "rej" && gwStC(o) !== "r") return false;
        if (q0) { var hay = [gwWho(o), o.title, gwType(o)].concat(((o.body || {}).leave || []).map(function (l) { return l.why; }), (o.body || {}).works || []).join(" ").replace(/\s+/g, "").toLowerCase(); if (hay.indexOf(q0) < 0) return false; }
        return true;
      }).sort(function (a0, b0) { return (gwDay(b0) || b0.rep || "").localeCompare(gwDay(a0) || a0.rep || "") || String(b0.rep || "").localeCompare(String(a0.rep || "")); });
    }
    function gwDetail(o) {
      var b = o.body || {}, rows = [["이름", gwWho(o) || "-"], ["상신일", String(o.rep || "").slice(0, 16) || "-"]];
      if (o.kind === "leave") (b.leave || []).forEach(function (l, i) { rows.push([(b.leave.length > 1 ? (i + 1) + ". " : "") + (l.type || "휴가"), (l.period || "-") + (l.days ? " · " + l.days : "")]); if (l.why) rows.push(["사유", l.why]); });
      else { rows.push(["근무일", gwMD(b.d)]); rows.push(["근무 시간", gwOtTime(o)]); (b.works || []).forEach(function (w, i) { rows.push([i ? "" : "업무내용", w]); }); if (b.week && b.week.length) rows.push(["그 주 근로시간", ["월", "화", "수", "목", "금", "토", "일"].map(function (d0, i) { return d0 + " " + (b.week[i] || "-"); }).join(" · ")]); }
      rows.push(["결재", (o.st || "-") + (gwTurn(o) ? " · " + gwTurn(o) : "") + (o.end ? " · " + String(o.end).slice(5, 16).replace("-", "/") : "")]);
      (b.line || []).forEach(function (x) { rows.push([x.r, (x.n || "-") + (x.d ? " · " + x.d.slice(5).replace("-", "/") : (/종결|반려/.test(o.st || "") ? "" : " · 결재 전"))]); });
      agDlg({ cap: o.kind === "leave" ? "연차 신청 · 전자결재" : "연장근로 · 전자결재", title: o.title || "-", rows: rows, buttons: [{ t: "닫기", pri: 1 }] });
    }
    function gwDraw() {
      var kind = S.job === "ot" ? "ot" : "leave", F = S.gw;
      var key = [kind, GW.v, GW.err, F.per, F.who, F.st, F.q, GW.rows.length ? 1 : 0, GW.busy && !GW.rows.length ? 1 : 0].join("|");
      if (key === GW.key && q(".gwh", hist)) return; GW.key = key;
      var keepQ = D.activeElement && D.activeElement.classList && D.activeElement.classList.contains("gwq"), st0 = hist.scrollTop;
      hist.innerHTML = ""; var wrap = E("div", "gwh"); hist.appendChild(wrap);
      var hd = E("div", "gwhd"), ht = E("div");
      ht.appendChild(E("h4", null, (kind === "leave" ? "연차 신청" : "연장근로") + " 기록 · 제조1-B팀"));
      ht.appendChild(E("p", null, "팀원들이 전자결재에 올린 " + (kind === "leave" ? "연차휴가신청서" : "연장근로 신청서") + "입니다 · " + (GW.at ? "전자결재에서 " + GW.at.slice(5).replace("-", "/") + "에 가져왔습니다" : "전자결재에서 가져오는 중입니다")));
      hd.appendChild(ht);
      var seg = E("div", "gwseg"); [["m", "이번 달"], ["p", "지난달"], ["y", "올해"]].forEach(function (x) { var b0 = E("button", F.per === x[0] ? "on" : "", x[1]); b0.type = "button"; b0.onclick = function () { F.per = x[0]; histDraw(); }; seg.appendChild(b0); });
      var hr0 = E("div", "gwhr"); hr0.appendChild(seg); hd.appendChild(hr0); wrap.appendChild(hd);
      if (GW.err && !GW.rows.length) { wrap.appendChild(E("p", "otnote", "기록을 불러오지 못했습니다 · " + GW.err)); return; }
      if (!GW.rows.length) { wrap.appendChild(E("p", "otnote", GW.busy ? "불러오는 중입니다." : "아직 받은 기록이 없습니다.")); return; }
      var all = gwFiltered(kind), L = F.who ? all.filter(function (o) { return gwWho(o) === F.who; }) : all;
      // 사람 (건수) · 상태 · 검색
      var fl = E("div", "gwfl"), who = {}; gwTeam().forEach(function (n) { who[n] = 0; }); all.forEach(function (o) { var w0 = gwWho(o); who[w0] = (who[w0] || 0) + 1; });
      var nb = E("button", F.who ? "" : "on"); nb.type = "button"; nb.appendChild(D.createTextNode("전체 ")); nb.appendChild(E("small", null, String(all.length))); nb.onclick = function () { F.who = ""; histDraw(); }; fl.appendChild(nb);
      var TT = gwTeam(), ord = function (n) { var i = TT.indexOf(n); return i < 0 ? 999 : i; }; Object.keys(who).sort(function (a0, b0) { return ord(a0) - ord(b0) || a0.localeCompare(b0, "ko"); }).forEach(function (n) { var b0 = E("button", (F.who === n ? "on" : "") + (who[n] ? "" : " z")); b0.type = "button"; b0.appendChild(D.createTextNode(n + " ")); b0.appendChild(E("small", null, String(who[n]))); b0.onclick = function () { F.who = F.who === n ? "" : n; histDraw(); }; fl.appendChild(b0); });
      var sp = E("span", "gwsp"); fl.appendChild(sp);
      var ss = E("select", "otin gwst"); [["", "결재 전체"], ["ing", "진행 중"], ["done", "종결"], ["rej", "반려"]].forEach(function (x) { var op = E("option", null, x[1]); op.value = x[0]; ss.appendChild(op); }); ss.value = F.st; ss.onchange = function () { F.st = ss.value; histDraw(); }; fl.appendChild(ss);
      var qi = E("input", "otin gwq"); qi.type = "search"; qi.placeholder = kind === "leave" ? "이름 · 종류 · 사유 검색" : "이름 · 업무내용 검색"; qi.value = F.q; qi.oninput = function () { F.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(histDraw, 200); }; fl.appendChild(qi);
      wrap.appendChild(fl);
      // 요약 한 줄
      var sm = E("div", "gwsm"), ing = L.filter(function (o) { return gwStC(o) === "b"; }).length, rj = L.filter(function (o) { return gwStC(o) === "r"; }).length, ok = L.filter(function (o) { return gwStC(o) !== "r"; });
      function cell(l, v, u, cls) { var c = E("div", cls || ""); c.appendChild(E("span", null, l)); var b0 = E("b", null, v); if (u) b0.appendChild(E("small", null, u)); c.appendChild(b0); sm.appendChild(c); }
      if (F.who) { gwMe(sm, kind, F.who, L, cell); wrap.appendChild(sm); }
      else { cell("문서", String(L.length), "건");
      if (kind === "leave") {
        var ty = {}; ok.forEach(function (o) { var t0 = gwCat(o); ty[t0] = (ty[t0] || 0) + gwDays(o); });
        cell("쓴 날", String(Math.round(ok.reduce(function (a0, o) { return a0 + gwDays(o); }, 0) * 100) / 100), "일");
        Object.keys(ty).sort(function (a0, b0) { return ty[b0] - ty[a0]; }).slice(0, 3).forEach(function (k) { cell(k, String(Math.round(ty[k] * 100) / 100), "일"); });
      } else {
        var hs = ok.reduce(function (a0, o) { return a0 + (+(o.body || {}).h || 0); }, 0), np = {}; ok.forEach(function (o) { np[gwWho(o)] = 1; });
        cell("연장 근무", String(hs), "시간"); cell("사람", String(Object.keys(np).length), "명"); cell("1인 평균", String(Object.keys(np).length ? Math.round(hs / Object.keys(np).length * 10) / 10 : 0), "시간");
      }
      cell("결재 진행 중", String(ing), "건", ing ? "b" : ""); if (rj) cell("반려", String(rj), "건", "r");
      wrap.appendChild(sm); }
      // 표
      if (!L.length) { wrap.appendChild(E("p", "otnote", "조건에 맞는 문서가 없습니다.")); }
      else {
        var tb = E("div", "gwt " + kind), hr = E("div", "h");
        (kind === "leave" ? ["휴가일", "이름", "종류", "일수", "사유", "상신일", "결재"] : ["근무일", "이름", "근무 시간", "업무내용", "상신일", "결재"]).forEach(function (t0) { hr.appendChild(E("span", null, t0)); });
        tb.appendChild(hr);
        L.forEach(function (o) {
          var r0 = E("button", "r"); r0.type = "button"; var b = o.body || {};
          if (kind === "leave") {
            var l0 = (b.leave || [])[0] || {};
            var e1 = l0.e || l0.s || gwDay(o), isUp = e1 && e1 >= todayY() && gwStC(o) !== "r", dB = E("b", "d", gwPeriod(o) + ((b.leave || []).length > 1 ? " 외 " + (b.leave.length - 1) : ""));
            if (isUp) { r0.classList.add("up"); dB.appendChild(E("em", "gwpl", (l0.s || gwDay(o)) <= todayY() ? "오늘" : "예정")); }
            r0.appendChild(dB);
            r0.appendChild(E("span", "n", gwWho(o) || "-")); r0.appendChild(E("span", "ty", gwType(o)));
            r0.appendChild(E("span", "nu", l0.days || (b.leave ? "-" : "")));
            r0.appendChild(E("span", "w", l0.why || (b.leave ? "-" : "본문을 읽는 중입니다")));
          } else {
            r0.appendChild(E("b", "d", gwMD(gwDay(o))));
            r0.appendChild(E("span", "n", gwWho(o) || "-")); r0.appendChild(E("span", "tm", gwOtTime(o)));
            r0.appendChild(E("span", "w", (b.works || []).join(" · ") || (o.body ? "-" : "본문을 읽는 중입니다")));
          }
          r0.appendChild(E("span", "rp", String(o.rep || "").slice(5, 10).replace("-", "/")));
          var sc = E("span", "gws"); sc.appendChild(E("em", gwStC(o), o.st || "-")); var tn = gwTurn(o); if (tn) sc.appendChild(E("small", null, tn)); r0.appendChild(sc);
          r0.onclick = function () { gwDetail(o); };
          tb.appendChild(r0);
        });
        wrap.appendChild(tb);
      }
      pcList(wrap, true);
      if (keepQ) { var qq = q(".gwq", hist); if (qq) { qq.focus(); try { qq.setSelectionRange(qq.value.length, qq.value.length); } catch (eS) {} } }
      hist.scrollTop = st0;
    }
    function gwMe(sm, kind, n, L, cell) {   // 사람을 고르면 위 요약 줄이 그 사람 분석으로 (2026-12-19 · 사람별 표 대신)
      var D0 = L.filter(function (o) { return gwStC(o) !== "r"; }), ing = L.filter(function (o) { return gwStC(o) === "b"; }).length, f1 = function (v) { return String(Math.round((+v || 0) * 100) / 100); };
      if (kind === "leave") {
        var lt = null; GW.rows.forEach(function (o) { if (o.kind !== "leave" || gwWho(o) !== n || !(o.body && o.body.bal) || gwStC(o) === "r") return; if (!lt || String(o.rep) > String(lt.rep)) lt = o; });
        var bl = lt ? lt.body.bal : null;
        cell("총 연차", bl ? f1(bl.tot) : "-", bl ? "일" : "");
        cell("쓴 연차", bl ? f1(bl.used) : "-", bl ? "일" : "");
        cell("남은 연차", bl ? f1(bl.left) : "-", bl ? "일" : "", bl && bl.left != null && bl.left <= 1 ? "r" : "");
        var pct = bl && bl.tot ? Math.max(0, Math.min(100, (bl.used || 0) / bl.tot * 100)) : 0, c0 = E("div", "gwu"); c0.appendChild(E("span", null, "사용률"));
        var bb = E("b", null, bl && bl.tot ? String(Math.round(pct)) : "-"); if (bl && bl.tot) bb.appendChild(E("small", null, "%")); c0.appendChild(bb);
        var br = E("i", "gwbar1"), bi = E("i"); bi.style.width = pct.toFixed(1) + "%"; br.appendChild(bi); c0.appendChild(br); sm.appendChild(c0);
        var td0 = todayY(), up = GW.rows.filter(function (o) { if (o.kind !== "leave" || gwWho(o) !== n || gwStC(o) === "r") return false; var l = ((o.body || {}).leave || [])[0], e0 = l ? (l.e || l.s) : gwDay(o); return e0 && e0 >= td0; }).sort(function (a0, b0) { return (gwDay(a0) || "").localeCompare(gwDay(b0) || ""); });   // 연차 예정: 오늘 이후 휴가 (기간 선택과 상관없이 · 반려 제외)
        var cu = E("div", "gwup" + (up.length ? " on" : "")); cu.appendChild(E("span", null, "연차 예정"));
        var ub = E("b", null, up.length ? f1(up.reduce(function (a0, o) { return a0 + gwDays(o); }, 0)) : "없음"); if (up.length) ub.appendChild(E("small", null, "일 · " + up.length + "건")); cu.appendChild(ub);
        if (up.length) { var u0 = ((up[0].body || {}).leave || [])[0] || {}, nb2 = E("button", null, ((u0.s || gwDay(up[0])) <= td0 ? "오늘 " : "다음 ") + gwPeriod(up[0]) + " " + gwType(up[0])); nb2.type = "button"; nb2.title = "이 신청서를 엽니다"; nb2.onclick = function () { gwDetail(up[0]); }; cu.appendChild(nb2); }
        sm.appendChild(cu);
        cell("결재 진행 중", String(ing), "건", ing ? "b" : "");
        var nt = E("div", "gwbs"); nt.appendChild(E("span", null, "연차 현황 기준"));
        var lb = E("button", null, lt ? String(lt.rep).slice(5, 10).replace("-", "/") + " 신청서" : "신청서 없음"); lb.type = "button"; lb.disabled = !lt; if (lt) { lb.title = "이 신청서를 엽니다"; lb.onclick = function () { gwDetail(lt); }; } nt.appendChild(lb); sm.appendChild(nt);
      } else {
        var hh = D0.reduce(function (a0, o) { return a0 + (+(o.body || {}).h || 0); }, 0), last = D0.map(gwDay).filter(Boolean).sort().pop();
        cell("연장 근무", String(hh), "시간"); cell("건수", String(D0.length), "건"); cell("1건 평균", D0.length ? String(Math.round(hh / D0.length * 10) / 10) : "-", D0.length ? "시간" : "");
        cell("마지막 근무일", last ? gwMD(last) : "-", ""); cell("결재 진행 중", String(ing), "건", ing ? "b" : "");
      }
    }
    function F0() { return S.gw; }
    function pcList(box, small) {   // 이 PC에서 실행한 기록
      box.appendChild(E(small ? "h5" : "h4", small ? "gwpc" : null, "실행 내역 · 이 PC"));
      if (!AG.log.length) { box.appendChild(E("p", "otnote", "아직 실행한 기록이 없습니다.")); return; }
      var tb = E("div", "aghl"); var hr = E("div", "h"); ["실행", "신청 제목", "결과", "내용"].forEach(function (t) { hr.appendChild(E("span", null, t)); }); tb.appendChild(hr);
      AG.log.slice(0, small ? 8 : 20).forEach(function (x) {
        var r = E("button", "r"); r.type = "button"; var d = new Date(x.at);
        r.appendChild(E("span", null, (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)));
        r.appendChild(E("b", null, x.title));
        r.appendChild(E("em", x.state === "done" ? "g" : x.state === "running" ? "b" : "r", x.state === "done" ? (/^\[시험\]/.test(x.title) ? "시험 완료" : "상신 대기") : x.state === "running" ? "진행 중" : TAG[x.state] || "멈춤"));
        r.appendChild(E("small", null, x.msg || ""));
        r.onclick = function () { if (AG.st && AG.st.job && AG.st.job.id === x.id) { AG.live = x.id; S.mode = 0; S.tab = 1; layout(); flowDraw(); } else toast("지난 실행입니다 · 에이전트 화면은 마지막 실행만 다시 봅니다", false); };
        tb.appendChild(r);
      });
      box.appendChild(tb);
    }
    function histDraw() {   // 내역: 연차 신청 · 연장근로는 팀 전자결재 기록 · 법인카드는 이 PC 실행 기록
      if (S.job === "leave" || S.job === "ot") { gwLoad(false); gwDraw(); return; }
      GW.key = ""; hist.innerHTML = ""; pcList(hist, false);
    }
    function poll() {
      clearTimeout(polT); if (closed) return;
      if ((AG.perm === "prompt" || AG.perm === "denied") && !AG.ok) { flowDraw(); return; }   // 허용 전엔 요청 안 보냄 (크롬 권한 창이 갑자기 뜨지 않게)
      agStatus().then(function () { return AG.ok ? null : agPerm(); }).then(function () {
        if (closed) return;
        draw(); if (S.mode === 1) histDraw(); ckmSent();
        if (AG.perm === "denied" && !AG.ok) return;
        var busy = AG.st && AG.st.busy, live = Date.now() - rcT < 5000; shot(false);
        polT = setTimeout(poll, live ? 300 : busy ? 900 : AG.ok ? (shotImg ? 1500 : 3000) : AG.kick && Date.now() - AG.kick < 12000 ? 1000 : 5000);
      });
    }
    upb.onclick = function () { verDlg(); };
    da.onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(da.value)) { S.a = da.value; if (S.b < S.a) S.b = S.a; draw(); } };
    db.onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(db.value)) { S.b = db.value < S.a ? S.a : db.value; draw(); } };
    win.oninput = function () { S.why = win.value.trim(); var aw = D.querySelector("#pcotm .agpv .why"); if (aw) aw.textContent = S.why || "개인사유"; };
    tin.oninput = function () { S.title = tin.value; S.tEdit = !!tin.value.trim(); if (!S.tEdit) S.title = agTitle(S.t, S.a, S.b); flowDraw(); };
    go.onclick = function () { start(false); };
    // 2026-12-23 손성민 PC에서 김규태 프로로 제조1-B에 들어가 법인카드를 돌렸는데 에이전트 ERP는 손성민으로 로그인돼 있어 결의자 · 결의부서가 손성민으로 들어감
    //  → 실행 전에 에이전트에 로그인된 ERP 계정(erpId)과 지금 제조1-B 사람을 비교해, 다르면 바꿔 로그인할지 · 그대로 할지 고르게 함
    function accNm(x) { return String(x || "").replace(/\s+/g, "").replace(/(프로|팀장|님)$/, ""); }
    function accDlg() {
      var st = AG.st || {}, who = String(st.erpId || "").trim();
      if (!me || !who || !st.login || accNm(who) === accNm(me)) { S.asWho = ""; return false; }
      var job = S.job === "card" ? "법인카드 지출결의서" : S.job === "ot" ? "연장근로 신청서" : "휴가신청서";
      agDlg({ cap: "ERP 계정 확인", warn: 1, title: "이 PC 에이전트의 ERP 계정이 " + me + " 프로가 아닙니다",
        text: "지금 제조1-B에는 " + me + " 프로로 들어와 있는데, 이 PC 에이전트의 ERP는 " + who + " 계정으로 로그인돼 있습니다. 이대로 실행하면 " + job + "의 결의자 · 부서 · 결재선이 " + who + " 계정 기준으로 들어갑니다.",
        rows: [["제조1-B 사용자", me], ["에이전트 ERP", who, "warn"], ["그대로 실행하면", who + " 계정으로 만듭니다"], ["로그인하면", "로그아웃한 뒤 이 화면에서 " + me + " 계정으로 로그인하고 이어서 실행합니다", "acc"]],
        buttons: [{ t: "취소" }, { t: "그대로 실행", fn: function () { S.accOk = 1; S.asWho = who; start(true); S.accOk = 0; } },
          { t: me + "로 로그인", pri: 1, fn: function () {
            go.disabled = true; toast("ERP에서 로그아웃하는 중입니다");
            agFetch("/erp_logout").then(function () {
              try { lfId.value = me; lfPw.value = ""; } catch (eL) {}
              if (AG.st) { AG.st.erpId = ""; AG.st.login = false; }
              setTimeout(function () { go.disabled = false; S.accOk = 1; S.asWho = ""; start(true); S.accOk = 0; }, 1500);
            }).catch(function () { go.disabled = false; toast("에이전트에 연결하지 못했습니다", true); });
          } }] });
      return true;
    }
    function start(skipVer) {
      var title = (S.title || agTitle(S.t, S.a, S.b)).trim();
      if (!skipVer && agOld()) { verDlg(start); return; }   // 새 버전이 있으면 먼저 바꾸라고 안내
      if (!S.accOk && accDlg()) return;   // 2026-12-23: 에이전트 ERP 계정이 제조1-B 로그인한 사람과 다르면 먼저 확인
      if (S.job === "ot") { otStart(); return; }
      if (S.job === "card") { cdStart(); return; }
      if (!S.test && !S.ok1) {   // 실제 신청 확인 (브라우저 기본 확인 창 대신 이 화면 안의 창)
        agDlg({ cap: "실제 신청", title: title, text: "ERP에 휴가신청서를 실제로 만들고 결재상신까지 누릅니다. 결재 양식의 마지막 상신은 직접 누릅니다.",
          rows: [["휴가", S.t + " · " + (S.a === S.b ? agDot(S.a) : agDot(S.a) + " ~ " + agDot(S.b))], ["사유", S.why || "개인사유"], ["결재선", line.map(pnm).join(" → ")], ["마지막 상신", "직접 누릅니다", "acc"]],
          buttons: [{ t: "취소" }, { t: "진행", pri: 1, fn: function () { S.ok1 = 1; start(true); } }] });
        return;
      }
      S.ok1 = 0;
      go.disabled = true;
      agFetch("/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: S.t, from: S.a, to: S.b, reason: S.why || "개인사유", title: title, lead: lead, test: S.test }) })
        .then(function (r) { if (!r.ok) { toast(r.error || "시작하지 못했습니다", true); go.disabled = false; return; } AG.livePrev = (AG.st && AG.st.job && AG.st.job.id) || ""; AG.live = null; S.tab = 1; setTimeout(function () { agStatus().then(function (s) { if (s && s.job && s.job.id !== AG.livePrev) { AG.live = s.job.id; AG.livePrev = null; } draw(); poll(); }); }, 400); toast(S.test ? "시험을 시작했습니다" : "에이전트가 신청을 시작했습니다"); })
        .catch(function () { toast("에이전트에 연결하지 못했습니다", true); go.disabled = false; AG.ok = false; flowDraw(); });
    }
    D.body.appendChild(ov); layout(); draw(); requestAnimationFrame(function () { ov.classList.add("on"); });
    if (AG.st && AG.st.job && AG.st.job.state === "running") { AG.live = AG.st.job.id; S.tab = 1; }
        agLatest().then(function () { if (!closed) verDraw(); });
    (function vtick() { setTimeout(function () { if (closed) return; if (D.visibilityState === "visible") agLatest().then(function () { if (!closed) verDraw(); }); vtick(); }, 30000); })();   // 창을 열어 둔 동안 30초마다 새 버전 확인 (작은 파일 하나 · 2026-12-23 1분 → 30초)
    agPerm().then(function () { if (!closed) { draw(); poll(); } });
    var verFor = "";
    (function verWatch() {   // 2026-12-23: 창을 여는 순간뿐 아니라 열어 둔 동안에도 새 버전이 올라오면 바로 바꾸기 창 (작업 중이면 끝난 뒤) · 에이전트가 늦게 켜져도 기다렸다가 띄움
      if (closed) return;
      if (AG.ok && AG.latest && !q(".agdlg", bx) && !(AG.kick && Date.now() - AG.kick < 35000)) {   /* 바꾸는 중(버튼으로 바꿀 때 · 새로 시작)에는 그쪽이 알림 */
        var v = String(AG.ver || "").split(" ")[0], L = String(AG.latest || "").split(" ")[0], seen = ""; try { seen = localStorage.getItem("agVerSeen") || ""; } catch (eS) {}
        var busy = !!(AG.st && AG.st.busy && !AG.st.needLogin);
        if (agOld()) { if (!busy && verFor !== L) { verFor = L; verDlg(); } }
        else if (v && !seen) { try { localStorage.setItem("agVerSeen", v); } catch (eS) {} }   // 처음 연결한 PC는 조용히 기록만
        else if (v && seen !== v && agVcmp(seen, v) < 0 && !busy) doneDlg();   // 에이전트가 새 버전으로 바뀌었으면 바뀐 점 한 번
      }
      setTimeout(verWatch, 2000);
    })();
    var nv = q('.nv[data-k="agl"]', rail); qa(".nv", rail).forEach(function (b) { b.classList.toggle("on", b === nv); });
    function key(e) { if (e.key === "Escape" && CP.parentNode) { e.stopPropagation(); e.preventDefault(); cdPickClose(); return; } if (e.key === "Escape" && !q(".agdlg", bx) && e.target !== SK && !(e.target && e.target.closest && e.target.closest(".aglf"))) { e.stopPropagation(); close(); } }   // 법인카드 고르기 목록이 떠 있으면 Esc는 목록만 닫음
    function ckmUnload(e) { if (KGT && ckmDirtyN()) { ckmFlush(); e.preventDefault(); e.returnValue = ""; } }   // 저장 중이거나 저장 안 된 줄이 있으면 새로고침 · 앱 닫기 전에 한 번 묻고 저장 (내용은 이 PC에도 남음)
    window.addEventListener("beforeunload", ckmUnload);
    function close() { try { ckmFlush(); } catch (eF) {} window.removeEventListener("beforeunload", ckmUnload); window.removeEventListener("ckmrows", ckmOther); closed = true; clearTimeout(polT); try { SI.dataset.live = ""; SI.removeAttribute("src"); } catch (eC) {}  D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); try { pcSync(); } catch (e) {} }
    xb.onclick = function () { close(); }; D.addEventListener("keydown", key, true);
  }
  function fnumA(n) { n = Math.round(+n * 100) / 100; return String(n); }   // 연차 일수 표시 (0.25 · 0.5 · 1)
  window.agOpen = agOpen;
  /* ── 2026-12-28 제조현장 3D: 도면 뷰어(ninebell-drawing)를 제조1-B 안 창으로 엶 ──
   *  - 창을 닫아도 화면은 그대로 두어 다시 열면 바로 보임 (보던 도면 · 회전 그대로)
   *  - 뷰어가 다 뜨면 'nd-ready'를 보내옴 (회사 네트워크 밖이면 blocked:true · 뷰어가 직접 안내) → 8초 안에 안 오면 (연결이 안 됨) 새 창으로 여는 안내
   *  - 로그인 · 회사 네트워크 확인은 뷰어가 그대로 함 (여기서는 주소만 띄움) */
  var D3_URL = "https://ninebell-drawing.pages.dev/", D3 = { ov: null, ok: false, t: 0 };
  window.addEventListener("message", function (e) { if (e.origin !== "https://ninebell-drawing.pages.dev") return; var d = e.data || {}; if (d && d.t === "nd-ready") { D3.ok = true; clearTimeout(D3.t); if (D3.ov) { D3.ov.classList.add("ready"); D3.ov.classList.remove("slow"); D3.ov.classList.toggle("blk", !!d.blocked); } } });   // 여러 번 와도 같음 (로그인 뒤 · 화면 바뀔 때) · blocked: 회사 네트워크 아님 → 뷰어가 직접 안내하니 로딩만 지움
  function d3Open() {
    var ov = D3.ov;
    if (!ov) {
      ov = D3.ov = E("div"); ov.id = "pc3d"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "제조현장 3D");
      var bx = E("div", "bx"), hd = E("div", "hd"), tt = E("div", "tt"); tt.appendChild(E("h3", null, "제조현장 3D")); tt.appendChild(E("span", null, "나인벨 도면 · 회사 네트워크에서만 열립니다")); hd.appendChild(tt);
      var nw = E("a", "pcbtn", "새 창으로 열기"); nw.href = D3_URL; nw.target = "_blank"; nw.rel = "noopener"; hd.appendChild(nw);
      var rl = E("button", "pcbtn", "새로고침"); rl.type = "button"; rl.onclick = function () { D3.ok = false; ov.classList.remove("ready", "slow"); fr.src = D3_URL + "?in=1b&t=" + Date.now(); d3Wait(); }; hd.appendChild(rl);
      var xb = E("button", "pcbtn", "닫기"); xb.type = "button"; xb.onclick = d3Close; hd.appendChild(xb); bx.appendChild(hd);
      var wv = E("div", "wv"), fr = E("iframe"); fr.title = "제조현장 3D"; fr.setAttribute("allow", "fullscreen; clipboard-write"); fr.src = D3_URL + "?in=1b"; wv.appendChild(fr);
      var ld = E("div", "ld"); ld.appendChild(E("b", null, "제조현장 3D를 여는 중입니다"));
      var sl = E("div", "sl"); sl.appendChild(E("b", null, "제조1-B 안에서 열지 못했습니다")); sl.appendChild(E("p", null, "연결이 늦거나 끊겼습니다. 새로고침을 누르거나 새 창으로 열면 바로 봅니다."));
      var sb = E("a", "pcbtn pri", "새 창으로 열기"); sb.href = D3_URL; sb.target = "_blank"; sb.rel = "noopener"; sl.appendChild(sb);
      wv.appendChild(ld); wv.appendChild(sl); bx.appendChild(wv); ov.appendChild(bx); D.body.appendChild(ov);
      ov.addEventListener("mousedown", function (e) { if (e.target === ov) d3Close(); });
      d3Wait();
    }
    D.addEventListener("keydown", d3Key, true);
    requestAnimationFrame(function () { ov.classList.add("on"); });
    qa('.nv', D.getElementById("pcrail") || D).forEach(function (b) { b.classList.toggle("on", b.dataset.k === "d3"); });
  }
  function d3Wait() { clearTimeout(D3.t); D3.t = setTimeout(function () { if (!D3.ok && D3.ov) D3.ov.classList.add("slow"); }, 15000); }   // 처음 열 때 뷰어가 느리면 10초 넘게 걸림 (실측 7초+)
  function d3Key(e) { if (e.key === "Escape" && D3.ov && D3.ov.classList.contains("on")) { e.stopPropagation(); e.preventDefault(); d3Close(); } }
  function d3Close() { if (!D3.ov) return; D3.ov.classList.remove("on"); D.removeEventListener("keydown", d3Key, true); try { pcSync(); } catch (e) {} }
  window.d3Open = d3Open;
  /* ───────── 에이전트 · 주간 업무 보고 (2026-12-08) ─────────
   *  PowerPoint처럼 보는 화면 · 이번 주 PPT를 불러오면 동탄 칸을 자동으로 채움 → wr.js (처음 열 때만 받음 · 앱 시작 속도와 무관)
   *  팀장님(고현우)과 손성민만 (서버에서도 확인) */
  var WR_WHO = ["고현우", "손성민"];
  function wrOk() { return WR_WHO.indexOf(String(myName() || "").replace(/\s+/g, "")) >= 0; }
  var WRL = null;
  function wrOpen() {
    if (!wrOk()) { toast("주간 업무 보고는 팀장님과 담당자만 볼 수 있습니다", true); return; }
    if (window.WRP) { window.WRP.open({ rail: rail, pcSync: pcSync }); return; }
    if (!WRL) WRL = new Promise(function (res, rej) { var s = D.createElement("script"); s.src = "wr.js?v=" + encodeURIComponent(window.PCX_V || ""); s.onload = function () { window.WRP ? res() : rej(new Error("x")); }; s.onerror = function () { WRL = null; rej(new Error("x")); }; D.head.appendChild(s); });
    WRL.then(function () { window.WRP.open({ rail: rail, pcSync: pcSync }); }, function () { toast("주간 업무 보고 화면을 불러오지 못했습니다 · 새로고침한 뒤 다시 엽니다", true); });
  }
  window.wrOpen = wrOpen;
  /* ───────── AI 비서 (2026-12-19) ─────────
   *  앱 자료로 답하는 질문 창 → ai.js (처음 열 때만 받음 · 앱 시작 속도와 무관) · 팀장님(고현우)과 손성민만 (서버에서도 확인) */
  var AI_WHO = ["고현우", "손성민"];
  function aiOk() { return true; }   // 2026-12-19 모두 공개 (보기 전용 · VIP 포함) · 근무시간 · 연차 같은 팀 내부 자료는 서버가 B팀원에게만 줌

  var AIL = null;
  function aiOpen(tab) {   // AI 비서 탭은 B팀원 모두 (2026-12-19 전체 공개) · 그 밖의 사람은 NIA 탭만 보임
    try { if (window.SR && SR.open) closeSearch(); } catch (eS) {}
    var hp = { rail: rail, pcSync: pcSync, ok: aiOk(), tab: tab || "" };
    if (window.AIP) { window.AIP.open(hp); return; }
    if (!AIL) AIL = new Promise(function (res, rej) { var s = D.createElement("script"); s.src = "ai.js?v=" + encodeURIComponent(window.PCX_V || ""); s.onload = function () { window.AIP ? res() : rej(new Error("x")); }; s.onerror = function () { AIL = null; rej(new Error("x")); }; D.head.appendChild(s); });
    AIL.then(function () { window.AIP.open(hp); }, function () { toast("AI 비서 화면을 불러오지 못했습니다 · 새로고침한 뒤 다시 엽니다", true); });
  }
  window.aiOpen = aiOpen;
  function cfModal(it, s) {
    var old = D.getElementById("pccfm"); if (old) old.parentNode.removeChild(old);
    var ov = E("div"); ov.id = "pccfm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", it.n + " 업로드 완료 처리"); ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div"); ht.appendChild(E("span", "cap", "업로드 완료 처리")); ht.appendChild(E("h3", null, it.n)); if (it.t) ht.appendChild(E("p", null, it.t)); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "fmb"), kp = E("div", "cfk");
    var kk = function (l, v, sub, cls) { var c = E("div", cls || ""); c.appendChild(E("span", null, l)); c.appendChild(E("b", null, v)); c.appendChild(E("small", null, sub || "")); kp.appendChild(c); };
    var stale = window.UP_STALE || 3;
    kk("올릴 검수", s.label, s.age >= 1 ? s.age + "일 지남" : "오늘 올릴 검수", s.age >= stale ? "r" : s.age >= 1 ? "w" : "g");
    var sh = null; try { sh = upShipTxt(it.n); } catch (e1) {}
    kk("출하", sh ? mdw(sh.d) : "미정", sh ? sh.t : "Backlog에 출하일이 없습니다", sh ? (sh.c === "r" ? "r" : sh.c === "o" ? "w" : "") : "");
    kk("SITE", it.site || "빈칸", it.site ? (it.site === "동탄" ? "동탄 사업장" : "본사") : "동탄 · 본사를 골라야 합니다", it.site ? "" : "w");
    var who = it.noOp || !it._who || it._who === "(작업자 미입력)" ? "" : it._who, bkc = ""; if (!who) { try { bkc = upBkName(it.n, U.data && U.data.opNames); } catch (eB) {} }
    kk("작업자", who ? pnmTxt(who) : bkc ? pnmTxt(bkc) : "미입력", who ? "검수 작업자" : bkc ? "완료로 기록할 때 함께 저장합니다" : "이름을 넣어야 목록에서 빠집니다", who || bkc ? "" : "w");
    body.appendChild(kp);
    var msg = E("div", "cfm"); msg.appendChild(E("b", null, s.label)); msg.appendChild(D.createTextNode(" 업로드를 완료로 기록합니다. 완료로 기록하면 목록에서 바로 빠집니다."));
    body.appendChild(msg);
    if (it.noOp && !bkc) body.appendChild(E("div", "cfw", "작업자가 비어 있어 완료 후에도 작업자 이름을 넣을 때까지 목록에 남습니다."));
    bx.appendChild(body);
    var ft = E("div", "fmf"); ft.appendChild(E("small", null, "잘못 눌렀으면 알림의 되돌리기나 최근 완료에서 되돌릴 수 있습니다")); ft.appendChild(E("span", "sp"));
    var no = E("button", "pcbtn", "취소"), go = E("button", "pcbtn pri cfgo", "완료로 기록"); no.type = go.type = "button"; ft.appendChild(no); ft.appendChild(go); bx.appendChild(ft);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); try { go.focus(); } catch (eF) {} });
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ok(); } }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); }
    function ok() { if (go.disabled) return; go.disabled = true; close(); try { CF.it = it; CF.s = s; $("cfgo").onclick(); } catch (e2) { console.error(e2); } }
    xb.onclick = no.onclick = function () { close(); }; go.onclick = ok; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  }
  function eqModal(r) {   /* 장비 일정 창 (2026-12-03 새 디자인): 날짜 축 위에 공정마다 막대 · 오늘 세로선 · 대체 프로젝트 · 출하 D-day 크게 */
    var idx = SR.idx, st = idx.stages, T = ymdLocal(), nn = eqNowNext(r, st, T), old = D.getElementById("pceqm");
    if (old) old.parentNode.removeChild(old);
    var ds = r[5] || [], shI = -1; st.forEach(function (s0, j) { if (s0[0] === "ship") shI = j; }); var sd = shI >= 0 ? ds[shI] : "", sdd = sd ? dday(sd) : null;
    var shipped = !!(sd && sd < T);   // 2026-12-28 이미 출하한 장비: 모든 공정 완료 · 날짜 축은 그 장비 일정만 (오늘까지 늘이지 않음)
    var nowSet = nn.all || []; function stt(i) { var d = ds[i]; if (shipped) return "done"; return (nn.wire && i === nn.nowI) || nowSet.indexOf(i) >= 0 ? "now" : d < T ? "done" : i === nn.nxI ? "nx" : "fu"; }
    var ov = E("div"); ov.id = "pceqm"; ov.className = "g2"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", r[0] + " 장비 일정"); ov.appendChild(bx);
    // 머리: 이름 · 긴급 · PR / TYPE · 대체 프로젝트 / 오른쪽 출하 D-day
    var hd = E("div", "fmh"), ht = E("div", "ht"), h3 = E("h3", null, r[0]);
    if (r[7]) h3.appendChild(E("span", "pcpr", "긴급")); var prn = r.length > 10 && +r[10] ? +r[10] : r[7] ? 1 : 0; if (prn) h3.appendChild(E("span", "pcprn" + (prn === 1 ? " p1" : ""), "PR " + prn)); if (r[13]) h3.appendChild(E("span", "pcdv" + (r[13] === "개발" ? " dev" : ""), r[13]));   /* 2026-12-07 개발/양산 (Backlog) */ ht.appendChild(h3);
    var sub = E("p", "sub"); sub.appendChild(E("span", null, r[1] || "TYPE 미입력")); if (r[12]) { var al = E("span", "alt"); al.appendChild(E("em", null, "대체 프로젝트")); al.appendChild(E("b", null, String(r[12]))); sub.appendChild(al); } ht.appendChild(sub);
    hd.appendChild(ht);
    var sb = E("div", "shb" + (sdd != null && sdd >= 0 && sdd <= 1 ? " r" : sdd != null && sdd >= 0 && sdd <= 3 ? " o" : ""));
    sb.appendChild(E("span", null, "출하")); sb.appendChild(E("b", null, sdd == null ? "미정" : sdd < 0 ? "출하됨" : sdd === 0 ? "D-DAY" : "D-" + sdd)); sb.appendChild(E("small", null, sd ? mdw(sd) : "Backlog에 출하일이 없습니다")); hd.appendChild(sb);
    hd.appendChild(window.eqFolderBtn(r[0], "", "fx eqfdm", r[1]));   // 📁 회사 서버 프로젝트 폴더
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "fmb"); bx.appendChild(body);
    // 지금 · 다음 · 담당 (한 줄 요약)
    var sm = E("div", "eqs");
    function sp(l, v, s2, c) { var w = E("div", c || ""); w.appendChild(E("span", null, l)); var b = E("b"); if (v && v.nodeType) b.appendChild(v); else b.textContent = v; w.appendChild(b); if (s2) w.appendChild(E("small", null, s2)); sm.appendChild(w); }
    var nowF = D.createDocumentFragment(); if (nn.nowI >= 0) (nowSet.length ? nowSet : [nn.nowI]).forEach(function (i, k) { if (k) nowF.appendChild(D.createTextNode(" · ")); var t = E("i", "dot"); t.style.background = stColor(st[i][1]); nowF.appendChild(t); nowF.appendChild(D.createTextNode(stName(st[i]) + (nowSet.length > 1 ? "" : nnWait(nn)))); }); else nowF.appendChild(D.createTextNode("시작 전"));
    if (shipped) { nowF = D.createDocumentFragment(); var t0 = E("i", "dot"); t0.style.background = stColor(st[shI][1]); nowF.appendChild(t0); nowF.appendChild(D.createTextNode("출하 완료")); }
    sp("지금", nowF, shipped ? mdw(sd) + " 출하 · " + (-sdd) + "일 지남" : nn.nowI >= 0 ? (nn.wait ? mdw(ds[nn.nowI]) + " 시작 예정" : nn.wire ? mdw(ds[nn.nowI]) + "까지 진행 중" : mdw(ds[nn.nowI]) + (ds[nn.nowI] === T ? " · 오늘" : "")) : "");
    sp("다음", nn.nxI >= 0 ? stName(st[nn.nxI]) : "남은 공정 없음", nn.nxI >= 0 ? mdw(ds[nn.nxI]) + " · D-" + dday(ds[nn.nxI]) : "", nn.nxI >= 0 && dday(ds[nn.nxI]) <= 1 ? "r" : "");
    var ow = String(r[2] || "").split(" · ").map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== String(r[8] || "").trim() && x !== "동탄" && x !== "성남"; });
    var mgF = D.createDocumentFragment(); if (r[3]) { mgF.appendChild(E("em", "tm t" + String(r[3]).toLowerCase(), r[3] + "팀")); mgF.appendChild(D.createTextNode(ow.length ? eqNm(ow.join(" · ")) : "담당자 미입력")); } else mgF.appendChild(D.createTextNode("미지정"));
    sp("제조1팀 담당", mgF, "", r[3] ? "" : "w");
    sp("자리", r[4] ? locTxt(r[4]) : "미배정", "", r[4] ? "" : "w");
    body.appendChild(sm);
    // 날짜 축 일정표
    var di = []; st.forEach(function (s0, i) { if (ds[i]) di.push(i); });
    function dn(k) { return Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5); }
    function kd(n) { var x = new Date(n * 864e5); return x.getUTCFullYear() + "-" + ("0" + (x.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + x.getUTCDate()).slice(-2); }
    if (di.length) {
      var lo = Math.min.apply(null, di.map(function (i) { return dn(ds[i]); })), hi = Math.max.apply(null, di.map(function (i) { return dn(ds[i]); })), tn = dn(T);
      var tOn = tn >= lo - 21 && tn <= hi + 21;   // 오늘이 일정에서 3주 넘게 떨어져 있으면 (오래전에 출하 · 먼 미래) 오늘 줄은 안 그리고 축도 늘이지 않음
      if (tOn) { lo = Math.min(lo, tn); hi = Math.max(hi, tn); } lo -= 1; hi += 1; var N = hi - lo + 1, pc = function (n) { return ((n - lo) / N * 100).toFixed(3) + "%"; };
      var gt = E("div", "gt"); gt.style.setProperty("--N", N);
      var ax = E("div", "gax"); ax.appendChild(E("span", "gl", "공정")); var axt = E("div", "gtk"), every = N > 120 ? 0 : N > 45 ? 7 : N > 24 ? 2 : 1, weOn = N <= 120;   // 4달 넘게 길면 달 첫날만 · 주말 줄도 안 그림 (글자 겹침)
      for (var n = lo; n <= hi; n++) { var k = kd(n), w = new Date(n * 864e5).getUTCDay(), lab = every ? (n - lo) % every === 0 || k.slice(8) === "01" : k.slice(8) === "01"; if (lab && every > 1 && k.slice(8) !== "01" && (kd(n + 1).slice(8) === "01" || kd(n - 1).slice(8) === "01")) lab = false;   /* 달 첫날 바로 옆 날짜는 빼서 안 붙게 */ if (weOn && (w === 0 || w === 6)) { var we = E("i", "we"); we.style.left = pc(n); we.style.width = (100 / N).toFixed(3) + "%"; axt.appendChild(we); } if (lab && n > lo && n < hi && (!tOn || Math.abs(n - tn) > (every > 1 ? every - 1 : every ? 1 : 12))) { var tk = E("span", k.slice(8) === "01" ? "m" : "", md(k)); tk.style.left = "calc(" + pc(n) + " + " + (50 / N).toFixed(3) + "%)"; axt.appendChild(tk); } }
      if (tOn) { var tlab = E("span", "tdl", "오늘 " + md(T)); tlab.style.left = "calc(" + pc(tn) + " + " + (50 / N).toFixed(3) + "%)"; axt.appendChild(tlab); } ax.appendChild(axt); ax.appendChild(E("span", "gd", "날짜")); ax.appendChild(E("span", "gs", "상태")); gt.appendChild(ax);
      var rowsW = E("div", "grw"), ovl = E("div", "gov");
      for (var n2 = lo; n2 <= hi; n2++) { var w2 = new Date(n2 * 864e5).getUTCDay(); if (weOn && (w2 === 0 || w2 === 6)) { var we2 = E("i", "we"); we2.style.left = pc(n2); we2.style.width = (100 / N).toFixed(3) + "%"; ovl.appendChild(we2); } }
      if (tOn) { var tb0 = E("i", "tdb"); tb0.style.left = pc(tn); tb0.style.width = (100 / N).toFixed(3) + "%"; ovl.appendChild(tb0); var tl = E("i", "td"); tl.style.left = "calc(" + pc(tn) + " + " + (50 / N).toFixed(3) + "%)"; ovl.appendChild(tl); } rowsW.appendChild(ovl);
      var prevN = null;
      di.forEach(function (i, k) {
        var d = ds[i], e = dn(d), s0 = prevN != null && prevN < e ? prevN + 1 : e, c = stt(i), col = stColor(st[i][1]);
        var row = E("div", "gr " + c + (st[i][0] === "ship" ? " sh" : "")); row.style.setProperty("--c", col); row.style.setProperty("--i", k);
        var lb = E("span", "gl"); lb.appendChild(E("i")); lb.appendChild(D.createTextNode(stName(st[i]))); row.appendChild(lb);
        var tr = E("div", "gtr"), bar = E("i", "gb"); bar.style.left = pc(s0); bar.style.width = ((e - s0 + 1) / N * 100).toFixed(3) + "%"; bar.title = stName(st[i]) + " · " + (s0 < e ? md(kd(s0)) + " ~ " : "") + mdw(d); tr.appendChild(bar); row.appendChild(tr);
        row.appendChild(E("span", "gd", mdw(d)));
        var dd = dday(d); var gsw = E("span", "gs"); row.appendChild(gsw); gsw.appendChild(E("em", null, c === "now" ? (nn.wait && i === nn.nowI ? "대기 · D-" + dd : nn.wire && i === nn.nowI && d > T ? "진행 중" : "오늘") : c === "done" ? "완료" : "D-" + dd));
        rowsW.appendChild(row); prevN = Math.max(prevN == null ? e : prevN, e);
      });
      gt.appendChild(rowsW); body.appendChild(gt);
    } else body.appendChild(E("div", "pcempty", "Backlog에 공정 날짜가 없습니다"));
    // 업체 · 자재 정보
    var dl = E("div", "eqkv"), kv = function (l, v, fn) { if (!v) return; var c = E("div"); c.appendChild(E("span", null, l)); var b = E(fn ? "button" : "b", null, v); if (fn) { b.type = "button"; b.onclick = fn; } c.appendChild(b); dl.appendChild(c); };
    kv("업체", r[8] || "", r[8] ? function () { close(); try { openVendor(r[8]); } catch (e) {} } : null);
    (r[6] || []).forEach(function (v) { kv("FRAME", v[1]); });
    var gv = Array.isArray(r[11]) ? r[11] : null; if (gv) { kv("가공", gv[0]); kv("하네스", gv[1]); }
    var nt = E("div", "eqn");
    try { eqUploads(r[0]).forEach(function (lb) { nt.appendChild(E("span", "w", lb + " 업로드 필요")); }); } catch (e) {}
    try { pjEqPills(nt, r[0], function (m) { pjEqView(bx, m, r[0], function () { close(true); }); }); } catch (e) {}   // 🔁 2026-12-04: 누르면 이 창 안에서 PJ 전환 내용 (뒤로 · 화면 이동 없음)
    var bot = E("div", "eqb"); if (dl.children.length) bot.appendChild(dl); if (nt.children.length) bot.appendChild(nt); if (bot.children.length) body.appendChild(bot);
    var ft = E("div", "fmf"), b1 = E("button", "pcbtn pri", "입고 불출 보기"); b1.type = "button"; b1.onclick = function () { eqMatView(bx, r, nn, function () { close(true); }); }; ft.appendChild(b1);   // 🔁 2026-12-04: 화면을 넘기지 않고 이 창 안에서 (예전: 장비명을 잘못 넘겨 빈 화면)
    if (r[8]) { var b2 = E("button", "pcbtn", r[8] + " 현황"); b2.type = "button"; b2.onclick = function () { eqVenView(bx, r, function () { close(true); }); }; ft.appendChild(b2); }
    ft.appendChild(E("span", "sp")); ft.appendChild(E("small", null, "Backlog " + (idx.built ? idx.built + " " : "") + "기준 · 막대는 앞 공정이 끝난 다음 날부터 그 공정이 끝나는 날까지입니다"));
    bx.appendChild(ft);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); if (bx._back) { bx._back(); return; } close(); } }   // PJ 전환을 열어 둔 상태면 Esc = 뒤로
    function close(now) { D.removeEventListener("keydown", key, true); ov.classList.add("x"); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, now ? 0 : 220); }
    bx._close = close;
    xb.onclick = function () { close(); }; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
    bx.tabIndex = -1; setTimeout(function () { try { bx.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  /* 입고 불출 화면으로: 장비명 → 자재팀 장비 이름으로 찾아서 엶 (목록이 없으면 받은 뒤) */
  function pcMatGo(n) { try { pcGo(9); var go = function () { var p = mtIn(n); if (p) openMat(p); else { MT.pq = String(n || "").split(" ")[0]; renderMat(); } }; if (MT.list) go(); else { var pr = loadMatList(false); if (pr && pr.then) pr.then(go); } } catch (e) {} }
  /* 🔁 2026-12-04 장비 일정 창 안에서 여는 하위 화면 (PJ 전환 · 입고 불출 · 업체 현황): 머리 [뒤로] [닫기] · Esc = 뒤로 · 일정 창은 그대로 남아 있음 */
  function eqSub(bx, o) {
    if (bx._back) bx._back();
    var keep = [].slice.call(bx.children); keep.forEach(function (c) { c.style.display = "none"; });
    var w = E("div", "pjv" + (o.cls ? " " + o.cls : "")); bx.appendChild(w);
    var back = function () { bx._back = null; if (o.stop) o.stop(); if (w.parentNode) w.parentNode.removeChild(w); keep.forEach(function (c) { c.style.display = ""; }); try { bx.focus({ preventScroll: true }); } catch (e) {} };
    bx._back = back;
    var hd = E("div", "fmh"), ht = E("div", "ht"); if (o.cap) ht.appendChild(E("span", "cap", o.cap));
    var h3 = E("h3", null, o.title); if (o.chip) h3.appendChild(E("span", "pjk" + (o.chipC ? " " + o.chipC : ""), o.chip)); ht.appendChild(h3);
    if (o.sub) ht.appendChild(E("p", "sub", o.sub)); hd.appendChild(ht);
    var bb = E("button", "fx", "뒤로"); bb.type = "button"; bb.onclick = back; hd.appendChild(bb);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; xb.onclick = function () { if (o.stop) o.stop(); if (bx._close) bx._close(); }; hd.appendChild(xb); w.appendChild(hd);
    var body = E("div", "fmb"); w.appendChild(body); var ft = E("div", "fmf"); w.appendChild(ft);
    w.tabIndex = -1; setTimeout(function () { try { w.focus({ preventScroll: true }); } catch (e) {} }, 30);   // 키보드 Tab이면 다음이 [뒤로]
    return { w: w, body: body, ft: ft, back: back };
  }
  /* 입고 불출: 에이전트처럼 '연결 → 수량 맞춰 보기 → 불출 확인 → 확인할 품목' 순서로 보여 주고 결과 · 품목 표 */
  var EQM_STEPS = [["자재팀 입출고 현황 연결", "장비 품목 목록을 찾습니다"], ["발주 · 입고 수량 맞춰 보기", "품목마다 발주와 입고를 비교합니다"], ["3공장 · 1공장 불출 확인", "불출 수량을 확인합니다"], ["확인할 품목 골라내기", "미입고 · 부적합 · 납기를 정리합니다"]];
  function eqMatView(bx, r, nn, closeAll) {
    var name = r[0], S = { f: "wait", tm: [], gone: false, p: "", step: 0, shown: false };
    var V = eqSub(bx, { cap: "입고 불출 확인", title: name, sub: "자재팀 입출고 현황 기준으로 이 장비 품목을 확인합니다", cls: "eqmv", stop: function () { S.gone = true; S.tm.forEach(clearTimeout); } });
    var grid = E("div", "eqmg"), L = E("div", "eqml"), R = E("div", "eqmr"); grid.appendChild(L); grid.appendChild(R); V.body.appendChild(grid);
    var ol = E("ol", "eqf"); L.appendChild(ol);
    var ins = E("div", "eqin"); L.appendChild(ins);
    var drawSteps = function (err) { ol.innerHTML = ""; EQM_STEPS.forEach(function (s0, i) { var c = i < S.step ? "done" : i === S.step ? (err ? "bad" : "run") : ""; var li = E("li", c); li.appendChild(E("i", null, String(i + 1))); var t = E("div"); t.appendChild(E("b", null, s0[0])); t.appendChild(E("span", null, i === S.step && err ? err : s0[1])); li.appendChild(t); li.appendChild(E("em", null, c === "done" ? "완료" : c === "run" ? "확인 중" : c === "bad" ? "멈춤" : "대기")); ol.appendChild(li); }); };
    var skel = function (t) { R.innerHTML = ""; var h = E("div", "eqmw"); h.appendChild(E("b", null, t)); var sk = E("div", "xsk"); for (var k = 0; k < 8; k++) sk.appendChild(E("i")); h.appendChild(sk); R.appendChild(h); };
    drawSteps(); skel("자재팀 입출고 현황을 확인하고 있습니다");
    var later = function (f, ms) { S.tm.push(setTimeout(function () { if (!S.gone) f(); }, ms)); };
    var fail = function (t) { drawSteps(t); R.innerHTML = ""; var h = E("div", "eqmw"); h.appendChild(E("b", null, t)); R.appendChild(h); };
    var findTab = function () {
      if (!MT.list) { var pr = loadMatList(false); (pr && pr.then ? pr : Promise.resolve()).then(function () { if (S.gone) return; if (!MT.list) { fail(MT.err || "자재팀 장비 목록을 받지 못했습니다"); return; } findTab(); }); return; }
      S.p = mtIn(name); if (!S.p) { fail("자재팀 입출고 현황에 이 장비가 없습니다"); return; }
      S.step = 1; drawSteps(); var t0 = Date.now();
      var d0 = MT.data[S.p]; if (d0 && d0.rows) fin(t0); else loadMatTab(S.p, false).then(function () { if (!S.gone) fin(t0); }, function () { if (!S.gone) fin(t0); });
    };
    function fin(t0) {
      var d = MT.data[S.p] || {}; if (!d.rows) { fail(d.err || "품목을 받지 못했습니다"); return; }
      var gap = Math.max(0, 420 - (Date.now() - t0));   // 받아 둔 게 있어도 단계가 한 번에 넘어가지 않게 짧게
      later(function () { S.step = 2; drawSteps(); }, gap); later(function () { S.step = 3; drawSteps(); }, gap + 360); later(function () { S.step = 4; drawSteps(); show(); }, gap + 720);
    }
    function show() {
      var d = MT.data[S.p], R0 = d.rows, cnt = { all: R0.length, wait: 0, part: 0, done: 0, rel: 0, over: 0, nc: 0, cw: 0 };
      R0.forEach(function (x) { var st = mtStat(x); if (st === "wait" || st === "part") cnt.wait++; if (st === "part") cnt.part++; if (st === "cw") cnt.cw++; else if (st !== "wait" && st !== "part") cnt.done++; if (st === "o1" || st === "o3") cnt.rel++; if (st === "over") cnt.over++; if (x[17]) cnt.nc++; });
      // 확인 결과 (에이전트 요약)
      ins.innerHTML = ""; ins.appendChild(E("h5", null, "확인 결과"));
      var say = function (t, c) { ins.appendChild(E("p", c || "", t)); };
      var W = R0.filter(mtWait).sort(function (a, b) { return String(mtDk(a[0]) || "9").localeCompare(String(mtDk(b[0]) || "9")); });
      if (!cnt.all) say("등록된 품목이 없습니다.");
      else if (!W.length) say("모든 품목이 입고되었습니다. 전체 " + cnt.all + "품목입니다.", "g");
      else {
        var f0 = W[0], due = mtDue(f0[0]);
        say("미입고 " + W.length + "품목이 있습니다" + (cnt.part ? " (부분입고 " + cnt.part + ")" : "") + ".", "w");
        say("납기가 가장 빠른 품목은 " + (f0[5] || f0[4]) + (f0[4] ? " (" + f0[4] + ")" : "") + (mtVen(f0[3]) ? " · " + mtVen(f0[3]) : "") + (due ? " · 납기 " + due : "") + "입니다.");
      }
      if (cnt.nc) say("부적합이 진행 중인 품목이 " + cnt.nc + "건 있습니다.", "r");
      if (cnt.over) say("초과입고 품목이 " + cnt.over + "건 있습니다.");
      try { var st0 = SR.idx.stages; if (nn && nn.nxI >= 0 && W.length) say("다음 공정 " + stName(st0[nn.nxI]) + "(" + mdw(r[5][nn.nxI]) + ") 전에 미입고 품목을 확인해야 합니다."); } catch (e) {}
      if (!W.length && cnt.nc === 0) S.f = "all";
      draw();
      function draw() {
        R.innerHTML = "";
        var sm = E("div", "eqs pjs"), cell = function (l, v, s2, c) { var x = E("div", c || ""); x.appendChild(E("span", null, l)); x.appendChild(E("b", null, v)); if (s2) x.appendChild(E("small", null, s2)); sm.appendChild(x); };
        cell("전체 품목", cnt.all + "품목", d.at ? d.at + " 기준" : ""); cell("미입고", cnt.wait + "품목", cnt.part ? "부분입고 " + cnt.part : "", cnt.wait ? "w" : ""); cell("입고 완료", cnt.done + "품목", cnt.rel ? "불출 완료 " + cnt.rel : ""); cell("부적합 진행", cnt.nc + "건", "", cnt.nc ? "w" : "");
        R.appendChild(sm);
        R.appendChild(fchips([["wait", "미입고", cnt.wait, true, cnt.wait ? "r" : ""], ["all", "전체", cnt.all], ["done", "입고 완료", cnt.done], ["rel", "불출 완료", cnt.rel], ["nc", "부적합 진행", cnt.nc, !!cnt.nc, "r"]], S.f, function (k) { S.f = k; draw(); }));
        var Lx = R0.filter(function (x) { var st = mtStat(x); if (S.f === "wait") return st === "wait" || st === "part"; if (S.f === "done") return !(st === "wait" || st === "part" || st === "cw"); if (S.f === "rel") return st === "o1" || st === "o3"; if (S.f === "nc") return !!x[17]; return true; })
          .map(function (x, i) { return [mtDk(x[0]) || "9", i, x]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[2]; });
        var t = tb0([["상태", "", "104px"], ["거래처", ""], ["품번", ""], ["품명", ""], ["발주", "nm", "48px"], ["입고", "nm", "48px"], ["3공장", "nm", "50px"], ["1공장", "nm", "50px"], ["납기", "nm", "62px"]]);
        Lx.slice(0, 400).forEach(function (x) { var st = mtStat(x), tr = E("tr", "z-" + st + (x[17] ? " znc" : "")); var sc = td(tr, E("span", "zst z-" + st, MTS[st] || st)); if (x[17]) sc.appendChild(E("em", "zb nc", "부적합")); td(tr, mtVen(x[3]) || "-", "mut"); td(tr, x[4], "pn"); td(tr, x[5], "xw"); td(tr, x[7], "nm"); td(tr, x[8], "nm" + (mtWait(x) && mtNum(x[8]) < mtNum(x[7]) ? " r b" : "")); td(tr, x[9], "nm" + (mtNum(x[9]) ? "" : " mut")); td(tr, x[10], "nm" + (mtNum(x[10]) ? "" : " mut")); td(tr, mtDue(x[0]), "nm mut"); t[1].appendChild(tr); });
        var tw = E("div", "pjtw"); if (Lx.length) tw.appendChild(t[0]); else tw.appendChild(E("div", "pjnone", "해당하는 품목이 없습니다")); R.appendChild(tw);
        if (Lx.length > 400) R.appendChild(E("div", "xnote", Lx.length + "품목 중 400품목까지 보입니다 · 전체는 입고 불출 화면에서 봅니다"));
      }
    }
    var go = E("button", "pcbtn pri", "입고 불출 화면에서 보기"); go.type = "button"; go.onclick = function () { var p = S.p || mtIn(name); closeAll(); try { pcGo(9); if (p) openMat(p); } catch (e) {} };
    V.ft.appendChild(go); V.ft.appendChild(E("span", "sp")); V.ft.appendChild(E("small", null, "자재팀 입출고 현황 기준 · Esc를 누르면 장비 일정으로 돌아갑니다"));
    later(findTab, 380);
  }
  /* 업체 현황: 그 업체가 맡은 장비가 지금 어느 공정인지 (출하 빠른 순) · 장비를 누르면 그 장비 일정 */
  function eqVenView(bx, r, closeAll) {
    var v = String(r[8] || "").trim(), idx = SR.idx, st = idx.stages, T = ymdLocal(), shI = -1; st.forEach(function (s0, j) { if (s0[0] === "ship") shI = j; });
    var rows = idx.rows.filter(function (x) { return String(x[8] || "").trim() === v; }).map(function (x) { var sd = shI >= 0 ? (x[5] || [])[shI] : ""; return { r: x, sd: sd || "", nn: eqNowNext(x, st, T) }; });
    var ing = rows.filter(function (o) { return !o.sd || o.sd >= T; }), mk = T.slice(0, 7), mShip = rows.filter(function (o) { return o.sd && o.sd.slice(0, 7) === mk; }), done = rows.filter(function (o) { return o.sd && o.sd < T; });
    var pre = ing.filter(function (o) { return o.nn.nowI < 0 && !(o.r[5] || []).some(function (d0) { return d0 && d0 <= T; }); });
    var V = eqSub(bx, { cap: "업체 현황", title: v, sub: "이 업체가 맡은 장비가 지금 어느 공정에 있는지 봅니다 · 출하 빠른 순" });
    var sm = E("div", "eqs pjs"), cell = function (l, val, s2, c) { var x = E("div", c || ""); x.appendChild(E("span", null, l)); x.appendChild(E("b", null, val)); if (s2) x.appendChild(E("small", null, s2)); sm.appendChild(x); };
    cell("진행 중", (ing.length - pre.length) + "대", ""); cell("시작 전", pre.length + "대", ""); cell(+mk.slice(5) + "월 출하", mShip.length + "대", mShip.filter(function (o) { return o.sd < T; }).length + "대 출하함"); cell("올해 출하", done.filter(function (o) { return o.sd.slice(0, 4) === T.slice(0, 4); }).length + "대", "");
    V.body.appendChild(sm);
    var t = tb0([["PROJECT NO.", ""], ["TYPE", ""], ["지금 공정", ""], ["다음 공정", ""], ["자리", "", "92px"], ["출하", "nm", "100px"]]);
    ing.sort(function (a, b) { return (a.sd || "9") < (b.sd || "9") ? -1 : (a.sd || "9") > (b.sd || "9") ? 1 : 0; }).forEach(function (o) {
      var x = o.r, n2 = o.nn, tr = E("tr", "r" + (x[0] === r[0] ? " sel" : "")), c0 = td(tr, x[0], "pn" + (x[7] ? " u" : ""));
      td(tr, x[1], "mut");
      var nw = E("span", "eqst"); if (n2.nowI >= 0) { var dt = E("i"); dt.style.background = stColor(st[n2.nowI][1]); nw.appendChild(dt); nw.appendChild(D.createTextNode(stName(st[n2.nowI]) + nnWait(n2))); } else nw.textContent = "시작 전"; td(tr, nw);
      td(tr, n2.nxI >= 0 ? stName(st[n2.nxI]) + " · " + md(x[5][n2.nxI]) : "-", "mut");
      td(tr, x[4] ? locTxt(x[4]) : "-", "mut");
      var dd = o.sd ? dday(o.sd) : null, sc = td(tr, o.sd ? md(o.sd) : "미정", "nm" + (dd != null && dd <= 3 ? " r b" : "")); if (dd != null) sc.appendChild(E("small", null, " " + (dd === 0 ? "D-DAY" : "D-" + dd)));
      tr.onclick = function () { closeAll(); eqModal(x); };
      t[1].appendChild(tr);
    });
    var tw = E("div", "pjtw tall"); if (ing.length) tw.appendChild(t[0]); else tw.appendChild(E("div", "pjnone", "진행 중인 장비가 없습니다")); V.body.appendChild(tw);
    var go = E("button", "pcbtn pri", "업체 현황 화면에서 보기"); go.type = "button"; go.onclick = function () { closeAll(); try { openVendor(v); } catch (e) {} };
    V.ft.appendChild(go); V.ft.appendChild(E("span", "sp")); V.ft.appendChild(E("small", null, "Backlog " + (idx.built || "") + " 기준 · 장비를 누르면 그 장비 일정이 열립니다"));
  }
  /* 🔁 2026-12-04 장비 일정 창 아래 'PJ 전환' 표시: 누르면 같은 창 안에서 그 전환 내용 (수신 · 공여 · 전환 방식 · 품목 진행) · [뒤로] · Esc */
  function pjEqPills(box, name, open) {
    if (!window.PJ || !PJ.data) { try { if (window.PJ && !PJ.tried && !PJ.ld) loadPj(false); } catch (e) {} return; }
    pjForEq(name).forEach(function (m) {
      var s = E("span", "pjx", m.t); s.setAttribute("role", "button"); s.tabIndex = 0; s.title = "PJ 전환 내용 보기";
      s.onclick = function () { open(m); }; s.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(m); } };
      box.appendChild(s);
    });
  }
  function pjEqFind(m, name) {
    var G = pjGroups(), key = pjKey(name), L = G[m.cs] || [];
    return L.filter(function (x) {
      if (m.code) return x.code === m.code;
      if (x.sw) return pjHas(x.r, key) || pjHas(x.sw.dn, key);
      return pjHas(x.r, key) || x.fol.some(function (f) { return pjHas(f.d, key); }) || (x.p && pjHas(x.p.d, key));
    })[0] || null;
  }
  function pjEqView(bx, m, name, closeAll) {
    var x = pjEqFind(m, name), cse = PJ_CASES.filter(function (c) { return c[0] === m.cs; })[0] || ["", "", "", ""];
    var V = eqSub(bx, { title: "PJ 전환", chip: PJ_SHORTN[m.cs] || "", sub: name + " · " + m.t }), body = V.body;
    // 한 줄 요약
    var kv = E("div", "eqs pjs"), cell = function (l, v, s2, c) { var d = E("div", c || ""); d.appendChild(E("span", null, l)); d.appendChild(E("b", null, v || "-")); if (s2) d.appendChild(E("small", null, s2)); kv.appendChild(d); };
    var p = x && x.p, sh = "";
    if (p) { try { var so = pjSortP([p])[0]; sh = so && so.sh || ""; } catch (e) {} }
    if (x && x.sw) {
      cell("수신 프로젝트", pjShort(x.sw.r || x.r)); cell("공여 후보", pjShort(x.sw.dn || "") || "-"); cell("조치", x.sw.ac || "일정 단축"); cell("공여 후보 일정", "기존 일정 유지");
    } else {
      cell("수신 프로젝트", pjShort(x ? x.r : name), p && p.s ? p.s : "");
      cell("공여 장비", p ? String(p.d || "").replace(/\([^)]*\)/g, "").split(/\s*\+\s*/).map(pjShort).filter(Boolean).join(" · ") || "-" : (x && x.fol[0] ? pjShort(x.fol[0].d) : "-"));
      cell("전환 방식", PJ_SHORTN[m.cs] || "-", cse[2] && cse[2] !== PJ_SHORTN[m.cs] ? cse[2] : "");
      var shd = sh ? pjDday(sh) : null; cell("수신 장비 출하", sh ? pjMd(sh) : "출하일 없음", shd != null ? (shd < 0 ? "출하일 지남" : pjDtxt(shd)) : "", shd != null && shd >= 0 && shd <= 3 ? "r" : "");
    }
    body.appendChild(kv);
    if (cse[3]) body.appendChild(E("p", "pjnote", cse[3]));
    // 품목 진행
    var its = x && x.code ? pjItems(x.code) : [];
    if (its.length) {
      var dn = its.filter(pjDone).length, ing = its.filter(function (r) { return r.st === "진행중"; }).length, lt = its.filter(pjLate).length, wIn = its.filter(function (r) { return PJ_IN.indexOf(r.k) >= 0 && !pjDone(r) && !r.dd; }).length;
      var sm = E("div", "pjsum"), bar = E("div", "xbar g"), bi = E("i"); bi.style.width = (dn / its.length * 100).toFixed(0) + "%"; bar.appendChild(bi); bar.appendChild(E("b", null, "완료 " + dn + "/" + its.length)); sm.appendChild(bar);
      [["진행 중", ing, ""], ["입고 대기", wIn, wIn ? "w" : ""], ["납기 지남", lt, lt ? "r" : ""]].forEach(function (k) { var c = E("span", k[2]); c.appendChild(D.createTextNode(k[0] + " ")); c.appendChild(E("b", null, String(k[1]))); sm.appendChild(c); });
      body.appendChild(sm);
      var t = tb0([["상태", "", "64px"], ["구분", "", ""], ["품명", ""], ["품번", ""], ["수량", "nm", "48px"], ["발주번호", ""], ["납기", "", "92px"], ["입고 · 처리", "", "72px"], ["조치 · 메모", ""]]);
      its.slice().sort(function (a, b) { var da = pjDone(a) ? 1 : 0, db = pjDone(b) ? 1 : 0; return da - db || (pjLate(b) ? 1 : 0) - (pjLate(a) ? 1 : 0) || String(a.du || "9").localeCompare(String(b.du || "9")); }).forEach(function (r) {
        var l2 = pjLate(r), tr = E("tr", l2 ? "xlate" : ""), st = r.st || "대기";
        td(tr, pill(st, st === "완료" ? "g" : st === "진행중" ? "w" : "")); td(tr, r.k, "mut"); td(tr, r.nm || "", "xw b"); td(tr, r.pn, "pn"); td(tr, r.q, "nm"); td(tr, r.po, "mut");
        var dd = !pjDone(r) && !r.dd && r.du ? pjDday(r.du) : null, dc = td(tr, pjMd(r.du) || "-", l2 ? "r b" : ""); if (dd != null) dc.appendChild(E("small", null, " " + pjDtxt(dd)));
        td(tr, pjMd(r.dd), "mut"); td(tr, [r.ac, r.mm, r.nt, r.rel ? "관련 " + r.rel : "", r.dn ? "공여 " + pjShort(r.dn) : ""].filter(Boolean).join(" · "), "xw mut");
        t[1].appendChild(tr);
      });
      var tw = E("div", "pjtw"); tw.appendChild(t[0]); body.appendChild(tw);
    } else if (!(x && x.sw)) body.appendChild(E("div", "pjnone", x && x.code ? "이 전환은 바뀌는 자재가 없습니다" : "자재 진행은 수신 프로젝트에서 관리합니다"));
    // 공여 장비 후속
    var F = x && !x.sw ? x.fol : [];
    if (F.length) {
      var t2 = tb0([["공여 장비", ""], ["내준 것", ""], ["후속", ""]]);
      F.forEach(function (f) { var a = pjAfter(f), tr = E("tr"); td(tr, pjShort(f.d), "pn"); td(tr, f.gv, "mut xw"); td(tr, [a.t].concat(a.extra || []).filter(Boolean).join(" · "), "xw"); t2[1].appendChild(tr); });
      var h4 = E("h4", "pjh", "공여 장비 후속 " + F.length); body.appendChild(h4); var tw2 = E("div", "pjtw"); tw2.appendChild(t2[0]); body.appendChild(tw2);
    }
    var ft = V.ft, go = E("button", "pcbtn pri", "PJ 전환 화면에서 보기"); go.type = "button";
    go.onclick = function () { var tmp = E("div"); try { pjEqChips(tmp, name); } catch (e) {} var c = [].slice.call(tmp.children).filter(function (y) { return y.textContent.replace(/\s*›\s*$/, "") === m.t; })[0]; closeAll(); if (c) c.onclick(); };
    ft.appendChild(go); ft.appendChild(E("span", "sp")); ft.appendChild(E("small", null, "생산관리팀 PJ 전환 자료 기준 · 보기 전용 · Esc를 누르면 장비 일정으로 돌아갑니다"));
  }
  /* 장비 일정 창 디자인 후보 (window.EQV = "a" 세로 일정 · "b" 달력) */
  function eqModal2(r, V) {
    var idx = SR.idx, st = idx.stages, T = ymdLocal(), nn = eqNowNext(r, st, T), old = D.getElementById("pceqm");
    if (old) old.parentNode.removeChild(old);
    var ds = r[5] || [], shI = -1; st.forEach(function (s0, j) { if (s0[0] === "ship") shI = j; }); var sd = shI >= 0 ? ds[shI] : "", sdd = sd ? dday(sd) : null;
    var shipped = !!(sd && sd < T);   // 2026-12-28 이미 출하한 장비: 모든 공정 완료 · 날짜 축은 그 장비 일정만 (오늘까지 늘이지 않음)
    var nowSet = nn.all || []; function stt(i) { var d = ds[i]; if (shipped) return "done"; return (nn.wire && i === nn.nowI) || nowSet.indexOf(i) >= 0 ? "now" : d < T ? "done" : i === nn.nxI ? "nx" : "fu"; }
    function sTxt(i) { var c = stt(i), d = ds[i]; return c === "now" ? (nn.wait && i === nn.nowI ? "대기 · D-" + dday(d) : nn.wire && i === nn.nowI && d > T ? mdw(d) + "까지 진행 중" : "오늘") : c === "done" ? "완료" : "D-" + dday(d); }
    var ow = String(r[2] || "").split(" · ").map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== String(r[8] || "").trim() && x !== "동탄" && x !== "성남"; });
    var ov = E("div"); ov.id = "pceqm"; ov.className = "v" + V; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", r[0] + " 장비 일정"); ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div", "ht"), h3 = E("h3", null, r[0]);
    if (r[7]) h3.appendChild(E("span", "pcpr", "긴급")); var prn = r.length > 10 && +r[10] ? +r[10] : r[7] ? 1 : 0; if (prn) h3.appendChild(E("span", "pcprn" + (prn === 1 ? " p1" : ""), "PR " + prn)); if (r[13]) h3.appendChild(E("span", "pcdv" + (r[13] === "개발" ? " dev" : ""), r[13]));   /* 2026-12-07 개발/양산 (Backlog) */ ht.appendChild(h3);
    var sub = E("p", "sub"); sub.appendChild(E("span", null, r[1] || "TYPE 미입력")); if (r[12]) { var al = E("span", "alt"); al.appendChild(E("em", null, "대체 프로젝트")); al.appendChild(E("b", null, String(r[12]))); sub.appendChild(al); } ht.appendChild(sub); hd.appendChild(ht);
    hd.appendChild(window.eqFolderBtn(r[0], "", "fx eqfdm", r[1]));   // 📁 회사 서버 프로젝트 폴더
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "fmb"); bx.appendChild(body);
    var di = []; st.forEach(function (s0, i) { if (ds[i]) di.push(i); });
    // 오른쪽 요약 (두 디자인 공통)
    var side = E("aside", "sd");
    var big = E("div", "big" + (sdd != null && sdd >= 0 && sdd <= 1 ? " r" : sdd != null && sdd >= 0 && sdd <= 3 ? " o" : "")); big.appendChild(E("span", null, "출하까지")); big.appendChild(E("b", null, sdd == null ? "미정" : sdd < 0 ? "출하됨" : sdd === 0 ? "D-DAY" : "D-" + sdd)); big.appendChild(E("small", null, sd ? mdw(sd) + " 출하" : "Backlog에 출하일이 없습니다")); side.appendChild(big);
    var dl = E("dl"); function kv(k, v, cls) { if (!v) return; var w = E("div", cls || ""); w.appendChild(E("dt", null, k)); var dd = E("dd"); if (v.nodeType) dd.appendChild(v); else dd.textContent = v; w.appendChild(dd); dl.appendChild(w); }
    var nowF = D.createDocumentFragment(); if (nn.nowI >= 0) (nowSet.length ? nowSet : [nn.nowI]).forEach(function (i, k) { if (k) nowF.appendChild(D.createTextNode(" · ")); var t = E("i", "dot"); t.style.background = stColor(st[i][1]); nowF.appendChild(t); nowF.appendChild(D.createTextNode(stName(st[i]) + (nowSet.length > 1 ? "" : nnWait(nn)))); }); else nowF.appendChild(D.createTextNode("시작 전"));
    if (shipped) { nowF = D.createDocumentFragment(); nowF.appendChild(D.createTextNode("출하 완료 · " + mdw(sd))); }
    kv("지금", nowF, "now"); kv("다음", nn.nxI >= 0 ? stName(st[nn.nxI]) + " · " + mdw(ds[nn.nxI]) : "남은 공정 없음");
    var mgF = D.createDocumentFragment(); if (r[3]) { mgF.appendChild(E("em", "tm t" + String(r[3]).toLowerCase(), r[3] + "팀")); mgF.appendChild(D.createTextNode(ow.length ? eqNm(ow.join(" · ")) : "담당자 미입력")); } else mgF.appendChild(D.createTextNode("미지정"));
    kv("제조1팀 담당", mgF); kv("자리", r[4] ? locTxt(r[4]) : "미배정"); kv("업체", r[8] || "");
    (r[6] || []).forEach(function (v) { kv("FRAME", v[1]); }); var gv = Array.isArray(r[11]) ? r[11] : null; if (gv) { kv("가공", gv[0]); kv("하네스", gv[1]); }
    side.appendChild(dl);
    var nt = E("div", "eqn"); try { eqUploads(r[0]).forEach(function (lb) { nt.appendChild(E("span", "w", lb + " 업로드 필요")); }); } catch (e) {}
    try { pjEqChips(nt, r[0]); qa(".pjx", nt).forEach(function (x) { x.textContent = x.textContent.replace(/\s*›\s*$/, ""); x.addEventListener("click", function () { close(true); }, true); }); } catch (e) {}
    if (nt.children.length) side.appendChild(nt);
    var main = E("div", "mn");
    if (!di.length) main.appendChild(E("div", "pcempty", "Backlog에 공정 날짜가 없습니다"));
    else if (V === "a") {   // 세로 일정: 날짜 · 줄 · 공정
      var ul = E("ol", "vt");
      di.forEach(function (i, k) {
        var c = stt(i), d = ds[i], li = E("li", c + (st[i][0] === "ship" ? " sh" : "")); li.style.setProperty("--c", stColor(st[i][1])); li.style.setProperty("--i", k);
        var dt = E("div", "dt"); dt.appendChild(E("b", null, md(d))); dt.appendChild(E("span", null, WDK[dowOf(d)])); li.appendChild(dt);
        li.appendChild(E("i", "nd"));
        var tx = E("div", "tx"); tx.appendChild(E("b", null, stName(st[i]))); tx.appendChild(E("span", null, sTxt(i))); li.appendChild(tx);
        ul.appendChild(li);
      });
      main.appendChild(ul);
    } else {   // 달력: 월~일, 공정이 끝나는 날 칸에 공정 이름
      function dn(k) { return Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5); }
      function kd(n) { var x = new Date(n * 864e5); return x.getUTCFullYear() + "-" + ("0" + (x.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + x.getUTCDate()).slice(-2); }
      var by = {}; di.forEach(function (i) { (by[ds[i]] = by[ds[i]] || []).push(i); });
      var lo = Math.min.apply(null, di.map(function (i) { return dn(ds[i]); }).concat([dn(T)])), hi = Math.max.apply(null, di.map(function (i) { return dn(ds[i]); }).concat([dn(T)]));
      var w0 = lo - ((new Date(lo * 864e5).getUTCDay() + 6) % 7), w1 = hi + (6 - (new Date(hi * 864e5).getUTCDay() + 6) % 7);
      var cal = E("div", "cal"); ["월", "화", "수", "목", "금", "토", "일"].forEach(function (x, j) { cal.appendChild(E("span", "wh" + (j > 4 ? " we" : ""), x)); });
      for (var n = w0; n <= w1; n++) {
        var k = kd(n), j = (n - w0) % 7, its = by[k] || [], cell = E("div", "dc" + (j > 4 ? " we" : "") + (k === T ? " td" : "") + (k < T ? " ps" : "") + (n < lo || n > hi ? " out" : ""));
        var hd2 = E("div", "dh"); hd2.appendChild(E("b", null, (k.slice(8) === "01" || n === w0 ? +k.slice(5, 7) + "/" : "") + +k.slice(8))); if (k === T) hd2.appendChild(E("em", null, "오늘")); cell.appendChild(hd2);
        its.forEach(function (i) { var c = stt(i), ch = E("span", "ch " + c); ch.style.setProperty("--c", stColor(st[i][1])); ch.textContent = stName(st[i]); ch.title = stName(st[i]) + " · " + mdw(ds[i]) + " · " + sTxt(i); cell.appendChild(ch); });
        cal.appendChild(cell);
      }
      main.appendChild(cal);
      var lg = E("div", "lg"); [["done", "끝난 공정"], ["now", "지금 공정"], ["fu", "남은 공정"]].forEach(function (x) { var s2 = E("span", x[0]); s2.appendChild(E("i")); s2.appendChild(D.createTextNode(x[1])); lg.appendChild(s2); }); lg.appendChild(E("span", "nb", "칸에 적힌 공정은 그날 끝나는 공정입니다")); main.appendChild(lg);
    }
    var grid = E("div", "gw"); grid.appendChild(main); grid.appendChild(side); body.appendChild(grid);
    var ft = E("div", "fmf"), b1 = E("button", "pcbtn pri", "입고 불출 보기"); b1.type = "button"; b1.onclick = function () { close(); try { pcMatGo(r[0]); } catch (e) {} }; ft.appendChild(b1);
    if (r[8]) { var b2 = E("button", "pcbtn", r[8] + " 현황"); b2.type = "button"; b2.onclick = function () { close(); try { openVendor(r[8]); } catch (e) {} }; ft.appendChild(b2); }
    ft.appendChild(E("span", "sp")); ft.appendChild(E("small", null, "Backlog " + (idx.built ? idx.built + " " : "") + "기준 · 공정 날짜는 그 공정이 끝나는 날입니다")); bx.appendChild(ft);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    function close(now) { D.removeEventListener("keydown", key, true); ov.classList.add("x"); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, now ? 0 : 220); }
    xb.onclick = function () { close(); }; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
    bx.tabIndex = -1; setTimeout(function () { try { bx.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  var _eqM1 = eqModal; eqModal = function (r) { var v = window.EQV; return v === "a" || v === "b" ? eqModal2(r, v) : _eqM1(r); };
  window.pcEqModal = eqModal;
  /* 필터로 보기 → 화면을 넘기지 않고 창으로 (출하 빠른 순 표) */
  function fltModal(idx, today) {
    var L = fltRows(idx, today, FLT).map(function (x) { return x; }).sort(function (a, b) { var x = a.k.sd || "9999", y = b.k.sd || "9999"; return x < y ? -1 : x > y ? 1 : 0; });
    var ov = E("div"); ov.id = "pcflt"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); ov.appendChild(bx);
    var hd = E("div", "fh"), ht = E("div"); ht.appendChild(E("h3", null, fltTitle(FLT))); ht.appendChild(E("p", null, L.length + "대 · 출하 빠른 순 · 줄을 누르면 그 장비 일정")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var tw = E("div", "fb"), t = E("table", "pctb fmt"), th = E("thead"), tr = E("tr");
    ["PROJECT NO.", "TYPE", "업체", "지금 공정", "다음", "출하", "남은 날"].forEach(function (h, i) { tr.appendChild(E("th", i >= 5 ? "nm" : "", h)); }); th.appendChild(tr); t.appendChild(th);
    var tb = E("tbody");
    if (!L.length) { var er = E("tr"), et = E("td", "pcempty", "조건에 맞는 장비가 없습니다"); et.colSpan = 7; er.appendChild(et); tb.appendChild(er); }
    L.forEach(function (x, i) {
      var r = x.r, k = x.k, nx = eqNext(r, idx.stages, today), now = k.nowI >= 0 && idx.stages[k.nowI] ? idx.stages[k.nowI][1] + nnWait(k) : "시작 전", dd = k.sd ? dday(k.sd) : null;
      var row = E("tr", "r" + (r[7] ? " u" : "")); row.style.setProperty("--ri", Math.min(i, 30));
      var c1 = E("td"); c1.appendChild(E("span", "pn" + (r[7] ? " u" : ""), r[0])); if (r[7]) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } row.appendChild(c1);
      row.appendChild(E("td", "ty", r[1] || "-")); row.appendChild(E("td", null, r[8] || "-")); row.appendChild(E("td", null, now));
      row.appendChild(E("td", "mut", nx && !nx.done ? nx.label + " " + md(nx.d) : "-"));
      row.appendChild(E("td", "nm", k.sd ? md(k.sd) : "-"));
      var tdd = E("td", "nm"); if (dd != null) tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "출하됨" : "D-" + dd)); else tdd.appendChild(E("span", "mut", "출하 미정")); row.appendChild(tdd);
      row.onclick = function () { eqModal(r); };
      tb.appendChild(row);
    });
    t.appendChild(tb); tw.appendChild(t); bx.appendChild(tw);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape" && !D.querySelector("#pceqm:not(.x)")) close(); }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
    xb.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  }
  function srIns(p) {
    p.innerHTML = ""; var idx = SR.idx; if (!idx) { p.appendChild(E("div", "inote ipad", "장비 목록을 불러오는 중입니다")); return; }
    var today = ymdLocal(), n = idx.rows.filter(rOk).length, ing = 0, urg = 0, un = 0;
    idx.rows.forEach(function (r) { if (!rOk(r) || venInfo(r, idx.stages, today).st === "out") return; ing++; if (r[7]) urg++; if (!r[3]) un++; });
    var s1 = iSec("동탄 장비", idx.built ? idx.built + " 기준" : ""); s1.appendChild(iRow("전체", n, "", "대")); s1.appendChild(iRow("출하 전", ing, "", "대")); s1.appendChild(iRow("출하 전 긴급", urg, urg ? "r" : "d", "대")); s1.appendChild(iRow("팀 · 담당 미지정", un, un ? "w" : "d", "대")); p.appendChild(s1);
    var s2 = iSec("바로 가기", "");
    var q0 = SRP.q || "", vs = {}; if (q0) idx.rows.forEach(function (r) { if (r[8] && normQ(r[8]).indexOf(q0) >= 0) vs[r[8]] = (vs[r[8]] || 0) + 1; });
    Object.keys(vs).forEach(function (v) { s2.appendChild(iItem(v + " 업체 현황", "장비 " + vs[v] + "대 · 진행 중 · 출하 대수", "", "", function () { openVendor(v); })); });
    s2.appendChild(iItem("업체 현황", "업체별 진행 중 · 출하 대수", "", "", function () { openVendor(""); }));
    p.appendChild(s2);
    try {   // 우선순위로 보기: 줄마다 대수 · 누르면 창으로 (출하 빠른 순)
      var s3 = iSec("우선순위로 보기", "동탄 · 출하 전"), prs = { 1: 1 }; idx.rows.forEach(function (r) { var pv = fltPR(r); if (pv > 0 && pv < 10 && r[3] !== "A") prs[pv] = 1; });
      var opts = [[0, "전체", ""]].concat(Object.keys(prs).map(Number).sort(function (a, b) { return a - b; }).map(function (pv) { return [pv, "PR." + pv, pv === 1 ? "긴급" : ""]; }));
      var cs = opts.map(function (o2) { return fltRows(idx, today, { pr: o2[0], site: "동탄", st: "pre" }).length; }), mx = Math.max.apply(null, cs.concat([1]));
      var fw = E("div", "flw");
      opts.forEach(function (o2, i) {
        var b = E("button", "flr" + (o2[0] === 1 ? " u" : "")); b.type = "button"; b.style.setProperty("--w", (cs[i] / mx * 100).toFixed(1) + "%");
        var nm = E("span", "fn"); nm.appendChild(E("b", null, o2[1])); if (o2[2]) nm.appendChild(E("em", null, o2[2])); b.appendChild(nm);
        var v = E("span", "fv"); v.appendChild(E("b", null, String(cs[i]))); v.appendChild(E("small", null, "대")); b.appendChild(v); b.appendChild(E("i"));
        b.disabled = !cs[i]; b.onclick = function () { FLT.pr = o2[0]; try { fltSave(); } catch (e) {} fltModal(idx, today); };
        fw.appendChild(b);
      });
      s3.appendChild(fw); s3.appendChild(E("div", "inote", "누르면 창이 열리고 출하 빠른 순으로 봅니다")); p.appendChild(s3);
    } catch (e) { console.error(e); }
    p.appendChild(E("div", "inote ipad", "장비명 일부(예: 373), (대체) 출하명, 담당자 이름, 업체명으로 찾습니다. 찾기를 다시 누르거나 Esc를 누르면 원래 화면으로 돌아갑니다."));
  }


  /* ───────── 14) PC 전용 표 화면 (휴대폰 카드 대신 PC 표로 처음부터 그림) ─────────
   *  수입검사 · 부적합 · 입고 불출 · FT · PJ 전환(진행 현황 · 제조 · 편집 로그) · 업체 현황 · 배치도
   *  자료 · 저장 · 서버 요청은 휴대폰과 같은 함수 그대로 (PC라서 더 부르는 요청 없음) */
  function tb0(cols) { var t = E("table", "pctb xt"), h = E("thead"), tr = E("tr"); cols.forEach(function (c) { var x = E("th", c[1] || null, c[0]); if (c[2]) x.style.width = c[2]; tr.appendChild(x); }); h.appendChild(tr); t.appendChild(h); var b = E("tbody"); t.appendChild(b); return [t, b]; }
  function td(tr, v, cls, title) { var x = E("td", cls || null); if (v != null && typeof v === "object") x.appendChild(v); else x.textContent = v == null || v === "" ? "-" : String(v); if (title) x.title = title; tr.appendChild(x); return x; }
  function pill(t, cls) { return E("span", "xp " + (cls || ""), t); }
  function fchips(list, curV, fn) { var w = E("div", "xch"); list.forEach(function (o) { if (o[3] === false) return; var b = E("button", (String(curV) === String(o[0]) ? "on" : "") + (o[4] ? " " + o[4] : "")); b.type = "button"; b.appendChild(D.createTextNode(o[1])); if (o[2] != null) b.appendChild(E("b", null, String(o[2]))); b.onclick = function () { fn(o[0]); }; w.appendChild(b); }); return w; }
  function xq(ph, val, fn, wide) { var l = E("label", "pgq" + (wide ? " w" : "")); l.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'; var i = E("input"); i.type = "search"; i.placeholder = ph; i.value = val || ""; i.setAttribute("autocomplete", "off"); i.spellcheck = false; var tm; i.oninput = function () { clearTimeout(tm); tm = setTimeout(function () { fn(i.value); }, 140); }; l.appendChild(i); return l; }
  function keepFocus(box, fn) { var a = D.activeElement, inBox = a && box.contains(a) && a.tagName === "INPUT", ph = inBox ? a.placeholder : "", cp = inBox ? a.selectionStart : 0; fn(); if (inBox) { var n = qa("input", box).filter(function (x) { return x.placeholder === ph; })[0]; if (n) { n.focus(); try { n.setSelectionRange(cp, cp); } catch (e) {} } } }
  function xmd(s) { var m = String(s || "").match(/^\d{4}-(\d{2})-(\d{2})/); return m ? (+m[1]) + "/" + (+m[2]) : (s || "-"); }
  function wrapMd(box) { box.classList.remove("mdw"); box.style.removeProperty("grid-template-columns"); }

  /* ── 수입검사 ── */
  var IP = { lf: "" };
  PGR[7] = function (p) { inIns(p); };
  function inSt(x) { return !x[14] ? (x[2] ? "urg" : "wait") : /NG/i.test(x[13] || "") || x[15] ? "ng" : "ok"; }
  var IN_ST = { urg: ["긴급 대기", "r"], wait: ["검사 대기", "w"], ng: ["NG", "r"], ok: ["완료", "g"] };
  window.renderInsp = renderInsp = function () {
    var box = $("insp"); if (!box) return; wrapMd(box);
    keepFocus(box, function () { inDraw(box); });
    inIns(pgPanel(7)); pgShow();
  };
  /* 수입검사도 동탄만 · TRACK 장비는 성남 탭 기록까지 */
  var Z4 = { n: 0, p: 0, u: 0, g: 0, l: "" };
  function inV(x) { return !x.ss || nTrk(x.e) ? x : x.ss["동탄"] || Z4; }
  function inLV(d) {
    IN.site = "동탄";
    return d.list.map(function (x) { var tk = !x.ss || nTrk(x.e), v = inV(x); return { e: x.e, n: v.n, p: v.p, u: v.u, g: v.g, l: v.l || x.l, no: tk ? x.no || 0 : (d.ngl || []).filter(function (y) { return y[18] === x.e && y[2] === "동탄" && !ngDone(y); }).length }; }).filter(function (x) { return x.n > 0 || x.no > 0; });
  }
  try { window.ngSite = ngSite = function (x) { return x[2] === "동탄" || nTrk(x[18]); }; } catch (e) {}
  function inDraw(box) {
    box.innerHTML = ""; var d = IN.data, g = E("div", "pgw");
        var hasSite = d && !d.error && d.list && d.list.some(function (x) { return x.ss; }); 
    var segS = null;
    IN.site = "동탄";
    var ngn = d && d.ngl ? d.ngl.filter(function (x) { return ngSite(x) && !ngDone(x); }).length : 0;
    var ngb = E("button", "pgbtn" + (IN.ngv ? " on" : ""), IN.ngv ? "장비별로 보기" : "NG 이력" + (ngn ? " · 조치 중 " + ngn : "")); ngb.type = "button"; ngb.onclick = function () { IN.ngv = !IN.ngv; IN.nf = ""; renderInsp(); };
    g.appendChild(pgHead("수입검사", "품질팀 수입검사 관리대장 · 올해 동탄 장비", pgRight(segS, d && d.ngl && d.ngl.length ? ngb : null)));
    box.appendChild(g);
    if (!d) { g.appendChild(E("div", "pcempty", "수입검사 자료를 불러오는 중입니다")); return; }
    if (d.error) { g.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "insp");
    if (d.notice) g.appendChild(E("div", "xnote3", d.notice));   // 📅 2026-12-20 올해 수입검사 자료가 아직 없을 때
    if (IN.ngv) { g.appendChild(inNg(d)); return; }
    var LV = inLV(d), q0 = inspKey(IN.q || "");
    (function () {   /* 🖥️ 2026-12-19 위 숫자 한 줄 (오른쪽 칸과 겹치지 않게 · 오른쪽은 NG 조치 중 목록) */
      var tP = 0, tU = 0, W = LV.filter(function (x) { return x.p > 0; }); LV.forEach(function (x) { tP += x.p; tU += x.u; });
      var top = W.slice().sort(function (a, b) { return b.p - a.p; })[0], no = (d.ngl || []).filter(function (x) { return ngSite(x) && !ngDone(x); }).length, ny = (d.ngl || []).filter(ngSite).length;
      var sx = E("div", "xs3"), add = function (lab, v, u, sub, cls) { var c = E("div", cls || ""); c.appendChild(E("span", null, lab)); var b = E("b", null, String(v)); b.appendChild(E("small", null, u)); c.appendChild(b); c.appendChild(E("em", null, sub)); sx.appendChild(c); };
      add("검사 대기", tP, "건", W.length ? "장비 " + W.length + "대" : "대기 없음");
      add("긴급 대기", tU, "건", tU ? "먼저 검사할 품목" : "없음", tU ? "xr3" : "");
      add("NG 조치 중", no, "건", "올해 NG " + ny + "건", no ? "xr3" : "");
      add("대기 많은 장비", top ? top.p : 0, "건", top ? top.e : "없음");
      g.appendChild(sx);
    })();
    var flt = function (x) { if (q0) return inspKey(x.e).indexOf(q0) >= 0; if (IP.lf === "urg") return x.u > 0; if (IP.lf === "ng") return x.g > 0 || x.no > 0; if (IP.lf === "all") return x.n > 0; return x.p > 0; };
    if (!IN.sort) IN.sort = sget("inspSort") || "new";
    var srt = function (a, b) { var nw = a.l < b.l ? 1 : a.l > b.l ? -1 : 0; if (IN.sort === "urg") return (b.u - a.u) || nw; if (IN.sort === "cnt") return (b.p - a.p) || nw; return nw || (b.u - a.u); };
    var L = LV.filter(flt).sort(srt);
    if (!IN.eq && L.length) { IN.eq = L[0].e; IN.f = "all"; IN.s = ""; inspLoadAll(IN.eq); }
    // 왼쪽: 장비 표
    var lp = E("div", "pcpane xl"), lh = E("div", "xlh");
    lh.appendChild(xq("장비명 찾기 (예: ECP324)", IN.q, function (v) { IN.q = v; renderInsp(); }));
    var cP = LV.filter(function (x) { return x.p > 0; }).length, cU = LV.filter(function (x) { return x.u > 0; }).length, cG = LV.filter(function (x) { return x.g > 0 || x.no > 0; }).length, cA = LV.filter(function (x) { return x.n > 0; }).length;
    lh.appendChild(fchips([["", "대기 있음", cP], ["urg", "긴급", cU, true, cU ? "r" : ""], ["ng", "NG", cG, true, cG ? "r" : ""], ["all", "전체", cA]], IP.lf, function (k) { IP.lf = k; renderInsp(); }));
    lp.appendChild(lh);
    var tt = tb0([["장비", "", ""], ["대기", "nm", "48px"], ["긴급", "nm", "48px"], ["NG", "nm", "44px"], [IN.sort === "cnt" ? "검사" : "최근 요청", "nm", "72px"]]);
    q("th:nth-child(5)", tt[0]).textContent = "최근 요청";
    var sh = E("div", "xsrt"); sh.appendChild(E("span", null, "정렬")); [["new", "최근 요청"], ["urg", "긴급 먼저"], ["cnt", "대기 많은"]].forEach(function (o) { var b = E("button", IN.sort === o[0] ? "on" : "", o[1]); b.type = "button"; b.onclick = function () { IN.sort = o[0]; sset("inspSort", o[0]); renderInsp(); }; sh.appendChild(b); }); lp.appendChild(sh);
    var ul3 = E("ul", "xl3");   /* 🖥️ 2026-12-19 장비 이름이 잘리지 않게 줄마다: 이름 · 완료/대기/NG 막대 · 숫자 */
    L.slice(0, 300).forEach(function (x) {
      var li = E("li", x.e === IN.eq ? "on" : ""), ok = Math.max(0, x.n - x.p - x.g), ng = x.g + x.no;
      var nb = E("b", x.u ? "u" : null, x.e); li.appendChild(nb); if (x.u) li.appendChild(E("span", "pcpr", "긴급 " + x.u));
      var bar = E("div", "xb3"), a = E("i"), w = E("s"), u = E("u"); a.style.width = (x.n ? ok / x.n * 100 : 0) + "%"; w.style.width = (x.n ? x.p / x.n * 100 : 0) + "%"; u.style.width = (x.n ? x.g / x.n * 100 : 0) + "%"; bar.appendChild(a); bar.appendChild(w); bar.appendChild(u); li.appendChild(bar);
      var sm = E("small"); if (x.p) { sm.appendChild(E("em", "xw3", "대기 " + x.p)); sm.appendChild(D.createTextNode(" · ")); } if (ng) { sm.appendChild(E("em", "xr3", "NG " + ng)); sm.appendChild(D.createTextNode(" · ")); } sm.appendChild(D.createTextNode("완료 " + ok + " / " + x.n + " · 요청 " + inspDate(x.l))); li.appendChild(sm);
      li.title = x.e + " · 누르면 오른쪽에 검사 목록"; li.onclick = function () { IN.eq = x.e; IN.f = "all"; IN.s = ""; inspLoadAll(x.e); renderInsp(); };
      ul3.appendChild(li);
    });
    var lw = E("div", "xls"); if (L.length) lw.appendChild(ul3); else lw.appendChild(E("div", "pcempty", q0 ? "'" + IN.q + "' 장비의 수입검사가 없습니다" : "해당하는 장비가 없습니다")); lp.appendChild(lw);
    // 오른쪽: 고른 장비 검사 표
    var rp = E("div", "pcpane xr"); inDet(rp, d);
    var body = E("div", "xg"); body.appendChild(lp); body.appendChild(rp); g.appendChild(body);
  }
  function inDet(rp, d) {
    var eq = IN.eq; if (!eq) { var z = E("div", "mdz"); z.appendChild(E("b", null, "장비를 고릅니다")); z.appendChild(E("span", null, "왼쪽 표에서 장비를 누르면 검사 목록이 나옵니다")); rp.appendChild(z); return; }
    var st = nTrk(eq) ? "" : "동탄", all = IN.rows[eq], sum0 = inspSum(eq), sum = st && sum0.ss ? sum0.ss[st] || { n: 0, p: 0, u: 0, g: 0 } : sum0;
    var wr = (d.wait && d.wait[eq]) || (Array.isArray(all) ? all.filter(function (x) { return !x[14]; }) : []);
    var A = Array.isArray(all) ? all : wr; if (st) A = A.filter(function (x) { return x[0] === st; });
    var hd = E("div", "xrh"), ht = E("div"); ht.appendChild(E("h3", null, eq));
    ht.appendChild(E("span", null, "검사 " + sum.n + "건 · 대기 " + sum.p + (sum.u ? " · 긴급 " + sum.u : "") + (sum.g ? " · NG " + sum.g : "") + (st ? " · " + st + "만" : ""))); hd.appendChild(ht);
    var ac = E("div", "xra"); var b1 = E("button", "pgbtn", "공정 보기"); b1.type = "button"; b1.onclick = function () { openEquip(eq); }; ac.appendChild(b1);
    var b2 = E("button", "pgbtn p", "부적합 처리 요청"); b2.type = "button"; b2.onclick = function () { pcGo(8); nfOpen(eq); renderNc(); }; ac.appendChild(b2); hd.appendChild(ac); rp.appendChild(hd);
    var C = { all: A.length, wait: 0, urg: 0, ng: 0, ok: 0 }; A.forEach(function (x) { var k = inSt(x); C[k]++; if (k === "urg") C.wait++; });
    if (A.length) { var pb = E("div", "xp3"), pi = E("i"), ps = E("s"), pu = E("u"); pi.style.width = (C.ok / A.length * 100) + "%"; ps.style.width = (C.wait / A.length * 100) + "%"; pu.style.width = (C.ng / A.length * 100) + "%"; pb.appendChild(pi); pb.appendChild(ps); pb.appendChild(pu); rp.appendChild(pb);
      var lg = E("div", "xg3"); [["완료", C.ok, "xg3g"], ["검사 대기", C.wait, "xg3w"], ["NG", C.ng, "xg3r"], ["전체", C.all, ""]].forEach(function (z) { var sp = E("span", z[2]); sp.appendChild(D.createTextNode(z[0])); sp.appendChild(E("b", null, String(z[1]))); lg.appendChild(sp); }); rp.appendChild(lg); }   /* 🖥️ 2026-12-19 완료 · 대기 · NG 한눈에 */
    if (!C[IN.f] && IN.f !== "all") IN.f = "all";
    var tb = E("div", "xrt"); tb.appendChild(fchips([["all", "전체", C.all], ["wait", "검사 대기", C.wait, true, C.wait ? "w" : ""], ["urg", "긴급", C.urg, !!C.urg, "r"], ["ng", "NG", C.ng, !!C.ng, "r"], ["ok", "완료", C.ok, !!C.ok, ""]], IN.f, function (k) { IN.f = k; renderInsp(); }));
    tb.appendChild(xq("PART NO. · 품명 · 업체", IN.s, function (v) { IN.s = v; renderInsp(); })); rp.appendChild(tb);
    var Q = zq(IN.s), L = A.filter(function (x) { var k = inSt(x); if (IN.f === "wait" && !(k === "wait" || k === "urg")) return false; if (IN.f !== "all" && IN.f !== "wait" && k !== IN.f) return false; return zhit(Q, [x[6], x[7], x[9], x[10], x[5], x[4], x[3], x[11]].join(" ")); });
    var od = { urg: 0, wait: 1, ng: 2, ok: 3 }; L.sort(function (a, b) { return (od[inSt(a)] - od[inSt(b)]) || (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0); });
    var t = tb0([["요청일", "", "58px"], ["PART NO.", ""], ["품명 · 품목", ""], ["수량", "nm", "44px"], ["업체", ""], ["검사", ""], ["결과", "", "64px"]].concat(st ? [] : [["사업장", "", "56px"]]));   // 동탄 장비는 모두 동탄이라 사업장 칸 뺌 (TRACK 장비만 표시)
    var GN = { urg: "긴급 대기", wait: "검사 대기", ng: "NG", ok: "완료" }, lastG = "", ncol = st ? 7 : 8;   /* 2026-12-19 좁은 칸에서도 안 잘리게: 품목은 품명 아래 · 검사자와 완료일은 한 칸 · 의뢰는 장비 머리에 */
    L.forEach(function (x) { var k = inSt(x); if (k !== lastG) { lastG = k; var grr = E("tr", "xgr"), gtd = E("td", null, GN[k] + " " + L.filter(function (z) { return inSt(z) === k; }).length + "건"); gtd.colSpan = ncol; grr.appendChild(gtd); t[1].appendChild(grr); } var tr = E("tr", "z-" + k); td(tr, inspDate(x[1]), "mut"); td(tr, x[6], "pn", x[6]); var pm = E("div", "xpm"); pm.appendChild(E("span", null, x[7] || "-")); if (x[10]) pm.appendChild(E("small", null, x[10])); td(tr, pm, "xw"); td(tr, x[8], "nm"); td(tr, x[9]); td(tr, x[11] ? x[11] + (x[12] ? " · " + inspDate(x[12]) : "") : "", "mut"); var rz = x[15] || x[13] || ""; td(tr, rz ? rz : pill(IN_ST[k][0], IN_ST[k][1]), /NG/i.test(rz) ? "r b" : rz ? "g b" : ""); if (!st) td(tr, x[0], "mut"); t[1].appendChild(tr); });
    var w = E("div", "xrs"); if (L.length) w.appendChild(t[0]); else w.appendChild(E("div", "pcempty", all === "ld" || all == null ? "검사 목록을 받는 중입니다" : "해당하는 검사가 없습니다")); rp.appendChild(w);
    if (!Array.isArray(all)) rp.appendChild(E("div", "xnote", all && all.err ? "완료 기록을 받지 못했습니다 · " + all.err : "검사 대기만 먼저 보입니다 · 완료 기록을 받는 중입니다"));
    var EN = (d.ngl || []).filter(function (x) { return x[18] === eq && (!st || x[2] === st); }).sort(ngSort);
    if (EN.length) { rp.appendChild(E("div", "xsub", "이 장비 NG 이력 " + EN.length + "건")); rp.appendChild(ngTable(EN, false)); }
  }
  function ngTable(L, showEq) {
    var t = tb0([["상태", "", "70px"], ["등록일", "", "58px"]].concat(showEq ? [["장비", ""]] : [], [["품번", ""], ["품명", ""], ["업체", ""], ["NG", "nm", "40px"], ["불량유형", ""], ["불량내용", ""], ["조치", ""], ["조치완료", "", "62px"], ["재검사", ""]]));
    L.forEach(function (x) { var dn = ngDone(x), tr = E("tr", showEq ? "r" : ""); td(tr, pill(dn ? "완료" : x[17] || "조치 중", dn ? "g" : "r")); td(tr, inspDate(x[1]), "mut"); if (showEq) td(tr, x[18], "pn"); td(tr, x[5], "pn"); td(tr, x[6], "xw"); td(tr, x[7]); td(tr, x[10], "nm"); td(tr, x[12]); td(tr, x[13], "xw"); td(tr, x[14], "xw"); td(tr, x[15] ? inspDate(x[15]) : "", "mut"); td(tr, x[16], /NG/i.test(x[16] || "") ? "r b" : "");
      if (showEq && x[18]) tr.onclick = function () { IN.ngv = false; IN.eq = x[18]; IN.f = "all"; inspLoadAll(x[18]); renderInsp(); };
      t[1].appendChild(tr); });
    var w = E("div", "xrs"); w.appendChild(t[0]); return w;
  }
  function inNg(d) {
    var A = (d.ngl || []).filter(ngSite), open = A.filter(function (x) { return !ngDone(x); }); if (!IN.nf) IN.nf = open.length ? "open" : "all";
    var p = E("div", "pcpane xr"), tb = E("div", "xrt");
    tb.appendChild(fchips([["open", "조치 중", open.length, true, open.length ? "r" : ""], ["done", "완료", A.length - open.length], ["all", "전체", A.length]], IN.nf, function (k) { IN.nf = k; renderInsp(); }));
    tb.appendChild(xq("장비 · 품번 · 품명 · 업체 · 불량유형", IN.ns, function (v) { IN.ns = v; renderInsp(); }, true)); p.appendChild(tb);
    var Q = zq(IN.ns || ""), src = IN.nf === "open" ? open : IN.nf === "done" ? A.filter(ngDone) : A;
    var L = src.filter(function (x) { return zhit(Q, [x[18], x[4], x[5], x[6], x[7], x[12], x[13], x[14], x[0]].join(" ")); }).sort(ngSort);
    if (!L.length) p.appendChild(E("div", "pcempty", "해당하는 NG가 없습니다")); else p.appendChild(ngTable(L.slice(0, 500), true));
    p.appendChild(E("div", "xnote", "품질팀 수입검사 NG 이력 · B팀 장비 기준 · 줄을 누르면 그 장비 수입검사로 갑니다"));
    return p;
  }
  function inIns(p) {
    p.innerHTML = ""; var d = IN.data; if (!d || d.error || !d.list) { p.appendChild(E("div", "inote ipad", d && d.error ? d.error : "불러오는 중입니다")); return; }
    var LV = inLV(d), t = { p: 0, u: 0, g: 0 }; LV.forEach(function (x) { t.p += x.p; t.u += x.u; t.g += x.g; });
    var NO = (d.ngl || []).filter(function (x) { return ngSite(x) && !ngDone(x); }).sort(ngSort), s1 = iSec("NG 조치 중", NO.length + "건");   /* 🖥️ 2026-12-19 숫자는 화면 위 한 줄로 · 여기는 NG 조치 중 내역 */
    if (!NO.length) s1.appendChild(E("div", "inote", "조치 중인 NG가 없습니다"));
    NO.forEach(function (x) { s1.appendChild(iItem((x[18] || x[4]) + " · " + (x[6] || x[5] || ""), (x[13] || x[12] || "불량 내용 없음") + " · " + inspDate(x[1]) + (x[7] ? " · " + x[7] : ""), x[17] || "조치 중", "u", function () { IN.ngv = false; IN.eq = x[18] || x[4]; IN.f = "all"; inspLoadAll(IN.eq); renderInsp(); })); });
    p.appendChild(s1);
    var s2 = iSec("긴급 대기 장비", ""), U = LV.filter(function (x) { return x.u > 0; }).sort(function (a, b) { return b.u - a.u; });
    if (!U.length) s2.appendChild(E("div", "inote", "긴급 대기가 없습니다"));
    U.slice(0, 12).forEach(function (x) { s2.appendChild(iItem(x.e, "대기 " + x.p + "건 · 최근 요청 " + inspDate(x.l), "긴급 " + x.u, "u" + (x.e === IN.eq ? " on" : ""), function () { IN.ngv = false; IN.eq = x.e; IN.f = "all"; inspLoadAll(x.e); renderInsp(); })); });
    p.appendChild(s2);
    p.appendChild(E("div", "inote ipad", "검사가 다 끝난 장비는 '전체'를 누르거나 장비명으로 찾으면 나옵니다 (띄어쓰기 · 하이픈 상관없이). 품질팀 수입검사 관리대장 기준 · 10분마다 새로 받습니다."));
  }

  /* ── 부적합 ── */
  var NP = { lf: "" };
  PGR[8] = function (p) { ncIns(p); };
  window.renderNc = renderNc = function () {
    var box = $("nc"); if (!box) return; wrapMd(box);
    keepFocus(box, function () { ncDraw(box); });
    ncIns(pgPanel(8)); pgShow();
  };
  function ncL(d) { var k = bKey(); if (d._bl && d._bk === k) return d._bl; var v = (d.list || []).filter(function (x) { return nOk(x.e) !== false; }); try { Object.defineProperty(d, "_bl", { value: v, writable: true, configurable: true }); Object.defineProperty(d, "_bk", { value: k, writable: true, configurable: true }); } catch (e) {} return v; }
  function ncDraw(box) {
    box.innerHTML = ""; var d = NC.data, g = E("div", "pgw");
    var fb = E("button", "pgbtn p", NC.form ? "부적합 목록으로" : "처리 요청 작성"); fb.type = "button"; fb.onclick = function () { if (NC.form) { NC.form = false; renderNc(); } else nfOpen(NC.eq || ""); if (NC.form) renderNc(); };
    g.appendChild(pgHead("부적합", "품질팀 공정별 부적합 관리대장 · 처리 현황", pgRight(fb))); box.appendChild(g);
    if (NC.form) { var fp = E("div", "pcpane xform"); try { nfForm(fp); } catch (e) { console.error(e); } qa(".ib", fp).forEach(function (b) { if (/목록/.test(b.textContent)) b.parentNode.removeChild(b); }); g.appendChild(fp); if (d && !d.error) $("upd").textContent = updTxt(d, "nc"); return; }
    if (!d) { g.appendChild(E("div", "pcempty", "부적합 자료를 불러오는 중입니다")); return; }
    if (d.error) { g.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "nc");
    var q0 = inspKey(NC.q || ""), base = function (x) { return x.c != null ? x.c : x.p > 0; };
    var flt = function (x) { if (q0) return inspKey(x.e).indexOf(q0) >= 0; if (NP.lf === "pend") return x.p > 0; if (NP.lf === "all") return true; return base(x); };
    if (!NC.sort) NC.sort = sget("ncSort") || "new";
    var srt = function (a, b) { var nw = a.l < b.l ? 1 : a.l > b.l ? -1 : 0; if (NC.sort === "ship") { var sa = a.s || "9999", sb = b.s || "9999"; return (sa < sb ? -1 : sa > sb ? 1 : 0) || nw; } if (NC.sort === "cnt") return (b.p - a.p) || nw; return nw || (b.p - a.p); };
    var L = ncL(d).filter(flt).sort(srt);
    if (!NC.eq && L.length) { NC.eq = L[0].e; if (!(NC.data.wait && NC.data.wait[NC.eq])) ncLoadAll(NC.eq); }
    var lp = E("div", "pcpane xl"), lh = E("div", "xlh");
    lh.appendChild(xq("장비명 찾기 (예: CC04-164)", NC.q, function (v) { NC.q = v; renderNc(); }));
    lh.appendChild(fchips([["", "출하 전 · 최근 " + (d.days || 30) + "일", ncL(d).filter(base).length], ["pend", "미처리 전체", ncL(d).filter(function (x) { return x.p > 0; }).length], ["all", "전체", ncL(d).length]], NP.lf, function (k) { NP.lf = k; renderNc(); }));
    lp.appendChild(lh);
    var sh = E("div", "xsrt"); sh.appendChild(E("span", null, "정렬")); [["new", "최근 발생"], ["ship", "출하 빠른"], ["cnt", "미처리 많은"]].forEach(function (o) { var b = E("button", NC.sort === o[0] ? "on" : "", o[1]); b.type = "button"; b.onclick = function () { NC.sort = o[0]; sset("ncSort", o[0]); renderNc(); }; sh.appendChild(b); }); lp.appendChild(sh);
    var td0 = ymdLocal(), tt = tb0([["장비", ""], ["미처리", "nm", "56px"], ["전체", "nm", "44px"], ["최근 발생", "nm", "70px"], ["출하", "nm", "56px"]]);
    L.slice(0, 300).forEach(function (x) { var tr = E("tr", "r" + (x.e === NC.eq ? " sel" : "")); td(tr, x.e, "pn"); td(tr, x.p || "\u00a0", "nm" + (x.p ? " r b" : "")); td(tr, x.n, "nm mut"); td(tr, /^\d{4}-/.test(String(x.l)) ? xmd(x.l) : ncShow(x.l), "nm mut"); td(tr, x.s ? (+x.s.slice(5, 7)) + "/" + (+x.s.slice(8, 10)) : "-", "nm" + (x.s && x.s < td0 ? " mut" : ""), x.s ? (x.s >= td0 ? "출하 예정" : "출하") : ""); tr.onclick = function () { NC.eq = x.e; NC.showDone = false; ncLoadAll(x.e); renderNc(); }; tt[1].appendChild(tr); });
    var lw = E("div", "xls"); if (L.length) lw.appendChild(tt[0]); else lw.appendChild(E("div", "pcempty", q0 ? "'" + NC.q + "' 장비의 부적합이 없습니다" : "최근 미처리 부적합이 없습니다")); lp.appendChild(lw);
    var rp = E("div", "pcpane xr"); ncDet(rp, d);
    var body = E("div", "xg"); body.appendChild(lp); body.appendChild(rp); g.appendChild(body);
  }
  function ncDet(rp, d) {
    var eq = NC.eq; if (!eq) { var z = E("div", "mdz"); z.appendChild(E("b", null, "장비를 고릅니다")); z.appendChild(E("span", null, "왼쪽 표에서 장비를 누르면 부적합 기록이 나옵니다")); rp.appendChild(z); return; }
    var all = NC.rows[eq], sum = ncSum(eq), wr = (d.wait && d.wait[eq]) || (Array.isArray(all) ? all.filter(function (x) { return !x[0]; }) : []), A = Array.isArray(all) ? all : wr;
    var hd = E("div", "xrh"), ht = E("div"); ht.appendChild(E("h3", null, eq)); ht.appendChild(E("span", null, "부적합 " + sum.n + "건 · 미처리 " + sum.p + " · 처리 완료 " + (sum.n - sum.p))); hd.appendChild(ht);
    var ac = E("div", "xra"); var b1 = E("button", "pgbtn", "공정 보기"); b1.type = "button"; b1.onclick = function () { openEquip(eq); }; ac.appendChild(b1); var b2 = E("button", "pgbtn p", "이 장비로 처리 요청"); b2.type = "button"; b2.onclick = function () { nfOpen(eq); renderNc(); }; ac.appendChild(b2); hd.appendChild(ac); rp.appendChild(hd);
    if (!NP.f) NP.f = "all"; var tmd = (function () { var t = (H.meta && H.meta.today) || ymdLocal(); return t.slice(5, 7) + "/" + t.slice(8, 10); })();
    var late = function (x) { var f = ncMd(x[3]); return !x[0] && f && f < tmd; };
    var C = { all: A.length, p: A.filter(function (x) { return !x[0]; }).length, late: A.filter(late).length }; C.ok = A.length - C.p;
    var tb = E("div", "xrt"); tb.appendChild(fchips([["all", "전체", C.all], ["p", "미처리", C.p, true, C.p ? "r" : ""], ["late", "재납일 지남", C.late, !!C.late, "r"], ["ok", "처리 완료", C.ok, !!C.ok]], NP.f, function (k) { NP.f = k; renderNc(); }));
    tb.appendChild(xq("품명 · 품번 · 업체 · 불량", NP.s, function (v) { NP.s = v; renderNc(); })); rp.appendChild(tb);
    var Q = zq(NP.s || ""), L = A.filter(function (x) { if (NP.f === "p" && x[0]) return false; if (NP.f === "ok" && !x[0]) return false; if (NP.f === "late" && !late(x)) return false; return zhit(Q, [x[5], x[6], x[8], x[9], x[12], x[1], x[13]].join(" ")); });
    L.sort(function (a, b) { return ((a[0] ? 1 : 0) - (b[0] ? 1 : 0)) || (late(b) - late(a)) || (ncMd(b[2]) < ncMd(a[2]) ? -1 : 1); });
    var t = tb0([["상태", "", "70px"], ["발생일", "", "56px"], ["재납 · 조치일", "", "70px"], ["품명 / 위치", ""], ["품번", ""], ["수량", "nm", "44px"], ["귀책업체", ""], ["불량", ""], ["불량내용", ""], ["조치사항", ""], ["발견 · 담당", ""], ["NO.", "", "50px"]]);
    L.forEach(function (x) { var lt = late(x), tr = E("tr", lt ? "xlate" : ""); td(tr, pill(x[0] ? "처리 완료" : lt ? "재납일 지남" : "미처리", x[0] ? "g" : "r")); td(tr, ncShow(x[2]), "mut"); td(tr, ncShow(x[3]), lt ? "r b" : "mut"); td(tr, x[5], "xw b"); td(tr, x[6], "pn"); td(tr, x[7], "nm"); td(tr, x[8]); td(tr, x[9]); td(tr, x[12], "xw"); td(tr, x[1], "xw"); td(tr, [x[10], x[11]].filter(Boolean).join(" · "), "mut"); td(tr, x[14], "mut"); t[1].appendChild(tr); });
    var w = E("div", "xrs"); if (L.length) w.appendChild(t[0]); else w.appendChild(E("div", "pcempty", all === "ld" || all == null ? "부적합 기록을 받는 중입니다" : "해당하는 기록이 없습니다")); rp.appendChild(w);
    if (!Array.isArray(all)) rp.appendChild(E("div", "xnote", all && all.err ? "처리 완료 기록을 받지 못했습니다 · " + all.err : "미처리만 먼저 보입니다 · 처리 완료 기록을 받는 중입니다"));
  }
  function ncIns(p) {
    p.innerHTML = ""; var d = NC.data; if (!d || d.error || !d.list) { p.appendChild(E("div", "inote ipad", d && d.error ? d.error : "불러오는 중입니다")); return; }
    var s1 = iSec("부적합 현황", "출하 전 · 최근 " + (d.days || 30) + "일");
    var nl = ncL(d), cut = nl.length !== d.list.length, pd = cut ? nl.reduce(function (a, x) { return a + (x.p || 0); }, 0) : d.pend; s1.appendChild(iRow("미처리", pd, pd ? "r" : "d", "건")); if (!cut) { s1.appendChild(iRow("업체반출", d.out, "", "건")); s1.appendChild(iRow("재납일 지남", d.late, d.late ? "r" : "d", "건")); } s1.appendChild(iRow("대기 장비", ncL(d).filter(function (x) { return x.c != null ? x.c : x.p > 0; }).length, "", "대"));
    p.appendChild(s1);
    var s2 = iSec("미처리 많은 장비", ""), M = ncL(d).filter(function (x) { return x.p > 0; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 10);
    if (!M.length) s2.appendChild(E("div", "inote", "미처리가 없습니다"));
    M.forEach(function (x) { s2.appendChild(iItem(x.e, "전체 " + x.n + "건 · 최근 " + ncShow(x.l), "미처리 " + x.p, "u" + (x.e === NC.eq ? " on" : ""), function () { NC.form = false; NC.eq = x.e; ncLoadAll(x.e); renderNc(); })); });
    p.appendChild(s2);
    p.appendChild(E("div", "inote ipad", "출하한 장비 · 처리 끝난 장비는 '전체'를 누르거나 장비명으로 찾으면 나옵니다. 품질팀 공정별 부적합 관리대장 '부적합 처리현황' · B팀 장비 기준 · 10분마다 새로 받습니다."));
  }

  /* ── 입고 · 불출 (자재팀 입출고 현황판처럼 한 장 표) ── */
  var MP = { pf: {}, hov: 0 };
  PGR[9] = function (p) { p.innerHTML = ""; };
  window.renderMat = renderMat = function () {
    var box = $("mat"); if (!box) return; wrapMd(box);
    keepFocus(box, function () { mtDraw(box); });
    pgShow();
    if (!MT.list && !MT.ld && !MT.lt) loadMatList(false);
    mtPre();
  };
  function mtPre(nMax) {   // 오늘 · 내일 일정 장비 3대를 뒤에서 미리 받아 둠 → 누르면 바로
    if (MP.pfing || !MT.list) return; var c = mtSug().slice(0, nMax || 6).map(function (x) { return x[0]; }).filter(function (p) { var d = MT.data[p], c0 = d && d.t > 1 ? d.t : ((cget("mt_" + p) || {}).t || 0); return !(d && d.ld) && Date.now() - c0 > MT_FRESH; });
    if (!c.length) return; MP.pfing = true;
    var run = 0, nx = function () { var p = c.shift(); if (!p) { if (--run <= 0) MP.pfing = false; return; } bgRun(function () { return loadMatTab(p, false); }).then(function () { setTimeout(nx, 150); }, function () { setTimeout(nx, 150); }); };   // ⚡ 2026-12-08 미리 받기는 뒤로 (장비를 누르면 그 요청이 먼저)
    setTimeout(function () { run = Math.min(3, c.length); for (var k = 0; k < run; k++) nx(); }, 300);   // 오늘 · 내일 일정 장비를 3개씩 나란히 미리 받음
  }
  setTimeout(function () {   // 앱을 켜고 15초 뒤(화면이 다 뜬 뒤) 오늘 · 내일 일정 장비 6대 품목을 미리 받아 둠 → 입고 불출을 열면 바로
    try { if (!appOn() || viewOnly()) return; var go2 = function () { if (MT.list) mtPre(3); }; if (MT.list) go2(); else if (!MT.ld) { var p = loadMatList(false); if (p && p.then) p.then(go2); } } catch (e) {}
  }, 40000);   // 2026-12-04: 15초 · 6대 → 40초 · 3대 (켤 때 서버에 한꺼번에 몰리지 않게)
  function mtIn(n) { if (!MT.list) return ""; var k = nfPrjKey(n), i; for (i = 0; i < MT.list.length; i++) if (nfPrjKey(MT.list[i]) === k) return MT.list[i]; var c = (String(n || "").toUpperCase().match(/[A-Z]{2}\d{2}-\d{3}/) || [])[0]; if (c) { c = nfPrjKey(c); for (i = 0; i < MT.list.length; i++) if (nfPrjKey(MT.list[i]).indexOf(c) === 0) return MT.list[i]; } return ""; }
  function mtSug() {
    var seen = {}, out = [];
    [[bS(store[0]), "오늘"], [bS(store[1]), "내일"]].forEach(function (x) { var d = x[0]; if (!d || !d.stages) return; d.stages.forEach(function (st) { (st.items || []).forEach(function (it) { var p = mtIn(it.n); if (p && !seen[p]) { seen[p] = 1; out.push([p, x[1] + " · " + st.label]); } }); }); });
    var rc = []; try { rc = JSON.parse(sget("matRecent") || "[]"); } catch (e) {} rc.forEach(function (p) { if (!seen[p] && MT.list && MT.list.indexOf(p) >= 0) { seen[p] = 1; out.push([p, "최근 본 장비"]); } });
    return out;
  }
  function mtSum(p) { var d = MT.data[p], c = d && d.rows ? d : cget("mt_" + p); if (!c || !c.rows) return ""; var w = c.rows.filter(mtWait).length; return (w ? "미입고 " + w : "전부 입고") + " · " + c.rows.length + "품목"; }
  function mtPick() {
    var w = E("div", "xpk"), i = E("input"); i.type = "search"; i.placeholder = "장비 찾기 (예: 159, HJ92, MISC)"; i.setAttribute("autocomplete", "off"); i.spellcheck = false; i.value = MT.pq || "";
    var dd = E("div", "xpd"), l = E("label", "pgq w"); l.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'; l.appendChild(i); w.appendChild(l); w.appendChild(dd);
    var open = function (o) { w.classList.toggle("on", o); };
    var fill = function () {
      dd.innerHTML = ""; var k = nfPrjKey(i.value), rows = [];
      if (!MT.list) { dd.appendChild(E("div", "xpe", MT.err || "장비 목록을 받는 중입니다")); return; }
      if (!k) { mtSug().slice(0, 14).forEach(function (x) { rows.push([mtDisp(x[0]), x[0], "", x[1]]); }); if (!rows.length) dd.appendChild(E("div", "xpe", "장비명을 몇 글자만 칩니다 · 전체 " + MT.list.length + "대")); }
      else { MT.list.filter(function (p) { return nfPrjKey(p).indexOf(k) >= 0 || k.indexOf(nfPrjKey(p)) === 0; }).slice(0, 40).forEach(function (p) { mtEntries(p).forEach(function (x) { rows.push([x[0], x[1], x[2], ""]); }); }); if (!rows.length) dd.appendChild(E("div", "xpe", "'" + i.value + "' 장비가 없습니다")); }
      if (!k && rows.length) dd.appendChild(E("div", "xph", "오늘 · 내일 일정 · 최근 본 장비"));
      rows.forEach(function (x, j) {
        var b = E("button", "xpo" + (j === 0 && k ? " hi" : "")); b.type = "button"; b.appendChild(E("b", null, x[0])); b.appendChild(E("span", null, [x[2], x[3], mtSum(x[1])].filter(Boolean).join(" · ")));
        b.onmouseenter = function () { clearTimeout(MP.hov); MP.hov = setTimeout(function () { var d = MT.data[x[1]]; if (!(d && (d.ld || (d.t && Date.now() - d.t < MT_FRESH)))) bgRun(function () { return loadMatTab(x[1], false); }); }, 220); };   // 마우스를 올리면 미리 받음
        b.onmousedown = function (e) { e.preventDefault(); MT.pq = ""; MP.picked = Date.now(); open(false); try { i.blur(); } catch (eB) {} openMat(x[1], x[2]); };
        dd.appendChild(b);
      });
    };
    i.onfocus = function () { if (Date.now() - (MP.picked || 0) < 1500) return; fill(); open(true); };   // 고른 직후 다시 그릴 때 목록이 또 열리지 않게
    i.onblur = function () { setTimeout(function () { open(false); }, 120); };   // 2026-12-01 이 줄이 위 설명 뒤에 붙어 주석이 되는 바람에 목록이 안 닫혔음
    var outside = function (e) { if (!w.isConnected) { D.removeEventListener("pointerdown", outside, true); return; } if (!w.contains(e.target)) open(false); };   // 빈 곳을 누르면 닫힘
    D.addEventListener("pointerdown", outside, true);
    i.oninput = function () { MT.pq = i.value; fill(); open(true);
      clearTimeout(MP.nar); MP.nar = setTimeout(function () {   // 몇 글자 쳐서 후보가 3대 이하로 좁혀지면 누르기 전에 미리 받음 (누르면 바로 뜸)
        var k = nfPrjKey(i.value); if (!k || !MT.list) return; var L = MT.list.filter(function (p) { return nfPrjKey(p).indexOf(k) >= 0 || k.indexOf(nfPrjKey(p)) === 0; });
        if (L.length && L.length <= 3) L.forEach(function (p) { var d = MT.data[p]; if (!(d && (d.ld || (d.t && Date.now() - d.t < MT_FRESH)))) bgRun(function () { return loadMatTab(p, false); }); });
      }, 350); };
    i.onkeydown = function (e) { if (e.key === "Enter") { var b = q(".xpo", dd); if (b) b.onmousedown(e); } if (e.key === "Escape") { i.blur(); } };
    return w;
  }
  function mtDraw(box) {
    box.innerHTML = ""; var g = E("div", "pgw"), d = MT.prj ? MT.data[MT.prj] || {} : null;
    var eb = null; if (MT.prj) { eb = E("button", "pgbtn", "공정 보기"); eb.type = "button"; eb.onclick = function () { openEquip(MT.prj); }; }
    g.appendChild(pgHead("입고 · 불출", "자재팀 입출고 현황 · 장비별 품목" + (MT.list ? " · " + MT.list.length + "대" : ""), pgRight(mtPick(), eb))); box.appendChild(g);
    if (!MT.prj) {
      var p0 = E("div", "pcpane xmh"), sg = MT.list ? mtSug() : [];
      p0.appendChild(E("h3", null, "장비를 고릅니다")); p0.appendChild(E("p", null, "위 찾기 칸에 장비명을 몇 글자만 칩니다. 오늘 · 내일 일정 장비는 미리 받아 두어 누르면 바로 나옵니다."));
      var gl = E("div", "xmc"); sg.slice(0, 16).forEach(function (x) { var b = E("button"); b.type = "button"; b.appendChild(E("b", null, x[0])); b.appendChild(E("span", null, x[1])); var s = mtSum(x[0]); b.appendChild(E("em", s ? (/미입고/.test(s) ? "w" : "g") : "", s || "눌러서 확인")); b.onclick = function () { openMat(x[0]); }; b.onmouseenter = function () { var dd = MT.data[x[0]]; if (!(dd && (dd.ld || (dd.t && Date.now() - dd.t < MT_FRESH)))) loadMatTab(x[0], false); }; gl.appendChild(b); });
      if (sg.length) p0.appendChild(gl); else p0.appendChild(E("div", "pcempty", MT.err || (MT.list ? "오늘 · 내일 일정 장비가 없습니다" : "장비 목록을 받는 중입니다")));
      g.appendChild(p0); return;
    }
    var p = E("div", "pcpane xmt");
    if (!d.rows) { p.appendChild(E("div", "xmtl", d.err ? d.err : MT.prj + " 품목을 자재팀에서 받는 중입니다")); if (!d.err) { var sk = E("div", "xsk"); for (var s = 0; s < 10; s++) sk.appendChild(E("i")); p.appendChild(sk); } g.appendChild(p); return; }
    $("upd").textContent = (d.at ? d.at + " 기준" : "") + (d.ld ? " · 새로 확인 중" : "");
    var R = d.rows, TB = (d.tabs || []).map(function (t) { return mtTabInfo(t, MT.prj); }), hasIx = R.some(function (r) { return r[11] !== "" && r[11] != null; });
    if (MT.tabT) { if (TB.length > 1 && hasIx) for (var ti = 0; ti < TB.length; ti++) if (TB[ti].t === MT.tabT) { MT.tab = String(ti); break; } MT.tabT = ""; }
    if (MT.tab !== "" && (!hasIx || !TB[+MT.tab])) MT.tab = "";
    var SC = { all: R.length, wait: 0, part: 0, done: 0, rel: 0, over: 0, cw: 0, nc: 0 };
    R.forEach(function (r) { var st = mtStat(r); if (st === "wait" || st === "part") SC.wait++; if (st === "part") SC.part++; if (st === "cw") SC.cw++; else if (st !== "wait" && st !== "part") SC.done++; if (st === "o1" || st === "o3") SC.rel++; if (st === "over") SC.over++; if (r[17]) SC.nc++; });
    var top = E("div", "xmth"), tt = E("div", "xmtt"); tt.appendChild(E("h3", null, TB.length === 1 ? mtName(mtDisp(MT.prj), TB[0].t) : mtDisp(MT.prj))); tt.appendChild(E("span", null, TB.length ? TB.map(function (x) { return x.t || x.n; }).join(" · ") : "")); top.appendChild(tt);
    top.appendChild(fchips([["all", "전체", SC.all], ["wait", "미입고", SC.wait, true, SC.wait ? "r" : ""], ["part", "부분입고", SC.part], ["done", "입고완료", SC.done], ["rel", "불출완료", SC.rel], ["over", "초과입고", SC.over, !!SC.over], ["cw", "공용자재", SC.cw, !!SC.cw], ["nc", "부적합 진행", SC.nc, !!SC.nc, "r"]], MT.f, function (k) { MT.f = k; renderMat(); }));
    p.appendChild(top);
    var bar = E("div", "xmtb");
    var n3 = R.filter(function (r) { return mtFac(r, "3공장"); }).length, n1 = R.filter(function (r) { return mtFac(r, "1공장"); }).length;
    bar.appendChild(pgSeg([["", "전체", R.length], ["3공장", "3공장", n3], ["1공장", "1공장", n1]], MT.fac || "", function (k) { MT.fac = k; renderMat(); }));
    if (TB.length > 1 && hasIx) bar.appendChild(pgSeg([["", "모든 TYPE"]].concat(TB.map(function (x, i) { return [String(i), (x.t || x.n)]; })), MT.tab, function (k) { MT.tab = k; renderMat(); }));
    var nOz = R.filter(mtOut).length; if (nOz) bar.appendChild(pgSeg([["", "외주조립 포함"], ["no", "빼고"], ["only", "외주조립만", nOz]], MT.oz || "", function (k) { MT.oz = k; renderMat(); }));
    bar.appendChild(xq("품번 · 품명 · 업체 · 발주번호 (/ 로 여러 조건)", MT.s, function (v) { MT.s = v; renderMat(); }, true));
    var lg = E("div", "xlg"); [["part", "부분입고"], ["done", "입고완료"], ["over", "초과입고"], ["o1", "1공장 불출완료"], ["o3", "3공장 불출완료"], ["cw", "공용자재 부분불출"]].forEach(function (o) { lg.appendChild(E("span", "z-" + o[0], o[1])); }); [["erp", "ERP 종결"], ["sup", "사급"], ["nc", "부적합 (빨간 테두리)"], ["sn", "성남 입고 (노란 테두리)"]].forEach(function (o) { lg.appendChild(E("em", "zb " + o[0], o[1])); }); bar.appendChild(lg);
    p.appendChild(bar);
    var ws = zq(MT.s), L = R.filter(function (r) {
      var st = mtStat(r);
      if (MT.f === "wait" && !(st === "wait" || st === "part")) return false; if (MT.f === "part" && st !== "part") return false; if (MT.f === "done" && (st === "wait" || st === "part" || st === "cw")) return false;
      if (MT.f === "rel" && !(st === "o1" || st === "o3")) return false; if (MT.f === "over" && st !== "over") return false; if (MT.f === "cw" && st !== "cw") return false; if (MT.f === "nc" && !r[17]) return false;
      if (MT.oz === "no" && mtOut(r)) return false; if (MT.oz === "only" && !mtOut(r)) return false; if (MT.fac && !mtFac(r, MT.fac)) return false; if (MT.tab !== "" && String(r[11]) !== MT.tab) return false;
      return !ws.length || zhit(ws, r[4] + " " + r[5] + " " + r[3] + " " + r[6] + " " + (r[12] || "") + " " + (r[13] || ""));
    });
    var cmp = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }, KF = { due: function (r) { return [mtDk(r[0]), mtVen(r[3]), r[4]]; }, ven: function (r) { return [mtVen(r[3]) || "힣", mtDk(r[0]), r[4]]; }, pn: function (r) { return [String(r[4]).toUpperCase(), "", ""]; }, po: function (r) { return [String(r[12] || "힣"), String(r[4]), ""]; } }[MT.o] || null;
    if (KF) L = L.map(function (r, i) { return [KF(r), i, r]; }).sort(function (a, b) { return cmp(a[0][0], b[0][0]) || cmp(a[0][1], b[0][1]) || cmp(a[0][2], b[0][2]) || a[1] - b[1]; }).map(function (x) { return x[2]; });
    var t = tb0([["구매발주번호", "so po", "9.5%"], ["상위품목", "", "12%"], ["거래처", "so ven", "8%"], ["품번", "so pn", "11%"], ["품명", "", "15%"], ["규격", "", "11%"], ["발주", "nm", "3.6%"], ["입고", "nm", "3.6%"], ["상태", "", "12%"], ["3공장", "nm", "3.8%"], ["1공장", "nm", "3.8%"], ["납기", "so due nm", "4.6%"]]); t[0].classList.add("xmtt");   // 2026-12-21 좌우 스크롤 없이 한 화면 (폭 고정 · 긴 칸 줄바꿈)
    qa("th.so", t[0]).forEach(function (th0) { var k = th0.className.split(" ")[1]; th0.classList.add("sb"); if (MT.o === k) th0.classList.add("on"); th0.title = "누르면 이 칸 순서로"; th0.onclick = function () { MT.o = k; try { sset("matSort", k); } catch (e) {} renderMat(); }; });
    L.slice(0, 900).forEach(function (r) {
      var st = mtStat(r), lack = mtWait(r), tr = E("tr", "z-" + st + (r[17] ? " znc" : r[16] ? " zsn" : ""));
      td(tr, r[12], "mut"); td(tr, r[13], "mut"); td(tr, mtVen(r[3]) || "-"); td(tr, r[4], "pn");
      var nmc = td(tr, r[5], "xw"); if (mtOut(r)) nmc.appendChild(E("em", "zb out", "외주조립"));
      td(tr, mtOut(r) ? "" : r[6], "mut xw"); td(tr, r[7], "nm"); td(tr, r[8], "nm" + (lack && mtNum(r[8]) < mtNum(r[7]) ? " r b" : ""));
      var sc = td(tr, E("span", "zst z-" + st, MTS[st] || st)); mtBadges(r).forEach(function (b) { sc.appendChild(E("em", "zb " + b[0], b[1])); });
      td(tr, r[9], "nm" + (mtNum(r[9]) ? "" : " mut")); td(tr, r[10], "nm" + (mtNum(r[10]) ? "" : " mut")); td(tr, mtDue(r[0]), "nm mut");
      t[1].appendChild(tr);
    });
    var w = E("div", "xrs xmts"); if (L.length) w.appendChild(t[0]); else w.appendChild(E("div", "pcempty", "해당하는 품목이 없습니다")); p.appendChild(w);
    if (L.length > 900) p.appendChild(E("div", "xnote", L.length + "건 중 900건까지 보입니다 · 찾기로 좁힙니다"));
    else p.appendChild(E("div", "xnote", L.length + "건 · 제목(구매발주번호 · 거래처 · 품번 · 납기)을 누르면 그 순서로 정렬합니다"));
    g.appendChild(p);
    if (!d.ld && d.t && Date.now() - d.t > MT_FRESH) loadMatTab(MT.prj, true);
  }

  /* ── FT ── */
  var FP = { f: "ing" };
  PGR[13] = function (p) { ftIns2(p); };
  window.renderFt = renderFt = function (soft) {
    var box = $("ft"), ae = D.activeElement, ip = pgPanel(13);
    if (soft && ae && (ip.contains(ae) || (D.getElementById("pcftm") && D.getElementById("pcftm").contains(ae))) && /INPUT|TEXTAREA/.test(ae.tagName) && ae.type !== "search") { FT.pend = true; return; }
    FT.pend = false; wrapMd(box);
    keepFocus(box, function () { ftDraw(box); });
    ftIns2(ip); pgShow();
  };
  function ftDraw(box) {
    box.innerHTML = ""; var D0 = ftCached(), T = ftToday(), M = ftEqMap(), g = E("div", "pgw");
    var segs = ftpCan() ? pgSeg([["run", "구동 기록"], ["ppl", "작업자별 실적"]], FT.v, function (k) { if (FT.v === k) return; if (FT.v === "run" && ftDirty() && !confirm("입력한 값이 아직 저장되지 않았습니다. 화면을 바꿀지 확인합니다.")) return; FT.v = k; FTP2.drawn = 0; renderFt(); }) : null;
    g.appendChild(pgHead("FT · Final Test", "DRY + FULL CYCLE 합계 " + FT_NEED + "시간 이상이면 OK · 동탄 장비 1차 검수 후 ~ 출하 전", segs)); box.appendChild(g);
    if (FT.v === "ppl" && ftpCan()) { var pp = E("div", "ftpw"); try { ftpPc(pp); } catch (e) { console.error(e); try { ftPeople(pp); } catch (e2) {} } g.appendChild(pp); return; }
    if (!D0) { g.appendChild(E("div", FT.err ? "warn" : "pcempty", FT.err ? "불러오지 못했습니다 · " + FT.err : "FT 기록을 불러오는 중입니다")); if (!FT.ld && !FT.err) loadFt(false); return; }
    $("upd").textContent = (D0.at ? D0.at + " 기준" : "") + (FT.ld ? " · 새로 확인 중" : "");
    var L = (D0.runs || []).map(function (r) { var row = M[ftKey(r[0])] || null; return { n: r[0], r: r, row: row, s: ftSt(r), out: ftShipped(row) }; });
    var has = {}; L.forEach(function (x) { has[ftKey(x.n)] = 1; });
    var wait = (D0.eq || []).filter(function (r) { return ftEligible(r, T) && !has[ftKey(r[0])]; });
    var C = { ing: L.filter(function (x) { return !x.out && !x.s.ok; }).length, ok: L.filter(function (x) { return !x.out && x.s.full; }).length, cd: L.filter(function (x) { return !x.out && x.s.cd; }).length, out: L.filter(function (x) { return x.out; }).length, all: L.length, wait: wait.length };
    var p = E("div", "pcpane xr"), tb = E("div", "xrt");
    tb.appendChild(fchips([["ing", "진행 중", C.ing], ["ok", "OK", C.ok], ["cd", "조건부 OK", C.cd, !!C.cd], ["wait", "기록 대기", C.wait, true, C.wait ? "w" : ""], ["out", "출하", C.out], ["all", "전체", C.all]], FP.f, function (k) { FP.f = k; renderFt(); }));
    tb.appendChild(xq("장비 · TYPE · 업체 · 작업자", FP.q, function (v) { FP.q = v; renderFt(); })); p.appendChild(tb);
    var Q = zq(FP.q || "");
    if (FP.f === "wait") {
      var t0 = tb0([["장비", ""], ["TYPE", ""], ["업체 · 담당", ""], ["1차 검수", "", "80px"], ["", "", "110px"]]);
      wait.filter(function (r) { return zhit(Q, [r[0], r[1], r[2], r[3]].join(" ")); }).forEach(function (r) { var tr = E("tr", "r"); td(tr, r[0], "pn"); td(tr, r[1], "mut"); td(tr, [r[2], r[3]].filter(Boolean).join(" · "), "mut"); td(tr, r[5] ? xmd(r[5]) : "-", "mut"); var bb = E("button", "xbtn", "기록 시작"); bb.type = "button"; td(tr, bb); tr.onclick = function () { ftSelect(r[0]); }; t0[1].appendChild(tr); });
      var w0 = E("div", "xrs"); w0.appendChild(t0[0]); p.appendChild(w0);
    } else {
      var src = L.filter(function (x) { if (FP.f === "ing") return !x.out && !x.s.ok; if (FP.f === "ok") return !x.out && x.s.full; if (FP.f === "cd") return !x.out && x.s.cd; if (FP.f === "out") return x.out; return true; }).filter(function (x) { return zhit(Q, [x.n, ftSub(x.row), x.r[3]].join(" ")); });
      src.sort(function (a, b) { return (b.s.t - a.s.t) || (String(b.r[4]) < String(a.r[4]) ? -1 : 1); });
      var t = tb0([["장비", ""], ["TYPE · 업체", ""], ["DRY", "", "150px"], ["FULL CYCLE", "", "150px"], ["합계", "nm", "84px"], ["상태", "", "84px"], ["마지막 기록", "", "128px"]]);
      var bar = function (v, c) { var w = E("div", "xbar" + (c ? " " + c : "")); var i = E("i"); i.style.width = Math.min(100, v / 24 * 100).toFixed(1) + "%"; w.appendChild(i); w.appendChild(E("b", null, ftH(v))); w.appendChild(E("small", null, "/ 24h")); return w; };
      src.forEach(function (x) {
        var tr = E("tr", "r" + (FT.sel && ftKey(FT.sel) === ftKey(x.n) ? " sel" : "")); td(tr, x.n, "pn"); td(tr, ftSub(x.row), "mut");
        td(tr, bar(x.s.d)); td(tr, bar(x.s.f, "f"));
        var tc = E("div", "xtot"); tc.appendChild(E("b", null, ftH(x.s.t))); tc.appendChild(E("small", null, x.s.full ? "완료" : (ftR1(FT_NEED - x.s.t) + "h 남음"))); td(tr, tc, "nm");
        td(tr, pill(x.out ? "출하" : x.s.full ? "OK" : x.s.cd ? "조건부 OK" : "진행", x.out ? "" : x.s.full ? "g" : x.s.cd ? "w" : "b"));
        td(tr, [ftDt(x.r[4]), x.r[3]].filter(Boolean).join(" · "), "mut");
        tr.onclick = function () { if (!ftCan()) return; ftSelect(x.n); };
        t[1].appendChild(tr);
      });
      var w = E("div", "xrs"); if (src.length) w.appendChild(t[0]); else w.appendChild(E("div", "pcempty", "해당하는 장비가 없습니다")); p.appendChild(w);
    }
    p.appendChild(E("div", "xnote", ftCan() ? "줄을 누르면 창이 열리고 그 장비 구동 시간을 기록합니다 · 동탄 대시보드 FT와 같은 기록입니다" : "동탄 대시보드 FT와 같은 기록입니다 · 보기 전용에서는 기록할 수 없습니다"));
    g.appendChild(p);
  }
  /* FT 작업자별 실적 (PC): 위 = 팀 숫자 한 줄 · 아래 = 순위 표 (올해 출하 막대 · 월별 막대) · 이름을 누르면 창 */
  function ftpPc(box) {
    var D0 = ftpCached();
    if (!FTP2.ld && (!D0 || Date.now() - (D0._at || 0) > 300000) && !FTP2.err) ftpLoad2(false);
    if (!D0) { box.appendChild(E("div", FTP2.err ? "warn" : "pcempty", FTP2.err ? "불러오지 못했습니다 · " + FTP2.err : "작업자별 실적을 받는 중입니다")); return; }
    var C = ftpCalc(), K = C.B, mon = +C.mon.slice(5, 7), me = myName();
    $("upd").textContent = (D0.at ? D0.at + " 기준" : "") + (FTP2.ld ? " · 새로 확인 중" : "");
    var people = K.L.filter(function (p) { return !p.extra; }), extra = K.L.filter(function (p) { return p.extra; })[0];
    var kp = E("div", "ftk"), kk = function (l, v, u, sub) { var c = E("div"); c.appendChild(E("span", null, l)); var b = E("b"); b.appendChild(num(v)); b.appendChild(E("small", null, u)); c.appendChild(b); if (sub) c.appendChild(E("em", null, sub)); kp.appendChild(c); };
    kk("B팀 " + C.Y + "년 출하", K.sN, "대", "1월 1일 ~ 오늘 · 장비통계와 같은 기준"); kk("진행 중", C.ingOk ? K.gN : 0, "대", "1차 검수 후 ~ 출하 전"); kk(mon + "월 출하", K.mN, "대", "이번 달 1일 ~ 오늘"); kk("인원", people.length, "명", "");
    box.appendChild(kp);
    if (FTP2.err) box.appendChild(E("div", "warn", "최신 실적을 받지 못해 마지막으로 받은 실적을 보여 드립니다 · " + FTP2.err));
    var p0 = E("div", "pcpane ftr"), ph = E("div", "pcph"); ph.appendChild(E("h2", null, "작업자별 순위")); ph.appendChild(E("span", "c", "출하 대수 순 · 이름을 누르면 그 사람 장비를 창으로 봅니다")); p0.appendChild(ph);
    var ms = []; for (var i = 1; i <= mon; i++) ms.push(C.Y + "-" + ("0" + i).slice(-2));
    var mx = 1, mmx = 1; K.L.forEach(function (p) { mx = Math.max(mx, p.s.length); ms.forEach(function (m) { mmx = Math.max(mmx, p.s.filter(function (x) { return x[0].slice(0, 7) === m; }).length); }); });
    var t = tb0([["순위", "nm", "52px"], ["이름", "", "150px"], [C.Y + "년 출하", "", ""], ["진행 중", "nm", "80px"], [mon + "월", "nm", "64px"], ["월별 출하 (1월 ~ " + mon + "월)", "", "260px"], ["최근 출하", "nm", "90px"]]);
    var rk = 0, prev = null;
    K.L.forEach(function (p, i) {
      if (!p.extra && p.s.length !== prev) { rk = i + 1; prev = p.s.length; }
      var tr = E("tr", "r" + (p.extra ? " fx0" : "") + (p.n === me ? " mine" : "")); tr.style.setProperty("--ri", i);
      var c0 = td(tr, "", "nm"); c0.textContent = ""; c0.appendChild(E("span", "frk" + (!p.extra && rk <= 3 && p.s.length ? " r" + rk : ""), p.extra || !p.s.length ? "-" : String(rk)));
      var c1 = td(tr, "", "fnm"); c1.textContent = ""; c1.appendChild(E("b", null, p.extra ? "명단 외 · 이름 없음" : pnm(p.n))); if (p.n === me) c1.appendChild(E("span", "fme", "나"));
      var c2 = td(tr, ""); c2.textContent = ""; var br = E("div", "fbar"), bi = E("i"); bi.dataset.g = (p.s.length / mx).toFixed(3); br.appendChild(bi); var bv = E("b"); bv.appendChild(num(p.s.length)); bv.appendChild(E("small", null, "대")); br.appendChild(bv); c2.appendChild(br);
      td(tr, C.ingOk ? (p.g.length ? p.g.length + "대" : "-") : "-", "nm" + (p.g.length ? " fg" : " mut"));
      td(tr, p.m ? p.m + "대" : "-", "nm" + (p.m ? "" : " mut"));
      var c5 = td(tr, ""); c5.textContent = ""; var sp = E("div", "fsp"); ms.forEach(function (m) { var n = p.s.filter(function (x) { return x[0].slice(0, 7) === m; }).length, j = E("i"); j.dataset.g = (n / mmx).toFixed(3); j.title = (+m.slice(5)) + "월 " + n + "대"; if (m === C.mon) j.className = "cm"; sp.appendChild(j); }); c5.appendChild(sp);
      td(tr, p.s[0] ? ftpMd(p.s[0][0]) : "-", "nm mut");
      tr.onclick = function () { ftpModal(p, C, ms); };
      t[1].appendChild(tr);
    });
    var w = E("div", "xrs"); w.appendChild(t[0]); p0.appendChild(w);
    p0.appendChild(E("div", "xnote", "팀 합계는 장비에 적힌 팀으로 셉니다 · 사람별 순위는 제조1팀 담당자에 적힌 이름으로 세며, 담당이 여러 명이면 각자 1대입니다 · 명단에 없는 이름이거나 이름 없이 팀만 적힌 장비는 '명단 외 · 이름 없음'에 모았습니다"));
    box.appendChild(p0);
    var an = !FTP2.drawn; FTP2.drawn = 1; runNums(box, an); grow(box, an);
  }
  function ftpModal(p, C, ms) {
    var old = D.getElementById("pcftp"); if (old) old.parentNode.removeChild(old);
    var ov = E("div"); ov.id = "pcftp"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.tabIndex = -1; ov.appendChild(bx);
    var hd = E("div", "fmh"), ht = E("div"); ht.appendChild(E("h3", null, p.extra ? "명단 외 · 이름 없음" : pnm(p.n))); ht.appendChild(E("p", null, "B팀 · " + C.Y + "년 1월 1일 ~ 오늘 출하 · 진행 중은 1차 검수 후 ~ 출하 전")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "fmb"); bx.appendChild(body);
    var kp = E("div", "ftk sm"), kk = function (l, v, u) { var c = E("div"); c.appendChild(E("span", null, l)); var b = E("b"); b.appendChild(num(v)); b.appendChild(E("small", null, u)); c.appendChild(b); kp.appendChild(c); };
    kk("올해 출하", p.s.length, "대"); kk("진행 중", p.g.length, "대"); kk(+C.mon.slice(5, 7) + "월 출하", p.m, "대"); body.appendChild(kp);
    var bm = {}, mmx = 1; p.s.forEach(function (x) { var k = x[0].slice(0, 7); (bm[k] = bm[k] || []).push(x); }); ms.forEach(function (m) { mmx = Math.max(mmx, (bm[m] || []).length); });
    var ch = E("div", "fmc"); ms.forEach(function (m) { var n = (bm[m] || []).length, c = E("div", m === C.mon ? "cm" : ""); var bar = E("span"); var i = E("i"); i.dataset.g = (n / mmx).toFixed(3); bar.appendChild(i); c.appendChild(E("b", null, n ? String(n) : "")); c.appendChild(bar); c.appendChild(E("em", null, (+m.slice(5)) + "월")); ch.appendChild(c); }); body.appendChild(ch);
    var cols = E("div", "fmg");
    var L1 = E("div"), h1 = E("h4"); h1.appendChild(D.createTextNode("진행 중")); h1.appendChild(E("span", null, p.g.length + "대")); L1.appendChild(h1);
    if (!p.g.length) L1.appendChild(E("div", "fmz", "진행 중인 장비가 없습니다"));
    p.g.forEach(function (x) { var dd = x[4] ? dday(x[4]) : null, r = E("button", "fit"); r.type = "button"; var a = E("div"); a.appendChild(E("b", null, x[0])); a.appendChild(E("span", null, [x[1], x[3] ? "입고 " + ftpMd(x[3]) : "", p.extra ? "담당 " + (x[2] || "비어 있음") : ""].filter(Boolean).join(" · "))); r.appendChild(a); r.appendChild(E("em", dd != null && dd <= 3 ? "r" : "", x[4] ? "출하 " + ftpMd(x[4]) + (dd != null ? (dd === 0 ? " · D-DAY" : dd > 0 ? " · D-" + dd : "") : "") : "출하 미정")); r.onclick = function () { try { openEquip(x[0]); } catch (e) {} }; L1.appendChild(r); });
    var L2 = E("div"), h2 = E("h4"); h2.appendChild(D.createTextNode("출하 완료")); h2.appendChild(E("span", null, p.s.length + "대")); L2.appendChild(h2);
    if (!p.s.length) L2.appendChild(E("div", "fmz", "올해 출하한 장비가 없습니다"));
    var lastM = ""; p.s.forEach(function (x) { var k = x[0].slice(0, 7); if (k !== lastM) { lastM = k; L2.appendChild(E("div", "fmm", (+k.slice(5)) + "월 · " + bm[k].length + "대")); } var r = E("button", "fit"); r.type = "button"; var a = E("div"); a.appendChild(E("b", null, x[1])); a.appendChild(E("span", null, [x[2], p.extra ? "담당 " + (x[6] || "비어 있음") : ""].filter(Boolean).join(" · "))); r.appendChild(a); r.appendChild(E("em", null, ftpMd(x[0]))); r.onclick = function () { try { openEquip(x[1]); } catch (e) {} }; L2.appendChild(r); });
    cols.appendChild(L1); cols.appendChild(L2); body.appendChild(cols);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); }); runNums(body, true); grow(body, true);
    function key(e) { if (e.key === "Escape" && !D.querySelector("#pceqm:not(.x)")) { e.stopPropagation(); close(); } }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
    xb.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
    setTimeout(function () { try { bx.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function ftIns2(p) {
    if (D.activeElement && p.contains(D.activeElement) && D.activeElement.tagName === "INPUT") return;
    p.innerHTML = ""; var D0 = ftCached(); if (!D0) { p.appendChild(E("div", "inote ipad", "불러오는 중입니다")); return; }
    var T = ftToday(), M = ftEqMap(), L = (D0.runs || []).map(function (r) { var row = M[ftKey(r[0])] || null; return { s: ftSt(r), out: ftShipped(row), n: r[0] }; }), has = {}; L.forEach(function (x) { has[ftKey(x.n)] = 1; });
    var elig = (D0.eq || []).filter(function (r) { return ftEligible(r, T); }), wt = elig.filter(function (r) { return !has[ftKey(r[0])]; }).length;
    var s1 = iSec("FT 현황", ""); s1.appendChild(iRow("진행 중", L.filter(function (x) { return !x.out && !x.s.ok; }).length, "", "대")); s1.appendChild(iRow("OK", L.filter(function (x) { return !x.out && x.s.full; }).length, "g", "대")); s1.appendChild(iRow("조건부 OK", L.filter(function (x) { return !x.out && x.s.cd; }).length, "", "대")); s1.appendChild(iRow("기록 대기", wt, wt ? "w" : "d", "대")); p.appendChild(s1);
    p.appendChild(s1);
    var wl = elig.filter(function (r) { return !has[ftKey(r[0])]; });
    if (ftCan() && FT.v !== "ppl") {
      var s2 = iSec("기록 대기", wl.length + "대"); if (!wl.length) s2.appendChild(E("div", "inote", "1차 검수를 마치고 아직 기록이 없는 장비가 없습니다"));
      wl.slice(0, 8).forEach(function (r) { s2.appendChild(iItem(r[0], [r[1], r[2]].filter(Boolean).join(" · "), r[5] ? "검수 " + xmd(r[5]) : "", "", function () { ftSelect(r[0]); })); });
      if (wl.length > 8) s2.appendChild(E("div", "inote", "외 " + (wl.length - 8) + "대 · 가운데 '기록 대기'에서 봅니다"));
      p.appendChild(s2);
      p.appendChild(E("div", "inote ipad", "가운데 표에서 장비를 누르면 창이 열리고 그 장비 구동 시간을 기록합니다"));
    }
    ftModal(M, T, elig);
  }
  /* FT 기록 창: 줄을 누르면 가운데에 창으로 · 왼쪽 = 입력 · 오른쪽 = 지난 기록 · 지우기 */
  var _ftSel = window.ftSelect;
  if (typeof _ftSel === "function") window.ftSelect = ftSelect = function (name, quiet) { _ftSel(name, true); if (!quiet) renderFt(); };   // PC는 창으로 열어서 화면을 굴리지 않음
  function ftModal(M, T, elig) {
    var ov = D.getElementById("pcftm"), want = ftCan() && FT.v !== "ppl" && !!FT.sel && window.cur === 13 && !(window.SR && SR.open);
    if (!want) { if (ov) { ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode && !ov.classList.contains("on")) ov.parentNode.removeChild(ov); }, 220); } return; }
    if (ov && ov.contains(D.activeElement) && /INPUT|TEXTAREA/.test(D.activeElement.tagName)) return;   // 입력 중에는 다시 그리지 않음
    var fresh = !ov; if (!ov) { ov = E("div"); ov.id = "pcftm"; D.body.appendChild(ov); ov.onmousedown = function (e) { if (e.target === ov) ftClose(); }; }
    var st = ov.querySelector(".fmb"), sy = st ? st.scrollTop : 0; ov.innerHTML = "";
    var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "FT 구동 시간 기록"); ov.appendChild(bx);
    var row = M[ftKey(FT.sel)] || null, run = ftRun(FT.sel), s0 = ftSt(run);
    var hd = E("div", "fmh"), ht = E("div"); var h3 = E("h3", null, FT.sel); ht.appendChild(h3);
    ht.appendChild(E("p", null, [ftSub(row), run ? "마지막 기록 " + ftDt(run[4]) + (run[3] ? " · " + run[3] : "") : "아직 기록 없음"].filter(Boolean).join(" · ")));
    hd.appendChild(ht);
    var tag = E("span", "fmt " + (s0.full ? "g" : s0.cd ? "w" : "b"), s0.full ? "OK" : s0.cd ? "조건부 OK" : run ? "진행 " + ftH(s0.t) + " / " + FT_NEED + "h" : "기록 대기"); hd.appendChild(tag);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; xb.onclick = ftClose; hd.appendChild(xb); bx.appendChild(hd);
    var body = E("div", "fmb"), f; try { f = ftForm(M, T, elig, true); } catch (e) { console.error(e); f = E("div", "pcempty", "기록 칸을 열지 못했습니다"); }
    var L = E("div", "fml"), R = E("div", "fmr");
    [].slice.call(f.children).forEach(function (c) { if (/\b(zh|zs)\b/.test(c.className)) { c.parentNode.removeChild(c); return; } (/\b(zm|zxb|zhs)\b/.test(c.className) ? R : L).appendChild(c); });
    if (!R.children.length) R.appendChild(E("div", "fmz", "아직 기록이 없습니다 · 왼쪽에서 처음 돌린 시간을 넣고 저장합니다"));
    f.appendChild(L); f.appendChild(R); body.appendChild(f); bx.appendChild(body);
    if (fresh) requestAnimationFrame(function () { ov.classList.add("on"); }); else { ov.classList.add("on"); body.scrollTop = sy; }
    if (!ov._key) { ov._key = function (e) { if (e.key === "Escape" && D.getElementById("pcftm")) { e.stopPropagation(); ftClose(); } }; D.addEventListener("keydown", ov._key, true); }
    if (fresh) setTimeout(function () { var i0 = q("#pcftm .zi input"); if (i0) try { i0.focus(); } catch (e) {} }, 260);
  }
  function ftClose() {
    if (ftDirty() && !confirm("입력한 값이 아직 저장되지 않았습니다. 창을 닫을지 확인합니다.")) return;
    var ov = D.getElementById("pcftm"); if (ov && ov._key) { D.removeEventListener("keydown", ov._key, true); ov._key = null; }
    ftSelect("");
  }

  /* ── PJ 전환: 진행 현황 · 제조 · 편집 로그를 PC 표로 ── */
  window.pjStatus = pjStatus = function (w) {
    var D0 = PJ.data, all = (D0.items || []).filter(function (r) { return r.k !== "스왑불가"; });
    var g = E("div", "xg pjx"), lp = E("div", "pcpane xl"), rp = E("div", "pcpane xr");
    var tP = tb0([["프로젝트", ""], ["품목", "nm", "44px"], ["완료", "", "96px"], ["지남", "nm", "40px"]]);
    var row = function (code, name, its, sub) { var dn = its.filter(pjDone).length, lt = its.filter(pjLate).length, tr = E("tr", "r" + (PJ.f.p === code ? " sel" : "")); var c = td(tr, name, "pn"); if (sub) c.appendChild(E("small", null, sub)); td(tr, its.length, "nm"); var b = E("div", "xbar g"), i = E("i"); i.style.width = (its.length ? dn / its.length * 100 : 0).toFixed(0) + "%"; b.appendChild(i); b.appendChild(E("b", null, dn + "/" + its.length)); td(tr, b); td(tr, lt || "\u00a0", "nm r b"); tr.onclick = function () { PJ.f.p = code; PJ.f.k = ""; PJ.f.st = ""; PJ.lim = 200; renderPj(); }; tP[1].appendChild(tr); };
    row("", "전체 프로젝트", all, "");
    pjSortP(D0.projects || []).forEach(function (o) { var p = o.p, its = pjItems(p.c); if (its.length) row(p.c, String(p.r).split("_")[0], its, pjShipTxt(o.sh) + (p.s && p.s !== "동탄" ? " · " + p.s : "")); });
    var lw = E("div", "xls"); lw.appendChild(tP[0]); lp.appendChild(lw);
    var inP = all.filter(function (r) { return !PJ.f.p || r.c === PJ.f.p; }), ks = {}; inP.forEach(function (r) { ks[r.k] = (ks[r.k] || 0) + 1; });
    var inK = inP.filter(function (r) { return !PJ.f.k || r.k === PJ.f.k; }), cS = function (s) { return inK.filter(function (r) { return s === "late" ? pjLate(r) : (r.st || "대기") === s; }).length; };
    var tb = E("div", "xrt"); tb.appendChild(fchips([["", "모든 구분", inP.length]].concat(Object.keys(ks).map(function (k) { return [k, k, ks[k]]; })), PJ.f.k, function (v) { PJ.f.k = v; renderPj(); }));
    tb.appendChild(fchips([["", "모든 상태", inK.length], ["대기", "대기", cS("대기")], ["진행중", "진행중", cS("진행중")], ["완료", "완료", cS("완료")], ["late", "납기 지남", cS("late"), true, "r"]], PJ.f.st, function (v) { PJ.f.st = v; renderPj(); }));
    tb.appendChild(xq("품번 · 품명 · 발주번호 · 메모", PJ.f.q, function (v) { PJ.f.q = v; renderPj(); })); rp.appendChild(tb);
    var ws = String(PJ.f.q || "").toUpperCase().split(/\s+/).filter(Boolean);
    var L = inK.filter(function (r) { if (PJ.f.st === "late" ? !pjLate(r) : PJ.f.st && (r.st || "대기") !== PJ.f.st) return false; var t = [r.pn, r.nm, r.po, r.mm, r.nt, r.ac, r.r, r.rel].join(" ").toUpperCase(); return ws.every(function (x) { return t.indexOf(x) >= 0; }); });
    var t = tb0([["상태", "", "64px"], ["구분", "", ""], ["품명", ""], ["품번", ""], ["수량", "nm", "44px"]].concat(PJ.f.p ? [] : [["수신 프로젝트", ""]], [["발주번호", ""], ["요청일", "", "56px"], ["납기", "", "84px"], ["입고 · 처리", "", "64px"], ["조치 · 메모", ""], ["수정", ""]]));
    L.slice(0, 800).forEach(function (r) { var lt = pjLate(r), tr = E("tr", lt ? "xlate" : ""); var st = r.st || "대기"; td(tr, pill(st, st === "완료" ? "g" : st === "진행중" ? "w" : "")); td(tr, r.k, "mut"); td(tr, r.nm || "", "xw b"); td(tr, r.pn, "pn"); td(tr, r.q, "nm"); if (!PJ.f.p) td(tr, String(r.r || "").split("_")[0], "mut"); td(tr, r.po, "mut"); td(tr, pjMd(r.rq), "mut");
      var dd = !pjDone(r) && !r.dd && r.du ? pjDday(r.du) : null, dc = td(tr, pjMd(r.du) || "-", lt ? "r b" : ""); if (dd != null) dc.appendChild(E("small", null, " " + pjDtxt(dd)));
      td(tr, pjMd(r.dd), "mut"); td(tr, [r.ac, r.mm, r.nt, r.rel ? "관련 " + r.rel : "", r.dn ? "공여 " + pjShort(r.dn) : ""].filter(Boolean).join(" · "), "xw mut"); td(tr, [r.by, r.at].filter(Boolean).join(" "), "mut"); t[1].appendChild(tr); });
    var rw = E("div", "xrs"); if (L.length) rw.appendChild(t[0]); else rw.appendChild(E("div", "pcempty", "해당하는 품목이 없습니다")); rp.appendChild(rw);
    rp.appendChild(E("div", "xnote", L.length + "건" + (L.length > 800 ? " · 800건까지 보입니다" : "")));
    g.appendChild(lp); g.appendChild(rp); w.appendChild(g);
  };
  window.pjMfg = pjMfg = function (w) {
    var D0 = PJ.data, p = E("div", "pcpane xr");
    var t = tb0([["수신 프로젝트", ""], ["출하", "", ""], ["사업장", "", "60px"], ["전환 방식", ""], ["진행", "", "150px"], ["입고 대기", "nm", "70px"], ["불출 대기", "nm", "70px"], ["회수 · 폐기", "nm", "76px"], ["납기 지남", "nm", "70px"], ["공여 장비", ""]]);
    pjSortP(D0.projects || []).forEach(function (o) {
      var pr = o.p, its = pjItems(pr.c), op = function (r) { return !pjDone(r); };
      var wIn = its.filter(function (r) { return PJ_IN.indexOf(r.k) >= 0 && op(r) && !r.dd; }).length, wOut = its.filter(function (r) { return r.k === "창고불출" && op(r); }).length, oth = its.filter(function (r) { return PJ_IN.indexOf(r.k) < 0 && r.k !== "창고불출" && op(r); }).length, lt = its.filter(pjLate).length, dn = its.filter(pjDone).length;
      var cs = PJ_CASES.filter(function (x) { return x[1] === pr.t; })[0], tr = E("tr", "r");
      td(tr, String(pr.r).split("_")[0], "pn"); td(tr, pjShipTxt(o.sh), o.sh && pjDday(o.sh) <= 14 ? "w b" : "mut"); td(tr, pr.s, "mut"); td(tr, cs ? PJ_SHORTN[cs[0]] : "-", "mut");
      if (its.length) { var b = E("div", "xbar g"), i = E("i"); i.style.width = (dn / its.length * 100).toFixed(0) + "%"; b.appendChild(i); b.appendChild(E("b", null, dn + "/" + its.length)); td(tr, b); } else td(tr, "자재 변동 없음", "mut");
      td(tr, wIn || "\u00a0", "nm b"); td(tr, wOut || "\u00a0", "nm b"); td(tr, oth || "\u00a0", "nm"); td(tr, lt || "\u00a0", "nm r b");
      td(tr, String(pr.d || "").replace(/\([^)]*\)/g, "").split(/\s*\+\s*/).map(pjShort).filter(Boolean).join(" · "), "mut xw");
      if (its.length) tr.onclick = function () { PJ.sub = "st"; PJ.f = { p: pr.c, k: "", st: "", q: "" }; PJ.lim = 200; renderPj(); window.scrollTo(0, 0); }; else tr.className = "";
      t[1].appendChild(tr);
    });
    var hd = E("div", "xrh"), ht = E("div"); ht.appendChild(E("h3", null, "프로젝트별 입고 · 불출 · 처리")); ht.appendChild(E("span", null, "줄을 누르면 그 프로젝트 품목 (진행 현황)")); hd.appendChild(ht); try { var sc0 = E("div"); pjSortChips(sc0); hd.appendChild(sc0); } catch (e) {} p.appendChild(hd);
    var tw = E("div", "xrs"); tw.appendChild(t[0]); p.appendChild(tw); w.appendChild(p);
    var F = D0.follow || [];
    if (F.length) { var p2 = E("div", "pcpane xr"), h2 = E("div", "xrh"), h2t = E("div"); h2t.appendChild(E("h3", null, "공여 장비 후속 " + F.length)); h2t.appendChild(E("span", null, "프레임 · 부품을 내준 장비가 그 뒤 어떻게 되는지")); h2.appendChild(h2t); p2.appendChild(h2);
      var t2 = tb0([["공여 장비", ""], ["수신 프로젝트", ""], ["내준 것", ""], ["후속", ""]]); F.forEach(function (f) { var a = pjAfter(f), tr = E("tr"); td(tr, pjShort(f.d), "pn"); td(tr, String(f.r).split("_")[0]); td(tr, f.gv, "mut"); td(tr, [a.t].concat(a.extra).join(" · "), /출하/.test(a.t) ? "b" : "xw"); t2[1].appendChild(tr); });
      var tw2 = E("div", "xrs"); tw2.appendChild(t2[0]); p2.appendChild(tw2); w.appendChild(p2); }
  };
  window.pjLog = pjLog = function (w) {
    if (!PJ.logD) { try { var cl = cget("pjlog"); if (cl && cl.log) PJ.logD = cl; } catch (e) {} }
    if (!PJ.logD || (PJ.data.t && PJ.logD.t && PJ.logD.t < PJ.data.t - 60000 && !PJ.lgLd)) loadPjLog(false);
    var p = E("div", "pcpane xr");
    if (!PJ.logD) { p.appendChild(E("div", "pcempty", PJ.lgErr ? "불러오지 못했습니다 · " + PJ.lgErr : "편집 로그를 불러오는 중입니다")); w.appendChild(p); return; }
    var LD = PJ.logD, L = LD.log || [], fs = {}; L.forEach(function (r) { if (r[6]) fs[r[6]] = (fs[r[6]] || 0) + 1; });
    var tb = E("div", "xrt"); tb.appendChild(fchips([["", "모든 항목", L.length]].concat(Object.keys(fs).sort(function (a, b) { return fs[b] - fs[a]; }).map(function (k) { return [k, k, fs[k]]; })), PJ.lg.f, function (v) { PJ.lg.f = v; renderPj(); }));
    tb.appendChild(xq("수신 프로젝트 · 품번 · 값", PJ.lg.q, function (v) { PJ.lg.q = v; renderPj(); })); p.appendChild(tb);
    var ws = String(PJ.lg.q || "").toUpperCase().split(/\s+/).filter(Boolean), R = L.filter(function (r) { if (PJ.lg.f && r[6] !== PJ.lg.f) return false; var t = r.join(" ").toUpperCase(); return ws.every(function (x) { return t.indexOf(x) >= 0; }); });
    var t = tb0([["시각", "", "104px"], ["수정한 사람", ""], ["수신 프로젝트", ""], ["품번 · 품명", ""], ["항목", ""], ["이전 값", ""], ["바뀐 값", ""]]);
    R.slice(0, 600).forEach(function (r) { var tr = E("tr"); td(tr, String(r[0]).replace(/^\d{4}-/, "").replace(/:\d\d$/, ""), "mut"); td(tr, [r[1], r[2]].filter(Boolean).join(" · "), "mut"); td(tr, r[3], "pn"); td(tr, [r[4], r[5]].filter(Boolean).join(" "), "xw"); td(tr, r[6]); td(tr, r[7] || "(빈칸)", "mut xw xo"); td(tr, r[8] || "(빈칸)", "b xw"); t[1].appendChild(tr); });
    var rw = E("div", "xrs"); if (R.length) rw.appendChild(t[0]); else rw.appendChild(E("div", "pcempty", "해당하는 기록이 없습니다")); p.appendChild(rw);
    p.appendChild(E("div", "xnote", "최근 수정 " + R.length + "건 · 최신순" + (LD.logN > L.length ? " · 전체 " + LD.logN + "건 중 최근 " + L.length + "건" : "")));
    w.appendChild(p);
  };

  /* ── 2026-12-19 업체 현황 새 설계: 위 = 업체 × 공정 숫자 표 (한 화면에 다) · 아래 = 진행 중 장비 출하 빠른 순 · 오른쪽 = 곧 시작 · 이번 달 출하 완료 ── */
  var VKL2 = { mat: "자재불출", frameIn: "FRAME 입고", wire: "FRAME 배선", module: "Module", io: "I/O CHECK", lv1: "1차 LEVEL", insp1: "1차 검수", done: "제조완료", qc: "QC", acm: "ACM", pack: "Packing", ship: "출하" };
  function vnLab(st, i) { var k = st[i] ? st[i][0] : ""; return VKL2[k] || (st[i] ? st[i][1] : ""); }
  window.renderVendor = renderVendor = function (box, idx, today) {
    if (!idx.rows.length || idx.rows[0].length < 9) return _rVen.apply(this, arguments);
    var gs = venGroups(idx, today), st = idx.stages, m = +today.slice(5, 7), mk = today.slice(0, 7);
    var ORD = ["동오정밀", "시노드"]; gs.sort(function (a, b) { var x = ORD.indexOf(a.v), y = ORD.indexOf(b.v); x = x < 0 ? 9 : x; y = y < 0 ? 9 : y; return (x - y) || (b.ing.length - a.ing.length) || (a.v < b.v ? -1 : 1); });
    VN.gs = gs; VN.st = st; VN.m = m; VN.today = today;
    var shI = -1; st.forEach(function (s, j) { if (s[0] === "ship") shI = j; });
    var cols = []; st.forEach(function (s, j) { if (j !== shI) cols.push(j); });
    var g0 = E("div", "pgw vn2"), vh = pgHead("업체 현황", "동탄 사내업체가 맡은 장비가 지금 어느 공정에 있는지 봅니다 · Backlog " + (idx.built || "--:--") + " 기준", null), u1 = q(".pgup", vh); if (u1) u1.parentNode.removeChild(u1); g0.appendChild(vh);
    if (!gs.length) { g0.appendChild(E("div", "pcempty", "Backlog 담당자 칸에 업체가 적힌 장비가 없습니다")); box.appendChild(g0); venIns2(pgPanel("ven")); pgShow(); return; }
    var F = VN.f2 || (VN.f2 = { v: "", c: -1 });   // 거르기: 업체 · 공정
    /* 1) 업체 × 공정 숫자 표 */
    var s1 = E("section", "vn2s"), h1 = E("div", "vn2h"); h1.appendChild(E("h3", null, "공정별 장비 수")); h1.appendChild(E("span", null, "숫자를 누르면 아래 목록이 그 업체 · 공정만 보입니다")); s1.appendChild(h1);
    var t = E("table", "vn2d"), th = E("thead"), hr = E("tr"); hr.appendChild(E("th", "v2v", "업체"));
    cols.forEach(function (j) { var x = E("th", "v2c"), i0 = E("i"); i0.style.background = stColor(st[j][1]); x.appendChild(i0); x.appendChild(D.createTextNode(vnLab(st, j))); hr.appendChild(x); });
    ["시작 전", m + "월 출하", "올해 출하"].forEach(function (x) { hr.appendChild(E("th", "v2k", x)); }); th.appendChild(hr); t.appendChild(th);
    var tb = E("tbody"), mx = 1, cnt = function (g, j) { return g.ing.filter(function (x) { return x.k.nowI === j; }).length; };
    gs.forEach(function (g) { cols.forEach(function (j) { mx = Math.max(mx, cnt(g, j)); }); });
    var tot = {}, tP = 0, tM = 0, tY = 0;
    gs.forEach(function (g) {
      var tr = E("tr"), c0 = E("td", "v2v"); c0.appendChild(E("b", null, g.v)); c0.appendChild(E("span", null, "진행 중 " + g.ing.length + "대")); tr.appendChild(c0);
      cols.forEach(function (j) {
        var n = cnt(g, j); tot[j] = (tot[j] || 0) + n;
        var c = E("td", "v2c" + (n ? "" : " v2z") + (F.v === g.v && F.c === j ? " v2on" : "")); c.appendChild(E("b", null, String(n)));
        if (n) { c.style.setProperty("--c", stColor(st[j][1])); var u = E("u"), em = E("em"); em.style.width = Math.max(8, n / mx * 100) + "%"; u.appendChild(em); c.appendChild(u); c.title = g.v + " · " + vnLab(st, j) + " " + n + "대 · 누르면 아래 목록이 이 장비만 보입니다"; c.onclick = function () { if (F.v === g.v && F.c === j) { F.v = ""; F.c = -1; } else { F.v = g.v; F.c = j; } renderSearch(); }; }
        tr.appendChild(c);
      });
      tP += g.pre.length; tM += g.om; tY += g.out.length;
      [[g.pre.length, function () { venPreModal(); }], [g.om], [g.out.length]].forEach(function (x) { var c = E("td", "v2k" + (x[1] ? " v2ln" : "")); c.appendChild(E("b", null, String(x[0]))); c.appendChild(E("small", null, "대")); if (x[1] && x[0]) { c.title = "시작 전 장비를 다음 공정이 빠른 순으로 봅니다"; c.onclick = x[1]; } tr.appendChild(c); });
      tb.appendChild(tr);
    });
    var sr = E("tr", "v2sum"); sr.appendChild(E("td", "v2v", "합계")); cols.forEach(function (j) { var c = E("td", "v2c"); c.appendChild(E("b", null, String(tot[j] || 0))); sr.appendChild(c); });
    [tP, tM, tY].forEach(function (n) { var c = E("td", "v2k"); c.appendChild(E("b", null, String(n))); c.appendChild(E("small", null, "대")); sr.appendChild(c); }); tb.appendChild(sr);
    t.appendChild(tb); var tw = E("div", "vn2w"); tw.appendChild(t); s1.appendChild(tw); g0.appendChild(s1);
    /* 2) 진행 중 장비 · 출하 빠른 순 */
    var A = []; gs.forEach(function (g) { g.ing.forEach(function (x) { A.push({ x: x, v: g.v }); }); });
    var L = A.filter(function (z) { return (!F.v || z.v === F.v) && (F.c < 0 || z.x.k.nowI === F.c); });
    L.sort(function (a, b) { var x = a.x.k.sd || "9999", y = b.x.k.sd || "9999"; return x < y ? -1 : x > y ? 1 : (a.x.r[0] < b.x.r[0] ? -1 : 1); });
    var s2 = E("section", "vn2s"), h2 = E("div", "vn2h"); h2.appendChild(E("h3", null, "진행 중 장비")); h2.appendChild(E("span", null, L.length + "대 · 출하 빠른 순" + (F.c >= 0 ? " · " + F.v + " " + vnLab(st, F.c) + "만" : "")));
    var chs = [["", "전체", A.length]]; gs.forEach(function (g) { chs.push([g.v, g.v, g.ing.length]); });
    var sg = pgSeg(chs, F.c >= 0 ? "-" : F.v, function (k) { F.v = k; F.c = -1; renderSearch(); }); sg.classList.add("vn2c"); h2.appendChild(sg);
    if (F.c >= 0) { var cb = E("button", "vn2x", "공정 거르기 풀기"); cb.type = "button"; cb.onclick = function () { F.v = ""; F.c = -1; renderSearch(); }; h2.appendChild(cb); }
    s2.appendChild(h2);
    var et = E("table", "vn2e"), eh = E("thead"), ehr = E("tr"); [["출하", "v2sh"], ["장비", ""], ["업체", "v2vd"], ["지금 공정", ""], ["다음 공정", "v2nx"]].forEach(function (c) { ehr.appendChild(E("th", c[1] || null, c[0])); }); eh.appendChild(ehr); et.appendChild(eh);
    var eb = E("tbody");
    L.forEach(function (z, i) {
      var x = z.x, r = x.r, sd = x.k.sd, tr = E("tr", r[7] ? "v2u" : ""); tr.style.setProperty("--ri", Math.min(i, 30));
      var c1 = E("td", "v2sh"); c1.appendChild(E("b", null, sd ? md(sd) + "(" + "일월화수목금토"[new Date(sd + "T00:00:00").getDay()] + ")" : "미정"));
      if (sd) { var dd = dday(sd); if (dd >= 0 && dd <= 14) c1.appendChild(E("em", dd <= 3 ? "v2r" : dd <= 7 ? "v2o" : "", dd === 0 ? "D-DAY" : "D-" + dd)); } tr.appendChild(c1);
      var c2 = E("td", "v2nm"); var nb = E("b", null, r[0]); c2.appendChild(nb); if (r[7]) c2.appendChild(E("span", "pcpr", "긴급")); c2.appendChild(E("small", null, r[1] || "")); tr.appendChild(c2);
      tr.appendChild(E("td", "v2vd")).appendChild(E("span", z.v === "시노드" ? "v2si" : z.v === "동오정밀" ? "v2do" : "", z.v));
      var c4 = E("td", "v2tk"), tk = E("div", "vn2t"), ii = E("i"), ci = cols.indexOf(x.k.nowI);
      cols.forEach(function (j, q2) { var sgm = E("s", q2 < ci ? "v2dn" : q2 === ci ? "v2cur" : ""); if (q2 === ci) sgm.style.setProperty("--c", stColor(st[j][1])); ii.appendChild(sgm); });
      tk.appendChild(ii); var lb = E("b", null, vnLab(st, x.k.nowI) + nnWait(x.k)); lb.style.color = stColor(st[x.k.nowI] ? st[x.k.nowI][1] : ""); tk.appendChild(lb); c4.appendChild(tk); tr.appendChild(c4);
      tr.appendChild(E("td", "v2nx", x.k.nxI >= 0 && st[x.k.nxI] ? vnLab(st, x.k.nxI) + " " + md(r[5][x.k.nxI]) : "-"));
      tr.title = r[0] + " · 누르면 장비 공정 일정이 열립니다"; tr.onclick = function () { try { openEquip(r[0]); } catch (e) {} };
      eb.appendChild(tr);
    });
    if (!L.length) { var er = E("tr"), ec = E("td", "pcempty", "해당하는 장비가 없습니다"); ec.colSpan = 5; er.appendChild(ec); eb.appendChild(er); }
    et.appendChild(eb); s2.appendChild(et); g0.appendChild(s2);
    box.appendChild(g0);
    var vk = gs.map(function (g) { return g.v + g.ing.length + "/" + g.pre.length; }).join("|"); if (VN.anim || VN.ak !== vk) { VN.anim = false; VN.ak = vk; enter(g0); }
    venIns2(pgPanel("ven")); pgShow();
  };
  PGR.ven = function (p) { venIns2(p); };
  function venPreModal() {   // 시작 전 장비 → 창 (다음 공정 빠른 순)
    var st = VN.st || [], T = VN.today || ymdLocal(), L = [];
    (VN.gs || []).forEach(function (g) { g.pre.forEach(function (x) { L.push([x, g.v]); }); });
    var nd = function (x) { return x.k.nxI >= 0 ? x.r[5][x.k.nxI] || "9999" : "9999"; };
    L.sort(function (a, b) { var x = nd(a[0]), y = nd(b[0]); return x < y ? -1 : x > y ? 1 : 0; });
    var si = -1; st.forEach(function (s, j) { if (s[0] === "ship") si = j; });
    var ov = E("div"); ov.id = "pcflt"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); ov.appendChild(bx);
    var hd = E("div", "fh"), ht = E("div"); ht.appendChild(E("h3", null, "시작 전 장비")); ht.appendChild(E("p", null, L.length + "대 · 다음 공정 빠른 순 · 줄을 누르면 그 장비 일정")); hd.appendChild(ht);
    var xb = E("button", "fx", "닫기"); xb.type = "button"; hd.appendChild(xb); bx.appendChild(hd);
    var tw = E("div", "fb"), t = E("table", "pctb fmt"), th = E("thead"), tr = E("tr");
    ["PROJECT NO.", "TYPE", "업체", "다음 공정", "시작", "출하", "남은 날"].forEach(function (h, i) { tr.appendChild(E("th", i >= 4 ? "nm" : "", h)); }); th.appendChild(tr); t.appendChild(th);
    var tb = E("tbody");
    L.forEach(function (z, i) {
      var x = z[0], r = x.r, d = nd(x), sd = si >= 0 ? r[5][si] : "", dd = d !== "9999" ? dday(d) : null;
      var row = E("tr", "r" + (r[7] ? " u" : "")); row.style.setProperty("--ri", Math.min(i, 30));
      var c1 = E("td"); c1.appendChild(E("span", "pn" + (r[7] ? " u" : ""), r[0])); if (r[7]) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } row.appendChild(c1);
      row.appendChild(E("td", "ty", r[1] || "-")); row.appendChild(E("td", null, z[1]));
      var nl = x.k.nxI >= 0 && st[x.k.nxI] ? st[x.k.nxI][0] : ""; row.appendChild(E("td", null, nl ? ({ mat: "자재불출", frameIn: "FRAME 입고", wire: "FRAME 배선", module: "Module 작업", io: "I/O CHECK", lv1: "1차 LEVEL", insp1: "1차검수(DRY)", done: "제조완료", qc: "QC검수", acm: "ACM검수", pack: "PACKING", ship: "출하" })[nl] || st[x.k.nxI][1] : "일정 없음"));
      row.appendChild(E("td", "nm", d !== "9999" ? md(d) : "-")); row.appendChild(E("td", "nm", sd ? md(sd) : "-"));
      var tdd = E("td", "nm"); if (dd != null) tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "r" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "지남 " + (-dd) + "일" : "D-" + dd)); else tdd.appendChild(E("span", "mut", "일정 없음")); row.appendChild(tdd);
      row.onclick = function () { eqModal(r); };
      tb.appendChild(row);
    });
    if (!L.length) { var er = E("tr"), et = E("td", "pcempty", "시작 전 장비가 없습니다"); et.colSpan = 7; er.appendChild(et); tb.appendChild(er); }
    t.appendChild(tb); tw.appendChild(t); bx.appendChild(tw);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    function key(e) { if (e.key === "Escape" && !D.querySelector("#pceqm:not(.x)")) close(); }
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
    xb.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
  }
  function venIns2(p) {   /* 오른쪽: 곧 시작 (2주 안) · 이번 달 출하 완료 */
    p.innerHTML = ""; var gs = VN.gs || []; if (!gs.length) { p.appendChild(E("div", "inote ipad", "업체 정보를 받는 중입니다")); return; }
    var T = VN.today, st = VN.st || [], P = [], Z = [];
    gs.forEach(function (g) { g.pre.forEach(function (x) { var j = x.k.nxI >= 0 ? x.k.nxI : 0, d = x.r[5][j] || ""; if (d && d <= addY(T, 14)) P.push([d, x, g.v, j]); }); g.out.forEach(function (x) { if (x.k.sd.slice(0, 7) === T.slice(0, 7)) Z.push([x.k.sd, x, g.v]); }); });
    P.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }); Z.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    var s1 = iSec("곧 시작", "2주 안 · " + P.length + "대"); if (!P.length) s1.appendChild(E("div", "inote", "2주 안에 시작하는 장비가 없습니다"));
    P.forEach(function (z) { var dd = dday(z[0]); s1.appendChild(iItem(z[1].r[0], z[2] + " · " + vnLab(st, z[3]) + " " + md(z[0]), dd < 0 ? "지남" : dd === 0 ? "D-DAY" : "D-" + dd, z[1].r[7] ? "u" : dd <= 3 ? "w" : "", function () { try { openEquip(z[1].r[0]); } catch (e) {} })); });
    p.appendChild(s1);
    var s2 = iSec(VN.m + "월 출하 완료", Z.length + "대"); if (!Z.length) s2.appendChild(E("div", "inote", "이번 달 출하한 장비가 없습니다"));
    Z.forEach(function (z) { s2.appendChild(iItem(z[1].r[0], z[2] + " · 출하 " + md(z[0]), "", "", function () { try { openEquip(z[1].r[0]); } catch (e) {} })); });
    p.appendChild(s2);
  }


  function layKind(o) { var t = String((o && o.t) || "").toUpperCase(); return /EFEM/.test(t) ? "EFEM" : /PROCESS/.test(t) ? "PROCESS" : "SET"; }   // 종류는 TYPE 기준 · EFEM · PROCESS가 없으면 SET
  function LSN(i) { var t = LAYS[i] || ""; return t === "배선" ? "FRAME 배선" : t; }   // '배선' 단독 표기 안 함
  /* ── 2026-12-19 배치도를 동탄 대시보드 도면과 같은 그림(SVG)으로: 칸 크기 · 위치 · 세로 장비명 · 반 칸(EFEM/PROCESS) · 업체 표기 모두 같음 ── */
  var SVN = "http://www.w3.org/2000/svg";
  function sE(t, a, x) { var e = D.createElementNS(SVN, t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; }
  function lyFit(sv) {   // 그린 뒤 실제 글자 크기를 재서 칸(왼쪽 진행 막대 자리 빼고) 안에 들어오게 줄임 · 안 보일 때는 보일 때 다시
    if (!sv || !sv.isConnected) return;
    var gs = sv.querySelectorAll("g.slot, g.hs"), done = 0;
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i], r = null; for (var c = g.firstChild; c; c = c.nextSibling) if (c.tagName === "rect" && /\bsb\b/.test(c.getAttribute("class") || "")) { r = c; break; }
      if (!r) continue; var R = r.getBoundingClientRect(); if (!R.width || !R.height) continue; done = 1;
      var L0 = R.left + R.width * 0.13, R0 = R.right - R.width * 0.06, T0 = R.top + R.height * 0.02, B0 = R.bottom - R.height * 0.02;
      for (var t = g.firstChild; t; t = t.nextSibling) {
        if (t.tagName !== "text") continue; if (/\b(sid|sdue|smore|ssw)\b/.test(t.getAttribute("class") || "")) continue;
        var B = t.getBoundingClientRect(); if (!B.width) continue;
        var cx0 = (B.left + B.right) / 2, Lb = L0; for (var bq = g.firstChild; bq; bq = bq.nextSibling) if (bq.tagName === "rect" && /\bsp\b/.test(bq.getAttribute("class") || "")) { var BQ = bq.getBoundingClientRect(); if (B.bottom > BQ.top && B.top < BQ.bottom) Lb = Math.max(L0, BQ.right + R.width * 0.03); }   /* 왼쪽 진행 막대와 높이가 겹치는 글자는 막대 오른쪽부터 */
        var k = Math.min(1, 2 * (cx0 - Lb) / B.width, 2 * (R0 - cx0) / B.width, (B0 - T0) / B.height);   /* 가운데 정렬 글자라 양쪽 여유 중 좁은 쪽 기준 */
        if (k < 0.995) { var fs = parseFloat(getComputedStyle(t).fontSize) || 9; t.style.fontSize = (fs * k * 0.97).toFixed(2) + "px"; }
      }
    }
    if (!done && !sv._fitW) { sv._fitW = 1; var n = 0, iv = setInterval(function () { n++; if (!sv.isConnected || n > 120) { clearInterval(iv); return; } if (sv.getBoundingClientRect().width) { clearInterval(iv); lyFit(sv); } }, 500); }
  }
  function lySvg(SM, NXM, T, vc) {
    var sv = sE("svg", { viewBox: "312 -8 848 398", "class": "lyplan", role: "img", "aria-label": "동탄 CR4 배치도" });
    var W = function (x, y, w, h, c) { sv.appendChild(sE("rect", { x: x, y: y, width: w, height: h, "class": c })); };
    var Ln = function (x1, y1, x2, y2) { sv.appendChild(sE("line", { x1: x1, y1: y1, x2: x2, y2: y2, "class": "fixl" })); };
    W(322, 1, 828, 356, "wall"); W(326, 5, 714, 342, "room");
    W(1044, 5, 102, 346, "zone ship"); sv.appendChild(sE("text", { x: 1095, y: 168, "class": "rm sh", "text-anchor": "middle" }, "출하장")); sv.appendChild(sE("path", { d: "M1080 190h30m-9-7l9 7-9 7", "class": "arr" }));
    W(837, 359, 163, 21, "fix"); for (var st = 852; st < 1000; st += 8) Ln(st, 361, st, 378);
    sv.appendChild(sE("text", { x: 392, y: 300, "class": "rid", "text-anchor": "middle" }, "CR4"));
    sv.appendChild(sE("text", { x: 392, y: 318, "class": "rsub", "text-anchor": "middle" }, "CLEAN ROOM"));
    W(329, 16, 13.5, 115, "fix"); W(1014, 78, 12, 102, "fix"); W(1014, 224, 12, 116, "fix");
    Ln(390, 177, 938, 177);
    var VK = { "시노드": "s", "동오정밀": "d", "미지정": "n" };
    var stN = function (o) { return LSN(Math.max(0, o.st)) + (layWait(o) ? " 대기" : ""); }, colr = function (o) { return LAYC[Math.max(0, o.st)] || "#94a3b8"; }, prg = function (o) { return (Math.max(0, o.st) + 1) / LAYS.length; };
    var vlab = function (g, p, a, b) {
      var mk = function (y, v) { var t = sE("text", { x: p.x + p.w / 2, y: y, "class": "sid", "text-anchor": "middle" }); t.appendChild(sE("tspan", {}, p.id)); if (v) t.appendChild(sE("tspan", { "class": "svd " + VK[v], dx: 2.5 }, v)); t.setAttribute("data-vd", v || ""); g.appendChild(t); };
      mk(p.y - 6, a); if (b && b !== a) mk(p.y + p.h + 11, b);
    };
    var mark = function (g, p) {
      g.appendChild(sE("rect", { x: p.x - 2, y: p.y - 2, width: p.w + 4, height: p.h + 4, rx: 5, "class": "sdup" }));
      var x = p.x + p.w - 7, y = p.y + p.h - 7; g.appendChild(sE("rect", { x: x - 3, y: y - 3, width: 6, height: 6, "class": "sdm", transform: "rotate(45 " + x + " " + y + ")" }));
    };
    var pick = function (g, id, list) { qa("svg.lyplan g.slot.ysel").forEach(function (z) { z.classList.remove("ysel"); }); g.classList.add("ysel"); layPick(id, list); };
    var vd = function (o) { return o ? layVd(o) || "미지정" : ""; };
    function half(g, p, k, o, top, TT, si) {
      var inn = o && o.inD && o.inD <= TT, gap = 3, hh = (p.h - gap) / 2, y0 = top ? p.y : p.y + hh + gap, cx = p.x + p.w / 2, lk = o ? laySoloK(o) : k;
      var h = sE("g", { "class": "hs " + (inn ? "on" : o ? "pre" : "emp") + (k === "E" && lk === "E" ? " ef" : ""), style: "--c:" + (inn ? colr(o) : "transparent") });
      h.appendChild(sE("rect", { x: p.x, y: y0, width: p.w, height: hh, rx: 3.5, "class": "sb" }));
      if (!o) { h.appendChild(sE("text", { x: cx, y: y0 + hh / 2 + 2.5, "class": "yd", "text-anchor": "middle" }, "비어 있음")); g.appendChild(h); return ""; }
      var fx = k === "E" && lk === "E", fl = fx && !top;
      if (fx) h.appendChild(sE("rect", { x: p.x + 5, y: top ? y0 + 2.2 : y0 + hh - 4.2, width: p.w - 10, height: 2, rx: 1, "class": "hfx" }));
      var nm = laySplit(o.n)[0], sb = laySub(o.n), kl = lk === "E" ? "EFEM" : lk === "P" ? "PROCESS" : "SET";
      var dt = inn ? stN(o) : (o.inD ? layMd(o.inD) + " 예정" : "예정");
      var y = fl ? y0 + 12.5 : y0 + 10, yK = fl ? y0 + hh - 9.5 : y; if (!fl) y += 11.5;
      var fz = function (t, mx, k2) { return "font-size:" + Math.min(mx, (p.w - 7) / (Math.max(3, String(t).length) * k2)).toFixed(1) + "px"; };
      h.appendChild(sE("text", { x: cx, y: yK, "class": "yk", "text-anchor": "middle", style: fz(kl, 6.2, 0.7) }, kl));
      h.appendChild(sE("text", { x: cx, y: y, "class": "hn" + (inn ? "" : " pre"), "text-anchor": "middle", style: fz(nm, 9.6, 0.6) }, nm));
      if (sb) { y += 9.5; h.appendChild(sE("text", { x: cx, y: y, "class": "hs2" + (inn ? "" : " pre"), "text-anchor": "middle", style: fz(sb, 8, 0.58) }, sb)); }
      y += sb ? 10 : 11;
      h.appendChild(sE("text", { x: cx + 1.5, y: y, "class": "yd", "text-anchor": "middle", style: "font-size:" + Math.min(8.4, (p.w - 9) / (Math.max(3, dt.length) * 0.56)).toFixed(1) + "px" }, dt));
      if (inn) { var ph = (hh - 8) * prg(o); h.appendChild(sE("rect", { x: p.x + 2.2, y: y0 + hh - 4 - ph, width: 2.2, height: ph, rx: 1.1, "class": "sp" })); }
      h.appendChild(sE("title", {}, "동탄 " + p.id + " · " + (fx ? "EFEM (고정 자리)" : kl) + "\n" + o.n + " · " + (inn ? stN(o) : (o.inD ? layMd(o.inD) + " 입고 예정" : "입고 예정"))));
      h.addEventListener("click", function (ev) { ev.stopPropagation(); var L0 = (si.pick || []).filter(function (z) { return z.n !== o.n; }); pick(g, p.id, [o].concat(L0)); });
      h.setAttribute("data-vd", vd(o)); g.appendChild(h); return vd(o);
    }
    LAYP.forEach(function (p, k) {
      var si = SM[p.id] || {}, TT = NXM && !si._keep ? "0" : T, e = TT === "0" ? null : si.cur, nx = si.next;
      var vs = [], g = sE("g", { "class": "slot" + (e ? " on" : nx ? " pre" : "") + (NXM && si._keep ? " keep" : "") + (NXM && si._sw && si._sw.lv ? " sw" + si._sw.lv : "") + (LS.id === p.id ? " ysel" : ""), style: "--c:" + (e ? colr(e) : "transparent") });
      var solo = laySolo(si, TT);
      if (solo) {
        g.setAttribute("class", "slot solo" + (NXM && si._keep ? " keep" : "") + (NXM && si._sw && si._sw.lv ? " sw" + si._sw.lv : "") + (LS.id === p.id ? " ysel" : ""));
        var isB = p.id.charAt(0) === "B", vE = half(g, p, "E", solo.E, isB, TT, si), vP = half(g, p, "P", solo.P, !isB, TT, si);
        vlab(g, p, isB ? vE : vP, isB ? vP : vE); vs = [vE, vP];
      } else {
        g.appendChild(sE("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: 4, "class": "sb" }));
        var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        var vt = function (x, y, t, cls, fs) { g.appendChild(sE("text", { x: x, y: y, "class": cls, "text-anchor": "middle", "dominant-baseline": "central", transform: "rotate(-90 " + x + " " + y + ")", style: "font-size:" + fs.toFixed(1) + "px" }, t)); };
        if (e) {
          var all = [e].concat(si.others || []);
          if (all.length > 1) {
            /* 2026-12-29 손성민 요청 (1안): 한 자리에 2대 이상이면 칸을 위아래로 나눠 장비마다 공정 · 이름 · 공정 색 · 진행 막대를 따로 (EFEM/PROCESS 칸과 같은 모양) · 4대 이상은 3대까지 그리고 '외 N대' */
            g.setAttribute("class", "slot solo multi" + (NXM && si._keep ? " keep" : "") + (NXM && si._sw && si._sw.lv ? " sw" + si._sw.lv : "") + (LS.id === p.id ? " ysel" : ""));
            var sb0 = g.querySelector("rect.sb"); if (sb0) g.removeChild(sb0);   // 바깥 칸 테두리 대신 장비마다 칸
            var nn = all.slice(0, 3), n3 = nn.length, gp3 = 3, hh3 = (p.h - gp3 * (n3 - 1)) / n3;
            nn.forEach(function (o, j) {
              var y0 = p.y + j * (hh3 + gp3), cx3 = p.x + p.w / 2 + 1.5, h = sE("g", { "class": "hs on", style: "--c:" + colr(o) });
              h.appendChild(sE("rect", { x: p.x, y: y0, width: p.w, height: hh3, rx: 3.5, "class": "sb" }));
              var stT3 = stN(o), nm3 = laySplit(o.n)[0], sb3 = laySub(o.n), sm = hh3 < 44;
              var fz3 = function (t, mx, k2) { return "font-size:" + Math.min(mx, (p.w - 9) / (Math.max(3, String(t).length) * k2)).toFixed(1) + "px"; };
              var yS = y0 + (sm ? 9 : 11.5), yN = yS + (sm ? 10 : 14);
              h.appendChild(sE("text", { x: cx3, y: yS, "class": "yst", "text-anchor": "middle", style: fz3(stT3, 6.6, 0.62) }, stT3));
              h.appendChild(sE("text", { x: cx3, y: yN, "class": "hn", "text-anchor": "middle", style: fz3(nm3, sm ? 7.6 : 8.4, 0.6) }, nm3));
              if (sb3) h.appendChild(sE("text", { x: cx3, y: yN + (sm ? 8.6 : 10.5), "class": "hs2", "text-anchor": "middle", style: fz3(sb3, sm ? 7 : 7.8, 0.58) }, sb3));
              var ph3 = (hh3 - 8) * prg(o); h.appendChild(sE("rect", { x: p.x + 2.2, y: y0 + hh3 - 4 - ph3, width: 2.2, height: ph3, rx: 1.1, "class": "sp" }));
              h.appendChild(sE("title", {}, "동탄 " + p.id + " · " + (j + 1) + "/" + all.length + "\n" + o.n + " · " + stT3));
              h.addEventListener("click", function (ev) { ev.stopPropagation(); var L1 = all.filter(function (z) { return z.n !== o.n; }); pick(g, p.id, [o].concat(L1)); });
              h.setAttribute("data-vd", vd(o)); g.appendChild(h);
            });
            if (all.length > 3) g.appendChild(sE("text", { x: p.x + p.w / 2, y: p.y + p.h + 11, "class": "sdue", "text-anchor": "middle" }, "외 " + (all.length - 3) + "대"));
          } else {
            var stT = stN(e), top = 19, ch = p.h - top - 4, cy2 = p.y + top + ch / 2, sp2 = laySplit(e.n);
            g.appendChild(sE("text", { x: cx + 1.5, y: p.y + 13, "class": "sst", "text-anchor": "middle", style: "font-size:" + Math.min(7.2, (p.w - 12) / (Math.max(3, stT.length) * 0.6)).toFixed(1) + "px" }, stT));
            if (sp2[1]) { vt(cx - 5, cy2, sp2[0], "sn", Math.min(10.5, (ch - 10) / (sp2[0].length * 0.62))); vt(cx + 7, cy2, sp2[1], "sn s2", Math.min(8, (ch - 10) / (sp2[1].length * 0.6))); }
            else vt(cx, cy2, e.n, "sn", Math.min(10.5, (ch - 10) / (String(e.n).length * 0.62)));
          }
          if (all.length < 2) { var ph = (p.h - 8) * prg(e); g.appendChild(sE("rect", { x: p.x + 4, y: p.y + p.h - 4 - ph, width: 3, height: ph, rx: 1.5, "class": "sp" })); }
          if (si.dup && si.dup.length) mark(g, p);
          g.appendChild(sE("title", {}, "동탄 " + p.id + " · " + all.map(function (o) { return o.n + " · " + stN(o); }).join("\n") + (nx ? "\n다음 입고: " + nx.n + (nx.inD ? " (" + layMd(nx.inD) + ")" : "") : "")));
          g.addEventListener("click", function () { pick(g, p.id, si.pick && si.pick.length ? si.pick : all); });
          all.forEach(function (o) { vs.push(vd(o)); });
        } else if (nx) {
          var sp3 = laySplit(nx.n), fs3 = function (n) { return Math.min(10.5, (p.h - 14) / (String(n).length * 0.62)); };
          if (sp3[1]) { vt(cx - 5, cy, sp3[0], "sn pre", fs3(sp3[0])); vt(cx + 7, cy, sp3[1], "sn pre s2", Math.min(8, (p.h - 14) / (sp3[1].length * 0.6))); }
          else vt(cx, cy, nx.n, "sn pre", fs3(nx.n));
          g.appendChild(sE("text", { x: cx, y: p.y + p.h + 12, "class": "sdue", "text-anchor": "middle" }, nx.inD ? layMd(nx.inD) + " 입고" : "입고 예정"));
          if (NXM && si._sw && si._sw.lv) g.appendChild(sE("text", { x: cx, y: p.y + 11, "class": "ssw", "text-anchor": "middle" }, laySwT(si._sw)));
          if (si.dup && si.dup.length) mark(g, p);
          g.appendChild(sE("title", {}, "동탄 " + p.id + (NXM ? " · 다음 입고" : " · 비어 있음") + "\n입고 예정: " + nx.n + (nx.inD ? " (" + layMd(nx.inD) + ")" : "")));
          g.addEventListener("click", function () { pick(g, p.id, si.pick && si.pick.length ? si.pick : [nx]); });
          vs.push(vd(nx));
        } else g.appendChild(sE("title", {}, "동탄 " + p.id + " · 빈 자리"));
        var vl = []; vs.forEach(function (v) { if (v && vl.indexOf(v) < 0) vl.push(v); });
        vlab(g, p, vl[0] || "", vl[1] || "");
      }
      vs.forEach(function (v) { if (v && vc[v] != null) vc[v]++; });
      if (LAYV !== "all") {   // 업체 거르기: 고른 업체가 아닌 칸은 흐리게
        var hz = g.querySelectorAll("g.hs");
        if (hz.length) { var any = false; for (var i = 0; i < hz.length; i++) { var ok = hz[i].getAttribute("data-vd") === LAYV; any = any || ok; if (!ok) hz[i].classList.add("vdim"); } g.querySelectorAll("text.sid").forEach(function (t) { if (!any || t.getAttribute("data-vd") !== LAYV) t.classList.add("vdim"); }); }
        else if (vs.indexOf(LAYV) < 0) g.classList.add("vdim");
      }
      sv.appendChild(g);
    });
    var wrap = E("div", "lysvw"); wrap.appendChild(sv); return wrap;
  }
  /* ── 배치도: 동탄 대시보드 도면처럼 크게 (위 B줄 · 아래 A줄 · 오른쪽 출하장) ── */
  window.renderLay = renderLay = function () {
    var box = $("lay"); if (!box) return; box.innerHTML = "";
    var Lq = layEqs(), g = E("div", "pgw");
    var built = window.SR && SR.idx && SR.idx.built ? "Backlog " + SR.idx.built + " 기준" : "";
    var vc = { "시노드": 0, "동오정밀": 0, "미지정": 0 };
    var seg = pgSeg([["all", "전체"], ["시노드", "시노드"], ["동오정밀", "동오정밀"], ["미지정", "미지정"]], LAYV, function (k) { LAYV = k; try { localStorage.setItem("layv", k); } catch (e) {} renderLay(); });
    var hd = pgHead("동탄 CR4 배치도", "칸을 누르면 오른쪽에 그 자리 장비와 공정 일정 · " + built, null), u0 = q(".pgup", hd); if (u0) u0.parentNode.removeChild(u0); g.appendChild(hd); box.appendChild(g);
    if (!Lq) { g.appendChild(E("div", "pcempty", SR.err ? SR.err : "배치도를 불러오는 중입니다")); layIns2(pgPanel(11)); pgShow(); return; }
    var T = SR.idx.today, SM = laySlots(Lq, T), used = 0, pre = 0, eqN = 0;
    LAYP.forEach(function (pp) { var si = SM[pp.id] || {}; if (si.cur) { used++; eqN += 1 + (si.more || 0); } else if (si.next) pre++; });
    var SM0 = SM, NL0 = layNext(SM0, T), hot = NL0.filter(function (x) { return x.A.length && x.sw.lv === "r"; }).length, NXM = LAYNX, TT = T;   // 🔜 2026-12-08 보기: 다음 입고 (동탄 대시보드와 같음)
    if (NXM) SM = layNextSM(SM0, T);
    LS.sum = [["장비", eqN, "대"], ["사용 자리", used + " / " + LAYP.length, ""], ["빈 자리", LAYP.length - used, ""], ["입고 예정", pre, "대"]];
    var vd = function (o) { return o ? layVd(o) || "미지정" : ""; }, vcls = function (v) { return v === "시노드" ? "s" : v === "동오정밀" ? "d" : "n"; };
    var pane0 = E("div", "pcpane lyp"), plan = E("div", "lyf" + (LAYNX ? " nx" : "")), fl = E("div", "lyg");
    function lab(id, v, bottom) { var l = E("div", "lyl" + (bottom ? " bt" : "")); l.appendChild(E("b", null, id)); if (v) l.appendChild(E("span", "v " + vcls(v), v)); return l; }
    function card(o, kind, si, id) {   // 칸 하나 = 장비 하나 · 글자는 가로로만 (이름 · 공정 · 출하 D-day · 공정 진행 칸)
      var inn = o && o.inD && o.inD <= TT, stI = inn ? Math.max(0, o.st) : 0, c = E("button", "lyc" + (inn ? " on" : " pre") + (kind ? " half" : " full") + (o.u ? " u" : "")); c.type = "button";
      c.style.setProperty("--c", inn ? LAYC[stI] : "#94a3b8");
      var kd = layKind(o);
      var r = idxRow(o.n), sh = r && r[5] ? r[5][shipI()] : "", dd = sh ? dday(sh) : null, hasD = !NXM && dd != null && dd >= 0 && dd <= 14, swt = NXM && si && si._sw ? laySwT(si._sw) : "";
      var top = E("div", "lt2"); top.appendChild(E("span", "k", hasD || swt ? "" : kd));   // 출하 D-day가 있으면 종류는 이름 아래로
      if (hasD) top.appendChild(E("em", dd <= 1 ? "r" : dd <= 3 ? "o" : "", dd === 0 ? "D-DAY" : "D-" + dd));
      else if (swt) top.appendChild(E("em", si._sw.lv === "r" ? "r" : "o", swt));   // 다음 입고 보기: PACKING 날(또는 전) 입고 빨강 · 다음 날 주황
      c.appendChild(top);
      var sp = laySplit(o.n), sb = laySub(o.n), sub = [hasD || swt ? kd : "", sb].filter(Boolean).join(" · "), nm = E("div", "nm2"); nm.appendChild(E("b", "n", sp[0])); if (sub) nm.appendChild(E("small", null, sub)); c.appendChild(nm);
      var bt = E("div", "lb2");
      if (inn) { var seg = E("div", "sg"); for (var k = 0; k < LAYS.length; k++) seg.appendChild(E("i", k < stI ? "d" : k === stI ? "c" : "")); bt.appendChild(seg); }
      bt.appendChild(E("span", "s", inn ? LSN(stI) + (layWait(o) ? " 대기" : "") : (o.inD ? layMd(o.inD) + " 입고" : "입고 예정")));
      c.appendChild(bt);
      c.title = o.n + " · " + (o.t || "") + " · " + (inn ? LSN(stI) + (layWait(o) ? " 대기" : "") : (o.inD ? layMd(o.inD) + " 입고 예정" : "입고 예정")) + (sh ? " · 출하 " + md(sh) : "");
      c.onclick = function (e) { e.stopPropagation(); var L0 = (si.pick || []).filter(function (y) { return y.n !== o.n; }); layPick(id, [o].concat(L0)); };   // 누른 장비를 맨 위에 (입고 예정 장비도 눌림)
      return c;
    }
    function slot(id, col, row) {
      var si = SM[id] || {}, e = si.cur, nx = si.next; TT = NXM && !si._keep ? "0" : T;   // 다음 입고 보기: 다음 장비는 모두 '입고 예정'으로
      var solo = laySolo(si, TT), w = E("div", "lys" + (!NXM ? "" : si._keep ? " keep" : si._sw && si._sw.lv ? " sw" + si._sw.lv : "")); w.style.gridColumn = String(col); w.style.gridRow = String(row);
      var vs = [];
      if (solo) {
        var isB = id.charAt(0) === "B", oT = isB ? solo.E : solo.P, oB = isB ? solo.P : solo.E;
        w.appendChild(lab(id, vd(oT || oB)));
        var st2 = E("div", "lyst two");
        [[oT, isB ? "EFEM" : "PROCESS"], [oB, isB ? "PROCESS" : "EFEM"]].forEach(function (z) { if (z[0]) { st2.appendChild(card(z[0], layKind(z[0]), si, id)); vs.push(vd(z[0])); } else st2.appendChild(E("div", "lyc emp half", "빈 자리")); });
        w.appendChild(st2);
        w.appendChild(oB && vd(oB) !== vd(oT) ? lab(id, vd(oB), true) : E("div", "lyl bt"));
      } else {
        var all = e ? [e].concat(si.others || []) : nx ? [nx] : [];
        w.appendChild(lab(id, vd(all[0])));
        var st1 = E("div", "lyst");
        if (!all.length) st1.appendChild(E("div", "lyc emp full", "빈 자리"));
        else if (all.length > 1) { var mc = E("button", "lyc on full many"); mc.type = "button"; mc.style.setProperty("--c", LAYC[Math.max(0, e.st)]); var mt = E("div", "lt2"); mt.appendChild(E("span", "k", all.length + "대")); mc.appendChild(mt); var vt2 = E("div", "ml2"); all.slice(0, 4).forEach(function (o) { var b2 = E("b", o.u ? "u" : null, layShort(o.n)); vt2.appendChild(b2); }); mc.appendChild(vt2); mc.appendChild(E("div", "lb2", null)); mc.lastChild.appendChild(E("span", "s", LSN(Math.max(0, e.st)) + (all.length > 1 ? " 외" : ""))); mc.onclick = function () { layPick(id, si.pick && si.pick.length ? si.pick : all); }; st1.appendChild(mc); }
        else st1.appendChild(card(all[0], "", si, id));
        all.forEach(function (o) { vs.push(vd(o)); });
        w.appendChild(st1);
        w.appendChild(!e && nx && !NXM ? E("div", "lyl bt q", nx.inD ? layMd(nx.inD) + " 입고" : "입고 예정") : E("div", "lyl bt"));
      }
      if (si.dup && si.dup.length) w.appendChild(E("div", "lyx", "연달아 입고 " + si.dup.map(function (o) { return layMd(o.inD); }).join(" · ")));
      vs.forEach(function (v) { if (v && vc[v] != null) vc[v]++; });
      if (LAYV !== "all" && vs.indexOf(LAYV) < 0) w.classList.add("dim");
      if (LS.id === id) w.classList.add("pk");
      return w;
    }
    var svw = lySvg(SM, NXM, T, vc); plan.className += " svgm";
    TT = T;
    /* 2026-12-08 배치도 위 줄 (동탄 대시보드와 같음): 왼쪽 = 업체 · 보기 / 오른쪽 = 자리 수 */
    var tb = E("div", "lytb"), tl = E("div", "tbl"), tr0 = E("div", "tbr");
    tl.appendChild(E("b", null, "업체")); tl.appendChild(seg);
    var seg2 = pgSeg([["0", "지금 배치"], ["1", "다음 입고", hot || ""]], NXM ? "1" : "0", function (k) { var v = k === "1"; if (v === LAYNX) return; LAYNX = v; renderLay(); });
    var hs = q("small", seg2); if (hs) hs.className = "r";
    seg2.lastChild.title = "자리마다 다음에 들어올 장비 · PACKING 날(또는 전) 입고는 빨강";
    tl.appendChild(E("b", null, "보기")); tl.appendChild(seg2);
    var st = function (a, b, c, cls) { var x = E("span", cls || ""); x.appendChild(D.createTextNode(a)); x.appendChild(E("b", null, String(b))); if (c) x.appendChild(D.createTextNode(c)); tr0.appendChild(x); };
    if (NXM) { st("다음 입고 ", NL0.length, " 자리"); st("PACKING 날(또는 전)에 입고 ", hot, "", "r"); st("다음 날 입고 ", NL0.filter(function (x) { return x.sw.lv === "o"; }).length, "", "o"); }
    else { st("CR4 ", used, " / " + LAYP.length + " 자리 사용"); st("빈 자리 ", LAYP.length - used); st("입고 예정 ", pre); }
    tb.appendChild(tl); tb.appendChild(tr0); pane0.appendChild(tb);
    plan.appendChild(svw); pane0.appendChild(plan);
    var lg = E("div", "lylg"); if (!NXM) LAYS.forEach(function (s, k) { var sp = E("span"); var ii = E("i"); ii.style.background = LAYC[k]; sp.appendChild(ii); sp.appendChild(D.createTextNode(LSN(k))); lg.appendChild(sp); }); if (!NXM) { var lp = E("span", "q"); lp.appendChild(E("i")); lp.appendChild(D.createTextNode("점선 = 입고 예정")); lg.appendChild(lp); var lp2 = E("span", "q2"); lp2.appendChild(E("i")); lp2.appendChild(D.createTextNode("왼쪽 막대 = 공정 진행")); lg.appendChild(lp2); }
    if (NXM) [["r", "PACKING 날(또는 전)에 입고"], ["o", "PACKING 다음 날 입고"], ["k", "다음 입고가 없는 자리 (지금 장비)"]].forEach(function (z) { var s2 = E("span", "w " + z[0]); s2.appendChild(E("i")); s2.appendChild(D.createTextNode(z[1])); lg.appendChild(s2); });
    pane0.appendChild(lg);
    g.appendChild(pane0);
    var svf = q("svg.lyplan", svw); lyFit(svf); try { if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { lyFit(svf); }); } catch (eF) {}   // 글자가 칸 밖으로 나가지 않게 실제 크기를 재서 줄임 (그린 바로 다음 · 글꼴을 다 받은 뒤 한 번 더)
    try {   // 🔜 2026-12-08 다음 입고 · 자리 바뀜 (FRAME 입고 빠른 순 · PACKING 날 입고는 빨강)
      var NL = layNext(SM, T);
      if (NL.length) {
        var nR = NL.filter(function (x) { return x.sw.lv === "r"; }).length, nO = NL.filter(function (x) { return x.sw.lv === "o"; }).length;
        var pn = E("div", "pcpane lynx"), ph = E("div", "pcph"); ph.appendChild(E("h2", null, "다음 입고 · 자리 바뀜")); ph.appendChild(E("span", "c", "자리마다 다음에 들어올 장비 · FRAME 입고 빠른 순 · " + NL.length + "자리" + (nR ? " · PACKING 날(또는 전)에 입고 " + nR + "자리" : "") + (nO ? " · 다음 날 입고 " + nO + "자리" : ""))); pn.appendChild(ph);
        var tt = tb0([["자리", "", "64px"], ["지금 장비", ""], ["PACKING", "nm", "92px"], ["출하", "nm", "92px"], ["다음 장비", ""], ["FRAME 입고", "nm", "96px"], ["확인", "", "140px"]]);
        NL.forEach(function (x, k) {
          var tr = E("tr", "r" + (x.sw.lv === "r" ? " u" : "")); tr.style.setProperty("--ri", Math.min(k, 30));
          var c0 = td(tr, "", "pn"); c0.textContent = x.id;
          var c1 = td(tr, ""); c1.textContent = ""; if (x.A.length) x.A.forEach(function (o, j) { if (j) c1.appendChild(E("br")); c1.appendChild(E("b", null, o.n)); }); else c1.appendChild(E("span", "mut", "빈 자리"));
          td(tr, x.pk ? md(x.pk) : "-", "nm"); td(tr, x.out ? md(x.out) : "-", "nm");
          var c4 = td(tr, ""); c4.textContent = ""; c4.appendChild(E("b", null, x.nx.n)); if (x.w > 1) { c4.appendChild(D.createTextNode(" ")); c4.appendChild(pill("외 " + (x.w - 1) + "대", "")); } if (x.nx.sq) { c4.appendChild(D.createTextNode(" ")); var sp = pill("배치현황 표 기준", ""); sp.title = "FRAME 배치현황 표에만 있고 Backlog에는 아직 없는 장비입니다"; c4.appendChild(sp); } if (x.nx.inD && x.nx.inD <= T) { c4.appendChild(D.createTextNode(" ")); var od = pill("입고일 지남", "r"); od.title = "FRAME 입고일이 지났는데 아직 이 자리에 들어오지 못했습니다 (앞 장비가 자리에 있음)"; c4.appendChild(od); }
          var c5 = td(tr, "", "nm"); c5.textContent = ""; c5.appendChild(E("b", null, x.nx.inD ? md(x.nx.inD) : "미정"));
          var tg = x.sw.lv ? pill(x.sw.g < 0 ? "PACKING 전 입고" : x.sw.g === 0 ? "PACKING 당일" : "PACKING 다음 날", x.sw.lv === "r" ? "r" : "w") : x.A.length ? E("span", "mut", x.sw.g != null ? "PACKING " + x.sw.g + "일 뒤" : x.sw.t) : pill("빈 자리에 입고", "b"); tg.title = x.sw.t; td(tr, tg);
          var pl = [x.nx].concat(x.A).filter(function (o) { return o.r; }); if (pl.length) tr.onclick = function () { layPick(x.id, pl); }; else tr.style.cursor = "default";
          tt[1].appendChild(tr);
        });
        var tw = E("div", "srw"); tw.appendChild(tt[0]); pn.appendChild(tw); g.appendChild(pn);
      }
    } catch (eNl) { console.error(eNl); }
    qa("button", seg).forEach(function (b, k) { var key = ["all", "시노드", "동오정밀", "미지정"][k]; if (key !== "all") { b.appendChild(E("small", null, String(vc[key]))); if (!vc[key] && key === "미지정") b.style.display = "none"; } });
    LS.list = null; layIns2(pgPanel(11)); pgShow();
  };
  PGR[11] = function (p) { layIns2(p); };
  function layIns2(p) {
    layIns(p);
    var Lq = window.SR && SR.idx ? layEqs() : null; if (!Lq) return;
    var T = SR.idx.today, SM = laySlots(Lq, T), s3 = iSec("자리별 장비", "");
    LAYP.slice().sort(function (a, b) { return a.id[0] !== b.id[0] ? (a.id[0] < b.id[0] ? 1 : -1) : (+a.id.slice(1)) - (+b.id.slice(1)); }).forEach(function (pp) {
      var si = SM[pp.id] || {}, A = si.cur ? [si.cur].concat(si.others || []) : [], nx = si.next;
      var sub = A.length ? A.map(function (o) { var mg = eqNm(mgrOf(o.r)); return o.n + (mg ? " · " + mg : ""); }).join(" / ") : nx ? "다음 입고 " + nx.n + (nx.inD ? " · " + layMd(nx.inD) : "") : "비어 있음";
      var tag = A.length ? (A.length > 1 ? A.length + "대" : LSN(Math.max(0, A[0].st)) + (layWait(A[0]) ? " 대기" : "")) : "";
      s3.appendChild(iItem(pp.id, sub, tag, (A.length ? "" : "w") + (LS.id === pp.id ? " on" : ""), si.pick && si.pick.length ? function () { layPick(pp.id, si.pick); } : null));
    });
    p.appendChild(s3);
  }
  // 고르면 도면 칸에도 표시
  var _lp2 = window.layPick; window.layPick = layPick = function (id, list) { _lp2(id, list); qa("#lay .lys.pk").forEach(function (x) { x.classList.remove("pk"); }); qa("#lay .lys").forEach(function (x) { var l = q(".lyl b", x); if (l && l.textContent === id) x.classList.add("pk"); }); };

  /* ───────── 꾸미기: 나만의 제조1-B (이 PC · 내 이름별로 기억) ─────────
   *  자주 쓰는 화면(메뉴 맨 위) · 메뉴에서 숨기기 · 시작 화면 · 강조 색 · 화면 크기 · 테마 · 앱 이름 · 현황판 구성 · 자동 잠금 · 도구 줄 · 배경 점 */
  var CUS_DEF = { fav: [], hide: [], start: "home", color: "blue", size: "m", theme: "", title: "", sort: "", noEmpty: false, lock: 60, dots: true, rSeg: true, rCur: true, rNum: false, rEq: false, rW: "m", rPos: "l", xm: true, xm2: false, base1219: 0, rail1219: 0 };
  var CUS = window.PCCUS = cusLoad(), CUSN = "";
  function cusKey() { var n = ""; try { n = sget("pcName") || myName() || ""; } catch (e) {} return "pcCus_" + n; }
  function cusLoad() { var o = {}; try { o = JSON.parse(localStorage.getItem(cusKey()) || "{}") || {}; } catch (e) {} var r = {}; for (var k in CUS_DEF) r[k] = o[k] != null ? o[k] : (Array.isArray(CUS_DEF[k]) ? CUS_DEF[k].slice() : CUS_DEF[k]);
    // 2026-12-19 모두 같은 기본 화면(어두운 남색 · 파랑 강조)으로 한 번 맞춤 · 그 뒤에 꾸미기에서 바꾼 건 그대로 둠
    if (!r.rail1219 && cusKey() !== "pcCus_") { r.rNum = false; r.rail1219 = 1; try { localStorage.setItem(cusKey(), JSON.stringify(r)); } catch (eR) {} }   // 2026-12-19 왼쪽 메뉴 새 모양(번호 없이) · 꾸미기에서 다시 켤 수 있음
    if (!r.base1219 && cusKey() !== "pcCus_") { r.theme = ""; r.color = "blue"; r.base1219 = 1; try { localStorage.setItem(cusKey(), JSON.stringify(r)); sset("pcTheme", "dark"); } catch (eB) {} try { themeSet("dark"); } catch (eT) {} }
    return r; }
  function cusSave() { try { localStorage.setItem(cusKey(), JSON.stringify(CUS)); } catch (e) {} }
  var CUS_COL = {   // [밝게 강조, 어둡게 글자, 어둡게 버튼]
    blue: ["", "", ""], teal: ["#0d8a80", "#2dd4bf", "#0f9a8e"], violet: ["#6b45e0", "#a78bfa", "#7356ec"],
    orange: ["#c2570c", "#fb923c", "#d2620f"], green: ["#15803d", "#4ade80", "#16a34a"], indigo: ["#4338ca", "#818cf8", "#5149e6"]
  };
  var CUS_COLN = { blue: "파랑", teal: "청록", violet: "보라", orange: "주황", green: "초록", indigo: "남색" };
  var CUS_SZ = { s: [0.92, "작게"], m: [1, "보통"], l: [1.08, "크게"] };
  var CUS_MQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function cusApply(redraw) {
    var st = D.getElementById("pccuscss"); if (!st) { st = E("style"); st.id = "pccuscss"; D.head.appendChild(st); }
    var c = CUS_COL[CUS.color] || CUS_COL.blue, css = "";
    if (c[0]) css += 'html.pcx[data-pct="light"]{--pcacc:' + c[0] + ';--pcblue:' + c[0] + ';--pcaccS:color-mix(in srgb,' + c[0] + ' 11%,transparent)}html.pcx[data-pct="dark"]{--pcacc:' + c[1] + ';--pcblue:' + c[2] + ';--pcaccS:color-mix(in srgb,' + c[1] + ' 15%,transparent)}';
    var z = (CUS_SZ[CUS.size] || CUS_SZ.m)[0]; if (z !== 1) css += "html.pcx body{zoom:" + z + "}";
    if (!CUS.dots) css += "html.pcx body,html.pcx[data-pct] body{background-image:none!important}";
    H0.classList.toggle("cusnz", !!CUS.noEmpty);
    H0.classList.toggle("cusnrs", !CUS.rSeg); H0.classList.toggle("cusnrc", !CUS.rCur); H0.classList.toggle("cusnrn", !CUS.rNum);
    ["r", "t", "b"].forEach(function (k) { H0.classList.toggle("rp" + k, CUS.rPos === k); });   // 메뉴 자리: 왼쪽(기본) · 오른쪽 · 위 · 아래
    var rw = { s: 232, m: 0, l: 300 }[CUS.rW] || 0; if (rw) css += "html.pcx{--pcr:" + rw + "px}";
    if (CUS.rEq && window.pcEqOpen) window.pcEqOpen();
    H0.classList.toggle("pcmix", CUS.theme === "mix");   // 섞기: 왼쪽 메뉴 · 위 줄은 어둡게, 가운데는 밝게
    if (CUS.theme === "mix" && c[0]) css += "html.pcx.pcmix #pcrail,html.pcx.pcmix #pctop,html.pcx.pcmix #pctool{--pcacc:" + c[1] + ";--pcblue:" + c[2] + ";--pcaccS:color-mix(in srgb," + c[1] + " 15%,transparent)}";
    st.textContent = css;
    LOCK_MS = Math.max(5, Math.min(60, +CUS.lock || 60)) * 60000;
    if (CUS.theme === "auto" && CUS_MQ) themeSet(CUS_MQ.matches ? "dark" : "light"); else if (CUS.theme === "light" || CUS.theme === "dark") themeSet(CUS.theme); else if (CUS.theme === "mix") themeSet("light");
    cusTitle(); try { xmApply(); } catch (eX) {}   // 제조1-B는 그대로 · 오른쪽에 내가 정한 이름
    cusRail();
    if (redraw) { try { if (HM.on) { HM.last = ""; homeRender(false); } } catch (e) {} try { pcSync(); } catch (e2) {} }
  }
  function frTint() {   // 창 제목 줄 색 = 위 줄 색 (테두리 없이 이어지게)
    try { var c = getComputedStyle(H0).getPropertyValue("--pcfr").trim(); if (/var\(/.test(c) || !c) c = H0.getAttribute("data-pct") === "light" && !H0.classList.contains("pcmix") ? "#ffffff" : "#000000"; var m = D.querySelector('meta[name="theme-color"]'); if (m && m.getAttribute("content") !== c) m.setAttribute("content", c); } catch (e) {}
  }
  try { new MutationObserver(frTint).observe(H0, { attributes: true, attributeFilter: ["data-pct", "class"] }); } catch (e) {} setTimeout(frTint, 0);
  /* 크리스마스 (11/23 ~ 12/31): 소나무 초록 · 금색 강조 · 위 줄 전구 줄 · 눈 내림 (위 줄 · 로그인 · 로딩 장면) · 꾸미기에서 끌 수 있음 */
  function xmSeason() { var d = new Date(), m = d.getMonth(), n = d.getDate(), on = (m === 10 && n >= 23) || m === 11; try { if (localStorage.getItem("xmasPreview") === "1") on = true; } catch (e) {} return on; }
  // 2026-12-16 꾸미기에서 끈 크리스마스가 다시 켤 때 잠깐 보였다 사라지던 것: 이름을 알기 전(로그인 전)에는 이 PC에서 마지막으로 정한 값(pcxmLast)을 씀
  function xmWant() {
    var known = cusKey() !== "pcCus_", off;
    // 2026-12-19 크리스마스 꾸밈은 기본 꺼짐 (휴대폰 새 디자인과 같은 남색 화면) · 꾸미기에서 켠 사람만
    if (known) { off = CUS.xm2 !== true; try { localStorage.setItem("pcxmLast2", off ? "0" : "1"); } catch (e) {} }
    else { try { off = localStorage.getItem("pcxmLast2") !== "1"; } catch (e) { off = true; } }
    return xmSeason() && !off;
  }
  function xmApply() {
    var on = xmWant(); H0.classList.toggle("pcxm", on);
    if (on) { snowOn(D.getElementById("pcs")); snowOn(D.getElementById("pctop")); garland(); }
  }
  var SNOW = [];
  function snowOn(host) {
    if (!host || host._snow) return; var cv = D.createElement("canvas"); cv.className = "pcsnow"; cv.setAttribute("aria-hidden", "true"); if (host.id === "pcs") host.appendChild(cv); else host.insertBefore(cv, host.firstChild); host._snow = 1;
    var ctx = cv.getContext("2d"), F = [], W = 0, Hh = 0, dpr = Math.min(2, window.devicePixelRatio || 1), last = 0, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function size() { var r = cv.getBoundingClientRect(); W = r.width; Hh = r.height; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, Hh * dpr); var want = Math.round(W * Hh / (host.id === "pcs" ? 9000 : 2600)); want = Math.min(host.id === "pcs" ? 220 : 60, want); while (F.length < want) F.push(flake(true)); F.length = want; }
    function flake(any) { return { x: Math.random() * W, y: any ? Math.random() * Hh : -6, r: .6 + Math.random() * (host.id === "pcs" ? 2.2 : 1.4), s: .25 + Math.random() * .7, w: Math.random() * 6.28, a: .35 + Math.random() * .55 }; }
    function draw(t) {
      if (!H0.classList.contains("pcxm")) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
      if (D.hidden || !cv.offsetParent && host.id !== "pcs") return;
      if (t - last < 33) return; var dt = Math.min(3, (t - last) / 16.7); last = t;
      if (cv.width !== Math.round(cv.getBoundingClientRect().width * dpr)) size();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hh);
      var col = H0.getAttribute("data-pct") === "light" && host.id !== "pcs" && !H0.classList.contains("pcmix") ? "150,170,205" : "255,255,255";
      F.forEach(function (f) { if (!still) { f.w += .02 * dt; f.y += f.s * dt; f.x += Math.sin(f.w) * .35 * dt; if (f.y > Hh + 6) { var n = flake(false); f.x = n.x; f.y = n.y; f.r = n.r; f.s = n.s; f.a = n.a; } } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = "rgba(" + col + "," + f.a + ")"; ctx.fill(); });
    }
    size(); SNOW.push(draw); try { new ResizeObserver(size).observe(cv); } catch (e) {}
    if (SNOW.length === 1) (function loop(t) { SNOW.forEach(function (fn) { try { fn(t || 0); } catch (e) {} }); requestAnimationFrame(loop); })();
  }
  function garland() {   // 위 줄 아래 끝에 전구 줄 (빨강 · 금 · 초록 · 흰색 번갈아 · 천천히 반짝)
    var top = D.getElementById("pctop"); if (!top) return; var g = D.getElementById("pcgar"); if (!g) { g = E("div"); g.id = "pcgar"; g.setAttribute("aria-hidden", "true"); top.appendChild(g); }
    var n = Math.max(12, Math.round((top.getBoundingClientRect().width || 1400) / 34)); if (g.children.length === n) return; g.innerHTML = "";
    for (var i = 0; i < n; i++) { var b = E("i", "c" + (i % 4)); b.style.setProperty("--i", i); b.style.left = ((i + .5) / n * 100).toFixed(3) + "%"; b.style.setProperty("--y", (Math.sin((i + .5) / n * Math.PI * 6) * 2.5 + 3).toFixed(2) + "px"); g.appendChild(b); }
  }
  window.addEventListener("resize", function () { if (H0.classList.contains("pcxm")) garland(); });
  setInterval(function () { if (!H0.classList.contains("pcxm")) return; var p = D.getElementById("pcs"); if (p && !p._snow) snowOn(p); var t = D.getElementById("pctop"); if (t && !t._snow) { snowOn(t); garland(); } }, 1500);
  setInterval(function () { var on = xmWant(); if (on !== H0.classList.contains("pcxm")) xmApply(); }, 60000);   // 12/31 지나면 저절로 꺼짐
  if (CUS_MQ && CUS_MQ.addEventListener) CUS_MQ.addEventListener("change", function () { if (CUS.theme === "auto") themeSet(CUS_MQ.matches ? "dark" : "light"); });
  function cusTitle() {   // 이름표만 바꿈 (글자를 칠 때 화면 전체를 다시 적용하지 않아 깜빡이지 않음)
    [q("#pctop .lgc span"), q("#pcrail .br span")].forEach(function (el) { if (!el) return; var x = q(".cust", el.parentNode); if (!CUS.title) { if (x) x.parentNode.removeChild(x); return; } if (!x) { x = E("em", "cust"); el.parentNode.insertBefore(x, el.nextSibling); } if (x.textContent !== CUS.title) x.textContent = CUS.title; });
  }
  window.addEventListener("tmh", function () { try { cusRail(); } catch (e) {} });
  function cusRail() {   // 메뉴: 숨긴 화면 빼기 · '자주 쓰는 화면' 묶음을 맨 위에
    var dv0 = false; try { dv0 = !!rsDev(); } catch (eD) {}
    qa("#pcrail .nv").forEach(function (b) { var th = typeof tmhOn === "function" && tmhOn(b.dataset.k); if (!b.classList.contains("fv")) b.classList.toggle("cushide", CUS.hide.indexOf(b.dataset.k) >= 0); b.classList.toggle("tmhide", !!th); b.classList.remove("tmdev"); });   // 🙈 팀 전체 숨김 (개발자도 메뉴에서 빠짐 · 다시 보이게는 설정 → 개발자 목록에서)
    var old = D.getElementById("pcfav"); if (old) old.parentNode.removeChild(old);
    var fav = CUS.fav.filter(function (k) { return (NAME[k] || NAME[+k]) && (k !== "wr" || wrOk()) && (k !== "agl" || agOk()) && (typeof tmhOn !== "function" || !tmhOn(k)); }); if (!fav.length) return;
    var w = E("div"); w.id = "pcfav"; w.appendChild(E("div", "gp", "자주 쓰는 화면"));
    fav.forEach(function (k) { var kk = /^\d+$/.test(k) ? +k : k, b = E("button", "nv fv"); b.type = "button"; b.dataset.k = String(k); b.appendChild(E("sup", null, "")); b.appendChild(E("span", null, NAME[kk])); b.appendChild(E("em")); b.onclick = function () { pcGo(kk); }; w.appendChild(b); });
    var hr = q("#pcrail > hr"); if (hr) hr.parentNode.insertBefore(w, hr.nextSibling);
  }
  /* 꾸미기 창: 오른쪽에서 열림 · 바꾸면 바로 적용 · 이 PC에 내 이름으로 기억 */
  function cusOpen() {
    var ov = D.getElementById("pccus"); if (ov) { ov.parentNode.removeChild(ov); }
    ov = E("div"); ov.id = "pccus"; var pn = E("aside", "cp"); pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "꾸미기"); ov.appendChild(pn);
    var hd = E("div", "ch"); var ht = E("div"); ht.appendChild(E("h3", null, "꾸미기")); ht.appendChild(E("p", null, "바꾸면 바로 적용됩니다 · 이 PC에 " + (myName() ? pnm(myName()) + " 이름으로" : "") + " 기억합니다")); hd.appendChild(ht);
    var xb = E("button", "cx", "닫기"); xb.type = "button"; xb.onclick = close; hd.appendChild(xb); pn.appendChild(hd);
    var bd = E("div", "cb"); pn.appendChild(bd);
    function sec(t, sub) { var s0 = E("section", "cs"); var h = E("h4", null, t); s0.appendChild(h); if (sub) s0.appendChild(E("p", "csub", sub)); bd.appendChild(s0); return s0; }
    function seg(opts, val, fn) { var w = E("div", "cseg"); opts.forEach(function (o) { var b = E("button", o[0] === val ? "on" : "", o[1]); b.type = "button"; b.onclick = function () { qa("button", w).forEach(function (x) { x.classList.toggle("on", x === b); }); fn(o[0]); }; w.appendChild(b); }); return w; }
    function tog(lab, on, fn) { var r = E("label", "ctg"); var i = E("input"); i.type = "checkbox"; i.checked = !!on; i.onchange = function () { fn(i.checked); }; r.appendChild(i); r.appendChild(E("i")); r.appendChild(E("span", null, lab)); return r; }
    function set(k, v) { CUS[k] = v; cusSave(); cusApply(true); }
    var ALL = []; NAV.forEach(function (g) { g[1].forEach(function (x) { if (x[0] === "wr" && !wrOk()) return; if (x[0] === "agl" && !agOk()) return; ALL.push([String(x[0]), x[1], g[0]]); }); });
    // 1) 자주 쓰는 화면
    var s1 = sec("자주 쓰는 화면", "메뉴 맨 위에 따로 모읍니다 · 최대 6개 · 끌어서 순서를 바꿉니다");
    var favL = E("div", "cfl"); s1.appendChild(favL);
    var pick = E("div", "cpk"); s1.appendChild(pick);
    function drawFav() {
      favL.innerHTML = "";
      if (!CUS.fav.length) favL.appendChild(E("div", "cz", "아래에서 화면을 누르면 여기에 추가됩니다"));
      CUS.fav.forEach(function (k, i) {
        var it = ALL.filter(function (a) { return a[0] === k; })[0]; if (!it) return;
        var r = E("div", "cfi"); r.draggable = true; r.dataset.i = i; r.appendChild(E("b", null, String(i + 1))); r.appendChild(E("span", null, it[1]));
        var rm = E("button", null, "빼기"); rm.type = "button"; rm.onclick = function () { CUS.fav.splice(i, 1); set("fav", CUS.fav); drawFav(); }; r.appendChild(rm);
        r.ondragstart = function (e) { e.dataTransfer.setData("text/plain", String(i)); r.classList.add("dg"); };
        r.ondragend = function () { r.classList.remove("dg"); };
        r.ondragover = function (e) { e.preventDefault(); r.classList.add("ov"); }; r.ondragleave = function () { r.classList.remove("ov"); };
        r.ondrop = function (e) { e.preventDefault(); var a = +e.dataTransfer.getData("text/plain"), b = i; if (a === b || isNaN(a)) return drawFav(); var x = CUS.fav.splice(a, 1)[0]; CUS.fav.splice(b, 0, x); set("fav", CUS.fav); drawFav(); };
        favL.appendChild(r);
      });
      pick.innerHTML = "";
      ALL.forEach(function (a) { var on = CUS.fav.indexOf(a[0]) >= 0, b = E("button", on ? "on" : "", a[1]); b.type = "button"; b.disabled = !on && CUS.fav.length >= 6;
        b.onclick = function () { var j = CUS.fav.indexOf(a[0]); if (j >= 0) CUS.fav.splice(j, 1); else if (CUS.fav.length < 6) CUS.fav.push(a[0]); set("fav", CUS.fav); drawFav(); }; pick.appendChild(b); });
    }
    drawFav();
    // 2) 시작 화면
    var s2 = sec("시작 화면", "앱을 켜면 처음 보이는 화면입니다");
    var sel = E("select", "csel"); ALL.filter(function (a) { return a[0] === "home" || /^\d+$/.test(a[0]); }).forEach(function (a) { var o = E("option", null, a[1]); o.value = a[0]; if (a[0] === String(CUS.start)) o.selected = true; sel.appendChild(o); });
    sel.onchange = function () { set("start", sel.value); }; s2.appendChild(sel);
    // 3) 색 · 크기 · 테마
    var s3 = sec("보기", "");
    s3.appendChild(E("div", "cl", "강조 색"));
    var cw = E("div", "ccol"); Object.keys(CUS_COL).forEach(function (k) { var b = E("button", CUS.color === k ? "on" : ""); b.type = "button"; b.title = CUS_COLN[k]; var sw = E("i"); sw.style.background = CUS_COL[k][0] || "#2f6fe6"; b.appendChild(sw); b.appendChild(E("span", null, CUS_COLN[k]));
      b.onclick = function () { qa("button", cw).forEach(function (x) { x.classList.toggle("on", x === b); }); set("color", k); }; cw.appendChild(b); }); s3.appendChild(cw);
    s3.appendChild(E("div", "cl", "화면 크기"));
    s3.appendChild(seg([["s", "작게"], ["m", "보통"], ["l", "크게"]], CUS.size, function (v) { set("size", v); }));
    s3.appendChild(E("div", "cl", "테마"));
    s3.appendChild(seg([["light", "밝게"], ["dark", "어둡게"], ["mix", "섞기"], ["auto", "PC 설정 따라"]], CUS.theme || (H0.getAttribute("data-pct") === "light" ? "light" : "dark"), function (v) { set("theme", v); }));
    s3.appendChild(E("p", "csub", "섞기 = 메뉴와 위 줄은 어둡게, 가운데 화면은 밝게"));
    s3.appendChild(tog("배경 점 무늬", CUS.dots, function (v) { set("dots", v); }));
    if (xmSeason()) s3.appendChild(tog("크리스마스 꾸밈 (12월 31일까지)", CUS.xm2 === true, function (v) { set("xm2", v); }));
    // 4) 앱 이름
    var s4 = sec("내 이름표", "왼쪽 위 '제조1-B' 오른쪽에 붙는 글자입니다 · 비우면 안 붙습니다");
    var ti = E("input", "cin"); ti.type = "text"; ti.maxLength = 14; ti.placeholder = "예: 동탄 현장"; ti.value = CUS.title || ""; ti.oninput = function () { CUS.title = ti.value.trim(); cusTitle(); clearTimeout(ti._t); ti._t = setTimeout(cusSave, 300); }; s4.appendChild(ti);
    // 5) 현황판
    var s5 = sec("대시보드", "");
    s5.appendChild(E("div", "cl", "장비 카드 기본 정렬"));
    s5.appendChild(seg([["ship", "출하 빠른 순"], ["urg", "긴급 먼저"], ["loc", "자리 순"]], CUS.sort || "ship", function (v) { CUS.sort = v; HM.sort = v; set("sort", v); }));
    s5.appendChild(tog("장비 없는 공정 칸 숨기기", CUS.noEmpty, function (v) { set("noEmpty", v); }));

    // 5-2) 왼쪽 메뉴 모양
    var s5b = sec("메뉴", "");
    s5b.appendChild(E("div", "cl", "메뉴 자리"));
    s5b.appendChild(seg([["l", "왼쪽"], ["t", "위"], ["b", "아래"], ["r", "오른쪽"]], CUS.rPos || "l", function (v) { set("rPos", v); }));
    s5b.appendChild(E("p", "csub", "위 · 아래는 메뉴가 가로 한 줄로 바뀝니다 · 폭과 아래 항목은 왼쪽 · 오른쪽일 때 적용됩니다"));
    s5b.appendChild(E("div", "cl", "메뉴 폭"));
    s5b.appendChild(seg([["s", "좁게"], ["m", "보통"], ["l", "넓게"]], CUS.rW || "m", function (v) { set("rW", v); }));
    s5b.appendChild(tog("위 고르기 줄 (전체 · 작업 · 장비 · 품질)", CUS.rSeg, function (v) { set("rSeg", v); }));
    s5b.appendChild(tog("지금 보는 화면 칸", CUS.rCur, function (v) { set("rCur", v); }));
    s5b.appendChild(tog("메뉴 번호 (01 · 02 …)", CUS.rNum, function (v) { set("rNum", v); }));
    s5b.appendChild(tog("장비 묶음 늘 펼쳐 두기", CUS.rEq, function (v) { set("rEq", v); }));
    // 6) 메뉴에서 숨기기
    var s6 = sec("메뉴에서 숨기기", "잘 안 쓰는 화면을 메뉴에서 뺍니다 · 찾기와 바로 가기로는 계속 열 수 있습니다");
    var hw = E("div", "chd"); ALL.filter(function (a) { return a[0] !== "home"; }).forEach(function (a) { hw.appendChild(tog(a[1], CUS.hide.indexOf(a[0]) >= 0, function (v) { var j = CUS.hide.indexOf(a[0]); if (v && j < 0) CUS.hide.push(a[0]); if (!v && j >= 0) CUS.hide.splice(j, 1); set("hide", CUS.hide); })); }); s6.appendChild(hw);
    // 7) 잠금 · 도구 줄
    var s7 = sec("잠금 · 도구 줄", "");
    s7.appendChild(E("div", "cl", "자동 잠금 (최대 1시간)"));
    s7.appendChild(seg([["15", "15분"], ["30", "30분"], ["60", "1시간"]], String(CUS.lock || 60), function (v) { set("lock", +v); }));
    s7.appendChild(tog("아래 도구 줄 숨기기", H0.classList.contains("pctmin"), function (v) { H0.classList.toggle("pctmin", v); try { localStorage.setItem("pctoolMin", v ? "1" : ""); } catch (e) {} }));
    // 아래: 되돌리기
    var ft = E("div", "cf"); var rs = E("button", "crs", "처음 설정으로 되돌리기"); rs.type = "button";
    rs.onclick = function () { if (!rs.classList.contains("ask")) { rs.classList.add("ask"); rs.textContent = "한 번 더 누르면 되돌립니다"; setTimeout(function () { rs.classList.remove("ask"); rs.textContent = "처음 설정으로 되돌리기"; }, 3000); return; }
      CUS = window.PCCUS = cusLoad(); for (var k in CUS_DEF) CUS[k] = Array.isArray(CUS_DEF[k]) ? CUS_DEF[k].slice() : CUS_DEF[k]; cusSave(); cusApply(true); cusOpen(); };
    ft.appendChild(rs); var dn = E("button", "cdn", "저장"); dn.type = "button"; dn.onclick = close; ft.appendChild(dn); pn.appendChild(ft);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    ov.onmousedown = function (e) { if (e.target === ov) close(); };
    function key(e) { if (e.key === "Escape" && !D.querySelector("#pceqm:not(.x)")) close(); }
    D.addEventListener("keydown", key, true);
    function close() { try { clearInterval(tw); } catch (eTw) {} D.removeEventListener("keydown", key, true); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); }
  }
  D.getElementById("pccusb").onclick = cusOpen;
  cusApply(false);
  setInterval(function () { var k = cusKey(); if (k !== CUSN) { var f = CUSN !== ""; CUSN = k; if (f) { CUS = window.PCCUS = cusLoad(); cusApply(true); } } }, 1500);   // 다른 사람이 로그인하면 그 사람 설정으로
  CUSN = cusKey();

  /* ───────── 탭 미리 받기: 첫 화면이 뜨고 6초 뒤부터 하나씩 (장비통계 · 연차 · 수입검사 · 부적합 · FT · 지난달 근무시간 · 올해 순위)
   *  → 탭을 누르면 기다리지 않고 바로 · 10분마다 한 번 더 (화면이 보일 때만 · 다른 요청 중이면 다음에) */
  var PF = { ing: false, at: 0 };
  function pfJobs() {
    var J = [], now = Date.now(), fresh = function (t) { return t && now - t < 540000; };
    try { if (window.ST && !(ST.loaded && fresh(PF.st))) J.push(function () { PF.st = Date.now(); return loadStats(); }); } catch (e) {}
    try { if (window.LV && !(LV.loaded && fresh(PF.lv))) J.push(function () { PF.lv = Date.now(); return loadLeave(); }); } catch (e) {}
    try { if (window.IN && !(IN.loaded && fresh(PF.in))) J.push(function () { PF.in = Date.now(); return loadInsp(false); }); } catch (e) {}
    try { if (window.NC && !(NC.loaded && fresh(PF.nc))) J.push(function () { PF.nc = Date.now(); return loadNc(false); }); } catch (e) {}
    try { if (window.FT && !fresh(FT.at)) J.push(function () { return loadFt(false); }); } catch (e) {}
    try { if (typeof loadPj === "function" && !fresh(PF.pj)) J.push(function () { PF.pj = Date.now(); return loadPj(false); }); } catch (e) {}
    try { if (typeof ftpLoad2 === "function" && ftpCan() && !fresh(PF.ftp)) J.push(function () { PF.ftp = Date.now(); return ftpLoad2(false); }); } catch (e) {}   // FT 작업자별 실적도 미리
    J.push(function () {   // 수입검사 · 부적합: 처음 열면 바로 보이는 맨 위 장비 2대의 검사 목록까지
      var wt = function () { return new Promise(function (r) { setTimeout(r, 1200); }); }, byL = function (a, b) { return a.l < b.l ? 1 : a.l > b.l ? -1 : 0; };
      try { if (IN.data && IN.data.list && !IN.data.error) inLV(IN.data).filter(function (x) { return x.p > 0; }).sort(byL).slice(0, 2).forEach(function (x) { inspLoadAll(x.e); }); } catch (e) {}
      try { if (NC.data && NC.data.list && !NC.data.error) ncL(NC.data).filter(function (x) { return x.c != null ? x.c : x.p > 0; }).sort(byL).slice(0, 2).forEach(function (x) { ncLoadAll(x.e); }); } catch (e) {}
      return wt();
    });
    try {   // 지난달 · 지지난달 근무시간 표 + 올해 순위(7월 ~ 지난달)
      var T = todayY(), y = +T.slice(0, 4), tm = +T.slice(5, 7), nm = myName(), PL = [];   // 🗓 지난달부터 2026년 7월까지 (해 넘겨도) · 가까운 3달만 자주
      for (var k = 1; k <= 36; k++) { var dk = new Date(y, tm - 1 - k, 1), ymk = dk.getFullYear() + "-" + ("0" + (dk.getMonth() + 1)).slice(-2); if (ymk < HY_START) break; PL.push([ymk, k <= 2]); }
      if (nm) PL.forEach(function (pq) { (function (ym, near) {
        var o = hyGet(ym), hp = HGP[ym], stale = !o || now - o.at > (near ? 3600000 : 604800000), stale2 = near && (!hp || now - hp.at > 600000);
        if (stale || stale2) J.push(function () { return call("getHoursCell", [nm, ym + "-01"]).then(function (r) {
          if (!(r && r.grid && r.grid.rows)) return; var rows = {}; Object.keys(r.grid.rows).forEach(function (n) { rows[n] = hyRowT(r.grid.rows[n]); });
          hyPut(ym, { at: Date.now(), rows: rows, ok: true }); r.grid.ym = r.grid.ym || ym; HGP[ym] = { g: r.grid, at: Date.now() }; try { hpgPut(r.grid); } catch (e2) {}
        }); });
      })(pq[0], pq[1]); });
    } catch (e) {}
    return J;
  }
  function pfRun() {
    if (PF.ing || !appOn() || D.hidden) return; try { if (viewOnly()) return; } catch (e) {}
    var J = pfJobs(); if (!J.length) return; PF.ing = true; PF.at = Date.now();
    var bad = 0, slow = function (e) { return /network timeout|서버 응답이 늦|failed to fetch|load failed/i.test(String(e && e.message || e)); };
    var nx = function () { var j = J.shift(); if (!j) { PF.ing = false; return; } var p; try { p = j(); } catch (e) { p = null; }
      Promise.resolve(p).then(function () { bad = 0; setTimeout(nx, 250); }, function (e) { if (slow(e) && ++bad >= 2) { PF.ing = false; PF.at = Date.now(); return; } setTimeout(nx, 250); }); };   // ⚡ 연달아 2번 응답 없음 → 서버가 바쁨: 미리 받기는 10분 쉼
    nx();
  }
  PF.wait = 20000 + Math.floor(Math.random() * 70000);   // ⚡ 2026-12-07 속도 분석: 첫 미리 받기 2.5초 → PC마다 20~90초 (여러 PC가 같이 다시 열려도 한꺼번에 몰리지 않게)
  setInterval(function () { if (!appOn() || PF.ing) return; if (!PF.go) { if (BT.on) return; PF.go = Date.now(); return; } if (Date.now() - PF.go < PF.wait) return; if (!PF.at || Date.now() - PF.at > 600000) pfRun(); }, 2000);

  /* 처음 한 번 */
  function first() {
    try {
      var g = $("gate"), gOn = g && getComputedStyle(g).display !== "none";
      var lastK = ""; try { lastK = sessionStorage.getItem(LASTK) || ""; } catch (e) {}
      if (!lastK && CUS && CUS.start && CUS.start !== "home" && /^\d+$/.test(CUS.start)) lastK = CUS.start;   // 꾸미기: 시작 화면
      if (lastK && lastK !== "home" && /^\d+$/.test(lastK)) { HM.on = false; H0.classList.remove("pchm"); } else { HM.on = true; H0.classList.add("pchm"); }
      if (!gOn && appOn()) { bootShow(); if (!HM.on && +lastK !== (window.cur || 0)) setTab(+lastK); }
      else loginShow(pcMsg($("gmsg").textContent), $("gmsg").className === "bad");
      pcLayout(window.cur || 0); pcSync();
      if (HM.on) homeRender(false); else if ((window.cur || 0) < 2 && bS(store[window.cur || 0])) render();
      if (!gOn && appOn()) { try { loadEquipIndex(false); } catch (e) {} idleHours(); }
    } catch (e) { console.error(e); try { sMode(appOn() ? "gone" : "lg"); } catch (e2) {} }
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", first); else first();
  setInterval(function () { if (appOn()) pcSync(); }, 5000);
  // 업로드 · 근무시간 등 뒤에서 받은 값이 오면 현황판 아래 칸도 같이 (다시 그릴 때 움직임 없음)
  setInterval(function () { if (!HM.on || !appOn()) return; var sg = [window.U && U.data ? U.data.total : -1, window.H && H.meta ? 1 : 0, window.SR && SR.idx ? 1 : 0, window.store && store.leave ? 1 : 0].join(); if (sg !== HM.sg) { var f = HM.sg != null; HM.sg = sg; if (f) homeRender(false); } }, 1500);

  /* ───────── 2026-12-08 내 오늘 · 내 장비 일정 바뀜 · 찾기 칸에서 바로 처리 · 오늘 내가 한 일 ─────────
   *  모두 이미 받아 둔 자료(장비 목록 · 업로드 · 근무시간)로 계산 · 화면을 열 때 서버 요청을 더 하지 않음
   *  일정 바뀜: 이 PC에 하루 한 번 내 장비 공정 날짜를 적어 두고 그 전 날 적어 둔 것과 비교
   *  오늘 한 일: 이 PC에서 저장한 것(근무시간 · 업로드 완료 · 작업자)을 오늘 하루 적어 두고 되돌리기 */
  var ME = { chgAll: false, busy: 0 }, LG = { mute: false, open: false, hold: {} };
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function mdw(k) { return md(k) + "(" + WDK[dowOf(k)] + ")"; }
  function isWorkD(k) { var w = dowOf(k); return w !== 0 && w !== 6 && !(window.KR_HOLI || {})[k]; }
  function prevWorkD(k) { var x = k; for (var i = 0; i < 10; i++) { x = addY(x, -1); if (isWorkD(x)) return x; } return addY(k, -1); }
  function dDiff(a, b) { return Math.round((new Date(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - new Date(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5); }
  function isNumV(v) { return /^\d{1,2}(\.\d+)?$/.test(String(v == null ? "" : v).trim()); }
  function hBlank(v) { v = String(v == null ? "" : v).trim(); return v === "" || WEEKEND_MARK.test(v); }
  function hMeta() { return (window.H && H.meta) || cget("hours"); }
  function hCell(name, k) {   // 받아 둔 근무시간 표에서 그 칸 (모르면 null)
    try {
      var M = hMeta(), G = M && M.grid, ty = String((M && M.today) || "").slice(0, 4), ym = k.slice(0, 7);
      var g = G && G.rows && (G.ym ? G.ym === ym : (+G.m === +k.slice(5, 7) && ty === k.slice(0, 4))) ? G : (hpgAll() || {})[ym];
      var r = g && g.rows && g.rows[name]; if (!r) return null;
      var v = (r.v || [])[+k.slice(8, 10) - 1]; return String(v == null ? "" : v).trim();
    } catch (e) { return null; }
  }
  function wkNow(me) {   // 이번 주 순수 근무 (근무시간 화면을 안 열었어도 받아 둔 값으로)
    try { var M = hMeta(), w = M && M.week; if (!w || w.cur < 0) return null; var r = (w.rows || []).filter(function (x) { return x.n === me; })[0]; return r ? { h: wkPure(r, w.cur), lim: w.limit || 52, w: w } : null; } catch (e) { return null; }
  }
  function wkInThis(k) { try { var M = hMeta(), w = M && M.week, c = w && w.weeks && w.weeks[w.cur]; return !!c && k >= c.from && k <= c.to; } catch (e) { return false; } }
  function hrs(x) { x = Math.round(x * 10) / 10; return String(x); }
  function mineRows(me) { var I = window.SR && SR.idx; return I && I.rows ? I.rows.filter(function (r) { return rOk(r) && String(r[2] || "").indexOf(me) >= 0; }) : []; }
  function canEdit() { try { return !(typeof viewOnly === "function" && viewOnly()); } catch (e) { return true; } }

  /* ① 내 오늘 줄 (대시보드 맨 위) */
  function meStrip(T) {
    var me = myName(), I = window.SR && SR.idx; if (!me || !I || !I.rows) return null;
    var S = I.stages || [], mine = mineRows(me);
    var w = E("div", "mest"); w.setAttribute("data-a", "");
    var who = E("div", "mwho"); who.appendChild(E("small", null, mdw(T) + " 내 오늘")); who.appendChild(E("b", null, me));
    who.appendChild(E("span", null, "아침 8:30 알림과 같은 기준입니다")); w.appendChild(who);
    var cs = E("div", "mcel");
    function cell(lab, big, unit, sub, cls, fn, tip) {
      var c = E("button", "mcx" + (cls ? " " + cls : "")); c.type = "button"; c.onclick = fn; if (tip) c.title = tip;
      c.appendChild(E("small", null, lab)); var b = E("b"); b.appendChild(D.createTextNode(String(big))); if (unit) b.appendChild(E("i", null, unit)); c.appendChild(b);
      c.appendChild(E("p", null, sub)); cs.appendChild(c);
    }
    // 오늘 내 공정 (Backlog 날짜 = 그 공정이 끝나는 날)
    var tdy = []; mine.forEach(function (r) { (r[5] || []).forEach(function (d, j) { if (d === T && S[j]) tdy.push([r, j]); }); });
    var nx = null; if (!tdy.length) mine.forEach(function (r) { (r[5] || []).forEach(function (d, j) { if (d > T && S[j] && (!nx || d < nx[2])) nx = [r, j, d]; }); });
    var tl = function (x) { return x[0][0] + " " + stName(S[x[1]]); };
    cell("오늘 내 공정", tdy.length, "건", tdy.length ? tdy.slice(0, 2).map(tl).join(" · ") + (tdy.length > 2 ? " 외 " + (tdy.length - 2) + "건" : "") : nx ? "다음: " + md(nx[2]) + " " + tl(nx) : mine.length ? "오늘 끝나는 공정이 없습니다" : "담당 장비가 없습니다",
      tdy.length ? "on" : "", function () {
        var seen = {}, L = []; tdy.forEach(function (x) { if (!seen[x[0][0]]) { seen[x[0][0]] = 1; L.push(x[0]); } });
        listWin("오늘 내 공정", mdw(T) + " · 내가 담당인 장비 중 공정 날짜가 오늘인 장비", L, function (r) { return tdy.filter(function (x) { return x[0] === r; }).map(function (x) { return stName(S[x[1]]); }).join(" · "); });
      });
    // 업로드 남음
    var u = window.U && U.data && !U.data.error && U.data.people ? U.data : null, up = null;
    if (u) { up = []; u.people.forEach(function (p) { if (p.name === me) (p.items || []).forEach(function (it) { up.push(it); }); }); }
    cell("업로드 남음", up ? up.length : "-", up ? "대" : "", up ? (up.length ? up.slice(0, 2).map(function (it) { return it.n + " " + (it.sheets || []).map(function (s) { return s.label; }).join("·"); }).join(" · ") + (up.length > 2 ? " 외 " + (up.length - 2) + "대" : "") : "내 업로드는 모두 끝났습니다") : "업로드 자료를 받는 중입니다",
      up && up.length ? "w" : "", function () { try { pcUpModal(); } catch (e) { pcGo(2); } });
    // 근무시간: 지난 근무일이 비어 있으면 빨강 · 오늘은 입력 전 / 완료
    var pw = prevWorkD(T), cP = hCell(me, pw), cT = hCell(me, T);
    if (cP === "" ) cell("근무시간", md(pw), "미입력", "누르면 " + mdw(pw) + " 칸으로 바로 갑니다", "r", function () { goPrevInput(me, pw); });
    else if (cT == null) cell("근무시간", "-", "", "근무시간 자료를 받는 중입니다", "", function () { pcGo(3); });
    else if (hBlank(cT)) cell("근무시간", isWorkD(T) ? "입력 전" : "쉬는 날", "", isWorkD(T) ? "Ctrl K 명령어에서 '오늘 9시간'처럼 바로 넣습니다" : "오늘은 근무일이 아닙니다", "", function () { goPrevInput(me, T); });
    else cell("근무시간", cT, isNumV(cT) ? "시간" : "", "오늘 입력을 마쳤습니다" + (cP && isNumV(cP) ? " · " + md(pw) + " " + cP + "시간" : ""), "ok", function () { goPrevInput(me, T); });
    // 이번 주 52시간
    var wk = wkNow(me);
    if (!wk) cell("이번 주", "-", "", "근무시간 화면을 한 번 열면 보입니다", "", function () { pcGo(3); });
    else {
      var lf = wk.lim - wk.h, days = lf > 0 ? wkLeftDays(me) : [], per = days.length ? Math.ceil(lf / days.length * 2) / 2 : 0;
      cell("이번 주", hrs(wk.h), "/ " + wk.lim + "시간", lf < 0 ? wk.lim + "시간을 " + hrs(-lf) + "시간 넘었습니다" : lf === 0 ? wk.lim + "시간을 채웠습니다" : days.length ? "남은 평일 " + days.length + "일 · 하루 " + hrs(per) + "시간이면 채웁니다" : wk.lim + "시간까지 " + hrs(lf) + "시간 남았습니다",
        lf < 0 ? "r" : "", function () { pcGo(3); });
      var g = E("i", "mwk"); var gi = E("em"); gi.style.width = Math.min(100, wk.h / wk.lim * 100).toFixed(1) + "%"; g.appendChild(gi); cs.lastChild.appendChild(g);
    }
    w.appendChild(cs);
    w.appendChild(chgPane(me, mine, T, I));
    return w;
  }
  /* ② 내 장비 일정 바뀜: 하루 한 번 적어 둔 것과 비교 */
  function chgCalc(me, mine, T, I) {
    var S = I.stages || [], cur = {};
    mine.forEach(function (r) { var o = {}; (r[5] || []).forEach(function (d, j) { if (S[j] && d) o[S[j][0]] = d; }); cur[r[0]] = o; });
    var k = "pcMine_" + me, st = lsGet(k) || {};
    if (st.day !== T) { if (st.m && st.day < T) st.prev = { day: st.day, m: st.m }; st.day = T; }
    st.m = cur; lsSet(k, st);
    var P = st.prev && st.prev.m; if (!P) return null;
    var out = [];
    Object.keys(cur).forEach(function (n) {
      var a = P[n], b = cur[n];
      if (!a) {   // 새로 맡은 장비 → 다음 공정
        var nk = null; S.forEach(function (s) { var d = b[s[0]]; if (d && d >= T && (!nk || d < nk[1])) nk = [s, d]; });
        if (nk) out.push({ n: n, s: stName(nk[0]), a: "", b: nk[1], nw: 1 }); return;
      }
      S.forEach(function (s) { var x = a[s[0]] || "", y = b[s[0]] || ""; if (x === y || !y || (y < T && (!x || x < T))) return; out.push({ n: n, s: stName(s), a: x, b: y }); });
    });
    out.sort(function (p, q2) { return p.b < q2.b ? -1 : p.b > q2.b ? 1 : 0; });
    return { L: out, from: st.prev.day };
  }
  function chgPane(me, mine, T, I) {
    var p = E("div", "mchg"), h = E("h4"); h.appendChild(D.createTextNode("내 장비 일정 바뀜")); p.appendChild(h);
    var c = null; try { c = chgCalc(me, mine, T, I); } catch (e) { console.error(e); }
    if (!c) { p.appendChild(E("p", "mz", "내일부터 어제와 비교해 바뀐 일정을 보여 드립니다.")); return p; }
    var lab = c.from === addY(T, -1) ? "어제 대비" : md(c.from) + " 대비";
    h.appendChild(E("span", null, lab + (c.L.length ? " · " + c.L.length + "건" : "")));
    if (!c.L.length) { p.appendChild(E("p", "mz", mine.length ? lab + " 바뀐 일정이 없습니다." : "담당 장비가 없습니다.")); return p; }
    var ls = E("div", "mcl" + (ME.chgAll ? " all" : ""));
    c.L.forEach(function (x) {
      var r = E("button", "mcr"); r.type = "button"; r.onclick = function () { try { openEquip(x.n); } catch (e) {} };
      r.appendChild(E("b", null, x.n));
      var d = E("span", "d" + (x.a && x.b > x.a ? " l" : x.a && x.b < x.a ? " e" : " n")); if (x.a) d.appendChild(E("s", null, md(x.a))); d.appendChild(D.createTextNode(md(x.b))); r.appendChild(d);
      var dd = x.a ? dDiff(x.a, x.b) : 0;
      r.appendChild(E("em", null, x.s + " · " + (x.nw ? "새로 담당" : !x.a ? "새로 잡힘" : dd > 0 ? dd + "일 늦어짐" : -dd + "일 당겨짐")));
      ls.appendChild(r);
    });
    p.appendChild(ls);
    if (c.L.length > 3) { var mb = E("button", "mcm", ME.chgAll ? "접기" : "외 " + (c.L.length - 3) + "건 더 보기"); mb.type = "button"; mb.onclick = function () { ME.chgAll = !ME.chgAll; ls.classList.toggle("all", ME.chgAll); mb.textContent = ME.chgAll ? "접기" : "외 " + (c.L.length - 3) + "건 더 보기"; }; p.appendChild(mb); }
    return p;
  }

  /* ④ 찾기 칸에서 바로 처리: '오늘 9시간' · '어제 8.5시간' · '12/5 10시간' · 'CC04-168 1차 업로드 완료' */
  function cmdParse(raw, T) {
    var t = String(raw || "").replace(/\s+/g, " ").trim(); if (!t) return null;
    var m = t.match(/^(?:(오늘|어제|그제|그저께|내일|모레)|(\d{1,2})\s*(?:\/|\.|월)\s*(\d{1,2})\s*일?)?\s*(?:근무\s*(?:시간\s*)?)?(\d{1,2}(?:[.,]\d+)?)\s*시간(?:\s*(?:저장|입력|넣기))?$/);
    if (m) {
      var k = T;
      if (m[1] === "어제") k = addY(T, -1); else if (m[1] === "내일") k = addY(T, 1); else if (m[1] === "모레") k = addY(T, 2); else if (m[1] === "그제" || m[1] === "그저께") k = addY(T, -2);
      else if (m[2]) { var y = +T.slice(0, 4), mo = +m[2], dy = +m[3]; if (mo < 1 || mo > 12 || dy < 1 || dy > 31) return null; k = y + "-" + ("0" + mo).slice(-2) + "-" + ("0" + dy).slice(-2); if (k > T) k = (y - 1) + k.slice(4); }
      return { k: "h", ymd: k, v: String(+m[4].replace(",", ".")) };
    }
    var u = t.match(/^(.+?)\s*(1차|2차|issue|이슈)?\s*(?:검수\s*)?(?:자료\s*)?(?:업로드\s*)?완료(?:\s*(?:처리|기록))?$/i);
    if (u && normQ(u[1]).length >= 3) return { k: "u", term: u[1].trim(), lab: u[2] ? (/이슈|issue/i.test(u[2]) ? "ISSUE" : u[2]) : "" };
    return null;
  }
  function cmdEval(c, T) {
    if (!c) return null;
    var me = myName();
    if (!canEdit()) return { bad: "보기 전용에서는 저장하지 않습니다", t: c.k === "h" ? "근무시간 저장" : "업로드 완료" };
    if (c.k === "h") {
      var t0 = "근무시간 저장 · " + (me || "-") + " · " + mdw(c.ymd) + " · " + c.v + "시간", o = { k: "h", me: me, ymd: c.ymd, v: c.v, t: t0 };
      if (!me) { o.bad = "내 이름을 먼저 정합니다"; return o; }
      try { if (typeof isChief === "function" && isChief()) { o.bad = "총괄팀장은 근무시간을 보기만 합니다"; return o; } } catch (e) {}
      if (c.ymd > T) { o.bad = "앞으로의 날짜는 넣지 않습니다"; return o; }
      if (!(+c.v > 0 && +c.v <= 24)) { o.bad = "0.5 ~ 24시간으로 넣습니다"; return o; }
      var cur = hCell(me, c.ymd);
      if (cur != null && !hBlank(cur)) {
        if (!isNumV(cur)) { o.bad = mdw(c.ymd) + "에 '" + cur + "' 기록이 있어 근무시간 탭에서 고칩니다"; o.go = function () { goPrevInput(me, c.ymd); }; return o; }
        if (+cur === +c.v) { o.bad = "이미 " + cur + "시간으로 들어 있습니다"; return o; }
        o.ow = true; o.warn = "지금 " + cur + "시간이 들어 있어 " + c.v + "시간으로 바꿉니다";
      }
      if (!isWorkD(c.ymd)) o.warn = (o.warn ? o.warn + " · " : "") + mdw(c.ymd) + "은 쉬는 날입니다 · 맞으면 Enter를 누릅니다";
      var wk = wkNow(me);
      if (wk && wkInThis(c.ymd)) {
        var nv = Math.round((wk.h - (cur && isNumV(cur) ? +cur : 0) + +c.v) * 10) / 10, lf = wk.lim - nv;
        o.sub = "이번 주 " + hrs(wk.h) + " → " + hrs(nv) + "시간 · " + (lf < 0 ? wk.lim + "시간을 " + hrs(-lf) + "시간 넘습니다" : lf === 0 ? wk.lim + "시간을 채웁니다" : wk.lim + "시간까지 " + hrs(lf) + "시간 남습니다");
        if (lf < 0) o.over = 1;
      } else o.sub = mdw(c.ymd) + " 칸에 저장합니다";
      o.ok = 1; return o;
    }
    var u = window.U && U.data && !U.data.error && U.data.people ? U.data : null, o2 = { k: "u", t: "업로드 완료로 기록" };
    if (!u) { o2.bad = "업로드 자료를 받는 중입니다 · 잠시 뒤 다시 합니다"; return o2; }
    var q0 = normQ(c.term), hit = [];
    u.people.forEach(function (p) { (p.items || []).forEach(function (it) { var n = normQ(it.n); if (n === q0 || n.indexOf(q0) >= 0) hit.push({ it: it, who: p.name, ex: n === q0 }); }); });
    var ex = hit.filter(function (x) { return x.ex; }); if (ex.length) hit = ex;
    if (!hit.length) { o2.bad = "업로드 남은 목록에서 '" + c.term + "'을 찾지 못했습니다"; return o2; }
    var names = {}; hit.forEach(function (x) { names[x.it.n] = 1; }); var nn = Object.keys(names);
    if (nn.length > 1) { o2.bad = nn.length + "대가 맞습니다 · 장비명을 더 씁니다: " + nn.slice(0, 4).join(" · ") + (nn.length > 4 ? " 외" : ""); return o2; }
    var h = hit[0], it = h.it, sh = it.sheets || [], s = null;
    if (c.lab) sh.forEach(function (x) { if (!s && normQ(x.label) === normQ(c.lab)) s = x; });
    else if (sh.length === 1) s = sh[0];
    o2.t = "업로드 완료로 기록 · " + it.n + (s ? " · " + s.label : "");
    if (!s) { o2.bad = c.lab ? it.n + "에는 '" + c.lab + "' 업로드가 남아 있지 않습니다 · 남은 것: " + sh.map(function (x) { return x.label; }).join(" · ") : "어느 자료인지 같이 씁니다: " + sh.map(function (x) { return x.label; }).join(" · "); return o2; }
    o2.it = it; o2.s = s; o2.ok = 1;
    o2.sub = "작업자 " + (h.who === "(작업자 미입력)" || it.noOp ? "미입력 (내 이름으로 넣습니다)" : h.who) + (s.age != null ? " · 업로드 남은 지 " + s.age + "일" : "");
    return o2;
  }
  function cmdCard(o) {
    var w = E("div", "pccmd" + (o.ok ? "" : " bad") + (o.over ? " ov" : ""));
    w.appendChild(E("small", null, o.ok ? "Enter를 누르면 바로 저장합니다" : "이대로는 저장하지 않습니다"));
    w.appendChild(E("b", null, o.t));
    if (o.warn) w.appendChild(E("p", "w", o.warn));
    w.appendChild(E("p", null, o.ok ? o.sub : o.bad));
    var ks = E("div", "ks");
    if (o.ok) { var go = E("button", "p", "Enter 저장"); go.type = "button"; go.onclick = function () { cmdRun(o); }; ks.appendChild(go); }
    else if (o.go) { var g2 = E("button", "p", "근무시간 탭에서 고치기"); g2.type = "button"; g2.onclick = function () { closeSearch(); o.go(); }; ks.appendChild(g2); }
    var no = E("button", null, "Esc 지우기"); no.type = "button"; no.onclick = function () { if (cpOn()) { cpFill(""); return; } var ip = D.getElementById("pgq"); if (ip) { ip.value = ""; ip.oninput(); ip.focus(); } }; ks.appendChild(no);
    w.appendChild(ks); return w;
  }
  function cmdRun(o) {
    if (!o || !o.ok || ME.busy) return; ME.busy = 1; setTimeout(function () { ME.busy = 0; }, 800);
    try { cpClose(); if (window.SR && SR.open) closeSearch(); } catch (e) {}
    if (o.k === "h") { hSave(o.me, o.ymd, o.v, o.ow); return; }
    if (sget("editPin")) { try { upOpAuto(o.it); } catch (e) {} upDoneFast(o.it, o.s); }
    else openConfirm(o.it, o.s);
  }
  /* 근무시간 한 칸 저장 (찾기 칸 · 되돌리기 같이 씀) — 휴대폰 빠른 입력과 같은 처리 */
  function hSave(me, ymd, v, ow, mute, done) {
    var lab = mdw(ymd), clr = v === "__CLEAR__", shown = clr ? "" : v, old = hCell(me, ymd);
    try { qhLocal(me, ymd, shown); } catch (e) {}
    if (!clr) try { prevDone(me, ymd); } catch (e) {}
    meRefresh();
    toast(lab + (clr ? " 칸을 비우는 중입니다" : " → " + v + "시간 저장 중입니다"));
    var back = function () { try { qhLocal(me, ymd, old == null ? "" : old); } catch (e) {} H.loaded = false; meRefresh(); if (done) done(false); };
    var fin = function (cv) { H.loaded = false; meRefresh(); if (done) done(true); toast(lab + (clr ? " 칸을 비웠습니다" : " → " + cv + "시간 저장 완료")); };
    LG.mute = !!mute;
    var p; try { p = editQ("saveHours", [me, ymd, v, !!ow, "", "", false], md(ymd) + " " + (clr ? "칸 비우기" : v + "시간")); } finally { LG.mute = false; }
    p.then(function (r) {
      if (r && r.queued) { toast("인터넷이 끊겨 " + lab + " 저장을 이 PC에 보관했습니다 · 연결되면 자동으로 저장합니다"); ofqWatch(r.qid, function (ok) { if (ok) { H.loaded = false; if (done) done(true); } else back(); }); return; }
      if (r.error) { toast(lab + " 저장 실패: " + r.error, true); back(); return; }
      if (r.needConfirm) { toast(lab + "에 이미 '" + (r.cur === "" ? "(수식)" : r.cur) + "' 값이 있습니다 · 근무시간 탭에서 확인합니다", true); back(); goPrevInput(me, ymd); return; }
      if (!r.ok) { back(); return; }
      try {
        if (r.past && r.cell && r.cell.grid) hpgPut(r.cell.grid);
        if (!r.past) { qhLocal(me, ymd, r.cur == null ? shown : r.cur); if (H.meta) { if (r.missing) renderMissing(r.missing); if (r.week) { H.meta.week = r.week; renderWeek(r.week); } if (r.top !== undefined) renderTop(r.top); cset("hours", H.meta); } }
      } catch (eU) {}
      fin(clr ? "" : r.cur === "" || r.cur == null ? v : r.cur);
    }).catch(function (e) {
      if (/timeout/.test((e && e.message) || "")) { toast(lab + " 서버 응답이 늦어 저장 여부를 확인하고 있습니다"); hVerify(me, ymd, shown, function (cv) { qhLocal(me, ymd, cv); fin(cv); }, function () { toast(lab + " 저장되지 않았습니다 · 다시 입력합니다", true); back(); }); return; }
      toast(lab + " 저장 실패: " + errText(e), true); back();
    });
  }
  function meRefresh() { try { if (HM.on) { HM.last = ""; homeRender(false); } } catch (e) {} }

  /* ⑤ 오늘 내가 한 일 (이 PC에서 저장한 것 · 오늘 하루 · 되돌리기) */
  function lgKey() { return "pcLog_" + (myName() || ""); }
  function lgAll() { var o = lsGet(lgKey()); if (!o || o.day !== todayY() || !o.L) o = { day: todayY(), L: [] }; return o; }
  function lgPut(o) { lsSet(lgKey(), o); lgBadge(); if (LG.open) lgRender(); }
  function lgAdd(x) { var o = lgAll(); x.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); x.at = Date.now(); o.L.unshift(x); o.L = o.L.slice(0, 80); lgPut(o); }
  function lgSet(pred, f) { var o = lgAll(), ch = false; o.L.forEach(function (x) { if (!x.un && pred(x)) { f(x); ch = true; } }); if (ch) lgPut(o); }
  ["hLocal", "qhLocal"].forEach(function (fn) {   // 저장 전에 그 칸에 있던 값 (되돌리기용)
    var f0 = window[fn]; if (typeof f0 !== "function") return;
    window[fn] = function (name, date) { try { LG.hold[name + "|" + date] = { v: hCell(name, date), t: Date.now() }; } catch (e) {} return f0.apply(this, arguments); };
  });
  function upLabel(row, col) { var L = ""; try { (U.data.people || []).forEach(function (p) { (p.items || []).forEach(function (it) { if (it.row === row) (it.sheets || []).forEach(function (s) { if (s.col === col) L = s.label; }); }); }); } catch (e) {} return L; }
  function lgPre(fn, a) {
    if (fn === "saveHours") {
      var name = a[0], date = a[1], v = String(a[2] == null ? "" : a[2]), hk = name + "|" + date, hd = LG.hold[hk], old = hd && Date.now() - hd.t < 20000 ? hd.v : hCell(name, date); delete LG.hold[hk];
      var clr = v === "__CLEAR__", lv = String(a[5] || ""), x = { k: "h", name: name, ymd: date };
      x.t = mdw(date) + " " + (clr ? "근무시간 칸 비움" : lv ? lv + " · " + v + "시간" : isNumV(v) ? "근무 " + v + "시간 저장" : v + " 입력");
      x.s = (name === myName() ? "" : name + " · ") + "근무시간" + (old && !hBlank(old) ? " · 원래 " + old : "");
      if ((isNumV(v) || clr) && !lv && !a[4] && !a[6] && old != null && (hBlank(old) || isNumV(old))) x.u = { v: hBlank(old) ? "__CLEAR__" : old };
      else x.fix = 1;
      return x;
    }
    if (fn === "saveHoursRange") return { k: "h", t: "근무시간 기간 입력", s: "근무시간", fix: 1, name: a[0], ymd: a[1] };
    if (fn === "markUploadDone") {
      if (a[3] === "undo") return { k: "uu", row: a[0], col: a[1] };
      var lb = upLabel(a[0], a[1]); return { k: "u", t: a[2] + " " + (lb ? lb + " " : "") + "업로드 완료", s: "업로드", u: { row: a[0], col: a[1], n: a[2], label: lb || "업로드" } };
    }
    if (fn === "setOperator") {
      var op = a[2], pv = a[3] || "", clr2 = op === "__CLEAR__";
      if (clr2 && !pv) return null;
      return { k: "o", t: a[1] + " 작업자 " + (clr2 ? "비움" : "→ " + op), s: "업로드 · 작업자" + (pv && !clr2 ? " · 원래 " + pv : ""), u: { args: clr2 ? [a[0], a[1], pv] : pv ? [a[0], a[1], pv, op] : [a[0], a[1], "__CLEAR__", op] } };
    }
    return null;
  }
  var _ce = window.callEdit;
  if (typeof _ce === "function") window.callEdit = callEdit = function (fn, args) {
    var pre = null; try { if (!LG.mute) pre = lgPre(fn, args || []); } catch (e) {}
    var p = _ce.apply(this, arguments);
    if (pre) p.then(function (r) {
      try {
        if (!r || r.error || r.needConfirm || r.queued) return;
        if (pre.k === "uu") { lgSet(function (x) { return x.k === "u" && x.u && x.u.row === pre.row && x.u.col === pre.col; }, function (x) { x.un = 1; }); return; }
        lgAdd(pre);
      } catch (e) {}
    }, function () {});
    return p;
  };
  function lgUndo(x, btn) {
    btn.disabled = true; btn.textContent = "되돌리는 중"; try { stepBtn(btn, "되돌리는"); } catch (e) {}
    var ok = function () { lgSet(function (y) { return y.id === x.id; }, function (y) { y.un = 1; }); };
    var bad = function () { btn.disabled = false; btn.classList.remove("sure"); btn.textContent = "되돌리기"; };
    if (x.k === "h") { hSave(x.name, x.ymd, x.u.v, true, true, function (good) { if (good) ok(); else bad(); }); return; }
    if (x.k === "u") {
      LG.mute = true; var p; try { p = callEdit("markUploadDone", [x.u.row, x.u.col, x.u.n, "undo"]); } finally { LG.mute = false; }
      p.then(function (r) {
        if (r && r.error) { toast(r.error, true); bad(); return; }
        ok(); try { U.pend = U.pend.filter(function (e) { return !(e.row === x.u.row && e.col === x.u.col); }); if (U.data && U.data.done) U.data.done = U.data.done.filter(function (y) { return !(y.row === x.u.row && y.col === x.u.col); }); } catch (e) {}
        toast(x.u.n + " " + x.u.label + " 완료를 되돌렸습니다 · 다시 '업로드 필요'로 보입니다"); loadUpload(); meRefresh();
      }, function (e) { toast("되돌리기 실패: " + errText(e), true); bad(); });
      return;
    }
    if (x.k === "o") {
      LG.mute = true; var p2; try { p2 = callEdit("setOperator", x.u.args); } finally { LG.mute = false; }
      p2.then(function (r) { if (r && r.error) { toast(r.error, true); bad(); return; } ok(); toast("작업자를 되돌렸습니다"); try { U.pend = U.pend.filter(function (e) { return !(e.row === x.u.args[0] && e.op); }); } catch (e) {} loadUpload(); }, function (e) { toast("되돌리기 실패: " + errText(e), true); bad(); });
    }
  }
  function lgBadge() {
    var b = D.getElementById("pclogb"); if (!b) return; var n = lgAll().L.filter(function (x) { return !x.un; }).length;
    var em = q("em", b); em.textContent = n ? String(n) : ""; em.style.display = n ? "" : "none";
  }
  function lgRender() {
    var dw = D.getElementById("pclog"); if (!dw) return; var bd = q(".lgb", dw); bd.innerHTML = "";
    var L = lgAll().L;
    q(".lgs", dw).textContent = mdw(todayY()) + " · 이 PC에서 저장한 것 " + L.length + "건";
    if (!L.length) { var z = E("div", "lgz"); z.appendChild(E("b", null, "오늘 이 PC에서 저장한 것이 없습니다")); z.appendChild(E("span", null, "근무시간 · 업로드 완료 · 작업자를 저장하면 여기에 차례로 쌓입니다.")); bd.appendChild(z); return; }
    L.forEach(function (x, i) {
      var r = E("div", "lgi" + (x.un ? " un" : "")); r.style.setProperty("--i", Math.min(i, 12));
      var dt = new Date(x.at); r.appendChild(E("time", null, ("0" + dt.getHours()).slice(-2) + ":" + ("0" + dt.getMinutes()).slice(-2)));
      var mid = E("div"); mid.appendChild(E("b", null, x.t)); mid.appendChild(E("em", null, x.s)); r.appendChild(mid);
      if (x.un) r.appendChild(E("span", "x", "되돌렸습니다"));
      else if (x.u) {
        var b = E("button", "ub", "되돌리기"); b.type = "button";
        b.onclick = function () {
          if (!b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = "한 번 더 누르면 되돌립니다"; setTimeout(function () { if (!b.disabled) { b.classList.remove("sure"); b.textContent = "되돌리기"; } }, 4000); return; }
          lgUndo(x, b);
        };
        r.appendChild(b);
      } else if (x.fix && x.name) { var g = E("button", "gb", "근무시간에서 고치기"); g.type = "button"; g.onclick = function () { lgClose(); goPrevInput(x.name, x.ymd); }; r.appendChild(g); }
      bd.appendChild(r);
    });
  }
  function lgKeyH(e) { if (e.key === "Escape") { e.stopPropagation(); lgClose(); } }
  function lgOpen() {
    var dw = D.getElementById("pclog");
    if (!dw) {
      dw = E("div"); dw.id = "pclog"; var bx = E("aside", "lgx"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "오늘 내가 한 일");
      var hd = E("div", "lgh"), ht = E("div"); ht.appendChild(E("h3", null, "오늘 내가 한 일")); ht.appendChild(E("p", "lgs")); hd.appendChild(ht);
      var xb = E("button", "lgc", "닫기"); xb.type = "button"; xb.onclick = lgClose; hd.appendChild(xb); bx.appendChild(hd);
      bx.appendChild(E("div", "lgb")); dw.appendChild(bx); dw.onmousedown = function (e) { if (e.target === dw) lgClose(); }; D.body.appendChild(dw);
    }
    LG.open = true; lgRender(); D.addEventListener("keydown", lgKeyH, true);
    requestAnimationFrame(function () { dw.classList.add("on"); });
  }
  function lgClose() { var dw = D.getElementById("pclog"); LG.open = false; D.removeEventListener("keydown", lgKeyH, true); if (dw) dw.classList.remove("on"); }
  (function () {
    var rr = q("#pctop .r"), cu = D.getElementById("pccusb"); if (!rr) return;
    var b = E("button"); b.id = "pclogb"; b.type = "button"; b.title = "이 PC에서 오늘 저장한 것 · 되돌리기";
    b.appendChild(E("span", null, "오늘 한 일")); b.appendChild(E("em")); b.onclick = function () { if (LG.open) lgClose(); else lgOpen(); };
    if (cu) rr.insertBefore(b, cu); else rr.insertBefore(b, rr.firstChild);
    lgBadge();
  })();
  window.pcMeStrip = meStrip;

  /* ───────── 2026-12-08 찾기 창 (Ctrl K · 찾기 버튼): 장비 검색 / 명령어 ─────────
   *  장비 검색: 치는 동안 이 창에 후보 · Enter = 장비 검색 화면으로 넘어가 전체 결과 · 줄을 누르면 장비 창
   *  명령어: 화면을 옮기지 않고 이 자리에서 ('오늘 9시간' 저장 · '장비 1차 업로드 완료' · '다음 주 출하' 목록 · '이름 연차' 바로 가기)
   *  · 입력 칸은 그대로 두고 아래만 다시 그림 (한글 조합이 끊겨 'ㄷㅏㅇ'처럼 풀리던 문제 없음) · 받아 둔 장비 목록으로만 · 서버 요청 없음 */
  var CP = { mode: "eq", el: null, ip: null, bd: null, sel: -1, rows: [], enter: null };
  try { CP.mode = localStorage.getItem("pcCpMode") === "cmd" ? "cmd" : "eq"; } catch (e) {}
  function cpOn() { return !!(CP.el && CP.el.classList.contains("on")); }
  function cpBuild() {
    if (CP.el) return;
    var ov = E("div"); ov.id = "pccp"; var bx = E("div", "cpx"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "찾기"); ov.appendChild(bx);
    var top = E("div", "cpt"), sg = E("div", "cps");
    [["eq", "장비 검색"], ["cmd", "명령어"]].forEach(function (m) { var b = E("button", null, m[1]); b.type = "button"; b.dataset.m = m[0]; b.onmousedown = function (e) { e.preventDefault(); cpMode(m[0]); }; sg.appendChild(b); });
    top.appendChild(sg); top.appendChild(E("span", "cph", "Tab으로 바꿉니다")); bx.appendChild(top);
    var lb = E("label", "cpi"); lb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var ip = E("input"); ip.type = "text"; ip.setAttribute("autocomplete", "off"); ip.spellcheck = false; lb.appendChild(ip); lb.appendChild(E("kbd", null, "Esc")); bx.appendChild(lb);
    var bd = E("div", "cpb"); bx.appendChild(bd);
    var ft = E("div", "cpf"); bx.appendChild(ft);
    ip.oninput = function () { CP.sel = -1; cpRender(); };
    ip.onkeydown = cpKey;
    ov.onmousedown = function (e) { if (e.target === ov) cpClose(); };
    D.body.appendChild(ov); CP.el = ov; CP.ip = ip; CP.bd = bd; CP.ft = ft;
  }
  function cpOpen(mode, val) {
    cpBuild(); if (mode) CP.mode = mode;
    CP.ip.value = val || ""; CP.sel = -1; cpMode(CP.mode, true);
    CP.el.classList.add("on"); setTimeout(function () { try { CP.ip.focus(); } catch (e) {} }, 20);
    try { loadEquipIndex(false); } catch (e) {}
  }
  function cpClose() { if (CP.el) CP.el.classList.remove("on"); try { CP.ip.blur(); } catch (e) {} }
  function cpMode(m, keep) {
    CP.mode = m; try { localStorage.setItem("pcCpMode", m); } catch (e) {}
    qa(".cps button", CP.el).forEach(function (b) { b.classList.toggle("on", b.dataset.m === m); });
    CP.ip.placeholder = m === "eq" ? "장비명 · 대체 프로젝트 · 담당자 · 업체 (예: 159, HJ92)" : "오늘 9시간 · 장비명 1차 업로드 완료 · 다음 주 출하";
    CP.ft.innerHTML = "";
    (m === "eq" ? [["Enter", "장비 검색 화면에서 모두 보기"], ["↑↓", "장비 고르기"], ["Tab", "명령어로"]] : [["Enter", "실행"], ["↑↓", "고르기"], ["Tab", "장비 검색으로"]]).concat([["Esc", "닫기"]]).forEach(function (k) { var s = E("span"); s.appendChild(E("kbd", null, k[0])); s.appendChild(D.createTextNode(k[1])); CP.ft.appendChild(s); });
    CP.sel = -1; cpRender(); if (!keep) try { CP.ip.focus(); } catch (e) {}
  }
  function cpFill(v) { CP.ip.value = v; CP.sel = -1; cpRender(); try { CP.ip.focus(); CP.ip.setSelectionRange(v.length, v.length); } catch (e) {} }
  function cpKey(e) {
    if (e.isComposing || e.keyCode === 229) { if (e.key !== "Tab") return; }
    if (e.key === "Tab") { e.preventDefault(); cpMode(CP.mode === "eq" ? "cmd" : "eq"); return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (CP.ip.value) cpFill(""); else cpClose(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!CP.rows.length) return; e.preventDefault();
      CP.sel = e.key === "ArrowDown" ? Math.min(CP.rows.length - 1, CP.sel + 1) : Math.max(-1, CP.sel - 1);
      CP.rows.forEach(function (r, i) { r.classList.toggle("on", i === CP.sel); }); if (CP.sel >= 0) try { CP.rows[CP.sel].scrollIntoView({ block: "nearest" }); } catch (e2) {}
      return;
    }
    if (e.key === "Enter") { e.preventDefault(); if (CP.sel >= 0 && CP.rows[CP.sel]) CP.rows[CP.sel].click(); else if (CP.enter) CP.enter(); }
  }
  function cpEq(r) { cpClose(); setTimeout(function () { try { eqModal(r); } catch (e) { openEquip(r[0]); } }, 30); }
  function cpToSearch(v) {
    cpClose();
    try { openSearch(); $("sq").value = v; var p = D.getElementById("pgq"); if (p) p.value = v; SR.sel = -1; renderSearch(); setTimeout(function () { var p2 = D.getElementById("pgq"); if (p2) { p2.focus(); p2.setSelectionRange(v.length, v.length); } }, 60); } catch (e) { console.error(e); }
  }
  function cpRow(r, today, sub, lk) {   // 장비 한 줄
    var idx = SR.idx, nn = eqNowNext(r, idx.stages, today), si = lk != null ? lk : shipI(), sd = r[5] && r[5][si], dd = sd ? dday(sd) : null;
    var b = E("button", "cpr" + (r[7] ? " u" : "")); b.type = "button";
    var a = E("span", "n"); a.appendChild(E("b", null, r[0])); if (r[7]) a.appendChild(E("em", "pu", "긴급")); var sn2 = snTag(r); if (sn2) a.appendChild(sn2); a.appendChild(E("i", null, r[1] || "")); b.appendChild(a);
    b.appendChild(E("span", "s", sub != null ? sub : nn.nowI >= 0 ? stName(idx.stages[nn.nowI]) + nnWait(nn) : "시작 전"));
    var w = E("span", "w"); w.appendChild(D.createTextNode(sd ? (lk != null ? stName(idx.stages[lk]) + " " : "출하 ") + md(sd) : "출하 미정"));
    if (dd != null) w.appendChild(E("em", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? (lk != null ? "지남" : "출하됨") : "D-" + dd)); b.appendChild(w);
    b.onmouseenter = function () { CP.sel = CP.rows.indexOf(b); CP.rows.forEach(function (x) { x.classList.toggle("on", x === b); }); };
    b.onclick = function () { cpEq(r); };
    CP.rows.push(b); return b;
  }
  function cpRender() {
    var bd = CP.bd; if (!bd) return; bd.innerHTML = ""; CP.rows = []; CP.enter = null;
    var v = CP.ip.value, qq = normQ(v), idx = window.SR && SR.idx, today = ymdLocal(), T = todayY();
    if (CP.mode === "eq") {
      if (!idx) { bd.appendChild(E("div", "cpz", SR && SR.err ? SR.err : "장비 목록을 불러오는 중입니다 (처음 한 번만)")); return; }
      if (!qq) {
        var me = myName(), mine = me ? mineRows(me).filter(function (r) { var sd = r[5] && r[5][shipI()]; return !sd || sd >= T; }) : [];
        mine.sort(function (a, b) { var x = (a[5] && a[5][shipI()]) || "9999", y = (b[5] && b[5][shipI()]) || "9999"; return x < y ? -1 : x > y ? 1 : 0; });
        if (mine.length) { var h0 = E("div", "cpg"); h0.appendChild(E("b", null, "내 담당 장비")); h0.appendChild(E("span", null, mine.length + "대 · 출하 빠른 순")); bd.appendChild(h0); mine.slice(0, 6).forEach(function (r) { bd.appendChild(cpRow(r, today)); }); }
        bd.appendChild(E("div", "cpz", srCount(idx) + " · 몇 글자만 쳐도 됩니다"));
        return;
      }
      var hits = srRows(idx, qq, today);
      var looks = null; try { var cm = cmdParse(v, T); if (cm) looks = 1; else { var si0 = srIntent(v, idx, today, rOk); if (si0.on && (si0.list || si0.jumps.length) && !normQ(si0.rest)) looks = 1; } } catch (e) {}
      if (looks) { var lk = E("button", "cpnote"); lk.type = "button"; lk.appendChild(E("b", null, "명령어로 보입니다")); lk.appendChild(E("span", null, "Tab을 누르면 명령어로 바로 실행합니다")); lk.onclick = function () { cpMode("cmd"); }; bd.appendChild(lk); }
      if (!hits.length) { if (!looks) bd.appendChild(E("div", "cpz", "'" + v.trim() + "' 장비를 찾지 못했습니다")); }
      else {
        var h = E("div", "cpg"); h.appendChild(E("b", null, "찾은 장비")); h.appendChild(E("span", null, hits.length + "대" + (hits.length > 8 ? " · 위 8대" : ""))); bd.appendChild(h);
        hits.slice(0, 8).forEach(function (x) { bd.appendChild(cpRow(idx.rows[x.i], today)); });
        var all = E("button", "cpall"); all.type = "button"; all.textContent = "장비 검색 화면에서 " + hits.length + "대 모두 보기"; all.onclick = function () { cpToSearch(v); }; bd.appendChild(all);
      }
      CP.enter = function () { cpToSearch(v); };
      return;
    }
    // 명령어
    if (!qq) {
      var G = [["근무시간 저장", ["오늘 9시간", "어제 8.5시간", md(prevWorkD(T)) + " 9시간"]], ["업로드 완료", ["장비명 1차 업로드 완료", "장비명 2차 완료"]], ["일정 보기", ["다음 주 출하", "이번 주 QC", "내일 FRAME 입고"]], ["사람 · 화면", [(myName() || "이름") + " 연차", "업체 현황", "긴급"]]];
      G.forEach(function (g) {
        var w = E("div", "cpex"); w.appendChild(E("b", null, g[0])); var cs = E("div");
        g[1].forEach(function (x) { var b = E("button", null, x); b.type = "button"; b.onmousedown = function (e) { e.preventDefault(); if (/^장비명/.test(x)) { CP.ip.placeholder = "예) CC04-168 " + x.replace(/^장비명\s*/, ""); cpFill(""); } else cpFill(x); }; cs.appendChild(b); });
        w.appendChild(cs); bd.appendChild(w);
      });
      return;
    }
    var CM = null; try { CM = cmdEval(cmdParse(v, T), T); } catch (e) { console.error(e); }
    if (CM) { bd.appendChild(cmdCard(CM)); CP.enter = function () { if (CM.ok) cmdRun(CM); else if (CM.go) { cpClose(); CM.go(); } }; return; }
    if (!idx) { bd.appendChild(E("div", "cpz", "장비 목록을 불러오는 중입니다 (처음 한 번만)")); return; }
    var SI = { on: false }; try { SI = srIntent(v, idx, today, rOk); } catch (e) { console.error(e); }
    if (SI.on && SI.list) {
      var LS = SI.list, rows = LS.hits.map(function (h2) { return idx.rows[h2.i]; });
      var hg = E("div", "cpg"); hg.appendChild(E("b", null, LS.title)); hg.appendChild(E("span", null, rows.length + "대 · " + md(LS.range.a) + " ~ " + md(LS.range.b) + " · 날짜 빠른 순")); bd.appendChild(hg);
      if (!rows.length) bd.appendChild(E("div", "cpz", "이 기간에 " + LS.label + " 일정이 잡힌 장비가 없습니다"));
      rows.slice(0, 10).forEach(function (r) { bd.appendChild(cpRow(r, today, null, LS.k)); });
      if (rows.length) {
        var openL = function () { cpClose(); listWin(LS.title, md(LS.range.a) + " ~ " + md(LS.range.b) + " · 날짜 빠른 순", rows, function (r) { var d = r[5] && r[5][LS.k]; return stName(idx.stages[LS.k]) + (d ? " " + md(d) : ""); }); };
        var al = E("button", "cpall"); al.type = "button"; al.textContent = rows.length > 10 ? "창에서 " + rows.length + "대 모두 보기" : "창에서 크게 보기"; al.onclick = openL; bd.appendChild(al);
        CP.enter = openL;
      }
      return;
    }
    if (SI.on && SI.jumps.length) {
      var hj = E("div", "cpg"); hj.appendChild(E("b", null, "바로 가기")); hj.appendChild(E("span", null, "Enter = 첫 번째")); bd.appendChild(hj);
      SI.jumps.slice(0, 4).forEach(function (j) {
        var b = E("button", "cpr j"); b.type = "button"; var a = E("span", "n"); a.appendChild(E("b", null, j.t)); b.appendChild(a); b.appendChild(E("span", "s", j.s || ""));
        b.onmouseenter = function () { CP.sel = CP.rows.indexOf(b); CP.rows.forEach(function (x) { x.classList.toggle("on", x === b); }); };
        b.onclick = function () { cpClose(); try { if (window.SR && SR.open) closeSearch(true); } catch (e) {} j.go(); }; CP.rows.push(b); bd.appendChild(b);
      });
      CP.enter = function () { CP.rows[0].click(); };
      return;
    }
    var z = E("div", "cpz"); z.appendChild(D.createTextNode("알아듣지 못한 명령어입니다. 장비명이면 Tab을 눌러 장비 검색으로 찾습니다.")); bd.appendChild(z);
    CP.enter = function () { cpMode("eq"); };
  }
  window.pcCpOpen = cpOpen;
  /* 찾기 버튼 · Ctrl K → 이 창 (장비 검색 화면은 Enter로) */
  (function () {
    var sb0 = D.getElementById("pcsrch"); if (sb0) sb0.onclick = function () { if (cpOn()) cpClose(); else cpOpen(); };
    var fb = D.getElementById("pcfind"); if (fb) fb.onclick = function () { if (cpOn()) cpClose(); else cpOpen(); };
  })();
})();
/* 2026-12-02 좁은 PC 창(1180px 이하)에서 목록 · 상세가 위아래로 쌓였을 때: 목록에서 고르면 아래 상세로 부드럽게 내려감 */
(function () {
  var mq = window.matchMedia ? window.matchMedia("(max-width:1180px)") : null;
  document.addEventListener("click", function (e) {
    if (!mq || !mq.matches || !document.documentElement.classList.contains("pcx")) return;
    var t = e.target; if (!t || !t.closest || t.closest("input,select,textarea,button.pseg,.pseg button")) return;
    var box = t.closest(".xg,.pcsplit,.sdsp,.lpsp,.upsp"); if (!box) return;
    var kids = [].filter.call(box.children, function (c) { return c.offsetParent; }); if (kids.length < 2 || !kids[0].contains(t)) return;
    var row = t.closest("tr,li,[data-n],[data-k],.r,.it"); if (!row || row === kids[0]) return;
    setTimeout(function () { var d = kids[1], r = d.getBoundingClientRect(); if (r.top > window.innerHeight - 120) d.scrollIntoView({ behavior: "smooth", block: "start" }); }, 120);
  }, true);

  /* 🔢 2026-12-04 PC 모든 표 맨 왼쪽에 NO (몇 개인지 바로 보이게) · 표가 새로 그려지거나 줄이 바뀌면 다시 셈
   *  빼는 표: 근무시간 칸 표 · 순위 표(이미 순위) · 팀별 요약 표 · 머리 줄이 두 줄인 표 · 이미 NO · 순위가 있는 표 */
  (function () {
    var SKIP = /(^|\s)(pchg|hyr|spct|itb|nono)(\s|$)/, tk = 0;
    function fix(t) {
      if (SKIP.test(t.className) || t.closest("#pcs")) return;
      var hd = t.tHead, hr = hd && hd.rows.length === 1 ? hd.rows[0] : null;
      if (!t.dataset.no) {
        if (!hr || !hr.cells.length) return;
        var f0 = String(hr.cells[0].textContent || "").trim();
        if (/^(NO\.?|순위|#)$/i.test(f0)) return;
        var th = document.createElement("th"); th.className = "pcno"; th.textContent = "NO"; hr.insertBefore(th, hr.firstChild);
        var cg = t.querySelector("colgroup"); if (cg) { var col = document.createElement("col"); col.style.width = "46px"; cg.insertBefore(col, cg.firstChild); }
        t.dataset.no = "1";
      }
      var n = 0;
      [].forEach.call(t.tBodies, function (tb) {
        [].forEach.call(tb.rows, function (tr) {
          var c0 = tr.cells[0];
          if (tr.cells.length === 1 && c0 && c0.colSpan > 1) { if (!tr._no) { c0.colSpan += 1; tr._no = 1; } return; }   // 묶음 줄 (사람 · 업체 이름 등)
          if (!c0) return;
          if (!(c0.classList && c0.classList.contains("pcno"))) { c0 = document.createElement("td"); c0.className = "pcno"; tr.insertBefore(c0, tr.firstChild); }
          var v = String(++n); if (c0.textContent !== v) c0.textContent = v;
        });
      });
      if (t.tFoot) [].forEach.call(t.tFoot.rows, function (tr) { var c0 = tr.cells[0]; if (c0 && !c0.classList.contains("pcno")) { var e = document.createElement("td"); e.className = "pcno"; tr.insertBefore(e, tr.firstChild); } });
    }
    function run() { tk = 0; [].slice.call(document.querySelectorAll("table.pctb, table.xt, table.ptb")).forEach(function (t) { try { fix(t); } catch (e) {} }); }
    new MutationObserver(function (ms) {
      if (tk) return;
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t.nodeType === 1 && (t.tagName === "TBODY" || t.tagName === "TABLE" || t.querySelector && (t.querySelector("table") || t.closest("table")))) { tk = requestAnimationFrame(run); return; } }
    }).observe(document.body, { childList: true, subtree: true });
    setTimeout(run, 500);
  })();
})();
