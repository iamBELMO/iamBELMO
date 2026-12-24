"""The normative BELMO 1.0 integrator. No RNG or controller calls."""
import math
from controller_api import Body, C, BOUNDS

L, W, R, G = C.length/2, C.width/2, C.puck, C.goal/2
DT = 1 / C.hz
H = DT / C.substeps
DRAG = math.exp(-C.drag*H)
ZERO = (0., 0.)

def rotate(v, side):
    return (-v[0], -v[1]) if side else tuple(v)

def local(body, side):
    return Body(rotate(body.pos, side), rotate(body.vel, side))

def cap(x, y, limit):
    n = math.hypot(x,y)
    return (x*limit/n, y*limit/n) if n > limit else (x,y)

def drive(b, command, side):
    # Euclidean slew, then project into a stopping envelope per axis.
    # Each axis can brake by a/sqrt(2), even during diagonal motion.
    (x,y),(u,v) = local(b,side)
    dx,dy = cap(command[0]-u,command[1]-v,C.accel*DT)
    u,v = cap(u+dx,v+dy,C.speed)
    a = C.accel/math.sqrt(2)
    def safe(d):
        return math.sqrt((a*DT)**2+2*a*max(0,d))-a*DT
    def axis(p, speed, lo, hi):
        return max(-safe(p-lo), min(speed, safe(hi-p)))
    u = axis(x,u,*BOUNDS[:2])
    v = axis(y,v,*BOUNDS[2:])
    pu,pv = rotate(b.vel,side)
    if math.hypot(u-pu,v-pv)>C.accel*DT+1e-12:
        # Braking one axis can consume part of the requested lateral budget.
        bu,bv = axis(x,pu,*BOUNDS[:2]),axis(y,pv,*BOUNDS[2:])
        lo,hi = 0.,1.
        for _ in range(40):
            t=(lo+hi)/2
            if math.hypot(bu+t*(u-bu)-pu,bv+t*(v-bv)-pv)<=C.accel*DT:
                lo=t
            else:
                hi=t
        u,v=bu+lo*(u-bu),bv+lo*(v-bv)
    return rotate((u,v),side)

def surface(x,y,u,v):
    """Resolve long rails, end rails and circular goal lips in that order."""
    hits = []
    if abs(y) >= W-R:
        y = math.copysign(W-R,y)
        if y*v>0:
            v *= -C.wall
            hits.append('rail')
    if abs(x) >= L-R:
        if abs(y)>=G:
            x = math.copysign(L-R,x)
            if x*u>0:
                u *= -C.wall
                hits.append('end')
        else:
            dx,dy = x-math.copysign(L,x), y-math.copysign(G,y)
            if abs(x)>L:
                dx = 0.
            d = math.hypot(dx,dy)
            if d<R:
                nx,ny = dx/d,dy/d
                x,y = x+nx*(R-d),y+ny*(R-d)
                dot = u*nx+v*ny
                if dot<0:
                    u,v = u-(1+C.wall)*dot*nx,v-(1+C.wall)*dot*ny
                    hits.append('post')
    return x,y,u,v,hits

def on_target(p):
    """Counterfactual first end encounter with both strikers removed."""
    (x,y),(u,v) = p
    # Even an infinite coasting interval cannot cover this distance.
    if abs(u)/C.drag < L-R-abs(x):
        return False
    for _ in range(24*C.hz*C.substeps):
        u,v = u*DRAG,v*DRAG
        x,y,u,v,hits = surface(x+H*u,y+H*v,u,v)
        if 'post' in hits or 'end' in hits:
            return False
        if abs(x)>=L:
            return True
    return False

class Table:
    def __init__(self, serve):
        self.puck = Body(tuple(serve[0]),tuple(serve[1]))
        self.pads = [Body((-.96,0.),ZERO),Body((.96,0.),ZERO)]
        self.age = self.slow = self.hold = 0
        self.half = 0

    def state(self):
        return [self.puck,*self.pads]

    def step(self, commands):
        """Advance one 240 Hz tick with two local targets. Terminal events end a rally."""
        speeds = [drive(b,commands[i],i) for i,b in enumerate(self.pads)]
        bases = [b.pos for b in self.pads]
        (x,y),(u,v) = self.puck
        events = []
        self.age += 1
        for k in range(1,C.substeps+1):
            for i,((px,py),(a,b)) in enumerate(zip(bases,speeds)):
                self.pads[i] = Body((px+k*H*a,py+k*H*b),(a,b))
            old = x
            u,v = u*DRAG,v*DRAG
            x,y,u,v,hits = surface(x+H*u,y+H*v,u,v)
            events.extend((hit,k) for hit in hits)
            if abs(x)>=L:
                events.append(('goal',k,int(x<0)))
                break
            # A simultaneous two-striker squeeze has no seat priority.
            if abs(x)<R and all(math.dist((x,y),p.pos)<R+C.paddle for p in self.pads):
                x,y = self.puck.pos
                u,v = self.puck.vel
                self.pads = [Body(pos,s) for pos,s in zip(bases,speeds)]
                events = [('reset',k,'pin')]
                break
            for i,((px,py),(a,b)) in enumerate(self.pads):
                dx,dy = x-px,y-py
                if abs(dx)>=R+C.paddle or abs(dy)>=R+C.paddle:
                    continue
                d = math.hypot(dx,dy)
                if d>=R+C.paddle:
                    continue
                nx,ny = dx/d,dy/d
                dot = (u-a)*nx+(v-b)*ny
                if dot<0:
                    u,v = cap(u-(1+C.restitution)*dot*nx,v-(1+C.restitution)*dot*ny,C.puck_speed)
                    events.append(('hit',k,i))
                x,y = px+nx*(R+C.paddle),py+ny*(R+C.paddle)
                x,y,u,v,hits = surface(x,y,u,v)
                events.extend((hit,k) for hit in hits)
            if abs(x)>=L:
                events.append(('goal',k,int(x<0)))
                break
            if any(math.dist((x,y),p.pos)<R+C.paddle-1e-9 for p in self.pads):
                # Infeasible squeeze. Discard the tick and whistle dead.
                x,y = self.puck.pos
                u,v = self.puck.vel
                self.pads = [Body(pos,s) for pos,s in zip(bases,speeds)]
                events = [('reset',k,'pin')]
                break
            if old<=0<x or old>=0>x:
                events.append(('cross',k,int(x<0),Body((x,y),(u,v))))
        self.puck = Body((x,y),(u,v))
        self.slow = self.slow+1 if math.hypot(u,v)<.12 else 0
        half = (x>0)-(x<0)
        self.hold = self.hold+1 if half==self.half else 1
        self.half = half
        if not events or events[-1][0] not in ('goal','reset'):
            for test,why in ((self.slow>=C.hz,'slow'),(self.hold>=6*C.hz,'hold'),(self.age>=12*C.hz,'clock')):
                if test:
                    events.append(('reset',k,why))
                    break
        return events
