#!/bin/sh
# 사용: repo 루트에서 sh handoff/verify_manifest.sh  → 목록과 다른/없는 파일을 출력
bad=0
while IFS="$(printf '\t')" read -r h s f; do
  if [ ! -f "$f" ]; then echo "MISSING $f"; bad=$((bad+1)); continue; fi
  [ "$(sha256sum "$f" | cut -d' ' -f1)" = "$h" ] || { echo "DIFF $f"; bad=$((bad+1)); }
done < handoff/FILE_MANIFEST.tsv
echo "검사 끝: 문제 $bad 건"; [ $bad -eq 0 ]
