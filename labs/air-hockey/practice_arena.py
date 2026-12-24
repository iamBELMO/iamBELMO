"""Shared competition loop. The CLI imports trusted practice files in-process."""
import math
import random
from controller_api import C, BOUNDS, Sample, Observation, Action, Body
from physics import Table, ZERO, local, rotate, on_target

STEP = C.hz//C.control_hz
HORIZON = round(C.horizon*C.hz)

def serve(seed, receiver):
    r = random.Random(seed)
    return Body(rotate((0.,r.uniform(-.26,.26)),receiver),
                rotate((-r.uniform(1.45,2.55),r.uniform(-2.1,2.1)),receiver))

def pair(v):
    return type(v) in (tuple,list) and len(v)==2 and all(
        type(x) in (float,int) and abs(x)<=100 and math.isfinite(x) for x in v)

def sanitize(action, requested, status='ok'):
    if status=='partial': status='invalid'
    if status not in ('ok','invalid') or not isinstance(action,Action):
        return ZERO,None,status if status!='ok' else 'invalid'
    v,p = action
    valid = pair(v) and math.hypot(*v)<=C.speed+1e-10
    pred = requested and pair(p)
    if not valid or (requested and p is not None and not pred):
        status='invalid'
    return tuple(map(float,v)) if valid else ZERO, tuple(map(float,p)) if pred else None,status

def fraction(a,b):
    return 100*a/b if b else None

def stats():
    return dict(goals=0,conceded=0,contacts=0,shots=0,target=0,saves=0,faced=0,
                correct=0,valid=0,submitted=0,error_sum=0.,invalid=0,timeouts=0,
                failures=0,calls=0,wins=0)

def report(s):
    return dict(s, accuracy=fraction(s['correct'],s['valid']),
                mean_error=s['error_sum']/s['submitted'] if s['submitted'] else None,
                save_rate=fraction(s['saves'],s['faced']),
                shot_accuracy=fraction(s['target'],s['shots']))

def measure(s,p,actual):
    s['valid']+=1
    if p is None:
        return None
    error=math.dist(p,actual)
    s['submitted']+=1
    s['correct']+=int(error<=C.tolerance)
    s['error_sum']+=error
    return error

def play(players, supply, coin, emit=lambda row:None, limit=C.duration*C.hz):
    """players[i](obs) returns (Action, status). supply(rally) returns a serve."""
    scores=[0,0]
    metrics=[stats(),stats()]
    pending={}
    rally=-1
    table=None
    for tick in range(limit):
        row={'t':tick}
        if table is None:
            rally+=1
            row['serve']=supply(rally)
            table=Table(row['serve'])
            history=[[],[]]
            impacts=[0,0]
            last=threat=None
        if table.age%STEP==0:
            requested=table.age%60==0 or any(impacts)
            cmds=[]
            preds=[]
            statuses=[]
            for i in (0,1):
                opp=1-i
                sample=Sample(tick/C.hz,local(table.puck,i),local(table.pads[i],i),local(table.pads[opp],i))
                obs=Observation(*sample[1:],(scores[i],scores[opp]),sample.time,BOUNDS,C,
                                tuple(history[i]),requested,rally,(impacts[i],impacts[opp]))
                history[i]=(history[i]+[sample])[-8:]
                try:
                    action,status=players[i](obs)
                except Exception:
                    action,status=None,'failure'
                cmd,pred,status=sanitize(action,requested,status)
                cmds.append(cmd)
                preds.append(pred)
                statuses.append(status)
                m=metrics[i]
                m['calls']+=1
                if status!='ok':
                    m[{'timeout':'timeouts','invalid':'invalid'}.get(status,'failures')]+=1
            impacts=[0,0]
            row['commands']=cmds
            row['status']=statuses
            if requested:
                pending[tick+HORIZON]=preds
                row['predictions']=preds
        row['state']=table.state()
        events=table.step(cmds)
        terminal=False
        for event in events[:]:
            kind,k,*args=event
            if kind=='hit':
                i=args[0]
                metrics[i]['contacts']+=1
                impacts[i]+=1
                if threat==i:
                    metrics[i]['saves']+=1
                    events.append(('save',k,i))
                last,threat=i,None
            elif kind=='cross':
                i,p=args
                threat=None
                if last==i:
                    target=on_target(p)
                    events.append(('shot',k,i,target))
                    metrics[i]['shots']+=1
                    if target:
                        metrics[i]['target']+=1
                        metrics[1-i]['faced']+=1
                        threat=1-i
                    last=None
            elif kind in ('goal','reset'):
                terminal=True
                if kind=='goal':
                    i=args[0]
                    scores[i]+=1
                    metrics[i]['goals']+=1
                    metrics[1-i]['conceded']+=1
        if events:
            row['events']=events
        if terminal or tick+1==limit:
            row['end_state']=table.state()
        if not terminal and tick+1 in pending:
            row['actual']=table.puck.pos
            row['errors']=[measure(metrics[i],p,rotate(table.puck.pos,i))
                           for i,p in enumerate(pending.pop(tick+1))]
        if terminal or tick+1==limit:
            row['void']=sorted(t-HORIZON for t in pending)
            pending.clear()
        row['score']=scores.copy()
        emit(row)
        if max(scores)>=C.target:
            break
        if terminal:
            table=None
    winner=coin
    for key in ('goals','target','shots'):
        if metrics[0][key]!=metrics[1][key]:
            winner=int(metrics[1][key]>metrics[0][key])
            break
    metrics[winner]['wins']=1
    return dict(winner=winner,ticks=tick+1,metrics=list(map(report,metrics)))

if __name__=='__main__':
    import argparse,json,runpy
    parser=argparse.ArgumentParser(description='Use ONLY with trusted practice code')
    parser.add_argument('files',nargs=2)
    parser.add_argument('--seed',type=int,default=42)
    args=parser.parse_args()
    def load(path):
        player=runpy.run_path(path)['Controller']()
        return lambda obs:(player.act(obs),'ok')
    result=play(list(map(load,args.files)),lambda n:serve(f'{args.seed}/{n}',n%2),args.seed%2)
    print(json.dumps(result,indent=2))
