"""Writes the site's receipt and first-load size for this game: python3 tools/receipt.py ../site <commit>"""
import datetime, gzip, hashlib, json, os, re, sys
site, sha = sys.argv[1], sys.argv[2]; os.chdir(site); r = 'public/demos/canopy-run/'; F = {}
for d, _, fs in os.walk(r):
    for f in fs: q = os.path.join(d, f); b = open(q, 'rb').read(); F[os.path.relpath(q, r)] = {"bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}
P = 'public/demos/native-demo-receipts.json'; raw = open(P).read(); j = json.loads(raw); ind = len(re.match(r'\{\n( +)', raw).group(1))
j['canopy-run'].update(bytes=sum(v['bytes'] for v in F.values()), files=dict(sorted(F.items())), sourceCommit=sha); open(P, 'w').write(json.dumps(j, indent=ind, ensure_ascii=False) + '\n')
first = 0
for f, v in F.items():
    if f.startswith('assets/'):
        if not re.match(r'assets/(card-|(sky|far)-(?!dawn))', f): first += v['bytes']
    elif f != 'src/routes.js': first += len(gzip.compress(open(r + f, 'rb').read())) + 300
P = 'src/game-sizes.json'; g = json.load(open(P)); g['canopy-run'] = {"bytes": first, "measured": datetime.date.today().isoformat()}; open(P, 'w').write(json.dumps(g, indent=1) + '\n'); print(len(F), 'files', first, 'first load')
