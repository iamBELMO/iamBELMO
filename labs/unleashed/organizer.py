"""Future custodian only. This module does nothing on import."""

import argparse
import json
import os
import platform
import sys
from pathlib import Path

from practice_arena import preflight
from referee import digest, encode, run, verify_release
from replay import audit
from validation import read, require

ROOT = Path(__file__).resolve().parent


def plan(protocol, entries):
    hashes = [e["sha256"] for e in entries]
    require(len(set(hashes)) == 2, "byte-identical entries need independent review")
    lot = bytes.fromhex(digest(encode(["BELMO-UNLEASHED-1", protocol, *hashes])))
    order = lot[0] & 1
    return dict(
        protocol=protocol,
        submissions=hashes,
        seat_labels=["GPT", "Gemini"][:: 1 - 2 * order],
        lot_seat=lot[1] & 1,
    )


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("operation", choices=["seal", "start", "audit"])
    p.add_argument("vault", type=Path)
    p.add_argument("--manifest-sha256", required=True)
    p.add_argument("--authorize-single-duel", action="store_true")
    a = p.parse_args()
    require(
        sys.implementation.name == "cpython"
        and sys.version_info[:2] == (3, 12)
        and platform.system() == "Linux"
        and platform.machine() == "x86_64",
        "official platform",
    )
    require(
        sys.flags.isolated and sys.flags.no_site and sys.dont_write_bytecode,
        "start through launch.py with -ISB",
    )
    protocol = verify_release(ROOT)
    require(protocol == a.manifest_sha256, "protocol digest mismatch")
    v = a.vault.resolve()
    require(not v.is_relative_to(ROOT), "separate private vault required")
    entries = [read(v / name) for name in ["GPT.zip", "Gemini.zip"]]
    freeze = plan(protocol, entries)
    locked = encode(freeze)
    location = v / "LOCK.json"
    out = v / "SINGLE_DUEL"
    os.umask(0o077)
    if a.operation == "seal":
        require(not out.exists() and not location.exists(), "already sealed")
        for e in entries:
            preflight(e)
        with location.open("xb") as f:
            f.write(locked)
        print("Seal digest", digest(locked))
        return
    require(locked == location.read_bytes(), "entry or release changed after sealing")
    tape = out / "record.jsonl"
    if freeze["seat_labels"][0] != "GPT":
        entries.reverse()
    if a.operation == "start":
        require(a.authorize_single_duel, "explicit authorization flag required")
        out.mkdir(exist_ok=False)
        with (out / "seal.json").open("xb") as f:
            f.write(locked)
        with tape.open("xb") as f:
            run(entries, stream=f, tie=freeze["lot_seat"], official=True)
            f.flush()
            os.fsync(f.fileno())
        with (out / "RECORD.sha256").open("x") as f:
            f.write(digest(tape.read_bytes()) + "  record.jsonl\n")
    require((out / "seal.json").read_bytes() == locked, "seal mismatch")
    require(
        (out / "RECORD.sha256").read_text()
        == digest(tape.read_bytes()) + "  record.jsonl\n",
        "tape hash mismatch",
    )
    with tape.open("rb") as f:
        header = json.loads(next(f))
    require(
        header["mode"] == "official"
        and header["entries"]
        == [{k: e[k] for k in ["design", "visual", "sha256"]} for e in entries],
        "tape identity",
    )
    result = audit(tape, lot=freeze["lot_seat"])
    print(
        json.dumps(
            {
                "seats": freeze["seat_labels"],
                "result": result,
                "tape": digest(tape.read_bytes()),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
