# turn chosen cells into "printable" engravings: tinted ink on pure white, drawn on the map with multiply
import json,base64,io,sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
sys.path.append(os.path.dirname(os.path.abspath(__file__))); from load import gray
J=json.load(open('data/cells.json')); PL={k:gray(f) for k,f in J['files'].items()}
CELL={c[0]:c[1:] for c in J['cells']}; CELL['Aw']=['A',12,869,170,1006]
# top and bottom of every row of frames, read on the plates (left half, right half)
ROWS={('A',0):[(10,162),(168,305),(311,453),(458,594),(600,727),(733,863),(869,1006)],('A',1):[(10,170),(175,328),(334,456),(461,589),(595,726),(732,864),(869,1007)],
      ('B',0):[(9,159),(162,295),(298,430),(434,569),(573,693),(697,806),(810,902),(906,1008)],('B',1):[(9,164),(168,305),(309,447),(451,591),(595,715),(718,858),(861,1008)]}
for n,(key,x0,y0,x1,y1) in list(CELL.items()):
    t,b=min(ROWS[(key,int(x0>765))],key=lambda r:abs((r[0]+r[1])/2-(y0+y1)/2)); CELL[n]=[key,x0,t,x1,b]
SEA='A5 A4 A31 A16 A20 A41 A11 A21 A9 A6 B32 A7 A17 B4 A13 B34'.split(); SHIP='Aw B31 A0 A2'.split()
LAND='B6 B15 B24 A55 A29 A28 B26 A39 B45 B16 B10 A42 A46 B54 B12 A35 A44 B5 B28 A43 B52 A53'.split()
out={}
for n in SEA+SHIP+LAND:
    key,x0,y0,x1,y1=CELL[n]; kind='land' if n in LAND else 'sea'
    c=PL[key].crop((x0+1,y0+3,x1-(4 if n=='B52' else 1),y1-2)); S=3
    c=c.resize((c.width*S,c.height*S),Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2,percent=90,threshold=2))
    v=np.clip((np.asarray(c,float)-38)/(236-38),0,1)**.92
    H,W=v.shape; yy,xx=np.mgrid[0:H,0:W]
    edge=np.clip(np.minimum.reduce([xx,yy,W-1-xx,H-1-yy])/(2*S),0,1)
    for lines,length in ((v.T,H),(v,W)):                                # wipe whatever is left of the frame
        for i in list(range(0,6*S))+list(range(len(lines)-6*S,len(lines))):
            if (lines[i]<.93).mean()>.88: lines[i]=1
    ink=(1-v)*edge
    ys,xs=np.where(ink>.12); a,b,cc,d=xs.min(),ys.min(),xs.max()+1,ys.max()+1; ink=ink[b:d,a:cc]
    if n=='Aw':                                   # the whirlpool melts into the sea on all sides
        h,w=ink.shape; y,x=np.mgrid[0:h,0:w]; r=np.hypot((x-w/2)/(w/2),(y-h/2)/(h/2)); ink*=np.clip((1.04-r)/.3,0,1)
    if n=='B54':                                  # this one comes with a slab of ground: let it die away
        h,w=ink.shape; x=np.arange(w)/w; ink*=np.clip(np.minimum(x,1-x)/.2,0,1)[None,:]
    ink[ink<.05]=0
    col=np.array((62,43,20) if kind=='land' else (44,45,30),float)
    rgb=255-(255-col)*ink[...,None]
    im=Image.fromarray(rgb.astype(np.uint8),'RGB')
    bio=io.BytesIO(); im.save(bio,'WEBP',quality=80,method=3)
    out[n]=[im.width,im.height,'data:image/webp;base64,'+base64.b64encode(bio.getvalue()).decode()]
json.dump(out,open('data/sprites.json','w')); print(len(out),sum(len(v[2]) for v in out.values())//1024,'KB')
