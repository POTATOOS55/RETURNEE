#!/usr/bin/env python3
"""pixel-test/index.html 생성기 — a2ui/index.html 을 읽어 '도트 모드' 패치만 덧붙인다.
본 게임(main)·a2ui 파일은 건드리지 않는다.

  python3 pixel-test/tools/pixelize.py      # 1) 에셋 변환 (pixel-test/assets, pixel-test/ui)
  python3 pixel-test/build.py               # 2) 시험판 페이지 생성
  → 열기:  pixel-test/index.html?autostart=test&mode=battle            (도트 모드)
           pixel-test/index.html?autostart=test&mode=battle&pixel=0    (원본 비교)
           &px=480 / &px=960  (내부 해상도 변경, 기본 960. 에셋은 960 기준으로 변환돼 있음)
"""
import os, re, json, glob

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
s = open(os.path.join(ROOT, 'a2ui', 'index.html'), encoding='utf-8').read()


def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:70], s.count(a))
    s = s.replace(a, b)


# 변환된 파일 목록(이 목록에 있는 경로만 교체해서 404를 막는다)
man = {'assets': [], 'ui': []}
for f in glob.glob(os.path.join(HERE, 'assets', '**', '*.*'), recursive=True):
    man['assets'].append(os.path.relpath(f, os.path.join(HERE, 'assets')).replace('\\', '/'))
for f in glob.glob(os.path.join(HERE, 'ui', '*.png')):
    man['ui'].append(os.path.basename(f))
man['assets'].sort(); man['ui'].sort()

LOADER = r"""
<!-- ===== PIXEL-TEST: 도트 시험판 패치 (표시 전용) ===== -->
<script>
(function(){
  var q=new URLSearchParams(location.search);
  var ON=q.get('pixel')!=='0';
  var PX=ON?Math.max(160,Math.min(1920,parseInt(q.get('px')||'960',10)||960)):0;
  window.__PX=PX; window.__PIXEL_ON=ON;
  if(!ON) return;
  var MAN=__MANIFEST__;
  var A=new Set(MAN.assets), U=new Set(MAN.ui);
  var BASE=document.baseURI;                     // .../main/
  function map(v){
    try{
      var u=new URL(v,BASE), p=u.pathname, m;
      if((m=p.match(/\/main\/assets\/(.+)$/))&&A.has(decodeURIComponent(m[1]))) return new URL('../pixel-test/assets/'+m[1],BASE).href;
      if((m=p.match(/\/a2ui\/(?:assets|user_assets)\/([^\/]+)$/))&&U.has(decodeURIComponent(m[1]))) return new URL('../pixel-test/ui/'+m[1],BASE).href;
    }catch(e){}
    return v;
  }
  var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
  Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){ d.set.call(this,map(String(v))); }});
  var sa=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(n,v){ if(this instanceof HTMLImageElement&&String(n).toLowerCase()==='src') v=map(String(v)); return sa.call(this,n,v); };
  // 모든 그리기를 최근접 샘플링으로 — 확대/축소에서 번지지 않게
  ['drawImage','putImageData'].forEach(function(k){
    var o=CanvasRenderingContext2D.prototype[k]; if(!o||k==='putImageData') return;
    CanvasRenderingContext2D.prototype[k]=function(){ this.imageSmoothingEnabled=false; return o.apply(this,arguments); };
  });
  var st=document.createElement('style');
  st.textContent='canvas{image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated}';
  document.head.appendChild(st);
  document.addEventListener('DOMContentLoaded',function(){ document.title='RETURNEE 0% — 도트 시험판 ('+PX+'px)'; });
})();
</script>
"""
LOADER = LOADER.replace('__MANIFEST__', json.dumps(man, ensure_ascii=False))

PXFX = open(os.path.join(HERE, 'pxfx.js'), encoding='utf-8').read()
rep('<base href="../main/">\n', '<base href="../main/">\n' + LOADER + '\n<script>\n' + PXFX + '\n</script>\n')

# pixelfx 연결: 타격 이펙트 생성 지점과 그리기 지점에 한 줄씩
rep("function spawnEffect(name,x,y,o){\n  if(!opt.fx) return;\n",
    "function spawnEffect(name,x,y,o){\n  if(!opt.fx) return;\n  if(window.__PXFX&&window.__PXFX.spawn(name,x,y,o,function(e){ fx.push(e); })) return;   /* pixel-test: pixelfx 이펙트로 교체 */\n")
rep("for(const e of fx){\n    const u=Math.max(0,e.t)/e.life;\n    if(e.k==='img'){",
    "for(const e of fx){\n    const u=Math.max(0,e.t)/e.life;\n    if(e.k==='pxfx'){ if(window.__PXFX) window.__PXFX.draw(ctx,e); continue; }\n    if(e.k==='img'){")

# 백버퍼 해상도를 고정(도트 해상도) — DPR/창 크기와 무관하게 같은 격자
rep("const w=Math.floor(auto?Math.round(Math.min(this.maxW,Math.max(this.minW,cssW*d))):W*DPR0), h=auto?Math.round(w*H/W):Math.floor(H*DPR0);",
    "const PXX=window.__PX|0; const w=PXX?PXX:Math.floor(auto?Math.round(Math.min(this.maxW,Math.max(this.minW,cssW*d))):W*DPR0), h=PXX?Math.round(w*H/W):(auto?Math.round(w*H/W):Math.floor(H*DPR0));")
rep("dpr=auto?w/W:DPR0; RK=dpr/DPR0; },", "dpr=(auto||PXX)?w/W:DPR0; RK=dpr/DPR0; },")
rep("const LOOK={on:true,grade:0,grain:.45,","const LOOK={on:true,grade:0,grain:(window.__PIXEL_ON?0:.45),")   # 도트 모드: 필름 그레인 제거(도트 경계를 뭉개 화질 저하처럼 보임)
s = re.sub(r'<title>.*?</title>', '<title>RETURNEE 0% — 도트 시험판 (pixel-test)</title>', s, count=1)

open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(s)
print('ok', len(s), 'assets', len(man['assets']), 'ui', len(man['ui']))
