// 예비본: GitHub의 최신 hub.js를 못 받을 때만 실행됨
window.__nbLocalHub = function () {
// 제조1-B 전자결재 · ERP 자동 입력 — 실제로 일하는 코드 (확장 프로그램은 다리 역할만 하고, 매번 이 코드를 GitHub에서 최신으로 받아 씀)
// → 기능을 고치거나 새로 넣을 때 이 파일만 바꾸면 모든 PC에 바로 반영됨 (확장 다시 설치 필요 없음)
// 확장과 주고받는 말: {nb:"get"|"set"|"del", key, value, id} / 답: {nb:"got", id, value}
// 즐겨찾기 버튼(확장 없이)으로 부를 때도 같은 파일: 버튼을 누르면 window.__nbManual = 1 로 이 파일을 불러옴 · 두 번째부터는 NB.run(true)
if (window.__nbHub) { if (window.__nbManual && window.NB && window.NB.run) window.NB.run(true); } else { window.__nbHub = 1; (function () {
  var NB = window.NB = { ver: "2026-12-02-7" }, seq = 0, wait = {}, APP = "https://sungminson97.github.io";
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
    if (manual && location.hostname.indexOf("uc.") === 0 && formId() === "1061") { var lp = await leaveFromForm(); if (lp) return go(lp, manual); }   // 연차 결재 양식이면 앱 신청서 없이도 본문(ERP가 만든 휴가 내용)을 읽어 채움
    if (manual && location.hostname.indexOf("erp.") === 0 && window.jQuery) return studio(null);   // ERP에서 그냥 누르면 에이전트 화면을 바로 엶
    if (manual) pasteBox();
  }
  NB.run = function (manual) { pending(!!manual); };
  window.addEventListener("hashchange", function () { busy = false; setTimeout(function () { pending(false); }, 300); });
  pending(!!window.__nbManual);

  // ── 2) 에이전트 · 연차 신청: 앱 → ERP 근태신청(휴가신청서 입력 · 일수산정) → [사람: 결재상신] → 결재 양식(제목 · 결재선 · 수신참조) → [사람: 상신] ──
  //   단계 진행은 오른쪽 위 패널로 보이고, 앱 창에도 실시간으로 알림 (ERP 창이 결재 양식 창의 소식을 앱으로 넘겨 줌)
  var LV_STEPS = [["접속", "근태신청 화면 확인"], ["신청서 열기", "휴가신청서 신청"], ["입력", "휴가 종류 · 기간 · 사유"], ["일수 확인 · 결재상신", "일수산정 · 잔여 연차 비교 후 결재상신"], ["결재 양식", "양식 창에서 즐겨찾기 → 제목 · 결재선 · 수신참조"], ["확인 · 상신", "직접 확인한 뒤 상신"]];
  var LVP = null;
  function toApp(m) { try { window.opener && window.opener.postMessage(m, "*"); } catch (e) {} }
  function prog(p, i, st, note) {   // st: run · done · wait(개입) · bad
    if (LVP) LVP.st[i] = st; if (note != null && LVP) LVP.note = note;
    if (LVP) for (var k = 0; k < i; k++) if (LVP.st[k] !== "done") LVP.st[k] = "done";
    panel(p); stLog(i, st, note); toApp({ nb: "prog", id: p.id, step: i, st: st, note: note || "" });
  }
  function panel(p, show) {
    if (!LVP) LVP = { st: LV_STEPS.map(function () { return ""; }), note: "" };
    if (document.getElementById("nbStudio")) return stPanel();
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
  function fire(el) { var w = (el.ownerDocument && el.ownerDocument.defaultView) || window; ["mousedown", "mouseup", "click"].forEach(function (tp) { el.dispatchEvent(new w.MouseEvent(tp, { bubbles: true, cancelable: true, view: w })); }); }
  async function until(fn, ms) { var t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { var v; try { v = fn(); } catch (e) {} if (v) return v; await sleep(250); } return null; }
  function ymdDate(s) { var a = String(s).split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  // 결재 양식 창에서 묻는 소식(want)에 답하고, 그 창의 진행 소식을 앱으로 넘김
  function relay(e) {   // ERP 창 · 에이전트 화면 속 ERP(iframe) 둘 다에 붙임 (결재 양식 창의 opener가 iframe이라서)
    if (!nbOrigin(e.origin) || !e.data || e.origin === location.origin && e.source === window) return;
    if (e.data.nb === "want" && window.__nbPay && e.source) { try { e.source.postMessage({ nb: "pay", payload: window.__nbPay }, e.origin); } catch (x) {} }
    else if ((e.data.nb === "prog" || e.data.nb === "used") && e.origin !== APP) { toApp(e.data); if (e.data.nb === "prog" && LVP) { LVP.st[e.data.step] = e.data.st; for (var k = 0; k < e.data.step; k++) LVP.st[k] = "done"; if (e.data.note) LVP.note = e.data.note; stLog(e.data.step, e.data.st, e.data.note); if (window.__nbPay) panel(window.__nbPay); } }
  }
  window.addEventListener("message", relay);
  var lvBusy = false;
  async function leaveGo(p, manual) {
    if (lvBusy) { if (manual) banner("이미 진행 중입니다."); return; }
    window.__nbPay = p;
    var host = location.hostname;
    if (host.indexOf("erp.") === 0) { if (window.top !== window) return; return studio(p); }
    if (host.indexOf("uc.") === 0 && document.querySelector("table.df05_sign") && titleInput()) return leaveForm(p);
    if (host.indexOf("uc.") === 0 && /#\/popup/.test(location.hash) && !/docID=/.test(location.hash)) { var f0 = await until(function () { return document.querySelector("table.df05_sign") && titleInput(); }, 15000); if (f0) return leaveForm(p); }
    if (p.url) { banner("근태신청 화면으로 이동합니다. 화면이 열리면 즐겨찾기를 한 번 더 누릅니다."); setTimeout(function () { location.href = p.url; }, 900); }
  }
  async function leaveErp(p, Wn) {
    Wn = Wn || window; var doc = Wn.document;
    lvBusy = true; LVP = null; panel(p);
    try {
      prog(p, 0, "run");
      if (/login/i.test(Wn.location.pathname) || /LOG IN|로그인/.test(txt(doc.body).slice(0, 400)) && !Wn.jQuery) { prog(p, 0, "wait", "로그인한 뒤 근태신청 화면에서 즐겨찾기를 한 번 더 누릅니다."); lvBusy = false; return; }
      if (!/PAMAAH00100/.test(Wn.location.pathname)) { prog(p, 0, "run", "근태신청 화면으로 이동합니다. 열리면 즐겨찾기를 한 번 더 누릅니다."); setTimeout(function () { Wn.location.href = p.url; }, 1200); lvBusy = false; return; }
      var card = await until(function () { return Wn.jQuery && Wn.kendo && leaf("휴가신청서 신청", doc)[0]; }, 15000);
      if (!card) { prog(p, 0, "bad", "근태신청 화면이 보이지 않습니다. 오른쪽 위 프로필에서 부서를 전사공통(인사)로 바꾸고 변경적용을 누른 뒤, 이 화면을 새로고침하고 즐겨찾기를 다시 누릅니다."); lvBusy = false; return; }
      prog(p, 1, "run");
      var $ = Wn.jQuery, k = Wn.kendo;
      if (!Wn.__nbAx) { Wn.__nbAx = 1; $(doc).ajaxComplete(function (ev, x, o) { if (!/offYearList/.test(o && o.url || "")) return; try { var dd = x.responseJSON || JSON.parse(x.responseText), r0 = (dd.data || [])[0]; if (r0 && r0.JAN_YTOT != null) Wn.__nbLeft = r0.JAN_YTOT; } catch (eX) {} }); }   // 잔여 연차: 창 위 표가 그림(캔버스)이라 ERP가 받아 오는 값을 그대로 읽음
      Wn.__nbLeft = null;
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
      await until(function () { return Wn.__nbLeft != null; }, 3000); var left = Wn.__nbLeft;
      var over = left != null && days != null && /연차|반차|반반차/.test(p.type) && +days > +left;
      var btn = D.find("#btnApply")[0] || leaf("결재상신", D[0])[0];
      if (btn && !over && Wn !== window && ST) {   // 2026-12-02 에이전트 화면에서는 결재상신까지 자동 (잔여 연차보다 많으면 멈추고 사람이 확인)
        prog(p, 3, "done", "신청 " + days + "일" + (left != null ? " · 잔여 연차 " + left + "일" : "") + ". 결재상신을 누릅니다.");
        prog(p, 4, "run", "결재상신을 눌렀습니다. 결재 양식 창을 여는 중입니다.");
        fire(btn); stApplied(p, Wn); lvBusy = false; return;
      }
      if (btn) { btn.style.outline = "3px solid #f59e0b"; btn.style.outlineOffset = "2px"; btn.addEventListener("click", function () { btn.style.outline = ""; prog(p, 4, "run", "결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다. 제목 · 결재선 · 수신참조를 채웁니다."); }, { once: true }); }
      var note = "신청 " + (days == null ? "?" : days) + "일" + (left != null ? " · 잔여 연차 " + left + "일" : "") + ". 내용을 확인하고 " + (Wn !== window ? "오른쪽 화면에서 " : "") + "주황 테두리의 결재상신을 누릅니다. 결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다.";
      if (over) note = "신청 " + days + "일이 잔여 연차 " + left + "일보다 많습니다. 기간을 다시 확인합니다. 그대로 신청하려면 " + (Wn !== window ? "오른쪽 화면에서 " : "") + "주황 테두리의 결재상신을 누릅니다. 결재 양식이 열리면 그 창에서 즐겨찾기를 한 번 더 누릅니다.";
      prog(p, 3, over ? "bad" : "wait", note); if (over) preMsg("잔여 연차보다 많이 신청해 에이전트가 멈췄습니다. ERP 화면에서 확인한 뒤 결재상신을 직접 누르면 이 창에 결재 양식이 열립니다.");
      toApp({ nb: "prog", id: p.id, step: 3, st: over ? "bad" : "wait", note: note, days: days, left: left });
    } catch (err) { prog(p, LVP ? Math.max(0, LVP.st.indexOf("run")) : 0, "bad", "자동 입력 중 문제가 생겼습니다: " + (err && err.message || err)); }
    lvBusy = false;
  }

  // ── 2-1) 에이전트 화면 (ERP 탭 안): 왼쪽 = 신청 내용 · 진행 단계 · 기록 / 오른쪽 = 실제 ERP 화면(같은 사이트라 안에 띄울 수 있음)이 움직이는 모습
  function agTitle(t, a, b) { var full = t === "연차" || t === "공가"; function dot(k) { return k.replace(/-/g, "."); } return "[연차신청서] " + dot(a) + (full && b && b !== a ? " ~ " + dot(b) : "") + " " + (t === "공가" ? "연차" : t) + "를 신청 합니다" + (t === "공가" ? " (공가)" : ""); }
  function ymdOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function nextWork() { var d = new Date(); d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return ymdOf(d); }
  var ST = null, LV_T = [["연차", "하루"], ["오전반차", "0.5일"], ["오후반차", "0.5일"], ["오전반반차", "0.25일"], ["오후반반차", "0.25일"], ["공가", "차감 없음"]];
  function stCss() {
    if (document.getElementById("nbStCss")) return;
    var c = document.createElement("style"); c.id = "nbStCss";
    c.textContent = "#nbStudio{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;background:#eef1f6;color:#111827;font:13px/1.5 'Malgun Gothic','Apple SD Gothic Neo',sans-serif;letter-spacing:-.01em}"
      + "#nbStudio *{box-sizing:border-box}#nbStudio button{font:inherit;cursor:pointer}"
      + "#nbStudio .sh{display:flex;align-items:center;gap:14px;padding:14px 22px;background:#fff;border-bottom:1px solid #e3e7ee}"
      + "#nbStudio .sh h1{margin:0;font-size:18px;font-weight:800}#nbStudio .sh p{margin:0;color:#6b7280;font-size:12.5px}#nbStudio .sh .x{margin-left:auto;height:32px;padding:0 14px;border:1px solid #dfe3ea;border-radius:8px;background:#fff;font-weight:700;color:#4b5563}"
      + "#nbStudio .sb{flex:1;min-height:0;display:grid;grid-template-columns:380px 1fr;gap:16px;padding:16px}"
      + "#nbStudio .sl{min-height:0;overflow:auto;background:#fff;border:1px solid #e3e7ee;border-radius:14px;padding:4px 18px 18px}"
      + "#nbStudio .sec{padding:14px 0;border-bottom:1px solid #eef1f5}#nbStudio .sec:last-child{border-bottom:0}#nbStudio h3{margin:0 0 8px;font-size:13px;font-weight:800}"
      + "#nbStudio .ty{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#nbStudio .ty button{display:grid;gap:1px;text-align:left;padding:8px 10px;border:1px solid #dfe3ea;border-radius:9px;background:#fff}#nbStudio .ty b{font-size:13px}#nbStudio .ty small{font-size:11px;color:#6b7280}"
      + "#nbStudio .ty button.on{border-color:#16a34a;background:#f0fdf4}#nbStudio .ty button.on b{color:#15803d}"
      + "#nbStudio .dt{display:flex;align-items:center;gap:6px}#nbStudio input{height:36px;border:1px solid #dfe3ea;border-radius:8px;padding:0 10px;font:inherit;font-size:13.5px;background:#f8fafc;color:#111827;min-width:0}#nbStudio .dt input{flex:1}#nbStudio .w{width:100%}"
      + "#nbStudio .lv{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid #e8ebf0;border-radius:10px;margin-top:10px}#nbStudio .lv div{padding:8px 10px}#nbStudio .lv div+div{border-left:1px solid #e8ebf0}#nbStudio .lv span{display:block;font-size:11px;color:#6b7280}#nbStudio .lv b{font-size:18px;font-weight:800}#nbStudio .lv .r b{color:#dc2626}#nbStudio .lv .g b{color:#16a34a}"
      + "#nbStudio .hint{margin:6px 0 0;font-size:11.5px;color:#6b7280}#nbStudio .warn{margin-top:10px;padding:10px 12px;border-radius:9px;background:#fef2f2;color:#b91c1c;font-size:12.5px}"
      + "#nbStudio .go{width:100%;height:42px;margin-top:12px;border:0;border-radius:10px;background:#16a34a;color:#fff;font-size:14.5px;font-weight:800}#nbStudio .go:disabled{opacity:.5;cursor:default}"
      + "#nbStudio ol{list-style:none;margin:0;padding:0}#nbStudio ol li{display:grid;grid-template-columns:24px 1fr auto;gap:10px;align-items:center;padding:7px 8px;border-radius:9px}#nbStudio ol i{width:24px;height:24px;border-radius:50%;border:2px solid #d5dae2;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;color:#9ca3af;background:#fff}"
      + "#nbStudio ol b{display:block;font-size:13px}#nbStudio ol span{display:block;font-size:11.5px;color:#6b7280}#nbStudio ol em{font-style:normal;font-size:11px;font-weight:800;color:#9ca3af}"
      + "#nbStudio ol .done i{background:#16a34a;border-color:#16a34a;color:#fff}#nbStudio ol .done em{color:#16a34a}#nbStudio ol .run{background:#eff6ff}#nbStudio ol .run i{border-color:#2563eb;color:#2563eb}#nbStudio ol .run em{color:#2563eb}"
      + "#nbStudio ol .wait{background:#fffbeb}#nbStudio ol .wait i{border-color:#d97706;color:#d97706}#nbStudio ol .wait em{color:#d97706}#nbStudio ol .bad{background:#fef2f2}#nbStudio ol .bad i{border-color:#dc2626;color:#dc2626}#nbStudio ol .bad em{color:#dc2626}"
      + "#nbStudio .nt{margin-top:10px;padding:11px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e8ebf0;font-size:12.5px;color:#334155}#nbStudio .nt.wait{background:#fffbeb;border-color:#f59e0b;color:#111827}#nbStudio .nt.bad{background:#fef2f2;border-color:#fca5a5;color:#b91c1c}"
      + "#nbStudio .lg div{display:grid;grid-template-columns:58px 1fr;gap:8px;padding:3px 0;font-size:11.5px}#nbStudio .lg time{color:#9ca3af;font-variant-numeric:tabular-nums}#nbStudio .lg p{margin:0;color:#4b5563}"
      + "#nbStudio .sr{min-width:0;min-height:0;display:flex;flex-direction:column;background:#fff;border:1px solid #e3e7ee;border-radius:14px;overflow:hidden;box-shadow:0 20px 40px -32px rgba(15,23,42,.5)}"
      + "#nbStudio .bar{display:flex;align-items:center;gap:10px;padding:9px 12px;border-bottom:1px solid #e8ebf0;background:#f7f8fa}#nbStudio .url{flex:1;min-width:0;height:28px;line-height:28px;padding:0 12px;border-radius:7px;background:#fff;border:1px solid #e3e7ee;font-size:12px;color:#4b5563;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
      + "#nbStudio .pill{font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:#eef1f5;color:#6b7280}#nbStudio .pill.run{background:#eff6ff;color:#2563eb}#nbStudio .pill.wait{background:#fffbeb;color:#d97706}#nbStudio .pill.bad{background:#fef2f2;color:#dc2626}#nbStudio .pill.done{background:#f0fdf4;color:#16a34a}"
      + "#nbStudio .now{padding:10px 14px;border-bottom:1px solid #e8ebf0;font-size:13px;font-weight:600;color:#1f2937;background:#f8fafc}#nbStudio .now.wait{background:#fffbeb;color:#92400e}#nbStudio .now.bad{background:#fef2f2;color:#b91c1c}"
      + "#nbStudio .vp{position:relative;flex:1;min-height:0;overflow:hidden;background:#fff}#nbStudio .vp iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}"
      + "#nbStudio .cov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,.92);text-align:center;padding:24px}#nbStudio .cov b{font-size:17px}#nbStudio .cov p{margin:0;color:#6b7280;max-width:360px}"
      + "@media (max-width:1100px){#nbStudio .sb{grid-template-columns:320px 1fr}}";
    document.head.appendChild(c);
  }
  function studio(p) {
    if (window.top !== window) return;
    var old = document.getElementById("nbStudio"); if (old) old.remove();
    stCss(); LVP = null;
    var auto = !!p, S = p ? { t: p.type, a: p.from, b: p.to || p.from, why: p.reason || "", title: p.title, tEdit: true, id: p.id } : { t: "연차", a: nextWork(), b: "", why: "", title: "", tEdit: false, id: "" };
    var el = document.createElement("div"); el.id = "nbStudio";
    el.innerHTML = "<div class='sh'><div><h1>에이전트 · 연차 신청</h1><p>휴가신청서 입력부터 결재상신까지 에이전트가 하고, 상신만 직접 확인한 뒤 누릅니다.</p></div><button type='button' class='x'>닫기</button></div>"
      + "<div class='sb'><div class='sl'>"
      + "<div class='sec'><h3>휴가 종류</h3><div class='ty'></div></div>"
      + "<div class='sec'><h3>기간</h3><div class='dt'><input type='date' class='da'><span>~</span><input type='date' class='db'></div><p class='hint dy'></p></div>"
      + "<div class='sec'><h3>잔여 연차</h3><div class='lv'><div><span>부여</span><b class='l1'>-</b></div><div><span>사용</span><b class='l2'>-</b></div><div class='lr'><span>잔여</span><b class='l3'>-</b></div></div><p class='hint'>ERP 기준입니다.</p><div class='warn' hidden></div></div>"
      + "<div class='sec'><h3>신청 사유</h3><input class='w why' maxlength='60' placeholder='개인 사유'><h3 style='margin-top:12px'>결재 제목</h3><input class='w tt' maxlength='80'><button type='button' class='go'>실행</button></div>"
      + "<div class='sec'><h3>진행 단계</h3><ol class='stp'></ol><div class='nt'>실행을 누르면 오른쪽 ERP 화면에서 휴가신청서를 엽니다.</div></div>"
      + "<div class='sec lg'><h3>진행 기록</h3><div class='lgl'></div></div>"
      + "</div><div class='sr'><div class='bar'><span class='url'>erp.ninebell.co.kr/HR/PAMAAH00100 · 근태신청</span><span class='pill'>대기</span></div><div class='now' hidden></div><div class='vp'><iframe title='ERP 근태신청'></iframe><div class='cov'><b>ERP 화면을 불러오는 중입니다</b><p>잠시 뒤 이 자리에 근태신청 화면이 열립니다.</p></div></div></div></div>";
    document.body.appendChild(el);
    var Q = function (q) { return el.querySelector(q); }, ty = Q(".ty"), da = Q(".da"), db = Q(".db"), why = Q(".why"), tt = Q(".tt"), go = Q(".go"), fr = Q("iframe"), vp = Q(".vp"), cov = Q(".cov");
    ST = { el: el, log: [], p: p };
    LV_T.forEach(function (o) { var b = document.createElement("button"); b.type = "button"; b.dataset.k = o[0]; b.innerHTML = "<b>" + o[0] + "</b><small>" + o[1] + "</small>"; b.onclick = function () { S.t = o[0]; draw(); }; ty.appendChild(b); });
    function half() { return /반차|반반차/.test(S.t); }
    function wd(a, b) { var n = 0, d = ymdDate(a), e = ymdDate(b); for (var i = 0; i < 60 && d <= e; i++) { if (d.getDay() && d.getDay() < 6) n++; d.setDate(d.getDate() + 1); } return n; }
    function draw() {
      if (half() || !S.b || S.b < S.a) S.b = S.a; da.value = S.a; db.value = S.b; db.disabled = half(); db.style.opacity = half() ? ".45" : "";
      [].forEach.call(ty.children, function (b) { b.classList.toggle("on", b.dataset.k === S.t); });
      var n = half() ? (/반반차/.test(S.t) ? .25 : .5) : wd(S.a, S.b); S.n = n;
      Q(".dy").textContent = n ? "주말 빼고 " + n + "일 · 공휴일은 ERP 일수산정에서 다시 셉니다." : "주말입니다. 날짜를 다시 고릅니다.";
      if (!S.tEdit) { S.title = agTitle(S.t, S.a, S.b); tt.value = S.title; }
      var l3 = ST.left; if (l3 != null) { var over = S.t !== "공가" && n > +l3; Q(".lr").className = over ? "lr r" : "lr g"; }
      go.disabled = !n || lvBusy;
    }
    tt.value = S.title || ""; why.value = S.why;
    da.onchange = function () { if (da.value) { S.a = da.value; draw(); } }; db.onchange = function () { if (db.value) { S.b = db.value < S.a ? S.a : db.value; draw(); } };
    why.oninput = function () { S.why = why.value.trim(); }; tt.oninput = function () { S.title = tt.value; S.tEdit = !!tt.value.trim(); if (!S.tEdit) draw(); };
    Q(".x").onclick = function () { if (lvBusy) return banner("진행 중에는 닫지 않습니다. 끝난 뒤 닫습니다."); el.remove(); ST = null; };
    // 잔여 연차 · 부서 확인 (ERP가 화면을 그릴 때 부르는 것과 같은 조회)
    (async function () {
      try {
        var $ = window.jQuery; if (!$) return;
        var bi = await $.ajax({ url: "/api/HR/HrBasicService/getHrBasicInfo", dataType: "json" }), m = {}; (bi.data || []).forEach(function (x) { m[x.key] = x.value; });
        if (m.groupName && !/인사/.test(m.groupName)) { var w = Q(".warn"); w.hidden = false; w.textContent = "ERP 부서가 " + m.groupName + "입니다. 오른쪽 위 프로필에서 전사공통(인사)로 바꾸고 변경적용을 누른 뒤 즐겨찾기를 다시 누릅니다."; }
        var t = ymdOf(new Date()).replace(/-/g, ""), r = await $.ajax({ url: "/api/HR/PAMAAH00100/pamaah00100_offYearList?bizarea_cd=" + encodeURIComponent(m.bizareaCode || "") + "&rvers_yy=" + t.slice(0, 4) + "&emp_no=" + encodeURIComponent(m.empCode || "") + "&dnl_cd=13&start_dt=" + t + "&end_dt=" + t, dataType: "json" }), d0 = (r.data || [])[0];
        if (d0) { Q(".l1").textContent = d0.ANCT_PRTINT_OCRN_DY; Q(".l2").textContent = d0.USE_YTOT; Q(".l3").textContent = d0.JAN_YTOT; ST.left = d0.JAN_YTOT; draw(); }
      } catch (e) {}
    })();
    // 오른쪽: 실제 ERP 근태신청 화면 (넓은 화면 그대로 띄우고 칸에 맞게 줄여 보여 줌)
    var FW = 1400;
    function fit() { var w = vp.clientWidth, h = vp.clientHeight, sc = Math.min(1, w / FW); fr.style.width = FW + "px"; fr.style.height = Math.ceil(h / sc) + "px"; fr.style.transform = "scale(" + sc + ")"; setTimeout(center, 60); }
    function center() { try { var $f = fr.contentWindow.jQuery; if ($f) $f("[data-role='window']").each(function () { var kw = $f(this).data("kendoWindow"); if (kw && kw.wrapper.is(":visible")) kw.center(); }); } catch (e) {} }   // 창 크기가 바뀌면 ERP 안 휴가신청 창을 다시 가운데로
    ST.center = center;
    fit(); window.addEventListener("resize", fit);
    var ready = false;
    fr.onload = function () { try { fr.contentWindow.addEventListener("message", relay); } catch (e) {} hookOpen(fr.contentWindow); ready = true; cov.style.display = "none"; if (auto && !ST.started) start(); };
    fr.src = "/HR/PAMAAH00100";
    go.onclick = function () { if (!ready) return banner("ERP 화면을 불러오는 중입니다."); ST.q = build(); preOpen(ST.q); if (ST.started) { ST.started = false; cov.style.display = ""; cov.innerHTML = "<b>ERP 화면을 다시 여는 중입니다</b>"; ready = false; auto = true; fr.src = "/HR/PAMAAH00100?r=" + Date.now(); return; } start(); };
    function build() {
      return { kind: "leave", id: S.id || ("L" + Date.now().toString(36)), at: Date.now(), url: "https://erp.ninebell.co.kr/HR/PAMAAH00100", type: S.t, from: S.a, to: S.b, reason: S.why || "개인 사유", title: (S.title || agTitle(S.t, S.a, S.b)).trim(), line: (p && p.line) || ["고현우", "천래경", "최동원"], refs: (p && p.refs) || [{ q: "인사", id: "ERP10_1000_D2006", label: "인사/기획팀" }, { q: "제조본부", id: "ERP10_1000_D2500", label: "제조본부" }] };
    }
    if (auto) { ST.q = build(); preOpen(ST.q); }   // 즐겨찾기를 누른 순간 (앱에서 넘어온 경우 바로 진행)
    function start() {
      if (lvBusy) return; ST.started = true; ST.log = []; Q(".lgl").innerHTML = "";
      var q = ST.q || build(); ST.q = null;
      S.id = ""; window.__nbPay = q; ST.p = q; ST.cen = 0; go.textContent = "처음부터 다시"; go.disabled = true;
      leaveErp(q, fr.contentWindow).then(function () { go.disabled = false; });
    }
    draw(); LVP = { st: LV_STEPS.map(function () { return ""; }), note: "" }; stPanel();
  }

  // 결재 양식 창: ERP는 결재상신 뒤 서버 응답을 기다렸다가 창을 열어서, 사람이 누르지 않으면 브라우저가 팝업을 막음
  //   → 사람이 즐겨찾기 · 실행을 누른 순간에 빈 창을 먼저 열어 두고, ERP가 창을 열려고 할 때 그 창으로 보냄 (창 이름에 신청 내용도 실어 둠)
  function preOpen(q) {
    try { if (ST && ST.pre && !ST.pre.closed) ST.pre.close(); } catch (e) {}
    var w = null; try { w = window.open("", "NBP1" + JSON.stringify(Object.assign({}, q, { w: 1 }))); } catch (e) {}   // 작은 팝업 창은 즐겨찾기 막대가 없어서 → 새 탭으로
    if (w) { try { w.document.title = "결재 양식 준비 중"; w.document.body.innerHTML = "<div style=\"font:15px/1.65 'Malgun Gothic',sans-serif;padding:44px 40px;color:#1f2937\"><b style='display:block;font-size:20px;margin-bottom:10px'>결재 양식을 준비하고 있습니다</b><p style='margin:0 0 8px;color:#4b5563'>에이전트가 ERP에서 휴가신청서를 채우고 결재상신을 누르면 이 창에 결재 양식이 열립니다.</p><p style='margin:0;color:#4b5563'>양식이 열리면 즐겨찾기의 <b>제조1-B 자동 입력</b>을 한 번 누릅니다. 제목 · 결재선 · 수신및참조를 채웁니다.</p></div>"; window.focus(); } catch (e) {} }
    if (ST) ST.pre = w; return w;
  }
  function preMsg(t) { try { var w = ST && ST.pre; if (w && !w.closed) w.document.body.innerHTML = "<div style=\"font:15px/1.65 'Malgun Gothic',sans-serif;padding:44px 40px;color:#1f2937\"><b style='display:block;font-size:20px;margin-bottom:10px'>확인이 필요합니다</b><p style='margin:0;color:#4b5563'>" + esc(t) + "</p></div>"; } catch (e) {} }
  function hookOpen(cw) {
    try { if (cw.__nbOpen) return; var o = cw.open; cw.__nbOpen = 1;
      cw.open = function (u, n, f) { var w = ST && ST.pre; if (u && w && !w.closed) { try { w.location.href = String(u); } catch (e) {} return w; } return o.call(cw, u, n); };   // 막혀서 미리 연 창이 없을 때도 새 탭으로 (팝업 창은 즐겨찾기 막대가 없음)
    } catch (e) {}
  }
  async function stApplied(p, Wn) {   // 결재상신 뒤: 결재 양식 창이 열렸는지 · 팝업이 막혔는지 확인
    var t0 = Date.now(), opened = false;
    while (Date.now() - t0 < 60000) {
      await sleep(500);
      var w = ST && ST.pre; if (w && !w.closed) { try { void w.location.href; } catch (e) { opened = true; break; } }
      var txt0 = ""; try { txt0 = Wn.document.body.innerText; } catch (e) {}
      if (/팝업이 차단/.test(txt0)) { prog(p, 4, "bad", "브라우저가 결재 양식 창을 막았습니다. 주소창 오른쪽 팝업 차단 표시에서 erp.ninebell.co.kr 팝업을 항상 허용한 뒤, 오른쪽 화면의 결재상신을 직접 누릅니다."); return; }
    }
    if (opened) prog(p, 4, "wait", "결재 양식 창이 열렸습니다. 그 창에서 즐겨찾기의 제조1-B 자동 입력을 한 번 누르면 제목 · 결재선 · 수신및참조를 채웁니다.");
    else prog(p, 4, "wait", "결재 양식 창이 보이지 않습니다. 열린 창이 있으면 그 창에서 즐겨찾기를 누르고, 없으면 오른쪽 화면의 결재상신을 직접 누릅니다.");
  }
  async function leaveFromForm() {   // 결재 양식 본문에서 휴가 종류 · 기간을 읽어 제목을 만듦 (신청서가 만료됐거나 다른 PC에서 열었을 때)
    var re = /(오전반반차|오후반반차|오전반차|오후반차|연차|공가)\s+(\d{4}-\d{2}-\d{2})[^~\n]*~\s*(\d{4}-\d{2}-\d{2})/, m = null;
    for (var i = 0; i < 40 && !m; i++) { var t = txt(document.body); try { var w = ed(); if (w && w.document) t += "\n" + txt(w.document.body); } catch (e) {} [].forEach.call(document.querySelectorAll("iframe"), function (f) { try { t += "\n" + txt(f.contentDocument.body); } catch (e) {} }); m = t.match(re); if (!m) await sleep(250); }
    if (!m) return null;
    return { kind: "leave", id: "F" + Date.now().toString(36), at: Date.now(), type: m[1], from: m[2], to: m[3], title: agTitle(m[1], m[2], m[3]), line: ["고현우", "천래경", "최동원"], refs: [{ q: "인사", id: "ERP10_1000_D2006", label: "인사/기획팀" }, { q: "제조본부", id: "ERP10_1000_D2500", label: "제조본부" }] };
  }
  function stLog(i, st, note) {
    if (!ST || !document.getElementById("nbStudio")) return;
    var last = ST.log[ST.log.length - 1], line = LV_STEPS[i] ? LV_STEPS[i][0] + " · " + ({ run: "진행 중", wait: "확인 필요", bad: "멈춤", done: "완료" }[st] || "") : "";
    if (last && last.l === line && last.n === (note || "")) return;
    var d = new Date(), t = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2);
    ST.log.push({ l: line, n: note || "" });
    var r = document.createElement("div"); r.innerHTML = "<time>" + t + "</time><p><b>" + esc(line) + "</b>" + (note ? " " + esc(note) : "") + "</p>";
    var box = ST.el.querySelector(".lgl"); box.insertBefore(r, box.firstChild);
  }
  function stPanel() {
    if (!ST) return; var el = ST.el, ol = el.querySelector(".stp"), h = "", cur = -1;
    LV_STEPS.forEach(function (s, i) { var st = LVP.st[i] || ""; if (st && st !== "done") cur = i; h += "<li class='" + st + "'><i>" + (i + 1) + "</i><div><b>" + s[0] + "</b><span>" + s[1] + "</span></div><em>" + ({ done: "완료", run: "진행 중", wait: "확인 필요", bad: "멈춤" }[st] || (i === 5 ? "직접" : i === 4 ? "즐겨찾기" : "에이전트")) + "</em></li>"; });
    ol.innerHTML = h;
    var stc = cur >= 0 ? LVP.st[cur] : LVP.st[5] === "done" ? "done" : "", nt = el.querySelector(".nt"); nt.className = "nt " + (stc === "wait" || stc === "bad" ? stc : ""); if (LVP.note) nt.textContent = LVP.note;
    var nw = el.querySelector(".now"); nw.hidden = !LVP.note; nw.className = "now " + (stc === "wait" || stc === "bad" ? stc : ""); nw.textContent = LVP.note || "";
    if (ST.center && LVP.st[1] === "done" && !ST.cen) { ST.cen = 1; ST.center(); }
    var pl = el.querySelector(".pill"); pl.className = "pill " + stc; pl.textContent = { run: "진행 중", wait: "확인 필요", bad: "멈춤", done: "완료" }[stc] || "대기";
    el.querySelector(".url").textContent = cur >= 4 ? "uc.ninebell.co.kr · 전자결재 (새 창)" : "erp.ninebell.co.kr/HR/PAMAAH00100 · 근태신청";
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
