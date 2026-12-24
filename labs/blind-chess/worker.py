"""Trusted child bootstrap. Run only with python -I -S and empty environment."""
import ctypes as ct
import sys
import resource
import json
# Load permitted stdlib tools before the kernel locks down file access.
import collections, functools, itertools, math, random, heapq, bisect, statistics, operator, time, copy


def isolate(cpu, mib):
    lib = ct.CDLL("libseccomp.so.2")
    for what, value in ((resource.RLIMIT_CPU,cpu), (resource.RLIMIT_AS,mib*1024**2),
                        (resource.RLIMIT_CORE,0), (resource.RLIMIT_FSIZE,0),
                        (resource.RLIMIT_NOFILE,3)):
        resource.setrlimit(what,(value,value))
    lib.seccomp_init.restype = ct.c_void_p
    ctx = ct.c_void_p(lib.seccomp_init(0x80000000))  # KILL_PROCESS
    if not ctx:
        raise RuntimeError("Cannot initialize seccomp")
    for name in ("read write close exit exit_group brk mmap munmap mremap mprotect "
                 "madvise futex clock_gettime clock_nanosleep getrandom rt_sigreturn "
                 "rt_sigaction rt_sigprocmask sigaltstack getpid gettid").split():
        nr = lib.seccomp_syscall_resolve_name(name.encode())
        if nr < 0 or lib.seccomp_rule_add(ctx,0x7fff0000,nr,0):
            raise RuntimeError("Cannot install allowlist")
    if lib.seccomp_load(ctx):
        raise RuntimeError("Cannot enforce seccomp")


payload = json.load(sys.stdin)
# libseccomp initialization can require descriptors.
isolate(payload["cpu"],payload["memory"])
sys.stdout.write("READY\n")
sys.stdout.flush()
space = {"__name__":"submission"}
exec(compile(payload["code"],"<submission>","exec"),space)
print(json.dumps(space["choose"](payload["observation"]),separators=(",",":")),end="")
