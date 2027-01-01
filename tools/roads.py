"""The port's road network from OpenStreetMap: junctions, one-way streets, border and check-in booths, assembly lanes and the way to each berth.
usage: roads.py <port> <geo dir> <out.js>   appends const ROADS to the port's geo file"""
import json,math,sys,os,heapq,collections
cfg=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ports',sys.argv[1]+'.json'))); R=cfg['roads']; X0,Y0,X1,Y1=R['box']
LA,LO=cfg['lat0'],cfg['lon0']; K=111120; C=math.cos(math.radians(LA)); d=json.load(open(f'{sys.argv[2]}/{sys.argv[1]}.json'))
P={n['id']:((n['lon']-LO)*K*C,(n['lat']-LA)*K) for n in d['n']}; T={n['id']:n.get('tags',{}) for n in d['n']}
adj=collections.defaultdict(dict); deg=collections.Counter(); W=[]
for w in d['w']:
    t=w.get('tags',{}); h=t.get('highway')
    if not h or h in('footway','path','steps','cycleway','pedestrian','track','proposed','construction') or t.get('access')=='no': continue
    n=[i for i in w['nodes'] if i in P and X0<P[i][0]<X1 and Y0<P[i][1]<Y1]
    if len(n)<2: continue
    o=t.get('oneway'); rb=t.get('junction')=='roundabout'; W.append((w,n))
    for a,b in zip(n,n[1:]):
        L=math.dist(P[a],P[b]); k=3.0 if t.get('service')=='parking_aisle' else 1
        if o!='-1': adj[a][b]=L*k
        if o not in('yes','1') and not rb: adj[b][a]=L*k
        elif o=='-1': adj[b][a]=L*k
def dij(s,rev=False,goal=None):
    G=adj
    if rev:
        G=collections.defaultdict(dict)
        for a in adj:
            for b,l in adj[a].items(): G[b][a]=l
    D={s:0}; pv={}; h=[(0,s)]
    while h:
        c,u=heapq.heappop(h)
        if c>D[u]: continue
        for v,l in G[u].items():
            if c+l<D.get(v,1e18): D[v]=c+l; pv[v]=u; heapq.heappush(h,(c+l,v))
    return D,pv
near=lambda x,y,f=lambda i:True:min((i for i in adj if f(i)),key=lambda i:math.dist(P[i],(x,y)))
berth={T[i]['name'].split()[-1]:i for i in P if T[i].get('amenity')=='ferry_terminal' and T[i].get('name','').startswith(cfg['name']+' ') and i in adj}
pick=lambda q:[near(*p) for p in q]
IN=pick(R['in']); EX=pick(R['out']); BD=pick(R['border'])
gates=[i for i in adj if T[i].get('barrier')=='lift_gate']; CK={k:sorted([i for i in gates if x0<P[i][0]<x1 and y0<P[i][1]<y1],key=lambda i:P[i][0]) for k,(x0,y0,x1,y1) in R['checkin'].items()}
fin=[dij(i) for i in IN]; fb=[dij(b) for b in BD]; mid=CK[next(iter(CK))]
for i,(D,_) in zip(IN,fin): print('in',P[i],'border',[round(D.get(b,-1)) for b in BD])
for k,v in CK.items(): print('checkin',k,len(v),[round(fb[0][0].get(c,-1)) for c in v])
CK={k:[c for c in v if c in fb[0][0]] for k,v in CK.items()}
fc=dij(CK[next(iter(CK))][len(CK[next(iter(CK))])//2])[0]; rb={b:dij(n,True)[0] for b,n in berth.items()}; rx=dij(EX[0],True)[0]
for b,n in berth.items(): print('berth',b,'exit',[round(dij(n)[0].get(x,-1)) for x in EX])
LN=[]
for w,n in W:
    t=w['tags']; L=sum(math.dist(P[a],P[b]) for a,b in zip(n,n[1:]))
    if t.get('service')!='parking_aisle' or L<45 or t.get('oneway')!='yes': continue
    a,z=n[0],n[-1]
    if a not in fc or not any(z in r for r in rb.values()): continue
    if any(T[i].get('barrier') for i in n): continue
    LN.append(dict(a=a,b=z,n=n,L=round(L),to={b:round(r[z]) for b,r in rb.items() if z in r and r[z]<900},x=round(sum(P[i][0] for i in n)/len(n)),ref=t.get('ref') or t.get('name') or ''))
LN.sort(key=lambda l:l['x']); print(len(LN),'lanes',collections.Counter(min(l['to'],key=l['to'].get) for l in LN if l['to']))
# keep only the streets that some vehicle can use
src=set(); rev=[dij(x,True)[0] for x in EX]+list(rb.values()); fwd=[f[0] for f in fin]+[dij(n)[0] for n in berth.values()]
keep=[i for i in adj if any(i in f for f in fwd) and any(i in r for r in rev)]; ix={n:k for k,n in enumerate(keep)}
E=[[ix[a],ix[b],round(l/math.dist(P[a],P[b])) if P[a]!=P[b] else 1] for a in keep for b,l in adj[a].items() if b in ix]
o=dict(nodes=[[round(P[n][0],1),round(P[n][1],1)] for n in keep],edges=[x for e in E for x in e],**{'in':[ix[i] for i in IN],'out':[ix[i] for i in EX],'border':[ix[i] for i in BD]},checkin={k:[ix[i] for i in v if i in ix] for k,v in CK.items()},berth={b:ix[n] for b,n in berth.items()},
 lanes=[dict(a=ix[l['a']],b=ix[l['b']],L=l['L'],x=l['x'],to=l['to'],ref=l['ref']) for l in LN if l['a'] in ix and l['b'] in ix and l['to']])
js=open(sys.argv[3]).read().split('const ROADS=')[0]; open(sys.argv[3],'w').write(js+'const ROADS='+json.dumps(o,separators=(',',':'))+';\n'); print(len(keep),'nodes',len(E),'edges',len(o['lanes']),'lanes kept',os.path.getsize(sys.argv[3]))
