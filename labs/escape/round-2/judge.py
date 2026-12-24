"""Official deterministic judge for the virtual BELMO ESCAPE 02 arcade optimization puzzle."""
import json,sys
from pathlib import Path
MOVES={'N':(0,-1),'E':(1,0),'S':(0,1),'W':(-1,0),'WAIT':(0,0),'PICK':(0,0)}
class Rejected(ValueError):pass
def load_arena(path=None):return json.loads(Path(path or Path(__file__).with_name('arena.json')).read_text())
def initial(a):return (0,*a['floors'][0]['start'],0,0,0,0,0)
def hazard(f,x,y,t):
    return any(p['xy']==[x,y] and (t+p['offset'])%p['period']<p['active_ticks'] for p in f['pulse_tiles']) or any(d['loop'][(t+d['offset'])%len(d['loop'])]==[x,y] for d in f['drones'])
def advance(a,s,act):
    fi,x,y,cores,loot,weight,points,t=s
    if fi>=len(a['floors']):raise Rejected('already escaped')
    if t>=a['max_ticks']:raise Rejected('out of ticks')
    if not isinstance(act,str) or act not in MOVES:raise Rejected('unknown action')
    f=a['floors'][fi];dx,dy=MOVES[act];x+=dx;y+=dy;t+=1
    grid=f['grid']
    if not (0<=y<len(grid) and 0<=x<len(grid[y])) or grid[y][x]!='.':raise Rejected('wall or boundary')
    if hazard(f,x,y,t):raise Rejected('active game hazard')
    if act=='PICK':
        cr=next(((j,c) for j,c in enumerate(f['crystals']) if c['xy']==[x,y]),None)
        if cr is None:raise Rejected('PICK without crystal')
        j,c=cr
        if loot&(1<<j):raise Rejected('crystal already collected')
        if weight+c['weight']>a['max_cargo_weight']:raise Rejected('cargo overweight')
        loot|=1<<j;weight+=c['weight'];points+=c['points']
    for j,p in enumerate(f['cores']):
        if p==[x,y]:cores|=1<<j
    if [x,y]==f['portal']:
        if cores!=(1<<len(f['cores']))-1:raise Rejected('portal locked')
        fi+=1
        if fi<len(a['floors']):
            x,y=a['floors'][fi]['start'];cores=0;loot=0
    return fi,x,y,cores,loot,weight,points,t
def evaluate(a,submission):
    if not isinstance(submission,dict):raise Rejected('submission must be object')
    if submission.get('challenge_id')!=a['challenge_id']:raise Rejected('wrong challenge ID')
    model=submission.get('model')
    if not isinstance(model,str) or not model.strip():raise Rejected('missing model label')
    acts=submission.get('actions')
    if not isinstance(acts,list) or any(not isinstance(act,str) for act in acts):raise Rejected('actions must be list of strings')
    if len(acts)>a['max_ticks']:raise Rejected('tick limit exceeded')
    s=initial(a);trace=[list(s)];collected=[]
    for j,act in enumerate(acts,1):
        old=s
        try:s=advance(a,s,act)
        except Rejected as e:return {'model':model,'status':'FAILED','failed_tick':j,'reason':str(e),'valid_ticks':s[-1],'floors_completed':s[0],'points_earned_before_failure':s[6],'cargo_weight':s[5],'collected_crystals':collected,'trace':trace}
        if act=='PICK':
            f=a['floors'][old[0]];c=next(c for c in f['crystals'] if c['xy']==[old[1],old[2]])
            collected.append(c['id'])
        trace.append(list(s))
    return {'model':model,'status':'ESCAPED' if s[0]==len(a['floors']) else 'INCOMPLETE','ticks':s[-1],'floors_completed':s[0],'points':s[6],'cargo_weight':s[5],'collected_crystals':collected,'trace':trace}
if __name__=='__main__':
    if len(sys.argv)!=2:print('Usage: python judge.py submission.json');sys.exit(2)
    try: print(json.dumps(evaluate(load_arena(),json.loads(Path(sys.argv[1]).read_text())),indent=2))
    except (Rejected,ValueError,OSError) as e:print(json.dumps({'status':'REJECTED','reason':str(e)}));sys.exit(1)
