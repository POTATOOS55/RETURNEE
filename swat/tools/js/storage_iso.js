/* SWAT 시험 빌드 저장소 격리: localStorage/sessionStorage 의 모든 키에 접두사('swat.test.')를 붙인다.
   같은 출처(origin)의 본편 저장 데이터(returnee.* 등)는 읽지도 쓰지도 않는다. 가장 먼저 실행된다. */
(function(){
  var PFX='swat.test.';
  function mk(real){
    var mem={}, ok=!!real;
    function keys(){ var o=[]; if(ok){ try{ for(var i=0;i<real.length;i++){ var k=real.key(i); if(k&&k.indexOf(PFX)===0) o.push(k.slice(PFX.length)); } }catch(e){} } else o=Object.keys(mem); return o; }
    var w={
      getItem:function(k){ k=String(k); if(ok){ try{ return real.getItem(PFX+k); }catch(e){} } return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null; },
      setItem:function(k,v){ k=String(k); v=String(v); if(ok){ try{ real.setItem(PFX+k,v); return; }catch(e){} } mem[k]=v; },
      removeItem:function(k){ k=String(k); if(ok){ try{ real.removeItem(PFX+k); }catch(e){} } delete mem[k]; },
      clear:function(){ keys().forEach(function(k){ w.removeItem(k); }); },
      key:function(i){ var a=keys(); return i<a.length?a[i]:null; }
    };
    Object.defineProperty(w,'length',{get:function(){ return keys().length; }});
    return w;
  }
  var rl=null, rs=null; try{ rl=window.localStorage; }catch(e){} try{ rs=window.sessionStorage; }catch(e){}
  var L=mk(rl), S=mk(rs);
  try{ Object.defineProperty(window,'localStorage',{configurable:true,get:function(){ return L; }}); }catch(e){}
  try{ Object.defineProperty(window,'sessionStorage',{configurable:true,get:function(){ return S; }}); }catch(e){}
  window.__SWAT_ISO={prefix:PFX};
})();
