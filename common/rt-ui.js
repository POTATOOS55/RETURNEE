/* 셸 전용: 설정 창, 지난 대사 창, 빠른 메뉴(지난 대사·자동·건너뛰기·설정) */
(function(){
  var COG='M19.90 9.81L22.84 10.14L22.84 13.86L19.90 14.19L19.13 16.04L20.98 18.35L18.35 20.98L16.04 19.13L14.19 19.90L13.86 22.84L10.14 22.84L9.81 19.90L7.96 19.13L5.65 20.98L3.02 18.35L4.87 16.04L4.10 14.19L1.16 13.86L1.16 10.14L4.10 9.81L4.87 7.96L3.02 5.65L5.65 3.02L7.96 4.87L9.81 4.10L10.14 1.16L13.86 1.16L14.19 4.10L16.04 4.87L18.35 3.02L20.98 5.65L19.13 7.96ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z';
  var FONT=new URL('../fonts/barlow-condensed-latin-400-normal.woff2',document.currentScript.src).href;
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
  +'#rtm .r{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:29px}#rtm .r>span{flex:0 0 120px}'
  +'#rtm input[type=range]{flex:1;accent-color:#a8323a}#rtm output{flex:0 0 42px;text-align:right;color:#b9b0a8}'
  +'#rtm .seg{display:flex;gap:4px;flex:1;justify-content:flex-end;flex-wrap:wrap}'
  +'#rtm button{background:#171313;color:#cfc7bf;border:1px solid #3d3231;padding:3px 14px;cursor:pointer;font:inherit}'
  +'#rtm button.on{background:#5a161c;border-color:#a8323a;color:#fff}#rtm button:hover{border-color:#a8323a}'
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
  function slider(k,label){ var v=RT.get()[k]; return '<div class="r"><span>'+label+'</span><input type="range" min="0" max="100" step="5" data-k="'+k+'" value="'+v+'" aria-label="'+label+'"><output>'+v+'</output></div>'; }
  function seg(k,label,opts){ var v=RT.get()[k]; return '<div class="r"><span>'+label+'</span><div class="seg">'+opts.map(function(o){ return '<button data-k="'+k+'" data-v="'+o[0]+'" class="'+(String(v)===String(o[0])?'on':'')+'">'+o[1]+'</button>'; }).join('')+'</div></div>'; }
  function draw(){
    if(view==='log'){
      var a=RT.logs();
      m.innerHTML='<div class="box"><h2>지난 대사</h2><div class="log">'+(a.length?a.map(function(x){ return '<p>'+(x[0]?'<b>'+esc(x[0])+'</b>':'')+esc(x[1])+'</p>'; }).join(''):'<p>아직 기록이 없습니다.</p>')+'</div><div class="foot"><button data-a="close">닫기</button></div></div>';
      var b=m.querySelector('.box'); b.scrollTop=b.scrollHeight; return;
    }
    var full=!!document.fullscreenElement;
    m.innerHTML='<div class="box"><h2>설정</h2>'
      +'<h3>소리</h3>'+slider('master','전체 음량')+slider('bgm','음악')+slider('amb','환경음')+slider('sfx','효과음')
      +'<h3>대사</h3>'+seg('speed','글자 속도',[['slow','느림'],['normal','보통'],['fast','빠름'],['instant','즉시']])+seg('auto','자동 진행',[[false,'끔'],[true,'켬']])+seg('autoDelay','자동 대기',[['slow','길게'],['normal','보통'],['fast','짧게']])
      +'<h3>화면</h3>'+seg('shake','화면 흔들림',[[true,'켬'],[false,'끔']])+'<div class="r"><span>전체 화면</span><div class="seg"><button data-a="full">'+(full?'창 모드로':'전체 화면으로')+'</button></div></div>'
      +'<h3>조작</h3><div class="keys">클릭 · Space · Enter : 다음 대사<br>Ctrl 누르고 있기 : 건너뛰기<br>L : 지난 대사 · A : 자동 진행 · Esc : 설정<br>진행은 대사마다 자동 저장됩니다.</div>'
      +'<div class="foot"><button data-a="reset">기본값</button><button data-a="log">지난 대사</button><button data-a="title">'+(confirmTitle?'한 번 더 누르면 타이틀로':'타이틀로')+'</button><button data-a="close">닫기</button></div></div>';
  }
  function act(a){
    if(a==='close') return close();
    if(a==='log'){ view='log'; return draw(); }
    if(a==='reset'){ RT.set(RT.DEF); return draw(); }
    if(a==='full'){ var p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(); if(p&&p.then) p.then(function(){ setTimeout(draw,100); }).catch(function(){}); return; }
    if(a==='title'){ if(!confirmTitle){ confirmTitle=true; return draw(); } close(); if(window.RETURNEE_TITLE) window.RETURNEE_TITLE(); }
  }
  m.addEventListener('input',function(e){ var k=e.target.getAttribute('data-k'); if(!k) return; var p={}; p[k]=+e.target.value; RT.set(p); e.target.nextElementSibling.textContent=e.target.value; });
  m.addEventListener('click',function(e){
    e.stopPropagation(); if(e.target===m) return close();
    var b=e.target.closest('button'); if(!b) return; var a=b.getAttribute('data-a'); if(a) return act(a);
    var k=b.getAttribute('data-k'), v=b.getAttribute('data-v'); if(k){ var p={}; p[k]=v==='true'?true:v==='false'?false:v; RT.set(p); var s=m.querySelector('.box').scrollTop; draw(); m.querySelector('.box').scrollTop=s; }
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
