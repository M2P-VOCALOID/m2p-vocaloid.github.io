'use strict';

function contact(){
  const screen=generation;
  page.innerHTML=`
    <div class="mail-sheet sunk">
      <div class="mail-head">
        <div><h3>お問い合わせ</h3><p>To&nbsp; M2P</p></div>
        <div class="postage" aria-hidden="true">
          <img src="assets/m2p-icon.png" alt="" width="52" height="52">
          <svg viewBox="0 0 104 60" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="31" cy="30" r="27"/><circle cx="31" cy="30" r="23"/>
            <path d="M1 22h59M1 38h59M59 20q12-6 22 0t22 0m-44 9q12-6 22 0t22 0m-44 9q12-6 22 0t22 0"/>
            <text x="31" y="35" text-anchor="middle" stroke="none" fill="currentColor" font-size="14" font-weight="bold">M2P</text>
          </svg>
        </div>
      </div>
      <section class="mail-route">
        ${icon('score-art')}
        <div>
          <h4>楽曲制作のご依頼</h4>
          <p id="commission-note"></p>
          <div id="commission-action" role="status"></div>
        </div>
      </section>
      <section class="mail-route">
        ${icon('chat-art')}
        <div>
          <h4>コラボ・その他のお問い合わせ</h4>
          <p>コラボのお誘いやご質問は、X（Twitter）のDMへどうぞ。</p>
          <div class="tools-row">
            <a class="raised util-btn" href="https://x.com/messages/compose?recipient_id=1432421350883217412" rel="noopener noreferrer" target="_blank">${icon('x')}XでDMを開く <span aria-hidden="true">↗</span></a>
            <a class="text" href="https://x.com/m2p_blue_error" rel="noopener noreferrer" target="_blank" aria-label="Xプロフィール @m2p_blue_error">@m2p_blue_error</a>
          </div>
        </div>
      </section>
    </div>
`;
  const note=$('#commission-note'),destination=$('#commission-action');
  function show(url){

    if(url){
      txt(note,'楽曲の用途やご希望の納期、ご予算をわかる範囲でお聞かせください。');
      const link=element('a','raised util-btn','依頼用Googleフォームを開く');
      link.append(element('span','','↗'));link.lastChild.setAttribute('aria-hidden','true');
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';destination.replaceChildren(link);
    }else{
      txt(note,'楽曲制作の受付は、準備が整い次第こちらでご案内します。');
      const status=element('span','mail-pending','フォーム準備中');
      status.insertAdjacentHTML('afterbegin',icon('clock'));destination.replaceChildren(status);
    }
  }
  async function loadContact(){
    txt(destination,'読み込み中…');
    try{
      const data=await api('contact');
      if(screen!==generation)return;
      show(data.formUrl);
    }catch{
      if(screen!==generation)return;
      txt(note,'楽曲制作の受付状況は、M2Pの共通窓口でご確認ください。');
      destination.replaceChildren(desktopLink('楽曲制作のお問い合わせ窓口を開く','#contact'));
      if(dataOrigin)destination.append(' ',action('再読み込み',loadContact));
    }
  }
  loadContact();
}

// A direct link works on first load as well as Back / Forward.
function routeContact(){
  if(location.hash==='#contact'){
    if(!app.open||app.dataset.app!=='contact')launch('contact');
  }else if(app.open&&app.dataset.app==='contact')app.close();
}
app.addEventListener('close',()=>{
  if(!app.open&&app.dataset.app==='contact'&&location.hash==='#contact'){
    history.replaceState(null,'',location.pathname+location.search);
  }
});
window.addEventListener('hashchange',routeContact);
routeContact();
