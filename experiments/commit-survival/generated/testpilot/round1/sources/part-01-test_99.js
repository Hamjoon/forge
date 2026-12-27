let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.util.isEmpty', function(done) {
    const util = node_forge.util;

    // Empty plain object should be empty
    assert.strictEqual(util.isEmpty({}), true);

    // Object with an own enumerable property should not be empty
    assert.strictEqual(util.isEmpty({a: 1}), false);

    // Object that only inherits properties (no own properties) should be empty
    function Parent() {}
    Parent.prototype.inherited = 42;
    const child = Object.create(Parent.prototype);
    assert.strictEqual(util.isEmpty(child), true);

    // Object with a non‑enumerable own property should still be considered empty
    const nonEnum = {};
    Object.defineProperty(nonEnum, 'hidden', {
      value: 'secret',
      enumerable: false
    });
    assert.strictEqual(util.isEmpty(nonEnum), true);

    // Adding an enumerable own property makes it non‑empty
    nonEnum.visible = 'now visible';
    assert.strictEqual(util.isEmpty(nonEnum), false);

    done();
  });
});