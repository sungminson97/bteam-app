/* 제조1-B PC 화면 (PC에서 열 때만 불러옴)
 * - 휴대폰 화면 코드 · 서버 요청은 그대로 쓰고, 틀(왼쪽 메뉴 · 위 줄)과 금일 · 명일 · 근무시간 표만 PC용으로 그림
 * - 로그인 · 이름 · 승인 화면은 같은 동작에 PC 모양만 입힘
 * - 1시간 동안 쓰지 않으면 잠금 · '이 PC 기억'을 끄면 브라우저를 닫을 때 로그아웃 */
(function () {
  if (!window.PCX) return;
  var D = document, H0 = D.documentElement;
  function E(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function q(s, r) { return (r || D).querySelector(s); }
  function vis(e) { return !!e && e.offsetParent !== null; }
  var WDK = "일월화수목금토";
  function ymdOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function todayY() { return ymdOf(new Date()); }
  function md(k) { return +k.slice(5, 7) + "/" + +k.slice(8, 10); }
  function dday(k) { var a = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)), t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate()); return Math.round((a - t) / 864e5); }

  /* ───────── 1) 왼쪽 그림 (로그인 · 이름 · 승인 공통) ───────── */
  var art = E("div"); art.id = "pcart"; art.setAttribute("aria-hidden", "true");
  var now = new Date();
  art.innerHTML = '<div class="mk2"><i>1-B</i><span><b>제조1-B</b>제조1팀 B 업무 앱</span></div>' +
    '<div class="art"><svg viewBox="0 0 760 420"><defs><radialGradient id="pcwg" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#e7eeff"/><stop offset=".55" stop-color="#8fb0ff"/><stop offset="1" stop-color="#6a7cff"/></radialGradient><filter id="pcbl"><feGaussianBlur stdDeviation="10"/></filter></defs>' +
    '<path class="ln2" d="M20 372H740"/>' +
    '<rect class="ln" x="40" y="96" width="120" height="96" rx="10"/><rect class="ln" x="40" y="212" width="120" height="96" rx="10"/>' +
    '<path class="slot" d="M58 116h84M58 128h84M58 140h84M58 152h84M58 164h84M58 176h84M58 232h84M58 244h84M58 256h84M58 268h84M58 280h84M58 292h84"/>' +
    '<path class="ln" d="M160 120h22M160 168h22M160 236h22M160 284h22"/><text class="lab" x="40" y="330">LOADPORT</text>' +
    '<circle class="ln" cx="380" cy="300" r="44"/><circle class="ln2" cx="380" cy="300" r="66"/><text class="lab" x="342" y="392">EFEM ROBOT</text>' +
    '<g id="pcarm"><path class="ln" d="M380 300 L290 228"/><path class="ln" d="M290 228 L214 216"/><circle class="ln" cx="380" cy="300" r="10"/><circle class="ln" cx="290" cy="228" r="8"/><path class="ln" d="M214 204v24M214 204h-18M214 228h-18"/><circle class="wf" id="pcwf" cx="200" cy="216" r="14"/></g>' +
    '<rect class="ln" x="420" y="92" width="70" height="56" rx="8"/><circle class="ln2" cx="455" cy="120" r="16"/><text class="lab" x="420" y="78">ALIGNER</text>' +
    '<rect class="ln" x="520" y="196" width="170" height="160" rx="14"/><circle class="ln2" cx="590" cy="276" r="52"/><path class="ln" d="M520 256v40" stroke-width="3"/>' +
    '<circle id="pccg" cx="582" cy="276" r="44" fill="#5b8cff" opacity="0" filter="url(#pcbl)"/><circle id="pccw" class="wf" cx="582" cy="276" r="14" opacity="0"/><text class="lab" id="pccl" x="520" y="182">PROCESS CHAMBER</text></svg></div>' +
    '<h1><small>' + now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WDK[now.getDay()] + '요일</small>제조1-B</h1>' +
    '<p>금일 · 명일, 근무시간, 장비 현황을 휴대폰 앱과 같은 자료로 봅니다. PC에서 입력한 내용은 휴대폰에도 바로 반영됩니다.</p>' +
    '<div class="ft"><span>자동 잠금 · 1시간 동안 사용하지 않으면 잠깁니다</span><span>Made by SON</span></div>';
  D.body.appendChild(art);
  var armDone = false;
  function armPlay() {   // 로봇이 웨이퍼 한 장을 챔버로 옮김 (화면이 처음 뜰 때 한 번)
    if (armDone) return; armDone = true;
    var arm = D.getElementById("pcarm"), cw = D.getElementById("pccw"), cg = D.getElementById("pccg"), wf = D.getElementById("pcwf"), cl = D.getElementById("pccl");
    function end() { arm.setAttribute("transform", "rotate(148 380 300)"); wf.style.opacity = 0; cw.setAttribute("opacity", 1); cg.setAttribute("opacity", .35); cl.classList.add("on"); }
    var still = false; try { still = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (still) return end();
    var t0 = 0, T = 2600; function ez(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / T), r = Math.min(1, Math.max(0, (p - .12) / .7));
      arm.setAttribute("transform", "rotate(" + (148 * ez(r)) + " 380 300)");
      if (p > .84) { var k = (p - .84) / .16; wf.style.opacity = 1 - k; cw.setAttribute("opacity", k); cg.setAttribute("opacity", .35 * k); if (k > .5) cl.classList.add("on"); }
      if (p < 1) requestAnimationFrame(f); }
    setTimeout(function () { requestAnimationFrame(f); }, 300);
  }

  /* ───────── 2) 로그인 단말: 이름 → 개인 PIN 6자리 (2026-11-30 · PC 기기 승인 없음) ───────── */
  window.PIN6 = true;   // PC는 개인 PIN만 (점 6개 고정)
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
  // 서버 문구를 PC 화면 말로
  function pcMsg(t) {
    t = String(t || "");
    if (!t || /^PIN을 입력|^B팀원은 개인톡으로/.test(t)) return "";
    if (/저장된 PIN이 맞지 않습니다/.test(t)) return "로그인 시간이 지났습니다. 개인 PIN을 다시 넣습니다.";
    if (/보기 전용은 휴대폰/.test(t)) return "PC는 개인 PIN으로만 들어옵니다.";
    return t.replace(/PIN을 다시 입력합니다/, "개인 PIN을 다시 넣습니다").replace(/PIN을 입력합니다/, "개인 PIN을 넣습니다");
  }
  function pcNameStep(note, bad) {
    PCL.step = 1; stepMark(1);
    title("이름을 고릅니다");
    msg(note || "휴대폰 앱에서 개인 PIN을 만든 팀원만 보입니다.", bad);
    show("pcwho", false); show("gpin", false); show("gkp", false); show("gbtns", false); show("pckb", false);
    var nl = $("pcnl"); nl.style.display = "";
    if (PCL.names) drawNames(); else { nl.innerHTML = ""; nl.appendChild(E("div", "pcnlw", "불러오는 중입니다")); loadNames(); }
  }
  function loadNames() {
    if (PCL.ask) return; PCL.ask = 1;
    rawCall("", "upNames", []).then(function (j) {
      PCL.ask = 0;
      var r = j && j.ok ? j.data : null;
      if (!r || !r.names) { var nl = $("pcnl"); nl.innerHTML = ""; var w = E("div", "pcnlw", (j && j.error) || "이름 목록을 불러오지 못했습니다."); nl.appendChild(w); retryBtn(nl); return; }
      PCL.names = r.names.slice().sort(function (a, b) { return a.localeCompare(b, "ko"); });
      if (PCL.name && PCL.names.indexOf(PCL.name) < 0) { PCL.name = ""; sdel("pcName"); }
      if (PCL.step === 1) drawNames();
    }).catch(function () { PCL.ask = 0; var nl = $("pcnl"); if (!nl) return; nl.innerHTML = ""; nl.appendChild(E("div", "pcnlw", "서버에 연결할 수 없습니다. 네트워크를 확인합니다.")); retryBtn(nl); });
  }
  function retryBtn(nl) { var b = E("button", "pcnlr", "다시 불러오기"); b.type = "button"; b.onclick = function () { nl.innerHTML = ""; nl.appendChild(E("div", "pcnlw", "불러오는 중입니다")); loadNames(); }; nl.appendChild(b); }
  function drawNames() {
    var nl = $("pcnl"); nl.innerHTML = "";
    if (!PCL.names.length) { nl.appendChild(E("div", "pcnlw", "아직 개인 PIN을 만든 팀원이 없습니다.\n휴대폰 앱을 열면 개인 PIN 만들기가 먼저 나옵니다.")); return; }
    var g = E("div", "pcnlg");
    PCL.names.forEach(function (n, i) {
      var c = E("button", "pcnc" + (n === PCL.name ? " on" : "")); c.type = "button";
      c.appendChild(E("b", null, n)); c.appendChild(E("i"));
      c.onclick = function () { PCL.name = n; sset("pcName", n); pcPinStep(""); };
      if (i < 9) c.title = "키보드 " + (i + 1);
      g.appendChild(c);
    });
    nl.appendChild(g);
  }
  function pcPinStep(note, bad) {
    if (!PCL.name) { pcNameStep(note, bad); return; }
    PCL.step = 2; stepMark(2);
    title("개인 PIN을 넣습니다");
    msg(note || "휴대폰 앱에서 만든 숫자 6자리입니다.", bad);
    var w = $("pcwho"); w.innerHTML = ""; w.appendChild(E("b", null, PCL.name)); w.appendChild(E("span", null, "다른 이름")); w.style.display = "";
    show("pcnl", false); show("gpin", true); show("gkp", true); show("gbtns", true, "grid"); show("pckb", true); show("gno", false);
    var go = $("ggo"); go.textContent = "들어가기";
    $("gin").value = ""; gDots(true);
    $("gpin").classList.toggle("bad", !!bad);
  }
  function pcRender() {   // setGate("enter") 뒤
    gateDeco();
    var m = pcMsg($("gmsg").textContent), bad = $("gmsg").className === "bad";
    if (PCL.name) pcPinStep(m, bad && !!m); else pcNameStep(m, bad && !!m);
  }
  function pcSubmit() {
    if (PCL.busy || PCL.step !== 2) return;
    var v = $("gin").value;
    if (!/^\d{6}$/.test(v)) { msg("숫자 6자리를 넣습니다.", true); return; }
    PCL.busy = true; var go = $("ggo"); go.disabled = true; go.textContent = "확인하고 있습니다";
    rawCall("", "upLogin", [PCL.name, v, keep() ? 1 : 0]).then(function (j) {
      PCL.busy = false; go.disabled = false; go.textContent = "들어가기";
      var r = j && j.ok ? j.data : null;
      if (r && r.ok && r.tok) {
        sset("appPin", r.tok); sset("editPin", r.tok);
        var old = myName();
        sset("myName", r.name); sset("nameOK", "1"); sset("pcName", r.name);
        if (!sget("hoursName") || sget("hoursName") === old) sset("hoursName", r.name);
        ["viewOnly", "vip", "vipEd", "vipEh", "voEd", "chiefPin", "pinFails", "lockUntil"].forEach(function (k) { sdel(k); });
        if (old && old !== r.name) cwipe();
        verify(r.tok, false);
        return;
      }
      var e = (r && r.error) || (j && j.error) || "서버에 연결할 수 없습니다.";
      if (/이름을 다시|아직 개인 PIN이 없|승인을 기다/.test(e)) { PCL.names = null; pcNameStep(e, true); return; }
      $("gin").value = ""; gDots(true); $("gpin").classList.add("bad");
      msg(e, true);
    }).catch(function () { PCL.busy = false; go.disabled = false; go.textContent = "들어가기"; msg("서버에 연결할 수 없습니다. 네트워크를 확인하고 다시 넣습니다.", true); });
  }
  var _sg = window.setGate;
  if (typeof _sg === "function") window.setGate = setGate = function (mode) {
    var r = _sg.apply(this, arguments);
    try {
      gateDeco();
      if (mode === "enter") pcRender();
      else { show("pcnl", false); show("pcwho", false); title(GT[mode] || "제조1-B"); stepMark(PCL.name ? 2 : 1); }
    } catch (e) { console.error(e); }
    return r;
  };
  // 확인 버튼 · Enter → 개인 PIN 로그인 (팀 PIN 확인 대신)
  (function () { var go = $("ggo"); if (go) go.onclick = pcSubmit; })();
  try { var g0 = $("gate"); if (g0 && g0.style.display !== "none" && window.G && G.mode === "enter") pcRender(); } catch (e) {}   // 이 파일보다 먼저 뜬 PIN 화면도 PC 로그인으로
  // 이름 단계: 키보드 1~9로 고르기
  D.addEventListener("keydown", function (e) {
    var g = $("gate"); if (!g || g.style.display === "none" || PCL.step !== 1 || !vis($("pcnl"))) return;
    if (/^[1-9]$/.test(e.key)) { var b = $("pcnl").querySelectorAll(".pcnc")[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
  });
  // 키보드로 PIN (숫자 · Backspace · Enter)
  D.addEventListener("keydown", function (e) {
    if (e.defaultPrevented) return;   // 앱 기본 키패드 처리와 겹치지 않게
    var g = $("gate"); if (!g || g.style.display === "none" || !vis(q("#gpin"))) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.id !== "gin") return;
    var bs = [].slice.call(D.querySelectorAll("#gkp button")), b = null;
    if (/^[0-9]$/.test(e.key)) b = bs.filter(function (x) { return x.textContent.trim() === e.key; })[0];
    else if (e.key === "Backspace") b = q("#gkp .kd");
    else if (e.key === "Enter") { e.preventDefault(); var go = $("ggo"); if (go && vis(go)) go.click(); return; }
    if (b) { e.preventDefault(); b.click(); b.classList.add("pcp"); setTimeout(function () { b.classList.remove("pcp"); }, 120); }
  });

  // 이름 고르기 · 승인 대기: 단계 표시만 더함 + '폰' 말을 PC로
  function nameDeco() {
    var bx = q("#nmov .box"); if (!bx || q(".pcsteps", bx)) return;
    bx.insertBefore(steps(2, ["PIN", "이름", "승인"]), bx.firstChild);
  }
  function secDeco() {
    var bx = q("#secov .secin"); if (!bx) return;
    if (!q(".pcsteps", bx)) { bx.insertBefore(steps(3, ["PIN", "이름", "승인"]), bx.firstChild);
      var w = E("div", "pcwait"); w.innerHTML = '<svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="3"/><circle class="sp" cx="42" cy="42" r="38" fill="none" stroke="#7b8cff" stroke-width="3" stroke-linecap="round" stroke-dasharray="62 180"/></svg><div class="pccd"><span>기기 번호</span><b id="pcdevno"></b></div>';
      bx.insertBefore(w, q("#secid", bx)); bx.appendChild(devLine()); }
    var n = D.getElementById("pcdevno"); if (n) n.textContent = devId().toUpperCase();
  }
  function pcWord(root) {   // 이 화면들의 '이 폰' → '이 PC'
    if (!root) return; var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) if (/폰/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/이 폰/g, "이 PC").replace(/다른 폰/g, "다른 기기").replace(/휴대폰에서/g, "PC에서").replace("본인 이름을 골라 주십시오", "본인 이름을 고릅니다");
  }
  var secAuto = 0;
  function authTick() {
    var g = $("gate"), nm = $("nmov"), sc = $("secov");
    var gOn = g && g.style.display !== "none" && g.style.display !== "", nOn = nm && nm.classList.contains("on"), sOn = sc && sc.classList.contains("on") && !sc.classList.contains("blk");
    if (g && g.style.display === "" && getComputedStyle(g).display !== "none") gOn = true;
    var on = gOn || nOn || sOn;
    H0.classList.toggle("pcauth", on);
    if (!on) return;
    armPlay();
    if (gOn) gateDeco();
    if (nOn) { nameDeco(); pcWord(nm); var tt = $("nmttl"); if (tt && /골라 주십시오/.test(tt.textContent)) tt.textContent = "본인 이름을 고릅니다"; }
    if (sOn) { secDeco(); pcWord(sc);
      if (Date.now() - secAuto > 20000) { secAuto = Date.now(); var re = $("secre"); if (re && secAuto > 0 && sc.dataset.pcw) re.click(); sc.dataset.pcw = "1"; } }   // 승인됐는지 20초마다 저절로 확인
  }
  setInterval(authTick, 250); authTick();

  /* ───────── 3) 자동 잠금 (1시간) · 이 PC 기억 ───────── */
  var LOCK_MS = 3600e3, last = Date.now();
  ["mousemove", "mousedown", "keydown", "wheel", "touchstart"].forEach(function (ev) { D.addEventListener(ev, function () { last = Date.now(); }, { passive: true, capture: true }); });
  try { sessionStorage.setItem(SP + "pcAlive", "1"); } catch (e) {}
  function appOn() { var a = $("app"); return a && a.style.display !== "none"; }
  function lockNow(msg) {
    var p = getPin(); if (/^u_/.test(p)) { try { rawCall(p, "upLogout", []).catch(function () {}); } catch (e0) {} }   // 이 PC 로그인 열쇠는 서버에서도 지움
    try { lockApp(msg || "개인 PIN을 넣습니다."); } catch (e) {} last = Date.now();
  }
  setInterval(function () {
    if (!appOn()) { last = Date.now(); return; }
    var left = LOCK_MS - (Date.now() - last);
    if (left <= 0) { lockNow("1시간 동안 사용하지 않아 잠겼습니다. 개인 PIN을 다시 넣습니다."); return; }
    var t = D.getElementById("pclk"); if (t) { var m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60; t.textContent = "자동 잠금 " + m + ":" + ("0" + s).slice(-2); }
  }, 1000);
  D.addEventListener("visibilitychange", function () { if (!D.hidden && appOn() && Date.now() - last > LOCK_MS) lockNow("1시간 동안 사용하지 않아 잠겼습니다. 개인 PIN을 다시 넣습니다."); });

  /* ───────── 4) 앱 틀: 왼쪽 메뉴 · 위 줄 ───────── */
  var NAV = [["오늘 작업", [[0, "금일"], [1, "명일"], [2, "업로드"]]], ["근태", [[3, "근무시간"], [4, "연차 현황"]]],
    ["장비", [[10, "대시보드"], [5, "장비통계"], [11, "배치도"], [12, "PJ 전환"], [6, "입출하 일정"], [7, "수입검사"], [9, "입고 불출"], [8, "부적합"], [13, "FT"], ["ven", "업체 현황"]]]];
  var NAME = {}; NAV.forEach(function (g) { g[1].forEach(function (x) { NAME[x[0]] = x[1]; }); });
  var rail = E("nav"); rail.id = "pcrail"; rail.setAttribute("aria-label", "메뉴");
  var br = E("div", "br"); br.innerHTML = '<div class="mk">1-B</div><div><b>제조1-B</b><small>제조1팀 B' + (IS_TEST ? " · 테스트" : "") + '</small></div>'; rail.appendChild(br);
  NAV.forEach(function (g) {
    rail.appendChild(E("div", "gp", g[0]));
    g[1].forEach(function (x) { var b = E("button", "nv"); b.type = "button"; b.dataset.k = String(x[0]); b.appendChild(E("span", null, x[1])); b.appendChild(E("em"));
      b.onclick = function () { pcGo(x[0]); }; rail.appendChild(b); });
  });
  rail.appendChild(E("div", "sp"));
  var me = E("div", "me"); me.innerHTML = '<b id="pcme"></b><span id="pcmesub"></span><div class="lk"><span id="pclk">자동 잠금 60:00</span><div class="bts"><button type="button" id="pcmenu">메뉴</button><button type="button" id="pclock">잠그기</button></div></div>';
  rail.appendChild(me);
  D.body.appendChild(rail);
  D.getElementById("pclock").onclick = function () { lockNow("잠갔습니다. 개인 PIN을 다시 넣습니다."); };
  D.getElementById("pcmenu").onclick = function () { var t = $("ttlbtn"); if (t) t.click(); };
  window.pcGo = function (k) {
    if (k === "ven") { try { openVendor(""); } catch (e) {} pcSync(); return; }
    setTab(k); window.scrollTo(0, 0);
  };
  // 위 줄: 검색 칸 (Ctrl K)
  var hb = q("header .hb");
  if (hb) { var sb = E("button"); sb.id = "pcsrch"; sb.type = "button";
    sb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>장비 · 담당자 · 업체 찾기</span><kbd>Ctrl K</kbd>';
    sb.onclick = function () { try { if (!SR.open) openSearch(); setTimeout(function () { var i = $("sq"); if (i) i.focus(); }, 30); } catch (e) {} };
    hb.insertBefore(sb, hb.firstChild); }
  D.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K") && appOn()) { e.preventDefault(); var b = $("pcsrch"); if (b) b.click(); } });
  function pcSync() {
    var vn = window.SR && SR.open && SR.ven != null, k = vn ? "ven" : String(window.cur);
    [].forEach.call(rail.querySelectorAll(".nv"), function (b) { b.classList.toggle("on", b.dataset.k === k && !(window.SR && SR.open && !vn)); });
    var t = $("ttlbtn"); if (t) { var sm = q("small", t); t.firstChild.nodeValue = (vn ? "업체 현황" : SR && SR.open ? "장비 검색" : (NAME[cur] || "제조1-B")); if (sm) t.appendChild(sm); }
    var nm = myName(); D.getElementById("pcme").textContent = nm || "이름 미선택";
    var lv = ""; try { lv = adminOn() ? "관리자 모드" : sget("editPin") ? "편집 권한" : "보기"; } catch (e) {}
    D.getElementById("pcmesub").textContent = lv + " · " + (keep() ? "이 PC 기억" : "창을 닫으면 로그아웃");
    // 숫자: 금일 · 명일 장비 수, 업로드 할 일
    try { [0, 1].forEach(function (i) { var d = store[i], n = d && d.stages ? d.stages.reduce(function (a, s) { return a + s.items.length; }, 0) : 0; setCnt(i, n ? String(n) : ""); }); } catch (e) {}
    try { var u = window.U && U.data && U.data.total; setCnt(2, u ? String(u) : "", true); } catch (e) {}
  }
  function setCnt(k, v, red) { var b = rail.querySelector('.nv[data-k="' + k + '"] em'); if (b) { b.textContent = v; b.className = red ? "r" : ""; } }
  window.pcSync = pcSync;
  var _st = window.setTab;
  window.setTab = setTab = function (n) { var r = _st.apply(this, arguments); try { pcLayout(n); pcSync(); } catch (e) { console.error(e); } return r; };
  ["openSearch", "closeSearch", "openVendor"].forEach(function (f) { var o = window[f]; if (typeof o === "function") window[f] = function () { var r = o.apply(this, arguments); try { pcSync(); } catch (e) {} return r; }; });
  function pcLayout(n) { $("main").classList.toggle("pcw", n < 2); $("hours").classList.toggle("pcw", n === 3); if (n === 3) hrsMount(); }

  /* ───────── 5) 금일 · 명일: 공정 띠 + 장비 표 + 오른쪽 상세 ───────── */
  var DY = { st: -1, sel: "", site: "" };
  var _render = window.render;
  window.render = render = function () {
    if (cur > 1) return _render.apply(this, arguments);
    try { return dayPc(); } catch (e) { console.error(e); return _render.apply(this, arguments); }
  };
  function shipI() { var S = (window.SR && SR.idx && SR.idx.stages) || [], k = -1; S.forEach(function (s, i) { if (s[0] === "ship") k = i; }); return k >= 0 ? k : S.length ? S.length - 1 : 10; }   // 출하 칸 (공정 추가에도 키로)
  function idxRow(n) { var I = window.SR && SR.idx; if (!I || !I.rows) return null; for (var i = 0; i < I.rows.length; i++) if (I.rows[i][0] === n) return I.rows[i]; return null; }
  function siteOf(x) { return /동탄/.test(x.loc || "") ? "동탄" : "성남"; }
  function dayPc() {
    var main = $("main"); main.innerHTML = ""; main.classList.add("pcw");
    var d = store[cur];
    if (!d) { main.appendChild(E("div", "pcempty", "불러오는 중입니다.")); return; }
    if (d.error) { main.appendChild(E("div", "warn", d.error)); return; }
    $("upd").textContent = updTxt(d, "dash");
    var wrap = E("div", "pcday");
    var pb = null; try { if (cur === 0) pb = prevBanner(); } catch (e) {}
    var lvL = E("div", "pcbn"), L = store.leave, ls = L ? (cur === 0 ? L.d0 : L.d1) : [];
    if (pb) lvL.appendChild(pb);
    if (ls && ls.length) { var lt = E("span"); lt.textContent = (cur === 0 ? "오늘 " : "내일 ") + ls.map(function (x) { return (x.k || "연차") + " " + x.n; }).join(" · "); lvL.appendChild(lt); }
    if (lvL.childNodes.length) wrap.appendChild(lvL);
    // 공정 띠
    var fl = E("div", "pcflow"), total = 0;
    d.stages.forEach(function (s, i) { var n = s.items.length; total += n; var nu = s.items.filter(function (x) { return x.u; }).length;
      var b = E("button", "st" + (DY.st === i ? " on" : "") + (n ? "" : " z")); b.type = "button";
      b.appendChild(E("span", null, s.label)); var bb = E("b", null, String(n)); bb.appendChild(E("small", null, "대")); b.appendChild(bb); b.appendChild(E("i", null, nu ? "긴급 " + nu : ""));
      b.onclick = function () { DY.st = DY.st === i ? -1 : i; dayPc(); }; fl.appendChild(b); });
    wrap.appendChild(fl);
    // 표
    var sp = E("div", "pcsplit"), pane = E("div", "pcpane"), ph = E("div", "pcph");
    ph.appendChild(E("h2", null, DY.st >= 0 ? d.stages[DY.st].label : "공정별 장비"));
    ph.appendChild(E("span", "c", (cur === 0 ? "오늘" : "내일") + " " + (d.label || "") + " · 진행 장비 " + total + "대"));
    ph.appendChild(E("span", "sp"));
    var ch = E("div", "pcchips");
    [["", "전체"], ["동탄", "동탄"], ["성남", "성남"], ["u", "긴급만"]].forEach(function (x) { var c = E("button", "pcchip" + (DY.site === x[0] ? " on" : ""), x[1]); c.type = "button"; c.onclick = function () { DY.site = x[0]; dayPc(); }; ch.appendChild(c); });
    ph.appendChild(ch); pane.appendChild(ph);
    var tb = E("table", "pctb"), th = E("thead"), hr = E("tr");
    ["PROJECT NO.", "TYPE", "자리", "담당 · 업체", "출하", "남은 날"].forEach(function (t) { hr.appendChild(E("th", null, t)); });
    th.appendChild(hr); tb.appendChild(th); var bd = E("tbody"), first = "", rows = 0;
    d.stages.forEach(function (s, i) {
      if (DY.st >= 0 && DY.st !== i) return;
      var its = s.items.filter(function (x) { return (!DY.site || (DY.site === "u" ? x.u : siteOf(x) === DY.site)); });
      if (!its.length) return;
      var g = E("tr", "g"), gd = E("td"); gd.colSpan = 6; gd.appendChild(E("b", null, s.label)); gd.appendChild(D.createTextNode(its.length + "대")); g.appendChild(gd); bd.appendChild(g);
      its.forEach(function (x) {
        rows++; if (!first) first = x.n;
        var r = E("tr", "r" + (DY.sel === x.n ? " sel" : "")), ir = idxRow(x.n), sh = ir && ir[5] ? ir[5][shipI()] : "";
        var c1 = E("td"); c1.appendChild(E("span", "pn" + (x.u ? " u" : ""), x.n)); if (x.u) { c1.appendChild(D.createTextNode(" ")); c1.appendChild(E("span", "pcpr", "긴급")); } r.appendChild(c1);
        r.appendChild(E("td", "ty", x.t || "-"));
        r.appendChild(E("td", null, String(x.loc || "-").replace(/[()]/g, "").replace(/^(\S+)\s/, "$1 ")));
        var who = x.v || x.owner || ""; r.appendChild(who ? E("td", null, who) : E("td", "un", "▲미지정"));
        r.appendChild(E("td", "pcn", sh ? md(sh) : "-"));
        var tdd = E("td"); if (sh) { var dd = dday(sh); tdd.appendChild(E("span", "pcdd " + (dd < 0 ? "m" : dd <= 1 ? "r" : dd <= 3 ? "o" : "b"), dd === 0 ? "D-DAY" : dd < 0 ? "출하됨" : "D-" + dd)); } else tdd.appendChild(E("span", "mut", "-")); r.appendChild(tdd);
        r.onclick = function () { DY.sel = x.n; dayPc(); };
        r.ondblclick = function () { try { openEquip(x.n); } catch (e) {} };
        bd.appendChild(r);
      });
    });
    if (!rows) { var er = E("tr"), et = E("td", "pcempty", "조건에 맞는 장비가 없습니다."); et.colSpan = 6; er.appendChild(et); bd.appendChild(er); }
    tb.appendChild(bd); pane.appendChild(tb); sp.appendChild(pane);
    if (!DY.sel || !d.stages.some(function (s) { return s.items.some(function (x) { return x.n === DY.sel; }); })) DY.sel = first;
    sp.appendChild(dayDet(d)); wrap.appendChild(sp);
    main.appendChild(wrap);
    if (!(window.SR && SR.idx) && !dayPc.ask) { dayPc.ask = 1; try { loadEquipIndex(false).then(function () { if (cur < 2) dayPc(); }); } catch (e) {} }
    try { pcSync(); } catch (e) {}
  }
  function dayDet(d) {
    var p = E("div", "pcpane pcdet"), x = null, sg = -1;
    d.stages.forEach(function (s, i) { s.items.forEach(function (y) { if (y.n === DY.sel) { x = y; sg = i; } }); });
    if (!x) { p.appendChild(E("div", "pcempty", "장비를 고르면 여기에 일정이 보입니다.")); return p; }
    var ir = idxRow(x.n), dts = ir && ir[5] ? ir[5] : [], STG = (window.SR && SR.idx && SR.idx.stages) || [];
    var h = E("div", "pcdh"), k = E("div", "k"); if (x.u) k.appendChild(E("span", "pctag r", "긴급")); if (x.loc) k.appendChild(E("span", "pctag", String(x.loc).replace(/[()]/g, "")));
    if (k.childNodes.length) h.appendChild(k);
    h.appendChild(E("h3", null, x.n)); h.appendChild(E("p", null, (x.t || "") + (ir && ir[2] ? " · 대체 프로젝트 " + ir[2] : ""))); p.appendChild(h);
    var kv = E("div", "pckv");
    [["담당 · 업체", x.v || x.owner || "▲미지정"], ["지금 공정", d.stages[sg].label], ["출하", dts[shipI()] ? md(dts[shipI()]) : "-"]].forEach(function (a) { var c = E("div"); c.appendChild(E("span", null, a[0])); c.appendChild(E("b", null, a[1])); kv.appendChild(c); });
    p.appendChild(kv);
    var tl = E("div", "pctl"); tl.appendChild(E("h4", null, "공정 일정"));
    var lab = STG.length ? STG.map(function (s) { return s[1]; }) : d.stages.map(function (s) { return s.label; });
    var ref = cur === 0 ? todayY() : ymdOf(new Date(Date.now() + 864e5));
    lab.forEach(function (l, i) { var dt = dts[i] || "", st = i === sg ? "c" : dt && dt < ref ? "d" : "";
      var r = E("div", "pctr " + st); r.appendChild(E("i")); r.appendChild(E("span", null, l)); r.appendChild(E("em", null, dt ? md(dt) + (i === sg ? (cur === 0 ? " 오늘" : " 내일") : "") : "-")); tl.appendChild(r); });
    if (!dts.length) tl.appendChild(E("div", "pcempty", (window.SR && SR.loading) ? "일정 불러오는 중입니다." : "일정 정보가 없습니다."));
    p.appendChild(tl);
    var da = E("div", "pcda"), ac = E("div", "pcact"), b1 = E("button", "pcbtn", "장비 상세"), b2 = E("button", "pcbtn pri", "입고 불출 보기");
    b1.type = b2.type = "button";
    b1.onclick = function () { try { openEquip(x.n); } catch (e) {} };
    b2.onclick = function () { try { setTab(9); if (window.MT) { MT.prj = String(x.n).split(" ")[0]; renderMat(); } } catch (e) {} };
    ac.appendChild(b1); ac.appendChild(b2); da.appendChild(ac); p.appendChild(da);
    return p;
  }

  /* ───────── 6) 근무시간: 팀 한 장 표 (칸을 누르고 숫자 → Enter) ───────── */
  var HG = { sel: null, sig: "", msg: "" };
  function hrsMount() {
    var hs = $("hours"); if (!hs) return;
    var box = D.getElementById("pchg");
    if (!box) { box = E("div", "pcpane"); box.id = "pchg"; hs.insertBefore(box, hs.firstChild); }
    hrsArrange(); hrsDraw();
  }
  function hrsArrange() {   // 왼쪽: 미입력 · 팀 현황 · 주 52시간 / 오른쪽: 내 근무시간 요약 + 입력 칸 (휴대폰과 같은 입력)
    var hs = $("hours"), L = D.getElementById("pcL"), R = D.getElementById("pcR"), box = D.getElementById("pchg");
    if (!L) { L = E("div"); L.id = "pcL"; R = E("div"); R.id = "pcR"; hs.appendChild(L); hs.appendChild(R); }
    if (box && hs.firstChild !== box && box.parentNode === hs) hs.insertBefore(box, hs.firstChild);
    var hero = $("hhero"); if (hero && hero.parentNode !== R) R.insertBefore(hero, R.firstChild);
    [].slice.call(hs.children).forEach(function (c) {
      if (c === box || c === L || c === R) return;
      if (c.classList.contains("form") || (c.classList.contains("hsec") && c.id !== "hsecTeam")) R.appendChild(c); else L.appendChild(c);
    });
  }
  function isLv(v) { return /연차|반차|공가|대휴|휴가|병가|경조/.test(String(v || "")); }
  function hrsDraw() {
    var box = D.getElementById("pchg"); if (!box) return;
    var m = window.H && H.meta, g = m && m.grid;
    if (!g || !g.rows) { box.innerHTML = ""; box.appendChild(E("div", "pcempty", window.hoursLock && viewOnly() ? "보기 전용에서는 근무시간을 볼 수 없습니다." : "근무시간을 불러오는 중입니다.")); return; }
    var sig = JSON.stringify(g.rows).length + ":" + (HG.sel ? HG.sel.join() : "") + HG.msg; if (sig === HG.sig && box.childNodes.length) return; HG.sig = sig;
    var today = m.today || todayY(), y = +today.slice(0, 4), mon = g.m || +today.slice(5, 7); if (mon > +today.slice(5, 7) + 1) y--;
    var nd = new Date(y, mon, 0).getDate(), pre = y + "-" + ("0" + mon).slice(-2) + "-", names = (m.names || Object.keys(g.rows)).filter(function (n) { return g.rows[n]; });
    var me = myName(), lead = "";
    try { lead = (m.lead || ""); } catch (e) {}
    box.innerHTML = "";
    var ph = E("div", "pcph"); ph.appendChild(E("h2", null, mon + "월 근무시간")); ph.appendChild(E("span", "c", names.length + "명 · 주는 일요일부터 토요일까지 · 칸을 누르면 바로 입력합니다")); box.appendChild(ph);
    var cols = []; for (var d = 1; d <= nd; d++) { var w = new Date(y, mon - 1, d).getDay(); cols.push({ d: d, w: w }); if (w === 6 || d === nd) cols.push({ ws: 1, end: d }); }
    var tw = E("div", "pchw"), t = E("table", "pchg"), th = E("thead"), hr = E("tr"); hr.appendChild(E("th", "nm", "이름"));
    cols.forEach(function (c) { if (c.ws) { var x = E("th", "ws"); x.innerHTML = "주<br>합계"; hr.appendChild(x); return; } var k = pre + ("0" + c.d).slice(-2), x2 = E("th", (c.w === 0 ? "su" : c.w === 6 ? "sa" : "") + (k === today ? " td" : "")); x2.appendChild(E("b", null, String(c.d))); x2.appendChild(D.createTextNode(WDK[c.w])); hr.appendChild(x2); });
    hr.appendChild(E("th", "tot", "합계")); th.appendChild(hr); t.appendChild(th);
    var tb = E("tbody");
    names.forEach(function (n) {
      var row = g.rows[n], v = row.v || [], tr = E("tr", n === me ? "mine" : ""), ws = 0, tot = 0, wd = 0;
      var nc = E("td", "nm", n); nc.title = "이 사람 입력 칸 열기"; nc.onclick = function () { pick(n, today); }; tr.appendChild(nc);
      cols.forEach(function (c) {
        if (c.ws) { var endK = pre + ("0" + c.end).slice(-2), done = endK < today, cl = !done ? "p" : ws > WEEK_LIM() ? "bad" : ws >= 40 ? "ok" : ""; var wc = E("td", "ws pcn " + cl, wd ? fmtN(ws) : "-"); tr.appendChild(wc); ws = 0; wd = 0; return; }
        var k = pre + ("0" + c.d).slice(-2), raw = String(v[c.d - 1] == null ? "" : v[c.d - 1]).trim(), we = c.w === 0 || c.w === 6;
        if (/^(토|일|토요일|일요일)$/.test(raw)) raw = "";
        var num = /^\d+(\.\d+)?$/.test(raw) ? +raw : 0; ws += num; tot += num; if (raw) wd++;
        var off = false; try { off = !!hOffDay(k); } catch (e) { off = we; }
        var gap = !raw && !off && !we && k < today;
        var td = E("td", "c" + (we ? " we" : "") + (k === today ? " tdc" : "") + (num >= 10 ? " h" : "") + (isLv(raw) ? " lv" : "") + (gap ? " gap" : ""));
        if (HG.sel && HG.sel[0] === n && HG.sel[1] === k) td.className += " sel";
        if (isLv(raw)) td.appendChild(E("span", null, raw.replace(/오전|오후/, "").replace("반반차", "반반").slice(0, 3)));
        else if (gap) td.appendChild(E("span"));
        else td.textContent = raw;
        td.title = n + " · " + md(k) + " (" + WDK[c.w] + ")" + (raw ? " · " + raw : " · 비어 있음");
        td.onclick = function () { edit(td, n, k, raw); };
        tr.appendChild(td);
      });
      tr.appendChild(E("td", "tot", fmtN(tot))); tb.appendChild(tr);
    });
    t.appendChild(tb); tw.appendChild(t); box.appendChild(tw);
    var eb = E("div", "pcedb"); eb.id = "pchgbar";
    var a = E("span"); if (HG.sel) { a.appendChild(E("b", null, HG.sel[0])); a.appendChild(D.createTextNode(" · " + md(HG.sel[1]) + " (" + WDK[new Date(+HG.sel[1].slice(0, 4), +HG.sel[1].slice(5, 7) - 1, +HG.sel[1].slice(8, 10)).getDay()] + ")")); } else a.textContent = "칸을 누르면 그 사람 · 그 날짜로 입력합니다";
    eb.appendChild(a);
    var kb = E("span"); kb.innerHTML = "숫자 입력 후 <kbd>Enter</kbd> 저장 · <kbd>Tab</kbd> 다음 날 · <kbd>Esc</kbd> 취소 · 연차 · 반차는 오른쪽 입력 칸에서"; eb.appendChild(kb);
    eb.appendChild(E("span", "sp")); if (HG.msg) eb.appendChild(E("span", /실패|못|없|만/.test(HG.msg) ? "er" : "ok", HG.msg));
    box.appendChild(eb);
  }
  function WEEK_LIM() { return 52; }
  function fmtN(x) { return String(Math.round(x * 10) / 10); }
  function pick(n, k) {   // 오른쪽 입력 칸(휴대폰과 같은 입력 · 확인 절차)에 사람 · 날짜를 넣음
    HG.sel = [n, k];
    var hn = $("hname"), hd = $("hdate");
    if (hn && hn.value !== n) { hn.value = n; hn.dispatchEvent(new Event("change", { bubbles: true })); }
    if (hd && hd.value !== k) { hd.value = k; hd.dispatchEvent(new Event("change", { bubbles: true })); hd.dispatchEvent(new Event("input", { bubbles: true })); }
  }
  function edit(td, n, k, raw, pre) {
    pick(n, k); if (pre == null) HG.msg = ""; HG.sig = ""; hrsDraw();
    var cell = null; [].forEach.call(D.querySelectorAll("#pchg td.sel"), function (x) { cell = x; }); if (!cell) return;
    if (isLv(raw)) { var v0 = $("hval"); if (v0) v0.focus(); return; }   // 연차류는 오른쪽 칸에서 (사유 · 기간 입력이 있어서)
    cell.className = "c ed"; cell.textContent = "";
    var ip = E("input"); ip.value = pre != null ? pre : raw; ip.inputMode = "decimal"; ip.setAttribute("aria-label", n + " " + md(k) + " 근무시간"); cell.appendChild(ip); ip.focus(); ip.select();
    var gone = false;
    function next(dir) { var d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + dir), k2 = ymdOf(d); if (+k2.slice(5, 7) !== +k.slice(5, 7)) return; var g = H.meta.grid.rows[n], r2 = String((g.v || [])[d.getDate() - 1] || ""); HG.sig = ""; setTimeout(function () { var tds = D.querySelectorAll("#pchg tbody tr"); }, 0); pick(n, k2); hrsDraw(); var c2 = null; [].forEach.call(D.querySelectorAll("#pchg td.sel"), function (x) { c2 = x; }); if (c2) edit(c2, n, k2, /^(토|일)$/.test(r2) ? "" : r2); }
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
    setTimeout(function () {   // 입력 칸이 그 사람 · 날짜 값을 읽은 뒤 저장 (휴대폰과 같은 확인 절차 · 권한 검사)
      try { doSave(v); } catch (e) { HG.msg = "저장하지 못했습니다"; }
      var t0 = Date.now(), iv = setInterval(function () {
        if (H.busy && Date.now() - t0 < 15000) return; clearInterval(iv);
        var rs = $("hres"), tx = rs ? rs.textContent.replace(/\s+/g, " ").trim() : "";
        if (/덮어쓰려면|한 번 더/.test(tx)) {   // 이미 값이 있으면 한 번 더 확인 (휴대폰과 같음)
          HG.msg = "이미 " + (cellNow(n, k) ? cellNow(n, k) + " " : "") + "값이 들어 있습니다. Enter를 한 번 더 누르면 덮어씁니다"; HG.sig = ""; hrsDraw();
          var c = null; [].forEach.call(D.querySelectorAll("#pchg td.sel"), function (x) { c = x; }); if (c) edit(c, n, k, cellNow(n, k), v);
          return; }
        var ok = cellNow(n, k) === v || /저장|완료|입력했습니다/.test(tx);
        HG.msg = ok ? md(k) + " " + n + " " + v + (/^\d/.test(v) ? "시간" : "") + " 저장했습니다" : (tx ? tx.slice(0, 70) : "저장하지 못했습니다. 오른쪽 입력 칸을 확인합니다");
        HG.sig = ""; hrsDraw(); if (ok && after) after();
      }, 120);
    }, 160);
  }
  setInterval(function () { if (window.cur === 3 && appOn()) { try { hrsArrange(); } catch (e) {} var a = D.activeElement; if (a && a.closest && a.closest("#pchg")) return; hrsDraw(); } }, 1200);   // 저장 · 새로 받기가 끝나면 표를 다시 그림

  /* 처음 한 번 */
  function first() { try { pcLayout(window.cur || 0); pcSync(); if ((window.cur || 0) < 2 && store[window.cur || 0]) render(); } catch (e) { console.error(e); } }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", first); else first();
  setInterval(function () { if (appOn()) pcSync(); }, 5000);
})();
