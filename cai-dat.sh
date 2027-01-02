#!/usr/bin/env bash
# Cài máy chủ Firebase cho Logimi. Chạy trong Google Cloud Shell (shell.cloud.google.com), chạy lại lúc nào cũng được để cập nhật:
#   bash <(curl -fsSL https://raw.githubusercontent.com/logimidnvn/Logimi/main/cai-dat.sh)
set -uo pipefail
NGUON="${NGUON:-https://raw.githubusercontent.com/logimidnvn/Logimi/main/may-chu}"
WEB="https://logimidnvn.github.io/Logimi/"; VUNG=asia-southeast1
noi(){ printf '\n\033[1;33m%s\033[0m\n' "$*"; }
hong(){ printf '\n\033[1;31mDỪNG: %s\033[0m\n' "$*"; exit 1; }
hoi(){ local v; read -r -p "$1" v </dev/tty || true; printf '%s' "$v" | tr -d '[:space:]'; }

TOI=$(gcloud config get-value account 2>/dev/null); [ -n "$TOI" ] || hong "Cloud Shell chưa đăng nhập Google. Bấm Authorize rồi chạy lại."
noi "1/8  Dự án Firebase riêng cho Logimi (đang dùng $TOI)"
CO=$(gcloud projects list --filter='projectId:logimi* AND lifecycleState:ACTIVE' --format='value(projectId)' 2>/dev/null | head -1)
if [ -n "$CO" ]; then P=$(hoi "Mã dự án [Enter = dùng $CO]: "); P=${P:-$CO}
else P=$(hoi "Mã dự án đã tạo sẵn [Enter = tạo mới]: "); [ -n "$P" ] || P="logimi-$(python3 -c "import secrets;print(secrets.token_hex(3))")"; fi
[[ "$P" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || hong "Mã dự án không đúng: $P"
case "$P" in diemdanhvltk*) hong "Đây là dự án của Điểm Danh Jx1. Logimi cần dự án riêng.";; esac
gcloud projects describe "$P" >/dev/null 2>&1 || gcloud projects create "$P" --name=Logimi || hong "Không tạo được dự án."
gcloud config set project "$P" >/dev/null 2>&1

noi "2/8  Thanh toán (bắt buộc để chạy hàm, vẫn có hạn mức miễn phí)"
if [ "$(gcloud billing projects describe "$P" --format='value(billingEnabled)' 2>/dev/null)" != True ]; then
  mapfile -t TK < <(gcloud billing accounts list --filter=open=true --format='value(name.basename())' 2>/dev/null)
  [ "${#TK[@]}" -gt 0 ] || hong "Chưa có tài khoản thanh toán. Mở console.cloud.google.com/billing để tạo rồi chạy lại."
  B=${TK[0]}; if [ "${#TK[@]}" -gt 1 ]; then gcloud billing accounts list --filter=open=true; B=$(hoi "Nhập ACCOUNT_ID muốn dùng: "); fi
  gcloud billing projects link "$P" --billing-account="$B" >/dev/null || hong "Không gắn được tài khoản thanh toán $B."
fi

noi "3/8  Bật dịch vụ (1-2 phút)"
gcloud services enable firestore.googleapis.com cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com firebase.googleapis.com billingbudgets.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$P" || hong "Không bật được dịch vụ."
curl -s -o /dev/null -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $P" -H 'Content-Type: application/json' -d '{}' "https://firebase.googleapis.com/v1beta1/projects/$P:addFirebase" || true # để dự án hiện trong Firebase Console

noi "4/8  Cơ sở dữ liệu Firestore"
gcloud firestore databases describe --database='(default)' --project="$P" >/dev/null 2>&1 || gcloud firestore databases create --database='(default)' --location=$VUNG --type=firestore-native --delete-protection --project="$P" >/dev/null || hong "Không tạo được Firestore."
SO=$(gcloud projects describe "$P" --format='value(projectNumber)'); SA="$SO-compute@developer.gserviceaccount.com"
for R in roles/datastore.user roles/cloudbuild.builds.builder; do gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role=$R --condition=None >/dev/null 2>&1 || { sleep 20; gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role=$R --condition=None >/dev/null || hong "Không cấp được quyền $R."; }; done

noi "5/8  Mã tạo tài khoản chủ và khóa SePay"
DOC="https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/_he/cai"
K=$(curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" "$DOC" | python3 -c 'import json,sys
try: print(json.load(sys.stdin)["fields"]["sepay"]["stringValue"])
except Exception: pass')
[ "${DOI_KHOA:-}" = 1 ] && K= # DOI_KHOA=1: bỏ khóa SePay cũ, tạo khóa mới
ngau(){ python3 -c "import secrets;print(secrets.token_hex($1))"; }
[ -n "$K" ] || K="logimi_$(ngau 24)"; MA=$(ngau 24); BAM=$(printf %s "$MA" | sha256sum | cut -d' ' -f1)
GHI=; for L in 1 2 3 4; do
  curl -fsS -o /dev/null -X PATCH -H "Authorization: Bearer $(gcloud auth print-access-token)" -H 'Content-Type: application/json' -d "{\"fields\":{\"ma\":{\"stringValue\":\"$BAM\"},\"sepay\":{\"stringValue\":\"$K\"}}}" "$DOC?updateMask.fieldPaths=ma&updateMask.fieldPaths=sepay" && { GHI=1; break; }; sleep 15
done
[ -n "$GHI" ] || hong "Chưa ghi được vào Firestore. Chờ 1 phút rồi chạy lại."

noi "6/8  Đưa máy chủ lên (2-4 phút)"
D=$(mktemp -d); for F in index.js zalo.js tinh.js gemini.js package.json package-lock.json; do curl -fsSL "$NGUON/$F" -o "$D/$F" || hong "Không tải được $F từ GitHub."; done
XONG=; for L in 1 2 3; do
  gcloud functions deploy api --gen2 --project="$P" --region=$VUNG --runtime=nodejs22 --source="$D" --entry-point=api --trigger-http --allow-unauthenticated --memory=512Mi --cpu=1 --concurrency=40 --max-instances=3 --timeout=120s --quiet >/tmp/logimi-deploy.log 2>&1 && { XONG=1; break; }
  echo "Lần $L chưa được, chờ quyền có hiệu lực rồi thử lại..."; sleep 45
done
[ -n "$XONG" ] || { tail -15 /tmp/logimi-deploy.log; hong "Chưa đưa máy chủ lên được. Chụp đoạn lỗi này gửi Claude."; }
printf '[{"name":"giu-2-ban","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":2}},{"name":"xoa-cu","action":{"type":"Delete"},"condition":{"olderThan":"1d"}}]' >/tmp/don.json
gcloud artifacts repositories set-cleanup-policies gcf-artifacts --project="$P" --location=$VUNG --policy=/tmp/don.json --no-dry-run >/dev/null 2>&1 || true

noi "7/8  Cho GitHub tự deploy (không tạo tệp khóa nào)"
DEP="logimi-deploy@$P.iam.gserviceaccount.com"; TD=1
gcloud iam service-accounts describe "$DEP" --project="$P" >/dev/null 2>&1 || { gcloud iam service-accounts create logimi-deploy --display-name="GitHub deploy Logimi" --project="$P" >/dev/null || TD=; sleep 10; }
gcloud iam workload-identity-pools describe github --location=global --project="$P" >/dev/null 2>&1 || gcloud iam workload-identity-pools create github --location=global --project="$P" >/dev/null || TD=
# 1491792308 là mã số cố định của repo logimidnvn/Logimi: chỉ nhánh main của đúng repo này được deploy
gcloud iam workload-identity-pools providers describe logimi --workload-identity-pool=github --location=global --project="$P" >/dev/null 2>&1 || gcloud iam workload-identity-pools providers create-oidc logimi --workload-identity-pool=github --location=global --project="$P" --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" --attribute-condition="assertion.repository_id=='1491792308' && assertion.ref=='refs/heads/main'" >/dev/null || TD=
for R in roles/cloudfunctions.developer roles/browser roles/serviceusage.serviceUsageConsumer; do gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$DEP" --role=$R --condition=None >/dev/null || TD=; done
gcloud iam service-accounts add-iam-policy-binding "$SA" --member="serviceAccount:$DEP" --role=roles/iam.serviceAccountUser --project="$P" >/dev/null || TD=
gcloud iam service-accounts add-iam-policy-binding "$DEP" --member="principalSet://iam.googleapis.com/projects/$SO/locations/global/workloadIdentityPools/github/attribute.repository_id/1491792308" --role=roles/iam.workloadIdentityUser --project="$P" >/dev/null || TD=
[ -n "$TD" ] || echo "Phần tự động deploy chưa cài xong. Logimi vẫn dùng được, chạy lại lệnh này sau để cài tiếp."

noi "8/8  Kiểm tra"
U="https://$VUNG-$P.cloudfunctions.net/api"; for L in 1 2 3 4 5 6; do TL=$(curl -s "$U" || true); [[ "$TL" == *'"app":"logimi"'* ]] && break; sleep 10; done
[[ "$TL" == *'"app":"logimi"'* ]] || hong "Máy chủ đã lên nhưng chưa trả lời ($U). Chờ 2 phút rồi chạy lại."
BA=$(gcloud billing projects describe "$P" --format='value(billingAccountName.basename())' 2>/dev/null); TT=$(gcloud billing accounts describe "$BA" --format='value(currencyCode)' 2>/dev/null); [ "$TT" = VND ] && N=20000VND || N=1${TT:-USD}
if gcloud billing budgets list --billing-account="$BA" --format='value(displayName)' 2>/dev/null | grep -qx "Logimi $P"; then CB=1; else gcloud billing budgets create --billing-account="$BA" --display-name="Logimi $P" --budget-amount="$N" --filter-projects="projects/$P" --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 >/dev/null 2>&1 && CB=1 || CB=; fi
[ -n "$CB" ] && echo "Đã đặt email cảnh báo khi chi phí tháng tới $N." || echo "Chưa đặt được cảnh báo chi phí, hãy đặt tay ở console.cloud.google.com/billing."
noi "XONG."
echo "A. Mở link này trên MÁY CHÍNH (trình duyệt đang có dữ liệu Logimi) để tạo tài khoản chủ. Link dùng 1 lần, không gửi cho ai:"
echo "$WEB#fb=$P&ma=$MA"
echo; echo "B. Gửi Claude đúng dòng này để bật tự động deploy (không phải thông tin mật):"
echo "LOGIMI $P $SO"
echo; echo "C. SePay > Webhooks (làm sau cũng được). Khóa này là mật, không gửi cho ai:"; echo "  Địa chỉ: $U/sepay"; echo "  Kiểu xác thực: API Key. Khóa: $K"
