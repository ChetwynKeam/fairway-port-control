"""Finds clear Sentinel-2 scenes → s2.json. usage: scenes.py <west> <south> <east> <north>"""
import json,urllib.request as u,sys
PC='https://planetarycomputer.microsoft.com/api/'
def ask(x,b=None): return json.load(u.urlopen(u.Request(x,data=b and json.dumps(b).encode(),headers={'Content-Type':'application/json','User-Agent':'port-sim-tool/1.0'}),timeout=60))
box=[float(v) for v in sys.argv[1:5]]
f=ask(PC+'stac/v1/search',dict(collections=['sentinel-2-l2a'],bbox=box,datetime='2023-04-01T00:00:00Z/2026-10-30T00:00:00Z',query={'eo:cloud_cover':{'lt':6}},sortby=[{'field':'eo:cloud_cover','direction':'asc'}],limit=200))['features']
for x in f[:40]: print(x['id'],x['properties']['eo:cloud_cover'],[round(b,2) for b in x['bbox']])
json.dump(f,open('s2.json','w'));print(len(f))
