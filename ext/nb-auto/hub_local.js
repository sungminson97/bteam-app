// 예비본: GitHub의 최신 hub.js를 못 받을 때만 실행됨
window.__nbLocalHub = function () {
// 제조1-B 전자결재 · ERP 자동 입력 — 실제로 일하는 코드 (확장 프로그램은 다리 역할만 하고, 매번 이 코드를 GitHub에서 최신으로 받아 씀)
// → 기능을 고치거나 새로 넣을 때 이 파일만 바꾸면 모든 PC에 바로 반영됨 (확장 다시 설치 필요 없음)
// 확장과 주고받는 말: {nb:"get"|"set"|"del", key, value, id} / 답: {nb:"got", id, value}
// 즐겨찾기 버튼(확장 없이)으로 부를 때도 같은 파일: 버튼을 누르면 window.__nbManual = 1 로 이 파일을 불러옴 · 두 번째부터는 NB.run(true)
if (window.__nbHub) { if (window.__nbManual && window.NB && window.NB.run) window.NB.run(true); } else { window.__nbHub = 1; (function () {
  var NB = window.NB = { ver: "2026-12-02-3" }, seq = 0, wait = {}, APP = "https://sungminson97.github.io";
  function nbOrigin(o) { return o === APP || /^https:\/\/(uc|erp)\.ninebell\.co\.kr$/.test(o); }
  window.addEventListener("message", function (e) { if (e.source !== window || !e.data || e.data.nb !== "got") return; var cb = wait[e.data.id]; if (cb) { delete wait[e.data.id]; cb(e.data.value); } });
  NB.get = function (key) { return new Promise(function (r) { var id = ++seq; wait[id] = r; window.postMessage({ nb: "get", id: id, key: key }, location.origin); setTimeout(function () { if (wait[id]) { delete wait[id]; r(undefined); } }, 3000); }); };
  NB.set = function (key, value) { window.postMessage({ nb: "set", key: key, value: value }, location.origin); };
  NB.del = function (key) { window.postMessage({ nb: "del", key: key }, location.origin); };
  function ed() { var f = document.querySelector("iframe[id^='editorView']") || document.querySelector("iframe"); return f && f.contentWindow; }
  function titleInput() {
    var a = [].slice.call(document.querySelectorAll("input[maxlength='200']"));
    for (var i = 0; i < a.length; i++) { var tr = a[i].closest("tr"), c = tr && tr.querySelector("th,td"); if (c && /제\s*목/.test(c.innerText)) return a[i]; }
    return a[0] || null;
  }
  function setVal(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, v);
    ["input", "change", "blur"].forEach(function (t) { inp.dispatchEvent(new Event(t, { bubbles: true })); });
  }
  function banner(msg, bad) {
    var b = document.getElementById("nbAutoBar"); if (!b) { b = document.createElement("div"); b.id = "nbAutoBar"; document.body.appendChild(b); }
    b.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483647;padding:12px 20px;border-radius:12px;font:600 14px/1.4 'Malgun Gothic',sans-serif;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.3);background:" + (bad ? "#c2410c" : "#15803d");
    b.textContent = msg; clearTimeout(b._t); b._t = setTimeout(function () { b.remove(); }, 9000);
  }
  function liData(li) {   // 수신및참조 자동완성 목록 한 줄의 부서 · 사람 정보 (그룹웨어 화면 내부 값)
    var k = Object.keys(li).find(function (x) { return x.indexOf("__reactInternalInstance") === 0 || x.indexOf("__reactFiber") === 0; }); if (!k) return null;
    var n = li[k], i = 0; while (n && i < 8) { var p = n.memoizedProps; if (p && p.value && p.value.data) return p.value; n = n.return; i++; } return null;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function chips() { return [].slice.call(document.querySelectorAll("[class*='OBTAutoCompleteChips_item']")).map(function (e) { return e.innerText.trim(); }); }
  function refInput() { return document.querySelector("[class*='OBTAutoCompleteChips_inputWrapper'] input"); }
  async function addRef(r) {   // r = { q: 검색어, id: 부서 id 또는 사람 이름, label: 칩 글자 }
    if (chips().some(function (c) { return c.indexOf(r.label) >= 0; })) return true;
    var inp = refInput(); if (!inp) return false;
    inp.focus(); var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, r.q); inp.dispatchEvent(new Event("input", { bubbles: true }));
    for (var t = 0; t < 20; t++) {
      await sleep(200);
      var lis = [].slice.call(document.querySelectorAll("li")).filter(function (e) { return e.offsetParent && liData(e); });
      var hit = lis.find(function (e) { var v = liData(e).data || {}; return v.dept_id === r.id || (v.org_div === "u" && v.user_nm === r.id) || (r.user && v.user_nm === r.id); });
      if (hit) { ["mousedown", "mouseup", "click"].forEach(function (ev) { hit.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window })); }); await sleep(400); return true; }
    }
    set.call(inp, ""); inp.dispatchEvent(new Event("input", { bubbles: true })); return false;
  }
  function skipTemp() {   // '작성 중이던 임시 저장 본문이 있습니다' → 취소 (앱에서 만든 내용으로 채움)
    var box = [].slice.call(document.querySelectorAll("[class*='OBTConfirm']")).find(function (e) { return /임시 저장/.test(e.innerText || ""); });
    if (!box) return false;
    var b = [].slice.call(box.querySelectorAll("button")).find(function (x) { return (x.innerText || "").trim() === "취소"; });
    if (b) { b.click(); return true; } return false;
  }
  function fill(d) {
    var t0 = Date.now();
    (function wait() {
      skipTemp();
      var w = ed(), ti = titleInput(), ok = false;
      try { ok = !!(w && w.fnSetEditorHTMLCode && w.fnGetEditorHTMLCode && ti && w.fnGetEditorHTMLCode(false, 0).length > 500); } catch (e) {}
      if (!ok) { if (Date.now() - t0 < 30000) return setTimeout(wait, 400); NB._fail && NB._fail(); banner("양식을 다 불러오지 못해 자동 입력을 못 했습니다. 새로고침하면 다시 채웁니다.", true); return; }
      setTimeout(function () {   // 양식 기본 내용이 다 들어온 다음에 덮어씀
        try {
          setVal(ti, d.title);
          w.fnSetEditorHTMLCode(d.html, false, 0);
          setTimeout(async function () {   // 양식이 늦게 기본 내용을 다시 넣었으면 한 번 더 → 수신및참조
            skipTemp();
            try { if (w.fnGetEditorHTMLCode(false, 0).indexOf("연장 근무 사유: ") < 0 && d.html.indexOf("연장 근무 사유") >= 0) w.fnSetEditorHTMLCode(d.html, false, 0); if (ti.value !== d.title) setVal(ti, d.title); } catch (e2) {}
            var miss = [];
            for (var i = 0; i < (d.refs || []).length; i++) { var ok2 = false; try { ok2 = await addRef(d.refs[i]); } catch (e3) {} if (!ok2) miss.push(d.refs[i].label); }
            try { ti.focus(); ti.blur(); } catch (e4) {}
            NB._done && NB._done();
            banner(miss.length ? "제목과 본문을 채웠습니다. 수신및참조 " + miss.join(" · ") + "은(는) 직접 넣어야 합니다." : "제조1-B에서 제목 · 본문 · 수신및참조를 자동으로 채웠습니다. 결재선과 내용을 확인한 뒤 상신합니다.", miss.length > 0);
          }, 1500);
        } catch (e) { NB._fail && NB._fail(); banner("자동 입력 중 문제가 생겼습니다. 앱의 본문 복사로 붙여 넣습니다.", true); }
      }, 700);
    })();
  }

  // ── 1) 연장근로 등: 앱에서 넘긴 신청서를 양식에 채움 · 로그인 뒤엔 그 양식으로 이동 ──
  // 신청서 받는 길 (먼저 오는 것): ① 이 탭을 연 제조1-B 앱 창에 직접 물어봄 ② 탭 이름에 실어 온 것 ③ 확장 저장소 ④ (버튼으로 불렀는데 다 없으면) 붙여 넣기 칸
  var busy = false;
  function formId() { var m = String(location.hash).match(/formId=(\d+)/); return m ? m[1] : ""; }
  function isNewDoc() { return /callComp=UBAP001/.test(location.hash) && !/docID=/.test(location.hash); }
  function loggedIn() { var t = document.body ? document.body.innerText : ""; return t.length > 0 && !/LOG IN/.test(t); }
  function fresh(p) { return p && p.title && (p.kind === "leave" || (p.formId && p.html)) && (!p.at || Date.now() - p.at < 30 * 60000) ? p : null; }
  function fromOpener() {
    return new Promise(function (r) {
      var o = null; try { o = window.opener; } catch (e) {} if (!o) return r(null);
      var fin = false; function h(e) { if (!nbOrigin(e.origin) || !e.data || e.data.nb !== "pay") return; fin = true; window.removeEventListener("message", h); r(fresh(e.data.payload)); }
      window.addEventListener("message", h); try { o.postMessage({ nb: "want" }, "*"); } catch (e2) { return r(null); }   // 묻기만 함 (답은 앱 · ERP 창에서만 받음)
      setTimeout(function () { if (!fin) { window.removeEventListener("message", h); r(null); } }, 1500);
    });
  }
  function fromName() { try { var n = String(window.name || ""); if (n.indexOf("NBP1") === 0) return fresh(JSON.parse(n.slice(4))); } catch (e) {} return null; }
  function fromExt() { return NB.get("nbPending").then(function (p) { if (p && Date.now() - p.at > 15 * 60000) { NB.del("nbPending"); return null; } return fresh(p); }); }
  function payload(manual) {   // 셋 중 먼저 찾은 것 · 확장이 없으면 확장 쪽은 기다리지 않음
    var nm = fromName(); if (nm) return Promise.resolve(nm);
    var list = [fromOpener()]; if (!manual || window.__nbLoader) list.push(fromExt());
    return new Promise(function (r) { var left = list.length; list.forEach(function (pr) { pr.then(function (p) { if (p) { r(p); r = function () {}; } if (--left === 0) r(null); }, function () { if (--left === 0) r(null); }); }); });
  }
  function used() { NB.del("nbPending"); try { if (String(window.name).indexOf("NBP1") === 0) window.name = ""; } catch (e) {} try { window.opener && window.opener.postMessage({ nb: "used" }, "*"); } catch (e2) {} }
  function pasteBox() {   // 앱 창을 못 찾았을 때: 앱에서 '전자결재에 자동 입력'을 누르면 신청서가 복사되어 있음 → 여기에 붙여 넣기
    var old = document.getElementById("nbPaste"); if (old) old.remove();
    var b = document.createElement("div"); b.id = "nbPaste";
    b.style.cssText = "position:fixed;right:24px;bottom:24px;z-index:2147483647;width:340px;padding:18px 18px 14px;border-radius:14px;background:#fff;color:#1f2937;box-shadow:0 18px 48px rgba(0,0,0,.28);font:14px/1.5 'Malgun Gothic',sans-serif";
    b.innerHTML = "<b style='display:block;font-size:15px;margin-bottom:6px'>제조1-B 자동 입력</b><div style='color:#4b5563;margin-bottom:10px'>앱에서 신청서를 찾지 못했습니다. 앱에서 전자결재에 자동 입력을 누른 뒤 아래 칸을 누르고 Ctrl+V를 누릅니다.</div><textarea style='width:100%;height:64px;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px;font:13px Malgun Gothic,sans-serif;resize:none' placeholder='여기에 Ctrl+V'></textarea><div style='text-align:right;margin-top:8px'><button type='button' style='border:0;background:#e5e7eb;border-radius:8px;padding:6px 14px;font:600 13px Malgun Gothic,sans-serif;cursor:pointer'>닫기</button></div>";
    document.body.appendChild(b); var ta = b.querySelector("textarea"); ta.focus();
    b.querySelector("button").onclick = function () { b.remove(); };
    ta.addEventListener("paste", function (e) {
      var t = (e.clipboardData && e.clipboardData.getData("text")) || ""; e.preventDefault();
      var i = t.indexOf("NBP1"), p = null; try { if (i >= 0) p = fresh(JSON.parse(t.slice(i + 4))); } catch (e2) {}
      if (!p) { ta.value = ""; ta.placeholder = "제조1-B 신청서가 아닙니다. 앱에서 다시 누른 뒤 붙여 넣습니다."; return; }
      b.remove(); go(p, true);
    });
  }
  var waitLogin = 0;
  function go(p, manual) {
    var host = location.hostname;
    if (p.kind === "leave") { leaveGo(p, manual); return; }
    if (host.indexOf("uc.") === 0 && formId() === String(p.formId) && isNewDoc()) {
      if (busy) return; busy = true; NB._done = used; NB._fail = function () { busy = false; };
      if (manual) banner("양식에 신청서를 채우는 중입니다.");
      fill(p); return;
    }
    if (!p.url) return;
    if (host.indexOf("uc.") === 0 && loggedIn() && !/#\/popup/.test(location.hash)) { location.href = p.url; return; }
    if (host.indexOf("uc.") === 0 && /#\/popup/.test(location.hash) && manual) { location.href = p.url; return; }   // 다른 양식에서 눌렀으면 연장근로 양식으로
    if (manual && !loggedIn()) banner("로그인하면 연장근로 양식으로 이동해 채웁니다. 양식이 열린 뒤에도 비어 있으면 즐겨찾기를 한 번 더 누릅니다.");
    if (waitLogin) return;
    var n = 0; waitLogin = 1;
    (function chk() {
      var ok = loggedIn() && (host.indexOf("uc.") === 0 || /전자결재/.test(document.body ? document.body.innerText : ""));
      if (ok) { waitLogin = 0; location.href = p.url; return; } if (++n < 600) setTimeout(chk, 1000); else waitLogin = 0;
    })();
  }
  async function pending(manual) {
    if (busy) { if (manual) banner("이미 채우는 중입니다."); return; }
    var p = await payload(manual);
    if (p) return go(p, manual);
    if (manual) pasteBox();
  }
  NB.run = function (manual) { pending(!!manual); };
  window.addEventListener("hashchange", function () { busy = false; setTimeout(function () { pending(false); }, 300); });
  pending(!!window.__nbManual);

  // ── 2) 에이전트 · 연차 신청: 앱 → ERP 근태신청(휴가신청서 입력 · 일수산정) → [사람: 결재상신] → 결재 양식(제목 · 결재선 · 수신참조) → [사람: 상신] ──
  //   단계 진행은 오른쪽 위 패널로 보이고, 앱 창에도 실시간으로 알림 (ERP 창이 결재 양식 창의 소식을 앱으로 넘겨 줌)
  var LV_STEPS = [["접속", "근태신청 화면 확인"], ["신청서 열기", "휴가신청서 신청"], ["입력", "휴가 종류 · 기간 · 사유"], ["일수 확인", "일수산정 · 잔여 연차"], ["결재 양식", "제목 · 결재선 · 수신참조"], ["확인 · 상신", "직접 확인한 뒤 상신"]];
  var LVP = null;
  function toApp(m) { try { window.opener && window.opener.postMessage(m, "*"); } catch (e) {} }
  function prog(p, i, st, note) {   // st: run · done · wait(개입) · bad
    if (LVP) LVP.st[i] = st; if (note != null && LVP) LVP.note = note;
    if (LVP) for (var k = 0; k < i; k++) if (LVP.st[k] !== "done") LVP.st[k] = "done";
    panel(p); toApp({ nb: "prog", id: p.id, step: i, st: st, note: note || "" });
  }
  function panel(p, show) {
    if (!LVP) LVP = { st: LV_STEPS.map(function () { return ""; }), note: "" };
    var b = document.getElementById("nbAgent");
    if (!b) {
      b = document.createElement("div"); b.id = "nbAgent";
      b.style.cssText = "position:fixed;right:20px;top:20px;z-index:2147483647;width:300px;background:#fff;color:#111827;border:1px solid #e5e7eb;border-radius:14px;box-shadow:0 18px 44px rgba(15,23,42,.22);font:13px/1.45 'Malgun Gothic',sans-serif;overflow:hidden";
      document.body.appendChild(b);
    }
    var done = LVP.st.filter(function (x) { return x === "done"; }).length, pct = Math.round(done / LV_STEPS.length * 100);
    var h = "<div style='padding:14px 16px 10px;border-bottom:1px solid #f1f5f9'><div style='display:flex;align-items:center;gap:8px'><b style='font-size:14px'>에이전트 · 연차 신청</b><span style='margin-left:auto;font-size:12px;color:#64748b'>" + done + "/" + LV_STEPS.length + "</span><button type='button' id='nbAgentX' style='border:0;background:none;color:#94a3b8;font:600 12px Malgun Gothic,sans-serif;cursor:pointer;padding:2px 4px'>접기</button></div>"
      + "<div style='margin-top:8px;height:4px;border-radius:4px;background:#f1f5f9;overflow:hidden'><i style='display:block;height:100%;width:" + pct + "%;background:#16a34a;transition:width .3s'></i></div>"
      + "<div style='margin-top:6px;font-size:12px;color:#475569'>" + esc(p.title || "") + "</div></div><ol id='nbAgentL' style='list-style:none;margin:0;padding:8px 10px 10px'>";
    LV_STEPS.forEach(function (s, i) {
      var st = LVP.st[i], c = st === "done" ? "#16a34a" : st === "run" ? "#2563eb" : st === "wait" ? "#d97706" : st === "bad" ? "#dc2626" : "#cbd5e1";
      var tag = st === "done" ? "완료" : st === "run" ? "진행 중" : st === "wait" ? "확인 필요" : st === "bad" ? "멈춤" : "대기";
      h += "<li style='display:flex;gap:10px;align-items:flex-start;padding:7px 6px;border-radius:8px;" + (st === "wait" || st === "bad" ? "background:" + (st === "bad" ? "#fef2f2" : "#fffbeb") : "") + "'><span style='flex:none;width:20px;height:20px;border-radius:50%;border:2px solid " + c + ";background:" + (st === "done" ? c : "#fff") + ";color:" + (st === "done" ? "#fff" : c) + ";font:700 11px/16px Malgun Gothic,sans-serif;text-align:center;box-sizing:border-box'>" + (i + 1) + "</span><span style='flex:1;min-width:0'><b style='font-size:13px;color:" + (st ? "#111827" : "#94a3b8") + "'>" + s[0] + "</b><span style='display:block;font-size:11.5px;color:#64748b'>" + s[1] + "</span></span><span style='flex:none;font-size:11px;font-weight:700;color:" + c + "'>" + tag + "</span></li>";
    });
    h += "</ol>" + (LVP.note ? "<div style='margin:0 12px 12px;padding:10px 12px;border-radius:10px;background:#f8fafc;color:#334155;font-size:12.5px'>" + esc(LVP.note) + "</div>" : "");
    b.innerHTML = h;
    b.querySelector("#nbAgentX").onclick = function () { var l = b.querySelector("#nbAgentL"), hid = l.style.display === "none"; l.style.display = hid ? "" : "none"; this.textContent = hid ? "접기" : "펼치기"; };
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function txt(e) { return ((e && (e.innerText || e.textContent)) || "").trim(); }
  function leaf(t, root) { return [].slice.call((root || document).querySelectorAll("*")).filter(function (e) { return e.offsetParent && e.children.length === 0 && txt(e) === t; }); }
  function fire(el) { ["mousedown", "mouseup", "click"].forEach(function (tp) { el.dispatchEvent(new MouseEvent(tp, { bubbles: true, cancelable: true, view: window })); }); }
  async function until(fn, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { var v; try { v = fn(); } catch (e) {} if (v) return v; await sleep(250); } return null; }
  function ymdDate(s) { var a = String(s).split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  // 결재 양식 창에서 묻는 소식(want)에 답하고, 그 창의 진행 소식을 앱으로 넘김
  window.addEventListener("message", function (e) {
    if (!nbOrigin(e.origin) || !e.data || e.origin === location.origin && e.source === window) return;
    if (e.data.nb === "want" && window.__nbPay && e.source) { try { e.source.postMessage({ nb: "pay", payload: window.__nbPay }, e.origin); } catch (x) {} }
    else if ((e.data.nb === "prog" || e.data.nb === "used") && e.origin !== APP) { toApp(e.data); if (e.data.nb === "prog" && LVP) { LVP.st[e.data.step] = e.data.st; for (var k = 0; k < e.data.step; k++) LVP.st[k] = "done"; if (e.data.note) LVP.note = e.data.note; if (window.__nbPay) panel(window.__nbPay); } }
  });
  var lvBusy = false;
  async function leaveGo(p, manual) {
    if (lvBusy) { if (manual) banner("이미 진행 중입니다."); return; }
    window.__nbPay = p;
    var host = location.hostname;
    if (host.indexOf("erp.") === 0) return leaveErp(p);
    if (host.indexOf("uc.") === 0 && document.querySelector("table.df05_sign") && titleInput()) return leaveForm(p);
    if (host.indexOf("uc.") === 0 && /#\/popup/.test(location.hash) && !/docID=/.test(location.hash)) { var f0 = await until(function () { return document.querySelector("table.df05_sign") && titleInput(); }, 15000); if (f0) return leaveForm(p); }
    if (p.url) { banner("근태신청 화면으로 이동합니다. 화면이 열리면 즐겨찾기를 한 번 더 누릅니다."); setTimeout(function () { location.href = p.url; }, 900); }
  }
  async function leaveErp(p) {
    lvBusy = true; LVP = null; panel(p);
    try {
      prog(p, 0, "run");
      if (/login/i.test(location.pathname) || /LOG IN|로그인/.test(txt(document.body).slice(0, 400)) && !window.jQuery) { prog(p, 0, "wait", "로그인한 뒤 근태신청 화면에서 즐겨찾기를 한 번 더 누릅니다."); lvBusy = false; return; }
      if (!/PAMAAH00100/.test(location.pathname)) { prog(p, 0, "run", "근태신청 화면으로 이동합니다. 열리면 즐겨찾기를 한 번 더 누릅니다."); setTimeout(function () { location.href = p.url; }, 1200); lvBusy = false; return; }
      var card = await until(function () { return window.jQuery && window.kendo && leaf("휴가신청서 신청")[0]; }, 15000);
      if (!card) { prog(p, 0, "bad", "근태신청 화면이 보이지 않습니다. 오른쪽 위 프로필에서 부서를 전사공통(인사)로 바꾸고 변경적용을 누른 뒤, 이 화면을 새로고침하고 즐겨찾기를 다시 누릅니다."); lvBusy = false; return; }
      prog(p, 1, "run");
      var $ = window.jQuery, k = window.kendo;
      if (!window.__nbAx) { window.__nbAx = 1; $(document).ajaxComplete(function (ev, x, o) { if (!/offYearList/.test(o && o.url || "")) return; try { var dd = x.responseJSON || JSON.parse(x.responseText), r0 = (dd.data || [])[0]; if (r0 && r0.JAN_YTOT != null) window.__nbLeft = r0.JAN_YTOT; } catch (eX) {} }); }   // 잔여 연차: 창 위 표가 그림(캔버스)이라 ERP가 받아 오는 값을 그대로 읽음
      window.__nbLeft = null;
      var dlgOpen = function () { var d = $("#PAMAAH00100_VACA"); return d.length && d.is(":visible") ? d : null; };
      if (!dlgOpen()) fire(card);
      var D = await until(function () { return dlgOpen() && k.widgetInstance(dlgOpen().find("#ddl_ApplyAttend")) && dlgOpen(); }, 12000);
      if (!D) { prog(p, 1, "bad", "휴가신청서 창이 열리지 않았습니다. 휴가신청서 신청을 직접 누른 뒤 즐겨찾기를 다시 누릅니다."); lvBusy = false; return; }
      await sleep(600);
      prog(p, 2, "run");
      var W = function (id) { return k.widgetInstance(D.find("#" + id)); };
      var att = W("ddl_ApplyAttend"), tf = att.options.dataTextField, vf = att.options.dataValueField;
      var it = att.dataSource.data().toJSON().filter(function (x) { return x[tf] === p.type; })[0];
      if (!it) { prog(p, 2, "bad", "휴가 종류 '" + p.type + "'을(를) 찾지 못했습니다. 신청휴가를 직접 고릅니다."); lvBusy = false; return; }
      att.value(it[vf]); att.trigger("change"); await sleep(700);
      var sd = W("startDate"), edp = W("endDate");
      sd.value(ymdDate(p.from)); sd.trigger("change"); await sleep(400);
      edp.value(ymdDate(p.to || p.from)); edp.trigger("change"); await sleep(400);
      if (p.reason) D.find("#mtxt_Apply").val(p.reason).trigger("input").trigger("change");
      if (p.contact) D.find("#txt_contact").val(p.contact).trigger("input").trigger("change");
      prog(p, 3, "run");
      D.find("#result_CalDate").val("");
      D.find("#btn_vaca").trigger("click");
      var days = await until(function () { var v = D.find("#result_CalDate").val(); return v !== "" && v != null ? v : null; }, 10000);
      await until(function () { return window.__nbLeft != null; }, 3000); var left = window.__nbLeft;
      var over = left != null && days != null && /연차|반차|반반차/.test(p.type) && +days > +left;
      var btn = D.find("#btnApply")[0] || leaf("결재상신", D[0])[0];
      if (btn) { btn.style.outline = "3px solid #f59e0b"; btn.style.outlineOffset = "2px"; btn.addEventListener("click", function () { btn.style.outline = ""; prog(p, 4, "run", "결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다. 제목 · 결재선 · 수신참조를 채웁니다."); }, { once: true }); }
      var note = "신청 " + (days == null ? "?" : days) + "일" + (left != null ? " · 잔여 연차 " + left + "일" : "") + ". 내용을 확인하고 주황 테두리의 결재상신을 누릅니다. 결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다.";
      if (over) note = "신청 " + days + "일이 잔여 연차 " + left + "일보다 많습니다. 기간을 다시 확인합니다. 그대로 신청하려면 주황 테두리의 결재상신을 누릅니다. 결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다.";
      prog(p, 3, over ? "bad" : "wait", note);
      toApp({ nb: "prog", id: p.id, step: 3, st: over ? "bad" : "wait", note: note, days: days, left: left });
    } catch (err) { prog(p, LVP ? Math.max(0, LVP.st.indexOf("run")) : 0, "bad", "자동 입력 중 문제가 생겼습니다: " + (err && err.message || err)); }
    lvBusy = false;
  }
  // 결재라인 지정 창: 표(RealGrid)에서 바로 읽고, 창에 있는 삭제 · 검색 · 결재 버튼을 그대로 눌러 순서를 맞춤
  function lineDlg() { var t = leaf("결재라인 지정")[0]; if (!t) return null; var p = t; for (var i = 0; i < 12 && p; i++) { if (p.querySelectorAll("canvas").length >= 2) return p; p = p.parentElement; } return null; }
  function gridsOf(root) { return [].slice.call(root.querySelectorAll("canvas")).filter(function (c) { return c.offsetParent; }).map(function (c) { var p = c; for (var i = 0; i < 12 && p; i++) { var kk = Object.keys(p).find(function (x) { return x.indexOf("__reactInternalInstance") === 0 || x.indexOf("__reactFiber") === 0; }); if (kk) { var n = p[kk]; return (n.stateNode && n.stateNode.gridView) || (n.return && n.return.stateNode && n.return.stateNode.gridView) || null; } p = p.parentElement; } return null; }).filter(Boolean); }
  function names(g) { var d = g.getDataSource(), a = []; for (var i = 0; i < d.getRowCount(); i++) a.push(d.getJsonRow(i).user_nm); return a; }
  function btnIn(root, t, cls) { return [].slice.call(root.querySelectorAll("button")).filter(function (b) { return b.offsetParent && txt(b) === t && (!cls || cls.test(b.className)); })[0]; }
  async function setLine(want) {
    var sign = document.querySelector("table.df05_sign"); if (!sign) return "결재란을 찾지 못했습니다.";
    var cur0 = [].slice.call(sign.querySelectorAll("tr")).map(txt).join(" ");
    fire(sign.querySelector("td") || sign);
    var dlg = await until(lineDlg, 8000); if (!dlg) return "결재라인 지정 창이 열리지 않았습니다.";
    var gs = await until(function () { var g = gridsOf(dlg); return g.length >= 2 ? g : null; }, 6000); if (!gs) return "결재라인 표를 읽지 못했습니다.";
    var top = gs[0], bot = gs[1];
    var me = names(bot)[0], line = [me].concat(want.filter(function (n) { return n !== me; }));
    if (names(bot).join(",") !== line.join(",")) {
      var n0 = names(bot).length;
      if (n0 > 1) { bot.checkAll(false); for (var i = 1; i < n0; i++) bot.checkRow(i, true); var del = btnIn(dlg, "삭제"); if (!del) return "결재라인 삭제 버튼을 찾지 못했습니다."; del.click(); await sleep(700); }
      var inp = [].slice.call(dlg.querySelectorAll("input")).filter(function (x) { return x.offsetParent && /검색어/.test(x.placeholder || ""); })[0]; if (!inp) return "결재라인 검색칸을 찾지 못했습니다.";
      var setv = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set, add = btnIn(dlg, "결재", /OBTButton/);
      for (var j = 1; j < line.length; j++) {
        var nm = line[j]; inp.focus(); setv.call(inp, nm); inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
        var idx = await until(function () { var a = names(top), x = a.indexOf(nm); return x >= 0 ? x + 1 : 0; }, 6000);
        if (!idx) return nm + "님을 결재라인에서 찾지 못했습니다.";
        top.checkAll(false); top.checkRow(idx - 1, true); add.click(); await sleep(700);
      }
      if (names(bot).join(",") !== line.join(",")) return "결재라인 순서를 맞추지 못했습니다 (" + names(bot).join(" → ") + ").";
    }
    var sv = btnIn(dlg, "저장"); if (sv) sv.click(); await sleep(900);
    var after = [].slice.call(document.querySelectorAll("table.df05_sign tr")).map(txt).join(" ");
    return line.every(function (n) { return after.indexOf(n) >= 0; }) ? "" : "결재란에 결재라인이 반영되지 않았습니다.";
  }
  async function leaveForm(p) {
    if (lvBusy) return; lvBusy = true; LVP = LVP || null; panel(p);
    LVP.st = LV_STEPS.map(function (s, i) { return i < 4 ? "done" : ""; });
    prog(p, 4, "run", "제목 · 결재선 · 수신참조를 채우는 중입니다.");
    try {
      await until(function () { skipTemp(); return titleInput() && document.querySelector("table.df05_sign"); }, 20000);
      await sleep(800); skipTemp();
      var ti = titleInput(); setVal(ti, p.title);
      var miss = [];
      var le = p.line && p.line.length ? await setLine(p.line) : "";
      if (le) miss.push(le);
      for (var i = 0; i < (p.refs || []).length; i++) { var ok = false; try { ok = await addRef(p.refs[i]); } catch (e) {} if (!ok) miss.push("수신및참조 " + p.refs[i].label + "은(는) 직접 넣어야 합니다."); }
      if (ti.value !== p.title) setVal(ti, p.title);
      try { ti.focus(); ti.blur(); } catch (e2) {}
      used();
      prog(p, 5, miss.length ? "bad" : "wait", (miss.length ? miss.join(" ") + " " : "") + "제목 · 결재선 · 수신참조를 채웠습니다. 본문의 휴가 내용과 결재선을 확인한 뒤 상신을 직접 누릅니다.");
    } catch (err) { prog(p, 4, "bad", "결재 양식 입력 중 문제가 생겼습니다: " + (err && err.message || err)); }
    lvBusy = false;
  }
  // ── 3) 다음 자동화(법인카드 등)는 여기에 이어서 추가 ──
})(); }

};
