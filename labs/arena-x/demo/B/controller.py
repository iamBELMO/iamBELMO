# Neutral engineering jig only
def neutral(o):
    targets = o["targets"]
    s = o["side"]
    if o["edge"] < 0.34 and abs(o["outward"]) < 1.1:
        return [-0.83] * len(s)
    if not targets:
        return [0.31 + 0.22 * k for k in s]
    x, y = min(targets, key=lambda p: math.hypot(*p))
    a = math.atan2(y, x)
    return [max(-1, min(1, 0.85 * max(0, math.cos(a)) - k * 0.74 * a)) for k in s]

class Pilot:
    def __init__(self, delay):
        self.delay = delay
        self.back = -1
        self.idle = 0

    def __call__(self, o):
        if o["time"] < self.delay:
            return [0] * len(o["side"])
        if self.back > o["time"]:
            return [-0.95] * len(o["side"])
        if abs(o["velocity"][0]) < 0.19:
            self.idle += 1
        else:
            self.idle = 0
        if self.idle > 18 + self.delay * 30:
            self.idle = 0
            self.back = o["time"] + 0.72
        return neutral(o)

control=Pilot(0.13333333333333333)
