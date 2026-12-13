/* 상위 씬 매니저와의 연결용 브리지 — 타이틀·프롤로그 코드는 수정하지 않고, 이벤트만 부모 페이지로 전달합니다. */
(function(){
  window.addEventListener('returnee:prologue-end', function(){
    try{ parent.postMessage({ source:'returnee-scene', scene:'title', type:'returnee:prologue-end' }, '*'); }catch(e){}
  });
})();

try{ if(/dev/.test(location.hash)||/dev/.test(parent.location.hash)) document.documentElement.classList.add('dev'); }catch(e){}

/* 타이틀 종료 연출이 끝난 시점을 상위에 알리고, 상위가 허락하면 프롤로그를 시작 (회차 선택은 상위 페이지의 별도 화면) */
(function(){
  if (parent === window) return;                       // 타이틀 단독 실행은 그대로 프롤로그
  var pending = null;
  window.returneeGate = function(go){ pending = go; parent.postMessage({ source:'returnee-scene', scene:'title', type:'returnee:title-exit' }, '*'); };
  window.addEventListener('message', function(e){
    var d = e.data; if (e.source !== parent || !d || d.source !== 'returnee-shell' || d.type !== 'shell:prologue' || !pending) return;
    var go = pending; pending = null; go();
  });
})();
