const { execFile } = require('child_process');

function getTimezone(callback) {
    execFile('tzutil.exe', ['/g'], (error, stdout) => {
        callback(error ? '' : stdout.replace(/\0/g, '').trim());
    });
}

function getTimezones(callback) {
    execFile('tzutil.exe', ['/l'], (error, stdout) => {
        // tzutil prints pairs of lines: a localized description and a Windows ID.
        const lines = error ? [] : stdout.replace(/\0/g, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        callback(lines.filter((line, index) => index % 2 === 1));
    });
}

function getRegionalChoices(callback) {
    const script = [
        '[Console]::OutputEncoding = [Text.UTF8Encoding]::UTF8',
        "$cultures = [Globalization.CultureInfo]::GetCultures('SpecificCultures')",
        '$choices = foreach ($culture in $cultures) {',
        '    $region = [Globalization.RegionInfo]::new($culture.Name)',
        '    [pscustomobject]@{culture=$culture.Name; language=$culture.DisplayName; geoId=$region.GeoId; region=$region.DisplayName}',
        '}',
        'ConvertTo-Json -InputObject @($choices) -Compress'
    ].join('\n');
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
        { maxBuffer: 1024 * 1024 }, (error, stdout) => {
            if (error) return callback([]);
            let choices;
            try {
                choices = JSON.parse(stdout.trim());
            } catch (parseError) {
                return callback([]);
            }
            callback(Array.isArray(choices) ? choices : []);
        });
}

function setRegionalValue(command, value, callback) {
    const args = ['-NoProfile', '-NonInteractive', '-Command',
        "$ErrorActionPreference = 'Stop'; " + command + ' $env:TIMEZONE_SWITCHER_VALUE'];
    const env = Object.assign({}, process.env, { TIMEZONE_SWITCHER_VALUE: value });
    execFile('powershell.exe', args, { env: env }, callback);
}

function applyProfile(profile, settings, callback) {
    const steps = [];
    if (settings.changeTimezone) {
        steps.push({ name: 'Time zone', run: done => execFile('tzutil.exe', ['/s', profile.timezone], done) });
    }
    if (settings.changeHomeLocation) {
        steps.push({ name: 'Home location', run: done => setRegionalValue('Set-WinHomeLocation -GeoId', profile.geoId, done) });
    }
    if (settings.changeCulture) {
        steps.push({ name: 'Culture', run: done => setRegionalValue('Set-Culture -CultureInfo', profile.culture, done) });
    }

    const applied = [];
    function next() {
        const step = steps[applied.length];
        if (!step) return callback(null, applied);
        step.run(error => {
            if (error) return callback(new Error(step.name + ' failed.\n' + error.message), applied);
            applied.push(step.name);
            next();
        });
    }
    next();
}

module.exports = { getTimezone, getTimezones, getRegionalChoices, applyProfile };
