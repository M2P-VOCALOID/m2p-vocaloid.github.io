'use strict';
const app=$('#utility'),page=$('#util-page'),welcome=$('#welcome');
const apps={bin:['Recycle Bin','trash-art'],memory:['Memory Archive','album-art'],visual:['Visualizer.exe','visual-art'],guest:['Guestbook','book-art'],contact:['Contact','mail-art']};
const storageKey='m2p-restored-v1';
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
function txt(el,value){el.textContent=value;return el}
function element(tag,cn,text){const el=create(tag);el.className=cn;if(text!==undefined)txt(el,text);return el}
function action(label,handler,primary=false){
  const el=element('button','raised util-btn'+(primary?' primary':''),label);
  el.type='button';el.onclick=handler;return el;
}
function message(err){return err instanceof TypeError?'接続できません。通信環境をご確認ください。':err.message}
async function api(path){
  if(!dataOrigin)throw Error('共有ページからご覧ください。');
  const res=await fetch(dataOrigin+'/api/'+path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10500)});
  if(!res.ok)throw Error('共有データを読み込めませんでした。');
  return res.json();
}
function desktopLink(label,hash=''){
  const el=element('a','text',label+' ↗');
  el.href=sharedDesktop+'/'+hash;
  el.target='_blank';el.rel='noopener noreferrer';
  return el;
}
function entry(){
  clearTimeout(window.autoBoot);
  welcome.classList.add('replay');
  if(!welcome.open)welcome.showModal();
  window.autoBoot=setTimeout(()=>welcome.close(),3400);
}
welcome.onclose=()=>clearTimeout(window.autoBoot);
$('#skip').onclick=()=>welcome.close();
function toggleSize(large){
  app.classList.toggle('large',large);
  const b=app.querySelector('.max');
  b.title=large?'元のサイズに戻す':'最大化';b.setAttribute('aria-label',b.title);
}
app.querySelector('.close').onclick=()=>app.close();
app.querySelector('.max').onclick=()=>toggleSize(!app.classList.contains('large'));
app.querySelector('.titlebar').ondblclick=e=>{if(!e.target.closest('button'))app.querySelector('.max').click()};
app.onclick=e=>{
  if(e.target!==app)return;
  const rect=app.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)app.close();
};
let generation=0,cleanup=()=>{};
function clearPage(){
  generation++;cleanup();cleanup=()=>{};
  page.querySelectorAll('audio').forEach(a=>a.pause());
  page.replaceChildren();page.scrollTop=0;
}
app.onclose=()=>{if(!app.open){clearPage();toggleSize(false)}};
function launch(key,selected){
  if(key==='welcome'){entry();return}
  if(maximized)zoom(null);
  clearPage();
  app.dataset.app=key;
  txt($('#util-title'),apps[key][0]);
  $('#util-icon').setAttribute('href','#'+apps[key][1]);
  if(!app.open)app.showModal();
  if(key==='visual')visualizer(selected);
  else if(key==='guest')guestbook();
  else if(key==='contact')contact();
  else explorer(key==='bin'?'bin':selected?.section||'works',selected?.id);
}
$$('[data-app]').forEach(b=>b.onclick=()=>launch(b.dataset.app));
$('#song-memory').onclick=()=>launch('memory',{id:tracks[active][1]});
$('#song-fx').onclick=()=>launch('visual',{song:active});
const works=[
  ['2026.10.02','Diverse System のコンピレーション『AD:HOUSE 14』収録曲。アルバムは2026年8月16日発売。10月2日にDiverse Systemのチャンネルで公開。'],
  ['2026.01.08','「memory leak_02」として発表したオリジナル曲。Botanica、Hyperpop。'],
  ['2026.04.07','「Remix_01」として公開した「Lonely Universe」のリミックス。Botanica、dariacore。'],
  ['2026.07.24','LOST＋FOUND の1st EP。ボーマス63に向けて公開したクロスフェード。'],
  ['2025.10.22','M3-2025秋に向けたコンピレーションEPのクロスフェード。「memory leak_01」として公開。']
].map(([date,notes],i)=>({date,notes,index:i,id:tracks[i][1],kind:'track',title:tracks[i][0],img:'assets/'+tracks[i][1]+'.jpg'})).sort((a,b)=>b.date.localeCompare(a.date));
const scraps=[
  {id:'future',kind:'text',title:'届かなかった未来.txt',notes:'朝、古いパソコンが起動した。\n時計だけが十五年前で止まっていた。\n\nあの頃の僕が、デスクトップに\n「いつか」という名前のフォルダを作っていた。\n\n開くと、何もなかった。\n\n今日の音をひとつ、そこに保存した。',date:'テキスト',caption:'このサイトのための短い創作。'},
  {id:'wave00',kind:'audio/mpeg',title:'sound_test_00.mp3',date:'試聴音源 · 0:20',src:'assets/test-00.mp3',notes:'サイトの初期案でプレーヤーを試すためにAIで作った20秒の環境音楽。M2Pの楽曲とは別のテスト音源です。'},
  {id:'first',kind:'image',title:'desktop_old.webp',date:'旧背景',img:'assets/first-draft.webp',notes:'最初のデザイン案で生成した夕暮れの街。現在のコラージュにたどり着く前の、もう一つのデスクトップ。'}
];
let library={items:[],notes:[]},networkError='';
let restored=new Set();
try{restored=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{}
function allItems(){return [...library.items.map(f=>({...f,date:new Date(f.posted).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo'}),postedFile:true,src:dataOrigin+'/api/fragment/'+encodeURIComponent(f.id)})),...scraps]}
function restore(id,enabled){
  if(enabled)restored.add(id);else restored.delete(id);
  let status=enabled?'Memory Archive の「復元済み」に移しました。':'ごみ箱に戻しました。';
  try{localStorage.setItem(storageKey,JSON.stringify([...restored]))}catch{status+=' このタブを閉じるとリセットされます。'}
  openLibrary(enabled?'saved':'bin',id,status);
}
function openLibrary(section,id,notice){
  const key=section==='bin'?'bin':'memory';
  app.dataset.app=key;txt($('#util-title'),apps[key][0]);$('#util-icon').setAttribute('href','#'+apps[key][1]);
  page.querySelectorAll('audio').forEach(a=>a.pause());
  page.innerHTML='<div class="locations"></div><div class="explorer sunk"></div><div class="status inset" role="status"></div>';
  const tabs=$('.locations'),explorerView=$('.explorer'),status=page.querySelector('.status');
  const items=allItems(),files=section==='works'?works:items.filter(x=>restored.has(x.id)===(section==='saved'));
  const paths=element('div','paths'),details=element('article','preview');
  for(const [value,title,symbol] of [['works','作品','album-art'],['saved','復元済み','folder'],['bin','ごみ箱','trash-art']]){
    const b=action(title,()=>openLibrary(value));b.insertAdjacentHTML('afterbegin',icon(symbol));
    b.setAttribute('aria-pressed',String(value===section));tabs.append(b);
  }
  const describe=section==='works'?'作品の記録を選択できます。':'復元の状態はこのブラウザに保存されます。';
  txt(status,notice||networkError||files.length+' 件　'+describe);
  if(networkError)status.append(' ',desktopLink('M2Pのデスクトップを開く'));
  if(!files.length){
    const empty=element('div','empty',section==='saved'?'まだ復元したファイルがありません。':'ごみ箱は空です。');
    empty.style.gridColumn='1/-1';empty.append(create('br'),action(section==='saved'?'ごみ箱を開く':'復元済みを開く',()=>openLibrary(section==='saved'?'bin':'saved')));
    explorerView.append(empty);return;
  }
  explorerView.append(paths,details);
  const choose=(f,button)=>{
    details.querySelector('audio')?.pause();details.replaceChildren();
    for(const b of paths.children)b.setAttribute('aria-current',String(b===button));
    if(paths.scrollWidth>paths.clientWidth)paths.scrollLeft=button.offsetLeft-paths.firstChild.offsetLeft;
    if(f.img){const img=element('img','artwork');img.src=f.img;img.alt=f.title;details.append(img)}
    const main=element('h3','',f.title);
    details.append(element('div','type',f.date),main);
    if(f.kind.startsWith('audio/')){
      const audio=create('audio');if(f.postedFile)audio.crossOrigin='anonymous';audio.controls=true;audio.preload='metadata';audio.src=f.src;
      audio.onplay=()=>{if(video)stop()};
      audio.onerror=()=>txt(status,'音源を読み込めません。再度開いてみてください。');
      details.append(audio);
    }
    if(f.notes)details.append(element('p','util-text'+(f.id==='future'?' poem':''),f.notes));
    if(f.caption)details.append(element('p','muted',f.caption));
    const tools=element('div','file-action');details.append(tools);
    if(f.kind==='track'){
      tools.append(action('プレーヤーで開く',()=>{
        app.close();reveal($('#music'));select(f.index,true);
      },true),action('Visualizer.exe',()=>launch('visual',{song:f.index})));
      const memo=library.notes.find(x=>x.track===f.id)?.notes;
      if(memo){
        const block=element('div','memo');block.append(element('h4','','制作メモ'));
        if(memo)block.append(element('p','util-text',memo));
        details.append(block);
      }
    }else{
      tools.append(action(section==='bin'?'復元する':'ごみ箱に戻す',()=>restore(f.id,section==='bin'),true));
      if(f.kind.startsWith('audio/'))tools.append(action('Visualizer.exe',()=>launch('visual',{audio:f})));

    }
  };
  for(const f of files){
    const b=element('button','path'),label=create('span');
    if(f.img){const img=create('img');img.src=f.img;img.alt='';b.append(img)}
    else b.innerHTML=icon(f.kind==='text'?'doc':'disc');
    label.append(element('strong','',f.title),element('small','',f.date));b.append(label);
    b.onclick=()=>choose(f,b);paths.append(b);
  }
  const pick=Math.max(files.findIndex(item=>item.id===id),0);
  choose(files[pick],paths.children[pick]);
}
async function loadLibrary(){
  try{library=await api('library');networkError=''}
  catch(e){networkError='追加音源・制作メモはこちらから。'}
}
async function explorer(which,id){
  const token=generation;page.append(element('p','status','ファイルを開いています…'));
  await loadLibrary();if(token===generation)openLibrary(which,id);
}
