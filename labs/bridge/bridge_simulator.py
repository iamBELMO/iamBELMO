import json,sys,numpy as np
from pathlib import Path
RULES=json.loads(Path(__file__).with_name('competition_rules.json').read_text())
def evaluate(d):
 p=np.asarray(d['nodes'],float); m=d['members']; n=len(p)
 if p.shape!=(n,2) or not 7<=n<=60 or not np.isfinite(p).all() or len(set(map(tuple,p)))!=n: raise ValueError('Invalid nodes')
 if not ((p[:,0]>=0)&(p[:,0]<=30)&(p[:,1]>=0)&(p[:,1]<=10)).all(): raise ValueError('Bounds')
 deck=[next((i for i,v in enumerate(p) if np.array_equal(v,[x,0])),None) for x in range(0,31,5)]
 if None in deck or any(p[i,1]==0 and i not in deck for i in range(n)): raise ValueError('Deck nodes')
 K=np.zeros((2*n,2*n)); dead=np.zeros(2*n); bars=[]; seen=set(); cost=0
 for a,b,s in m:
  if type(a)!=int or type(b)!=int or not 0<=a<n or not 0<=b<n or a==b or s not in RULES['sections']: raise ValueError('Member')
  pair=tuple(sorted((a,b)))
  if pair in seen: raise ValueError('Duplicate member')
  seen.add(pair); A,I=RULES['sections'][s]; delta=p[b]-p[a]; L=np.linalg.norm(delta)
  if not 0.5<=L<=12: raise ValueError('Member length')
  q=delta/L; v=np.r_[-q,q]; ix=[2*a,2*a+1,2*b,2*b+1]; K[np.ix_(ix,ix)]+=200e9*A/L*np.outer(v,v)
  mass=7850*A*L; cost+=mass*2; dead[[2*a+1,2*b+1]]-=mass*9.81/2
  bars.append((ix,v,200e9*A/L,250e6*A,min(250e6*A,np.pi**2*200e9*I/L**2)))
 if cost>100000 or len(m)>180 or any(tuple(sorted((a,b))) not in seen for a,b in zip(deck,deck[1:])): raise ValueError('Budget/member/deck constraint')
 fixed=[2*deck[0],2*deck[0]+1,2*deck[-1]+1]; free=np.setdiff1d(np.arange(2*n),fixed); k=K[np.ix_(free,free)]
 eig=np.linalg.eigvalsh(k)
 if eig[0]<=eig[-1]*1e-10: raise ValueError('Unstable structure')
 def solve(f):
  u=np.zeros(2*n);u[free]=np.linalg.solve(k,f[free]);return u
 u=solve(dead); worst=float('inf'); mode=''; pos=None
 for j in deck[1:-1]:
  f=np.zeros(2*n);f[2*j+1]=-9810; w=solve(f)
  limits=[]
  for ix,v,kb,T,C in bars:
   x=kb*(v@u[ix]); y=kb*(v@w[ix]);
   if not -C<=x<=T: raise ValueError('Fails under self weight')
   if abs(y)>1e-9: limits.append(((T-x)/y if y>0 else (-C-x)/y,'member capacity'))
  for i in range(n):
   x=u[2*i+1];y=w[2*i+1]; lim=0.1
   if abs(x)>lim: raise ValueError('Self weight displacement')
   if abs(y)>1e-12: limits.append(((lim-x)/y if y>0 else (-lim-x)/y,'vertical displacement'))
  value,reason=min(limits)
  if value<worst: worst,mode,pos=value,reason,float(p[j,0])
 return dict(capacity_tonnes=float(worst),cost=float(cost),failure_mode=mode,critical_load_x=pos)
if __name__=='__main__':
 for path in sys.argv[1:]:
  try: print(json.dumps({'file':path,**evaluate(json.loads(Path(path).read_text()))},indent=2))
  except Exception as e: print(json.dumps({'file':path,'invalid':str(e)}))
