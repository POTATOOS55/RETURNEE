function drawRoundBanner(){
  const f=BT.fx.banner; if(!f) return; const t=BT.clock-f.t; if(t>=FXD.banner||BT.result){ BT.fx.banner=null; return; }
  const T_=FXD.banner, e=v=>v*v*(3-2*v), dim=e(clamp(Math.min(t/260,(T_-t)/460),0,1)), cx=W/2, cy=H*.42;
  // 눈꺼풀: 가는 선이 벌어졌다가(열림) 마지막에 다시 닫힌다
  const open=e(clamp((t-90)/360,0,1))*e(clamp((T_-t)/300,0,1)), lineA=e(clamp(t/160,0,1))*e(clamp((T_-t+60)/200,0,1));
  ctx.save(); ctx.fillStyle=`rgba(0,0,0,${.62*dim})`; ctx.fillRect(0,0,W,H);                                  // 암전
  ctx.translate(cx,H/2); ctx.scale(W/H,1); const v=ctx.createRadialGradient(0,0,H*.14,0,0,H*.64); v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(.55,`rgba(0,0,0,${.55*dim})`); v.addColorStop(1,`rgba(0,0,0,${.96*dim})`); ctx.fillStyle=v; ctx.fillRect(-H/2,-H/2,H,H); ctx.restore();   // 비네트
  const rx=250, h=96*open;
  ctx.save();
  // 눈꺼풀 선(닫힌 상태에서는 한 줄, 열리면 아몬드 모양)
  const lw0=rx*(.25+.75*e(clamp(t/300,0,1)));
  ctx.lineCap='round'; ctx.strokeStyle=`rgba(140,34,34,${.85*lineA})`; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(cx-lw0,cy); ctx.quadraticCurveTo(cx,cy-h,cx+lw0,cy); ctx.quadraticCurveTo(cx,cy+h,cx-lw0,cy); ctx.stroke();
  if(h>2){
    ctx.save(); ctx.beginPath(); ctx.moveTo(cx-lw0,cy); ctx.quadraticCurveTo(cx,cy-h,cx+lw0,cy); ctx.quadraticCurveTo(cx,cy+h,cx-lw0,cy); ctx.clip();
    const bg=ctx.createRadialGradient(cx,cy,10,cx,cy,rx); bg.addColorStop(0,`rgba(20,6,6,${.55*open})`); bg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=bg; ctx.fillRect(cx-rx,cy-h,rx*2,h*2);
    const txt=`ROUND ${f.n}`; ctx.font='400 50px Georgia,"Times New Roman",serif'; ctx.textBaseline='middle'; ctx.textAlign='left';
    const gap=9, ws=[...txt].map(c=>ctx.measureText(c).width), tw=ws.reduce((a,b)=>a+b,0)+gap*(txt.length-1); let x=cx-tw/2, x2=x;
    ctx.globalAlpha=.30*open; ctx.fillStyle='#8c2222'; [...txt].forEach((c,i)=>{ ctx.fillText(c,x2+2.2,cy+.6); x2+=ws[i]+gap; });      // 약한 붉은 번짐
    ctx.globalAlpha=open; ctx.fillStyle='#cfc8ba'; [...txt].forEach((c,i)=>{ ctx.fillText(c,x,cy); x+=ws[i]+gap; });
    ctx.restore();
    // 유리 균열 밑줄: 가운데에서 양쪽으로 갈라진다
    const kk=e(clamp((t-260)/420,0,1)), fade=e(clamp((T_-t)/260,0,1)), L=(tw/2+60)*kk, yb=cy+68;
    ctx.globalAlpha=fade*.9; ctx.strokeStyle='#8c2222'; ctx.lineWidth=1.5; ctx.lineJoin='miter';
    const jit=i=>((Math.sin((f.n*7+i)*12.9898)*43758.5453)%1+1)%1;
    for(const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(cx,yb); let px=cx, py=yb; const n=9;
      for(let i=1;i<=n;i++){ const nx=cx+s*L*i/n, ny=yb+(jit(i+(s>0?0:20))-.5)*9*(i%2?1:-1); ctx.lineTo(nx,ny); if(i%3===0&&i<n){ const bx=nx+s*7, by=ny+(jit(i+40)>.5?1:-1)*(8+jit(i+9)*6); ctx.moveTo(nx,ny); ctx.lineTo(bx,by); ctx.moveTo(nx,ny); } px=nx; py=ny; }
      ctx.stroke(); }
  }
  ctx.restore();
}
