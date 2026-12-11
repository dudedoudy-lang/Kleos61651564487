# find every framed cell of the two gridded plates and number them
import json,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import sys,os; sys.path.append(os.path.dirname(os.path.abspath(__file__))); from load import gray
FILES={'A':'plates/plate-A.png','B':'plates/plate-B.png'}
cells=[]
for key,f in FILES.items():
    im=gray(f); g=np.asarray(im,float); print(key,im.size)
    d=g<236
    lines=nd.binary_opening(d,np.ones((1,75)))|nd.binary_opening(d,np.ones((72,1)))
    lab,n=nd.label(~nd.binary_dilation(lines,iterations=1))
    found=[]
    for i,sl in enumerate(nd.find_objects(lab),1):
        ys,xs=sl; w,h=xs.stop-xs.start,ys.stop-ys.start
        if 80<w<330 and 70<h<200 and (lab[sl]==i).sum()>.3*w*h: found.append((ys.start,xs.start,xs.stop,ys.stop))
    found.sort(key=lambda c:(c[1]>g.shape[1]//2-5,round(c[0]/40),c[1]))
    sheet=gray(f).convert('RGB'); dr=ImageDraw.Draw(sheet)
    for j,(y0,x0,x1,y1) in enumerate(found):
        cid=f'{key}{j}'; cells.append((cid,key,x0,y0,x1,y1)); dr.rectangle([x0,y0,x1,y1],outline=(255,0,0)); dr.rectangle([x0,y0,x0+34,y0+14],fill=(255,255,0)); dr.text((x0+3,y0+2),cid,fill=(0,0,0))
    sheet.save(f'data/cells_{key}.png'); print(len(found))
json.dump({'files':FILES,'cells':cells},open('data/cells.json','w'))
