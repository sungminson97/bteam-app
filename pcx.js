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

  /* ───────── 0) 움직임: 윈도우 '애니메이션 효과'를 꺼 둔 PC도 PC 화면은 부드럽게 움직임 ───────── */
  (function () {
    try {
      var mm = window.matchMedia;
      window.matchMedia = function (qq) {
        if (/prefers-reduced-motion/.test(String(qq))) return { matches: false, media: qq, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };
        return mm.call(window, qq);
      };
    } catch (e) {}
    try {
      [].forEach.call(D.styleSheets, function (ss) {
        var rr; try { rr = ss.cssRules; } catch (e) { return; }
        for (var i = rr.length - 1; i >= 0; i--) { var r = rr[i]; if (r.media && /prefers-reduced-motion\s*:\s*reduce/.test(r.media.mediaText)) { try { ss.deleteRule(i); } catch (e2) {} } }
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
  function runNums(root, anim) { qa(".cu", root).forEach(function (b) { var v = +b.dataset.to; if (!anim) { b.dataset.v = v; b.textContent = b.dataset.dec ? v.toFixed(+b.dataset.dec) : String(v); } else countUp(b, v, 760, +b.dataset.dec || 0); }); }
  function grow(root, anim) {   // [data-g] 요소의 --g 값을 0에서 목표로
    qa("[data-g]", root).forEach(function (x) { if (!anim) { x.style.setProperty("--g", x.dataset.g); return; } x.style.setProperty("--g", "0"); });
    if (anim) requestAnimationFrame(function () { requestAnimationFrame(function () { qa("[data-g]", root).forEach(function (x) { x.style.setProperty("--g", x.dataset.g); }); }); });
  }
  function enter(root) {   // 화면에 처음 들어올 때만 위로 살짝 떠오르며 나타남 (다시 그릴 때는 안 움직임)
    if (!root) return; root.classList.remove("pin"); void root.offsetWidth; root.classList.add("pin");
    clearTimeout(root._pinT); root._pinT = setTimeout(function () { root.classList.remove("pin"); }, 1400);
  }

  /* ───────── 1) 로딩 화면 (PC용 한 장) ───────── */
  var BT = { on: false, el: null, t0: 0, st: [0, 0, 0, 0], pct: 0, fresh: false, cache: false, hideT: 0 };
  var BSTEP = ["서버 연결", "금일 · 명일", "장비 일정", "화면 준비"];
  function bootBuild() {
    var b = E("div"); b.id = "pcboot"; b.setAttribute("role", "status"); b.setAttribute("aria-live", "polite");
    b.innerHTML = '<div class="bg"></div><div class="in"><img class="lg" src="logo_dark.png" alt="NINEBELL"><div class="tt"><b>제조1-B</b><span>제조1팀 B 업무 화면을 준비합니다</span></div>' +
      '<div class="trk"><div class="ln"><i class="fl"></i></div><div class="nd"></div><div class="wf"></div></div>' +
      '<div class="bft"><span class="msg">서버에 연결하고 있습니다</span><b class="pc">0%</b></div></div>' +
      '<div class="bbt"><span>' + new Date().getFullYear() + '년 ' + (new Date().getMonth() + 1) + '월 ' + new Date().getDate() + '일 ' + WDK[new Date().getDay()] + '요일</span><span>Made by SON</span></div>';
    var nd = q(".nd", b);
    BSTEP.forEach(function (t, i) { var s = E("div", "bs"); s.style.setProperty("--x", (i / (BSTEP.length - 1) * 100) + "%"); s.appendChild(E("i")); s.appendChild(E("span", null, t)); nd.appendChild(s); });
    D.body.appendChild(b); return b;
  }
  function bootShow() {
    if (BT.on) return; BT.on = true; BT.t0 = now(); BT.st = [0, 0, 0, 0]; BT.pct = 0; BT.fresh = false; BT.dashAt = 0; BT.net = 0;
    if (!BT.el) BT.el = bootBuild(); BT.el.classList.remove("out"); BT.el.style.display = "";
    H0.classList.add("pcbooting");
    try { var cd = cget("dash"), tdy = (new Date().getMonth() + 1) + "/" + new Date().getDate(); BT.cache = !!(cd && cd.d0 && String(cd.d0.label || "").indexOf(tdy + "(") === 0); } catch (e) { BT.cache = false; }
    bootTick();
  }
  function bootStep(i) { if (!BT.on || BT.st[i]) return; BT.st[i] = 1; }
  function bootTick() {
    if (!BT.on) return;
    var el = BT.el, t = now() - BT.t0;
    if (BT.net || BT.cache) BT.st[0] = 1;
    if (BT.fresh) { BT.st[0] = 1; BT.st[1] = 1; }
    if (window.SR && SR.idx && SR.idx.rows) BT.st[2] = 1;
    var done = BT.st.reduce(function (a, b) { return a + b; }, 0);
    var target = Math.min(96, done / 4 * 100 + Math.min(18, t / 260));   // 기다리는 동안도 조금씩
    if (BT.st[1] && !BT.dashAt) BT.dashAt = t;
    if (BT.st[1] && (BT.st[2] || t - BT.dashAt > 600)) { BT.st[2] = 1; BT.st[3] = 1; target = 100; }   // 장비 일정은 금일 뒤 0.6초까지만 기다림 (늦으면 뒤에서 채움)
    if (BT.cache && t > 650) { BT.st = [1, 1, BT.st[2] || 0, 1]; target = 100; }   // 오늘 받아 둔 화면이 있으면 기다리지 않음 (최신은 뒤에서 바로)
    if (t > 9000) target = 100;
    BT.pct += (target - BT.pct) * (target === 100 ? 0.32 : 0.14); if (target === 100 && BT.pct > 98.5) BT.pct = 100;
    var p = Math.round(BT.pct);
    q(".pc", el).textContent = p + "%";
    el.style.setProperty("--p", (BT.pct / 100).toFixed(4));
    var seq = true; qa(".nd .bs", el).forEach(function (s, i) { var on = seq && !!BT.st[i]; s.classList.toggle("bon", on); s.classList.toggle("bcur", seq && !on); if (!on) seq = false; });   // 앞 단계가 끝나야 다음 단계 표시
    var ci = BT.st.indexOf(0), MSG = ["서버에 연결하고 있습니다", "오늘 · 내일 공정을 받고 있습니다", "장비 일정을 맞추고 있습니다", "화면을 그리고 있습니다"];
    q(".msg", el).textContent = p >= 100 ? "준비했습니다" : MSG[ci < 0 ? 3 : ci];
    if (p >= 100) { bootHide(); return; }
    requestAnimationFrame(bootTick);
  }
  function bootHide(now0) {
    if (!BT.on) return; BT.on = false;
    var el = BT.el; if (!el) { H0.classList.remove("pcbooting"); return; }
    if (now0) { el.style.display = "none"; H0.classList.remove("pcbooting"); return; }
    setTimeout(function () {
      el.classList.add("out"); H0.classList.remove("pcbooting");
      pageEnter();
      setTimeout(function () { if (!BT.on) el.style.display = "none"; }, 650);
    }, 120);
  }
  // 서버 응답이 하나라도 오면 '서버 연결' 끝
  (function () { var o = window.rawCall; if (typeof o !== "function") return; window.rawCall = rawCall = function () { var p = o.apply(this, arguments); try { p.then(function () { BT.net = 1; }, function () {}); } catch (e) {} return p; }; })();
  // 최신 금일 · 명일이 들어오면 로딩 단계 표시
  (function () {
    var o = window.applyDash; if (typeof o !== "function") return;
    window.applyDash = applyDash = function () { var r = o.apply(this, arguments); BT.fresh = true; try { if (HM.on) homeRender(false); } catch (e) {} return r; };
  })();

  /* ───────── 2) 로그인 화면 ───────── */
  // 왼쪽: 나인벨 로고 · EFEM 그림(로봇이 웨이퍼를 계속 옮김) · 오늘 날짜 · 시계
  var art = E("div"); art.id = "pcart"; art.setAttribute("aria-hidden", "true");
  var nw = new Date();
  art.innerHTML = '<div class="atop"><img src="logo_dark.png" alt="NINEBELL"><i></i><span>제조1-B</span></div>' +
    '<div class="art"><svg viewBox="0 0 760 420"><defs><radialGradient id="pcwg" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#e7eeff"/><stop offset=".55" stop-color="#8fb0ff"/><stop offset="1" stop-color="#6a7cff"/></radialGradient><filter id="pcbl"><feGaussianBlur stdDeviation="10"/></filter></defs>' +
    '<path class="ln2" d="M20 372H740"/>' +
    '<rect class="ln" x="40" y="96" width="120" height="96" rx="10"/><rect class="ln" x="40" y="212" width="120" height="96" rx="10"/>' +
    '<path class="slot" d="M58 116h84M58 128h84M58 140h84M58 152h84M58 164h84M58 176h84M58 232h84M58 244h84M58 256h84M58 268h84M58 280h84M58 292h84"/>' +
    '<path class="ln" d="M160 120h22M160 168h22M160 236h22M160 284h22"/><text class="lab" id="pcll" x="40" y="330">LOADPORT</text>' +
    '<circle class="ln" cx="380" cy="300" r="44"/><circle class="ln2 rot" cx="380" cy="300" r="66" stroke-dasharray="3 7"/><text class="lab" x="342" y="392">EFEM ROBOT</text>' +
    '<g id="pcarm"><path class="ln" d="M380 300 L290 228"/><path class="ln" d="M290 228 L214 216"/><circle class="ln" cx="380" cy="300" r="10"/><circle class="ln" cx="290" cy="228" r="8"/><path class="ln" d="M214 204v24M214 204h-18M214 228h-18"/><circle class="wf" id="pcwf" cx="200" cy="216" r="14"/></g>' +
    '<rect class="ln" x="420" y="92" width="70" height="56" rx="8"/><circle class="ln2" cx="455" cy="120" r="16"/><text class="lab" x="420" y="78">ALIGNER</text>' +
    '<rect class="ln" x="520" y="196" width="170" height="160" rx="14"/><circle class="ln2" cx="590" cy="276" r="52"/><path class="ln" d="M520 256v40" stroke-width="3"/>' +
    '<circle id="pccg" cx="582" cy="276" r="44" fill="#5b8cff" opacity="0" filter="url(#pcbl)"/><circle id="pccw" class="wf" cx="582" cy="276" r="14" opacity="0"/><text class="lab" id="pccl" x="520" y="182">PROCESS CHAMBER</text></svg></div>' +
    '<div class="ahd"><small>' + nw.getFullYear() + '년 ' + (nw.getMonth() + 1) + '월 ' + nw.getDate() + '일 ' + WDK[nw.getDay()] + '요일 · <span id="pcclk"></span></small><h1>제조1-B</h1>' +
    '<p>금일 · 명일 공정, 근무시간, 장비 현황을 휴대폰 앱과 같은 자료로 봅니다. PC에서 입력한 내용은 휴대폰에도 바로 반영됩니다.</p></div>' +
    '<div class="aft"><span>자동 잠금 · 1시간 동안 사용하지 않으면 잠깁니다</span><span>Made by SON</span></div>';
  D.body.appendChild(art);
  function clk() { var c = D.getElementById("pcclk"); if (!c) return; var d = new Date(); c.textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  clk(); setInterval(clk, 10000);
  var ARM = { run: false };
  function armLoop() {   // 로드포트 → 챔버 → 다시 로드포트 (7초마다 · 로그인 화면이 보일 때만)
    if (ARM.run) return; ARM.run = true;
    var arm = D.getElementById("pcarm"), cw = D.getElementById("pccw"), cg = D.getElementById("pccg"), wf = D.getElementById("pcwf"), cl = D.getElementById("pccl"), ll = D.getElementById("pcll");
    var T = 7000, t0 = 0;
    function ez(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function f(t) {
      if (!H0.classList.contains("pcauth")) { ARM.run = false; return; }
      if (!t0) t0 = t; var p = ((t - t0) % T) / T, a, w = 1, c = 0;
      if (p < .32) { a = 148 * ez(p / .32); }                       // 챔버로
      else if (p < .4) { a = 148; var k = (p - .32) / .08; w = 1 - k; c = k; }   // 웨이퍼 내려놓기
      else if (p < .62) { a = 148; w = 0; c = 1; }                  // 공정 중
      else if (p < .7) { a = 148; var k2 = (p - .62) / .08; w = k2; c = 1 - k2; }  // 다시 집기
      else { a = 148 * (1 - ez((p - .7) / .3)); }                  // 로드포트로
      arm.setAttribute("transform", "rotate(" + a.toFixed(2) + " 380 300)");
      wf.style.opacity = w; cw.setAttribute("opacity", c); cg.setAttribute("opacity", (.38 * c * (0.75 + 0.25 * Math.sin(t / 260))).toFixed(3));
      cl.classList.toggle("on", c > .5); ll.classList.toggle("on", a < 6);
      requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  window.PIN6 = true;   // PC는 개인 PIN만 (6자리 고정)
  function steps(n, lb) {
    var s = E("div", "pcsteps");
    (lb || ["이름", "개인 PIN"]).forEach(function (t, i) { var x = E("span", i + 1 < n ? "dn" : i + 1 === n ? "on" : ""); x.appendChild(E("b", null, String(i + 1))); x.appendChild(D.createTextNode(t)); s.appendChild(x); });
    return s;
  }
  function keep() { return sget("pcKeep") === "1"; }
  function brw() { var u = navigator.userAgent; return /Edg\//.test(u) ? "Edge" : /Whale/.test(u) ? "Whale" : /Chrome\//.test(u) ? "Chrome" : /Firefox/.test(u) ? "Firefox" : /Safari/.test(u) ? "Safari" : "브라우저"; }
  function devLine() {
    var d = E("div", "pcdev"), a = E("span"); a.appendChild(D.createTextNode("이 PC · " + brw() + " · 기기 ")); a.appendChild(E("b", null, devId().toUpperCase())); d.appendChild(a);
    var p = E("span", "pt ok"); p.id = "pckeept"; d.appendChild(p); keepTxt(p); return d;
  }
  function keepTxt(p) { p = p || D.getElementById("pckeept"); if (p) p.textContent = keep() ? "30일 동안 이 PC에서 로그인 유지" : "브라우저를 닫으면 로그아웃"; }
  var PCL = { name: sget("pcName") || "", names: null, step: 0, busy: false, ask: 0 };
  var GT = { loading: "확인하고 있습니다", error: "연결할 수 없습니다", locked: "잠시 잠겼습니다", denied: "로그인이 필요합니다" };
  function gateDeco() {
    var gb = q("#gate .gbox"); if (!gb || q(".pcsteps", gb)) return;
    gb.insertBefore(steps(1), gb.firstChild);
    var h = E("h2", "pch2"); h.id = "pcgh"; gb.insertBefore(h, q("#gmsg", gb));
    var who = E("button", "pcwho"); who.type = "button"; who.id = "pcwho"; who.style.display = "none";
    who.onclick = function () { pcNameStep(""); };
    gb.insertBefore(who, q("#gpin", gb));
    var nl = E("div", "pcnl"); nl.id = "pcnl"; nl.style.display = "none"; gb.insertBefore(nl, q("#gpin", gb));
    var row = E("div", "pcrow"), sw = E("label", "pcsw" + (keep() ? " on" : "")); sw.tabIndex = 0;
    sw.innerHTML = "<i></i><span><b>이 PC 기억</b><small>개인 PC에서만 켭니다</small></span>";
    sw.onclick = function () { var on = !keep(); if (on) sset("pcKeep", "1"); else sdel("pcKeep"); sw.classList.toggle("on", on); keepTxt(); };
    sw.onkeydown = function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); sw.onclick(); } };
    row.appendChild(sw); var kb = E("span", "pckb"); kb.id = "pckb"; kb.innerHTML = "키보드 숫자 · <kbd>Enter</kbd>"; row.appendChild(kb);
    gb.insertBefore(row, q("#gretry", gb));
    gb.appendChild(devLine());
  }
  function stepMark(n) { var s = q("#gate .pcsteps"); if (!s) return; [].forEach.call(s.children, function (x, i) { x.className = i + 1 < n ? "dn" : i + 1 === n ? "on" : ""; }); }
  function title(t) { var h = D.getElementById("pcgh"); if (h) h.textContent = t; }
  function msg(t, bad) { var m = $("gmsg"); m.textContent = t || ""; m.className = bad ? "bad" : ""; m.style.whiteSpace = "pre-line"; }
  function show(id, on, how) { var e = $(id); if (e) e.style.display = on ? (how || "") : "none"; }
  function slide() { var gb = q("#gate .gbox"); if (!gb) return; gb.classList.remove("sl"); void gb.offsetWidth; gb.classList.add("sl"); }
  // 서버 문구를 PC 화면 말로 (모두 '~습니다'로 끝나게)
  function pcMsg(t) {
    t = String(t || "");
    if (!t || /^PIN을 입력|^B팀원은 개인톡으로/.test(t)) return "";
    if (/저장된 PIN이 맞지 않습니다|PIN이 변경되었거나/.test(t)) return "로그인 시간이 지났습니다. 개인 PIN을 다시 넣습니다.";
    if (/보기 전용은 휴대폰/.test(t)) return "PC는 개인 PIN으로만 들어옵니다.";
    return t.replace(/입력해 주십시오\.?/g, "입력합니다.").replace(/시도해 주십시오\.?/g, "시도합니다.").replace(/확인해 주십시오\.?/g, "확인합니다.").replace(/주십시오/g, "줍니다")
      .replace(/PIN을 다시 입력합니다/, "개인 PIN을 다시 넣습니다").replace(/PIN을 입력합니다/, "개인 PIN을 넣습니다");
  }
  function pcNameStep(note, bad) {
    PCL.step = 1; stepMark(1); slide();
    title("이름을 고릅니다");
    msg(note || "휴대폰 앱에서 개인 PIN을 만든 팀원만 보입니다.", bad);
    show("pcwho", false); show("gpin", false); show("gkp", false); show("gbtns", false); show("pckb", false);
    var nl = $("pcnl"); nl.style.display = "";
    if (PCL.names) drawNames(); else { nl.innerHTML = ""; nl.appendChild(skel(9)); loadNames(); }
  }
  function skel(n) { var g = E("div", "pcnlg sk"); for (var i = 0; i < n; i++) g.appendChild(E("span", "pcnc")); return g; }
  function loadNames() {
    if (PCL.ask) return; PCL.ask = 1;
    rawCall("", "upNames", []).then(function (j) {
      PCL.ask = 0;
      var r = j && j.ok ? j.data : null;
      if (!r || !r.names) { var nl = $("pcnl"); nl.innerHTML = ""; nl.appendChild(E("div", "pcnlw", pcMsg((j && j.error) || "이름 목록을 불러오지 못했습니다."))); retryBtn(nl); return; }
      PCL.names = r.names.slice().sort(function (a, b) { var la = LEADERS.indexOf(a) >= 0, lb = LEADERS.indexOf(b) >= 0; return la !== lb ? (la ? -1 : 1) : a.localeCompare(b, "ko"); });
      if (PCL.name && PCL.names.indexOf(PCL.name) < 0) { PCL.name = ""; sdel("pcName"); }
      if (PCL.step === 1) drawNames();
    }).catch(function () { PCL.ask = 0; var nl = $("pcnl"); if (!nl) return; nl.innerHTML = ""; nl.appendChild(E("div", "pcnlw", "서버에 연결할 수 없습니다. 네트워크를 확인합니다.")); retryBtn(nl); });
  }
  function retryBtn(nl) { var b = E("button", "pcnlr", "다시 불러오기"); b.type = "button"; b.onclick = function () { nl.innerHTML = ""; nl.appendChild(skel(9)); loadNames(); }; nl.appendChild(b); }
  function drawNames() {
    var nl = $("pcnl"); nl.innerHTML = "";
    if (!PCL.names.length) { nl.appendChild(E("div", "pcnlw", "아직 개인 PIN을 만든 팀원이 없습니다.\n휴대폰 앱을 열면 개인 PIN 만들기가 먼저 나옵니다.")); return; }
    var g = E("div", "pcnlg");
    PCL.names.forEach(function (n, i) {
      var c = E("button", "pcnc" + (n === PCL.name ? " on" : "") + (LEADERS.indexOf(n) >= 0 ? " ld" : "")); c.type = "button"; c.style.setProperty("--i", i);
      var b = E("b", null, n); if (LEADERS.indexOf(n) >= 0) b.appendChild(E("em", null, " 팀장")); c.appendChild(b);
      if (i < 9) c.appendChild(E("kbd", null, String(i + 1)));
      c.onclick = function () { PCL.name = n; sset("pcName", n); pcPinStep(""); };
      g.appendChild(c);
    });
    nl.appendChild(g);
  }
  function pcPinStep(note, bad) {
    if (!PCL.name) { pcNameStep(note, bad); return; }
    PCL.step = 2; stepMark(2); slide();
    title("개인 PIN을 넣습니다");
    msg(note || "휴대폰 앱에서 만든 숫자 6자리입니다. 6자리를 넣으면 바로 확인합니다.", bad);
    var w = $("pcwho"); w.innerHTML = ""; w.appendChild(E("b", null, pnm(PCL.name))); w.appendChild(E("span", null, "다른 이름")); w.style.display = "";
    show("pcnl", false); show("gpin", true); show("gkp", true); show("gbtns", true, "grid"); show("pckb", true); show("gno", false);
    var go = $("ggo"); go.textContent = "들어가기"; go.classList.remove("ok");
    $("gin").value = ""; gDots(true);
    $("gpin").classList.toggle("bad", !!bad);
    if (bad) shake();
  }
  function shake() { var p = $("gpin"); if (!p) return; p.classList.remove("shk"); void p.offsetWidth; p.classList.add("shk"); }
  function pcRender() {   // setGate("enter") 뒤
    gateDeco();
    var m = pcMsg($("gmsg").textContent), bad = $("gmsg").className === "bad";
    if (PCL.name) pcPinStep(m, bad && !!m); else pcNameStep(m, bad && !!m);
  }
  /* ⚡ 로그인 빠르게: 개인 PIN이 맞으면 확인 요청(ping)을 한 번 더 보내지 않고 바로 앱으로
   *    금일 · 명일과 장비 일정은 그 순간 같이 요청 · 화면은 로딩 화면 뒤에서 한 번만 그림 */
  function pcSubmit() {
    if (PCL.busy || PCL.step !== 2) return;
    var v = $("gin").value;
    if (!/^\d{6}$/.test(v)) { msg("숫자 6자리를 넣습니다.", true); shake(); return; }
    PCL.busy = true; G.busy = true; var go = $("ggo"); go.disabled = true; go.textContent = "확인하고 있습니다"; go.classList.add("ld");
    rawCall("", "upLogin", [PCL.name, v, keep() ? 1 : 0]).then(function (j) {
      PCL.busy = false; G.busy = false; go.disabled = false; go.classList.remove("ld");
      var r = j && j.ok ? j.data : null;
      if (r && r.ok && r.tok) {
        go.textContent = "확인했습니다"; go.classList.add("ok");
        sset("appPin", r.tok); sset("editPin", r.tok);
        var old = myName();
        sset("myName", r.name); sset("nameOK", "1"); sset("pcName", r.name);
        if (!sget("hoursName") || sget("hoursName") === old) sset("hoursName", r.name);
        ["viewOnly", "vip", "vipEd", "vipEh", "voEd", "chiefPin", "pinFails", "lockUntil"].forEach(function (k) { sdel(k); });
        if (old && old !== r.name) cwipe();
        try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (eS) {}
        enterApp(r.tok);
        return;
      }
      go.textContent = "들어가기";
      var e = pcMsg((r && r.error) || (j && j.error) || "서버에 연결할 수 없습니다.");
      if (/이름을 다시|아직 개인 PIN이 없|승인을 기다/.test(e)) { PCL.names = null; pcNameStep(e, true); return; }
      $("gin").value = ""; gDots(true); $("gpin").classList.add("bad"); shake();
      msg(e, true);
    }).catch(function () { PCL.busy = false; G.busy = false; go.disabled = false; go.classList.remove("ld"); go.textContent = "들어가기"; msg("서버에 연결할 수 없습니다. 네트워크를 확인하고 다시 넣습니다.", true); });
  }
  function enterApp(tok) {
    bootShow(); BT.net = 1;   // 개인 PIN 확인 = 서버 연결 끝
    var pre = rawCall(tok, "getDashboardAll", [false]).then(function (j) {
      if (j && !j.ok && j.code === "PIN") lockApp("로그인 시간이 지났습니다. 개인 PIN을 다시 넣습니다.");
      return j;
    }).catch(function () { return null; });
    HM.on = true; H0.classList.add("pchm");
    try { unlock(tok, pre); } catch (e) { console.error(e); }
    try { loadEquipIndex(false); } catch (e2) {}   // 장비 일정도 같은 순간 (금일 다음에 따로 받던 것)
    pre.then(function () { idleHours(); });
  }
  var _sg = window.setGate;
  if (typeof _sg === "function") window.setGate = setGate = function (mode) {
    var r = _sg.apply(this, arguments);
    try {
      bootHide(true);
      gateDeco();
      if (mode === "enter") pcRender();
      else { show("pcnl", false); show("pcwho", false); title(GT[mode] || "제조1-B"); stepMark(PCL.name ? 2 : 1); var gm = $("gmsg"); gm.textContent = pcMsg(gm.textContent); }
    } catch (e) { console.error(e); }
    return r;
  };
  (function () { var go = $("ggo"); if (go) go.onclick = pcSubmit; })();
  // 6자리를 다 넣으면 바로 확인 (Enter 없이)
  (function () {
    var og = window.gDots; if (typeof og !== "function") return;
    window.gDots = gDots = function () { var r = og.apply(this, arguments); try { var v = $("gin").value; qa("#gdots i").forEach(function (x, i) { x.style.setProperty("--i", i); }); if (PCL.step === 2 && /^\d{6}$/.test(v) && !PCL.busy && arguments[0] !== true) setTimeout(function () { if ($("gin").value === v) pcSubmit(); }, 140); } catch (e) {} return r; };
  })();
  try { var g0 = $("gate"); if (g0 && g0.style.display !== "none" && window.G && G.mode === "enter") pcRender(); } catch (e) {}
  D.addEventListener("keydown", function (e) {   // 이름 단계: 키보드 1~9
    var g = $("gate"); if (!g || g.style.display === "none" || PCL.step !== 1 || !vis($("pcnl"))) return;
    if (/^[1-9]$/.test(e.key)) { var b = $("pcnl").querySelectorAll(".pcnc")[+e.key - 1]; if (b && b.tagName === "BUTTON") { e.preventDefault(); b.click(); } }
  });
  D.addEventListener("keydown", function (e) {   // 키보드로 PIN (숫자 · Backspace · Enter)
    if (e.defaultPrevented) return;
    var g = $("gate"); if (!g || g.style.display === "none" || !vis(q("#gpin"))) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.id !== "gin") return;
    var bs = qa("#gkp button"), b = null;
    if (/^[0-9]$/.test(e.key)) b = bs.filter(function (x) { return x.textContent.trim() === e.key; })[0];
    else if (e.key === "Backspace") b = q("#gkp .kd");
    else if (e.key === "Escape" && PCL.step === 2) { e.preventDefault(); pcNameStep(""); return; }
    else if (e.key === "Enter") { e.preventDefault(); var go = $("ggo"); if (go && vis(go)) go.click(); return; }
    if (b) { e.preventDefault(); b.click(); b.classList.add("pcp"); setTimeout(function () { b.classList.remove("pcp"); }, 120); }
  });
  // 이름 고르기 · 승인 대기 (예전 방식으로 들어온 경우): 단계 표시 + '폰' 말을 PC로
  function nameDeco() { var bx = q("#nmov .box"); if (!bx || q(".pcsteps", bx)) return; bx.insertBefore(steps(2, ["PIN", "이름", "승인"]), bx.firstChild); }
  function secDeco() {
    var bx = q("#secov .secin"); if (!bx) return;
    if (!q(".pcsteps", bx)) { bx.insertBefore(steps(3, ["PIN", "이름", "승인"]), bx.firstChild);
      var w = E("div", "pcwait"); w.innerHTML = '<svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="3"/><circle class="sp" cx="42" cy="42" r="38" fill="none" stroke="#7b8cff" stroke-width="3" stroke-linecap="round" stroke-dasharray="62 180"/></svg><div class="pccd"><span>기기 번호</span><b id="pcdevno"></b></div>';
      bx.insertBefore(w, q("#secid", bx)); bx.appendChild(devLine()); }
    var n = D.getElementById("pcdevno"); if (n) n.textContent = devId().toUpperCase();
  }
  function pcWord(root) {
    if (!root) return; var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) if (/폰|주십시오/.test(t.nodeValue)) t.nodeValue = pcMsg(t.nodeValue.replace(/이 폰/g, "이 PC").replace(/다른 폰/g, "다른 기기").replace(/휴대폰에서/g, "PC에서").replace("본인 이름을 골라 주십시오", "본인 이름을 고릅니다"));
  }
  var secAuto = 0;
  function authTick() {
    var g = $("gate"), nm = $("nmov"), sc = $("secov");
    var gOn = g && g.style.display !== "none" && g.style.display !== "", nOn = nm && nm.classList.contains("on"), sOn = sc && sc.classList.contains("on") && !sc.classList.contains("blk");
    if (g && g.style.display === "" && getComputedStyle(g).display !== "none") gOn = true;
    var on = gOn || nOn || sOn;
    H0.classList.toggle("pcauth", on);
    if (!on) return;
    if (BT.on) bootHide(true);
    armLoop();
    if (gOn) gateDeco();
    if (nOn) { nameDeco(); pcWord(nm); }
    if (sOn) { secDeco(); pcWord(sc);
      if (Date.now() - secAuto > 20000) { secAuto = Date.now(); var re = $("secre"); if (re && secAuto > 0 && sc.dataset.pcw) re.click(); sc.dataset.pcw = "1"; } }
  }
  setInterval(authTick, 250); authTick();

  /* ───────── 3) 자동 잠금 (1시간) · 잠그기 · 로그아웃 ───────── */
  var LOCK_MS = 3600e3, last = Date.now();
  ["mousemove", "mousedown", "keydown", "wheel", "touchstart"].forEach(function (ev) { D.addEventListener(ev, function () { last = Date.now(); }, { passive: true, capture: true }); });
  try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (e) {}
  function appOn() { var a = $("app"); return a && a.style.display !== "none"; }
  function tokOut() { var p = getPin(); if (/^u_/.test(p)) { try { rawCall(p, "upLogout", []).catch(function () {}); } catch (e0) {} } }
  function lockNow(m) { tokOut(); try { lockApp(m || "개인 PIN을 넣습니다."); } catch (e) {} last = Date.now(); }
  function logoutNow() {   // 로그아웃: 이 PC 열쇠를 지우고 이름 고르기부터
    tokOut(); sdel("pcName"); PCL.name = ""; PCL.step = 0;
    try { lockApp("로그아웃했습니다. 이름을 고르고 개인 PIN을 넣습니다."); } catch (e) {} last = Date.now();
    setTimeout(function () { try { pcNameStep("로그아웃했습니다."); } catch (e) {} }, 0);
  }
  setInterval(function () {
    if (!appOn()) { last = Date.now(); return; }
    var left = LOCK_MS - (Date.now() - last);
    if (left <= 0) { lockNow("1시간 동안 사용하지 않아 잠겼습니다. 개인 PIN을 다시 넣습니다."); return; }
    var t = D.getElementById("pclk"); if (t) { var m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60; t.textContent = "자동 잠금 " + m + ":" + ("0" + s).slice(-2); }
  }, 1000);
  D.addEventListener("visibilitychange", function () { if (!D.hidden && appOn() && Date.now() - last > LOCK_MS) lockNow("1시간 동안 사용하지 않아 잠겼습니다. 개인 PIN을 다시 넣습니다."); });

  /* ───────── 4) 앱 틀: 왼쪽 메뉴 · 위 줄 ───────── */
  var NAV = [["오늘 작업", [["home", "현황판"], [0, "금일"], [1, "명일"], [2, "업로드"]]], ["근태", [[3, "근무시간"], [4, "연차 현황"]]],
    ["장비", [[10, "대시보드"], [5, "장비통계"], [11, "배치도"], [12, "PJ 전환"], [6, "입출하 일정"], [7, "수입검사"], [9, "입고 불출"], [8, "부적합"], [13, "FT"], ["ven", "업체 현황"]]]];
  var NAME = {}; NAV.forEach(function (g) { g[1].forEach(function (x) { NAME[x[0]] = x[1]; }); });
  var rail = E("nav"); rail.id = "pcrail"; rail.setAttribute("aria-label", "메뉴");
  var br = E("div", "br"); br.innerHTML = '<picture><source srcset="logo_dark.png" media="(prefers-color-scheme: dark)"><img src="logo.png" alt="NINEBELL"></picture><span>제조1-B' + (IS_TEST ? " · 테스트" : "") + '</span>'; rail.appendChild(br);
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
    if (k === "ven") { try { openVendor(""); } catch (e) {} pcSync(); return; }
    try { sessionStorage.setItem(LASTK, String(k)); } catch (e) {}
    if (k === "home") {
      try { if (window.SR && SR.open) closeSearch(); } catch (e) {}
      HM.on = true; H0.classList.add("pchm"); window.cur = 0; homeRender(true); window.scrollTo(0, 0); pcSync(); return;   // 새로고침 = 금일 · 명일 · 일정 새로 받기
    }
    HM.on = false; H0.classList.remove("pchm");
    setTab(k); window.scrollTo(0, 0);
  };
  function pageEnter() { var a = HM.on ? HM.el : sectionOf(window.cur); enter(a); if (HM.on) homeRender(true); else if (window.cur < 2) { DY.anim = true; try { render(); } catch (e) {} } }
  function sectionOf(n) { var ids = ["main", "main", "upload", "hours", "leave", "stats", "sched", "insp", "nc", "mat", "dash", "lay", "pj", "ft"]; return $(ids[n] || "main"); }
  // 위 줄: 검색 칸 (Ctrl K) · 새로고침 (글자 한 번만)
  var hb = q("header .hb");
  if (hb) { var sb = E("button"); sb.id = "pcsrch"; sb.type = "button";
    sb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>장비 · 담당자 · 업체 찾기</span><kbd>Ctrl K</kbd>';
    sb.onclick = function () { try { HM.on = false; H0.classList.remove("pchm"); if (!SR.open) openSearch(); setTimeout(function () { var i = $("sq"); if (i) i.focus(); }, 30); } catch (e) {} };
    hb.insertBefore(sb, hb.firstChild); }
  D.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K") && appOn()) { e.preventDefault(); var b = $("pcsrch"); if (b) b.click(); } });
  function pcSync() {
    var vn = window.SR && SR.open && SR.ven != null, srch = window.SR && SR.open && !vn, k = vn ? "ven" : HM.on ? "home" : String(window.cur);
    qa(".nv", rail).forEach(function (b) { b.classList.toggle("on", b.dataset.k === k && !srch); });
    var t = $("ttlbtn"); if (t) { var sm = q("small", t); t.firstChild.nodeValue = (vn ? "업체 현황" : srch ? "장비 검색" : (NAME[k] || "제조1-B")); if (sm) t.appendChild(sm); }
    if (HM.on && window.store && store[0] && !store[0].error) { try { $("upd").textContent = updTxt(store[0], "dash"); } catch (e) {} }
    var nm = myName(); D.getElementById("pcme").textContent = nm ? pnm(nm) : "이름 미선택";
    var lv = ""; try { lv = adminOn() ? "관리자 모드" : sget("editPin") ? "편집 권한" : "보기"; } catch (e) {}
    D.getElementById("pcmesub").textContent = lv + " · " + (keep() ? "이 PC 기억" : "창을 닫으면 로그아웃");
    try { [0, 1].forEach(function (i) { var d = store[i], n = d && d.stages ? d.stages.reduce(function (a, s) { return a + s.items.length; }, 0) : 0; setCnt(i, n ? String(n) : ""); }); } catch (e) {}
    try { var u = window.U && U.data && U.data.total; setCnt(2, u ? String(u) : "", true); } catch (e) {}
  }
  function setCnt(k, v, red) { var b = rail.querySelector('.nv[data-k="' + k + '"] em'); if (b) { b.textContent = v; b.className = red ? "r" : ""; } }
  window.pcSync = pcSync;
  var _st = window.setTab;
  window.setTab = setTab = function (n) {
    var r = _st.apply(this, arguments);
    try { pcLayout(n); if (!HM.on) enter(sectionOf(n)); pcSync(); } catch (e) { console.error(e); }
    return r;
  };
  ["openSearch", "closeSearch", "openVendor"].forEach(function (f) { var o = window[f]; if (typeof o === "function") window[f] = function () { if (f !== "closeSearch") { HM.on = false; H0.classList.remove("pchm"); } var r = o.apply(this, arguments); try { pcSync(); } catch (e) {} return r; }; });
  function pcLayout(n) { $("main").classList.toggle("pcw", n < 2); $("hours").classList.toggle("pcw", n === 3); if (n === 3) hrsMount(); }

  /* ───────── 5) 현황판 (금일 앞 · 한눈에 보는 전체 공정 흐름) ───────── */
  var STC = { "자재": "#94a3b8", "입고": "#22d3ee", "배선": "#f59e0b", "module": "#a78bfa", "i/o": "#3b82f6", "level": "#f472b6", "검수": "#e879f9", "완료": "#a3e635", "qc": "#fb7185", "acm": "#6366f1", "packing": "#2dd4bf", "출하": "#22c55e" };
  function stColor(label) { var l = String(label || "").toLowerCase().replace(/\s/g, ""); if (/acm/.test(l)) return STC.acm; if (/^qc/.test(l)) return STC.qc; if (/1차검수/.test(l)) return STC["검수"]; if (/level/.test(l)) return STC.level; if (/i\/o/.test(l)) return STC["i/o"]; if (/module/.test(l)) return STC.module; if (/배선/.test(l)) return STC["배선"]; if (/입고/.test(l)) return STC["입고"]; if (/자재/.test(l)) return STC["자재"]; if (/완료/.test(l)) return STC["완료"]; if (/packing/.test(l)) return STC.packing; if (/출하/.test(l)) return STC["출하"]; return "#8b96ad"; }
  function siteOf(x) { return /동탄/.test(x.loc || "") ? "동탄" : /본사|성남/.test(x.loc || "") ? "성남" : (x.site || "-"); }
  function idxRow(n) { var I = window.SR && SR.idx; if (!I || !I.rows) return null; if (!I._m) { I._m = {}; I.rows.forEach(function (r) { if (!I._m[r[0]]) I._m[r[0]] = r; }); } return I._m[n] || null; }
  function shipI() { var S = (window.SR && SR.idx && SR.idx.stages) || [], k = -1; S.forEach(function (s, i) { if (s[0] === "ship") k = i; }); return k >= 0 ? k : S.length ? S.length - 1 : 10; }
  function shipOf(n) { var r = idxRow(n); return r && r[5] ? r[5][shipI()] || "" : ""; }
  function locTxt(l) { return String(l || "-").replace(/[()]/g, "").replace(/\s+/g, " ").trim(); }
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
    var d0 = window.store && store[0], d1 = window.store && store[1];
    if (!d0 || d0.error || !d0.stages) {
      s.innerHTML = ""; s.appendChild(homeSkel()); if (d0 && d0.error) s.insertBefore(E("div", "warn", d0.error), s.firstChild); return;
    }
    var keepSel = HM.sel;
    s.innerHTML = "";
    var T = (store.ship && store.ship.today) || todayY(), wk = weekRange(T);
    var items0 = []; d0.stages.forEach(function (st, i) { st.items.forEach(function (x) { items0.push({ x: x, i: i }); }); });
    var dt = items0.filter(function (o) { return siteOf(o.x) === "동탄"; }).length, sn = items0.length - dt;
    var urg = items0.filter(function (o) { return o.x.u; });
    var shipT = daysOf(store.ship, T, T), shipN = daysOf(store.ship, addY(T, 1), addY(T, 1)), shipW = daysOf(store.ship, wk[0], wk[1]);
    var inW = daysOf(store.sched, T, addY(T, 6)), inT = daysOf(store.sched, T, T);
    // 머리
    var hd = E("div", "hhd"); hd.setAttribute("data-a", "");
    var hl = E("div"); hl.appendChild(E("h1", null, (+T.slice(5, 7)) + "월 " + (+T.slice(8, 10)) + "일 " + WDK[dowOf(T)] + "요일"));
    var nm = myName(); hl.appendChild(E("p", null, (nm ? pnm(nm) + " · " : "") + "제조1팀 B 현황 · " + (d0.updated ? d0.updated + " 기준" : "")));
    hd.appendChild(hl);
    var lg = E("div", "hlg"); [["동탄", dt], ["성남", sn]].forEach(function (x) { var c = E("span"); c.appendChild(E("i", x[0] === "동탄" ? "dt" : "sn")); c.appendChild(D.createTextNode(x[0] + " ")); c.appendChild(num(x[1])); c.appendChild(D.createTextNode("대")); lg.appendChild(c); });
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
    for (var i = 0; i < 7; i++) { var k = addY(wk[0], i), n = cnt(daysOf(store.ship, k, k)); wd.push([k, n]); wmx = Math.max(wmx, n); }
    wd.forEach(function (x) { var c = E("span", x[0] === T ? "td" : x[0] < T ? "ps" : ""); var b = E("i"); b.dataset.g = (x[1] / wmx).toFixed(3); c.appendChild(b); c.appendChild(E("em", null, WDK[dowOf(x[0])])); c.title = md(x[0]) + " 출하 " + x[1] + "대"; wMini.appendChild(c); });
    kpi("이번 주 출하", cnt(shipW), "대", md(wk[0]) + " ~ " + md(wk[1]) + " · 지난 날 " + cnt(daysOf(store.ship, wk[0], addY(T, -1))) + "대", wMini, "", 6);
    var iMini = E("div", "mini wkc"), imx = 1, idd = [];
    for (var j = 0; j < 7; j++) { var k2 = addY(T, j), n2 = cnt(daysOf(store.sched, k2, k2)); idd.push([k2, n2]); imx = Math.max(imx, n2); }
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
        tr.appendChild(E("td", "ty", x.t || "-")); tr.appendChild(E("td", null, locTxt(x.loc)));
        var who = pnmTxt(x.v || x.owner || ""); tr.appendChild(who ? E("td", null, who) : E("td", "un", "미지정"));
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
    if (anim) { s.classList.add("pa"); clearTimeout(HM.aT); HM.aT = setTimeout(function () { s.classList.remove("pa"); }, 1600); }
    runNums(s, anim); grow(s, anim);
    pcSync();
  }
  function homeSkel() { var w = E("div", "hsk"); w.appendChild(E("div", "a")); var r = E("div", "b"); for (var i = 0; i < 5; i++) r.appendChild(E("i")); w.appendChild(r); w.appendChild(E("div", "c")); return w; }
  function monthShip(T) {
    var y = +T.slice(0, 4), m = +T.slice(5, 7), nd = new Date(y, m, 0).getDate(), pre = T.slice(0, 8);
    var days = [], mxv = 1, doneA = 0, doneB = 0, leftN = 0, tot = 0;
    for (var d = 1; d <= nd; d++) {
      var k = pre + ("0" + d).slice(-2), dd = daysOf(store.ship, k, k), a = cnt(dd, function (it) { return teamOf(it) === "A"; }), b = cnt(dd, function (it) { return teamOf(it) === "B"; }), u = cnt(dd, function (it) { return teamOf(it) === "U"; });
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
      var k = addY(wk[0], i), sh = daysOf(store.ship, k, k), fi = daysOf(store.sched, k, k), r = E("div", "wr" + (k === T ? " td" : k < T ? " ps" : "")); r.style.setProperty("--i", i);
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
    var main = $("main"); main.innerHTML = ""; main.classList.add("pcw");
    var d = store[cur], anim = DY.anim; DY.anim = false;
    if (!d) { main.appendChild(homeSkel()); return; }
    if (d.error) { main.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "dash");
    var wrap = E("div", "pcday");
    var pb = null; try { if (cur === 0) pb = prevBanner(); } catch (e) {}
    var lvL = E("div", "pcbn"), L = store.leave, ls = L ? (cur === 0 ? L.d0 : L.d1) : [];
    if (pb) lvL.appendChild(pb);
    if (ls && ls.length) { var lt = E("span", "lvp"); lt.textContent = (cur === 0 ? "오늘 휴가 " : "내일 휴가 ") + ls.map(function (x) { return pnm(x.n) + " " + (x.k || "연차"); }).join(" · "); lvL.appendChild(lt); }
    if (lvL.childNodes.length) wrap.appendChild(lvL);
    var fl = E("div", "pcflow"), total = 0, mx = Math.max.apply(null, d.stages.map(function (s) { return s.items.length; }).concat([1]));
    d.stages.forEach(function (s, i) { var n = s.items.length; total += n; var nu = s.items.filter(function (x) { return x.u; }).length;
      var b = E("button", "st" + (DY.st === i ? " on" : "") + (n ? "" : " z")); b.type = "button"; b.style.setProperty("--c", stColor(s.label)); b.style.setProperty("--i", i);
      b.appendChild(E("span", null, s.label)); var bb = E("div", "nb"); bb.appendChild(num(n)); bb.appendChild(E("small", null, "대")); b.appendChild(bb);
      var gb = E("div", "gb"); var gi = E("i"); gi.dataset.g = (n / mx).toFixed(3); gb.appendChild(gi); b.appendChild(gb);
      b.appendChild(E("em", null, nu ? "긴급 " + nu : ""));
      b.onclick = function () { DY.st = DY.st === i ? -1 : i; dayPc(); }; fl.appendChild(b); });
    wrap.appendChild(fl);
    var sp = E("div", "pcsplit"), pn = E("div", "pcpane"), ph = E("div", "pcph");
    ph.appendChild(E("h2", null, DY.st >= 0 ? d.stages[DY.st].label : "공정별 장비"));
    ph.appendChild(E("span", "c", (cur === 0 ? "오늘" : "내일") + " " + (d.label || "") + " · 진행 장비 " + total + "대"));
    ph.appendChild(E("span", "sp"));
    var chp = E("div", "pcchips");
    [["", "전체"], ["동탄", "동탄"], ["성남", "성남"], ["u", "긴급만"]].forEach(function (x) { var c = E("button", "pcchip" + (DY.site === x[0] ? " on" : ""), x[1]); c.type = "button"; c.onclick = function () { DY.site = x[0]; dayPc(); }; chp.appendChild(c); });
    ph.appendChild(chp); pn.appendChild(ph);
    var tb = E("table", "pctb"), th = E("thead"), hr = E("tr");
    ["PROJECT NO.", "TYPE", "자리", "담당 · 업체", "출하", "남은 날"].forEach(function (t) { hr.appendChild(E("th", null, t)); });
    th.appendChild(hr); tb.appendChild(th); var bd = E("tbody"), first = "", rows = 0;
    d.stages.forEach(function (s, i) {
      if (DY.st >= 0 && DY.st !== i) return;
      var its = s.items.filter(function (x) { return (!DY.site || (DY.site === "u" ? x.u : siteOf(x) === DY.site)); });
      if (!its.length) return;
      var g = E("tr", "g"), gd = E("td"); gd.colSpan = 6; var gl = E("b", null, s.label); gl.style.setProperty("--c", stColor(s.label)); gd.appendChild(gl); gd.appendChild(D.createTextNode(its.length + "대")); g.appendChild(gd); bd.appendChild(g);
      its.forEach(function (x) {
        rows++; if (!first) first = x.n;
        var r = E("tr", "r" + (DY.sel === x.n ? " sel" : "")), sh = shipOf(x.n); r.style.setProperty("--i", Math.min(rows, 24));
        var c1 = E("td"); c1.appendChild(E("span", "pn" + (x.u ? " u" : ""), x.n)); if (x.u) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } r.appendChild(c1);
        r.appendChild(E("td", "ty", x.t || "-"));
        r.appendChild(E("td", null, locTxt(x.loc)));
        var who = pnmTxt(x.v || x.owner || ""); r.appendChild(who ? E("td", null, who) : E("td", "un", "미지정"));
        r.appendChild(E("td", "pcn", sh ? md(sh) : "-"));
        var tdd = E("td"); if (sh) { var dd = dday(sh); tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "출하됨" : "D-" + dd)); } else tdd.appendChild(E("span", "mut", "-")); r.appendChild(tdd);
        r.onclick = function () { DY.sel = x.n; var old = q("#main .pctb tr.sel"); if (old) old.classList.remove("sel"); r.classList.add("sel"); var dt = q("#main .pcdet"); if (dt) dt.parentNode.replaceChild(dayDet(d), dt); };
        r.ondblclick = function () { try { openEquip(x.n); } catch (e) {} };
        bd.appendChild(r);
      });
    });
    if (!rows) { var er = E("tr"), et = E("td", "pcempty", "조건에 맞는 장비가 없습니다."); et.colSpan = 6; er.appendChild(et); bd.appendChild(er); }
    tb.appendChild(bd); pn.appendChild(tb); sp.appendChild(pn);
    if (!DY.sel || !d.stages.some(function (s) { return s.items.some(function (x) { return x.n === DY.sel; }); })) DY.sel = first;
    sp.appendChild(dayDet(d)); wrap.appendChild(sp);
    main.appendChild(wrap);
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
    var h = E("div", "pcdh"), k = E("div", "k"); if (x.u) k.appendChild(E("span", "pctag r", "긴급")); if (x.loc) k.appendChild(E("span", "pctag", locTxt(x.loc)));
    var stt = E("span", "pctag c", d.stages[sg].label); stt.style.setProperty("--c", stColor(d.stages[sg].label)); k.appendChild(stt);
    h.appendChild(k);
    h.appendChild(E("h3", null, x.n)); h.appendChild(E("p", null, [x.t || "", ir && ir[12] ? "대체 프로젝트 " + ir[12] : ""].filter(Boolean).join(" · ") || "-")); p.appendChild(h);
    var kv = E("div", "pckv");
    var sh = dts[shipI()];
    [["담당 · 업체", pnmTxt(x.v || x.owner || "") || "미지정"], ["지금 공정", d.stages[sg].label], ["출하", sh ? md(sh) + " · " + (dday(sh) === 0 ? "D-DAY" : dday(sh) < 0 ? "지남" : "D-" + dday(sh)) : "-"]].forEach(function (a) { var c = E("div"); c.appendChild(E("span", null, a[0])); c.appendChild(E("b", null, a[1])); kv.appendChild(c); });
    p.appendChild(kv);
    var tl = E("div", "pctl"); tl.appendChild(E("h4", null, "공정 일정"));
    var lab = STG.length ? STG.map(function (s) { return s[1]; }) : d.stages.map(function (s) { return s.label; });
    var ref = cur === 0 ? todayY() : addY(todayY(), 1);
    lab.forEach(function (l, i) { var dt = dts[i] || "", st = dt && dt <= ref && (!dts[i + 1] || dts[i + 1] > ref) ? "c" : dt && dt < ref ? "d" : "";
      var r = E("div", "pctr " + st); r.style.setProperty("--i", i); r.appendChild(E("i")); r.appendChild(E("span", null, l)); r.appendChild(E("em", null, dt ? md(dt) + (dt === ref ? (cur === 0 ? " 오늘" : " 내일") : "") : "-")); tl.appendChild(r); });
    if (!dts.length) tl.appendChild(E("div", "pcempty", (window.SR && SR.loading) ? "일정을 불러오는 중입니다." : "일정 정보가 없습니다."));
    p.appendChild(tl);
    var da = E("div", "pcda"), ac = E("div", "pcact"), b1 = E("button", "pcbtn", "장비 상세"), b2 = E("button", "pcbtn pri", "입고 불출 보기");
    b1.type = b2.type = "button";
    b1.onclick = function () { try { openEquip(x.n); } catch (e) {} };
    b2.onclick = function () { try { pcGo(9); if (window.MT) { MT.prj = String(x.n).split(" ")[0]; renderMat(); } } catch (e) {} };
    ac.appendChild(b1); ac.appendChild(b2); da.appendChild(ac); p.appendChild(da);
    return p;
  }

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
    names.slice().sort(function (a, b) { return tot[b] - tot[a]; }).forEach(function (n, i) {
      var r = E("button", "hbr" + (n === me ? " me" : "")); r.type = "button"; r.style.setProperty("--i", i);
      r.appendChild(E("span", "n", pnm(n)));
      var t = E("span", "t"); var b = E("i"); b.dataset.g = (tot[n] / mxh).toFixed(3); t.appendChild(b); r.appendChild(t);
      r.appendChild(num(Math.round(tot[n] * 10) / 10, "h", tot[n] % 1 ? 1 : 0));
      r.onclick = function () { pick(n, today); HG.sig = ""; hrsDraw(); var v0 = $("hval"); if (v0) v0.focus(); };
      bl.appendChild(r);
    });
    bl.style.setProperty("--x", (avg / mxh * 100).toFixed(1) + "%");
    var avl = E("span", "havl"); avl.appendChild(E("i")); avl.appendChild(D.createTextNode("팀 평균 " + (Math.round(avg * 10) / 10) + "시간")); ph.appendChild(E("span", "sp")); ph.appendChild(avl);
    pb.appendChild(bl); sum.appendChild(pb);
    runNums(sum, HG.anim); grow(sum, HG.anim);
  }
  function hrsDraw() {
    var box = D.getElementById("pchg"); if (!box) return;
    var m = window.H && H.meta, g = m && m.grid;
    if (!g || !g.rows) { box.innerHTML = ""; box.appendChild(window.hoursLock && viewOnly() ? E("div", "pcempty", "보기 전용에서는 근무시간을 볼 수 없습니다.") : gridSkel()); var s0 = D.getElementById("pchs"); if (s0 && !s0.childNodes.length) s0.appendChild(homeSkel()); return; }
    var sig = JSON.stringify(g.rows).length + ":" + (HG.sel ? HG.sel.join() : "") + HG.msg; if (sig === HG.sig && box.childNodes.length) return; HG.sig = sig;
    var today = m.today || todayY(), y = +today.slice(0, 4), mon = g.m || +today.slice(5, 7); if (mon > +today.slice(5, 7) + 1) y--;
    var nd = new Date(y, mon, 0).getDate(), pre = y + "-" + ("0" + mon).slice(-2) + "-", names = (m.names || Object.keys(g.rows)).filter(function (n) { return g.rows[n]; });
    var anim = HG.anim; HG.anim = false;
    try { hrsSum(m, g, names, today, nd, pre); } catch (eS) { console.error(eS); }
    var me = myName();
    box.innerHTML = "";
    var ph = E("div", "pcph"); ph.appendChild(E("h2", null, mon + "월 근무시간")); ph.appendChild(E("span", "c", names.length + "명 · 주는 일요일부터 토요일까지 · 칸을 누르면 바로 입력합니다")); box.appendChild(ph);
    var cols = []; for (var d = 1; d <= nd; d++) { var w = new Date(y, mon - 1, d).getDay(); cols.push({ d: d, w: w }); if (w === 6 || d === nd) cols.push({ ws: 1, end: d }); }
    var tw = E("div", "pchw"), t = E("table", "pchg"), th = E("thead"), hr = E("tr"); hr.appendChild(E("th", "nm", "이름"));
    cols.forEach(function (c) { if (c.ws) { var x = E("th", "ws"); x.innerHTML = "주<br>합계"; hr.appendChild(x); return; } var k = pre + ("0" + c.d).slice(-2), x2 = E("th", (c.w === 0 ? "su" : c.w === 6 ? "sa" : "") + (k === today ? " td" : "")); x2.appendChild(E("b", null, String(c.d))); x2.appendChild(D.createTextNode(WDK[c.w])); hr.appendChild(x2); });
    hr.appendChild(E("th", "tot", "합계")); th.appendChild(hr); t.appendChild(th);
    var tb = E("tbody");
    names.forEach(function (n, ri) {
      var row = g.rows[n], v = row.v || [], tr = E("tr", n === me ? "mine" : ""), ws = 0, tot = 0, wd = 0; tr.style.setProperty("--i", ri);
      var nc = E("td", "nm", pnm(n)); nc.title = "이 사람 입력 칸 열기"; nc.onclick = function () { pick(n, today); HG.sig = ""; hrsDraw(); }; tr.appendChild(nc);
      cols.forEach(function (c) {
        if (c.ws) { var endK = pre + ("0" + c.end).slice(-2), done = endK < today, cl = !done ? "p" : ws > 52 ? "bad" : ws >= 40 ? "ok" : ""; var wc = E("td", "ws pcn " + cl, wd ? fmtN(ws) : "-"); tr.appendChild(wc); ws = 0; wd = 0; return; }
        var k = pre + ("0" + c.d).slice(-2), raw = String(v[c.d - 1] == null ? "" : v[c.d - 1]).trim(), we = c.w === 0 || c.w === 6;
        if (/^(토|일|토요일|일요일)$/.test(raw)) raw = "";
        var nn = /^\d+(\.\d+)?$/.test(raw) ? +raw : 0; ws += nn; tot += nn; if (raw) wd++;
        var off = false; try { off = !!hOffDay(k); } catch (e) { off = we; }
        var gap = !raw && !off && !we && k < today;
        var td = E("td", "c" + (we ? " we" : "") + (k === today ? " tdc" : "") + (nn >= 10 ? " h" : "") + (isLv(raw) ? " lv" : "") + (gap ? " gap" : ""));
        if (HG.sel && HG.sel[0] === n && HG.sel[1] === k) td.className += " sel";
        if (isLv(raw)) td.appendChild(E("span", null, raw.replace(/오전|오후/, "").replace("반반차", "반반").slice(0, 3)));
        else if (gap) td.appendChild(E("span"));
        else td.textContent = raw;
        td.title = pnm(n) + " · " + md(k) + " (" + WDK[c.w] + ")" + (raw ? " · " + raw : " · 비어 있음");
        td.onclick = function () { edit(td, n, k, raw); };
        tr.appendChild(td);
      });
      tr.appendChild(E("td", "tot", fmtN(tot))); tb.appendChild(tr);
    });
    t.appendChild(tb); tw.appendChild(t); box.appendChild(tw);
    if (anim) { box.classList.add("pa"); setTimeout(function () { box.classList.remove("pa"); }, 1400); }
    var eb = E("div", "pcedb"); eb.id = "pchgbar";
    var a = E("span"); if (HG.sel) { a.appendChild(E("b", null, pnm(HG.sel[0]))); a.appendChild(D.createTextNode(" · " + md(HG.sel[1]) + " (" + WDK[dowOf(HG.sel[1])] + ")")); } else a.textContent = "칸을 누르면 그 사람 · 그 날짜로 입력합니다";
    eb.appendChild(a);
    var kb = E("span"); kb.innerHTML = "숫자 입력 후 <kbd>Enter</kbd> 저장 · <kbd>Tab</kbd> 다음 날 · <kbd>Esc</kbd> 취소 · 연차 · 반차는 오른쪽 입력 칸에서"; eb.appendChild(kb);
    eb.appendChild(E("span", "sp")); if (HG.msg) eb.appendChild(E("span", /실패|못|없|만/.test(HG.msg) ? "er" : "ok", HG.msg));
    box.appendChild(eb);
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
        if (v && (v !== raw || pre != null)) save(n, k, v, e.key === "Tab" ? function () { next(e.shiftKey ? -1 : 1); } : null, pre != null);
        else if (e.key === "Tab") next(e.shiftKey ? -1 : 1); else { HG.sig = ""; hrsDraw(); } }
    };
    ip.onblur = function () { if (!gone) { gone = true; setTimeout(function () { HG.sig = ""; hrsDraw(); }, 120); } };
  }
  function cellNow(n, k) { try { var r = H.meta.grid.rows[n]; return String((r.v || [])[+k.slice(8, 10) - 1] == null ? "" : r.v[+k.slice(8, 10) - 1]).trim(); } catch (e) { return ""; } }
  function save(n, k, v, after, again) {
    if (!/^\d+(\.\d+)?$/.test(v) && !isLv(v)) { HG.msg = "숫자(예: 8 · 10.5)로 입력합니다"; HG.sig = ""; hrsDraw(); return; }
    if (!again) pick(n, k);
    var hv = $("hval"); if (hv && !again) { hv.value = v; hv.dispatchEvent(new Event("input", { bubbles: true })); }
    HG.msg = "저장하는 중입니다"; HG.sig = ""; hrsDraw();
    setTimeout(function () {
      try { doSave(v); } catch (e) { HG.msg = "저장하지 못했습니다"; }
      var t0 = Date.now(), iv = setInterval(function () {
        if (H.busy && Date.now() - t0 < 15000) return; clearInterval(iv);
        var rs = $("hres"), tx = rs ? rs.textContent.replace(/\s+/g, " ").trim() : "";
        if (/덮어쓰려면|한 번 더/.test(tx)) {
          HG.msg = "이미 " + (cellNow(n, k) ? cellNow(n, k) + " " : "") + "값이 들어 있습니다. Enter를 한 번 더 누르면 덮어씁니다"; HG.sig = ""; hrsDraw();
          var c = null; qa("#pchg td.sel").forEach(function (x) { c = x; }); if (c) edit(c, n, k, cellNow(n, k), v);
          return; }
        var ok = cellNow(n, k) === v || /저장|완료|입력했습니다/.test(tx);
        HG.msg = ok ? md(k) + " " + pnm(n) + " " + v + (/^\d/.test(v) ? "시간" : "") + " 저장했습니다" : (tx ? tx.slice(0, 70) : "저장하지 못했습니다. 오른쪽 입력 칸을 확인합니다");
        HG.sig = ""; hrsDraw(); if (ok && after) after();
      }, 120);
    }, 160);
  }
  setInterval(function () { if (window.cur === 3 && appOn() && !HM.on) { try { hrsArrange(); } catch (e) {} var a = D.activeElement; if (a && a.closest && a.closest("#pchg")) return; hrsDraw(); } }, 1200);

  /* ───────── 8) 스크롤 지킴이: 창이 닫혔는데 화면이 안 움직이는 경우를 풀어 줌 ───────── */
  setInterval(function () {
    try {
      if (H0.classList.contains("vrvon") && !(window.VRV && VRV.open)) H0.classList.remove("vrvon");
      var b = D.body; if (b.style.overflow === "hidden" && !q(".ov.on") && !(window.SR && SR.open && false)) b.style.overflow = "";
      if (H0.style.overflow === "hidden" && !q(".ov.on")) H0.style.overflow = "";
    } catch (e) {}
  }, 1500);

  /* 처음 한 번 */
  function first() {
    try {
      var g = $("gate"), gOn = g && getComputedStyle(g).display !== "none";
      var lastK = ""; try { lastK = sessionStorage.getItem(LASTK) || ""; } catch (e) {}
      if (lastK && lastK !== "home" && /^\d+$/.test(lastK)) { HM.on = false; H0.classList.remove("pchm"); } else { HM.on = true; H0.classList.add("pchm"); }
      if (!gOn && appOn()) { bootShow(); if (!HM.on && +lastK !== (window.cur || 0)) setTab(+lastK); }
      else bootHide(true);
      pcLayout(window.cur || 0); pcSync();
      if (HM.on) homeRender(false); else if ((window.cur || 0) < 2 && store[window.cur || 0]) render();
      if (!gOn && appOn()) { try { loadEquipIndex(false); } catch (e) {} idleHours(); }
    } catch (e) { console.error(e); bootHide(true); }
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", first); else first();
  setInterval(function () { if (appOn()) pcSync(); }, 5000);
  // 업로드 · 근무시간 등 뒤에서 받은 값이 오면 현황판 아래 칸도 같이 (다시 그릴 때 움직임 없음)
  setInterval(function () { if (!HM.on || !appOn()) return; var sg = [window.U && U.data ? U.data.total : -1, window.H && H.meta ? 1 : 0, window.SR && SR.idx ? 1 : 0, window.store && store.leave ? 1 : 0].join(); if (sg !== HM.sg) { var f = HM.sg != null; HM.sg = sg; if (f) homeRender(false); } }, 1500);
})();
