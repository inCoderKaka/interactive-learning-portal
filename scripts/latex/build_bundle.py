# Build a small Emscripten data package (LZ4 container, all chunks stored raw) from busytex packages.
import re, json, sys, hashlib, fnmatch
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lz4pkg import Pkg, CH
SRC = sys.argv.pop(1) if len(sys.argv) > 1 and sys.argv[1].endswith('/') else 'busytex/'
out, listfile, globs = sys.argv[1], sys.argv[2], sys.argv[3:]
want = {l.strip() for l in open(listfile) if l.strip() and not l.startswith('stat:')}
want |= {'/bin/busytex', '/etc/passwd', '/texlive/texmf.cnf', '/texlive/texmf-dist/web2c/texmf.cnf', '/texlive/texmf-dist/ls-R',
         '/texlive/texmf-dist/texmf-var/web2c/pdftex/pdflatex.fmt', '/texlive/texmf-dist/texmf-var/fonts/map/pdftex/updmap/pdftex.map'}
files, blob, seen = [], bytearray(), set()
for name in ['texlive-basic', 'texlive-extra']:
    p = Pkg(SRC + name)
    for f in p.meta['files']:
        fn = f['filename']
        if fn in seen: continue
        if fn in want or any(fnmatch.fnmatch(fn, g) for g in globs):
            b = p.read(f['start'], f['end']); seen.add(fn)
            files.append({'filename': fn, 'start': len(blob), 'end': len(blob) + len(b)}); blob += b
# synthesize ls-R (kpathsea file index) for exactly the files included
import collections, posixpath
root = '/texlive/texmf-dist/'
dirs = collections.defaultdict(list)
for x in files:
    fn = x['filename']
    if fn.startswith(root) and fn != root + 'ls-R':
        d, b = posixpath.split(fn[len(root):]); dirs[d].append(b)
lsr = '% ls-R -- filename database for kpathsea; do not change this line.\n' + ''.join('./%s:\n%s\n\n' % (d, '\n'.join(sorted(v))) for d, v in sorted(dirs.items()))
lb = lsr.encode()
files = [x for x in files if x['filename'] != root + 'ls-R']
files.append({'filename': root + 'ls-R', 'start': len(blob), 'end': len(blob) + len(lb)}); blob += lb
n = (len(blob) + CH - 1) // CH
cd = {'data': None, 'cachedOffset': len(blob), 'cachedIndexes': [-1, -1], 'cachedChunks': [None, None],
      'offsets': [k * CH for k in range(n)], 'sizes': [min(CH, len(blob) - k * CH) for k in range(n)], 'successes': [0] * n}
data = bytes(blob) + bytes(2 * CH)
s = open(SRC + 'texlive-basic.js').read()
m = re.search(r'loadPackage\((\{"files".*?\})\);', s, re.S)
s = s[:m.start(1)] + json.dumps({'files': files, 'remote_package_size': len(data), 'package_uuid': 'sha256-' + hashlib.sha256(data).hexdigest()}) + s[m.end(1):]
i = s.index('var compressedData = ') + 21; j = s.index('\n;', i)
s = s[:i] + json.dumps(cd) + s[j:]
s = s.replace('build/wasm/texlive-basic.data', f'build/wasm/{out}.data').replace("'texlive-basic.data'", f"'{out}.data'")
s = '\n'.join(l for l in s.split('\n') if not l.startswith('// \\ProvidesPackage'))
prov = sorted({re.sub(r'.*/', '', x['filename'])[:-4] for x in files if x['filename'].endswith('.sty')})
s = '\n'.join('// \\ProvidesPackage{%s}' % q for q in prov) + '\n' + s
open(out + '.js', 'w').write(s); open(out + '.data', 'wb').write(data)
missing = sorted(w for w in want if w not in seen and not w.endswith('/') and w.startswith('/texlive/texmf-dist/') and '.' in w.split('/')[-1])
print(out, 'files', len(files), 'MB', round(len(data) / 1e6, 2), 'missing', missing[:10])
