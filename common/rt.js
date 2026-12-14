/* RETURNEE 0% 공통 설정: 음량(전체·음악·환경·효과), 글자 속도, 자동 진행, 건너뛰기, 지난 대사, 화면 흔들림.
   셸과 모든 장면(iframe)의 첫 스크립트. 소리를 내는 코드보다 먼저 실행돼야 한다. */
(function(){
  var KEY='returnee.settings', LOG='returnee.backlog';
  var DEF={ master:100, bgm:100, amb:100, sfx:100, speed:'normal', auto:false, autoDelay:'normal', shake:true };
  function read(){ var o={}; try{ o=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){} var r={}; for(var k in DEF) r[k]=(typeof o[k]===typeof DEF[k])?o[k]:DEF[k]; return r; }
  var cur=read(), top_=window; try{ if(window.top&&window.top.location.origin===location.origin) top_=window.top; }catch(e){}
  function mul(cat){ return Math.max(0,Math.min(1,cur.master/100*cur[cat]/100)); }
  function catOf(src){ src=String(src||''); if(src.indexOf('data:')===0) return 'sfx'; var n=decodeURIComponent(src.split('/').pop()||''); if(/bgm/i.test(n)) return 'bgm'; if(/^amb_|rain|wind|heartbeat|lamp|crowd|fracture_count/i.test(n)) return 'amb'; return 'sfx'; }

  /* ---- <audio> : 코드가 쓰는 volume 값은 그대로 두고, 실제 출력에만 설정을 곱한다 ---- */
  var els=[], M=window.HTMLMediaElement;
  var vd=M&&Object.getOwnPropertyDescriptor(M.prototype,'volume');
  if(vd){
    var apply=function(el){ var want=el.__rtv===undefined?1:el.__rtv; vd.set.call(el, Math.max(0,Math.min(1,want*(el.__rtCtx?1:mul(catOf(el.src)))))); };
    Object.defineProperty(M.prototype,'volume',{ configurable:true, enumerable:true,
      get:function(){ return this.__rtv===undefined?vd.get.call(this):this.__rtv; },
      set:function(v){ v=+v; if(!(v>=0&&v<=1)) return; this.__rtv=v; apply(this); } });
    var play=M.prototype.play;
    M.prototype.play=function(){ if(els.indexOf(this)<0){ els.push(this); if(els.length>300) els=els.filter(function(a){ return !a.paused; }); } apply(this); return play.apply(this,arguments); };
  }

  /* ---- WebAudio : 스피커로 가는 연결을 종류별 버스를 거치게 한다 (종류는 node.__cat, 없으면 효과음) ---- */
  var ctxs=[], N=window.AudioNode;
  if(N){
    var connect=N.prototype.connect;
    var busOf=function(ctx,cat){ var b=ctx.__rtBus; if(!b){ b=ctx.__rtBus={}; ctxs.push(ctx); } if(!b[cat]){ var g=ctx.createGain(); g.gain.value=mul(cat); connect.call(g,ctx.destination); b[cat]=g; } return b[cat]; };
    N.prototype.connect=function(dest){
      if(this.context&&dest===this.context.destination){ connect.call(this,busOf(this.context,this.__cat||'sfx')); return dest; }
      return connect.apply(this,arguments);
    };
    var AC=window.AudioContext||window.webkitAudioContext;
    if(AC&&AC.prototype.createMediaElementSource){ var cms=AC.prototype.createMediaElementSource; AC.prototype.createMediaElementSource=function(el){ el.__rtCtx=true; var s=cms.call(this,el); if(vd) vd.set.call(el, el.__rtv===undefined?1:el.__rtv); return s; }; }
  }
  function refresh(){
    cur=read();
    ctxs.forEach(function(c){ for(var k in c.__rtBus) c.__rtBus[k].gain.value=mul(k); });
    if(vd) els.forEach(function(el){ var w=el.__rtv; if(w===undefined){ w=el.__rtv=1; } vd.set.call(el, Math.max(0,Math.min(1,w*(el.__rtCtx?1:mul(catOf(el.src)))))); });
  }
  window.addEventListener('storage',function(e){ if(e.key===KEY) refresh(); });

  var stepFn=null, modeFn=null;
  var RT=window.RT={
    DEF:DEF, get:function(){ cur=read(); return cur; },
    set:function(patch){ var o=read(); for(var k in patch) o[k]=patch[k]; try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} refresh(); try{ var f=window.frames; for(var i=0;i<f.length;i++){ try{ f[i].RT&&f[i].RT.refresh(); }catch(e){} } }catch(e){} },
    refresh:refresh, catOf:catOf,
    typeMs:function(base){ return base*({slow:1.8,normal:1,fast:.4,instant:0}[cur.speed]); },
    instant:function(){ return cur.speed==='instant'; },
    paused:function(){ return !!top_.__rtPaused; },
    skipping:function(){ return !!top_.__rtSkip||!!top_.__rtCtrl; },
    stopSkip:function(){ top_.__rtSkip=false; },
    shake:function(){ return cur.shake; },
    log:function(who,text){ try{ var a=JSON.parse(localStorage.getItem(LOG)||'[]'), last=a[a.length-1]; if(!text||(last&&last[0]===(who||'')&&last[1]===text)) return; a.push([who||'',text]); if(a.length>200) a=a.slice(-200); localStorage.setItem(LOG,JSON.stringify(a)); }catch(e){} },
    logs:function(){ try{ return JSON.parse(localStorage.getItem(LOG)||'[]'); }catch(e){ return []; } },
    clearLog:function(){ try{ localStorage.removeItem(LOG); }catch(e){} },
    /* 대사 타이핑이 끝난 뒤 호출: 자동 진행이 켜져 있으면 읽을 시간 뒤에 next() */
    autoAfter:function(text,alive,next){
      var waited=0;
      var h=setInterval(function(){
        if(!alive()){ clearInterval(h); return; }
        if(!cur.auto||RT.paused()){ waited=0; return; }
        waited+=100; var need=(1100+String(text||'').length*55)*({slow:1.5,normal:1,fast:.6}[cur.autoDelay]);
        if(waited>=need){ clearInterval(h); next(); }
      },100);
    },
    onStep:function(fn){ stepFn=fn; }, onMode:function(fn){ modeFn=fn; },
    mode:function(){ try{ return modeFn?modeFn():''; }catch(e){ return ''; } }
  };
  setInterval(function(){ if(stepFn&&RT.skipping()&&!RT.paused()){ try{ stepFn(); }catch(e){} } },110);

  /* 장면 안에서 누른 단축키를 셸로 전달 */
  if(top_!==window){
    window.addEventListener('keydown',function(e){
      if(e.key==='Control'){ top_.__rtCtrl=true; return; }
      if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||/^(input|textarea|select)$/i.test((e.target&&e.target.tagName)||'')) return;
      var k=e.key.toLowerCase(); if(k==='escape'&&(e.defaultPrevented||RT.mode()==='busy')) return;
      if(k==='escape'||k==='l'||k==='a') try{ top_.postMessage({rtKey:k},location.origin); }catch(_){}
    });
    window.addEventListener('keyup',function(e){ if(e.key==='Control') top_.__rtCtrl=false; });
    window.addEventListener('blur',function(){ top_.__rtCtrl=false; });
  }
})();
