"""Run python build-xhs.py from the repository root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys,base64,json,subprocess,shutil
# ImageMagick is needed at build time only.
convert=shutil.which("magick") or shutil.which("convert")
if not convert: raise SystemExit("Install ImageMagick before building")
def variant(path,size,quality,blur=None):
 args=[convert,str(path),"-resize",size,"-strip"]
 if blur:args+=["-blur",blur]
 data=subprocess.check_output(args+["-quality",str(quality),"webp:-"])
 if not blur and len(data)>path.stat().st_size and path.stem=="21":
  data=path.read_bytes()
 return "data:image/webp;base64,"+base64.b64encode(data).decode()
previews={f.stem:dict(clear=variant(f,'480x640>',84),soft=variant(f,'90x120',80,'0x0.8'),fog=variant(f,'30x40',80,'0x1.45')) for f in sorted(Path('images').glob('*.webp'))}
assert len(previews)==14

html=Path('index.html').read_text().replace('<a class="primary" download="With-Quinn-2026.png" id="save">保存图片</a>','<button class="primary" id="save">保存图片</button>').replace('也可以长按海报保存','点击下方按钮保存海报')
js=Path('app.js').read_text().replace("$('save').href=","")
js=js.replace("try{data=JSON.parse(localStorage.getItem(key))}catch{}", """
const api=window.xhs?.miniTool;
let version=0,dirty=false,queue=Promise.resolve();
async function restore(){
 try{
  const options=window.xhs?.launchOptions?.miniToolEnv?.buildVersion?window.xhs.launchOptions:await api?.getLaunchOptions?.();
  version=Math.floor(Number(options?.miniToolEnv?.buildVersion)/1000)||0;
  if(version<9460||typeof api?.getStorage!=='function')return;
  const saved=JSON.parse((await api.getStorage({key})).data);
  if(dirty||document.querySelector('dialog[open]'))return;
  migrate(saved);
  records.forEach((row,i)=>{for(const c in row)row[c]=Math.min(shows[i][2][c],Math.max(0,parseInt(saved?.[i]?.[c])||0))});
  persist(false);paint();renderCounts(current);
 }catch{}
}
""").replace('function persist(){','function persist(write=true){').replace("try{localStorage.setItem(key,JSON.stringify(records))}catch{}", """
 if(write){
  dirty=true;
  if(version>=9460&&typeof api?.setStorage==='function'){
   const data=JSON.stringify(records);
   queue=queue.then(()=>api.setStorage({key,data})).catch(()=>{});
  }
 }
""").replace('persist();\nconst images','persist(false);restore();\nconst images')
def section(source,start,end,replacement):
 a=source.index(start)
 b=source.index(end,a)
 return source[:a]+replacement+source[b:]
js=section(js,'const images=','const stage=',"const preview="+json.dumps(previews,separators=(',',':'))+";\n"+Path('xhs-ring.js').read_text()+"\n")
js=section(js,'// Only small','const tiles=','')
js=js.replace('const img=images[i][1],[title,role]','const img=posterSources[k],[title,role]')
js=section(js,'  await Promise.all(selected','  refreshPoster();',"""  $('hint').textContent='';
  const fallback=await preparePoster(selected);
""")
js=js.replace("  $('result').querySelector('p').textContent='也可以长按海报保存';","  $('result').querySelector('p').textContent=fallback?'部分剧照使用预览图，可重新生成':'点击下方按钮保存海报';")
js=js.replace(" const [sum]=totals();$('summary').disabled=!sum;", " const [sum]=totals();$('summary').disabled=!sum||preparing;")
js=js.replace("let version=0","let preparing=false;let version=0")
js=js.replace(" selected=shows.map", " if(preparing)return;\n selected=shows.map").replace(" $('summary').disabled=true;", " preparing=true;$('summary').disabled=true;")
js=js.replace("  const fallback=await preparePoster(selected);","  const snapshot=JSON.stringify(records);\n  const fallback=await preparePoster(selected);\n  if(snapshot!==JSON.stringify(records)){ $('hint').textContent='场次已更新，请重新生成';return; }")
js=js.replace("finally{$('summary').disabled=false}", "finally{preparing=false;$('summary').disabled=!totals()[0]}")
js=js.replace("let selected=[];","""let selected=[],pending=0;
function flushText(){
 if(!pending)return;
 clearTimeout(pending);pending=0;refreshPoster();
}
$('result').addEventListener('close',()=>{
 clearTimeout(pending);pending=0;posterSources=[];stills.clear();
});
""")
js=js.replace(" refreshPoster();\n}\nfor(const field"," clearTimeout(pending);pending=setTimeout(flushText,150);\n}\nfor(const field")
css=Path('style.css').read_text()
css=section(css,'.face img,.face canvas','.tile[data-depth=side]',"""
.face{background:#241e18 center/cover no-repeat}
.face img,.face:before{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .19s ease}
.face img{object-fit:cover;opacity:0;-webkit-user-drag:none;font-size:0}
.face:before{content:"";background:var(--fog) center/cover no-repeat}
.lit .face:before{opacity:0}
.face img.local.decoded{opacity:1;filter:blur(7px);transform:scale(1.14)}
.lit .face img.local.decoded{filter:blur(1px);transform:none}
.lit[data-depth=front] .face img.decoded{opacity:1;filter:none}
""")
css=section(css,'.lit:not([data-depth=front])','.face:after','')
css=css.replace('.face canvas,.face:after','.face img,.face:before,.face:after')
js+="""
$('save').addEventListener('click',async function(){
 flushText();
 const tip=$('result').querySelector('p');
 if(version<9420||typeof window.xhs?.miniTool?.saveImageToPhotosAlbum!=='function'){
  tip.textContent='当前版本无法保存，请截图留念';return;
 }
 try{
  await window.xhs.miniTool.saveImageToPhotosAlbum({filePath:$('poster').src});
  tip.textContent='已保存至相册';
 }catch{tip.textContent='保存未完成，请检查相册权限后重试'}
});
"""
with ZipFile(sys.argv[1] if len(sys.argv)>1 else 'With-Quinn-2026.zip','w',ZIP_DEFLATED) as z:
 z.writestr('index.html',html)
 z.writestr('app.js',js)
 z.writestr('style.css',css)
 for f in sorted(Path('images').glob('*')):z.write(f)
