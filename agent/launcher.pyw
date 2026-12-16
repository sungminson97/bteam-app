# 1-B ERP 에이전트 런처 (exe 없이 pythonw로 켜는 방식 · 2026-12-16)
# 바탕화면 · 시작 프로그램 바로가기가 이 파일을 pythonw로 켬 → 새 코드 받기(지문 확인) → nb_agent.py 실행
import hashlib
import json
import os
import runpy
import sys
import time
import traceback
import urllib.parse
import urllib.request
from pathlib import Path

SITE = "https://sungminson97.github.io/bteam-app/agent/"
FILES = ["nb_agent.py", "console.html"]
BASE = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "NB_Agent"
CODE = BASE / "code"
BASE.mkdir(parents=True, exist_ok=True)


def log(msg):
    try:
        with open(BASE / "launcher.log", "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + msg + "\n")
    except Exception:
        pass


def popup(text, err=False):
    try:
        import ctypes
        ctypes.windll.user32.MessageBoxW(0, text, "1-B ERP 에이전트", (0x10 if err else 0x40) | 0x10000 | 0x40000)
    except Exception:
        pass


def update_code():
    """GitHub에서 새 코드를 받음 (지문이 맞을 때만 바꿈 · 인터넷이 안 되면 있던 코드로 켬)"""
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
            if hashlib.sha256(b).hexdigest() != ver["files"][f]:
                raise ValueError("%s 지문이 다릅니다" % f)
            got[f] = b
        for f, b in got.items():
            (CODE / f).write_bytes(b)
        (CODE / "version.json").write_text(json.dumps(ver, ensure_ascii=False), "utf-8")
        log("새 코드 %s 받음" % ver.get("ver"))
    except Exception as e:
        log("새 코드 확인 실패: %s" % e)


def install():
    """설치 파일(.cmd)이 한 번 부름: 예전 에이전트 끄기 · 바로가기(바탕화면 · 시작 프로그램) 만들기 · 켜기"""
    import subprocess
    me = Path(__file__).resolve()
    pyw = Path(sys.executable).with_name("pythonw.exe")
    if not pyw.exists():
        pyw = Path(sys.executable)
    try:   # 예전 에이전트(bat · exe)가 켜져 있으면 끔
        tok = json.loads((BASE / "config.json").read_text("utf-8")).get("token", "")
        urllib.request.urlopen("http://127.0.0.1:47615/quit?k=" + urllib.parse.quote(tok), timeout=3).read()
        time.sleep(2)
        print("  - 켜져 있던 예전 에이전트를 껐습니다.")
    except Exception:
        pass
    startup = Path(os.environ.get("APPDATA") or "") / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup"
    try:   # 아이콘 먼저 받기 (바로가기에 씀)
        with urllib.request.urlopen(SITE + "erp_agent.ico?t=%d" % time.time(), timeout=15) as r:
            (BASE / "erp_agent.ico").write_bytes(r.read())
    except Exception:
        pass
    desk = Path(os.environ.get("USERPROFILE") or "") / "Desktop"
    for old in (desk / "제조1-B 에이전트.lnk", startup / "제조1-B 에이전트.lnk"):   # 예전 이름 바로가기
        try:
            old.unlink()
        except Exception:
            pass
    for old in ("제조1-B ERP 에이전트.lnk",):   # 예전 bat 방식 자동 시작
        try:
            (startup / old).unlink()
        except Exception:
            pass
    ps = (
        "$w=New-Object -ComObject WScript.Shell;"
        "$d=[Environment]::GetFolderPath('Desktop');"
        "foreach($x in @(@('%(st)s','--quiet'),@((Join-Path $d '1-B ERP 에이전트.lnk'),''))){"
        "$s=$w.CreateShortcut($x[0]);$s.TargetPath='%(py)s';$s.Arguments=('\"%(me)s\" '+$x[1]).Trim();"
        "$s.WorkingDirectory='%(base)s';$s.Description='1-B ERP 에이전트';$s.IconLocation='%(ico)s,0';$s.Save()}"
    ) % {"st": str(startup / "1-B ERP 에이전트.lnk").replace("'", "''"), "py": str(pyw).replace("'", "''"), "me": str(me).replace("'", "''"), "base": str(BASE).replace("'", "''"), "ico": str(BASE / "erp_agent.ico").replace("'", "''")}
    r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], capture_output=True, text=True)
    if r.returncode != 0:
        log("바로가기 만들기 실패: %s" % (r.stderr or r.stdout))
        print("  - 바로가기를 만들지 못했습니다. 기록 파일: %s" % (BASE / "launcher.log"))
    else:
        print("  - 바탕화면에 '1-B ERP 에이전트' 바로가기를 만들었습니다.")
        print("  - PC를 켤 때 자동으로 켜지게 등록했습니다.")
    subprocess.Popen([str(pyw), str(me)], cwd=str(BASE), creationflags=getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
    print("  - 에이전트를 켰습니다. 잠시 뒤 '켜졌습니다' 알림이 뜹니다.")
    log("설치 완료 (%s)" % pyw)


def main():
    if "--install" in sys.argv:
        install()
        return
    log("실행 %s %s" % (sys.executable, " ".join(sys.argv[1:]) or "(직접 실행)"))
    update_code()
    if not all((CODE / f).exists() for f in FILES):
        popup("1-B ERP 에이전트를 켜지 못했습니다.\n\n이유: 에이전트 파일을 받지 못했습니다. 인터넷 연결을 확인한 뒤 한 번 더 실행하면 됩니다.\n\n기록 파일: %s" % (BASE / "launcher.log"), err=True)
        return
    os.environ["NB_LAUNCHER"] = str(Path(__file__).resolve())
    sys.argv = [str(CODE / "nb_agent.py")] + sys.argv[1:]
    runpy.run_path(str(CODE / "nb_agent.py"), run_name="__main__")


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        pass
    except Exception as e:
        log("켜지 못함: " + traceback.format_exc())
        if "--quiet" not in sys.argv:
            popup("1-B ERP 에이전트를 켜지 못했습니다.\n\n이유: %s\n\n기록 파일: %s" % (e, BASE / "launcher.log"), err=True)
