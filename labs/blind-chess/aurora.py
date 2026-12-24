"""Aurora | BELMO Blind Chess, Edition 1. Single-decision controller."""
import time
import random
import math
from collections import Counter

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
                if i//8==(6 if s==1 else 1) and not b[j-8*s]:
                    yield i,j-8*s,p
            for j in PAWN[s][i]:
                if b[j]*s<0:
                    yield i,j,s*Q if prom else p
                    if prom: yield i,j,s*N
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

def mend(states,view,blocked,rng,width):
    # Diversity recovery after beam extinction. Preserve inventory and the
    # nearest surviving placements, preferring plausible one-move relocations.
    unknown=[i for i in S if view[i] is None]
    result=Counter()
    for a in range(width):
        old=states[a%len(states)][0]
        b=[x or 0 for x in view]
        spare=[i for i in S if old[i]<0]
        for j,t in enumerate(view):
            if t is None or t>=0: continue
            same=[i for i in spare if old[i]==t]
            if not same: same=[i for i in spare if old[i]==-P]
            if same:
                spare.remove(min(same,key=lambda i:DIST[i][j]+rng.random()))
        rng.shuffle(spare)
        spare.sort(key=lambda i:old[i]!=-K)
        free=unknown[:]
        for j in sorted(blocked):
            if j not in free or not spare: continue
            i=min(spare,key=lambda i:(i!=j,DIST[i][j]+rng.random()))
            b[j]=old[i]
            spare.remove(i)
            free.remove(j)
        for i in spare:
            if not free: break
            t=old[i]
            options=free
            if t==-P:
                options=[j for j in free if 8<=j<56 and j//8>=i//8] or free
            if i in options and rng.random()<.93: j=i
            else:
                reach=hits(old,i,t)
                j=min(options,key=lambda x:DIST[i][x]+2*(x not in reach)+rng.random()*3)
            free.remove(j)
            b[j]=-Q if t==-P and j>=56 else t
        if -K not in b and free: b[rng.choice(free)]=-K
        result[tuple(b)]+=1
    return list(result.items())

def infer(obs,f,rng,start):
    states=[(tuple(decode(START,f)),1)]
    history=obs['history']
    width=max(20,min(88,1450//(len(history)+1)))
    aggression,turns=2,6
    for h in history+[None]:
        v=decode(h['before'] if h else obs['view'],f)
        req=v[:]
        blocked=blocks(v)
        if h:
            x,y,u=move(h['move'],f)
            after=decode(h['after'],f)
            for i in S:
                if i!=x and i!=y and after[i] is not None: req[i]=after[i]
            blocked.update(blocks(after)-{x,y})
        if time.monotonic()-start>.72:
            # Late in a long game, keep tracking losses and sightings even
            # when there is insufficient time for another exhaustive expansion.
            width=8
            states=mend(states,req,blocked,rng,width)
        elif (h or obs)['ply']!=1:
            pool=Counter()
            fixed=[(i,t) for i,t in enumerate(req) if t is not None]
            lost=any(t>0 and req[i]!=t for i,t in enumerate(states[0][0]))
            aggression+=int(lost)
            turns+=1
            for b,w in states:
                diff=[i for i,t in fixed if b[i]!=t]
                diff.extend(i for i in blocked if not b[i] and req[i] is None)
                if len(diff)>2: continue
                king=b.index(K)
                alarm=danger(b,b.index(-K),1) if -K in b else False
                norm=0
                candidates=[]
                for i,j,t in generate(b,-1):
                    if b[j]==K: continue
                    gain=V[b[j]]
                    weight=1+.19*CENT[j]
                    if i<8 and -b[i] in (B,N): weight+=1.8
                    if t==-K and len([1 for z in b if z])>15: weight*=.32
                    if gain: weight+= (4+aggression/turns*16)*math.sqrt(gain/100)
                    if b[i]!=t: weight+=12
                    if DIST[j][king]<=2: weight*=1.45
                    if gain or abs(t)>1:
                        if danger(b,j,1) and gain<V[-t]: weight*=.23 if not gain else .48
                    norm+=weight
                    if req[i] not in (None,0) or i in blocked: continue
                    if req[j] is not None and req[j]!=t: continue
                    if diff and any(z!=i and z!=j for z in diff): continue
                    c=list(b)
                    c[i],c[j]=0,t
                    if alarm or t==-K:
                        if -K in c and danger(c,c.index(-K),1): weight*=.04
                    if king in hits(c,j,t): weight*=2.7
                    candidates.append((tuple(c),weight))
                for c,p in candidates: pool[c]+=w*p/max(1,norm)
            states=sample(pool,width,rng) if pool else mend(states,req,blocked,rng,width)
        if h:
            nxt=Counter()
            for b,w in states:
                c=list(b)
                c[x],c[y]=0,u or v[x]
                nxt[tuple(c)]+=w
            states=list(nxt.items())
    states=[(b,w) for b,w in states if -K in b and K in b]
    total=sum(w for b,w in states)
    return [(b,w/total) for b,w in states],aggression/turns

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
        threat=e in hits(b,j,t)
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
            score=cap-swap(b,j,-s)+55*threat
        else:
            score=cap-tactic(b,-s,d-1,cap-beta,cap-alpha)
        b[i],b[j]=p,v
        best=max(best,score)
        if best>=beta: break
        alpha=max(alpha,best)
    return best

def plan(o,start):
    f=56 if o['side']=='b' else 0
    v=decode(o['view'],f)
    choices=[]
    for m in o['legal']:
        i,j,u=move(m,f)
        if v[j]==-K: return m
        choices.append((m,i,j,u or v[i]))
    if len(choices)==1: return choices[0][0]
    rng=random.Random(47119+o['ply'])
    states,agg=infer(o,f,rng,start)
    if not states: return o['legal'][0]
    hist=o['history']
    recent=[h['move'] for h in hist[-8:]]
    known={i for i in S if v[i] is not None}
    freshness=[1.]*64
    for a,h in enumerate(reversed(hist[-4:])):
        for i in S:
            if h['after'][i^f]!='?': freshness[i]=min(freshness[i],.22+.17*a)
    worlds=sample(dict(states),24,rng)
    total=sum(w for b,w in worlds)
    worlds=[(b,w/total) for b,w in worlds]
    worlds.sort(key=lambda z:-z[1])
    k=v.index(K)
    balance=sum(w*sum(V[abs(t)]*(1 if t>0 else -1) for t in b) for b,w in worlds)
    late=sum(bool(t) for t in worlds[0][0])<=12
    penalty=4700+max(-1700,min(2200,balance*2))+700*agg
    score=Counter()
    risks=Counter()
    # Test every move in every retained world for immediate loss.
    for b,w in states:
        c=list(b)
        for m,i,j,t in choices:
            c[i],c[j]=0,t
            if danger(c,j if t==K else k,-1): risks[m]+=w
            c[i],c[j]=b[i],b[j]
    for m,i,j,t in choices:
        score[m]=-penalty*risks[m]-85*recent.count(m)
        if recent and recent[-1][:4]==m[2:4]+m[:2]: score[m]-=37
        if len(m)==5 and t!=Q: score[m]-=25
        if o['ply']>=199 and balance<0 and o['ply']==199: score[m]-=risks[m]*5000
    # Evaluation is accumulated in complete passes over the root moves.
    for b,w in worlds:
        if time.monotonic()-start>1.43: break
        c=list(b)
        e=b.index(-K)
        enemy_view=maps(b,-1)
        for m,i,j,t in choices:
            value=capture_value(b,i,j,t)+position(b,i,j,t,k,e,late)
            c[i],c[j]=0,t
            new=maps(c,1)-known
            value+=sum(freshness[a]*(3.3+2*(c[a]<0)) for a in new)
            targets=hits(c,j,t)
            force=danger(c,e,1)
            cost=swap(c,j,-1)
            if cost>=30000: cost=0 # charged in risk pass
            value-=cost*(.91+.16*agg)
            if force:
                # A checking piece outside enemy vision may win unnoticed.
                concealed=not any(a in enemy_view for a in attackers(c,e,1))
                value+=95+concealed*(195+55*agg)+55*(not cost)
                if cost: value-=min(95,cost*.6)
            loot=sorted((V[-c[a]] for a in targets if -K<c[a]<0),reverse=True)
            if loot and not cost:
                value+=.10*loot[0]+.34*(loot[1] if len(loot)>1 else 0)
                if force: value+=.36*loot[0]
            if t in (B,Q,R,N):
                value+=2*len(targets)+11*sum(a in KING[e] for a in targets)
            # Hanging friendly pieces away from the move destination.
            hanging=0
            for a,p in enumerate(c):
                if 0<p<K and a!=j and V[p]>hanging and danger(c,a,-1):
                    hanging=max(hanging,swap(c,a,-1))
            value-=max(0,hanging-cost)*(.18 if force else .82)
            if t==K:
                value-=sum(7 for a in KING[j] if danger(c,a,-1))
            score[m]+=w*value
            c[i],c[j]=b[i],b[j]
    # Deepen only competitive roots. Commit complete batches, never favour
    # a move just because it was searched before the time guard.
    ordered=sorted(choices,key=lambda z:-score[z[0]])
    top=ordered[:min(8,len(ordered))]
    best=ordered[0][0]
    for depth,count in ((2,9),(3,5),(4,2)):
        if time.monotonic()-start>1.65: break
        subset=sample(dict(worlds),count,rng)
        denom=sum(w for b,w in subset)
        adjust=Counter()
        for b,w in subset:
            for m,i,j,t in top:
                if time.monotonic()-start>1.94: return best
                c=list(b)
                c[i],c[j]=0,t
                if danger(c,j if t==K else k,-1): continue
                baseline=swap(c,j,-1)
                check=danger(c,c.index(-K),1)
                loss=tactic(c,-1,depth,-2000,2000)
                delta=baseline-loss
                # Account for the static hanging-piece penalty already paid.
                if not check and loss>baseline:
                    delta*=.62
                adjust[m]+=w/denom*max(-1700,min(1650,delta))
        rank=lambda z:score[z[0]]+.76*adjust[z[0]]
        top.sort(key=rank,reverse=True)
        best=top[0][0]
        top=top[:5 if depth==2 else 3]
        if depth==3 and not late and len(worlds)>5: break
    return best

def choose(observation):
    start=time.monotonic()
    legal=observation.get('legal',[])
    if not legal: return {'move':''}
    try:
        selected=plan(observation,start)
        if selected in legal: return {'move':selected}
    except Exception:
        pass
    # Fail closed to a listed move, prioritising a visible king.
    f=56 if observation.get('side')=='b' else 0
    try:
        v=decode(observation['view'],f)
        return {'move':max(legal,key=lambda m:V[abs(v[move(m,f)[1]] or 0)]+865*m.endswith('q'))}
    except Exception:
        return {'move':legal[0]}
