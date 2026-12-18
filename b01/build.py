import re
s=open('../main/index.html',encoding='utf-8').read(); js=open('patch.js',encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:60],s.count(a)); s=s.replace(a,b)
rep('<script src="../common/rt.js"></script>','<base href="../main/">\n<script src="../common/rt.js"></script>')
s=re.sub(r'<title>.*?</title>','<title>RETURNEE 0% — B01 전투 렌더링 개선 시험 빌드 (b01)</title>',s,count=1)
i=s.index("<script>\n(() => {\n'use strict';"); j=s.index("})();\n</script>",i)
s=s[:j]+"\n"+js+"\n"+s[j:]
open('index.html','w',encoding='utf-8').write(s); print('ok',len(s))
