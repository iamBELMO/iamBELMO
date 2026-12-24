from optimize import *
import itertools
f=ctypes.CDLL('./kernel.so').score
f.argtypes=[np.ctypeslib.ndpointer(dtype=float,flags='C_CONTIGUOUS')]*4
f.restype=ctypes.c_double
def score(d):
 return f(*properties(d),waves,np.empty(24))
def trial(pair):
 i,j=pair
 v=score(d);best=d
 total=cost(d[i])+cost(d[j])
 q=d.copy()
 for x in range(1,total):
  if x>24 or total-x>24:continue
  for a,b in itertools.product(opts[x],opts[total-x]):
   if (a,b)==(d[i],d[j]):continue
   q[i],q[j]=a,b
   z=score(q)
   if z>v:v,best=z,q.copy()
 return v,best
if __name__=='__main__':
 d=read(sys.argv[1])
 while True:
  with mp.get_context('fork').Pool(8) as pool:
   z,q=max(pool.map(trial,itertools.combinations(range(24),2),chunksize=1))
  print(z,flush=True)
  save(q,'BELMO_GPT6.json')
  if q==d:break
  d=q
