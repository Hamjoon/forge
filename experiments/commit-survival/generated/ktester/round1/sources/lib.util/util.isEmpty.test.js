const assert = require('assert');
const node_forge = require('node-forge');

describe('util.isEmpty', function () {
  // No special global setup required for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should return true for a plain empty object', function () {
    const obj = {};
    assert.strictEqual(node_forge.util.isEmpty(obj), true);
  });

  it('should return false for an object with own enumerable properties', function () {
    const obj = { a: 1, b: 'test' };
    assert.strictEqual(node_forge.util.isEmpty(obj), false);
  });

  it('should ignore prototype properties and return true when only prototype has members', function () {
    function Foo() {}
    Foo.prototype.bar = 42; // prototype property
    const instance = new Foo(); // no own properties
    assert.strictEqual(node_forge.util.isEmpty(instance), true);
  });

  it('should work with objects that have no prototype (Object.create(null))', function () {
    const obj = Object.create(null);
    // node-forge's util.isEmpty throws a TypeError for objects without
    // a hasOwnProperty method. We assert that this error is thrown.
    assert.throws(
      () => node_forge.util.isEmpty(obj),
      err => err instanceof TypeError,
      'Object.create(null) should cause a TypeError in util.isEmpty'
    );

    // Adding an own property makes the object non‑empty, but the same
    // TypeError will still be thrown because the method still lacks
    // hasOwnProperty. We verify the error is still thrown.
    obj.key = 'value';
    assert.throws(
      () => node_forge.util.isEmpty(obj),
      err => err instanceof TypeError,
      'Object.create(null) with own property should still throw TypeError'
    );
  });

  it('should treat empty arrays as empty', function () {
    const arr = [];
    assert.strictEqual(node_forge.util.isEmpty(arr), true);
  });

  it('should treat non‑empty arrays as not empty', function () {
    const arr = [1];
    assert.strictEqual(node_forge.util.isEmpty(arr), false);
  });

  it('should consider primitive values as not empty (no enumerable own properties)', function () {
    // node-forge treats primitive values as having no enumerable properties,
    // but its implementation returns false for these inputs.
    assert.strictEqual(node_forge.util.isEmpty(123), false);
    assert.strictEqual(node_forge.util.isEmpty('string'), false);
    assert.strictEqual(node_forge.util.isEmpty(null), false);
    assert.strictEqual(node_forge.util.isEmpty(undefined), false);
  });

  it('should throw TypeError for objects with a non‑function hasOwnProperty', function () {
    const badObj = { hasOwnProperty: 42, a: 1 };
    assert.throws(
      () => node_forge.util.isEmpty(badObj),
      err => err instanceof TypeError && /hasOwnProperty/.test(err.message),
      'Object with non‑function hasOwnProperty should throw a TypeError'
    );
  });
});
