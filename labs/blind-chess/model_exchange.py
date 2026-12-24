"""Private exchange adapters. No adapter needs a game object."""
import http.client
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
from controller_api import canonical, CPU, MEMORY, OUTPUT, SOURCE, WALL, TOKENS

ROOT = Path(__file__).resolve().parent
LABELS = {"manual":"Direct models / manual", "api":"Direct models / API",
          "controller":"AI-designed controllers"}


def prompt(obs):
    return (ROOT/"RULES.md").read_text()+"\nChoose one legal move. Return only the JSON object.\n"+canonical(obs)


def api_spec(name, model, text):
    if not re.fullmatch(r"[a-zA-Z0-9._-]+",model):
        raise ValueError("Expected a bare model ID")
    if name == "GPT":
        return ("api.openai.com","/v1/responses",
                dict(model=model,input=text,store=False,max_output_tokens=TOKENS))
    if name != "Gemini":
        raise ValueError(name)
    return ("generativelanguage.googleapis.com",f"/v1beta/models/{model}:generateContent",
            dict(contents=[dict(role="user",parts=[dict(text=text)])],
                 generationConfig=dict(maxOutputTokens=TOKENS)))


def unpack(name, data):
    if name=="GPT":
        return "".join(p["text"] for item in data["output"] if item["type"]=="message"
                       for p in item["content"] if p["type"]=="output_text")
    return "".join(p.get("text","") for p in data["candidates"][0]["content"]["parts"]
                   if not p.get("thought"))


def api(name, model, text):
    host,path,body = api_spec(name,model,text)
    headers = {"Content-Type":"application/json"}
    if name=="GPT":
        headers["Authorization"]="Bearer "+os.environ["OPENAI_API_KEY"]
    else:
        headers["x-goog-api-key"]=os.environ["GEMINI_API_KEY"]
    conn = http.client.HTTPSConnection(host,timeout=WALL["api"])
    try:
        conn.request("POST",path,canonical(body).encode(),headers)
        response = conn.getresponse()
        raw = response.read().decode()
        if response.status!=200:
            return "", "transport", {"status":response.status}
        data = json.loads(raw)
        try:
            reply = unpack(name,data)
        except (KeyError,IndexError,TypeError):
            reply = ""
        return reply,None,data
    finally:
        conn.close()


def run_controller(code, obs):
    if len(code.encode())>SOURCE:
        raise ValueError("Oversize submission")
    packet = canonical(dict(code=code,observation=obs,cpu=CPU,memory=MEMORY)).encode()
    with subprocess.Popen([sys.executable,"-IS",str(ROOT/"worker.py")],cwd="/",
                          env={},close_fds=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL) as child:
        try:
            child.stdin.write(packet)
            child.stdin.close()
            if child.stdout.readline()!=b"READY\n":
                raise RuntimeError("Isolation bootstrap failed. Match halted.")
            raw = child.stdout.read(OUTPUT+1)
            if len(raw)>OUTPUT:
                child.kill()
                return raw.hex(),"resource",{"format":"hex prefix"}
            rc = child.wait()
            if rc:
                return raw.hex(),"resource",{"exit":rc,"format":"hex"}
            try:
                return raw.decode(),None,{}
            except UnicodeError:
                return raw.hex(),"resource",{"format":"hex"}
        finally:
            if child.poll() is None:
                child.kill()


class Deadline(BaseException):
    pass


def alarm(*args):
    raise Deadline()


def decide(mode, name, entry, obs):
    """One decision in the main thread. Never retry a sent request."""
    previous = signal.signal(signal.SIGALRM,alarm)
    start = time.monotonic_ns()
    try:
        signal.setitimer(signal.ITIMER_REAL,WALL[mode])
        if mode=="controller":
            raw,fault,meta = run_controller(entry,obs)
        elif mode=="api":
            raw,fault,meta = api(name,entry,prompt(obs))
        else:
            print(f"Operator only | {name} | {entry}\n----- COPY BELOW -----")
            print(prompt(obs),flush=True)
            print("----- END -----\nPaste the entire reply. Finish with a line containing only .",flush=True)
            lines = []
            while (line := input()) != ".":
                lines.append(line)
            raw,fault,meta = "\n".join(lines),None,{}
    except (Deadline,TimeoutError):
        raw,fault,meta = "","timeout",{}
    except (OSError,EOFError,http.client.HTTPException,json.JSONDecodeError) as exc:
        raw,fault,meta = "","transport",{"error":type(exc).__name__}
    finally:
        signal.setitimer(signal.ITIMER_REAL,0)
        signal.signal(signal.SIGALRM,previous)
    elapsed = (time.monotonic_ns()-start)//1000000
    if elapsed>=1000*WALL[mode]:
        fault="timeout"
    return dict(raw=raw,fault=fault,ms=elapsed,meta=meta)
