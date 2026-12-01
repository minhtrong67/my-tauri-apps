# Run from the project root (D:\My Project\Tauri App\fluent-music):  powershell -ExecutionPolicy Bypass -File .\clean-stale.ps1
# Removes files left over from older versions (online music, bundled fonts, unused icons). They are not part of v2.2.0.
$files = @(
  'src\lib\offline.ts','src\lib\online.ts','src\lib\onlineActions.ts','src\lib\store\online.ts','src\views\Discover.tsx',
  'tests\online.test.ts','src\fonts.css','src\assets\material-symbols-subset.woff2','scripts\subset-icons.py','public\icon-512.png',
  'src-tauri\icons\64x64.png','src-tauri\icons\256x256.png','src-tauri\icons\512x512.png','src-tauri\icons\StoreLogo.png',
  'src-tauri\icons\installer.ico','src-tauri\icons\setup.png','src-tauri\icons\uninstall.png'
)
$dirs = @('src\assets','src-tauri\src\online','download')
$files += Get-ChildItem 'src-tauri\icons' -Filter 'Square*Logo.png' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
foreach ($f in $files) { if (Test-Path $f) { Remove-Item $f -Force; "removed $f" } }
foreach ($d in $dirs) { if (Test-Path $d) { Remove-Item $d -Recurse -Force; "removed $d" } }
