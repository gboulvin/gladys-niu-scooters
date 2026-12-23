// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. Defaults MUST stay consistent with the manifest `default`s.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  account: '',
  password: '',
  country_code: 33, // France
  // Seconds between two reads of the NIU cloud (one minute minimum: the
  // cloud is not meant to be hammered).
  poll_frequency: 300,
  // Battery level (%) under which the `battery_low` scene trigger fires.
  low_battery_threshold: 20,
};

const numberOr = (value, fallback) => {
  const number = Number(value);
  return value === undefined || value === null || value === '' || !Number.isFinite(number)
    ? fallback
    : number;
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * deliver numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    account: String(raw.account ?? DEFAULT_CONFIG.account).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    country_code: Math.trunc(numberOr(raw.country_code, DEFAULT_CONFIG.country_code)),
    poll_frequency: Math.max(60, numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency)),
    low_battery_threshold: numberOr(
      raw.low_battery_threshold,
      DEFAULT_CONFIG.low_battery_threshold,
    ),
  };
}

export const isConfigured = (config) => config.account !== '' && config.password !== '';

/**
 * Read the configuration on a (re)connection, never throwing: the 'connected'
 * listener is not awaited, so an error escaping it would stop the container.
 * When Gladys refuses the read, the SDK still holds the configuration it read
 * just before emitting 'connected'.
 * @param {{ getConfig(): Promise<Record<string, unknown>>, config?: Record<string, unknown> }} gladys
 */
export async function readConfig(gladys) {
  return normalizeConfig(await gladys.getConfig().catch(() => gladys.config ?? {}));
}
