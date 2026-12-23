/* 📊 주간 업무 보고 · 자체 집계 (2026-12-23)
 *  KPI관리 보고서는 그대로 두고, 같은 기준(출하 · Work Day 준수 · 주차 · 환산)을 우리 Backlog로 직접 계산해 보여 줌
 *  서버: getWeeklyOwn (WrOwn.gs · 10분마다 미리 계산) · setWeeklyOwn (제조 외 일수 · 사유 · 주차 목표)
 *  처음 이 탭을 누를 때만 받음 (주간 업무 보고를 여는 속도와 무관)
 *  window.WRO.mount(el, api) · api = { call, notice, status, onExcel(fn) } */
(function () {
  "use strict";
  var D = document;
  var KEEP = /^(wo-|wld$|pb$|pr$)/;
  function cx(c) { return String(c).split(/\s+/).filter(Boolean).map(function (k) { return KEEP.test(k) ? k : "o-" + k; }).join(" "); }   // 앱 공용 클래스(.sum · .warn · .cur 등)와 안 겹치게 앞에 o- 를 붙임
  function E(t, c, x) { var e = D.createElement(t); if (c) e.className = cx(c); if (x != null) e.textContent = x; return e; }
  function q(s, r) { return (r || D).querySelector(s); }
  function pad(n) { return ("0" + n).slice(-2); }
  function ymdOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addY(k, n) { return ymdOf(new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + n)); }
  function dowOf(k) { return new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)).getDay(); }
  function md(k) { return k ? +k.slice(5, 7) + "/" + +k.slice(8, 10) : ""; }
  var WDK = "일월화수목금토"; function dw(k) { return WDK[dowOf(k)]; }
  function monEnd(m) { var d = new Date(+m.slice(0, 4), +m.slice(5, 7), 0); return ymdOf(d); }
  function norm(n) { return String(n == null ? "" : n).toUpperCase().replace(/[\s\-_#.()]/g, ""); }
  function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 : null; }
  function pctT(v) { return v == null ? "-" : (Math.round(v * 10) / 10).toFixed(Math.round(v) === v ? 0 : 1) + "%"; }
  function n1(v) { return Math.round(v * 10) / 10; }
  var COEF = { "FULL SET": 1, EFEM: .5, PROCESS: .5, "단품로봇": .3 };
  function tcls(r) { var t = String(r.t).toUpperCase(); return r.r ? "단품로봇" : /EFEM/.test(t) ? "EFEM" : /PROCESS/.test(t) ? "PROCESS" : "FULL SET"; }

  // 그 달 주차 (KPI관리와 같음): 1주 = 1일 ~ 첫 근무일이 있는 주의 일요일 · 그 뒤 월~일 · 마지막 주는 말일까지
  function weeksOf(m) {
    var m0 = m + "-01", e = monEnd(m0), f = m0, g = 0; while ((dowOf(f) === 0 || dowOf(f) === 6) && g++ < 7) f = addY(f, 1);
    var mon = addY(f, -((dowOf(f) + 6) % 7)), out = [];
    for (var k = 1; k <= 6; k++) { var s = k === 1 ? m0 : addY(mon, 7 * (k - 1)); if (s > e) break; var en = addY(mon, 7 * k - 1); if (en > e) en = e; out.push({ k: k, s: s, e: en }); }
    return out;
  }
  function wkOf(d) { var W = weeksOf(d.slice(0, 7)); for (var i = 0; i < W.length; i++) if (d >= W[i].s && d <= W[i].e) return W[i].k; return 1; }

  var S = { d: null, ov: { rk: {}, goal: {}, plan: {} }, site: "동탄", m: null, f: "all", busy: false, open: null };
  try { var sv = JSON.parse(localStorage.getItem("wroView") || "null"); if (sv && sv.site) S.site = sv.site; } catch (e) {}
  function keep() { try { localStorage.setItem("wroView", JSON.stringify({ site: S.site })); } catch (e) {} }

  function rkOf(r) { var o = S.ov.rk[norm(r.n)]; return o && o.d != null ? { d: o.d, src: "in" } : r.kr != null ? { d: r.kr, src: "kpi" } : { d: 0, src: "" }; }
  function whyOf(r) { var o = S.ov.rk[norm(r.n)]; return o && o.w ? o.w : r.kw || ""; }
  function judge(r) {   // 준수 · 지연 · '' (시작일 없음)
    if (r.w == null) return { j: "", gap: null };
    var rk = rkOf(r).d || 0, gap = r.w - Math.abs(rk) - r.sd;
    return { j: gap <= 0 ? "준수" : "지연", gap: gap, rk: rk };
  }
  function inSite(r) { return S.site === "전체" ? true : r.s === S.site; }
  function goalOf(m, k) {
    var one = function (st) { var key = m + "|" + st + "|" + k, g = S.ov.goal[key]; if (g && g.v != null) return { v: g.v, src: "in" }; var kg = S.d && S.d.kg && S.d.kg[key]; if (kg != null) return { v: kg, src: "kpi" }; var p = S.ov.plan[key]; return p != null ? { v: p, src: "plan" } : null; };
    if (S.site !== "전체") return one(S.site);
    var a = one("동탄"), b = one("성남"); if (!a && !b) return null; return { v: (a ? a.v : 0) + (b ? b.v : 0), src: a && b && a.src === b.src ? a.src : "mix" };
  }
  function stat(list) {   // 출하 완료 목록 → 숫자
    var o = { n: list.length, acm: 0, rb: 0, ok: 0, ng: 0, rok: 0, rng: 0, conv: 0, sub: 0 };
    list.forEach(function (r) { var j = judge(r).j; if (r.r) { o.rb++; if (j === "준수") o.rok++; else if (j === "지연") o.rng++; } else { o.acm++; if (j === "준수") o.ok++; else if (j === "지연") o.ng++; } o.conv += COEF[tcls(r)] || 0; if (isSub(r)) o.sub++; });
    o.conv = n1(o.conv); o.pr = pct(o.ok, o.ok + o.ng); o.rpr = pct(o.rok, o.rok + o.rng); return o;
  }
  // 주간 보고 실적 기준일 = 이번 주 금요일 (월요일이면 지난주 금요일 · KPI관리 '실적 기준일'과 같은 생각)
  //  오늘 ~ 금요일 사이 출하 예정 장비는 그 주 실적으로 미리 셈 (출하 완료 체크가 되면 그대로 실적)
  function baseOf(t) { var w = dowOf(t); return w === 1 ? addY(t, -3) : addY(t, (5 - w + 7) % 7 - (w === 6 ? 7 : w === 0 ? 7 : 0)); }
  function cnt(r) { if (r.x) return true; var d = S.d; if (!d) return false; var b = baseOf(d.today); return r.d >= d.today && r.d <= b; }
  function isSub(r) { var v = String(r.v || "").trim(); return !!v && !/^(대체불가|-+|x)$/i.test(v) && !/홀드|업체\s*변경|우선장비아님/.test(v); }
  function diffOf(r) {   // KPI관리 이력과 다른 점
    if (r.x && r.kn) return "KPI관리 이력에 없습니다";
    if (r.x && r.kd === 0) return "KPI관리에서 완료 체크 전입니다";
    if (!r.x && r.kd === 1) return "KPI관리에는 완료로 되어 있습니다";
    if (r.x && r.kf) return "KPI관리 출하일 " + md(r.kf);
    if (r.x && r.ko && judge(r).j && r.ko !== judge(r).j) return "KPI관리 판정 " + r.ko;
    return "";
  }

  /* ───────── 그리기 ───────── */
  var root = null, API = null;
  function init(api) { API = api; if (api.onExcel) api.onExcel(excel); }
  function mount(el, api) {
    root = el; init(api);
    if (!S.d) { paintWait(); getData(false).then(function () { paint(); }); } else paint();
    return { refresh: function () { return getData(true).then(function () { paint(); }); } };
  }
  function paintWait() { if (!root) return; root.innerHTML = ""; var w = E("div", "wld"); w.appendChild(E("i")); w.appendChild(E("span", null, "Backlog로 직접 집계하는 중입니다")); root.appendChild(w); }
  // 자료 받기 (집계 상세 · 자체 집계 PPT 같이 씀) · 미리 계산한 결과면 먼저 주고 최신을 뒤에서 받아 S.onData로 알림
  var PEND = null;
  function getData(force) {
    if (S.d && !force) return Promise.resolve(S.d);
    if (PEND) return PEND;
    var t0 = Date.now(); if (API) API.status(force ? "Backlog로 다시 집계하는 중입니다" : "자체 집계를 받는 중입니다");
    PEND = API.call("getWeeklyOwn", [!!force]).then(function (d) {
      PEND = null;
      if (!d || d.error) { var msg = (d && d.error) || "자체 집계를 받지 못했습니다."; API.status(msg, true); if (!S.d) { if (root) { root.innerHTML = ""; var w = E("div", "wld"); w.appendChild(E("span", null, msg)); root.appendChild(w); } throw new Error(msg); } return S.d; }
      var first = !S.d; S.d = d; S.ov = d.ov || S.ov; if (!S.m) S.m = d.today.slice(0, 7);
      API.status("Backlog " + d.at + " 기준으로 집계했습니다 · " + ((Date.now() - t0) / 1000).toFixed(1) + "초" + (d.cached ? " · 미리 계산한 결과입니다" : ""));
      if (first && d.cached && !force) setTimeout(function () { getData(true).then(function () { if (root && root.isConnected) paint(); if (S.onData) S.onData(true); }, function () {}); }, 0);
      else if (force) API.notice(d.at + " Backlog로 다시 집계했습니다");
      return d;
    }, function (e) { PEND = null; var msg = (e && e.message) || "서버에 연결할 수 없습니다."; API.status(msg, true); if (!S.d) throw new Error(msg); return S.d; });
    return PEND;
  }

  function seg(opts, cur, on) { var g = E("div", "wo-seg"); g.setAttribute("role", "tablist"); opts.forEach(function (o) { var b = E("button", o === cur ? "on" : "", o); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", o === cur ? "true" : "false"); b.onclick = function () { on(o); }; g.appendChild(b); }); return g; }

  function paint() {
    var d = S.d; if (!d || !root) return;
    var sc = root.scrollTop; root.innerHTML = "";
    var wrap = E("div", "wo"); root.appendChild(wrap);
    var m = S.m, today = d.today, W = weeksOf(m), mE = monEnd(m + "-01"), curM = today.slice(0, 7) === m;
    var all = d.rows.filter(inSite), mon = all.filter(function (r) { return r.d.slice(0, 7) === m; });
    var shipped = mon.filter(cnt), left = mon.filter(function (r) { return !cnt(r); });
    var st = stat(shipped);

    // 머리 줄: 사업장 · 월 · 기준
    var top = E("div", "wo-top");
    top.appendChild(seg(["동탄", "성남", "전체"], S.site, function (o) { S.site = o; keep(); S.open = null; paint(); }));
    var mn = E("div", "wo-mon"), pv = E("button", "wo-arr", "이전 달"), nx = E("button", "wo-arr", "다음 달"); pv.type = nx.type = "button";
    var mm = E("b", null, m.slice(0, 4) + "년 " + +m.slice(5, 7) + "월");
    var mPrev = addY(m + "-01", -1).slice(0, 7), mNext = addY(mE, 1).slice(0, 7);
    pv.disabled = mPrev < d.y0.slice(0, 7); nx.disabled = mNext > today.slice(0, 7) && mNext > d.rows.reduce(function (a, r) { return r.d > a ? r.d : a; }, "").slice(0, 7);
    pv.onclick = function () { S.m = mPrev; S.open = null; paint(); }; nx.onclick = function () { S.m = mNext; S.open = null; paint(); };
    mn.appendChild(pv); mn.appendChild(mm); mn.appendChild(nx); top.appendChild(mn);
    top.appendChild(E("p", "wo-meta", "Backlog " + d.at + " 기준 · KPI관리와 같은 기준으로 직접 계산합니다" + (d.kpiOk ? "" : " · KPI관리 휴일 · 제조 외 일수를 읽지 못해 주말만 뺐습니다")));
    wrap.appendChild(top);

    // 핵심 숫자 줄
    var gs = W.map(function (w) { return goalOf(m, w.k); }), gSum = gs.reduce(function (a, g) { return a + (g ? g.v : 0); }, 0), gAny = gs.some(Boolean);
    var gAct = W.reduce(function (a, w, i) { return a + (gs[i] ? shipped.filter(function (r) { return r.d >= w.s && r.d <= w.e; }).length : 0); }, 0), gAll = gs.every(Boolean);
    var late = left.filter(function (r) { return r.d < today; }).length, expL = left.filter(function (r) { return r.d >= today && judge(r).j === "지연"; }).length;
    var hl = E("div", "wo-hl");
    var item = function (lab, big, unit, sub, cls) { var c = E("div", "wo-hi" + (cls ? " " + cls : "")); c.appendChild(E("span", "l", lab)); var b = E("div", "v"); b.appendChild(E("b", null, big)); if (unit) b.appendChild(E("small", null, unit)); c.appendChild(b); if (sub) c.appendChild(E("span", "s", sub)); hl.appendChild(c); };
    item(+m.slice(5, 7) + "월 출하 실적", String(st.n), "대", gAny ? (gAll ? "목표 " + gSum + "대" : "목표가 있는 주 " + gs.filter(Boolean).length + "개 · 목표 " + gSum + "대 · 실적 " + gAct + "대") + " · 달성률 " + pctT(pct(gAct, gSum)) : "목표를 넣으면 달성률이 나옵니다");
    item("ACM Work Day 준수율", st.pr == null ? "-" : pctT(st.pr), "", "준수 " + st.ok + " · 미준수 " + st.ng + "대", st.ng ? "bad" : "");
    item("단품로봇 출하", String(st.rb), "대", st.rb ? "준수 " + st.rok + " · 미준수 " + st.rng + "대" : "");
    item("환산 실적", String(st.conv), "대", "FULL SET 1 · EFEM · PROCESS 0.5 · 로봇 0.3");
    item("대체 출하", String(st.sub), "대", st.sub ? "대체 프로젝트로 출하한 장비입니다" : "");
    item(curM ? "남은 출하 예정" : "이 달 미출하", String(left.length), "대", (late ? "일정 지남 " + late + "대" : "") + (late && expL ? " · " : "") + (expL ? "Work Day 초과 예상 " + expL + "대" : ""), late || expL ? "warn" : "");
    wrap.appendChild(hl);

    // 주차별 표 + 그래프
    var g1 = E("section", "wo-sec wo-two");
    var left1 = E("div"); left1.appendChild(E("h3", null, "주차별 목표 · 실적"));
    var tb = E("table", "wo-tb wo-wk"), th = E("thead"), trh = E("tr");
    ["주차", "기간", "목표", "출하 실적", "ACM 준수", "ACM 미준수", "준수율", "달성률", "단품로봇", "환산", "대체"].forEach(function (h, i) { var c = E("th", i > 1 ? "n" : "", h); trh.appendChild(c); }); th.appendChild(trh); tb.appendChild(th);
    var tbo = E("tbody"), chartW = [];
    W.forEach(function (w, i) {
      var rs = shipped.filter(function (r) { return r.d >= w.s && r.d <= w.e; }), s2 = stat(rs), g = gs[i], fut = w.s > today, cur = today >= w.s && today <= w.e;
      var tr = E("tr", cur ? "cur" : fut ? "fut" : "");
      tr.appendChild(E("td", "k", w.k + "주" + (cur ? " · 이번 주" : "")));
      tr.appendChild(E("td", "p", md(w.s) + "~" + md(w.e)));
      var gc = E("td", "n g"); var gb = E("button", "wo-goal" + (g && g.src !== "in" ? " " + g.src : ""), g ? String(g.v) : "-"); gb.type = "button";
      if (S.site === "전체") { gb.disabled = true; gb.title = "사업장을 고르면 목표를 바꿀 수 있습니다"; } else { gb.title = (g && g.src === "kpi" ? "KPI관리 주차 목표입니다" : g && g.src === "plan" ? "그 주 처음 집계할 때 Backlog 출하 계획 대수입니다" : "직접 넣은 목표입니다") + " · 눌러서 바꿉니다"; gb.onclick = function () { goalEdit(gc, m, w.k, g); }; }
      gc.appendChild(gb); tr.appendChild(gc);
      var cells = fut ? ["", "", "", "", "", "", "", ""] : [s2.n, s2.ok, s2.ng, pctT(s2.pr), g && g.v ? pctT(pct(s2.n, g.v)) : "-", s2.rb, s2.conv, s2.sub];
      cells.forEach(function (v, k) { var c = E("td", "n" + (k === 2 && v ? " bad" : "") + (k === 0 ? " b" : ""), String(v)); tr.appendChild(c); });
      tbo.appendChild(tr); chartW.push({ l: w.k + "주", g: g ? g.v : null, a: fut ? null : s2.n, ok: fut ? null : s2.ok });
    });
    var trs = E("tr", "sum"); trs.appendChild(E("td", "k", "합계")); trs.appendChild(E("td", "p", md(m + "-01") + "~" + md(mE)));
    [gAny ? gSum : "-", st.n, st.ok, st.ng, pctT(st.pr), gAny && gSum ? pctT(pct(gAct, gSum)) : "-", st.rb, st.conv, st.sub].forEach(function (v, k) { trs.appendChild(E("td", "n" + (k === 3 && v ? " bad" : ""), String(v))); });
    tbo.appendChild(trs); tb.appendChild(tbo); left1.appendChild(tb);
    left1.appendChild(E("p", "wo-note", "목표는 직접 넣은 값, KPI관리 주차 목표, 그 주 처음 집계할 때(월요일 아침)의 Backlog 출하 계획 대수 순서로 씁니다. 점선 숫자가 자동으로 들어간 값이며, 눌러서 직접 바꿀 수 있습니다. 합계 달성률은 목표가 있는 주의 실적만 셉니다. 출하 실적은 Factory Out 완료 체크, 또는 출하일이 지났고 Packing 완료인 장비이며 TRACK은 뺍니다."));
    g1.appendChild(left1);
    var right1 = E("div", "wo-ch"); right1.appendChild(E("h3", null, "주차별 출하"));
    right1.appendChild(barChart(chartW, [{ k: "g", n: "목표", c: "goal" }, { k: "a", n: "출하 실적", c: "act" }, { k: "ok", n: "ACM 준수", c: "ok" }]));
    g1.appendChild(right1);
    wrap.appendChild(g1);

    // 올해 누적 · 월별
    var g2 = E("section", "wo-sec wo-two");
    var yr = all.filter(function (r) { return cnt(r) && r.d <= mE; }), ys = stat(yr);
    var lf2 = E("div"); lf2.appendChild(E("h3", null, "올해 누적 납기 준수 · " + d.y0.replace(/-/g, ".") + "부터 " + (curM ? "오늘" : md(mE)) + "까지"));
    var tb2 = E("table", "wo-tb"), h2 = E("tr"); ["구분", "누적 출하", "준수", "지연", "준수율", "목표", "Gap", "KPI 점수"].forEach(function (h, i) { h2.appendChild(E("th", i ? "n" : "", h)); }); var th2 = E("thead"); th2.appendChild(h2); tb2.appendChild(th2);
    var tb2b = E("tbody");
    [["ACM장비", ys.acm, ys.ok, ys.ng, ys.pr, 98, function (p) { return p >= 98 ? 25 : p >= 91 ? 18 : p >= 81 ? 12 : p >= 71 ? 6 : 0; }, 25], ["단품로봇", ys.rb, ys.rok, ys.rng, ys.rpr, 100, function (p) { return p >= 91 ? 5 : p >= 81 ? 3 : p >= 71 ? 1 : 0; }, 5]].forEach(function (a) {
      var tr = E("tr"); tr.appendChild(E("td", "k", a[0])); tr.appendChild(E("td", "n b", String(a[1]))); tr.appendChild(E("td", "n", String(a[2]))); tr.appendChild(E("td", "n" + (a[3] ? " bad" : ""), String(a[3])));
      tr.appendChild(E("td", "n b", pctT(a[4]))); tr.appendChild(E("td", "n", a[5] + "%")); var gp = a[4] == null ? null : n1(a[4] - a[5]); tr.appendChild(E("td", "n" + (gp != null && gp < 0 ? " bad" : ""), gp == null ? "-" : (gp > 0 ? "+" : "") + gp + "%p"));
      tr.appendChild(E("td", "n", a[4] == null ? "-" : a[6](a[4]) + " / " + a[7])); tb2b.appendChild(tr);
    });
    tb2.appendChild(tb2b); lf2.appendChild(tb2);
    // 월별 표
    var months = []; for (var mk = d.y0.slice(0, 7) < m.slice(0, 4) + "-01" ? m.slice(0, 4) + "-01" : d.y0.slice(0, 7); mk <= m; mk = addY(monEnd(mk + "-01"), 1).slice(0, 7)) months.push(mk);
    var cOk = 0, cNg = 0, cRo = 0, cRn = 0, mrows = months.map(function (k) {
      var s0 = k === months[0] ? d.y0 : k + "-01", e0 = monEnd(k + "-01"), rs = all.filter(function (r) { return cnt(r) && r.d >= s0 && r.d <= e0; }), s3 = stat(rs);
      cOk += s3.ok; cNg += s3.ng; cRo += s3.rok; cRn += s3.rng;
      return { l: +k.slice(5, 7) + "월", acm: s3.acm, rb: s3.rb, ok: s3.ok, ng: s3.ng, pr: s3.pr, cum: pct(cOk, cOk + cNg), rcum: pct(cRo, cRo + cRn) };
    });
    while (mrows.length > 1 && !mrows[0].acm && !mrows[0].rb) mrows.shift();   // 출하가 시작되기 전 달은 뺌 (동탄은 11월부터)
    var tb3 = E("table", "wo-tb wo-mo"), h3 = E("tr"); ["월", "ACM 출하", "로봇 출하", "ACM 준수", "ACM 지연", "월 준수율", "누적 준수율", "로봇 누적"].forEach(function (h, i) { h3.appendChild(E("th", i ? "n" : "", h)); }); var th3 = E("thead"); th3.appendChild(h3); tb3.appendChild(th3);
    var tb3b = E("tbody"); mrows.forEach(function (r) { var tr = E("tr"); tr.appendChild(E("td", "k", r.l)); [r.acm, r.rb, r.ok, r.ng, pctT(r.pr), pctT(r.cum), pctT(r.rcum)].forEach(function (v, k) { tr.appendChild(E("td", "n" + (k === 3 && v ? " bad" : "") + (k === 5 ? " b" : ""), String(v))); }); tb3b.appendChild(tr); }); tb3.appendChild(tb3b);
    var mwrap = E("div", "wo-scr"); mwrap.appendChild(tb3); lf2.appendChild(E("h3", "mt", "월별 출하 · ACM 준수")); lf2.appendChild(mwrap);
    g2.appendChild(lf2);
    var rt2 = E("div", "wo-ch"); rt2.appendChild(E("h3", null, "월별 출하 · ACM 누적 준수율"));
    rt2.appendChild(comboChart(mrows)); g2.appendChild(rt2);
    wrap.appendChild(g2);

    // 장비 목록 (금월)
    var g3 = E("section", "wo-sec");
    var hd3 = E("div", "wo-lh"); hd3.appendChild(E("h3", null, +m.slice(5, 7) + "월 장비"));
    var miss = shipped.filter(function (r) { return judge(r).j === "지연"; }), subs = mon.filter(isSub), dif = mon.filter(function (r) { return diffOf(r); });
    var F = [["all", "전체 " + mon.length], ["ship", "출하 " + shipped.length], ["miss", "미준수 " + miss.length], ["left", (curM ? "남은 출하 " : "미출하 ") + left.length], ["sub", "대체 프로젝트 " + subs.length], ["dif", "KPI관리와 다름 " + (dif.length + (d.kx || []).filter(function (x) { return x.d.slice(0, 7) === m; }).length)]];
    var fg = E("div", "wo-seg sm"); F.forEach(function (f) { var b = E("button", S.f === f[0] ? "on" : "", f[1]); b.type = "button"; b.onclick = function () { S.f = f[0]; S.open = null; paint(); }; fg.appendChild(b); }); hd3.appendChild(fg); g3.appendChild(hd3);
    var list = S.f === "ship" ? shipped : S.f === "miss" ? miss : S.f === "left" ? left : S.f === "sub" ? subs : S.f === "dif" ? dif : mon;
    var tb4 = E("table", "wo-tb wo-eq"), h4 = E("tr"); ["출하일", "주차", "PROJECT NO.", "TYPE", "사업장", "구분", "작업 시작", "작업일 / 표준", "제조 외", "판정", "대체 프로젝트", "비고"].forEach(function (h, i) { h4.appendChild(E("th", i === 7 || i === 8 ? "n" : "", h)); }); var th4 = E("thead"); th4.appendChild(h4); tb4.appendChild(th4);
    var tb4b = E("tbody");
    list.forEach(function (r) {
      var J = judge(r), rk = rkOf(r), key = norm(r.n), open = S.open === key, df = diffOf(r);
      var tr = E("tr", (r.x ? "" : "pl") + (open ? " op" : "")); tr.tabIndex = 0;
      tr.appendChild(E("td", "d", md(r.d) + " " + dw(r.d)));
      tr.appendChild(E("td", "c", wkOf(r.d) + "주"));
      var nc = E("td", "nm"); nc.appendChild(E("b", null, r.n)); if (r.u) nc.appendChild(E("em", "u", "긴급")); tr.appendChild(nc);
      var tt = E("td", "t", r.t); tt.title = r.t; tr.appendChild(tt);
      tr.appendChild(E("td", "c", r.s + (r.tm ? " · " + r.tm + "팀" : "")));
      tr.appendChild(E("td", "c", r.r ? "단품로봇" : "ACM"));
      tr.appendChild(E("td", "d", r.b ? md(r.b) : "-"));
      tr.appendChild(E("td", "n", r.w == null ? "-" : r.w + " / " + r.sd + "일"));
      tr.appendChild(E("td", "n" + (rk.src === "in" ? " in" : ""), rk.d ? rk.d + "일" : "-"));
      var jc = E("td", "c"); var badge = !r.x && cnt(r) ? (J.j === "지연" ? ["금요일 출하 예정 · " + J.gap + "일 지연", "warn"] : ["금요일까지 출하 예정", "pl"]) : !r.x ? (r.d < today ? ["일정 지남", "warn"] : J.j === "지연" ? ["초과 예상 " + J.gap + "일", "warn"] : ["출하 예정", "pl"]) : J.j === "준수" ? [J.gap < 0 ? Math.abs(J.gap) + "일 단축" : "표준", "ok"] : J.j === "지연" ? [J.gap + "일 지연", "bad"] : ["시작일 없음", "mu"];
      jc.appendChild(E("span", "wo-b " + badge[1], badge[0])); tr.appendChild(jc);
      var sbc = E("td", "sb", r.v || ""); if (r.v) sbc.title = r.v; tr.appendChild(sbc);
      var dfc = E("td", df ? "df" : "df why", df || whyOf(r)); tr.appendChild(dfc);
      var canEdit = r.w != null && (J.j === "지연" || rk.d || whyOf(r) || !r.x);
      if (canEdit) { tr.classList.add("o-ed"); tr.title = "눌러서 제조 외 일수와 지연 사유를 넣습니다"; tr.onclick = function () { S.open = open ? null : key; paint(); }; tr.onkeydown = function (e) { if (e.key === "Enter") tr.onclick(); }; }
      tb4b.appendChild(tr);
      if (open) tb4b.appendChild(rkEditor(r));
    });
    if (S.f === "dif") (d.kx || []).filter(function (x) { return x.d.slice(0, 7) === m; }).forEach(function (x) { var tr = E("tr", "pl"); tr.appendChild(E("td", "d", md(x.d) + " " + dw(x.d))); tr.appendChild(E("td", "c", wkOf(x.d) + "주")); var nc = E("td", "nm"); nc.appendChild(E("b", null, x.n)); tr.appendChild(nc); for (var i = 0; i < 8; i++) tr.appendChild(E("td")); tr.appendChild(E("td", "df", "KPI관리에는 완료인데 Backlog에 출하 기록이 없습니다")); tb4b.appendChild(tr); });
    if (!tb4b.childNodes.length) { var tr0 = E("tr"); var td0 = E("td", "z", "해당하는 장비가 없습니다."); td0.colSpan = 12; tr0.appendChild(td0); tb4b.appendChild(tr0); }
    tb4.appendChild(tb4b); var sw = E("div", "wo-scr"); sw.appendChild(tb4); g3.appendChild(sw);
    g3.appendChild(E("p", "wo-note", "작업일은 작업 시작일(프레임 입고, 로봇은 Module 작업)부터 출하일까지 주말 · 휴일을 뺀 날 수입니다. 표준은 PR 1~2 긴급 15일(로봇 8일), 일반 20일(EFEM · PROCESS · INDEX 15일, 로봇 10일)입니다. 작업일에서 제조 외 일수를 뺀 날이 표준 안이면 준수입니다. 제조 외 일수는 줄을 눌러 넣으며, 넣지 않으면 KPI관리 이력의 값을 씁니다."));
    wrap.appendChild(g3);
    root.scrollTop = sc;
  }

  function rkEditor(r) {
    var tr = E("tr", "wo-edr"), td = E("td"); td.colSpan = 12; tr.appendChild(td);
    var J = judge(r), rk = rkOf(r), box = E("div", "wo-edit");
    box.appendChild(E("p", null, r.n + " · 작업 " + r.w + "일 · 표준 " + r.sd + "일" + (rk.src === "kpi" ? " · 지금 제조 외 일수는 KPI관리 이력 값입니다" : rk.src === "in" ? " · 앱에서 넣은 값입니다" : "")));
    var a = E("label"); a.appendChild(E("span", null, "제조 외 일수")); var i1 = E("input"); i1.type = "number"; i1.min = 0; i1.max = 200; i1.value = rk.d || ""; i1.placeholder = "0"; a.appendChild(i1); box.appendChild(a);
    var b = E("label", "w"); b.appendChild(E("span", null, "지연 사유")); var i2 = E("input"); i2.type = "text"; i2.maxLength = 120; i2.value = whyOf(r); i2.placeholder = "예: 고객사 사양 변경으로 프레임 입고 후 대기"; b.appendChild(i2); box.appendChild(b);
    var sv = E("button", "pb pr", "저장"), cl = E("button", "pb", "닫기"), rs = E("button", "pb", "앱 값 지우기"); [sv, cl, rs].forEach(function (x) { x.type = "button"; });
    var msg = E("span", "m", "");
    function save(dv, wv) {
      sv.disabled = rs.disabled = true; msg.textContent = "저장하는 중입니다";
      API.call("setWeeklyOwn", [{ k: "rk", n: r.n, d: dv, w: wv }]).then(function (o) { if (!o || o.error) throw new Error((o && o.error) || "저장하지 못했습니다."); S.ov = o.ov; S.open = null; paint(); if (S.onData) S.onData(false); API.notice(r.n + " 제조 외 일수 · 사유를 저장했습니다"); }).catch(function (e) { sv.disabled = rs.disabled = false; msg.textContent = (e && e.message) || "저장하지 못했습니다."; msg.className = "o-m o-bad"; });
    }
    sv.onclick = function () { save(i1.value === "" ? null : +i1.value, i2.value); };
    rs.onclick = function () { save(null, ""); };
    cl.onclick = function () { S.open = null; paint(); };
    [i1, i2].forEach(function (x) { x.onkeydown = function (e) { e.stopPropagation(); if (e.key === "Enter") sv.onclick(); if (e.key === "Escape") cl.onclick(); }; x.onclick = function (e) { e.stopPropagation(); }; });
    var bt = E("div", "bt"); bt.appendChild(sv); if (S.ov.rk[norm(r.n)]) bt.appendChild(rs); bt.appendChild(cl); bt.appendChild(msg); box.appendChild(bt);
    td.appendChild(box); setTimeout(function () { try { i1.focus(); } catch (e) {} }, 30);
    return tr;
  }
  function goalEdit(td, m, k, g) {
    td.innerHTML = ""; var i = E("input", "wo-gin"); i.type = "number"; i.min = 0; i.max = 200; i.value = g ? g.v : ""; td.appendChild(i); i.focus(); i.select();
    var done = false;
    function fin(ok) {
      if (done) return; done = true;
      if (!ok) { paint(); return; }
      var v = i.value === "" ? null : +i.value, key = m + "|" + S.site + "|" + k;
      if (g && g.src !== "in" && v === g.v) { paint(); return; }
      i.disabled = true;
      API.call("setWeeklyOwn", [{ k: "goal", key: key, v: v }]).then(function (o) { if (!o || o.error) throw new Error((o && o.error) || "저장하지 못했습니다."); S.ov = o.ov; paint(); if (S.onData) S.onData(false); API.notice(+m.slice(5, 7) + "월 " + k + "주 " + S.site + " 목표를 " + (v == null ? "자동 값으로 되돌렸습니다" : v + "대로 저장했습니다")); }).catch(function (e) { API.status((e && e.message) || "저장하지 못했습니다.", true); paint(); });
    }
    i.onkeydown = function (e) { e.stopPropagation(); if (e.key === "Enter") fin(true); if (e.key === "Escape") fin(false); };
    i.onblur = function () { fin(true); };
  }

  /* ───────── 그래프 (SVG · 겹쳐 쌓지 않음) ───────── */
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(t, a) { var e = D.createElementNS(NS, t); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function niceMax(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), s = [1, 2, 2.5, 5, 10].map(function (x) { return x * p; }).filter(function (x) { return x >= v / 4; })[0]; return Math.ceil(v / s) * s; }
  function legend(items) { var l = E("div", "wo-lg"); items.forEach(function (it) { var s = E("span"); s.appendChild(E("i", it.c)); s.appendChild(D.createTextNode(it.n)); l.appendChild(s); }); return l; }
  function barChart(rows, ser) {
    var box = E("div", "wo-cv"), Wd = 460, Ht = 230, L = 30, R = 8, T = 16, B = 26;
    var mx = niceMax(Math.max.apply(null, rows.map(function (r) { return Math.max(r.g || 0, r.a || 0, r.ok || 0); }).concat([1])));
    var sv = svgEl("svg", { viewBox: "0 0 " + Wd + " " + Ht, role: "img", "aria-label": "주차별 목표와 출하 실적" });
    for (var i = 0; i <= 4; i++) { var v = mx / 4 * i, y = Ht - B - (Ht - B - T) * i / 4; sv.appendChild(svgEl("line", { x1: L, x2: Wd - R, y1: y, y2: y, "class": "o-gl" })); var tx = svgEl("text", { x: L - 6, y: y + 4, "text-anchor": "end", "class": "o-ax" }); tx.textContent = n1(v); sv.appendChild(tx); }
    var cw = (Wd - L - R) / rows.length, bw = Math.min(22, (cw - 14) / ser.length);
    rows.forEach(function (r, i) {
      var x0 = L + cw * i + (cw - bw * ser.length - 3 * (ser.length - 1)) / 2;
      ser.forEach(function (s, k) {
        var val = r[s.k]; if (val == null) return; var h = (Ht - B - T) * val / mx, x = x0 + k * (bw + 3), y = Ht - B - h;
        sv.appendChild(svgEl("rect", { x: x, y: y, width: bw, height: Math.max(h, val ? 1 : 0), rx: 3, "class": "o-b o-" + s.c }));
        if (!val && s.k !== "a") return; var t = svgEl("text", { x: x + bw / 2, y: y - 4, "text-anchor": "middle", "class": "o-vl" }); t.textContent = val; sv.appendChild(t);
      });
      var tl = svgEl("text", { x: L + cw * i + cw / 2, y: Ht - 8, "text-anchor": "middle", "class": "o-ax" }); tl.textContent = r.l; sv.appendChild(tl);
    });
    box.appendChild(sv); box.appendChild(legend(ser)); return box;
  }
  function comboChart(rows) {
    var box = E("div", "wo-cv"), Wd = 460, Ht = 230, L = 30, R = 38, T = 16, B = 26;
    var mx = niceMax(Math.max.apply(null, rows.map(function (r) { return Math.max(r.acm, r.rb); }).concat([1])));
    var sv = svgEl("svg", { viewBox: "0 0 " + Wd + " " + Ht, role: "img", "aria-label": "월별 출하와 ACM 누적 준수율" });
    var yv = function (v) { return Ht - B - (Ht - B - T) * v / mx; }, yp = function (p) { return Ht - B - (Ht - B - T) * p / 100; };
    for (var i = 0; i <= 4; i++) { var y = Ht - B - (Ht - B - T) * i / 4; sv.appendChild(svgEl("line", { x1: L, x2: Wd - R, y1: y, y2: y, "class": "o-gl" })); var t1 = svgEl("text", { x: L - 6, y: y + 4, "text-anchor": "end", "class": "o-ax" }); t1.textContent = n1(mx / 4 * i); sv.appendChild(t1); var t2 = svgEl("text", { x: Wd - R + 6, y: y + 4, "class": "o-ax" }); t2.textContent = (25 * i) + "%"; sv.appendChild(t2); }
    var cw = (Wd - L - R) / Math.max(1, rows.length), bw = Math.max(3, Math.min(12, (cw - 6) / 2)), pts = [];
    rows.forEach(function (r, i) {
      var x0 = L + cw * i + cw / 2 - bw - 1;
      [["acm", "act"], ["rb", "rb"]].forEach(function (s, k) { var v = r[s[0]]; if (!v) return; var y = yv(v); sv.appendChild(svgEl("rect", { x: x0 + k * (bw + 2), y: y, width: bw, height: Ht - B - y, rx: 2, "class": "o-b o-" + s[1] })); });
      if (r.cum != null) pts.push([L + cw * i + cw / 2, yp(r.cum), r.cum]);
      var tl = svgEl("text", { x: L + cw * i + cw / 2, y: Ht - 8, "text-anchor": "middle", "class": "o-ax" }); tl.textContent = r.l.replace("월", ""); sv.appendChild(tl);
    });
    if (pts.length > 1) sv.appendChild(svgEl("polyline", { points: pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "), "class": "o-ln" }));
    pts.forEach(function (p, i) { sv.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 3, "class": "o-dt" })); if (i === pts.length - 1) { var t = svgEl("text", { x: p[0], y: p[1] - 7, "text-anchor": "middle", "class": "o-vl" }); t.textContent = pctT(p[2]); sv.appendChild(t); } });
    box.appendChild(sv); box.appendChild(legend([{ n: "ACM 출하", c: "act" }, { n: "단품로봇 출하", c: "rb" }, { n: "ACM 누적 준수율", c: "lnk" }])); return box;
  }

  /* ───────── 엑셀 (화면과 같은 내용) ───────── */
  function excel() {
    var d = S.d; if (!d) return Promise.reject(new Error("자체 집계를 아직 받지 못했습니다."));
    var lib = window.ExcelJS ? Promise.resolve() : new Promise(function (res, rej) { var s = D.createElement("script"); s.src = "lib/exceljs.min.js?v=" + encodeURIComponent(window.PCX_V || ""); s.onload = function () { window.ExcelJS ? res() : rej(new Error("엑셀 도구를 불러오지 못했습니다.")); }; s.onerror = function () { rej(new Error("엑셀 도구를 불러오지 못했습니다.")); }; D.head.appendChild(s); });
    return lib.then(function () {
      var m = S.m, W = weeksOf(m), mE = monEnd(m + "-01"), today = d.today, all = d.rows.filter(inSite), mon = all.filter(function (r) { return r.d.slice(0, 7) === m; }), shipped = mon.filter(function (r) { return r.x; }), st = stat(shipped);
      var wb = new window.ExcelJS.Workbook(); wb.creator = "제조1-B"; wb.created = new Date();
      var F = "맑은 고딕", NAVY = "FF0B2A5B", LINE = "FFDDE2EC", SOFT = "FFF3F5FA", RED = "FFDC2626";
      var title = m.slice(0, 4) + "년 " + +m.slice(5, 7) + "월 " + S.site + " 주간 업무 보고 · 자체 집계";
      function sheet(name, head, rows, widths, opt) {
        opt = opt || {};
        var ws = wb.addWorksheet(name, { views: [{ showGridLines: false }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } } });
        var last = String.fromCharCode(64 + head.length);
        ws.mergeCells("A1:" + last + "1"); var c1 = ws.getCell("A1"); c1.value = opt.title || title; c1.font = { name: F, size: 15, bold: true, color: { argb: NAVY } }; ws.getRow(1).height = 28;
        ws.mergeCells("A2:" + last + "2"); var c2 = ws.getCell("A2"); c2.value = "Backlog " + d.today.replace(/-/g, ".") + " " + d.at + " 기준 · KPI관리와 같은 기준으로 직접 계산 · 제조1-B"; c2.font = { name: F, size: 9.5, color: { argb: "FF8A92A6" } };
        var r0 = 4, hr = ws.getRow(r0); hr.values = head; hr.height = 22;
        hr.eachCell(function (c) { c.font = { name: F, size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = { left: { style: "thin", color: { argb: "FF2A3552" } }, right: { style: "thin", color: { argb: "FF2A3552" } } }; });
        rows.forEach(function (rw, i) {
          var row = ws.getRow(r0 + 1 + i); row.height = 19; var sum = rw._sum;
          for (var k = 0; k < head.length; k++) {
            var v = rw[k], c = row.getCell(k + 1);
            c.value = v == null ? "" : v;
            if (opt.pct && opt.pct.indexOf(k) >= 0 && typeof v === "number") { c.value = v / 100; c.numFmt = "0.0%"; }
            c.font = { name: F, size: 10, bold: !!sum || k === 0, color: { argb: (opt.red && opt.red(rw, k)) ? RED : "FF141A2E" } };
            c.alignment = { vertical: "middle", horizontal: typeof v === "number" ? "right" : k === 0 || (opt.left && opt.left.indexOf(k) >= 0) ? "left" : "center", wrapText: true };
            if (sum) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEFF" } }; else if (i % 2) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SOFT } };
            c.border = { bottom: { style: "thin", color: { argb: sum ? NAVY : LINE } }, left: { style: "thin", color: { argb: LINE } }, right: { style: "thin", color: { argb: LINE } }, top: sum ? { style: "thin", color: { argb: NAVY } } : undefined };
          }
        });
        widths.forEach(function (w, i) { ws.getColumn(i + 1).width = w; });
        ws.views = [{ state: "frozen", ySplit: r0, showGridLines: false }];
        if (opt.filter && rows.length) ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0 + rows.length, column: head.length } };
        if (opt.note) { var nr = r0 + rows.length + 2; ws.mergeCells("A" + nr + ":" + last + nr); var cn = ws.getCell("A" + nr); cn.value = opt.note; cn.font = { name: F, size: 9.5, color: { argb: "FF5A6378" } }; cn.alignment = { wrapText: true, vertical: "top" }; ws.getRow(nr).height = 42; }
        ws.headerFooter.oddFooter = "&L&8제조1-B · 자체 집계&R&8&P / &N";
        return ws;
      }
      // 1) 주차별
      var gs = W.map(function (w) { return goalOf(m, w.k); }), gSum = gs.reduce(function (a, g) { return a + (g ? g.v : 0); }, 0), gAny = gs.some(Boolean);
      var wr = W.map(function (w, i) { var fut = w.s > today, s2 = stat(shipped.filter(function (r) { return r.d >= w.s && r.d <= w.e; })), g = gs[i]; return [w.k + "주", md(w.s) + "~" + md(w.e), g ? g.v : "", fut ? "" : s2.n, fut ? "" : s2.ok, fut ? "" : s2.ng, fut || s2.pr == null ? "" : s2.pr, fut || !(g && g.v) ? "" : pct(s2.n, g.v), fut ? "" : s2.rb, fut ? "" : s2.conv, fut ? "" : s2.sub, g ? (g.src === "in" ? "직접 입력" : g.src === "kpi" ? "KPI관리 주차 목표" : g.src === "plan" ? "주 시작 출하 계획" : "섞임") : ""]; });
      var gAct = W.reduce(function (a, w, i) { return a + (gs[i] ? shipped.filter(function (r) { return r.d >= w.s && r.d <= w.e; }).length : 0); }, 0);
      var sr = ["합계", md(m + "-01") + "~" + md(mE), gAny ? gSum : "", st.n, st.ok, st.ng, st.pr == null ? "" : st.pr, gAny && gSum ? pct(gAct, gSum) : "", st.rb, st.conv, st.sub, ""]; sr._sum = 1; wr.push(sr);
      sheet("주차별", ["주차", "기간", "목표", "출하 실적", "ACM 준수", "ACM 미준수", "ACM 준수율", "달성률", "단품로봇", "환산 실적", "대체 출하", "목표 기준"], wr, [9, 14, 8, 10, 10, 11, 11, 9, 10, 10, 10, 18], { pct: [6, 7], red: function (rw, k) { return k === 5 && rw[5] > 0; }, note: "목표는 직접 넣은 값, KPI관리 주차 목표, 그 주 처음 집계할 때(월요일 아침)의 Backlog 출하 계획 대수 순서로 씁니다. 합계 달성률은 목표가 있는 주의 실적만 셉니다. 출하 실적은 Factory Out 완료 체크, 또는 출하일이 지났고 Packing 완료인 장비이며 TRACK은 뺍니다. 환산: FULL SET 1 · EFEM · PROCESS 0.5 · 단품로봇 0.3입니다." });
      // 2) 올해 누적 · 월별
      var yr = stat(all.filter(function (r) { return cnt(r) && r.d <= mE; }));
      var ks = function (p) { return p == null ? "" : (p >= 98 ? 25 : p >= 91 ? 18 : p >= 81 ? 12 : p >= 71 ? 6 : 0) + " / 25"; }, kr = function (p) { return p == null ? "" : (p >= 91 ? 5 : p >= 81 ? 3 : p >= 71 ? 1 : 0) + " / 5"; };
      var yrows = [["ACM장비", yr.acm, yr.ok, yr.ng, yr.pr == null ? "" : yr.pr, 98, yr.pr == null ? "" : n1(yr.pr - 98), ks(yr.pr)], ["단품로봇", yr.rb, yr.rok, yr.rng, yr.rpr == null ? "" : yr.rpr, 100, yr.rpr == null ? "" : n1(yr.rpr - 100), kr(yr.rpr)]];
      var ws2 = sheet("올해 누적 · 월별", ["구분", "누적 출하", "준수", "지연", "준수율", "목표", "Gap(%p)", "KPI 점수"], yrows, [12, 11, 9, 9, 10, 9, 10, 11], { pct: [4, 5], red: function (rw, k) { return (k === 3 && rw[3] > 0) || (k === 6 && rw[6] < 0); }, title: m.slice(0, 4) + "년 " + S.site + " 올해 누적 납기 준수 · " + d.y0.replace(/-/g, ".") + "부터 " + (today.slice(0, 7) === m ? "오늘" : md(mE)) + "까지" });
      var months = []; for (var mk = d.y0.slice(0, 7) < m.slice(0, 4) + "-01" ? m.slice(0, 4) + "-01" : d.y0.slice(0, 7); mk <= m; mk = addY(monEnd(mk + "-01"), 1).slice(0, 7)) months.push(mk);
      var r1 = 10, hh = ws2.getRow(r1); hh.values = ["월", "ACM 출하", "로봇 출하", "ACM 준수", "ACM 지연", "월 준수율", "누적 준수율", "로봇 누적"]; hh.eachCell(function (c) { c.font = { name: F, size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } }; c.alignment = { horizontal: "center", vertical: "middle" }; });
      var co = 0, cn = 0, ro = 0, rn = 0, ml = months.map(function (k) { var s0 = k === months[0] ? d.y0 : k + "-01", s3 = stat(all.filter(function (r) { return cnt(r) && r.d >= s0 && r.d <= monEnd(k + "-01"); })); co += s3.ok; cn += s3.ng; ro += s3.rok; rn += s3.rng; return { k: k, s3: s3, cum: co + cn ? co / (co + cn) : "", rcum: ro + rn ? ro / (ro + rn) : "" }; });
      while (ml.length > 1 && !ml[0].s3.n) ml.shift();
      ml.forEach(function (o, i) { var s3 = o.s3, row = ws2.getRow(r1 + 1 + i); row.values = [+o.k.slice(5, 7) + "월", s3.acm, s3.rb, s3.ok, s3.ng, s3.pr == null ? "" : s3.pr / 100, o.cum, o.rcum]; row.eachCell({ includeEmpty: true }, function (c, ci) { c.font = { name: F, size: 10, bold: ci === 1 || ci === 7, color: { argb: ci === 5 && s3.ng ? RED : "FF141A2E" } }; c.alignment = { horizontal: ci === 1 ? "left" : "right", vertical: "middle" }; if (ci >= 6) c.numFmt = "0.0%"; c.border = { bottom: { style: "thin", color: { argb: LINE } } }; if (i % 2) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SOFT } }; }); });
      ws2.mergeCells("A9:H9"); var c9 = ws2.getCell("A9"); c9.value = "월별 출하 · ACM 준수"; c9.font = { name: F, size: 12, bold: true, color: { argb: NAVY } };
      // 3) 장비 목록 (이 달)
      var eq = mon.map(function (r) { var J = judge(r), rk = rkOf(r); var jt = !r.x && cnt(r) ? "출하 예정(금요일까지 실적에 포함)" + (J.j === "지연" ? " · " + J.gap + "일 지연" : "") : !r.x ? (r.d < today ? "일정 지남" : J.j === "지연" ? "초과 예상 " + J.gap + "일" : "출하 예정") : J.j === "준수" ? (J.gap < 0 ? Math.abs(J.gap) + "일 단축" : "표준") : J.j === "지연" ? J.gap + "일 지연" : "시작일 없음"; return [md(r.d) + " " + dw(r.d), wkOf(r.d) + "주", r.n + (r.u ? " (긴급)" : ""), r.t, r.s + (r.tm ? " · " + r.tm + "팀" : ""), r.r ? "단품로봇" : "ACM", r.b ? md(r.b) : "", r.w == null ? "" : r.w, r.sd, rk.d || "", jt, r.v || "", diffOf(r) || whyOf(r)]; });
      sheet(+m.slice(5, 7) + "월 장비", ["출하일", "주차", "PROJECT NO.", "TYPE", "사업장", "구분", "작업 시작", "작업일", "표준", "제조 외", "판정", "대체 프로젝트", "비고 · 지연 사유"], eq, [11, 7, 24, 20, 12, 9, 10, 8, 7, 8, 13, 26, 36], { filter: 1, left: [2, 3, 11, 12], red: function (rw, k) { return k === 10 && /지연|지남|초과/.test(rw[10]); }, note: "작업일은 작업 시작일(프레임 입고, 로봇은 Module 작업)부터 출하일까지 주말 · 휴일을 뺀 날 수입니다. 작업일에서 제조 외 일수를 뺀 날이 표준 안이면 준수입니다. 출하일이 비어 있는 '출하 예정'은 Backlog 계획 날짜입니다." });
      // 4) KPI관리와 다른 장비
      var dif = mon.filter(function (r) { return diffOf(r); }).map(function (r) { return [md(r.d) + " " + dw(r.d), r.n, r.t, r.x ? "출하 완료" : "미출하", diffOf(r)]; }).concat((d.kx || []).filter(function (x) { return x.d.slice(0, 7) === m; }).map(function (x) { return [md(x.d) + " " + dw(x.d), x.n, "", "Backlog 기록 없음", "KPI관리에는 완료인데 Backlog에 출하 기록이 없습니다"]; }));
      if (dif.length) sheet("KPI관리와 다른 장비", ["출하일", "PROJECT NO.", "TYPE", "Backlog", "다른 점"], dif, [11, 26, 20, 13, 44], { left: [1, 2, 4] });
      return wb.xlsx.writeBuffer().then(function (buf) {
        var name = "주간업무보고_자체집계_" + S.site + "_" + m.replace("-", "") + "_" + d.today.slice(5).replace("-", "") + ".xlsx";
        var u = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })), a = D.createElement("a"); a.href = u; a.download = name; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 2000);
        return name;
      });
    });
  }

  /* ───────── 주간 보고 PPT 숫자 (KPI관리 '주간업무보고(기구)'와 같은 모양 · 동탄 · 이번 달 · 오늘까지) ───────── */
  function report() {
    var d = S.d; if (!d) return null;
    var today = d.today, base = baseOf(today), m = base.slice(0, 7);
    if (m > today.slice(0, 7)) { m = today.slice(0, 7); base = monEnd(m + "-01"); }   // 금요일이 다음 달이면 이번 달 말일까지
    var W = weeksOf(m), mE = monEnd(m + "-01"), wk = wkOf(base), cw = W[wk - 1] || W[0], yr = m.slice(0, 4);
    var site = function (r) { return r.s === "동탄"; }, mon = d.rows.filter(function (r) { return r.d.slice(0, 7) === m; });
    var dtM = mon.filter(site), shipped = dtM.filter(cnt), st = stat(shipped);
    var gOf = function (k) { var key = m + "|동탄|" + k, g = S.ov.goal[key]; if (g && g.v != null) return g.v; if (d.kg && d.kg[key] != null) return d.kg[key]; var p = S.ov.plan[key]; return p != null ? p : null; };
    var weeks = W.map(function (w) { var fut = w.s > base, s2 = stat(shipped.filter(function (r) { return r.d >= w.s && r.d <= w.e; })), g = gOf(w.k); return { v: [w.k + "주", md(w.s) + "~" + md(w.e), g, fut ? null : s2.n, fut ? null : s2.ok, fut ? null : s2.ng, fut || s2.pr == null ? "-" : s2.pr / 100], t: [] }; });
    var gSum = W.reduce(function (a, w) { var g = gOf(w.k); return a + (g || 0); }, 0), anyG = W.some(function (w) { return gOf(w.k) != null; });
    weeks.push({ v: ["합계", md(m + "-01") + "~" + md(mE), anyG ? gSum : null, st.n, st.ok, st.ng, st.pr == null ? "-" : st.pr / 100], t: [] });
    var wkAct = stat(shipped.filter(function (r) { return r.d >= cw.s && r.d <= cw.e; })).n;
    var card = { val: ["동탄 사업부", anyG ? gSum : null, st.n, anyG && gSum ? st.n / gSum : null, st.ok, st.ng, st.pr == null ? null : st.pr / 100, wkAct, st.rb, st.conv] };
    // TYPE별 PO 대수 · 환산
    var tyOf = function (list) { var o = { "FULL SET": 0, EFEM: 0, PROCESS: 0, "단품로봇": 0 }; list.forEach(function (r) { o[tcls(r)]++; }); var po = o["FULL SET"] + o.EFEM + o.PROCESS + o["단품로봇"], cv = o["FULL SET"] + (o.EFEM + o.PROCESS) * .5 + o["단품로봇"] * .3; return ["", o["FULL SET"], o.EFEM, o.PROCESS, o["단품로봇"], po, n1(cv)]; };
    var allM = mon.filter(cnt), allY = d.rows.filter(function (r) { return cnt(r) && r.d <= mE; });
    var tDt = tyOf(shipped);
    // 올해 누적 (KPI관리와 같이 전 사업장 · 이번 달 말까지)
    var ys = stat(allY), sc = function (p, a) { return p == null ? "-" : (a ? (p >= 98 ? 25 : p >= 91 ? 18 : p >= 81 ? 12 : p >= 71 ? 6 : 0) + "/25" : (p >= 91 ? 5 : p >= 81 ? 3 : p >= 71 ? 1 : 0) + "/5"); };
    var tot = { acm: ["ACM장비", ys.acm, ys.ok, ys.ng, ys.pr == null ? "-" : ys.pr / 100, .98, ys.pr == null ? "-" : ys.pr / 100 - .98, sc(ys.pr, 1)], rb: ["단품로봇", ys.rb, ys.rok, ys.rng, ys.rpr == null ? "-" : ys.rpr / 100, 1, ys.rpr == null ? "-" : ys.rpr / 100 - 1, sc(ys.rpr, 0)] };
    // 월별 (전 사업장)
    var monR = [], co = 0, cn = 0, ro = 0, rn = 0;
    for (var mk = yr + "-01"; mk <= m; mk = addY(monEnd(mk + "-01"), 1).slice(0, 7)) {
      var s0 = mk === yr + "-01" ? d.y0 : mk + "-01", s3 = stat(d.rows.filter(function (r) { return cnt(r) && r.d >= s0 && r.d <= monEnd(mk + "-01"); }));
      co += s3.ok; cn += s3.ng; ro += s3.rok; rn += s3.rng;
      monR.push([+mk.slice(5, 7) + "월", s3.acm, s3.rb, s3.n, s3.ok, s3.ng, s3.pr == null ? "-" : s3.pr / 100, co + cn ? co / (co + cn) : "-", ro + rn ? ro / (ro + rn) : "-"]);
    }
    // TRACK (따로 · 전 사업장)
    var tk = (d.trk || []).filter(function (t) { return t[0].slice(0, 7) === m; }), trk = ["TRACK", tk.length, tk.filter(function (t) { return t[2]; }).length];
    // 미준수 · 출하 · 남은 출하 (동탄)
    var miss = shipped.filter(function (r) { return !r.r && judge(r).j === "지연"; }).map(function (r) { var J = judge(r); return { site: "동탄", n: r.n, t: r.t, d: r.d, gap: J.gap + "일 지연", why: whyOf(r) }; });
    var ship = shipped.map(function (r) { var J = judge(r); return { site: "동탄", n: r.n, t: r.t, d: r.d, ok: J.j, gap: J.j === "지연" ? J.gap + "일 지연" : J.j === "준수" ? (J.gap < 0 ? Math.abs(J.gap) + "일 단축" : "표준") : "", why: whyOf(r) }; });
    var next = dtM.filter(function (r) { return !cnt(r); }).map(function (r) { return { site: "동탄", n: r.n, t: r.t, in: r.b, d: r.d, wd: r.w, std: r.sd, rk: rkOf(r).d || 0 }; });
    var conv = function (a) { return "FULL " + a[1] + "·EFEM " + n1(a[2] * .5) + "·PROC " + n1(a[3] * .5) + (a[4] ? "·로봇 " + n1(a[4] * .3) : ""); };
    return { own: 1, src: "own", at: d.at, today: today, month: m + "-01", wk: wk, wkRange: md(cw.s) + "~" + md(cw.e), base: base, pre: dtM.filter(function (r) { return !r.x && cnt(r); }).length, auth: d.auth || {},
      card: card, cards: { dt: card }, weeks: { head: [], rows: weeks }, tot: tot, mon: monR, type: { dt: tDt, sum: tyOf(allM), cum: tyOf(allY) }, s3: conv(tDt), track: trk, trackPlan: 1,
      miss: miss, missAll: miss, ship: ship, next: next.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }) };
  }
  function onData(fn) { S.onData = fn; }

  window.WRO = { mount: mount, init: init, data: getData, report: report, onData: onData, _S: S, _weeks: weeksOf, _judge: judge };
})();
