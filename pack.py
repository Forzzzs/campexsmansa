from pathlib import Path
from base64 import b64encode
import re, json
root=Path(__file__).resolve().parent
src=root
def data(path):
    mime={'gz':'application/gzip','png':'image/png','webp':'image/webp','woff':'font/woff','woff2':'font/woff2','svg':'image/svg+xml'}[path.suffix[1:]]
    return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode()
def single(source):
    html=re.sub(r'<link rel="preload"[^>]*>\s*','',source)
    sheets=re.findall(r'<link rel="stylesheet" href="(.+?)">',html)
    scripts=re.findall(r'<script defer src="(.+?)"></script>',html)
    assert sheets[:2]==['style.css','campex.css'] and scripts==['data.js','panitia.js','kampus.js','app.js','lanyard.js','cursor.js']
    for file in sheets:
        html=html.replace('<link rel="stylesheet" href="'+file+'">','<style>\n'+(src/file).read_text()+'\n</style>')
    for file in scripts:
        js=(src/file).read_text()
        if file=='kampus.js':
            jackets=[['assets/alma-%02d.webp'%i,'assets/jas-%02d.glb.gz'%i] for i in range(1,47)]
            js=re.sub(r'const jackets = campuses.map.*?\n  }\);','const jackets = '+json.dumps(jackets)+';',js,flags=re.S)
            viewer=(src/'almamater.js').read_text().replace('export async function loadJacket','window.bundledJacket = async function',1)
            js=viewer+';\n'+js
        if file=='app.js':
            stories=json.loads((src/'stories.json').read_text())
            js='window.bundledStories = '+json.dumps(stories,ensure_ascii=False).replace('</','<\\/')+';\n'+js
            scene=(src/'stand3d.js').read_text()
            js='window.loadBundledScene = function () {\n'+scene+'\n};\n'+js
            dream=(src/'dream.js').read_text().replace('export function mountDream', 'function mountDream', 1)
            css=json.dumps((src/'dream.css').read_text())
            js='window.loadBundledDream = function (host) {\n'+dream+'\nmountDream(host, '+css+');\n};\n'+js
        html=html.replace('<script defer src="'+file+'"></script>','<script>\n'+js+'\n</script>')
    html=re.sub(r'assets/[A-Za-z0-9_./-]+',lambda m:data(src/m.group()),html)
    assert not 'assets/' in html
    return html
if __name__=='__main__':
    (root/'CAMPEX27.html').write_text(single((src/'index.html').read_text()))
