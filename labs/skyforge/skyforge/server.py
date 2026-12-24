"""Loopback-only telemetry recorder and offline experiment API."""
from __future__ import annotations
import argparse
import csv
import json
import math
from pathlib import Path
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from .analytics import laboratory

ROOT = Path(__file__).resolve().parents[1]


class State:
    def __init__(self, reports=None):
        self.lock = threading.RLock()
        self.snapshot = {}
        self.last_frame = 0.
        self.ros = {}
        self.last_ros = 0.
        self.commands = []
        self.lab = laboratory()
        self.events = []
        self.reports = Path(reports or ROOT/'reports')
        self.last_event = 0
        self.run_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S_%fZ')

    def ingest(self, frame):
        agents = frame.get('agents')
        if not isinstance(agents, list) or len(agents) != 30:
            raise ValueError('Expected exactly 30 visual agents')
        if len({a.get('id') for a in agents}) != 30:
            raise ValueError('Duplicate agent IDs')
        for a in agents:
            if not all(isinstance(a.get(k), (int, float)) and math.isfinite(a[k])
                       for k in ('x', 'y', 'z', 'battery')):
                raise ValueError('Nonfinite or missing telemetry')
        with self.lock:
            self.snapshot = frame
            self.last_frame = time.monotonic()
            # Godot events have monotonic IDs across resets, deduplicate retries.
            for event in frame.get('events', [])[-100:]:
                eid = int(event.get('id', 0))
                if eid > self.last_event:
                    self.events.append(dict(event))
                    self.last_event = eid
            self.events = self.events[-10000:]
            commands, self.commands = self.commands, []
            return dict(commands=commands, lab=self.lab,
                        ros_connected=time.monotonic()-self.last_ros < 3,
                        ros=self.ros if time.monotonic()-self.last_ros < 3 else {},
                        acknowledged_event=self.last_event)

    def status(self):
        with self.lock:
            return dict(app='BELMO SKYFORGE', version='2.0.0',
                        simulation_connected=time.monotonic()-self.last_frame < 3,
                        ros_connected=time.monotonic()-self.last_ros < 3,
                        snapshot=self.snapshot, lab=self.lab,
                        ros=self.ros if time.monotonic()-self.last_ros < 3 else {},
                        events=self.events[-100:])

    def export(self):
        with self.lock:
            folder = self.reports / (self.run_id+'_'+str(time.time_ns()))
            folder.mkdir(parents=True)
            report = self.status()
            report['limitations'] = [
                'Flights follow scripted animation paths; no autonomous flight planner.',
                'Battery, sensors and flight motion are synthetic illustrative models.',
                'Laboratory benchmarks simulate depot queues, not swarm flight performance.',
                'ROS graph is observed only when optional ROS processes run.',
                'No aircraft interfaces, stealth or counter-jamming implementation.']
            (folder/'report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
            with (folder/'agents.csv').open('w', newline='') as f:
                writer = csv.DictWriter(f, fieldnames=['id','role','state','x','y','z','battery'])
                writer.writeheader()
                for a in self.snapshot.get('agents', []):
                    writer.writerow({k: a.get(k) for k in writer.fieldnames})
            with (folder/'events.csv').open('w', newline='') as f:
                writer = csv.DictWriter(f, fieldnames=['id','time','message'])
                writer.writeheader()
                for e in self.events:
                    writer.writerow({k: e.get(k) for k in writer.fieldnames})
            text = ['# SKYFORGE experiment record', '',
                    'Synthetic relief-training demonstration. No aircraft connection.', '',
                    f"Seed: {self.lab['seed']} | trials: {self.lab['trials']}", '',
                    '| Depot policy | Urgent wait (s) | Overall wait (s) |',
                    '|---|---:|---:|']
            for p in ('fifo','priority'):
                row = self.lab['monte_carlo'][p]
                text.append(f"| {p} | {row['urgent_wait']['mean']:.3f} | {row['mean_wait']['mean']:.3f} |")
            text += ['', 'See report.json for confidence intervals, assumptions and limitations.',
                     '', '## Limitations', ''] + ['- '+s for s in report['limitations']]
            (folder/'README.md').write_text('\n'.join(text)+'\n', encoding='utf-8')
            return str(folder)


def handler_for(state):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def send(self, status, data):
            raw = json.dumps(data, allow_nan=False).encode()
            self.send_response(status)
            self.send_header('Content-Type','application/json; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self):
            if self.path == '/health':
                self.send(200, dict(app='BELMO SKYFORGE', version='2.0.0'))
            elif self.path == '/state':
                self.send(200, state.status())
            else:
                self.send(404, dict(error='Unknown endpoint'))

        def do_POST(self):
            try:
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 2_000_000:
                    raise ValueError('Invalid body size')
                body = json.loads(self.rfile.read(size))
                if not isinstance(body, dict):
                    raise ValueError('Expected JSON object')
                if self.path == '/frame':
                    result = state.ingest(body)
                elif self.path == '/lab':
                    result = laboratory(int(body.get('seed',42)), int(body.get('trials',25)))
                    with state.lock:
                        state.lab = result
                elif self.path == '/export':
                    result = dict(path=state.export())
                elif self.path == '/command':
                    name = body.get('name')
                    if name not in ('start','pause','resume','reset'):
                        raise ValueError('Unknown demonstration command')
                    with state.lock:
                        state.commands.append(dict(name=name))
                        state.commands = state.commands[-20:]
                    result = dict(accepted=True)
                elif self.path == '/ros':
                    with state.lock:
                        state.ros = body
                        state.last_ros = time.monotonic()
                    result = dict(accepted=True)
                else:
                    self.send(404, dict(error='Unknown endpoint'))
                    return
                self.send(200, result)
            except (ValueError, KeyError, TypeError, OverflowError) as e:
                self.send(400, dict(error=str(e)))
    return Handler


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8877)
    parser.add_argument('--reports', type=Path)
    args = parser.parse_args()
    state = State(args.reports)
    try:
        server = ThreadingHTTPServer(('127.0.0.1',args.port),handler_for(state))
    except OSError as e:
        raise SystemExit(f'Cannot start SKYFORGE recorder on port {args.port}: {e}')
    print(f'SKYFORGE recorder http://127.0.0.1:{args.port} (synthetic simulation only)', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
