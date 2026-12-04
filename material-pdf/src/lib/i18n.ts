const en = {
  appName: "Material PDF",
  // common
  open: "Open", save: "Save", saveAs: "Save as", cancel: "Cancel", close: "Close", apply: "Apply", done: "Done",
  delete: "Delete", remove: "Remove", moveUp: "Move up", moveDown: "Move down",   rotateLeft: "Rotate left", rotateRight: "Rotate right", discard: "Discard", quit: "Quit",
  // welcome
  welcomeTitle: "Read and edit PDFs beautifully",
  welcomeSub: "Annotate, merge, split and organize pages. Fast, private and fully offline.",
  openPdf: "Open PDF", dropHere: "Or drop a PDF anywhere", recent: "Recent", noRecent: "No recent files",
  clearRecent: "Clear", removeFromList: "Remove from list",
  // toolbar
  sidebar: "Sidebar", thumbnails: "Pages", outline: "Outline", search: "Search", zoomIn: "Zoom in", zoomOut: "Zoom out",
  fitWidth: "Fit width", fitPage: "Fit page", actualSize: "Actual size", page: "Page", of: "of", print: "Print",
  present: "Present", nightPages: "Night mode", tools: "Tools", settings: "Settings", about: "About",
  annotate: "Annotate", undo: "Undo", redo: "Redo", newTab: "Open another PDF", closeTab: "Close tab",
  continuous: "Continuous scroll", singlePage: "Single page", prevPage: "Previous page", nextPage: "Next page",
  toggleTheme: "Theme", exitPresent: "Press Esc to exit",
  // tools
  merge: "Merge PDFs", split: "Split or extract", organize: "Organize pages", imagesToPdf: "Images to PDF",
  exportImages: "Export as images", properties: "Properties",
  mergeDesc: "Combine PDFs into one file.", splitDesc: "Cut by page ranges, or one file per page.",
  organizeDesc: "Reorder, rotate or delete pages.", imagesDesc: "Turn JPG, PNG or WebP images into a PDF.",
  // annotate
  tool_none: "Select", tool_highlight: "Highlight", tool_pen: "Pen", tool_text: "Text", tool_rect: "Rectangle",
  tool_eraser: "Eraser", color: "Color", thickness: "Thickness", textSize: "Text size", typeHere: "Type here…",
  annotHint: "Saved as standard PDF annotations.", noAnnots: "No annotations",
  annotations: "Annotations", tileMerge: "Combine files", tileImages: "Pictures to PDF", tileTheme: "Theme and language",
  // settings
  theme: "Theme", light: "Light", dark: "Dark", system: "System", themeColor: "Color",
  fontSize: "Text size", small: "Small", medium: "Medium", large: "Large", language: "Language", auto: "System",
  english: "English", vietnamese: "Tiếng Việt", startup: "On launch",
  startupRemember: "Remember window", startupRememberDesc: "Reopen at the last size and position.",
  startupMax: "Always maximized", startupMaxDesc: "Open maximized every time.",
  defaultZoom: "Default zoom", zoomFitWidth: "Fit width", zoomFitPage: "Fit page", zoom100: "100%",
  nightDefault: "Night mode", nightDefaultDesc: "Invert page colors for night reading.",
  resetSettings: "Reset", animations: "Animations",
  tabAppearance: "Appearance", tabReading: "Reading", tabGeneral: "General",
  themeDesc: "Light, dark or follow the system.", autoColor: "System color", autoColorDesc: "Match your device's accent color.",
  themeColorDesc: "Pick the accent color.", fontSizeDesc: "Size of text in the app.", languageDesc: "Display language.",
  animationsDesc: "Smooth motion effects.", defaultZoomDesc: "Zoom for newly opened files.",
  // theme color names
  c_red: "Red", c_pink: "Pink", c_purple: "Purple", c_indigo: "Indigo", c_blue: "Blue", c_cyan: "Cyan",
  c_teal: "Teal", c_green: "Green", c_lime: "Lime", c_amber: "Amber", c_orange: "Orange", c_brown: "Brown",
  // about
  version: "Version", author: "Author", aiSupport: "AI assistant", license: "License",
  aboutDesc: "A fast, offline PDF reader and editor.", madeWith: "Built with",   // dialogs
  addFiles: "Add files", addImages: "Add images", pageSize: "Page size", fitImage: "Fit to image", a4: "A4",
  margin: "Margin", createPdf: "Create PDF", mergeNow: "Merge", needTwo: "Add at least two PDFs.", needOne: "Add at least one image.",
  oneFileRanges: "One file from the ranges", filePerRange: "One file per range", everyPage: "One file per page",
  ranges: "Page ranges", rangesHint: "e.g. 1-3, 5, 8-", extract: "Extract",   organizeHint: "Drag to reorder. Use the buttons to rotate or delete.", restorePage: "Restore",
  title: "Title", authorField: "Author", subject: "Subject", keywords: "Keywords", creator: "Creator", producer: "Producer",
  created: "Created", modified: "Modified", pdfVersion: "PDF version", pages: "Pages", fileSize: "File size", location: "Location",
  pageDims: "Page size", saveMetadata: "Save", password: "Password", passwordNeeded: "This file is password protected.",
  wrongPassword: "Wrong password. Try again.", unlock: "Unlock",
  unsavedTitle: "Save changes?", unsavedBody: "“{name}” has unsaved changes.",
  quitTitle: "Quit Material PDF?", quitBody: "Unsaved changes will be lost.",
  // messages
  openFailed: "Can't open this file.", saved: "Saved", exported: "Exported {n} images",
  splitDone: "Created {n} files",
  invalidRange: "Invalid page range.", noResults: "No results", results: "{n} results", searching: "Searching…",
  noOutline: "No outline in this file.", saveFailed: "Can't save the file.",   encryptedEdit: "Encrypted files can't be edited.", keepOne: "Keep at least one page.",
  drop: "Drop to open", zoom: "Zoom",
};
export type Key = keyof typeof en;
const vi: Record<Key, string> = {
  appName: "Material PDF",
  open: "Mở", save: "Lưu", saveAs: "Lưu thành", cancel: "Hủy", close: "Đóng", apply: "Áp dụng", done: "Xong",
  delete: "Xóa", remove: "Bỏ", moveUp: "Lên", moveDown: "Xuống",   rotateLeft: "Xoay trái", rotateRight: "Xoay phải", discard: "Không lưu", quit: "Thoát",
  welcomeTitle: "Đọc và chỉnh sửa PDF thật đẹp",
  welcomeSub: "Chú thích, gộp, tách và sắp xếp trang. Nhanh, riêng tư, hoàn toàn ngoại tuyến.",
  openPdf: "Mở PDF", dropHere: "Hoặc thả PDF vào đây", recent: "Gần đây", noRecent: "Chưa có tệp gần đây",
  clearRecent: "Xóa hết", removeFromList: "Xóa khỏi danh sách",
  sidebar: "Thanh bên", thumbnails: "Trang", outline: "Mục lục", search: "Tìm kiếm", zoomIn: "Phóng to", zoomOut: "Thu nhỏ",
  fitWidth: "Vừa chiều rộng", fitPage: "Vừa trang", actualSize: "Kích thước thật", page: "Trang", of: "/", print: "In",
  present: "Trình chiếu", nightPages: "Chế độ đêm", tools: "Công cụ", settings: "Cài đặt", about: "Giới thiệu",
  annotate: "Chú thích", undo: "Hoàn tác", redo: "Làm lại", newTab: "Mở PDF khác", closeTab: "Đóng thẻ",
  continuous: "Cuộn liên tục", singlePage: "Từng trang", prevPage: "Trang trước", nextPage: "Trang sau",
  toggleTheme: "Giao diện", exitPresent: "Nhấn Esc để thoát",
  merge: "Gộp PDF", split: "Tách hoặc trích trang", organize: "Sắp xếp trang", imagesToPdf: "Ảnh sang PDF",
  exportImages: "Xuất thành ảnh", properties: "Thuộc tính",
  mergeDesc: "Ghép nhiều PDF thành một tệp.", splitDesc: "Cắt theo khoảng trang, hoặc mỗi trang một tệp.",
  organizeDesc: "Đổi thứ tự, xoay hoặc xóa trang.", imagesDesc: "Chuyển ảnh JPG, PNG, WebP thành PDF.",
  tool_none: "Chọn", tool_highlight: "Tô sáng", tool_pen: "Bút", tool_text: "Văn bản", tool_rect: "Hình chữ nhật",
  tool_eraser: "Tẩy", color: "Màu", thickness: "Độ dày", textSize: "Cỡ chữ", typeHere: "Nhập nội dung…",
  annotHint: "Lưu thành chú thích PDF chuẩn.", noAnnots: "Chưa có chú thích",
  annotations: "Chú thích", tileMerge: "Ghép nhiều tệp", tileImages: "Ảnh thành PDF", tileTheme: "Giao diện và ngôn ngữ",
  theme: "Giao diện", light: "Sáng", dark: "Tối", system: "Hệ thống", themeColor: "Màu",
  fontSize: "Cỡ chữ", small: "Nhỏ", medium: "Vừa", large: "Lớn", language: "Ngôn ngữ", auto: "Hệ thống",
  english: "English", vietnamese: "Tiếng Việt", startup: "Khi khởi động",
  startupRemember: "Nhớ cửa sổ", startupRememberDesc: "Mở lại đúng kích thước và vị trí cũ.",
  startupMax: "Luôn phóng to", startupMaxDesc: "Luôn mở ở chế độ phóng to.",
  defaultZoom: "Thu phóng mặc định", zoomFitWidth: "Vừa chiều rộng", zoomFitPage: "Vừa trang", zoom100: "100%",
  nightDefault: "Chế độ đêm", nightDefaultDesc: "Đảo màu trang để đọc ban đêm.",
  resetSettings: "Đặt lại", animations: "Hiệu ứng",
  tabAppearance: "Giao diện", tabReading: "Đọc", tabGeneral: "Chung",
  themeDesc: "Sáng, tối hoặc theo hệ thống.", autoColor: "Màu hệ thống", autoColorDesc: "Lấy theo màu nhấn của thiết bị.",
  themeColorDesc: "Chọn màu nhấn.", fontSizeDesc: "Cỡ chữ trong ứng dụng.", languageDesc: "Ngôn ngữ hiển thị.",
  animationsDesc: "Chuyển động mượt mà.", defaultZoomDesc: "Mức thu phóng khi mở tệp mới.",
  c_red: "Đỏ", c_pink: "Hồng", c_purple: "Tím", c_indigo: "Chàm", c_blue: "Xanh dương", c_cyan: "Lam",
  c_teal: "Xanh ngọc", c_green: "Xanh lá", c_lime: "Chanh", c_amber: "Hổ phách", c_orange: "Cam", c_brown: "Nâu",
  version: "Phiên bản", author: "Tác giả", aiSupport: "Trợ lý AI", license: "Giấy phép",
  aboutDesc: "Trình đọc và chỉnh sửa PDF nhanh, ngoại tuyến.", madeWith: "Xây dựng bằng",   addFiles: "Thêm tệp", addImages: "Thêm ảnh", pageSize: "Khổ trang", fitImage: "Theo ảnh", a4: "A4",
  margin: "Lề", createPdf: "Tạo PDF", mergeNow: "Gộp", needTwo: "Thêm ít nhất hai tệp PDF.", needOne: "Thêm ít nhất một ảnh.",
  oneFileRanges: "Một tệp từ các khoảng trang", filePerRange: "Mỗi khoảng một tệp", everyPage: "Mỗi trang một tệp",
  ranges: "Khoảng trang", rangesHint: "ví dụ 1-3, 5, 8-", extract: "Trích xuất",   organizeHint: "Kéo để đổi thứ tự. Dùng nút để xoay hoặc xóa.", restorePage: "Khôi phục",
  title: "Tiêu đề", authorField: "Tác giả", subject: "Chủ đề", keywords: "Từ khóa", creator: "Ứng dụng tạo", producer: "Trình xuất",
  created: "Ngày tạo", modified: "Ngày sửa", pdfVersion: "Phiên bản PDF", pages: "Số trang", fileSize: "Dung lượng", location: "Vị trí",
  pageDims: "Khổ trang", saveMetadata: "Lưu", password: "Mật khẩu", passwordNeeded: "Tệp này được bảo vệ bằng mật khẩu.",
  wrongPassword: "Sai mật khẩu. Thử lại.", unlock: "Mở khóa",
  unsavedTitle: "Lưu thay đổi?", unsavedBody: "“{name}” có thay đổi chưa lưu.",
  quitTitle: "Thoát Material PDF?", quitBody: "Thay đổi chưa lưu sẽ bị mất.",
  openFailed: "Không mở được tệp này.", saved: "Đã lưu", exported: "Đã xuất {n} ảnh",
  splitDone: "Đã tạo {n} tệp",
  invalidRange: "Khoảng trang không hợp lệ.", noResults: "Không có kết quả", results: "{n} kết quả", searching: "Đang tìm…",
  noOutline: "Tệp này không có mục lục.", saveFailed: "Không lưu được tệp.",   encryptedEdit: "Không sửa được tệp đã mã hóa.", keepOne: "Giữ lại ít nhất một trang.",
  drop: "Thả để mở", zoom: "Thu phóng",
};
export const dict = { en, vi };
export type Lang = "en" | "vi";

export function detectLang(): Lang {
  return (navigator.languages?.[0] ?? navigator.language ?? "en").toLowerCase().startsWith("vi") ? "vi" : "en";
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = dict[lang][key] ?? dict.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
