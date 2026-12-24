from __future__ import annotations

from pathlib import Path
import json
import polars as pl

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "extracted"
REPORTS = ROOT / "reports"
REPORTS.mkdir(exist_ok=True)

csv_files = sorted(RAW.rglob("*.csv"))
if not csv_files:
    raise SystemExit(f"No CSV files found under {RAW}")

def basic_profile(path: Path) -> dict:
    # Read only schema first; row count uses lazy scan.
    lf = pl.scan_csv(path, infer_schema_length=10000, ignore_errors=True)
    schema = lf.collect_schema()
    row_count = lf.select(pl.len()).collect(streaming=True).item()

    # Null profile can be expensive but files are manageable; do it lazily.
    null_exprs = [
        pl.col(c).null_count().alias(c)
        for c in schema.names()
    ]
    nulls = lf.select(null_exprs).collect(streaming=True).row(0, named=True)

    return {
        "file": path.name,
        "path": str(path),
        "rows": int(row_count),
        "columns": len(schema),
        "schema": {k: str(v) for k, v in schema.items()},
        "null_counts": {k: int(v) for k, v in nulls.items()},
    }

profiles = []
for i, path in enumerate(csv_files, 1):
    print(f"[{i}/{len(csv_files)}] Profiling {path.name} ...")
    profiles.append(basic_profile(path))

(REPORTS / "data_profile.json").write_text(
    json.dumps(profiles, indent=2), encoding="utf-8"
)

print("\n=== DATASET SUMMARY ===")
for p in profiles:
    print(f"{p['file']:<32} rows={p['rows']:,}  cols={p['columns']}")

# Targeted competition audit
def find(name: str) -> Path | None:
    for p in csv_files:
        if p.name == name:
            return p
    return None

tracking = find("combine_tracking.csv")
players = find("players.csv")
results = find("combine_results.csv")
career = find("player_career_successes.csv") or find("player_career_success.csv")
player_play = find("player_play.csv")

lines = []

if tracking:
    t = pl.scan_csv(tracking, infer_schema_length=10000)
    cols = set(t.collect_schema().names())
    if "drill_type" in cols:
        out = (
            t.group_by("drill_type")
             .agg([
                 pl.len().alias("frames"),
                 pl.col("event_id").n_unique().alias("attempts") if "event_id" in cols else pl.len().alias("attempts"),
                 pl.col("nfl_id").n_unique().alias("players") if "nfl_id" in cols else pl.len().alias("players"),
             ])
             .sort("attempts", descending=True)
             .collect(streaming=True)
        )
        out.write_csv(REPORTS / "combine_drill_type_summary.csv")
        lines.append("\n=== COMBINE DRILL TYPES ===\n" + str(out))

    if "drill_name" in cols:
        out = (
            t.group_by("drill_name")
             .agg([
                 pl.len().alias("frames"),
                 pl.col("event_id").n_unique().alias("attempts") if "event_id" in cols else pl.len().alias("attempts"),
                 pl.col("nfl_id").n_unique().alias("players") if "nfl_id" in cols else pl.len().alias("players"),
             ])
             .sort("attempts", descending=True)
             .collect(streaming=True)
        )
        out.write_csv(REPORTS / "combine_drill_name_summary.csv")
        lines.append("\n=== TOP COMBINE DRILLS ===\n" + str(out.head(40)))

if players:
    p = pl.scan_csv(players, infer_schema_length=10000)
    cols = set(p.collect_schema().names())
    if "nfl_position" in cols:
        out = (
            p.group_by("nfl_position")
             .agg(pl.len().alias("players"))
             .sort("players", descending=True)
             .collect()
        )
        out.write_csv(REPORTS / "position_counts.csv")
        lines.append("\n=== POSITION COUNTS ===\n" + str(out))

if results:
    r = pl.scan_csv(results, infer_schema_length=10000)
    cols = r.collect_schema().names()
    numeric_candidates = [c for c in cols if c not in {"nfl_id", "draft_year", "combine_position"}]
    if numeric_candidates:
        # compact missingness table
        miss = r.select([
            pl.col(c).null_count().alias(c) for c in numeric_candidates
        ]).collect(streaming=True)
        miss.write_csv(REPORTS / "combine_results_null_counts.csv")

if career:
    c = pl.scan_csv(career, infer_schema_length=10000)
    out = c.select(pl.all()).limit(5).collect()
    lines.append("\n=== CAREER SUCCESS SAMPLE ===\n" + str(out))

if player_play:
    pp = pl.scan_csv(player_play, infer_schema_length=10000)
    lines.append("\n=== PLAYER_PLAY COLUMNS ===\n" + "\n".join(pp.collect_schema().names()))

text = "\n".join(lines)
(REPORTS / "audit_summary.txt").write_text(text, encoding="utf-8")
print(text)

print("\nSaved:")
print(" - reports/data_profile.json")
print(" - reports/audit_summary.txt")
print(" - reports/combine_drill_type_summary.csv (if available)")
print(" - reports/combine_drill_name_summary.csv (if available)")
print(" - reports/position_counts.csv (if available)")
