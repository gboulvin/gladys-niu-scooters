// -----------------------------------------------------------------------------
// The fleet: the scooters of the NIU account, their last known state, and the
// operations on them (discover, refresh). The cloud client is injectable so
// the tests never touch the network.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { createNiuClient } from '../niu.js';
import { isConfigured } from '../config.js';
import { buildDevice, deviceExternalId, detectEvents, publishScooterState } from './scooter.js';

const logger = createLogger({ name: 'fleet' });

export function createFleet({ client = createNiuClient() } = {}) {
  /** @type {Map<string, { sn: string, name: string, model: string }>} */
  const scooters = new Map();
  /** @type {Map<string, object>} last known state per serial number */
  const states = new Map();

  async function loadScooters(config) {
    if (!isConfigured(config)) return [];
    const list = await client.listScooters(config);
    scooters.clear();
    for (const scooter of list) scooters.set(scooter.sn, scooter);
    return list;
  }

  return {
    scooters: () => [...scooters.values()],
    lastState: (sn) => states.get(sn) ?? null,

    /** Ask the cloud for the scooters and publish them as discovered devices. */
    async discover(gladys, config) {
      const list = await loadScooters(config);
      await gladys.publishDiscoveredDevices(list.map((scooter) => buildDevice(gladys, scooter)));
      return list;
    },

    /**
     * Read every scooter, publish the states and fire the scene events of the
     * transitions. A scooter whose read fails does not stop the others.
     * Resolves the number of scooters read.
     */
    async refresh(gladys, config) {
      if (scooters.size === 0) await loadScooters(config);
      let read = 0;
      for (const scooter of scooters.values()) {
        try {
          const state = await client.getState(scooter.sn, config);
          const events = detectEvents(states.get(scooter.sn), state, config.low_battery_threshold);
          states.set(scooter.sn, state);
          await publishScooterState(gladys, scooter, state);
          for (const key of events) {
            await gladys.publishSceneEvent(key, {
              device: deviceExternalId(gladys, scooter),
              scooter_name: scooter.name,
              battery_level: state.battery,
            });
          }
          read += 1;
        } catch (err) {
          logger.error(`Reading scooter ${scooter.sn} failed: ${err.message}`);
        }
      }
      return read;
    },

    /** Check the credentials and count the scooters (the test button). */
    async check(config) {
      if (!isConfigured(config)) return null;
      await client.login(config);
      return (await loadScooters(config)).length;
    },
  };
}
