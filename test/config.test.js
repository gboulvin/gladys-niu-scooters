import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, readConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and trims the account', () => {
  const config = normalizeConfig({
    account: ' me@example.com ',
    country_code: '49',
    poll_frequency: '600',
    low_battery_threshold: '15',
  });
  assert.equal(config.account, 'me@example.com');
  assert.equal(config.country_code, 49);
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_battery_threshold, 15);
});

test('the refresh interval is never under one minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
});

test('a garbage number falls back to the default', () => {
  assert.equal(normalizeConfig({ country_code: 'abc' }).country_code, DEFAULT_CONFIG.country_code);
});

test('isConfigured needs both the account and the password', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ account: 'a' })), false);
  assert.equal(isConfigured(normalizeConfig({ account: 'a', password: 'b' })), true);
});

test('readConfig keeps the configuration of the connection when Gladys refuses the read', async () => {
  const { createFakeGladys } = await import('@gladysassistant/integration-sdk/testing');
  const gladys = createFakeGladys({ config: { account: 'rider@example.com' } });
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) {
      throw new Error('GET /config failed (503)');
    }
    return read();
  };
  await gladys.connect();
  const config = await readConfig(gladys);
  assert.equal(reads, 2);
  assert.equal(config.account, 'rider@example.com');
});
