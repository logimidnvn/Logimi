# Logimi
App quản lý nhà trọ, tiếng Việt, ưu tiên điện thoại. Chủ dự án: Long. Không tốn phí là ưu tiên số 1.

- `nguon/`: mã giao diện. Sửa ở đây rồi chạy `python3 nguon/build.py` để ghép ra `index.html`. Không sửa tay `index.html`.
- `may-chu/`: hàm `api` trên Google Cloud (Firestore). Sửa ở đây, vào `main` là GitHub tự deploy (`.github/workflows/deploy.yml`).
- Bot Zalo: `may-chu/zalo.js`, nhận tin thẳng từ Zalo, không qua Make. Mã phòng (`room.ma`) vừa để đăng ký Zalo vừa là nội dung chuyển khoản. `may-chu/tinh.js` và `payParts()` trong `nguon/a1.js` phải chia tiền giống nhau.
- `may-chu/mo-dau.json`: bản băm mã tạo chủ đầu tiên (72 giờ, vô dụng khi đã có chủ). Xóa tệp này sau khi Long tạo xong tài khoản. Không bao giờ commit mã gốc.
- Quét công tơ: `may-chu/gemini.js`, khóa miễn phí trong Firestore `_he/cai`. Gói miễn phí cho Google dùng dữ liệu: không bao giờ gửi CCCD hay thông tin khách lên đó.
- `du-an.json`: mã dự án Google Cloud. `cai-dat.sh`: lệnh cài một lần trong Cloud Shell, chạy lại được.
- `thu/`: bộ thử. `bash thu/chay.sh` trước khi gộp.
- Mã tạo tài khoản chủ và khóa SePay nằm trong Firestore `_he/cai`, không nằm trong mã.

Quy tắc: repo công khai, **không bao giờ** đưa dữ liệu khách thật (tên, CCCD, SĐT), webhook hay khóa vào đây. Đổi giao diện phải đưa mẫu cho Long duyệt trước. Không làm chế độ tối.

Quy ước đưa bản mới lên (Long đồng ý 2027-01-02): chạy hết `thu/chay.sh` và thử trên trình duyệt, đạt hết thì tự Merge vào `main`, theo dõi deploy xong rồi báo Long. Lỗi thì đưa bản trước trở lại. Vẫn phải hỏi trước khi: đổi giao diện (gửi mẫu), xóa hoặc chuyển đổi dữ liệu, đổi quyền truy cập, việc có thể phát sinh chi phí.
