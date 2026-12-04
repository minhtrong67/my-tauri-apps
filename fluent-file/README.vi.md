<div align="center">

<img src="src/assets/logo.svg" alt="Logo Fluent File" width="112" height="112">

# Fluent File

**Trình quản lý tệp nhanh, hiện đại cho Windows với Microsoft Fluent Design.**<br>
Thẻ, hai ngăn, kéo thả vào mọi ứng dụng, bảng lệnh và nhiều chi tiết nhỏ, trong một ứng dụng native rất nhẹ.

[English](README.md) · [Tiếng Việt](README.vi.md)

![Tauri](https://img.shields.io/badge/Tauri-2.x-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-0067C0?logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## Giới thiệu

Fluent File giữ lại những gì bạn dùng hằng ngày trong File Explorer (Truy cập nhanh, ổ đĩa, thẻ, breadcrumb, kiểu xem chi tiết và biểu tượng, sao chép / cắt / dán, Thùng rác, tìm kiếm) và bổ sung những thứ Explorer còn thiếu: **hai ngăn, thẻ màu, bảng lệnh, biểu tượng riêng cho từng thư mục, đổi tên hàng loạt và ngẫu nhiên, kéo thả thẳng vào Chrome, Google Drive hay ứng dụng khác**.

Ứng dụng dùng Tauri và WebView của hệ thống nên khởi động nhanh, mượt với thư mục rất lớn (danh sách ảo hoá) và tốn ít bộ nhớ.

## Ảnh chụp màn hình

| Sáng | Tối |
| --- | --- |
| ![Giao diện sáng](screenshots/image01.png) | ![Giao diện tối](screenshots/image02.png) |
| ![Kiểu biểu tượng và ngăn chi tiết](screenshots/image03.png) | ![Hai ngăn và cài đặt](screenshots/image04.png) |

## Tính năng

### Duyệt tệp
- **Thẻ, breadcrumb, cây thư mục và lịch sử**, thanh bên đổi được độ rộng, Truy cập nhanh sắp xếp được.
- **Hai ngăn (`F9`)** với kéo thả giữa hai ngăn.
- **Kiểu chi tiết, biểu tượng nhỏ, vừa, lớn**, nhóm, lọc theo loại, nhớ kiểu xem từng thư mục, tự vừa cột (kéo tiêu đề cột để đổi thứ tự, kéo mép cột để đổi độ rộng), dung lượng thư mục.
- Ảnh thu nhỏ hiện **trọn vẹn bức ảnh**, biểu tượng thật cho `.exe` và `.lnk`, xem nhanh bằng Space cho ảnh, video, âm thanh, PDF, Markdown, JSON, bảng CSV / TSV, nội dung tệp nén, phông chữ, văn bản và code.
- Danh sách **tự làm mới** khi tệp thay đổi.

### Thao tác với tệp
- Sao chép, di chuyển, đổi tên, xoá với tiến trình, nút huỷ và hộp thoại trùng tên. Xoá vào Thùng rác **không hỏi lại**, `Ctrl+Z` để hoàn tác.
- **Kéo tệp ra khỏi cửa sổ** vào ứng dụng khác (tải lên Chrome, Google Drive, Explorer, ứng dụng chat). Một thẻ nhỏ gồm biểu tượng, tên và số lượng đi theo con trỏ.
- **Tệp nén:** nén ZIP hoặc RAR, giải nén tại chỗ hoặc vào thư mục. Chọn nhiều tệp nén rồi giải nén tất cả chỉ một lần bấm.
- **Đổi tên hàng loạt** có xem trước và **đổi tên ngẫu nhiên** với mẫu có sẵn hoặc tự tạo.
- **This PC** hiển thị dung lượng ổ đĩa dạng thanh, đường mảnh, vòng tròn, đồng hồ, khối hoặc ô lớn. **Home** hiện đầy đủ ngày tháng năm cùng đồng hồ chạy theo giây, và tệp gần đây đã bị xoá sẽ tự biến mất.
- **Thùng rác riêng** hiển thị ngay trong danh sách tệp (khôi phục, xoá vĩnh viễn, dọn sạch, xem list / grid, quét chọn, menu chuột phải) và tuỳ chọn đặt Fluent File làm **trình quản lý tệp mặc định** (khôi phục lại được trong Cài đặt). Khi bật, mở thư mục từ Windows sẽ dùng lại cửa sổ đang chạy dưới dạng thẻ mới.
- Menu **Mở bằng** có icon thật của chương trình (VS Code, Zed, Cursor, Android Studio, Visual Studio, Notepad++ ... và chương trình bạn thêm). Chương trình đã gỡ tự biến mất khỏi menu.
- **Thẻ** màu, thư mục ghim, biểu tượng và màu riêng cho từng thư mục (hơn 3.000 logo và emoji).

### Tìm và di chuyển nhanh
- **Bảng lệnh `Ctrl+K`** cho thư mục, tệp và lệnh. Không phân biệt dấu (`tai lieu` tìm ra `Tài liệu`), khớp nhiều từ theo thứ tự bất kỳ, tìm trong toàn bộ thư mục hiện tại kể cả mục ẩn, và tìm cả thư mục con.
- Lọc khi gõ, tìm đệ quy, **tìm nâng cao** với regex, loại, kích thước, ngày và tìm kiếm đã lưu.

### Tuỳ biến
- Sáng, tối hoặc theo hệ thống, màu nhấn của Windows (hoặc màu riêng), chất liệu Mica của Windows 11 với menu, dialog và dropdown theo đúng các lớp Mica của WinUI, và mười phông dễ đọc gồm Inter và Roboto đi kèm app (mặc định phông hệ thống).
- Biểu tượng đặc, viền hoặc mảnh, cỡ chữ giao diện và tên tệp, định dạng ngày giờ.
- **Ngôn ngữ: Hệ thống, English hoặc Tiếng Việt.**
- **Menu chuột phải** có màu, chia nhóm hợp lý (thao tác nhanh, mở, nén, sắp xếp, thuộc tính) và thêm lệnh riêng được.
- Chạy ở khay hệ thống, phím tắt toàn cục `Ctrl+Alt+E`, khôi phục thẻ, nhớ kích thước và vị trí cửa sổ.
- Công cụ hệ thống (Control Panel, Task Manager, Device Manager, Services, Registry Editor, dọn tệp tạm) và `Ctrl+Alt+T` mở terminal tại thư mục hiện tại.

### Phím tắt

| Thao tác | Phím | Thao tác | Phím |
| --- | --- | --- | --- |
| Bảng lệnh | `Ctrl+K` | Cài đặt | `Ctrl+,` |
| Thẻ mới / đóng thẻ | `Ctrl+T` / `Ctrl+W` | Cửa sổ mới | `Ctrl+N` |
| Thanh địa chỉ | `Ctrl+L` | Tìm / tìm nâng cao | `Ctrl+F` / `Ctrl+Shift+F` |
| Thư mục mới | `Ctrl+Shift+N` | Đổi tên | `F2` |
| Sao chép / cắt / dán | `Ctrl+C` / `X` / `V` | Xoá / xoá vĩnh viễn | `Del` / `Shift+Del` |
| Hoàn tác | `Ctrl+Z` | Sao chép đường dẫn | `Ctrl+Shift+C` |
| Lùi / tiến / lên | `Alt+←` / `→` / `↑` | Thuộc tính | `Alt+Enter` |
| Xem nhanh | `Space` | Ngăn chi tiết | `Alt+P` |
| Hai ngăn | `F9` | Toàn màn hình | `F11` |
| Kiểu chi tiết / biểu tượng | `Ctrl+1` / `Ctrl+2` | Terminal tại đây | `Ctrl+Alt+T` |

## Cài đặt

1. Tải bộ cài mới nhất ở trang [Releases](https://github.com/minhtrong67/my-tauri-apps/releases).
2. Chạy `Fluent-File-Setup.exe`. Bộ cài chỉ cài cho người dùng hiện tại, không cần quyền quản trị.
3. Nếu Windows SmartScreen cảnh báo ứng dụng chưa ký, chọn **More info → Run anyway**.

Yêu cầu **Windows 10 hoặc 11 (64-bit)** có WebView2 (Windows 11 đã có sẵn). Hiệu ứng cửa sổ đẹp nhất trên Windows 11; nơi Windows không hỗ trợ thì cửa sổ dùng nền đặc.

## Phát triển

Yêu cầu: [Node.js 20+](https://nodejs.org), [pnpm](https://pnpm.io) (hoặc npm), [Rust](https://rustup.rs) và [điều kiện cần của Tauri trên Windows](https://tauri.app/start/prerequisites/) (WebView2 và MSVC build tools).

```bash
pnpm install        # cài thư viện (Tauri JS API và crate Rust phải cùng bản minor, cả hai đang ghim ở 2.12)
pnpm dev            # chạy ứng dụng desktop với hot reload (tauri dev)
pnpm web:dev        # chỉ chạy giao diện trên trình duyệt với hệ thống tệp demo
pnpm web:build      # kiểm tra kiểu và build giao diện
```

## Build

```bash
pnpm build              # tsc + vite build + tauri build → bộ cài NSIS
pnpm build:portable     # một tệp .exe → download/Fluent-File-Portable.exe
pnpm icons              # tạo lại icon app, bộ cài và gỡ cài (Python + Pillow)
pnpm clean              # xoá thư mục build, cache, tệp rác, thư mục rỗng và tệp thừa của bản cũ
pnpm clean:deep         # như trên, thêm node_modules và thư mục target của Rust
pnpm unused             # báo cáo tệp, export và thư viện không dùng (knip)
```

Bộ cài nằm ở `target/release/bundle/nsis/`. Chép vào `download/Fluent-File-Setup.exe` để trang giới thiệu dùng. Nếu build lỗi `ERR_PNPM_IGNORED_BUILDS`, giữ nguyên tệp `pnpm-workspace.yaml` đi kèm.

Muốn tệp thực thi nhỏ và khởi động nhanh hơn, thêm đoạn sau vào `Cargo.toml` ở **thư mục gốc** (cargo bỏ qua `[profile]` trong package con và còn báo cảnh báo). Không bắt buộc:

```toml
[profile.release]
opt-level = 3
lto = "thin"
codegen-units = 1
panic = "abort"
strip = true
```

## Công nghệ

| Lớp | Công nghệ |
| --- | --- |
| Shell / backend | [Tauri 2](https://tauri.app) + Rust (`notify`, `image`, `regex`, `trash`, `sysinfo`, `windows`) |
| Kéo tệp ra ngoài | [`tauri-plugin-drag`](https://github.com/crabnebula-dev/drag-rs) |
| Giao diện | React 18 + TypeScript 5, Vite 6 |
| Style | Tailwind CSS 4 với token màu Fluent |
| State | Zustand |
| Biểu tượng | [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons), Lucide, [Simple Icons](https://simpleicons.org) |

## Cấu trúc dự án

```
fluent-file/
├─ index.html              trang giới thiệu
├─ src/                    ứng dụng Vite (components, store, hooks, lib, i18n)
├─ src-tauri/              backend Rust, quyền, icon và ảnh bộ cài
├─ tools/                  công cụ tạo icon, glyph và preset
├─ scripts/                build portable và công cụ dọn dẹp
├─ screenshots/            image01.png … image04.png
└─ download/               bộ cài cho trang giới thiệu
```

## Giới hạn

- Ưu tiên Windows: khôi phục Thùng rác, tích hợp WinRAR / 7-Zip, hình nền và mục menu Explorer là tính năng của Windows.
- Bộ cài chưa ký nên SmartScreen sẽ cảnh báo ở lần chạy đầu.

## Ghi công

Thiết kế và phát triển bởi **minhtrong67**, xây dựng cùng **Claude Sonnet 5.5** (Anthropic).
Biểu tượng của [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons), [Lucide](https://lucide.dev) và [Simple Icons](https://simpleicons.org).

## Giấy phép

Phát hành theo [MIT License](LICENSE).
