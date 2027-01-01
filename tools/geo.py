"""Navigation data for a port from OpenStreetMap and the land mask of ground.py → src/geo.js. usage: geo.py <port> <geo dir> <out.js>"""
import json,math,sys,numpy as np,cv2,base64,zlib,glob,rasterio
from rasterio.vrt import WarpedVRT; from rasterio.transform import from_bounds
import os as _os
cfg=json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'ports',sys.argv[1]+'.json'))); G=sys.argv[2]+'/'; LA,LO=cfg['lat0'],cfg['lon0']; K=111120; C=math.cos(math.radians(LA)); xy=lambda la,lo:[round((lo-LO)*K*C),round((la-LA)*K)]
N,W,P={}, {}, {}
for f in cfg['osm']:
    d=json.load(open(G+f+'.json')); N.update({n['id']:n for n in d['n']}); W.update({w['id']:w for w in d['w']})
ll=lambda i:xy(N[i]['lat'],N[i]['lon'])
marks=[]
for n in N.values():
    t=n.get('tags',{}); s=t.get('seamark:type','')
    if not s.startswith(('buoy','light','landmark','beacon')): continue
    x,y=xy(n['lat'],n['lon']); L=lambda k:t.get('seamark:light:'+k) or t.get('seamark:light:1:'+k)
    c=L('character'); m=dict(x=x,y=y,k=s.replace('buoy_',''),n=t.get('seamark:name') or t.get('name') or '',cat=t.get(f'seamark:{s}:category',''),col=t.get(f'seamark:{s}:colour',''))
    if c: m.update(ch=c,lc=(L('colour') or 'white'),g=int(float(L('group') or 1)),p=float(L('period') or 0))
    if t.get('man_made')=='lighthouse': m['lh']=1
    marks.append(m)
def way(i): return [ll(n) for n in W[i]['nodes'] if n in N]
T=cfg['tss']; tss={k:([way(i) for i in v] if isinstance(v,list) else way(v)) for k,v in T.items()}
def rle(m):        # bits as run lengths, deflated
    return base64.b64encode(zlib.compress(np.packbits(m.astype(np.uint8)).tobytes(),9)).decode()
land=np.load(G+'land0.npy'); h,w=land.shape; l4=land.reshape(h//8,8,w//8,8).mean((1,3))>.5          # 4 m
wet3=np.load(G+'wet3.npy'); lw=(~wet3)[:wet3.shape[0]//3*3,:wet3.shape[1]//3*3]; lw=lw.reshape(lw.shape[0]//3,3,lw.shape[1]//3,3).mean((1,3))>.5   # 90 m
# depths below chart datum: surf-zone survey, metres ODN; chart datum at Dover is 3.67 m below ODN
H,Wd=96,128; box=(LO-2048/K/C,LA-1536/K,LO+2048/K/C,LA+1536/K); o=np.full((H,Wd),np.nan)
for f in glob.glob(G+'x/surfzone*/*.tif'):
    with rasterio.open(f) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(*box,Wd,H),width=Wd,height=H) as v: a=v.read(1,masked=True).filled(np.nan); o=np.where(np.isnan(o),a,o)
0 and print('depth cover',np.isfinite(o).mean(),np.nanmin(o)); 
for y in range(0,0): print(' '.join('  . ' if np.isnan(v) else f'{v:4.0f}' for v in o[y,::6]))
js=dict(marks=marks,tss=tss,mask=dict(x0=-2048,y0=1536,res=4,w=w//8,h=h//8,z=rle(l4)),wide=dict(x0=-9000,y0=20000,res=90,w=lw.shape[1],h=lw.shape[0],z=rle(lw)),
 moor=[xy(n['lat'],n['lon']) for n in N.values() if n.get('tags',{}).get('seamark:type')=='mooring'])
open(sys.argv[3],'w').write('const GEO='+json.dumps(js,separators=(',',':'),ensure_ascii=False)+';\n'); import os; print(os.path.getsize(sys.argv[3]))
