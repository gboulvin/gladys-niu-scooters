// -----------------------------------------------------------------------------
// Client of the NIU cloud (the same private API the NIU mobile app uses).
//
// There is no official public API: the endpoints below are those used by the
// app and by the community integrations. Only the cloud is involved, NIU
// scooters have no local API. The password is sent MD5-hashed, as the app
// does; neither it nor the token is ever logged.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';

const ACCOUNT_URL = 'https://account-fk.niu.com';
const API_URL = 'https://app-api-fk.niu.com';
const APP_ID = 'niu_ktdrr960';
const USER_AGENT =
  'manager/4.10.4 (android; IN2020 11);lang=en-US;clientIdentifier=Overseas;timezone=Europe/Paris;model=IN2020;deviceName=IN2020;ostype=android';
const TIMEOUT_MS = 15_000;

export class NiuError extends Error {
  constructor(message, { auth = false } = {}) {
    super(message);
    this.name = 'NiuError';
    this.auth = auth;
  }
}

const number = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Turn the `index_info` payload of the cloud into a flat, typed state.
 * Every field is optional: a missing one is `null`, never a crash.
 */
export function parseScooterState(data = {}) {
  const compartment = data.batteries?.compartmentA ?? {};
  const charging = data.isCharging ?? compartment.isCharging;
  const lock = number(data.lockStatus);
  return {
    battery: number(compartment.batteryCharging ?? data.batteryCharging),
    charging: charging === null || charging === undefined ? null : Number(charging) === 1,
    speed: number(data.nowSpeed),
    range: number(data.estimatedMileage),
    locked: lock === null ? null : lock === 1,
    online: data.isConnected === undefined ? null : Number(data.isConnected) === 1,
  };
}

/**
 * @param {{ fetchImpl?: typeof fetch }} [options] injectable for the tests
 */
export function createNiuClient({ fetchImpl = globalThis.fetch } = {}) {
  let token = null;

  async function request(url, init) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...init,
        headers: { 'User-Agent': USER_AGENT, ...init.headers },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new NiuError(`NIU cloud unreachable: ${err.message}`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new NiuError('NIU token refused', { auth: true });
    }
    if (!response.ok) {
      throw new NiuError(`NIU cloud answered HTTP ${response.status}`);
    }
    const body = await response.json();
    if (body.status !== undefined && Number(body.status) !== 0) {
      throw new NiuError(`NIU cloud refused the request: ${body.desc ?? body.status}`, {
        auth: Number(body.status) === 1131 || Number(body.status) === 1133,
      });
    }
    return body.data;
  }

  async function login({ account, password, country_code: countryCode }) {
    const form = new URLSearchParams({
      account,
      countryCode: String(countryCode),
      password: createHash('md5').update(password).digest('hex'),
      grant_type: 'password',
      scope: 'base',
      app_id: APP_ID,
    });
    let data;
    try {
      data = await request(`${ACCOUNT_URL}/v3/api/oauth2/token`, { method: 'POST', body: form });
    } catch (err) {
      // A refused login is a credentials problem, whatever the cloud code.
      if (err instanceof NiuError && err.message.includes('refused')) err.auth = true;
      throw err;
    }
    token = data?.token?.access_token ?? null;
    if (!token) throw new NiuError('NIU login gave no token', { auth: true });
  }

  const authed = async (path, credentials, init = {}) => {
    if (!token) await login(credentials);
    try {
      return await request(`${API_URL}${path}`, { ...init, headers: { token } });
    } catch (err) {
      if (!(err instanceof NiuError) || !err.auth) throw err;
      // Expired token: log in again once.
      await login(credentials);
      return request(`${API_URL}${path}`, { ...init, headers: { token } });
    }
  };

  return {
    login,
    /** @returns {Promise<{ sn: string, name: string, model: string }[]>} */
    async listScooters(credentials) {
      const data = await authed('/v5/scooter/list', credentials, { method: 'GET' });
      return (data?.items ?? []).map((item) => ({
        sn: String(item.sn_id),
        name: String(item.scooter_name || item.name || item.sn_id),
        model: String(item.product_type ?? ''),
      }));
    },
    async getState(sn, credentials) {
      const data = await authed(
        `/v3/motor_data/index_info?sn=${encodeURIComponent(sn)}`,
        credentials,
        { method: 'GET' },
      );
      return parseScooterState(data);
    },
  };
}
