"""Assemble Fairway from src/ into docs/: one page for each port, sharing one engine, and the front page that lists them.
A new port needs: src/ports/<id>.js (its profile), src/ports/<id>.geo.js and docs/<id>/tiles (made by tools/), and a line in PORTS."""
import pathlib, sys
root = pathlib.Path(__file__).parent; src = root/'src'; out = root/'docs'
PORTS = {'dover': dict(title='Dover port control', name='Dover', desc='A port control simulator for the Port of Dover. You clear ferries, cargo ships, cruise ships and yachts in and out, plan their tracks and berths, turn them round at the terminal and find anchorages in a gale, on a satellite or street map chart. A harbour master or vessel traffic game.')}
ENGINE = ['core', 'nav', 'sim', 'terminal', 'ai', 'phrase', 'radio', 'view', 'academy', 'ui']
r = lambda p: (src/p).read_text(encoding='utf-8')
def page(pid, meta, tiles='tiles/', home='../index.html', size=512):
    js = '\n'.join([r(f'ports/{pid}.geo.js'), r(f'ports/{pid}.js')] + [r(f'{m}.js') for m in ENGINE]).replace('</script', '<\\/script')
    return r('console.html').replace('{{TILES}}', tiles).replace('{{HOME}}', home).replace('{{TSIZE}}', str(size)).replace('{{TITLE}}', meta['title']).replace('{{NAME}}', meta['name']).replace('{{DESC}}', meta['desc']).replace('{{CSS}}', r('styles.css')).replace('{{JS}}', js)
if sys.argv[1:2] == ['--single']:       # one port as a page of its own: build.py --single dover out.html (tools/sheets.py makes its tiles/)
    pathlib.Path(sys.argv[3]).write_text(page(sys.argv[2], PORTS[sys.argv[2]], home='', size=2048), encoding='utf-8'); print('wrote', sys.argv[3]); sys.exit()
for pid, meta in PORTS.items():
    (out/pid).mkdir(parents=True, exist_ok=True); (out/pid/'index.html').write_text(page(pid, meta), encoding='utf-8')
(out/'index.html').write_text(r('home.html'), encoding='utf-8')
print('built', ', '.join(PORTS))
