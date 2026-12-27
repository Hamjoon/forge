const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.getItem', async function () {
    // Mock API that returns a promise – this matches the real API shape expected by
    // `node_forge.util.getItem`.
    const mockApi = {
      getItem: function (id) {
        // The `id` argument is ignored for this simple test – we just resolve a static map.
        return Promise.resolve({
          foo: 'bar',
          answer: 42,
        });
      },
    };

    // 1. Retrieve an existing key.
    const valueFoo = await node_forge.util.getItem(mockApi, 'any-id', 'foo', null);
    assert.strictEqual(valueFoo, 'bar', 'Should return the value associated with key "foo"');

    // 2. Retrieve another existing key.
    const valueAnswer = await node_forge.util.getItem(mockApi, 'any-id', 'answer', null);
    assert.strictEqual(valueAnswer, 42, 'Should return the value associated with key "answer"');

    // 3. Attempt to retrieve a non‑existent key – the function should return undefined.
    const valueMissing = await node_forge.util.getItem(mockApi, 'any-id', 'missing', null);
    assert.strictEqual(valueMissing, undefined, 'Missing keys should resolve to undefined');
  });
});