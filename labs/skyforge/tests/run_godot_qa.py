"""Run Godot and recorder in one process group/network context."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import threading
from http.server import ThreadingHTTPServer
from skyforge.server import State,handler_for

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--render',action='store_true')
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    godot=shutil.which('godot4') or shutil.which('godot')
    if not godot:raise SystemExit('Godot 4 missing')
    server=ThreadingHTTPServer(('127.0.0.1',0),handler_for(State(root/'reports')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    cmd=[godot,'--path',str(root/'godot'),'--audio-driver','Dummy']
    if not args.render:cmd+=['--headless']
    cmd+=['--','--qa',f'--api=http://127.0.0.1:{server.server_port}']
    try:
        result=subprocess.run(cmd,timeout=180)
    finally:
        server.shutdown()
        server.server_close()
    raise SystemExit(result.returncode)

if __name__=='__main__':main()
