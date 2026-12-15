#!/usr/bin/env python3
# 사용: python3 -I check_manifest.py <swat 폴더> <MANIFEST.tsv>  — 경로·크기·SHA256 전부 대조
import sys,hashlib,os
root,mf=sys.argv[1],sys.argv[2];bad=0;n=0
for ln in open(mf,encoding='utf8'):
    if ln.startswith('#') or not ln.strip(): continue
    p,sz,h=ln.rstrip('\n').split('\t');f=os.path.join(root,p);n+=1
    if not os.path.isfile(f) or os.path.getsize(f)!=int(sz) or hashlib.sha256(open(f,'rb').read()).hexdigest()!=h: print('불일치',p);bad+=1
print('검사',n,'개 / 불일치',bad);sys.exit(1 if bad else 0)
