import math
from controller_api import Action, C, Observation


class Controller:
    ready = False
    last_rally = -1
    last_time = -1.0
    # Table constants derived from C in act()
    half_l = C.length * 0.5
    half_w = C.width * 0.5
    half_g = C.goal * 0.5
    puck_r = C.puck
    pad_r = C.paddle
    hit_r = C.puck + C.paddle
    max_v = C.speed
    max_a = C.accel
    max_puck = C.puck_speed
    wall_e = C.wall
    pad_e = C.restitution
    dt = 1.0 / C.hz
    sub_h = (1.0 / C.hz) / C.substeps
    drag_step = math.exp(-C.drag * ((1.0 / C.hz) / C.substeps))
    brake_a = C.accel / math.sqrt(2.0)

    def setup(self, obs):
        c = obs.constants
        self.half_l = c.length * 0.5
        self.half_w = c.width * 0.5
        self.half_g = c.goal * 0.5
        self.puck_r = c.puck
        self.pad_r = c.paddle
        self.hit_r = c.puck + c.paddle
        self.max_v = c.speed
        self.max_a = c.accel
        self.max_puck = c.puck_speed
        self.wall_e = c.wall
        self.pad_e = c.restitution
        self.dt = 1.0 / c.hz
        self.sub_h = self.dt / c.substeps
        self.drag_step = math.exp(-c.drag * self.sub_h)
        self.brake_a = c.accel / math.sqrt(2.0)
        self.bounds = obs.bounds
        self.hz = c.hz
        self.substeps = c.substeps
        self.horizon_ticks = int(round(c.horizon * c.hz))
        self.control_step = c.hz // c.control_hz
        self.ready = True

    def cap_vec(self, x, y, limit):
        n = math.hypot(x, y)
        if n > limit and n > 0.0:
            s = limit / n
            return x * s, y * s
        return x, y

    def safe_speed(self, dist):
        a = self.brake_a
        dt = self.dt
        if dist <= 0.0:
            return 0.0
        return math.sqrt((a * dt) * (a * dt) + 2.0 * a * dist) - a * dt

    def clamp_axis(self, p, speed, lo, hi):
        s_lo = self.safe_speed(p - lo)
        s_hi = self.safe_speed(hi - p)
        if speed < -s_lo:
            return -s_lo
        if speed > s_hi:
            return s_hi
        return speed

    def drive_step(self, px, py, pu, pv, cx, cy, bounds):
        dt = self.dt
        dx, dy = self.cap_vec(cx - px * 0.0 - pu, cy - pv, self.max_a * dt)
        u, v = self.cap_vec(pu + dx, pv + dy, self.max_v)
        lo_x, hi_x, lo_y, hi_y = bounds
        u = self.clamp_axis(px, u, lo_x, hi_x)
        v = self.clamp_axis(py, v, lo_y, hi_y)
        if math.hypot(u - pu, v - pv) > self.max_a * dt + 1e-12:
            bu = self.clamp_axis(px, pu, lo_x, hi_x)
            bv = self.clamp_axis(py, pv, lo_y, hi_y)
            lo = 0.0
            hi = 1.0
            lim = self.max_a * dt
            for _ in range(20):
                t = 0.5 * (lo + hi)
                if math.hypot(bu + t * (u - bu) - pu, bv + t * (v - bv) - pv) <= lim:
                    lo = t
                else:
                    hi = t
            u = bu + lo * (u - bu)
            v = bv + lo * (v - bv)
        return u, v

    def surface(self, x, y, u, v):
        L = self.half_l
        W = self.half_w
        R = self.puck_r
        G = self.half_g
        e = self.wall_e
        if abs(y) >= W - R:
            y = W - R if y >= 0.0 else -(W - R)
            if y * v > 0.0:
                v = -v * e
        if abs(x) >= L - R:
            if abs(y) >= G:
                x = L - R if x >= 0.0 else -(L - R)
                if x * u > 0.0:
                    u = -u * e
            else:
                lx = L if x >= 0.0 else -L
                ly = G if y >= 0.0 else -G
                dx = 0.0 if abs(x) > L else x - lx
                dy = y - ly
                d = math.hypot(dx, dy)
                if d < R and d > 0.0:
                    nx = dx / d
                    ny = dy / d
                    x = x + nx * (R - d)
                    y = y + ny * (R - d)
                    dot = u * nx + v * ny
                    if dot < 0.0:
                        k = (1.0 + e) * dot
                        u = u - k * nx
                        v = v - k * ny
        return x, y, u, v

    def predict_puck(self, obs, own_cmd):
        """Predict puck center exactly 60 ticks (0.25s) ahead using the normative integrator."""
        x, y = obs.puck.pos
        u, v = obs.puck.vel
        ox, oy = obs.own.pos
        ou, ov = obs.own.vel
        ex, ey = obs.opponent.pos
        eu, ev = obs.opponent.vel

        # Estimate opponent's near-term command from current velocity and history
        ecx, ecy = self.estimate_opp_cmd(obs)

        L = self.half_l
        hr = self.hit_r
        pe = self.pad_e
        h = self.sub_h
        drag = self.drag_step
        sub = self.substeps
        step = self.control_step
        max_puck = self.max_puck

        own_b = obs.bounds
        opp_b = (-own_b[1], -own_b[0], own_b[2], own_b[3])

        ocx, ocy = own_cmd
        for tick in range(self.horizon_ticks):
            ou, ov = self.drive_step(ox, oy, ou, ov, ocx, ocy, own_b)
            eu, ev = self.drive_step(ex, ey, eu, ev, ecx, ecy, opp_b)
            # If the puck is far from our planned command after the first control window,
            # assume steady defense toward the puck line for opponent continuation
            if tick > step and tick % step == 0:
                if abs(ex - x) > 0.02:
                    ecx, ecy = self.cap_vec(eu * 0.85, (y - ey) * 4.0, self.max_v)
            bx, by = ox, oy
            bex, bey = ex, ey
            for k in range(1, sub + 1):
                kh = k * h
                px = bx + kh * ou
                py = by + kh * ov
                qx = bex + kh * eu
                qy = bey + kh * ev
                u = u * drag
                v = v * drag
                x, y, u, v = self.surface(x + h * u, y + h * v, u, v)
                if abs(x) >= L:
                    return (max(-L, min(L, x)), y)

                # Own paddle contact
                dx = x - px
                dy = y - py
                if abs(dx) < hr and abs(dy) < hr:
                    d = math.hypot(dx, dy)
                    if d < hr and d > 0.0:
                        nx = dx / d
                        ny = dy / d
                        dot = (u - ou) * nx + (v - ov) * ny
                        if dot < 0.0:
                            s = (1.0 + pe) * dot
                            u, v = self.cap_vec(u - s * nx, v - s * ny, max_puck)
                        x = px + nx * hr
                        y = py + ny * hr
                        x, y, u, v = self.surface(x, y, u, v)

                # Opponent paddle contact
                dx = x - qx
                dy = y - qy
                if abs(dx) < hr and abs(dy) < hr:
                    d = math.hypot(dx, dy)
                    if d < hr and d > 0.0:
                        nx = dx / d
                        ny = dy / d
                        dot = (u - eu) * nx + (v - ev) * ny
                        if dot < 0.0:
                            s = (1.0 + pe) * dot
                            u, v = self.cap_vec(u - s * nx, v - s * ny, max_puck)
                        x = qx + nx * hr
                        y = qy + ny * hr
                        x, y, u, v = self.surface(x, y, u, v)

                if abs(x) >= L:
                    return (max(-L, min(L, x)), y)

            ox = bx + sub * h * ou
            oy = by + sub * h * ov
            ex = bex + sub * h * eu
            ey = bey + sub * h * ev
        return (x, y)

    def estimate_opp_cmd(self, obs):
        eu, ev = obs.opponent.vel
        if len(obs.history) >= 1:
            prev = obs.history[-1].opponent.vel
            ax = (eu - prev[0]) / (self.dt * self.control_step)
            ay = (ev - prev[1]) / (self.dt * self.control_step)
            # Damped continuation of observed acceleration
            tx = eu + ax * 0.02
            ty = ev + ay * 0.02
            return self.cap_vec(tx, ty, self.max_v)
        return self.cap_vec(eu, ev, self.max_v)

    def rollout_free(self, x, y, u, v, ticks):
        """Simulate free puck motion (walls/lips/drag, no paddles)."""
        pts = []
        L = self.half_l
        h = self.sub_h
        drag = self.drag_step
        sub = self.substeps
        for t in range(1, ticks + 1):
            for _ in range(sub):
                u = u * drag
                v = v * drag
                x, y, u, v = self.surface(x + h * u, y + h * v, u, v)
                if abs(x) >= L:
                    pts.append((t * self.dt, x, y, u, v))
                    return pts
            pts.append((t * self.dt, x, y, u, v))
        return pts

    def predict_goal_y(self, x, y, u, v, target_x):
        """Return (time, y) when puck first crosses target_x moving left, or None."""
        if u >= -0.05:
            return None
        L = self.half_l
        h = self.sub_h
        drag = self.drag_step
        sub = self.substeps
        for t in range(1, 360):
            for _ in range(sub):
                ox = x
                u = u * drag
                v = v * drag
                x, y, u, v = self.surface(x + h * u, y + h * v, u, v)
                if ox >= target_x and x < target_x:
                    return t * self.dt, y
                if abs(x) >= L:
                    return t * self.dt, y
        return None

    def choose_shot_target(self, obs, px, py):
        """Pick the highest-value open lane to the opponent goal (direct or 1-wall bank)."""
        L = self.half_l
        W = self.half_w
        R = self.puck_r
        ex, ey = obs.opponent.pos
        eu, ev = obs.opponent.vel
        # Predict opponent's lateral block position slightly ahead
        opp_y = max(-0.50, min(0.50, ey + ev * 0.16))
        # Candidate virtual goal centers: direct, top bank, bottom bank
        eff_w = W - R
        candidates = [
            (L, 0.115),
            (L, -0.115),
            (L, 0.065),
            (L, -0.065),
            (L, 0.0),
            (L, 2.0 * eff_w - 0.085),
            (L, 2.0 * eff_w + 0.085),
            (L, -2.0 * eff_w + 0.085),
            (L, -2.0 * eff_w - 0.085),
        ]
        best_tx = L
        best_ty = 0.11 if opp_y < 0.0 else -0.11
        best_score = -1e9

        for tx, ty in candidates:
            dx = tx - px
            dy = ty - py
            dist = math.hypot(dx, dy)
            if dist < 1e-6:
                continue
            # Estimate puck y when passing opponent's x
            if ex > px and dx > 1e-6:
                frac = (ex - px) / dx
                pass_y = py + frac * dy
                # Reflect virtual y once for bank shots
                if pass_y > eff_w:
                    pass_y = 2.0 * eff_w - pass_y
                elif pass_y < -eff_w:
                    pass_y = -2.0 * eff_w - pass_y
                clearance = abs(pass_y - opp_y)
            else:
                clearance = 0.50

            # Slight preference for direct corners when clearance is strong
            bank_penalty = 0.0 if abs(ty) <= 0.14 else 0.055
            # Slight penalty for steep angles from our own corners
            angle_penalty = abs(dy / dx) * 0.04
            score = clearance - bank_penalty - angle_penalty
            if score > best_score:
                best_score = score
                best_tx = tx
                best_ty = ty
        return best_tx, best_ty

    def goto_vel(self, obs, tx, ty, gain=14.0):
        """Convert desired position into a braking-safe velocity command."""
        lo_x, hi_x, lo_y, hi_y = obs.bounds
        tx = max(lo_x, min(hi_x, tx))
        ty = max(lo_y, min(hi_y, ty))
        ox, oy = obs.own.pos
        dx = tx - ox
        dy = ty - oy
        vx = dx * gain
        vy = dy * gain
        # Clamp per axis to safe stopping speed so we don't overshoot walls
        vx = self.clamp_axis(ox, vx, lo_x, hi_x)
        vy = self.clamp_axis(oy, vy, lo_y, hi_y)
        return self.cap_vec(vx, vy, self.max_v)

    def strike_vel(self, obs, px, py, pu, pv, aim_x, aim_y):
        """Compute high-speed velocity to drive puck toward (aim_x, aim_y)."""
        dx = aim_x - px
        dy = aim_y - py
        n = math.hypot(dx, dy)
        if n < 1e-6:
            nx, ny = 1.0, 0.0
        else:
            nx, ny = dx / n, dy / n
        # Ideal contact point behind the puck along the shot line
        ox, oy = obs.own.pos
        cx = px - nx * (self.hit_r * 0.90)
        cy = py - ny * (self.hit_r * 0.90)
        # If we're already behind the puck and close, punch straight through the shot vector
        dist_puck = math.hypot(px - ox, py - oy)
        behind = (ox - px) * nx + (oy - py) * ny
        if dist_puck < 0.24 and behind < -0.015:
            return self.cap_vec(nx * self.max_v + pu * 0.20, ny * self.max_v + pv * 0.20, self.max_v)
        # Otherwise sprint behind the puck, avoiding accidental own-goal knock-ins
        if ox > px + 0.01 and abs(py) < self.half_g + 0.16:
            # Retreat around the puck vertically instead of pushing it toward our goal
            side = 1.0 if (oy >= py and oy < 0.42) or oy <= -0.42 else -1.0
            return self.goto_vel(obs, max(obs.bounds[0] + 0.06, px - 0.16), py + side * 0.14, gain=18.0)
        return self.goto_vel(obs, cx, cy, gain=20.0)

    def choose_command(self, obs):
        px, py = obs.puck.pos
        pu, pv = obs.puck.vel
        ox, oy = obs.own.pos
        lo_x, hi_x, lo_y, hi_y = obs.bounds

        # 1. Immediate threat check: puck coming toward our end fast
        if pu < -0.35 and px < 0.55:
            cross = self.predict_goal_y(px, py, pu, pv, -0.94)
            # If puck is already past our paddle or heading directly at goal
            if cross is not None:
                t_cross, y_cross = cross
                if abs(y_cross) <= self.half_g + 0.10 or (px < -0.45 and t_cross < 0.35):
                    # If we can counter-attack cleanly in our half, take the shot
                    if px > lo_x + 0.14 and ox < px - 0.03 and t_cross > 0.08:
                        aim_x, aim_y = self.choose_shot_target(obs, px, py)
                        if abs(py) <= 0.46:
                            return self.strike_vel(obs, px, py, pu, pv, aim_x, aim_y)
                    # Pure goal-line intercept at x = -0.96
                    def_y = max(-(self.half_g + 0.02), min(self.half_g + 0.02, y_cross))
                    return self.goto_vel(obs, -0.96, def_y, gain=22.0)

        # 2. Puck is on our side: attack decisively with direct or 1-wall bank shots
        if px < -0.02:
            # Avoid trapping puck against our own end rail in the corners
            if px < -1.03 and abs(py) > self.half_g + 0.05:
                sign_y = 1.0 if py >= 0.0 else -1.0
                return self.goto_vel(obs, -0.96, max(-0.24, min(0.24, sign_y * 0.20)), gain=16.0)
            # Check short-horizon free rollout to pick clean interception point
            pts = self.rollout_free(px, py, pu, pv, 48)
            best_pt = (px, py, pu, pv)
            for dt_s, rx, ry, ru, rv in pts:
                if rx <= hi_x - 0.02 and rx >= lo_x + 0.08:
                    reach = math.hypot(rx - ox, ry - oy) / self.max_v
                    if reach <= dt_s + 0.05:
                        best_pt = (rx, ry, ru, rv)
                        break
            tx, ty, tu, tv = best_pt
            aim_x, aim_y = self.choose_shot_target(obs, tx, ty)
            return self.strike_vel(obs, tx, ty, tu, tv, aim_x, aim_y)

        # 3. Puck is on opponent's side: hold a predictive defensive arc facing the puck
        # Guard the bisector line between the puck and our goal center (-1.20, 0)
        goal_x = -self.half_l
        dx = px - goal_x
        dy = py
        guard_x = -0.88 if pu >= 0.0 else -0.95
        if dx > 0.1:
            t = (guard_x - goal_x) / dx
            guard_y = dy * t
        else:
            guard_y = py * 0.45
        guard_y = max(-(self.half_g + 0.04), min(self.half_g + 0.04, guard_y))
        return self.goto_vel(obs, guard_x, guard_y, gain=15.0)

    def act(self, obs: Observation) -> Action:
        if not self.ready:
            self.setup(obs)
        cmd = self.choose_command(obs)
        pred = self.predict_puck(obs, cmd) if obs.predict else None
        return Action(cmd, pred)

