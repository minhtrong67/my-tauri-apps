import { useCallback } from "react";
import { useSettings, type Lang } from "../store/settings";

type Dict = Record<string, string>;

const en: Dict = {
  "menu.file": "File",
  "menu.edit": "Edit",
  "menu.view": "View",

  "file.new": "New tab",
  "file.open": "Open…",
  "file.save": "Save",
  "file.saveAs": "Save as…",
  "file.reload": "Reload from disk",
  "file.recent": "Recent files",
  "file.recentEmpty": "No recent files",
  "file.clearRecent": "Clear recent files",
  "file.print": "Print…",
  "file.closeTab": "Close tab",
  "file.exit": "Exit",

  "edit.undo": "Undo",
  "edit.redo": "Redo",
  "edit.cut": "Cut",
  "edit.copy": "Copy",
  "edit.paste": "Paste",
  "edit.delete": "Delete",
  "edit.find": "Find…",
  "edit.findNext": "Find next",
  "edit.findPrev": "Find previous",
  "edit.replace": "Replace…",
  "edit.goto": "Go to line…",
  "edit.selectAll": "Select all",
  "edit.timeDate": "Insert time/date",
  "edit.duplicateLine": "Duplicate line",
  "edit.deleteLine": "Delete line",
  "edit.upper": "To UPPERCASE",
  "edit.lower": "To lowercase",

  "view.zoomIn": "Zoom in",
  "view.zoomOut": "Zoom out",
  "view.zoomReset": "Restore default zoom",
  "view.wrap": "Word wrap",
  "view.lineNumbers": "Line numbers",
  "view.statusBar": "Status bar",
  "view.fullscreen": "Full screen",
  "view.verticalTabs": "Vertical tabs",
  "view.zen": "Focus mode",
  "view.exitZen": "Exit focus mode",
  "view.nextTab": "Next tab",
  "view.prevTab": "Previous tab",

  "toolbar.theme": "Switch theme",
  "toolbar.settings": "Settings",
  "toolbar.about": "About",
  "toolbar.palette": "Command palette",

  "tab.new": "New tab",
  "tab.close": "Close tab",

  "untitled": "Untitled",

  "settings.title": "Settings",
  "settings.subtitle": "Customize Fluent Note",
  "settings.appearance": "Appearance",
  "settings.editor": "Editor",
  "settings.window": "Window",
  "settings.theme": "Mode",
  "settings.d.theme": "Light, dark, or follow the system",
  "settings.light": "Light",
  "settings.dark": "Dark",
  "settings.system": "System",
  "settings.color": "Accent color",
  "settings.d.color": "Buttons, selection and highlights",
  "settings.custom": "Custom color",
  "settings.language": "Language",
  "settings.d.lang": "App language",
  "settings.tabLayout": "Tab layout",
  "settings.d.tabLayout": "Where tabs appear",
  "settings.tabsHorizontal": "Top",
  "settings.tabsVertical": "Side",
  "settings.font": "Font",
  "settings.d.font": "Interface and note text",
  "settings.textSize": "Text size",
  "settings.d.size": "Size of text and controls",

  "size.small": "Small",
  "size.medium": "Medium",
  "size.large": "Large",

  "font.sans": "Sans-serif",
  "font.serif": "Serif",
  "font.mono": "Monospace",
  "font.system": "System UI",

  "color.violet": "Violet",
  "color.purple": "Purple",
  "color.blue": "Blue",
  "color.teal": "Teal",
  "color.green": "Green",
  "color.amber": "Amber",
  "color.orange": "Orange",
  "color.red": "Red",
  "color.pink": "Pink",
  "color.slate": "Slate",

  "settings.wrap": "Word wrap",
  "settings.d.wrap": "Wrap long lines instead of scrolling",
  "settings.lineNumbers": "Line numbers",
  "settings.d.lineNumbers": "Show a number beside each line",
  "settings.effect": "Window effect",
  "settings.d.effect": "Material behind the window. Windows 11 only.",

  "effect.mica": "Mica",
  "effect.acrylic": "Acrylic",
  "effect.micaAlt": "Mica Alt",

  "settings.titleBar": "Title bar",
  "settings.d.titleBar": "Menus in the title bar, or the standard Windows one.",

  "titleBar.integrated": "Integrated",
  "titleBar.native": "Standard",

  "settings.search": "Search settings",
  "settings.noResults": "No matching settings",
  "settings.backup": "Back up settings",
  "settings.d.backup": "Save settings to a file or load them back.",
  "settings.export": "Export",
  "settings.import": "Import",

  "msg.exported": "Settings exported",
  "msg.imported": "Settings imported",
  "msg.importFail": "Not a valid settings file",

  "window.minimize": "Minimize",
  "window.maximize": "Maximize",
  "window.restore": "Restore down",
  "window.close": "Close",

  "tab.closeOthers": "Close other tabs",
  "tab.closeRight": "Close tabs to the right",
  "tab.pin": "Pin tab",
  "tab.unpin": "Unpin tab",
  "tab.copyPath": "Copy path",
  "tab.reveal": "Show in File Explorer",

  "msg.pathCopied": "Path copied",

  "settings.statusBar": "Status bar",
  "settings.d.status": "Line, column, encoding and zoom",
  "settings.spellcheck": "Spell check",
  "settings.d.spell": "Underline misspelled words",
  "settings.restore": "Reopen files on startup",
  "settings.d.restore": "Reopen tabs and unsaved text",
  "settings.autosave": "Auto save",
  "settings.d.autosave": "Save named files when you stop typing",

  "session.missing": "{n} file(s) from last time no longer exist",

  "settings.reset": "Reset to defaults",
  "settings.done": "Done",
  "settings.resetTab": "Backup & reset",
  "settings.d.reset": "Restore all settings to default. Files are not affected.",

  "reset.title": "Reset settings?",
  "reset.msg": "All settings return to their defaults. Your files stay untouched.",
  "reset.confirm": "Reset",

  "common.close": "Close",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.dontSave": "Don't save",
  "common.scrollTop": "Back to top",
  "common.ok": "OK",

  "about.desc": "A fast, simple notepad in Fluent Design.",
  "about.version": "Version",
  "about.author": "Author",
  "about.ai": "Built with AI",

  "find.placeholder": "Find",

  "replace.placeholder": "Replace with",

  "find.case": "Match case",
  "find.word": "Whole word",
  "find.regex": "Regular expression",
  "find.prev": "Previous match",
  "find.next": "Next match",
  "find.close": "Close",
  "find.replace": "Replace",
  "find.replaceAll": "Replace all",
  "find.toggleReplace": "Toggle replace",
  "find.count": "{c} of {n}",
  "find.none": "No results",
  "find.invalid": "Invalid pattern",
  "find.replaced": "{n} replaced",

  "goto.title": "Go to line",
  "goto.label": "Line number",
  "goto.hint": "This file has {n} lines",
  "goto.go": "Go",

  "status.ln": "Ln",
  "status.col": "Col",
  "status.chars": "{n} chars",
  "status.words": "{n} words",
  "status.selected": "{n} selected",
  "status.crlf": "CRLF",
  "status.lf": "LF",
  "status.toggleEol": "Line ending (click to change)",
  "status.zoom": "Reset zoom",
  "status.encoding": "Encoding",

  "enc.title": "Encoding",
  "enc.hint": "Reopen or save with another encoding",

  "unsaved.title": "Unsaved changes",
  "unsaved.msg": "Do you want to save changes to “{name}”?",

  "overwrite.title": "File changed on disk",
  "overwrite.msg": "“{name}” was changed by another program. Saving will overwrite those changes.",
  "overwrite.confirm": "Overwrite",
  "overwrite.reload": "Reload",

  "msg.reloaded": "“{name}” reloaded",
  "msg.external": "“{name}” changed on disk.",
  "msg.draftFail": "Can't keep unsaved text for next time. Save your work.",

  "err.open": "Can't open file",
  "err.save": "Can't save file",
  "err.paste": "Paste blocked. Press Ctrl+V.",

  "settings.windowOnStart": "When opening the app",
  "settings.d.windowStart": "Choose how the window opens",
  "settings.winRemember": "Remember size and position",
  "settings.d.winRemember": "Reopen where and how you left it",
  "settings.winMax": "Always open maximized",
  "settings.d.winMax": "Start maximized every time",
  "settings.saveDir": "Default save folder",
  "settings.d.saveDir": "Where new notes are saved by default",
  "settings.saveDirNone": "Last used folder",
  "settings.chooseFolder": "Browse",
  "settings.clearFolder": "Use default",

  "filter.text": "Text documents",
  "filter.all": "All files",

  "drop.hint": "Drop files to open",

  "palette.title": "Command palette",
  "palette.placeholder": "Type a command…",
  "palette.empty": "No matching command",
  "palette.group.file": "File",
  "palette.group.edit": "Edit",
  "palette.group.view": "View",
  "palette.group.app": "App",
  "palette.hint": "↑↓ select · Enter run · Esc close",

  "empty.title": "Start writing",
  "empty.desc": "Type, or open a file. You can also drag one in.",
  "empty.open": "Open file",
  "empty.new": "New note",
  "empty.recent": "Recent",

  "zen.hint": "Focus mode · Esc to exit",

  "app.name": "Fluent Note",

  "settings.autoColor": "Automatic",
  "settings.d.autoColor": "Use the system accent color",

  "effect.frosted": "Frosted Glass",
  "effect.liquid": "Liquid Glass",
  "effect.d.mica": "Soft tint from your wallpaper.",
  "effect.d.micaAlt": "Mica with a stronger title bar contrast.",
  "effect.d.acrylic": "Blurred, translucent window.",
  "effect.d.frosted": "Pale, hazy glass with a white frost.",
  "effect.d.liquid": "Clear glass with glossy, bright edges.",

  "settings.about": "About",


  "tabs.resize": "Resize sidebar",

  "color.cyan": "Cyan",
};

const vi: Dict = {
  "menu.file": "Tệp",
  "menu.edit": "Chỉnh sửa",
  "menu.view": "Xem",

  "file.new": "Thẻ mới",
  "file.open": "Mở…",
  "file.save": "Lưu",
  "file.saveAs": "Lưu thành…",
  "file.reload": "Tải lại từ ổ đĩa",
  "file.recent": "Tệp gần đây",
  "file.recentEmpty": "Chưa có tệp gần đây",
  "file.clearRecent": "Xoá danh sách gần đây",
  "file.print": "In…",
  "file.closeTab": "Đóng thẻ",
  "file.exit": "Thoát",

  "edit.undo": "Hoàn tác",
  "edit.redo": "Làm lại",
  "edit.cut": "Cắt",
  "edit.copy": "Sao chép",
  "edit.paste": "Dán",
  "edit.delete": "Xoá",
  "edit.find": "Tìm kiếm…",
  "edit.findNext": "Tìm tiếp",
  "edit.findPrev": "Tìm trước đó",
  "edit.replace": "Thay thế…",
  "edit.goto": "Đi tới dòng…",
  "edit.selectAll": "Chọn tất cả",
  "edit.timeDate": "Chèn giờ/ngày",
  "edit.duplicateLine": "Nhân đôi dòng",
  "edit.deleteLine": "Xoá dòng",
  "edit.upper": "Chuyển thành CHỮ HOA",
  "edit.lower": "Chuyển thành chữ thường",

  "view.zoomIn": "Phóng to",
  "view.zoomOut": "Thu nhỏ",
  "view.zoomReset": "Đặt lại thu phóng",
  "view.wrap": "Tự động xuống dòng",
  "view.lineNumbers": "Số dòng",
  "view.statusBar": "Thanh trạng thái",
  "view.fullscreen": "Toàn màn hình",
  "view.verticalTabs": "Thẻ dọc",
  "view.zen": "Chế độ tập trung",
  "view.exitZen": "Thoát chế độ tập trung",
  "view.nextTab": "Thẻ tiếp theo",
  "view.prevTab": "Thẻ trước đó",

  "toolbar.theme": "Đổi giao diện",
  "toolbar.settings": "Cài đặt",
  "toolbar.about": "Giới thiệu",
  "toolbar.palette": "Bảng lệnh",

  "tab.new": "Thẻ mới",
  "tab.close": "Đóng thẻ",

  "untitled": "Không tên",

  "settings.title": "Cài đặt",
  "settings.subtitle": "Tuỳ chỉnh Fluent Note",
  "settings.appearance": "Giao diện",
  "settings.editor": "Trình soạn thảo",
  "settings.window": "Cửa sổ",
  "settings.theme": "Chế độ",
  "settings.d.theme": "Sáng, tối hoặc theo hệ thống",
  "settings.light": "Sáng",
  "settings.dark": "Tối",
  "settings.system": "Hệ thống",
  "settings.color": "Màu nhấn",
  "settings.d.color": "Nút, vùng chọn và điểm nhấn",
  "settings.custom": "Màu tuỳ chỉnh",
  "settings.language": "Ngôn ngữ",
  "settings.d.lang": "Ngôn ngữ ứng dụng",
  "settings.tabLayout": "Bố cục thẻ",
  "settings.d.tabLayout": "Vị trí hiển thị thẻ",
  "settings.tabsHorizontal": "Phía trên",
  "settings.tabsVertical": "Bên cạnh",
  "settings.font": "Phông chữ",
  "settings.d.font": "Giao diện và nội dung ghi chú",
  "settings.textSize": "Cỡ chữ",
  "settings.d.size": "Cỡ chữ và các điều khiển",

  "size.small": "Nhỏ",
  "size.medium": "Vừa",
  "size.large": "Lớn",

  "font.sans": "Không chân",
  "font.serif": "Có chân",
  "font.mono": "Đơn cách",
  "font.system": "Mặc định hệ thống",

  "color.violet": "Tím chàm",
  "color.purple": "Tím",
  "color.blue": "Xanh dương",
  "color.teal": "Xanh ngọc",
  "color.green": "Xanh lá",
  "color.amber": "Hổ phách",
  "color.orange": "Cam",
  "color.red": "Đỏ",
  "color.pink": "Hồng",
  "color.slate": "Xám xanh",

  "settings.wrap": "Tự động xuống dòng",
  "settings.d.wrap": "Xuống dòng thay vì cuộn ngang",
  "settings.lineNumbers": "Số dòng",
  "settings.d.lineNumbers": "Hiện số thứ tự ở mỗi dòng",
  "settings.effect": "Hiệu ứng cửa sổ",
  "settings.d.effect": "Chất liệu nền sau cửa sổ. Chỉ Windows 11.",

  "effect.mica": "Mica",
  "effect.acrylic": "Acrylic",
  "effect.micaAlt": "Mica Alt",

  "settings.titleBar": "Thanh tiêu đề",
  "settings.d.titleBar": "Menu trên thanh tiêu đề, hoặc thanh Windows chuẩn.",

  "titleBar.integrated": "Tích hợp",
  "titleBar.native": "Chuẩn",

  "settings.search": "Tìm trong cài đặt",
  "settings.noResults": "Không có cài đặt phù hợp",
  "settings.backup": "Sao lưu cài đặt",
  "settings.d.backup": "Lưu cài đặt ra tệp hoặc nạp lại.",
  "settings.export": "Xuất",
  "settings.import": "Nhập",

  "msg.exported": "Đã xuất cài đặt",
  "msg.imported": "Đã nhập cài đặt",
  "msg.importFail": "Tệp cài đặt không hợp lệ",

  "window.minimize": "Thu nhỏ",
  "window.maximize": "Phóng to",
  "window.restore": "Khôi phục",
  "window.close": "Đóng",

  "tab.closeOthers": "Đóng các thẻ khác",
  "tab.closeRight": "Đóng các thẻ bên phải",
  "tab.pin": "Ghim thẻ",
  "tab.unpin": "Bỏ ghim thẻ",
  "tab.copyPath": "Sao chép đường dẫn",
  "tab.reveal": "Hiện trong File Explorer",

  "msg.pathCopied": "Đã sao chép đường dẫn",

  "settings.statusBar": "Thanh trạng thái",
  "settings.d.status": "Dòng, cột, bảng mã và thu phóng",
  "settings.spellcheck": "Kiểm tra chính tả",
  "settings.d.spell": "Gạch chân từ sai chính tả",
  "settings.restore": "Mở lại tệp khi khởi động",
  "settings.d.restore": "Mở lại thẻ và nội dung chưa lưu",
  "settings.autosave": "Tự động lưu",
  "settings.d.autosave": "Lưu tệp đã có tên khi bạn ngừng gõ",

  "session.missing": "{n} tệp từ lần trước không còn tồn tại",

  "settings.reset": "Khôi phục mặc định",
  "settings.done": "Xong",
  "settings.resetTab": "Sao lưu & đặt lại",
  "settings.d.reset": "Đưa mọi cài đặt về mặc định. Tệp không bị ảnh hưởng.",

  "reset.title": "Khôi phục cài đặt?",
  "reset.msg": "Mọi cài đặt sẽ về mặc định. Tệp của bạn được giữ nguyên.",
  "reset.confirm": "Khôi phục",

  "common.close": "Đóng",
  "common.cancel": "Huỷ",
  "common.save": "Lưu",
  "common.dontSave": "Không lưu",
  "common.scrollTop": "Lên đầu trang",
  "common.ok": "OK",

  "about.desc": "Ứng dụng ghi chú nhanh, gọn theo phong cách Fluent Design.",
  "about.version": "Phiên bản",
  "about.author": "Tác giả",
  "about.ai": "AI hỗ trợ",

  "find.placeholder": "Tìm",

  "replace.placeholder": "Thay bằng",

  "find.case": "Phân biệt hoa thường",
  "find.word": "Cả từ",
  "find.regex": "Biểu thức chính quy",
  "find.prev": "Kết quả trước",
  "find.next": "Kết quả tiếp theo",
  "find.close": "Đóng",
  "find.replace": "Thay thế",
  "find.replaceAll": "Thay tất cả",
  "find.toggleReplace": "Bật/tắt thay thế",
  "find.count": "{c}/{n}",
  "find.none": "Không có kết quả",
  "find.invalid": "Mẫu không hợp lệ",
  "find.replaced": "Đã thay {n} mục",

  "goto.title": "Đi tới dòng",
  "goto.label": "Số dòng",
  "goto.hint": "Tệp có {n} dòng",
  "goto.go": "Đi",

  "status.ln": "Dòng",
  "status.col": "Cột",
  "status.chars": "{n} ký tự",
  "status.words": "{n} từ",
  "status.selected": "đã chọn {n}",
  "status.crlf": "CRLF",
  "status.lf": "LF",
  "status.toggleEol": "Kiểu xuống dòng (nhấn để đổi)",
  "status.zoom": "Đặt lại thu phóng",
  "status.encoding": "Bảng mã",

  "enc.title": "Bảng mã",
  "enc.hint": "Mở lại hoặc lưu bằng bảng mã khác",

  "unsaved.title": "Thay đổi chưa được lưu",
  "unsaved.msg": "Bạn có muốn lưu các thay đổi vào “{name}” không?",

  "overwrite.title": "Tệp đã thay đổi trên ổ đĩa",
  "overwrite.msg": "“{name}” đã bị chương trình khác thay đổi. Lưu sẽ ghi đè các thay đổi đó.",
  "overwrite.confirm": "Ghi đè",
  "overwrite.reload": "Tải lại",

  "msg.reloaded": "Đã tải lại “{name}”",
  "msg.external": "“{name}” đã đổi trên ổ đĩa.",
  "msg.draftFail": "Không giữ được nội dung chưa lưu cho lần sau. Hãy lưu tệp.",

  "err.open": "Không mở được tệp",
  "err.save": "Không lưu được tệp",
  "err.paste": "Không dán được. Hãy nhấn Ctrl+V.",

  "settings.windowOnStart": "Khi mở ứng dụng",
  "settings.d.windowStart": "Chọn cách cửa sổ mở ra",
  "settings.winRemember": "Ghi nhớ kích thước và vị trí",
  "settings.d.winRemember": "Mở lại đúng như lần trước",
  "settings.winMax": "Luôn mở phóng to",
  "settings.d.winMax": "Mở ở kích thước tối đa mỗi lần",
  "settings.saveDir": "Thư mục lưu mặc định",
  "settings.d.saveDir": "Nơi lưu ghi chú mới theo mặc định",
  "settings.saveDirNone": "Thư mục dùng gần nhất",
  "settings.chooseFolder": "Chọn",
  "settings.clearFolder": "Dùng mặc định",

  "filter.text": "Tài liệu văn bản",
  "filter.all": "Mọi tệp",

  "drop.hint": "Thả tệp để mở",

  "palette.title": "Bảng lệnh",
  "palette.placeholder": "Gõ một lệnh…",
  "palette.empty": "Không có lệnh phù hợp",
  "palette.group.file": "Tệp",
  "palette.group.edit": "Chỉnh sửa",
  "palette.group.view": "Xem",
  "palette.group.app": "Ứng dụng",
  "palette.hint": "↑↓ chọn · Enter chạy · Esc đóng",

  "empty.title": "Bắt đầu viết",
  "empty.desc": "Cứ gõ, hoặc mở một tệp. Có thể kéo thả tệp vào.",
  "empty.open": "Mở tệp",
  "empty.new": "Ghi chú mới",
  "empty.recent": "Gần đây",

  "zen.hint": "Chế độ tập trung · Esc để thoát",

  "app.name": "Fluent Note",

  "settings.autoColor": "Tự động",
  "settings.d.autoColor": "Dùng màu nhấn của hệ thống",

  "effect.frosted": "Frosted Glass",
  "effect.liquid": "Liquid Glass",
  "effect.d.mica": "Sắc màu nhẹ từ hình nền.",
  "effect.d.micaAlt": "Mica với thanh tiêu đề tương phản hơn.",
  "effect.d.acrylic": "Cửa sổ mờ, trong suốt.",
  "effect.d.frosted": "Kính mờ, nhạt như phủ sương trắng.",
  "effect.d.liquid": "Kính trong, viền sáng bóng.",

  "settings.about": "Giới thiệu",


  "tabs.resize": "Đổi độ rộng thanh bên",

  "color.cyan": "Xanh lơ",
};

export const dictionaries = { en, vi } as const;

export type Vars = Record<string, string | number>;

/** The language actually used: "system" follows the device language. */
export const resolveLang = (l: Lang): "en" | "vi" => (l === "system" ? ((navigator.language || "en").toLowerCase().startsWith("vi") ? "vi" : "en") : l);

function translate(pref: Lang, key: string, vars?: Vars): string {
  const lang = resolveLang(pref);
  let s = dictionaries[lang][key] ?? en[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}

/** Non-reactive translate (toasts, dialogs created from actions). */
export const t = (key: string, vars?: Vars) => translate(useSettings.getState().lang, key, vars);

/** Reactive translate for components: re-renders when the language changes. */
export function useT() {
  const lang = useSettings((s) => s.lang);
  return useCallback((key: string, vars?: Vars) => translate(lang, key, vars), [lang]);
}
