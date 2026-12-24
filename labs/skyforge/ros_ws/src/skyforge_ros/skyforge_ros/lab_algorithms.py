"""Auditable, standard-library algorithms on synthetic laboratory data.

These algorithms do not generate aircraft commands or operational flight plans.
"""
from __future__ import annotations
import heapq
import math
import random
import statistics
from collections import deque


def cluster_points(points, eps=7.0, min_samples=3):
    """DBSCAN, Euclidean 2D, self included in min_samples; noise label -1."""
    if eps <= 0 or min_samples < 1:
        raise ValueError("Invalid DBSCAN settings")
    labels = [None] * len(points)
    def neighbors(i):
        return [j for j, p in enumerate(points)
                if math.dist(points[i], p) <= eps]
    group = 0
    for i in range(len(points)):
        if labels[i] is not None:
            continue
        near = neighbors(i)
        if len(near) < min_samples:
            labels[i] = -1
            continue
        labels[i] = group
        queue = deque(near)
        queued = set(near)
        while queue:
            j = queue.popleft()
            if labels[j] == -1:
                labels[j] = group
            if labels[j] is not None:
                continue
            labels[j] = group
            js = neighbors(j)
            if len(js) >= min_samples:
                for k in js:
                    if k not in queued:
                        queue.append(k)
                        queued.add(k)
        group += 1
    return labels


def robust_outliers(values, threshold=3.5):
    """Modified Z score using median absolute deviation, NOT Isolation Forest."""
    if not values:
        return []
    mid = statistics.median(values)
    mad = statistics.median(abs(x - mid) for x in values)
    if mad < 1e-12:
        return [i for i, x in enumerate(values) if abs(x-mid) > 1e-9]
    return [i for i, x in enumerate(values)
            if abs(0.67448975 * (x-mid) / mad) > threshold]


def bayes_probability(prior, positives, negatives, sensitivity=.85, specificity=.9):
    """Binary observation model; assumes conditionally independent observations."""
    for p in (prior, sensitivity, specificity):
        if not 0 < p < 1:
            raise ValueError("Probabilities must be strictly between 0 and 1")
    if positives < 0 or negatives < 0:
        raise ValueError("Counts must be nonnegative")
    log_odds = math.log(prior/(1-prior))
    log_odds += positives * math.log(sensitivity/(1-specificity))
    log_odds += negatives * math.log((1-sensitivity)/specificity)
    return 1/(1+math.exp(-max(-700, min(700, log_odds))))


def linear_fit(xs, ys):
    if len(xs) != len(ys) or len(xs) < 2:
        raise ValueError("Need paired samples")
    mx, my = statistics.mean(xs), statistics.mean(ys)
    den = sum((x-mx)**2 for x in xs)
    if den == 0:
        raise ValueError("Constant input")
    slope = sum((x-mx)*(y-my) for x, y in zip(xs, ys)) / den
    intercept = my-slope*mx
    rmse = math.sqrt(statistics.mean((y-(slope*x+intercept))**2
                                     for x, y in zip(xs, ys)))
    return dict(slope=slope, intercept=intercept, rmse=rmse)


def pareto_indices(rows):
    """Indices of nondominated rows; ALL objectives are minimized."""
    return [i for i, a in enumerate(rows) if not any(
        all(bk <= ak for bk, ak in zip(b, a)) and
        any(bk < ak for bk, ak in zip(b, a))
        for j, b in enumerate(rows) if j != i)]


def make_jobs(seed, count=90):
    """Requests at a synthetic relief depot; no routes or aircraft dynamics."""
    rng = random.Random(seed)
    jobs = []
    for i in range(count):
        arrival = round(rng.uniform(0, 90), 3)
        duration = round(rng.uniform(4, 16), 3)
        priority = rng.choice([1, 1, 2, 2, 3])  # 1 = most urgent
        jobs.append(dict(id=i, arrival=arrival, duration=duration,
                         priority=priority, deadline=arrival+24))
    return sorted(jobs, key=lambda x: (x['arrival'], x['id']))


def schedule(jobs, policy='priority', bays=3):
    """Non-preemptive, discrete-event depot service queue benchmark.

    Same jobs and service bays in both policies. Priority only changes queued
    requests; work already being serviced is never interrupted.
    """
    if policy not in ('fifo', 'priority') or bays < 1:
        raise ValueError("Unknown policy or invalid bay count")
    if not jobs:
        return dict(policy=policy, count=0, mean_wait=0., urgent_wait=0.,
                    deadline_rate=0., makespan=0., records=[])
    arrivals = sorted(jobs, key=lambda x: (x['arrival'], x['id']))
    waiting, active, records = [], [], []
    idx, now = 0, arrivals[0]['arrival']
    while idx < len(arrivals) or waiting or active:
        while active and active[0] <= now + 1e-9:
            heapq.heappop(active)
        while idx < len(arrivals) and arrivals[idx]['arrival'] <= now + 1e-9:
            j = arrivals[idx]
            key = j['priority'] if policy == 'priority' else 0
            heapq.heappush(waiting, (key, j['arrival'], j['id'], j))
            idx += 1
        while waiting and len(active) < bays:
            j = heapq.heappop(waiting)[3]
            finish = now+j['duration']
            heapq.heappush(active, finish)
            records.append(dict(**j, start=now, finish=finish,
                                wait=now-j['arrival']))
        times = []
        if idx < len(arrivals):
            times.append(arrivals[idx]['arrival'])
        if active:
            times.append(active[0])
        if not times:
            break
        now = min(times)
    urgent = [r['wait'] for r in records if r['priority'] == 1]
    return dict(policy=policy, count=len(records),
                mean_wait=statistics.mean(r['wait'] for r in records),
                urgent_wait=statistics.mean(urgent) if urgent else 0.,
                deadline_rate=statistics.mean(r['finish'] <= r['deadline']
                                              for r in records),
                makespan=max(r['finish'] for r in records), records=records)


def benchmark_trial(seed):
    jobs = make_jobs(seed)
    result = {}
    for policy in ('fifo', 'priority'):
        raw = schedule(jobs, policy)
        result[policy] = {k: v for k, v in raw.items() if k != 'records'}
    return result


def summarize_trials(trials):
    def stats(key, policy):
        xs = [x[policy][key] for x in trials]
        mean = statistics.mean(xs)
        se = statistics.stdev(xs)/math.sqrt(len(xs)) if len(xs) > 1 else 0.
        return dict(mean=mean, ci95=[mean-1.96*se, mean+1.96*se])
    return {p: {k: stats(k, p) for k in
                 ('mean_wait', 'urgent_wait', 'deadline_rate', 'makespan')}
            for p in ('fifo', 'priority')}


def laboratory(seed=42, trials=25):
    if not 1 <= trials <= 200:
        raise ValueError("trials must be in 1..200")
    rng = random.Random(seed)
    centers = [(-35, -20), (0, 24), (35, -10)]
    points = [(rng.gauss(x, 2.4), rng.gauss(y, 2.4))
              for x, y in centers for _ in range(12)] + [(80, 80), (-80, 70)]
    labels = cluster_points(points)
    readings = [rng.gauss(22, .45) for _ in range(40)]
    readings[13] = 30.
    readings[31] = 8.
    xs = [float(i) for i in range(40)]
    ys = [2.2 + .14*x+rng.gauss(0, .12) for x in xs]
    trial_rows = [benchmark_trial(seed+i) for i in range(trials)]
    alternatives = [(12, 8), (14, 7), (11, 11), (15, 12), (13, 10)]
    sensitivity = {str(b): schedule(make_jobs(seed), 'priority', b)['urgent_wait']
                   for b in (2, 3, 4, 5)}
    return dict(seed=seed, trials=trials,
                data_source='SYNTHETIC laboratory data; depot queue, not flight performance',
                dbscan=dict(points=points, labels=labels,
                            clusters=len(set(labels)-{-1}), noise=labels.count(-1)),
                anomaly=dict(method='median absolute deviation', readings=readings,
                             indices=robust_outliers(readings)),
                bayes=dict(probability=bayes_probability(.2, 3, 1), prior=.2,
                           positive=3, negative=1, sensitivity=.85, specificity=.9,
                           assumption='conditionally independent observations'),
                regression=linear_fit(xs, ys),
                pareto=dict(alternatives=alternatives, indices=pareto_indices(alternatives),
                            objectives=['service time', 'synthetic cost']),
                sensitivity=sensitivity, monte_carlo=summarize_trials(trial_rows),
                first_trial=trial_rows[0])
