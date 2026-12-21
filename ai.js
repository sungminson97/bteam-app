/* 제조1-B PC · AI 비서 (2026-12-19)
 *  · 앱 자료(장비 목록 · 장비 배정 · 부적합 · 연차 · 전자결재 근태 · 로그인한 사람)로 답하는 질문 창 · 숫자는 서버 코드가 세고 AI는 정리만 함 (AiApp.gs aiAsk)
 *  · B팀원 모두 (2026-12-19 전체 공개 · 서버에서도 확인)
 *  · 질문 1번 = 서버 요청 1번 · 이 파일은 처음 열 때만 받음 (앱 시작 속도와 무관)
 *  · 대화는 이 탭에만 (창을 닫으면 지움) · 최근 질문 8개는 이 PC에 기억 */
(function () {
  "use strict";
  var D = document;
  function E(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function q(s, r) { return (r || D).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  var WDK = "일월화수목금토";
  function now2() { var d = new Date(); return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + WDK[d.getDay()] + ")"; }
  function hm(d) { d = d || new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function whenTxt(t) { var d = new Date(t), n = new Date(); var same = d.toDateString() === n.toDateString(); var y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1).toDateString() === d.toDateString(); return (same ? "오늘 " : y ? "어제 " : (d.getMonth() + 1) + "/" + d.getDate() + " ") + hm(d); }

  var CSS = [
    "#pcai{position:fixed;top:64px;bottom:10px;right:10px;left:278px;z-index:29;display:flex;flex-direction:column;background-color:var(--pcbg);color:var(--pcink);opacity:0;transform:translateY(8px);transition:opacity .2s,transform .24s cubic-bezier(.2,.7,.2,1)}",
    "#pcai.on{opacity:1;transform:none}",
    "#pcai .aih{display:flex;align-items:center;gap:12px;padding:12px 26px;border-bottom:1px solid var(--pcline2);background:color-mix(in srgb,var(--pcbg) 88%,transparent);flex:none}",
    "#pcai .aih b{font-size:20px;font-weight:800;letter-spacing:-.035em}",
    "#pcai .aih span{font-size:12.5px;color:var(--pcsub)}",
    "#pcai .aih .sp{flex:1}",
    "#pcai .aih .pseg{margin-left:8px}",
    "#pcai .nf{flex:1;min-height:0;display:none;position:relative;padding:0 0 76px}",
    "html.pctmin #pcai .nf{padding-bottom:0}",
    "#pcai .nf iframe{width:100%;height:100%;border:0;display:block;background:transparent}",
    "#pcai .nf .nl{position:absolute;left:0;right:0;top:40%;text-align:center;font-size:13.5px;color:var(--pcmute)}",
    "#pcai .aib{all:unset;cursor:pointer;align-self:center;height:30px;padding:0 13px;border-radius:8px;border:1px solid var(--pcline);font-size:12.5px;font-weight:700;color:var(--pcsub)}",
    "#pcai .aib:hover{background:var(--pcsoft);color:var(--pcink)}",
    "#pcai .aib:focus-visible{outline:2px solid var(--pcacc);outline-offset:2px}",
    "#pcai .aib.nw{height:34px;padding:0 18px;border:0;border-radius:999px;font-size:13.5px;font-weight:800;color:#fff;background:linear-gradient(120deg,#4F8CFF,#8a6bff);box-shadow:0 8px 20px -10px rgba(110,110,255,.9)}",
    "#pcai .aib.nw:hover{filter:brightness(1.08);background:linear-gradient(120deg,#4F8CFF,#8a6bff);color:#fff}",
    "#pcai .aib.nw:focus-visible{outline:2px solid var(--pcink);outline-offset:2px}",
    "#pcai .aiw{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}",
    "#pcai .aig{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:56px;padding:28px 40px 0;box-sizing:border-box;min-height:100%}",
    "#pcai .cv{display:flex;flex-direction:column;min-width:0}",
    "#pcai .ld h2{margin:0;font-size:24px;font-weight:800;letter-spacing:-.04em;display:inline-block;background:linear-gradient(90deg,#4F8CFF,#7d84ff 25%,#9B7BFF 50%,#c48bff 75%,#4F8CFF);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:2px;animation:aiHue 9s ease-in-out infinite alternate}",
    "@keyframes aiHue{0%{background-position:0% 50%}100%{background-position:100% 50%}}",   /* 2026-12-19 인사말 색이 천천히 흐름 (윈도우 애니메이션을 꺼도 보이게 · 아주 느리게) */
    "#pcai .ld p{margin:8px 0 0;color:var(--pcsub);font-size:13.5px;line-height:1.6}",
    "#pcai .ms{flex:1;padding:30px 0 18px;display:flex;flex-direction:column;gap:34px}",
    "#pcai .tn{display:grid;grid-template-columns:34px minmax(0,1fr);column-gap:6px}#pcai .tn>.no{font-size:13px;font-weight:700;color:var(--pcmute);font-variant-numeric:tabular-nums;padding-top:3px}#pcai .qq{font-size:18px;font-weight:800;letter-spacing:-.03em;line-height:1.45;white-space:pre-wrap;word-break:break-word;margin-bottom:10px}",
    "#pcai .aa{font-size:14.5px;line-height:1.7;min-width:0}",
    "#pcai .who{display:inline-block;font-size:12.5px;font-weight:800;letter-spacing:-.01em;background:linear-gradient(90deg,#4F8CFF,#9B7BFF);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:8px}#pcai .who+small{font-size:12px;color:var(--pcmute);margin-left:8px}#pcai .stp{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:5px}#pcai .stp li{display:flex;align-items:center;gap:9px;font-size:13px;color:var(--pcsub);line-height:1.5;padding:0;border:0;margin:0}#pcai .stp li i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--pcok)}#pcai .stp li.run i{background:#9B7BFF;animation:aiB 1s ease-in-out infinite}#pcai .stp li.run span{color:#b3a2ff}#pcai .stp li b{font-weight:650;color:var(--pcink)}#pcai .stp li em{margin-left:auto;font-style:normal;font-size:12px;color:var(--pcmute);font-variant-numeric:tabular-nums}#pcai .ttl{font-size:17.5px;font-weight:800;letter-spacing:-.03em;line-height:1.5;margin:2px 0 10px}#pcai .ft2{display:flex;gap:14px;align-items:center;margin-top:12px;font-size:12px;color:var(--pcmute)}",
    "#pcai .aa p{margin:0 0 10px;word-break:keep-all;overflow-wrap:anywhere}",
    "#pcai .aa b{font-weight:750}",
    "#pcai .aa .tw{overflow-x:auto;margin:6px 0 12px}",
    "#pcai .aa table{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}",
    "#pcai .aa th{text-align:left;font-size:12px;font-weight:700;color:var(--pcsub);padding:0 12px 8px 0;border-bottom:1px solid var(--pcline);white-space:nowrap}",
    "#pcai .aa td{padding:9px 12px 9px 0;border-bottom:1px solid var(--pcline2);vertical-align:top}",
    "#pcai .aa td:first-child{font-weight:750;white-space:nowrap}",
    "#pcai .pl{display:inline-block;margin-left:6px;font-size:11.5px;font-weight:750;padding:1px 8px;border-radius:999px;background:var(--pcsoft);color:var(--pcsub)}",
    "#pcai .pl.r{background:var(--pcbadS);color:var(--pcbad)}",
    "#pcai .pl.w{background:var(--pcwarnS);color:var(--pcwarn)}",
    "#pcai .src{font-size:12px;color:var(--pcmute)}",
    "#pcai .nx{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
    "#pcai .nx button{all:unset;cursor:pointer;font-size:12.5px;color:var(--pcsub);border:1px solid var(--pcline);border-radius:999px;padding:5px 12px}",
    "#pcai .nx button:hover{color:var(--pcink);background:var(--pcsoft)}",
    "#pcai .nx button:focus-visible{outline:2px solid var(--pcacc);outline-offset:2px}",
    "#pcai .er{color:var(--pcbad);font-size:13.5px}",
    "#pcai .fxb{display:flex;align-items:center;gap:8px;margin-top:12px}",
    "#pcai .fxb button{all:unset;cursor:pointer;font-size:12.5px;font-weight:750;color:var(--pcacc);background:var(--pcaccS);border-radius:999px;padding:6px 14px}",
    "#pcai .fxb button:hover{filter:brightness(1.1)}",
    "#pcai .fxb button[disabled]{cursor:default;opacity:.6}",
    "#pcai .fxb button.ok{color:var(--pcok);background:var(--pcokS)}",
    "#pcai .fxb button:focus-visible{outline:2px solid var(--pcacc);outline-offset:2px}",
    "#pcai .fxb small{font-size:12px;color:var(--pcmute)}",
    "#pcai .wt{display:none}",
    "#pcai .wt i{display:none}",
    "@keyframes aiB{50%{opacity:.25}}",
    /* 2026-12-20 AI 비서를 열 때 위에서부터 부드럽게 (인사말 → 설명 → 입력 칸 · 오른쪽 목록 차례로) · 윈도우 애니메이션을 꺼도 보이게 */
    "@keyframes aiUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
    "@keyframes aiFd{from{opacity:0}to{opacity:1}}",
    "#pcai.in .ld h2{animation:aiUp .6s cubic-bezier(.2,.7,.2,1) both,aiHue 9s ease-in-out .6s infinite alternate}",
    "#pcai.in .ld p{animation:aiUp .6s cubic-bezier(.2,.7,.2,1) .12s both}",
    "#pcai.in2 .ms>.tn{animation:aiFd .45s ease both}",
    "#pcai .aa .aicar{display:inline-block;width:2px;height:1.05em;margin-left:2px;vertical-align:-.15em;border-radius:1px;background:currentColor;opacity:.7;animation:aiBl .9s steps(1) infinite}",
    "@keyframes aiBl{50%{opacity:0}}",
    "#pcai .aa .tyh{opacity:0;transform:translateY(6px)}",
    "#pcai .aa .tys{transition:opacity .38s ease,transform .45s cubic-bezier(.2,.7,.2,1);opacity:1;transform:none}",
    "@media (prefers-reduced-motion:reduce){#pcai .aa .tys{transition:none}}",
    "#pcai.in .ip{animation:aiUp .6s cubic-bezier(.2,.7,.2,1) .22s both}",
    "#pcai.in .sd>*{animation:aiUp .55s cubic-bezier(.2,.7,.2,1) both}",
    "#pcai.in .sd>*:nth-child(1){animation-delay:.18s}#pcai.in .sd>*:nth-child(2){animation-delay:.18s}#pcai.in .sd>*:nth-child(3){animation-delay:.24s}#pcai.in .sd>*:nth-child(4){animation-delay:.24s}#pcai.in .sd>*:nth-child(5){animation-delay:.3s}#pcai.in .sd>*:nth-child(6){animation-delay:.3s}#pcai.in .sd>*:nth-child(7){animation-delay:.36s}#pcai.in .sd>*:nth-child(8){animation-delay:.36s}#pcai.in .sd>*:nth-child(n+9){animation-delay:.42s}",
    "@media (prefers-reduced-motion:reduce){#pcai,#pcai .wt i{transition:none;animation:none}}",
    "html.pctmin #pcai .ip{padding-bottom:22px}",
    "#pcai .ip{position:sticky;bottom:0;padding:12px 0 84px;background:linear-gradient(180deg,transparent,var(--pcbg) 30%)}",
    "#pcai .bx{display:flex;align-items:flex-end;gap:10px;border:1.5px solid transparent;border-radius:16px;padding:10px 10px 10px 16px;background:linear-gradient(var(--pcpane),var(--pcpane)) padding-box,linear-gradient(100deg,#4F8CFF,#9B7BFF 60%,#c48bff) border-box;box-shadow:0 18px 40px -26px rgba(79,140,255,.55)}",
    "#pcai .bx:focus-within{box-shadow:0 0 0 4px rgba(124,132,255,.16),0 18px 40px -26px rgba(79,140,255,.55)}",
    "#pcai textarea{flex:1;resize:none;border:0;outline:0;background:transparent;color:var(--pcink);font:inherit;font-size:14.5px;line-height:1.55;padding:6px 0;max-height:160px;min-height:24px}",
    "#pcai textarea::placeholder{color:var(--pcmute)}",
    "#pcai .go{all:unset;cursor:pointer;background:linear-gradient(120deg,#4F8CFF,#8a6bff);color:#fff;font-weight:800;font-size:13.5px;padding:9px 18px;border-radius:999px;box-shadow:0 6px 16px -8px rgba(110,110,255,.8)}",
    "#pcai .go[disabled]{opacity:.45;cursor:default}",
    "#pcai .go:focus-visible{outline:2px solid var(--pcink);outline-offset:2px}",
    "#pcai .ft{font-size:11.5px;color:var(--pcmute);margin-top:8px}",
    "#pcai .sd{padding:6px 6px 24px 0;position:sticky;top:28px;align-self:start;max-height:calc(var(--aiH,640px) - 56px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}",
    "#pcai .sd h3{margin:0 0 4px;font-size:12px;font-weight:700;color:var(--pcmute)}",
    "#pcai .sd ul{list-style:none;margin:0 0 22px;padding:0}",
    "#pcai .sd li{padding:0;margin:0;border:0;border-bottom:1px solid var(--pcline2);font-size:inherit;line-height:inherit}",
    "#pcai .sd li:last-child{border-bottom:0}",
    "#pcai .sd li button{all:unset;cursor:pointer;display:block;width:100%;box-sizing:border-box;font-size:13.5px;color:var(--pcsub);padding:7px 0;line-height:1.45}",
    "#pcai .sd li button:hover{color:var(--pcink)}",
    "#pcai .sd li button:focus-visible{outline:2px solid var(--pcacc);outline-offset:2px}",
    "#pcai .sd li button[disabled]{cursor:default;opacity:.5}",
    "#pcai .sd li small{display:block;font-size:11.5px;color:var(--pcmute);margin-top:2px}",
    "#pcai .sd .z{font-size:12.5px;color:var(--pcmute);padding:7px 0}",
    "@media (max-width:1180px){#pcai .aig{grid-template-columns:minmax(0,1fr);gap:0}#pcai .sd{display:none}}",
    /* 📱 2026-12-19 휴대폰: 화면 전체에 · 색은 휴대폰 테마(밝음 · 어두움) 그대로 · 아래 입력칸은 홈 표시줄 위에 */
    "#pcai.mob{top:0;left:0!important;right:0!important;bottom:0;z-index:9000;--pcbg:var(--bg,#12161c);--pcpane:var(--card,#1b222b);--pcline:var(--line,#2a333f);--pcline2:color-mix(in srgb,var(--line,#2a333f) 65%,transparent);--pcink:var(--text,#e8edf3);--pcsub:var(--sub,#8b97a5);--pcmute:color-mix(in srgb,var(--sub,#8b97a5) 80%,transparent);--pcacc:var(--accent,#4F8CFF);--pcaccS:color-mix(in srgb,var(--accent,#4F8CFF) 15%,transparent);--pcsoft:color-mix(in srgb,var(--text,#e8edf3) 7%,transparent);--pcbad:var(--warn,#ff6b6f);--pcbadS:color-mix(in srgb,var(--warn,#ff6b6f) 15%,transparent);--pcwarn:#f0a516;--pcwarnS:rgba(240,165,22,.15);--pcok:var(--ok,#4cd08a);--pcokS:color-mix(in srgb,var(--ok,#4cd08a) 15%,transparent);padding-top:env(safe-area-inset-top)}",
    "#pcai.mob .aih{flex-wrap:wrap;gap:8px;padding:10px 14px;row-gap:8px}#pcai.mob .aih b{font-size:18px}#pcai.mob .aih>span{display:none!important}#pcai.mob .aih .pseg{margin-left:0;order:5;width:100%;display:flex}#pcai.mob .aih .pseg button{flex:1}#pcai.mob .aih .ow{display:none!important}",
    "#pcai.mob .aig{padding:18px 16px 0}#pcai.mob .ld h2{font-size:20px}#pcai.mob .ld p{font-size:13px}#pcai.mob .ms{padding-top:18px;gap:26px}#pcai.mob .tn{grid-template-columns:26px minmax(0,1fr)}#pcai.mob .qq{font-size:16px}#pcai.mob .aa{font-size:14px}",
    "#pcai.mob .pseg{display:flex;gap:3px;padding:3px;border-radius:10px;background:var(--pcsoft)}#pcai.mob .pseg button{all:unset;flex:1;text-align:center;padding:7px 0;border-radius:8px;font-size:13px;font-weight:700;color:var(--pcsub);cursor:pointer}#pcai.mob .pseg button.on{background:var(--pcpane);color:var(--pcink);box-shadow:0 1px 3px rgba(0,0,0,.25)}",
    "#pcai .act{display:flex;align-items:center;gap:14px;margin:4px 0 6px;padding:12px 12px 12px 16px;border-radius:14px;border:1.5px solid transparent;background:linear-gradient(var(--pcpane),var(--pcpane)) padding-box,linear-gradient(100deg,#4F8CFF,#9B7BFF) border-box}#pcai .act .ai{flex:1;min-width:0}#pcai .act .ai b{display:block;font-size:13px;color:var(--pcsub);font-weight:700}#pcai .act .ai span{font-size:22px;font-weight:800;letter-spacing:-.02em}#pcai .act .ago{all:unset;cursor:pointer;background:linear-gradient(120deg,#4F8CFF,#8a6bff);color:#fff;font-weight:800;font-size:14px;padding:10px 20px;border-radius:999px;white-space:nowrap}#pcai .act .ago[disabled]{opacity:.55;cursor:default}#pcai .act .ago:focus-visible{outline:2px solid var(--pcink);outline-offset:2px}#pcai .as{font-size:12.5px;color:var(--pcsub);margin:0 0 8px;min-height:1px}",
    "#pcai .ld h2,#pcai .qq,#pcai .ttl{word-break:keep-all;overflow-wrap:anywhere}",
    "#pcai.mob .tn{display:block}#pcai.mob .tn>.no{display:inline-block;font-size:12px;padding:0;margin:0 0 4px}#pcai.mob .qq{font-size:17px;margin-bottom:8px}#pcai.mob .stp{gap:6px;margin-bottom:12px}#pcai.mob .stp li{align-items:flex-start;font-size:12.5px;line-height:1.45}#pcai.mob .stp li i{margin-top:6px}#pcai.mob .stp li>span{flex:1;min-width:0;word-break:keep-all;overflow-wrap:anywhere}#pcai.mob .stp li em{flex:none;white-space:nowrap;font-size:11.5px;padding-top:1px}#pcai.mob .ttl{font-size:17px}#pcai.mob .aa{font-size:14.5px;line-height:1.65}#pcai.mob .aib.nw{height:32px;padding:0 14px;font-size:13px;box-shadow:none}#pcai.mob .aib{height:32px}#pcai.mob .ft2{flex-wrap:wrap;row-gap:2px;font-size:11.5px}#pcai.mob .nx{gap:6px}#pcai.mob .nx button{font-size:13px;padding:7px 12px}",
    "#pcai.mob.kb .ip{padding-bottom:8px}#pcai.mob.kb .nf{display:none}#pcai.mob{z-index:2147483000;overflow:hidden;overscroll-behavior:none;transform:none!important;transition:opacity .18s}#pcai.mob .aiw{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}#pcai.mob .aih{flex:none}",
    "#pcai.mob .ip{padding:10px 0 calc(12px + env(safe-area-inset-bottom))}#pcai.mob .nf{padding-bottom:env(safe-area-inset-bottom)}#pcai.mob textarea{font-size:16px}"
  ].join("\n");

  var SUG = [["생산", ["오늘 · 내일 끝나는 공정 정리", "이번 주 공정 마감 임박 장비", "담당 팀이 안 정해진 장비"]],
    ["출하", ["이번 주 출하 장비", "출하 7일 안인데 QC 전인 장비"]],
    ["품질", ["부적합 미처리가 많은 장비", "출하 전인데 부적합 남은 장비"]],
    ["팀", ["오늘 · 내일 연차", "사람별 남은 연차", "이번 주 52시간 가까운 사람", "이번 달 평일 연장 · 주말 근무 정리"]],
    ["나", ["내 담당 장비 일정", "내 남은 연차"]]];
  var SK = "aiConv2", RK = "aiRecent";   // 2026-12-20 aiConv2: 팀원을 못 알아보던 때의 대화는 새로 시작
  var S = { conv: [], busy: false, at: "", el: null, H: null };
  try { S.conv = JSON.parse(sessionStorage.getItem(SK) || "[]") || []; } catch (e) { S.conv = []; }
  function saveConv() { try { sessionStorage.setItem(SK, JSON.stringify(S.conv.slice(-30))); } catch (e) {} }
  function recent() { try { return JSON.parse(localStorage.getItem(RK) || "[]") || []; } catch (e) { return []; } }
  function addRecent(t) { var r = recent().filter(function (x) { return x.q !== t; }); r.unshift({ q: t, t: Date.now() }); try { localStorage.setItem(RK, JSON.stringify(r.slice(0, 8))); } catch (e) {} }

  function inl(p, s) {   // **굵게** 만 살림 · 나머지는 글자 그대로
    String(s).split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
      if (/^\*\*[^*]+\*\*$/.test(part)) p.appendChild(E("b", null, part.slice(2, -2))); else if (part) p.appendChild(D.createTextNode(part));
    });
  }
  function cell(td, v) {   // 'D-3' · 'D-DAY' 를 알약으로
    var m = String(v).match(/^(.*?)\s*\b(D-DAY|D-\d+)$/);
    if (!m) { td.textContent = v; return; }
    if (m[1]) td.appendChild(D.createTextNode(m[1]));
    var n = m[2] === "D-DAY" ? 0 : +m[2].slice(2), pl = E("span", "pl" + (n <= 1 ? " r" : n <= 3 ? " w" : ""), m[2]);
    td.appendChild(pl);
  }
  function drawSteps(box, steps, live) {
    var ul = E("ul", "stp");
    (steps || []).forEach(function (x) { var li = E("li", x.go ? "run" : ""); li.appendChild(E("i")); var sp = E("span"); sp.appendChild(D.createTextNode(x.t)); if (x.r) { sp.appendChild(D.createTextNode(" → ")); sp.appendChild(E("b", null, x.r)); } li.appendChild(sp); if (x.ms != null) li.appendChild(E("em", null, x.ms >= 1000 ? (Math.round(x.ms / 100) / 10) + "초" : x.ms + "ms")); ul.appendChild(li); if (x.go && live) S.wtEl = sp; });
    box.appendChild(ul);
  }
  /* 2026-12-19 근무시간 넣기: AI는 제안만 · 사람이 '저장'을 눌러야 앱의 근무시간 저장과 같은 길로 저장 (끊기면 폰에 보관 · 이미 값이 있으면 덮어쓸지 묻기) */
  function drawAct(box, it, act) {
    var me = ""; try { me = typeof window.myName === "function" ? String(window.myName() || "").trim() : ""; } catch (e) {}
    var w = E("div", "act"), dt = new Date(act.d + "T00:00:00"), md = (dt.getMonth() + 1) + "/" + dt.getDate() + "(" + WDK[dt.getDay()] + ")";
    var info = E("div", "ai"); info.appendChild(E("b", null, (me || "이름 없음") + " · " + md)); info.appendChild(E("span", null, act.v + "시간")); w.appendChild(info);
    var st = E("div", "as"), btn = E("button", "ago", it.saved ? "저장했습니다" : "저장"); btn.type = "button"; btn.disabled = !!it.saved || !me || typeof window.editQ !== "function";
    if (!me) st.textContent = "이 기기에 이름이 없어 저장할 수 없습니다. 근무시간 화면에서 입력합니다.";
    else if (it.saved) st.textContent = it.saved;
    var run = function (force) {
      btn.disabled = true; btn.textContent = "저장하는 중"; st.textContent = "";
      var lab = md + " " + act.v + "시간";
      window.editQ("saveHours", [me, act.d, act.v, !!force, "", "", false], lab).then(function (r) {
        r = r || {};
        if (r.queued) { it.saved = "인터넷이 끊겨 폰에 보관했습니다 · 연결되면 자동으로 저장합니다"; btn.textContent = "보관했습니다"; st.textContent = it.saved; saveConv(); return; }
        if (r.error) { btn.disabled = false; btn.textContent = "다시 저장"; st.textContent = "저장하지 못했습니다: " + r.error; return; }
        if (r.needConfirm) {
          btn.disabled = false; btn.textContent = "덮어쓰기"; st.textContent = md + "에 이미 '" + (r.cur === "" ? "수식" : r.cur) + "' 값이 있습니다 · 덮어쓰려면 한 번 더 누릅니다";
          btn.onclick = function () { run(true); }; return;
        }
        it.saved = md + " 근무시간을 " + (r.cur === "" || r.cur == null ? act.v : r.cur) + "시간으로 저장했습니다"; saveConv();
        btn.textContent = "저장했습니다"; st.textContent = it.saved;
        try { if (window.H) { window.H.loaded = false; } } catch (eH) {}
        try { if (window.toast) window.toast(it.saved); } catch (eT) {}
      }, function (e) { btn.disabled = false; btn.textContent = "다시 저장"; st.textContent = "저장하지 못했습니다" + (e && e.message ? " (" + e.message + ")" : ""); });
    };
    btn.onclick = function () { run(false); };
    w.appendChild(btn); box.appendChild(w); box.appendChild(st);
  }
  function drawAns(box, it) {
    box.innerHTML = "";
    box.appendChild(E("span", "who", "AI 비서"));
    if (it.err) {
      box.appendChild(E("p", "er", it.err));
      var nx0 = E("div", "nx"), rb = E("button", null, "다시 묻기"); rb.type = "button"; rb.onclick = function () { if (S.busy) return; var i = S.conv.indexOf(it), qv = i > 0 && S.conv[i - 1].q != null ? S.conv[i - 1].q : ""; if (i > 0) S.conv.splice(i - 1, 2); ask(qv); };
      nx0.appendChild(rb); box.appendChild(nx0); return;
    }
    var a = it.a || {};
    if (!a.table && /^\s*\|.*\|\s*$/m.test(String(a.text || ""))) {   // 글 속 | 표 | 는 표로 그림
      var mR = [], mT = []; String(a.text).split(/\n/).forEach(function (ln) { var t0 = ln.trim(); if (/^\|.*\|$/.test(t0)) { if (!/^\|[\s:\-|]+\|$/.test(t0)) mR.push(t0.slice(1, -1).split("|").map(function (x) { return x.trim(); })); } else if (t0) mT.push(t0); });
      if (mR.length > 1) a = Object.assign({}, a, { text: mT.join("\n"), table: { head: mR[0], rows: mR.slice(1) } });
    }
    if (it.steps && it.steps.length) drawSteps(box, it.steps);
    if (a.title) { var h = E("div", "ttl"); inl(h, a.title); box.appendChild(h); }
    String(a.text || "").split(/\n+/).forEach(function (ln) { if (ln.trim()) { var p = E("p"); inl(p, ln.trim()); box.appendChild(p); } });
    if (a.table && a.table.head && a.table.rows && a.table.rows.length) {
      var tw = E("div", "tw"), t = E("table"), th = E("thead"), tr = E("tr");
      a.table.head.forEach(function (h2) { tr.appendChild(E("th", null, h2)); }); th.appendChild(tr); t.appendChild(th);
      var tb = E("tbody"); a.table.rows.forEach(function (r) { var rr = E("tr"); r.forEach(function (v) { var td = E("td"); cell(td, v); rr.appendChild(td); }); tb.appendChild(rr); });
      t.appendChild(tb); tw.appendChild(t); box.appendChild(tw);
    }
    if (a.act && a.act.t === "hours") drawAct(box, it, a.act);
    var ft = E("div", "ft2"); ft.appendChild(E("span", null, "근거 " + (a.src || "앱 자료") + (it.at ? " · " + it.at + " 기준" : ""))); if (it.sec) ft.appendChild(E("span", null, it.sec + "초")); box.appendChild(ft);
    if (!a.act && ((a.table && a.table.rows && a.table.rows.length) || a.deck)) {   // 2026-12-19 답을 엑셀 · PPT로 받기 (표나 자료가 있을 때만) (이 PC에서 바로 만듦)
      var fx = E("div", "fxb");
      [["xlsx", "엑셀로 받기"], ["pptx", "PPT로 받기"]].forEach(function (x) { var b = E("button", null, x[1]); b.type = "button"; b.dataset.k = x[0]; b.onclick = function () { mkFile(it, x[0], b); }; fx.appendChild(b); });
      if (a.deck && a.deck.slides) fx.appendChild(E("small", null, "PPT " + (a.deck.slides.length + 1) + "장 구성"));
      box.appendChild(fx);
    }
    if (a.next && a.next.length) {
      var nx = E("div", "nx");
      a.next.slice(0, 2).forEach(function (t2) { var b = E("button", null, t2); b.type = "button"; b.onclick = function () { ask(t2); }; nx.appendChild(b); });
      box.appendChild(nx);
    }
  }
  var OUTL = null;
  function mkFile(it, kind, btn) {   // 엑셀 · PPT 만들기 (ai_out.js와 도구는 처음 한 번만 받음)
    var a = it.a || {}, i = S.conv.indexOf(it), q0 = i > 0 && S.conv[i - 1].q != null ? S.conv[i - 1].q : "", me = ""; try { me = typeof window.myName === "function" ? window.myName() : ""; } catch (e) {}
    var bs = btn ? [btn] : qa(".fxb button", S.el).filter(function (b) { return b.dataset.k === kind; }), lab = kind === "xlsx" ? "엑셀" : "PPT";
    bs.forEach(function (b) { b.disabled = true; b.textContent = lab + " 만드는 중"; });
    if (!OUTL) OUTL = new Promise(function (res, rej) { var sc = D.createElement("script"); sc.src = "ai_out.js?v=" + encodeURIComponent(window.PCX_V || ""); sc.onload = function () { window.AIOUT ? res() : rej(new Error("x")); }; sc.onerror = function () { OUTL = null; rej(new Error("x")); }; D.head.appendChild(sc); });
    var done = function (ok) { bs.forEach(function (b) { b.disabled = false; b.textContent = ok ? lab + " 다시 받기" : lab + "로 받기"; b.classList.toggle("ok", !!ok); }); };
    return OUTL.then(function () { return window.AIOUT[kind](a, { q: q0, at: it.at, me: me }); }).then(function (fn) { done(true); try { if (window.toast) window.toast(lab + " 파일을 만들었습니다 · " + fn); } catch (e) {} }, function (e) { done(false); try { if (window.toast) window.toast(lab + " 파일을 만들지 못했습니다 · 새로고침한 뒤 다시 누릅니다", true); } catch (e2) {} console.error(e); });
  }
  /* 2026-12-21 답이 글 쓰듯 나타남: 제목 · 문장은 한 글자씩(커서 깜빡임) → 표는 줄마다 차례로 → 근거 · 버튼은 마지막에 부드럽게
   *  전체 1.2~2.6초 안에 끝나게 글자 속도를 맞춤 · 답을 누르면 바로 다 보임 · 지난 답은 그대로(처음 받은 답만) */
  function typeIn(box) {
    var kids = [].slice.call(box.children).filter(function (el) { return !/(^|\s)(who|stp)(\s|$)/.test(el.className || ""); });
    if (!kids.length) return;
    var w = q(".aiw", S.el), follow = function () { if (w && w.scrollHeight - w.scrollTop - w.clientHeight < 140) w.scrollTop = w.scrollHeight; };
    var jobs = [], total = 0;
    kids.forEach(function (el) {
      var tag = el.tagName, cls = el.className || "";
      if ((tag === "P" || /(^|\s)(ttl|er)(\s|$)/.test(cls))) {
        var tw = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), ns = [], n0;
        while ((n0 = tw.nextNode())) { ns.push({ n: n0, t: n0.nodeValue }); total += n0.nodeValue.length; n0.nodeValue = ""; }
        jobs.push({ k: "t", el: el, ns: ns });
      } else if (el.querySelector && el.querySelector("tbody tr")) {
        var rows = [].slice.call(el.querySelectorAll("tbody tr")); el.classList.add("tyh"); rows.forEach(function (r) { r.classList.add("tyh"); });
        jobs.push({ k: "r", el: el, rows: rows });
      } else { el.classList.add("tyh"); jobs.push({ k: "f", el: el }); }
    });
    var per = Math.max(6, Math.min(26, 1800 / Math.max(total, 1))), car = E("span", "aicar"), done = false, timer = 0;
    function show(el) { el.classList.add("tys"); el.classList.remove("tyh"); }
    function finish() {
      if (done) return; done = true; clearTimeout(timer); if (car.parentNode) car.parentNode.removeChild(car);
      jobs.forEach(function (j) { if (j.k === "t") j.ns.forEach(function (x) { x.n.nodeValue = x.t; }); else { show(j.el); (j.rows || []).forEach(show); } });
      box.removeEventListener("click", finish); follow();
    }
    box.addEventListener("click", finish);
    var ji = 0;
    function next() {
      if (done) return; if (ji >= jobs.length) return finish();
      var j = jobs[ji++];
      if (j.k === "t") {
        var ni = 0, ci = 0, t0 = performance.now(), shown = 0; j.el.appendChild(car);
        (function step() {
          if (done) return;
          var want = Math.floor((performance.now() - t0) / per) + 1, add = want - shown;
          while (add > 0 && ni < j.ns.length) { var x = j.ns[ni], take = Math.min(add, x.t.length - ci); ci += take; add -= take; shown += take; x.n.nodeValue = x.t.slice(0, ci); if (ci >= x.t.length) { ni++; ci = 0; } }
          if (ni < j.ns.length) { follow(); timer = setTimeout(step, 16); } else { timer = setTimeout(next, 90); }
        })();
      } else if (j.k === "r") {
        if (car.parentNode) car.parentNode.removeChild(car);
        show(j.el); var ri = 0;
        (function row() { if (done) return; if (ri < j.rows.length) { show(j.rows[ri++]); follow(); timer = setTimeout(row, Math.max(35, Math.min(90, 700 / j.rows.length))); } else timer = setTimeout(next, 120); })();
      } else { if (car.parentNode) car.parentNode.removeChild(car); show(j.el); follow(); timer = setTimeout(next, 70); }
    }
    next();
  }
  function render() {
    var R = S.el; if (!R) return;
    var ms = q(".ms", R); ms.innerHTML = ""; S.wtEl = null;
    q(".ld", R).style.display = S.conv.length || S.busy ? "none" : "";
    var n = 0, cur = null;
    S.conv.forEach(function (it) {
      if (it.q != null) { n++; cur = E("div", "tn"); cur.appendChild(E("span", "no", ("0" + n).slice(-2))); var body = E("div"); body.appendChild(E("div", "qq", it.q)); cur.appendChild(body); cur._b = body; ms.appendChild(cur); }
      else if (cur) { var b2 = E("div", "aa"); drawAns(b2, it); cur._b.appendChild(b2); cur = null; if (it === S.fresh) { S.fresh = null; typeIn(b2); } }
    });
    if (S.busy && cur) { var w = E("div", "aa"); w.appendChild(E("span", "who", "AI 비서")); drawSteps(w, [{ t: S.phase || "질문을 해석하는 중", go: 1 }], true); cur._b.appendChild(w); }
    var nb = q(".aih .nw", R); if (nb) nb.style.display = S.conv.length && S.tab !== "nia" ? "" : "none";
    drawSide();
    setStamp();
  }
  function setStamp() { var s = q(".aih span", S.el); if (s) s.textContent = now2() + (S.at ? " · " + S.at + " 기준" : ""); }
  function drawSide() {
    var sd = q(".sd", S.el); if (!sd) return; sd.innerHTML = "";
    SUG.forEach(function (g) {
      sd.appendChild(E("h3", null, g[0])); var ul = E("ul");
      g[1].forEach(function (t) { var li = E("li"), b = E("button", null, t); b.type = "button"; b.disabled = S.busy; b.onclick = function () { ask(t); }; li.appendChild(b); ul.appendChild(li); });
      sd.appendChild(ul);
    });
    sd.appendChild(E("h3", null, "최근 질문"));
    var r = recent(), ul2 = E("ul");
    if (!r.length) ul2.appendChild(E("li", "z", "아직 물어본 질문이 없습니다."));
    r.slice(0, 6).forEach(function (x) { var li = E("li"), b = E("button"); b.type = "button"; b.disabled = S.busy; b.appendChild(D.createTextNode(x.q)); b.appendChild(E("small", null, whenTxt(x.t))); b.onclick = function () { ask(x.q); }; li.appendChild(b); ul2.appendChild(li); });
    sd.appendChild(ul2);
  }
  function hist() {   // 바로 앞 대화 4번 (이어서 묻기용)
    var h = [];
    for (var i = 0; i < S.conv.length - 1; i++) { var a = S.conv[i], b = S.conv[i + 1]; if (a.q != null && b && b.q == null && !b.err && b.a) { var tx = b.a.text || ""; if (b.a.table) tx += "\n[표] " + b.a.table.head.join(" | ") + "\n" + b.a.table.rows.map(function (r) { return r.join(" | "); }).join("\n"); h.push({ q: a.q, a: tx.slice(0, 1500) }); } }
    return h.slice(-4);
  }
  function scrollEnd() { var w = q(".aiw", S.el); if (w) requestAnimationFrame(function () { w.scrollTop = w.scrollHeight; }); }
  function ask(t) {
    t = String(t || "").trim(); if (!t || S.busy || !S.el) return;
    var h = hist(), qi = { q: t };
    S.conv.push(qi); S.busy = true; addRecent(t); saveConv(); render(); setBusyUI(); scrollEnd();
    var t0 = Date.now(); S.phase = "질문을 해석하는 중 · 0초";
    var tick = setInterval(function () { var sec = Math.round((Date.now() - t0) / 1000); S.phase = (sec < 2 ? "질문을 해석하는 중" : sec < 5 ? "앱 자료를 읽는 중" : sec < 15 ? "필요한 자료를 찾아 세는 중" : "자료를 모아 답을 쓰는 중") + " · " + sec + "초"; if (S.wtEl) S.wtEl.textContent = S.phase; }, 500);
    var fin = function (it) { clearInterval(tick); S.busy = false; S.conv.push(it); S.fresh = it; saveConv(); render(); setBusyUI(); scrollEnd(); var ta = q("textarea", S.el); if (ta) ta.focus(); };
    window.call("aiAsk", [{ q: t, h: h }]).then(function (d) {
      if (!d || d.error) { fin({ err: (d && d.error) || "답을 받지 못했습니다." }); return; }
      S.at = d.at || ""; var it0 = { a: d.a, at: d.at, steps: d.steps || [], sec: Math.round((Date.now() - t0) / 100) / 10 }; fin(it0);
      var fk = d.a && d.a.file; if (fk === "xlsx" || fk === "both") mkFile(it0, "xlsx"); if (fk === "pptx" || fk === "both") setTimeout(function () { mkFile(it0, "pptx"); }, fk === "both" ? 600 : 0);   // 질문에서 파일을 말하면 답과 함께 바로 내려받음
    }, function (e) { fin({ err: "답을 받지 못했습니다. 네트워크를 확인한 뒤 다시 묻습니다." + (e && e.message ? " (" + String(e.message).slice(0, 60) + ")" : "") }); });
  }
  function setBusyUI() { var g = q(".go", S.el), ta = q("textarea", S.el); if (g) g.disabled = S.busy || !(ta && ta.value.trim()); }
  function fitTa(ta) { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight) + "px"; }

  function isMob() { return !D.documentElement.classList.contains("pcx"); }
  function place() {   // 화면 틀(위 줄 · 메뉴 위치 왼쪽/오른쪽/위/아래)에 맞춰 본문 자리에만 깔림 = #app 안쪽 여백
    var R = S.el, a = D.getElementById("app"); if (!R || !a) return;
    if (isMob()) {   /* 📱 휴대폰은 화면 전체 · 키보드가 올라오면 보이는 칸(visualViewport)에 맞춰 줄여서 위 줄 · 대화가 안 사라지게 */
      R.classList.add("mob"); R.style.left = R.style.right = "";
      /* 2026-12-20 아이폰: 화면 전체(뒤 화면이 비치지 않게)를 덮은 채로, 키보드 높이만큼 아래 여백을 줘서 입력칸이 키보드 바로 위에 오게 함
       *  (화면 높이를 줄이는 방식은 키보드 위 막대 · 애니메이션 때문에 틈이 생겨 뒤 화면이 보였음) */
      R.style.top = "0px"; R.style.bottom = "0px"; R.style.height = "";
      var vv = window.visualViewport, lh = R.clientHeight || window.innerHeight, kbH = vv ? Math.max(0, Math.round(lh - vv.offsetTop - vv.height)) : 0, kb = kbH > 120;
      R.classList.toggle("kb", kb);
      R.style.paddingBottom = kb ? kbH + "px" : "";
      R.style.paddingTop = kb && vv.offsetTop > 0 ? "calc(env(safe-area-inset-top) + " + Math.round(vv.offsetTop) + "px)" : "";
      return;
    }
    R.classList.remove("mob");
    var cs = getComputedStyle(a);
    var rt = parseFloat(cs.paddingRight) || 0, ip = D.getElementById("pcinsp");
    if (D.documentElement.classList.contains("pcinsp") && ip) rt = Math.max(10, rt - (ip.offsetWidth || parseFloat(getComputedStyle(D.documentElement).getPropertyValue("--pci")) || 0));   // 2026-12-21 오른쪽 칸(근무시간 입력 등)은 AI 비서가 덮음 → 그 자리까지 넓게
    R.style.top = cs.paddingTop; R.style.left = cs.paddingLeft; R.style.right = rt + "px"; R.style.bottom = cs.paddingBottom;
    requestAnimationFrame(function () { var w = q(".aiw", R); if (w) R.style.setProperty("--aiH", w.clientHeight + "px"); });   // 오른쪽 목록은 화면 높이 안에서만 (따로 스크롤 · 대화 스크롤을 늘리지 않음)
  }
  var PO = null;
  function onPop() { if (S.hs) { S.hs = 0; close(true); } }   /* 📱 휴대폰 뒤로 가기 = 닫기 */
  function close(fromPop) {
    var R = S.el; if (!R) return; S.el = null;
    window.removeEventListener("popstate", onPop); if (S.lockCss != null) { try { D.body.setAttribute("style", S.lockCss); if (!S.lockCss) D.body.removeAttribute("style"); window.scrollTo(0, S.lockY || 0); } catch (eL) {} S.lockCss = null; } if (S.vvf && window.visualViewport) { window.visualViewport.removeEventListener("resize", S.vvf); window.visualViewport.removeEventListener("scroll", S.vvf); S.vvf = null; } if (S.hs && fromPop !== true) { S.hs = 0; try { history.back(); } catch (eH) {} } S.hs = 0;
    D.removeEventListener("keydown", onKey, true); window.removeEventListener("resize", place); try { if (PO) PO.disconnect(); } catch (e) {}
    R.classList.remove("on"); setTimeout(function () { if (R.parentNode) R.parentNode.removeChild(R); }, 200);
    try { if (S.H && S.H.pcSync) S.H.pcSync(); } catch (e) {}
  }
  function onKey(e) { if (e.key === "Escape" && S.el && !D.querySelector("#pcotm,#pccfm,#pceqm")) { e.stopPropagation(); close(); } }
  var NIA_URL = "https://nia.ninebell-vendor.pages.dev/Ai_Sheet";
  function entr() { var R = S.el; if (!R) return; R.classList.remove("in", "in2"); void R.offsetWidth; R.classList.add("in", "in2"); clearTimeout(S.inT); S.inT = setTimeout(function () { if (S.el) S.el.classList.remove("in2"); }, 1200); }   // 여는 효과 (대화 줄 효과는 끝나면 지워서 답이 올 때 다시 깜빡이지 않게)
  function setTab(t) {
    var R = S.el; if (!R) return;
    if (!S.ok) t = "nia";
    S.tab = t; try { sessionStorage.setItem("aiTab", t); } catch (e) {}
    var ai = t === "ai", w = q(".aiw", R), nf = q(".nf", R);
    if (ai) entr();
    w.style.display = ai ? "" : "none"; nf.style.display = ai ? "none" : "block";
    qa(".aih .pseg button", R).forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-pressed", b.dataset.t === t ? "true" : "false"); });
    var st = q(".aih span", R); if (st) st.style.display = ai ? "" : "none";
    var nw = q(".aih .nw", R); if (nw) nw.style.display = ai && S.conv.length ? "" : "none";
    var ow = q(".aih .ow", R); if (ow) ow.style.display = ai ? "none" : "";
    if (!ai && !q("iframe", nf)) {   // NIA는 처음 누를 때만 불러오고, 탭을 오가도 화면 그대로 둠
      var ld = E("div", "nl", "NIA(니아)를 불러오는 중입니다."), fr = E("iframe");
      fr.src = NIA_URL; fr.title = "NIA(니아)"; fr.setAttribute("allow", "clipboard-read; clipboard-write");
      fr.onload = function () { if (ld.parentNode) ld.parentNode.removeChild(ld); };
      nf.appendChild(ld); nf.appendChild(fr);
    }
    if (ai) { var ta = q("textarea", R); if (ta) try { ta.focus(); } catch (e) {} }
  }
  function open(H) {
    H = H || {}; S.H = H.rail ? H : S.H; S.ok = H.ok !== false;
    var want = H.tab || (function () { try { return sessionStorage.getItem("aiTab"); } catch (e) { return ""; } })() || "ai";
    if (isMob()) { want = "ai"; H.tab = "ai"; }   /* 📱 휴대폰은 NIA 탭 없이 AI 비서만 (2026-12-20) */
    if (!D.getElementById("pcaicss")) { var st = E("style"); st.id = "pcaicss"; st.textContent = CSS; D.head.appendChild(st); }
    if (S.el) { setTab(H.tab || S.tab || want); return; }
    var R = E("section"); R.id = "pcai"; R.setAttribute("aria-label", "AI 비서");
    var hd = E("div", "aih"); hd.appendChild(E("b", null, S.ok ? "AI 비서" : "NIA(니아)"));
    if (S.ok && !isMob()) {
      var sg = E("div", "pseg"); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", "AI 비서 화면");
      [["ai", "AI 비서"], ["nia", "NIA(니아)"]].forEach(function (x) { var b = E("button", null, x[1]); b.type = "button"; b.dataset.t = x[0]; b.onclick = function () { setTab(x[0]); }; sg.appendChild(b); });
      hd.appendChild(sg);
    }
    hd.appendChild(E("span")); hd.appendChild(E("i", "sp"));
    var nw = E("button", "aib nw", "새 대화"); nw.type = "button"; nw.onclick = function () { if (S.busy) return; S.conv = []; S.at = ""; saveConv(); render(); entr(); var w1 = q(".aiw", R); if (w1) w1.scrollTop = 0; var ta1 = q("textarea", R); if (ta1) ta1.focus(); };
    var ow = E("button", "aib ow", "새 창으로 열기"); ow.type = "button"; ow.title = "NIA(니아)를 따로 엽니다 (설치한 NIA 앱이 있으면 앱으로 열립니다)";
    ow.onclick = function () { try { var na = D.createElement("a"); na.href = NIA_URL; na.target = "_blank"; na.rel = "noopener"; na.style.display = "none"; D.body.appendChild(na); na.click(); setTimeout(function () { try { na.remove(); } catch (e2) {} }, 0); } catch (e) {} };
    var cx = E("button", "aib", "닫기"); cx.type = "button"; cx.onclick = function () { close(); }; hd.appendChild(nw); hd.appendChild(ow); hd.appendChild(cx); R.appendChild(hd);
    var w = E("div", "aiw"), g = E("div", "aig"), cv = E("div", "cv");
    var ld = E("div", "ld"); var mn = ""; try { mn = typeof window.myName === "function" ? String(window.myName() || "").trim() : ""; } catch (eN) {} ld.appendChild(E("h2", null, (mn ? mn + " 님, " : "") + "궁금한 것을 물어보면 바로 찾아 드립니다")); ld.appendChild(E("p", null, "제조1-B 앱의 모든 화면(금일 · 명일 작업, 업로드, 장비 배정, 근무시간, 연차 현황, 입고 불출, 수입검사, 부적합, 재발방지 대책서, 통계 등)과 전자결재 연차 · 연장근로 기록으로 답합니다. 필요한 기록은 AI가 알아서 찾아 세기 때문에 '올해 연차 제일 많이 쓴 사람', '지난달 주말 근무 정리'처럼 편하게 물어도 됩니다. '엑셀로 만들어 줘', 'PPT로 만들어 줘'라고 하면 파일로도 바로 받습니다. 숫자는 앱 기록에서 직접 세고, 기록에 없는 값은 만들지 않습니다.")); cv.appendChild(ld);
    cv.appendChild(E("div", "ms"));
    var ip = E("div", "ip"), bx = E("div", "bx"), ta = E("textarea"); ta.rows = 1; ta.maxLength = 500; ta.placeholder = "제조1-B 앱에 있는 것은 무엇이든 물어봅니다. Enter로 보내고 Shift+Enter로 줄을 바꿉니다."; ta.setAttribute("aria-label", "AI 비서에게 질문");
    var go = E("button", "go", "보내기"); go.type = "button"; go.disabled = true;
    ta.oninput = function () { fitTa(ta); setBusyUI(); };
    ta.onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } };
    function send() { var v = ta.value.trim(); if (!v || S.busy) return; ta.value = ""; fitTa(ta); ask(v); }
    go.onclick = send;
    bx.appendChild(ta); bx.appendChild(go); ip.appendChild(bx); ip.appendChild(E("div", "ft", "답은 앱 자료 기준입니다. 중요한 결정 전에는 해당 화면에서 한 번 더 확인합니다.")); cv.appendChild(ip);
    g.appendChild(cv); var sd = E("aside", "sd"); sd.setAttribute("aria-label", "자주 묻는 질문"); g.appendChild(sd); w.appendChild(g); R.appendChild(w);
    R.appendChild(E("div", "nf"));
    D.body.appendChild(R); S.el = R; place();
    if (isMob()) ta.placeholder = "무엇이든 물어봅니다";
    if (isMob()) { try { history.pushState({ pcai: 1 }, ""); S.hs = 1; window.addEventListener("popstate", onPop); } catch (eP) {} }
    if (isMob()) {   /* 📱 뒤 화면이 같이 밀리지 않게 잠금 (닫으면 보던 위치로 돌아감) */
      var b0 = D.body; S.lockY = window.scrollY || 0; S.lockCss = b0.getAttribute("style") || "";
      b0.style.position = "fixed"; b0.style.top = (-S.lockY) + "px"; b0.style.left = "0"; b0.style.right = "0"; b0.style.overflow = "hidden"; b0.style.width = "100%";
      S.fo = function () { setTimeout(function () { if (S.el) place(); }, 250); }; R.addEventListener("focusout", S.fo);
      R.addEventListener("touchmove", function (ev) {   /* 대화 칸 밖을 끌면 뒤 화면이 끌려가지 않게 (아이폰 키보드 상태 포함) */
        var w = q(".aiw", R), t = ev.target;
        if (!w || !w.contains(t) || w.scrollHeight <= w.clientHeight + 1) { if (!(t && t.tagName === "TEXTAREA" && t.scrollHeight > t.clientHeight)) ev.preventDefault(); }
      }, { passive: false });
    }
    if (isMob() && window.visualViewport) { S.vvf = function () { place(); var w2 = q(".aiw", R); if (w2 && D.activeElement && D.activeElement.tagName === "TEXTAREA") w2.scrollTop = w2.scrollHeight; }; window.visualViewport.addEventListener("resize", S.vvf); window.visualViewport.addEventListener("scroll", S.vvf); }
    window.addEventListener("resize", place);
    try { PO = new MutationObserver(function () { requestAnimationFrame(place); }); PO.observe(D.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-pct"] }); } catch (e) {}
    render(); setTab(want); if (S.conv.length) scrollEnd(); else { var w0 = q(".aiw", R); if (w0) w0.scrollTop = 0; }   // 대화가 없으면 맨 위 (안내부터)
    requestAnimationFrame(function () { R.classList.add("on"); if (S.tab === "ai") try { ta.focus(); } catch (e) {} });
    D.addEventListener("keydown", onKey, true);
    try { var nv = q('.nv[data-k="ai"]', S.H.rail); qa(".nv", S.H.rail).forEach(function (b) { b.classList.toggle("on", b === nv); }); } catch (e) {}
    try { var t = D.getElementById("ttlbtn"); if (t && t.firstChild) t.firstChild.nodeValue = "AI 비서"; } catch (e) {}
  }
  window.AIP = { open: open, close: close, isOpen: function () { return !!S.el; } };
})();
