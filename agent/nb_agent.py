# -*- coding: utf-8 -*-
"""제조1-B ERP 에이전트 (PC 대기 프로그램)

이 PC에서만 동작하는 작은 프로그램입니다.
- 전용 브라우저(오페라, 없으면 크롬 · 이 프로그램 전용 프로필이라 평소 쓰는 브라우저와 섞이지 않음)에 ERP 로그인은 사람이 한 번만 합니다. 비밀번호는 브라우저만 압니다.
- 127.0.0.1(이 PC 자신)에서만 명령을 받습니다. 다른 PC에서는 접속할 수 없습니다.
- 명령은 열쇠(token)가 맞을 때만 받습니다. 열쇠는 이 PC의 설정 파일에만 있습니다.
- 연차 신청: ERP 근태신청 → 휴가신청서 입력 → 일수산정 → 결재상신(ERP) → 그룹웨어 결재 양식 제목 · 수신및참조.
  그룹웨어 결재 양식의 마지막 상신은 절대 누르지 않습니다. 사람이 확인하고 누릅니다.
- 시험 모드: 일수산정까지만 하고 취소로 닫습니다. 아무것도 저장되지 않습니다.
"""
import base64
import datetime as dt
import json
import os
import queue
import re
import secrets
import socket
import subprocess
import sys
import threading
import time
import traceback
import webbrowser
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

VER = "2.4.3 (2026-12-30)"
PORT = 47615
APP_ORIGIN = "https://sungminson97.github.io"     # 제조1-B 앱 주소 — 여기서만 연결 열쇠를 받아 갈 수 있음
UPDATE_URL = "https://sungminson97.github.io/bteam-app/agent/version.json"
HERE = Path(__file__).resolve().parent
BASE = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "NB_Agent"
BASE.mkdir(parents=True, exist_ok=True)
PROFILE = BASE / "browser_profile"
CDP_PORT = 47616   # 오페라를 이 PC 안에서만 조종하는 통로 (127.0.0.1)


def find_opera():
    """오페라 실행 파일 위치 (기본 설치 위치 · 설정의 opera_path)"""
    c = []
    if CFG.get("opera_path"):
        c.append(CFG["opera_path"])
    for root in (os.environ.get("LOCALAPPDATA"), os.environ.get("ProgramFiles"), os.environ.get("ProgramFiles(x86)")):
        if root:
            c += [os.path.join(root, "Programs", "Opera", "opera.exe"), os.path.join(root, "Opera", "opera.exe")]
    for x in c:
        if x and os.path.isfile(x):
            return x
    return None
CFG_FILE = BASE / "config.json"
LOG_FILE = BASE / "agent.log"

ERP_LEAVE = os.environ.get("NB_ERP_URL") or "https://erp.ninebell.co.kr/HR/PAMAAH00100"   # NB_ERP_URL: 개발용 모의 화면 시험에만 씀
ALLOWED_ORIGINS = {"https://sungminson97.github.io", "http://127.0.0.1:%d" % PORT, "http://localhost:%d" % PORT}

# 휴가 종류 → ERP 신청휴가 코드 · 전일/오전/오후 · 제목에 쓰는 말 (2026-12-02 ERP 근태신청 화면에서 확인한 값)
LEAVE = {
    "연차":     {"attend": "11",   "aname": "연차",     "atype": "11", "tname": "연월차휴가", "st": "1", "word": "연차",     "days": 1.0,  "deduct": True},
    "오전반차": {"attend": "12",   "aname": "오전반차", "atype": "11", "tname": "연월차휴가", "st": "2", "word": "오전반차", "days": 0.5,  "deduct": True},
    "오후반차": {"attend": "13",   "aname": "오후반차", "atype": "11", "tname": "연월차휴가", "st": "3", "word": "오후반차", "days": 0.5,  "deduct": True},
    "오전반반차": {"attend": "6003", "aname": "오전반반차", "atype": "11", "tname": "연월차휴가", "st": "2", "word": "오전반반차", "days": 0.25, "deduct": True},
    "오후반반차": {"attend": "6004", "aname": "오후반반차", "atype": "11", "tname": "연월차휴가", "st": "3", "word": "오후반반차", "days": 0.25, "deduct": True},
    "공가":     {"attend": "6001", "aname": "공가",     "atype": "14", "tname": "공가",       "st": "1", "word": "연차",     "days": 1.0,  "deduct": False},
}
LEAD_NAME = "고현우"   # 일반 프로 결재: 본인 → 고현우 → 천래경 → 최동원 · 팀장: 고현우 → 천래경 → 최동원
REF_ADD = [{"q": "제조본부", "id": "ERP10_1000_D2500", "label": "제조본부"}]   # 남희곤 · 황정하는 양식이 미리 넣어 줌


# ───────────────────────── 설정 · 기록 ─────────────────────────
def load_cfg():
    try:
        c = json.loads(CFG_FILE.read_text("utf-8"))
    except Exception:
        c = {}
    if not c.get("token"):
        c["token"] = secrets.token_urlsafe(24)
        CFG_FILE.write_text(json.dumps(c, ensure_ascii=False, indent=1), "utf-8")
    return c


CFG = load_cfg()
TOKEN = CFG["token"]


def save_cfg(**kw):
    """config.json에 값 저장 (ERP에 마지막으로 로그인한 아이디 등)"""
    try:
        CFG.update(kw)
        CFG_FILE.write_text(json.dumps(CFG, ensure_ascii=False, indent=1), "utf-8")
    except Exception:
        pass


HEART = {"t": time.time(), "where": "시작"}   # 작업 스레드가 살아 있는지 (2026-12-21: 20:47 이후 멈춰 실행이 무반응이던 것 → 감시해서 다시 켬)
LOCK = threading.RLock()
LOGS = deque(maxlen=400)   # 2026-12-21: 80 → 400 (긴 실행도 처음부터 남게)
JOBS = queue.Queue()
STATE = {"job": None, "login": None, "browser": False, "hidden": False, "busy": False, "erpId": CFG.get("erpId") or ""}
VIEW = {"pend": 0, "lat": []}   # 2026-12-30 실시간 화면 반응 시간 (조작 → 다음 프레임)
SHOT = {"jpg": b"", "at": 0.0, "want": 0.0, "n": 0}
FRAME_CV = threading.Condition()
STOP = threading.Event()
CUR = {"job": None}


def now():
    return dt.datetime.now().strftime("%H:%M:%S")


def log(msg):
    line = "%s %s" % (now(), msg)
    with LOCK:
        LOGS.append([now(), msg])
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(dt.date.today().isoformat() + " " + line + "\n")
    except Exception:
        pass


SESS_T = {"t": 0}
SESS_FILE = BASE / "erp_session.json"   # 2026-12-30: 전용 크롬이 새로 켜지면(에이전트 업데이트 등) ERP 로그인이 풀려 매번 비밀번호를 다시 넣던 것 → 로그인 쿠키만 이 PC에 잠깐 보관 (8시간)


def sess_save(ctx=None):
    try:
        ctx = ctx or B.ctx
        if not ctx:
            return
        ck = [c for c in ctx.cookies() if "ninebell.co.kr" in (c.get("domain") or "")]
        if ck:
            SESS_FILE.write_text(json.dumps({"at": time.time(), "cookies": ck}, ensure_ascii=False), "utf-8")
    except Exception:
        pass


def sess_load(ctx):
    try:
        d = json.loads(SESS_FILE.read_text("utf-8"))
        if time.time() - float(d.get("at", 0)) > 8 * 3600:
            return 0
        have = {(c.get("name"), c.get("domain"), c.get("path")) for c in ctx.cookies() if "ninebell.co.kr" in (c.get("domain") or "")}
        add = [c for c in d.get("cookies") or [] if (c.get("name"), c.get("domain"), c.get("path")) not in have]
        if add:
            ctx.add_cookies(add)
        return len(add)
    except Exception:
        return 0


class Stopped(Exception):
    pass


class Job:
    """진행 단계 표시용 (앱 · 시험 화면이 1초마다 /status로 읽어 감)"""

    def __init__(self, kind, title, steps):
        self.d = {"id": int(time.time() * 1000), "kind": kind, "title": title, "steps": steps, "i": 0,
                  "state": "running", "msg": "", "sub": "", "times": [], "t0": time.time(), "result": {},
                  "marks": [], "mt": {}, "notes": {}}   # notes: 단계마다 실제로 넣은 값 · 결과 한 줄 (앱 워크플로우에 표시 · 2026-12-22)   # marks: 세부 항목 끝난 것 (앱 워크플로우 칩이 초록으로 바뀜) · mt: 끝난 시각(초)
        self._ts = time.time()
        with LOCK:
            STATE["job"] = self.d
            CUR["job"] = self

    def step(self, i, sub=""):
        if STOP.is_set():
            raise Stopped()
        with LOCK:
            while len(self.d["times"]) < i:
                self.d["times"].append(round(time.time() - self._ts, 1))
                self._ts = time.time()
            self.d["i"] = i
            self.d["sub"] = sub
        log("[%d/%d] %s%s" % (i + 1, len(self.d["steps"]), self.d["steps"][i], (" · " + sub) if sub else ""))

    def sub(self, s):
        with LOCK:
            self.d["sub"] = s
        if s:
            log("    · " + s)   # 2026-12-21: 세부 진행도 기록에 남김 (실행 기록 파일로 원인 확인)

    def note(self, k, txt):
        with LOCK:
            self.d["notes"][k] = str(txt)[:300]

    def mark(self, *keys):
        with LOCK:
            for k in keys:
                if k not in self.d["marks"]:
                    self.d["marks"].append(k)
                    self.d["mt"][k] = round(time.time() - self.d["t0"], 1)

    def end(self, state, msg):
        with LOCK:
            if state == "done":
                while len(self.d["times"]) < len(self.d["steps"]):
                    self.d["times"].append(round(time.time() - self._ts, 1))
                    self._ts = time.time()
            self.d["state"] = state
            self.d["msg"] = msg
            self.d["sub"] = ""
        log(("완료: " if state == "done" else "중지: " if state == "stopped" else "실패: ") + msg)


# ───────────────────────── 브라우저 (Playwright) ─────────────────────────
class Browser:
    """작업 스레드 하나만 브라우저를 만집니다 (Playwright 동기 방식은 한 스레드 전용)."""

    def __init__(self):
        self.sc = None
        self.sc_page = None
        self.pw = None
        self.ctx = None
        self.page = None      # ERP 탭
        self.front = None     # 화면을 찍을 탭 (결재 양식 창이 열리면 그쪽)
        self.proc = None
        self.br = None

    @staticmethod
    def _port_open():
        try:
            with socket.create_connection(("127.0.0.1", CDP_PORT), timeout=0.5):
                return True
        except Exception:
            return False

    @staticmethod
    def _find_chrome():
        c = []
        for root in (os.environ.get("ProgramFiles"), os.environ.get("ProgramFiles(x86)"), os.environ.get("LOCALAPPDATA")):
            if root:
                c.append(os.path.join(root, "Google", "Chrome", "Application", "chrome.exe"))
        c += ["/usr/bin/google-chrome"]   # 개발용 모의 시험
        for x in c:
            if os.path.isfile(x):
                return x
        return None

    def alive(self):
        try:
            return self.ctx is not None and self.page is not None and not self.page.is_closed()
        except Exception:
            return False

    def ensure(self):
        if self.alive():
            return
        self.close()
        from playwright.sync_api import sync_playwright
        smooth_mouse()
        self.pw = sync_playwright().start()
        # 회사 PC: 자동 조종은 오페라로 (김인하 프로님 안내 · 2026-12-16), 오페라가 없으면 크롬. Edge는 보안 프로그램이 막아서 쓰지 않음.
        # 브라우저를 직접 켜고 이 PC 안 통로(127.0.0.1:47616)로 붙는 방식 — 오페라 · 크롬 모두 같은 방식
        if self._port_open():   # 이미 떠 있는 전용 브라우저(예전 버전이 연 것)에 그대로 붙음 · 로그인 유지
            try:
                self.br = self.pw.chromium.connect_over_cdp("http://127.0.0.1:%d" % CDP_PORT, timeout=5000)
                if HIDDEN_MODE and "headless" not in (self.br.version or "").lower():   # 예전 버전이 화면에 띄운 브라우저 → 닫고 창 없이 다시 켬
                    log("화면에 떠 있던 전용 브라우저를 닫고 창 없이 다시 켭니다.")
                    try:
                        s0 = self.br.new_browser_cdp_session()
                        s0.send("Browser.close")
                    except Exception:
                        pass
                    for _ in range(20):
                        time.sleep(0.25)
                        if not self._port_open():
                            break
                    raise RuntimeError("relaunch")
                self.ctx = self.br.contexts[0] if self.br.contexts else self.br.new_context()
                self.ctx.on("page", self._on_page)
                self.ctx.on("response", _net_rec)
                self._cursor()
                pages = [x for x in self.ctx.pages if not x.url.startswith(("chrome-extension:", "opera:", "devtools:"))]
                self.page = pages[0] if pages else self.ctx.new_page()
                self.page.on("dialog", self._on_dialog)
                self.front = self.page
                with LOCK:
                    STATE["browser"] = True
                log("열려 있던 전용 브라우저에 다시 연결했습니다.")
                self.window(False)
                return
            except Exception:
                self.br = None
        want = (CFG.get("browser") or "auto").lower()
        exe = find_opera() if want in ("auto", "opera") else None
        name = "오페라"
        if not exe:
            if want == "opera":
                raise RuntimeError("오페라를 찾지 못했습니다. 오페라를 설치하거나 설정의 opera_path를 넣습니다.")
            exe = self._find_chrome()
            name = "크롬"
        if not exe:
            raise RuntimeError("오페라와 크롬을 찾지 못했습니다. 둘 중 하나를 설치합니다.")
        args = [exe, "--remote-debugging-port=%d" % CDP_PORT, "--remote-debugging-address=127.0.0.1",
                "--user-data-dir=" + str(PROFILE), "--no-first-run", "--no-default-browser-check",
                "--window-size=1280,800", "about:blank"]   # 16:10 · 1.5배라 영상은 1920x1200
        if HIDDEN_MODE:   # 2026-12-16 창 없이 켬 (화면 밖 위치는 윈도우가 다시 화면 안으로 끌어와서 창이 보였음) · 보고 누르는 건 제조1-B 화면에서
            args[1:1] = ["--headless=new", "--user-agent=" + UA, "--force-device-scale-factor=1.5", "--hide-scrollbars"]
        br = None
        for tryn in range(3):   # 2026-12-30: 새 버전으로 바뀐 직후 예전 크롬이 아직 꺼지는 중이면 새 크롬이 프로필을 못 잡고 바로 꺼짐 → 2초 쉬고 다시 켬 (14:17 고현우 PC '바로 꺼졌습니다')
            try:
                self.proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            except Exception as e:
                raise RuntimeError("%s을(를) 켜지 못했습니다. 보안 프로그램이 막았는지 확인합니다. (%s)" % (name, e))
            quit0 = False
            for _ in range(40):   # 최대 20초
                time.sleep(0.5)
                if self.proc.poll() is not None and not self._port_open():
                    quit0 = True
                    break
                try:
                    br = self.pw.chromium.connect_over_cdp("http://127.0.0.1:%d" % CDP_PORT, timeout=3000)
                    break
                except Exception:
                    pass
            if br or not quit0:
                break
            if tryn == 2:
                raise RuntimeError("%s이(가) 바로 꺼졌습니다. 보안 프로그램이 막았는지 확인합니다." % name)
            log("%s이(가) 바로 꺼져 2초 뒤 다시 켭니다 (예전 창이 아직 닫히는 중일 수 있습니다)." % name)
            time.sleep(2)
        if not br:
            self.close()
            raise RuntimeError("%s에 연결하지 못했습니다." % name)
        self.br = br
        self.ctx = br.contexts[0] if br.contexts else br.new_context()
        log("전용 %s 창을 열었습니다." % name)
        n0 = sess_load(self.ctx)
        if n0:
            log("지난 ERP 로그인을 이어 씁니다 (쿠키 %d개)." % n0)
        with LOCK:
            STATE["bname"] = name
        self.ctx.on("page", self._on_page)
        self.ctx.on("response", _net_rec)
        self._cursor()
        pages = [x for x in self.ctx.pages if not x.url.startswith(("chrome-extension:", "opera:", "devtools:"))]
        self.page = pages[0] if pages else self.ctx.new_page()
        self.page.on("dialog", self._on_dialog)
        self.front = self.page
        with LOCK:
            STATE["browser"] = True
        self.window(False)

    def _cursor(self):
        """실시간 화면용 마우스 포인터: 앞으로 열리는 모든 화면 + 지금 열려 있는 화면"""
        try:
            self.ctx.add_init_script(JS_CURSOR)
        except Exception:
            pass
        for p in list(self.ctx.pages):
            for fr in p.frames:
                try:
                    fr.evaluate(JS_CURSOR)
                except Exception:
                    pass

    def _on_page(self, p):
        try:
            p.on("dialog", self._on_dialog)
        except Exception:
            pass
        if STATE.get("follow"):   # 법인카드 직접 단계: 결재상신 등으로 새 창이 뜨면 실시간 화면도 그 창으로 따라감 (학습 기록도 이어서)
            self.front = p
            try:
                p.expose_binding("nbRec", lambda src, ev0: (DIAG["learn"].append(ev0) if len(DIAG["learn"]) < LEARN_MAX else None))
                p.add_init_script(JS_REC)
            except Exception:
                pass
            log("새 창으로 실시간 화면을 옮겼습니다.")

    def _on_dialog(self, d):
        # 페이지가 띄우는 알림창: 결재 · 상신 진행을 묻는 것만 확인, 나머지는 내용만 기록하고 닫음
        m = d.message or ""
        log("ERP 알림창: " + m.replace("\n", " ")[:160])
        with LOCK:
            STATE["lastDialog"] = m
        try:
            if d.type == "confirm" and re.search(r"상신|결재", m) and not re.search(r"취소|삭제|오류|실패", m):
                d.accept()
            elif d.type == "alert":
                d.accept()
            else:
                d.dismiss()
        except Exception:
            pass

    def close(self):
        self.sc, self.sc_page = None, None
        try:
            if self.br:
                self.br.close()
        except Exception:
            pass
        try:
            if self.proc and self.proc.poll() is None:
                self.proc.terminate()
        except Exception:
            pass
        try:
            if self.pw:
                self.pw.stop()
        except Exception:
            pass
        self.pw = self.ctx = self.page = self.front = self.br = self.proc = None
        with LOCK:
            STATE["browser"] = False

    def cast(self):
        """2026-12-16 실시간 영상: 크롬이 화면이 바뀔 때마다 보내 주는 프레임(스크린캐스트)을 받아 앱에 그대로 흘려보냄 → 사진을 찍어 보내던 방식보다 훨씬 부드러움"""
        p = self.front if (self.front and not self.front.is_closed()) else self.page
        if not p or (self.sc_page is p and self.sc):
            return bool(p)
        try:
            if self.sc:
                try:
                    self.sc.send("Page.stopScreencast")
                    self.sc.detach()
                except Exception:
                    pass
            s0 = self.ctx.new_cdp_session(p)
            SHOT["cast_n"] = 0

            def frame(ev0, s0=s0):
                try:
                    b = base64.b64decode(ev0["data"])
                    s0.send("Page.screencastFrameAck", {"sessionId": ev0["sessionId"]})   # 2026-12-30: 받자마자 응답 → 크롬이 다음 프레임을 바로 만듦 (예전엔 넘겨준 뒤 응답해 프레임이 늦게 옴)
                    now = time.time()
                    with FRAME_CV:
                        SHOT["jpg"] = b
                        SHOT["at"] = now
                        SHOT["n"] = SHOT.get("n", 0) + 1
                        SHOT["cast_n"] = SHOT.get("cast_n", 0) + 1
                        FRAME_CV.notify_all()
                    if VIEW["pend"]:   # 화면 조작 → 다음 프레임까지 걸린 시간 (느린지 기록으로 확인 · 3초 넘으면 화면이 안 바뀐 조작으로 보고 버림)
                        if now - VIEW["pend"] < 3:
                            VIEW["lat"] = (VIEW["lat"] + [round(now - VIEW["pend"], 3)])[-30:]
                        VIEW["pend"] = 0
                except Exception:
                    pass
            s0.on("Page.screencastFrame", frame)
            s0.send("Page.startScreencast", {"format": "jpeg", "quality": 72, "maxWidth": 1680, "maxHeight": 1050, "everyNthFrame": 1})   # 2026-12-30: 1920x1200 · 82 → 1680x1050 · 72 (프레임 크기 약 1/2 · 노트북에서 화면 조작이 느리던 것)
            self.sc, self.sc_page = s0, p
            return True
        except Exception as e:
            log("실시간 화면 시작 실패: %s" % str(e)[:100])
            self.sc, self.sc_page = None, None
            return False

    def go(self, pg, url):
        """2026-12-17 화면 빨리 띄우기: 영상을 먼저 켜고, 주소만 넘어가면 바로 돌아옴(commit) → 페이지가 그려지는 동안에도 앱에 화면이 실시간으로 나옴
        (예전에는 페이지를 다 받을 때까지 막혀서 10초 넘게 '화면을 여는 중'만 보였음 · 다 열렸는지는 뒤의 B.wait가 확인)"""
        self.front = pg
        self.cast()
        pg.goto(url, wait_until="commit", timeout=60000)
        self.cast()

    def warm(self):
        """앱에서 ERP 자동화를 열면 미리 전용 브라우저를 켜 둠 → 실행을 누르면 바로 시작"""
        t0 = time.time()
        self.ensure()
        self.cast()
        try:   # 2026-12-22: 결의서입력 화면까지 미리 열어 둠 (실행 때 로그인 단계 20초+ → 바로) · 실행 때 이 화면을 그대로 씀
            u0 = self.page.url or "about:blank"
            if u0.startswith(("about:", "chrome:", "opera:")) or "GLDDOC00300" not in u0:
                if JOBS.empty():
                    self.page.goto(ERP_HOME, wait_until="commit", timeout=15000)   # 2026-12-29: 결의서입력 대신 ERP 첫 화면을 미리 엶 (메뉴로 들어가는 걸 보여 주므로) · 2026-12-22: 주소만 넘기고 바로 돌아옴 (미리 켜는 동안 실행을 누르면 30초까지 기다리던 것)
                    WARM["fresh"] = time.time()
        except Exception:
            pass
        if time.time() - t0 > 0.5:
            log("전용 브라우저를 미리 켰습니다 (%.1f초)." % (time.time() - t0))

    def pump(self, ms=100):
        """Playwright가 크롬에서 오는 프레임 · 알림을 처리할 틈을 줌 (time.sleep 대신)"""
        try:
            HEART["t"] = time.time()
            p = self.front if (self.front and not self.front.is_closed()) else self.page
            if p:
                self.cast()
                if not SHOT.get("cast_n") and time.time() - SHOT["at"] > 2.5 and time.time() - SHOT.get("tried", 0) > 4:   # 크롬이 프레임을 하나도 안 보냈을 때만 사진으로 채움 · 2026-12-30: 영상이 도는데 화면이 그대로라고 2.5초마다 전체 사진(0.3~0.8초)을 찍어 그동안 클릭 · 휠이 밀리던 것
                    SHOT["tried"] = time.time()
                    self.shot()
                p.wait_for_timeout(ms)
                return
        except Exception:
            pass
        time.sleep(ms / 1000)

    def shot(self):
        p = self.front if (self.front and not self.front.is_closed()) else self.page
        if not p:   # 창을 화면 밖에 둬도 계속 그려지므로 숨김 상태에서도 찍음 (2026-12-16)
            return
        if self.cast() and (SHOT.get("cast_n") or time.time() - SHOT["at"] < 3):   # 실시간 영상이 돌고 있으면 사진은 안 찍음 (화면이 그대로면 크롬이 프레임을 안 보낼 뿐)
            return
        try:
            b = p.screenshot(type="jpeg", quality=75, timeout=3000)   # 2026-12-16 화질 올림 (60 → 86 · 1.5배 선명하게 켬)
            with FRAME_CV:   # 2026-12-21: 찍은 사진도 실시간 영상(MJPEG)으로 흘려보냄 — 전엔 번호를 안 올려 영상에 안 나가 '화면을 여는 중'만 보였음
                SHOT["jpg"] = b
                SHOT["at"] = time.time()
                SHOT["n"] = SHOT.get("n", 0) + 1
                FRAME_CV.notify_all()
        except Exception:
            pass

    def window(self, show):
        if HIDDEN_MODE:   # 창 없이 켠 브라우저는 창이 없음 · 제조1-B 화면에서 직접 누름
            return
        p = self.front if (self.front and not self.front.is_closed()) else self.page
        if not p:
            return
        try:
            s = self.ctx.new_cdp_session(p)
            wid = s.send("Browser.getWindowForTarget")["windowId"]
            s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"windowState": "normal"}})
            if show:
                s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"left": 60, "top": 40, "width": 1440, "height": 900}})
                s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"windowState": "maximized"}})
                p.bring_to_front()
            else:   # 최소화하면 화면이 안 그려져 캡처가 멈춰서 화면 밖으로 옮김
                s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"left": -2400, "top": -2400, "width": 1440, "height": 900}})
            s.detach()
            with LOCK:
                STATE["hidden"] = not show
        except Exception as e:
            log("창 보이기/숨기기 실패: %s" % e)

    def wait(self, cond, timeout, every=0.4, what=""):
        """cond()가 참이 될 때까지 기다림 · 기다리는 동안 화면도 찍고 중지 버튼도 확인"""
        end = time.time() + timeout
        while time.time() < end:
            HEART["t"] = time.time()
            if STOP.is_set():
                raise Stopped()
            try:
                v = cond()
                if v:
                    return v
            except Stopped:
                raise
            except Exception:
                pass
            pump_input()
            if time.time() - SHOT["want"] < 4:
                self.shot()
            t1 = time.time() + every
            while time.time() < t1:   # 기다리는 동안에도 제조1-B 화면에서 누른 것을 바로 처리 · 영상 프레임도 받음
                self.pump(30)
                if not INPUT.empty():
                    pump_input()
        raise TimeoutError(what or "시간 초과")


B = Browser()
HIDDEN_MODE = not CFG.get("show_browser")   # 설정(config.json)에 "show_browser": true 를 넣으면 예전처럼 창을 띄움
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
INPUT = queue.Queue()   # 제조1-B 화면에서 누른 것 (클릭 · 글자 · 키 · 스크롤) → 작업 스레드가 브라우저에 그대로 넣음
KEYMAP = {"Enter": "Enter", "Backspace": "Backspace", "Tab": "Tab", "Delete": "Delete", "Escape": "Escape", "ArrowUp": "ArrowUp", "ArrowDown": "ArrowDown",
          "ArrowLeft": "ArrowLeft", "ArrowRight": "ArrowRight", "Home": "Home", "End": "End", "PageUp": "PageUp", "PageDown": "PageDown"}


# 2026-12-28: 법인카드 결재 양식(지출결의서) 제목 칸 · 본문 편집기
JS_CARD_GW_STATE = r"""() => {
  const a = [...document.querySelectorAll("input[maxlength='200']")]; let ti = null;
  for (const i of a) { const tr = i.closest('tr'); const c = tr && tr.querySelector('th,td'); if (c && /제\s*목/.test(c.innerText)) { ti = i; break; } }
  if (!ti) ti = a[0] || null;
  const f = document.querySelector("iframe[id^='editorView']") || document.querySelector('iframe');
  let len = -1, has = false;
  try { const w = f && f.contentWindow; has = !!(w && w.fnSetEditorHTMLCode); len = has ? w.fnGetEditorHTMLCode(false, 0).length : -1; } catch (e) {}
  return { ready: !!ti && has && len >= 0, title: ti ? ti.value : null, len: len };
}"""

JS_CARD_GW_BODY = r"""(html) => {
  const f = document.querySelector("iframe[id^='editorView']") || document.querySelector('iframe');
  const w = f && f.contentWindow; if (!w || !w.fnSetEditorHTMLCode) return 'noeditor';
  const cur = w.fnGetEditorHTMLCode(false, 0) || '';
  if (cur.indexOf('사용인원') >= 0) return 'had';
  w.fnSetEditorHTMLCode(cur + html, false, 0);
  return w.fnGetEditorHTMLCode(false, 0).indexOf('사용인원') >= 0 ? 'ok' : 'fail';
}"""


# 2026-12-28: 결재 양식에서 사람이 [상신]을 누르면 ERP 결의서 결재상태로 확인 → 앱이 법인카드 메모를 '결재 완료'로 바꿈
GW_WATCH = {}
JS_GW_HAS_SEND = r"""() => [...document.querySelectorAll('button, a, [role=button]')].some(b => b.getClientRects().length && /^\s*상신\s*$/.test(b.innerText || ''))"""
JS_GL_ROWVALS = r"""(no) => { try { const g = $('#grid').data('dewsControl'); const x = g.dataItems().find(r => String(r.ABDOCU_NO || '') === no); if (!x) return null;
  const o = {}; Object.keys(x).forEach(k => { const v = x[k]; if (typeof v === 'string' && v.length < 40 && !/^_/.test(k)) o[k] = v; }); return o; } catch (e) { return null; } }"""


# 2026-12-28: 실시간 화면에 마우스 포인터 보이게 (창 없이 켠 크롬은 포인터를 안 그림 → 화면에 화살표를 그려 에이전트 · 사람이 누르는 곳을 따라감 · 누를 때 파란 원)
JS_CURSOR = r"""(() => { try {
  if (window.__nbCur) return;
  if (window !== window.top) {   // 안쪽 화면(iframe): 위치를 맨 위 화면으로 넘김
    const fwd = (e, t) => { try { const r = window.frameElement.getBoundingClientRect(); window.top.__nbCur && window.top.__nbCur(e.clientX + r.left, e.clientY + r.top, t); } catch (x) {} };
    addEventListener('mousemove', e => fwd(e, 0), true); addEventListener('mousedown', e => fwd(e, 1), true); window.__nbCur = 1; return;
  }
  let el = null;
  const host = () => document.body || document.documentElement;
  const mk = () => { if (el && el.isConnected) return el; el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:24px;z-index:2147483647;pointer-events:none;transition:transform .06s linear;transform:translate(-60px,-60px)';
    el.innerHTML = '<svg width="22" height="24" viewBox="0 0 22 24"><path d="M3 2 L3 19 L7.6 15 L10.8 21.8 L13.6 20.5 L10.4 13.8 L16.5 13.8 Z" fill="#ffffff" stroke="#111111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    host().appendChild(el); return el; };
  const ring = (x, y) => { const r = document.createElement('div');
    r.style.cssText = 'position:fixed;left:' + (x - 14) + 'px;top:' + (y - 14) + 'px;width:28px;height:28px;border-radius:50%;border:2.5px solid #4f8cff;z-index:2147483646;pointer-events:none;opacity:.95;transition:transform .4s ease-out,opacity .4s ease-out';
    host().appendChild(r); requestAnimationFrame(() => requestAnimationFrame(() => { r.style.transform = 'scale(1.9)'; r.style.opacity = '0'; })); setTimeout(() => r.remove(), 450); };
  window.__nbCur = (x, y, t) => { const e = mk(); if (window.__nbGl && Date.now() < window.__nbGl) return; e.style.transition = 'transform .06s linear'; e.style.transform = 'translate(' + (x - 3) + 'px,' + (y - 2) + 'px)'; if (t) ring(x, y); };
  window.__nbGlide = (x, y) => { const e = mk(); window.__nbGl = Date.now() + 360; e.style.transition = 'transform .32s cubic-bezier(.2,.7,.3,1)'; e.style.transform = 'translate(' + (x - 3) + 'px,' + (y - 2) + 'px)'; setTimeout(() => ring(x, y), 330); };   // 스크립트로 하는 단계: 그 칸으로 미끄러져 가서 누르는 척
  addEventListener('mousemove', e => window.__nbCur(e.clientX, e.clientY, 0), true);
  addEventListener('mousedown', e => window.__nbCur(e.clientX, e.clientY, 1), true);
} catch (x) {} })()"""


# 2026-12-28: 스크립트로 처리하는 단계도 워크플로우에 맞춰 포인터가 그 칸으로 가서 누르는 척 (화면만 · 실제로 누르지 않음)
JS_SHOW = r"""(t) => {
  const vis = e => { if (!e || !e.getBoundingClientRect) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; };
  const labs = e => [(e.innerText || '').trim(), e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('data-original-title')].filter(Boolean).map(x => x.replace(/\s+/g, ' ').trim());
  const hit = e => labs(e).some(x => t.prefix ? x.indexOf(t.text) === 0 : x === t.text);
  let el = null;
  if (t.mb) { try { const b = dews.ui.mainbuttons[t.mb]; const c = b && (b.element || b._element || b.$element || b.el); el = c && (c[0] || c); } catch (e) {} }
  if (!el && t.sel) el = document.querySelector(t.sel);
  if (!el && t.text) {
    let root = document;
    if (t.win) { const w = [...document.querySelectorAll('.k-window')].find(w => vis(w) && ((w.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, '') === t.win.replace(/\s/g, '')); if (w) root = w; }
    const L = [...root.querySelectorAll('button, a, label, span, th, td, div, li, i')].filter(e => vis(e) && hit(e) && ![...e.children].some(k => vis(k) && hit(k)));
    el = L[0] || null;
  }
  while (el && !vis(el)) el = el.parentElement;
  if (!el || el === document.body) return false;
  const r = el.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 90), y = r.top + r.height / 2;
  if (!t.noglide && window.__nbGlide) window.__nbGlide(x, y);
  return { x: Math.round(x), y: Math.round(y) };
}"""


def show(pg, **t):
    """워크플로우 단계에 맞춰 포인터를 그 칸으로 옮기고 누르는 척 (보여 주기만 · 못 찾으면 그냥 지나감)"""
    try:   # 2026-12-28: 그림만 옮기던 것 → 실제 마우스를 그 칸까지 움직여서(누르지는 않음) 포인터와 실제 마우스 위치가 늘 같게 (다음 클릭 때 포인터가 엉뚱한 데서 튀어나오던 것)
        r = ev(pg, JS_SHOW, dict(t, noglide=True))
        if r:
            pg.mouse.move(r["x"], r["y"], steps=10)
            ev(pg, "(p) => { try { window.__nbCur && window.__nbCur(p.x, p.y, 1); } catch (e) {} }", r)
            B.pump(260)
            return True
    except Stopped:
        raise
    except Exception:
        pass
    return False


# 2026-12-28 손성민 요청 '처음부터 보여주기': ERP 첫 화면 → 전체보기 → 재무회계 → 총괄관리 → 전표관리 → 결의서입력을 실제로 눌러 들어감 (항상 · 안 되면 바로 주소로)
JS_MENU_AT = r"""(name) => {
  const ok = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.top >= 0 && r.left >= 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; };
  const lab = e => ((e.innerText || '').trim() || e.getAttribute('aria-label') || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
  const c = [...document.querySelectorAll('a, button, li, span, div, p')].filter(e => lab(e) === name && ok(e) && ![...e.children].some(k => lab(k) === name && ok(k)));
  if (!c.length) return null;
  const r = c[0].getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 60), y: r.top + r.height / 2 };
}"""


WALK = {"switched": False}


def menu_walk(pg, job):
    """결의서입력까지 메뉴를 눌러 들어감 · 성공하면 True (중간에 막히면 False → 호출한 곳이 주소로 바로 엶)"""
    t0 = time.time()

    def at(name):   # 2026-12-28: 메뉴가 안쪽 화면(iframe)에 있어도 찾음 · 누를 위치는 맨 위 화면 기준으로
        HEART["t"] = time.time()
        for fr in pg.frames:
            try:
                r = fr.evaluate(JS_MENU_AT, name)
                if not r:
                    continue
                if fr != pg.main_frame:
                    bx = fr.frame_element().bounding_box()
                    if not bx:
                        continue
                    r = {"x": r["x"] + bx["x"], "y": r["y"] + bx["y"]}
                return r
            except Exception:
                continue
        return None

    def W(cond, sec):
        try:
            return B.wait(cond, sec, every=0.25, what="")
        except TimeoutError:
            return None

    def click(name, sub):
        p0 = at(name)
        if not p0:
            return False
        job.sub(sub)
        pg.mouse.move(p0["x"], p0["y"], steps=8)   # 실시간 화면에서 마우스가 움직여 누르는 게 보이게
        pg.mouse.click(p0["x"], p0["y"])
        return True
    try:
        def home(go=True):
            # 2026-12-29: 에이전트가 켜질 때 ERP 첫 화면을 미리 열어 둠 → 이미 첫 화면이면 다시 열지 않음 (8초 줄임) · 소속을 바꾼 직후엔 ERP가 스스로 첫 화면을 다시 그리므로 새로 열지 않고 기다림 (5초 줄임)
            if go and not (at("전체보기") and "GLDDOC" not in (pg.url or "")):
                job.sub("ERP 첫 화면을 엽니다")
                B.go(pg, ERP_HOME)
            if not W(lambda: at("전체보기") or (ev(pg, JS_GL_STATE).get("login") and "login"), 15) or ev(pg, JS_GL_STATE).get("login"):
                return False
            for _ in range(3):   # ERP공지 · 회사공지 창
                if not ev_frames(pg, JS_CLOSE_POPUPS):
                    break
                B.pump(250)
            try:
                pg.keyboard.press("Escape")
            except Exception:
                pass
            B.pump(200)
            return True
        if not home():
            return False
        # 2026-12-29: 첫 화면 '내 프로필'에 소속이 보이면 메뉴를 열어 보기 전에 바로 판단 (재무회계를 2.5초 기다리던 것 줄임)
        pre = ""
        try:
            pre = pg.evaluate("() => { const t = document.body ? document.body.innerText : ''; if (!/내\\s*프로필/.test(t)) return ''; return /전사공통\\(회계\\)/.test(t) ? 'acct' : 'other'; }") or ""
        except Exception:
            pass
        need = pre == "other"
        if not need:
            if not click("전체보기", "전체 메뉴를 엽니다"):
                return False
            need = not W(lambda: at("재무회계"), 2.5)
        if need:
            # 2026-12-29: 소속이 회계가 아니면 재무회계가 안 보임 → 결의서입력 주소로 갔다가 오류를 보고 바꾸던 것(4초+) 대신 이 첫 화면에서 바로 소속을 바꾸고 다시 메뉴로
            try:
                pg.keyboard.press("Escape")
            except Exception:
                pass
            t1 = time.time()
            job.sub("ERP 소속을 전사공통(회계)로 바꾸는 중입니다")
            log(("첫 화면 내 프로필의 소속이 회계가 아니라" if pre == "other" else "전체 메뉴에 재무회계가 없어") + " 첫 화면에서 소속을 전사공통(회계)로 바꿉니다.")
            how = erp_switch_group(pg, "전사공통(회계)", ERP_HOME)
            g0 = DIAG["card"].get("group") or {}
            log("소속 바꾸기: %s (%.1f초 · 다시 그리기 %s초)" % (how, time.time() - t1, g0.get("load", "-")))
            WALK["switched"] = True
            if not home(False) or not click("전체보기", "전체 메뉴를 엽니다") or not W(lambda: at("재무회계"), 3):
                log("소속을 바꾼 뒤에도 전체 메뉴에 재무회계가 없어 결의서입력 주소로 바로 엽니다.")
                return False
        B.pump(200)
        click("재무회계", "재무회계를 엽니다")
        # 2026-12-29: 총계정원장 트리 · 메뉴 검색 모두 이 계정에선 결의서입력이 안 나와 매번 6~10초를 버림 → 1초 안에 안 보이면 바로 주소로
        W(lambda: at("결의서입력"), 1)
        if not at("결의서입력"):
            seen = [nm for nm in ("총계정원장", "전표관리", "결의서입력") if at(nm)]
            job.sub("결의서입력을 엽니다")
            log("재무회계를 열고 결의서입력은 주소로 바로 엽니다 (보인 메뉴: %s · %.1f초)." % (", ".join(seen) or "없음", time.time() - t0))
            DIAG["card"]["menu"] = {"seen": seen, "url": pg.url, "frames": [(f.url or "")[-60:] for f in pg.frames][:10]}
            return False
        B.pump(150)
        before = set(id(x) for x in B.ctx.pages)
        click("결의서입력", "결의서입력을 엽니다")
        where = {"v": ""}

        def opened():   # 2026-12-29: 이 화면 · 새 창 · 안쪽 화면(iframe) 어디에 열렸는지 바로 알아챔 (예전엔 이 화면만 보고 8초를 다 기다림)
            s0 = ev(pg, JS_GL_STATE)
            if "GLDDOC00300" in (pg.url or "") or s0.get("ready") or s0.get("noAuth"):
                where["v"] = "here"
                return True
            for x in B.ctx.pages:
                if id(x) not in before and "GLDDOC" in (x.url or ""):
                    where["v"] = "newpage"
                    try:
                        x.close()
                    except Exception:
                        pass
                    return True
            for f in pg.frames:
                if f != pg.main_frame and "GLDDOC" in (f.url or ""):
                    where["v"] = "frame"
                    return True
            return None
        W(opened, 6)
        DIAG["card"]["menu2"] = {"where": where["v"], "url": pg.url, "pages": [(x.url or "")[-60:] for x in B.ctx.pages][:6], "frames": [(f.url or "")[-60:] for f in pg.frames][:10]}
        if where["v"] != "here":
            log("결의서입력이 %s 열려 이 화면에 주소로 바로 엽니다." % {"newpage": "새 창으로", "frame": "안쪽 화면으로"}.get(where["v"], "6초 안에 안"))
            return False
        log("메뉴로 들어갔습니다: 재무회계 → 결의서입력 (%.1f초)" % (time.time() - t0))
        return True
    except Stopped:
        raise
    except Exception as e:
        log("메뉴로 들어가지 못해 주소로 바로 엽니다 (%s)." % str(e)[:60])
        return False


def gw_watch_start(gw, erp, no):
    if not no:
        return
    base = None
    try:
        base = ev(erp, JS_GL_ROWVALS, no)
    except Exception:
        pass
    GW_WATCH.clear()
    GW_WATCH.update({"pg": gw, "erp": erp, "no": no, "base": base or {}, "seen": False, "t0": time.time(), "next": 0, "chk": 0})


def gw_doc_sent(w):
    """ERP 결의서입력을 다시 조회해 이 결의서 결재상태가 '저장'에서 상신 · 진행 등으로 바뀌었는지"""
    erp = w["erp"]
    if not erp or erp.is_closed():
        return None
    try:
        erp.evaluate("() => { try { dews.ui.mainbuttons.search.click(); } catch (e) {} }")
        t1 = time.time() + 10
        row = None
        while time.time() < t1:
            B.pump(500)
            m = ev(erp, JS_MODAL)
            if m:   # 조회 전에 묻는 창이 뜨면 아니요/취소 (아무것도 바꾸지 않음)
                ev(erp, JS_MODAL_CLICK, "아니요" if "아니요" in m.get("buttons", []) else "취소")
                return None
            row = ev(erp, JS_GL_ROWVALS, w["no"])
            if row and row != w["base"]:
                break
        if not row:
            return None
        ch = {k: v for k, v in row.items() if w["base"].get(k) != v}
        DIAG["card"]["gwwatch"] = {"base": w["base"], "now": row, "ch": ch}
        hit = [v for v in ch.values() if re.search(r"상신|진행|결재|완료|승인|접수", v) and not re.search(r"반려|회수|취소", v)]
        return hit[0] if hit else ""
    except Exception as e:
        log("상신 확인 중 오류 (%s)" % str(e)[:80])
        return None


def gw_watch_tick():
    w = GW_WATCH
    if not w.get("pg") or time.time() < w.get("next", 0):
        return
    w["next"] = time.time() + 1.5
    try:
        if time.time() - w["t0"] > 3600:   # 1시간 지나면 그만 봄
            GW_WATCH.clear()
            return
        gw = w["pg"]
        closed = gw.is_closed()
        has = False if closed else bool(ev(gw, JS_GW_HAS_SEND))
        if has:
            w["seen"] = True
        if not (closed or (w["seen"] and not has)):
            return
        st = gw_doc_sent(w)
        w["chk"] += 1
        if st:
            with LOCK:
                STATE["cardSent"] = {"no": w["no"], "st": st, "at": time.time()}
            log("결의서 %s 상신을 확인했습니다 (ERP 결재상태: %s) · 법인카드 메모를 결재 완료로 바꿉니다." % (w["no"], st))
            try:   # 2026-12-30: 상신하면 실시간 화면을 ERP 결의서입력(새로 조회한 목록)으로 돌려 상태가 바뀐 걸 바로 보이게
                erp = w.get("erp")
                if erp and not erp.is_closed():
                    B.front = erp
                    erp.bring_to_front()
                    B.cast()
            except Exception:
                pass
            GW_WATCH.clear()
        elif closed or w["chk"] >= 3:
            log("결재 양식 창이 닫혔지만 결의서 %s는 아직 상신 전입니다." % w["no"] if st == "" else "결의서 %s 상신 여부를 확인하지 못했습니다." % w["no"])
            GW_WATCH.clear()
        else:
            w["next"] = time.time() + 5
    except Exception as e:
        log("상신 확인 중 오류 (%s)" % str(e)[:80])
        GW_WATCH.clear()


# 2026-12-30 손성민 요청: 지출결의서 결재선 · 합의 · 수신및참조 자동
#   결재: 본인(담당) → 고현우 → 천래경 → 최동원 (팀장은 본인이 담당) · 합의: 이정호(회계팀) · 수신및참조: 제조본부(동탄) · 회계팀 · 제조본부(성남)
#   그룹웨어 '결재라인 지정' 창(조직도 검색 → 체크 → 결재/합의 → 저장)을 실제 화면(2026-12-30)에서 확인한 구조대로 씀 · 표는 RealGrid라 표 객체로 읽고 체크
CARD_LINE = ["고현우", "천래경", "최동원"]
CARD_AGREE = ["이정호"]
CARD_REFS = [{"q": "제조본부", "id": "ERP10_1000_D2500", "label": "제조본부", "need": 1, "nm": "제조본부(동탄)"},
             {"q": "회계팀", "id": "ERP10_1000_D2005", "label": "회계팀", "need": 1, "nm": "회계팀"},
             {"q": "제조본부", "id": "1207", "label": "제조본부", "need": 2, "nm": "제조본부(성남)"}]
CARD_PREF_DEPT = {"이정호": "ERP10_1000_D2005"}

JS_LD = r"""async (a) => {
  const sleep = ms => new Promise(f => setTimeout(f, ms));
  const vis = e => e && e.offsetParent && e.getBoundingClientRect().width > 2;
  const head = [...document.querySelectorAll('h1,h2,h3,div,span,p')].find(e => vis(e) && (e.innerText || '').trim() === '결재라인 지정' && !e.children.length);
  if (!head) return { open: false };
  let dlg = head; while (dlg && !dlg.querySelector('canvas')) dlg = dlg.parentElement;
  if (!dlg) return { open: false };
  const gvOf = c => { let el = c; for (let i = 0; i < 12 && el; i++) { const k = Object.keys(el).find(x => x.indexOf('__reactFiber') === 0 || x.indexOf('__reactInternalInstance') === 0);
      if (k) { let n = el[k], j = 0; while (n && j < 30) { const s = n.stateNode; if (s && s.gridView) return s.gridView; n = n.return; j++; } } el = el.parentElement; } return null; };
  const grids = () => [...dlg.querySelectorAll('canvas')].filter(vis).sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top).map(gvOf).filter(Boolean);
  const rows = g => { try { return g.getDataSource().getJsonRows(0, -1); } catch (e) { return []; } };
  const line = () => { const g = grids()[1]; return g ? rows(g).map(r => ({ act: r.act_nm, user: r.user_nm, dept: r.dept_nm })) : []; };
  const btn = t => { const b = [...dlg.querySelectorAll('button')].filter(vis); const bar = b.filter(x => x.innerText.trim() === '병렬')[0];   /* 위쪽 '병렬 · 결재 · 합의 · 수신참조 · 시행' 줄 (아래 탭의 '결재'와 구분) */
    const y = bar ? bar.getBoundingClientRect().top : null; return b.filter(x => x.innerText.trim() === t && (y == null || Math.abs(x.getBoundingClientRect().top - y) < 8))[0]; };
  if (a.op === 'state') return { open: true, line: line() };
  if (a.op === 'add') {
    if (line().some(r => r.user === a.q && r.act === a.act)) return { open: true, r: 'had', line: line() };
    const inp = [...dlg.querySelectorAll('input')].filter(vis).find(i => i.placeholder === '검색어를 입력하세요.' || i.placeholder === '검색어를 입력하세요');
    if (!inp) return { open: true, r: 'noinput' };
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    inp.focus(); set.call(inp, a.q); inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    let top = null, rs = [];
    for (let t = 0; t < 25; t++) { await sleep(200); top = grids()[0]; rs = top ? rows(top) : []; if (rs.some(r => r.user_nm === a.q)) break; }
    let i = rs.findIndex(r => r.user_nm === a.q && a.dept && r.dept_id === a.dept); if (i < 0) i = rs.findIndex(r => r.user_nm === a.q);
    if (i < 0) return { open: true, r: 'notfound' };
    const b = btn(a.act); if (!b) return { open: true, r: 'nobtn' };
    try { top.checkAll(false); } catch (e) {} top.checkRow(i, true); await sleep(150); b.click();
    for (let t = 0; t < 15; t++) { await sleep(200); if (line().some(r => r.user === a.q)) return { open: true, r: 'added', line: line() }; }
    return { open: true, r: 'noadd', line: line() };
  }
  if (a.op === 'xpos') {   /* 닫기(X)는 화면 클릭으로만 닫혀서 위치만 돌려줌 */
    const hr = head.getBoundingClientRect();
    const x = [...dlg.querySelectorAll('button')].filter(vis).find(x => /dialog_button/i.test(x.className) && Math.abs(x.getBoundingClientRect().top - hr.top) < 30);
    if (!x) return { open: true, r: 'nobtn' }; const r = x.getBoundingClientRect(); return { open: true, x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  if (a.op === 'save') {
    const b = [...dlg.querySelectorAll('button')].filter(vis).find(x => x.innerText.trim() === '저장');
    if (!b) return { open: true, r: 'nobtn' }; b.click();
    for (let t = 0; t < 20; t++) { await sleep(200); if (!vis(head)) return { open: false, r: 'ok' }; }
    return { open: true, r: 'still' };
  }
  return { open: true };
}"""


def _ld_close(gw):
    """결재라인 지정 창을 저장하지 않고 닫음 (X는 실제 클릭으로만 닫힘)"""
    try:
        r = gw.evaluate(JS_LD, {"op": "xpos"})
        if r.get("x") is not None:
            gw.mouse.click(r["x"], r["y"])
            B.pump(600)
    except Exception:
        pass


def card_gw_line(gw, line, agree):
    """결재라인 지정 창을 열어 결재 · 합의를 넣고 저장 · 결재 칸 이름을 다시 읽어 확인 · 실패하면 창을 닫고 False"""
    st = {"open": False}
    for k in range(2):   # 결재 칸(이름 칸)을 실제로 누르면 '결재라인 지정' 창이 뜸 (화면 스크립트 클릭으로는 안 뜸)
        try:
            p0 = gw.evaluate("""() => { const c = [...document.querySelectorAll('td.lineUserInfo')].filter(e => e.offsetParent && /[가-힣]/.test(e.innerText || ''));
              const e = c[0] || document.querySelector('td.lineUserInfo'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }""")
            if not p0:
                break
            gw.mouse.move(p0["x"], p0["y"], steps=10)
            gw.mouse.click(p0["x"], p0["y"])
        except Exception:
            continue
        t0 = time.time()
        while time.time() - t0 < 12:   # 창이 뜬 뒤 'Loading'이 몇 초 걸림
            B.pump(300)
            st = gw.evaluate(JS_LD, {"op": "state"})
            if st.get("open"):
                break
        if st.get("open"):
            break
    if not st.get("open"):
        log("결재라인 지정 창이 열리지 않았습니다 · 결재선은 결재 칸을 눌러 직접 넣습니다.")
        return False
    fail = []
    for nm, act in [(x, "결재") for x in line] + [(x, "합의") for x in agree]:
        r = gw.evaluate(JS_LD, {"op": "add", "q": nm, "act": act, "dept": CARD_PREF_DEPT.get(nm, "")})
        HEART["t"] = time.time()
        if r.get("r") not in ("added", "had"):
            fail.append("%s(%s · %s)" % (nm, act, r.get("r")))
    st = gw.evaluate(JS_LD, {"op": "state"})
    got = [x["user"] for x in (st.get("line") or []) if x.get("act") == "결재"]
    want = [x for x in line]
    order_ok = [x for x in got if x in want] == want
    log("결재라인: " + " → ".join("%s(%s)" % (x["user"], x["act"]) for x in (st.get("line") or [])))
    if fail or not order_ok:
        _ld_close(gw)
        log("결재라인을 다 넣지 못해 저장하지 않고 닫았습니다 (%s) · 결재선은 직접 넣습니다." % (" · ".join(fail) or "순서가 다릅니다"))
        return False
    show(gw, text="저장")
    r = gw.evaluate(JS_LD, {"op": "save"})
    B.pump(800)
    sg = ev(gw, JS_GW_SIGNERS) or {}
    DIAG["card"]["gwline"] = {"line": st.get("line"), "save": r, "sign": sg}
    if r.get("open"):
        log("결재라인 저장 창이 닫히지 않았습니다 · 결재선 창에서 저장을 직접 누릅니다.")
        return False
    log("결재선을 넣었습니다: " + " → ".join(sg.get("names") or got))
    return True


def card_gw_refs(gw, refs):
    miss = []
    for ref in refs:
        try:
            rr = gw.evaluate(JS_GW_REF, ref)
        except Exception:
            rr = "err"
        HEART["t"] = time.time()
        if rr not in ("had", "added", "clicked"):
            miss.append(ref.get("nm") or ref["label"])
    try:
        chips = gw.evaluate("() => [...document.querySelectorAll(\"[class*='OBTAutoCompleteChips_item']\")].map(e => e.innerText.trim())")
    except Exception:
        chips = []
    DIAG["card"]["gwref"] = {"chips": chips, "miss": miss}
    log(("수신및참조를 넣었습니다: " + " · ".join(chips)) if not miss else ("수신및참조 %s은(는) 직접 넣습니다 (지금: %s)" % (" · ".join(miss), " · ".join(chips) or "없음")))
    return miss


def card_gw_fill(gw, ap):
    """결재 양식에 제목 · 사용 내역(사용일자 · 사용인원 · 사용내역)을 넣음 · 상신은 누르지 않음 · 실패해도 멈추지 않고 직접 넣게 안내"""
    t, h = (ap.get("title") or "").strip(), ap.get("html") or ""
    res = {"title": False, "body": False, "line": False, "refs": False}   # 2026-12-30: 앱 '상신만 누르면 됩니다' 창에 무엇을 넣었는지 보여 줌
    try:
        if t:
            ok = ev(gw, JS_GW_TITLE, t)
            res["title"] = bool(ok)
            log(("결재 제목: %s" % t) if ok else ("결재 제목을 넣지 못했습니다 · 직접 넣습니다: %s" % t))
        if h:
            r = ev(gw, JS_CARD_GW_BODY, h)
            res["body"] = r in ("ok", "had")
            log({"ok": "결재 본문에 사용 내역(사용일자 · 사용인원 · 사용내역)을 넣었습니다.", "had": "결재 본문에 사용 내역이 이미 있어 그대로 둡니다."}.get(r, "결재 본문에 사용 내역을 넣지 못했습니다 (%s) · 직접 넣습니다." % r))
        DIAG["card"]["gwfill"] = {"title": t, "len": len(h), "state": ev(gw, JS_CARD_GW_STATE)}
    except Exception as e:
        log("결재 제목 · 본문 넣기 실패 (%s) · 직접 넣습니다." % str(e)[:80])
    try:
        me = STATE.get("erpId") or ""
        line = ap.get("line") if isinstance(ap.get("line"), list) else [x for x in CARD_LINE if x != me]
        agree = ap.get("agree") if isinstance(ap.get("agree"), list) else CARD_AGREE
        if line or agree:
            res["line"] = bool(card_gw_line(gw, line, agree))
            res["lineNames"] = line
            res["agree"] = agree
    except Stopped:
        raise
    except Exception as e:
        _ld_close(gw)
        log("결재선 넣기 실패 (%s) · 결재선은 직접 넣습니다." % str(e)[:80])
    try:
        show(gw, sel="[class*='OBTAutoCompleteChips_inputWrapper'] input")
        res["refs"] = not card_gw_refs(gw, CARD_REFS)
    except Stopped:
        raise
    except Exception as e:
        log("수신및참조 넣기 실패 (%s) · 직접 넣습니다." % str(e)[:80])
    try:   # 결재선 창을 저장하면 양식을 다시 그리는 경우가 있어 제목 · 본문을 한 번 더 확인 (이미 있으면 그대로)
        if t:
            ev(gw, JS_GW_TITLE, t)
        if h:
            ev(gw, JS_CARD_GW_BODY, h)
    except Exception:
        pass
    return res


USER_INPUT = {"on": False}


def smooth_mouse():
    """2026-12-28: 에이전트가 실제로 누를 때 포인터가 순간이동하지 않고 그 자리까지 움직여 간 뒤 누름 (실시간 화면용 · 사람이 누른 건 바로)"""
    try:
        from playwright.sync_api import Mouse as _M
    except Exception:
        return
    if getattr(_M, "_nb", False):
        return
    oc, od = _M.click, _M.dblclick

    def glide(self, x, y):
        if USER_INPUT["on"]:
            return
        try:
            self.move(x, y, steps=8)
            time.sleep(0.08)
        except Exception:
            pass

    def click(self, x, y, **kw):
        glide(self, x, y)
        return oc(self, x, y, **kw)

    def dblclick(self, x, y, **kw):
        glide(self, x, y)
        return od(self, x, y, **kw)
    _M.click, _M.dblclick, _M._nb = click, dblclick, True


def fit_view(p, what="결재 양식"):
    """2026-12-23: 결재 양식(새 창)이 좁은 창 크기로 열려 오른쪽이 잘리고 크게 확대돼 보이던 것 → 본 화면과 같은 1280x800으로 맞추고, 양식이 더 넓으면 그 폭에 맞춰 넓힘 (글자 크기는 그대로)"""
    try:
        p.set_viewport_size({"width": 1280, "height": 800})
        time.sleep(0.3)
        sw = int(p.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0)") or 0)
        if sw > 1290:
            w = min(1920, sw + 24)
            p.set_viewport_size({"width": w, "height": int(w * 0.625)})
        vs = p.viewport_size or {}
        log("%s 화면 크기를 %sx%s로 맞췄습니다 (양식 폭 %s)." % (what, vs.get("width"), vs.get("height"), sw))
    except Exception as e:
        log("%s 화면 크기 맞추기 실패 (%s)." % (what, str(e)[:60]))


def pump_input():
    """작업 스레드에서만 부름 (Playwright는 한 스레드 전용)"""
    n = 0
    while not INPUT.empty() and n < 40:
        n += 1
        ev0 = INPUT.get_nowait()
        try:
            p = B.front if (B.front and not B.front.is_closed()) else B.page
            if not p:
                continue
            vs = p.viewport_size or p.evaluate("() => ({width: innerWidth, height: innerHeight})")
            t = ev0.get("t")
            if t == "done":
                if not (B.sc and SHOT.get("cast_n")):   # 실시간 영상이 돌면 기다리거나 찍지 않음 (영상에 바로 보임)
                    time.sleep(0.12)
                    B.shot()
                ev0["ev"].set()
                continue
            if t in ("click", "key", "text") and not VIEW["pend"]:
                VIEW["pend"] = time.time()
            if t == "click":
                x, y = float(ev0["x"]) * vs["width"], float(ev0["y"]) * vs["height"]
                USER_INPUT["on"] = True
                try:
                    p.mouse.click(x, y, click_count=2 if ev0.get("dbl") else 1)
                finally:
                    USER_INPUT["on"] = False
            elif t == "text":
                p.keyboard.insert_text(str(ev0.get("v", ""))[:200])
            elif t == "key" and ev0.get("k") in KEYMAP:
                p.keyboard.press(KEYMAP[ev0["k"]])
            elif t == "wheel":   # 2026-12-16 줄줄이 온 휠은 합쳐서 · 크롬에 바로 보내고(스크롤 끝날 때까지 안 기다림) 몇 번에 나눠 부드럽게
                dy = float(ev0.get("dy", 0))
                while not INPUT.empty() and INPUT.queue[0].get("t") == "wheel":
                    dy += float(INPUT.get_nowait().get("dy", 0))
                dy = max(-3000, min(3000, dy))
                x, y = float(ev0.get("x", .5)) * vs["width"], float(ev0.get("y", .5)) * vs["height"]
                k = max(1, min(4, int(abs(dy) // 120) + 1))
                cdp = B.sc if (B.sc and B.sc_page is p) else None
                for i in range(k):
                    if cdp:
                        cdp.send("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": x, "y": y, "deltaX": 0, "deltaY": dy / k})
                    else:
                        p.mouse.move(x, y)
                        p.mouse.wheel(0, dy / k)
                    if i < k - 1:
                        p.wait_for_timeout(16)
        except Exception as e:
            log("화면 조작 실패: %s" % str(e)[:100])
    if n:
        B.shot()

# ───────────────────────── ERP 화면에서 쓰는 코드 ─────────────────────────
JS_STATE = r"""() => {
  const t = document.body ? document.body.innerText : '';
  return { url: location.href, login: /LOG\s*IN/.test(t) && !document.querySelector('#btn_vaca'),
           vaca: !!document.querySelector('#btn_vaca'),
           dlg: !!(document.querySelector('#btnApply') && document.querySelector('#btnApply').offsetParent),
           loading: document.readyState !== 'complete' || /LOADING/.test(t.slice(0, 400)) };
}"""

# ERP 첫 화면 공지 팝업(ERP공지 · 회사공지, 검색칸 있는 창) 등 휴가신청서 창이 아닌 떠 있는 창을 '닫기'로 닫음 (2026-12-16 회사 PC에서 공지 창이 버튼을 가림)
JS_CLOSE_POPUPS = r"""() => {
  let n = 0;
  const ws = [...document.querySelectorAll('.k-window')].filter(w => w.getClientRects().length && getComputedStyle(w).visibility !== 'hidden' && !w.querySelector('#btnApply'));
  for (const w of ws) {
    const t = w.innerText || '';
    if (!(w.querySelector('#notice-search') || /공지|하루동안 보지 않기/.test(t))) continue;
    // 2026-12-21: '하루동안 보지 않기'에 체크하고 닫음 → 오늘은 다시 안 뜸 (다음 실행이 빨라짐)
    try { const lb = [...w.querySelectorAll('label, span, div')].find(x => !x.children.length && (x.innerText || '').trim() === '하루동안 보지 않기');
      const cb = w.querySelector('input[type=checkbox]'); if (cb && !cb.checked) { (lb || cb).click(); if (!cb.checked) cb.click(); } } catch (e) {}
    const b = [...w.querySelectorAll('button, a, span')].find(x => (x.innerText || '').trim() === '닫기' && (x.offsetWidth || x.getClientRects().length));
    if (b) { b.click(); n++; continue; }
    try { const c = w.querySelector('.k-window-content'); const kw = window.jQuery && window.jQuery(c).data('kendoWindow'); if (kw) { kw.close(); n++; } } catch (e) {}
  }
  return n;
}"""

JS_OPEN_VACA = r"""() => { const b = document.querySelector('#btn_vaca'); if (!b) return false; b.click(); return true; }"""

JS_BAL = r"""() => {
  const w = document.querySelector('#btnApply'); const k = w && w.closest('.k-window');
  const t = (k || document.body).innerText.replace(/\s+/g, ' ');
  const m = /년\s*차\s+([\d.]+)\s+([\d.]+)\s+(-?[\d.]+)/.exec(t);
  return m ? { total: +m[1], used: +m[2], left: +m[3] } : null;
}"""

# 드롭다운: 코드(v)로 찾고, 없으면 이름(t)으로 찾음 · 목록이 아직 비었으면 ok:false, empty:true (조금 뒤 다시)
JS_DD = r"""(a) => {
  const DQ = id => { const k = document.querySelector('#btnApply'); const w = k && k.closest('.k-window'); return (w && w.querySelector('[id="' + id + '"]')) || document.getElementById(id); };
  const $ = window.jQuery; const el = DQ(a.id); const w = $ && el && $(el).data('kendoDropDownList');
  if (!w) return { ok: false, err: a.id + ' 칸을 찾지 못했습니다', empty: true };
  const vf = w.options.dataValueField, tf = w.options.dataTextField;
  const data = w.dataSource.data();
  const opts = data.map(o => String(vf ? o[vf] : o) + ':' + String(tf ? o[tf] : o));
  if (!data.length) return { ok: false, err: a.id + ' 목록이 아직 비어 있습니다', empty: true };
  let hit = data.find(o => String(vf ? o[vf] : o) === String(a.v));
  if (!hit && a.t) hit = data.find(o => String(tf ? o[tf] : o).replace(/\s/g, '') === String(a.t).replace(/\s/g, ''));
  if (!hit) return { ok: false, err: a.id + ' 에 ' + (a.t || a.v) + ' 항목이 없습니다 (' + opts.slice(0, 15).join(', ') + ')', opts: opts };
  const val = String(vf ? hit[vf] : hit);
  w.value(val); w.trigger('change');
  return { ok: String(w.value()) === val, val: val, text: w.text(), opts: opts };
}"""

JS_DATE = r"""(a) => {
  const DQ = id => { const k = document.querySelector('#btnApply'); const w = k && k.closest('.k-window'); return (w && w.querySelector('[id="' + id + '"]')) || document.getElementById(id); };
  const $ = window.jQuery; const el0 = DQ(a.id); const w = $ && el0 && $(el0).data('kendoDatePicker');
  const [y, m, d] = a.v.split('-').map(Number);
  if (w) { w.value(new Date(y, m - 1, d)); w.trigger('change'); }
  else {
    const el = DQ(a.id); if (!el) return { ok: false, err: a.id + ' 칸을 찾지 못했습니다' };
    el.value = a.v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const v = DQ(a.id).value;
  return { ok: v.replace(/[^\d]/g, '') === a.v.replace(/[^\d]/g, ''), v: v };
}"""

JS_TEXT = r"""(a) => {
  const DQ = id => { const k = document.querySelector('#btnApply'); const w = k && k.closest('.k-window'); return (w && w.querySelector('[id="' + id + '"]')) || document.getElementById(id); };
  const el = DQ(a.id); if (!el) return { ok: false, err: a.id + ' 칸을 찾지 못했습니다' };
  el.focus(); el.value = a.v;
  ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  try { window.jQuery && window.jQuery(el).trigger('change'); } catch (e) {}
  return { ok: el.value === a.v };
}"""

JS_READ = r"""() => {
  const DQ = id => { const k = document.querySelector('#btnApply'); const w = k && k.closest('.k-window'); return (w && w.querySelector('[id="' + id + '"]')) || document.getElementById(id); };
  const $ = window.jQuery; const dd = id => { const el = DQ(id); const w = $ && el && $(el).data('kendoDropDownList'); return w ? [w.value(), w.text()] : null; };
  const v = id => { const e = DQ(id); return e ? e.value : null; };
  return { atype: dd('ddl_ApplyType'), attend: dd('ddl_ApplyAttend'), s: v('startDate'), e: v('endDate'),
           ss: dd('ddl_StartState'), es: dd('ddl_EndState'), days: v('result_CalDate'), reason: v('mtxt_Apply') };
}"""

JS_CALC = r"""() => {
  const w = document.querySelector('#btnApply'); const k = w && w.closest('.k-window'); if (!k) return false;
  const b = [...k.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '일수산정'); if (!b) return false;
  b.click(); return true;
}"""

# 결재상신 뒤 ERP가 띄우는 확인 창 (페이지 안 창): 글자와 버튼 이름
JS_MODAL = r"""() => {
  const ws = [...document.querySelectorAll('.k-window, [class*="dews-ui-dialog"], [class*="dews-confirm"], [class*="alert"]')]
    .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.querySelector('#btnApply'));
  for (const w of ws) {
    const bs = [...w.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => (b.innerText || '').trim()).filter(Boolean);
    if (bs.length) return { text: (w.innerText || '').replace(/\s+/g, ' ').slice(0, 300), buttons: bs };
  }
  return null;
}"""

JS_MODAL_CLICK = r"""(name) => {
  const ws = [...document.querySelectorAll('.k-window, [class*="dews-ui-dialog"], [class*="dews-confirm"], [class*="alert"]')]
    .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.querySelector('#btnApply'));
  for (const w of ws) { const b = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === name); if (b) { b.click(); return true; } }
  return false;
}"""

# ── 그룹웨어 결재 양식 (uc.ninebell.co.kr) ──
JS_GW_STATE = r"""() => {
  const a = [...document.querySelectorAll("input[maxlength='200']")];
  let ti = null;
  for (const i of a) { const tr = i.closest('tr'); const c = tr && tr.querySelector('th,td'); if (c && /제\s*목/.test(c.innerText)) { ti = i; break; } }
  if (!ti) ti = a[0] || null;
  const body = document.body ? document.body.innerText : '';
  const temp = [...document.querySelectorAll("[class*='OBTConfirm']")].some(e => /임시 저장/.test(e.innerText || ''));
  const chips = [...document.querySelectorAll("[class*='OBTAutoCompleteChips_item']")].map(e => e.innerText.trim());
  return { ready: !!ti && /휴가\s*신청서/.test(body), title: ti ? ti.value : null, temp: temp, chips: chips,
           sign: (body.match(/결재[\s\S]{0,400}?합의/) || [''])[0].replace(/\s+/g, ' ') };
}"""

JS_GW_SKIPTEMP = r"""() => {
  const box = [...document.querySelectorAll("[class*='OBTConfirm']")].find(e => /임시 저장/.test(e.innerText || '')); if (!box) return false;
  const b = [...box.querySelectorAll('button')].find(x => (x.innerText || '').trim() === '취소'); if (b) { b.click(); return true; } return false;
}"""

JS_GW_TITLE = r"""(v) => {
  const a = [...document.querySelectorAll("input[maxlength='200']")]; let ti = null;
  for (const i of a) { const tr = i.closest('tr'); const c = tr && tr.querySelector('th,td'); if (c && /제\s*목/.test(c.innerText)) { ti = i; break; } }
  if (!ti) ti = a[0]; if (!ti) return false;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  ti.focus(); set.call(ti, v); ['input', 'change', 'blur'].forEach(t => ti.dispatchEvent(new Event(t, { bubbles: true })));
  return ti.value === v;
}"""

# 결재선: 양식 위 결재칸 사람 이름 순서 (담당 → … )
JS_GW_SIGNERS = r"""() => {
  const t = [...document.querySelectorAll('table')].find(x => /결\s*재/.test(x.innerText || '') && /합\s*의/.test(x.innerText || '') && x.querySelectorAll('td').length < 60);
  if (!t) return null;
  const rows = [...t.querySelectorAll('tr')];
  const head = rows.find(r => /담당/.test(r.innerText || ''));
  const idx = rows.indexOf(head);
  const names = idx >= 0 && rows[idx + 1] ? [...rows[idx + 1].querySelectorAll('td')].map(td => (td.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
  return { head: head ? (head.innerText || '').replace(/\s+/g, ' ').trim() : '', names: names };
}"""

# 수신및참조 칩 넣기 (2026-12-01 연장근로 신청서에서 쓰던 방식 그대로: 검색어 입력 → 목록의 부서 id로 고르기)
JS_GW_REF = r"""async (r) => {
  const sleep = ms => new Promise(f => setTimeout(f, ms));
  const chips = () => [...document.querySelectorAll("[class*='OBTAutoCompleteChips_item']")].map(e => e.innerText.trim());
  if (r.need ? chips().filter(c => c === r.label || c.indexOf(r.label + ' ') === 0).length >= r.need : chips().some(c => c.indexOf(r.label) >= 0)) return 'had';   /* 2026-12-30: 이름이 같은 부서(제조본부 동탄 · 성남)는 개수로 셈 */
  const inp = document.querySelector("[class*='OBTAutoCompleteChips_inputWrapper'] input"); if (!inp) return 'noinput';
  const liData = li => { const k = Object.keys(li).find(x => x.indexOf('__reactInternalInstance') === 0 || x.indexOf('__reactFiber') === 0); if (!k) return null;
    let n = li[k], i = 0; while (n && i < 8) { const p = n.memoizedProps; if (p && p.value && p.value.data) return p.value; n = n.return; i++; } return null; };
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  inp.focus(); set.call(inp, r.q); inp.dispatchEvent(new Event('input', { bubbles: true }));
  for (let t = 0; t < 25; t++) {
    await sleep(200);
    const lis = [...document.querySelectorAll('li')].filter(e => e.offsetParent && liData(e));
    const hit = lis.find(e => { const v = liData(e).data || {}; return v.dept_id === r.id || v.user_nm === r.id; });
    if (hit) { ['mousedown', 'mouseup', 'click'].forEach(ev => hit.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }))); await sleep(400);
      return chips().some(c => c.indexOf(r.label) >= 0) ? 'added' : 'clicked'; }
  }
  set.call(inp, ''); inp.dispatchEvent(new Event('input', { bubbles: true })); return 'notfound';
}"""


NET = {"on": False, "items": []}


def _net_hook(resp):
    """휴가신청서 창이 열릴 때 ERP가 받아 오는 근태 데이터(JSON)를 잠깐 모아 둠 — 잔여 연차 숫자를 찾는 데만 씀"""
    if not NET["on"]:
        return
    try:
        u = resp.url
        if "/api/HR/" not in u or len(NET["items"]) > 40:
            return
        if "json" not in (resp.headers.get("content-type") or ""):
            return
        NET["items"].append((u.split("?")[0].rsplit("/", 1)[-1], resp.json()))
    except Exception:
        pass


def find_balance(items):
    """모은 데이터에서 '년차/연차' 줄의 부여 · 사용 · 잔여를 찾음. 못 찾으면 후보 줄을 돌려줌"""
    cands = []

    def walk(o, src):
        if isinstance(o, dict):
            vals = " ".join(str(v) for v in o.values() if isinstance(v, (str, int, float)))
            if re.search(r"년\s*차|연\s*차|연월차", vals) and sum(1 for v in o.values() if re.fullmatch(r"-?\d+(\.\d+)?", str(v).strip() or "x")) >= 2:
                cands.append((src, o))
            for v in o.values():
                walk(v, src)
        elif isinstance(o, list):
            for v in o[:50]:
                walk(v, src)
    for src, data in items:
        walk(data, src)
    for src, o in cands:
        ks = {k.upper(): k for k in o}
        def pick(*names):
            for n in names:
                for K, k in ks.items():
                    if n in K:
                        try:
                            return float(o[k])
                        except Exception:
                            pass
            return None
        left = pick("REMAIN", "RMN", "JAN", "LEFT", "REST", "NOT_USE", "NUSE")
        total = pick("TOT", "GIVE", "OCCUR", "ALLOC", "CRT", "GEN")
        used = pick("USE")
        if left is not None:
            return {"total": total, "used": used, "left": left, "src": src}, cands
    return None, cands


def fnum(x):
    try:
        x = float(x)
        return str(int(x)) if x == int(x) else ("%g" % x)
    except Exception:
        return str(x)


def ymd_dot(s):
    return s.replace("-", ".")


def leave_title(kind, a, b):
    L = LEAVE[kind]
    d = ymd_dot(a) if a == b else "%s ~ %s" % (ymd_dot(a), ymd_dot(b))
    t = "[연차신청서] %s %s를 신청 합니다" % (d, L["word"])
    return t + (" (공가)" if kind == "공가" else "")


def ev(page, js, arg=None):
    HEART["t"] = time.time()
    return page.evaluate(js, arg) if arg is not None else page.evaluate(js)


# ───────────────────────── 작업: 연차 신청 ─────────────────────────
LEAVE_STEPS = ["ERP 접속 · 로그인 확인", "휴가신청서 열기", "휴가 종류 · 기간 · 사유 입력", "일수산정 · 잔여 연차 확인",
               "결재상신 (ERP)", "결재 양식 제목 · 수신및참조", "확인 후 상신 (직접)"]


LOGIN_REQ = {}   # 앱에서 받은 로그인 요청 (작업 스레드가 꺼내 쓰고 바로 지움 · 파일 · 기록에 남기지 않음)


def erp_login(pg, req):
    """ERP(옴니솔) 로그인 칸에 아이디 · 비밀번호를 넣고 LOG IN · 결과를 STATE['loginMsg']에 남김"""
    def msg(t):
        with LOCK:
            STATE["loginMsg"] = t
    try:
        pwb = pg.locator("input[type=password]:visible").first
        if not pwb.count():
            msg("로그인 칸을 찾지 못했습니다. 크롬 창 앞으로를 눌러 직접 로그인합니다")
            return
        idb = pg.locator("input[placeholder*='아이디']:visible").first
        if not idb.count():
            idb = pg.locator("input[type=text]:visible, input:not([type]):visible").first
        uid = req["id"]

        def val():
            try:
                return idb.input_value(timeout=2000)
            except Exception:
                return ""

        def held():   # 칸을 벗어난 뒤에도 값이 남아 있는지 (화면 스크립트가 한글 조합 완료를 못 받으면 지움)
            try:
                idb.evaluate("e => e.blur()")
            except Exception:
                pass
            pg.wait_for_timeout(300)
            return val() == uid

        def by_fill():
            idb.fill(uid, timeout=5000)

        def by_compose():   # 한글 입력기처럼 조합 시작 → 입력 → 조합 완료 · keyup까지 보냄 (옴니솔 아이디는 한글)
            idb.evaluate("""(e, v) => { e.focus(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              set.call(e, ''); e.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'deleteContentBackward'}));
              e.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true, data: ''}));
              set.call(e, v); e.dispatchEvent(new InputEvent('input', {bubbles: true, data: v, inputType: 'insertCompositionText', isComposing: true}));
              e.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true, data: v}));
              e.dispatchEvent(new InputEvent('input', {bubbles: true, data: v, inputType: 'insertText'}));
              e.dispatchEvent(new KeyboardEvent('keyup', {bubbles: true, key: 'Process', keyCode: 229}));
              e.dispatchEvent(new Event('change', {bubbles: true})); }""", uid)

        def by_type():
            idb.click(timeout=3000)
            idb.press("Control+A")
            idb.press("Backspace")
            idb.press_sequentially(uid, delay=40, timeout=8000)

        ok = False
        for how in (by_fill, by_compose, by_type):
            try:
                how()
                if held():
                    ok = True
                    break
            except Exception:
                pass
        if not ok:
            msg("ERP 아이디 칸에 '%s'이(가) 남지 않았습니다. 크롬 창 앞으로를 눌러 아이디만 직접 넣고 다시 로그인합니다" % uid)
            log("ERP 아이디 칸에 값이 남지 않았습니다 (넣은 값 %s · 칸 값 %s)." % (uid, val()))
            return
        pwb.fill(req["pw"], timeout=5000)
        with LOCK:
            STATE["lastDialog"] = ""
        try:   # 누르기 전부터 화면에 있던 문구는 오류로 보지 않음
            pg.evaluate("() => { window.__nbLoginBase = [...document.querySelectorAll('body *')].filter(e => !e.children.length).map(e => (e.innerText || '').trim()).filter(t => t && t.length < 120); }")
        except Exception:
            pass
        clicked = False
        for sel in ["button:has-text('LOG IN')", "button:has-text('로그인')", "a:has-text('LOG IN')", "[class*='login' i] button", "input[type=submit]"]:
            try:
                el = pg.locator(sel).first
                if el.count() and el.is_visible():
                    el.click(timeout=3000)
                    clicked = True
                    break
            except Exception:
                pass
        if not clicked:
            pwb.press("Enter")
        log("ERP 로그인을 눌렀습니다 (아이디 %s)." % req["id"])
        for _ in range(50):   # 옴니솔 로그인이 느려도 25초까지 기다림 (8초에서 늘림 · 일찍 '안 됨'으로 끊으면 비밀번호가 틀린 것처럼 보임)
            time.sleep(0.5)
            d = STATE.get("lastDialog") or ""
            if not d:
                try:
                    d = pg.evaluate(r"""() => { const base = window.__nbLoginBase || []; const re = /(비밀번호|아이디|계정).{0,30}(일치|틀|잘못|잠|실패|존재|확인)|(로그인).{0,10}(실패)|횟수/;
                      for (const e of document.querySelectorAll('body *')) { if (e.children.length || !e.getClientRects().length) continue;
                        const t = (e.innerText || '').trim(); if (t && t.length < 120 && re.test(t) && !base.includes(t)) return t; } return ''; }""") or ""
                except Exception:
                    d = ""
            if d:
                msg("ERP: " + d.replace("\n", " ")[:120])
                return
            try:
                if not pg.locator("input[type=password]:visible").count():
                    msg("로그인했습니다")
                    with LOCK:
                        STATE["erpId"] = req["id"]
                        STATE["needLogin"] = False   # 2026-12-30: 로그인되면 바로 앱 로그인 창을 닫음 (ERP가 다 그려질 때까지 '로그인했습니다' 창이 떠 있던 것)
                        STATE["login"] = True
                    save_cfg(erpId=req["id"])   # 이 브라우저에 로그인돼 있는 ERP 아이디 (다른 사람이 실행할 때 알아보게)
                    sess_save()
                    return
            except Exception:
                return
        msg("로그인되지 않았습니다. ERP 아이디 칸이 비어 있었습니다. 크롬 창 앞으로를 눌러 아이디만 직접 넣고 로그인합니다" if not val() else "로그인되지 않았습니다. 아이디 · 비밀번호를 다시 확인합니다")
    except Exception as e:
        msg("로그인 칸에 넣지 못했습니다 (%s)" % str(e)[:80])


def run_leave(p):
    kind = p.get("kind") or "연차"
    if kind not in LEAVE:
        raise ValueError("휴가 종류가 올바르지 않습니다: %s" % kind)
    a = (p.get("from") or "").strip()
    b = (p.get("to") or a).strip()
    for x in (a, b):
        dt.date.fromisoformat(x)
    if b < a:
        raise ValueError("끝 날짜가 시작 날짜보다 빠릅니다.")
    if LEAVE[kind]["days"] < 1 and a != b:
        raise ValueError("반차 · 반반차는 하루만 신청합니다.")
    reason = (p.get("reason") or "개인사유").strip()[:200]
    test = bool(p.get("test"))
    lead = bool(p.get("lead"))
    title = (p.get("title") or "").strip()[:200] or leave_title(kind, a, b)
    L = LEAVE[kind]
    job = Job("leave", ("[시험] " if test else "") + title, LEAVE_STEPS if not test else LEAVE_STEPS[:4] + ["취소로 닫기 (저장 없음)"])
    job.d["result"] = {"title": title}

    # 1) 접속 · 로그인
    job.step(0)
    B.ensure()
    pg = B.page
    B.front = pg
    B.go(pg, ERP_LEAVE)
    st = B.wait(lambda: (lambda s: s if (s["vaca"] or s["login"]) else None)(ev(pg, JS_STATE)), 40, what="ERP 화면이 열리지 않았습니다.")
    if st["login"]:
        with LOCK:
            STATE["login"] = False
            STATE["needLogin"] = True
            STATE["loginMsg"] = ""
        job.sub("제조1-B 화면에서 ERP 아이디 · 비밀번호를 넣고 로그인합니다 (처음 한 번)")
        log("ERP 로그인이 필요합니다. 제조1-B 화면에서 로그인합니다.")
        wt = {"t": 0}

        def logged():
            req = LOGIN_REQ.pop("r", None)
            if req:
                erp_login(pg, req)
            s = ev(pg, JS_STATE)
            if s["vaca"]:
                return True
            if s["login"]:
                wt["t"] = 0
                return False
            if s.get("loading") and "PAMAAH00100" in s["url"]:   # ERP가 그리는 중이면 다시 열지 않고 기다림
                wt["t"] = 0
                return False
            wt["t"] = wt["t"] or time.time()
            if "PAMAAH00100" not in s["url"] or time.time() - wt["t"] > 12:
                B.go(pg, ERP_LEAVE)
                wt["t"] = time.time()
            return False
        try:
            B.wait(logged, 600, every=0.4, what="10분 안에 로그인하지 않아 멈췄습니다.")
        finally:
            with LOCK:
                STATE["needLogin"] = False
    with LOCK:
        STATE["login"] = True
        STATE["loginMsg"] = ""
    job.mark("login")

    # 2) 휴가신청서 열기
    job.step(1)
    NET["items"] = []
    NET["on"] = True
    if not getattr(pg, "_nb_net", False):
        pg.on("response", _net_hook)
        pg._nb_net = True
    time.sleep(1.0)   # 공지 팝업이 늦게 뜨는 경우가 있어 잠깐 기다림
    for _ in range(3):
        if ev(pg, JS_CLOSE_POPUPS):
            log("ERP 공지 창을 닫았습니다.")
            time.sleep(0.5)

    def opened():
        if ev(pg, JS_STATE)["dlg"]:
            return True
        ev(pg, JS_CLOSE_POPUPS)
        ev(pg, JS_OPEN_VACA)
        return False
    job.mark("popup", "menu")
    B.wait(opened, 25, every=1.5, what="휴가신청서 창이 열리지 않았습니다.")
    job.mark("open")
    time.sleep(1.5)
    NET["on"] = False
    bal = ev(pg, JS_BAL)
    if not bal:
        nb, cands = find_balance(NET["items"])
        if nb:
            bal = nb
            log("잔여 연차 읽음: 부여 %s · 사용 %s · 잔여 %s" % (fnum(nb["total"]), fnum(nb["used"]), fnum(nb["left"])))
        else:
            log("잔여 연차를 읽지 못했습니다. 받은 데이터: " + " / ".join(n for n, _ in NET["items"])[:300])
            for src, o in cands[:3]:
                log("후보 %s: %s" % (src, json.dumps(o, ensure_ascii=False)[:400]))
            if not cands:
                for n, d in NET["items"][:6]:
                    log("데이터 %s: %s" % (n, json.dumps(d, ensure_ascii=False)[:400]))
    job.d["result"]["balance"] = bal

    # 3) 입력 (넣고 다시 읽어서 확인)
    job.step(2, L["aname"])

    def dd(idv, v, t, timeout=12):
        """목록이 불러와질 때까지 기다렸다가 넣음"""
        last = {}

        def go():
            last.update(ev(pg, JS_DD, {"id": idv, "v": v, "t": t}))
            return last.get("ok") or (not last.get("empty") and "항목이 없습니다" in (last.get("err") or ""))
        try:
            B.wait(go, timeout, every=0.5, what=idv)
        except TimeoutError:
            pass
        return last
    r = dd("ddl_ApplyType", L["atype"], L["tname"])
    if not r.get("ok"):
        log("휴가 분류: %s (분류 없이 계속합니다)" % r.get("err"))
    time.sleep(0.6)
    r = dd("ddl_ApplyAttend", L["attend"], L["aname"])
    if not r.get("ok") and kind == "공가":   # 공가가 연월차휴가 분류 아래에 있는 경우
        dd("ddl_ApplyType", "11", "연월차휴가")
        time.sleep(0.6)
        r = dd("ddl_ApplyAttend", L["attend"], L["aname"])
    if not r.get("ok"):
        raise RuntimeError(r.get("err") or "신청휴가를 넣지 못했습니다.")
    log("신청휴가: %s" % r.get("text"))
    job.mark("kind")
    time.sleep(0.4)
    for idv in (("startDate", a), ("endDate", b)):
        r = ev(pg, JS_DATE, {"id": idv[0], "v": idv[1]})
        if not r.get("ok"):
            raise RuntimeError(r.get("err") or "%s 날짜를 넣지 못했습니다 (%s)." % (idv[0], r.get("v")))
        time.sleep(0.3)
    job.mark("date")
    for sid in ("ddl_StartState", "ddl_EndState"):
        r = dd(sid, L["st"], {"1": "전일", "2": "오전", "3": "오후"}[L["st"]], 5)
        if not r.get("ok"):
            log("%s: %s (ERP가 자동으로 정하는 칸일 수 있어 계속합니다)" % (sid, r.get("err")))
    r = ev(pg, JS_TEXT, {"id": "mtxt_Apply", "v": reason})
    if not r.get("ok"):
        raise RuntimeError(r.get("err") or "신청사유를 넣지 못했습니다.")
    job.mark("reason")
    rd = ev(pg, JS_READ)
    job.d["result"]["form"] = rd
    bad = []
    if not rd["attend"] or (rd["attend"][0] != L["attend"] and rd["attend"][1].replace(" ", "") != L["aname"]):
        bad.append("신청휴가")
    if (rd["s"] or "").replace("-", "") != a.replace("-", "") or (rd["e"] or "").replace("-", "") != b.replace("-", ""):
        bad.append("기간")
    if (rd["reason"] or "") != reason:
        bad.append("사유")
    if bad:
        raise RuntimeError("다시 읽어 보니 %s 값이 다릅니다. 화면을 확인합니다." % " · ".join(bad))

    # 4) 일수산정 · 잔여 확인
    job.step(3)
    ev(pg, JS_CALC)
    days = B.wait(lambda: (ev(pg, JS_READ)["days"] or "").strip(), 15, what="일수산정 결과가 나오지 않았습니다.")
    try:
        dn = float(re.sub(r"[^\d.]", "", days))
    except ValueError:
        dn = None
    job.d["result"]["days"] = dn
    job.mark("calc")
    bal = ev(pg, JS_BAL) or bal
    job.d["result"]["balance"] = bal
    if bal is None and L["deduct"] and not test:
        raise RuntimeError("잔여 연차를 읽지 못해 결재상신 전에 멈췄습니다. 시험 모드 기록을 손성민에게 보냅니다.")
    if bal:
        job.mark("bal")
    job.sub("신청 %s일%s" % (days, (" · 잔여 %s일" % fnum(bal["left"])) if bal else ""))
    if dn is not None and dn <= 0:
        raise RuntimeError("일수산정이 0일입니다. 휴일이거나 이미 신청한 날인지 확인합니다.")
    if L["deduct"] and bal and dn is not None and dn > bal["left"] + 1e-9:
        if not test:
            raise RuntimeError("신청 %s일이 잔여 연차 %s일보다 많아 멈췄습니다." % (days, fnum(bal["left"])))
        job.d["result"]["notes"] = ["잔여 연차 %s일보다 많은 신청입니다. 실제 신청이면 여기서 멈춥니다" % fnum(bal["left"])]
        log("잔여 연차 %s일 < 신청 %s일 (시험이라 계속합니다)" % (fnum(bal["left"]), days))

    if test:
        job.step(4, "저장 없이 닫습니다")
        time.sleep(1.2)
        B.shot()
        try:
            pg.click("#btnCancel", timeout=5000)
        except Exception:
            pass
        time.sleep(0.6)
        job.mark("cancel")
        nt = job.d["result"].get("notes") or []
        job.end("done", "시험 완료: 값 입력 · 일수산정까지 확인하고 취소로 닫았습니다. 저장된 것은 없습니다." + (" " + nt[0] + "." if nt else ""))
        return

    # 5) 결재상신 (ERP) → 그룹웨어 결재 양식 창이 새로 열림
    job.step(4)
    before = len(B.ctx.pages)
    pg.click("#btnApply", timeout=10000)
    job.mark("submit")
    gw = None
    t_end = time.time() + 40
    while time.time() < t_end and gw is None:
        if STOP.is_set():
            raise Stopped()
        if len(B.ctx.pages) > before:
            gw = B.ctx.pages[-1]
            break
        m = None
        try:
            m = ev(pg, JS_MODAL)
        except Exception:
            pass
        if m:
            txt = m["text"]
            ok = re.search(r"상신|결재|진행", txt) and not re.search(r"오류|실패|중복|이미|없습니다|초과|불가", txt)
            if ok and ("확인" in m["buttons"] or "예" in m["buttons"]):
                log("ERP 확인 창: " + txt[:120])
                ev(pg, JS_MODAL_CLICK, "확인" if "확인" in m["buttons"] else "예")
                time.sleep(0.8)
                continue
            raise RuntimeError("ERP가 멈춤 창을 띄웠습니다: " + txt[:160])
        if time.time() - SHOT["want"] < 4:
            B.shot()
        time.sleep(0.4)
    if gw is None:
        raise RuntimeError("결재 양식 창이 열리지 않았습니다. ERP 근태신청 목록에서 이 신청 상태를 확인합니다.")
    B.front = gw
    job.mark("confirm")
    log("결재 양식 창이 열렸습니다.")
    try:
        gw.wait_for_load_state("domcontentloaded", timeout=15000)
    except Exception:
        pass
    fit_view(gw)

    # 6) 결재 양식: 임시 저장 안내 취소 · 제목 · 수신및참조 · 결재선 확인 (상신은 누르지 않음)
    job.step(5)
    try:
        gw.wait_for_load_state("domcontentloaded", timeout=30000)
    except Exception:
        pass

    def gw_ready():
        ev(gw, JS_GW_SKIPTEMP)
        s = ev(gw, JS_GW_STATE)
        return s if s["ready"] else None
    s = B.wait(gw_ready, 45, every=0.5, what="결재 양식 창을 다 불러오지 못했습니다. 제목 · 수신및참조는 직접 넣습니다.")
    time.sleep(1.0)
    ev(gw, JS_GW_SKIPTEMP)
    if not ev(gw, JS_GW_TITLE, title):
        raise RuntimeError("결재 양식 제목을 넣지 못했습니다. 제목은 직접 넣습니다: " + title)
    miss = []
    for ref in REF_ADD:
        try:
            rr = gw.evaluate(JS_GW_REF, ref)
        except Exception:
            rr = "err"
        if rr not in ("had", "added", "clicked"):
            miss.append(ref["label"])
    time.sleep(0.8)
    s = ev(gw, JS_GW_STATE)
    if s["title"] != title:   # 양식이 늦게 기본값을 다시 넣은 경우 한 번 더
        ev(gw, JS_GW_TITLE, title)
        s = ev(gw, JS_GW_STATE)
    job.d["result"].update({"chips": s["chips"], "sign": s["sign"], "gwTitle": s["title"]})
    if s["title"] == title:
        job.mark("gwtitle")
    if not miss:
        job.mark("gwref")
    notes = []
    if miss:
        notes.append("수신및참조 %s은(는) 직접 넣어야 합니다" % " · ".join(miss))
    if not lead and LEAD_NAME not in s["sign"]:
        ok_line = False
        try:
            ok_line = add_lead(gw)
        except Exception as e:
            log("결재선 자동 넣기 실패: %s" % str(e)[:120])
        s = ev(gw, JS_GW_STATE)
        job.d["result"]["sign"] = s["sign"]
        if not ok_line or LEAD_NAME not in s["sign"]:
            notes.append("결재선에 %s 팀장님이 없습니다. 결재칸을 눌러 2번에 넣어야 합니다" % LEAD_NAME)
        else:
            log("결재선에 %s 팀장님을 넣었습니다." % LEAD_NAME)
            job.mark("gwline")
    else:
        job.mark("gwline")
    job.d["result"]["notes"] = notes

    # 7) 사람 차례
    job.step(6, "제조1-B 화면의 결재 양식에서 확인 후 상신을 직접 누릅니다" if HIDDEN_MODE else "결재 양식 창에서 확인 후 상신을 직접 누릅니다")
    B.window(True)
    try:
        gw.bring_to_front()
    except Exception:
        pass
    B.shot()
    job.end("done", "결재 양식을 채웠습니다. " + (" · ".join(notes) + ". " if notes else "") + "확인 후 상신을 직접 누릅니다.")


def add_lead(gw):
    """결재선 지정 창을 열어 고현우 팀장님을 담당 다음(2번)에 넣음.
    더존 옴니솔 결재선 창 구조를 아직 실제로 보지 못해(2026-12-16) 일반적인 모양으로 시도하고, 끝나면 다시 읽어 확인함.
    확인이 안 되면 창을 취소로 닫고 False → 사람에게 안내."""
    # 1) 결재선 창 열기: '결재선' 버튼 → 없으면 결재칸 클릭
    opened = False
    for sel in ["button:has-text('결재선')", "text=결재선 지정", "text=결재라인"]:
        try:
            el = gw.locator(sel).first
            if el.count() and el.is_visible():
                el.click(timeout=3000)
                opened = True
                break
        except Exception:
            pass
    if not opened:
        try:
            gw.locator("td.lineUserInfo, .df05_sign td").first.click(timeout=3000)
            opened = True
        except Exception:
            return False
    time.sleep(1.5)
    # 2) 검색칸에 이름 → Enter
    box = None
    for sel in ["[role=dialog] input[placeholder*='검색']", "[class*='OBTDialog'] input[placeholder*='검색']", "[class*='Dialog'] input[type=text]"]:
        try:
            el = gw.locator(sel).first
            if el.count() and el.is_visible():
                box = el
                break
        except Exception:
            pass
    if not box:
        _gw_cancel(gw)
        return False
    box.fill(LEAD_NAME)
    box.press("Enter")
    time.sleep(1.5)
    # 3) 검색 결과에서 고현우 줄 → 더블클릭(결재자로 추가)
    try:
        hit = gw.locator("[role=dialog] >> text=" + LEAD_NAME).first
        hit.dblclick(timeout=3000)
    except Exception:
        _gw_cancel(gw)
        return False
    time.sleep(1.0)
    # 4) 순서: 결재 목록에서 고현우를 담당 바로 다음으로 ('위로' 버튼)
    for _ in range(4):
        up = gw.locator("[role=dialog] button[title*='위'], [role=dialog] button:has-text('위로'), [role=dialog] [aria-label*='위']")
        if not up.count():
            break
        try:
            up.first.click(timeout=2000)
        except Exception:
            break
        time.sleep(0.3)
    # 5) 확인
    for sel in ["[role=dialog] button:has-text('확인')", "[role=dialog] button:has-text('적용')"]:
        try:
            el = gw.locator(sel).first
            if el.count() and el.is_visible():
                el.click(timeout=3000)
                time.sleep(1.2)
                break
        except Exception:
            pass
    sg = ev(gw, JS_GW_SIGNERS) or {}
    nm = sg.get("names") or []
    ok = len(nm) >= 2 and LEAD_NAME in nm[1]
    if not ok:
        log("결재선 확인: %s" % " → ".join(nm))
    return ok


def _gw_cancel(gw):
    for sel in ["[role=dialog] button:has-text('취소')", "[role=dialog] button:has-text('닫기')"]:
        try:
            el = gw.locator(sel).first
            if el.count() and el.is_visible():
                el.click(timeout=2000)
                return
        except Exception:
            pass


def run_login(p):
    job = Job("login", "ERP 로그인 확인", ["전용 브라우저 열기", "ERP 로그인 확인"])
    job.step(0)
    B.ensure()
    pg = B.page
    B.front = pg
    B.go(pg, ERP_LEAVE)
    job.step(1)
    st = B.wait(lambda: (lambda s: s if (s["vaca"] or s["login"]) else None)(ev(pg, JS_STATE)), 40, what="ERP 화면이 열리지 않았습니다.")
    if st["login"]:
        with LOCK:
            STATE["login"] = False
        B.window(True)
        job.sub("열린 브라우저 창에서 ERP에 로그인합니다")

        def logged():
            s = ev(pg, JS_STATE)
            if s["vaca"]:
                return True
            if not s["login"] and "PAMAAH00100" not in s["url"]:
                B.go(pg, ERP_LEAVE)
            return False
        B.wait(logged, 600, every=2, what="10분 안에 로그인하지 않아 멈췄습니다.")
    with LOCK:
        STATE["login"] = True
    job.end("done", "ERP에 로그인되어 있습니다. 이 창은 닫지 않고 둡니다.")


# ───────────────────────── 연장근로 신청서 (토/일/휴일 · 전자결재 양식 1036) ─────────────────────────
OT_STEPS = ["전자결재 접속 · 로그인 확인", "양식 열기", "제목 · 본문 넣기", "수신 및 참조", "확인 후 상신 (직접)"]
OT_REFS = [{"q": "남희곤", "id": "남희곤", "label": "남희곤"}, {"q": "인사", "id": "ERP10_1000_D2006", "label": "인사/기획팀"}, {"q": "제조본부", "id": "ERP10_1000_D2500", "label": "제조본부"}]

JS_OT_STATE = r"""() => {
  const a = [...document.querySelectorAll("input[maxlength='200']")];
  let ti = null;
  for (const i of a) { const tr = i.closest('tr'); const c = tr && tr.querySelector('th,td'); if (c && /제\s*목/.test(c.innerText)) { ti = i; break; } }
  if (!ti) ti = a[0] || null;
  const f = document.querySelector("iframe[id^='editorView']") || document.querySelector('iframe');
  let len = 0, has = false;
  try { const w = f && f.contentWindow; has = !!(w && w.fnSetEditorHTMLCode); len = has ? w.fnGetEditorHTMLCode(false, 0).length : 0; } catch (e) {}
  const t = document.body ? document.body.innerText : '';
  return { ready: !!ti && has && len > 500, title: ti ? ti.value : null, login: /LOG\s*IN/.test(t) && !ti, len: len, url: location.href,
           chips: [...document.querySelectorAll("[class*='OBTAutoCompleteChips_item']")].map(e => e.innerText.trim()) };
}"""

JS_OT_BODY = r"""(html) => {
  const f = document.querySelector("iframe[id^='editorView']") || document.querySelector('iframe');
  const w = f && f.contentWindow; if (!w || !w.fnSetEditorHTMLCode) return false;
  w.fnSetEditorHTMLCode(html, false, 0);
  return w.fnGetEditorHTMLCode(false, 0).indexOf('연장 근무 사유') >= 0;
}"""


def run_overtime(p):
    title = str(p.get("title") or "").strip()
    html = str(p.get("html") or "")
    url = str(p.get("url") or "")
    if os.environ.get("NB_OT_URL"):   # 시험용 (모의 양식)
        url = os.environ["NB_OT_URL"]
    elif not url.startswith("https://uc.ninebell.co.kr/"):
        url = ""
    if not title or "연장 근무 사유" not in html or not url:
        raise RuntimeError("신청 내용이 올바르지 않습니다. 제조1-B에서 다시 실행합니다.")
    job = Job("overtime", title, OT_STEPS)
    job.d["result"] = {"title": title}
    job.step(0)
    B.ensure()
    pg = B.page
    B.front = pg
    B.go(pg, url)
    st = B.wait(lambda: (lambda s: s if (s["ready"] or s["login"] or s["title"] is not None) else None)(ev(pg, JS_OT_STATE)), 40, what="전자결재 화면이 열리지 않았습니다.")
    if st["login"]:
        with LOCK:
            STATE["needLogin"] = True
            STATE["loginMsg"] = ""
        job.sub("제조1-B 화면에서 아이디 · 비밀번호를 넣고 로그인합니다 (처음 한 번)")
        log("전자결재 로그인이 필요합니다. 제조1-B 화면에서 로그인합니다.")

        def logged():
            req = LOGIN_REQ.pop("r", None)
            if req:
                erp_login(pg, req)
            s = ev(pg, JS_OT_STATE)
            if s["title"] is not None or s["ready"]:
                return True
            if not s["login"] and "formId=1036" not in s["url"] and not os.environ.get("NB_OT_URL"):
                B.go(pg, url)
            return False
        try:
            B.wait(logged, 600, every=0.4, what="10분 안에 로그인하지 않아 멈췄습니다.")
        finally:
            with LOCK:
                STATE["needLogin"] = False
    with LOCK:
        STATE["loginMsg"] = ""
    job.mark("gwlogin")
    job.step(1)

    def ready():
        ev(pg, JS_GW_SKIPTEMP)
        s = ev(pg, JS_OT_STATE)
        return s if s["ready"] else None
    B.wait(ready, 45, every=0.5, what="양식을 다 불러오지 못했습니다. 아래 화면에서 직접 확인합니다.")
    job.mark("form")
    time.sleep(0.8)
    if ev(pg, JS_GW_SKIPTEMP):
        log("임시 저장 본문 안내를 취소로 닫았습니다.")
    job.mark("temp")
    job.step(2)
    if not ev(pg, JS_GW_TITLE, title):
        raise RuntimeError("제목을 넣지 못했습니다. 제목은 직접 넣습니다: " + title)
    job.mark("title")
    if not ev(pg, JS_OT_BODY, html):
        raise RuntimeError("본문을 넣지 못했습니다. 아래 화면에서 확인합니다.")
    time.sleep(1.5)   # 양식이 늦게 기본 내용을 다시 넣는 경우가 있어 한 번 더 확인
    ev(pg, JS_GW_SKIPTEMP)
    s = ev(pg, JS_OT_STATE)
    if s["title"] != title:
        ev(pg, JS_GW_TITLE, title)
    ev(pg, JS_OT_BODY, html)
    job.mark("body")
    job.step(3)
    miss = []
    for ref in OT_REFS:
        try:
            rr = pg.evaluate(JS_GW_REF, ref)
        except Exception:
            rr = "err"
        if rr in ("had", "added", "clicked"):
            job.mark("ref_" + ref["label"])
        else:
            miss.append(ref["label"])
    notes = ["수신 및 참조 %s은(는) 직접 넣어야 합니다" % " · ".join(miss)] if miss else []
    job.d["result"]["notes"] = notes
    job.step(4, "아래 화면에서 결재선 · 내용을 확인하고 상신을 직접 누릅니다")
    B.shot()
    job.end("done", "연장근로 신청서를 채웠습니다. " + (" · ".join(notes) + ". " if notes else "") + "확인 후 상신을 직접 누릅니다.")


# ───────────────────────── 법인카드 지출결의서 (회계팀 SOP · 더존 그룹웨어 사용 매뉴얼-회계 2025.11.26) ─────────────────────────
# 1단계(지금): ERP 첫 화면 결재양식 '결의서-카드(가로)' → 지출결의서(법인카드) 창 → 회계일자 · 지급요청일 → 카드사용내역(취소분 포함) → 기간 검색 → 내역 읽기
#             여기까지 자동, 그 뒤(내역 체크 · 표준적요 · 저장 · 반영 · 자금과목 2310 · 결재상신)는 실시간 화면에서 직접 하고, 에이전트는 화면 구조 · 누른 곳을 기록(학습)함
#             → 기록을 보고 다음 버전에서 나머지도 자동으로 붙임. 저장 · 반영 · 상신은 에이전트가 누르지 않음.
ERP_HOME = os.environ.get("NB_ERP_HOME") or "https://erp.ninebell.co.kr/"
CARD_FORM = "결의서-카드(가로)"
DIAG = {"card": {}, "learn": []}
LEARN_MAX = 600

JS_CARD_PORTAL = r"""() => {
  const t = document.body ? document.body.innerText : '';
  const pw = [...document.querySelectorAll('input[type=password]')].some(e => e.getClientRects().length);
  return { login: pw && /LOG\s*IN|로그인/.test(t), ready: t.indexOf('결재양식') >= 0 || t.indexOf('결의서-카드') >= 0, url: location.href };
}"""

# 글자로 찾아 표시(data-nbk) → Playwright가 실제 키 · 클릭으로 다룸 (더존 화면 칸 id를 몰라도 되게)
JS_MARK_BTN = r"""(a) => {
  const norm = s => (s || '').replace(/\s+/g, '');
  const want = norm(a.t);
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const all = [...document.querySelectorAll('button, a, [role=button], span, div, li, td')].filter(vis);
  let hit = all.find(e => e.tagName === 'BUTTON' && norm(e.innerText) === want)
        || all.find(e => norm(e.innerText) === want && e.children.length <= 2)
        || (a.prefix ? all.find(e => norm(e.innerText).startsWith(want) && e.children.length <= 2 && norm(e.innerText).length < want.length + 12) : null);
  if (!hit) return false;
  document.querySelectorAll('[data-nbk="' + a.k + '"]').forEach(e => e.removeAttribute('data-nbk'));
  hit.setAttribute('data-nbk', a.k); return true;
}"""

JS_MARK_INPUT = r"""(a) => {
  const norm = s => (s || '').replace(/\s+/g, '');
  const want = norm(a.label);
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const labs = [...document.querySelectorAll('th, td, label, span, div, dt')].filter(e => vis(e) && norm(e.innerText) === want);
  for (const L of labs) {
    let box = L.closest('tr') || L.parentElement;
    for (let up = 0; up < 3 && box; up++) {
      const ins = [...box.querySelectorAll('input')].filter(i => vis(i) && i.type !== 'hidden' && i.type !== 'checkbox' && i.type !== 'radio'
        && (L.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (ins.length > (a.n || 0)) {
        document.querySelectorAll('[data-nbk="' + a.k + '"]').forEach(e => e.removeAttribute('data-nbk'));
        ins[a.n || 0].setAttribute('data-nbk', a.k);
        return { ok: true, v: ins[a.n || 0].value, ro: ins[a.n || 0].readOnly || ins[a.n || 0].disabled };
      }
      box = box.parentElement;
    }
  }
  return { ok: false };
}"""

# 화면 구조 요약 (실패 · 학습용 · 값은 짧게, 카드번호는 가림)
JS_DIAG = r"""() => {
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const mask = s => String(s || '').replace(/\d{4}-\d{4}-\d{4}-(\d{4})/g, '****-****-****-$1').replace(/\b\d{12,16}\b/g, m => '****' + m.slice(-4));
  const txt = e => mask((e.innerText || e.value || '').replace(/\s+/g, ' ').trim()).slice(0, 40);
  const btns = [...document.querySelectorAll('button, [role=button], a')].filter(vis).map(txt).filter(Boolean);
  const ins = [...document.querySelectorAll('input, select, textarea')].filter(vis).slice(0, 80).map(e => ({ tag: e.tagName, type: e.type, id: e.id, name: e.name, cls: String(e.className).slice(0, 60), ph: e.placeholder || '', v: mask(e.value).slice(0, 30) }));
  const heads = [...document.querySelectorAll('th')].filter(vis).map(txt).filter(Boolean).slice(0, 80);
  const grids = [...document.querySelectorAll('canvas, [class*="grid" i], [class*="Grid"]')].filter(vis).slice(0, 20).map(e => e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 60));
  const wins = [...document.querySelectorAll('.k-window, [class*="dialog" i], [class*="popup" i], [role=dialog]')].filter(vis).slice(0, 8).map(e => txt(e));
  return { url: location.href, title: document.title, btns: [...new Set(btns)].slice(0, 80), ins, heads, grids, wins,
           frames: [...document.querySelectorAll('iframe')].map(f => f.id + ' ' + (f.src || '').slice(0, 100)),
           text: mask(document.body ? document.body.innerText : '').replace(/\n{2,}/g, '\n').slice(0, 2500),
           globals: Object.keys(window).filter(k => /dews|grid|RealGrid|obt|dz/i.test(k)).slice(0, 30) };
}"""

# 학습: 사람이 누른 곳을 기록 (글자 · 칸 · 가까운 라벨 · 값은 기록하지 않음)
JS_REC = r"""() => {
  if (window.__nbRec) return true; window.__nbRec = 1;
  const d = e => { const t = (e.innerText || e.value || e.title || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const row = e.closest('tr'); const lab = row ? (row.querySelector('th') || {}).innerText : '';
    return { tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 60), t: /\d{4}-\d{4}-\d{4}-\d{4}/.test(t) ? '(카드번호)' : t, lab: (lab || '').replace(/\s+/g, ' ').trim().slice(0, 20) }; };
  const send = (k, e) => { try { window.nbRec && window.nbRec({ k: k, el: d(e.target), x: e.clientX, y: e.clientY, at: Date.now() }); } catch (x) {} };
  document.addEventListener('click', e => send('click', e), true);
  document.addEventListener('dblclick', e => send('dbl', e), true);
  document.addEventListener('change', e => send('change', e), true);
  return true;
}"""


def card_frames(pg):
    try:
        return [pg.main_frame] + [f for f in pg.frames if f is not pg.main_frame]
    except Exception:
        return [pg.main_frame]


def card_find(pg, text):
    """글자가 보이는 프레임을 찾음 (지출결의서 창이 iframe 안에 있을 수 있음)"""
    for f in card_frames(pg):
        try:
            if f.evaluate("(t) => !!document.body && document.body.innerText.indexOf(t) >= 0", text):
                return f
        except Exception:
            pass
    return None


def card_click(fr, text, prefix=False, dbl=False):
    k = "b" + str(int(time.time() * 1000) % 100000)
    if not fr.evaluate(JS_MARK_BTN, {"t": text, "k": k, "prefix": prefix}):
        return False
    el = fr.locator('[data-nbk="%s"]' % k).first
    if dbl:
        el.dblclick(timeout=5000)
    else:
        el.click(timeout=5000)
    return True


def card_fill(fr, label, value, n=0):
    k = "i" + str(int(time.time() * 1000) % 100000) + str(n)
    r = fr.evaluate(JS_MARK_INPUT, {"label": label, "k": k, "n": n})
    if not r.get("ok"):
        return {"ok": False, "err": "'%s' 칸을 찾지 못했습니다" % label}
    el = fr.locator('[data-nbk="%s"]' % k).first
    try:
        el.click(timeout=3000)
        el.fill("", timeout=3000)
        el.type(value.replace("-", ""), delay=20)   # 더존 날짜칸은 숫자만 쳐도 됨
        el.press("Enter")
    except Exception:
        try:
            el.fill(value, timeout=3000)
            el.press("Enter")
        except Exception as e:
            return {"ok": False, "err": "'%s' 칸에 넣지 못했습니다 (%s)" % (label, str(e)[:60])}
    time.sleep(0.4)
    v = el.input_value() if el.count() else ""
    ok = re.sub(r"\D", "", v) == re.sub(r"\D", "", value)
    return {"ok": ok, "v": v}


def card_rows_from_json(items):
    """검색 때 받은 데이터 중 카드 승인 목록처럼 보이는 것을 골라 앱에 보일 칸으로 바꿈 (금액 · 승인일시 · 가맹점)"""
    best = None
    for url, data in items:
        stack = [data]
        while stack:
            x = stack.pop()
            if isinstance(x, dict):
                stack.extend(x.values())
            elif isinstance(x, list) and x and all(isinstance(o, dict) for o in x[:5]):
                o = x[0]
                ks = " ".join(o.keys()).upper()
                score = sum(1 for w in ("AMT", "APPR", "MERC", "CARD", "DT", "DATE", "AMOUNT", "STORE") if w in ks)
                if score >= 2 and (best is None or score > best[0] or (score == best[0] and len(x) > len(best[2]))):
                    best = (score, url, x)
                stack.extend(x[:3])
    if not best:
        return [], None
    _, url, arr = best

    def pick(o, pats, num=False):
        for k, v in o.items():
            K = k.upper()
            if any(pt in K for pt in pats) and v not in (None, ""):
                if num:
                    try:
                        return float(str(v).replace(",", ""))
                    except Exception:
                        continue
                return str(v)
        return None
    rows = []
    for o in arr[:300]:
        dtv = pick(o, ("APPR_DT", "APPRDT", "APPR_DATE", "USE_DT", "DT", "DATE")) or ""
        tm = pick(o, ("APPR_TM", "TIME", "TM")) or ""
        amt = pick(o, ("TOT_AMT", "APPR_AMT", "AMT", "AMOUNT"), num=True)
        mer = pick(o, ("MERC_NM", "MERCH", "STORE", "SHOP", "TR_NM", "PARTNER", "NM")) or ""
        cancel = any(str(v) in ("취소", "Y") for k, v in o.items() if "CANCEL" in k.upper() or "CNCL" in k.upper())
        rows.append({"dt": dtv[:10], "tm": tm[:8], "mer": mer[:40], "amt": amt, "cancel": cancel})
    keys = list(arr[0].keys())[:60]
    return rows, {"url": url[:160], "keys": keys, "n": len(arr)}


ERP_CARD = os.environ.get("NB_ERP_CARD") or "https://erp.ninebell.co.kr/FI/GLDDOC00300"   # 재무회계 > 총괄관리 > 전표관리 > 결의서입력 (전사공통(회계) 소속)

# 2026-12-18 Smart PM 법인카드 에이전트와 같은 흐름 (6묶음 18단계) · 저장(F7)까지 하고 상신은 직접
#   접속(로그인 · 회계 사용자 · 결의서입력) → 결의서 준비(결의구분 카드 · F3 · 회계일 · 증빙 · 법인카드) → 승인내역 조회(카드 전체 · 기간 · 조회)
#   → 건별 입력(예산단위 · 프로젝트 목록 준비 → 제조1-B 화면에서 행마다 고르고 '입력 완료' → 행별 반영) → 문서 반영(과세 적용 → F3 · 불공 → 재조회 · 반영 · 적용) → 저장(F7)
# ERP 소속(부서) 전환: 오른쪽 위 프로필 → 소속 목록에서 이름 고르기 → 변경적용 (화면 구조는 진단 기록에 남김)
JS_SW_DISMISS = r"""() => { let n = 0; const seen = new Set();
  for (const b of document.querySelectorAll('button, a, input[type=button], span, div')) {
    if (!b.getClientRects().length) continue; const t = (b.innerText || b.value || '').trim(); if (t !== '확인') continue;
    const c = b.closest('button, a') || b; if (seen.has(c)) continue; seen.add(c); c.click(); n++; }
  return n; }"""
JS_SW_GROUPNOW = r"""() => { const t = document.body ? document.body.innerText : ''; const m = t.match(/전사공통\([^)]{1,8}\)/); return m ? m[0] : ''; }"""
JS_SW_OPEN = r"""() => {
  const W = innerWidth, vis = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.top < 90 && r.left > W * 0.55; };
  const cand = [...document.querySelectorAll('img, [class*=profile i], [class*=user i], [class*=photo i], [class*=thumb i], [class*=avatar i], [class*=myinfo i], [id*=profile i], [id*=user i]')].filter(vis);
  cand.sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left);
  const pick = cand.find(e => e.tagName === 'IMG') || cand[0]; if (!pick) return '';
  const r = pick.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, el: (pick.tagName + '.' + (pick.className || '') + '#' + (pick.id || '')).slice(0, 80) }; }"""
# 2026-12-21 실제 옴니솔 확인: 프로필 창 안 소속은 숨은 <select>(옵션 '전사공통(회계)' value 9000) + 보이는 드롭다운 → 드롭다운을 눌러 목록에서 고르고 '변경적용'
JS_SW_DD = r"""(name) => {
  const sel = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => (o.text || '').trim() === name));
  if (!sel) return null;
  const cur = (sel.options[sel.selectedIndex] || {}).text || '';
  let w = sel.closest('[role=listbox]') || sel.parentElement; let r = w.getBoundingClientRect();
  for (let k = 0; k < 4 && (r.width < 5 || r.height < 5); k++) { w = w.parentElement; r = w.getBoundingClientRect(); }
  return { cur: cur.trim(), x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
}"""
JS_SW_OPT = r"""(name) => {
  const N = name.replace(/\s/g, '');
  const c = [...document.querySelectorAll('li, span, div, a, p')].filter(e => !e.closest('select') && e.offsetWidth > 5 && e.offsetHeight > 5 && (e.innerText || '').replace(/\s/g, '').startsWith(N) && (e.innerText || '').replace(/\s/g, '').length <= N.length + 3);
  c.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length || a.offsetHeight - b.offsetHeight);
  const vh = innerHeight;
  for (const e of c) { const r = e.getBoundingClientRect(); if (r.top >= 0 && r.top < vh) return { x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2, t: (e.innerText || '').trim().slice(0, 20), tag: e.tagName }; }
  return null;
}"""
JS_SW_SELVAL = r"""(name) => { const sel = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => (o.text || '').trim() === name)); return sel ? ((sel.options[sel.selectedIndex] || {}).text || '').trim() : ''; }"""
JS_SW_APPLY_AT = r"""() => { const b = [...document.querySelectorAll('button, a, input[type=button]')].find(x => x.getClientRects().length && /^변경\s*적용$/.test((x.innerText || x.value || '').trim()));
  if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }"""
JS_SW_PICK = JS_SW_DD
JS_SW_APPLY = r"""() => { const b = [...document.querySelectorAll('button, a, input[type=button], span')].filter(x => x.getClientRects().length && /^(변경\s*적용|적용)$/.test((x.innerText || x.value || '').trim()));
  if (!b.length) return ''; (b[0].closest('button, a') || b[0]).click(); return (b[0].innerText || b[0].value || '').trim(); }"""
JS_SW_SNAP = r"""() => [...document.querySelectorAll('body *')].filter(e => !e.children.length && e.getClientRects().length && (e.getBoundingClientRect().left > innerWidth * 0.45))
  .map(e => (e.innerText || e.value || '').trim()).filter(t => t && t.length < 40).slice(0, 120)"""


def ev_frames(pg, js, arg=None, collect=False):
    """메인 화면과 안쪽 화면(iframe) 모두에서 실행 · 옴니솔 알림창 · 프로필 창은 iframe 안에 뜨기도 함"""
    out = []
    for fr in [pg.main_frame] + [f for f in pg.frames if f != pg.main_frame]:
        try:
            r = fr.evaluate(js, arg) if arg is not None else fr.evaluate(js)
        except Exception:
            continue
        if collect:
            if r:
                out.append({"frame": (fr.url or "")[-60:], "v": r})
        elif r:
            return r
    return out if collect else None


def sw_dismiss(pg):
    """'해당 모듈 또는 메뉴를 찾을 수 없습니다' 같은 알림의 확인을 모든 화면에서 누름 (못 찾으면 Enter) · ERP공지/회사공지 창도 닫음"""
    n = 0
    try:
        n += ev_frames(pg, JS_CLOSE_POPUPS) or 0
    except Exception:
        pass
    try:   # 2026-12-21 실제 화면: 옴니솔 알림의 '확인'은 스크립트 클릭으로 안 닫힘 → 실제 마우스로 누름 (겹쳐 뜬 것까지)
        for _ in range(4):
            r = pg.evaluate("""() => { const b = [...document.querySelectorAll('button, a, input[type=button]')].filter(x => x.offsetWidth > 5 && (x.innerText || x.value || '').trim() === '확인');
              const t = b[b.length - 1]; if (!t) return null; const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }""")
            if not r:
                break
            pg.mouse.click(r["x"], r["y"])
            n += 1
            B.pump(300)
    except Exception:
        pass
    for fr in [pg.main_frame] + [f for f in pg.frames if f != pg.main_frame]:
        try:
            n += fr.evaluate(JS_SW_DISMISS) or 0
        except Exception:
            pass
    if not n:
        for fr in pg.frames:
            try:
                el = fr.get_by_text("확인", exact=True).first
                if el.count() and el.is_visible():
                    el.click(timeout=1500)
                    n += 1
            except Exception:
                pass
    if not n:
        try:
            pg.keyboard.press("Enter")
        except Exception:
            pass
    return n


def erp_switch_group(pg, name, back_url):
    """결의서입력 등이 '해당 모듈 또는 메뉴를 찾을 수 없습니다'일 때 소속을 바꿈 · 결과 한 줄을 돌려줌 (실패해도 예외 없이)"""
    st = {"name": name}

    def W(cond, sec, every=0.2):   # 시간이 지나도 예외 없이 None
        try:
            return B.wait(cond, sec, every=every, what="")
        except TimeoutError:
            return None
    try:
        JS_ERRDLG = "() => [...document.querySelectorAll('body *')].some(e => !e.children.length && e.getClientRects().length && /모듈 또는 메뉴를 찾을 수 없/.test(e.innerText || ''))"

        def calm(sec):   # 2026-12-28: 알림을 닫으며 조용해질 때까지만 (예전엔 정해진 시간을 다 기다림)
            d, quiet, end = 0, 0, time.time() + sec
            while time.time() < end:
                n0 = sw_dismiss(pg)
                d += n0 or 0
                if not n0 and not ev(pg, JS_ERRDLG):
                    quiet += 1
                    if quiet >= 2:
                        break
                else:
                    quiet = 0
                B.pump(250)
            return d
        st["dismiss"] = calm(4)
        if ev(pg, JS_SW_OPEN):   # 2026-12-28: 지금 화면 머리 줄에 프로필이 있으면 ERP 첫 화면으로 다시 가지 않음 (5초쯤 줄임)
            st["home"] = "그대로"
        else:
            u = urlparse(back_url)
            B.go(pg, "%s://%s/" % (u.scheme, u.netloc))   # ERP 첫 화면 (머리 줄에 프로필이 있음)
            W(lambda: ev(pg, JS_SW_OPEN) or None, 10, 0.3)
            st["home"] = "첫 화면"
            st["dismiss"] += calm(6)   # 첫 화면이 지난번 메뉴(결의서입력)를 다시 열어 같은 알림이 또 뜸 → 닫고 진행
        st["frames"] = [(f.url or "")[-80:] for f in pg.frames][:12]
        st["screen0"] = ev_frames(pg, JS_SW_SNAP, collect=True)
        st["before"] = ev_frames(pg, JS_SW_GROUPNOW)
        ddok = lambda: (lambda d: d if (d and d.get("w", 0) > 5) else None)(ev(pg, JS_SW_DD, name))
        op0 = ev(pg, JS_SW_OPEN)   # 오른쪽 위 프로필 사진 위치 → 실제 마우스로 누름
        if op0:
            pg.mouse.click(op0["x"], op0["y"])
        st["open"] = op0 and op0["el"]
        dd0 = op0 and W(ddok, 2.5)   # 2026-12-28: 프로필 창이 뜨면 바로 (예전엔 1.5초 고정)
        if op0 and not dd0:   # 창이 안 열렸으면 한 번 더
            ev_frames(pg, JS_CLOSE_POPUPS)
            pg.mouse.click(op0["x"], op0["y"])
            W(ddok, 3)
        st["panel"] = ev_frames(pg, JS_SW_SNAP, collect=True)
        dd = ev(pg, JS_SW_DD, name)
        st["dd"] = dd
        if dd and dd["cur"] == name:
            st["pick"] = "이미 " + name
        elif dd and dd.get("w", 0) > 5:
            pg.mouse.click(dd["x"], dd["y"])   # 드롭다운 열기 (화면 위젯이라 실제 마우스로 누름)
            op = W(lambda: ev(pg, JS_SW_OPT, name) or None, 2, 0.15)
            st["opt"] = op
            if op:
                pg.mouse.click(op["x"], op["y"])
                B.pump(500)
            st["pick"] = ev(pg, JS_SW_SELVAL, name) == name and "목록"
            if not st["pick"]:   # 목록을 못 눌렀으면 키보드로 (드롭다운을 다시 열고 아래 화살표로 이름이 될 때까지)
                pg.mouse.click(dd["x"], dd["y"])
                B.pump(400)
                for _ in range(6):
                    pg.keyboard.press("ArrowDown")
                    B.pump(200)
                    pg.keyboard.press("Enter")
                    B.pump(300)
                    if ev(pg, JS_SW_SELVAL, name) == name:
                        st["pick"] = "키보드"
                        break
                    pg.mouse.click(dd["x"], dd["y"])
                    B.pump(300)
        if st.get("pick") and not str(st["pick"]).startswith("이미"):
            ap = ev(pg, JS_SW_APPLY_AT)
            if ap:
                pg.mouse.click(ap["x"], ap["y"])
                st["apply"] = "변경적용"
            B.pump(600)
            tl = time.time()
            for _ in range(30):   # 변경적용 → ERP가 다시 그림 (LOADING) · 끝날 때까지
                try:
                    if pg.evaluate("() => document.readyState === 'complete' && !/LOADING/.test((document.body.innerText || '').slice(0, 400))"):
                        break
                except Exception:
                    pass
                B.pump(500)
            st["load"] = round(time.time() - tl, 1)   # 2026-12-29: 어디서 오래 걸리는지 기록
        elif st.get("pick"):
            st["apply"] = "그대로"
        sw_dismiss(pg)
        st["after"] = ev_frames(pg, JS_SW_GROUPNOW)
    except Exception as e:
        st["err"] = str(e)[:160]
    DIAG["card"]["group"] = st
    if not st.get("open"):
        return "오른쪽 위 프로필을 찾지 못함"
    if not st.get("pick"):
        return "소속 목록에서 %s을(를) 찾지 못함" % name
    if not st.get("apply"):
        return "변경적용 버튼을 찾지 못함"
    return "프로필 → %s → %s" % (name, st["apply"])


JS_GL_STATE = r"""() => {
  const t = document.body ? document.body.innerText : '';
  const pw = [...document.querySelectorAll('input[type=password]')].some(e => e.getClientRects().length);
  let ready = false; try { ready = !!(window.$ && $('#s_abdocu_fg_cd').data('dewsControl') && $('#grid').data('dewsControl')); } catch (e) {}
  const loading = document.readyState !== 'complete' || /LOADING/.test(t.slice(0, 400));
  return { login: pw && /LOG\s*IN/.test(t), ready, loading, url: location.href, noAuth: /권한이 없|접근 권한|모듈 또는 메뉴를 찾을 수 없/.test(t) };
}"""

# 결의구분 '카드'
JS_GL_GUBUN = r"""() => {
  const C = id => $('#' + id).data('dewsControl');
  try { const n = document.getElementById('notice-dialog-close'); if (n && n.getClientRects().length) n.click(); } catch (e) {}
  const fg = C('s_abdocu_fg_cd'); fg.value('52'); try { fg.trigger && fg.trigger('change'); } catch (e) {}
  return fg.value() === '52';
}"""
JS_GL_ADD = r"""() => { const g = $('#grid').data('dewsControl'); const before = g.dataItems().length; dews.ui.mainbuttons.add.click(); return before; }"""
JS_GL_HDR = r"""(a) => {
  const g = $('#grid').data('dewsControl'); const rows = g.dataItems(); const i = g.select();
  if (i == null || i < 0 || !rows[i]) return { ok: false, n: rows.length };
  if (a.acc) { const [y, m, d] = a.acc.split('-').map(Number); try { g.setCellValue(i, 'ACTG_DT', new Date(y, m - 1, d)); } catch (e) {} }
  if (a.memo) { try { g.setCellValue(i, 'CNSUL_DC', a.memo); } catch (e) {} }
  const r2 = g.dataItems()[i]; const dt = r2.ACTG_DT instanceof Date ? r2.ACTG_DT : null;
  return { ok: r2.ABDOCU_FG_CD === '52', fg: r2.ABDOCU_FG_CD, acc: dt ? dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') : String(r2.ACTG_DT), memo: r2.CNSUL_DC || '', idx: i, no: r2.ABDOCU_NO || '' };
}"""
# 상세 n번째 행 '증빙' 칸 위치 (돋보기 누를 자리) · n이 없으면 마지막 행
JS_GL_SAVED = r"""(a) => { const g = $('#grid').data('dewsControl'); const D = d => d instanceof Date ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : String(d || '').slice(0, 10);
  return g.dataItems().filter(x => x.ABDOCU_NO && (a.any || ((x.CNSUL_DC || '').trim() === String(a.memo || '').trim() && (!a.acc || D(x.ACTG_DT) === a.acc)))).map(x => x.ABDOCU_NO); }"""
# 결의서입력 위쪽 버튼 중 '결재상신'(전자결재) 찾기 · 저장된 결의서 줄 체크 (2026-12-22)
JS_GL_APPR = r"""(a) => {
  const out = { keys: [], cands: [] };
  try { const g = $('#grid').data('dewsControl'); const rows = g.dataItems(); const i = rows.findIndex(x => String(x.ABDOCU_NO || '') === a.no);
    if (i >= 0) { try { g._grid._gv.checkAll(false); } catch (e) {} try { g.select(i); } catch (e) {} try { g._grid._gv.checkItem(i, true); } catch (e) {} out.row = i; } } catch (e) { out.rowErr = String(e); }
  const T = e => [e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('data-original-title'), e.innerText, e.getAttribute('data-tooltip')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  try { out.keys = Object.keys(dews.ui.mainbuttons || {}); } catch (e) {}
  const els = [...document.querySelectorAll('button, a, [role="button"], .dews-mainbutton, [class*="mainbutton"] *')].filter(e => e.getClientRects().length && !e.closest('.k-window'));
  for (const e of els) { const t = T(e); if (/결재\s*상신|전자\s*결재|결재\s*요청|상신/.test(t) && !/목록|조회|취소|회수/.test(t)) out.cands.push({ t: t.slice(0, 40), cls: String(e.className || '').slice(0, 60), id: e.id || '' }); }
  if (a.click) {   // 2026-12-22 실제 ERP: 위쪽 버튼 dews.ui.mainbuttons.approval = 결재상신 (위 메뉴 '전자결재' 바로가기를 누르던 것 고침)
    try { const b = dews.ui.mainbuttons.approval; if (b && b.click) { b.click(); out.clicked = 'approval'; return out; } } catch (e) { out.err = String(e); }
    const b = els.find(e => { const t = T(e); return /결재\s*상신/.test(t) && !e.closest('[class*="module-link"], .gw, header, nav'); });
    if (b) { b.click(); out.clicked = T(b).slice(0, 40); }
  }
  return out;
}"""
JS_GL_HROWS = r"""() => { try { return $('#grid').data('dewsControl').dataItems().slice(0, 5).map(x => ({ no: x.ABDOCU_NO || '', st: x.DOCU_ST_NM || x.ABDOCU_ST_NM || x.ST_NM || '', memo: x.CNSUL_DC || '', amt: x.AMT || x.TOT_AMT || '', state: x.__state || x._state || '' })); } catch (e) { return String(e); } }"""
JS_GL_EVDN_POS = r"""(n) => {
  const gd = $('#gridDetail').data('dewsControl'); const L = gd.dataItems().length; const r = n == null || n < 0 ? L - 1 : n; if (r < 0) return null;
  gd.setFocus(); gd.select(r, 'EVDN_TP_NM');
  const b = gd._grid.getCellBounds(r, 'EVDN_TP_NM', true);
  return b ? { x: b.x + b.width - 6, y: b.y + b.height / 2, tx: b.x + b.width / 2, r, L } : null;
}"""
JS_GL_RMK = r"""(a) => {   // 결의서 상세 그리드 '적요' 칸이 비었으면 채움 (2026-12-22)
  const gd = $('#gridDetail').data('dewsControl'); if (!gd) return { err: 'nogrid' };
  let f = null; const walk = cs => (cs || []).forEach(c => { if (c.columns) walk(c.columns); const h = c.header ? (typeof c.header === 'string' ? c.header : c.header.text) : ''; if (!f && String(h).replace(/\s/g, '') === '적요') f = c.fieldName || c.name; });
  try { const gv = gd._grid._gv || gd._grid; walk(gv.getColumns ? gv.getColumns() : []); } catch (e) {}
  if (!f) { try { (gd.columns || gd.options.columns || []).forEach(c => { if (!f && String(c.title || '').replace(/\s/g, '') === '적요') f = c.field; }); } catch (e) {} }
  if (!f) return { err: 'nofield' };
  const rows = gd.dataItems(), out = [];
  rows.forEach((r, i) => { const want = (a.notes || {})[String(i)] || a.note || ''; if (!String(r[f] || '').trim() && want) {
      let ok = false; try { gd.setCellValue(i, f, want); ok = true; } catch (e) {}
      if (!ok) { try { gd._grid._dp.setValue(i, f, want); ok = true; } catch (e) {} }
      if (!ok) { try { r[f] = want; gd.updateRow && gd.updateRow(i, r); ok = true; } catch (e) {} }
      out.push([i, ok]); } });
  return { f, filled: out, vals: gd.dataItems().map(r => r[f] || '') };
}"""
JS_GL_DET = r"""() => { const gd = $('#gridDetail').data('dewsControl'); return gd.dataItems().map(x => ({ ev: x.EVDN_TP_NM || '', cd: x.EVDN_TP_CD || '', amt: +x.TOTAL_AMT || +x.SUPPLY_AMT || 0, card: x.CARD_APRVL_DT || '' })); }"""
# 떠 있는 창(k-window) 목록: 제목 · 그리드 · 버튼
JS_GL_WINS = r"""() => [...document.querySelectorAll('.k-window')].filter(w => w.getClientRects().length).map(w => ({
  t: ((w.querySelector('.k-window-title') || {}).innerText || '').trim(), text: (w.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
  grids: [...w.querySelectorAll('.dews-ui-grid')].map(g => g.id), btns: [...w.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => (b.innerText || '').trim()).filter(Boolean) }))"""
# 창 제목으로 찾아 그 안의 코드 그리드에서 행을 골라 '적용'
#   code: [필드, 값] 딱 맞는 행 · text: 값이 글자와 같은 행 · match: {필드: 값} 모두 같은 행 · names: 행 값들에 이 글자들이 모두 그대로 있는 행 · all: 전체 체크
JS_GL_PICK = r"""(a) => {
  const w = (() => { const ws = [...document.querySelectorAll('.k-window')].filter(x => x.getClientRects().length), T = x => ((x.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, ''), k = String(a.title).replace(/\s/g, ''); return ws.find(x => T(x) === k) || (a.exact ? null : ws.find(x => T(x) && T(x) !== '법인카드' && T(x) !== '결의서입력' && (T(x).includes(k) || (k.length > 2 && T(x).length > 2 && k.includes(T(x)))))); })();
  if (!w) return { ok: false, err: 'nowin' };
  // 2026-12-22: 창 안 그리드가 여러 개(프로젝트(WBS) 창은 트리 그리드) → 줄이 가장 많은 그리드 (첫 그리드만 보다가 'nogrid'로 멈추던 것)
  let g = null, best = -1;
  for (const ge of w.querySelectorAll('.dews-ui-grid, .dews-ui-treegrid, [class*="dews-ui-"][class*="grid"]')) { let c = null; try { c = $(ge).data('dewsControl'); } catch (e) {} if (!c || typeof c.dataItems !== 'function') continue; let n = 0; try { n = (c.dataItems() || []).length; } catch (e) {} if (n > best) { best = n; g = c; } }
  if (!g) return { ok: false, err: 'nogrid' };
  const rows = g.dataItems(); let idx = -1;
  const close = () => { const c = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === '닫기'); if (c) c.click(); };
  const S = v => String(v == null ? '' : v).trim();
  if (a.all) { if (!rows.length) { if (a.final !== false) close(); return { ok: false, err: 'empty', n: 0 }; } try { g._grid._gv.checkAll(true); } catch (e) { try { g.select(0); } catch (e2) {} } }
  else {
    if (a.match) idx = rows.findIndex(r => Object.keys(a.match).every(k => S(r[k]) === S(a.match[k])));
    if (idx < 0 && a.code) idx = rows.findIndex(r => S(r[a.code[0]]) === a.code[1]);
    if (idx < 0 && a.names) idx = rows.findIndex(r => { const vs = Object.values(r).map(S); return a.names.filter(Boolean).every(n => vs.includes(S(n))); });
    if (idx < 0 && a.text) idx = rows.findIndex(r => Object.values(r).some(v => S(v) === a.text));
    if (idx < 0 && a.first && rows.length) idx = 0;
    if (idx < 0) return { ok: false, err: 'norow', n: rows.length, sample: rows.slice(0, 3).map(r => Object.values(r).slice(0, 6).join('|')) };
    try { g.select(idx); } catch (e) { try { g._grid._gv.setCurrent({ itemIndex: idx }); } catch (e2) {} }
    try { g._grid._gv.checkItem(idx, true); } catch (e) {}
    if (a.pos) {   // 2026-12-22: 줄 위치 · 적용 버튼 위치만 돌려줌 → 실제 마우스로 누름 (스크립트 선택은 WBS 창이 값으로 안 받음)
      const ge = g.element ? g.element[0] || g.element : null; const gr = (ge && ge.getBoundingClientRect) ? ge.getBoundingClientRect() : null;
      let cb = null; const flds = Object.keys(rows[idx] || {}).filter(k => !/^__/.test(k));
      for (const f of [a.field].concat(flds)) { if (!f) continue; try { const b = g._grid.getCellBounds(idx, f, true); if (b && b.width) { cb = { x: b.x, y: b.y, w: b.width, h: b.height, f }; break; } } catch (e) {} }
      const ab = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === '적용'); const br = ab && ab.getBoundingClientRect();
      return { ok: true, pos: true, idx, n: rows.length, cell: cb, grid: gr ? { x: gr.left, y: gr.top, w: gr.width, h: gr.height } : null, apply: br ? { x: br.left + br.width / 2, y: br.top + br.height / 2 } : null };
    }
  }
  const b = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === '적용'); if (!b) return { ok: false, err: 'nobtn' };
  b.click(); return { ok: true, n: rows.length, idx };
}"""
# 창 제목으로 찾아 버튼 누르기 (닫기 · 조회 · 일괄적용 · 적용)
JS_WIN_BTN = r"""(a) => {
  const w = (() => { const ws = [...document.querySelectorAll('.k-window')].filter(x => x.getClientRects().length), T = x => ((x.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, ''), k = String(a.title).replace(/\s/g, ''); return ws.find(x => T(x) === k) || (a.exact ? null : ws.find(x => T(x) && T(x) !== '법인카드' && T(x) !== '결의서입력' && (T(x).includes(k) || (k.length > 2 && T(x).length > 2 && k.includes(T(x)))))); })();
  if (!w) return false; const b = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === a.btn); if (!b) return false; b.click(); return true;
}"""
# 창 안의 그리드 읽기: 머리글 글자 → 필드 이름, 행 값 (코드 도움창 · 승인내역)
JS_WIN_GRID = r"""(a) => {
  const w = (() => { const ws = [...document.querySelectorAll('.k-window')].filter(x => x.getClientRects().length), T = x => ((x.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, ''), k = String(a.title).replace(/\s/g, ''); return ws.find(x => T(x) === k) || (a.exact ? null : ws.find(x => T(x) && T(x) !== '법인카드' && T(x) !== '결의서입력' && (T(x).includes(k) || (k.length > 2 && T(x).length > 2 && k.includes(T(x)))))); })();
  if (!w) return null;
  // 2026-12-21: 창 안 그리드가 여러 개(트리 그리드 포함)일 수 있음 → 줄이 가장 많은 그리드를 씀 (프로젝트(WBS) 창 0줄 문제)
  const cands = a.id ? [w.querySelector('#' + a.id)] : [...w.querySelectorAll('.dews-ui-grid, .dews-ui-treegrid, [class*="dews-ui-"][class*="grid"]')];
  let g = null, best = -1;
  for (const ge of cands) { let c = null; try { c = ge && $(ge).data('dewsControl'); } catch (e) {} if (!c || typeof c.dataItems !== 'function') continue; let n = 0; try { n = (c.dataItems() || []).length; } catch (e) {} if (n > best) { best = n; g = c; } }
  if (!g) return null;
  const heads = {}; const walk = cs => (cs || []).forEach(c => { if (c.columns) walk(c.columns); const f = c.fieldName || c.name; const h = c.header ? (typeof c.header === 'string' ? c.header : c.header.text) : ''; if (f && h) heads[String(h).replace(/\s+/g, '')] = f; });
  try { const gv = g._grid._gv || g._grid; walk(gv.getColumns ? gv.getColumns() : []); } catch (e) {}
  // 2026-12-21: 머리글을 못 읽던 것(예산단위 이름 자리에 D2505 · 암호 같은 값) → 그리드 안에서 getColumns가 있는 것을 찾아 머리글 ↔ 필드 이름을 읽음
  if (!Object.keys(heads).length) {
    const seen = new Set(), q = [[g, 0]];
    while (q.length) { const [o, d] = q.shift(); if (!o || typeof o !== 'object' || seen.has(o) || d > 3) continue; seen.add(o);
      try { if (typeof o.getColumns === 'function') { walk(o.getColumns()); if (Object.keys(heads).length) break; } } catch (e) {}
      try { if (Array.isArray(o.columns)) o.columns.forEach(c => { const f = c.field || c.fieldName || c.name, h = c.title || (c.header && (c.header.text || c.header)) || ''; if (f && typeof h === 'string' && h) heads[h.replace(/\s+/g, '')] = f; }); } catch (e) {}
      if (Object.keys(heads).length) break;
      for (const k of Object.keys(o).slice(0, 80)) { const v = o[k]; if (v && typeof v === 'object' && !(v instanceof Element) && !Array.isArray(v)) q.push([v, d + 1]); }
    }
  }
  try { (g.columns || g.options && g.options.columns || []).forEach(c => { if (c.field && c.title) heads[String(c.title).replace(/\s+/g, '')] = c.field; }); } catch (e) {}
  const rows = []; (function flat(arr) { (arr || []).forEach(r => { rows.push(r); const ch = r && (r.children || r.items || r._children); if (Array.isArray(ch) && ch.length) flat(ch); }); })(g.dataItems()); const out = [];
  for (const r of rows.slice(0, a.max || 5000)) { const o = {}; for (const k in r) { const v = r[k]; if (v == null) continue;
      if (typeof v === 'object' && !(v instanceof Date)) { if (!Array.isArray(v)) for (const k2 in v) { const v2 = v[k2]; if (v2 != null && typeof v2 !== 'object' && typeof v2 !== 'function') o[k + '.' + k2] = v2; } continue; }
      if (typeof v === 'function') continue; o[k] = v instanceof Date ? (v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0')) : v; } out.push(o); }
  /* 2026-12-23: 날짜를 toISOString(세계 표준시)로 바꾸면 한국 날짜가 하루 앞당겨짐 (ERP 12-04 → 12-03) → 이 PC 날짜 그대로 */
  return { heads, rows: out, n: rows.length };
}"""
# 창 안에서 이름표(예산단위 · 프로젝트 · 적요 · 검색어)가 붙은 입력 칸 찾기 → 위치 · 글자 넣기
JS_WIN_FIELD = r"""(a) => {
  const w = (() => { const ws = [...document.querySelectorAll('.k-window')].filter(x => x.getClientRects().length), T = x => ((x.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, ''), k = String(a.title).replace(/\s/g, ''); return ws.find(x => T(x) === k) || (a.exact ? null : ws.find(x => T(x) && T(x) !== '법인카드' && T(x) !== '결의서입력' && (T(x).includes(k) || (k.length > 2 && T(x).length > 2 && k.includes(T(x)))))); })();
  if (!w) return null;
  // 2026-12-21: 이름표 찾기를 넓힘 (프로젝트(WBS) 창 '프로젝트' 칸을 못 찾던 것) · 글자 = 이름표(공백 · * · : 빼고)인 가장 안쪽 요소
  const N = e => { const t = e.textContent || ''; if (t.length > 40) return ''; return (e.innerText || t).replace(/[\s*:·]/g, ''); };   // 2026-12-22: 긴 글자(표 전체)는 바로 건너뜀 · 500줄 창에서 30초 걸리던 것
  const inGrid = e => e.closest('.dews-ui-grid, .dews-ui-treegrid, [class*="rg-"], .k-grid');
  let labs = [...w.querySelectorAll('th, label, span, div, dt, dd, td, p, strong, b, li')].filter(e => e.getClientRects().length && !inGrid(e) && N(e) === a.label && !e.querySelector('input, select, textarea'));
  labs = labs.filter(e => !labs.some(o => o !== e && e.contains(o)));
  const ctl = [...w.querySelectorAll('input, .k-widget, [class*="dews-ui-codepicker"], [class*="dews-ui-dropdown"], [class*="dews-ui-multicodepicker"], .k-dropdown-wrap, select')].filter(i => !(i.tagName === 'INPUT' && (i.type === 'hidden' || i.type === 'checkbox')) && i.getClientRects().length && !inGrid(i) && !i.classList.contains('k-window') && !i.closest('.k-window-titlebar')).map(i => ({ i, r: i.getBoundingClientRect() })).filter(o => o.r.width > 20 && o.r.height > 8);
  for (const lb of labs) {
    const lr = lb.getBoundingClientRect(), ly = (lr.top + lr.bottom) / 2;
    let ins = ctl.filter(o => Math.abs((o.r.top + o.r.bottom) / 2 - ly) < 16 && o.r.left >= lr.right - 6).sort((p, q) => (p.r.left - q.r.left) || ((p.i.tagName === 'INPUT' ? 0 : 1) - (q.i.tagName === 'INPUT' ? 0 : 1)));
    if (!ins.length) ins = ctl.filter(o => o.r.top >= lr.bottom - 4 && o.r.top - lr.bottom < 40 && o.r.left < lr.right + 40 && o.r.right > lr.left).sort((p, q) => p.r.top - q.r.top);   // 이름표 아래에 칸이 있는 배치
    if (!ins.length) continue;
    const el = ins[0].i; const inp = el.tagName === 'INPUT' ? el : (el.querySelector('input:not([type=hidden])') || el.querySelector('input') || el);
    let box = el.closest('.dews-ui-codepicker, .dews-ui-multicodepicker, .dews-ui-textbox, .dews-ui-datepicker, .dews-ui-dropdownlist, span.k-widget, .k-widget');
    if (!box || box === w || box.contains(w) || box.classList.contains('k-window') || !w.contains(box)) box = el.tagName === 'INPUT' ? el.parentElement : el;   // 2026-12-22: 창 전체(k-window)를 칸으로 잡아 창 닫기(X)를 누르던 것 막음
    const br = box.getBoundingClientRect();
    if (a.set != null) {
      let done = false; const id = (box.querySelector('[id]') || inp).id || inp.id;
      try { const c = $('#' + id).data('dewsControl'); if (c && c.value) { c.value(a.set); done = true; } } catch (e) {}
      if (inp.tagName !== 'INPUT') return { miss: true, why: 'noinput', labs: labs.length };
      const st = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; st.call(inp, a.set);
      inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
      if (a.enter) { inp.focus(); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, which: 13, bubbles: true })); }
      try { inp.blur(); } catch (e) {}
    }
    let trig = false; if (a.dlg) { try { const id = inp.id || (box.querySelector('[id]') || {}).id; const c = id && $('#' + id).data('dewsControl'); if (c && c._triggerCodeDialog) { c._triggerCodeDialog(); trig = true; } } catch (e) {} }
    const ic = [...box.querySelectorAll('button, a, span, i, em')].filter(e => e.getClientRects().length && e !== inp && !e.closest('.k-window-titlebar, .k-window-actions') && !/close|k-i-x/i.test(String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className)) && /search|btn|icon|code|help|trigger|magn/i.test((e.className && e.className.baseVal != null ? e.className.baseVal : e.className) || '')).map(e => e.getBoundingClientRect()).filter(r => r.width > 4 && r.width < 40).sort((p, q) => q.right - p.right)[0];
    const ir = inp.getBoundingClientRect();
    return { x: br.right - 11, y: br.top + br.height / 2, ix: ic ? ic.left + ic.width / 2 : null, iy: ic ? ic.top + ic.height / 2 : null, cx: ir.left + Math.min(30, ir.width / 2), cy: ir.top + ir.height / 2,
      vw: innerWidth, vh: innerHeight, html: (box.outerHTML || '').slice(0, 700), val: inp.value || '', trig };
  }
  if (a.dump) return { miss: true, labs: labs.length, texts: [...w.querySelectorAll('th, label, span, div, td, dt')].filter(e => e.getClientRects().length && !inGrid(e) && e.children.length <= 2).map(e => N(e)).filter(t => t && t.length < 14).filter((t, i, A) => A.indexOf(t) === i).slice(0, 40),
    ctl: ctl.slice(0, 12).map(o => ({ tag: o.i.tagName, id: o.i.id || '', cls: String(o.i.className || '').slice(0, 60), x: Math.round(o.r.left), y: Math.round(o.r.top), w: Math.round(o.r.width) })) };
  return null;
}"""
# 확인 창(예/아니요)에서 글자가 맞으면 '예'
JS_GL_YES = r"""(re) => {
  const ws = [...document.querySelectorAll('.k-window, [class*="dews-ui-dialog"], [class*="confirm"], [class*="alert"], [role="dialog"]')].filter(x => x.getClientRects().length);
  for (const w of ws) { if (!new RegExp(re).test(w.innerText || '')) continue; const b = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && /^(예|확인|Yes|OK)$/.test((x.innerText || '').trim())); if (b) { b.click(); return (w.innerText || '').replace(/\s+/g, ' ').slice(0, 120) || true; } }
  return false;
}"""
# 2026-12-23: 예산단위를 넣거나 일괄적용하면 뜨는 '예산현황' 창 → 그 창의 [확인]만 누름 (다른 확인 · 예 창은 건드리지 않음)
JS_BUDGET_OK = r"""() => { const ws = [...document.querySelectorAll('.k-window')].filter(x => x.getClientRects().length && ((x.querySelector('.k-window-title') || {}).innerText || '').replace(/\s/g, '') === '예산현황');
  for (const w of ws) { const b = [...w.querySelectorAll('button')].find(x => x.getClientRects().length && (x.innerText || '').trim() === '확인'); if (b) { const t = (w.innerText || '').replace(/\s+/g, ' ').slice(0, 160); b.click(); return t || true; } }
  return false; }"""
# 화면에 떠 있는 알림 · 확인 창 글자 (제목이 있는 창 빼고)
JS_GL_ALERTS = r"""(skip) => [...document.querySelectorAll('.k-window, [class*="dews-ui-dialog"], [class*="confirm"], [class*="alert"], [role="dialog"], [class*="toast"]')].filter(x => x.getClientRects().length)
  .filter(w => !skip.includes(((w.querySelector('.k-window-title') || {}).innerText || '').trim())).map(w => (w.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 160)).filter(Boolean)"""
# 법인카드 창: 카드 · 승인일 기간 · 조회 · 체크
JS_CC_STATE = r"""() => { const C = id => { try { return $('#' + id).data('dewsControl'); } catch (e) { return null; } };
  const cg = C('creditGrid'), fp = C('finproduct_cd'), pd = C('period'); const vis = !!(cg && document.getElementById('creditGrid') && document.getElementById('creditGrid').getClientRects().length);
  let codes = []; try { codes = fp ? (fp.codes() || []) : []; } catch (e) {}
  return { open: vis, cards: codes.length, s: pd ? pd.getStartDate() : '', e: pd ? pd.getEndDate() : '', n: cg && vis ? cg.dataItems().length : 0 }; }"""
JS_CC_CARDDLG = r"""() => { const fp = $('#finproduct_cd').data('dewsControl'); try { fp._triggerCodeDialog(); return true; } catch (e) {}
  const w = $('#finproduct_cd').closest('.dews-ui-multicodepicker, .dews-multicodepicker, span, div')[0]; const b = w && w.querySelector('button, .k-i-search, [class*="search"]'); if (b) { b.click(); return true; } return false; }"""
JS_CC_PERIOD = r"""(a) => { const pd = $('#period').data('dewsControl'); pd.setStartDate(a.s); pd.setEndDate(a.e); return [pd.getStartDate(), pd.getEndDate()]; }"""
JS_CC_SEARCH = r"""() => { const b = document.getElementById('btnSearch'); if (!b) return false; b.click(); return true; }"""
JS_CC_CHECK = r"""(idx) => { const cg = $('#creditGrid').data('dewsControl'); const gv = cg._grid._gv; try { gv.checkAll(false); } catch (e) {}
  for (const i of idx) { try { gv.checkItem(i, true); } catch (e) { try { cg.checkRow && cg.checkRow(i, true); } catch (e2) {} } }
  let got = []; try { got = gv.getCheckedItems(); } catch (e) { try { got = gv.getCheckedRows(); } catch (e2) {} } return got.length; }"""

CARD_STEPS = ["로그인", "회계 사용자 전환", "결의서입력 화면", "결의구분: 카드", "상세행 추가(F3)", "회계일 설정", "증빙유형 선택", "법인카드 선택",
              "카드 전체선택", "승인일 기간", "조회", "예산단위 · 프로젝트 준비", "건별 입력", "입력값 반영", "과세분 적용", "불공 전환", "불공분 반영 · 적용", "저장(F7)"]
CARD_IDS = ["login", "user_type", "menu_nav", "set_gubun", "add_row", "set_acct_date", "open_evdn", "select_evdn", "select_all_cards", "set_period", "query",
            "prefill", "collect_rows", "fill_rows", "apply_doc", "switch_evdn", "apply_pass2", "save_final"]
CARD_IN = queue.Queue()      # 제조1-B 화면에서 '입력 완료'로 보낸 행별 값
CARD_REF = {"at": 0, "budgets": [], "projects": [], "dept": "", "bh": {}, "ph": {}}   # 예산단위 · 프로젝트 목록 (하루 동안 다시 씀)
CC_HEAD = {"date": ["승인일", "승인일자", "거래일자"], "time": ["거래시간", "승인시간"], "mer": ["가맹점명", "가맹점"], "spp": ["공급가액"], "vat": ["세액", "부가세"], "sum": ["합계"], "amt": ["승인액", "승인금액"],
           "card": ["카드번호"], "cname": ["카드명"], "user": ["관리사원", "사용자"], "docno": ["결의번호"], "apr": ["카드승인여부", "승인여부"], "vtp": ["부가세구분"], "aprno": ["승인번호"], "note": ["적요"]}
CC_OLD = {"date": "TRAN_DT", "time": "TRAN_TM", "mer": "TRAN_NM", "spp": "SPPRC_AMT", "vat": "VAT_AMT", "sum": "SUM_AMT", "amt": "TRAN_AMT", "card": "FINPRODUCT_NO", "cname": "FINPRODUCT_NM", "docno": "ABDOCU_NO", "apr": "APRVL_YN", "vtp": "VAT_TP"}


def _num(v):
    try:
        return float(str(v).replace(",", "").strip() or 0)
    except Exception:
        return 0.0


def cc_rows(pg):
    """승인내역 읽기: 머리글로 필드를 찾고(없으면 예전 필드 이름) 카드번호는 가림"""
    g = ev(pg, JS_WIN_GRID, {"title": "법인카드", "id": "creditGrid"}) or {"heads": {}, "rows": []}
    hd = g.get("heads") or {}
    fm = {}
    for k, hs in CC_HEAD.items():
        fm[k] = next((hd[h] for h in hs if h in hd), CC_OLD.get(k))
    out = []
    for i, r in enumerate(g.get("rows") or []):
        G = lambda k: r.get(fm.get(k) or "", "") if fm.get(k) else ""
        d0 = re.sub(r"\D", "", str(G("date")))[:8]
        t0 = re.sub(r"\D", "", str(G("time")))
        card = re.sub(r"(\d{4})[- ]?\d{4}[- ]?\d{4}[- ]?(\d{3,4})", r"****-\2", str(G("card")))
        amt = _num(G("sum")) or _num(G("amt"))
        apr = str(G("apr")).strip()
        out.append({"i": i, "dt": "%s-%s-%s" % (d0[:4], d0[4:6], d0[6:8]) if len(d0) == 8 else str(G("date")), "tm": ("%s:%s" % (t0[:2], t0[2:4])) if len(t0) >= 4 else "",
                    "mer": str(G("mer"))[:40], "amt": amt, "spp": _num(G("spp")), "vat": _num(G("vat")), "card": card[-9:], "cname": str(G("cname"))[:30], "user": str(G("user"))[:20],
                    "cancel": apr in ("N", "취소", "승인취소") or amt < 0, "used": bool(str(G("docno")).strip()), "vtp": str(G("vtp")).strip(), "aprno": str(G("aprno")).strip(), "note": str(G("note"))[:60]})
    return out, fm


def cc_key(r):
    return "%s|%s|%s|%d" % (r.get("aprno") or "", r.get("dt"), (r.get("tm") or "")[:5], round(r.get("amt") or 0))


def win_open(pg, title, exact=False):
    """창 제목이 딱 맞거나, 도움창 제목이 조금 달라도(예: '예산단위 도움창') 그 이름이 들어 있으면 열린 것으로 봄 (2026-12-21) · exact: 딱 맞을 때만 ('프로젝트' 창 ↔ '프로젝트(WBS)' 창 구분)"""
    return bool(real_title(pg, title, exact))


def _tmatch(t, k, exact):
    """창 제목 맞추기 · exact: 같거나 뒤에 말만 붙은 것(예: '프로젝트(WBS) 도움창') · '프로젝트'로 찾을 때 '프로젝트(WBS)'는 빼고 (2026-12-22)"""
    if t == k:
        return True
    if t.startswith(k) and "WBS" not in t[len(k):].upper():
        return True
    return (not exact) and t and t not in ("법인카드", "결의서입력") and (k in t or (len(k) > 2 and len(t) > 2 and t in k))


def real_title(pg, title, exact=False):
    """지금 떠 있는 창 중에서 맞는 창의 실제 제목 (없으면 '')"""
    k = re.sub(r"\s", "", title)
    ts = [w["t"] or "" for w in ev(pg, JS_GL_WINS)]
    for t in ts:
        if re.sub(r"\s", "", t) == k:
            return t
    for t in ts:
        if _tmatch(re.sub(r"\s", "", t), k, exact):
            return t
    return ""


NET = deque(maxlen=80)   # 2026-12-22: ERP 화면이 받는 자료(XHR) 기록 → 도움창이 쓰는 주소를 배워 다음부터 창을 안 열고 바로 받음 (Smart PM처럼 빠르게)


def _net_rec(resp):
    try:
        rq = resp.request
        if rq.resource_type in ("xhr", "fetch") and "erp.ninebell" in resp.url:
            NET.append({"t": time.time(), "url": resp.url, "m": rq.method, "post": (rq.post_data or "")[:20000], "h": dict(rq.headers), "r": resp})
    except Exception:
        pass


def _find_list(o, depth=0):
    """JSON 안에서 가장 긴 객체 목록을 찾아 (경로, 목록)"""
    best = ([], [])
    if depth > 5:
        return best
    if isinstance(o, list) and o and isinstance(o[0], dict):
        best = ([], o)
    items = o.items() if isinstance(o, dict) else []
    for k, v in items:
        pth, lst = _find_list(v, depth + 1)
        if len(lst) > len(best[1]):
            best = ([k] + pth, lst)
    return best


try:
    APIS = json.loads((BASE / "apis.json").read_text("utf-8"))
except Exception:
    APIS = {}


def api_learn(name, t0, g):
    """도움창을 연 뒤(t0 이후) ERP가 받은 자료 중 표와 같은 줄을 담은 응답을 찾아 주소 · 보낸 값을 저장"""
    rows = (g or {}).get("rows") or []
    if not rows:
        return
    keys = set(k for k in rows[0].keys() if "." not in k)
    for e in reversed([x for x in list(NET) if x["t"] >= t0 - 1]):
        try:
            js = json.loads(e["r"].body())
        except Exception:
            continue
        pth, lst = _find_list(js)
        if len(lst) < max(1, len(rows) // 2):
            continue
        if len(keys & set(lst[0].keys())) < max(2, len(keys) // 3):
            continue
        h = {k: v for k, v in e["h"].items() if not k.startswith(("sec-", ":")) and k not in ("cookie", "content-length", "host", "connection", "accept-encoding", "origin", "referer", "user-agent")}
        APIS[name] = {"url": e["url"], "m": e["m"], "post": e["post"], "h": h, "path": pth, "who": STATE.get("erpId") or "-", "at": time.time(), "heads": g.get("heads") or {}}
        try:
            (BASE / "apis.json").write_text(json.dumps(APIS, ensure_ascii=False), "utf-8")
        except Exception:
            pass
        log("%s 목록 주소를 배웠습니다 (다음부터 창을 열지 않고 바로 받습니다)." % name)
        return


def api_get(pg, name):
    """배운 주소로 목록을 바로 받음 (창을 열지 않음 · 1초 안팎) · 실패하면 None"""
    a = APIS.get(name)
    if not a or a.get("who") != (STATE.get("erpId") or "-"):
        return None
    try:
        r = pg.evaluate("""async (a) => { const o = { method: a.m, headers: a.h, credentials: 'include' }; if (a.m !== 'GET' && a.post) o.body = a.post;
          const r = await fetch(a.url, o); if (!r.ok) return null; return await r.text(); }""", a)
        o = json.loads(r) if r else None
        for k in a.get("path") or []:
            o = o[k] if isinstance(o, dict) else None
        if isinstance(o, list) and o:
            return [{k: v for k, v in x.items() if not isinstance(v, (dict, list))} for x in o if isinstance(x, dict)]
    except Exception as e:
        log("%s 목록을 바로 받지 못해 창을 열어 받습니다 (%s)." % (name, str(e)[:60]))
    return None


class FieldMissing(RuntimeError):
    pass


try:
    WAYS = json.loads((BASE / "ways.json").read_text("utf-8"))
except Exception:
    WAYS = {}


def card_dialog_field(pg, label, dlg_title, tries=3, win="법인카드", exact=False):
    """법인카드 창에서 이름표 옆 돋보기를 실제 마우스로 눌러 도움창(dlg_title)을 엶
    2026-12-21 실제 ERP 확인: 돋보기를 마우스로 누르면 제목 '예산단위' 창이 열림 · 스크립트로 여는 방식(_triggerCodeDialog)은 안 열리고 다음 클릭까지 막을 수 있어 뺌"""
    tried = []
    for k in range(tries):
        f = ev(pg, JS_WIN_FIELD, {"title": win, "label": label, "exact": exact, "dump": True})
        if not f or f.get("miss"):
            if not f:
                log("'%s' 창을 찾지 못했습니다 · 지금 열린 창: %s" % (win, ", ".join(w["t"] for w in ev(pg, JS_GL_WINS)) or "없음"))
            if f:
                DIAG["card"]["nofield_" + label] = f
                log("%s 창 구조: 이름표 %s · 칸 %s" % (win, ", ".join(f.get("texts") or [])[:200], "; ".join("%s#%s.%s" % (c["tag"], c["id"], c["cls"][:24]) for c in f.get("ctl") or [])[:240]))
            raise FieldMissing("%s 창에서 '%s' 칸을 찾지 못했습니다." % (win, label))
        DIAG["card"]["field_" + label] = {k2: f.get(k2) for k2 in ("x", "y", "ix", "iy", "cx", "cy", "vw", "vh", "html")}
        ways = []
        if f.get("ix") is not None:
            ways.append(("돋보기", lambda: pg.mouse.click(f["ix"], f["iy"])))
        ways.append(("칸 오른쪽", lambda: pg.mouse.click(f["x"], f["y"])))
        ways.append(("두 번 누르기", lambda: pg.mouse.dblclick(f["cx"], f["cy"])))
        ways.append(("F2", lambda: (pg.mouse.click(f["cx"], f["cy"]), pg.keyboard.press("F2"))))
        wk = win + "|" + label
        if WAYS.get(wk):   # 2026-12-22: 지난번에 열린 방법부터 (예산단위 · 프로젝트는 두 번 누르기 · 안 열리는 방법에 8초씩 쓰던 것)
            ways.sort(key=lambda w: 0 if w[0] == WAYS[wk] else 1)
        for nm, act in ways:
            try:
                act()
            except Exception as e:
                tried.append("%s:%s" % (nm, str(e)[:40]))
                continue
            try:
                B.wait(lambda: win_open(pg, dlg_title, exact), 5 if nm == "돋보기" else 3, every=0.3)
                if WAYS.get(wk) != nm:
                    WAYS[wk] = nm
                    try:
                        (BASE / "ways.json").write_text(json.dumps(WAYS, ensure_ascii=False), "utf-8")
                    except Exception:
                        pass
                if k or nm != "돋보기":
                    log("'%s' 도움창을 %s(으)로 열었습니다." % (dlg_title, nm))
                return True
            except TimeoutError:
                tried.append(nm)
        B.pump(600)
    wins = [w["t"] for w in ev(pg, JS_GL_WINS)]
    DIAG["card"]["dlgfail"] = {"label": label, "tried": tried, "wins": wins}
    log("'%s' 도움창 못 엶 · 해 본 방법: %s · 열린 창: %s" % (dlg_title, ", ".join(tried), ", ".join(wins) or "없음"))
    raise RuntimeError("'%s' 도움창이 열리지 않았습니다 (열린 창: %s)." % (dlg_title, ", ".join(wins) or "없음"))


def dlg_rows(pg, title, need_query, keyword="", exact=False):
    """도움창 목록 읽기 (조회가 필요하면 검색어를 넣고 조회)"""
    if keyword or need_query:
        ev(pg, JS_WIN_FIELD, {"title": title, "label": "검색어", "set": keyword, "enter": not need_query, "exact": exact})
        if need_query:
            ev(pg, JS_WIN_BTN, {"title": title, "btn": "조회", "exact": exact})
    last, same, end, t0 = -1, 0, time.time() + 15, time.time()
    while time.time() < end:
        B.pump(300)
        g = ev(pg, JS_WIN_GRID, {"title": title, "exact": exact})
        n = (g or {}).get("n", 0)
        if n == last:
            same += 1
            if (n and same >= 2) or (not n and time.time() - t0 > 8 and same >= 6):   # 줄이 멈추면 바로 · 0줄이면 8초까지만 (예전: 0줄이면 15초를 다 기다림)
                return g or {"heads": {}, "rows": [], "n": 0}
        else:
            same = 0
        last = n
    return ev(pg, JS_WIN_GRID, {"title": title, "exact": exact}) or {"heads": {}, "rows": [], "n": 0}


def _hf(hd, *names):
    return next((hd[n] for n in names if n in hd), None)


def wbs_projects(pg, W, extra=("500",)):
    """프로젝트(WBS) 창(실제 제목 W) 목록에서 프로젝트번호 · 프로젝트명을 겹치지 않게 모음"""
    seen, ps, hd = set(), [], {}
    t_w = time.time() - 3
    for kw in ("",) + tuple(extra):
        g = dlg_rows(pg, W, True, kw, exact=True)
        hd = g.get("heads") or hd
        f1, f2 = _hf(hd, "프로젝트번호", "프로젝트코드", "프로젝트") or "PJT_NO", _hf(hd, "프로젝트명") or "PJT_NM"
        if not kw:
            DIAG["card"]["wgrid"] = {"t": W, "n": g.get("n"), "heads": hd, "sample": (g.get("rows") or [])[:3]}
            api_learn("wbs", t_w, g)
        for r in g.get("rows") or []:
            no, nm = str(r.get(f1, "")).strip(), str(r.get(f2, "")).strip()
            if no and no not in seen:
                seen.add(no)
                ps.append({"no": no, "nm": nm, "wbs": no, "wn": nm, "m": {}})
        if kw and kw in seen:
            log("프로젝트 %s(%s)를 검색으로 찾았습니다." % (kw, next((x["nm"] for x in ps if x["no"] == kw), "")))
        elif kw:
            log("프로젝트 %s는 WBS 목록에서 찾지 못했습니다." % kw)
    ps.sort(key=lambda x: (0 if x["no"] == "500" else 1, len(x["no"]), x["no"]))
    return ps, hd


def _proj_rows(rows, h2):
    """프로젝트 목록 줄 → {no, nm} (머리글이 없으면 PJT_NO · PJT_NM · 값 모양으로)"""
    f1 = _hf(h2, "프로젝트코드", "프로젝트번호", "프로젝트") or next((k for k in ("PJT_NO", "PJT_CD", "PROJECT_CD") if rows and k in rows[0]), None)
    f2 = _hf(h2, "프로젝트명") or next((k for k in ("PJT_NM", "PROJECT_NM") if rows and k in rows[0]), None)
    ps, seen = [], set()
    for r in rows:
        no = str(r.get(f1, "") if f1 else "").strip()
        nm = str(r.get(f2, "") if f2 else "").strip()
        if not no or not nm:   # 머리글을 못 읽으면: 코드 = 숫자 값 · 이름 = 글자 값 (첫 것)
            sv = [str(v).strip() for v in r.values() if isinstance(v, (str, int)) and str(v).strip()]
            no = no or next((v for v in sv if re.fullmatch(r"[0-9A-Z\-_]{2,20}", v) and not re.fullmatch(r"\d{4}-\d\d-\d\d", v)), "")
            nm = nm or next((v for v in sv if v != no and re.search(r"[가-힣A-Za-z]", v) and not re.fullmatch(r"\d{4}-\d\d-\d\d", v)), "")
        if no and no not in seen:
            seen.add(no)
            ps.append({"no": no, "nm": nm, "wbs": no, "wn": nm, "m": {}})
    return ps


def load_refs(pg, job):
    """예산단위(예산단위 · 사업계획 · 예산계정) · 프로젝트 목록 · 하루 동안 다시 씀"""
    who = STATE.get("erpId") or "-"
    if not (CARD_REF["budgets"] and CARD_REF["projects"]) or CARD_REF.get("who") != who:   # 2026-12-21: 디스크에 저장해 둔 목록부터 (에이전트를 다시 켜도 다시 받지 않음 · 51초 → 0초)
        try:
            c = json.loads((BASE / "card_refs3.json").read_text("utf-8")).get(who) or {}
            if c.get("budgets") and c.get("projects"):
                CARD_REF.update(c)
                CARD_REF["who"] = who
        except Exception:
            pass
    if CARD_REF["budgets"] and CARD_REF["projects"] and CARD_REF.get("who") == who and time.time() - CARD_REF["at"] < 24 * 3600:
        log("예산단위 %d줄 · 프로젝트 %d줄은 저장해 둔 목록을 씁니다 (%s 받음)." % (len(CARD_REF["budgets"]), len(CARD_REF["projects"]), time.strftime("%m/%d %H:%M", time.localtime(CARD_REF["at"]))))
        return
    t_ref = time.time()
    job.sub("예산단위 목록을 받는 중입니다")
    fast_b = api_get(pg, "budget")
    if fast_b:
        g = {"heads": APIS["budget"].get("heads") or {}, "rows": fast_b, "n": len(fast_b)}
        log("예산단위 목록을 창 없이 바로 받았습니다 (%d줄)." % len(fast_b))
    else:
        t_b = time.time()
        card_dialog_field(pg, "예산단위", "예산단위", exact=True)
        g = dlg_rows(pg, "예산단위", True, exact=True)
        api_learn("budget", t_b, g)
    hd = g.get("heads") or {}
    rows0 = g.get("rows") or []
    HG = lambda v: isinstance(v, str) and bool(re.search(r"[가-힣]", v))

    def name_field(kw):   # 2026-12-22: '예산단위' 머리글이 코드칸(D2505)에 붙어 있어 이름 자리에 코드가 뜨던 것 → 그 이름이 든 머리글 중 한글 값이 가장 많은 칸
        cs = [f for h, f in hd.items() if kw in h]
        cs += [k + "_NM" for k in [f[:-3] for f in cs if str(f).upper().endswith("_CD")]] + [str(f).replace("_CD", "_NM") for f in cs if "_CD" in str(f)]
        best, bn = None, 0
        for f in dict.fromkeys(cs):
            c = sum(1 for r in rows0[:80] if HG(r.get(f)))
            if c > bn:
                best, bn = f, c
        return best
    fu, fp, fa = name_field("예산단위"), name_field("사업계획"), name_field("예산계정")
    hv = set(v for h, v in hd.items() if h not in ("No", "NO", "번호"))
    bs = []
    for r in g.get("rows") or []:
        n = [str(r.get(fu, "") if fu else ""), str(r.get(fp, "") if fp else ""), str(r.get(fa, "") if fa else "")]
        if not all(HG(x) for x in n):   # 2026-12-21: 머리글을 못 읽으면 코드(D2505)가 이름 자리에 들어가던 것 → 한글이 든 값(제조1-B팀 · 운영비(제조) · (제)복리후생비-석식)을 순서대로
            vs = [str(v) for v in r.values() if isinstance(v, str) and re.search(r"[가-힣]", str(v))]
            n = (vs + ["", "", ""])[:3]
        bs.append({"n": n, "m": {k: v for k, v in r.items() if k in hv and isinstance(v, (str, int, float)) and str(v) != ""}})
    DIAG["card"]["bgrid"] = {"n": g.get("n"), "heads": hd, "sample": (g.get("rows") or [])[:3]}
    bs = [b for b in bs if re.search(r"[가-힣]", "".join(b["n"]))]   # 이름(한글)을 못 읽은 줄은 앱에 보내지 않음 (D2505 · 암호 같은 값이 뜨던 것)
    if not bs:
        ev(pg, JS_WIN_BTN, {"title": "예산단위", "btn": "닫기", "exact": True})
        APIS.pop("budget", None)
        raise RuntimeError("예산단위 목록의 이름(예산계정명 등)을 읽지 못했습니다. 실행 기록의 진단으로 화면 구조를 맞춥니다.")
    if not fast_b:
        ev(pg, JS_WIN_BTN, {"title": "예산단위", "btn": "닫기", "exact": True})
        B.wait(lambda: not win_open(pg, "예산단위", True), 5, every=0.3)
    log("예산단위 목록 %d줄을 받았습니다 (예: %s)." % (len(bs), " · ".join(bs[0]["n"]) if bs else "-"))
    job.sub("프로젝트 목록을 받는 중입니다")
    # 2026-12-21 실제 ERP(팀장님 화면): 법인카드 '프로젝트' 돋보기 → '프로젝트(WBS)' 창 → 그 창 '프로젝트' 칸 돋보기 → '프로젝트' 창에 프로젝트코드 · 프로젝트명 (500 제조원가 · 1500 HH-SG55-125 …)
    #  → 고른 프로젝트의 WBS(500이면 500 제조원가 하나)가 WBS 창에 뜸. 그래서 목록은 '프로젝트' 창에서 받음
    # 2026-12-22: 프로젝트 목록은 창을 열어 받지 않음 (창을 여닫느라 30~40초 버벅이던 것) · 배운 주소로 받은 목록 + 기본 500(제조원가)
    #  회계팀 매뉴얼: 프로젝트 구분이 불명확하면 본부별 코드 → 제조본부 = 500(제조원가) · 다른 번호는 건별 입력에서 번호로 넣으면 ERP에서 찾아 넣음
    ps, h2 = [], {}
    for nm0 in ("project", "wbs"):
        fr = api_get(pg, nm0)
        if fr:
            h2 = APIS[nm0].get("heads") or {}
            ps = _proj_rows(fr, h2)
            if ps:
                log("프로젝트 목록을 창 없이 바로 받았습니다 (%d줄)." % len(ps))
                break
    if not any(x["no"] == "500" for x in ps):
        ps.insert(0, {"no": "500", "nm": "제조원가", "wbs": "500", "wn": "제조원가", "m": {}})
    ps.sort(key=lambda x: (0 if x["no"] == "500" else 1, len(x["no"]), x["no"]))
    log("프로젝트 목록 %d줄을 받았습니다 (예: %s)." % (len(ps), ", ".join("%s %s" % (x["no"], x["nm"]) for x in ps[:3]) or "-"))
    CARD_REF.update({"at": time.time(), "budgets": bs, "projects": ps, "bh": hd, "ph": h2, "who": who})
    try:
        f = BASE / "card_refs3.json"
        allc = json.loads(f.read_text("utf-8")) if f.exists() else {}
        allc[who] = {k: CARD_REF[k] for k in ("at", "budgets", "projects", "bh", "ph")}
        if bs and ps:
            f.write_text(json.dumps(allc, ensure_ascii=False), "utf-8")
    except Exception:
        pass
    log("예산단위 · 프로젝트 목록을 받는 데 %.1f초 걸렸습니다 (다음부터는 하루 동안 저장해 둔 목록을 씁니다)." % (time.time() - t_ref))


def pick_budget(pg, bu):
    card_dialog_field(pg, "예산단위", "예산단위", exact=True)
    dlg_rows(pg, "예산단위", True, "", exact=True)
    r = ev(pg, JS_GL_PICK, {"title": "예산단위", "exact": True, "match": bu.get("m") or None, "names": [x for x in (bu.get("n") or []) if x]})
    if not r.get("ok"):
        raise RuntimeError("예산단위 '%s'를 고르지 못했습니다 (%s)." % (" · ".join(x for x in bu.get("n") or [] if x), r.get("err")))
    B.wait(lambda: not win_open(pg, "예산단위", True), 6, every=0.3)


def wbs_click(pg, W, p):
    """WBS 창: 고른 줄을 실제 마우스로 누르고 '적용'도 마우스로 (2026-12-22 · 스크립트로만 고르면 법인카드 프로젝트 칸이 비어 남던 것)"""
    c, gr = p.get("cell"), p.get("grid")
    if c and gr:
        x, y = c["x"] + min(c["w"] / 2, 60), c["y"] + c["h"] / 2
        if x < gr["x"] or y < gr["y"]:   # 그리드 안 좌표면 화면 좌표로
            x, y = x + gr["x"], y + gr["y"]
        pg.mouse.click(x, y)
        B.pump(300)
        pg.mouse.dblclick(x, y)   # 두 번 누르면 바로 적용되는 창도 있음
        B.pump(600)
    if win_open(pg, "프로젝트(WBS)") and p.get("apply"):
        pg.mouse.click(p["apply"]["x"], p["apply"]["y"])
        B.pump(500)
    if win_open(pg, "프로젝트(WBS)"):
        ev(pg, JS_WIN_BTN, {"title": W, "btn": "적용", "exact": True})
        B.pump(500)
    DIAG["card"]["wbsclick"] = p
    return {"ok": True, "n": p.get("n"), "idx": p.get("idx")}


def pick_project(pg, pj):
    """프로젝트(WBS) 창 → '프로젝트' 칸 돋보기 → 프로젝트 창에서 번호로 찾아 적용 → WBS 창에 그 프로젝트 WBS가 뜨면 고르고 적용 (팀장님 실제 순서)
    '프로젝트' 칸을 못 찾으면 WBS 창 검색어에 번호를 넣고 조회 → 프로젝트번호가 같은 줄을 고름"""
    no = str(pj.get("no") or "")
    # 2026-12-22 팀장님 실제 화면: 다 고르면 법인카드 창 '프로젝트' 칸에 '제조원가'(번호 500)가 들어감
    #  → 먼저 그 칸에 번호를 치고 Enter (ERP가 번호로 바로 채움 · 창 안 열림) · 안 채워지면 예전처럼 WBS 창으로
    f0 = ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "프로젝트"})
    if f0 and not f0.get("miss"):
        try:
            pg.mouse.click(f0["cx"], f0["cy"])
            pg.keyboard.press("Control+A")
            pg.keyboard.type(no, delay=30)
            pg.keyboard.press("Enter")
            end = time.time() + 4
            while time.time() < end:
                B.pump(300)
                if win_open(pg, "프로젝트(WBS)") or win_open(pg, "프로젝트", True):
                    break
                v = (ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "프로젝트"}) or {}).get("val") or ""
                if v and v != no and re.search(r"[가-힣A-Za-z]", v):
                    log("    프로젝트 %s를 번호로 바로 넣었습니다 (칸: %s)." % (no, v))
                    return
        except Exception as e:
            log("    프로젝트 번호 바로 넣기 실패 (%s) · WBS 창으로 고릅니다." % str(e)[:60])
    if win_open(pg, "프로젝트", True) and not win_open(pg, "프로젝트(WBS)"):
        ev(pg, JS_WIN_BTN, {"title": real_title(pg, "프로젝트", True), "btn": "닫기", "exact": True})
    if not win_open(pg, "프로젝트(WBS)"):
        card_dialog_field(pg, "프로젝트", "프로젝트(WBS)")
    W = real_title(pg, "프로젝트(WBS)") or "프로젝트(WBS)"
    via = True
    try:
        card_dialog_field(pg, "프로젝트", "프로젝트", win=W, exact=True)
    except FieldMissing:
        via = False
    except RuntimeError as e:   # 프로젝트 창이 안 열림 → WBS 창 검색으로
        log("    WBS 창의 '프로젝트' 칸으로 못 열어 WBS 창에서 번호로 찾습니다 (%s)." % str(e)[:60])
        via = False
    if not via and not win_open(pg, "프로젝트(WBS)"):   # 2026-12-22: WBS 창이 닫혀 버렸으면 다시 엶
        card_dialog_field(pg, "프로젝트", "프로젝트(WBS)")
        W = real_title(pg, "프로젝트(WBS)") or "프로젝트(WBS)"
    if via:
        P = real_title(pg, "프로젝트", True) or "프로젝트"
        dlg_rows(pg, P, False, no, exact=True)
        r = ev(pg, JS_GL_PICK, {"title": P, "exact": True, "names": [no]})
        if not r.get("ok"):
            dlg_rows(pg, P, True, no, exact=True)
            r = ev(pg, JS_GL_PICK, {"title": P, "exact": True, "names": [no]})
        if not r.get("ok"):
            raise RuntimeError("프로젝트 '%s %s'를 고르지 못했습니다 (%s)." % (no, pj.get("nm"), r.get("err")))
        B.wait(lambda: not win_open(pg, "프로젝트", True), 6, every=0.3)
        g = dlg_rows(pg, W, False, exact=True)
    else:
        g = dlg_rows(pg, W, True, no, exact=True)
    hd = (g or {}).get("heads") or {}
    f1 = _hf(hd, "프로젝트번호", "프로젝트코드", "프로젝트") or "PJT_NO"
    r = ev(pg, JS_GL_PICK, {"title": W, "exact": True, "code": [f1, no], "names": [no], "first": via, "pos": True, "field": f1})
    if r.get("ok") and r.get("pos"):
        r = wbs_click(pg, W, r)
    if not r.get("ok") and not via:   # 검색어로 안 나오면 검색어를 비우고 조회 → 번호가 같은 줄 (2026-12-22)
        g = dlg_rows(pg, W, True, "", exact=True)
        r = ev(pg, JS_GL_PICK, {"title": W, "exact": True, "code": [f1, no], "names": [no]})
    if r.get("ok"):
        log("    프로젝트 %s %s를 골랐습니다 (%s줄 중)." % (no, pj.get("nm") or "", r.get("n")))
    else:
        DIAG["card"]["pjfail"] = {"no": no, "r": r, "heads": hd, "sample": ((g or {}).get("rows") or [])[:3], "wins": [w["t"] for w in ev(pg, JS_GL_WINS)]}
    if not r.get("ok"):
        raise RuntimeError("프로젝트 '%s'의 WBS를 고르지 못했습니다 (%s · %s줄)." % (no, r.get("err"), r.get("n")))
    B.wait(lambda: not win_open(pg, "프로젝트(WBS)"), 6, every=0.3)
    v = (ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "프로젝트"}) or {}).get("val") or ""
    log("    법인카드 창 프로젝트 칸: %s" % (v or "(비어 있음)"))


def pick_cc(pg, code):
    """비용센터 (2026-12-22 팀장님 화면: 저장 때 '상세그리드에 비용센터 코드값을 확인해 주세요' · 제조1-B팀 = 2505 제조B팀)
    법인카드 창 '비용센터' 칸에 코드를 치고 Enter → 이름이 채워지면 끝 · 아니면 비용센터 도움창에서 코드로 골라 적용"""
    f0 = ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "비용센터"})
    if not f0 or f0.get("miss"):
        log("    법인카드 창에 비용센터 칸이 없습니다.")
        return ""
    try:
        pg.mouse.click(f0["cx"], f0["cy"])
        pg.keyboard.press("Control+A")
        pg.keyboard.type(code, delay=30)
        pg.keyboard.press("Enter")
        end = time.time() + 4
        while time.time() < end:
            B.pump(300)
            if win_open(pg, "비용센터", True):
                break
            v = (ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "비용센터"}) or {}).get("val") or ""
            if v and v != code and re.search(r"[가-힣]", v):
                log("    비용센터 %s를 번호로 바로 넣었습니다 (칸: %s)." % (code, v))
                return v
    except Exception as e:
        log("    비용센터 바로 넣기 실패 (%s)." % str(e)[:60])
    if not win_open(pg, "비용센터", True):
        card_dialog_field(pg, "비용센터", "비용센터", exact=True)
    T = real_title(pg, "비용센터", True) or "비용센터"
    g = dlg_rows(pg, T, True, code, exact=True)
    hd = g.get("heads") or {}
    f1 = _hf(hd, "비용센터코드", "코드") or "CC_CD"
    r = ev(pg, JS_GL_PICK, {"title": T, "exact": True, "code": [f1, code], "names": [code]})
    if not r.get("ok"):
        DIAG["card"]["ccfail"] = {"code": code, "r": r, "heads": hd, "sample": (g.get("rows") or [])[:3]}
        raise RuntimeError("비용센터 '%s'를 고르지 못했습니다 (%s)." % (code, r.get("err")))
    B.wait(lambda: not win_open(pg, "비용센터", True), 6, every=0.3)
    v = (ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "비용센터"}) or {}).get("val") or ""
    log("    비용센터 %s를 골랐습니다 (칸: %s)." % (code, v or "-"))
    return v


def cc_code(bu):
    """예산단위 코드(D2505) → 비용센터 코드(2505) · 회계팀: 제조1-B팀 = 2505 제조B팀"""
    m = (bu or {}).get("m") or {}
    for k in ("BG_CD", "DEPT_CD"):
        c = str(m.get(k) or "").strip()
        if re.fullmatch(r"[A-Za-z]?\d{3,6}", c):
            return re.sub(r"^[A-Za-z]", "", c)
    return ""


DEPT = {"nm": "", "cd": ""}


def in_dept(b):
    """예산단위가 결의부서 것인지: 코드(D2505 ↔ 2505)가 있으면 코드로, 없으면 부서 이름으로"""
    bc = re.sub(r"\D", "", str(((b or {}).get("m") or {}).get("BG_CD") or ""))
    if DEPT.get("cd") and bc:
        return bc == DEPT["cd"]
    nm = ((b or {}).get("n") or [""])[0]
    return bool(DEPT.get("nm")) and re.sub(r"\s", "", nm) == re.sub(r"\s", "", DEPT["nm"])


def budget_ok(pg, wait=0.0):
    """예산현황 창이 떠 있으면(또는 wait초 안에 뜨면) [확인] · 누른 횟수"""
    n, end = 0, time.time() + wait
    while True:
        t = ev(pg, JS_BUDGET_OK)
        if t:
            n += 1
            log("    예산현황 창 확인: %s" % (str(t)[:110] if t is not True else ""))
            B.pump(400)
            continue
        if time.time() >= end:
            return n
        B.pump(250)


def card_fill(pg, rows, sel, job, label, dept=""):
    """sel: 제출 값(i → 값) · rows: 지금 승인내역 · 같은 값끼리 묶어 체크 → 예산단위 · 프로젝트 · 적요 → 일괄적용"""
    groups = {}
    for r in rows:
        v = sel.get(r["i"])
        if not v:
            continue
        k = json.dumps([v["bu"].get("n"), (v.get("pj") or {}).get("wbs") or (v.get("pj") or {}).get("no"), v.get("note")], ensure_ascii=False)
        groups.setdefault(k, {"v": v, "idx": []})["idx"].append(r["i"])
    for gr in groups.values():   # 2026-12-23: 회계팀 예산단위가 들어가던 것 → 결의부서와 다른 부서가 하나라도 있으면 ERP에 넣기 전에 멈춤
        team = ((gr["v"].get("bu") or {}).get("n") or [""])[0]
        if (DEPT.get("nm") or DEPT.get("cd")) and not in_dept(gr["v"].get("bu")):
            raise RuntimeError("예산단위 부서(%s)가 결의부서(%s)와 다릅니다. ERP에 넣지 않았습니다. 제조1-B 화면에서 예산단위를 다시 고릅니다." % (team, dept))
    gi = 0
    for k, gr in groups.items():
        gi += 1
        v = gr["v"]
        job.sub("%s %d/%d묶음 · %s · %d건" % (label, gi, len(groups), (v["bu"].get("n") or ["", "", ""])[2] or (v["bu"].get("n") or [""])[0], len(gr["idx"])))
        budget_ok(pg)
        n = ev(pg, JS_CC_CHECK, gr["idx"])
        if n != len(gr["idx"]):
            log("체크 확인: %d/%d" % (n, len(gr["idx"])))
        pick_budget(pg, v["bu"])
        log("    예산단위: %s" % " · ".join(x for x in (v["bu"].get("n") or []) if x))
        if v.get("pj"):
            pick_project(pg, v["pj"])
            log("    프로젝트: %s %s" % (v["pj"].get("no"), v["pj"].get("nm") or ""))
        cc = v.get("cc") or cc_code(v.get("bu"))
        if cc:
            pick_cc(pg, cc)
        else:
            log("    예산단위에서 비용센터 코드를 찾지 못했습니다 (예산단위 값: %s)." % json.dumps((v.get("bu") or {}).get("m") or {}, ensure_ascii=False)[:120])
        if v.get("note") is not None:   # 2026-12-22: 글자를 스크립트로 넣으면 ERP가 값으로 안 받아 결의서 상세 적요가 비어 저장이 안 되던 것 → 실제로 눌러 침
            note = v.get("note") or ""
            fz = ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "적요"})
            if fz and not fz.get("miss"):
                pg.mouse.click(fz["cx"], fz["cy"])
                pg.keyboard.press("Control+A")
                pg.keyboard.press("Backspace")
                pg.keyboard.insert_text(note)
                pg.keyboard.press("Tab")
                B.pump(200)
                got = (ev(pg, JS_WIN_FIELD, {"title": "법인카드", "label": "적요"}) or {}).get("val") or ""
                log("    적요: %s%s" % (got or "(비어 있음)", "" if got == note else " (넣은 값: %s)" % note))
            else:
                log("    법인카드 창에 적요 칸이 없습니다.")
        ev(pg, JS_CC_CHECK, gr["idx"])   # 도움창을 다녀오면 체크가 풀리는 경우 다시 체크
        show(pg, text="일괄적용", win="법인카드")
        if not ev(pg, JS_WIN_BTN, {"title": "법인카드", "btn": "일괄적용"}):
            raise RuntimeError("법인카드 창의 일괄적용 버튼을 찾지 못했습니다.")
        B.pump(500)
        ev(pg, JS_GL_YES, "일괄|적용")
        B.pump(400)
        budget_ok(pg, 2.5)   # 2026-12-23: 일괄적용 뒤 예산현황 창이 남아 다음 묶음에서 예산단위 도움창이 안 열리던 것
    return len(groups)


def card_apply(pg, idx, job, what):
    """체크한 행만 결의서에 '적용' → 법인카드 창이 닫히고 상세행이 늘어날 때까지"""
    n0 = len(ev(pg, JS_GL_DET) or [])
    got = ev(pg, JS_CC_CHECK, idx)
    if got != len(idx):
        log("%s 체크 확인: %d/%d" % (what, got, len(idx)))
    show(pg, text="적용", win="법인카드")
    if not ev(pg, JS_WIN_BTN, {"title": "법인카드", "btn": "적용"}):
        raise RuntimeError("법인카드 창의 적용 버튼을 찾지 못했습니다.")
    end = time.time() + 40
    while time.time() < end:
        B.pump(400)
        ev(pg, JS_GL_YES, "적용|반영|하시겠습니까")
        if not ev(pg, JS_CC_STATE)["open"]:
            break
        al = ev(pg, JS_GL_ALERTS, ["법인카드"])
        bad = [t for t in al if re.search(r"없습니다|입력|선택|오류|초과|확인하", t) and not re.search(r"하시겠습니까", t)]
        if bad:
            raise RuntimeError("%s 적용 중 ERP 안내: %s" % (what, bad[0]))
    else:
        raise RuntimeError("%s 적용 후 법인카드 창이 닫히지 않았습니다." % what)
    B.wait(lambda: len(ev(pg, JS_GL_DET) or []) >= n0, 10, every=0.4)
    return len(ev(pg, JS_GL_DET) or []) - n0


def pick_wait(pg, a, secs=8):
    """코드 창이 열린 직후엔 목록이 아직 안 들어와 있음(0줄) → 줄이 들어올 때까지 다시 시도 (2026-12-21 증빙유형 norow 0줄)"""
    end = time.time() + secs
    while True:
        last = time.time() > end
        r = ev(pg, JS_GL_PICK, dict(a, final=last)) or {}   # 마지막 시도 전에는 빈 목록이어도 창을 닫지 않음
        if r.get("ok") or r.get("n") or last or r.get("err") not in ("norow", "empty", "nogrid"):
            return r
        B.pump(400)


def open_evdn(pg, row, code, name, job, first=False):
    """상세 row행 증빙 돋보기 → 증빙유형에서 code 고르기 → 법인카드 승인내역 창"""
    pos = ev(pg, JS_GL_EVDN_POS, row)
    if not pos:
        raise RuntimeError("상세 줄의 증빙 칸을 찾지 못했습니다.")
    opened = False
    for _ in range(4):      # 첫 클릭은 칸 선택, 다음 클릭이 돋보기
        pg.mouse.click(pos["x"], pos["y"])
        try:
            B.wait(lambda: win_open(pg, "증빙유형"), 2.5, every=0.3)
            opened = True
            break
        except TimeoutError:
            pos = ev(pg, JS_GL_EVDN_POS, row) or pos
    if not opened:
        raise RuntimeError("증빙유형 창이 열리지 않았습니다.")
    job.mark("open_evdn")
    if first:
        job.step(7)
    r = pick_wait(pg, {"title": "증빙유형", "text": name, "code": ["EVDN_TP_CD", code]})
    if not r.get("ok"):
        raise RuntimeError("증빙유형에서 '%s'를 고르지 못했습니다 (%s)." % (name, r))

    def cc_open():
        ev(pg, JS_GL_YES, "승인내역|변경|하시겠습니까")
        return ev(pg, JS_CC_STATE)["open"]
    B.wait(cc_open, 20, every=0.6, what="법인카드 승인내역 창이 열리지 않았습니다.")


def cc_query(pg, a, b, job, first):
    """카드 전체선택 · 승인일 기간 · 조회 → 행 읽기"""
    show(pg, text="카드번호", win="법인카드")
    ev(pg, JS_CC_CARDDLG)
    try:
        B.wait(lambda: win_open(pg, "카드"), 8, every=0.4)
        rc = pick_wait(pg, {"title": "카드", "all": True})
        if rc.get("err") == "empty":
            raise RuntimeError("이 ERP 계정에 등록된 법인카드가 없습니다. 법인카드를 가진 사람(카드 명의자) 계정으로 실행합니다.")
        B.wait(lambda: not win_open(pg, "카드"), 6, every=0.3)
    except TimeoutError:
        log("카드번호 도움창이 열리지 않았습니다. 기본 카드로 조회합니다.")
    if first:
        job.mark("select_all_cards")
        job.step(9)
    show(pg, text="승인일", win="법인카드")
    ev(pg, JS_CC_PERIOD, {"s": a.replace("-", ""), "e": b.replace("-", "")})
    if first:
        job.mark("set_period")
        job.step(10)
    show(pg, text="조회", win="법인카드")
    ev(pg, JS_CC_SEARCH)
    end, last, same = time.time() + 12, -1, 0
    while time.time() < end:
        B.pump(400)
        n = ev(pg, JS_CC_STATE)["n"]
        if n == last:
            same += 1
            if same >= 2 and (n > 0 or time.time() > end - 8):
                break
        else:
            same = 0
        last = n
    rows, fm = cc_rows(pg)
    DIAG["card"]["fields"] = fm
    return rows


def card_vat(r):
    """과세 · 불공 (카드내역 부가세구분이 과세면 과세 · 간이 · 면세 · 빈칸은 불공) — 화면에서 계정에 따라 다시 정함"""
    return "과세" if r.get("vtp") == "과세" else "불공"


def run_card(p):
    a = (p.get("from") or "").strip()
    b = (p.get("to") or a).strip()
    acc = (p.get("acc") or "").strip()      # 회계일 (수집 기간 달의 말일 · 앱이 계산)
    memo = (p.get("memo") or "").strip()[:100]   # 결의내역 (예: 12월 법인카드 지출결의서(이름))
    for x in (a, b, acc):
        if x:
            dt.date.fromisoformat(x)
    while not CARD_IN.empty():
        CARD_IN.get_nowait()
    job = Job("card", "법인카드 결의서 " + (a[5:].replace("-", "/") + " ~ " + b[5:].replace("-", "/") if a else ""), CARD_STEPS)
    job.d["ids"] = CARD_IDS
    job.d["result"] = {"from": a, "to": b, "acc": acc, "rows": [], "notes": []}
    DIAG["card"] = {"at": now(), "route": "GLDDOC00300", "flow": "18"}
    DIAG["learn"] = []
    R = job.d["result"]
    notes = R["notes"]

    # 접속 1) 로그인
    job.step(0)
    B.ensure()
    pg = B.page
    with LOCK:
        STATE["lastDialog"] = ""
    def _ready():
        try:
            return ev(pg, JS_GL_STATE).get("ready")
        except Exception:
            return False

    def _wait_ready():   # 2026-12-28: 소속이 회계가 아니라 '메뉴를 찾을 수 없습니다'가 떠 있으면 20초를 다 기다리지 않고 바로 다음(소속 바꾸기)으로
        def rdy():
            try:
                s0 = ev(pg, JS_GL_STATE)
            except Exception:
                return None
            if s0.get("noAuth") or "메뉴를 찾을 수 없" in (STATE.get("lastDialog") or ""):
                return "noAuth"
            return s0.get("ready") or None
        try:
            return B.wait(rdy, 20, every=0.3)
        except TimeoutError:
            return False
    def _login_up():
        try:
            return bool(ev(pg, JS_GL_STATE).get("login"))
        except Exception:
            return False
    if "ninebell.co.kr" in (pg.url or "") and _login_up():
        log("ERP 로그인 화면이 이미 열려 있어 바로 로그인을 받습니다.")   # 2026-12-23: 로그아웃 뒤 미리 연 로그인 화면을 그대로 씀 (다시 열지 않음)
    elif menu_walk(pg, job):
        pass   # 2026-12-28: 항상 메뉴를 눌러 들어가는 걸 보여 줌 (미리 열어 둔 화면을 그대로 쓰던 것 대신 · 몇 초 더 걸림)
    else:
        B.go(pg, ERP_CARD)
    WARM["fresh"] = 0

    def gl_state():
        s = ev(pg, JS_GL_STATE)
        if "메뉴를 찾을 수 없" in (STATE.get("lastDialog") or ""):
            s["noAuth"] = True
        return s if (s["ready"] or s["login"] or s["noAuth"]) else None
    st = B.wait(gl_state, 45, what="ERP 결의서입력 화면이 열리지 않았습니다.")
    if st["login"] and not st["ready"]:
        with LOCK:
            STATE["login"] = False   # 2026-12-23: 앱이 로그인 창을 바로 띄우게
            STATE["needLogin"] = True
            STATE["loginMsg"] = ""
        job.sub("제조1-B 화면에서 ERP 아이디 · 비밀번호를 넣고 로그인합니다 (처음 한 번)")
        log("ERP 로그인이 필요합니다. 제조1-B 화면에서 로그인합니다.")

        wt = {"t": 0}

        def logged():
            req = LOGIN_REQ.pop("r", None)
            if req:
                erp_login(pg, req)
            s0 = ev(pg, JS_GL_STATE)
            if s0["ready"]:
                return True
            if s0["noAuth"] or "메뉴를 찾을 수 없" in (STATE.get("lastDialog") or ""):
                return True   # 로그인은 됨 · 소속이 회계가 아님 → 아래에서 소속을 바꿈
            if s0["login"]:
                wt["t"] = 0
                return False
            # 로그인은 됐는데 결의서입력이 아님 → 바로 결의서입력으로 · 주소가 맞는데 ERP가 다 그린 뒤에도 12초 넘게 안 열리면 다시 엶
            # (2026-12-21: ERP가 LOADING 중인데 8초마다 다시 열어 처음부터 다시 그리게 해서 느려지던 것 고침 — 그리는 중에는 기다림)
            if s0.get("loading") and "GLDDOC00300" in s0["url"]:
                wt["t"] = 0
                return False
            wt["t"] = wt["t"] or time.time()
            if "GLDDOC00300" not in s0["url"] or time.time() - wt["t"] > 12:
                log("로그인 뒤 결의서입력 화면을 다시 엽니다.")
                B.go(pg, ERP_CARD)
                wt["t"] = time.time()
            else:
                ev(pg, JS_CLOSE_POPUPS)
            return False
        try:
            B.wait(logged, 600, every=0.4, what="10분 안에 로그인하지 않아 멈췄습니다.")
        finally:
            with LOCK:
                STATE["needLogin"] = False
    if not ev(pg, JS_GL_STATE)["ready"]:
        # 결의서입력이 안 열림 = ERP 소속이 전사공통(회계)가 아님 → 에이전트가 오른쪽 위 프로필에서 소속을 바꾸고 다시 엶
        job.sub("ERP 소속을 전사공통(회계)로 바꾸는 중입니다")
        log("ERP 소속을 전사공통(회계)로 바꿉니다.")
        how = erp_switch_group(pg, "전사공통(회계)", ERP_CARD)
        with LOCK:
            STATE["lastDialog"] = ""
        B.go(pg, ERP_CARD)
        try:
            B.wait(lambda: (lambda s1: s1["ready"] or None)(ev(pg, JS_GL_STATE)), 45, what="")
        except Stopped:
            raise
        except Exception:
            pass
        if not ev(pg, JS_GL_STATE)["ready"]:
            raise RuntimeError(("ERP 소속을 전사공통(회계)로 바꾸지 못했습니다 (%s). " % how) + "ERP 오른쪽 위 사진 → 소속을 '전사공통(회계)'로 바꾸고 변경적용한 뒤 다시 실행합니다. 계속 안 되면 진단 기록 복사를 눌러 보냅니다.")
        log("ERP 소속을 전사공통(회계)로 바꿨습니다 (%s)." % how)
    with LOCK:
        STATE["login"] = True
        STATE["loginMsg"] = ""
    job.mark("login")
    # 2) 회계 사용자 (결의서입력은 전사공통(회계) 소속에서만 열림 → 열렸으면 이미 회계 사용자)
    job.step(1)
    job.mark("user_type")
    # 3) 결의서입력 화면
    job.step(2)
    for _ in range(3):
        if ev(pg, JS_CLOSE_POPUPS):
            B.pump(300)
    try:
        pg.expose_binding("nbRec", lambda src, ev0: (DIAG["learn"].append(ev0) if len(DIAG["learn"]) < LEARN_MAX else None))
    except Exception:
        pass
    job.mark("menu_nav")

    # 결의서 준비 4) 결의구분 카드
    job.step(3)
    show(pg, sel="#s_abdocu_fg_cd") or show(pg, text="결의구분")
    B.wait(lambda: ev(pg, JS_GL_GUBUN), 8, every=0.5, what="결의구분을 카드로 바꾸지 못했습니다.")
    job.mark("set_gubun")
    # 5) 상세행 추가(F3)
    job.step(4)
    show(pg, mb="add") or show(pg, sel="#gridDetail")
    ev(pg, JS_GL_ADD)
    end_a, next_a = time.time() + 15, time.time() + 4   # 2026-12-28: 로그인 · 소속 바꾼 직후엔 첫 추가가 안 먹어 23초 걸림 → 4초마다 다시 누름
    while not ev(pg, JS_GL_HDR, {}).get("ok"):
        if time.time() > end_a:
            raise RuntimeError("새 결의서(결의구분 카드)를 추가하지 못했습니다.")
        if time.time() > next_a:
            log("    새 결의서가 안 생겨 추가를 다시 누릅니다.")
            ev(pg, JS_GL_GUBUN)
            ev(pg, JS_GL_ADD)
            next_a = time.time() + 4
        B.pump(400)
    B.wait(lambda: len(ev(pg, JS_GL_DET) or []) >= 1, 8, every=0.4, what="결의서 상세행이 생기지 않았습니다.")
    job.mark("add_row")
    # 6) 회계일 · 결의내역
    job.step(5)
    show(pg, text="회계일")
    hdr = ev(pg, JS_GL_HDR, {"acc": acc, "memo": memo})
    if acc and hdr.get("acc") != acc:
        raise RuntimeError("회계일을 %s로 넣지 못했습니다." % acc)
    job.mark("set_acct_date")
    job.note("set_acct_date", "회계일 %s · 결의내역 %s" % (acc, hdr.get("memo") or "-"))
    log("회계일 %s · 결의내역 '%s' 넣었습니다." % (acc, hdr.get("memo")))
    # 7~8) 증빙 법인카드 → 승인내역 창
    job.step(6)
    open_evdn(pg, 0, "01", "법인카드", job, True)
    job.mark("select_evdn")
    job.note("select_evdn", "증빙 01 법인카드")
    try:
        DIAG["card"]["modal"] = pg.evaluate(JS_DIAG)
    except Exception:
        pass

    # 승인내역 조회 9~11)
    job.step(8)
    rows = cc_query(pg, a, b, job, True)
    live = [r for r in rows if not r["used"]]
    R["rows"] = rows[:400]
    job.mark("query")
    tot = sum(r["amt"] for r in live)
    log("카드 승인내역 %d건 · 합계 %s원을 읽었습니다." % (len(live), format(int(tot), ",")))
    job.note("set_period", "%s ~ %s" % (a, b))
    job.note("query", "승인내역 %d건 · 합계 %s원" % (len(live), format(int(tot), ",")))
    if not live:
        ev(pg, JS_WIN_BTN, {"title": "법인카드", "btn": "닫기"})
        raise RuntimeError("이 기간(%s ~ %s)에 처리하지 않은 카드 승인내역이 없습니다. 결의서는 저장하지 않았습니다." % (a, b))

    # 건별 입력 12) 예산단위 · 프로젝트 목록
    job.step(11)
    load_refs(pg, job)
    job.mark("prefill")
    job.note("prefill", "예산단위 %d개 · 프로젝트 %d개" % (len(CARD_REF["budgets"]), len(CARD_REF["projects"])))
    # 2026-12-23: 결의서의 결의부서(예: 제조1-B팀) → 화면이 이 부서 예산단위만 추천 · 다른 부서면 넣기 전에 멈춤
    DEPT["nm"] = str(ev(pg, "() => ((document.getElementById('s_cd_wdept_text') || {}).value || '').trim()") or "")
    DEPT["cd"] = re.sub(r"\D", "", str(ev(pg, "() => { try { const c = $('#s_cd_wdept').data('dewsControl'); const v = c && (c.code ? c.code() : c.value && c.value()); if (v) return String(v); } catch (e) {} return ((document.getElementById('s_cd_wdept') || {}).value || ''); }") or ""))
    inb = [b for b in CARD_REF["budgets"] if in_dept(b)]
    teams = list(dict.fromkeys((b.get("n") or [""])[0] for b in CARD_REF["budgets"]))
    log("결의부서: %s (코드 %s) · 이 부서 예산단위 %d줄 · 목록의 부서 %d개: %s" % (DEPT["nm"] or "확인 못 함", DEPT["cd"] or "-", len(inb), len(teams), ", ".join(teams[:15])))
    DIAG["card"]["dept"] = {"nm": DEPT["nm"], "cd": DEPT["cd"], "in": len(inb), "teams": teams[:40], "sample": [b for b in CARD_REF["budgets"] if "석식" in "".join(b.get("n") or [])][:6]}
    # 13) 제조1-B 화면에서 행마다 고르고 '입력 완료' (최대 30분)
    job.step(12, "제조1-B 화면에서 행마다 예산단위 · 프로젝트 · 적요를 고르고 '입력 완료'를 누릅니다")
    with LOCK:
        job.d["need"] = {"type": "cardgrid", "ref": CARD_REF["at"], "rows": live[:400], "acc": acc, "dept": DEPT.get("nm", ""), "deptCd": DEPT.get("cd", ""), "since": time.time()}
    save_run("card")   # 2026-12-22: 입력 차례까지의 기록을 먼저 남김 (앱이 서버 실행 기록에 '진행 중'으로 올림)
    SHOT["want"] = time.time()
    end = time.time() + 1800
    sub = None
    while time.time() < end:
        if STOP.is_set():
            raise Stopped()
        try:
            sub = CARD_IN.get_nowait()
            break
        except queue.Empty:
            pass
        pump_input()
        B.pump(200)
        if time.time() - SHOT["want"] < 4:
            B.shot()
    with LOCK:
        job.d.pop("need", None)
    if sub is None:
        raise RuntimeError("30분 안에 입력 완료를 누르지 않아 멈췄습니다. 결의서는 저장하지 않았습니다.")
    sel = {}
    for v in sub.get("rows") or []:
        if v.get("skip") or not v.get("bu"):
            continue
        sel[int(v["i"])] = v
    if not sel:
        raise RuntimeError("결의서에 넣을 행이 없습니다 (모두 제외). 결의서는 저장하지 않았습니다.")
    keymap = {cc_key(r): r for r in live}
    want = {cc_key(r): sel[r["i"]] for r in live if r["i"] in sel}
    tax = {k: v for k, v in want.items() if v.get("vat") != "불공"}
    non = {k: v for k, v in want.items() if v.get("vat") == "불공"}
    job.mark("collect_rows")
    log("입력 완료: 과세 %d건 · 불공 %d건 · 제외 %d건" % (len(tax), len(non), len(live) - len(want)))
    lines = []
    for r in live:
        v = sel.get(r["i"])
        if not v:
            continue
        bn = (v.get("bu") or {}).get("n") or ["", "", ""]
        pj = v.get("pj") or {}
        pjt = ("%s\u00a0%s" % (pj.get("no", ""), pj.get("nm", ""))).strip() or "프로젝트 없음"
        ccx = cc_code(v.get("bu"))
        t = "%s %s원%s\n→ %s · %s · %s%s" % (r["mer"][:14], format(int(r["amt"]), ","), " (불공)" if v.get("vat") == "불공" else "", bn[2] or bn[0], pjt, v.get("note") or "적요 없음", (" · 비용센터\u00a0%s" % ccx) if ccx else "")
        lines.append(t)
        log("    입력: " + t.replace("\n", " ").replace("\u00a0", " "))
    job.note("collect_rows", "\n".join(lines[:6]) + ("\n외 %d건" % (len(lines) - 6) if len(lines) > 6 else ""))

    # 14) 입력값 반영 (과세분 먼저 · 불공만 있으면 증빙을 불공으로 바꾼 뒤)
    job.step(13)
    s1 = {keymap[k]["i"]: v for k, v in tax.items()}
    if tax:
        card_fill(pg, live, s1, job, "과세분", DEPT.get("nm", ""))
    job.mark("fill_rows")
    job.note("fill_rows", "과세 %d건 · 불공 %d건 값을 ERP 법인카드 창에 넣었습니다" % (len(tax), len(non)))
    # 15) 과세분 적용
    job.step(14)
    if tax:
        card_apply(pg, sorted(s1.keys()), job, "과세분")
        R["tax"] = {"n": len(tax), "amt": sum(keymap[k]["amt"] for k in tax)}
        log("과세분 %d건을 결의서에 적용했습니다." % len(tax))
        job.note("apply_doc", "과세분 %d건 · %s원 적용" % (len(tax), format(int(R["tax"]["amt"]), ",")))
    job.mark("apply_doc")
    # 16~17) 불공 전환 · 반영 · 적용
    job.step(15)
    if non:
        if tax:   # 상세행 하나 더(F3) → 증빙 '법인카드(불공)' → 다시 조회 · 같은 거래 찾기
            n0 = len(ev(pg, JS_GL_DET) or [])
            pos = ev(pg, JS_GL_EVDN_POS, n0 - 1)
            if pos:
                pg.mouse.click(pos["tx"], pos["y"])
            ev(pg, r"() => { const gd = $('#gridDetail').data('dewsControl'); gd.setFocus(); dews.ui.mainbuttons.add.click(); }")
            try:
                B.wait(lambda: len(ev(pg, JS_GL_DET) or []) > n0, 6, every=0.4)
            except TimeoutError:
                pg.keyboard.press("F3")
                B.wait(lambda: len(ev(pg, JS_GL_DET) or []) > n0, 6, every=0.4, what="불공분 상세행을 추가하지 못했습니다.")
            open_evdn(pg, -1, "02", "법인카드(불공)", job)
            rows2 = cc_query(pg, a, b, job, False)
            km2 = {cc_key(r): r for r in rows2 if not r["used"]}
            s2 = {km2[k]["i"]: v for k, v in non.items() if k in km2}
            miss = [k for k in non if k not in km2]
            if miss:
                raise RuntimeError("불공분 %d건을 다시 조회한 목록에서 찾지 못했습니다. 과세분은 결의서에 적용했지만 저장하지 않았습니다." % len(miss))
            job.mark("switch_evdn")
            job.step(16)
            card_fill(pg, rows2, s2, job, "불공분", DEPT.get("nm", ""))
        else:   # 불공만 있음: 첫 상세행 증빙을 불공으로 바꿔 다시 조회 (이미 넣은 값은 다시 넣음)
            ev(pg, JS_WIN_BTN, {"title": "법인카드", "btn": "닫기"})
            B.wait(lambda: not ev(pg, JS_CC_STATE)["open"], 6, every=0.3)
            open_evdn(pg, 0, "02", "법인카드(불공)", job)
            rows2 = cc_query(pg, a, b, job, False)
            km2 = {cc_key(r): r for r in rows2 if not r["used"]}
            s2 = {km2[k]["i"]: v for k, v in non.items() if k in km2}
            job.mark("switch_evdn")
            job.step(16)
            card_fill(pg, rows2, s2, job, "불공분", DEPT.get("nm", ""))
        card_apply(pg, sorted(s2.keys()), job, "불공분")
        R["non"] = {"n": len(non), "amt": sum(keymap[k]["amt"] for k in non)}
        log("불공분 %d건을 결의서에 적용했습니다." % len(non))
        job.note("apply_pass2", "불공분 %d건 적용" % len(non))
    else:
        job.mark("switch_evdn")
        job.step(16)
    job.mark("apply_pass2")

    # 18) 저장(F7) · 회계일 경고는 '예' · 결의번호 확인
    job.step(17)
    try:   # 2026-12-22: 상세 적요가 비어 있으면 채움 (비면 ERP가 저장을 안 함)
        ordered = [want[k] for k in sorted(tax, key=lambda k: keymap[k]["i"])] + [want[k] for k in sorted(non, key=lambda k: keymap[k]["i"])]
        notes_by_row = {str(i): (x.get("note") or "") for i, x in enumerate(ordered)}
        rm = ev(pg, JS_GL_RMK, {"notes": notes_by_row, "note": (ordered[0].get("note") if ordered else "")})
        if rm and rm.get("filled"):
            log("    결의서 상세 적요를 채웠습니다: %s" % " · ".join(rm.get("vals") or []))
        elif rm and rm.get("err"):
            log("    결의서 상세 적요 확인 못 함 (%s)." % rm.get("err"))
    except Exception as e:
        log("    결의서 상세 적요 채우기 실패 (%s)." % str(e)[:80])
    det = ev(pg, JS_GL_DET) or []
    R["det"] = len(det)
    before = set(ev(pg, JS_GL_SAVED, {"any": True}) or [])
    show(pg, mb="save") or show(pg, text="저장", prefix=True)
    try:
        ev(pg, r"() => { const g = $('#grid').data('dewsControl'); g.setFocus && g.setFocus(); (dews.ui.mainbuttons.save || {}).click ? dews.ui.mainbuttons.save.click() : null; }")
    except Exception:
        pass
    B.pump(600)
    if not ev(pg, JS_GL_YES, "저장|하시겠습니까"):
        pass
    saved, msgs, end, seen_al = "", [], time.time() + 40, []
    pressed = False
    resave = 0.0
    while time.time() < end:
        B.pump(500)
        y = ev(pg, JS_GL_YES, "저장|회계일|계속|하시겠습니까|진행|예산현황")   # 2026-12-22: 예산현황(잔여예산) 창은 확인 · 금액은 기록에 남김
        if y:
            msgs.append(str(y))
            log("    저장 중 ERP 창: %s → 확인/예" % str(y)[:120])
            if "예산현황" in str(y) and not resave:
                resave = time.time() + 5   # 예산현황 확인 뒤에도 저장이 안 되면 한 번 더 저장
        for t in ev(pg, JS_GL_ALERTS, []) or []:
            if t not in seen_al:
                seen_al.append(t)
                log("    저장 중 ERP 안내: %s" % t[:120])
        nw = [x for x in (ev(pg, JS_GL_SAVED, {"any": True}) or []) if x not in before]   # 2026-12-22: 결의내역 글자가 조금 달라도 새 결의번호면 저장된 것
        if nw:
            saved = nw[0]
            break
        al = ev(pg, JS_GL_ALERTS, [])
        bad = [t for t in al if re.search(r"필수|입력하|없습니다|오류|실패|초과|확인하|확인해|코드값", t) and not re.search(r"하시겠습니까|예산현황", t)]
        if bad:
            raise RuntimeError("저장하지 못했습니다. ERP 안내: %s · 결의서는 화면에 그대로 있습니다." % bad[0])
        if resave > 0 and time.time() > resave:
            resave = -1
            log("    예산현황 확인 뒤 저장을 한 번 더 누릅니다.")
            try:
                ev(pg, r"() => { (dews.ui.mainbuttons.save || {}).click ? dews.ui.mainbuttons.save.click() : null; }")
            except Exception:
                pass
        if not pressed and time.time() > end - 34:   # 저장 버튼이 안 먹었으면 F7
            pressed = True
            try:
                pg.keyboard.press("F7")
            except Exception:
                pass
    if not saved:
        DIAG["card"]["save"] = {"msgs": msgs, "alerts": seen_al, "rows": ev(pg, JS_GL_HROWS), "wins": [w["t"] for w in ev(pg, JS_GL_WINS)]}
        log("    저장 뒤 결의서 줄: %s" % json.dumps(DIAG["card"]["save"]["rows"], ensure_ascii=False)[:300])
        raise RuntimeError("저장 확인(결의번호)이 오지 않았습니다. 아래 화면에서 결의서를 확인합니다.")
    R["no"] = saved
    R["warn"] = msgs[:4]
    job.mark("save_final")
    with LOCK:
        STATE["follow"] = True
    amt = sum(keymap[k]["amt"] for k in want)
    # 2026-12-22 (손성민 요청): 저장 뒤 ERP '결재상신'까지 눌러 그룹웨어 결재 양식을 띄움 · 양식의 마지막 '상신'은 사람이 직접
    gw_ok, gw_msg = False, ""
    try:
        before_pages = len(B.ctx.pages)
        show(pg, mb="approval") or show(pg, text="결재")
        a0 = ev(pg, JS_GL_APPR, {"no": saved, "click": True})
        DIAG["card"]["appr"] = a0
        if not a0.get("clicked"):
            gw_msg = "ERP 결재상신 버튼을 찾지 못했습니다"
        else:
            log("ERP 결재상신을 눌렀습니다 (%s)." % a0.get("clicked"))
            t_end = time.time() + 40
            gw = None
            while time.time() < t_end and gw is None:
                if STOP.is_set():
                    raise Stopped()
                if len(B.ctx.pages) > before_pages:
                    gw = B.ctx.pages[-1]
                    break
                m = None
                try:
                    m = ev(pg, JS_MODAL)
                except Exception:
                    pass
                if m:
                    txt = m["text"]
                    ok = re.search(r"상신|결재|진행|하시겠습니까", txt) and not re.search(r"오류|실패|중복|이미|없습니다|초과|불가|확인해", txt)
                    if ok and ("확인" in m["buttons"] or "예" in m["buttons"]):
                        log("ERP 확인 창: " + txt[:120])
                        ev(pg, JS_MODAL_CLICK, "확인" if "확인" in m["buttons"] else "예")
                        B.pump(800)
                        continue
                    gw_msg = "ERP 안내: " + txt[:120]
                    break
                B.pump(400)
            if gw is not None:
                B.front = gw
                try:
                    gw.wait_for_load_state("domcontentloaded", timeout=30000)
                except Exception:
                    pass
                try:   # 2026-12-28: 지출결의서 양식은 '휴가 신청서' 글자가 없어 예전 확인으로는 30초를 다 기다렸음 → 제목 칸 · 본문 편집기가 준비되면 바로
                    B.wait(lambda: (ev(gw, JS_GW_SKIPTEMP), ev(gw, JS_CARD_GW_STATE)["ready"])[1] or None, 30, every=0.4, what="")
                except Exception:
                    pass
                gw_ok = True
                fit_view(gw)
                R["gw"] = card_gw_fill(gw, (sub or {}).get("appr") or {}) or {}
                gw_watch_start(gw, pg, saved)
                log("그룹웨어 결재 양식 창이 열렸습니다. 결재선 · 내용 확인 후 상신은 직접 누릅니다.")
            elif not gw_msg:
                gw_msg = "결재 양식 창이 열리지 않았습니다"
    except Stopped:
        raise
    except Exception as e:
        gw_msg = "결재상신 중 오류 (%s)" % str(e)[:80]
    if gw_msg:
        log(gw_msg + " · 결재상신은 ERP 결의서에서 직접 누릅니다.")
    job.note("save_final", "결의번호 %s · %s" % (saved, "결재 양식을 띄웠습니다 · 상신은 직접" if gw_ok else "결재상신은 직접"))
    B.shot()
    job.end("done", "결의번호 %s · %d건 %s원 (과세 %d · 불공 %d)을 저장했습니다. " % (saved, len(want), format(int(amt), ","), len(tax), len(non))
            + ("결재 양식을 띄웠습니다. 결재선 · 내용을 확인하고 상신만 직접 누릅니다." if gw_ok else "결재상신은 ERP 결의서에서 직접 누릅니다 (%s)." % gw_msg))


# ───────────────────────── 결재상신 목록 (전자결재 수신참조문서 · 보기만) ─────────────────────────
# 팀 문서(연차 · 연장근로 · 구매요청 등)는 제조본부 참조로 들어오므로 '수신참조문서'(최근 3개월)를 받아 상신 부서로 거름.
# 화면은 30건씩 보여 주지만 목록을 부를 때 한 번에 1000건까지 받게 바꿈 (요청 1번 · 0.5초 · 보기만)
# 화면 탭 하나를 뒤에 열어 두고 다시 받을 때는 메뉴만 바꿔 눌러 목록을 새로 부르게 함 · 아무것도 저장 · 상신하지 않음
WARM = {"q": False}
APPROVALS = {"at": 0, "list": [], "err": "", "busy": False, "t0": 0, "login": False, "dept": ""}
GW_LIST = os.environ.get("NB_GW_HOME") or "https://uc.ninebell.co.kr/#/UB/UB/UBA0000?specialLnb=Y&moduleCode=UB&menuCode=UBA&pageCode=UBA2040"
AP_API = "/eap/eap105A04"
AP_DEPT = "제조1-B팀"
AP_KEEP = ["DOC_ID", "DOC_NO", "DOC_TITLE", "FORM_ID", "FORM_NM", "DOC_STS", "DOC_STSNM", "REP_DT", "END_DT", "lineUserName", "REJECT_FLAG", "USER_NM", "DEPT_NM", "DUTY_NM"]
AP_PAGE = {"p": None}
JS_AP_BIG = r"""(() => {
  if (window.__nbBig) return; window.__nbBig = 1;
  const s0 = XMLHttpRequest.prototype.send, o0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { this.__nbU = String(u || ''); return o0.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) {
    if (this.__nbU.indexOf('eap105A04') >= 0 && typeof b === 'string') b = b.replace(/"pageSize":"\d+"/, '"pageSize":"1000"');
    return s0.call(this, b);
  };
})()"""
JS_AP_TOGGLE = """() => {
  const leaf = t => [...document.querySelectorAll('*')].find(e => !e.children.length && e.textContent.trim() === t && e.offsetParent);
  const a = leaf('수신문서'), b = leaf('수신참조문서');
  if (!a || !b) return false;
  a.click(); setTimeout(() => b.click(), 300); return true;
}"""


def ap_stage(k):   # 앱에 보여 줄 진행 단계 (ready 브라우저 준비 · login 로그인 · open 전자결재 열기 · fetch 문서 받기 · filter 팀 문서 고르기)
    APPROVALS["stage"] = k
    APPROVALS.setdefault("marks", {})[k] = round(time.time() - APPROVALS["t0"], 2)


def run_approvals(p):
    APPROVALS["busy"] = True
    APPROVALS["t0"] = time.time()
    APPROVALS["marks"] = {}
    APPROVALS["withLogin"] = bool(p.get("id"))
    ap_stage("ready")
    got = {}

    def req_hook(rq):
        try:
            if AP_API in rq.url and "UBA2040" in (rq.post_data or ""):
                ap_stage("fetch")
        except Exception:
            pass

    def hook(resp):
        try:
            if AP_API in resp.url and "UBA2040" in (resp.request.post_data or ""):   # 수신참조문서 목록만 (수신문서 등 다른 함은 제외)
                d = resp.json().get("resultData") or {}
                d = d.get("map") if isinstance(d.get("map"), dict) else d
                lst = d.get("list")
                lst = lst.get("list") if isinstance(lst, dict) else lst
                if isinstance(lst, list) and (lst or not got.get("empty")):
                    if lst:
                        got["list"] = lst
                    else:
                        got["empty"] = time.time()
        except Exception:
            pass
    pg2 = AP_PAGE["p"]
    try:
        B.ensure()
        fresh = pg2 is None or pg2.is_closed()
        if fresh:
            pg2 = B.ctx.new_page()
            pg2.add_init_script(JS_AP_BIG)
            AP_PAGE["p"] = pg2
        pg2.on("response", hook)
        pg2.on("request", req_hook)
        ap_stage("login" if p.get("id") else "open")
        t0 = time.time()
        pw_box = "() => !!document.querySelector('input[type=password]')"
        cred = p.get("id") and p.get("pw")
        if cred and not fresh and pg2.evaluate(pw_box):
            erp_login(pg2, {"id": p["id"], "pw": p["pw"]})   # 앱 결재상신 화면에서 넣은 아이디 · 비밀번호 (저장하지 않음)
            p = {}
            pg2.wait_for_timeout(1500)
            if pg2.evaluate(pw_box):
                raise RuntimeError("로그인되지 않았습니다. " + ((STATE.get("loginMsg") or "").replace("ERP: ", "") or "아이디 · 비밀번호를 다시 확인합니다"))
            ap_stage("open")
            pg2.goto(GW_LIST, wait_until="domcontentloaded", timeout=30000)
        elif fresh or not pg2.evaluate(JS_AP_TOGGLE):
            pg2.goto(GW_LIST, wait_until="domcontentloaded", timeout=30000)
        limit = t0 + 25
        while time.time() < limit and "list" not in got:
            pg2.wait_for_timeout(150)
            if got.get("empty") and time.time() - got["empty"] > 3:
                got["list"] = []
                break
            if time.time() - t0 > 2:
                try:
                    if pg2.evaluate(pw_box):
                        if cred and p:
                            ap_stage("login")
                            erp_login(pg2, {"id": p["id"], "pw": p["pw"]})
                            p = {}
                            pg2.wait_for_timeout(1500)
                            if pg2.evaluate(pw_box):
                                raise RuntimeError("로그인되지 않았습니다. " + ((STATE.get("loginMsg") or "").replace("ERP: ", "") or "아이디 · 비밀번호를 다시 확인합니다"))
                            ap_stage("open")
                            pg2.goto(GW_LIST, wait_until="domcontentloaded", timeout=30000)
                            limit = time.time() + 25
                            continue
                        APPROVALS["login"] = True
                        raise RuntimeError("전자결재 로그인이 필요합니다.")
                except RuntimeError:
                    raise
                except Exception:
                    pass
        if "list" not in got:
            raise RuntimeError("전자결재가 응답하지 않습니다. 새로고침을 누르면 다시 받습니다.")
        ap_stage("filter")
        dept = str(p.get("dept") or APPROVALS.get("dept") or AP_DEPT)
        rows = [{k: x.get(k) for k in AP_KEEP} for x in got["list"] if str(x.get("DEPT_NM") or "") == dept]
        APPROVALS.update({"at": time.time(), "list": rows, "err": "", "login": False, "dept": dept, "all": len(got["list"])})
        log("결재 문서 %d건 중 %s %d건을 받았습니다 (%.1f초)." % (len(got["list"]), dept, len(rows), time.time() - t0))
    except Exception as e:
        APPROVALS["err"] = str(e)[:200]
        log("결재 문서 목록 실패: %s" % str(e)[:160])
        if not APPROVALS["login"]:   # 로그인 화면이면 그 탭에서 바로 로그인하도록 열어 둠
            try:
                if pg2 and not pg2.is_closed():
                    pg2.close()
            except Exception:
                pass
            AP_PAGE["p"] = None
    finally:
        try:
            if AP_PAGE["p"]:
                AP_PAGE["p"].remove_listener("response", hook)
                AP_PAGE["p"].remove_listener("request", req_hook)
        except Exception:
            pass
        APPROVALS["busy"] = False


def ap_queue(p=None):
    if APPROVALS["busy"] and time.time() - APPROVALS["t0"] < 40:
        return False
    APPROVALS["busy"] = True
    APPROVALS["t0"] = time.time()
    APPROVALS["stage"] = "wait"   # 작업 스레드가 받기 시작하기 전 (연차 신청 등 다른 작업이 돌면 그 뒤)
    APPROVALS["marks"] = {}
    APPROVALS["withLogin"] = bool((p or {}).get("id"))
    JOBS.put(("approvals", p or {}))
    return True


def ap_loop():
    """전용 브라우저가 떠 있으면 5분마다 미리 받아 둠 → 앱에서 결재상신을 열면 바로 보임 (작업 중이면 건너뜀)"""
    while True:
        time.sleep(300)
        try:
            if B.alive() and not STATE["busy"] and not APPROVALS["login"]:   # 5분마다 받으면 전자결재 로그인도 끊기지 않고 유지됨
                ap_queue()
        except Exception:
            pass


RUNNERS = {"leave": run_leave, "login": run_login, "overtime": run_overtime, "card": run_card}


def put_first(item):
    """사람이 누른 실행은 맨 앞으로 (결재 목록 받기 · 미리 켜기보다 먼저 · 2026-12-22 실행 뒤 10초 늦게 시작하던 것)"""
    rest = []
    try:
        while True:
            rest.append(JOBS.get_nowait())
    except queue.Empty:
        pass
    JOBS.put(item)
    for x in rest:
        JOBS.put(x)


def worker():
    while True:
        HEART["t"] = time.time()
        HEART["where"] = "대기"
        try:
            item = JOBS.get(timeout=0.02 if B.alive() else 0.3)
        except queue.Empty:
            item = None
        if item is None:
            gw_watch_tick()
            pump_input()
            if B.alive() and time.time() - SESS_T["t"] > 600:   # 10분마다 로그인 쿠키 보관 (업데이트로 크롬이 다시 켜져도 이어 쓰게)
                SESS_T["t"] = time.time()
                sess_save()
            if B.alive():
                B.pump(40)   # 쉬는 동안에도 영상 프레임을 계속 받음
            continue
        kind, payload = item
        if kind not in ("noop", "warm"):
            GW_WATCH.clear()
        if kind == "noop":
            pump_input()
            continue
        if kind == "warm":
            WARM["q"] = False
            try:
                B.warm()
            except Exception as e:
                log("전용 브라우저 미리 켜기 실패: %s" % str(e)[:120])
            continue
        if kind == "approvals":   # 목록 받기는 작업 화면 · 진행 상태를 건드리지 않음
            run_approvals(payload)
            continue
        if kind == "window":
            B.window(payload)
            continue
        if kind == "logout":
            try:
                B.ensure()
                B.ctx.clear_cookies()
                WARM["fresh"] = 0
                for pg0 in list(B.ctx.pages):
                    try:
                        if pg0 is B.page:   # 2026-12-23: 로그인 화면을 미리 열어 둠 → 실행을 누르면 바로 로그인 창 (예전엔 빈 화면에서 다시 열어 느렸음)
                            pg0.goto(ERP_CARD, wait_until="commit", timeout=15000)
                        elif "ninebell.co.kr" in (pg0.url or ""):
                            pg0.goto("about:blank", timeout=8000)
                    except Exception:
                        pass
                log("ERP 로그인을 지웠습니다 (%s). 다음 실행 때 새로 로그인합니다." % (STATE.get("erpId") or "-"))
            except Exception as e:
                log("ERP 로그아웃 실패: %s" % str(e)[:120])
            with LOCK:
                STATE["login"] = False
                STATE["erpId"] = ""
                STATE["loginMsg"] = ""
            APPROVALS["login"] = True
            save_cfg(erpId="")
            continue
        if kind == "quit":
            sess_save()
            os._exit(0)   # 전용 브라우저 창은 닫지 않음 (새 버전이 그대로 이어서 씀)
        STOP.clear()
        with LOCK:
            STATE["busy"] = True
            STATE["follow"] = False
        try:
            RUNNERS[kind](payload)
        except Stopped:
            j = CUR["job"]
            if j and j.d.get("state") == "running":
                j.end("stopped", "작업을 중지했습니다. 이미 ERP에 저장된 것은 그대로입니다.")
        except Exception as e:
            if kind == "card" and "fail" not in DIAG["card"]:   # 실패한 화면 구조를 남김 (진단 기록 복사로 받음)
                try:
                    DIAG["card"]["fail"] = {"err": str(e)[:300], "screen": (B.front or B.page).evaluate(JS_DIAG)}
                except Exception:
                    pass
            j = CUR["job"]
            msg = str(e) or e.__class__.__name__
            if "Target page, context or browser has been closed" in msg or "Browser closed" in msg or "has been closed" in msg:
                msg = "전용 브라우저 창이 닫혀 멈췄습니다. 다시 실행하면 새로 엽니다."
                B.close()
            log(traceback.format_exc().splitlines()[-1])
            RUNLOG["tb"] = traceback.format_exc()[-4000:]
            if j and j.d.get("state") == "running":
                j.end("error", msg)
        finally:
            B.shot()
            with LOCK:
                STATE["busy"] = False
            save_run(kind)


RUNLOG = {"t0": 0, "tb": ""}
RUN_DIR = BASE / "runs"


def save_run(kind):
    """작업 한 번 = 실행 기록 파일 하나 (runs/작업_날짜_시각.json + 끝난 화면 .jpg) · 최근 40개만 둠
    단계 · 걸린 시간 · 결과 · 오류 전체 · 그 사이 기록 · 진단(화면 구조)까지 → Claude가 PC에서 바로 열어 보고 고침"""
    try:
        if kind not in ("card", "leave", "overtime", "login"):
            return
        RUN_DIR.mkdir(exist_ok=True)
        j = CUR.get("job")
        d = dict(j.d) if j else {}
        t0 = d.get("t0") or time.time()
        stem = "%s_%s" % (kind, time.strftime("%y%m%d_%H%M%S", time.localtime(t0)))
        since = time.strftime("%H:%M:%S", time.localtime(t0 - 1))
        rec = {"ver": VER, "kind": kind, "erpId": STATE.get("erpId") or "", "start": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(t0)),
               "secs": round(time.time() - t0, 1), "state": d.get("state"), "msg": d.get("msg"), "steps": d.get("steps"), "i": d.get("i"),
               "times": d.get("times"), "marks": d.get("marks"), "mt": d.get("mt"), "result": d.get("result"),
               "traceback": RUNLOG.get("tb") or "", "logs": [x for x in list(LOGS) if x[0] >= since],
               "diag": DIAG.get("card") if kind == "card" else None}
        rec["id"] = d.get("id")
        RUNLOG["last"] = rec   # 제조1-B 화면이 /run_last로 받아 서버 '실행 기록'에 올림 (다른 PC에서 멈춰도 원인 확인)
        (RUN_DIR / (stem + ".json")).write_text(json.dumps(rec, ensure_ascii=False, indent=1, default=str), "utf-8")
        if SHOT.get("jpg"):
            (RUN_DIR / (stem + ".jpg")).write_bytes(SHOT["jpg"])
        RUNLOG["tb"] = ""
        fs = sorted(RUN_DIR.glob("*.json"))
        for f in fs[:-40]:
            for x in (f, f.with_suffix(".jpg")):
                try:
                    x.unlink()
                except Exception:
                    pass
        log("실행 기록 저장: runs/%s.json" % stem)
    except Exception as e:
        log("실행 기록 저장 실패: %s" % str(e)[:120])


# ───────────────────────── 127.0.0.1 서버 ─────────────────────────
def status_json():
    with LOCK:
        j = dict(STATE["job"]) if STATE["job"] else None
        if j:
            j["elapsed"] = round(time.time() - j["t0"], 1)
        return {"app": "nb-agent", "ver": VER, "erpId": STATE.get("erpId") or "", "browser": STATE["browser"], "bname": STATE.get("bname") or ("오페라" if find_opera() else "크롬"), "login": STATE["login"], "hidden": STATE["hidden"],
                "busy": STATE["busy"], "job": j, "logs": list(LOGS)[-40:], "shotAt": SHOT["at"],
                "needLogin": bool(STATE.get("needLogin")), "loginMsg": STATE.get("loginMsg") or "", "remote": HIDDEN_MODE, "stream": True,
                "cardSent": STATE.get("cardSent") or None, "gwWatch": (GW_WATCH.get("no") or "") if GW_WATCH.get("pg") else "",
                "view": {"lat": sorted(VIEW["lat"])[len(VIEW["lat"]) // 2] if VIEW["lat"] else None, "n": len(VIEW["lat"]), "frames": SHOT.get("cast_n", 0)}}


# ── 📄 2026-12-29 재발방지 대책서 미리보기 (손성민 요청 · B안: 회사 서버에서 바로 보기 · 클라우드에 안 남김) ──
#  니아 대책서는 회사 PC 프로그램(ncr_sync.ps1)이 Y:\생산업무\Ninebell Document\2. PROJECT\1. 진행 프로젝트\<장비 폴더>\<장비 이슈 폴더>에 저장함
#  → 앱이 장비(PROJECT NO.) · 파일 이름을 주면 같은 규칙으로 찾아서
#    · 미리보기: PDF · 그림은 그대로, PPT · 워드 · 엑셀은 이 PC의 오피스로 PDF를 만들어 보냄 (이 PC 안 임시 폴더에만 · 30일 뒤 지움)
#    · 미리 만들기(warm): 대책서 현황을 열면 최근 대책서 PDF를 뒤에서 하나씩 미리 만들어 둠 → 누르면 1초 안에 열림
#    · 파일 열기 / 폴더 열기: 이 PC에서 바로 엶
#  읽기만 함 (회사 서버 폴더 · 파일은 만들거나 바꾸지 않음) · 회사 서버 폴더 밖은 안 엶
NCR_EXT_VIEW = {".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}
NCR_EXT_OFFICE = {".pptx": "ppt", ".ppt": "ppt", ".docx": "word", ".doc": "word", ".xlsx": "excel", ".xls": "excel"}
NCR_CACHE = BASE / "ncr_preview"
NCR_LOCK = threading.Lock()


def ncr_root():
    return Path(CFG.get("ncr_root") or r"Y:\생산업무\Ninebell Document")


NCR_FOUND = {}   # (장비, 파일) → 찾은 경로 (회사 서버 폴더 목록을 매번 안 읽게 · 파일이 없어지면 다시 찾음)


def ncr_find(prj, name):
    k = (str(prj or "").strip().upper(), str(name or "").strip())
    p = NCR_FOUND.get(k)
    try:
        if p and p.is_file():
            return p, ""
    except Exception:
        pass
    p, why = ncr_find0(prj, name)
    if p:
        NCR_FOUND[k] = p
    return p, why


def ncr_find0(prj, name):
    """장비 · 파일 이름 → 회사 서버의 실제 파일 (ncr_sync.ps1 Find-Dst와 같은 규칙 · 못 찾으면 None, 이유)"""
    name = str(name or "").strip()
    if not name or len(name) > 160 or re.search(r'[\\/:*?"<>|]', name) or name in (".", ".."):
        return None, "파일 이름이 올바르지 않습니다"
    root = ncr_root()
    if not root.is_dir():
        return None, "회사 서버(Y:)가 이 PC에 연결돼 있지 않습니다"
    proj, etc = root / "2. PROJECT" / "1. 진행 프로젝트", root / "1. 사내 문서" / "16. 재발방지 대책서"
    stem, ext = os.path.splitext(name)
    names = [name] + ["%s (%d)%s" % (stem, k, ext) for k in range(2, 10)]

    def look(d):
        for n in names:
            p = d / n
            if p.is_file():
                return p
        return None
    parts = str(prj or "").strip().split()
    base = parts[0] if parts else ""
    if base and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_().#-]{1,39}", base) and proj.is_dir():
        try:
            dirs = [d for d in proj.glob(base + "*") if d.is_dir()]
        except Exception:
            dirs = []
        whole = " ".join(parts)
        hit = [d for d in dirs if re.match(re.escape(whole) + r"(?![0-9A-Za-z])", d.name, re.I)]
        if not hit:
            hit = [d for d in dirs if re.match(re.escape(base) + r"(?![0-9A-Za-z])", d.name, re.I)]
            rest = parts[1:]
            if len(hit) > 1 and rest:
                sc = [(sum(1 for w in rest if re.search(re.escape(w) + r"(?![0-9A-Za-z])", d.name, re.I)), d) for d in hit]
                mx = max(s for s, _ in sc)
                if mx > 0:
                    hit = [d for s, d in sc if s == mx]
        for d in hit[:4]:
            try:
                subs = [s for s in d.iterdir() if s.is_dir()]
            except Exception:
                subs = []
            subs.sort(key=lambda s: (0 if "장비이슈" in s.name.replace(" ", "") else 1 if "이슈" in s.name else 2, s.name))
            for s in subs[:3]:
                p = look(s)
                if p:
                    return p, ""
            p = look(d)
            if p:
                return p, ""
    p = look(etc) if etc.is_dir() else None
    if p:
        return p, ""
    return None, "회사 서버에서 파일을 찾지 못했습니다 (옮겨졌거나 이름이 바뀌었을 수 있습니다)"


# ── 📁 2026-12-29 업로드 탭 '폴더 열기' (요청: 장비마다 회사 서버 프로젝트 폴더 · 1차/2차/ISSUE 칸이면 그 하위 폴더) ──
#  장비 폴더 고르기는 대책서(ncr_sync.ps1 Find-Dst)와 같음: 장비 이름 그대로 → PROJECT NO. + 나머지 단어가 가장 많이 맞는 폴더
#  진행 프로젝트에 없으면 2. PROJECT 아래 다른 폴더(완료 프로젝트 등)도 봄 · 못 찾으면 아무 폴더도 열지 않음 · 읽기만 함
EQ_KIND = {"1": "1차", "2": "2차", "issue": "issue"}
# 실제 서버 구조 (12/29 확인 · 진행 프로젝트 10여 대): 장비 폴더 › 'N. 검사 Check Sheet' › '1. 1차 검수 SHEET' · '2. 출하검사 SHEET' · '3. ACM 검수 SHEET'
#                                                    장비 폴더 › 'N. 장비 이슈사항'
#  → 1차: 검사 Check Sheet › 1차 검수 SHEET (없으면 검사 Check Sheet · 그것도 없으면 '1차 검수'가 들어간 폴더)
#  → 2차: 검사 Check Sheet 안에 '2차' · '자주검사' 폴더가 있으면 그 폴더, 없으면 검사 Check Sheet
#  → ISSUE: 장비 이슈사항 (이슈 · ISSUE가 들어간 폴더)


EQ_LS = {}   # 폴더 → (읽은 시각, 하위 폴더 이름) · 회사 서버 목록(1,200여 개)을 매번 읽지 않게 10분 보관


def eq_ls(top, fresh=False):
    k = str(top)
    c = EQ_LS.get(k)
    if c and not fresh and time.time() - c[0] < 600:
        return c[1]
    try:
        with os.scandir(k) as it:
            names = [e.name for e in it if e.is_dir()]
    except Exception:
        names = []
    EQ_LS[k] = (time.time(), names)
    return names


def eq_dirs(prj, typ=""):
    """장비 이름 (+ TYPE) → 장비 폴더 후보 (가장 잘 맞는 것 먼저) · 같은 PROJECT NO. 폴더가 여러 개면 TYPE 단어로 고름"""
    root = ncr_root()
    parts = str(prj or "").strip().split()
    tw = [w for w in re.split(r"[\s()\[\],/·_-]+", str(typ or "").upper()) if len(w) >= 2]
    base = parts[0] if parts else ""
    if not base or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_().#-]{1,39}", base):
        return []
    pr = root / "2. PROJECT"
    tops = [pr / "1. 진행 프로젝트"]
    try:
        tops += [pr / n for n in sorted(eq_ls(pr)) if n != "1. 진행 프로젝트" and not n.startswith("999")]
    except Exception:
        pass
    whole = " ".join(parts)
    for top in tops:
        bl = base.lower()
        dirs = [top / n for n in eq_ls(top) if n.lower().startswith(bl)]
        if dirs and not all(d.is_dir() for d in dirs[:3]):   # 목록이 오래됐으면 다시 읽음
            dirs = [top / n for n in eq_ls(top, True) if n.lower().startswith(bl)]
        if not dirs:
            continue
        hit = [d for d in dirs if re.match(re.escape(whole) + r"(?![0-9A-Za-z])", d.name, re.I)]
        if not hit:
            hit = [d for d in dirs if re.match(re.escape(base) + r"(?![0-9A-Za-z])", d.name, re.I)]
            rest = parts[1:]
            if len(hit) > 1 and rest:
                sc = [(sum(1 for w in rest if re.search(re.escape(w) + r"(?![0-9A-Za-z])", d.name, re.I)), d) for d in hit]
                mx = max(s for s, _ in sc)
                if mx == 0:   # 같은 PROJECT NO. 폴더가 여러 개인데 나머지 이름이 하나도 안 맞으면 엉뚱한 폴더를 열지 않음
                    return []
                hit = [d for s, d in sc if s == mx]
        if len(hit) > 1 and tw:   # 예: HJ92-246 (NEW 12CH HIZ PROCESS) / HJ92-246 (NEW 12CH HIZ-L3 EFEM) → TYPE으로 고름
            def tsc(d):
                nw = set(w for w in re.split(r"[\s()\[\],/·_-]+", d.name.upper()) if w)
                return sum(1 for w in tw if w in nw)
            sc = [(tsc(d), d) for d in hit]
            mx = max(x for x, _ in sc)
            top = [d for x, d in sc if x == mx]
            if len(top) > 1 and len(set(x for x, _ in sc)) == 1:
                return [None] + sorted(hit, key=lambda d: d.name)   # 못 고름 (앞의 None = 여러 개)
            hit = top
        elif len(hit) > 1:
            return [None] + sorted(hit, key=lambda d: d.name)
        if hit:
            return sorted(hit, key=lambda d: (len(d.name), d.name))
    return []


def eq_sub(d, kind):
    """장비 폴더 안에서 칸(1차 · 2차 · ISSUE)에 맞는 하위 폴더 · 없으면 None"""
    if kind not in EQ_KIND:
        return None

    def kids(x):
        try:
            return sorted([s for s in x.iterdir() if s.is_dir()], key=lambda s: s.name)
        except Exception:
            return []

    def nm(x):
        return x.name.replace(" ", "").lower()
    lv1 = kids(d)
    if kind == "issue":
        for k in ("장비이슈", "이슈", "issue"):
            for s in lv1:
                if k in nm(s):
                    return s
        return None
    chk = [s for s in lv1 if "checksheet" in nm(s) or "검사" in nm(s) or "검수" in nm(s) and "sheet" in nm(s) and "차" not in nm(s)]
    chk.sort(key=lambda s: (0 if "checksheet" in nm(s) else 1, s.name))
    keys = ["1차"] if kind == "1" else ["2차", "자주검사"]   # 2차 = 제조 (2차) 자주검사 (예: RD-SH-13-013 › 6. 검사 Check Sheet › 1. 제조 자주검사 SHEET)
    for key in keys:
        for c in chk:
            for t in kids(c):
                if key in nm(t):
                    return t
    if chk:
        return chk[0]
    if kind == "1":
        for s in lv1:
            if "1차검수" in nm(s) or "1차검사" in nm(s):
                return s
    return None


def eq_tree(d, depth=2):
    out = []
    try:
        for s in sorted([s for s in d.iterdir() if s.is_dir()], key=lambda s: s.name)[:40]:
            out.append({"n": s.name, "c": eq_tree(s, depth - 1) if depth > 1 else []})
    except Exception:
        pass
    return out


def ncr_front():
    """앱 버튼으로 연 창이 다른 창 뒤에 숨지 않게 (백그라운드 에이전트가 연 창도 앞으로)"""
    try:
        import ctypes
        ctypes.windll.user32.AllowSetForegroundWindow(-1)
    except Exception:
        pass


def ncr_reveal(p):
    """탐색기에서 그 파일이 선택된 폴더를 바로 엶 — explorer.exe를 새로 띄우지 않고 윈도우 셸에 직접 부탁 (12/29: explorer /select가 3분 걸림)"""
    ncr_front()
    def go():
        try:
            import ctypes
            from ctypes import wintypes
            ole32, shell32 = ctypes.windll.ole32, ctypes.windll.shell32
            ole32.CoInitializeEx(None, 2)
            shell32.ILCreateFromPathW.restype = ctypes.c_void_p
            shell32.ILCreateFromPathW.argtypes = [wintypes.LPCWSTR]
            shell32.SHOpenFolderAndSelectItems.argtypes = [ctypes.c_void_p, wintypes.UINT, ctypes.c_void_p, wintypes.DWORD]
            shell32.ILFree.argtypes = [ctypes.c_void_p]
            pidl = shell32.ILCreateFromPathW(str(p))
            if not pidl:
                raise OSError("pidl")
            try:
                hr = shell32.SHOpenFolderAndSelectItems(pidl, 0, None, 0)
            finally:
                shell32.ILFree(pidl)
            if hr != 0:
                raise OSError("hr %s" % hr)
        except Exception as e:
            log("폴더 열기 셸 실패 → 폴더만 엶: %r" % e)
            try:
                os.startfile(str(Path(p).parent))
            except Exception:
                pass
    threading.Thread(target=go, daemon=True).start()


def ncr_inside(p):
    try:
        return Path(os.path.realpath(p)).as_posix().lower().startswith(Path(os.path.realpath(ncr_root())).as_posix().lower() + "/")
    except Exception:
        return False


NCR_PS = {
    "ppt": "$a=New-Object -ComObject PowerPoint.Application; $p=$a.Presentations.Open($env:NB_SRC,-1,0,0); try { $p.ExportAsFixedFormat($env:NB_DST,2,1) } catch { $p.SaveAs($env:NB_DST,32) }; $p.Close(); if($a.Presentations.Count -eq 0){$a.Quit()}",   # 화면용 PDF(그림 줄여 빠름) · 안 되면 예전 방식
    "word": "$a=New-Object -ComObject Word.Application; $a.Visible=$false; $a.DisplayAlerts=0; $d=$a.Documents.Open($env:NB_SRC,$false,$true); $d.ExportAsFixedFormat($env:NB_DST,17); $d.Close(0); $a.Quit()",
    "excel": "$a=New-Object -ComObject Excel.Application; $a.Visible=$false; $a.DisplayAlerts=$false; $b=$a.Workbooks.Open($env:NB_SRC,0,$true); $b.ExportAsFixedFormat(0,$env:NB_DST); $b.Close($false); $a.Quit()",
}


def ncr_pdf(src, kind):
    """오피스 파일 → PDF (이 PC의 오피스 · 같은 파일 · 같은 수정 시각이면 만들어 둔 것)"""
    import hashlib
    NCR_CACHE.mkdir(parents=True, exist_ok=True)
    try:   # 7일 지난 미리보기는 지움
        for f in NCR_CACHE.glob("*.pdf"):
            if time.time() - f.stat().st_mtime > 30 * 86400:
                f.unlink()
    except Exception:
        pass
    stt = os.stat(src)
    key = hashlib.sha1(("%s|%s|%s" % (src, stt.st_mtime, stt.st_size)).encode("utf-8")).hexdigest()[:24]
    dst = NCR_CACHE / (key + ".pdf")
    if dst.is_file() and dst.stat().st_size > 0:
        return dst, ""
    with NCR_LOCK:
        if dst.is_file() and dst.stat().st_size > 0:
            return dst, ""
        tmp = NCR_CACHE / (key + "_src" + os.path.splitext(str(src))[1])   # 서버 파일을 이 PC로 복사해서 엶 (다른 사람이 열어 둬도 · 원본은 안 건드림)
        try:
            import shutil
            shutil.copyfile(str(src), str(tmp))
            env = dict(os.environ, NB_SRC=str(tmp), NB_DST=str(dst))
            r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", "$ErrorActionPreference='Stop'; " + NCR_PS[kind]],
                               env=env, capture_output=True, timeout=120, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            if not dst.is_file() or dst.stat().st_size == 0:
                err = (r.stderr or b"").decode("utf-8", "ignore")
                log("대책서 미리보기 실패: " + err[-300:])
                app = {"ppt": "PowerPoint", "word": "Word", "excel": "Excel"}[kind]
                return None, ("이 PC에 %s가 없어 미리보기를 만들지 못했습니다" % app) if ("80040154" in err or "ComObject" in err) else "미리보기를 만들지 못했습니다 · 파일 열기로 봅니다"
            return dst, ""
        except subprocess.TimeoutExpired:
            return None, "미리보기를 만드는 데 너무 오래 걸립니다 · 파일 열기로 봅니다"
        except Exception as e:
            log("대책서 미리보기 오류: %r" % e)
            return None, "미리보기를 만들지 못했습니다 · 파일 열기로 봅니다"
        finally:
            try:
                tmp.unlink()
            except Exception:
                pass



NCR_WARMQ = queue.Queue()
NCR_USER = [0]   # 사람이 누른 미리보기가 진행 중이면 미리 만들기는 잠깐 기다림


def ncr_warm_loop():
    while True:
        prj, name = NCR_WARMQ.get()
        try:
            while NCR_USER[0] > 0:
                time.sleep(0.5)
            p, _ = ncr_find(prj, name)
            if p and ncr_inside(p) and p.suffix.lower() in NCR_EXT_OFFICE and p.stat().st_size <= 80 * 1048576:
                ncr_pdf(p, NCR_EXT_OFFICE[p.suffix.lower()])
        except Exception as e:
            log("대책서 미리 만들기 오류: %r" % e)
        time.sleep(0.3)


threading.Thread(target=ncr_warm_loop, daemon=True).start()


class H(BaseHTTPRequestHandler):
    server_version = "NBAgent"

    def log_message(self, *a):
        pass

    def _origin_ok(self):
        o = self.headers.get("Origin")
        return (not o) or o in ALLOWED_ORIGINS

    def _cors(self):
        o = self.headers.get("Origin")
        if o in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Private-Network", "true")   # 크롬 · 엣지: https 페이지 → 내 PC 접속 허용 답
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")

    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _auth(self, q):
        k = (q.get("k") or [""])[0]
        return bool(k) and secrets.compare_digest(k, TOKEN)

    def do_OPTIONS(self):
        if not self._origin_ok():
            return self._send(403, {"ok": False})
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if not self._origin_ok():
            return self._send(403, {"ok": False, "error": "허용되지 않은 화면입니다"})
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path == "/ping":
            return self._send(200, {"app": "nb-agent", "ver": VER})
        if u.path == "/pair":   # 제조1-B 앱(github.io)에서만 연결 열쇠를 받아 감 — 다른 사이트는 브라우저가 답을 못 읽음
            if self.headers.get("Origin") != APP_ORIGIN:
                return self._send(403, {"ok": False})
            return self._send(200, {"ok": True, "token": TOKEN, "ver": VER})
        if not self._auth(q):
            return self._send(401, {"ok": False, "error": "열쇠가 맞지 않습니다"})
        if u.path in ("/", "/index.html"):
            html = (HERE / "console.html").read_text("utf-8")
            return self._send(200, html, "text/html; charset=utf-8")
        if u.path == "/status":
            return self._send(200, status_json())
        if u.path == "/stream.mjpg":   # 실시간 영상 (MJPEG) — 앱의 <img>가 연결을 열어 두고 새 프레임을 바로 받음
            self.send_response(200)
            self._cors()
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=nbframe")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            last = -1
            try:
                while True:
                    with FRAME_CV:
                        if SHOT.get("n", 0) == last:
                            FRAME_CV.wait(15)
                        b, last = SHOT["jpg"], SHOT.get("n", 0)
                    if not b:
                        time.sleep(0.2)
                        continue
                    self.wfile.write(b"--nbframe\r\nContent-Type: image/jpeg\r\nContent-Length: %d\r\n\r\n" % len(b) + b + b"\r\n")
                    self.wfile.flush()
            except Exception:
                return
        if u.path == "/screen.jpg":
            SHOT["want"] = time.time()
            with LOCK:
                b = SHOT["jpg"]
            if not b:
                return self._send(404, {"ok": False})
            return self._send(200, b, "image/jpeg")
        if u.path == "/window":
            JOBS.put(("window", (q.get("show") or ["1"])[0] == "1"))
            return self._send(200, {"ok": True})
        if u.path == "/stop":
            STOP.set()
            return self._send(200, {"ok": True})
        if u.path == "/run_last":
            return self._send(200, {"ok": True, "rec": RUNLOG.get("last")})
        if u.path == "/erp_logout":   # 다른 사람 ERP 계정으로 실행하려고 지금 로그인을 지움 (전용 브라우저 쿠키만)
            if STATE["busy"]:
                return self._send(200, {"ok": False, "error": "작업이 진행 중입니다. 작업 중지 후 다시 누릅니다."})
            JOBS.put(("logout", {}))
            return self._send(200, {"ok": True})
        if u.path == "/login":
            if STATE["busy"]:
                return self._send(200, {"ok": False, "error": "다른 작업이 진행 중입니다"})
            JOBS.put(("login", {}))
            return self._send(200, {"ok": True})
        if u.path == "/update":   # 앱의 '지금 새 버전으로' 버튼: 런처를 다시 켜서 새 코드로 바꿈 (작업 중이면 안 함)
            launcher = os.environ.get("NB_LAUNCHER", "")
            if STATE["busy"] and not STATE.get("needLogin"):   # 로그인만 기다리는 중이면 멈추고 바꿈 (ERP에 넣은 것이 없음)
                return self._send(200, {"ok": False, "error": "작업 중에는 바꾸지 않습니다. 작업이 끝난 뒤 다시 누르면 됩니다."})
            if STATE["busy"]:
                STOP.set()
            if not launcher:
                return self._send(200, {"ok": False, "error": "예전 방식으로 설치되어 자동으로 바꿀 수 없습니다. 설치 파일을 한 번 다시 실행하면 됩니다."})
            cmd = [sys.executable, launcher, "--quiet"] if launcher.lower().endswith((".pyw", ".py")) else [launcher, "--quiet"]
            log("앱에서 새 버전으로 바꾸기를 눌렀습니다.")
            def go():
                subprocess.Popen(cmd, creationflags=getattr(subprocess, "DETACHED_PROCESS", 0))
                time.sleep(0.5)
                os._exit(0)
            threading.Timer(0.3, go).start()
            return self._send(200, {"ok": True})
        if u.path == "/diag":   # 법인카드 화면 구조 · 직접 누른 곳 기록 (앱 기록 탭 '진단 기록 복사')
            return self._send(200, {"ok": True, "ver": VER, "card": DIAG["card"], "learn": DIAG["learn"][-LEARN_MAX:], "logs": list(LOGS)[-80:]})
        if u.path == "/warm":   # ERP 자동화 화면을 열 때 앱이 부름 · 작업 중이거나 이미 켜져 있으면 아무것도 안 함
            if not STATE["busy"] and not B.alive() and not WARM["q"]:
                WARM["q"] = True
                JOBS.put(("warm", None))
            return self._send(200, {"ok": True, "browser": B.alive()})
        if u.path == "/approvals":   # 결재상신 목록 · refresh=1이면 새로 받음 (작업 중이면 끝난 뒤)
            dq = (q.get("dept") or [""])[0].strip()
            if dq and dq != APPROVALS.get("dept"):
                APPROVALS["dept"] = dq
            if (q.get("refresh") or ["0"])[0] == "1":
                ap_queue()
            return self._send(200, {"ok": True, "at": APPROVALS["at"], "now": time.time(), "list": APPROVALS["list"], "err": APPROVALS["err"], "busy": APPROVALS["busy"], "jobBusy": bool(STATE["busy"]), "login": APPROVALS["login"], "loginMsg": STATE.get("loginMsg") or "", "dept": APPROVALS.get("dept") or AP_DEPT, "box": "수신참조문서", "stage": APPROVALS.get("stage") or "", "marks": APPROVALS.get("marks") or {}, "withLogin": APPROVALS.get("withLogin", False), "el": round(time.time() - APPROVALS["t0"], 1) if APPROVALS["busy"] and APPROVALS["t0"] else 0})
        if u.path == "/cardref":   # 법인카드 건별 입력: 예산단위 · 프로젝트 목록 (한 번만 받아 감)
            return self._send(200, {"ok": True, "at": CARD_REF["at"], "budgets": CARD_REF["budgets"], "projects": CARD_REF["projects"]})
        if u.path == "/quit":
            threading.Timer(0.3, lambda: os._exit(0)).start()   # 새 버전으로 바꿀 때 · 전용 브라우저 창은 그대로 둠
            return self._send(200, {"ok": True})
        return self._send(404, {"ok": False})

    def _ncr(self, op, body):
        p, why = ncr_find(body.get("prj"), body.get("file"))

        if not p or not ncr_inside(p):
            return self._send(200, {"ok": False, "error": why or "회사 서버 폴더 밖 파일은 열지 않습니다"})
        ext = p.suffix.lower()
        if op == "find":
            return self._send(200, {"ok": True, "name": p.name, "where": str(p.parent.relative_to(ncr_root())).replace("\\", " › "), "size": p.stat().st_size,
                                    "view": ext in NCR_EXT_VIEW or ext in NCR_EXT_OFFICE})
        if op == "open":
            try:
                ncr_front()
                os.startfile(str(p))
                return self._send(200, {"ok": True})
            except Exception:
                return self._send(200, {"ok": False, "error": "파일을 열지 못했습니다"})
        if op == "folder":
            try:
                ncr_reveal(p)
                return self._send(200, {"ok": True})
            except Exception:
                return self._send(200, {"ok": False, "error": "폴더를 열지 못했습니다"})
        if op == "preview":
            if p.stat().st_size > 80 * 1048576:
                return self._send(200, {"ok": False, "error": "파일이 커서 미리보기를 만들지 않습니다 · 파일 열기로 봅니다"})
            if ext in NCR_EXT_VIEW:
                return self._send(200, p.read_bytes(), NCR_EXT_VIEW[ext])
            if ext in NCR_EXT_OFFICE:
                pdf, why2 = ncr_pdf(p, NCR_EXT_OFFICE[ext])
                if not pdf:
                    return self._send(200, {"ok": False, "error": why2})
                return self._send(200, pdf.read_bytes(), "application/pdf")
            return self._send(200, {"ok": False, "error": "이 파일은 미리보기가 안 됩니다 · 파일 열기로 봅니다"})
        return self._send(400, {"ok": False})

    def do_POST(self):
        if not self._origin_ok():
            return self._send(403, {"ok": False})
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if not self._auth(q):
            return self._send(401, {"ok": False, "error": "열쇠가 맞지 않습니다"})
        n = min(int(self.headers.get("Content-Length") or 0), 400000)
        try:
            body = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        except Exception:
            return self._send(400, {"ok": False, "error": "내용을 읽지 못했습니다"})
        if u.path == "/eqdir":   # 📁 업로드 탭 폴더 열기: op = open(폴더 열기) · tree(폴더 구조 보기 · 확인용) · kind = 1 · 2 · issue · ''(장비 폴더)
            prj = str(body.get("prj") or "").strip()[:60]
            if not ncr_root().is_dir():
                return self._send(200, {"ok": False, "error": "회사 서버(Y:)가 이 PC에 연결돼 있지 않습니다"})
            if str(body.get("op") or "") == "ls":   # 확인용: 진행 프로젝트 폴더 이름 목록 (읽기만)
                try:
                    pr = ncr_root() / "2. PROJECT"
                    return self._send(200, {"ok": True, "tops": sorted(d.name for d in pr.iterdir() if d.is_dir()),
                                            "names": sorted(d.name for d in (pr / "1. 진행 프로젝트").iterdir() if d.is_dir())[:3000]})
                except Exception as e:
                    return self._send(200, {"ok": False, "error": str(e)})
            ds = eq_dirs(prj, body.get("type"))
            if not ds:
                return self._send(200, {"ok": False, "error": "회사 서버에서 %s 폴더를 찾지 못했습니다." % (prj or "장비")})
            if ds[0] is None:
                return self._send(200, {"ok": False, "error": "회사 서버에 %s 폴더가 %d개 있어 하나를 고르지 못했습니다 (%s)." % (prj, len(ds) - 1, " · ".join(x.name for x in ds[1:4]))})
            d = ds[0]
            sub = eq_sub(d, str(body.get("kind") or ""))
            tgt = sub or d
            if not ncr_inside(tgt):
                return self._send(200, {"ok": False, "error": "회사 서버 폴더 밖은 열지 않습니다"})
            rel = lambda x: str(x.relative_to(ncr_root())).replace("\\", " › ").replace("/", " › ")
            if str(body.get("op") or "") == "tree":
                return self._send(200, {"ok": True, "dirs": [rel(x) for x in ds[:5]], "pick": rel(tgt), "sub": bool(sub), "tree": eq_tree(d)})
            try:
                ncr_front()
                os.startfile(str(tgt))
            except Exception:
                return self._send(200, {"ok": False, "error": "폴더를 열지 못했습니다"})
            return self._send(200, {"ok": True, "where": rel(tgt), "sub": bool(sub)})
        if u.path == "/ncr":   # 📄 재발방지 대책서: op = find(있는지) · preview(PDF · 그림) · open(파일 열기) · folder(폴더 열기)
            op = str(body.get("op") or "find")
            if op == "warm":   # 대책서 현황을 열었을 때 최근 대책서 몇 건 (뒤에서 하나씩 · 이미 만든 건 건너뜀)
                seen = set(NCR_WARMQ.queue)
                for it in (body.get("items") or [])[:12]:
                    k = (str(it.get("prj") or "")[:40], str(it.get("file") or "")[:160])
                    if k[0] and k[1] and k not in seen and os.path.splitext(k[1])[1].lower() in NCR_EXT_OFFICE:
                        NCR_WARMQ.put(k); seen.add(k)
                return self._send(200, {"ok": True, "queued": NCR_WARMQ.qsize()})
            if op == "preview":
                NCR_USER[0] += 1
            try:
                return self._ncr(op, body)
            finally:
                if op == "preview":
                    NCR_USER[0] -= 1
        if u.path == "/input":   # 제조1-B 화면(실시간 화면)에서 누른 것
            evs = body.get("evs") or [body]
            done = threading.Event()
            n0 = 0
            for e0 in evs[:40]:
                if isinstance(e0, dict) and e0.get("t") in ("click", "text", "key", "wheel"):
                    INPUT.put(e0)
                    n0 += 1
            SHOT["want"] = time.time()
            if n0:
                INPUT.put({"t": "done", "ev": done})
                JOBS.put(("noop", None))   # 쉬고 있는 작업 스레드를 바로 깨움
                done.wait(0.03 if body.get("fast") else 2.5)   # 휠은 기다리지 않음 (줄줄이 오면 작업 스레드에서 합침)             # 넣고 화면을 다시 찍을 때까지 기다렸다가 답함 → 앱이 바로 새 화면을 받음
            return self._send(200, {"ok": True, "shotAt": SHOT["at"]})
        if u.path == "/aplogin":   # 결재상신 화면에서 넣은 전자결재 아이디 · 비밀번호 → 목록 탭에서 로그인 (저장하지 않음 · 기록에 안 남김)
            uid, pw = str(body.get("id") or "").strip(), str(body.get("pw") or "")
            if not uid or not pw:
                return self._send(200, {"ok": False, "error": "아이디와 비밀번호를 넣어야 합니다"})
            with LOCK:
                STATE["loginMsg"] = "로그인하는 중입니다"
            APPROVALS["busy"] = False
            ap_queue({"id": uid, "pw": pw})
            return self._send(200, {"ok": True})
        if u.path == "/erplogin":   # 제조1-B 화면에서 넣은 ERP 아이디 · 비밀번호 → 작업 스레드가 로그인 칸에 넣음 (저장하지 않음 · 기록에 안 남김)
            if not STATE.get("needLogin"):
                return self._send(200, {"ok": False, "error": "지금은 로그인할 차례가 아닙니다"})
            uid, pw = str(body.get("id") or "").strip(), str(body.get("pw") or "")
            if not uid or not pw:
                return self._send(200, {"ok": False, "error": "아이디와 비밀번호를 넣어야 합니다"})
            LOGIN_REQ["r"] = {"id": uid, "pw": pw}
            with LOCK:
                STATE["loginMsg"] = "로그인하는 중입니다"
            return self._send(200, {"ok": True})
        if u.path == "/cardinput":   # 법인카드 건별 입력 '입력 완료' → 작업 스레드가 받아 ERP에 반영 · 저장
            j = STATE.get("job")
            if not (j and j.get("kind") == "card" and j.get("need")):
                return self._send(200, {"ok": False, "error": "지금은 입력을 받을 차례가 아닙니다"})
            rows = body.get("rows")
            if not isinstance(rows, list) or not rows:
                return self._send(200, {"ok": False, "error": "보낼 행이 없습니다"})
            ap = body.get("appr") if isinstance(body.get("appr"), dict) else {}
            CARD_IN.put({"rows": rows[:400], "appr": {"title": str(ap.get("title") or "")[:200], "html": str(ap.get("html") or "")[:20000],
                                                   "line": [str(x)[:20] for x in (ap.get("line") or [])][:6] if isinstance(ap.get("line"), list) else None,
                                                   "agree": [str(x)[:20] for x in (ap.get("agree") or [])][:4] if isinstance(ap.get("agree"), list) else None}})
            JOBS.put(("noop", None))
            return self._send(200, {"ok": True})
        if u.path == "/card":
            if STATE["busy"]:
                return self._send(200, {"ok": False, "error": "다른 작업이 진행 중입니다"})
            put_first(("card", body))
            log("법인카드 실행 요청을 받았습니다 (지금 에이전트: %s)." % HEART.get("where", "-"))
            return self._send(200, {"ok": True})
        if u.path == "/overtime":
            if STATE["busy"]:
                return self._send(200, {"ok": False, "error": "다른 작업이 진행 중입니다"})
            JOBS.put(("overtime", body))
            return self._send(200, {"ok": True})
        if u.path == "/leave":
            if STATE["busy"]:
                return self._send(200, {"ok": False, "error": "다른 작업이 진행 중입니다"})
            try:
                kind = body.get("kind") or "연차"
                if kind not in LEAVE:
                    raise ValueError("휴가 종류가 올바르지 않습니다")
                dt.date.fromisoformat(body.get("from") or "")
                dt.date.fromisoformat(body.get("to") or body.get("from"))
            except Exception as e:
                return self._send(200, {"ok": False, "error": str(e) or "날짜가 올바르지 않습니다"})
            JOBS.put(("leave", body))
            return self._send(200, {"ok": True, "title": leave_title(kind, body["from"], body.get("to") or body["from"])})
        return self._send(404, {"ok": False})


def watchdog():
    """작업 스레드가 4분 넘게 한 번도 안 돌면(브라우저 호출이 걸려 멈춤) 에이전트를 새로 켬 — 런처로 켰을 때만"""
    launcher = os.environ.get("NB_LAUNCHER")
    while True:
        time.sleep(20)
        idle = time.time() - HEART["t"]
        if idle < 240:
            continue
        log("작업 스레드가 %d초째 응답이 없어 에이전트를 새로 켭니다 (%s)." % (idle, HEART.get("where")))
        if not launcher:
            continue
        try:
            cmd = [sys.executable, launcher, "--quiet"] if launcher.lower().endswith((".pyw", ".py")) else [launcher, "--quiet"]
            subprocess.Popen(cmd, creationflags=getattr(subprocess, "DETACHED_PROCESS", 0))
            time.sleep(1)
        finally:
            os._exit(3)


def update_loop():
    """런처(pythonw · exe)로 켰을 때만: 3시간마다 새 버전 확인 → 작업이 없을 때 런처를 다시 켜서 새 코드로 바꿈"""
    launcher = os.environ.get("NB_LAUNCHER")
    if not launcher:
        return
    import urllib.request
    while True:
        time.sleep(3 * 3600)
        try:
            with urllib.request.urlopen(UPDATE_URL + "?t=%d" % time.time(), timeout=15) as r:
                v = json.loads(r.read().decode("utf-8")).get("ver")
            if v and v != VER and not STATE["busy"]:
                log("새 버전 %s으로 바꿉니다." % v)
                cmd = [sys.executable, launcher, "--quiet"] if launcher.lower().endswith((".pyw", ".py")) else [launcher, "--quiet"]   # pythonw 런처 · exe 런처 둘 다
                subprocess.Popen(cmd, creationflags=getattr(subprocess, "DETACHED_PROCESS", 0))
                time.sleep(1)
                os._exit(0)
        except Exception:
            pass


def console_url():
    return "http://127.0.0.1:%d/?k=%s" % (PORT, TOKEN)


def http_local(path):
    try:
        with socket.create_connection(("127.0.0.1", PORT), timeout=2) as s:
            s.sendall(("GET %s HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n" % path).encode())
            b = b""
            while True:
                c = s.recv(4096)
                if not c:
                    break
                b += c
            return b.decode("utf-8", "ignore")
    except Exception:
        return ""


def already_running():
    """켜져 있는 에이전트 버전 (없으면 None)"""
    r = http_local("/ping")
    if "nb-agent" not in r:
        return None
    m = re.search(r'"ver":\s*"([^"]+)"', r)
    return m.group(1) if m else "?"


def self_maint():
    """pythonw 런처로 켰을 때: 런처 · 아이콘을 새 것으로 맞추고, 바로가기 아이콘을 제조1-B 아이콘으로 바꿈 (한 번만)"""
    launcher = os.environ.get("NB_LAUNCHER", "")
    if os.name != "nt" or not launcher.lower().endswith(".pyw"):
        return
    import hashlib
    import urllib.request
    site = UPDATE_URL.rsplit("/", 1)[0] + "/"
    try:
        with urllib.request.urlopen(UPDATE_URL + "?t=%d" % time.time(), timeout=15) as r:
            files = json.loads(r.read().decode("utf-8")).get("files", {})
        for name, dest in (("launcher.pyw", Path(launcher)), ("erp_agent.ico", BASE / "erp_agent.ico")):
            want = files.get(name)
            if not want:
                continue
            try:
                if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == want:
                    continue
            except Exception:
                pass
            with urllib.request.urlopen(site + name + "?h=" + want[:12], timeout=20) as r:
                b = r.read()
            if hashlib.sha256(b).hexdigest() == want:
                dest.write_bytes(b)
                log("%s 새로 받음" % name)
    except Exception as e:
        log("런처 · 아이콘 확인 실패: %s" % e)
    try:   # 제조1-B 앱의 '에이전트 켜기' 버튼(nbagent://start)으로 켤 수 있게 등록 (내 계정에만 · 관리자 권한 필요 없음)
        pyw = str(Path(sys.executable).with_name("pythonw.exe")) if Path(sys.executable).with_name("pythonw.exe").exists() else sys.executable
        key = r"HKCU\Software\Classes\nbagent"
        cmdline = '"%s" "%s" "%%1"' % (pyw, launcher)
        for args in (["/ve", "/d", "URL:1-B ERP 에이전트"], ["/v", "URL Protocol", "/d", ""]):
            subprocess.run(["reg", "add", key] + args + ["/f"], capture_output=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=20)
        subprocess.run(["reg", "add", key + r"\DefaultIcon", "/ve", "/d", str(BASE / "erp_agent.ico"), "/f"], capture_output=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=20)
        r = subprocess.run(["reg", "add", key + r"\shell\open\command", "/ve", "/d", cmdline, "/f"], capture_output=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=20)
        if r.returncode != 0:
            log("앱에서 켜기 등록 실패: %s" % r.stderr[:200])
    except Exception as e:
        log("앱에서 켜기 등록 실패: %s" % e)
    # 2026-12-16 바로가기 이름 · 아이콘: '제조1-B 에이전트'(제조1-B 앱과 같은 아이콘) → '1-B ERP 에이전트'(주황 ERP 아이콘) · 바탕화면 · 시작 프로그램 모두
    ico = BASE / "erp_agent.ico"
    flag = BASE / "icon_set.txt"
    tag = "v2|" + str(ico)
    if not ico.exists() or (flag.exists() and flag.read_text("utf-8").strip() == tag):
        return
    startup = Path(os.environ.get("APPDATA") or "") / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup"
    ps = ("$w=New-Object -ComObject WScript.Shell;$d=[Environment]::GetFolderPath('Desktop');$ico='%s,0';"
          "foreach($dir in @($d,'%s')){$o=Join-Path $dir '제조1-B 에이전트.lnk';$n=Join-Path $dir '1-B ERP 에이전트.lnk';"
          "if(Test-Path $o){$a=$w.CreateShortcut($o);$s=$w.CreateShortcut($n);$s.TargetPath=$a.TargetPath;$s.Arguments=$a.Arguments;$s.WorkingDirectory=$a.WorkingDirectory;"
          "$s.Description='1-B ERP 에이전트';$s.IconLocation=$ico;$s.Save();Remove-Item -LiteralPath $o -Force}"
          "elseif(Test-Path $n){$s=$w.CreateShortcut($n);$s.IconLocation=$ico;$s.Save()}}"
          % (str(ico).replace("'", "''"), str(startup).replace("'", "''")))
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], capture_output=True, text=True,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=60)
        if r.returncode == 0:
            flag.write_text(tag, "utf-8")
            log("바로가기를 '1-B ERP 에이전트'(주황 ERP 아이콘)로 바꿨습니다.")
        else:
            log("바로가기 바꾸기 실패: %s" % (r.stderr or r.stdout)[:300])
    except Exception as e:
        log("바로가기 바꾸기 실패: %s" % e)


def popup(text, title="1-B ERP 에이전트", err=False, wait=False):
    """창이 따로 없는 프로그램이라 켜짐 · 오류를 윈도우 알림 창으로 보여 줌 (wait=False면 뒤에서 띄움)"""
    def show():
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(0, text, title, (0x10 if err else 0x40) | 0x10000 | 0x40000)
            return
        except Exception:
            pass
        try:   # ctypes가 없을 때: 파워셸 알림 창
            t = text.replace("'", "''").replace("\n", "`n")
            ps = "Add-Type -AssemblyName PresentationFramework;[void][System.Windows.MessageBox]::Show(\"%s\",'%s')" % (t.replace('"', '`"'), title)
            subprocess.run(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=600)
        except Exception as e:
            log("알림 창 실패: %s" % e)
    if wait:
        show()
    else:
        threading.Thread(target=show, daemon=True).start()


def main():
    quiet = "--quiet" in sys.argv or any(str(x).lower().startswith("nbagent:") for x in sys.argv[1:])   # 앱의 '에이전트 켜기'로 켰을 때는 알림 창 없이
    old = already_running()
    if old and old == VER:
        if not quiet:
            popup("1-B ERP 에이전트가 이미 켜져 있습니다. (v%s)\n\n제조1-B PC 앱 → 에이전트 → 연차 신청에서 바로 쓰면 됩니다." % VER.split(" ")[0], wait=True)
        return
    if old:   # 예전 버전이 켜져 있으면 끄고 새 버전으로 켬 (작업 관리자에서 끌 필요 없음)
        http_local("/quit?k=" + TOKEN)
        for _ in range(20):
            time.sleep(0.3)
            if not already_running():
                break
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    except OSError as e:
        log("포트 %d을(를) 열지 못했습니다: %s" % (PORT, e))
        if not quiet:
            popup("1-B ERP 에이전트를 켜지 못했습니다.\n\n이유: 연결 통로(%d)를 다른 프로그램이 쓰고 있습니다.\nPC를 다시 켠 뒤 한 번 더 실행하면 됩니다.\n\n기록 파일: %s" % (PORT, LOG_FILE), err=True, wait=True)
        return
    threading.Thread(target=worker, daemon=True).start()
    if not WARM["q"]:   # 2026-12-22: 에이전트가 켜지면 바로 전용 브라우저 + ERP 첫 화면을 미리 열어 둠 (새 버전으로 바꾼 뒤 첫 실행이 50초 걸리던 것)
        WARM["q"] = True
        JOBS.put(("warm", None))
    threading.Thread(target=update_loop, daemon=True).start()
    threading.Thread(target=watchdog, daemon=True).start()
    threading.Thread(target=ap_loop, daemon=True).start()
    threading.Thread(target=self_maint, daemon=True).start()
    log("1-B ERP 에이전트 %s 시작 (127.0.0.1:%d)" % (VER, PORT))
    (BASE / "console_link.txt").write_text(console_url(), "utf-8")
    if not quiet:   # 기본 브라우저(엣지 등)가 막힌 PC가 있어 브라우저 대신 윈도우 알림 창으로 알림
        popup("1-B ERP 에이전트가 켜졌습니다. (v%s)\n\n"
              "따로 뜨는 창 없이 뒤에서 돌아갑니다.\n"
              "제조1-B PC 앱 → 에이전트 → 연차 신청에서 씁니다.\n"
              "PC를 켤 때마다 자동으로 켜지므로 다시 실행하지 않아도 됩니다.\n\n"
              "이 알림은 닫아도 됩니다." % VER.split(" ")[0])
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
