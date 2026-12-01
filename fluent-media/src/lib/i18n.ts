import type { Lang } from './types';

const en = {
  // general
  ok: 'OK', cancel: 'Cancel', close: 'Close', done: 'Done', back: 'Back', reset: 'Reset', clear: 'Clear',
  customize: 'Customize', off: 'Off', remove: 'Remove', more: 'More', play: 'Play', minimize: 'Minimize', maximize: 'Maximize',
  errorTitle: 'Something went wrong', errorText: 'The app hit an unexpected error. Your library and settings are safe.',
  reload: 'Reload', copyDetails: 'Copy details',
  collapseSidebar: 'Collapse sidebar', expandSidebar: 'Expand sidebar',

  // home
  homeTagline: 'A fast, beautiful video player.', dropHint: 'Drop videos or folders anywhere to play',
  dropTitle: 'Drop to play', dropSub: 'Videos, folders and subtitles',
  openFiles: 'Open video', openFolder: 'Open folder',
  continueWatching: 'Continue watching', recent: 'Recent', removeFromHistory: 'Remove from history',
  clearHistory: 'Clear history', clearHistoryDesc: 'Remove recent videos and saved positions',
  clearHistoryText: 'Recent videos and saved positions will be removed. Your video files are not deleted.',
  justNow: 'Just now', noVideosFound: 'No videos found',

  // library
  home: 'Home', library: 'Library', refresh: 'Refresh', refreshLibrary: 'Rescan library', scanning: 'Scanning…',
  searchLibrary: 'Search videos', sortDate: 'Date modified', sortName: 'Name', sortSize: 'Size', noResults: 'No matching videos',
  libraryEmpty: 'Your library is empty', libraryEmptyDesc: 'Fluent Media scans your Videos folder automatically. Add more folders to grow your library.',
  addFolder: 'Add folder', libAdded: '{n} added', libUpdated: '{n} updated', libRemoved: '{n} removed', libUpToDate: 'Library is up to date',
  folderAlreadyAdded: 'Folder already added',
  viewList: 'List view', viewGrid: 'Grid view', nVideos: '{n} videos',

  // player
  playPause: 'Play / Pause', pause: 'Pause', previous: 'Previous', next: 'Next', mute: 'Mute', volume: 'Volume', speed: 'Speed',
  shuffle: 'Shuffle', repeat: 'Repeat', subtitles: 'Subtitles', queue: 'Playlist', miniPlayer: 'Mini player', exitMini: 'Exit mini player',
  screenshot: 'Screenshot', videoAdjust: 'Picture', audioFx: 'Audio', alwaysOnTop: 'Always on top', fileInfo: 'Video info', shortcuts: 'Keyboard shortcuts',
  bookmarks: 'Bookmarks', bookmarkAdd: 'Add bookmark', bookmarkAdded: 'Bookmark added', bookmarkRemoved: 'Bookmark removed', bookmarkNone: 'No bookmarks', bookmarkClear: 'Clear bookmarks',
  loopSetA: 'Loop: set start (A)', loopSetB: 'Loop: set end (B)', loopClear: 'Loop: clear', loopCleared: 'Loop cleared',
  resumedAt: 'Resumed at {time}', startOver: 'Start over',
  screenshotSaved: 'Screenshot saved', screenshotFailed: 'Couldn’t take a screenshot', showInFolder: 'Show in folder',
  clearQueue: 'Clear', showPlaylist: 'Show playlist', hidePlaylist: 'Hide playlist', repOff: 'Off', repAll: 'All', repOne: 'One',
  skip: 'Skip', skipBack: 'Back {n}', skipForward: 'Forward {n}', nSeconds: '{n} s', goStart: 'Go to start',
  audio: 'Audio', video: 'Picture', boostN: 'Boost {n}%', resetAdjust: 'Reset picture',
  copyFrame: 'Copy frame', frameCopied: 'Frame copied', copyFailed: 'Couldn’t copy', file: 'File', copyPath: 'Copy path', pathCopied: 'Path copied',
  closeVideo: 'Close video', playNext: 'Play next', removeFromQueue: 'Remove', searchQueue: 'Search playlist', noMatches: 'No matches',
  cannotPlay: 'Can’t play this video', errDecode: 'The file may be damaged or use an unsupported codec.',
  errFormat: 'This format or codec isn’t supported. Try another app.', errNetwork: 'Can’t read the file. Check that it still exists.', errUnknown: 'Playback failed.',
  openDefaultApp: 'Open with default app', skipNext: 'Next video',
  subDelayDec: 'Subtitle delay −0.1 s', subDelayInc: 'Subtitle delay +0.1 s', subSettings: 'Subtitle style',

  // subtitles
  noSubs: 'No subtitles found', subsOff: 'Subtitles off', loadSubtitle: 'Load subtitle file',
  subEmpty: 'Subtitle file is empty', subFailed: 'Couldn’t read the subtitle file',
  subDelay: 'Delay', subSize: 'Size', subPosition: 'Position', subColor: 'Color', subBackground: 'Background',
  bgNone: 'None', bgShadow: 'Shadow', bgBox: 'Box', subOpacity: 'Box opacity', subPreview: 'Subtitle preview — Xin chào!',

  // picture / audio / sleep / info
  aspectFit: 'Fit', fitContain: 'Fit', fitCover: 'Fill', fitFill: 'Stretch', brightness: 'Brightness', contrast: 'Contrast',
  saturation: 'Saturation', hue: 'Hue', zoom: 'Zoom', rotateLeft: 'Rotate left', rotateRight: 'Rotate right', flipH: 'Flip horizontal', flipV: 'Flip vertical',
  volumeBoost: 'Volume boost', nightMode: 'Night mode', nightModeDesc: 'Evens out loud and quiet sounds',
  fxUnavailable: 'Audio effects aren’t available here.',
  sleepTimer: 'Sleep timer', nMinutes: '{n} min', afterThisVideo: 'After this video', turnOff: 'Turn off',
  sleepEndOfVideo: 'Stops after this video', sleepRemaining: 'Stops in {time}', sleepDone: 'Stopped by sleep timer',
  name: 'Name', path: 'Path', fileSize: 'Size', duration: 'Duration', resolution: 'Resolution', frameRate: 'Frame rate', modified: 'Modified',

  // settings
  settings: 'Settings', appearance: 'Appearance', playback: 'Playback', window: 'Window', data: 'Data', about: 'About',
  appearanceDesc: 'Language, theme, effect and color', playbackDesc: 'Resume, playlist and controls', libraryDesc: 'Folders scanned for videos',
  subtitlesDesc: 'Loading and style', windowDesc: 'Startup behavior', dataDesc: 'History and saved positions', aboutDesc: 'Version and credits',
  language: 'Language', langSystem: 'System', theme: 'Theme', themeSystem: 'System', themeLight: 'Light', themeDark: 'Dark',
  backdrop: 'Window effect', backdropDesc: 'The material behind the window',
  backdropMica: 'Mica', backdropMicaDesc: 'Soft, tinted by your wallpaper',
  backdropAcrylic: 'Acrylic', backdropAcrylicDesc: 'Frosted glass that blurs the desktop',
  backdropMicaAlt: 'Mica Alt', backdropMicaAltDesc: 'Deeper tone, stronger contrast',
  backdropFallback: '{name} isn’t supported on this PC, so the closest effect is used.',
  backdropNone: 'Window effects aren’t supported on this PC. Solid colors are used.',
  themeColor: 'Accent color', themeColorDesc: 'Buttons, selection and highlights', accentAuto: 'Match system', accentAutoDesc: 'Use your Windows accent color',
  customColor: 'Custom', hexColor: 'Hex', systemColor: 'System color',
  resumePlayback: 'Resume playback', resumePlaybackDesc: 'Continue where you left off',
  autoQueue: 'Queue folder videos', autoQueueDesc: 'Add the other videos in the folder to the playlist',
  seekStep: 'Arrow key skip', hideControls: 'Hide controls after',
  autoSubs: 'Auto-load subtitles', autoSubsDesc: 'Use matching .srt, .vtt, .ass files next to the video',
  subStyleTitle: 'Subtitle style', subStyleDesc: 'Size, color and position',
  autoScanVideos: 'Scan Videos folder', autoScanVideosDesc: 'Keep the library up to date on startup',
  libraryFolders: 'Extra folders', libraryFoldersDesc: 'Scanned together with your Videos folder', noFolders: 'No extra folders', removeFolder: 'Remove folder', scanNow: 'Scan now',
  screenshotFolder: 'Screenshot folder', screenshotFolderDesc: 'Where screenshots are saved', chooseFolder: 'Change', defaultFolder: 'Default',
  startMode: 'On startup', startModeRemember: 'Remember size', startModeRememberDesc: 'Same size and position as last time',
  startModeMaximized: 'Maximized', startModeMaximizedDesc: 'Always opens maximized',
  version: 'Version', aboutTagline: 'A Fluent Design video player for Windows', author: 'Author', withAi: 'Supported by',
  aboutLicense: 'Free and open source · MIT License',

  // shortcuts
  scPlay: 'Play / Pause', scSeek: 'Skip back / forward', scSeekBig: 'Skip 10 seconds', scVolume: 'Volume up / down', scMute: 'Mute',
  scSpeed: 'Slower / faster', scFrame: 'Previous / next frame', scNextPrev: 'Next / previous video',
  scSubs: 'Switch / toggle subtitles', scSubDelay: 'Subtitle delay − / +', scLoop: 'A-B loop (A, B, clear)', scShot: 'Screenshot',
  scQueue: 'Playlist', scRotate: 'Rotate 90°', scMini: 'Mini player', scPercent: 'Jump to 0–90 %', scOpen: 'Open file (Shift: folder)', scInfo: 'Video info', scExit: 'Exit mini player',
};

export type Key = keyof typeof en;

const vi: Record<Key, string> = {
  ok: 'OK', cancel: 'Hủy', close: 'Đóng', done: 'Xong', back: 'Quay lại', reset: 'Đặt lại', clear: 'Xóa',
  customize: 'Tùy chỉnh', off: 'Tắt', remove: 'Xóa', more: 'Thêm', play: 'Phát', minimize: 'Thu nhỏ', maximize: 'Phóng to',
  errorTitle: 'Đã xảy ra lỗi', errorText: 'Ứng dụng gặp lỗi bất ngờ. Thư viện và cài đặt của bạn vẫn an toàn.',
  reload: 'Tải lại', copyDetails: 'Sao chép chi tiết',
  collapseSidebar: 'Thu gọn thanh bên', expandSidebar: 'Mở rộng thanh bên',

  homeTagline: 'Trình phát video nhanh và đẹp.', dropHint: 'Kéo thả video hoặc thư mục vào đây để phát',
  dropTitle: 'Thả để phát', dropSub: 'Video, thư mục và phụ đề',
  openFiles: 'Mở video', openFolder: 'Mở thư mục',
  continueWatching: 'Xem tiếp', recent: 'Gần đây', removeFromHistory: 'Xóa khỏi lịch sử',
  clearHistory: 'Xóa lịch sử', clearHistoryDesc: 'Xóa video gần đây và vị trí đã lưu',
  clearHistoryText: 'Video gần đây và vị trí đã lưu sẽ bị xóa. Tệp video của bạn không bị xóa.',
  justNow: 'Vừa xong', noVideosFound: 'Không tìm thấy video',

  home: 'Trang chủ', library: 'Thư viện', refresh: 'Làm mới', refreshLibrary: 'Quét lại thư viện', scanning: 'Đang quét…',
  searchLibrary: 'Tìm video', sortDate: 'Ngày sửa', sortName: 'Tên', sortSize: 'Dung lượng', noResults: 'Không có video phù hợp',
  libraryEmpty: 'Thư viện trống', libraryEmptyDesc: 'Fluent Media tự quét thư mục Videos. Thêm thư mục khác để mở rộng thư viện.',
  addFolder: 'Thêm thư mục', libAdded: 'Thêm {n}', libUpdated: 'Cập nhật {n}', libRemoved: 'Xóa {n}', libUpToDate: 'Thư viện đã cập nhật',
  folderAlreadyAdded: 'Thư mục đã có trong thư viện',
  viewList: 'Dạng danh sách', viewGrid: 'Dạng lưới', nVideos: '{n} video',

  playPause: 'Phát / Tạm dừng', pause: 'Tạm dừng', previous: 'Trước', next: 'Tiếp', mute: 'Tắt tiếng', volume: 'Âm lượng', speed: 'Tốc độ',
  shuffle: 'Ngẫu nhiên', repeat: 'Lặp lại', subtitles: 'Phụ đề', queue: 'Danh sách phát', miniPlayer: 'Trình phát mini', exitMini: 'Thoát trình phát mini',
  screenshot: 'Chụp ảnh', videoAdjust: 'Hình ảnh', audioFx: 'Âm thanh', alwaysOnTop: 'Luôn ở trên cùng', fileInfo: 'Thông tin video', shortcuts: 'Phím tắt',
  bookmarks: 'Dấu trang', bookmarkAdd: 'Thêm dấu trang', bookmarkAdded: 'Đã thêm dấu trang', bookmarkRemoved: 'Đã xóa dấu trang', bookmarkNone: 'Chưa có dấu trang', bookmarkClear: 'Xóa dấu trang',
  loopSetA: 'Lặp: đặt điểm đầu (A)', loopSetB: 'Lặp: đặt điểm cuối (B)', loopClear: 'Lặp: xóa', loopCleared: 'Đã xóa lặp',
  resumedAt: 'Tiếp tục từ {time}', startOver: 'Xem từ đầu',
  screenshotSaved: 'Đã lưu ảnh', screenshotFailed: 'Không chụp được ảnh', showInFolder: 'Hiện trong thư mục',
  clearQueue: 'Xóa', showPlaylist: 'Hiện danh sách phát', hidePlaylist: 'Ẩn danh sách phát', repOff: 'Tắt', repAll: 'Tất cả', repOne: 'Một video',
  skip: 'Tua', skipBack: 'Lùi {n}', skipForward: 'Tới {n}', nSeconds: '{n} giây', goStart: 'Về đầu video',
  audio: 'Âm thanh', video: 'Hình ảnh', boostN: 'Khuếch đại {n}%', resetAdjust: 'Đặt lại hình ảnh',
  copyFrame: 'Sao chép khung hình', frameCopied: 'Đã sao chép khung hình', copyFailed: 'Không sao chép được', file: 'Tệp', copyPath: 'Sao chép đường dẫn', pathCopied: 'Đã sao chép đường dẫn',
  closeVideo: 'Đóng video', playNext: 'Phát tiếp theo', removeFromQueue: 'Xóa', searchQueue: 'Tìm trong danh sách', noMatches: 'Không có kết quả',
  cannotPlay: 'Không phát được video này', errDecode: 'Tệp có thể bị hỏng hoặc dùng codec không được hỗ trợ.',
  errFormat: 'Định dạng hoặc codec này chưa được hỗ trợ. Hãy thử ứng dụng khác.', errNetwork: 'Không đọc được tệp. Hãy kiểm tra tệp còn tồn tại.', errUnknown: 'Phát video thất bại.',
  openDefaultApp: 'Mở bằng ứng dụng mặc định', skipNext: 'Video tiếp theo',
  subDelayDec: 'Giảm trễ phụ đề 0,1 giây', subDelayInc: 'Tăng trễ phụ đề 0,1 giây', subSettings: 'Kiểu phụ đề',

  noSubs: 'Không tìm thấy phụ đề', subsOff: 'Đã tắt phụ đề', loadSubtitle: 'Tải tệp phụ đề',
  subEmpty: 'Tệp phụ đề trống', subFailed: 'Không đọc được tệp phụ đề',
  subDelay: 'Độ trễ', subSize: 'Cỡ chữ', subPosition: 'Vị trí', subColor: 'Màu chữ', subBackground: 'Nền',
  bgNone: 'Không', bgShadow: 'Đổ bóng', bgBox: 'Hộp', subOpacity: 'Độ đậm của hộp', subPreview: 'Xem trước phụ đề — Hello!',

  aspectFit: 'Hiển thị', fitContain: 'Vừa khung', fitCover: 'Lấp đầy', fitFill: 'Kéo giãn', brightness: 'Độ sáng', contrast: 'Tương phản',
  saturation: 'Bão hòa', hue: 'Sắc độ', zoom: 'Thu phóng', rotateLeft: 'Xoay trái', rotateRight: 'Xoay phải', flipH: 'Lật ngang', flipV: 'Lật dọc',
  volumeBoost: 'Khuếch đại âm lượng', nightMode: 'Chế độ ban đêm', nightModeDesc: 'Cân bằng âm thanh to và nhỏ',
  fxUnavailable: 'Hiệu ứng âm thanh không khả dụng.',
  sleepTimer: 'Hẹn giờ tắt', nMinutes: '{n} phút', afterThisVideo: 'Sau video này', turnOff: 'Tắt',
  sleepEndOfVideo: 'Dừng sau video này', sleepRemaining: 'Dừng sau {time}', sleepDone: 'Đã dừng theo hẹn giờ',
  name: 'Tên', path: 'Đường dẫn', fileSize: 'Dung lượng', duration: 'Thời lượng', resolution: 'Độ phân giải', frameRate: 'Tốc độ khung hình', modified: 'Sửa đổi',

  settings: 'Cài đặt', appearance: 'Giao diện', playback: 'Phát video', window: 'Cửa sổ', data: 'Dữ liệu', about: 'Giới thiệu',
  appearanceDesc: 'Ngôn ngữ, chủ đề, hiệu ứng và màu', playbackDesc: 'Xem tiếp, danh sách phát và điều khiển', libraryDesc: 'Thư mục được quét để tìm video',
  subtitlesDesc: 'Tải và kiểu hiển thị', windowDesc: 'Cách ứng dụng mở', dataDesc: 'Lịch sử và vị trí đã lưu', aboutDesc: 'Phiên bản và thông tin',
  language: 'Ngôn ngữ', langSystem: 'Hệ thống', theme: 'Chủ đề', themeSystem: 'Hệ thống', themeLight: 'Sáng', themeDark: 'Tối',
  backdrop: 'Hiệu ứng cửa sổ', backdropDesc: 'Chất liệu phía sau cửa sổ',
  backdropMica: 'Mica', backdropMicaDesc: 'Dịu nhẹ, ánh màu từ hình nền',
  backdropAcrylic: 'Acrylic', backdropAcrylicDesc: 'Kính mờ, làm nhòe nền desktop',
  backdropMicaAlt: 'Mica Alt', backdropMicaAltDesc: 'Tông đậm hơn, tương phản rõ hơn',
  backdropFallback: 'PC này không hỗ trợ {name}, đang dùng hiệu ứng gần nhất.',
  backdropNone: 'PC này không hỗ trợ hiệu ứng cửa sổ. Đang dùng màu đặc.',
  themeColor: 'Màu nhấn', themeColorDesc: 'Nút, vùng chọn và điểm nhấn', accentAuto: 'Theo hệ thống', accentAutoDesc: 'Dùng màu nhấn của Windows',
  customColor: 'Tùy chọn', hexColor: 'Hex', systemColor: 'Màu hệ thống',
  resumePlayback: 'Xem tiếp', resumePlaybackDesc: 'Tiếp tục từ chỗ đã xem dở',
  autoQueue: 'Thêm video cùng thư mục', autoQueueDesc: 'Đưa các video khác trong thư mục vào danh sách phát',
  seekStep: 'Bước tua phím mũi tên', hideControls: 'Ẩn điều khiển sau',
  autoSubs: 'Tự tải phụ đề', autoSubsDesc: 'Dùng tệp .srt, .vtt, .ass cùng tên cạnh video',
  subStyleTitle: 'Kiểu phụ đề', subStyleDesc: 'Cỡ chữ, màu và vị trí',
  autoScanVideos: 'Quét thư mục Videos', autoScanVideosDesc: 'Cập nhật thư viện mỗi khi mở app',
  libraryFolders: 'Thư mục bổ sung', libraryFoldersDesc: 'Được quét cùng thư mục Videos', noFolders: 'Chưa có thư mục bổ sung', removeFolder: 'Gỡ thư mục', scanNow: 'Quét ngay',
  screenshotFolder: 'Thư mục ảnh chụp', screenshotFolderDesc: 'Nơi lưu ảnh chụp màn hình video', chooseFolder: 'Đổi', defaultFolder: 'Mặc định',
  startMode: 'Khi mở app', startModeRemember: 'Ghi nhớ kích thước', startModeRememberDesc: 'Giữ kích thước và vị trí lần trước',
  startModeMaximized: 'Phóng to', startModeMaximizedDesc: 'Luôn mở ở chế độ phóng to',
  version: 'Phiên bản', aboutTagline: 'Trình phát video phong cách Fluent Design cho Windows', author: 'Tác giả', withAi: 'Hỗ trợ bởi',
  aboutLicense: 'Miễn phí và mã nguồn mở · Giấy phép MIT',

  scPlay: 'Phát / Tạm dừng', scSeek: 'Tua lùi / tới', scSeekBig: 'Tua 10 giây', scVolume: 'Tăng / giảm âm lượng', scMute: 'Tắt tiếng',
  scSpeed: 'Chậm hơn / nhanh hơn', scFrame: 'Khung hình trước / sau', scNextPrev: 'Video tiếp / trước',
  scSubs: 'Đổi / bật tắt phụ đề', scSubDelay: 'Độ trễ phụ đề − / +', scLoop: 'Lặp A-B (A, B, xóa)', scShot: 'Chụp ảnh',
  scQueue: 'Danh sách phát', scRotate: 'Xoay 90°', scMini: 'Trình phát mini', scPercent: 'Nhảy tới 0–90 %', scOpen: 'Mở tệp (Shift: thư mục)', scInfo: 'Thông tin video', scExit: 'Thoát trình phát mini',
};

const dicts = { en, vi };

export type ActiveLang = 'en' | 'vi';

export function resolveLang(l: Lang): ActiveLang {
  if (l === 'auto') return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  return l;
}

let active: ActiveLang = resolveLang('auto');
export const setActiveLang = (l: Lang) => {
  active = resolveLang(l);
};

/** Translate (outside React). `lang` overrides the active language. */
export function tr(key: Key, vars?: Record<string, string | number>, lang: ActiveLang = active): string {
  let s: string = dicts[lang][key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  return s;
}
