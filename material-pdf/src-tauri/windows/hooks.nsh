; Custom NSIS installer hooks (referenced by bundle.windows.nsis.installerHooks).
; This file is included before the Tauri template picks its icons, so defining MUI_UNICON here gives the
; uninstaller its own icon (icons\uninstall.ico) instead of the app icon. __FILEDIR__ is this file's folder.
!define MUI_UNICON "${__FILEDIR__}\..\icons\uninstall.ico"
