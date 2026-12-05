import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRetentionRouter, normalizeRetentionSettings } from '../src/retention-router.js';

function getRouteHandler(router, method, path) {
  for (const layer of router.stack) {
    if (!layer.route) continue;
    if (layer.route.path !== path) continue;
    if (!layer.route.methods[method.toLowerCase()]) continue;
    return layer.route.stack.at(-1).handle;
  }
  throw new Error(`Route not found: ${method} ${path}`);
}

async function invoke(handler, body) {
  let statusCode = 200;
  let jsonBody = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      jsonBody = payload;
      return this;
    },
  };
  await handler({ query: {}, params: {}, body }, res);
  return { statusCode, jsonBody };
}

// Behaves like JsonObjectStore: the value a reader sees changes only once the write has
// finished, so a second request that arrives mid-write still reads the old settings.
function createSlowStore({ failFirstSave = false } = {}) {
  let settings = normalizeRetentionSettings({});
  let saves = 0;
  return {
    getSettings: () => settings,
    saveSettings: async (next) => {
      saves += 1;
      const failing = failFirstSave && saves === 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (failing) throw new Error('disk full');
      settings = normalizeRetentionSettings(next);
    },
  };
}

describe('PATCH /retention with overlapping requests', () => {
  it('keeps both changes when a second save arrives before the first has finished', async () => {
    const store = createSlowStore();
    const patch = getRouteHandler(createRetentionRouter(store), 'PATCH', '/retention');

    const [first, second] = await Promise.all([
      invoke(patch, { retentionDays: 90 }),
      invoke(patch, { staleThresholdHours: 48 }),
    ]);

    assert.equal(first.statusCode, 200);
    assert.equal(second.statusCode, 200);
    assert.equal(store.getSettings().retentionDays, 90);
    assert.equal(store.getSettings().staleThresholdHours, 48);
    assert.equal(second.jsonBody.retentionDays, 90);
  });

  it('still applies a save that was queued behind one that failed', async () => {
    const store = createSlowStore({ failFirstSave: true });
    const patch = getRouteHandler(createRetentionRouter(store), 'PATCH', '/retention');

    const [first, second] = await Promise.allSettled([
      invoke(patch, { retentionDays: 90 }),
      invoke(patch, { staleThresholdHours: 48 }),
    ]);

    assert.equal(first.status, 'rejected');
    assert.equal(second.status, 'fulfilled');
    assert.equal(second.value.statusCode, 200);
    assert.equal(store.getSettings().staleThresholdHours, 48);
    assert.equal(store.getSettings().retentionDays, normalizeRetentionSettings({}).retentionDays);
  });
});
