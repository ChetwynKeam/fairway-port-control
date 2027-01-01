"""Joins a port's 512 px tiles into 2048 px sheets, for hosts that take few files. usage: sheets.py <port> <out dir>"""
import sys,json,math,pathlib
from PIL import Image
root=pathlib.Path(__file__).parent; port,out=sys.argv[1],pathlib.Path(sys.argv[2]); src=root.parent/'docs'/port/'tiles'; N=0
LV=json.load(open(root/'ports'/f'{port}.json'))['levels']
for kind in('sat','map'):
    (out/kind).mkdir(parents=True,exist_ok=True); T={tuple(map(int,f.stem.split('_'))):f for f in (src/kind).glob('*.webp')}
    for L in range(len(LV)):
        I=max(i for l,i,j in T if l==L)+1; J=max(j for l,i,j in T if l==L)+1
        for a in range(math.ceil(I/4)):
            for b in range(math.ceil(J/4)):
                S=Image.new('RGBA',(2048,2048),(0,0,0,0))
                for i in range(4):
                    for j in range(4):
                        f=T.get((L,a*4+i,b*4+j))
                        if f: S.paste(Image.open(f).convert('RGBA'),(i*512,j*512))
                S.save(out/kind/f'{L}_{a}_{b}.webp',quality=86,method=4); N+=1
print(N,'sheets')
