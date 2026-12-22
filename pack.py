"""Build small, offline ride sections. Run with uv run --with pillow pack.py in an empty output directory."""
from datetime import datetime, timezone
from functools import lru_cache
from io import BytesIO
from math import asinh, cos, dist, floor, pi, radians, tan
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
import json
from PIL import Image

LAYER = 'https://services9.arcgis.com/5rkKDrGuFJxI7V5b/arcgis/rest/services/USFS_National_Forest_System_Trails/FeatureServer/0'
TRAILS = {
    '5056.004531': ('corral', 'Corral Trail', 'South Lake Tahoe', 'CA', 'Granite & pine', 0.58),
    '5025.004481': ('divide', 'Third Divide', 'Downieville', 'CA', 'Deep forest', 0.76),
    '567628010602': ('winks', 'Tiddlywinks', 'Bend', 'OR', 'High desert', 0.32),
    '2355946010602': ('freund', 'Freund Canyon', 'Leavenworth', 'WA', 'Canyon loam', 0.45),
}

@lru_cache(None)
def tile(z, x, y):
    url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
    with urlopen(url, timeout=14) as r:
        return Image.open(BytesIO(r.read())).convert('RGB')

def elevation(lon, lat, zoom=13):
    scale = 256 * 2**zoom
    u = (lon/360 + .5)*scale - .5
    v = (.5 - asinh(tan(radians(lat)))/(2*pi))*scale - .5
    h = 0
    for x in (floor(u),floor(u)+1):
        for y in (floor(v),floor(v)+1):
            r,g,b = tile(zoom,x//256,y//256).getpixel((x%256,y%256))
            h += (r*256 + g + b/256 - 32768)*(1-abs(x-u))*(1-abs(y-v))
    return h

def section(path, key):
    slug,name,town,state,ground,rough = TRAILS[key]
    lon,lat = path[0][:2]
    mx,mz = 111320*cos(radians(lat)),110980
    def coord(x,z):
        return lon+x/mx,lat-z/mz
    pts = [((p[0]-lon)*mx,(lat-p[1])*mz) for p in path]
    track = []
    rem = 0
    for a,b in zip(pts,pts[1:]):
        d = dist(a,b)
        if d > 300:
            raise ValueError('Disjoint geometry')
        while rem < d:
            x,z = [i+(j-i)*rem/d for i,j in zip(a,b)]
            track.append((x,z,elevation(*coord(x,z))))
            rem += 4
        rem -= d
    if track[0][2] < track[-1][2]:
        track.reverse()
    n = min(230, len(track)-1)
    def score(i):
        heights = [p[2] for p in track[i:i+n+1:5]]
        climb = sum(max(0,b-a) for a,b in zip(heights,heights[1:]))
        return heights[0]-heights[-1] - 2*climb + 2*(heights[0]-heights[3])
    start = max(range(len(track)-n),key=score)
    track = track[start:start+n+1]
    ox, oz, _ = track[n//2]
    def grid(cells, step, zoom):
        return dict(step=step, side=2*cells+1, heights=[round(elevation(*coord(ox+i*step,oz+j*step),zoom)*10) for j in range(-cells,cells+1) for i in range(-cells,cells+1)])
    ride = dict(id=slug,name=name,town=town,state=state,ground=ground,rough=rough,cn=key,
        center=[round(c,6) for c in coord(ox,oz)],
        line=[[round(x-ox,2),round(z-oz,2),round(h,2)] for x,z,h in track],
        near=grid(50,14,13),far=grid(52,180,10))
    print(name, len(track), 'samples, net drop',round(track[0][2]-track[-1][2]),'m',ride['center'],flush=True)
    return ride

params = dict(f='json',where='trail_cn IN ('+','.join(map(repr,TRAILS))+')',outFields='trail_name,trail_cn',outSR=4326,geometryPrecision=6)
with urlopen(LAYER+'/query?'+urlencode(params),timeout=18) as resp:
    records = json.load(resp)['features']
paths = {f['attributes']['TRAIL_CN']: f['geometry']['paths'] for f in records}
if len(records)!=len(TRAILS) or any(len(p)!=1 for p in paths.values()):
    raise ValueError('Inspect changed trail records before packing')
pack = dict(fetched=datetime.now(timezone.utc).isoformat(),source=LAYER,rides=[section(paths[k][0],k) for k in TRAILS])
with Path('rides.json').open('x') as out:
    json.dump(pack,out,separators=(',',':'))
