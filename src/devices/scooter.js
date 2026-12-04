// -----------------------------------------------------------------------------
// Device type: NIU SCOOTER. One Gladys device per scooter of the NIU account.
//
// The external id is built from the serial number of the scooter (`sn_id`),
// never from its name: the user can rename the scooter in the NIU app.
// External ids are forever.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'scooter';

// Feature keys, kept in one place so discovery and publication agree.
export const FEATURE = {
  BATTERY: 'battery',
  CHARGING: 'charging',
  SPEED: 'speed',
  RANGE: 'range',
  LOCKED: 'locked',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  CHARGING_STARTED: 'charging_started',
  CHARGING_FINISHED: 'charging_finished',
  BATTERY_LOW: 'battery_low',
  SCOOTER_OFFLINE: 'scooter_offline',
};

export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export const deviceExternalId = (gladys, scooter) =>
  gladys.externalIds(DEVICE_TYPE, scooter.sn).device;

export const featureExternalId = (gladys, scooter, key) =>
  gladys.externalIds(DEVICE_TYPE, scooter.sn).feature(key);

const read = { read_only: true, has_feedback: false, keep_history: true };

export function buildDevice(gladys, scooter) {
  const ids = gladys.externalIds(DEVICE_TYPE, scooter.sn);
  return {
    name: scooter.name,
    external_id: ids.device,
    // The integration refreshes the cloud itself at the user's interval and
    // pushes the states: Gladys has nothing to poll.
    should_poll: false,
    features: [
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        ...read,
      },
      {
        name: 'Charging',
        external_id: ids.feature(FEATURE.CHARGING),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.CHARGING,
        min: 0,
        max: 1,
        ...read,
      },
      {
        name: 'Speed',
        external_id: ids.feature(FEATURE.SPEED),
        category: DEVICE_FEATURE_CATEGORIES.SPEED_SENSOR,
        type: DEVICE_FEATURE_TYPES.SPEED_SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.KILOMETER_PER_HOUR,
        min: 0,
        max: 100,
        ...read,
        keep_history: false,
      },
      {
        name: 'Estimated range',
        external_id: ids.feature(FEATURE.RANGE),
        category: DEVICE_FEATURE_CATEGORIES.ELECTRICAL_VEHICLE_BATTERY,
        type: DEVICE_FEATURE_TYPES.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
        unit: DEVICE_FEATURE_UNITS.KM,
        min: 0,
        max: 500,
        ...read,
      },
      {
        name: 'Locked',
        external_id: ids.feature(FEATURE.LOCKED),
        category: DEVICE_FEATURE_CATEGORIES.LOCK,
        type: DEVICE_FEATURE_TYPES.LOCK.BINARY,
        min: 0,
        max: 1,
        ...read,
      },
    ],
  };
}

/**
 * The scene events a new state fires, given the previous one: ONE event per
 * transition (never one per read), and none on the very first read, where the
 * previous state is unknown.
 */
export function detectEvents(previous, state, threshold) {
  if (!previous) return [];
  const events = [];
  if (previous.charging === false && state.charging === true) {
    events.push(TRIGGERS.CHARGING_STARTED);
  }
  if (previous.charging === true && state.charging === false) {
    events.push(TRIGGERS.CHARGING_FINISHED);
  }
  if (
    previous.battery !== null &&
    state.battery !== null &&
    previous.battery >= threshold &&
    state.battery < threshold
  ) {
    events.push(TRIGGERS.BATTERY_LOW);
  }
  if (previous.online === true && state.online === false) {
    events.push(TRIGGERS.SCOOTER_OFFLINE);
  }
  return events;
}

const asNumber = (value) => (value === true ? 1 : value === false ? 0 : value);

/** Publish the known values of a state (a `null` is skipped, not zeroed). */
export async function publishScooterState(gladys, scooter, state) {
  const values = {
    [FEATURE.BATTERY]: state.battery,
    [FEATURE.CHARGING]: state.charging,
    [FEATURE.SPEED]: state.speed,
    [FEATURE.RANGE]: state.range,
    [FEATURE.LOCKED]: state.locked,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined) continue;
    await gladys.publishState(featureExternalId(gladys, scooter, key), asNumber(value));
  }
}
