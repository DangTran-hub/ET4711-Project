import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiUrl } from '../src/config/apiUrl.ts';

test('configured API takes precedence and includes one version prefix', () => {
  for (const url of ['https://example.org/', 'https://example.org/api/v1/']) {
    assert.equal(apiUrl(url, '10.1.2.3:8081'), 'https://example.org/api/v1');
  }
});

test('only a private Expo LAN host can provide a development fallback', () => {
  assert.equal(apiUrl(undefined, '10.1.2.3:8081'), 'http://10.1.2.3:3000/api/v1');
  for (const host of [undefined, 'example.org:8081', '172.32.0.1:8081', '10.0.0.999:8081']) {
    assert.equal(apiUrl(undefined, host), undefined);
  }
});
