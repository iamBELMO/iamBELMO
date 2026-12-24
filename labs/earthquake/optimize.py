"""Run python optimize.py in a directory with kernel.cpp (Linux, AVX2, g++, numpy).
Each worker writes its own best candidate. Run python optimize.py verify FILE.json
for a separate dense displacement-based check, requiring only NumPy."""
import numpy as np, random, math, ctypes, json, subprocess, sys, multiprocessing as mp
from pathlib import Path
t=np.arange(3001)*.01
s=lambda f:np.sin(2*np.pi*f*t)
w=np.column_stack([s(.8)+.45*s(2.1),s(.25+.045*t)+.30*s(3.2),s(1.2)+.65*s(.4)+.2*s(4.1)])
w*=np.sin(np.pi*t/30)[:,None]**2
w*=9.81/np.max(abs(w),axis=0)
waves=np.pad(w,((0,0),(0,1)))
opts=[[] for _ in range(25)]
for a in range(9):
 for b in range(9-a):
  for c in range(9-a-b):
   if a+b+c:opts[a+2*b+3*c].append((a,b,c))
def properties(d):
 a,b,c=np.array(d,dtype=float).T
 return 60+20*a+45*b+55*c,1.8+.8*a+1.4*b+2.7*c
def cost(m):return m[0]+2*m[1]+3*m[2]
def save(d,path):
 Path(path).write_text(json.dumps(dict(model_name="GPT-6",stories=[dict(floor=i+1,A=a,B=b,C=c) for i,(a,b,c) in enumerate(d)]),indent=2)+'\n')
def read(path):
 rows=json.loads(Path(path).read_text())['stories']
 assert [r['floor'] for r in rows]==list(range(1,25))
 d=[tuple(r[k] for k in 'ABC') for r in rows]
 assert all(all(type(x)==int and x>=0 for x in m) and 1<=sum(m)<=8 for m in d)
 assert sum(map(cost,d))<=144
 return d
def run(seed):
 f=ctypes.CDLL('./kernel.so').score
 f.argtypes=[np.ctypeslib.ndpointer(dtype=float,flags='C_CONTIGUOUS')]*4
 f.restype=ctypes.c_double
 rng=random.Random(seed)
 def evaluate(d):
  u=np.empty(24)
  z=f(*properties(d),waves,u)
  return z,u
 def pick(n):
  return rng.choice(opts[n]) if rng.random()<.52 else max(opts[n],key=lambda m:properties([m])[1][0])
 d=[(0,0,2)]*24 if len(sys.argv)<2 else read(sys.argv[1])
 z,u=evaluate(d)
 best=z
 for step in range(18000):
  p=40*25**(step/18000)
  temp=.003*(.00005/.003)**(step/18000)
  q=d.copy()
  for _ in range(rng.choice([1,1,1,2,3])):
   i=int(u.argmax()) if rng.random()<.32 else rng.randrange(24)
   j=rng.randrange(24)
   x,y=cost(q[i]),cost(q[j])
   if i==j or rng.random()<.30:q[i]=pick(x)
   else:
    delta=rng.choice([1,1,1,2,3,-1,0])
    if 1<=x+delta<=24 and 1<=y-delta<=24:q[i],q[j]=pick(x+delta),pick(y-delta)
  if q==d:continue
  zz,uu=evaluate(q)
  diff=math.log(zz/z)+math.log(np.sum((u*z)**p)/np.sum((uu*zz)**p))/p
  if diff>0 or rng.random()<math.exp(diff/temp):d,z,u=q,zz,uu
  if zz>best:
   best=zz
   save(q,f'refined{seed}.json')
   print(seed,step,best,flush=True)
def verify(d):
 k,strength=properties(d)
 D=np.eye(24)-np.eye(24,k=-1)
 K=D.T@np.diag(k)@D
 C=1.5*D.T@D
 M=.25*np.eye(24)
 h=.01
 solve=np.linalg.inv(M+h/2*C+h*h/4*K)
 x=np.zeros((24,3));v=x.copy();a=x.copy()
 peaks=x.copy()
 for g in w[1:]:
  xp=x+h*v+h*h/4*a
  vp=v+h/2*a
  a=solve@(-.25*g-C@vp-K@xp)
  x=xp+h*h/4*a
  v=vp+h/2*a
  peaks=np.maximum(peaks,abs(D@x))
 limits=np.minimum(.0875,strength/k)[:,None]/peaks
 scales=limits.min(axis=0)
 print('Cost',sum(map(cost,d)),'modules',np.sum(d,axis=0))
 print('A B C scales',scales,'critical stories',1+limits.argmin(axis=0))
 print('Peak drift (%) at common score',100*peaks.max(axis=0)*scales.min()/3.5)
 print('Floor, A B C, capacity scales A B C')
 for i,m in enumerate(d):print(i+1,*m,*limits[i].round(6))
 return scales
if __name__=='__main__':
 if sys.argv[1:2]==['verify']:verify(read(sys.argv[2]))
 else:
  subprocess.run('g++ -shared -fPIC -march=native -ffast-math -O3 kernel.cpp -o kernel.so'.split(),check=True)
  with mp.Pool(8) as pool:pool.map(run,range(8))
