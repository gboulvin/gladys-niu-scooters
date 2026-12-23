// -----------------------------------------------------------------------------
// Entry point of the NIU (scooters) integration: SDK wiring only. Handlers are
// registered BEFORE connect(); the logic lives in src/.
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, readConfig, isConfigured } from './src/config.js';
import { createFleet } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { text } from './src/i18n.js';

const gladys = new GladysIntegration();
const fleet = createFleet();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();
let refreshTimer = null;

// Read the cloud, then nudge the dashboard: the computed rows may have moved.
async function refreshAll() {
  try {
    await fleet.refresh(gladys, config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the credentials: the message only carries the cloud's answer.
    logger.error(`Refresh failed: ${err.message}`);
    await gladys
      .setConnectionStatus(
        false,
        err.auth
          ? text(
              'NIU refused the account: check the e-mail, password and country code.',
              "NIU a refusé le compte : vérifiez l'e-mail, le mot de passe et l'indicatif pays.",
              'NIU hat das Konto abgelehnt: E-Mail, Passwort und Ländervorwahl prüfen.',
              'NIU rechazó la cuenta: revise el correo, la contraseña y el prefijo del país.',
            )
          : text(
              'The NIU cloud cannot be reached.',
              'Le cloud NIU est injoignable.',
              'Die NIU-Cloud ist nicht erreichbar.',
              'No se puede acceder a la nube de NIU.',
            ),
      )
      .catch(() => {});
  }
  refreshWidgets(gladys);
}

function startRefreshLoop() {
  stopRefreshLoop();
  if (!isConfigured(config)) return;
  refreshTimer = setInterval(refreshAll, config.poll_frequency * 1000);
}

function stopRefreshLoop() {
  clearInterval(refreshTimer);
  refreshTimer = null;
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the scooters of the account');
  await fleet.discover(gladys, config);
});

// --- Manifest action: the test button of the Configuration screen ------------
gladys.onAction('test_connection', async () => {
  const count = await fleet.check(config);
  if (count === null) {
    return text(
      'Fill in and save the account first.',
      "Renseignez et enregistrez d'abord le compte.",
      'Konto zuerst eintragen und speichern.',
      'Primero rellene y guarde la cuenta.',
    );
  }
  return text(
    `Connected: ${count} scooter(s) found.`,
    `Connecté : ${count} scooter(s) trouvé(s).`,
    `Verbunden: ${count} Roller gefunden.`,
    `Conectado: ${count} scooter(s) encontrado(s).`,
  );
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { fleet, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, fleet, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, fleet, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  startRefreshLoop();
  await refreshAll();
});

// --- Connection lifecycle ----------------------------------------------------
// Nobody awaits this listener: an error escaping it would stop the container.
const onConnected = async () => {
  config = await readConfig(gladys);
  startRefreshLoop();
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(
      false,
      text(
        'Fill in the NIU account in the configuration.',
        'Renseignez le compte NIU dans la configuration.',
        'NIU-Konto in der Konfiguration eintragen.',
        'Introduzca la cuenta NIU en la configuración.',
      ),
    );
    return;
  }
  try {
    await fleet.discover(gladys, config);
  } catch (err) {
    logger.error(`Initial discovery failed: ${err.message}`);
  }
  await refreshAll();
};
gladys.on('connected', () =>
  onConnected().catch((err) => logger.error(`Start failed: ${err.message}`)),
);

gladys.on('disconnected', stopRefreshLoop);

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopRefreshLoop();
});

logger.info('Starting the NIU (scooters) integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
