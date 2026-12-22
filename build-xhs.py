"""Run python build-xhs.py from the repository root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys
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
  records.forEach((row,i)=>{for(const c in row)row[c]=Math.min(shows[i][2][c],Math.max(0,parseInt(saved?.[i]?.[c])||0))});
  persist(false);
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
""").replace('persist();\nconst images','persist(false);restore();\nconst images').replace('set(records[i][city]);','input.value=records[i][city];minus.disabled=!records[i][city];plus.disabled=records[i][city]===max;')
js+="""
$('save').addEventListener('click',async function(){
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
js=js.replace("$('result').showModal()", "$('result').querySelector('p').textContent='点击下方按钮保存海报';$('result').showModal()")
with ZipFile(sys.argv[1] if len(sys.argv)>1 else 'With-Quinn-2026.zip','w',ZIP_DEFLATED) as z:
 z.writestr('index.html',html)
 z.writestr('app.js',js)
 z.write('style.css')
 for f in sorted(Path('images').glob('*')):z.write(f)
