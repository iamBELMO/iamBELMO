"""Read untrusted bytes without extracting archives or importing controllers."""

import hashlib
import io
import json
import math
import re
import stat
import zipfile
from pathlib import Path

from geometry import limits

ROOT = Path(__file__).resolve().parent
FILES = {
    "robot_design.json": 8192,
    "robot_visual.json": 32768,
    "controller.py": 24576,
    "STRATEGY_REPORT.md": 24576,
}


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def unique(pairs):
    out = {}
    for k, v in pairs:
        require(k not in out, "duplicate JSON key")
        out[k] = v
    return out


def parse(b):
    return json.loads(b.decode("utf8"), object_pairs_hook=unique)


def shape(a, s, path):
    t = s.get("type")
    if "enum" in s:
        require(a in s["enum"], path + " invalid choice")
    if t == "object":
        p = s["properties"]
        require(
            type(a) == dict and a.keys() == p.keys(), path + " missing or unknown field"
        )
        for k, b in p.items():
            shape(a[k], b, path + "." + k)
    elif t == "array":
        require(
            type(a) == list and s["minItems"] <= len(a) <= s["maxItems"],
            path + " invalid array",
        )
        for i, v in enumerate(a):
            shape(v, s["items"], path + str(i))
    elif t == "string":
        require(
            type(a) == str
            and len(a) <= s["maxLength"]
            and re.fullmatch(s["pattern"], a),
            path + " invalid string",
        )
    elif t == "integer":
        require(type(a) is int, path + " needs a JSON integer")
    elif t == "number":
        require(
            type(a) in (int, float)
            and s["minimum"] <= a <= s["maximum"]
            and math.isfinite(a),
            path + " out of bounds",
        )


def validate(d, v):
    for k, item in [("design", d), ("visual", v)]:
        shape(item, parse((ROOT / f"robot_{k}_schema.json").read_bytes()), k)
    require(d["name"] == d["name"].strip(), "trailing space")
    from rig import verify_mesh

    bounds = limits(d, v)
    verify_mesh(d, v)
    return bounds


def load(raw):
    require(0 < len(raw) <= 131072, "ZIP size")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        require(
            len(z.infolist()) == 4 and set(z.namelist()) == set(FILES),
            "expected exactly four distinct root files",
        )
        out = {}
        for f in z.infolist():
            n = f.filename
            require(
                f.orig_filename == n
                and not f.flag_bits & 1
                and f.compress_type in (0, 8)
                and stat.S_IFMT(f.external_attr >> 16) in (0, stat.S_IFREG),
                "invalid ZIP member",
            )
            require(0 < f.file_size <= FILES[n], n + " invalid size")
            out[n] = z.read(f)
            require(
                len(out[n]) == f.file_size
                and b"\0" not in out[n]
                and out[n].decode("utf8").strip(),
                n + " empty or malformed",
            )
    d = parse(out["robot_design.json"])
    v = parse(out["robot_visual.json"])
    info = validate(d, v)
    return dict(
        design=d,
        visual=v,
        source=out["controller.py"],
        sha256=hashlib.sha256(raw).hexdigest(),
        limits=info,
    )


def read(p):
    p = Path(p)
    require(
        not p.is_symlink() and p.is_file() and p.stat().st_size <= 131072,
        "use regular ZIP <=128 KiB",
    )
    return load(p.read_bytes())


def pack(folder):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for n, cap in FILES.items():
            p = Path(folder) / n
            require(
                not p.is_symlink() and p.is_file() and 0 < p.stat().st_size <= cap,
                n + " must be a bounded regular file",
            )
            z.writestr(zipfile.ZipInfo(n), p.read_bytes())
    raw = buf.getvalue()
    load(raw)
    return raw


if __name__ == "__main__":
    import sys

    item = read(sys.argv[1])
    print(item["limits"], item["sha256"])
