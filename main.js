const { app, Menu, Tray, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const url = require('url');
const storage = require('electron-json-storage');
const { execFile } = require('child_process');

const startupKey = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const startupName = 'TimezoneWinHomeLocationSwitcher';

const { readSettings, settingsError } = require('./profiles');
const { getTimezone, getTimezones, getRegionalChoices, applyProfile } = require('./windows');

let tray, mainWindow, settings, currentTimezone;
let switching = false;

app.on('ready', () => {
    storage.get('selected_timezones', (error, data) => {
        if (error) {
            dialog.showErrorBox('Could not load settings', error.message);
            return app.quit();
        }
        settings = readSettings(data);
        getTimezone(timezone => {
            currentTimezone = timezone;
            createMainWindow();
            createTrayIcon();
        });
    });
});

ipcMain.on('load-settings', event => {
    execFile('reg.exe', ['query', startupKey, '/v', startupName], error => {
        getTimezones(zones => event.sender.send('settings-loaded',
            Object.assign({}, settings, { startAtLogin: !error }), currentTimezone, zones));
    });
});

ipcMain.on('load-regional-choices', event => {
    getRegionalChoices(choices => event.sender.send('regional-choices', choices));
});

ipcMain.on('save-settings', (event, draft) => {
    const problem = settingsError(draft);
    if (problem) return event.sender.send('settings-saved', problem);
    const args = draft.startAtLogin
        ? ['add', startupKey, '/v', startupName, '/t', 'REG_SZ', '/d', '"' + process.execPath + '" --autostart', '/f']
        : ['delete', startupKey, '/v', startupName, '/f'];
    execFile('reg.exe', ['query', startupKey, '/v', startupName], queryError => {
        if (!draft.startAtLogin && queryError) return saveProfiles();
        execFile('reg.exe', args, error => {
            if (error) return event.sender.send('settings-saved', 'Could not update Windows startup: ' + error.message);
            saveProfiles();
        });
    });

    function saveProfiles() {
        storage.set('selected_timezones', draft, error => {
            if (!error) {
                settings = draft;
                updateTrayMenu();
            }
            event.sender.send('settings-saved', error ? error.message : '');
        });
    }
});

/**
 * Creates the app main window
 */
function createMainWindow() {
    // Creates the main window
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        minWidth: 800,
        minHeight: 600,
        show: process.argv.indexOf('--autostart') === -1,
        title: 'Timezone & WinHomeLocation Switcher',
        icon: __dirname + '/assets/img/app_icon.ico'
    });

    // Hides the main window menu
    mainWindow.setMenu(null);

    // Loads the main window template
    mainWindow.loadURL(url.format({
        pathname: path.join(__dirname, 'index.html'),
        protocol: 'file:',
        slashes: true
    }));

    // Catch minimize and close events and ensures that main window get hidden
    // since we are going allow closing the app via try icon only
    mainWindow.on('minimize',function(event){
        event.preventDefault()
        mainWindow.hide();
    });

    mainWindow.on('close', function (event) {
        if( !app.isQuiting){
            event.preventDefault()
            mainWindow.hide();
        }
        return false;
    });
}

/**
 * Creates the app tray icon
 */
function createTrayIcon() {
    // Creates the tray icon and ensures that clicking on it will show the app main window
    tray = new Tray( __dirname + '/assets/img/tray_icon.ico' ).on('click', () => {
        mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
    });

    tray.setToolTip('Timezone & WinHomeLocation Switcher');
    updateTrayMenu();
}

function updateTrayMenu() {
    const enabled = !switching && (settings.changeTimezone || settings.changeHomeLocation || settings.changeCulture);
    const menus = settings.profiles.map(profile => ({
        label: profile.timezone,
        type: settings.changeTimezone ? 'checkbox' : 'normal',
        checked: settings.changeTimezone && currentTimezone === profile.timezone,
        enabled: enabled,
        click: () => switchTo(profile)
    }));
    if (menus.length) menus.push({ type: 'separator' });
    menus.push({ label: 'Exit', click: () => {
        app.isQuiting = true;
        app.quit();
    } });
    tray.setContextMenu(Menu.buildFromTemplate(menus));
}

function switchTo(profile) {
    if (switching) return;
    switching = true;
    updateTrayMenu();
    applyProfile(profile, settings, (error, applied) => {
        if (applied.indexOf('Time zone') !== -1) {
            currentTimezone = profile.timezone;
            mainWindow.webContents.send('timezone-changed', currentTimezone);
        }
        switching = false;
        updateTrayMenu();
        if (error) {
            const progress = applied.length ? 'Applied: ' + applied.join(', ') + '.\n' : '';
            dialog.showErrorBox(profile.timezone, progress + error.message);
        }
    });
}
