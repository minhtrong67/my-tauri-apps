<div align="center">

<img src="src-tauri/icons/icon.png" width="112" alt="Logo Fluent Note">

# Fluent Note

**Ứng dụng ghi chú nhanh, nhiều thẻ cho Windows, thiết kế theo Microsoft Fluent.**

[![Nền tảng](https://img.shields.io/badge/n%E1%BB%81n%20t%E1%BA%A3ng-Windows%2010%20%7C%2011-0078D4?logo=windows&logoColor=white)](#cài-đặt)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Giấy phép: MIT](https://img.shields.io/badge/gi%E1%BA%A5y%20ph%C3%A9p-MIT-green)](LICENSE)

[English](README.md) · Tiếng Việt

<img src="screenshots/editor-light.png" width="860" alt="Fluent Note với chất liệu Mica">

</div>

## Điểm nổi bật

- **Giống ứng dụng Windows 11** – điều khiển Fluent 2, Segoe UI Variable, icon Fluent, chuyển động mượt.
- **Năm chất liệu cửa sổ** – Mica, Mica Alt, Acrylic, Frosted Glass và Liquid Glass.
- **Dành cho việc viết** – nhiều thẻ, tìm & thay thế (regex), số dòng, xuống dòng tự động, chế độ tập trung, thu phóng.
- **An toàn** – tự lưu, khôi phục nội dung chưa lưu sau khi khởi động lại, phát hiện tệp bị chương trình khác sửa.
- **Ngôn ngữ và màu của bạn** – Tiếng Anh, Tiếng Việt (hoặc theo hệ thống), 11 màu nhấn, hoặc tự theo màu Windows.
- **Nhẹ** – lõi Rust gọn; giao diện chỉ animate `opacity` và `transform`.

## Ảnh chụp

| Sáng | Tối |
| :---: | :---: |
| <img src="screenshots/editor-light.png" alt="Giao diện sáng"> | <img src="screenshots/editor-dark.png" alt="Giao diện tối với Liquid Glass"> |
| **Cài đặt** | **Thẻ bên (kéo đổi độ rộng)** |
| <img src="screenshots/settings.png" alt="Cài đặt"> | <img src="screenshots/side-tabs.png" alt="Bố cục thẻ bên"> |

<details>
<summary><b>Hiệu ứng cửa sổ</b></summary>

<img src="screenshots/window-effects.png" alt="Năm hiệu ứng cửa sổ">

*Chụp trên hình nền mẫu để thấy mỗi chất liệu cho nền màn hình lộ ra thế nào.*

| Hiệu ứng | Diện mạo |
| --- | --- |
| **Mica** (mặc định) | Nội dung đặc trên chất liệu nhẹ nhuốm màu hình nền. |
| **Mica Alt** | Mica với thanh tiêu đề tối và dịu hơn. |
| **Acrylic** | Bề mặt mờ, trong suốt. |
| **Frosted Glass** | Kính mờ nhạt, viền phủ sương trắng. |
| **Liquid Glass** | Kính trong, viền sáng bóng, bo góc lớn. |

Mica và Mica Alt cần Windows 11. Hệ thống khác dùng nền đặc.

</details>

## Tính năng

| | |
| --- | --- |
| **Thẻ** | Bố cục trên hoặc bên (thanh bên kéo đổi độ rộng), kéo để sắp xếp, ghim thẻ, menu chuột phải. |
| **Soạn thảo** | Tìm & thay thế regex, đến dòng, nhân đôi/xoá dòng, chèn giờ & ngày, kiểm tra chính tả. |
| **Tệp** | Nhận diện bảng mã (UTF-8, UTF-16, bảng mã Windows), CRLF/LF, kéo thả, tệp gần đây. |
| **Phiên làm việc** | Thẻ đang mở và bản nháp chưa lưu được lưu ra tệp và khôi phục khi mở lại. |
| **Cửa sổ** | Nhớ kích thước và vị trí, hoặc luôn mở phóng to. Thanh tiêu đề tích hợp hoặc chuẩn. |
| **Cài đặt** | Có tìm kiếm, xuất và nhập. Nhấn `Ctrl+,`. |
| **Bảng lệnh** | Mọi lệnh ở một nơi: `Ctrl+Shift+P`. |

## Phím tắt

| Thao tác | Phím | Thao tác | Phím |
| --- | --- | --- | --- |
| Thẻ mới | `Ctrl+N` | Tìm / Thay thế | `Ctrl+F` / `Ctrl+H` |
| Mở | `Ctrl+O` | Tìm tiếp / trước | `F3` / `Shift+F3` |
| Lưu / Lưu thành | `Ctrl+S` / `Ctrl+Shift+S` | Đến dòng | `Ctrl+G` |
| Đóng thẻ | `Ctrl+W` | Nhân đôi / xoá dòng | `Ctrl+Shift+D` / `Ctrl+Shift+K` |
| Thẻ sau / trước | `Ctrl+Tab` / `Ctrl+Shift+Tab` | Tự động xuống dòng | `Alt+Z` |
| Bảng lệnh | `Ctrl+Shift+P` | Phóng to / thu nhỏ / đặt lại | `Ctrl++` / `Ctrl+-` / `Ctrl+0` |
| Cài đặt | `Ctrl+,` | Chế độ tập trung / Toàn màn hình | `Ctrl+Shift+Enter` / `F11` |

Nhấn `Alt` để mở thanh menu, rồi dùng phím mũi tên.

## Cài đặt

1. [Tạo bộ cài](#build) (hoặc dùng bộ cài từ trang releases của bạn).
2. Chạy **Fluent Note_x.y.z_x64-setup.exe**.

Yêu cầu Windows 10 hoặc 11 (64-bit) và WebView2 runtime (Windows 11 đã có sẵn).

## Build

Cần: [Node.js 20+](https://nodejs.org), [pnpm](https://pnpm.io), [Rust](https://rustup.rs) và
[các yêu cầu của Tauri trên Windows](https://tauri.app/start/prerequisites/).

```bash
pnpm install        # cài thư viện
pnpm dev            # chạy ứng dụng desktop (hot reload)
pnpm build          # tạo bộ cài trong src-tauri/target/release/bundle
```

Thêm: `pnpm web:dev` (chỉ giao diện trên trình duyệt) và `pnpm icons` (tạo lại toàn bộ icon, cần Python + Pillow).

## Cấu trúc dự án

```text
fluent-note
├─ app/                    Giao diện React
│  └─ src/
│     ├─ components/       Soạn thảo, thẻ, cài đặt, hộp thoại, thành phần UI
│     ├─ lib/              Giao diện, hiệu ứng cửa sổ, lệnh, i18n, phiên
│     └─ store/            Cài đặt, tài liệu và trạng thái UI (Zustand)
├─ src-tauri/              Lõi Rust: tệp, bảng mã, hiệu ứng cửa sổ, phiên
│  └─ icons/               Icon ứng dụng, cài đặt và gỡ cài đặt (.ico, .icns, .png)
├─ tools/generate_icons.py Vẽ toàn bộ bộ icon bằng code
└─ screenshots/
```

## Lưu ý

- **Dữ liệu nằm ở đâu** – cài đặt do web view giữ; thẻ đang mở và bản nháp lưu trong `session.json` ở thư mục dữ liệu của ứng dụng.
- **Acrylic có thể nặng** khi kéo cửa sổ trên một số bản Windows. Hãy dùng Mica nếu bạn thấy giật.
- **Tệp rất lớn** – số dòng tự tắt khi vượt vài triệu ký tự để việc gõ luôn tức thì.

## Công nghệ

[Tauri 2](https://tauri.app) (Rust) · [React 18](https://react.dev) · TypeScript · [Vite](https://vite.dev) ·
[Tailwind CSS 4](https://tailwindcss.com) · [Zustand](https://zustand-demo.pmnd.rs) ·
[Fluent System Icons](https://github.com/microsoft/fluentui-system-icons) ·
phông: Google Sans Flex, Roboto Flex, Roboto, Inter, Be Vietnam Pro, Open Sans, Noto Sans, Source Sans 3, Lora, JetBrains Mono (kèm sẵn, dùng offline).

## Ghi công

Tạo bởi [**minhtrong67**](https://github.com/minhtrong67) với sự hỗ trợ của AI (Claude Sonnet 5.5).
Mã nguồn: [minhtrong67/my-tauri-apps](https://github.com/minhtrong67/my-tauri-apps).

## Giấy phép

[MIT](LICENSE) © 2026 minhtrong67
