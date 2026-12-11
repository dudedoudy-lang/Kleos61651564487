import json
from shapely.geometry import shape, box
from shapely.ops import unary_union
from shapely import STRtree
d='data/'
view=box(-28,-12,108,66); greece=box(18,33.5,30,42.5); med=box(-7,24,50,47)
def polys(g):
    if g.is_empty: return []
    if g.geom_type in('Polygon','LineString','LinearRing'): return [g]
    if g.geom_type=='Point': return []
    return [p for s in g.geoms for p in polys(s)]
land=[p.buffer(0) for f in json.load(open(d+'land.json'))['features'] for p in polys(shape(f['geometry']))]
land=polys(unary_union(land).intersection(view))
fill=[];coast=[]
def rc(c): return [[round(x,3),round(y,3)] for x,y in c]
for region,tol,minarea in [(greece,0.0035,0.00015),(med.difference(greece),0.012,0.001),(view.difference(med),0.06,0.03)]:
    tree=STRtree(land)
    for i in tree.query(region):
        p=land[i]
        if p.area<minarea: continue
        s=p.simplify(tol)
        x0,y0,x1,y1=region.bounds
        gx=-30
        while gx<110:
            gy=-15
            while gy<70:
                cell=unary_union([c for c in polys(box(gx,gy,gx+5,gy+5).intersection(region)) if c.geom_type=='Polygon'])
                if not cell.is_empty and cell.intersects(s):
                    for q in polys(s.intersection(cell)):
                        if q.geom_type=='Polygon': fill.append([rc(r.coords) for r in [q.exterior,*q.interiors]])
                    for ring in [s.exterior,*s.interiors]:
                        for l in polys(ring.intersection(cell)):
                            if len(l.coords)>1: coast.append(rc(l.coords))
                gy+=5
            gx+=5
def load(n,rank,poly=False):
    r=[]
    for f in json.load(open(d+n))['features']:
        if f['properties'].get('scalerank',9)<=rank:
            for g in polys(shape(f['geometry']).intersection(view).simplify(0.015)):
                r.append(rc(g.exterior.coords if poly else g.coords))
    return r
near=box(12,33,42,44)
minor=[]
for n,rank in [('ne_10m_rivers_lake_centerlines.geojson',9),('ne_10m_rivers_europe.geojson',11)]:
    for f in json.load(open(d+n))['features']:
        if f['geometry'] and f['properties'].get('scalerank',99)<=rank and f['geometry']['coordinates']:
            for g in polys(shape(f['geometry']).intersection(near).simplify(0.008)):
                if len(g.coords)>1: minor.append(rc(g.coords))
# classical rivers missing from Natural Earth: approximate courses, [lng,lat]
minor+=[
 [[22.25,37.55],[22.1,37.52],[21.97,37.6],[21.83,37.62],[21.7,37.64],[21.55,37.63],[21.43,37.6]],          # Alpheios
 [[22.1,37.9],[22.0,37.8],[21.92,37.72],[21.83,37.62]],                                                     # Ladon
 [[22.28,37.32],[22.38,37.18],[22.43,37.07],[22.55,36.98],[22.66,36.86],[22.7,36.8]],                       # Eurotas
 [[21.2,39.75],[21.45,39.65],[21.65,39.55],[21.9,39.55],[22.15,39.6],[22.4,39.65],[22.45,39.85],[22.65,39.93]], # Peneios (Thessaly)
 [[21.85,38.95],[22.05,38.92],[22.25,38.9],[22.43,38.87],[22.55,38.86]],                                    # Spercheios
 [[22.45,38.65],[22.65,38.58],[22.82,38.52],[22.95,38.47]],                                                 # Boeotian Cephissus
 [[23.0,38.25],[23.2,38.31],[23.45,38.31],[23.65,38.32],[23.75,38.34]],                                     # Asopos
 [[20.75,39.45],[20.62,39.36],[20.55,39.27],[20.47,39.23]],                                                 # Acheron
]
dams=('Dam','Batak','Lake Kremaston','Plastiras (Tavropos)','Limni Kerkinis')
lk=[]
for f in json.load(open(d+'ne_10m_lakes_europe.geojson'))['features']:
    nm=f['properties'].get('name')
    if f['geometry'] and nm and nm not in dams and shape(f['geometry']).intersects(box(19.5,35,29,41.8)):
        for g in polys(shape(f['geometry']).simplify(0.004)): lk.append(rc(g.exterior.coords))
# ancient lakes since drained: Copais, Stymphalos
lk.append([[22.95,38.5],[23.03,38.53],[23.13,38.52],[23.2,38.47],[23.15,38.42],[23.05,38.41],[22.97,38.44],[22.95,38.5]])
lk.append([[22.43,37.86],[22.47,37.87],[22.5,37.855],[22.46,37.84],[22.43,37.86]])
json.dump({'fill':fill,'coast':coast,'rivers':load('ne_50m_rivers_lake_centerlines.geojson',6),'lakes':load('ne_50m_lakes.geojson',4,True)+lk,'minor':minor},open(d+'geo.json','w'),separators=(',',':'))
