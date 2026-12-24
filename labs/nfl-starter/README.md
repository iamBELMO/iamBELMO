[All projects](../) · Data preparation and baseline only. Supply the competition dataset separately. Run `bash bootstrap.sh` from this directory. The script creates its environment here and registers a local Jupyter kernel.

# NFL Big Data Bowl 2027 — Starter

This starter is designed for Linux + VS Code and assumes the competition ZIP is:

`~/Downloads/nfl-big-data-bowl-2027.zip`

## Goal of Phase 1

Before choosing the final competition story, we will answer four questions:

1. Which positions have enough prospects for reliable analysis?
2. Which Combine drills have enough repeated attempts and tracking coverage?
3. Which in-game outcome variables are dense enough to model?
4. Does 10 Hz Combine tracking add predictive/explanatory signal beyond traditional Combine results?

## Setup

Copy this starter folder to:

`~/Projects/nfl-bdb-2027`

Then:

```bash
cd ~/Projects/nfl-bdb-2027
chmod +x bootstrap.sh
./bootstrap.sh
```

Open VS Code:

```bash
code .
```

Activate environment:

```bash
source .venv/bin/activate
```

Run Phase 1:

```bash
python src/01_audit.py
python src/02_to_parquet.py
python src/03_first_baseline.py
```

The important outputs will be in `reports/`.

## What to send back to ChatGPT

Paste the terminal output of `01_audit.py` and `03_first_baseline.py`, or send these small files:

- `reports/audit_summary.txt`
- `reports/combine_drill_name_summary.csv`
- `reports/position_counts.csv`
- `reports/baseline_model_comparison.csv`

Do **not** upload or publicly share the competition CSVs themselves outside the competition's allowed context.
