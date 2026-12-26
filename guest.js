'use strict';
function guestbook(){
  const token=generation;
  const marks=['disc','pc','album-art','globe','visual-art'];
  page.innerHTML='<div class="book-top"><h3>足跡帳</h3><button class="raised util-btn push" id="refresh">更新</button></div><div id="write"></div><p id="book-info" class="status inset" role="status"></p><div class="sunk entries"></div>';
  const info=$('#book-info'),list=$('.entries'),compose=$('#write'),top=$('#refresh');
  const more=action('以前の書き込み',()=>load(before));
  let before=0,pending=false;
  more.id='more';more.hidden=true;page.append(more);
  const write=desktopLink('足跡帳を開く','#guestbook');
  write.className='raised util-btn primary';
  const infoBox=element('div','tools-row composer inset');
  infoBox.append(write,element('span','muted','M2Pの共通の足跡帳が別タブで開きます。書き込みにはサインインが必要です。'));
  compose.append(infoBox);
  if(!dataOrigin){top.hidden=true;list.hidden=true;return}
  function refresh(){if(document.visibilityState==='visible'&&token===generation)load()}
  document.addEventListener('visibilitychange',refresh);
  cleanup=()=>document.removeEventListener('visibilitychange',refresh);
  function renderPost(post){
    const node=element('article','post'),box=create('div'),head=element('div','tools-row');
    node.innerHTML=icon(marks[post.stamp]||'disc');
    const time=element('time','',new Date(post.posted).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}));
    head.append(element('b','post-name',post.nickname),time);

    box.append(head,element('p','post-message',post.message));node.append(box);return node;
  }
  async function load(cursor=0){
    if(pending||token!==generation)return;
    pending=true;top.disabled=more.disabled=true;txt(info,'読み込み中…');
    try{
      const data=await api('book'+(cursor?'?before='+cursor:''));
      if(token!==generation)return;
      if(!cursor)list.replaceChildren();
      for(const post of data.entries)list.append(renderPost(post));
      if(!list.children.length)list.append(element('p','empty','まだ書き込みはありません。最初の足跡を残してみませんか。'));
      before=data.entries.at(-1)?.id||0;more.hidden=!data.more;txt(info,'');
    }catch{txt(info,'一覧を読み込めませんでした。「足跡帳を開く」からご覧ください。')}
    finally{pending=false;top.disabled=more.disabled=false}
  }
  top.onclick=()=>load();load();
}
if(location.hash==='#guestbook')launch('guest');
