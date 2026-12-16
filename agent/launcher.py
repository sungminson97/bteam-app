# -*- coding: utf-8 -*-
"""제조1-B 에이전트.exe 의 시작 부분 (GitHub 윈도우 빌드에서 exe 하나로 묶임)

1) 처음 실행: %LOCALAPPDATA%\\NB_Agent 에 자기 자신을 복사하고 PC 켤 때 자동 시작을 등록한 뒤, 그 자리에서 다시 켬
2) 켤 때마다: GitHub(제조1-B 앱 주소)의 agent/version.json 을 보고 새 코드가 있으면 받아서 바꿈 (지문 확인)
   받지 못하면 이전에 받은 코드 → 그것도 없으면 exe 안에 들어 있는 코드로 켬
3) 에이전트 코드(nb_agent.py)를 실행 — 기능 수정은 GitHub에 올리면 다음 실행부터 반영 (exe 다시 받을 필요 없음)
"""
import base64  # noqa: F401
import ctypes  # noqa: F401  (알림 창)  (아래는 에이전트 코드가 쓰는 모듈 — exe 안에 같이 들어가게 미리 불러 둠)
import collections  # noqa: F401
import datetime  # noqa: F401
import hashlib
import http.server  # noqa: F401
import json
import os
import pathlib  # noqa: F401
import queue  # noqa: F401
import re  # noqa: F401
import runpy
import secrets  # noqa: F401
import shutil
import socket  # noqa: F401
import subprocess
import sys
import threading  # noqa: F401
import time
import traceback
import urllib.parse  # noqa: F401
import urllib.request
import webbrowser  # noqa: F401
from pathlib import Path

import playwright.sync_api  # noqa: F401

SITE = "https://sungminson97.github.io/bteam-app/agent/"
FILES = ["nb_agent.py", "console.html"]
BASE = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "NB_Agent"
CODE = BASE / "code"
HOME_EXE = BASE / "제조1-B 에이전트.exe"
STARTUP_LNK = Path(os.environ.get("APPDATA") or "") / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup" / "제조1-B 에이전트.lnk"
BASE.mkdir(parents=True, exist_ok=True)


def log(msg):
    try:
        with open(BASE / "launcher.log", "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + msg + "\n")
    except Exception:
        pass


def shortcut(lnk, target, args):
    ps = ("$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:NB_LNK); $s.TargetPath=$env:NB_TGT; "
          "$s.Arguments=$env:NB_ARG; $s.WorkingDirectory=$env:NB_DIR; $s.Save()")
    env = dict(os.environ, NB_LNK=str(lnk), NB_TGT=str(target), NB_ARG=args, NB_DIR=str(Path(target).parent))
    try:
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], env=env,
                       creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=30)
    except Exception as e:
        log("바로가기 만들기 실패: %s" % e)


def install():
    """다운로드 폴더 등에서 처음 실행했을 때 정해진 자리로 옮기고 자동 시작 등록"""
    if not getattr(sys, "frozen", False):
        return False
    me = Path(sys.executable).resolve()
    if me == HOME_EXE.resolve():
        return False
    try:   # 예전 에이전트가 켜져 있으면 먼저 끔 (exe 파일을 바꿀 수 있게)
        tok = json.loads((BASE / "config.json").read_text("utf-8")).get("token", "")
        urllib.request.urlopen("http://127.0.0.1:47615/quit?k=" + urllib.parse.quote(tok), timeout=3).read()
        time.sleep(2)
    except Exception:
        pass
    try:
        shutil.copy2(me, HOME_EXE)
        log("설치: %s → %s" % (me, HOME_EXE))
    except PermissionError:
        log("설치 파일을 바꾸지 못했습니다(실행 중). 이전 설치본으로 켭니다.")
        if not HOME_EXE.exists():
            raise
    shortcut(STARTUP_LNK, HOME_EXE, "--quiet")
    desk = Path(os.environ.get("USERPROFILE") or "") / "Desktop" / "제조1-B 에이전트.lnk"
    shortcut(desk, HOME_EXE, "")
    subprocess.Popen([str(HOME_EXE)] + sys.argv[1:], creationflags=getattr(subprocess, "DETACHED_PROCESS", 0))
    return True


def sha(b):
    return hashlib.sha256(b).hexdigest()


def update_code():
    """GitHub에서 새 코드를 받음 (지문이 맞을 때만 바꿈)"""
    CODE.mkdir(parents=True, exist_ok=True)
    try:
        with urllib.request.urlopen(SITE + "version.json?t=%d" % time.time(), timeout=10) as r:
            ver = json.loads(r.read().decode("utf-8"))
        cur = {}
        try:
            cur = json.loads((CODE / "version.json").read_text("utf-8"))
        except Exception:
            pass
        if cur.get("ver") == ver.get("ver") and all((CODE / f).exists() for f in FILES):
            return
        got = {}
        for f in FILES:
            with urllib.request.urlopen(SITE + f + "?v=" + urllib.parse.quote(ver.get("ver", "")), timeout=20) as r:
                b = r.read()
            if sha(b) != ver["files"][f]:
                raise ValueError("%s 지문이 다릅니다" % f)
            got[f] = b
        for f, b in got.items():
            (CODE / f).write_bytes(b)
        (CODE / "version.json").write_text(json.dumps(ver, ensure_ascii=False), "utf-8")
        log("새 코드 %s 받음" % ver.get("ver"))
    except Exception as e:
        log("새 코드 확인 실패: %s" % e)


def ensure_code():
    if all((CODE / f).exists() for f in FILES):
        return
    src = (Path(sys._MEIPASS) / "agent") if getattr(sys, "frozen", False) else Path(__file__).parent
    CODE.mkdir(parents=True, exist_ok=True)
    for f in FILES:
        if (src / f).exists():
            shutil.copy2(src / f, CODE / f)
    log("exe 안의 코드로 시작")


def main():
    if install():
        return
    update_code()
    ensure_code()
    os.environ["NB_LAUNCHER"] = str(Path(sys.executable).resolve()) if getattr(sys, "frozen", False) else ""
    sys.argv = [str(CODE / "nb_agent.py")] + sys.argv[1:]
    try:
        runpy.run_path(str(CODE / "nb_agent.py"), run_name="__main__")
    except SystemExit:
        pass
    except Exception:
        log(traceback.format_exc())
        if "--quiet" not in sys.argv:
            try:
                ctypes.windll.user32.MessageBoxW(0, "제조1-B 에이전트를 여는 중 문제가 있어 한 번 더 시도합니다.\n\n기록 파일: %s" % (BASE / "launcher.log"), "제조1-B 에이전트", 0x30 | 0x10000 | 0x40000)
            except Exception:
                pass
        # 받은 코드가 망가졌으면 exe 안의 코드로 한 번 더
        try:
            for f in FILES:
                (CODE / f).unlink()
        except Exception:
            pass
        ensure_code()
        runpy.run_path(str(CODE / "nb_agent.py"), run_name="__main__")


def fatal(e):
    log("켜지 못함: " + traceback.format_exc())
    try:
        ctypes.windll.user32.MessageBoxW(0, "제조1-B 에이전트를 켜지 못했습니다.\n\n이유: %s\n\n기록 파일: %s" % (e, BASE / "launcher.log"), "제조1-B 에이전트", 0x10 | 0x10000 | 0x40000)
    except Exception:
        pass


if __name__ == "__main__":
    log("실행 %s (%s)" % (sys.executable, " ".join(sys.argv[1:]) or "직접 실행"))
    try:
        main()
    except Exception as e:
        fatal(e)
