/* 셸 전용: 설정 창, 지난 대사 창, 빠른 메뉴(지난 대사·자동·건너뛰기·설정) */
(function(){
  var COG='M19.90 9.81L22.84 10.14L22.84 13.86L19.90 14.19L19.13 16.04L20.98 18.35L18.35 20.98L16.04 19.13L14.19 19.90L13.86 22.84L10.14 22.84L9.81 19.90L7.96 19.13L5.65 20.98L3.02 18.35L4.87 16.04L4.10 14.19L1.16 13.86L1.16 10.14L4.10 9.81L4.87 7.96L3.02 5.65L5.65 3.02L7.96 4.87L9.81 4.10L10.14 1.16L13.86 1.16L14.19 4.10L16.04 4.87L18.35 3.02L20.98 5.65L19.13 7.96ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z';
  var FONT=new URL('../fonts/barlow-condensed-latin-400-normal.woff2',document.currentScript.src).href;
  var ICO_V="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2 6.4l2.8 2.8L10 3.4' fill='none' stroke='%2396262f' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E", ICO_X="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 3l6 6M9 3l-6 6' fill='none' stroke='%236b6360' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";
  var WEAR='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="347" height="89">'
    +'<filter id="a" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".16 .22" numOctaves="4" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 4.2 0 0 0 -2.1"/></filter>'
    +'<filter id="b" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .95 0 0 0 0 .88 3.6 0 0 0 -1.9"/></filter>'
    +'<rect width="347" height="89" filter="url(#a)" opacity=".2"/><rect width="347" height="89" filter="url(#b)" opacity=".1"/>'
    +'<path d="M8 14l23-5M52 41l9 7M77 9l31 4M121 33l17-9M149 52l28-3M31 55l12-11M167 12l8 13M96 47l6-1M214 21l26 6M258 70l11-13M301 39l22-4M192 78l34-3M327 15l9 9" stroke="#f4eee6" stroke-width=".6" opacity=".2" fill="none"/></svg>');
  var css='@font-face{font-family:RTQ;src:url('+FONT+') format("woff2");font-display:swap}'
  +'#rtq{position:fixed;right:10px;top:8px;z-index:2147483000;display:none;align-items:center;gap:10px;padding:2px 4px 2px 44px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.62) 40%);font:15px/1 RTQ,"Barlow Condensed",sans-serif}'
  +'#rtq button{position:relative;background:none;border:0;color:#b9aea3;padding:6px 2px;cursor:pointer;font:inherit;letter-spacing:3px;text-shadow:0 1px 3px #000,0 0 2px #000}'
  +'#rtq button::after{content:"";position:absolute;left:0;right:3px;bottom:1px;height:1px;background:#b3343c;transform:scaleX(0);transition:transform .18s}'
  +'#rtq button:hover,#rtq button:focus-visible,#rtq button.on{color:#f1e9df;outline:0}#rtq button:hover::after,#rtq button:focus-visible::after,#rtq button.on::after{transform:scaleX(1)}'
  +'#rtq button.on{color:#e8747a}'
  +'#rtq i{width:4px;height:4px;background:#7a1e25;transform:rotate(45deg)}'
  +'#rtq button.cog{padding:2px;margin-left:4px;line-height:0;filter:drop-shadow(0 1px 2px #000)}#rtq button.cog::after{display:none}#rtq button.cog:hover,#rtq button.cog:focus-visible{color:#e2555c}'
  +'#rtq.gear{background:none;padding-left:4px}#rtq.gear .st{display:none}'
  +'#rtm{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.78);font:14px/1.5 "Noto Sans KR",system-ui,sans-serif;color:#e6e0d8}'
  +'#rtm.on{display:flex}#rtm .box{width:min(560px,92vw);max-height:94vh;overflow:auto;background:#0d0b0b;border:1px solid #4a3a38;border-top:3px solid #7a1e25;padding:16px 26px;box-sizing:border-box}'
  +'#rtm h2{font-size:18px;margin:0 0 12px;letter-spacing:3px}#rtm h3{font-size:12px;color:#a8898c;margin:10px 0 4px;letter-spacing:2px;border-bottom:1px solid #2a2222;padding-bottom:4px}'
  +'#rtm .r{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:33px}#rtm .r>span{flex:0 0 120px}'
  +'#rtm input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:12px;margin:0;cursor:pointer;border:0;border-radius:99px;background:url("'+WEAR+'"),linear-gradient(90deg,#96262f var(--p),#57504d var(--p));box-shadow:inset 0 1px 3px rgba(0,0,0,.6)}'
  +'#rtm input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;border:3px solid #96262f;box-sizing:border-box;background:url("'+WEAR+'") -37px -9px,#e4dace;box-shadow:0 1px 4px rgba(0,0,0,.7)}'
  +'#rtm input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;border:3px solid #96262f;background:url("'+WEAR+'") -37px -9px,#e4dace;box-shadow:0 1px 4px rgba(0,0,0,.7)}'
  +'#rtm output{flex:0 0 42px;text-align:right;color:#b9b0a8;font-variant-numeric:tabular-nums}'
  +'#rtm .ctl{flex:1;display:flex;justify-content:flex-end;align-items:center}'
  +'#rtm button.sw{position:relative;width:50px;height:26px;padding:0;border:0;border-radius:99px;background:url("'+WEAR+'") -14px -6px,#6b6360;box-shadow:inset 0 1px 3px rgba(0,0,0,.6);transition:background-color .2s}'
  +'#rtm button.sw i{position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background-color:#e4dace;background-image:url("'+ICO_X+'"),url("'+WEAR+'");background-repeat:no-repeat,repeat;background-position:center,-61px -20px;background-size:12px,auto;box-shadow:0 1px 3px rgba(0,0,0,.55);transition:transform .2s}'
  +'#rtm button.sw.on{background-color:#96262f}#rtm button.sw.on i{transform:translateX(24px);background-image:url("'+ICO_V+'"),url("'+WEAR+'")}'
  +'#rtm button.sw:hover{filter:brightness(1.15)}'
  +'#rtm .seg{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:64px;padding:3px;background:url("'+WEAR+'") -80px -30px,#2b2625;border-radius:99px;box-shadow:inset 0 1px 3px rgba(0,0,0,.6)}'
  +'#rtm .seg s{position:absolute;left:3px;top:3px;bottom:3px;width:64px;background:url("'+WEAR+'") -23px -12px,#96262f;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.6);transition:transform .2s}'
  +'#rtm .seg button{position:relative;background:none;border:0;border-radius:99px;padding:0;color:#968d87;text-align:center}#rtm .seg button.on{color:#fff}#rtm .seg button:hover{color:#f4eee6}'
  +'#rtm button:focus-visible,#rtm input:focus-visible{outline:1px solid #e8747a;outline-offset:2px}'
  +'#rtm button{background:#171313;color:#cfc7bf;border:1px solid #3d3231;padding:3px 14px;cursor:pointer;font:inherit}'
  +'#rtm .foot button{border-radius:99px;padding:4px 18px;background:url("'+WEAR+'") -50px -18px,#1b1615;box-shadow:inset 0 0 5px rgba(0,0,0,.6)}#rtm .foot button:hover{border-color:#a8323a}'
  +'#rtm .foot{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}'
  +'#rtm .keys{color:#8d837c;font-size:12px}#rtm .log p{margin:0 0 10px;white-space:pre-wrap}#rtm .log b{color:#c98a8f;display:block;font-size:12px}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var q=document.createElement('div'); q.id='rtq';
  q.innerHTML='<button class="st" data-q="log" title="지난 대사 (L)">LOG</button><i class="st"></i><button class="st" data-q="auto" title="자동 진행 (A)">AUTO</button><i class="st"></i><button class="st" data-q="skip" title="건너뛰기 (Ctrl)">SKIP</button><button data-q="menu" class="cog" aria-label="설정" title="설정 (Esc)"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+COG+'"/></svg></button>';
  var m=document.createElement('div'); m.id='rtm'; var view='', confirmTitle=false;
  document.body.appendChild(q); document.body.appendChild(m);
  function frame(){ var fs=document.querySelectorAll('iframe'); for(var i=fs.length-1;i>=0;i--){ var f=fs[i]; try{ if(getComputedStyle(f).opacity!=='0'&&getComputedStyle(f).visibility!=='hidden') return f; }catch(e){} } return null; }
  function mode(){ var f=frame(); try{ return f&&f.contentWindow.RT?f.contentWindow.RT.mode():''; }catch(e){ return ''; } }
  function gateUp(){ var g=document.getElementById('gate'); return !!(g&&!g.classList.contains('out')); }
  function open(v){ view=v; confirmTitle=false; window.__rtPaused=true; window.__rtSkip=false; window.__rtCtrl=false; draw(); m.classList.add('on'); sync(); }
  function close(){ view=''; window.__rtPaused=false; m.classList.remove('on'); var f=frame(); if(f) try{ f.contentWindow.focus(); }catch(e){} else window.focus(); }
  function esc(s){ return String(s).replace(/[&<>]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }); }
  function slider(k,label){ var v=RT.get()[k]; return '<div class="r"><span>'+label+'</span><input type="range" min="0" max="100" step="5" data-k="'+k+'" value="'+v+'" style="--p:'+v+'%" aria-label="'+label+'"><output>'+v+'</output></div>'; }
  function seg(k,label,opts){
    var v=String(RT.get()[k]), at=0; opts.forEach(function(o,i){ if(String(o[0])===v) at=i; });
    return '<div class="r"><span>'+label+'</span><div class="ctl"><div class="seg" role="radiogroup" aria-label="'+label+'"><s style="transform:translateX('+at*100+'%)"></s>'+opts.map(function(o,i){ return '<button role="radio" aria-checked="'+(i===at)+'" data-k="'+k+'" data-v="'+o[0]+'" data-i="'+i+'" class="'+(i===at?'on':'')+'">'+o[1]+'</button>'; }).join('')+'</div></div></div>';
  }
  function sw(label,on,attr){ return '<div class="r"><span>'+label+'</span><div class="ctl"><button class="sw'+(on?' on':'')+'" role="switch" aria-checked="'+!!on+'" aria-label="'+label+'" '+attr+'><i></i></button></div></div>'; }
  function flip(b,on){ b.classList.toggle('on',on); b.setAttribute('aria-checked',on); }
  function draw(){
    if(view==='log'){
      var a=RT.logs();
      m.innerHTML='<div class="box"><h2>지난 대사</h2><div class="log">'+(a.length?a.map(function(x){ return '<p>'+(x[0]?'<b>'+esc(x[0])+'</b>':'')+esc(x[1])+'</p>'; }).join(''):'<p>아직 기록이 없습니다.</p>')+'</div><div class="foot"><button data-a="close">닫기</button></div></div>';
      var b=m.querySelector('.box'); b.scrollTop=b.scrollHeight; return;
    }
    var full=!!document.fullscreenElement;
    m.innerHTML='<div class="box"><h2>설정</h2>'
      +'<h3>소리</h3>'+slider('master','전체 음량')+slider('bgm','음악')+slider('amb','환경음')+slider('sfx','효과음')
      +'<h3>대사</h3>'+seg('speed','글자 속도',[['slow','느림'],['normal','보통'],['fast','빠름'],['instant','즉시']])+sw('자동 진행',RT.get().auto,'data-k="auto"')+seg('autoDelay','자동 대기',[['slow','길게'],['normal','보통'],['fast','짧게']])
      +'<h3>화면</h3>'+sw('화면 흔들림',RT.get().shake,'data-k="shake"')+sw('전체 화면',full,'data-a="full"')
      +'<h3>조작</h3><div class="keys">클릭 · Space · Enter : 다음 대사<br>Ctrl 누르고 있기 : 건너뛰기<br>L : 지난 대사 · A : 자동 진행 · Esc : 설정<br>진행은 대사마다 자동 저장됩니다.</div>'
      +'<div class="foot"><button data-a="reset">기본값</button><button data-a="log">지난 대사</button><button data-a="title">'+(confirmTitle?'한 번 더 누르면 타이틀로':'타이틀로')+'</button><button data-a="close">닫기</button></div></div>';
  }
  function act(a){
    if(a==='close') return close();
    if(a==='log'){ view='log'; return draw(); }
    if(a==='reset'){ RT.set(RT.DEF); return draw(); }
    if(a==='full'){ var p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(); if(p&&p.catch) p.catch(function(){}); return; }
    if(a==='title'){ if(!confirmTitle){ confirmTitle=true; return draw(); } close(); if(window.RETURNEE_TITLE) window.RETURNEE_TITLE(); }
  }
  m.addEventListener('input',function(e){ var k=e.target.getAttribute('data-k'); if(!k) return; var p={}; p[k]=+e.target.value; RT.set(p); e.target.nextElementSibling.textContent=e.target.value; e.target.style.setProperty('--p',e.target.value+'%'); });
  document.addEventListener('fullscreenchange',function(){ var b=m.querySelector('[data-a=full]'); if(b) flip(b,!!document.fullscreenElement); });
  m.addEventListener('click',function(e){
    e.stopPropagation(); if(e.target===m) return close();
    var b=e.target.closest('button'); if(!b) return; var a=b.getAttribute('data-a'); if(a) return act(a);
    var k=b.getAttribute('data-k'); if(!k) return; var p={};
    if(b.classList.contains('sw')){ p[k]=!RT.get()[k]; RT.set(p); flip(b,p[k]); sync(); return; }
    p[k]=b.getAttribute('data-v'); RT.set(p);
    var g=b.parentNode; g.querySelector('s').style.transform='translateX('+b.getAttribute('data-i')*100+'%)';
    [].forEach.call(g.querySelectorAll('button'),function(x){ x.classList.toggle('on',x===b); x.setAttribute('aria-checked',x===b); });
  });
  q.addEventListener('click',function(e){
    e.stopPropagation(); var b=e.target.closest('button'); if(!b) return; var k=b.getAttribute('data-q');
    if(k==='menu') return open('menu'); if(k==='log') return open('log');
    if(k==='auto') RT.set({auto:!RT.get().auto}); if(k==='skip') window.__rtSkip=!window.__rtSkip;
    sync(); var f=frame(); if(f) try{ f.contentWindow.focus(); }catch(_){}
  });
  ['pointerdown','mousedown','click'].forEach(function(n){ [q,m].forEach(function(el){ el.addEventListener(n,function(e){ e.stopPropagation(); }); }); });
  function key(k){ if(gateUp()) return false; if(view){ if(k==='escape'||(k==='l'&&view==='log')){ close(); return true; } return false; } if(k==='escape'){ open('menu'); return true; } if(k==='l'){ open('log'); return true; } if(k==='a'&&mode()==='story'){ RT.set({auto:!RT.get().auto}); sync(); return true; } return false; }
  window.addEventListener('message',function(e){ if(e.origin===location.origin&&e.data&&e.data.rtKey) key(e.data.rtKey); });
  /* 창이 열려 있으면 뒤 화면(회차 선택 등)이 키를 받지 않는다 */
  window.addEventListener('keydown',function(e){
    if(e.key==='Control'){ window.__rtCtrl=true; return; }
    var used=key(e.key.toLowerCase()); if(used||view){ e.stopImmediatePropagation(); if(used) e.preventDefault(); }
  },true);
  window.addEventListener('keyup',function(e){ if(e.key==='Control') window.__rtCtrl=false; });
  function sync(){
    var up=!gateUp(), md=mode(), story=md==='story';
    idle=story?0:idle+1; if(md==='busy'||idle>50) window.__rtSkip=false;   /* 연출 중 대사창이 잠깐 닫혀도 건너뛰기는 유지 */
    q.style.display=up&&!view?'flex':'none'; q.classList.toggle('gear',!story&&!window.__rtSkip);
    q.querySelector('[data-q=auto]').classList.toggle('on',RT.get().auto); q.querySelector('[data-q=skip]').classList.toggle('on',!!window.__rtSkip);
  }
  var idle=0; setInterval(sync,300);
})();
