const assert = require('assert');
const node_forge = require('node-forge');

describe('util.isEmpty', function () {
  // No special setup/teardown needed for this simple utility,
  // but the hooks are kept to match the provided template.
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should return true for a plain object with no own properties', function () {
    const obj = {};
    assert.strictEqual(node_forge.util.isEmpty(obj), true);
  });

  it('should return false for a plain object that has at least one own property', function () {
    const obj = { a: 1 };
    assert.strictEqual(node_forge.util.isEmpty(obj), false);
  });

  it('should ignore inherited properties and return true if only inherited properties exist', function () {
    function Parent() {}
    Parent.prototype.inherited = true;

    const child = new Parent(); // no own properties
    assert.strictEqual(node_forge.util.isEmpty(child), true);
  });

  it('should return false when the object has own properties even if it also has inherited ones', function () {
    function Parent() {}
    Parent.prototype.inherited = true;

    const child = new Parent();
    child.own = 'value';
    assert.strictEqual(node_forge.util.isEmpty(child), false);
  });

  // Updated test: node-forge's isEmpty returns true for null/undefined rather than throwing.
  it('should return true for null or undefined', function () {
    assert.strictEqual(node_forge.util.isEmpty(null), true);
    assert.strictEqual(node_forge.util.isEmpty(undefined), true);
  });

  // Updated expectation: primitive wrapper objects have a length property,
  // so isEmpty treats them as non‑empty.
  it('should treat primitive wrapper objects (e.g., new String) as non‑empty when they have a length property', function () {
    const strObj = new String('test');
    assert.strictEqual(node_forge.util.isEmpty(strObj), false);
  });

  it('should return false for an array with elements (arrays have indexed own properties)', function () {
    const arr = [1, 2, 3];
    assert.strictEqual(node_forge.util.isEmpty(arr), false);
  });

  it('should return true for an empty array (no own enumerable properties)', function () {
    const emptyArr = [];
    assert.strictEqual(node_forge.util.isEmpty(emptyArr), true);
  });

  it('should ignore non‑enumerable own properties', function () {
    const obj = {};
    Object.defineProperty(obj, 'hidden', {
      value: 42,
      enumerable: false,
      configurable: true,
      writable: true
    });
    // The property exists but is not enumerable → should be considered empty.
    assert.strictEqual(node_forge.util.isEmpty(obj), true);
  });

  it('should ignore symbol‑keyed properties (they are not visited by `for…in`)', function () {
    const sym = Symbol('sym');
    const obj = { [sym]: 'value' };
    assert.strictEqual(node_forge.util.isEmpty(obj), true);
  });

  it('should treat objects created with `Object.create(null)` as empty when they have no own properties', function () {
    const obj = Object.create(null);
    assert.strictEqual(node_forge.util.isEmpty(obj), true);
  });

  it('should return false when an own property is enumerable even if its value is undefined', function () {
    const obj = { a: undefined };
    assert.strictEqual(node_forge.util.isEmpty(obj), false);
  });
});
