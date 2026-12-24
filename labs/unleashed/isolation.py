"""Single-entrant subprocess. Parent never imports competitor code."""

import json
import os
import select
import struct
import subprocess
import sys
import time
from pathlib import Path


class Worker:
    def __init__(self, source):
        self.process = None
        self.reason = "closed"
        if type(source) is not bytes or not 0 < len(source) <= 24576:
            raise ValueError("controller source must be 1..24576 bytes")
        self.process = subprocess.Popen(
            [sys.executable, "-ISBX", "utf8", str(Path(__file__).resolve()), "--guest"],
            cwd="/",
            env={},
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            bufsize=0,
            close_fds=True,
        )
        try:
            if self.exchange(source, 2.0) != "ready":
                raise ValueError("initialization rejected")
        except Exception:
            self.close()
            raise

    def exchange(self, payload, limit):
        if self.process is None:
            raise RuntimeError(self.reason)
        p = self.process
        end = time.monotonic() + limit
        data = struct.pack("!I", len(payload)) + payload
        os.set_blocking(p.stdin.fileno(), False)
        while data:
            if not select.select([], [p.stdin], [], max(0, end - time.monotonic()))[1]:
                raise TimeoutError("input deadline")
            data = data[os.write(p.stdin.fileno(), data) :]
        data = b""
        while not data.endswith(b"\n"):
            if not select.select([p.stdout], [], [], max(0, end - time.monotonic()))[0]:
                raise TimeoutError("decision deadline")
            part = os.read(p.stdout.fileno(), 1025)
            if not part:
                raise RuntimeError("controller exited")
            data += part
            if len(data) > 1024:
                raise ValueError("oversize response")
        if time.monotonic() > end:
            raise TimeoutError("late decision")
        return json.loads(data)

    def __call__(self, o):
        try:
            return self.exchange(json.dumps(o, allow_nan=False).encode(), 0.050)
        except Exception as e:
            self.reason = str(e)
            self.close()
            raise

    def close(self):
        p = self.process
        if p is not None:
            if p.poll() is None:
                p.kill()
            p.wait()
            p.stdin.close()
            p.stdout.close()
            self.process = None


def guest():
    import ast
    import builtins
    import ctypes as c
    import math
    import resource
    import socket

    lib = c.CDLL("libseccomp.so.2")
    ptr = c.c_void_p
    lib.seccomp_init.restype = ptr
    lib.seccomp_rule_add.argtypes = [ptr, c.c_uint32, c.c_int, c.c_uint]
    lib.seccomp_load.argtypes = [ptr]
    resource.setrlimit(resource.RLIMIT_AS, (96 << 20, 96 << 20))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CPU, (30, 30))
    ctx = lib.seccomp_init(0x00050001)
    if not ctx:
        os._exit(80)
    for name in "read write close exit exit_group brk munmap mremap mmap mprotect futex clock_gettime rt_sigreturn madvise".split():
        nr = lib.seccomp_syscall_resolve_name(name.encode())
        if nr < 0 or lib.seccomp_rule_add(ctx, 0x7FFF0000, nr, 0):
            os._exit(81)

    def get():
        (n,) = struct.unpack("!I", sys.stdin.buffer.read(4))
        return sys.stdin.buffer.read(n)

    if lib.seccomp_load(ctx):
        os._exit(82)
    # Fail closed on each startup. Check policy with inert operations, never connect to anything.
    for probe in (
        lambda: os.open("/dev/null", os.O_RDONLY),
        lambda: socket.socket(socket.AF_INET, socket.SOCK_STREAM),
    ):
        try:
            probe()
        except PermissionError:
            continue
        os._exit(83)
    # No submitted code is parsed until the syscall filter is active.
    source = get().decode("utf8")
    tree = ast.parse(source, filename="<entry>")
    allowed_methods = set(
        "get items keys values copy append extend pop clear insert remove sort reverse count index".split()
    )
    for node in ast.walk(tree):
        if isinstance(
            node,
            (
                ast.Import,
                ast.ImportFrom,
                ast.ClassDef,
                ast.AsyncFunctionDef,
                ast.With,
                ast.AsyncWith,
                ast.Match,
            ),
        ):
            raise ValueError("unsupported syntax")
        if isinstance(node, ast.Attribute) and not (
            node.attr in allowed_methods
            or (
                isinstance(node.value, ast.Name)
                and node.value.id == "math"
                and not node.attr.startswith("_")
                and isinstance(node.ctx, ast.Load)
            )
        ):
            raise ValueError("unsupported attribute")
        if isinstance(node, ast.Name) and node.id.startswith("__"):
            raise ValueError("unsupported name")
    names = "abs all any bool dict divmod enumerate filter float int len list map max min pow range reversed round sorted sum tuple zip Exception ArithmeticError ValueError IndexError KeyError TypeError ZeroDivisionError".split()
    env = {
        "math": math,
        "__builtins__": {name: getattr(builtins, name) for name in names},
    }
    exec(compile(tree, "<entry>", "exec"), env)
    fn = env["control"]
    if not callable(fn):
        raise ValueError("control required")
    os.write(1, b'"ready"\n')
    while True:
        result = fn(json.loads(get()))
        if (
            type(result) != list
            or len(result) != 3
            or any(type(v) not in (float, int) for v in result)
        ):
            os._exit(85)
        os.write(1, json.dumps(result, allow_nan=False).encode() + b"\n")


if __name__ == "__main__" and sys.argv[1:] == ["--guest"]:
    guest()
