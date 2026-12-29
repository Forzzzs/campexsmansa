from pathlib import Path
from base64 import b64encode
import re
root=Path(__file__).resolve().parent
src=root
def data(path):
    mime={'png':'image/png','webp':'image/webp','woff':'font/woff','woff2':'font/woff2','svg':'image/svg+xml'}[path.suffix[1:]]
    return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode()
def single(source):
    html=re.sub(r'<link rel="preload"[^>]*>\s*','',source)
    sheets=re.findall(r'<link rel="stylesheet" href="(.+?)">',html)
    scripts=re.findall(r'<script defer src="(.+?)"></script>',html)
    assert sheets[:2]==['style.css','campex.css'] and scripts==['data.js','panitia.js','kampus.js','app.js','lanyard.js']
    for file in sheets:
        html=html.replace('<link rel="stylesheet" href="'+file+'">','<style>\n'+(src/file).read_text()+'\n</style>')
    for file in scripts:
        js=(src/file).read_text()
        if file=='app.js':
            scene=(src/'booth3d.js').read_text()
            js='window.loadBundledScene = function () {\n'+scene+'\n};\n'+js
            dream=(src/'dream.js').read_text().replace('<link rel="stylesheet" href="dream.css">', '<style>'+(src/'dream.css').read_text()+'</style>')
            js='window.loadBundledDream = function () {\n'+dream+'\n};\n'+js
            covers=','.join("'"+data(src/f'assets/cover-{i}.webp')+"'" for i in range(1,6))
            js=js.replace("url(assets/cover-' + ((boothIdx(b.id) % 5) + 1) + '.webp)","url(' + offlineArt[boothIdx(b.id) % 5] + ')")
            js=js.replace("  var D = window.EXPO", "  var offlineArt=["+covers+"];\n  var D = window.EXPO")
            assert js.count("offlineArt")==2 and "assets/cover-" not in js
        html=html.replace('<script defer src="'+file+'"></script>','<script>\n'+js+'\n</script>')
    for path in (src/'assets').iterdir():
        if 'assets/'+path.name in html:html=html.replace('assets/'+path.name,data(path))
    assert not 'assets/' in html
    return html
if __name__=='__main__':
    (root/'CAMPEX27.html').write_text(single((src/'index.html').read_text()))
