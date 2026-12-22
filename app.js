'use strict';
const $=id=>document.getElementById(id);
// 2026 MMDD dates from the annual record. June 25 and 28 follow the Shanghai cast sheet.
const schedule=[
 ["《花木兰》", "花木兰", {"西安": ["0313", "0314"]}],
 ["《赵氏孤儿》", "程妻", {"上海": ["0530"]}],
 ["《雌雄》", "沈不疑", {"北京": ["0613", "1213"], "上海": ["0625", "0628"]}],
 ["《风声》", "李宁玉", {"上海": ["0904", "0913", "0914", "0916", "0918", "0919", "0921", "0923", "0924", "0925", "0926", "0929", "1001", "1003", "1004"], "北京": ["1025", "1028", "1101", "1103", "1104", "1108"]}],
 ["美拉德·音乐节", "苗梦初", {"上海": ["1106"]}],
 ["爵妙人生·音乐会", "苗梦初", {"上海": ["1128"]}],
 ["《嫌疑人X的献身》", "花冈靖子", {"上海": ["1220", "1224"]}]
];
const shows=schedule.map(([title,role,dates])=>[title,role,Object.fromEntries(
 Object.entries(dates).map(([city,days])=>[city,days.length])
)]);
const annualTotal=shows.reduce((sum,[,,limits])=>sum+Object.values(limits).reduce((a,b)=>a+b,0),0);
const key='with-quinn-2026-v1',N=shows.length,mod=n=>((n%N)+N)%N;
let data;
try{data=JSON.parse(localStorage.getItem(key))}catch{}
function migrate(saved){
 const old=saved?.[2];
 if(old&&old.上海===undefined&&old.北京>0){
  const total=Math.min(4,Number(old.北京));
  old.北京=Math.min(2,total);old.上海=total-old.北京;
  if(total<4)$('hint').textContent='《雌雄》已拆分京沪场次，请核对两地记录';
 }
}
migrate(data);
const records=shows.map(([, ,limits],i)=>Object.fromEntries(Object.entries(limits).map(([c,max])=>[c,Math.min(max,Math.max(0,parseInt(data?.[i]?.[c])||0))])));
const count=i=>Object.values(records[i]).reduce((a,b)=>a+b,0);
function totals(){
 const cities=new Set();let sum=0,works=0;
 records.forEach((row,i)=>{sum+=count(i);if(count(i))works++;for(const c in row)if(row[c])cities.add(c)});
 return [sum,cities.size,works];
}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(records))}catch{}
 const [sum]=totals();$('summary').disabled=!sum;
 $('progress').textContent=sum+'/'+annualTotal;
}
persist();
const assets=typeof embedded==='undefined'?{}:embedded;
const images=shows.map(([title,role],i)=>[0,1].map(side=>{
 const img=new Image();img.draggable=false;img.decoding='async';
 const id=String(i)+side;
 img.alt=title+(side?' · '+role:'');
 img.dataset.key=id;
 img.onerror=()=>{
  if(img.dataset.retried)return;
  img.dataset.retried='1';
  img.src='./images/'+id+'.webp';
 };
 img.src=assets[id]||'./images/'+id+'.webp';
 const pos=[.5,i===2&&!side?.1:.5];
 img.style.objectPosition=pos.map(v=>v*100+'%').join(' ');

 return img;
}));
const stage=$('stage'),ring=$('ring'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

let offset=0,width,step,drag=null,frame=0,current=-1;

let reverse=false;
function flipRing(){
 const front=Math.round(offset);
 if(offset!==front)move(front,200);
 else stopMotion();
 reverse=!reverse;
 stage.setAttribute('aria-pressed',String(reverse));
 stage.setAttribute('aria-label',reverse?'当前为剧照，轻点整环切换海报':'当前为海报，轻点整环切换剧照');
 // The camera stays fixed. Each pair of neighbours follows the centre.
 tiles.forEach((tile,i)=>{
  const lag=Math.abs(mod(i-front+N/2)-N/2);
  const sides=tile.firstChild;
  sides.style.transitionDelay=reduce?'0ms':lag*105+'ms';
  sides.style.transform=reverse?'rotateY(180deg)':'rotateY(0deg)';
 });
}
stage.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)flipRing()}};
// Only small, disposable previews are rasterized. Export always reads images[].
function prepareFace(panel,img){
 const fog=document.createElement('canvas');
 const soft=document.createElement('canvas');
 panel.append(img,soft,fog);
 fog.className='fog';soft.className='soft';
 function sample(){
  if(!img.naturalWidth)return;
  const w=img.naturalWidth,h=img.naturalHeight;
  const sw=Math.min(w,h*.75),sh=sw*4/3;
  const sy=(h-sh)*(parseFloat(img.style.objectPosition.split(' ')[1])||50)/100;
  soft.width=60;soft.height=80;
  const ctx=soft.getContext('2d');
  if(!ctx)return;
  ctx.drawImage(img,(w-sw)/2,sy,sw,sh,0,0,60,80);
  // Blur once at thumbnail resolution, even on WebViews lacking canvas filters.
  fog.width=24;fog.height=32;
  const c=fog.getContext('2d');
  if(!c)return;
  let n=0;
  for(let x=-4;x<=4;x+=2)for(let y=-4;y<=4;y+=2){
   c.globalAlpha=1/(++n);
   c.drawImage(soft,5+x,6+y,50,68,0,0,24,32);
  }
  panel.classList.add('ready');
 }
 if(img.complete&&img.naturalWidth)sample();
 else img.addEventListener('load',sample,{once:true});
}
const tiles=images.map((pair,i)=>{
 const tile=document.createElement('div');tile.className='tile';
 const face=document.createElement('span');face.className='sides';
 pair.forEach((img,side)=>{
  const panel=document.createElement('span');
  panel.className='face';
  prepareFace(panel,img);face.append(panel);
 });
 tile.append(face);
 ring.append(tile);return tile;
});
function resize(){
 width=Math.min(stage.clientWidth*.369,stage.clientHeight*.36,218);
 step=width*1.02;
 const radius=N*step/(2*Math.PI);
 stage.style.perspective=width*2.45+'px';
 tiles.forEach((tile,i)=>Object.assign(tile.style,{
  width:width+'px',height:width*4/3+'px',left:-width/2+'px',top:-width*2/3+'px',
  transform:'rotateY('+i*360/N+'deg) translateZ('+radius+'px)'
 }));
 draw();
}
function draw(){
 // The whole track rotates as one layer. Never wrap individual angles mid-swipe.
 ring.style.transform='rotateY('+(-offset*360/N)+'deg)';
 const index=mod(Math.round(offset));
 if(index!==current){
  tiles.forEach((tile,i)=>{
   const distance=Math.abs(mod(i-index+N/2)-N/2);
   const depth=distance<.5?'front':distance<1.5?'side':'back';
   if(tile.dataset.depth!==depth)tile.dataset.depth=depth;
  });
  current=index;
  $('name').textContent=shows[index][0];
  $('role').textContent=shows[index][1];
  renderCounts(index);
 }
}
function paint(){
 tiles.forEach((tile,i)=>tile.classList.toggle('lit',count(i)>0));
}
paint();
function stopMotion(){
 if(frame)cancelAnimationFrame(frame);
 frame=0;
}
function move(end,ms=320){
 stopMotion();
 const from=offset,start=performance.now();
 if(reduce||Math.abs(end-from)<.001){offset=end;draw();return}
 function tick(now){
  const t=Math.min(1,Math.max(0,(now-start)/ms));
  offset=end+(from-end)*(1-t)**3;
  draw();
  frame=t<1?requestAnimationFrame(tick):0;
 }
 frame=requestAnimationFrame(tick);
}
new ResizeObserver(resize).observe(stage);resize();
stage.ondragstart=stage.oncontextmenu=e=>e.preventDefault();
stage.onpointerdown=e=>{
 if(drag||e.button!==0||!step)return;
 const interrupted=!!frame;
 stopMotion();
 try{stage.setPointerCapture(e.pointerId)}catch{}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:e.clientX,start:offset,
  t:e.timeStamp,down:e.timeStamp,v:0,moved:false,interrupted,vertical:false};
};
function track(e){
 const dx=e.clientX-drag.origin;
 const dy=e.clientY-drag.y;
 if(!drag.moved){
  if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
  if(Math.abs(dy)>Math.abs(dx)){drag.vertical=true;return}
  drag.moved=true;
 }
 const dt=e.timeStamp-drag.t;
 if(dt>0){
  const velocity=(e.clientX-drag.x)/Math.max(5,dt);
  drag.v=dt>85?velocity:drag.v+(velocity-drag.v)*(1-Math.exp(-dt/28));
  drag.x=e.clientX;drag.t=e.timeStamp;
 }
 offset=drag.start-dx/(step*1.55);
}
stage.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 track(e);
 if(drag.moved&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw()});
};
stage.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 if(e.clientX!==drag.x||!drag.moved)track(e);
 const {moved,v,t,down,interrupted,vertical,start}=drag;
 drag=null;stopMotion();
 if(!moved){
  if(!vertical&&!interrupted&&e.timeStamp-down<420)flipRing();
  else move(Math.round(offset),210);
  return;
 }
 draw();
 const glide=e.timeStamp-t<75?Math.max(-.72,Math.min(.72,v*115/(step*1.55))):0;
 let target=Math.round(offset-glide);
 // Short throws advance at most one station, even with noisy release velocity.
 if(Math.abs(offset-start)<1)target=Math.max(Math.round(start)-1,Math.min(Math.round(start)+1,target));
 move(target,180+Math.min(200,Math.abs(target-offset)*180));
};
function cancelDrag(e){
 if(!drag||(e.pointerId!=null&&e.pointerId!==drag.id))return;
 drag=null;move(Math.round(offset),210);
}
stage.onpointercancel=stage.onlostpointercapture=cancelDrag;
window.addEventListener('blur',cancelDrag);
window.addEventListener('pointerup',cancelDrag);
window.addEventListener('pointercancel',cancelDrag);
document.onkeydown=e=>{
 if(drag||document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return;
 if(e.key==='ArrowLeft')move(Math.round(offset)-1);
 if(e.key==='ArrowRight')move(Math.round(offset)+1);
 if(e.key==='Enter'&&e.target===document.body)flipRing();
};
for(const dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()};
}
function renderCounts(i){
 const limits=shows[i][2];
 $('counts').replaceChildren();
 for(const [city,max] of Object.entries(limits)){
  const row=document.createElement('div');row.className='counter';
  row.innerHTML='<span>'+city+'</span><button aria-label="减少'+city+'场次">−</button><input inputmode="numeric" aria-label="'+city+'场次，共'+max+'场"><em>/'+max+'</em><button aria-label="增加'+city+'场次">+</button>';
  const [,minus,input,,plus]=row.children;
  function set(n,blank=false){
   const x=records[i][city]=Math.max(0,Math.min(max,Math.trunc(+n)||0));
   if(i===2)$('hint').textContent='';input.value=blank?'':x;minus.disabled=!x;plus.disabled=x===max;persist();paint();
  }
  input.onfocus=()=>input.select();input.oninput=()=>set(input.value,input.value==='');
  input.onblur=()=>set(input.value);minus.onclick=()=>set(records[i][city]-1);plus.onclick=()=>set(records[i][city]+1);
  input.value=records[i][city];minus.disabled=!records[i][city];plus.disabled=records[i][city]===max;$('counts').append(row);
 }
}
// Poster coordinates are in pixels on a 3:4 canvas.
function compose(ids){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1600;
 const ctx=canvas.getContext('2d'),[sum,cities,works]=totals();
 const ink='#faf5ec',gray='#e8cda3',white='#fff';
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(s,x,y,size,weight=500,color=ink,align='left',limit=1080){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif';
  ctx.textAlign=align;ctx.fillText(s,x,y,limit);
 }
 const glow=ctx.createRadialGradient(230,380,0,230,380,1160);
 glow.addColorStop(0,'#382b1c');glow.addColorStop(.56,'#18140f');glow.addColorStop(1,'#080807');
 rect(0,0,1200,1600,glow);
 const signature=$('signature').value.trim();
 const heading=(signature?signature+' with':'With')+' Quinn 2026 on stage';
 let size=76;
 do{
  ctx.font='italic '+size+'px Georgia,"Times New Roman","PingFang SC",serif';
  if(ctx.measureText(heading).width<=1080)break;
  size-=2;
 }while(size>=32);
 ctx.fillStyle=gray;
 ctx.fillText(heading,56,116,1088);
 const layouts=[
  [],[[0,0,1088,954]],
  [[0,0,537,954],[551,0,537,954]],
  [[0,0,708,954],[722,0,366,470],[722,484,366,470]]
 ];
 let cells=layouts[works];
 if(!cells){
  cells=[];
  [Math.floor(works/2),Math.ceil(works/2)].forEach((n,row)=>{
   const w=(1088-14*(n-1))/n;
   for(let col=0;col<n;col++)cells.push([col*(w+14),row*484,w,470]);
  });
 }
 ids.forEach((i,k)=>{
  const [left,top,w,h]=cells[k],x=left+56,y=top+176;
  const img=images[i][1],[title,role]=shows[i];
  const iw=img.naturalWidth,ih=img.naturalHeight;
  const scale=Math.min(iw/w,ih/h);
  const sw=w*scale,sh=h*scale;
  const xFocus=[.46,.55,.5,.53,.48,.54,.50][i];
  const sx=Math.max(0,Math.min(iw-sw,iw*xFocus-sw/2));
  const sy=(ih-sh)*[.24,.025,.12,.015,.21,.035,.05][i];
  ctx.save();ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,18);else ctx.rect(x,y,w,h);
  ctx.clip();
  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  const bottom=y+h,fade=ctx.createLinearGradient(0,bottom-Math.min(310,h*.45),0,bottom);
  fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,.85)');
  rect(x,y,w,h,fade);
  const bigger=h>500,pad=bigger?32:19;
  text(title,x+pad,bottom-(bigger?83:59),bigger?51:34,600,white,'left',w-2*pad);
  text(role+'  /  '+count(i)+' 场',x+pad,bottom-(bigger?34:20),bigger?32:25,500,white,'left',w-2*pad);
  ctx.restore();
 });
 const wish=$('wish').value.trim();
 const baseline=wish?1240:1305;
 text('这一年，和苗梦初相见了 '+sum+' 次',56,baseline,62,600);
 text('一起走过了 '+cities+' 座城市，见证了 '+works+' 部作品的现场',56,baseline+80,41,400,gray);
 if(wish){
  const chars=Array.from(wish);
  const lines=[wish];
  if(chars.length>19){
   let cut=Math.ceil(chars.length/2);
   for(let j=8;j<chars.length-5;j++){
    if('，。！？、；：,'.includes(chars[j])){cut=j+1;break}
   }
   while('，。！？、；：,'.includes(chars[cut])&&cut<18)cut++;
   lines.splice(0,1,chars.slice(0,cut).join(''),chars.slice(cut).join(''));
  }
  lines.forEach((line,i)=>text((i?'':'“')+line+(i===lines.length-1?'”':''),56,1441+i*66,48,400,ink));
 }
 return canvas.toDataURL('image/png');
}
let selected=[],pending=0;
async function ensureStill(i){
 const img=images[i][1];
 if(img.complete&&img.naturalWidth)return;
 if(img.complete)img.src=assets[img.dataset.key]||'./images/'+i+'1.webp?retry='+Date.now();
 await new Promise((resolve,reject)=>{
  function done(){
   clearTimeout(timer);
   img.removeEventListener('load',done);
   img.removeEventListener('error',fail);
   if(img.naturalWidth)resolve();else reject(Error('missing still'));
  }
  function fail(){if(img.complete)done()}
  const timer=setTimeout(done,5000);
  img.addEventListener('load',done);img.addEventListener('error',fail);
  if(img.complete)done();
 });
}
function flushMessage(){
 if(!pending)return;
 clearTimeout(pending);pending=0;refreshPoster();
}
$('save').addEventListener('click',flushMessage);
$('result').addEventListener('close',()=>{clearTimeout(pending);pending=0});

function refreshPoster(){
 $('save').href=$('poster').src=compose(selected);
}
function updateMessage(event){
 if(event.isComposing)return;
 const wish=$('wish');
 const chars=Array.from(wish.value).slice(0,25);
 if(wish.value!==chars.join(''))wish.value=chars.join('');
 $('limit').textContent=chars.length+'/25';
 clearTimeout(pending);pending=setTimeout(flushMessage,160);
}
for(const field of [$('signature'),$('wish')]){
 field.oninput=updateMessage;
 field.oncompositionend=updateMessage;
}
$('summary').onclick=async()=>{
 selected=shows.map((_,i)=>i).filter(count);
 if(!selected.length)return;
 $('summary').disabled=true;
 try{
  $('hint').textContent='';
  await Promise.all(selected.map(ensureStill));
  refreshPoster();
  $('result').querySelector('p').textContent='也可以长按海报保存';
  $('result').showModal();
 }catch{$('hint').textContent='图片加载失败，请重试'}
 finally{$('summary').disabled=false}
};

if('serviceWorker' in navigator && location.protocol==='https:'){
 window.addEventListener('load',async()=>{
  try{
   await navigator.serviceWorker.register('./sw.js');
   const reg=await navigator.serviceWorker.ready;
   reg.active?.postMessage('warm');
  }catch{} // The embedded document also works without browser storage.
 });
}
