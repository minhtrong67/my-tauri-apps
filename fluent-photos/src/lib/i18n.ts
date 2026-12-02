const en = {
  app: "Fluent Photos",
  // navigation
  "nav.gallery": "Gallery", "nav.favorites": "Favorites", "nav.albums": "Albums", "nav.viewer": "Viewer", "nav.settings": "Settings", "nav.duplicates": "Duplicates",
  // generic
  cancel: "Cancel", close: "Close", save: "Save", delete: "Delete", reset: "Reset", back: "Back", create: "Create", rename: "Rename",
  move: "Move", remove: "Remove", done: "Done", undo: "Undo", redo: "Redo", more: "More", search: "Search", open: "Open", 
  "photos.n": "{n} photos", "photo.1": "1 photo", "selected.n": "{n} selected",
  // gallery
  "gal.title": "Pictures", "gal.search": "Search by name...", "gal.empty.title": "No pictures yet", "gal.empty.desc": "Open a folder or drop pictures here.",
  "gal.openFolder": "Open folder", "gal.openFiles": "Open pictures", "gal.library": "Pictures library", "gal.sort": "Sort", "gal.size": "Thumbnail size", "gal.group": "Group by date",
  "gal.refresh": "Refresh", "gal.selectMode": "Select", "gal.selectAll": "Select all", "gal.clearSel": "Clear selection", "gal.folder": "Folder", "gal.allFolders": "All folders",
  "gal.noResults": "No matches", "gal.drop": "Drop to open", "gal.scanning": "Scanning...", "gal.format": "Format", "gal.allFormats": "All formats",
  "sort.date-desc": "Newest first", "sort.date-asc": "Oldest first", "sort.name-asc": "Name A to Z", "sort.name-desc": "Name Z to A", "sort.size-desc": "Largest first", "sort.size-asc": "Smallest first",
  "date.today": "Today", "date.yesterday": "Yesterday", "date.week": "This week", "date.month": "This month",
  // favourites / albums
  "fav.empty": "No favorites yet", "fav.empty.desc": "Click the heart on a picture to add it.", "fav.add": "Add to favorites", "fav.remove": "Remove from favorites",
  "alb.new": "New album", "alb.name": "Album name", "alb.empty": "No albums yet", "alb.empty.desc": "Group pictures from any folder.", "alb.addTo": "Add to album",
  "alb.rename": "Rename album", "alb.delete": "Delete album", "alb.deleteQ": "Delete \"{name}\"? Pictures stay on disk.", "alb.added": "Added to \"{name}\"", "alb.emptyAlbum": "This album is empty",
  "alb.removeFrom": "Remove from album", 
  // actions
  "act.open": "Open", "act.edit": "Edit", "act.reveal": "Show in folder", "act.copyImage": "Copy image", "act.copyPath": "Copy path", "act.print": "Print", "act.wallpaper": "Set as wallpaper",
  "act.rotateLeft": "Rotate left", "act.rotateRight": "Rotate right", "act.info": "Details", "act.slideshow": "Slideshow", "act.fullscreen": "Full screen", "act.exitFullscreen": "Exit full screen",
  "act.zoomIn": "Zoom in", "act.zoomOut": "Zoom out", "act.fit": "Fit to window", "act.actual": "Actual size", "act.prev": "Previous", "act.next": "Next", "act.batchRename": "Batch rename",
  "act.copyTo": "Copy to folder...", "act.moveTo": "Move to folder...", "act.menu": "Menu",
  // toasts
  "toast.copied": "Image copied", "toast.pathCopied": "Path copied", "toast.deleted": "Moved to Recycle Bin", "toast.deleted.n": "{n} pictures moved to Recycle Bin", 
  "toast.saved": "Saved", "toast.savedAs": "Saved as {name}", "toast.wallpaper": "Wallpaper updated", "toast.error": "Something went wrong. {msg}", "toast.copyFail": "Couldn't copy the image",
  "toast.renameFail": "Couldn't rename. The name may be in use.", "toast.transferred": "{n} pictures {verb}", "toast.noImages": "No pictures found",
  "toast.unsupported": "This format can't be changed", 
  
  // delete dialog
  "del.title": "Delete picture?", "del.desc": "\"{name}\" will go to the Recycle Bin.", "del.title.n": "Delete {n} pictures?", "del.desc.n": "You can restore them from the Recycle Bin.", "del.confirm": "Move to Recycle Bin",
  "info.title": "Details", "info.name": "Name", "info.folder": "Folder", "info.size": "File size", "info.dimensions": "Dimensions", "info.modified": "Modified", "info.taken": "Date taken", "info.camera": "Camera", "info.lens": "Lens",
  "info.iso": "ISO", "info.aperture": "Aperture", "info.shutter": "Shutter", "info.focal": "Focal length", "info.histogram": "Histogram", "info.noExif": "No camera data", "info.software": "Software", "info.openMap": "Open in maps",
  // viewer
  "view.slideshow.settings": "Slideshow settings", "view.interval": "Seconds per picture", "view.transition": "Transition", "view.shuffle": "Shuffle", "view.loop": "Loop", "view.start": "Start slideshow",
  "view.stop": "Stop slideshow", "tr.fade": "Fade", "tr.slide": "Slide", "tr.zoom": "Zoom", "view.of": "{a} of {b}", "view.loadFail": "Could not load this picture", "view.filmstrip": "Filmstrip",
  
  // editor
  "ed.crop": "Crop", "ed.adjust": "Adjust", "ed.filters": "Filters", "ed.draw": "Draw", "ed.text": "Text", "ed.stickers": "Stickers", "ed.blur": "Blur", "ed.resize": "Export",
  "ed.aspect.free": "Free", "ed.aspect.orig": "Original", "ed.rotate": "Rotate", "ed.flip.h": "Flip horizontal", "ed.flip.v": "Flip vertical", "ed.straighten": "Straighten",
  "adj.brightness": "Brightness", "adj.contrast": "Contrast", "adj.saturation": "Saturation", "adj.warmth": "Warmth", "adj.tint": "Tint", "adj.highlights": "Highlights", "adj.shadows": "Shadows",
  "adj.sharpness": "Sharpness", "adj.vignette": "Vignette", "adj.hue": "Hue", "adj.blur": "Blur", "adj.auto": "Auto enhance", "adj.reset": "Reset adjustments", "adj.presets": "Presets", "adj.savePreset": "Save as preset", "adj.presetName": "Preset name", "adj.noPresets": "No presets saved yet",
  "flt.none": "Original", "flt.vivid": "Vivid", "flt.warm": "Warm", "flt.cool": "Cool", "flt.mono": "Mono", "flt.noir": "Noir", "flt.sepia": "Sepia", "flt.fade": "Fade", "flt.dramatic": "Dramatic", "flt.sunset": "Sunset", "flt.dream": "Dream", "flt.film": "Film", "flt.intensity": "Intensity",
  "draw.pen": "Pen", "draw.highlighter": "Highlighter", "draw.line": "Line", "draw.arrow": "Arrow", "draw.rect": "Rectangle", "draw.oval": "Oval", "draw.eraser": "Eraser", "draw.color": "Color", "draw.width": "Width", "draw.pixelate": "Pixelate", "draw.blurArea": "Blur area", "draw.fill": "Filled",
  "text.add": "Add text", "text.placeholder": "Type something...", "text.size": "Size", "text.bold": "Bold", "text.italic": "Italic", "text.bg": "Background", "text.edit": "Edit text", "text.default": "Your text",
  "st.emoji": "Emoji", "st.tapToAdd": "Click to add", "st.watermark": "Watermark", 
  "exp.format": "Format", "exp.quality": "Quality", "exp.size": "Size", "exp.width": "Width", "exp.height": "Height", "exp.lock": "Keep ratio", "exp.keepExif": "Keep camera data (JPEG)", "exp.overwrite": "Save over original", "exp.saveCopy": "Save a copy",
  "exp.percent": "Scale", "exp.final": "Final size", "exp.overwriteTitle": "Overwrite the original?", "exp.overwriteDesc": "\"{name}\" will be replaced. This can't be undone.", "exp.overwriteConfirm": "Overwrite", "exp.pngNote": "PNG is lossless", "exp.copyClipboard": "Copy to clipboard",
  "ed.history": "History", "ed.original": "Original", "ed.compare": "Hold to compare", "ed.discardTitle": "Discard your edits?", "ed.discardDesc": "Unsaved changes will be lost.", "ed.discard": "Discard", 
  "ed.noSelection": "Select an item to edit it", "ed.deleteItem": "Delete item", "ed.loading": "Opening editor...", "ed.size": "Size", 
  "ed.resetAll": "Reset all", "ed.edited": "Edited", "ed.tool": "Tool",
  // settings
  "set.material": "Window effect", "set.material.d": "Backdrop behind the window", "set.mat.mica": "Mica", "set.mat.mica.d": "Soft, follows your wallpaper", "set.mat.micaAlt": "Mica Alt", "set.mat.micaAlt.d": "Mica with a deeper tint",
  "set.mat.acrylic": "Acrylic", "set.mat.acrylic.d": "Translucent blur", "set.mat.acrylicAlt": "Acrylic Alt", "set.mat.acrylicAlt.d": "Thicker, calmer acrylic", "set.mat.frosted": "Frosted glass", "set.mat.frosted.d": "Milky glass with fine grain", "set.mat.liquid": "Liquid glass", "set.mat.liquid.d": "Clear, rounded, glossy glass", "set.mat.none": "Solid", "set.mat.none.d": "No transparency",
  "set.material.unsupported": "Not supported on this version of Windows. Solid colors are used.", "set.material.perf": "Uses system Acrylic. May slow down resizing on some PCs.", "nav.toggle": "Toggle navigation", "nav.resize": "Resize sidebar",
  "set.libPath": "Library folder", "set.libPath.default": "Pictures (default). Sub folders included.", "set.libPath.choose": "Browse", "set.libPath.reset": "Default",
  "set.title": "Settings", "set.search": "Search settings", "set.appearance": "Appearance", "set.theme": "Theme", "set.theme.system": "System", "set.theme.light": "Light", "set.theme.dark": "Dark",
  "set.color": "Accent color", "set.color.auto": "Automatic", "set.color.auto.d": "Use your Windows accent color", "set.color.custom": "Custom color", "set.lang.system": "System", "set.fontSize": "Text size", "set.size.sm": "Small", "set.size.md": "Medium", "set.size.lg": "Large", "set.language": "Language", 
  "set.window": "Window", "set.window.startup": "On startup", "set.window.remember": "Remember size", "set.window.remember.d": "Reopen as you left it", "set.window.max": "Always maximized", "set.window.max.d": "Fill the screen",
  "set.library": "Library", "set.autoLoad": "Scan on startup", "set.autoLoad.d": "Load the library when the app opens", 
  "set.viewer": "Viewer", "set.saveQuality": "JPEG quality", "set.confirmDelete": "Confirm before deleting", "set.keepExif": "Keep camera data (EXIF)", "set.animations": "Reduce motion", "set.animations.d": "Fewer animations",
  "set.about": "About", "set.shortcuts": "Keyboard shortcuts", "set.noMatch": "No settings match \"{q}\"", "set.resetAll": "Reset settings", 
  "about.version": "Version {v}", "about.author": "Author", "about.ai": "AI assistant", "about.license": "License", "about.tagline": "View, organize and edit your pictures.",
  // shortcuts
  "key.nav": "Previous / next picture", "key.zoom": "Zoom in / out", "key.fit": "Fit / actual size", "key.fullscreen": "Full screen", "key.info": "Show details", "key.fav": "Toggle favorite", "key.delete": "Delete", "key.edit": "Edit",
  "key.slideshow": "Start or stop slideshow", "key.esc": "Back / close", "key.search": "Search", "key.open": "Open folder", "key.refresh": "Refresh", "key.settings": "Settings", "key.select": "Select all", "key.undo": "Undo / redo", "key.save": "Save", "key.rotate": "Rotate", "key.copy": "Copy image",
  // dialogs
  "br.title": "Batch rename", "br.pattern": "Name pattern", "br.hint": "{n} = number, {name} = original name", "br.start": "Start at", "br.digits": "Digits", "br.preview": "Preview", "br.apply": "Rename {n} pictures", 
  "dup.title": "Duplicate pictures", "dup.scan": "Scanning...", "dup.none": "No duplicates found", "dup.none.d": "Every picture is unique.", "dup.group": "Group {n}", "dup.keepFirst": "Keep first in each group",
  "dup.trash": "Move extras to the Recycle Bin", "dup.found": "{n} groups of identical pictures", "dup.recover": "You could free {size}", "dup.confirm": "Move {n} duplicates to the Recycle Bin?", "dup.moved": "Moved {n} duplicates to the Recycle Bin",
  "rename.title": "Rename picture", "rename.label": "New name", "xfer.copy": "copied", "xfer.move": "moved", 
  
  "err.title": "Oops", "err.retry": "Try again", "err.generic": "The app hit a problem.", "ui.scrollTop": "Back to top",
};
export type Key = keyof typeof en;

const vi: Record<Key, string> = {
  app: "Fluent Photos",
  "nav.gallery": "Thư viện", "nav.favorites": "Yêu thích", "nav.albums": "Album", "nav.viewer": "Xem ảnh", "nav.settings": "Cài đặt", "nav.duplicates": "Ảnh trùng",
  cancel: "Hủy", close: "Đóng", save: "Lưu", delete: "Xóa", reset: "Đặt lại", back: "Quay lại", create: "Tạo", rename: "Đổi tên",
  move: "Di chuyển", remove: "Gỡ", done: "Xong", undo: "Hoàn tác", redo: "Làm lại", more: "Thêm", search: "Tìm kiếm", open: "Mở", 
  "photos.n": "{n} ảnh", "photo.1": "1 ảnh", "selected.n": "Đã chọn {n}",
  "gal.title": "Hình ảnh", "gal.search": "Tìm theo tên...", "gal.empty.title": "Chưa có ảnh nào", "gal.empty.desc": "Mở thư mục hoặc kéo thả ảnh vào đây.",
  "gal.openFolder": "Mở thư mục", "gal.openFiles": "Mở ảnh", "gal.library": "Thư viện Pictures", "gal.sort": "Sắp xếp", "gal.size": "Kích thước ảnh nhỏ", "gal.group": "Nhóm theo ngày",
  "gal.refresh": "Làm mới", "gal.selectMode": "Chọn", "gal.selectAll": "Chọn tất cả", "gal.clearSel": "Bỏ chọn", "gal.folder": "Thư mục", "gal.allFolders": "Tất cả thư mục",
  "gal.noResults": "Không có kết quả", "gal.drop": "Thả để mở", "gal.scanning": "Đang quét...", "gal.format": "Định dạng", "gal.allFormats": "Tất cả định dạng",
  "sort.date-desc": "Mới nhất trước", "sort.date-asc": "Cũ nhất trước", "sort.name-asc": "Tên A đến Z", "sort.name-desc": "Tên Z đến A", "sort.size-desc": "Lớn nhất trước", "sort.size-asc": "Nhỏ nhất trước",
  "date.today": "Hôm nay", "date.yesterday": "Hôm qua", "date.week": "Tuần này", "date.month": "Tháng này",
  "fav.empty": "Chưa có ảnh yêu thích", "fav.empty.desc": "Nhấn trái tim trên ảnh để thêm vào đây.", "fav.add": "Thêm vào yêu thích", "fav.remove": "Bỏ khỏi yêu thích",
  "alb.new": "Album mới", "alb.name": "Tên album", "alb.empty": "Chưa có album nào", "alb.empty.desc": "Gom ảnh từ nhiều thư mục.", "alb.addTo": "Thêm vào album",
  "alb.rename": "Đổi tên album", "alb.delete": "Xóa album", "alb.deleteQ": "Xóa album \"{name}\"? Ảnh vẫn còn trên máy.", "alb.added": "Đã thêm vào \"{name}\"", "alb.emptyAlbum": "Album này đang trống",
  "alb.removeFrom": "Gỡ khỏi album", 
  "act.open": "Mở", "act.edit": "Chỉnh sửa", "act.reveal": "Hiện trong thư mục", "act.copyImage": "Sao chép ảnh", "act.copyPath": "Sao chép đường dẫn", "act.print": "In", "act.wallpaper": "Đặt làm hình nền",
  "act.rotateLeft": "Xoay trái", "act.rotateRight": "Xoay phải", "act.info": "Chi tiết", "act.slideshow": "Trình chiếu", "act.fullscreen": "Toàn màn hình", "act.exitFullscreen": "Thoát toàn màn hình",
  "act.zoomIn": "Phóng to", "act.zoomOut": "Thu nhỏ", "act.fit": "Vừa cửa sổ", "act.actual": "Kích thước thật", "act.prev": "Trước", "act.next": "Sau", "act.batchRename": "Đổi tên hàng loạt",
  "act.copyTo": "Sao chép tới thư mục...", "act.moveTo": "Di chuyển tới thư mục...", "act.menu": "Menu",
  "toast.copied": "Đã sao chép ảnh", "toast.pathCopied": "Đã sao chép đường dẫn", "toast.deleted": "Đã chuyển vào Thùng rác", "toast.deleted.n": "Đã chuyển {n} ảnh vào Thùng rác", 
  "toast.saved": "Đã lưu", "toast.savedAs": "Đã lưu thành {name}", "toast.wallpaper": "Đã đổi hình nền", "toast.error": "Đã xảy ra lỗi. {msg}", "toast.copyFail": "Không sao chép được ảnh",
  "toast.renameFail": "Không đổi được tên. Tên có thể đã tồn tại.", "toast.transferred": "Đã {verb} {n} ảnh", "toast.noImages": "Không tìm thấy ảnh",
  "toast.unsupported": "Không thể đổi định dạng này", 
  
  "del.title": "Xóa ảnh?", "del.desc": "\"{name}\" sẽ được chuyển vào Thùng rác.", "del.title.n": "Xóa {n} ảnh?", "del.desc.n": "Bạn có thể khôi phục từ Thùng rác.", "del.confirm": "Chuyển vào Thùng rác",
  "info.title": "Chi tiết", "info.name": "Tên", "info.folder": "Thư mục", "info.size": "Dung lượng", "info.dimensions": "Kích thước", "info.modified": "Chỉnh sửa lúc", "info.taken": "Ngày chụp", "info.camera": "Máy ảnh", "info.lens": "Ống kính",
  "info.iso": "ISO", "info.aperture": "Khẩu độ", "info.shutter": "Tốc độ chụp", "info.focal": "Tiêu cự", "info.histogram": "Biểu đồ histogram", "info.noExif": "Không có dữ liệu máy ảnh", "info.software": "Phần mềm", "info.openMap": "Mở bản đồ",
  "view.slideshow.settings": "Cài đặt trình chiếu", "view.interval": "Số giây mỗi ảnh", "view.transition": "Hiệu ứng chuyển", "view.shuffle": "Ngẫu nhiên", "view.loop": "Lặp lại", "view.start": "Bắt đầu trình chiếu",
  "view.stop": "Dừng trình chiếu", "tr.fade": "Mờ dần", "tr.slide": "Trượt", "tr.zoom": "Thu phóng", "view.of": "{a} / {b}", "view.loadFail": "Không thể tải ảnh này", "view.filmstrip": "Dải ảnh",
  
  "ed.crop": "Cắt", "ed.adjust": "Điều chỉnh", "ed.filters": "Bộ lọc", "ed.draw": "Vẽ", "ed.text": "Chữ", "ed.stickers": "Nhãn dán", "ed.blur": "Làm mờ", "ed.resize": "Xuất ảnh",
  "ed.aspect.free": "Tự do", "ed.aspect.orig": "Gốc", "ed.rotate": "Xoay", "ed.flip.h": "Lật ngang", "ed.flip.v": "Lật dọc", "ed.straighten": "Chỉnh thẳng",
  "adj.brightness": "Độ sáng", "adj.contrast": "Tương phản", "adj.saturation": "Độ bão hòa", "adj.warmth": "Độ ấm", "adj.tint": "Sắc thái", "adj.highlights": "Vùng sáng", "adj.shadows": "Vùng tối",
  "adj.sharpness": "Độ nét", "adj.vignette": "Tối viền", "adj.hue": "Sắc độ", "adj.blur": "Làm mờ", "adj.auto": "Tự động cải thiện", "adj.reset": "Đặt lại điều chỉnh", "adj.presets": "Bộ chỉnh đã lưu", "adj.savePreset": "Lưu thành bộ chỉnh", "adj.presetName": "Tên bộ chỉnh", "adj.noPresets": "Chưa có bộ chỉnh nào",
  "flt.none": "Gốc", "flt.vivid": "Rực rỡ", "flt.warm": "Ấm", "flt.cool": "Lạnh", "flt.mono": "Đơn sắc", "flt.noir": "Noir", "flt.sepia": "Sepia", "flt.fade": "Phai màu", "flt.dramatic": "Kịch tính", "flt.sunset": "Hoàng hôn", "flt.dream": "Mơ màng", "flt.film": "Phim", "flt.intensity": "Cường độ",
  "draw.pen": "Bút", "draw.highlighter": "Bút dạ", "draw.line": "Đường thẳng", "draw.arrow": "Mũi tên", "draw.rect": "Hình chữ nhật", "draw.oval": "Hình ô-van", "draw.eraser": "Tẩy", "draw.color": "Màu", "draw.width": "Độ dày", "draw.pixelate": "Làm vỡ hạt", "draw.blurArea": "Làm mờ vùng", "draw.fill": "Tô đầy",
  "text.add": "Thêm chữ", "text.placeholder": "Nhập nội dung...", "text.size": "Cỡ chữ", "text.bold": "Đậm", "text.italic": "Nghiêng", "text.bg": "Nền chữ", "text.edit": "Sửa chữ", "text.default": "Nội dung của bạn",
  "st.emoji": "Biểu tượng cảm xúc", "st.tapToAdd": "Nhấn để thêm", "st.watermark": "Hình mờ", 
  "exp.format": "Định dạng", "exp.quality": "Chất lượng", "exp.size": "Kích thước", "exp.width": "Rộng", "exp.height": "Cao", "exp.lock": "Giữ tỉ lệ", "exp.keepExif": "Giữ dữ liệu máy ảnh (JPEG)", "exp.overwrite": "Lưu đè ảnh gốc", "exp.saveCopy": "Lưu bản sao",
  "exp.percent": "Tỉ lệ", "exp.final": "Kích thước cuối", "exp.overwriteTitle": "Lưu đè ảnh gốc?", "exp.overwriteDesc": "\"{name}\" sẽ bị thay thế. Không thể hoàn tác.", "exp.overwriteConfirm": "Lưu đè", "exp.pngNote": "PNG không mất chất lượng", "exp.copyClipboard": "Sao chép vào clipboard",
  "ed.history": "Lịch sử", "ed.original": "Ảnh gốc", "ed.compare": "Giữ để so sánh", "ed.discardTitle": "Bỏ các chỉnh sửa?", "ed.discardDesc": "Thay đổi chưa lưu sẽ bị mất.", "ed.discard": "Bỏ thay đổi", 
  "ed.noSelection": "Chọn một mục để chỉnh sửa", "ed.deleteItem": "Xóa đối tượng", "ed.loading": "Đang mở trình chỉnh sửa...", "ed.size": "Kích thước", 
  "ed.resetAll": "Đặt lại tất cả", "ed.edited": "Đã chỉnh", "ed.tool": "Công cụ",
  "set.material": "Hiệu ứng cửa sổ", "set.material.d": "Nền phía sau cửa sổ", "set.mat.mica": "Mica", "set.mat.mica.d": "Mềm, theo hình nền", "set.mat.micaAlt": "Mica Alt", "set.mat.micaAlt.d": "Mica, sắc đậm hơn",
  "set.mat.acrylic": "Acrylic", "set.mat.acrylic.d": "Trong suốt, làm mờ", "set.mat.acrylicAlt": "Acrylic Alt", "set.mat.acrylicAlt.d": "Acrylic dày, dịu hơn", "set.mat.frosted": "Frosted glass", "set.mat.frosted.d": "Kính mờ sữa, có hạt", "set.mat.liquid": "Liquid glass", "set.mat.liquid.d": "Kính trong, bo tròn, bóng", "set.mat.none": "Màu đặc", "set.mat.none.d": "Không trong suốt",
  "set.material.unsupported": "Phiên bản Windows này không hỗ trợ. Đang dùng màu đặc.", "set.material.perf": "Dùng Acrylic hệ thống. Có thể làm kéo giãn cửa sổ chậm trên một số máy.", "nav.toggle": "Thu gọn / mở rộng điều hướng", "nav.resize": "Đổi độ rộng thanh bên",
  "set.libPath": "Thư mục thư viện", "set.libPath.default": "Pictures (mặc định), gồm thư mục con.", "set.libPath.choose": "Chọn", "set.libPath.reset": "Mặc định",
  "set.title": "Cài đặt", "set.search": "Tìm trong cài đặt", "set.appearance": "Giao diện", "set.theme": "Chế độ", "set.theme.system": "Theo hệ thống", "set.theme.light": "Sáng", "set.theme.dark": "Tối",
  "set.color": "Màu nhấn", "set.color.auto": "Tự động", "set.color.auto.d": "Theo màu nhấn của Windows", "set.color.custom": "Màu tùy chỉnh", "set.lang.system": "Hệ thống", "set.fontSize": "Cỡ chữ", "set.size.sm": "Nhỏ", "set.size.md": "Vừa", "set.size.lg": "Lớn", "set.language": "Ngôn ngữ", 
  "set.window": "Cửa sổ", "set.window.startup": "Khi khởi động", "set.window.remember": "Ghi nhớ kích thước", "set.window.remember.d": "Mở lại như lần trước", "set.window.max": "Luôn phóng to", "set.window.max.d": "Lấp đầy màn hình",
  "set.library": "Thư viện", "set.autoLoad": "Quét khi khởi động", "set.autoLoad.d": "Tải thư viện khi mở ứng dụng", 
  "set.viewer": "Trình xem", "set.saveQuality": "Chất lượng JPEG", "set.confirmDelete": "Xác nhận trước khi xóa", "set.keepExif": "Giữ dữ liệu máy ảnh (EXIF)", "set.animations": "Giảm chuyển động", "set.animations.d": "Bớt hiệu ứng chuyển động",
  "set.about": "Giới thiệu", "set.shortcuts": "Phím tắt", "set.noMatch": "Không có cài đặt nào khớp \"{q}\"", "set.resetAll": "Đặt lại cài đặt", 
  "about.version": "Phiên bản {v}", "about.author": "Tác giả", "about.ai": "Trợ lý AI", "about.license": "Giấy phép", "about.tagline": "Xem, sắp xếp và chỉnh sửa ảnh của bạn.",
  "key.nav": "Ảnh trước / sau", "key.zoom": "Phóng to / thu nhỏ", "key.fit": "Vừa khung / kích thước thật", "key.fullscreen": "Toàn màn hình", "key.info": "Hiện chi tiết", "key.fav": "Bật / tắt yêu thích", "key.delete": "Xóa", "key.edit": "Chỉnh sửa",
  "key.slideshow": "Bắt đầu hoặc dừng trình chiếu", "key.esc": "Quay lại / đóng", "key.search": "Tìm kiếm", "key.open": "Mở thư mục", "key.refresh": "Làm mới", "key.settings": "Cài đặt", "key.select": "Chọn tất cả", "key.undo": "Hoàn tác / làm lại", "key.save": "Lưu", "key.rotate": "Xoay", "key.copy": "Sao chép ảnh",
  "br.title": "Đổi tên hàng loạt", "br.pattern": "Mẫu tên", "br.hint": "{n} = số thứ tự, {name} = tên gốc", "br.start": "Bắt đầu từ", "br.digits": "Số chữ số", "br.preview": "Xem trước", "br.apply": "Đổi tên {n} ảnh", 
  "dup.title": "Ảnh trùng lặp", "dup.scan": "Đang quét...", "dup.none": "Không có ảnh trùng", "dup.none.d": "Mọi ảnh đều khác nhau.", "dup.group": "Nhóm {n}", "dup.keepFirst": "Giữ ảnh đầu mỗi nhóm",
  "dup.trash": "Chuyển ảnh thừa vào Thùng rác", "dup.found": "{n} nhóm ảnh giống hệt nhau", "dup.recover": "Có thể giải phóng {size}", "dup.confirm": "Chuyển {n} ảnh trùng vào Thùng rác?", "dup.moved": "Đã chuyển {n} ảnh trùng vào Thùng rác",
  "rename.title": "Đổi tên ảnh", "rename.label": "Tên mới", "xfer.copy": "sao chép", "xfer.move": "di chuyển", 
  
  "err.title": "Rất tiếc", "err.retry": "Thử lại", "err.generic": "Ứng dụng gặp sự cố.", "ui.scrollTop": "Lên đầu trang",
};

export const dict = { en, vi };
/** "system" follows the language of the device: Vietnamese for vi-*, English for everything else. */
export function resolveLang(lang: "system" | "en" | "vi"): "en" | "vi" {
  if (lang !== "system") return lang;
  return typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en";
}

export function translate(lang: "system" | "en" | "vi", key: Key, vars?: Record<string, string | number>) {
  lang = resolveLang(lang);
  let s = dict[lang][key] ?? dict.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
