const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.removeItem', function () {
    // Mock storage that records the key passed to removeItem
    const mockStorage = {
      removedKey: null,
      removeItem(key) {
        this.removedKey = key;
      },
    };

    const api = 'localStorage';   // API name (not used by our mock)
    const id = 'testNamespace';   // namespace/id
    const key = 'testKey';        // key to be removed
    const expectedFullKey = `${id}.${key}`;

    // node-forge's util.removeItem has changed signatures across versions:
    //   * newer versions: (api, id, key, location)
    //   * older versions: (api, id, key) and reads the storage from
    //     `node_forge.util.storage`.
    // Detect the signature we have and call it appropriately.
    if (node_forge.util.removeItem.length === 4) {
      // Newer signature – pass the mock storage as the fourth argument.
      node_forge.util.removeItem(api, id, key, mockStorage);
    } else {
      // Older signature – monkey‑patch the internal storage reference.
      node_forge.util.storage = mockStorage;
      node_forge.util.removeItem(api, id, key);
    }

    // Verify that the mock storage's removeItem was invoked with the correct key.
    assert.strictEqual(
      mockStorage.removedKey,
      expectedFullKey,
      `removeItem should be called with "${expectedFullKey}"`
    );
  });
});