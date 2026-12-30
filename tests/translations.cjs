const assert = require('node:assert/strict');
const {messages, strings, timerLabel} = require('../custom_components/u5_climate/www/translations.js');
const en = require('../custom_components/u5_climate/translations/en.json');
const da = require('../custom_components/u5_climate/translations/da.json');

function structure(value) {
  if (typeof value === 'string') {
    assert(value.trim());
    return (value.match(/{\w+}/g) || []).sort();
  }
  if (Array.isArray(value)) return value.map(structure);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, structure(v)]));
}

assert.deepEqual(structure(da), structure(en));
for(const lang of ['nl','fr','he','sl','de']){
  assert.deepEqual(structure(require('../custom_components/u5_climate/translations/'+lang+'.json')),structure(en));
}
for (const text of Object.values(messages)) {
  assert.deepEqual(structure(text), structure(messages.en));
}
assert.equal(strings({language: 'da-DK'}), messages.da);
assert.equal(strings({language: 'de', locale: {language: 'da'}}), messages.da);
assert.equal(strings({language: 'it'}), messages.en);
assert.equal(strings({}), messages.de);
assert.equal(timerLabel(messages.da, '2026-03-04 07:10 · Start bestätigt'), '2026-03-04 07:10 · Start bekræftet');
assert.equal(timerLabel(messages.da, 'Fehler · ADC-42'), 'Fejl · ADC-42');

// Minimal DOM for the climate controls inside the card's second shadow root.
function climateRoot() {
  const elements = new Map();
  const element = () => ({
    style: {setProperty() {}}, setAttribute() {}, insertAdjacentHTML() {}, innerHTML: ''
  });
  elements.set('levels', {children: Array.from({length: 4}, element)});
  return {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    }
  };
}

global.HTMLElement = class {
  attachShadow() {
    this.shadowRoot = Object.assign(new EventTarget(), {
      querySelector: selector => selector === '#climate'
        ? {attachShadow: () => (this.climate = climateRoot())}
        : null,
      querySelectorAll: () => []
    });
  }
};
global.customElements = {get: () => null, define: (_, Card) => { global.Card = Card; }};
global.window = {};
require('../custom_components/u5_climate/www/card.js');

async function run() {
  const calls = [];
  const plan = [1, 22, 5, 2, 3, '107:15', ...Array(5).fill('007:00'), '109:30'];
  const hass = {
    states: {
      timer: {state: 'Aktiv', attributes: {u5_prefix: 'demo', plan}},
      'sensor.demo_precon_status': {state: 'bereit'},
      'sensor.demo_vehicle_status': {state: 'Parken'}
    },
    services: {adc: {precon_start: {}}},
    callService: async (...args) => calls.push(args)
  };
  const card = new Card();
  card.setConfig({prefix: 'demo', controls: true});
  card.hass = hass;
  Object.assign(hass.states, {
    'sensor.demo_hv_soc': {state: '79', attributes: {unit_of_measurement: '%'}},
    'sensor.demo_range': {state: '317', attributes: {unit_of_measurement: 'km'}},
    'sensor.demo_odometer': {state: '42158', attributes: {unit_of_measurement: 'km'}},
    'sensor.demo_outside_temp': {state: '-7', attributes: {unit_of_measurement: '°C'}}
  });
  for (const language of ['he-IL', 'da-DK']) {
    card.hass = {...hass, language};
    await card.act('tab:0');
    for (const value of ['79 %', '317 km', '42158 km']) {
      assert(card.shadowRoot.innerHTML.includes('<bdi dir="ltr">' + value + '</bdi>'));
    }
    await card.act('tab:1');
    assert(card.shadowRoot.innerHTML.includes('class="tires" dir="ltr"'));
    await card.act('tab:2');
    assert(card.climate.innerHTML.includes('class="pair" dir="ltr"><button class="seat" id="driver"'));
    assert(card.climate.innerHTML.includes('id="outside" dir="ltr"'));
    assert.equal(card.climate.getElementById('outside').innerHTML, '-7 °C');
    const [, data, label] = card.cmd('start');
    assert.equal(data.temperature, 22);
    assert(label.includes(language === 'he-IL' ? '\u206622 °C\u2069' : '22 °C'));
  }
  card.openTimer();
  const cases = [
    ['nl-NL','maandag','zondag','Opslaan','Gereed','Beide'],
    ['fr-FR','lundi','dimanche','Enregistrer','Prêt','Les deux'],
    ['he-IL','יום שני','יום ראשון','שמירה','מוכן','שניהם'],
    ['sl-SI','ponedeljek','nedelja','Shrani','Pripravljeno','Oba'],
    ['da-DK', 'mandag', 'søndag', 'Gem', 'Klar', 'Begge'],
    ['en-GB', 'Monday', 'Sunday', 'Save', 'Ready', 'Both'],
    ['de-AT', 'Montag', 'Sonntag', 'Speichern', 'Bereit', 'Beide']
  ];
  for (const [language, first, last, save, ready, seats] of cases) {
    card.hass = {...hass, language};
    const html = card.shadowRoot.innerHTML;
    assert(html.includes('dir="'+(language==='he-IL'?'rtl':'ltr')+'"'));
    assert(html.includes('>'+first+'</span><input aria-label="'+first+' '));
    assert(html.includes('>'+last+'</span><input aria-label="'+last+' '));
    assert(html.includes('>'+save+'</button>'));
    assert.equal(card.val('precon_status'), ready);
    assert(card.ready());
    let confirmation;
    window.confirm = text => { confirmation = text; return true; };
    await card.savePlan();
    assert(confirmation.includes(seats));
    assert.deepEqual(calls.at(-1), ['u5_climate', 'save_plan', {prefix: 'demo', plan, previous: plan}]);
  }
  assert.equal(calls.length, 7);
  for (const [first_weekday, firstSlot] of [['sunday', 11], ['saturday', 10], ['monday', 5], ['language', 5]]) {
    card.hass = {...hass, locale: {language: 'he', first_weekday}};
    const rows = card.shadowRoot.innerHTML.split('<div class="day">').slice(1);
    assert.equal(rows.length, 7);
    rows.forEach((row, offset) => {
      const day = (firstSlot - 5 + offset) % 7;
      const slot = day + 5;
      assert(row.startsWith('<span>' + messages.he.days[day] + '</span>'));
      const inputs = row.split('</div>')[0];
      assert.equal(inputs.split('data-index="' + slot + '"').length - 1, 2);
      assert(inputs.includes('value="' + plan[slot].slice(1) + '"'));
    });
    await card.savePlan();
    assert.deepEqual(calls.at(-1)[2], {prefix: 'demo', plan, previous: plan});
  }
  card.hass = {...hass, locale: {language: 'he', first_weekday: 'sunday'}};
  const firstTime = card.shadowRoot.innerHTML.match(/type="time"[^>]+data-index="(\d+)"/);
  const event = new Event('change');
  Object.defineProperty(event, 'target', {
    value: {type: 'time', dataset: {index: firstTime[1]}, value: '10:45'}
  });
  card.shadowRoot.dispatchEvent(event);
  await card.savePlan();
  const edited = plan.slice();
  edited[11] = '110:45';
  assert.deepEqual(calls.at(-1)[2], {prefix: 'demo', plan: edited, previous: plan});

  card.hass = {...hass, language: 'da'};
  hass.states['sensor.demo_precon_status'].state = 'laeuft';
  assert(!card.ready());
  assert.equal(card.feedback().text, 'Klimaanlægget kører');
  assert(card.feedback().showsRunning);
  card.disconnectedCallback();
}
run().catch(error => { console.error(error); process.exitCode = 1; });

const {stateLabel} = require('../custom_components/u5_climate/www/translations.js');
for (const [lang, expected] of Object.entries({de:'Lädt',en:'Charging',da:'Oplader',nl:'Wordt opgeladen',fr:'En charge',he:'בטעינה',sl:'Polnjenje'})) {
  const local = raw => stateLabel(messages[lang], 'vehicle_status', raw);
  for (const raw of ['Lädt','laedt',' CHARGING ','La\u0308dt']) assert.equal(local(raw),expected);
  assert.equal(local('Schläft'),messages[lang].asleep);
  assert.equal(local('Fährt'),messages[lang].driving);
  assert.equal(local('ADC_123'),'ADC_123');
}
