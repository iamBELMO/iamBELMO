"""Build the procedural valley mesh and raster material. Assets are bundled."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
root=Path(__file__).resolve().parents[1]/'godot/assets'
rng=np.random.default_rng(57)
# A 4 km square relief sheet; six flat settlement terraces and a flood channel.
sites=[(-950,-610),(700,-680),(-620,130),(1030,230),(-920,870),(650,1020),(0,120)]
axis=np.linspace(-2000,2000,1025,dtype=np.float32)
x,z=np.meshgrid(axis,axis)
def noise(n):
    a=rng.random((n,n)).astype('f')
    return map_coordinates(a,[(z+2000)*(n-1)/4000,(x+2000)*(n-1)/4000],order=3,mode='nearest')
macro=noise(12); detail=noise(48); fine=noise(150)
channel=220+310*np.sin(z/575)+127*np.cos(z/318)
width=92+32*np.sin(z/290)
d=abs(x-channel)-width
upland=np.clip((abs(x)-1050)/800,0,1)+np.clip((-z-1100)/800,0,1)
h=(20+31*macro+9*detail+(140+300*macro+85*detail)*upland)*np.clip(d/150,0,1)-6*np.clip(-d/25,0,1)
for i,(cx,cz) in enumerate(sites):
    weight=np.clip((200-np.hypot(x-cx,z-cz))/75,0,1)
    h=h*(1-weight)+(8 if i==6 else 14)*weight
field=np.sin(np.floor((x+.28*z)/95)*12.7+np.floor(z/85)*4.3)
grass=np.stack([83+19*macro+12*field,94+21*macro+9*field,63+17*macro+5*field],-1)
rock=np.array([117,119,110]); slope=np.hypot(*np.gradient(h,4000/1024))
w=np.clip(upland*.5+slope*.9-.15,0,.95)[...,None]
color=grass*(1-w)+rock*w
shore=np.clip((23-abs(d))/25,0,1)[...,None]
color=color*(1-shore)+np.array([155,145,106])*shore
color+=(17*(fine-.5)+14*(detail-.5)+rng.normal(0,3,h.shape))[...,None]
Image.fromarray(np.uint8(np.clip(color,0,255))).save(root/'valley.jpg',quality=92)
n=193
ix=np.linspace(0,1024,n).round().astype(int)
H=h[np.ix_(ix,ix)]
with (root/'valley.obj').open('w') as f:
    f.write('o Kestrel_Valley\ns 1\n')
    for j in range(n):
        for i in range(n):f.write(f'v {axis[ix[i]]:.2f} {H[j,i]:.2f} {axis[ix[j]]:.2f}\n')
    for j in range(n):
        for i in range(n):f.write(f'vt {ix[i]/1024:.6f} {1-ix[j]/1024:.6f}\n')
    for j in range(n-1):
        for i in range(n-1):
            a=j*n+i+1;b=a+1;c=a+n;e=c+1
            f.write(f'f {a}/{a} {c}/{c} {b}/{b}\nf {b}/{b} {c}/{c} {e}/{e}\n')
import json
trees=[]
for _ in range(7000):
    i,j=rng.integers(2,1022,size=2)
    px,pz=float(axis[i]),float(axis[j])
    if h[j,i]<7 or min(np.hypot(px-cx,pz-cz) for cx,cz in sites)<110:continue
    if fine[j,i] + macro[j,i]<.95:continue
    trees.append([round(px,1),round(float(h[j,i]),1),round(pz,1),round(rng.uniform(.8,2.3),2)])
(root/'trees.json').write_text(json.dumps(trees))
