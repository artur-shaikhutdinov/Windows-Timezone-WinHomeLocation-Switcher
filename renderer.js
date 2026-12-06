const { ipcRenderer, shell } = require('electron');
const { newProfile } = require('./profiles');

const zoneList = $('#timezones-list');
const drafts = new Map();
let requestedChoices = false;

function profileFor(timezone) {
    if (!drafts.has(timezone)) drafts.set(timezone, newProfile(timezone));
    return drafts.get(timezone);
}

function formSettings() {
    return {
        startAtLogin: $('#start-at-login').prop('checked'),
        changeTimezone: $('#change-timezone').prop('checked'),
        changeHomeLocation: $('#change-home-location').prop('checked'),
        changeCulture: $('#change-culture').prop('checked'),
        profiles: (zoneList.val() || []).map(profileFor)
    };
}

function profileField(profile, key, label) {
    const input = $('<input>', {
        type: 'text',
        class: 'form-control',
        required: true,
        list: key + '-choices',
        placeholder: key === 'geoId' ? 'Choose a region or enter its GeoID' : 'Choose or enter a culture',
        'aria-label': label + ' for ' + profile.timezone
    }).val(profile[key]).on('input', function() {
        profile[key] = this.value.trim();
        showChoiceName(this);
    });
    const cell = $('<td>').append(input, $('<small>', { class: 'text-muted' }));
    showChoiceName(input[0]);
    return cell;
}

function showChoiceName(input) {
    const options = document.getElementById(input.getAttribute('list')).options;
    const match = Array.from(options).find(option => option.value === input.value);
    $(input).next('small').text(match ? match.label : '');
}

function updateProfiles() {
    const draft = formSettings();
    const table = $('#regional-profiles');
    const rows = table.find('tbody').empty();
    const showProfiles = draft.profiles.length > 0 && (draft.changeHomeLocation || draft.changeCulture);
    table.toggle(showProfiles);
    if (showProfiles && !requestedChoices) {
        requestedChoices = true;
        ipcRenderer.send('load-regional-choices');
    }
    table.find('th.geo-id').toggle(draft.changeHomeLocation);
    table.find('th.culture').toggle(draft.changeCulture);
    draft.profiles.forEach(profile => {
        const row = $('<tr>').append($('<th>', { scope: 'row' }).text(profile.timezone));
        if (draft.changeHomeLocation) row.append(profileField(profile, 'geoId', 'GeoID'));
        if (draft.changeCulture) row.append(profileField(profile, 'culture', 'Culture'));
        rows.append(row);
    });
}

function showTimezone(timezone) {
    $('#current-timezone').text(timezone || 'Unavailable');
}

ipcRenderer.on('regional-choices', (event, choices) => {
    const cultures = document.getElementById('culture-choices');
    const regions = document.getElementById('geoId-choices');
    const seenRegions = new Set();
    choices.forEach(choice => {
        cultures.appendChild(new Option(choice.language, choice.culture));
        if (choice.geoId > 0 && !seenRegions.has(choice.geoId)) {
            seenRegions.add(choice.geoId);
            regions.appendChild(new Option(choice.region, choice.geoId));
        }
    });
    $('#regional-profiles input').each(function() { showChoiceName(this); });
});

ipcRenderer.on('settings-loaded', (event, settings, timezone, zones) => {
    if (zones.length) {
        zoneList.empty();
        zones.forEach(zone => zoneList.append(new Option(zone, zone)));
    }
    settings.profiles.forEach(profile => {
        drafts.set(profile.timezone, profile);
        // A saved Windows ID can be missing from this machine's list.
        if (!Array.from(zoneList[0].options).some(option => option.value === profile.timezone)) {
            zoneList.append(new Option(profile.timezone, profile.timezone));
        }
    });
    zoneList.val(settings.profiles.map(profile => profile.timezone)).select2();
    $('#start-at-login').prop('checked', settings.startAtLogin);
    $('#change-timezone').prop('checked', settings.changeTimezone);
    $('#change-home-location').prop('checked', settings.changeHomeLocation);
    $('#change-culture').prop('checked', settings.changeCulture);
    showTimezone(timezone);
    updateProfiles();
    $('#save-timezones').prop('disabled', false);
});

$('#settings-form').on('change input', () => $('#settings-status').text(''));
$('#settings-form').on('change', 'select, input[type=checkbox]', updateProfiles);
$('#settings-form').on('submit', event => {
    event.preventDefault();
    $('#save-timezones').prop('disabled', true);
    ipcRenderer.send('save-settings', formSettings());
});

ipcRenderer.on('settings-saved', (event, error) => {
    $('#save-timezones').prop('disabled', false);
    $('#settings-status').text(error || 'Saved.');
});
ipcRenderer.on('timezone-changed', (event, timezone) => showTimezone(timezone));
ipcRenderer.send('load-settings');

$(document).on('click', 'a[href^="http"]', function(event) {
    event.preventDefault();
    shell.openExternal(this.href);
});
