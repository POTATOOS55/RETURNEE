/* 프롤로그 글자 노이즈 텍스처 생성 (새 에셋 없이 코드로 생성). 세기: #prologue 의 --pro-noise-op (0~1) */
(function(){
  var c = document.createElement('canvas'); c.width = c.height = 256;
  var x = c.getContext('2d'), im = x.createImageData(256,256), d = im.data, seed = 9137;
  function r(){ seed = (seed*1664525 + 1013904223)>>>0; return seed/4294967296; }
  for (var i=0;i<d.length;i+=4){ d[i]=d[i+1]=d[i+2]=0; d[i+3] = (r()<.30) ? Math.round(110 + r()*145) : 0; }   // 약 30% 지점에 검은 잡티
  for (var k=0;k<46;k++){ var px=(r()*256)|0, py=(r()*256)|0, w=2+((r()*5)|0), h=1+((r()*2)|0);          // 가끔 굵게 긁힌 자국
    for (var yy=0;yy<h;yy++) for (var xx=0;xx<w;xx++){ var q=(((py+yy)%256)*256+((px+xx)%256))*4; d[q+3]=Math.max(d[q+3],200); } }
  x.putImageData(im,0,0);
  var el = document.getElementById('prologue'); if (el) el.style.setProperty('--pro-noise', 'url('+c.toDataURL()+')');
})();
