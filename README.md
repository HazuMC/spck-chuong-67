# CINEVERSE: giao diện website đặt vé xem phim

Bản demo website đặt vé xem phim bằng HTML, CSS và JavaScript thuần. Đặt vé thử được; đăng nhập / đăng ký chạy bằng Firebase Auth (Email, Google, số điện thoại) sau khi bạn dán key. Bộ lọc và nút nhắc lịch mới chỉ là giao diện.

Xem trực tiếp: <https://spck-chuong-67.vercel.app>

## Cách mở

Mở thư mục bằng VS Code, chuột phải `index.html` > **Open with Live Server**. Không mở trực tiếp kiểu `file:///` vì trình duyệt sẽ chặn `auth.js` và đăng nhập không chạy.

## Cấu hình Firebase

1. Vào <https://console.firebase.google.com>, bấm **Add project**, đặt tên, tắt Google Analytics, bấm **Create project**.
2. Ở Project Overview bấm biểu tượng Web `</>`, đặt tên app, bấm **Register app**, sao chép 6 giá trị trong `firebaseConfig` dán vào `firebase-config.js`. Lấy lại sau: bánh răng > **Project settings** > **General** > **Your apps** > **Config**.
3. **Build > Authentication > Get started > Sign-in method**, bật:
   - **Email/Password**
   - **Google** (chọn Support email)
   - **Phone**, thêm số test ở **Phone numbers for testing**: `+84 912345678`, mã `123456`
4. Ở **Authentication > Settings > Authorized domains**, thêm `127.0.0.1` nếu chưa có (Live Server mở ở địa chỉ này) hoặc mở trang bằng `http://localhost:5500`. Khi đưa lên mạng thì thêm cả tên miền đó (bản này: `spck-chuong-67.vercel.app`).
5. Gửi thư xác minh từ Gmail (không bắt buộc, bỏ qua thì Firebase gửi từ địa chỉ của nó): tạo **mật khẩu ứng dụng** ở <https://myaccount.google.com/apppasswords>, rồi vào **Authentication > Templates > SMTP settings**, bật Enable và điền:
   - Sender address và Username: Gmail của bạn
   - Host `smtp.gmail.com`, port `465`, security mode `SSL`
   - Password: mật khẩu ứng dụng 16 ký tự. Chỉ nhập ở đây, **không ghi vào code** và không đưa lên GitHub.
6. Thử đăng ký. Tài khoản Email phải bấm link trong thư xác minh thì mới đăng nhập được; đăng nhập khi chưa xác minh thì trang gửi lại link. Xem tài khoản ở **Authentication > Users**.

## Cấu trúc thư mục

```
skibadituilut/
├── index.html           # Trang: HTML, CSS, phần đặt vé
├── firebase-config.js   # Dán key Firebase vào đây
├── auth.js              # Đăng nhập / đăng ký / đăng xuất
└── images/
    ├── products/     # Ảnh bắp nước (Unsplash)
    ├── posters/      # Poster phim (TMDB)
    ├── backdrops/    # Banner phim ở đầu trang (TMDB)
    └── venues/       # Ảnh phòng chiếu, khán giả, bắp rang (Unsplash)
```

## Các phần giao diện

- Header: logo, menu (bấm để cuộn tới từng phần), nút Đăng nhập / Đăng ký (đổi thành tên và Đăng xuất khi đã đăng nhập).
- Đầu trang: banner phim đang chiếu, tiêu đề, nút ĐẶT VÉ NGAY và KHÁM PHÁ PHIM.
- NOW SHOWING và COMING SOON: thẻ phim với poster, thể loại, thời lượng, độ tuổi, điểm TMDB.
- Đặt vé: thanh 5 bước, sơ đồ ghế (trống, đang chọn, đã đặt), tóm tắt đơn tự tính tiền và vé xác nhận. Vé chỉ là demo, tải lại trang là mất.
- Bắp nước: danh sách sản phẩm bằng CSS Grid (2 cột trên điện thoại, 3 trên tablet, 4 trên máy tính), sản phẩm và giá là dữ liệu mẫu.
- Rạp chiếu phim, Khuyến mãi, khu kêu gọi đặt vé và chân trang.

Tên phim, thể loại, thời lượng, điểm và ngày khởi chiếu lấy từ TMDB. Rạp CINEVERSE, độ tuổi, suất chiếu, giá vé và ưu đãi là dữ liệu demo.

## Nguồn ảnh

- Poster và banner phim: [The Movie Database (TMDB)](https://www.themoviedb.org). Ảnh thuộc bản quyền của các hãng phim, chỉ dùng cho mục đích học tập. This product uses the TMDB API but is not endorsed or certified by TMDB.
- Ảnh phòng chiếu, khán giả, bắp rang, máy chiếu: [Unsplash](https://unsplash.com) (giấy phép Unsplash, dùng miễn phí).
