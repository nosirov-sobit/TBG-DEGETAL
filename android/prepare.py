"""Build local assets from a small audited subset of this repository."""
from pathlib import Path
import json, shutil, sys
android=Path(__file__).resolve().parent
repo=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else android.parent
dest=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else android/'app/build/generated/guide'
if len(sys.argv)==1 and dest.exists():
    shutil.rmtree(dest)
dest.mkdir(parents=True,exist_ok=True)
for path in (android/'app/src/main/assets').iterdir():
    if path.is_file(): shutil.copyfile(path,dest/path.name)
for name in ['walk-flora.js','garden-objects.js','trail-buildings.js','trail-scene.js','pedestrian.js','walk-32.js','icon-192.png','privacy.html']:
    if name in ('walk-32.js','walk-flora.js','trail-scene.js'):
        # A map is composited from hundreds of tiny canvases, CPU-baked
        # sprites and shadows. Keep these 2D buffers on the CPU to avoid
        # hundreds of GPU readbacks and texture uploads on Android WebView.
        src=(repo/name).read_text()
        assert "getContext('2d')" in src
        (dest/name).write_text(src.replace("getContext('2d')","getContext('2d',{willReadFrequently:true})"))
    else:
        shutil.copyfile(repo/name,dest/name)
voice=(repo/'walk-voice.js').read_text()
assert '||voices[0]||null' in voice
(dest/'walk-voice.js').write_text(voice.replace('||voices[0]||null','||null').replace('local or network voice','local voice'))
catalog=json.loads((repo/'shop-catalog.json').read_text())
visible=[dict(name=x['name'],price=x['price'],image=x['image']) for x in catalog['products'] if x['active'] and x['name'] and x['price']>0 and x['stock']>=0]
for x in visible:
    assert isinstance(x['name'],str) and (not x['image'] or x['image'].startswith(('data:image/jpeg;base64,','data:image/png;base64,','data:image/webp;base64,')))
(dest/'products.js').write_text('window.guideCatalogue='+json.dumps(dict(date=catalog['publishedAt'][:10],items=visible))+';\n')
