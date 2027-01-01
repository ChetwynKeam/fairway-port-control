"""Clear-day Sentinel-2 colours for one box → <name>.npz. usage: sat.py <near|wide> <metres per pixel> <x0> <y0> <w> <h> <days> <port> <s2.json>"""
import json,os,numpy as np,rasterio,concurrent.futures as cf,urllib.request as u,sys,math
from rasterio.vrt import WarpedVRT; from rasterio.transform import from_bounds; from rasterio.enums import Resampling
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='30',GDAL_HTTP_MAX_RETRY='3',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
name,res,x0,y0,w,h,n=sys.argv[1],*map(float,sys.argv[2:8]);n=int(n)
cfg=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ports',sys.argv[8]+'.json')));LA,LO=cfg['lat0'],cfg['lon0'];K=111120;C=math.cos(math.radians(LA))
box=(LO+x0/K/C,LA+(y0-h)/K,LO+(x0+w)/K/C,LA+y0/K);W,H=int(w/res),int(h/res)
tok=json.load(u.urlopen('https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-2-l2a'))['token']
f=[x for x in json.load(open(sys.argv[9])) if 4<=int(x['properties']['datetime'][5:7])<=9]
days={}
for x in f: days.setdefault(x['properties']['datetime'][:10],{})[x['id'].split('_')[4]]=x   # one per tile per day
def cov(xs):
  g=np.zeros((20,20),bool);X,Y=np.meshgrid(np.linspace(box[0],box[2],20),np.linspace(box[1],box[3],20))
  for x in xs:
    b=x['bbox'];g|=(X>b[0])&(X<b[2])&(Y>b[1])&(Y<b[3])
  return g.mean()
ds=sorted(days,key=lambda d:(-round(cov(days[d].values()),1),np.mean([x['properties']['eo:cloud_cover'] for x in days[d].values()])))[:n]
print(ds,[round(cov(days[d].values()),2) for d in ds],flush=True)
def one(a):
  x,b=a
  try:
    with rasterio.open(x['assets'][b]['href']+'?'+tok) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(*box,W,H),width=W,height=H,resampling=Resampling.cubic if res<=10 else Resampling.average) as v: return v.read(1)
  except Exception as e: print('err',e,flush=True);return np.zeros((H,W),np.uint16)
jobs=[(d,b,x) for d in ds for b in('B04','B03','B02','B08') for x in days[d].values()]
out={(d,b):np.zeros((H,W),np.uint16) for d in ds for b in('B04','B03','B02','B08')}
with cf.ThreadPoolExecutor(12) as ex:
  for (d,b,x),r in zip(jobs,ex.map(one,[(x,b) for d,b,x in jobs])): o=out[d,b];o[o==0]=r[o==0]
np.savez_compressed(name+'.npz',a=np.stack([np.dstack([out[d,b] for b in('B04','B03','B02','B08')]) for d in ds]),d=ds);print('done')
