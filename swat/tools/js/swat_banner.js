function drawRoundBanner(){
  const f=BT.fx.banner; if(!f) return; const t=BT.clock-f.t; if(t>=FXD.banner||BT.result){ BT.fx.banner=null; return; }
  const T_=FXD.banner, e=v=>v*v*(3-2*v), dim=e(clamp(Math.min(t/260,(T_-t)/460),0,1)), al=e(clamp(Math.min((t-110)/320,(T_-t)/300),0,1)), cx=W/2, cy=H*.42, k=e(clamp((t-110)/640,0,1));
  ctx.save(); ctx.fillStyle=`rgba(0,0,0,${.62*dim})`; ctx.fillRect(0,0,W,H);                                  // 암전
  ctx.translate(cx,H/2); ctx.scale(W/H,1); const v=ctx.createRadialGradient(0,0,H*.14,0,0,H*.64); v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(.55,`rgba(0,0,0,${.55*dim})`); v.addColorStop(1,`rgba(0,0,0,${.96*dim})`); ctx.fillStyle=v; ctx.fillRect(-H/2,-H/2,H,H); ctx.restore();   // 비네트
  ctx.save(); ctx.globalAlpha=al; const txt=`ROUND ${f.n}`; ctx.font='400 52px Georgia,"Times New Roman",serif'; ctx.textBaseline='middle'; ctx.textAlign='left';
  const gap=10+(1-k)*16, ws=[...txt].map(c=>ctx.measureText(c).width), tw=ws.reduce((a,b)=>a+b,0)+gap*(txt.length-1); let x=cx-tw/2, x2=x;
  ctx.globalAlpha=al*.32; ctx.fillStyle='#8c2222'; [...txt].forEach((c,i)=>{ ctx.fillText(c,x2+2.2,cy+.6); x2+=ws[i]+gap; });      // 약한 붉은 번짐
  ctx.globalAlpha=al; ctx.fillStyle='#d2ccbe'; [...txt].forEach((c,i)=>{ ctx.fillText(c,x,cy); x+=ws[i]+gap; });
  ctx.restore();
}
