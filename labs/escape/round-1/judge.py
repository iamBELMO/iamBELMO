"""BELMO ESCAPE — public deterministic virtual game judge (Python 3, standard library)."""
import json, hashlib, sys
from pathlib import Path
from collections import deque
DIRS={'N':(0,-1),'E':(1,0),'S':(0,1),'W':(-1,0),'WAIT':(0,0)}
class Rejected(ValueError): pass
def load_arena(path=None):
    return json.loads(Path(path or Path(__file__).with_name('arena.json')).read_text())
def initial(a): return (0,*a['floors'][0]['start'],0,0)
def hazard(f,x,y,t):
    for p in f['pulse_tiles']:
        if p['xy']==[x,y] and (t+p['offset'])%p['period']<p['active_ticks']:
            return True
    for d in f['drones']:
        if d['loop'][(t+d['offset'])%len(d['loop'])]==[x,y]: return True
    return False
def advance(a,s,action):
    floor,x,y,mask,t=s
    if floor>=len(a['floors']): raise Rejected('already complete')
    if action not in DIRS: raise Rejected('unknown action')
    if t>=a['max_ticks']: raise Rejected('tick limit')
    f=a['floors'][floor];dx,dy=DIRS[action];x+=dx;y+=dy;t+=1
    grid=f['grid']
    if not (0<=y<len(grid) and 0<=x<len(grid[y])) or grid[y][x]!='.':raise Rejected('wall or boundary')
    if hazard(f,x,y,t):raise Rejected('active game hazard')
    for j,p in enumerate(f['cores']):
        if p==[x,y]:mask|=1<<j
    if f['portal']==[x,y]:
        if mask!=(1<<len(f['cores']))-1:raise Rejected('portal locked: collect all cores first')
        floor+=1
        if floor<len(a['floors']):
            x,y=a['floors'][floor]['start'];mask=0
    return (floor,x,y,mask,t)
def evaluate(a,submission):
    if not isinstance(submission,dict):raise Rejected('submission must be object')
    if submission.get('challenge_id')!=a['challenge_id']:raise Rejected('wrong challenge id')
    model=submission.get('model')
    if not isinstance(model,str) or not model.strip():raise Rejected('missing model label')
    actions=submission.get('actions')
    if not isinstance(actions,list) or any(not isinstance(x,str) for x in actions):raise Rejected('actions must be array of strings')
    if len(actions)>a['max_ticks']:raise Rejected('too many actions')
    s=initial(a);trace=[list(s)]
    for j,act in enumerate(actions,1):
        try:s=advance(a,s,act)
        except Rejected as e:return {'model':model,'status':'FAILED','failed_tick':j,'reason':str(e),'valid_ticks':s[-1],'floors_completed':s[0],'trace':trace}
        trace.append(list(s))
    return {'model':model,'status':'ESCAPED' if s[0]==len(a['floors']) else 'INCOMPLETE','ticks':s[-1],'floors_completed':s[0],'trace':trace}
if __name__=='__main__':
    if len(sys.argv)!=2:
        print('Usage: python judge.py submission.json');sys.exit(2)
    try: print(json.dumps(evaluate(load_arena(),json.loads(Path(sys.argv[1]).read_text())),indent=2))
    except (Rejected,ValueError,OSError) as e: print(json.dumps({'status':'REJECTED','reason':str(e)}));sys.exit(1)
