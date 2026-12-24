"""Single-entrant subprocess. Parent never imports competitor code."""

import os, sys, json, time, select, subprocess, struct
from pathlib import Path


class Worker:
    def __init__(self, path):
        self.process = None
        self.reason = "closed"
        if path.is_symlink() or not path.is_file() or path.stat().st_size > 32768:
            raise ValueError("controller must be a regular file <= 32 KiB")
        source = path.read_bytes()
        self.process = subprocess.Popen(
            [sys.executable, "-ISB", str(Path(__file__).resolve()), "--guest"],
            cwd="/",
            env={},
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            bufsize=0,
            close_fds=True,
        )
        try:
            if self.exchange(source, 1.0) != "ready":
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
            return self.exchange(json.dumps(o, allow_nan=False).encode(), 0.020)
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
    import ctypes as c, resource, math

    lib = c.CDLL("libseccomp.so.2")
    ptr = c.c_void_p
    lib.seccomp_init.restype = ptr
    lib.seccomp_rule_add.argtypes = [ptr, c.c_uint32, c.c_int, c.c_uint]
    lib.seccomp_load.argtypes = [ptr]
    resource.setrlimit(resource.RLIMIT_AS, (96 << 20, 96 << 20))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CPU, (36, 36))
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
    env = {"math": math, "__name__": "entrant"}
    exec(compile(get(), "<entry>", "exec"), env)
    fn = env["control"]
    os.write(1, b'"ready"\n')
    while True:
        result = fn(json.loads(get()))
        os.write(1, json.dumps(result, allow_nan=False).encode() + b"\n")


if __name__ == "__main__" and sys.argv[1:] == ["--guest"]:
    guest()
