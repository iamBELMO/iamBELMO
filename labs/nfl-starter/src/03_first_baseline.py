"""
03_first_baseline.py

Purpose:
- Build a leakage-aware, interpretable baseline at PLAYER level.
- This is NOT the final competition idea.
- It tells us whether sensor-derived Combine features add signal beyond traditional Combine metrics.

We intentionally begin simple:
1) Aggregate combine_tracking per nfl_id into movement summaries.
2) Merge combine_results + players + career outcomes.
3) Compare Traditional-only vs Traditional+Tracking using cross-validation.
"""

from pathlib import Path
import polars as pl
import pandas as pd
import numpy as np

from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import GroupKFold, cross_val_predict

ROOT = Path(__file__).resolve().parents[1]
PQ = ROOT / "data" / "parquet"
REPORTS = ROOT / "reports"

def req(name: str) -> Path:
    p = PQ / name
    if not p.exists():
        raise SystemExit(f"Missing {p}. Run 02_to_parquet.py first.")
    return p

players = pl.read_parquet(req("players.parquet"))
results = pl.read_parquet(req("combine_results.parquet"))
tracking = pl.scan_parquet(req("combine_tracking.parquet"))

career_name = "player_career_successes.parquet"
if not (PQ / career_name).exists():
    career_name = "player_career_success.parquet"
career = pl.read_parquet(req(career_name))

# Sensor features per player. We avoid drill-specific assumptions in this first pass.
schema = tracking.collect_schema().names()
aggs = []
for c in ["s", "a", "dis"]:
    if c in schema:
        aggs += [
            pl.col(c).mean().alias(f"{c}_mean"),
            pl.col(c).std().alias(f"{c}_std"),
            pl.col(c).max().alias(f"{c}_max"),
            pl.col(c).quantile(0.90).alias(f"{c}_p90"),
        ]
if "event_id" in schema:
    aggs.append(pl.col("event_id").n_unique().alias("combine_attempts"))
if "drill_name" in schema:
    aggs.append(pl.col("drill_name").n_unique().alias("n_drills"))
if "drill_type" in schema:
    aggs.append(pl.col("drill_type").n_unique().alias("n_drill_types"))

track_player = (
    tracking
    .filter(pl.col("nfl_id").is_not_null())
    .group_by("nfl_id")
    .agg(aggs)
    .collect(streaming=True)
)

df = (
    players
    .join(results, on="nfl_id", how="left", suffix="_combine")
    .join(track_player, on="nfl_id", how="left")
    .join(career, on="nfl_id", how="left", suffix="_career")
)

# Create an exposure-normalized outcome.
# Career data spans unequal time for 2023/24/25 cohorts, so raw career totals are biased.
candidates = []
for c in ["career_offensive_snaps", "career_defensive_snaps", "career_special_teams_snaps"]:
    if c in df.columns:
        candidates.append(c)

if not candidates:
    raise SystemExit("Could not find career snap columns.")

df = df.with_columns(
    sum([pl.col(c).fill_null(0) for c in candidates]).alias("career_total_snaps")
)

if "career_games_active" in df.columns:
    df = df.with_columns(
        (pl.col("career_total_snaps") / pl.col("career_games_active").clip(lower_bound=1))
        .alias("snaps_per_active_game")
    )
    target = "snaps_per_active_game"
else:
    target = "career_total_snaps"

pdf = df.to_pandas()

# Keep a compact baseline feature set.
traditional = [
    c for c in [
        "combine_height", "combine_weight", "hand_size", "arm_length", "wing_span",
        "ten_yd_split", "forty", "vertical", "broad_jump", "three_cone",
        "short_shuttle", "bench_reps", "ngs_athleticism_score",
        "ngs_college_production_score", "ngs_final_score",
        "combine_position"
    ] if c in pdf.columns
]
tracking_cols = [c for c in pdf.columns if c.startswith(("s_", "a_", "dis_"))] + [
    c for c in ["combine_attempts", "n_drills", "n_drill_types"] if c in pdf.columns
]

needed = ["nfl_id", "draft_year", target] + traditional + tracking_cols
pdf = pdf[needed].copy()
pdf = pdf[pdf[target].notna()].copy()

def run_model(cols, label):
    X = pdf[cols].copy()
    y = pdf[target].astype(float).values
    groups = pdf["draft_year"].values

    cat = [c for c in cols if X[c].dtype == "object"]
    num = [c for c in cols if c not in cat]

    pre = ColumnTransformer([
        ("num", Pipeline([
            ("impute", SimpleImputer(strategy="median")),
            ("scale", StandardScaler()),
        ]), num),
        ("cat", Pipeline([
            ("impute", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore")),
        ]), cat),
    ])

    model = RandomForestRegressor(
        n_estimators=500,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1
    )
    pipe = Pipeline([("pre", pre), ("model", model)])

    # Draft-year grouped CV is deliberately conservative.
    cv = GroupKFold(n_splits=len(np.unique(groups)))
    pred = cross_val_predict(pipe, X, y, cv=cv, groups=groups, n_jobs=1)

    mae = mean_absolute_error(y, pred)
    r2 = r2_score(y, pred)
    print(f"{label:28s} MAE={mae:.3f}  R2={r2:.3f}")
    return {"model": label, "MAE": mae, "R2": r2, "n": len(y)}

rows = []
rows.append(run_model(traditional, "Traditional Combine"))
rows.append(run_model(traditional + tracking_cols, "Traditional + Tracking"))

pd.DataFrame(rows).to_csv(REPORTS / "baseline_model_comparison.csv", index=False)
print("\nSaved reports/baseline_model_comparison.csv")
