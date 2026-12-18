# 통합 시험 빌드: A2 전투 UI(a2ui/index.html) + 사망 컷(deathcut.diff) + B01 렌더링(b01/patch.js). main 은 수정하지 않음.
import re,subprocess,shutil,tempfile,os
s=open('src/a2ui_index.html',encoding='utf-8').read()
tmp=tempfile.mkdtemp(); t=os.path.join(tmp,'t.html'); open(t,'w',encoding='utf-8').write(s)
r=subprocess.run(['patch','-s',t,os.path.abspath('src/deathcut.diff')],capture_output=True,text=True); print(r.stdout,r.stderr); assert r.returncode==0
s=open(t,encoding='utf-8').read()
b01=open('src/b01_patch.js',encoding='utf-8').read()
b02=open('src/b02_patch.js',encoding='utf-8').read()
assert s.count('const X=RET_X[pl.slot];')==1; s=s.replace('const X=RET_X[pl.slot];','const X=(window.__B02rx?window.__B02rx(pl.slot):RET_X[pl.slot]);')
s=re.sub(r'<title>.*?</title>','<title>RETURNEE 0% — 통합 시험 빌드 (A2 UI + 사망 컷 + B01 렌더링)</title>',s,count=1)
m=s.index("/* ===== A2 전투 UI 통합 시험"); j=s.index("})();\n</script>",m)
s=s[:j]+"\n/* ===== B01 전투 렌더링 개선 (표시 전용) ===== */\n"+b01+"\n/* ===== B02 전투 구도·배치 개선 (표시 좌표 전용) ===== */\n"+b02+"\n"+s[j:]
open('index.html','w',encoding='utf-8').write(s); print('ok',len(s))
