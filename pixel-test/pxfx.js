/* RETURNEE 0% 도트 시험판 — pixelfx 연결 (표시 전용)
 * pixelfx (MIT, patch-gg/pixelfx) 의 이펙트를 게임의 타격 이벤트(spawnEffect)에 붙인다.
 * 효과 1픽셀 = 최종 화면 1픽셀(= 논리 좌표 1280/PX 칸). 게임의 fx 배열에 k:'pxfx' 항목으로 들어가
 * 카메라 줌·진동·히트스톱·슬로모션을 그대로 따른다.
 *
 * URL 옵션:  &pxfx=0 (끄기, 기존 이미지 이펙트만) · &pxfx=both (기존 이펙트 위에 겹쳐 보기) · 기본은 교체
 */
(function(){
  'use strict';
  if(!window.__PIXEL_ON) return;
  var q=new URLSearchParams(location.search), MODE=q.get('pxfx')||'only';
  if(MODE==='0') return;
  var PXW=window.__PX||640, S=1280/PXW;                  // 효과 1픽셀이 차지하는 논리 칸 수

  // 게임 이펙트 이름 → pixelfx 모듈. 배열이면 여러 개 동시에. null 이면 기존 이미지 이펙트 유지(교체 안 함)
  var MAP={
    thud:    ['impacts/blunt-hit'],
    punch:   ['impacts/blunt-hit'],
    slash:   ['melee/sword-slash','impacts/hit-spark'],
    claw:    ['melee/claw-swipe'],
    maw:     ['impacts/crit-hit'],
    hh_bite: ['impacts/crit-hit'],
    agg_hit: ['impacts/blunt-hit','impacts/hit-spark'],
    agg_slam:['impacts/ground-slam'],
    arrow:   ['impacts/bullet-impact'],
    aimed:   ['impacts/bullet-impact'],
    dart_hit:['impacts/hit-spark'],
    dart_fire:null, cam_flash:null, cam_real:null, ph_snap:null, ph_hand:null, r_analysis:null, r_disrupt:null, selfdust:null,
    dancer:  ['melee/double-slash'],
    thrust:  ['melee/thrust','impacts/hit-spark'],
    thrust_gap:['melee/thrust','impacts/hit-spark'],
    thrust_trk1:['melee/thrust'], thrust_trk2:['melee/thrust','impacts/hit-spark']
  };
  var DEFAULT=['impacts/hit-spark'];
  var ALL=['impacts/blunt-hit','impacts/hit-spark','impacts/crit-hit','impacts/ground-slam','impacts/bullet-impact','melee/sword-slash','melee/claw-swipe','melee/double-slash','melee/thrust'];

  var base=new URL('../pixel-test/pixelfx/',document.baseURI).href;
  var core=null, mods={}, loading=null;
  function load(){
    if(loading) return loading;
    loading=import(base+'core/index.js').then(function(c){ core=c;
      return Promise.all(ALL.map(function(id){ return import(base+'fx/'+id+'.js').then(function(m){ mods[id]=m; }).catch(function(e){ console.warn('pxfx load fail',id,e); }); }));
    }).catch(function(e){ console.warn('pxfx core fail',e); });
    return loading;
  }
  load();

  function make(id,x,y,dir,o){
    var m=mods[id]; if(!m||!core) return null;
    var meta=m.meta, W=meta.size[0], H=meta.size[1], ox=meta.origin[0], oy=meta.origin[1];
    var flip=dir<0;
    // 좌향이면 효과를 좌우 반전: 기준점도 반전된 위치(W-ox)로 둔다
    var fx=core.createFx(m,{x:flip?W-ox:ox,y:oy,flip:flip});
    var cvs=document.createElement('canvas'); cvs.width=W; cvs.height=H;
    var frame=core.createFrame(W,H), img=new ImageData(W,H);
    return {fx:fx,W:W,H:H,ox:flip?W-ox:ox,oy:oy,cvs:cvs,g:cvs.getContext('2d'),frame:frame,img:img,lt:0,dur:(meta.duration||1)*1000};
  }

  var API=window.__PXFX={
    mode:MODE, S:S,
    // 게임의 spawnEffect 에서 호출. true 를 돌려주면 기존 이미지 이펙트는 만들지 않는다
    spawn:function(name,x,y,o,pushFx){
      if(!core||!pushFx) return false;
      var list=(name in MAP)?MAP[name]:DEFAULT;
      if(!list) return false;
      var dir=(o&&o.dir)||1, ground=(o&&o.groundY!==undefined)?o.groundY:y, sc=(o&&o.scale)||1;
      var made=0;
      for(var i=0;i<list.length;i++){
        var inst=make(list[i],x,y,dir,o); if(!inst) continue;
        var isGround=/ground-slam/.test(list[i]);
        pushFx({k:'pxfx',x:x,y:isGround?ground:y,t:-(i*30),life:inst.dur,inst:inst,sc:sc>1.2?1.25:1});
        made++;
      }
      return made>0 && MODE!=='both';
    },
    // 게임의 drawFx 에서 호출 (이미 줌/진동 변환 안)
    draw:function(ctx,e){
      var I=e.inst; if(!I||e.t<0) return;
      var dt=Math.max(0,e.t-I.lt)/1000; I.lt=e.t;
      if(dt>0) I.fx.update(Math.min(dt,.1));
      core.clearFrame(I.frame); I.fx.draw(I.frame,'back'); I.fx.draw(I.frame,'front');
      core.composite(I.frame,I.img.data,null,1);
      I.g.putImageData(I.img,0,0);
      var k=S*(e.sc||1);
      ctx.save(); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; ctx.imageSmoothingEnabled=false;
      ctx.drawImage(I.cvs,Math.round(e.x-I.ox*k),Math.round(e.y-I.oy*k),I.W*k,I.H*k);
      ctx.restore();
    }
  };
})();
