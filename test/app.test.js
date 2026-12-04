import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createFleet } from '../src/devices/index.js';
import { TRIGGERS, buildDevice, detectEvents } from '../src/devices/scooter.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ account: 'a', password: 'b' });
const state = (over = {}) => ({
  battery: 80,
  charging: false,
  speed: 0,
  range: 40,
  locked: true,
  online: true,
  ...over,
});

// A fake NIU client answering the states one after the other.
function fakeClient(states) {
  const queue = [...states];
  return {
    login: async () => {},
    listScooters: async () => [{ sn: 'SN1', name: 'Mon NIU', model: 'NQi' }],
    getState: async () => queue.shift(),
  };
}

test('Gladys accepts the discovery payload and every feature is complete', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([]) });
  await fleet.discover(gladys, config);
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.name, 'Mon NIU');
  assert.equal(device.external_id, gladys.externalIds('scooter', 'SN1').device);
  for (const feature of buildDevice(gladys, { sn: 'SN1', name: 'x' }).features) {
    assert.ok(feature.name && Number.isFinite(feature.min) && feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('nothing is published without credentials', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([]) });
  assert.deepEqual(await fleet.discover(gladys, normalizeConfig()), []);
  assert.equal(await fleet.check(normalizeConfig()), null);
});

test('refresh publishes the states of the scooter', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([state({ charging: true, locked: false })]) });
  await fleet.discover(gladys, config);
  assert.equal(await fleet.refresh(gladys, config), 1);
  const id = (key) => gladys.externalIds('scooter', 'SN1').feature(key);
  assert.equal(gladys.fake.lastState(id('battery')), 80);
  assert.equal(gladys.fake.lastState(id('charging')), 1);
  assert.equal(gladys.fake.lastState(id('locked')), 0);
  assert.equal(gladys.fake.lastState(id('range')), 40);
});

test('events fire once per transition and never on the first read', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({
    client: fakeClient([
      state({ charging: true }),
      state({ charging: true }),
      state({ charging: false, battery: 15 }),
      state({ battery: 10, online: false }),
    ]),
  });
  await fleet.discover(gladys, config);
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read');
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no change');
  await fleet.refresh(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.CHARGING_FINISHED, TRIGGERS.BATTERY_LOW],
  );
  await fleet.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, TRIGGERS.SCOOTER_OFFLINE);
  const { data } = gladys.fake.sceneEvents.at(-1);
  assert.equal(data.device, gladys.externalIds('scooter', 'SN1').device);
  assert.equal(data.scooter_name, 'Mon NIU');
});

test('detectEvents: charging started, and battery low only when crossing the threshold', () => {
  assert.deepEqual(detectEvents(state(), state({ charging: true }), 20), [
    TRIGGERS.CHARGING_STARTED,
  ]);
  assert.deepEqual(detectEvents(state({ battery: 10 }), state({ battery: 8 }), 20), []);
  assert.deepEqual(detectEvents(state({ battery: 21 }), state({ battery: 19 }), 20), [
    TRIGGERS.BATTERY_LOW,
  ]);
});

test('a scooter whose read fails does not stop the refresh', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient([]);
  client.getState = async () => {
    throw new Error('boom');
  };
  const fleet = createFleet({ client });
  await fleet.discover(gladys, config);
  assert.equal(await fleet.refresh(gladys, config), 0);
});

test('the refresh_scooters scene action returns the declared output', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([state()]) });
  await fleet.discover(gladys, config);
  assert.deepEqual(await SCENE_ACTIONS.refresh_scooters(gladys, { fleet, config }), {
    scooters: 1,
  });
});

test('the widget is valid, live on the battery, and its button refreshes', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([state({ charging: true }), state()]) });
  await fleet.discover(gladys, config);
  await fleet.refresh(gladys, config);
  const widget = WIDGETS[STATUS_WIDGET];
  const content = await widget.get(gladys, { fleet, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.device_feature);
  assert.equal(tile.device_feature, gladys.externalIds('scooter', 'SN1').feature('battery'));
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, fleet, config });
  assert.ok(toast.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', fleet, config }), /Unknown/);
});

test('the widget explains an empty account', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet({ client: fakeClient([]) });
  const content = await WIDGETS[STATUS_WIDGET].get(gladys, { fleet, config });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
