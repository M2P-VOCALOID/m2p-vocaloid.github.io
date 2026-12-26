'use strict';
// 曲名、YouTube動画ID、作品情報、動画の種類、再生時間
const tracks = [
  ["Before I Knew", "qsY2-8HziM4", "M2P · AD:HOUSE 14", "Original", "3:56"],
  ["DrivenSnow", "dMHWdTIk4NE", "M2P · memory leak_02", "Original", "3:13"],
  ["Lonely Universe", "x0LF3tlMFYs", "M2P Remix · Remix_01", "M2P Remix", "4:15"],
  ["Still Saving...", "uW_EupZHPKM", "LOST＋FOUND · 1st EP", "EP 試聴", "1:46"],
  ["XP", "GUtER3yhm6o", "M2P · memory leak_01", "EP 試聴", "2:20"]
];
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const create = tag => document.createElement(tag);
const pad = n => String(n).padStart(2,'0');
const clock = new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit', minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function tick(){
  const now = new Date();
  $('#jst').textContent = clock.format(now);
  $('#jst').dateTime = now.toISOString();
  $('#jst').title = '日本時間 (JST)';
}
tick();
setInterval(tick,1000);

// 星屑は同じ位置に固定し、大きな星だけをゆっくり点滅させる。
let seed=501;
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function sparkle(box,x,y,kind,size,color){
  const star=create('i');
  star.className=kind;
  star.ariaHidden="true";
  star.style.cssText='--x:'+x+'%;--y:'+y+'%;--d:-'+(rand()*5)+'s;'+(size?'--s:'+size+'px;--color:'+color:'');
  box.append(star);
}
for(let n=0;n<430;n++){
  const k=rand();
  sparkle($('.sky'),rand()*100,rand()*100,k>.88?'sparkle':'',k>.88?5+rand()*13:(k>.64?2:1),['#fff','#7facff','#6475db','#394cc3','#d0efff'][n%5]);
}
[30,45,70,98,40,55,80,55,24,64,85,50,30,60].forEach(h=>{
  const bar=create('i');bar.style.cssText='--h:'+h+'%;--d:-'+rand()+'s';$('.bars').append(bar)
});

let active=0;
let video=null;
function stop(){
  if(video) video.remove();
  video=null;
  $('#music').classList.remove('playing');
  $('#watch').hidden=false;
  $('#play').title='再生';
  $('#play').setAttribute('aria-label','再生');
}
function play(){
  if(location.protocol==='file:'){
    window.open($('#direct').href,'_blank','noopener');
    return;
  }
  if(video)stop();
  $('#watch').hidden=true;
  $('#music').classList.add('playing');
  video=create('iframe');
  video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  video.allowFullscreen=true;
  video.title=tracks[active][0]+' | YouTube';
  video.referrerPolicy='strict-origin-when-cross-origin';
  video.src='https://www.youtube-nocookie.com/embed/'+tracks[active][1]+'?autoplay=1&playsinline=1&rel=0';
  $('.screen').append(video);
  if(!maximized)$('#music').scrollIntoView({block:'start'});
  $('#play').title='再生を終了';
  $('#play').setAttribute('aria-label','再生を終了');
}
function select(index,autoplay=false){
  stop();
  active=(index+tracks.length)%tracks.length;
  const [name,id,credit]=tracks[active];
  $('#name').textContent=name;
  $('#credit').textContent=credit;
  $('#trackNo').textContent='TRACK '+pad(active+1)+' / '+pad(tracks.length);
  $('#cover').src='assets/'+id+'.jpg';
  $('#cover').alt=name;
  $('#watch').href=$('#direct').href='https://youtu.be/'+id;
  $('#watch').setAttribute('aria-label',name+' を再生');
  $('#direct').setAttribute('aria-label',name+' をYouTubeで開く');
  $$('.row').forEach((row,i)=>row.setAttribute('aria-current',String(i===active)));
  if(autoplay)play();
}
tracks.forEach(([name,id,,type,length],index)=>{
  const row=create('button');
  row.className='row';
  row.innerHTML='<span class="num"></span><img alt=""><span><span class="title"></span><small></small></span><time></time>';
  row.querySelector('.num').textContent=pad(index+1);
  row.querySelector('img').src='assets/'+id+'.jpg';
  row.querySelector('.title').textContent=name;
  row.querySelector('small').textContent=type;
  row.querySelector('time').textContent=length;
  row.title=name+' を選択';
  row.addEventListener('click',()=>{
    if(index===active && !video){play()}
    else if(index!==active){select(index,!!video)}
    if(!maximized&&$('.screen').getBoundingClientRect().top<70)$('#music').scrollIntoView({block:'start'});
  });
  $('.playlist').append(row);
});
select(0);
$('#prev').onclick=()=>select(active-1,!!video);
$('#next').onclick=()=>select(active+1,!!video);
$('#play').onclick=()=>video?stop():play();
$('#watch').onclick=e=>{
  if(location.protocol==='file:'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();play();
};

let maximized=null;
let recent=null;
let hideNotice;
const panels=$$('.win');
const notice=$('.notification');
function tab(panel){return $('a[href="#'+panel.id+'"]')}
function collapse(panel,value){
  if(value&&panel.id==='music')stop();
  panel.classList.toggle('collapsed',value);
  tab(panel).classList.toggle('minimized',value);
  const button=panel.querySelector('.min');
  button.title=value?'元に戻す':'最小化';
  button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-expanded',String(!value));
}
function zoom(panel){
  const open=!!panel;
  const target=panel||maximized;
  if(!target)return;
  if(open)collapse(target,false);
  maximized=panel;
  const button=target.querySelector('.max');
  button.title=open?'元のサイズに戻す':'最大化';
  button.setAttribute('aria-label',button.title);
  target.classList.toggle('zoom',open);
  target.scrollTop=0;
  $('.shade').hidden=!open;
  for(const sibling of [...panels,$('header'),$('.notification')]){
    sibling.inert=open&&sibling!==target;
  }
  button.focus({preventScroll:true});
}
function reveal(panel){
  panel.hidden=false;
  if(maximized)zoom(null);
  if(recent===panel)notice.hidden=true;
  tab(panel).classList.remove('closed');
  collapse(panel,false);
  panel.focus({preventScroll:true});
  panel.scrollIntoView({block:'start'});
}
function closePanel(panel){
  if(maximized)zoom(null);
  if(panel.id==='music')stop();
  collapse(panel,false);
  panel.hidden=true;
  tab(panel).classList.add('closed');
  tab(panel).focus({preventScroll:true});
  recent=panel;
  notice.querySelector('span').textContent=panel.querySelector('h2').textContent+' を閉じました';
  notice.hidden=false;
  clearTimeout(hideNotice);
  hideNotice=setTimeout(()=>notice.hidden=true,4400);
}
panels.forEach(panel=>{
  panel.tabIndex=-1;
  const tools=create('div');
  tools.className='tools';
  const controls=[
    ['min','最小化',()=>{if(maximized)zoom(null);collapse(panel,!panel.classList.contains('collapsed'))}],
    ['max','最大化',()=>zoom(maximized?null:panel)],
    ['close','閉じる',()=>closePanel(panel)]
  ];
  controls.forEach(([kind,title,handler])=>{
    const button=create('button');
    button.className=kind+' raised';
    button.title=title;
    button.setAttribute('aria-label',title);
    button.onclick=handler;tools.append(button);
  });
  panel.querySelector('.titlebar').append(tools);
  panel.querySelector('.titlebar').ondblclick=e=>{if(!e.target.closest('button'))zoom(maximized?null:panel)};
  tab(panel).onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();reveal(panel);
    if(location.hash!=='#'+panel.id)history.pushState(null,'','#'+panel.id);
  };
});
$('.shade').onclick=()=>zoom(null);
notice.querySelector('button').onclick=()=>reveal(recent);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&maximized)zoom(null)});
window.onhashchange=()=>{
  const panel=panels.find(item=>'#'+item.id===location.hash);
  if(panel)reveal(panel);
};
