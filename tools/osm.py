# direct OSM API, subdividing, polite, sequential; args: w s e n out step
import json,sys,time,urllib.request as u,urllib.error
w0,s0,e0,n0=map(float,sys.argv[1:5]);out=sys.argv[5];st=float(sys.argv[6]);N={};W={};R={}
def get(w,s,e,n,d=0):
    try: r=json.load(u.urlopen(u.Request(f'https://api.openstreetmap.org/api/0.6/map.json?bbox={w:.6f},{s:.6f},{e:.6f},{n:.6f}',headers={'User-Agent':'port-sim-tool/1.0'}),timeout=60))['elements']
    except urllib.error.HTTPError as x:
        if x.code not in(400,509) or d>int(sys.argv[7]): print('skip',w,s,e,n,x.code,flush=True);return
        m,c=(s+n)/2,(w+e)/2
        for q in((w,s,c,m),(c,s,e,m),(w,m,c,n),(c,m,e,n)): get(*q,d+1)
        return
    for x in r: {'node':N,'way':W,'relation':R}[x['type']][x['id']]=x
    time.sleep(.5)
import numpy as np
for x in np.arange(w0,e0-1e-9,st):
    for y in np.arange(s0,n0-1e-9,st): get(x,y,min(x+st,e0),min(y+st,n0))
json.dump(dict(n=list(N.values()),w=list(W.values()),r=list(R.values())),open(out,'w'));print(out,len(N),len(W),len(R))
