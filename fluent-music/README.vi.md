<div align="center">

<img src="src-tauri/icons/icon.png" width="112" alt="Fluent Music" />

# Fluent Music

**Trình phát nhạc offline nhanh, nhẹ cho Windows với giao diện Fluent 2 (Windows 11).**

[![License: MIT](https://img.shields.io/badge/license-MIT-0078D4.svg)](LICENSE)
![Platform: Windows](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4)
![Built with Tauri 2](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)

[English](README.md)

</div>

Fluent Music phát nhạc có sẵn trên máy: không tài khoản, không streaming, không quảng cáo. Ứng dụng viết bằng [Tauri 2](https://tauri.app), React và Rust nên khởi động nhanh và tốn ít bộ nhớ.

## Tính năng

**Thư viện**
- MP3, FLAC, WAV, OGG, Opus, M4A, AAC; album, nghệ sĩ, playlist, playlist thông minh, yêu thích, lịch sử và thống kê.
- Thêm thư mục hoặc tệp, kéo thả, tự theo dõi thư mục, tìm bài trùng, sao lưu và khôi phục.

**Phát nhạc**
- Phát liền mạch, chuyển bài mờ dần, ReplayGain, EQ 10 băng tần, hẹn giờ tắt, chọn thiết bị phát.
- Lời đồng bộ từ tệp `.lrc`, thẻ nhúng hoặc [LRCLIB](https://lrclib.net) (chỉ khi bạn yêu cầu); màn hình đang phát có hiệu ứng cột; mini player.
- Phím media, phím tắt toàn hệ thống, khay hệ thống, scrobble [ListenBrainz](https://listenbrainz.org) (tùy chọn).

**Giao diện**
- Sáng, tối hoặc theo hệ thống; màu nhấn tự theo Windows, bảng 15 màu hoặc màu tùy chọn; có thể lấy màu theo ảnh bìa.
- Năm hiệu ứng cửa sổ, mỗi loại một phong cách: **Mica**, **Mica Alt**, **Acrylic**, **Kính mờ** và **Kính lỏng**.
- Thanh bên đổi được độ rộng, chuyển động mượt, tiếng Việt và tiếng Anh (hoặc theo ngôn ngữ hệ thống).

## Yêu cầu

- Windows 10 hoặc 11 (64-bit) có Microsoft Edge WebView2 Runtime.
- Hiệu ứng: Mica cần Windows 11, Mica Alt cần Windows 11 22H2+, Acrylic và các hiệu ứng kính chạy từ Windows 10 1809. Hiệu ứng không được hỗ trợ sẽ chuyển sang màu đặc.

## Build từ mã nguồn

Cần Node 20+, [pnpm](https://pnpm.io) 10, Rust stable và [yêu cầu của Tauri](https://tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm dev          # chạy khi phát triển
pnpm build        # bộ cài trong src-tauri/target/release/bundle/nsis (được chép sang download/)
pnpm portable     # tùy chọn: bản portable (zip) trong download/
```

Lệnh khác: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm check:i18n`, `pnpm icons` (tạo lại toàn bộ icon từ `public/icon.svg`).

## Cấu trúc dự án

```
fluent-music/
├─ src/
│  ├─ index.css          token thiết kế, bề mặt, hiệu ứng cửa sổ, chuyển động
│  ├─ components/        bộ UI, thanh tiêu đề, thanh bên, thanh phát, màn hình đang phát
│  ├─ views/             các trang thư viện, cài đặt, thống kê
│  └─ lib/               store (zustand), bộ phát âm thanh, giao diện, i18n, cầu nối Tauri
├─ src-tauri/            backend Rust: quét nhạc, thẻ, lời, khay, trạng thái và hiệu ứng cửa sổ
├─ public/               icon ứng dụng (SVG gốc + PNG)
├─ scripts/              tạo icon, đóng gói bộ cài / portable, kiểm tra i18n
└─ tools/preview/        backend giả + script Playwright để chụp giao diện trên trình duyệt
```

## Hiệu ứng cửa sổ hoạt động thế nào

Mica, Mica Alt và Acrylic do Windows vẽ phía sau cửa sổ trong suốt (`src-tauri/src/window.rs`). Kính mờ và Kính lỏng chỉ nhờ Windows làm mờ nền; các khung kính, ánh sáng và mảng màu do chính trang web vẽ (`src/index.css`, chọn bằng `data-material` trên `<html>`). Lựa chọn được lưu và áp dụng trước khi cửa sổ hiện ra.

## Kích thước cửa sổ và khi mở app

Ứng dụng nhớ kích thước, vị trí và trạng thái phóng to của cửa sổ. Trong *Cài đặt → Chung* bạn có thể chọn luôn mở phóng to. Trạng thái nằm trong `window.json` và `prefs.json` ở thư mục dữ liệu của app.

## Tác giả

Thực hiện bởi [**minhtrong67**](https://github.com/minhtrong67) với sự hỗ trợ của Claude Sonnet 5.5.
Mã nguồn: [github.com/minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps)

## Giấy phép

[MIT](LICENSE)
