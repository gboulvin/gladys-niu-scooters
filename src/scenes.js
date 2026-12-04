// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. A throw fails this action
// only. Never fire a scene event as a consequence of an action: a scene bound
// to it would loop through the integration (the refresh below publishes
// transitions only because the cloud changed, which is the normal path).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_scooters(gladys, { fleet, config }) {
    logger.info('Scene action refresh_scooters');
    return { scooters: await fleet.refresh(gladys, config) };
  },
};
