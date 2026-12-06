const regionalDefaults = require('./data/regional-defaults.json');

function newProfile(timezone) {
    return Object.assign({ timezone: timezone, geoId: '', culture: '' }, regionalDefaults[timezone]);
}

function readSettings(data) {
    if (data && Array.isArray(data.profiles)) return data;

    // Earlier versions stored only an array of names (or null for an empty list).
    const zones = Array.isArray(data) ? data : [];
    return {
        changeTimezone: true,
        changeHomeLocation: false,
        changeCulture: false,
        profiles: zones.map(newProfile)
    };
}

function settingsError(settings) {
    for (const profile of settings.profiles) {
        if (settings.changeHomeLocation &&
            (!/^\d+$/.test(profile.geoId) || Number(profile.geoId) < 1 || Number(profile.geoId) > 2147483647)) {
            return 'Enter a valid numeric GeoID for ' + profile.timezone + '.';
        }
        if (settings.changeCulture && !/^[a-z]{2,8}(-[a-z0-9]{1,8})*(_[a-z0-9]+)?$/i.test(profile.culture || '')) {
            return 'Enter a Windows culture name for ' + profile.timezone + ' (for example, en-SG).';
        }
    }
    return '';
}

module.exports = { newProfile, readSettings, settingsError };
