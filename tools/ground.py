"""Ground tiles for a port: satellite and drawn map, same grid.
Satellite = Sentinel-2 colours (median of clear days) + Environment Agency 1 m LIDAR relief and shadows + OpenStreetMap outlines.
usage: ground.py <port> <geo dir> <out dir>   geo dir holds <port>.json (OSM), near.npz, wide.npz (sat.py) and x/ (unzipped LIDAR)"""
import json,math,sys,os,glob,numpy as np,cv2,rasterio,cairo,concurrent.futures as cf
from rasterio.vrt import WarpedVRT; from rasterio.transform import from_bounds; from rasterio.enums import Resampling
cfg=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ports',sys.argv[1]+'.json'))); G,OUT=sys.argv[2]+'/',sys.argv[3]+'/'; LA,LO=cfg['lat0'],cfg['lon0']; K=111120; C=math.cos(math.radians(LA)); T=512
xy=lambda la,lo:((lo-LO)*K*C,(la-LA)*K)
LV=cfg['levels']
rng=np.random.default_rng(4)
# ── satellite colours
def sat(name,q):        # the q-th percentile over the clear days, by rows of pixels (gaps sorted to the end)
    f=G+name+'_mid.npy'
    if os.path.exists(f): return np.load(f)
    a=np.load(G+name+'.npz')['a']; a=a[[(x[::9,::9]>0).mean()>.3 for x in a]]; o=np.zeros(a.shape[1:],np.float32)
    for y in range(0,a.shape[1],200):
        b=a[:,y:y+200].astype(np.float32); ok=b.min(-1)>0; lum=np.where(ok,b[...,:3].sum(-1),1e9); i=np.argsort(lum,0); n=ok.sum(0); k=np.clip((n-1)*q/100,0,None).round().astype(int)
        j=np.take_along_axis(i,k[None],0); o[y:y+200]=np.take_along_axis(b,j[...,None],0)[0]
    o=np.clip((o-1000)/10000,0,1); np.save(f,o); return o
def tone(a,ex=2.6): return np.clip(np.clip(a[...,:3]*ex,0,1)**(1/2.2)*255,0,255)
def seacol(h,w,img,wet):
    # open water: what the satellite sees, smoothed, pulled towards one calm blue-green, so wakes and ships go
    s=img.copy(); s[~wet]=np.array([52,86,104]); s=cv2.medianBlur(np.uint8(s),5).astype(np.float32); s=cv2.GaussianBlur(s,(0,0),6)
    return s*.35+np.array([40,82,104],np.float32)*.65
def grain(h,w,s,amp): n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),s); return n/n.std()*amp
# ── OSM
D=json.load(open(G+sys.argv[1]+'.json')); N={n['id']:xy(n['lat'],n['lon']) for n in D['n']}; WY={w['id']:w for w in D['w']}
pts=lambda w:[N[i] for i in w['nodes'] if i in N]
ways=[(w.get('tags',{}),pts(w),w['nodes'][0]==w['nodes'][-1]) for w in D['w']]
def rings(r,role='outer'):
    seg=[list(WY[m['ref']]['nodes']) for m in r['members'] if m['type']=='way' and m['ref'] in WY and (m['role'] or 'outer')==role]; out=[]
    while seg:
        a=seg.pop()
        go=True
        while a[0]!=a[-1] and go:
            go=False
            for i,b in enumerate(seg):
                if b[0]==a[-1]: a+=b[1:]
                elif b[-1]==a[-1]: a+=b[::-1][1:]
                else: continue
                seg.pop(i); go=True; break
        out.append([N[i] for i in a if i in N])
    return out
areas=[(t,[p]) for t,p,c in ways if c and len(p)>2]+[(r.get('tags',{}),rings(r)+[q for q in rings(r,'inner')]) for r in D['r'] if r.get('tags',{}).get('type')=='multipolygon']
def water_mask(L):
    """land (1) and water (0): the coastline's lines flooded from the open sea, then the piers and docks laid over"""
    w,h,r=int(L['w']/L['res']),int(L['h']/L['res']),L['res']; P=lambda p:np.int32([[round((x-L['x0'])/r),round((L['y0']-y)/r)] for x,y in p])
    m=np.zeros((h+2,w+2),np.uint8); im=np.zeros((h,w),np.uint8)
    for t,p,c in ways:
        if t.get('natural')=='coastline': cv2.polylines(im,[P(p)],False,255,1)
    for sx,sy in cfg['sea']:
        q=(int((sx-L['x0'])/r),int((L['y0']-sy)/r))
        if 0<=q[0]<w and 0<=q[1]<h and im[q[1],q[0]]==0: cv2.floodFill(im,m,q,128)
    land=(im!=128).astype(np.uint8)
    for t,ps in areas:
        if t.get('natural')=='water' and t.get('water')!='harbour' or t.get('waterway')=='dock' or t.get('name') in cfg['wet']: cv2.fillPoly(land,[P(p) for p in ps if len(p)>2],0)
    for t,ps in areas:
        if t.get('man_made') in('pier','quay','breakwater') and ps: cv2.fillPoly(land,[P(p) for p in ps if len(p)>2],1)
    for t,p,c in ways:
        if not c and t.get('man_made') in('pier','breakwater','groyne') and p: cv2.polylines(land,[P(p)],False,1,max(1,round(3/r)))
    return land
# ── LIDAR
def lidar(L,res):
    w,h=int(L['w']/res),int(L['h']/res); box=(LO+L['x0']/K/C,LA+(L['y0']-L['h'])/K,LO+(L['x0']+L['w'])/K/C,LA+L['y0']/K); o=np.full((h,w),np.nan,np.float32)
    for g in ('x/lidar_tiles_dsm*/*.tif','x/lidar_composite_first*/*.tif','x/lidar_composite_dtm*/*.tif'):
        for f in sorted(glob.glob(G+g)):
            with rasterio.open(f) as d,WarpedVRT(d,crs='EPSG:4326',transform=from_bounds(*box,w,h),width=w,height=h,resampling=Resampling.bilinear) as v: a=v.read(1,masked=True).filled(np.nan)
            a[(a<-5)|(a>400)]=np.nan; o=np.where(np.isnan(o),a,o)
    return np.nan_to_num(o,nan=0)
def relief(z,res):
    gy,gx=np.gradient(z,res); az,el=math.radians(200),math.radians(42)      # low sun from the south
    sx,sy=math.sin(az),-math.cos(az); nz=1/np.sqrt(gx*gx*.6+gy*gy*.6+1); sh=np.clip((-gx*.77*sx-gy*.77*sy)*nz*math.cos(el)+nz*math.sin(el),0,1)/math.sin(el)
    cast=np.zeros_like(z); 
    for k in range(1,int(60/res)):
        M=np.float32([[1,0,-sx*k],[0,1,-sy*k]]); q=cv2.warpAffine(z,M,(z.shape[1],z.shape[0]),borderMode=cv2.BORDER_REPLICATE)
        cast=np.maximum(cast,np.clip((q-k*res*math.tan(el)-z)/.8,0,1))
    return np.clip(sh,.35,1.5),cast
WIDTH={'motorway':12,'trunk':11,'primary':10,'secondary':9,'tertiary':8,'residential':6.5,'unclassified':6.5,'service':4,'living_street':6,'pedestrian':5,'footway':1.6,'path':1.4,'steps':1.6,'cycleway':2,'track':3,'trunk_link':8,'primary_link':7}
def surf(L,dr):       # a cairo canvas over the level, in metres
    w,h=int(L['w']/L['res']),int(L['h']/L['res']); s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); c=cairo.Context(s); c.scale(1/L['res'],-1/L['res']); c.translate(-L['x0'],-L['y0']); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); dr(c); s.flush()
    a=np.ndarray((h,w,4),np.uint8,s.get_data())[...,[2,1,0,3]].astype(np.float32); return a[...,:3],a[...,3:]/255
def path(c,ps,close=True):
    c.new_path()
    for p in ps:
        if len(p)<2: continue
        c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]
        if close: c.close_path()
def col(c,r,g,b,a=1): c.set_source_rgba(r/255,g/255,b/255,a)
def shiplike(t): return t.get('floating')=='yes'
def paint_sat(c):     # surfaces over the satellite's colours: roads, quays, roofs
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    for t,ps in areas:
        if t.get('amenity')=='parking' : path(c,ps); col(c,126,126,124,.75); c.fill()
        if t.get('leisure')=='pitch': path(c,ps); col(c,96,128,74,.6); c.fill()
        if t.get('natural')=='beach': path(c,ps); col(c,196,176,140,.75); c.fill()
    for t,ps in areas:
        if t.get('man_made') in('pier','quay','breakwater'): path(c,ps); col(c,*((188,178,158) if shiplike(t) else (176,172,162)),.92); c.fill()
    for t,p,cl in ways:
        h=t.get('highway')
        if h and len(p)>1 and t.get('tunnel')!='yes' and not t.get('area'):
            path(c,[p],False); c.set_line_width(WIDTH.get(h,3)); col(c,*((166,160,148) if h in('footway','path','steps','pedestrian') else (104,105,107)),.85 if WIDTH.get(h,3)>3 else .6); c.stroke()
        if t.get('railway')=='rail' and len(p)>1: path(c,[p],False); c.set_line_width(3); col(c,120,108,98,.8); c.stroke()
        if not cl and t.get('man_made') in('pier','breakwater','groyne') and len(p)>1: path(c,[p],False); c.set_line_width(3); col(c,182,176,162); c.stroke()
    for i,(t,ps) in enumerate(areas):
        if 'building' in t and ps:
            r=np.random.default_rng(i); big=sum(abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:])))/2 for p in ps)>900
            k=[(178,180,182),(198,198,194),(150,156,162)][r.integers(3)] if big else [(142,104,86),(126,98,86),(120,118,118),(150,122,100)][r.integers(4)]
            path(c,ps); col(c,*k,.86); c.fill()
def paint_map(c,land,L):   # the drawn map, in the style of a street map
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    F=[('landuse',{'residential':(224,223,223),'commercial':(242,218,217),'industrial':(235,219,232),'retail':(255,214,209),'grass':(205,235,176),'meadow':(205,235,176),'forest':(173,209,158),'farmland':(238,240,213),'harbour':(226,222,226),'port':(226,222,226),'allotments':(201,225,191),'cemetery':(170,203,175),'railway':(235,219,232),'recreation_ground':(223,252,226)}),('natural',{'wood':(173,209,158),'scrub':(200,215,171),'grassland':(205,235,176),'beach':(255,241,186),'shingle':(237,228,220),'cliff':(210,200,190),'bare_rock':(220,215,210)}),('leisure',{'park':(200,250,204),'pitch':(170,224,203),'garden':(205,235,176),'nature_reserve':(216,236,200),'golf_course':(222,246,192)}),('amenity',{'parking':(238,238,238),'school':(255,255,229)})]
    for k,m in F:
        for t,ps in areas:
            if t.get(k) in m and ps: path(c,ps); col(c,*m[t[k]]); c.fill()
    for t,ps in areas:
        if t.get('man_made') in('pier','quay','breakwater') and ps: path(c,ps); col(c,*((214,206,190) if shiplike(t) else (216,213,208))); c.fill_preserve(); c.set_line_width(max(.7,L['res']*.8)); col(c,150,146,140); c.stroke()
    R=[(t,p) for t,p,cl in ways if t.get('highway') and len(p)>1 and t.get('tunnel')!='yes']
    sty={'motorway':(232,146,162),'trunk':(249,178,156),'trunk_link':(249,178,156),'primary':(252,214,164),'primary_link':(252,214,164),'secondary':(247,250,191)}
    for off in (1,0):
        for t,p in R:
            h=t['highway']; w=max(WIDTH.get(h,3),L['res']*(2.2 if h in sty else 1))
            if h in('footway','path','steps','cycleway','track'):
                if off or L['res']>1: continue
                path(c,[p],False); c.set_line_width(1); c.set_dash([3,2.5]); col(c,250,128,114,.55); c.stroke(); c.set_dash([])
            else:
                if L['res']>2 and h=='service': continue
                path(c,[p],False); c.set_line_width(w+(max(1,L['res']*1.2) if off else 0)); col(c,*((168,160,156) if off else sty.get(h,(255,255,255)))); c.stroke()
    for t,p,cl in ways:
        if t.get('railway')=='rail' and len(p)>1: path(c,[p],False); c.set_line_width(max(2,L['res']*1.3)); col(c,112,112,112); c.stroke()
        if not cl and t.get('man_made') in('pier','breakwater','groyne') and len(p)>1: path(c,[p],False); c.set_line_width(3); col(c,200,196,190); c.stroke()
    for t,ps in areas:
        if 'building' in t and ps: path(c,ps); col(c,217,208,201); c.fill_preserve(); c.set_line_width(max(.5,L['res']*.5)); col(c,186,172,160); c.stroke()
    if L['res']<=2:
        c.select_font_face('DejaVu Sans'); seen=set()
        for t,p in R:
            n=t.get('name')
            if not n or n in seen or t['highway'] in('footway','path','service','steps'): continue
            ln=sum(math.dist(a,b) for a,b in zip(p,p[1:])); fs=7 if L['res']<1 else 20
            if L['res']>1 and t['highway'] not in sty: continue
            c.set_font_size(fs); tw=c.text_extents(n)[2]
            if ln<tw*1.05: continue
            i=max(range(len(p)-1),key=lambda i:math.dist(p[i],p[i+1])); a,b=p[i],p[i+1]
            if math.dist(a,b)<tw*.5: continue
            seen.add(n); an=math.atan2(b[1]-a[1],b[0]-a[0]); an=an+math.pi if abs(an)>math.pi/2 else an
            c.save(); c.translate((a[0]+b[0])/2,(a[1]+b[1])/2); c.rotate(an); c.scale(1,-1); c.move_to(-tw/2,fs*.36); c.text_path(n); col(c,255,255,255,.85); c.set_line_width(fs*.25); c.stroke_preserve(); col(c,70,62,58); c.fill(); c.restore()
SEA=np.array([170,211,223],np.float32); LAND=np.array([242,239,233],np.float32)
up=lambda a,L,S: cv2.warpAffine(a,np.float32([[L['res']/S['res'],0,(L['x0']-S['x0'])/S['res']],[0,L['res']/S['res'],(S['y0']-L['y0'])/S['res']]]),(int(L['w']/L['res']),int(L['h']/L['res'])),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
def feather(L,S,a,b,m=260):   # the edge of a level melts into the next one out
    h,w=a.shape[:2]; r=L['res']; x=np.minimum(np.arange(w),np.arange(w)[::-1])*r/m; y=np.minimum(np.arange(h),np.arange(h)[::-1])*r/m; k=np.clip(np.minimum(x[None],y[:,None]),0,1)[...,None].astype(np.float32); return a*k+b*(1-k)
def save(z,kind,a):
    os.makedirs(OUT+kind,exist_ok=True); a=np.uint8(np.clip(a,0,255)); h,w=a.shape[:2]; n=0; names=[]
    for j in range(0,h,T):
        for i in range(0,w,T):
            t=a[j:j+T,i:i+T]
            if t.shape[:2]!=(T,T): t=cv2.copyMakeBorder(t,0,T-t.shape[0],0,T-t.shape[1],cv2.BORDER_REPLICATE)
            f=f'{OUT}{kind}/{z}_{i//T}_{j//T}.webp'; cv2.imwrite(f,t[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,(64 if kind=="sat" else 72)]); n+=os.path.getsize(f); names.append(f'{i//T}_{j//T}')
    print(kind,z,len(names),n//1024,'KB',flush=True)
def main():
    wide=sat('wide',35); near=sat('near',40)
    def base(a,L):
        nir=a[...,3]; ndwi=(a[...,1]-nir)/np.maximum(a[...,1]+nir,1e-3); wet=(ndwi>.02)&(nir<.12); wet=cv2.morphologyEx(wet.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
        n,l,s,_=cv2.connectedComponentsWithStats(wet.astype(np.uint8),connectivity=4); wet=np.isin(l,[i for i in range(1,n) if s[i,4]*L['res']**2>4e4])
        dry=(~wet).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(dry); wet|=np.isin(l,[i for i in range(1,n) if s[i,4]*L['res']**2<1.5e5])   # ships left over in open water
        im=tone(a); sea=seacol(*wet.shape,im,wet); k=cv2.GaussianBlur(wet.astype(np.float32),(0,0),.7)[...,None]
        return im*(1-k)+sea*k,wet,im
    W3,wet3,_=base(wide,LV[3]); W2,wet2,im2=base(near,LV[2])
    S3=W3; M3=np.where(cv2.GaussianBlur(wet3.astype(np.float32),(0,0),.8)[...,None]>.5,SEA,LAND); 
    nd=np.clip((wide[...,3]-wide[...,0])/np.maximum(wide[...,3]+wide[...,0],.02),0,1)[...,None]; town=cv2.GaussianBlur(((nd[...,0]<.38)&~wet3).astype(np.float32),(0,0),1.5)[...,None]
    M3=np.where(wet3[...,None],SEA,LAND*(1-town)+np.array([217,214,214])*town)
    save(3,'sat',S3); save(3,'map',M3)
    b=up(S3.astype(np.float32),LV[2],LV[3]); S2=feather(LV[2],LV[3],W2,b,1500).astype(np.float32)
    nd2=np.clip((near[...,3]-near[...,0])/np.maximum(near[...,3]+near[...,0],.02),0,1); town2=cv2.GaussianBlur(((nd2<.38)&~wet2).astype(np.float32),(0,0),4)[...,None]
    wk=cv2.GaussianBlur(wet2.astype(np.float32),(0,0),1)[...,None]; M2=(LAND*(1-town2)+np.array([222,220,220])*town2)*(1-wk)+SEA*wk
    save(2,'sat',S2)
    M1b=None; prevS,prevM=S2,M2.astype(np.float32); res={}
    for z in (1,0):
        L=LV[z]; h,w=int(L['h']/L['res']),int(L['w']/L['res']); land=water_mask(L); zz=lidar(L,1 if z==0 else 2); zz=cv2.resize(zz,(w,h),interpolation=cv2.INTER_LINEAR); lk=cv2.GaussianBlur(land.astype(np.float32),(0,0),.7)[...,None]
        sh,cast=relief(np.where(land>0,np.maximum(zz,1),0).astype(np.float32),L['res'])
        # land colours only, grown over the water's edge, so no blue leaks onto quays; sea the same the other way
        k=cv2.erode((~wet2).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32); g=(cv2.GaussianBlur(im2*k[...,None],(0,0),1.1)+cv2.GaussianBlur(im2*k[...,None],(0,0),9)*.02+np.array([150,148,140])*1e-4)/(cv2.GaussianBlur(k,(0,0),1.1)+cv2.GaussianBlur(k,(0,0),9)*.02+1e-4)[...,None]
        gl=up(g.astype(np.float32),L,LV[2]); gl=np.clip(gl,0,235); sea=up(seacol(*wet2.shape,im2,wet2).astype(np.float32),L,LV[2])
        pc,pa=surf(L,paint_sat); gl=gl*(1-pa)+pc        # cairo colours are premultiplied
        gl=gl*(sh*(1-.55*cast))[...,None]+grain(h,w,.8,4)[...,None]+grain(h,w,3/L['res'],3)[...,None]
        # water: ripples, lighter shallows by the beach, a darker line at the quay walls and their shadow
        dist=cv2.distanceTransform(1-land,cv2.DIST_L2,5)*L['res']; wv=grain(h,w,1.2/L['res'],2.2)+grain(h,w,9/L['res'],1.5); sea=sea+wv[...,None]-(np.exp(-dist/3)*26)[...,None]
        sea=sea*(1-.5*cv2.GaussianBlur(cast,(0,0),1))[...,None] if z==0 else sea
        S=sea*(1-lk)+gl*lk; S=feather(L,LV[2],S,up(prevS,L,LV[z+1]),300).astype(np.float32); save(z,'sat',S); prevS=S
        mc,ma=surf(L,lambda c:paint_map(c,land,L)); m=(LAND*(1-ma)+mc); 
        k2=np.maximum(lk,0); m=SEA*(1-k2)+m*k2; edge=cv2.morphologyEx(land,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))[...,None]; m=np.where(edge>0,m*.8,m); m=feather(L,LV[2],m,up(M2.astype(np.float32),L,LV[2]),120); save(z,'map',m); res[z]=(m,S)
        if z==1:
            f=cv2.resize(m.astype(np.float32),None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA); x,y=int((L['x0']+6000)/5),int((6000-L['y0'])/5); M2=M2.copy(); M2[y:y+f.shape[0],x:x+f.shape[1]]=f; save(2,'map',M2)
        if z==0: np.save(G+'land0.npy',land); np.save(G+'dsm0.npy',zz.astype(np.float32))
        else: np.save(G+'land1.npy',land)
    np.save(G+'wet3.npy',wet3); np.save(G+'wet2.npy',wet2)
    p=lambda a,n:cv2.imwrite(G+n,np.uint8(np.clip(a,0,255))[...,::-1])
    p(cv2.resize(res[0][1],None,fx=.2,fy=.2,interpolation=cv2.INTER_AREA),'p_sat0.png'); p(res[0][1][1200:2700,4200:6200],'p_satE.png'); p(cv2.resize(res[0][0],None,fx=.2,fy=.2,interpolation=cv2.INTER_AREA),'p_map0.png'); p(S3,'p_sat3.png'); p(cv2.resize(S2,None,fx=.5,fy=.5),'p_sat2.png')
main()
