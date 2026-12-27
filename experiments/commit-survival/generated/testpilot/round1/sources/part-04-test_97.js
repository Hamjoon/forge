let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.clearItems', function(done) {
        // Verify the function exists
        assert.strictEqual(typeof node_forge.util.clearItems, 'function');

        // Create a dummy API object that mimics the internal structure used by clearItems
        const api = { cache: {} };
        const id = 'myTestId';
        const location = 'myTestLocation';

        // Populate the structure with some dummy data
        api.cache[id] = {};
        api.cache[id][location] = [{ secret: 'sensitive data' }, { secret: 'more data' }];

        // Call clearItems – it should remove or empty the stored items
        node_forge.util.clearItems(api, id, location);

        // After clearing, the location should either be undefined or an empty array
        const cleared = api.cache[id][location];
        const isCleared = cleared === undefined || (Array.isArray(cleared) && cleared.length === 0);
        assert.ok(isCleared, 'Location should be cleared (undefined or empty array)');

        done();
    });
});