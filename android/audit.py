"""Verify that the unsigned bundle and test APK contain the same offline guide."""
import sys, zipfile
from pathlib import Path
assets=Path(__file__).parent/'app'/'build'/'generated'/'guide'
for path in sys.argv[1:]:
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        prefix='base/assets/' if path.endswith('.aab') else 'assets/'
        for p in assets.iterdir():
            assert p.read_bytes()==z.read(prefix+p.name),p.name
        for f in ['index.html','guide.js','walk-32.js','privacy.html','products.js','guide.css']:
            assert len(z.read(prefix+f))>500
        assert not any(name.endswith(('.so','staff-31.js','field-book.js','shop-catalog.json','.keystore','.jks')) for name in z.namelist())
        assert b'nsobitjon@mail.ru' in z.read(prefix+'privacy.html')
        assert b'settings' not in z.read(prefix+'products.js')
        print('Checked offline assets',path)
