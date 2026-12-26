'use strict';
let youtubeApi;
function loadYoutubeApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!youtubeApi)youtubeApi=new Promise((resolve,reject)=>{
    window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
    const tag=create('script');tag.src='https://www.youtube.com/iframe_api';
    tag.onerror=()=>{youtubeApi=null;reject(new Error('YouTube に接続できません。'))};document.head.append(tag);
  });
  return youtubeApi;
}
function visualizer(input={}){
  const screen=generation;
  page.innerHTML='<div class="vis-deck"><div class="tools-row"><select aria-label="音源を選ぶ" id="v-source"></select><button class="util-btn raised" id="selectFile">手元の音源を開く</button><input hidden id="v-file" type="file" accept="audio/*"></div><div class="visual-monitor sunk"><canvas aria-label="Orbit ビジュアライザー"></canvas></div><div class="vis-controls tools-row"><div class="vis-source sunk" role="status"></div></div><div id="v-output"></div><p class="muted" id="v-hint"></p></div>';
  const canvas=$('.visual-monitor canvas'),ctx=canvas.getContext('2d'),source=$('#v-source'),output=$('#v-output'),display=$('.vis-source'),hint=$('#v-hint');
  const picker=$('#v-file');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false;
  let frame=0,audio=null,engine=null,meter=null,localUrl=null,player=null,run=0;
  let lastDraw=0,phase=0,previousTime=0,hit=0,measured=false;
  let bassMeter=null,bassDb=null,kick=null;
  const files=new Map();
  const pause=action('映像を止める',()=>{paused=!paused;txt(pause,paused?'映像を動かす':'映像を止める')});
  $('.vis-controls').append(pause);
  function appendFile(item){
    if(files.has(item.id))return;
    files.set(item.id,item);source.add(new Option(item.id==='wave00'?'テスト音源（AI生成）':item.title,item.id));
  }
  appendFile({id:'beat',title:'リズムテスト（AI生成）',src:'assets/beat-test.mp3'});
  allItems().filter(f=>f.kind.startsWith('audio/')).forEach(appendFile);
  if(input?.audio)appendFile(input.audio);
  tracks.forEach((t,i)=>source.add(new Option('YouTube / '+t[0],'yt'+i)));
  loadLibrary().then(()=>{if(generation===screen)allItems().filter(f=>f.kind.startsWith('audio/')).forEach(appendFile)});
  const bins=new Uint8Array(512);
  function release(){
    run++;
    if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null}
    if(player?.destroy)player.destroy();player=null;
    if(engine)engine.close().catch(()=>{});engine=null;meter=null;
    bassMeter=null;bassDb=null;kick=null;
    output.replaceChildren();
    phase=0;previousTime=0;hit=0;measured=false;
  }
  const resize=new ResizeObserver(()=>{if(screen===generation&&paused)paint(performance.now(),true)});
  resize.observe(canvas);
  cleanup=()=>{resize.disconnect();cancelAnimationFrame(frame);release();if(localUrl)URL.revokeObjectURL(localUrl)};
  async function choose(key,autoplay=false){
    const at=video&&key==='yt'+active;
    if(autoplay||at)stop();
    release();const token=run;source.value=key;
    if(key.startsWith('yt')){
      const i=Number(key.slice(2)),song=tracks[i];
      txt(display,song[0]+'  //  YouTube');
      const section=element('div','vis-yt'),frame=create('iframe'),side=element('div','muted');
      const link=element('a','text','YouTubeで開く');
      link.href='https://youtu.be/'+song[1];link.target='_blank';link.rel='noopener';
      side.append(element('p','','YouTubeでは再生位置に合わせて映像が動きます。キックに合わせて跳ねる演出は「手元の音源を開く」で試せます。'),link);
      section.append(frame,side);output.append(section);txt(hint,'');
      if(location.protocol==='file:'){frame.remove();return}
      frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';frame.title=song[0]+' | YouTube';
      frame.src='https://www.youtube-nocookie.com/embed/'+song[1]+'?enablejsapi=1&playsinline=1&rel=0&origin='+encodeURIComponent(location.origin)+'&autoplay='+(autoplay||at?'1':'0');
      try{
        const YT=await loadYoutubeApi();if(token!==run)return;
        player=new YT.Player(frame,{events:{onStateChange:e=>{if(token===run&&e.data===1&&video)stop()},onError:()=>{if(token===run)txt(hint,'動画を再生できないときはYouTubeで開いてください。')}}});
      }catch(e){if(token===run)txt(hint,message(e))}
    }else{
      const item=files.get(key);
      txt(display,item.title+'  //  AUDIO');
      const info=key==='local'?'音源は端末内でのみ再生されます。':key==='wave00'||key==='beat'?'AI生成の試聴用音源です。':'';
      txt(hint,'再生すると、Orbitのロゴが低音に合わせて跳ねます。'+info);
      audio=create('audio');audio.controls=true;audio.preload='metadata';
      const el=audio;if(item.postedFile)el.crossOrigin='anonymous';output.append(el);el.src=item.src;
      function connect(){
        if(location.protocol==='file:'&&key!=='local'){txt(hint,'ローカル版で音に反応させるには「手元の音源を開く」から選択してください。');return}
        try{
          if(!engine){
            engine=new AudioContext();meter=engine.createAnalyser();meter.fftSize=1024;meter.smoothingTimeConstant=.76;
            bassMeter=engine.createAnalyser();
            bassMeter.fftSize=engine.sampleRate>64000?4096:2048;
            bassMeter.smoothingTimeConstant=0;
            kick=new KickDetector(engine.sampleRate,bassMeter.fftSize);
            bassDb=new Float32Array(kick.end+1);
            engine.createMediaElementSource(el).connect(bassMeter).connect(meter).connect(engine.destination);
          }
          if(engine.state==='suspended')engine.resume().catch(()=>{});
        }catch{txt(hint,'このブラウザでは音声解析を利用できません。')}
      }
      el.onplay=()=>{if(token!==run)return;if(video)stop();connect()};
      el.onseeking=()=>{if(token===run)kick?.reset()};
      el.onerror=()=>{if(token===run)txt(hint,'音源が読み込めません。別のファイルをお試しください。')};
      if(autoplay){connect();el.play().catch(()=>{if(token===run)txt(hint,'再生ボタンを押してください。')})}
    }
  }
  source.onchange=()=>choose(source.value,true);
  $('#selectFile').onclick=()=>picker.click();
  picker.onchange=()=>{
    const file=picker.files[0];if(!file)return;
    if(localUrl)URL.revokeObjectURL(localUrl);
    localUrl=URL.createObjectURL(file);files.delete('local');source.querySelector('[value=local]')?.remove();
    appendFile({id:'local',title:file.name,src:localUrl});choose('local',true);picker.value='';
  };
  function update(dt){
    measured=!!meter&&!!audio;
    if(measured)meter.getByteFrequencyData(bins);
    const time=audio?.currentTime??player?.getCurrentTime?.()??0;
    if(time>0)phase=time;else if(!previousTime)phase+=dt*.7;
    const listening=measured&&kick&&!audio.paused&&!audio.seeking&&audio.readyState>=2;
    if(listening&&dt>0){
      if(time<previousTime||time-previousTime>.3)kick.reset();
      bassMeter.getFloatFrequencyData(bassDb);
      kick.sample(bassDb,time,dt);
    }
    hit=listening?kick.bounce(time):0;
    previousTime=time;
  }
  function paint(now,force){
    if(!force&&(paused||document.hidden||now-lastDraw<32))return;
    const dt=Math.min(.1,Math.max(0,(now-lastDraw)/1000));lastDraw=now;
    const w=Math.max(240,Math.floor(canvas.clientWidth*1.25)),h=Math.max(160,Math.floor(canvas.clientHeight*1.25));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(!paused)update(dt);
    const t=phase;
    const level=p=>measured?bins[Math.min(511,Math.round(1+Math.pow(p,2.3)*320))]/255:.18+.59*Math.abs(Math.sin(p*7+t*2.7)*Math.sin(t*1.5+p*22))+.14*Math.abs(Math.sin(p*67+t*4));
    drawOrbit(ctx,w,h,t,level,hit,!!audio,motion.matches);
    ctx.fillStyle='#0003';for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);
  }
  function loop(now){if(screen!==generation)return;paint(now);frame=requestAnimationFrame(loop)}
  const song=input?.song??(video?active:null);
  choose(input?.audio?.id??(song==null?'beat':'yt'+song),!!input?.audio||song!=null);
  paint(performance.now(),true);
  frame=requestAnimationFrame(loop);
}
