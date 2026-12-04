# Changelog

## 2.4.0
- **Settings redesigned**: shorter labels, balanced color grid (11 presets + custom), language as English / Tiếng Việt / System, text size kept as a simple three-way choice.
- **Match system color** (on by default): the accent follows your device accent color and updates when you return to the app.
- The interface now always uses the **system font**; bundled fonts were removed (about 660 KB smaller).
- **About** page rebuilt; shows the app version and the AI assistant (Claude Sonnet 5.5).
- **Window**: size, position and maximized state are saved on every exit (including File > Exit); fullscreen is no longer restored at launch.
- **Fewer toasts**: only errors, warnings and things you need to know. Messages are shorter and disappear sooner.
- **Loading**: startup screen, and a thin progress bar when opening or saving large files.
- **Performance**: theme changes use a GPU cross-fade instead of animating every element; removed backdrop blur and start-up animations; duplicate saves are ignored.
- New app, installer and uninstaller icons (Material 3 Expressive) with full Windows size set (16-256 px), simplified small sizes and a padded macOS icon.
- Fixed table rows being cut across pages after changing font or size; formatting a large selection no longer scrolls the page away.
- Hovering the page header / footer no longer shows a text label. App icon is now an M3 Expressive cookie shape.
- Removed the landing page, unused icons and the old npm lockfile. Use **pnpm**.

## 2.3.0
- **Several documents at once**: document tabs (New / Open add a tab, middle-click or Ctrl+W closes, Ctrl+Tab switches, drag to reorder). Each tab keeps its own undo history, page setup and unsaved state; closing the app asks about every tab with unsaved changes; crash recovery restores all unsaved tabs.
- **Comments, footnotes and endnotes in .docx are now kept**: they show as small markers (hover to read the text), survive editing and are written back on save. They cannot be edited yet.
- Opening an already open file switches to its tab.
- Ribbon rebalanced: icons, labels and drop-down arrows now sit on the same rows across every group (taller ribbon, smaller arrows).
- Verified with LibreOffice: exported files open with notes and comments intact, and a LibreOffice-made document survives an import → export round trip.

## 2.2.0
- Floating format toolbar above a text selection (bold, italic, underline, strike, highlight).
- Ribbon: mouse-wheel scrolling and edge buttons when groups do not fit; search pill and save indicator shrink on narrow windows.
- Opening a .docx that contains comments, footnotes, endnotes, tracked changes or equations now shows a warning, because those parts are not kept on save.
- Landing page: circular theme reveal, sliding menu indicator, card spotlight, swipeable screenshots, sticky download bar on phones, FAQ structured data, paused off-screen animations.

## 2.1.0
- Material 3 Expressive redesign of the app and a new landing page.
- Open .docx/.docm/.dotx/.dotm, .odt/.ott, .rtf, .html, .md, .csv/.tsv and plain text files.
- Custom dropdowns, typed toasts (info / success / warning / error), dialog buttons with icon + colour.
- Interface text size (small / medium / large) and 5 bundled fonts.
- New icon set in Word blue (app, installer, uninstaller).
