"""Draws the museum's relief map of Pakistan and its outline.

    python tools/museum/make_map.py work-folder

Downloads what it needs into work-folder, then writes map.webp, map-large.webp and
map.json into assets/museum/. Needs numpy, pillow and shapely.

Outline: Natural Earth's Pakistan view (which includes Jammu and Kashmir) joined with
Aksai Chin. The Shaksgam valley is not included.
Terrain: Mapzen Terrain Tiles (SRTM, GMTED2010, ETOPO1).
"""
import json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import MultiPolygon, Polygon, mapping, shape
from shapely.ops import unary_union

if len(sys.argv) < 2: sys.exit(__doc__)
S = sys.argv[1]; os.makedirs(S, exist_ok=True)
OUT = str(Path(__file__).resolve().parents[2] / 'assets' / 'museum')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
for name, src in (('pak', 'ne_10m_admin_0_countries_pak'), ('disp', 'ne_10m_admin_0_disputed_areas'), ('riv', 'ne_10m_rivers_lake_centerlines')):
    f = f'{S}/{name}.geojson'
    if not os.path.exists(f): urllib.request.urlretrieve(NE + src + '.geojson', f)

pak = [f for f in json.load(open(S + '/pak.geojson', encoding='utf-8'))['features'] if f['properties']['ADMIN'] == 'Pakistan'][0]
extra = {f['properties'].get('BRK_NAME'): shape(f['geometry']).buffer(0) for f in json.load(open(S + '/disp.geojson', encoding='utf-8'))['features']}
u = unary_union([shape(pak['geometry']).buffer(0), extra['Aksai Chin'], extra['Demchok']]).buffer(.012, join_style=2).buffer(-.012, join_style=2)
pak['geometry'] = mapping(MultiPolygon([Polygon(p.exterior) for p in (u.geoms if u.geom_type == 'MultiPolygon' else [u]) if p.area > .0005]))
json.dump({'type': 'FeatureCollection', 'features': [pak]}, open(S + '/pak2.geojson', 'w'))


def draw(Z):
    N=256*2**Z
    def px(lng,lat): return ((lng+180)/360*N, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*N)
    x0,y0=[int(v) for v in px(59.6,37.9)]; x1,y1=[int(v) for v in px(81.6,22.9)]; W,H=x1-x0,y1-y0
    def tile(t):
        f=f'{S}/t{Z}_{t[0]}_{t[1]}.png'
        if not os.path.exists(f):
            d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=30).read(); open(f,'wb').write(d)
        return t,np.asarray(Image.open(f).convert('RGB')).astype(float)
    ts=[(x,y) for x in range(x0//256,x1//256+1) for y in range(y0//256,y1//256+1)]
    big=np.zeros(((y1//256-y0//256+1)*256,(x1//256-x0//256+1)*256))
    with ThreadPoolExecutor(8) as ex:
        for (tx,ty),a in ex.map(tile,ts):
            r,c=(ty-y0//256)*256,(tx-x0//256)*256; big[r:r+256,c:c+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    E=big[y0%256:y0%256+H,x0%256:x0%256+W]
    d=json.load(open(S+'/pak2.geojson',encoding='utf-8'))
    g=[f for f in d['features'] if f['properties']['ADMIN']=='Pakistan'][0]['geometry']
    polys=[p[0] for p in g['coordinates'] if max(c[1] for c in p[0])>23.5]
    P=[[(a-x0,b-y0) for a,b in (px(*c[:2]) for c in p)] for p in polys]
    m=Image.new('L',(W*2,H*2)); dr=ImageDraw.Draw(m)
    for p in P: dr.polygon([(a*2,b*2) for a,b in p],fill=255)
    mask=np.asarray(m.resize((W,H),Image.LANCZOS))/255.
    e=np.maximum(E,0); gy,gx=np.gradient(e*(0.0021 if Z==7 else 0.0042)); n=np.sqrt(gx**2+gy**2+1)
    k=(-gx*-.6-gy*-.6*-1*-1+0.55)/n; L=np.clip((gx*.62+gy*.62+.62)/n,0,1.25)
    stops=[(0,(58,50,38)),(150,(74,62,44)),(600,(112,82,50)),(1500,(150,96,58)),(3000,(158,118,88)),(4600,(190,170,148)),(6500,(238,232,222))]
    hh=[s[0] for s in stops]; col=np.stack([np.interp(e,hh,[s[1][i] for s in stops]) for i in range(3)],-1)
    rgb=col*(0.38+1.0*L[...,None]); sea=E<=0; rgb[sea&(mask<.5)]=(24,38,44)
    yy,xx=np.mgrid[0:H,0:W]; edge=np.minimum.reduce([xx,yy,W-1-xx,H-1-yy])/130.; edge=np.clip(edge,0,1)
    glow=np.asarray(Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.GaussianBlur(26)))/255.
    alpha=mask+(1-mask)*(0.15*edge+0.0*glow); shadow=1-0.0*glow
    im=np.dstack([np.clip(rgb,0,255),alpha*255]).astype('uint8')
    Image.fromarray(im,'RGBA').save(OUT+('/map.webp' if Z==7 else '/map-large.webp'),quality=80 if Z==7 else 70,method=6)
    if Z!=7: return
    def rdp(p,t):
        if len(p)<3: return p
        a,b=np.array(p[0]),np.array(p[-1]); q=np.array(p); ab=b-a; l=np.hypot(*ab)
        ds=np.abs(ab[0]*(q[:,1]-a[1])-ab[1]*(q[:,0]-a[0]))/l if l>0 else np.hypot(*(q-a).T)
        i=int(ds.argmax()); return rdp(p[:i+1],t)[:-1]+rdp(p[i:],t) if ds[i]>t else [p[0],p[-1]]
    pth=lambda ps,z='':''.join('M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in p)+z for p in ps)
    border=[]
    for p in P: h=len(p)//2; border.append(rdp(p[:h+1],.7)[:-1]+rdp(p[h:],.7))
    R=[]; names={'Indus','Jhelum','Chenab','Ravi','Sutlej','Kabul','Beas','Panjnad'}
    for f in json.load(open(S+'/riv.geojson',encoding='utf-8'))['features']:
        q=f['properties']; 
        if not any((q.get('name') or '').startswith(x) or (q.get('name_en') or '').startswith(x) for x in names): continue
        ge=f['geometry']; 
        for l in (ge['coordinates'] if ge['type']=='MultiLineString' else [ge['coordinates']]):
            cur=[]
            for c in l:
                a,b=px(*c[:2]); a-=x0; b-=y0
                if 0<=a<W and 0<=b<H and mask[int(b),int(a)]>.5: cur.append((a,b))
                elif cur: R.append(cur); cur=[]
            if cur: R.append(cur)
    R=[rdp(r,.8) for r in R if len(r)>1]
    json.dump({'w':W,'h':H,'x0':x0,'y0':y0,'n':N,'border':pth(border,'Z'),'rivers':pth(R)},open(OUT+'/map.json','w'))


for zoom in (7, 8): draw(zoom)
