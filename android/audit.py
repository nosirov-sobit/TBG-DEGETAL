"""Check exact shared-source asset inclusion and exclusion in an APK or AAB."""
import hashlib
import re
import sys
import zipfile
from pathlib import Path

android = Path(__file__).resolve().parent
repository = android.parent
names = [line.strip() for line in (android / 'visitor-assets.txt').read_text().splitlines()
         if line.strip() and not line.lstrip().startswith('#')]
assert len(names) == len(set(names))
assert all(re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._-]*', name) for name in names)
for filename in sys.argv[1:]:
    path = Path(filename)
    prefix = 'base/assets/' if path.suffix == '.aab' else 'assets/'
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        actual = {name[len(prefix):] for name in archive.namelist()
                  if name.startswith(prefix) and not name.endswith('/')}
        # AGP adds two binary ART profiles to release APKs. Only accept the pair,
        # with the expected format and the exact bytes Gradle generated.
        profiles = {
            'dexopt/baseline.prof': ('binary_art_profile', b'pro\0'),
            'dexopt/baseline.profm': ('binary_art_profile_metadata', b'prm\0')
        }
        extras = actual - set(names)
        if extras:
            assert extras == set(profiles), ('Unexpected assets', extras)
            for asset, (directory, magic) in profiles.items():
                generated = android / 'app/build/intermediates' / directory / 'release/compileReleaseArtProfile' / Path(asset).name
                raw = archive.read(prefix + asset)
                assert raw.startswith(magic) and raw == generated.read_bytes(), asset
        assert set(names).issubset(actual), ('Missing visitor assets', set(names) - actual)
        assert len(archive.namelist()) == len(set(archive.namelist())), 'Duplicate archive entries'
        for name in names:
            assert (repository / name).read_bytes() == archive.read(prefix + name), name
        forbidden = ('.keystore', '.jks', '.p12', 'password.txt', 'staff-31.js',
                     'field-book.js', 'shop-catalog.json', '.git/config')
        assert not any(name.endswith(forbidden) for name in archive.namelist())
        assert b'kiravyopkjjtxqkioyes.supabase.co' in archive.read(prefix + 'mobile.html')
        assert b'mobile.html' in archive.read(prefix + 'mobile-privacy.html')
    print('Verified', len(names), 'shared visitor assets:', path.name)
    print('SHA256', hashlib.sha256(path.read_bytes()).hexdigest())
