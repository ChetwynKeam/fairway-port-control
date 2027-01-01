"""Breakwaters, piers and other narrow land as outlines, so the chart can draw them at any zoom. Adds GEO.walls to <id>.geo.js.
usage: walls.py <geo dir> <geo.js>   (land0.npy is ground.py's closest land mask: level 0 of the tiles)"""
import json,re,sys,numpy as np,cv2
G,F=sys.argv[1]+'/',sys.argv[2]; land=np.load(G+'land0.npy').astype(np.uint8); pid=re.search(r'(\w+)\.geo\.js',F)[1]
L=json.load(open(__file__.rsplit('/',1)[0]+f'/ports/{pid}.json'))['levels'][0]; k=4; r=L['res']*k
h,w=land.shape; m=(land.reshape(h//k,k,w//k,k).mean((1,3))>.35).astype(np.uint8); d=int(60/r)|1
thin=m & ~cv2.dilate(cv2.morphologyEx(cv2.copyMakeBorder(m,d,d,d,d,cv2.BORDER_REPLICATE),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(d,d)))[d:-d,d:-d],np.ones((3,3),np.uint8),iterations=0)
out=[]
for c in cv2.findContours(thin,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
    (_,_),(a,b),_=cv2.minAreaRect(c)
    if max(a,b)*r<90: continue
    p=cv2.approxPolyDP(c,1.1,True)[:,0]
    if len(p)>2: out.append([[round(L['x0']+(x+.5)*r),round(L['y0']-(y+.5)*r)] for x,y in p.tolist()])
s=re.sub(r'\n?GEO\.walls = .*;\n?','',open(F).read()).rstrip('\n'); open(F,'w').write(s+'\nGEO.walls = '+json.dumps(out,separators=(',',':'))+';\n'); print(len(out),'outlines',sum(map(len,out)),'points')
