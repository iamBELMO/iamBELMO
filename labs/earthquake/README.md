# Earthquake optimizer

[All experiments](../) · Python · NumPy · C++

Explore a synthetic building model and verify a candidate design against three waveforms.

For simulation exercises only. Real structures require engineering validation.

## Run from this folder

```bash
python3 -m pip install numpy
python3 optimize.py verify BELMO_GPT6.json
```

---

# BELMO LABS | GPT-6

Run from the extracted directory. Python 3.10+ and NumPy suffice to check the submitted JSON.

    python optimize.py verify BELMO_GPT6.json

The independent check assembles K and C in floor coordinates and runs average-acceleration Newmark with 3,001 samples including both endpoints. Units are MN, m, s and 10^6 kg. Each column is one record normalized to 1 g. The capacity of each story is the smaller of 0.0875 m and strength/stiffness, divided by its peak absolute interstory displacement. The minimum capacity over stories and waves is the score. Verification prints the peak drift ratio for each wave at that common score.

## Repeat the search

Linux x86-64 with AVX2, g++, Python and NumPy. Uses eight worker processes. Run in a fresh directory. The last command writes BELMO_GPT6.json so keep your original submission separate.

    python initial.py
    python optimize.py candidate3.json
    python polish.py refined4.json

The first stage starts from two C modules per story. Seeds 0–7 explore cost-preserving mutations by simulated annealing. Candidate 3 had the highest first-stage score in this run. Stage two uses an increasing p-norm of story utilizations to reduce near-critical demands together and saves improvements by exact worst-case score. Seed 4 led this stage. Stage three enumerates every legal replacement of two stories at their combined cost, taking the best improvement and repeating until no pair improves the score. Floating-point differences can change stochastic trajectories. Each run compiles kernel.cpp in the first two stages. The C++ routine uses interstory coordinates, tridiagonal elimination and three concurrent records. The kernel uses the same integration parameters as the dense check.

This is a virtual benchmark. No global optimality or real-world structural certification is implied.
