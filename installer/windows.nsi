Unicode true
Name "Windows Timezone & WinHomeLocation Switcher 1.1.1"
OutFile "Windows-Timezone-WinHomeLocation-Switcher-1.1.1-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\TimezoneWinHomeLocationSwitcher"
RequestExecutionLevel user
SetCompressor zlib
!include "MUI2.nsh"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
    SetShellVarContext current
    SetOutPath "$INSTDIR"
    File /r "${APP_DIR}\*"
    WriteUninstaller "$INSTDIR\Uninstall.exe"
    CreateDirectory "$SMPROGRAMS\Timezone & WinHomeLocation Switcher"
    CreateShortCut "$SMPROGRAMS\Timezone & WinHomeLocation Switcher\Timezone & WinHomeLocation Switcher.lnk" "$INSTDIR\timezoneswitcher.exe"
    CreateShortCut "$SMPROGRAMS\Timezone & WinHomeLocation Switcher\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "TimezoneWinHomeLocationSwitcher" '"$INSTDIR\timezoneswitcher.exe" --autostart'
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher" "DisplayName" "Windows Timezone & WinHomeLocation Switcher"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher" "DisplayVersion" "1.1.1"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher" "UninstallString" '"$INSTDIR\Uninstall.exe"'
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher" "NoModify" 1
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher" "NoRepair" 1
SectionEnd

Section "Uninstall"
    SetShellVarContext current
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "TimezoneWinHomeLocationSwitcher"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TimezoneWinHomeLocationSwitcher"
    Delete "$SMPROGRAMS\Timezone & WinHomeLocation Switcher\Timezone & WinHomeLocation Switcher.lnk"
    Delete "$SMPROGRAMS\Timezone & WinHomeLocation Switcher\Uninstall.lnk"
    RMDir "$SMPROGRAMS\Timezone & WinHomeLocation Switcher"
    RMDir /r "$INSTDIR"
SectionEnd
