import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createNiuClient, parseScooterState, NiuError } from '../src/niu.js';

const credentials = { account: 'me@example.com', password: 'secret', country_code: 33 };
const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

// A fake cloud: records the requests, answers by URL.
function fakeCloud(overrides = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    for (const [part, answer] of Object.entries(overrides)) {
      if (url.includes(part)) return typeof answer === 'function' ? answer(calls) : answer;
    }
    if (url.includes('oauth2/token')) {
      return json({ status: 0, data: { token: { access_token: 'tok' } } });
    }
    if (url.includes('scooter/list')) {
      return json({ status: 0, data: { items: [{ sn_id: 'SN1', scooter_name: 'Mon NIU' }] } });
    }
    return json({
      status: 0,
      data: {
        batteries: { compartmentA: { batteryCharging: 80 } },
        isCharging: 0,
        nowSpeed: 12,
        estimatedMileage: 40,
        lockStatus: 1,
        isConnected: 1,
      },
    });
  };
  return { calls, fetchImpl };
}

test('parseScooterState flattens the cloud payload', () => {
  assert.deepEqual(
    parseScooterState({
      batteries: { compartmentA: { batteryCharging: '55' } },
      isCharging: 1,
      nowSpeed: 0,
      estimatedMileage: 23.5,
      lockStatus: 0,
      isConnected: 1,
    }),
    { battery: 55, charging: true, speed: 0, range: 23.5, locked: false, online: true },
  );
});

test('parseScooterState gives null for what the cloud does not say', () => {
  assert.deepEqual(parseScooterState({}), {
    battery: null,
    charging: null,
    speed: null,
    range: null,
    locked: null,
    online: null,
  });
});

test('login sends the MD5 of the password, never the password itself', async () => {
  const { calls, fetchImpl } = fakeCloud();
  await createNiuClient({ fetchImpl }).login(credentials);
  const body = calls[0].init.body.toString();
  assert.ok(body.includes(createHash('md5').update('secret').digest('hex')));
  assert.ok(!body.includes('password=secret'));
});

test('listScooters and getState log in once and send the token', async () => {
  const { calls, fetchImpl } = fakeCloud();
  const client = createNiuClient({ fetchImpl });
  assert.deepEqual(await client.listScooters(credentials), [
    { sn: 'SN1', name: 'Mon NIU', model: '' },
  ]);
  assert.equal((await client.getState('SN1', credentials)).battery, 80);
  assert.equal(calls.filter((c) => c.url.includes('oauth2')).length, 1);
  assert.equal(calls.at(-1).init.headers.token, 'tok');
});

test('an expired token triggers one new login, then the call is retried', async () => {
  let first = true;
  const { calls, fetchImpl } = fakeCloud({
    index_info: () => {
      if (first) {
        first = false;
        return json({}, 401);
      }
      return json({ status: 0, data: { isConnected: 1 } });
    },
  });
  const state = await createNiuClient({ fetchImpl }).getState('SN1', credentials);
  assert.equal(state.online, true);
  assert.equal(calls.filter((c) => c.url.includes('oauth2')).length, 2);
});

test('a refused login is an auth error', async () => {
  const { fetchImpl } = fakeCloud({ 'oauth2/token': json({ status: 1131, desc: 'bad' }) });
  await assert.rejects(createNiuClient({ fetchImpl }).login(credentials), (err) => {
    assert.ok(err instanceof NiuError);
    assert.equal(err.auth, true);
    return true;
  });
});

test('a network failure is a NiuError that is not an auth error', async () => {
  const client = createNiuClient({
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  await assert.rejects(client.login(credentials), (err) => err instanceof NiuError && !err.auth);
});
