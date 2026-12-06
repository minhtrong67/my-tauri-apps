<div align="center">

<img src="src-tauri/icons/icon.png" width="128" alt="Material Music" />

# Material Music

**Trình phát nhạc offline nhanh gọn cho thư viện trên máy, thiết kế theo Material 3 Expressive.**

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-DEA584?logo=rust&logoColor=black)
![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

[English](README.md) · Tiếng Việt

</div>

---

## Giới thiệu

Material Music phát các bài hát lưu trên máy tính của bạn. Ứng dụng **ưu tiên offline và chỉ dành cho tệp nội bộ**: không tài khoản, không streaming, không theo dõi. Xây dựng bằng [Tauri](https://tauri.app), React và Rust nên khởi động nhanh và dùng ít RAM.

- Giao diện **Material 3 Expressive**: nút đổi hình, chuyển động lò xo, bề mặt tonal và biểu tượng app dạng hoa.
- **Màu Material You**: theo màu nhấn của thiết bị, chọn 1 trong 15 màu có sẵn, màu tùy chỉnh, hoặc theo ảnh bìa.
- **Tiếng Anh và tiếng Việt**, hoặc theo ngôn ngữ hệ thống.

## Ảnh chụp màn hình

| Trang chủ | Bài hát |
|:---:|:---:|
| ![Home](screenshots/image01.png) | ![Songs](screenshots/image02.png) |

| Album | Đang phát |
|:---:|:---:|
| ![Albums](screenshots/image03.png) | ![Now Playing](screenshots/image04.png) |

## Tính năng

**Thư viện**
- Thêm thư mục (thành playlist), tệp, hoặc kéo thả. Mở tệp nhạc bằng app từ Explorer.
- Tự quét thư mục Music khi mở app, theo dõi thư mục theo thời gian thực.
- Bài hát, Album, Nghệ sĩ, Playlist, Yêu thích, Gần đây và Thống kê, dạng danh sách hoặc lưới, tìm kiếm nhanh không phân biệt dấu (`Ctrl+F`).
- Danh sách ảo hóa, mượt với hàng chục nghìn bài.
- Sửa thẻ, tìm bài trùng, playlist thông minh (có sẵn và theo luật của bạn), nhập/xuất M3U.
- Lưu trữ an toàn: ghi nguyên tử, tự khôi phục, sao lưu hằng ngày, sao lưu và khôi phục thủ công.

**Phát nhạc**
- Phát liền mạch, crossfade, ReplayGain, equalizer 10 băng, đổi tốc độ và visualizer.
- Hàng chờ kéo thả, hẹn giờ tắt có giảm dần âm lượng, mini player, chọn thiết bị âm thanh.
- Lời bài hát đồng bộ từ tệp `.lrc` hoặc thẻ nhúng. Lời còn thiếu có thể tra trên [LRCLIB](https://lrclib.net) khi bạn yêu cầu.
- Scrobble [ListenBrainz](https://listenbrainz.org) tùy chọn (mặc định tắt).

**Máy tính**
- Thanh bên kéo giãn được (kéo mép, nhấp đúp để đặt lại), thu gọn thành biểu tượng.
- Nhớ kích thước và vị trí cửa sổ, hoặc luôn mở phóng to. Đóng xuống khay. Luôn ở trên cùng.
- Phím media, phím tắt toàn cục tùy chọn, phím tắt tùy chỉnh hoàn toàn.

**Định dạng hỗ trợ**: MP3, FLAC, WAV, OGG, Opus, M4A, AAC.

### Phím tắt

| Phím | Chức năng | Phím | Chức năng |
|---|---|---|---|
| `Space` | Phát / tạm dừng | `M` | Tắt tiếng |
| `Ctrl+←` `Ctrl+→` | Bài trước / sau | `S` | Trộn bài |
| `←` `→` | Tua 5 giây | `R` | Lặp lại |
| `↑` `↓` | Âm lượng | `L` | Yêu thích |
| `Q` | Hàng chờ | `N` | Đang phát |
| `Ctrl+F` | Tìm kiếm | `F5` | Quét lại thư viện |

Có thể đổi mọi phím tắt trong *Cài đặt → Giới thiệu → Phím tắt*.

## Cài đặt

1. Tải `Material-Music_<phiên bản>_x64-setup.exe` mới nhất ở trang **Releases**.
2. Chạy tệp cài đặt. App cài cho riêng người dùng, không cần quyền quản trị. Nếu SmartScreen hiện cảnh báo (bộ cài chưa ký số), chọn **More info → Run anyway**.
3. Mở **Material Music**. Thư mục Music sẽ được quét tự động.

Yêu cầu: Windows 10 (1809+) hoặc Windows 11 64-bit, Microsoft Edge WebView2 (có sẵn trên Windows hiện nay).

Gỡ cài đặt tại *Settings → Apps*. Dữ liệu ở `%APPDATA%\com.minhtrong67.material-music`, bộ nhớ đệm ảnh bìa ở `%LOCALAPPDATA%\com.minhtrong67.material-music`.

## Phát triển

Yêu cầu: [Node.js](https://nodejs.org) 18+, [Rust](https://rustup.rs) stable và [điều kiện của Tauri](https://tauri.app/start/prerequisites/).

```bash
npm install
npm run dev        # chạy app với hot reload
npm run build      # tạo bộ cài Windows (chép vào download/)
```

| Lệnh | Công dụng |
|---|---|
| `npm run typecheck` · `npm run lint` · `npm test` | Kiểm tra chất lượng |
| `npm run check:i18n` | Tiếng Anh và tiếng Việt phải khớp nhau |
| `npm run icons` | Tạo lại toàn bộ icon app, bộ cài, gỡ cài (`pip install pillow`) |
| `npm run portable` | Tạo bản zip portable sau khi build |
| `cargo check` (trong `src-tauri`) | Kiểm tra phần Rust |

## Cấu trúc dự án

```
src/                Giao diện React + TypeScript
  components/       UI dùng chung (điều hướng, trình phát, hộp thoại, điều khiển M3E)
  views/            Thư viện, Cài đặt, Thống kê, Bài trùng
  lib/              Audio engine, store (Zustand), theme, i18n, tiện ích
src-tauri/          Backend Rust: quét, thẻ, lời, trạng thái cửa sổ, khay, hệ thống
  icons/            Bộ icon đầy đủ (ico, icns, png, ô Windows, ảnh bộ cài)
scripts/            Tạo icon, kiểm tra i18n, hỗ trợ phát hành
```

## Ghi công

Phát triển bởi **minhtrong67**, với sự hỗ trợ của trợ lý AI **Claude Sonnet 5.5** (Anthropic).

## Giấy phép

[MIT](LICENSE)
