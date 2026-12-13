/* 상위 씬 매니저와의 연결용 브리지 — 선택화면 코드는 수정하지 않고, 이벤트·상태만 부모 페이지와 주고받습니다. */
(function(){
  function post(type, extra){ try{ var m={ source:'returnee-scene', scene:'select', type:type }; for(var k in (extra||{})) m[k]=extra[k]; parent.postMessage(m,'*'); }catch(e){} }

  /* ===================================================================
     진입 연출 — 오프닝 종료 직후 귀환자 선택 공간이 어둠 속에서 서서히 형성됨
     선택화면의 배경·캐릭터·파편 코드와 에셋은 그대로 두고, 레이어의 표시 시점만 제어합니다.
     시간(ms)은 ENTRY 에서 조절: dark(완전 암전·정적) → glitch(짧은 왜곡) → bg(배경·환경 등장)
       → chars(귀환자 4인 동시 등장, 배경과 chars-overlap 만큼 겹침, 이 시점에 BGM 시작) → ui(UI 짧은 페이드 후 조작 활성화)
     새로운 문구·소리·이미지는 없음.
     =================================================================== */
  var ENTRY = { dark:1000, glitch:400, bg:800, chars:600, charsOverlap:500, ui:400, bgmFade:true };
  window.RETURNEE_ENTRY = ENTRY;
  var embedded = (window.parent !== window);
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Entry = (function(){
    var root = document.documentElement, timers = [], ran = false, lock = null, state = 'idle';
    var BG = ['#bg','#debrisLayer','#fogL','#dustL','#vigL','#grainL','#flkL'], CH = ['#charLayer','#shLayer'];
    if (embedded){
      var st = document.createElement('style');
      st.textContent =
        '.rt-pre '+BG.concat(CH).join(', .rt-pre ')+'{opacity:0 !important}'+
        '.rt-pre.rt-glitch #bg{opacity:var(--rt-g,.2) !important}'+
        '.rt-go '+BG.join(', .rt-go ')+'{animation:rtIn var(--rt-bg) ease-out backwards}'+
        '.rt-go '+CH.join(', .rt-go ')+'{animation:rtIn var(--rt-ch) ease-out var(--rt-chd) backwards}'+
        '@keyframes rtIn{from{opacity:0}}'+                    /* to 생략: 각 레이어가 원래 갖는 값(코드가 움직이는 값 포함)으로 자연스럽게 도착 */
        '#rtLock{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:transparent;touch-action:none}';
      document.head.appendChild(st);
      root.classList.add('rt-pre');                          // 장면이 처음부터 보이지 않도록 즉시 숨김 (상위 페이지는 준비 신호 후 iframe 공개)
      lock = document.createElement('div'); lock.id = 'rtLock'; document.body.appendChild(lock);   // 연출 중 모든 입력 차단
      ['pointerdown','pointerup','pointermove','click','contextmenu','touchstart'].forEach(function(n){ lock.addEventListener(n, function(e){ e.stopPropagation(); e.preventDefault(); }, { passive:false }); });
      addEventListener('keydown', function(e){ if (state==='running' && e.key==='Escape'){ e.stopImmediatePropagation(); } }, true);
    }
    function at(ms, fn){ timers.push(setTimeout(fn, ms)); }
    function rnd(a,b){ return a + Math.random()*(b-a); }
    function glitch(ms){
      var bg = document.getElementById('bg'); if (!bg || RM) return;
      root.classList.add('rt-glitch');
      var n = Math.max(2, Math.round(ms/58)), i = 0;
      (function step(){
        if (i >= n){ bg.style.clipPath = ''; bg.style.transform = ''; root.classList.remove('rt-glitch'); return; }
        var last = (i === n-1);
        if (last || Math.random() < .25){ bg.style.setProperty('--rt-g', '0'); }                       // 신호가 끊기는 빈 프레임
        else {
          var top = rnd(8,78), h = rnd(3,13);
          bg.style.setProperty('--rt-g', String(rnd(.10,.26).toFixed(2)));                            // 어둡고 흐릿한 띠만 (밝은 점멸·색 분리 없음)
          bg.style.clipPath = 'inset('+top.toFixed(1)+'% 0 '+(100-top-h).toFixed(1)+'% 0)';
          bg.style.transform = 'translateX('+(rnd(-1,1)*rnd(14,52)).toFixed(0)+'px)';                // 수평 방향의 미세한 일그러짐
        }
        i++; timers.push(setTimeout(step, 58));
      })();
    }
    function bgmStart(){
      var s = window.__sel && window.__sel.snd; if (!s) return;
      try{ if (ENTRY.bgmFade){ s.bgmG = 0; if (s.bgm) s.bgm.volume = 0; } }catch(_){}                  // 선택화면 자체의 덕킹 보간으로 서서히 커짐
      try{ window.dispatchEvent(new KeyboardEvent('keydown',{key:'Shift'})); }catch(_){}              // 선택화면 자체의 오디오 잠금 해제 경로를 한 번 태워 기존 BGM 시작
    }
    function run(){
      if (ran) return; ran = true;
      if (!embedded){ return; }
      state = 'running';
      var E = ENTRY, tGlitch = E.dark, tBg = E.dark + E.glitch, tCh = tBg + Math.max(0, E.bg - E.charsOverlap), tUi = Math.max(tBg + E.bg, tCh + E.chars), tEnd = tUi + E.ui;
      root.style.setProperty('--rt-bg', E.bg+'ms'); root.style.setProperty('--rt-ch', E.chars+'ms'); root.style.setProperty('--rt-chd', (tCh - tBg)+'ms');
      at(tGlitch, function(){ glitch(E.glitch); });
      at(tBg, function(){ root.classList.remove('rt-pre'); root.classList.add('rt-go'); });          // 배경·환경 에셋 등장 + 예약된 지연으로 귀환자 4인 동시 등장
      at(tCh, bgmStart);                                                                                 // 선택 화면이 완성되어 가는 시점에 기존 사운드 재생
      at(tEnd, function(){
        root.classList.remove('rt-go'); state = 'done';
        if (lock && lock.parentNode) lock.parentNode.removeChild(lock);                                 // 조작 활성화
        post('returnee:select-ready');
      });
      Entry.tl = { glitch:tGlitch, bg:tBg, chars:tCh, ui:tUi, end:tEnd };
    }
    return { run:run, tl:null, state:function(){ return state; } };
  })();
  window.RETURNEE_ENTRY_STATE = Entry;

  /* 선택 확정 후 전환 연출 종료: 선택한 귀환자 ID 전달 */
  window.addEventListener('returnee:transition-end', function(e){ post('returnee:transition-end', { id:(e.detail&&e.detail.id)||null, party:(e.detail&&e.detail.party)||null }); });
  /* 상위 페이지 → 선택화면 */
  window.addEventListener('message', function(e){
    if(e.source!==parent) return; var d=e.data||{}; if(d.source!=='returnee-shell') return;
    if(d.type==='shell:enter'){
      Entry.run();                                  // 암전 → 왜곡 → 공간 형성 → 귀환자 → 조작 활성화 (BGM은 연출 중 정해진 시점에 시작)
      setTimeout(report, 400);
    }
    if(d.type==='shell:ping') report();
  });
  function report(){
    var s=window.__sel&&window.__sel.snd; if(!s) return;
    post('returnee:audio-state', { unlocked:!!s.unlocked, bgmPlaying:!!(s.bgm&&!s.bgm.paused), bgmVolume:s.bgm?+s.bgm.volume.toFixed(3):0, live:s.live?s.live.length:0 });
  }
  window.addEventListener('pointerdown', function(){ setTimeout(report,300); }, true);
  post('returnee:scene-ready');
})();
