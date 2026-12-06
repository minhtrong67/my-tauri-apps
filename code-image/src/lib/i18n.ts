import { useMemo } from "react";
import { useApp } from "./store";

const en = {
  appName: "Code Image",
  tagline: "Turn code into beautiful images",
  tabCode: "Code", tabStyle: "Style", tabPreview: "Preview",

  // editor
  code: "Code", codePlaceholder: "Paste or type your code…",
  language: "Language", autoDetect: "Auto-detect", detected: "Detected",
  openFile: "Open file", clear: "Clear", sample: "Insert sample",
  fileName: "File name", untitled: "untitled",
  formatCode: "Format", formatHint: "Format with Prettier", spaces: "Spaces",
  lines: "lines", chars: "chars", fileTooLarge: "File is too large (max 500 KB)",
  clearTitle: "Clear the code?", clearMsg: "This can’t be undone.",

  // style panel
  codeTheme: "Code theme", background: "Background", gradient: "Gradient", solid: "Solid", transparent: "Transparent",
  color: "Color", angle: "Angle", ratio: "Image ratio", auto: "Auto", fit: "Fit code to image",
  fitHint: "Scales the code down so nothing is cut off",
  fontSize: "Font size", padding: "Padding", radius: "Corner radius",
  lineNumbers: "Line numbers", highlightLines: "Highlight lines", highlightHint: "e.g. 2, 4-6",
  windowStyle: "Window style", mac: "macOS", windows: "Windows", none: "None",
  showTitle: "Show file name", shadow: "Shadow",
  watermark: "Watermark", watermarkText: "Watermark text", watermarkPos: "Position",
  left: "Left", center: "Center", right: "Right", opacity: "Opacity",
  design: "Layout", windowSection: "Window", textSection: "Text",
  focusMode: "Focus mode", focusHint: "Dims lines that aren’t highlighted", highlightFirst: "Highlight some lines first",
  ligatures: "Ligatures",
  export: "Export", format: "Format", scale: "Resolution",
  presets: "Presets", savePreset: "Save current style", presetName: "Preset name", presetNamePh: "e.g. Blog cover",
  save: "Save", deletePreset: "Delete preset", deletePresetTitle: "Delete this preset?", deletePresetMsg: "This can’t be undone.",
  delete: "Delete", builtin: "Quick presets", yours: "Your presets",
  resetDesign: "Reset style", resetDesignTitle: "Reset the style?", resetDesignMsg: "Colors, window and export options go back to defaults. Your code is kept.",

  // actions
  download: "Download image", copy: "Copy image", copied: "Copied", imageSaved: "Image saved", showInFolder: "Show in folder",
  copyFail: "Couldn’t copy the image", exportFail: "Couldn’t create the image",
  exporting: "Rendering…", dropHint: "Drop a code file to open it",
  cutOff: "Code is cut off. Turn on “Fit code to image” or use Auto ratio.",
  shortcuts: "Ctrl+S save · Ctrl+Shift+C copy",
  zoomFit: "Fit", zoom100: "100%", scrollTop: "Back to top", close: "Close",
  toggleLeft: "Show / hide editor", toggleRight: "Show / hide style panel",
  cancel: "Cancel", done: "Done", reset: "Reset",
  closeTitle: "Close without saving?", closeMsg: "Your latest changes haven’t been exported as an image.", saveClose: "Save & close", dontSave: "Don’t save",

  // settings
  settings: "Settings",
  navAppearance: "Appearance", navGeneral: "General", navSaving: "Saving", navAbout: "About",
  appearance: "Appearance", themeMode: "Theme", light: "Light", dark: "Dark", system: "System",
  themeColor: "Accent color", automatic: "Automatic", autoColorOn: "Follows your Windows accent color", systemColor: "System color", customColor: "Custom color",
  mica: "Mica effect", micaHint: "Translucent window background",
  fontScale: "Text size", small: "Small", medium: "Medium", large: "Large",
  uiLanguage: "Language",
  startup: "On startup", rememberSize: "Remember size", alwaysMax: "Maximized",
  rememberHint: "Opens at the size you last used", maxHint: "Always opens maximized",
  formatOnPaste: "Format on paste", formatOnPasteHint: "Tidy up code when you paste it",
  saving: "Saving", askSave: "Ask where to save", askSaveHint: "Off saves straight to the folder below",
  saveFolder: "Save folder", saveFolderOff: "Used when “Ask where to save” is off",
  defaultFolder: "Downloads", chooseFolder: "Choose", useDefault: "Use default",
  resetSettings: "Reset settings", resetSettingsTitle: "Reset all settings?", resetSettingsMsg: "Your code and presets are kept.",
  about: "About", version: "Version", author: "Author", aiAssistant: "AI assistant",
};

const vi: typeof en = {
  appName: "Code Image",
  tagline: "Biến code thành ảnh đẹp",
  tabCode: "Code", tabStyle: "Kiểu dáng", tabPreview: "Xem trước",

  // editor
  code: "Code", codePlaceholder: "Dán hoặc nhập code…",
  language: "Ngôn ngữ", autoDetect: "Tự nhận diện", detected: "Đã nhận diện",
  openFile: "Mở tệp", clear: "Xoá", sample: "Chèn mẫu",
  fileName: "Tên tệp", untitled: "chưa-đặt-tên",
  formatCode: "Định dạng", formatHint: "Định dạng bằng Prettier", spaces: "Dấu cách",
  lines: "dòng", chars: "ký tự", fileTooLarge: "Tệp quá lớn (tối đa 500 KB)",
  clearTitle: "Xoá toàn bộ code?", clearMsg: "Không thể hoàn tác.",

  // style panel
  codeTheme: "Màu code", background: "Nền", gradient: "Chuyển màu", solid: "Một màu", transparent: "Trong suốt",
  color: "Màu", angle: "Góc", ratio: "Tỉ lệ ảnh", auto: "Tự động", fit: "Vừa khít với ảnh",
  fitHint: "Thu nhỏ code để không bị cắt",
  fontSize: "Cỡ chữ", padding: "Lề", radius: "Bo góc",
  lineNumbers: "Số dòng", highlightLines: "Đánh dấu dòng", highlightHint: "vd: 2, 4-6",
  windowStyle: "Kiểu cửa sổ", mac: "macOS", windows: "Windows", none: "Không",
  showTitle: "Hiện tên tệp", shadow: "Đổ bóng",
  watermark: "Watermark", watermarkText: "Nội dung watermark", watermarkPos: "Vị trí",
  left: "Trái", center: "Giữa", right: "Phải", opacity: "Độ mờ",
  design: "Bố cục", windowSection: "Cửa sổ", textSection: "Văn bản",
  focusMode: "Chế độ tập trung", focusHint: "Làm mờ các dòng không đánh dấu", highlightFirst: "Hãy đánh dấu dòng trước",
  ligatures: "Ligature",
  export: "Xuất ảnh", format: "Định dạng", scale: "Độ phân giải",
  presets: "Preset", savePreset: "Lưu kiểu hiện tại", presetName: "Tên preset", presetNamePh: "vd: Ảnh bìa blog",
  save: "Lưu", deletePreset: "Xoá preset", deletePresetTitle: "Xoá preset này?", deletePresetMsg: "Không thể hoàn tác.",
  delete: "Xoá", builtin: "Preset nhanh", yours: "Preset của bạn",
  resetDesign: "Đặt lại kiểu dáng", resetDesignTitle: "Đặt lại kiểu dáng?", resetDesignMsg: "Màu, cửa sổ và tuỳ chọn xuất ảnh về mặc định. Code được giữ nguyên.",

  // actions
  download: "Tải ảnh về", copy: "Sao chép ảnh", copied: "Đã chép", imageSaved: "Đã lưu ảnh", showInFolder: "Mở thư mục",
  copyFail: "Không thể sao chép ảnh", exportFail: "Không thể tạo ảnh",
  exporting: "Đang tạo ảnh…", dropHint: "Thả tệp code vào đây để mở",
  cutOff: "Code bị cắt. Bật “Vừa khít với ảnh” hoặc chọn tỉ lệ Tự động.",
  shortcuts: "Ctrl+S lưu · Ctrl+Shift+C sao chép",
  zoomFit: "Vừa khung", zoom100: "100%", scrollTop: "Lên đầu trang", close: "Đóng",
  toggleLeft: "Ẩn / hiện khung code", toggleRight: "Ẩn / hiện bảng kiểu dáng",
  cancel: "Huỷ", done: "Xong", reset: "Đặt lại",
  closeTitle: "Đóng khi chưa lưu?", closeMsg: "Thay đổi mới nhất chưa được xuất thành ảnh.", saveClose: "Lưu & đóng", dontSave: "Không lưu",

  // settings
  settings: "Cài đặt",
  navAppearance: "Giao diện", navGeneral: "Chung", navSaving: "Lưu ảnh", navAbout: "Giới thiệu",
  appearance: "Giao diện", themeMode: "Chế độ", light: "Sáng", dark: "Tối", system: "Hệ thống",
  themeColor: "Màu chủ đạo", automatic: "Tự động", autoColorOn: "Theo màu nhấn của Windows", systemColor: "Màu hệ thống", customColor: "Màu tuỳ chỉnh",
  mica: "Hiệu ứng Mica", micaHint: "Nền cửa sổ trong mờ",
  fontScale: "Cỡ chữ", small: "Nhỏ", medium: "Vừa", large: "Lớn",
  uiLanguage: "Ngôn ngữ",
  startup: "Khi mở ứng dụng", rememberSize: "Nhớ kích thước", alwaysMax: "Phóng to",
  rememberHint: "Mở lại đúng kích thước lần trước", maxHint: "Luôn mở ở chế độ phóng to",
  formatOnPaste: "Định dạng khi dán", formatOnPasteHint: "Tự dọn dẹp code khi dán vào",
  saving: "Lưu ảnh", askSave: "Hỏi nơi lưu", askSaveHint: "Tắt: lưu thẳng vào thư mục bên dưới",
  saveFolder: "Thư mục lưu", saveFolderOff: "Dùng khi tắt “Hỏi nơi lưu”",
  defaultFolder: "Downloads", chooseFolder: "Chọn", useDefault: "Dùng mặc định",
  resetSettings: "Đặt lại cài đặt", resetSettingsTitle: "Đặt lại mọi cài đặt?", resetSettingsMsg: "Code và preset của bạn được giữ nguyên.",
  about: "Giới thiệu", version: "Phiên bản", author: "Tác giả", aiAssistant: "Trợ lý AI",
};

export type Key = keyof typeof en;
const dict = { en, vi };

export function resolveLang(l: "system" | "en" | "vi"): "en" | "vi" {
  if (l !== "system") return l;
  return (navigator.language || "en").toLowerCase().startsWith("vi") ? "vi" : "en";
}

export function useT() {
  const lang = resolveLang(useApp((s) => s.lang));
  return useMemo(() => (k: Key) => dict[lang][k], [lang]);
}
