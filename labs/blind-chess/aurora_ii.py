"""Aurora II | PHANTOM V2 round | GPT entry | BELMO Blind Chess, Edition 1. Single-decision controller."""
import time
import random
import math
from collections import Counter
FILTER = True
SHIELD = True
DEEP = True
class Stop(Exception): pass
def guard():
    if time.monotonic()>END: raise Stop


# Rotate ranks and exchange colours for Black. Friendly pawns always go up.
P,N,B,R,Q,K = range(1,7)
V = (0,100,345,330,510,965,30000)
ABC = '.PNBRQK'
START = 'rnbqkbnrpppppppp' + '.'*16 + '....P...' + '........' + 'PPPP.PPPRNBQKBNR'
D = [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
J = [(a,b) for a in (-2,-1,1,2) for b in (-2,-1,1,2) if abs(a)!=abs(b)]
def ray(i,x,y):
    a,b=i%8+x,i//8+y
    out=[]
    while 0<=a<8 and 0<=b<8:
        out.append(a+8*b)
        a+=x
        b+=y
    return tuple(out)

S=range(64)
LINES=[tuple(ray(i,*d) for d in D) for i in S]
KING=[[r[0] for r in row if r] for row in LINES]
HORSE=[[r[0] for d in J if (r:=ray(i,*d))] for i in S]
PAWN={s:[[r[0] for x in (-1,1) if (r:=ray(i,x,-s))] for i in S] for s in (1,-1)}
CENT=[7-abs(i%8-3.5)-abs(i//8-3.5) for i in S]
DIST=[[max(abs(i%8-j%8),abs(i//8-j//8)) for j in S] for i in S]
SLIDE={B:[r[4:] for r in LINES],R:[r[:4] for r in LINES],Q:LINES}

def hits(b,i,p):
    t=abs(p)
    if t==N: return HORSE[i]
    if t==K: return KING[i]
    if t==P: return PAWN[p][i]
    a=[]
    for line in SLIDE[t][i]:
        for j in line:
            a.append(j)
            if b[j]: break
    return a

def generate(b,s):
    for i,p in enumerate(b):
        t=p*s
        if t<=0: continue
        if t==P:
            j=i-8*s
            if not 0<=j<64: continue
            prom=j<8 or j>=56
            if not b[j]:
                yield i,j,s*Q if prom else p
                if prom: yield i,j,s*N
                if prom: yield i,j,s*R
                if prom: yield i,j,s*B
                if i//8==(6 if s==1 else 1) and not b[j-8*s]:
                    yield i,j-8*s,p
            for j in PAWN[s][i]:
                if b[j]*s<0:
                    yield i,j,s*Q if prom else p
                    if prom: yield i,j,s*N
                    if prom: yield i,j,s*R
                    if prom: yield i,j,s*B
        else:
            for j in hits(b,i,p):
                if b[j]*s<=0: yield i,j,p

def attackers(b,j,s):
    for i in PAWN[-s][j]:
        if b[i]==s: yield i
    for i in HORSE[j]:
        if b[i]==s*N: yield i
    for a,line in enumerate(LINES[j]):
        for i in line:
            if b[i]:
                t=b[i]*s
                if t==Q or t==(R if a<4 else B) or (t==K and i==line[0]):
                    yield i
                break

def danger(b,j,s):
    return next(attackers(b,j,s),None) is not None

def swap(b,j,s,depth=6):
    # Least valuable attacker exchange with new rays exposed on every capture.
    i=min(attackers(b,j,s),key=lambda x:V[abs(b[x])],default=None)
    if i is None: return 0
    gain=V[abs(b[j])]
    if gain>=30000 or not depth: return gain
    p,v=b[i],b[j]
    b[i],b[j]=0,p
    if abs(p)==P and (j<8 or j>=56):
        b[j]=s*Q
        gain+=865
    gain-=swap(b,j,-s,depth-1)
    b[i],b[j]=p,v
    return max(0,gain)

def decode(v,flip):
    return [None if (c:=v[i^flip])=='?' else ABC.index(c.upper())*
            (1 if c.isupper()!=bool(flip) else -1) for i in S]

def move(m,f):
    def idx(a,r): return ((8-int(r))*8+ord(a)-97)^f
    return idx(*m[:2]),idx(*m[2:4]),ABC.index(m[4].upper()) if len(m)>4 else 0

def blocks(v):
    a=set()
    for i,p in enumerate(v):
        if p==P and i>=8:
            if v[i-8] is None: a.add(i-8)
            elif i//8==6 and v[i-8]==0 and v[i-16] is None: a.add(i-16)
    return a

def sample(pool,n,rng):
    if len(pool)<=n: return list(pool.items())
    # Weighted systematic sampling. Coalesce copies rather than replay them.
    step=sum(pool.values())/n
    cut=rng.random()*step
    out=Counter()
    for b,w in pool.items():
        cut-=w
        while cut<0:
            out[b]+=1
            cut+=step
    return list(out.items())

def frames(o,f):
    hist=[]
    for h in o['history']+[None]:
        v=decode(h['before'] if h else o['view'],f)
        req=v.copy()
        blocked=blocks(v)
        action=None
        if h:
            x,y,u=move(h['move'],f)
            action=x,y,u or v[x]
            a=decode(h['after'],f)
            for i,t in enumerate(a):
                if i!=x and i!=y and t is not None: req[i]=t
            blocked.update(blocks(a)-{x,y})
        fixed=[(i,t) for i,t in enumerate(req) if t is not None]
        hist.append(((h or o)['ply'],req,blocked,action,fixed))
    return hist

def valid(b,req,blocks):
    return (b.count(-K)==1 and b.count(K)==1 and
            all(b[i]<0 for i in blocks) and
            all(t is None or t==b[i] for i,t in enumerate(req)) and
            -P not in b[:8] and -P not in b[56:])

def recover(states,req,blocked,rng,n):
    # Repair only when legal continuations have gone extinct. Pin observed
    # pieces, assign constrained squares, preserve inventory and pawn direction.
    out=Counter()
    free0={i for i in S if req[i] is None}
    for a in range(n*2):
        if len(out)>=n: break
        old=states[a%len(states)][0]
        b=[t or 0 for t in req]
        pool={i for i in S if old[i]<0}
        if len(pool)<sum(t<0 for t in b): continue
        def possible(i,j,t):
            if old[i]==t:
                if t==-P: return 8<=j<56 and j//8>=i//8 and abs(i%8-j%8)<=j//8-i//8
                if t==-B: return (i%8+i//8-j%8-j//8)%2==0
                return True
            return old[i]==-P and t in (-N,-B,-R,-Q)
        # First reserve pieces which have remained in sight.
        fixed=[j for j in S if b[j]<0]
        fixed.sort(key=lambda j:(old[j]!=b[j],b[j]!=-P))
        ok=True
        for j in fixed:
            t=b[j]
            options=[i for i in pool if possible(i,j,t)]
            if not options:
                options=[i for i in pool if old[i]==t and t==-P]
            if not options:
                ok=False
                break
            i=min(options,key=lambda i:15*(old[i]!=t)+DIST[i][j]+rng.random()*.7)
            pool.remove(i)
        if not ok: continue
        free=free0.copy()
        for j in sorted(blocked):
            if j not in free: continue
            options=[i for i in pool if possible(i,j,old[i]) or old[i]==-P and j>=56]
            if not options:
                ok=False
                break
            i=min(options,key=lambda i:DIST[i][j]+rng.random()*1.6)
            b[j]=-Q if old[i]==-P and j>=56 else old[i]
            pool.remove(i)
            free.remove(j)
        if not ok: continue
        for i in sorted(pool,key=lambda i:(i not in free,old[i]!=-P,rng.random())):
            t=old[i]
            if i in free and rng.random()<.89: j=i
            else:
                opts=[z for z in free if possible(i,z,t)]
                if not opts and t==-P and i>=40:
                    opts=[z for z in free if z>=56]
                    t=-Q
                if not opts:
                    ok=False
                    break
                reach=hits(old,i,old[i])
                j=min(opts,key=lambda z:DIST[i][z]+1.7*(z not in reach)+rng.random()*3)
            b[j]=t
            free.remove(j)
        if ok and valid(b,req,blocked): out[tuple(b)]+=1
    if out: return list(out.items())
    # Last resort, infer total enemy count exactly, relax historical origins.
    for a in range(n):
        old=states[a%len(states)][0]
        b=[t or 0 for t in req]
        reserve=[t for t in old if t<0]
        for t in sorted((t for t in b if t<0),reverse=True):
            if t in reserve: reserve.remove(t)
            elif -P in reserve: reserve.remove(-P)
            else:
                z=next((z for z in reserve if z!=-K),None)
                if z: reserve.remove(z)
        free=list(free0)
        rng.shuffle(free)
        free.sort(key=lambda i:(i not in blocked,old[i]>=0))
        for i in free:
            if not reserve: break
            t=old[i] if old[i] in reserve else rng.choice(reserve)
            reserve.remove(t)
            b[i]=-Q if t==-P and (i>=56 or i<8) else t
        if valid(b,req,blocked): out[tuple(b)]+=1
    return list(out.items())

def infer(obs,f,rng,start):
    initial=tuple(decode(START,f))
    states=[(initial,1.)]
    history=frames(obs,f)
    aggression,turns=2,6
    repairs=0
    for h,(ply,req,blocked,action,fixed) in enumerate(history):
        guard()
        # Bias ancestors toward sightings one turn ahead. This uses only
        # observations already delivered with this decision.
        future=[]
        if action and FILTER:
            future=[(i,t) for i,t in history[h+1][4] if req[i] is None and t<=0 and i!=action[1]]
        lost=[i for i,t in enumerate(states[0][0]) if t>0 and req[i]!=t]
        width=max(12,min(52,565//len(history)))
        if h>=len(history)-3: width=62 if FILTER else 20
        if time.monotonic()-start>.42: width=9
        pool=Counter()
        if ply==1 and valid(initial,req,blocked):
            pool[initial]=1.
        else:
            aggression+=bool(lost)
            turns+=1
            for b,w in states:
                diff=[i for i,t in fixed if b[i]!=t]
                diff.extend(i for i in blocked if not b[i])
                if len(diff)>2: continue
                k=b.index(K)
                e=b.index(-K)
                alarm=danger(b,e,1)
                forced=lost[0] if lost else next((i for i in diff if req[i]!=0),None)
                src=next((i for i in diff if req[i]==0),None)
                if forced is not None and req[forced] is not None and req[forced]>=0: continue
                if forced is not None and lost:
                    moves=((i,forced,t) for i in attackers(b,forced,-1)
                           for t in ((-Q,-N,-B,-R) if forced>=56 and b[i]==-P else (b[i],)))
                else: moves=generate(b,-1)
                kids=[]
                for i,j,t in moves:
                    if forced is not None and j!=forced or src is not None and i!=src: continue
                    if b[j]==K or req[i] not in (0,None) or i in blocked: continue
                    if req[j] is not None and req[j]!=t: continue
                    if diff and any(a!=i and a!=j for a in diff): continue
                    if b[j]>0 and not lost: continue
                    c=list(b)
                    c[i],c[j]=0,t
                    # A board on which the opponent could have ended the game
                    # before moving is possible, but carries little weight.
                    prior=1+.22*CENT[j]
                    if b[i]==-P and i//8==1 and i%8 in (3,4): prior+=3
                    if i<8 and -b[i] in (B,N): prior+=3
                    if t==-K and not alarm: prior*=.19
                    if b[i]!=t: prior*=10 if t==-Q else .55
                    if b[j]: prior*=1.5+aggression/turns
                    if DIST[j][k]<=2: prior*=1.7
                    if (alarm or t==-K) and danger(c,j if t==-K else e,1): prior*=.018
                    if req[j] is not None and V[b[j]]<V[-t] and danger(c,j,1):
                        prior*=.36 if b[j] else .12
                    if k in hits(c,j,t): prior*=4.1
                    if future:
                        mismatches=sum(c[z]!=value for z,value in future)
                        if mismatches>2: continue
                        prior*=.31**mismatches
                    kids.append((tuple(c),prior))
                if kids:
                    norm=sum(a for _,a in kids)**.52
                    for c,p in kids: pool[c]+=w*p/norm
        if pool:
            if len(pool)>width and FILTER and not action:
                # Stratify by immediate king danger so a rare threat survives.
                k=next(iter(pool)).index(K)
                risky={c:w for c,w in pool.items() if danger(c,k,-1)}
                safe={c:w for c,w in pool.items() if c not in risky}
                states=[]
                for part,size in ((safe,width),(risky,24)):
                    if not part: continue
                    subset=sample(part,size,rng)
                    scale=sum(part.values())/sum(w for c,w in subset)
                    states.extend((c,w*scale) for c,w in subset)
            else: states=sample(pool,width,rng)
        else:
            repairs+=1
            states=recover(states,req,blocked,rng,min(width,22))
            if not states: return [],.4,repairs
        nxt=Counter()
        for b,w in states:
            if action:
                x,y,u=action
                c=list(b)
                c[x],c[y]=0,u
                b=tuple(c)
            nxt[b]+=w
        total=sum(nxt.values())
        states=[(b,w/total) for b,w in nxt.items()]
    return states,aggression/turns,repairs

def maps(b,s):
    seen=set()
    for i,p in enumerate(b):
        if p*s>0:
            seen.add(i)
            seen.update(hits(b,i,p))
            if p*s==P and 0<=i-8*s<64 and not b[i-8*s]:
                seen.add(i-8*s)
                if i//8==(6 if s==1 else 1) and not b[i-16*s]: seen.add(i-16*s)
    return seen

def position(b,i,j,t,k,e,late):
    p=b[i]
    sc=(CENT[j]-CENT[i])*(8 if p==N else 4)
    if p==P:
        sc+=(i//8-j//8)*(7+int(late)*10)
        sc+= (0,135,58,20,7,0,0,0)[j//8]
        if i%8 in (3,4) and i>=48: sc+=20
        if i in KING[k] and not late: sc-=25
    if p in (N,B) and i>=56: sc+=32
    if p==K:
        if not late: sc-=55+8*CENT[j]
        else: sc+=5*(CENT[j]-CENT[i])
    if p in (N,B,R,Q):
        sc+=(DIST[i][e]-DIST[j][e])*(8 if late else 5)
        if p==R and j//8==1: sc+=24
    return sc

def capture_value(b,i,j,t):
    return V[abs(b[j])]+V[abs(t)]-V[abs(b[i])]

def tactic(b,s,d,alpha,beta):
    guard()
    key=(tuple(b),s,d)
    if key in TT: return TT[key]
    value=search(b,s,d,alpha,beta)
    if alpha<value<beta and len(TT)<4096: TT[key]=value
    return value

def search(b,s,d,alpha,beta):
    # Selective negamax, stand pat only outside direct king threats.
    k=b.index(s*K)
    e=b.index(-s*K)
    if danger(b,e,s): return 1800
    alarm=danger(b,k,-s)
    if not d: return -90 if alarm else 0
    best=-1600 if alarm else 0
    if best>=beta: return best
    alpha=max(alpha,best)
    options=[]
    for i,j,t in generate(b,s):
        cap=capture_value(b,i,j,t)
        if not alarm and not cap:
            if d<2 or abs(t)==K: continue
            if abs(t)==N:
                if j not in HORSE[e]: continue
            elif abs(t)==P:
                if e not in PAWN[s][j]: continue
            elif j%8!=e%8 and j//8!=e//8 and abs(j%8-e%8)!=abs(j//8-e//8): continue
        p,v=b[i],b[j]
        b[i],b[j]=0,t
        if (alarm or p==s*K) and danger(b,j if p==s*K else k,-s):
            b[i],b[j]=p,v
            continue
        threat=e in hits(b,j,t) or (d>1 and danger(b,e,s))
        if cap or alarm or threat:
            order=cap+150*threat-.08*V[abs(p)]*(abs(p)!=K)
            if danger(b,j,-s): order-=.45*V[abs(t)]
            options.append((order,i,j,t,cap,threat))
        b[i],b[j]=p,v
    options.sort(reverse=True)
    for _,i,j,t,cap,threat in options[:5 if d>=2 else 3]:
        p,v=b[i],b[j]
        b[i],b[j]=0,t
        if danger(b,j if p==s*K else k,-s):
            b[i],b[j]=p,v
            continue
        if d==1:
            score=cap-swap(b,j,-s)+65*threat
        else:
            score=cap-tactic(b,-s,d-1,cap-beta,cap-alpha)
        b[i],b[j]=p,v
        best=max(best,score)
        if best>=beta: break
        alpha=max(alpha,best)
    return best

def shelter(c,k,seen,knights,sliders):
    # Count blind attack origins, including the first possible blocker.
    total=0.
    if knights:
        total+=knights*sum(a not in seen for a in HORSE[k])
    for n,line in enumerate(LINES[k]):
        decay=1.
        if not sliders[n>=4]: continue
        for a in line:
            if a not in seen: total+=decay*sliders[n>=4]
            if c[a]: break
            decay*=.84
    return total

def trim(states,n,rng):
    if len(states)<=n: return states
    part=sample(dict(states),n,rng)
    total=sum(w for b,w in part)
    return [(b,w/total) for b,w in part]

def plan(o,start):
    global END,BEST,TT
    END=start+1.82
    TT={}
    f=56 if o['side']=='b' else 0
    v=decode(o['view'],f)
    choices=[]
    for m in o['legal']:
        i,j,u=move(m,f)
        if v[j]==-K: return m
        choices.append((m,i,j,u or v[i]))
    if len(choices)==1: return choices[0][0]
    k=v.index(K)
    BEST=max(choices,key=lambda a:V[abs(v[a[2]] or 0)]+865*a[0].endswith('q')-35*(a[3]==K))[0]
    rng=random.Random(192347+o['ply'])
    states,agg,repairs=infer(o,f,rng,start)
    if not states: return BEST
    hist=o['history']
    recent=[h['move'] for h in hist[-8:]]
    known={i for i in S if v[i] is not None}
    b0=states[0][0]
    late=sum(bool(t) for t in b0)<=12
    balance=sum(w*sum(V[abs(t)]*(1 if t>0 else -1) for t in b) for b,w in states)
    penalty=(8100 if SHIELD else 4700)+max(-2500,min(3000,balance*2))+700*agg
    risks=Counter()
    score=Counter()
    entropy=[0.]*64
    for a in S:
        if a in known: continue
        counts=Counter()
        for b,w in states: counts[b[a]]+=w
        entropy[a]=-sum(p*math.log2(p) for p in counts.values() if p>0)
    # Complete king-loss pass across all hypotheses, independent of the
    # much smaller stratified set used for positional and tactical scoring.
    for b,w in states:
        guard()
        c=list(b)
        for m,i,j,t in choices:
            c[i],c[j]=0,t
            if danger(c,j if t==K else k,-1): risks[m]+=w
            c[i],c[j]=b[i],b[j]
    count=12 if len(choices)<40 else 9
    worlds=trim(states,count,rng)
    knights=1. if -N in b0 else 0.
    sliders=(int(-R in b0 or -Q in b0),int(-B in b0 or -Q in b0))
    for m,i,j,t in choices:
        score[m]=-penalty*risks[m]-115*recent.count(m)
        if recent and recent[-1][:4]==m[2:4]+m[:2]: score[m]-=54
        if o['ply']==199: score[m]-=risks[m]*10000
    for b,w in worlds:
        guard()
        e=b.index(-K)
        c=list(b)
        field=maps(b,-1)
        # A non-destination piece can newly hang only on a discovered ray.
        hanging0=[a for a in field if 0<b[a]<K]
        for m,i,j,t in choices:
            value=capture_value(b,i,j,t)+position(b,i,j,t,k,e,late)
            c[i],c[j]=0,t
            home=j if t==K else k
            view=maps(c,1)
            value+=sum(2.8+entropy[a]*6 for a in view-known)
            targets=hits(c,j,t)
            force=e in targets or danger(c,e,1)
            cost=swap(c,j,-1) if t!=K else 0
            value-=cost*(.97+.1*agg)
            if SHIELD:
                blind=shelter(c,home,view,knights,sliders)
                value-=(25+min(repairs,4)*3)*blind
                if t==K: value-=17*shelter(c,home,known,knights,sliders)
                # Penalize leaving the king in the path of a newly freed line.
                if i in KING[k] and t!=K and not late: value-=20
            if force:
                fog=not any(a in maps(c,-1) for a in attackers(c,e,1))
                value+=98+fog*(395+90*agg)+65*(not cost)
                if cost: value-=min(100,cost*.55)
            loot=sorted((V[-c[a]] for a in targets if -K<c[a]<0),reverse=True)
            if loot and not cost:
                value+=.10*loot[0]+.30*(loot[1] if len(loot)>1 else 0)
                if force: value+=.33*loot[0]
            if t in (B,Q,R,N):
                value+=2*len(targets)+14*sum(a in KING[e] for a in targets)
                if t==N and not cost:
                    value+=22*sum(z in HORSE[e] and c[z]<=0 for z in targets)
                if late: value+=2*len(targets)
            hanging=0
            for a in hanging0:
                if a!=i and V[c[a]]>hanging:
                    hanging=max(hanging,swap(c,a,-1))
            value-=max(0,hanging-cost)*(.14 if force else .83)
            if t==K: value-=sum(7 for a in KING[j] if danger(c,a,-1))
            score[m]+=w*value
            c[i],c[j]=b[i],b[j]
    ordered=sorted(choices,key=lambda z:-score[z[0]])
    top=ordered[:7]
    BEST=ordered[0][0]
    if not DEEP or o['ply']>=199: return BEST
    cumulative=Counter()
    for depth,count in ((2,7),(3,4),(4,3)):
        if time.monotonic()-start>.96: break
        if depth==4 and not late and len(worlds)>4: break
        subset=trim(worlds,count,rng)
        adjust=Counter()
        for b,w in subset:
            for m,i,j,t in top:
                guard()
                c=list(b)
                c[i],c[j]=0,t
                if danger(c,j if t==K else k,-1): continue
                baseline=swap(c,j,-1)
                check=danger(c,c.index(-K),1)
                loss=tactic(c,-1,depth,-2200,2200)
                delta=baseline-loss
                if not check and loss>baseline: delta*=.56
                adjust[m]+=w*max(-1800,min(1850,delta))
        for m,i,j,t in top:
            cumulative[m]=adjust[m] if depth==2 else .43*cumulative[m]+.57*adjust[m]
        top.sort(key=lambda z:score[z[0]]+.75*cumulative[z[0]],reverse=True)
        BEST=top[0][0]
        top=top[:4 if depth==2 else 3]
    return BEST

def choose(observation):
    global BEST
    legal=observation.get('legal',[])
    if not legal: return {'move':''}
    BEST=legal[0]
    try:
        m=plan(observation,time.monotonic())
        if m in legal: return {'move':m}
    except Exception:
        pass
    return {'move':BEST if BEST in legal else legal[0]}
