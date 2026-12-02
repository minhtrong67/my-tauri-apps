import { useSettings, getSettings } from './settings';

const EN = {
  // toolbar
  open: 'Open', new: 'New file', save: 'Save', save_as: 'Save as…', recent: 'Recent files', more: 'More', find: 'Find', outline: 'Outline',
  outline_show: 'Show outline', outline_hide: 'Hide outline', settings: 'Settings', commands: 'Command palette',
  m_edit: 'Edit', m_split: 'Split', m_preview: 'Preview', close: 'Close', w_min: 'Minimize', w_max: 'Maximize', w_restore: 'Restore', w_close: 'Close',
  // formatting
  c_undo: 'Undo', c_redo: 'Redo', c_bold: 'Bold', c_italic: 'Italic', c_strike: 'Strikethrough', c_heading: 'Heading', c_quote: 'Quote', c_code: 'Inline code',
  c_codeblock: 'Code block', c_link: 'Link', c_image: 'Image', c_ul: 'Bulleted list', c_ol: 'Numbered list', c_task: 'Task list', c_table: 'Table', c_hr: 'Horizontal rule',
  c_insert: 'Insert', h_para: 'Paragraph', h_n: 'Heading', c_toc: 'Table of contents', c_badge: 'Badge',
  // find
  find_ph: 'Find', replace_ph: 'Replace with', f_case: 'Match case', f_regex: 'Regular expression', f_prev: 'Previous', f_next: 'Next',
  replace_one: 'Replace', replace_all: 'Replace all', no_match: 'No results', bad_regex: 'Invalid pattern', find_replace: 'Find and replace',
  // empty
  empty_t: 'Write and preview Markdown', empty_h: 'Create a file, open one, or drop a .md file here.',
  sample: 'Sample', templates: 'From template', drop: 'Drop to open', drop_bad: 'Only Markdown and text files can be opened',
  // status
  ln: 'Ln', col: 'Col', selected: 'selected', words: 'words', chars: 'chars', min: 'min read', unsaved: 'Unsaved', saved_s: 'Saved', new_file: 'New file',
  eol: 'Line endings', zoom_in: 'Zoom in', zoom_out: 'Zoom out', zoom_reset: 'Reset zoom', untitled: 'Untitled', no_toc: 'No headings',
  scroll_top: 'Back to top',
  // messages
  save_fail: 'Could not save the file', read_fail: 'Could not open the file', reloaded: 'Reloaded: the file changed on disk', ext_changed: 'File changed on disk',
  reload: 'Reload', copied: 'Path copied', copy: 'Copy', lossy: '{n} is not valid UTF-8. Some characters were replaced.', exported: 'Exported', show: 'Show',
  img_need_save: 'Save the file first to paste images', img_fail: 'Could not save the image', paste_fail: 'Press Ctrl+V to paste',
  focus_hint: 'Press Esc to leave focus mode',
  // dialogs
  save_q_title: 'Save changes?', save_q: 'Save changes to {n}?', cancel: 'Cancel', dont_save: "Don't save", close_tab: 'Close tab',
  next_tab: 'Next tab', prev_tab: 'Previous tab', insert: 'Insert', create: 'Create',
  reset_q_title: 'Reset all settings?', reset_q: 'Settings return to their defaults. Your files are not affected.',
  // menu
  export_html: 'Export as HTML', print: 'Print / PDF', copy_path: 'Copy path', reveal: 'Show in folder', shortcuts: 'Keyboard shortcuts', no_recent: 'No recent files', clear_recent: 'Clear list',
  focus_mode: 'Focus mode', save_all: 'Save all', close_others: 'Close other tabs', close_all: 'Close all tabs', close_right: 'Close tabs to the right',
  cut: 'Cut', paste: 'Paste', select_all: 'Select all',
  // templates and badges
  tpl_title: 'New from template', tpl_blank: 'Blank', tpl_blank_d: 'An empty page.', tpl_readme: 'README', tpl_readme_d: 'Title, features, install.',
  tpl_api: 'API reference', tpl_api_d: 'Endpoints and examples.', tpl_changelog: 'Changelog', tpl_changelog_d: 'Keep a Changelog.', tpl_notes: 'Meeting notes', tpl_notes_d: 'Agenda and action items.',
  badge_title: 'Insert badge', badge_label: 'Label', badge_message: 'Message', badge_color: 'Color', badge_presets: 'Presets', badge_preview: 'Preview', badge_offline: 'Badges load from shields.io and need internet to show.',
  // palette
  pal_ph: 'Type a command', pal_none: 'No matching command',
  // settings: pages
  s_appearance: 'Appearance', s_general: 'General', s_editor: 'Editor', s_about: 'About',
  // settings: appearance
  s_theme: 'Theme', s_theme_d: 'Light, dark, or follow the system.', theme_system: 'System', theme_light: 'Light', theme_dark: 'Dark',
  s_accent: 'Accent color', accent_auto_d: 'Follows your system color.', accent_pick_d: 'Used for buttons, links and selection.', auto: 'Auto', s_custom: 'Custom color (hex)', pick_color: 'Pick a color',
  s_effect: 'Window effect', fx_mica: 'Mica', fx_alt: 'Mica Alt', fx_acrylic: 'Acrylic', fx_frosted: 'Frosted Glass', fx_liquid: 'Liquid Glass',
  fx_mica_d: 'Soft, calm and tinted by your wallpaper.', fx_alt_d: 'Deeper tint with a raised content layer.', fx_acrylic_d: 'See-through with a blurred, grainy backdrop.',
  fx_frosted_d: 'Milky haze with soft floating panels.', fx_liquid_d: 'Clear, glossy glass with bright edges.',
  fx_fallback: 'Not available here. Showing {m} instead.', fx_browser: 'Window effects apply in the desktop app.', fx_solid: 'solid color',
  s_text: 'Text', s_size: 'Text size', size_sm: 'Small', size_md: 'Medium', size_lg: 'Large', opt_zoom: 'Zoom',
  // settings: general
  s_language: 'Language', s_language_d: 'Interface language.', lang_system: 'System',
  s_launch: 'Window on launch', win_remember: 'Remember size', win_max: 'Maximized',
  s_files: 'Files', save_dir: 'Default folder', save_dir_d: 'Where Open and Save start.', browse: 'Browse', clear: 'Clear', save_dir_none: 'System default',
  opt_auto: 'Autosave', opt_auto_d: 'Save shortly after you stop typing.', opt_restore: 'Restore session', opt_restore_d: 'Reopen tabs and drafts on launch.',
  reset: 'Reset settings',
  // settings: editor
  opt_wrap: 'Word wrap', opt_wrap_d: 'Wrap long lines.', opt_nums: 'Line numbers', opt_nums_d: 'Show numbers beside the text.',
  opt_sync: 'Sync scrolling', opt_sync_d: 'Keep editor and preview aligned.', opt_spell: 'Spell check', opt_spell_d: 'Underline misspelled words.',
  // settings: about
  version: 'Version', about_tag: 'A Fluent Design Markdown editor.', about_dev: 'Developer', about_ai: 'AI assistant', about_ai_d: 'by Anthropic', about_license: 'License', about_built: 'Built with', about_src: 'Source code', open_link: 'Open', copyright: '© 2026 minhtrong67',
  // alerts
  alert_note: 'Note', alert_tip: 'Tip', alert_important: 'Important', alert_warning: 'Warning', alert_caution: 'Caution',
  // misc
  on: 'On', off: 'Off', splitter: 'Drag to resize, double-click to reset', encoding: 'UTF-8', app_name: 'Fluent MD',
  command_bar: 'Command bar', view_mode: 'View', no_recent_hint: 'Files you open appear here.',
};
export type Key = keyof typeof EN;

const VI: Record<Key, string> = {
  open: 'Mở', new: 'Tệp mới', save: 'Lưu', save_as: 'Lưu thành…', recent: 'Tệp gần đây', more: 'Thêm', find: 'Tìm kiếm', outline: 'Mục lục',
  outline_show: 'Hiện mục lục', outline_hide: 'Ẩn mục lục', settings: 'Cài đặt', commands: 'Bảng lệnh',
  m_edit: 'Soạn', m_split: 'Chia đôi', m_preview: 'Xem', close: 'Đóng', w_min: 'Thu nhỏ', w_max: 'Phóng to', w_restore: 'Khôi phục', w_close: 'Đóng',
  c_undo: 'Hoàn tác', c_redo: 'Làm lại', c_bold: 'In đậm', c_italic: 'In nghiêng', c_strike: 'Gạch ngang', c_heading: 'Tiêu đề', c_quote: 'Trích dẫn', c_code: 'Mã dòng',
  c_codeblock: 'Khối mã', c_link: 'Liên kết', c_image: 'Hình ảnh', c_ul: 'Danh sách chấm', c_ol: 'Danh sách số', c_task: 'Danh sách việc', c_table: 'Bảng', c_hr: 'Đường kẻ ngang',
  c_insert: 'Chèn', h_para: 'Đoạn văn', h_n: 'Tiêu đề', c_toc: 'Mục lục tài liệu', c_badge: 'Huy hiệu',
  find_ph: 'Tìm', replace_ph: 'Thay bằng', f_case: 'Phân biệt hoa thường', f_regex: 'Biểu thức chính quy', f_prev: 'Trước', f_next: 'Sau',
  replace_one: 'Thay', replace_all: 'Thay tất cả', no_match: 'Không có kết quả', bad_regex: 'Mẫu không hợp lệ', find_replace: 'Tìm và thay thế',
  empty_t: 'Viết và xem trước Markdown', empty_h: 'Tạo tệp, mở tệp có sẵn hoặc kéo thả tệp .md vào đây.',
  sample: 'Tài liệu mẫu', templates: 'Từ mẫu', drop: 'Thả để mở', drop_bad: 'Chỉ mở được tệp Markdown và văn bản',
  ln: 'Dòng', col: 'Cột', selected: 'đã chọn', words: 'từ', chars: 'ký tự', min: 'phút đọc', unsaved: 'Chưa lưu', saved_s: 'Đã lưu', new_file: 'Tệp mới',
  eol: 'Kiểu xuống dòng', zoom_in: 'Phóng to', zoom_out: 'Thu nhỏ', zoom_reset: 'Đặt lại thu phóng', untitled: 'Chưa đặt tên', no_toc: 'Không có tiêu đề',
  scroll_top: 'Lên đầu trang',
  save_fail: 'Không lưu được tệp', read_fail: 'Không mở được tệp', reloaded: 'Đã tải lại: tệp vừa thay đổi', ext_changed: 'Tệp đã thay đổi trên đĩa',
  reload: 'Tải lại', copied: 'Đã chép đường dẫn', copy: 'Chép', lossy: '{n} không phải UTF-8 hợp lệ. Một số ký tự đã bị thay thế.', exported: 'Đã xuất', show: 'Hiện',
  img_need_save: 'Hãy lưu tệp trước khi dán ảnh', img_fail: 'Không lưu được ảnh', paste_fail: 'Nhấn Ctrl+V để dán',
  focus_hint: 'Nhấn Esc để thoát chế độ tập trung',
  save_q_title: 'Lưu thay đổi?', save_q: 'Lưu thay đổi cho {n}?', cancel: 'Hủy', dont_save: 'Không lưu', close_tab: 'Đóng thẻ',
  next_tab: 'Thẻ kế tiếp', prev_tab: 'Thẻ trước', insert: 'Chèn', create: 'Tạo',
  reset_q_title: 'Đặt lại mọi cài đặt?', reset_q: 'Cài đặt trở về mặc định. Tệp của bạn không bị ảnh hưởng.',
  export_html: 'Xuất ra HTML', print: 'In / PDF', copy_path: 'Chép đường dẫn', reveal: 'Mở thư mục chứa tệp', shortcuts: 'Phím tắt', no_recent: 'Chưa có tệp gần đây', clear_recent: 'Xóa danh sách',
  focus_mode: 'Chế độ tập trung', save_all: 'Lưu tất cả', close_others: 'Đóng các thẻ khác', close_all: 'Đóng tất cả thẻ', close_right: 'Đóng các thẻ bên phải',
  cut: 'Cắt', paste: 'Dán', select_all: 'Chọn tất cả',
  tpl_title: 'Tạo từ mẫu', tpl_blank: 'Trống', tpl_blank_d: 'Một trang trắng.', tpl_readme: 'README', tpl_readme_d: 'Tiêu đề, tính năng, cài đặt.',
  tpl_api: 'Tài liệu API', tpl_api_d: 'Endpoint và ví dụ.', tpl_changelog: 'Nhật ký thay đổi', tpl_changelog_d: 'Theo Keep a Changelog.', tpl_notes: 'Biên bản họp', tpl_notes_d: 'Nội dung họp và việc cần làm.',
  badge_title: 'Chèn huy hiệu', badge_label: 'Nhãn', badge_message: 'Nội dung', badge_color: 'Màu', badge_presets: 'Mẫu có sẵn', badge_preview: 'Xem trước', badge_offline: 'Huy hiệu tải từ shields.io, cần internet để hiển thị.',
  pal_ph: 'Nhập tên lệnh', pal_none: 'Không có lệnh phù hợp',
  s_appearance: 'Giao diện', s_general: 'Chung', s_editor: 'Soạn thảo', s_about: 'Giới thiệu',
  s_theme: 'Chế độ màu', s_theme_d: 'Sáng, tối hoặc theo hệ thống.', theme_system: 'Hệ thống', theme_light: 'Sáng', theme_dark: 'Tối',
  s_accent: 'Màu nhấn', accent_auto_d: 'Theo màu của hệ thống.', accent_pick_d: 'Dùng cho nút, liên kết và vùng chọn.', auto: 'Tự động', s_custom: 'Màu tùy chỉnh (hex)', pick_color: 'Chọn màu',
  s_effect: 'Hiệu ứng cửa sổ', fx_mica: 'Mica', fx_alt: 'Mica Alt', fx_acrylic: 'Acrylic', fx_frosted: 'Kính mờ', fx_liquid: 'Kính lỏng',
  fx_mica_d: 'Dịu nhẹ, ngả màu theo hình nền.', fx_alt_d: 'Đậm hơn, lớp nội dung nổi lên.', fx_acrylic_d: 'Trong suốt, nền nhòe và có hạt.',
  fx_frosted_d: 'Mờ đục như sương, các khung nổi mềm mại.', fx_liquid_d: 'Kính trong, bóng, viền sáng.',
  fx_fallback: 'Chưa hỗ trợ ở đây. Đang dùng {m}.', fx_browser: 'Hiệu ứng cửa sổ chỉ áp dụng trong ứng dụng desktop.', fx_solid: 'màu nền đặc',
  s_text: 'Chữ', s_size: 'Cỡ chữ', size_sm: 'Nhỏ', size_md: 'Vừa', size_lg: 'Lớn', opt_zoom: 'Thu phóng',
  s_language: 'Ngôn ngữ', s_language_d: 'Ngôn ngữ giao diện.', lang_system: 'Hệ thống',
  s_launch: 'Cửa sổ khi mở', win_remember: 'Nhớ kích thước', win_max: 'Phóng to tối đa',
  s_files: 'Tệp', save_dir: 'Thư mục mặc định', save_dir_d: 'Nơi bắt đầu khi mở và lưu tệp.', browse: 'Chọn', clear: 'Xóa', save_dir_none: 'Mặc định hệ thống',
  opt_auto: 'Tự động lưu', opt_auto_d: 'Lưu sau khi bạn ngừng gõ.', opt_restore: 'Khôi phục phiên', opt_restore_d: 'Mở lại thẻ và bản nháp khi khởi động.',
  reset: 'Đặt lại cài đặt',
  opt_wrap: 'Tự xuống dòng', opt_wrap_d: 'Ngắt các dòng dài.', opt_nums: 'Số dòng', opt_nums_d: 'Hiện số cạnh văn bản.',
  opt_sync: 'Cuộn đồng bộ', opt_sync_d: 'Giữ vùng soạn và bản xem cùng vị trí.', opt_spell: 'Kiểm tra chính tả', opt_spell_d: 'Gạch chân từ sai.',
  version: 'Phiên bản', about_tag: 'Trình soạn thảo Markdown phong cách Fluent.', about_dev: 'Nhà phát triển', about_ai: 'Trợ lý AI', about_ai_d: 'bởi Anthropic', about_license: 'Giấy phép', about_built: 'Xây dựng bằng', about_src: 'Mã nguồn', open_link: 'Mở', copyright: '© 2026 minhtrong67',
  alert_note: 'Ghi chú', alert_tip: 'Mẹo', alert_important: 'Quan trọng', alert_warning: 'Cảnh báo', alert_caution: 'Lưu ý',
  on: 'Bật', off: 'Tắt', splitter: 'Kéo để đổi kích thước, bấm đúp để đặt lại', encoding: 'UTF-8', app_name: 'Fluent MD',
  command_bar: 'Thanh lệnh', view_mode: 'Chế độ xem', no_recent_hint: 'Các tệp bạn mở sẽ hiện ở đây.',
};
const DICT = { en: EN, vi: VI };
export type Lang = 'en' | 'vi';

export function detect(): Lang {
  const list = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const l of list) { if (/^vi\b/i.test(l)) return 'vi'; if (/^en\b/i.test(l)) return 'en'; }
  return 'en';
}
export const resolveLang = (pref: string): Lang => (pref === 'en' || pref === 'vi' ? pref : detect());
export const getLang = () => resolveLang(getSettings().lang);

function fmt(s: string, vars?: Record<string, string | number>) {
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll(`{${a}}`, String(b));
  return s;
}
/** Non-reactive translation, for use outside React components. */
export function t(k: Key, vars?: Record<string, string | number>) { return fmt(DICT[getLang()][k] ?? EN[k] ?? k, vars); }
/** Reactive translation for components: re-renders when the language changes. */
export function useT() {
  const pref = useSettings((s) => s.lang);
  const lang = resolveLang(pref);
  return (k: Key, vars?: Record<string, string | number>) => fmt(DICT[lang][k] ?? EN[k] ?? k, vars);
}
export const PALETTE_VI: Record<string, string> = {
  red: 'Đỏ', orange: 'Cam', gold: 'Vàng', green: 'Xanh lá', teal: 'Xanh ngọc', cyan: 'Xanh lơ',
  blue: 'Xanh dương', indigo: 'Chàm', purple: 'Tím', magenta: 'Tím hồng', rose: 'Hồng', steel: 'Xám thép',
};
export const PALETTE_EN: Record<string, string> = {
  red: 'Red', orange: 'Orange', gold: 'Gold', green: 'Green', teal: 'Teal', cyan: 'Cyan',
  blue: 'Blue', indigo: 'Indigo', purple: 'Purple', magenta: 'Magenta', rose: 'Rose', steel: 'Steel',
};
