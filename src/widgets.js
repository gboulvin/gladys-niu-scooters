// -----------------------------------------------------------------------------
// Dashboard widget: the battery of every scooter (live tiles) plus a status
// list and a refresh button. The content is declarative, see the SDK README.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, featureExternalId } from './devices/scooter.js';
import { text } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const STATUS_WIDGET = 'scooters_status';
const ACTIONS = { REFRESH: 'refresh' };

// The budget allows 6 tiles: the first scooters get one each.
const MAX_TILES = 6;

function statusItem(scooter, state) {
  if (!state) {
    return {
      label: scooter.name.slice(0, 40),
      icon: 'help-circle',
      value: text('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
      color: WIDGET_COLORS.NEUTRAL,
    };
  }
  if (state.online === false) {
    return {
      label: scooter.name.slice(0, 40),
      icon: 'wifi-off',
      value: text('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
      color: WIDGET_COLORS.DANGER,
    };
  }
  if (state.charging) {
    return {
      label: scooter.name.slice(0, 40),
      icon: 'zap',
      value: text('Charging', 'En charge', 'Lädt', 'Cargando'),
      color: WIDGET_COLORS.INFO,
    };
  }
  if (state.locked === false) {
    return {
      label: scooter.name.slice(0, 40),
      icon: 'unlock',
      value: text('Unlocked', 'Déverrouillé', 'Entsperrt', 'Desbloqueado'),
      color: WIDGET_COLORS.WARNING,
    };
  }
  return {
    label: scooter.name.slice(0, 40),
    icon: 'lock',
    value: text('Locked', 'Verrouillé', 'Gesperrt', 'Bloqueado'),
    color: WIDGET_COLORS.SUCCESS,
  };
}

export const WIDGETS = {
  [STATUS_WIDGET]: {
    async get(gladys, { fleet }) {
      logger.debug(`onWidgetGet <- ${STATUS_WIDGET}`);
      const scooters = fleet.scooters();
      if (scooters.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'No scooter found: check the account in the configuration.',
                'Aucun scooter trouvé : vérifiez le compte dans la configuration.',
                'Kein Roller gefunden: Konto in der Konfiguration prüfen.',
                'No se encontró ningún scooter: revise la cuenta en la configuración.',
              ),
            },
          ],
        };
      }
      return {
        ttl_seconds: 300,
        components: [
          // Device-bound tiles: live, they follow the published states.
          ...scooters.slice(0, MAX_TILES).map((scooter) => ({
            type: 'value',
            label: scooter.name.slice(0, 24),
            icon: 'battery-charging',
            device_feature: featureExternalId(gladys, scooter, FEATURE.BATTERY),
          })),
          {
            type: 'status',
            items: scooters
              .slice(0, 10)
              .map((scooter) => statusItem(scooter, fleet.lastState(scooter.sn))),
          },
          {
            type: 'button',
            label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, fleet, config }) {
      logger.info(`onWidgetAction <- ${STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const count = await fleet.refresh(gladys, config);
        return text(
          `${count} scooter(s) refreshed`,
          `${count} scooter(s) actualisé(s)`,
          `${count} Roller aktualisiert`,
          `${count} scooter(s) actualizado(s)`,
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (rate-limited core-side). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
