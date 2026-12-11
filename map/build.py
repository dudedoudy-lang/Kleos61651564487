# Builds ../app/kleos-map.html (the page the site loads in its "Map" tab) from src/page.html + data/.
# Run from anywhere:  python3 map/build.py
import os,re
D=os.path.dirname(os.path.abspath(__file__))
s=open(os.path.join(D,'src/page.html'),encoding='utf-8').read()
b=os.path.join(D,'data/leaflet-1.9.4/package/dist/')
css=open(b+'leaflet.css',encoding='utf-8').read()
css=re.sub(r'url\((?:images/)[^)]*\)','none',css)
js=open(b+'leaflet.js',encoding='utf-8').read().replace('//# sourceMappingURL=leaflet.js.map','')
for tag,val in (('/*LEAFLET_CSS*/',css),('/*LEAFLET_JS*/',js),('/*GEO*/',open(os.path.join(D,'data/geo.json'),encoding='utf-8').read()),('/*SPRITES*/',open(os.path.join(D,'data/sprites.json'),encoding='utf-8').read())):
    assert s.count(tag)==1,tag
    s=s.replace(tag,val)
open(os.path.join(D,'../app/kleos-map.html'),'w',encoding='utf-8').write(s)
print('built app/kleos-map.html',len(s))
