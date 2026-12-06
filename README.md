<div align="center">
  <img src="https://cloud.githubusercontent.com/assets/6275540/24081675/b6a5e1ac-0cc0-11e7-938f-0b85ddd3e233.png"/>
</div>
<br>

# Windows Timezone & WinHomeLocation Switcher

Choose a profile from the Windows system tray to change the time zone, home location, regional format, or any combination of the three. Each profile stores a Windows time zone ID, a country or region (GeoID), and a culture such as `en-SG`.

## Download for Windows x64

Download the Windows x64 installer from the latest release and run it. Installation enables startup with Windows for the current user. Click the tray icon to configure your profiles and use the Startup checkbox to enable or disable startup. [Download the latest release](https://github.com/artur-shaikhutdinov/Windows-Timezone-WinHomeLocation-Switcher/releases/latest)

## Switch time zone, home location and culture

1. Click the tray icon to open settings. Add the Windows time zones you want in the tray.
2. Check any combination of **Time zone**, **Home location (region)** and **Culture (regional format)**. Only **Time zone** is enabled initially, including when upgrading an existing list.
3. Review the suggested GeoID and culture for each zone. You can choose a different country or culture from the Windows suggestions, or enter the value directly. For UTC, fixed offsets and unrecognized zones, fill in the fields you enabled.
4. Click **Save**, then right-click the tray icon and pick a zone to apply its settings. Clearing all three checkboxes disables switching.

For example, **Russian Standard Time** suggests GeoID `203` and `ru-RU`, **Singapore Standard Time** suggests `215` and `en-SG`, and **Tokyo Standard Time** suggests `122` and `ja-JP`. Home location and culture apply to the current Windows user. An already running application may need to be reopened to display the new formats.

The default country comes from the territory of the primary IANA location for each Windows ID in Unicode CLDR 48. The suggested culture uses the likely language for that territory. If a zone spans several countries, choose the country and culture you want to use. [Windows zone mappings](https://github.com/unicode-org/cldr/blob/release-48/common/supplemental/windowsZones.xml) · [Likely subtags](https://github.com/unicode-org/cldr/blob/release-48/common/supplemental/likelySubtags.xml) · [Windows GeoIDs](https://learn.microsoft.com/windows/win32/intl/table-of-geographical-locations)

## Demonstration

![Settings with regional profiles for Singapore and Tokyo and Windows startup enabled](docs/regional-profiles.png)

With these settings, choosing **Tokyo Standard Time** from the tray sets the home location to Japan (GeoID `122`) and the regional format to `ja-JP` along with the time zone. The Startup option is enabled for the current Windows user.

The original animation shows how to select a time zone from the tray.

![Selecting a time zone from the tray menu](https://cloud.githubusercontent.com/assets/6275540/24081553/c0ad9e9e-0cbe-11e7-86fb-bf18585843df.gif)

## Development

The Electron app stores profiles with `electron-json-storage`. On Windows it runs `tzutil` for the time zone and the PowerShell cmdlets `Set-WinHomeLocation` and `Set-Culture` for the current user.

### Run on Windows

```sh
git clone https://github.com/artur-shaikhutdinov/Windows-Timezone-WinHomeLocation-Switcher.git
cd Windows-Timezone-WinHomeLocation-Switcher
npm install
npm start
```

### Build the Windows installer

Package the Windows x64 application in a directory, then compile `installer/windows.nsi` using NSIS 3, defining `APP_DIR` as the absolute path to that directory. The installer writes startup and uninstall entries for the current Windows user.
