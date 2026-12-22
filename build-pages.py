"""Build the self-contained GitHub Pages entry from the web source."""
import base64,json,subprocess
from pathlib import Path
assets={}
for f in sorted(Path('images').glob('*.webp')):
    raw=f.read_bytes()
    if f.stem.endswith('0'):
        small=subprocess.check_output(['convert',str(f),'-resize','480x640>','-strip','-quality','82','webp:-'])
        if len(small)<len(raw):raw=small
    assets[f.stem]='data:image/webp;base64,'+base64.b64encode(raw).decode()
html=Path('template.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+Path('style.css').read_text()+'</style>')
html=html.replace('<script src="app.js"></script>','<script>const embedded='+json.dumps(assets,separators=(',',':'))+';</script><script>'+Path('app.js').read_text()+'</script>')
Path('index.html').write_text(html)
