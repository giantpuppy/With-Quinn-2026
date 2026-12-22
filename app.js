'use strict';
const $=id=>document.getElementById(id);
const shows=[
 ['花木兰','花木兰',{西安:2},[.5,.78]],
 ['赵氏孤儿','程妻',{上海:1},[.5,.34]],
 ['雌雄','沈不疑',{北京:4},[.40,.5]],
 ['风声','李宁玉',{上海:15,北京:6},[.48,.5]],
 ['美拉德前滩音乐节','苗梦初',{上海:1},[.5,.36]],
 ['爵妙人生','苗梦初',{上海:1},[.5,.08]],
 ['嫌疑人X的献身','花冈靖子',{上海:2},[.98,.5]]
];
const key='with-quinn-2026-v1',N=shows.length,mod=n=>((n%N)+N)%N;
let data;
try{data=JSON.parse(localStorage.getItem(key))}catch{}
const records=shows.map(([, ,limits],i)=>Object.fromEntries(Object.entries(limits).map(([c,max])=>[c,Math.min(max,Math.max(0,parseInt(data?.[i]?.[c])||0))])));
const count=i=>Object.values(records[i]).reduce((a,b)=>a+b,0);
function totals(){
 const cities=new Set();let sum=0,works=0;
 records.forEach((row,i)=>{sum+=count(i);if(count(i))works++;for(const c in row)if(row[c])cities.add(c)});
 return [sum,cities.size,works];
}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(records))}catch{}
 const [sum]=totals();$('summary').textContent='我的年度观演'+(sum?' · '+sum+' 场':'');
}
persist();
const images=shows.map(([title,role,,focus],i)=>[0,1].map(side=>{
 const img=new Image();img.className='face';img.draggable=false;
 img.alt=title+(side?' · '+role:'');img.src='./images/'+i+side+(i===2&&!side?'.jpg':'.webp');
 img.onerror=()=>{img.onerror=null;img.src='./images/'+i+(1-side)+(i===2&&side?'.jpg':'.webp');img.dataset.failed='1'};
 const pos=side?focus:[.5,i===5?.08:i===2?.1:.5];
 img.style.objectPosition=pos.map(v=>v*100+'%').join(' ');
 if(i===1&&side)img.style.objectPosition='50% 35%';
 return img;
}));
const stage=$('stage'),ring=$('ring'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

let offset=0,width,step,drag,frame,current=-1;
const flipped=shows.map(()=>false);
function flip(i){
 flipped[i]=!flipped[i];
 const face=tiles[i].firstChild;
 face.style.transform='rotateY('+(flipped[i]?180:0)+'deg)';
 tiles[i].setAttribute('aria-pressed',String(flipped[i]));
}

const tiles=images.map(pair=>{
 const tile=document.createElement('div');tile.className='tile';
 const face=document.createElement('span');face.className='sides';
 face.append(...pair);tile.append(face);
 tile.setAttribute('role','button');tile.setAttribute('aria-label',pair[0].alt+' 翻面');
 tile.setAttribute('aria-pressed','false');
 tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip(current)}};
 ring.append(tile);return tile;
});
function resize(){
 width=Math.min(stage.clientWidth*.382,stage.clientHeight*.53,300);
 step=width*1.18;
 tiles.forEach(tile=>Object.assign(tile.style,{width:width+'px',height:width*4/3+'px',left:-width/2+'px',top:-width*2/3+'px'}));
 draw();
}
function draw(){

 const R=N*step/(2*Math.PI);
 stage.style.perspective=width*5.4+'px';
 const index=mod(Math.round(offset));
 tiles.forEach((tile,i)=>{
  const d=mod(i-offset+N/2)-N/2,a=d*2*Math.PI/N;
  const depth=(1-Math.cos(a))/2;
  const x=R*Math.sin(a),z=-2*R*depth;
  tile.style.transform='translate3d('+x+'px,'+width*(.215-depth*.9)+'px,'+z+'px) rotateY('+a+'rad)';
  const distance=Math.abs(d);
  const focus=Math.min(1,Math.max(0,(distance-.12)/.84));
  const blur=focus*focus*(3-2*focus)*Math.min(5,width*.023)+depth*2;
  tile.tabIndex=i===index?0:-1;
  for(const img of tile.firstChild.children){
   img.style.setProperty('--blur',blur.toFixed(2)+'px');
   img.style.opacity=1-.52*depth;
  }
 });
 if(index!==current){
  current=index;
  $('name').textContent=shows[index][0];
  $('page').textContent='0'+(index+1)+' / 07';
  $('role').textContent=shows[index][1];
  renderCounts(index);
 }
}
function paint(){
 tiles.forEach((tile,i)=>tile.classList.toggle('lit',count(i)>0));
}
paint();
function move(end,ms=560){
 cancelAnimationFrame(frame);
 const start=performance.now(),from=offset;
 function tick(now){
  const t=reduce?1:Math.min(1,(now-start)/ms);
  offset=from+(end-from)*(1-(1-t)**3);
  draw();
  if(t<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
new ResizeObserver(resize).observe(stage);resize();
$('prev').onclick=()=>move(Math.round(offset)-1);
$('next').onclick=()=>move(Math.round(offset)+1);
stage.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 cancelAnimationFrame(frame);stage.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,origin:e.clientX,t:e.timeStamp,v:0,i:tiles.indexOf(e.target.closest('.tile')),moved:false};
};
stage.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;offset-=dx/step;
 if(Math.abs(e.clientX-drag.origin)>5)drag.moved=true;
 drag.v=.35*drag.v+.65*dx/Math.max(8,e.timeStamp-drag.t);
 drag.x=e.clientX;drag.t=e.timeStamp;draw();
};
stage.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const {i,moved,v,t}=drag;drag=null;
 if(!moved){const pick=i<0?current:i;move(offset+mod(pick-offset+3.5)-3.5);flip(pick);return}
 const glide=e.timeStamp-t<90?Math.max(-3,Math.min(3,v*260/step)):0;
 move(Math.round(offset-glide),Math.min(1100,460+Math.abs(glide)*180));
};
stage.onpointercancel=()=>{drag=null;move(Math.round(offset))};
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return;
 if(e.key==='ArrowLeft')$('prev').click();
 if(e.key==='ArrowRight')$('next').click();
 if(e.key==='Enter'&&e.target===document.body)flip(current);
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
  row.innerHTML='<span>'+city+' · 观演场次</span><button aria-label="减少'+city+'场次">−</button><input inputmode="numeric" aria-label="'+city+'场次"><button aria-label="增加'+city+'场次">+</button>';
  const [,minus,input,plus]=row.children;
  function set(n,blank=false){
   const x=records[i][city]=Math.max(0,Math.min(max,Math.trunc(+n)||0));
   input.value=blank?'':x;minus.disabled=!x;plus.disabled=x===max;persist();paint();
  }
  input.onfocus=()=>input.select();input.oninput=()=>set(input.value,input.value==='');
  input.onblur=()=>set(input.value);minus.onclick=()=>set(records[i][city]-1);plus.onclick=()=>set(records[i][city]+1);
  input.value=records[i][city];minus.disabled=!records[i][city];plus.disabled=records[i][city]===max;$('counts').append(row);
 }
}
function report(){
 const [sum,cities,works]=totals();
 $('total').textContent=sum?sum+' 场演出 · '+cities+' 座城市 · '+works+' 部作品':'点选作品，回到圆环填写场次';
 $('list').replaceChildren();$('make').disabled=!sum;
 shows.forEach(([title],i)=>{
  const b=document.createElement('button');b.className='entry';
  b.innerHTML='<img alt="" src="'+images[i][1].src+'"><span>'+title+'</span><b>'+(count(i)?count(i)+' 场':'添加')+'</b><i class="'+(count(i)?'checked':'')+'">✓</i>';
  b.onclick=()=>{$('report').close();move(offset+mod(i-offset+3.5)-3.5);};$('list').append(b);
 });
}
$('summary').onclick=()=>{report();$('report').showModal()};
function compose(ids){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1600;
 const ctx=canvas.getContext('2d'),[sum,cities,works]=totals();
 const ink='#19191b',gray='#66666d';
 ctx.fillStyle='#faf9f6';ctx.fillRect(0,0,1200,1600);
 function text(s,x,y,size,weight=500,color=ink,align='left'){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial,"PingFang SC",sans-serif';ctx.textAlign=align;ctx.fillText(s,x,y);
 }
 text('With Quinn',60,126,94,700);text('2026',1140,126,94,700,ink,'right');
 text('A YEAR ON STAGE',64,188,27,600,gray);text('我的年度观演手记',1138,188,28,500,gray,'right');
 ctx.fillRect(60,226,1080,2);
 text('这一年，我和苗梦初相遇了 '+sum+' 次',60,323,56,600);
 text('一起走过了 '+cities+' 座城市，见证了 '+works+' 部作品的现场。',62,391,35,400,gray);
 const rows=works<4?[works]:[Math.floor(works/2),Math.ceil(works/2)];
 let k=0,y=463;
 for(const n of rows){
  const height=rows.length===1?964:463,w=Math.min((1080-(n-1)*20)/n,(height-85)*.75),h=w*4/3;
  for(let j=0;j<n;j++){
   const i=ids[k++],img=images[i][1],[title,role,,[fx,fy]]=shows[i];
   const x=(1200-n*w-(n-1)*20)/2+j*(w+20),top=y+(height-85-h)/2;
   const sw=Math.min(img.naturalWidth,img.naturalHeight*.75)*(i===1?.88:1),sh=sw*4/3;
   ctx.save();ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,top,w,h,16);else ctx.rect(x,top,w,h);ctx.clip();
   ctx.drawImage(img,(img.naturalWidth-sw)*fx,(img.naturalHeight-sh)*fy,sw,sh,x,top,w,h);ctx.restore();
   text(title,x,top+h+37,Math.min(32,Math.floor(w/title.length)),600);
   text(role+'  ·  '+count(i)+' 场',x,top+h+73,25,400,gray);
  }
  y+=rows.length===1?height:height+34;
 }
 ctx.fillStyle='#bbb9b4';ctx.fillRect(60,1485,1080,2);
 text('苗梦初  /  2026',60,1550,28,500);text('WITH QUINN',1140,1550,26,600,gray,'right');
 return canvas.toDataURL('image/png');
}
$('make').onclick=async()=>{
 const ids=shows.map((_,i)=>i).filter(count);
 if(!ids.length)return;
 $('make').disabled=true;
 try{
  await Promise.all(ids.map(i=>images[i][1].decode()));if(ids.some(i=>images[i][1].dataset.failed))throw Error('missing image');
  $('save').href=$('poster').src=compose(ids);
  $('result').showModal();
 }catch{$('total').textContent='图片加载失败，请重试'}
 finally{$('make').disabled=false}
};
