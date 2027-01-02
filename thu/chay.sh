#!/usr/bin/env bash
# Thử máy chủ trên Firestore giả lập, không đụng dữ liệu thật
cd "$(dirname "$0")" && npm i --no-audit --no-fund --no-package-lock --ignore-scripts >/dev/null && (cd ../may-chu && npm ci --no-audit --no-fund >/dev/null) || exit 1
node gia-lap.js >/dev/null 2>&1 & A=$!; sleep 2
(cd ../may-chu && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 GOOGLE_CLOUD_PROJECT=demo MO_DAU=$(node -e "const b=k=>require('crypto').createHash('sha256').update(k.repeat(48)).digest('hex');console.log(JSON.stringify([{bam:b('d'),han:Date.now()+6e5},{bam:b('e'),han:Date.now()-1}]))") GEMINI_API=http://127.0.0.1:8086 ZALO_API=http://127.0.0.1:8086 exec node node_modules/@google-cloud/functions-framework/build/src/main.js --target=api --port=8087) >/tmp/logimi-thu.log 2>&1 & B=$!; sleep 3
node may-chu.js | tee /tmp/logimi-kq.txt; kill $A $B; grep -q "FAIL 0$" /tmp/logimi-kq.txt
